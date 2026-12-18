"""Build the performance and the reusable dry stems for each Second Wind recording."""
import argparse
from collections import Counter
import hashlib
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import time
import zlib

import numpy as np
from score import HERE, OUT, STUDIO, KIT, DIGITAL, UNPITCHED, SECTIONS
from songkit import safe_name
from common import write_wav_float
import orchestra
from players import RATE
import synth
import steel

PIECES = (
    'over-the-hill', 'last-orders', 'copper-sun', 'whitewater', 'honey-thief',
    'run-with-the-stag', 'black-glass', 'lock-and-key', 'bone-parade', 'fire-below',
    'red-flag', 'iron-wings', 'skybreaker', 'the-long-road', 'raise-the-colours',
)


def versioned(src, dst):
    if dst.exists():
        if dst.read_bytes() == src.read_bytes():
            return
        i = 1
        while (copy := dst.with_stem(dst.stem + '_v' + str(i))).exists():
            i += 1
        dst.rename(copy)
    shutil.copyfile(src, dst)


def session(slug):
    folder = OUT / slug
    folder.mkdir(parents=True, exist_ok=True)
    export = folder / 'export'
    versioned(HERE / (slug + '.py'), folder / 'song.py')
    for shared in ('score', 'players', 'synth', 'orchestra', 'fetch', 'band', 'steel'):
        versioned(HERE / (shared + '.py'), folder / (shared + '.py'))
    score = runpy.run_path(str(HERE / (slug + '.py')))['S']
    # Preserve the final written bar even with a long rest before the repeat.
    song = score.export(str(export))
    song.update(length_sec=score.cursor * 240 / score.bpm, preview=score.preview, key=score.key,
                game=score.game, seed=score.seed, hall=score.room, delay=score.delay,
                curves=score.curves, chords=score.changes)
    if len(song['chords']) != score.cursor:
        raise ValueError('Every bar needs harmony for the interactive parts')
    for part in song['tracks']:
        part['strip'] = score.parts[part['name']]
        part['group'] = score.groups[part['name']]
        if part['name'] in score.amps:
            part['amp'] = score.amps[part['name']]
        if part['notes'][-1][0] >= song['length_sec']:
            raise ValueError(f"{part['name']} plays outside the last bar")
    (export / 'song.json').write_text(json.dumps(song, indent=1) + '\n')
    return export, song


def dry(export, song):
    studio_tracks = [p['name'] for p in song['tracks']
                     if p['sound'] not in SECTIONS.keys() | UNPITCHED.keys() | DIGITAL | {'acoustic'}]
    if studio_tracks:
        subprocess.run([sys.executable, str(KIT/'render.py'), str(export), '--tracks', ','.join(studio_tracks)],
                       check=True)
    keyboard = hashlib.sha256((HERE/'synth.py').read_bytes()).digest()
    players = hashlib.sha256((HERE/'players.py').read_bytes() + (HERE/'orchestra.py').read_bytes()).digest()
    strings = hashlib.sha256((HERE/'steel.py').read_bytes() + (HERE/'players.py').read_bytes()).digest()
    for part in song['tracks']:
        name, timbre = part['name'], part['sound']
        if name in studio_tracks:
            continue
        dest = export / 'stems' / (safe_name(name) + '.wav')
        stamp = dest.with_suffix('.sha256')
        digital = timbre in DIGITAL
        data = [part['notes'], timbre, song['seed'], song['length_sec']]
        player = strings if timbre == 'acoustic' else keyboard if digital else players
        digest = hashlib.sha256(json.dumps(data).encode() + player).hexdigest()
        if dest.exists() and stamp.exists() and stamp.read_text() == digest:
            continue
        start = time.monotonic()
        frames = round(song['length_sec'] * RATE)
        rng = np.random.default_rng(song['seed'] + zlib.crc32(name.encode()))
        counts = Counter()
        buffer = np.zeros((frames + 3*RATE, 2), dtype='f')
        if timbre == 'acoustic':
            steel.render(part['notes'], buffer, rng)
        else:
            play = synth.render if digital else orchestra.perform
            for at, duration, key, vel, _ in part['notes']:
                take, offset = play(timbre, key, vel, duration, counts[key], rng)
                counts[key] += 1
                index = round(at * RATE) - offset
                if index < 0:
                    buffer[index+frames:frames] += take[:-index]
                    take = take[-index:]
                    index = 0
                limit = min(len(take), len(buffer)-index)
                buffer[index:index+limit] += take[:limit]
        peak = np.max(abs(buffer))
        if not 1e-4 < peak < 6 or not np.isfinite(buffer).all():
            raise ValueError(f'{name}: suspicious peak {peak:.4f}')
        dest.parent.mkdir(parents=True, exist_ok=True)
        write_wav_float(str(dest), RATE, buffer.T)
        stamp.write_text(digest)
        print(f'{name:17s} {len(part["notes"]):5d} notes, peak {peak:.3f}, {time.monotonic()-start:.1f} s', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('songs', nargs='+', choices=PIECES)
    parser.add_argument('--score-only', action='store_true')
    parser.add_argument('--dry-only', action='store_true')
    parser.add_argument('--install', action='store_true')
    parser.add_argument('--check', action='store_true', help='run the full stem check and render a separate studio master')
    args = parser.parse_args()
    for slug in args.songs:
        out, song = session(slug)
        if args.score_only:
            continue
        dry(out, song)
        if not args.dry_only:
            from finish import finish
            finish(slug, out, song, args.install, args.check)
