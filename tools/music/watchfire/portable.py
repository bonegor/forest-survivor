"""MP3 alternatives for players that don't decode Vorbis.

Run after finish.py. Match each Watchfire WAV to its released Ogg by hash,
including the preview. Only the seven older CC0 tracks use the Ogg as input.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[3]
MUSIC = ROOT / 'public/audio/music'
OUT = ROOT / 'tools/music/out/watchfire'


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def sources():
    tracks = json.loads((MUSIC / 'watchfire/manifest.json').read_text(encoding='utf-8'))
    for slug, piece in sorted(tracks.items()):
        for kind, prefix in [('audio', ''), ('preview', 'previews/')]:
            meta = piece[kind]
            ogg = MUSIC / 'watchfire' / prefix / meta['file']
            original = next((p for p in (OUT / slug / 'export').glob('game-*/' + ogg.name)
                             if digest(p) == meta['sha256'] and p.with_suffix('.wav').is_file()), None)
            yield ogg, original.with_suffix('.wav') if original else None, meta
    for name in ['manifest', 'menu-sources']:
        catalogue = json.loads((MUSIC / f'curated/{name}.json').read_text(encoding='utf-8'))
        for track in catalogue['tracks']:
            assert track['license'] == 'CC0-1.0'
            for prefix, suffix, meta in [('', '', track.get('audio', track)),
                                         ('previews/', '-10s', track['preview'])]:
                ogg = MUSIC / 'curated' / prefix / (track['id'] + suffix + '.ogg')
                yield ogg, ogg, meta


def encode(ogg, source, meta, folder):
    name = ogg.relative_to(MUSIC)
    dest = folder / name.with_suffix('.mp3')
    dest.parent.mkdir(exist_ok=True, parents=True)
    if digest(ogg) != meta['sha256']:
        raise ValueError(f'{name} has changed since its manifest was written')
    if source is None:
        # A checkout rebuilding a single piece won't contain the other studio
        # sessions. Retain their exact MP3s only while both hashes match.
        previous = MUSIC / 'portable'
        index = previous / 'manifest.json'
        old = json.loads(index.read_text(encoding='utf-8')).get(name.as_posix()) if index.exists() else None
        mp3 = previous / name.with_suffix('.mp3')
        if old and old['source_sha256'] == meta['sha256'] and mp3.exists() and digest(mp3) == old['sha256']:
            shutil.copyfile(mp3, dest)
            return old
        raise ValueError(f'Run finish.py for {name} to produce its lossless mix first')
    subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', source, '-map', '0:a:0', '-map_metadata', '-1',
                    '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-q:a', '2', '-write_xing', '1', dest], check=True)
    decoded = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-i', dest, '-af',
                              'ebur128=peak=true:framelog=verbose', '-f', 's16le', '-'],
                             check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    log = decoded.stderr.decode(errors='replace')
    samples = len(decoded.stdout) // 4
    peak = float(re.search(r'Peak:\s+([-\d.]+) dBFS', log)[1])
    level = float(re.search(r'I:\s+([-\d.]+) LUFS', log)[1])
    # Some older loops end less than 47 frames into a final MP3 block.
    # LAME leaves up to 46 extra samples in that case (1.04 ms). Require
    # identical decoded lengths for the new score and every preview.
    expected = meta.get('samples', meta.get('decodedFrames'))
    allowance = 46 if ogg.parent == MUSIC / 'curated' else 0
    if not expected <= samples <= expected + allowance or peak > -.5:
        raise ValueError(f'{name} decoded to {samples} samples, {peak} dBTP')
    print(f'{name}  {samples} frames  {level} LUFS  {peak} dBTP', flush=True)
    return dict(source_sha256=meta['sha256'], sha256=digest(dest), bytes=dest.stat().st_size,
                samples=samples, lufs=level, true_peak_db=peak)


def build(install):
    OUT.mkdir(exist_ok=True, parents=True)
    folder = Path(tempfile.mkdtemp(prefix='portable-', dir=OUT))
    print(folder, flush=True)
    entries = {ogg.relative_to(MUSIC).as_posix(): encode(ogg, src, meta, folder) for ogg, src, meta in sources()}
    # Fang & Feather renders its Ogg and MP3 together. Rebuilding the earlier
    # library must not erase the later score's verification records.
    previous = MUSIC / 'portable/manifest.json'
    if previous.is_file():
        for key, entry in json.loads(previous.read_text(encoding='utf-8')).items():
            if key.startswith('fang-and-feather/'):
                entries[key] = entry
    (folder / 'manifest.json').write_text(json.dumps(entries, indent=2, sort_keys=True) + '\n',
                                          encoding='utf-8', newline='\n')
    if install:
        shutil.copytree(folder, MUSIC / 'portable', dirs_exist_ok=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--install', action='store_true')
    build(parser.parse_args().install)
