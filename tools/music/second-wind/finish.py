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


def channel(sound, strip, wave, duck):
    gain, pan, send, echo, depth = strip
    if sound in BASSES or sound in ('kick','bass','boom'):
        lo, hi = 31, 12000 if sound=='kick' else 5400
        wave[:] = wave.mean(axis=0)
    elif sound in ('shaker', 'hat', 'wash', 'crash', 'tamb','jingle'):
        lo, hi = 590, 16500
    elif sound in ('cello', 'low', 'timpani', 'floor', 'bone', 'drum', 'doum', 'drums', 'punch'):
        lo, hi = 51 if sound != 'drums' else 33, 15500
    else:
        lo, hi = 109, 15750
    wave = filter_band(wave, lo, hi)
    if sound in ('sail', 'spark', 'glide', 'fiddle', 'brass', 'whistle', 'strings'):
        wave -= .24*filter_band(wave, 2600, 5200)
    elif sound in ('piano','zither','harp','low','bows'):
        wave += .18*filter_band(wave, 2450, 7500)
    # Share the pan position between both channels of a stereo microphone.
    centre = wave.mean(axis=0)
    side = wave[0]-centre
    width = .77 if sound in STRINGS else .88 if sound in ('dust','sail','glide') else .99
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
    for tr in song['tracks']:
        name, group = tr['name'], tr['group']
        rate, source = read_wav(str(export/'stems'/(safe_name(name)+'.wav')))
        assert rate == RATE and frames < source.shape[1] <= frames+4*RATE
        tail = source[:, frames:]
        tail[:, -11025:] *= np.linspace(1, 0, 11025)
        source[:, :tail.shape[1]] += tail
        wave = channel(tr['sound'], tr['strip'], source[:, :frames], duck)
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
    buses['Room'] = .72*hall(room+delay_bus*.43, song['hall'], song['seed']) + delay_bus
    tracks = []
    output = np.zeros_like(room)
    (session/'stems').mkdir(parents=True, exist_ok=True)
    for name, audio in buses.items():
        # Leave headroom for the sum in the studio session.
        audio *= .51 * 10**(song['mix'].get(name, 0)/20)
        if name == 'Drums':
            audio[:] = .33*np.tanh(audio/.33)
        print(f'{name:10s} {db(rms(audio)):6.1f} rms {db(np.max(abs(audio))):6.1f} peak', flush=True)
        write_wav_float(str(session/'stems'/(name+'.wav')), RATE, audio)
        output += audio
        tracks.append(dict(name=name, role=ROLES[name], sound='Second Wind', n_notes=1, first_note_sec=0))
    (session/'song.json').write_text(json.dumps({**song, 'mix':{}, 'tracks':tracks}, indent=2))
    # Work across bar one so a compressor release cannot interrupt the loop.
    output = filter_band(output, 29, 18000)
    output -= .11*filter_band(output, 2280, 3900)
    return output


def loop_master(raw, target):
    padded = np.pad(raw, ((0,0), (RATE, RATE)), 'wrap')
    loop, report = master(padded, RATE, target_lufs=target, tp_ceiling_db=-2.25, fade_out_s=.2)
    print('Loop master', report, flush=True)
    return loop[:, RATE:-RATE]


def audition(audio, start):
    clip = audio[:, start:start+10*RATE].copy()
    clip[:, :441] *= np.linspace(0, 1, 441)
    clip[:, -16538:] *= np.linspace(1, 0, 16538)
    return clip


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
    clip = audition(full, round(entry['preview_start']*RATE))
    portable = {}
    for kind, name, master_audio in [('audio',slug,full), ('preview',slug+'-10s',clip)]:
        ogg, mp3 = encode(folder, name, song['title'], master_audio, song['game'], kind=='preview')
        entry[kind] = ogg
        portable['second-wind/' + ('previews/' if kind=='preview' else '') + ogg['file']] = mp3
    (folder/'record.json').write_text(json.dumps(dict(piece=entry, portable=portable), indent=2)+'\n')
    if install:
        install_mix(folder, export, entry)
