"""Make exact-bar Ogg loops and short auditions from the approved studio stems.

Run build.py first. Every invocation keeps its renders under tools/music/out.
Only --install copies mastered audio, MIDI, and a measurement record into git.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from scipy import signal

from space import chimes, room, ROOMS, METAL, RATE
from build import HERE, OUT, PIECES, SKILL
sys.path.insert(0, str(SKILL / 'scripts'))
from common import master, true_peak, lufs, write_wav_float
from mix import load_stems, track_gains

GAME = HERE.parents[2] / 'public/audio/music/watchfire'
# Start previews on a phrase, leaving the theme long enough to finish its answer.
PREVIEW = {
    'hearthward': 8, 'dune-dancer': 8, 'rime-runner': 16, 'foxglove': 8,
    'briarbound': 24, 'the-last-pyre': 16, 'hollow-bells': 0, 'understone': 20,
    'ashen-ascent': 24, 'crown-of-cinders': 8, 'one-more-ember': 8, 'banners-at-dawn': 8,
}
COLOUR = {'Harp': .17, 'Oud': .1, 'Celesta': .12, 'Seeds': .1, 'Ice': .12,
          'Bells': .13, 'Glass': .08, 'Lute': .07, 'Cittern': .08,
          'Nylon': .14, 'Ember': .08, 'Fiddle guitar': .1, 'Flame': .075}


def target_for(title):
    return {'Hearthward': -20, 'One More Ember': -20, 'Banners at Dawn': -18}.get(title.split(' - ')[0], -16)


def filter_band(wave, lo, hi):
    return signal.sosfilt(signal.butter(2, (lo, hi), 'bandpass', fs=RATE, output='sos'), wave)


def arrange(path, song, frames):
    cfg = json.loads((OUT / 'studio/sounds.json').read_text())
    gains = track_gains(song, cfg)
    rate, stems = load_stems(str(path), song)
    assert rate == RATE
    mix = np.zeros((2, frames), dtype=np.float64)
    beat = RATE * 60 / song['bpm']
    space = ROOMS.get(song['title'])
    send = np.zeros_like(mix) if space else None
    parts = {p['name']: p for p in song['tracks']}
    for name, audio in stems.items():
        # Fold the actual final ring into the downbeat at unity, before compression.
        # A soft entrance on the new attack avoids a discontinuity at sample zero.
        tail = audio.shape[1] - frames
        if not 0 < tail < frames:
            raise ValueError(f'Bad stem length for {name}')
        audio[:, :90] *= np.linspace(0, 1, 90)
        audio[:, -RATE//2:] *= np.linspace(1, 0, RATE//2)
        audio[:, :tail] += audio[:, frames:]
        wave = audio[:, :frames] * 10**(gains[name]/20)
        if name == 'Bass':
            wave[:] = wave.mean(axis=0)
        if name == 'Strings':
            wave[1] *= .82
        if name in ('Nylon', 'Lute', 'Ember', 'Cittern'):
            wave[0] *= .77
        if name in ('Bells', 'Glass'):
            # Bell attack stays clear of the rolling guitar and low strings.
            wave += .38 * filter_band(wave, 1370, 3610)
        if name in METAL:
            wave += chimes(wave, parts[name])
        if name == 'Nylon':
            wave += .58 * filter_band(wave, 1660, 5900)
        if space and name not in ('Kit', 'Bass'):
            send += wave
        if name in COLOUR:
            # Dotted-eighth return on the other side. The repeat wraps too.
            echo = filter_band(wave, 414, 5100) * COLOUR[name]
            mix += np.roll(echo[::-1], round(.75*beat), axis=1)
            mix += np.roll(echo, round(1.5*beat), axis=1) * .32
        mix += wave
    if space:
        mix += room(send, *space)
    # Keep one second on each side so the filter, detector and release operate
    # across bar one. Leave a small notch for high-priority game cues.
    padded = np.pad(mix, ((0, 0), (RATE, RATE)), 'wrap')
    padded = filter_band(padded, 30, 17800)
    padded -= .16 * filter_band(padded, 2350, 4250)
    out, _ = master(padded, RATE, target_lufs=target_for(song['title']), tp_ceiling_db=-2.2, fade_out_s=.2)
    return out[:, RATE:RATE+frames]


def ffmpeg(*args, capture=False):
    return subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', *args], check=True,
                          stdout=subprocess.PIPE if capture else None).stdout


def record(dest, audio, title, preview=False):
    wav = dest.with_suffix('.wav')
    write_wav_float(str(wav), RATE, audio)
    ffmpeg('-i', wav, '-c:a', 'libvorbis', '-q:a', '5.2', '-metadata', 'title=' + title,
           '-metadata', 'album=Forest Survivor - Watchfire', dest)
    raw = ffmpeg('-i', dest, '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-', capture=True)
    data = np.frombuffer(raw, '<f4').reshape(-1, 2).T
    if data.shape != audio.shape or not np.isfinite(data).all():
        raise ValueError(f'Decoded audio {data.shape} does not match master {audio.shape}')
    level = lufs(data, RATE)
    peak = 20 * np.log10(true_peak(data))
    target = target_for(title)
    if peak > -.9 or abs(target - level) > (3.5 if preview else .6):
        raise ValueError(f'Level outside release limits: {level:.1f} LUFS, {peak:.1f} dBTP')
    result = dict(file=dest.name, samples=data.shape[1], bytes=dest.stat().st_size,
                  sha256=sha256(dest.read_bytes()).hexdigest(), lufs=round(float(level), 2),
                  true_peak_db=round(float(peak), 2))
    if not preview:
        # The wrap must look like an ordinary sample step by the first downbeat.
        step = float(np.max(abs(data[:, 0] - data[:, -1])))
        seam = np.hstack((data[:, -4410:], data[:, :4410]))
        if step > np.quantile(abs(np.diff(seam, axis=1)), .9999) or step > .08:
            raise ValueError(f'Discontinuous seam in {title}: {step:.5f}')
        result['wrap_step'] = round(step, 6)
        mono = data.mean(axis=0)
        result['mono_db'] = round(float(10*np.log10(np.mean(mono**2)/np.mean(data**2))), 2)
        if result['mono_db'] < -4:
            raise ValueError('Poor mono compatibility')
    print(result, flush=True)
    return result


def finish(slug, install):
    export = OUT / slug / 'export'
    song = json.loads((export / 'song.json').read_text())
    bars = song['sections'][-1]['end_bar']
    seconds = bars * 240 / song['bpm']
    frames = round(seconds * RATE)
    assert abs(frames - seconds * RATE) < 1e-6
    folder = Path(tempfile.mkdtemp(prefix='game-', dir=export))
    print(folder, flush=True)
    master_audio = arrange(export, song, frames)
    title = song['title']
    full = record(folder / f'{slug}.ogg', master_audio, title)
    first = round(PREVIEW[slug]*song['bar_sec']*RATE)
    clip = master_audio[:, first:first + RATE*10].copy()
    clip[:, :2205] *= np.linspace(0, 1, 2205)
    clip[:, -11025:] *= np.linspace(1, 0, 11025)
    sample = record(folder / f'{slug}-10s.ogg', clip, title + ' - excerpt', preview=True)
    entry = dict(id=slug, title=title, bpm=song['bpm'], bars=bars, rate=RATE, audio=full,
                 preview_start=first/RATE, preview=sample)
    (folder / 'measurement.json').write_text(json.dumps(entry, indent=2) + '\n')
    if install:
        (GAME / 'previews').mkdir(parents=True, exist_ok=True)
        (HERE / 'midi').mkdir(exist_ok=True)
        shutil.copyfile(export / f'{title}.mid', HERE / 'midi' / f'{slug}.mid')
        shutil.copyfile(folder / full['file'], GAME / full['file'])
        shutil.copyfile(folder / sample['file'], GAME / 'previews' / sample['file'])
        path = GAME / 'manifest.json'
        tracks = json.loads(path.read_text()) if path.exists() else {}
        tracks[slug] = entry
        path.write_text(json.dumps(tracks, indent=2, sort_keys=True) + '\n', newline='\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pieces', nargs='+', choices=PIECES)
    parser.add_argument('--install', action='store_true')
    args = parser.parse_args()
    for piece in args.pieces:
        finish(piece, args.install)
