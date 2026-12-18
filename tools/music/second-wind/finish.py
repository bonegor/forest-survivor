"""Mix with the repeat point inside the signal path. Author full and clipped Ogg/MP3 pairs."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from scipy import signal
from score import HERE, OUT, KIT
from songkit import safe_name
from common import read_wav, write_wav_float, master, true_peak, lufs
from players import RATE, STRINGS
from synth import BASSES

GAME = HERE.parents[2] / 'public/audio/music'
ALBUM = 'Forest Survivor - Second Wind'
ROLES = {'Drums':'drums', 'Melody':'lead', 'Guitars':'rhythm', 'Bass':'bass', 'Harmony':'pad', 'Room':'other'}


def db(x):
    return float(20*np.log10(max(x, 1.e-10)))


def rms(wave):
    return np.sqrt(np.mean(wave**2))


def filter_band(wave, lo, hi, order=2):
    sos = signal.butter(order, (lo, hi), btype='bandpass', fs=RATE, output='sos').astype('f')
    warm = np.concatenate((wave[:, -5400:], wave), axis=1)
    return signal.sosfilt(sos, warm)[:, 5400:]


def bell(wave, centre, q, db_gain):
    """Peaking EQ with a circular warm-up, no phasey parallel band subtraction."""
    angle = 2*np.pi*centre/RATE
    a = 10**(db_gain/40)
    width = np.sin(angle)/(2*q)
    middle = -2*np.cos(angle)
    b = np.array([1+width*a, middle, 1-width*a], dtype='f')
    d = np.array([1+width/a, middle, 1-width/a], dtype='f')
    warm = np.concatenate((wave[:, -5400:], wave), axis=1)
    return signal.lfilter(b, d, warm)[:, 5400:]


def rides(song, group, frames):
    # A conductor starts to lift the band in time for the new downbeat.
    # Return to the FIRST value before the wrap, even in a quiet coda.
    curves = song['curves']
    if group not in curves:
        return 1.
    levels = curves[group]
    out = np.empty(frames, dtype='f')
    for i, section in enumerate(song['sections']):
        lo = round(section['start_sec']*RATE)
        hi = round(section['end_sec']*RATE)
        nxt = levels[(i+1) % len(levels)]
        # Longer lift into a new section; leave beats free before a cut.
        fade = min(hi-lo, round(song['bar_sec']*RATE*(.8 if nxt > levels[i] else .32)))
        out[lo:hi-fade] = 10**(levels[i]/20)
        curve = .5 - .5*np.cos(np.linspace(0, np.pi, fade, dtype='f'))
        out[hi-fade:hi] = 10**((levels[i] + (nxt-levels[i])*curve)/20)
    return out


def loud_part(wave):
    # Set faders against played phrases instead of the rests between them.
    n = 5292
    power = np.sqrt(np.mean(wave[:, :wave.shape[1]//n*n].reshape(2, -1, n)**2, axis=(0, 2)))
    if not np.isfinite(power).all() or power.max() < .00002:
        raise ValueError('Missing or invalid instrument')
    return np.quantile(power[power > power.max()*.11], .85)


def hall(send, duration, seed):
    # Offset early reflections, then two diffuse tails, with the brighter
    # reflections dying away faster. Each return crosses the end of the bar.
    rng = np.random.default_rng(seed)
    wet = np.empty_like(send)
    tap = round(duration*RATE)
    t = np.arange(tap)/RATE
    for ch in range(2):
        noise = rng.normal(size=tap)
        ir = (signal.sosfilt(signal.butter(2, [200, 5200], fs=RATE, output='sos', btype='bandpass'), noise)
              * np.exp(-6.9*t/duration) + noise * .32 * np.exp(-16*t/duration))
        ir *= np.minimum(1, t*80)
        ir /= np.linalg.norm(ir)
        for k, v in enumerate([.33, -.29, .22, .29, -.25]):
            ir[round(RATE*(.012*k + rng.uniform(.002,.011)))] += v
        x = send[ch]*.81 + send[1-ch]*.19
        y = signal.oaconvolve(x, ir.astype('f'))
        y[:tap-1] += y[len(x):]
        wet[ch] = np.roll(y[:len(x)], round(RATE*.019))
    return filter_band(wet, 225, 7100)


def ducking(song, frames):
    env = np.zeros(frames, dtype='f')
    beat = 60/song['bpm']
    for tr in song['tracks']:
        for at, duration, midi, vel, _ in tr['notes']:
            if not (tr['sound'] == 'kick' or (tr['sound'] == 'drums' and midi == 36)):
                continue
            start = round(at*RATE)
            stop = min(frames, start+round(.57*beat*RATE))
            t = np.arange(stop-start) / RATE
            env[start:stop] = np.maximum(env[start:stop], np.minimum(1, t*700) * np.exp(-t*7/beat) * vel/111)
    return np.roll(env, -47)


def fret(wave, notes, metal):
    """Lean into a long high note. Keep the pick and the following attack on time."""
    for k, (at, length, pitch, velocity, switch) in enumerate(notes):
        if switch or pitch < 48 or length < .2:
            continue
        if k + 1 < len(notes):
            length = min(length, notes[k+1][0] - at)
        start, stop = round(at * RATE), min(wave.shape[1], round((at + length) * RATE))
        if stop - start < RATE * .16:
            continue
        samples = np.arange(stop - start)
        t = samples / RATE
        vibrato = (5.6 if metal else 6.05) + .42*np.sin(k*1.63)
        cents = (22 if metal else 16) * min(1, length/.39)
        radius = RATE*np.log(2)*cents / (1200*2*np.pi*vibrato)
        onset = np.clip((t-.085) / .094, 0, 1)
        off = np.clip((t[-1]-t) / .045, 0, 1)
        wobble = np.sin(2*np.pi*vibrato*t - 2.45) * radius * onset * off
        # A small scoop on sustained real accents. The read head
        # returns to nominal speed before the fretting hand vibrates.
        if pitch >= 64 and length >= .3 and velocity >= 104 and k % 5 in (0, 2):
            wobble -= (27 if metal else 19) * np.sin(np.clip(t/.12, 0, 1) * np.pi)**2
        for channel in wave:
            sample = channel[start:stop]
            sample[:] = np.interp(samples + wobble, samples, sample)
    return wave


def cabinet(wave, metal, rhythm=False):
    """Drive the midrange into the amp. Filter *after* the overdrive
    as well, as the guitar speaker and off-axis mic would."""
    source = wave / loud_part(wave)
    x = filter_band(source, 119 if rhythm else 163, 7800)
    x = bell(x, 790 if metal else 1240, .66, 3.2)
    x = bell(x, 3230, 1.15, -3.2)
    # Work in blocks at four times the song sample rate. Include both
    # sides of the resampling filter and discard the guard samples.
    driven = np.empty_like(x)
    drive = 2.85 if metal else 2.2 if rhythm else 1.76
    for start in range(0, x.shape[1], RATE * 9):
        stop = min(start + RATE * 9, x.shape[1])
        block = x.take(np.arange(start-40, stop+40), axis=1, mode='wrap')
        hot = signal.resample_poly(block, 4, 1, axis=1) * drive
        hot = np.tanh(hot + .165) - np.tanh(np.float32(.165))
        hot = np.tanh(hot * (1.8 if metal else 1.28))
        driven[:,start:stop] = signal.resample_poly(hot, 1, 4, axis=1)[:,40:-40]
    driven = filter_band(driven, 90, 5300 if metal else 5850, 4)
    driven = bell(driven, 291 if rhythm else 490, .89, 2.9)
    driven = bell(driven, 1420, 1.9, -1.6)
    driven = bell(driven, 3900, 1.0, -2.35)
    drive_mix = .94 if metal else .88 if rhythm else .8
    return (1-drive_mix) * source + drive_mix * driven / loud_part(driven)


def channel(sound, strip, wave, duck, group=None):
    gain, pan, send, echo, depth = strip
    if sound in BASSES or sound in ('kick','bass','boom'):
        lo, hi = 31, 12000 if sound=='kick' else 5400
        wave[:] = wave.mean(axis=0)
    elif sound == 'plunk' and group == 'Bass':
        # The plucked cello replaces the bass in camp and at victory.
        # Keep its low C, which the midrange accompaniment filter cuts.
        lo, hi = 52, 14000
    elif sound == 'acoustic':
        lo, hi = 72, 15200
    elif sound in ('shaker', 'hat', 'wash', 'crash', 'tamb','jingle'):
        lo, hi = 590, 16500
    elif sound in ('cello', 'low', 'timpani', 'floor', 'bone', 'drum', 'doum', 'drums', 'punch'):
        lo, hi = 51 if sound != 'drums' else 33, 15500
    else:
        lo, hi = 109, 15750
    wave = filter_band(wave, lo, hi)
    if sound == 'acoustic':
        # The close mic catches a lot of pick. Bring up the body of
        # the instrument beneath it. The two early reflections give
        # the dry guitar some width and cancel in a mono fold-down.
        wave = bell(wave, 172, .73, 3.28)
        wave = bell(wave, 2460, .74, -2.45)
        wave = bell(wave, 4820, .9, -3.1)
        wave = bell(wave, 9350, .92, -1.5)
        mid = filter_band(wave.mean(axis=0, keepdims=True), 140, 7400)[0]
        side = .207 * np.roll(mid, 349) - .166 * np.roll(mid, 613)
        wave[0] += side
        wave[1] -= side
    if sound in ('sail', 'spark', 'glide', 'fiddle', 'brass', 'whistle', 'strings'):
        wave = bell(wave, 3200, 1.18, -2.7)
    if sound in ('brass','horn','stab','call','bone','punch'):
        wave = bell(wave, 930, 1.26, -1.75)
    if sound in ('strings','viola','cello','aura','dust','middle','horn','piano'):
        wave = bell(wave, 382, 1.05, -2.1)
    if sound in ('metal_lead','rock_lead','metal_rhythm','rock_rhythm'):
        wave = bell(wave, 2950, 1.6, -2.6)
    if sound in ('piano','zither','harp','low','bows','flute','aura','strings'):
        wave = bell(wave, 6550, .72, 1.8)
    if sound in BASSES or sound == 'bass':
        # Leave the sub to the kick and keep the note clear on small speakers.
        wave = bell(wave, 137, .87, 1.4)
    if sound == 'kick':
        wave = bell(wave, 67, 1.02, 1.25)
    if sound in ('break', 'snap', 'snare', 'drums'):
        wave = bell(wave, 216, 1.2, 1.65)
    # Share the pan position between both channels of a stereo microphone.
    centre = wave.mean(axis=0)
    side = wave[0]-centre
    width = .84 if sound in STRINGS else .92 if sound in ('dust','sail','glide') else .99
    wave[0] = centre * np.sqrt(1-pan) + side*width
    wave[1] = centre * np.sqrt(1+pan) - side*width
    wave *= 10**((gain-22)/20) / loud_part(wave)
    if depth:
        wave *= 10**(-depth*duck/20)
    return wave


def mix(export, song, session):
    frames = round(song['length_sec']*RATE)
    duck = ducking(song, frames)
    buses = {}
    room, echoes = (np.zeros((2, frames), dtype='f') for _ in range(2))
    curves = {key: rides(song, key, frames) for key in song['curves']}
    for tr in song['tracks']:
        name, group = tr['name'], tr['group']
        rate, source = read_wav(str(export/'stems'/(safe_name(name)+'.wav')))
        assert rate == RATE and frames < source.shape[1] <= frames+4*RATE
        tail = source[:, frames:]
        tail[:, -11025:] *= np.linspace(1, 0, 11025)
        source[:, :tail.shape[1]] += tail
        dry = source[:, :frames]
        if tr.get('amp'):
            metal = tr['amp'] == 'metal'
            rhythm = tr['amp'] == 'crunch'
            if not rhythm:
                fret(dry, tr['notes'], metal)
            dry = cabinet(dry, metal, rhythm)
        wave = channel(tr['sound'], tr['strip'], dry, duck, group)
        if group in curves:
            wave *= curves[group]
        if group not in buses:
            buses[group] = np.zeros_like(wave)
        buses[group] += wave
        room += wave * tr['strip'][2]
        echoes += wave * tr['strip'][3]
    delay = round(song['delay']*60*RATE/song['bpm'])
    echoes = filter_band(echoes, 330, 6700)
    delay_bus = np.roll(echoes[::-1], delay, axis=1)
    delay_bus += np.roll(echoes, 2*delay, axis=1) * .44
    delay_bus += np.roll(echoes[::-1], 3*delay, axis=1) * .19
    buses['Room'] = .63*hall(room+delay_bus*.34, song['hall'], song['seed']) + delay_bus*.86
    tracks = []
    output = np.zeros_like(room)
    (session/'stems').mkdir(parents=True, exist_ok=True)
    for name, audio in buses.items():
        # Leave headroom for the sum in the studio session.
        audio *= .51 * 10**(song['mix'].get(name, 0)/20)
        if name == 'Drums':
            audio[:] = .33*np.tanh(audio/.33)
        audio *= curves.get('mix', 1.)
        if name == 'Harmony':
            audio = bell(audio, 1180, .67, -1.1)
        if name == 'Room':
            audio = bell(audio, 390, .86, -2.1)
        print(f'{name:10s} {db(rms(audio)):6.1f} rms {db(np.max(abs(audio))):6.1f} peak', flush=True)
        write_wav_float(str(session/'stems'/(name+'.wav')), RATE, audio)
        output += audio
        tracks.append(dict(name=name, role=ROLES[name], sound='Second Wind', n_notes=1, first_note_sec=0))
    (session/'song.json').write_text(json.dumps({**song, 'mix':{}, 'tracks':tracks}, indent=2))
    # Work across bar one so a compressor release cannot interrupt the loop.
    output = filter_band(output, 29, 18000)
    output = bell(output, 2880, .92, -1.15)
    output = bell(output, 710, .8, -.8)
    output = bell(output, 9150, .75, .85)
    return output


def loop_master(raw, target):
    padded = np.pad(raw, ((0,0), (RATE, RATE)), 'wrap')
    loop, report = master(padded, RATE, target_lufs=target, tp_ceiling_db=-2.25, fade_out_s=.2)
    print('Loop master', report, flush=True)
    return loop[:, RATE:-RATE]


def audition(audio, start, target):
    clip = audio[:, start:start+10*RATE].copy()
    clip[:, :441] *= np.linspace(0, 1, 441)
    clip[:, -16538:] *= np.linspace(1, 0, 16538)
    # The preview starts on a hook, often the loudest ten seconds. Match
    # its perceived level to the stage, keeping codec overshoot in reserve.
    gain = min(target - lufs(clip, RATE), -2.25 - db(true_peak(clip)))
    return clip * np.float32(10**(gain/20))


def ff(*args, capture=False):
    return subprocess.run(['ffmpeg','-nostdin','-v','error', *args], check=True,
                          stdout=subprocess.PIPE if capture else None).stdout


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def encode(folder, name, title, audio, target, preview):
    wav = folder / (name + '.wav')
    write_wav_float(str(wav), RATE, audio)
    meta = []
    for fmt in ('ogg', 'mp3'):
        dest = wav.with_suffix('.'+fmt)
        codec = ['-c:a','libvorbis','-q:a','5.65'] if fmt == 'ogg' else ['-c:a','libmp3lame','-q:a','2','-write_xing','1']
        ff('-i', wav, *codec, '-metadata', 'title='+title, '-metadata', 'album='+ALBUM, dest)
        data = np.frombuffer(ff('-i', dest, '-f', 'f32le', '-', capture=True), dtype='<f4').reshape(-1,2).T
        if data.shape != audio.shape or not np.isfinite(data).all():
            raise ValueError(f'{dest} decodes to {data.shape}, expected {audio.shape}')
        level = float(lufs(data, RATE))
        peak = db(true_peak(data))
        entry = dict(bytes=dest.stat().st_size, sha256=digest(dest), samples=data.shape[1],
                     lufs=round(level,2), true_peak_db=round(peak,2))
        if fmt == 'ogg':
            entry['file'] = dest.name
        else:
            entry['source_sha256'] = meta[0]['sha256']
        print(name, fmt, 'LUFS', round(level,2), 'dBTP', round(peak,2), flush=True)
        if peak > -.96 or abs(level-target) > (.65 if not preview else 3.25):
            raise ValueError(f'Check peaks and loudness for {dest}')
        if not preview:
            gap = float(np.max(abs(data[:, 0]-data[:, -1])))
            mono = db(rms(data.mean(axis=0))/rms(data))
            if gap > .078 or mono < -3.1:
                raise ValueError(f'Check loop and phase in {name}, step {gap}, mono {mono}')
            if fmt == 'ogg':
                entry.update(wrap_step=round(gap,6), mono_db=round(mono,2))
        meta.append(entry)
    return meta


def install_mix(folder, export, entry):
    slug = entry['id']
    for part in ('audio','preview'):
        path = Path('second-wind') / ('previews' if part == 'preview' else '') / entry[part]['file']
        for target in (path, Path('portable')/path.with_suffix('.mp3')):
            dest = GAME/target
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(folder/dest.name, dest)
    (HERE/'midi').mkdir(exist_ok=True)
    shutil.copyfile(export/(safe_name(entry['title'])+'.mid'), HERE/'midi'/(slug+'.mid'))
    # Update the catalogues once, after parallel recording jobs finish.
    print('Ready to catalogue', slug, flush=True)


def finish(slug, export, song, install=False, check=False):
    folder = Path(tempfile.mkdtemp(prefix='render-', dir=export))
    print(folder, flush=True)
    session = export/'session'
    raw = mix(export, song, session)
    if check:
        local = OUT/'monitor'
        env = dict(os.environ, MUSIC_STUDIO_HOME=str(local))
        for tool in ('check.py','mix.py'):
            subprocess.run([sys.executable, KIT/tool, session], env=env, check=True)
    full = loop_master(raw, song['game'])
    entry = dict(id=slug, title=song['title'], key=song['key'], bpm=song['bpm'],
                 bars=song['sections'][-1]['end_bar'], rate=RATE, preview_start=song['preview']*song['bar_sec'])
    clip = audition(full, round(entry['preview_start']*RATE), song['game'])
    portable = {}
    for kind, name, master_audio in [('audio',slug,full), ('preview',slug+'-10s',clip)]:
        ogg, mp3 = encode(folder, name, song['title'], master_audio, song['game'], kind=='preview')
        entry[kind] = ogg
        portable['second-wind/' + ('previews/' if kind=='preview' else '') + ogg['file']] = mp3
    (folder/'record.json').write_text(json.dumps(dict(piece=entry, portable=portable), indent=2)+'\n')
    if install:
        install_mix(folder, export, entry)
