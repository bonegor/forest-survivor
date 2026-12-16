"""Render fresh, editable copies using the installed Music Studio instruments."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

sys.dont_write_bytecode = True

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'out/watchfire'
SKILL = Path(os.environ.get('MUSIC_STUDIO_SKILL', Path.home() / '.agents/skills/music-studio'))
PIECES = ('briarbound', 'crown-of-cinders', 'hollow-bells', 'understone', 'ashen-ascent',
          'hearthward', 'dune-dancer', 'rime-runner', 'foxglove', 'the-last-pyre',
          'one-more-ember', 'banners-at-dawn')


def render(slug, mix_only=False):
    studio = OUT / 'studio'
    if not (studio / 'sounds.json').exists():
        # Copy the configuration, leaving captured guitar patches read-only.
        subprocess.run([sys.executable, HERE.parent / 'handmade-fight/setup_local.py', '--studio', studio,
                        '--source-studio', Path(os.environ.get('MUSIC_STUDIO_HOME', Path.home() / 'Music/MusicStudio'))],
                       check=True)
    folder = OUT / slug
    folder.mkdir(exist_ok=True)
    # Keep every revision alongside the stems. render.py caches the unchanged performances.
    for source, name in [(HERE / 'band.py', 'band'), (HERE / f'{slug}.py', 'song')]:
        destination = folder / f'{name}.py'
        if destination.exists() and destination.read_bytes() != source.read_bytes():
            i = 1
            while (folder / f'{name}_v{i}.py').exists():
                i += 1
            destination.rename(folder / f'{name}_v{i}.py')
        shutil.copyfile(source, destination)
    env = dict(os.environ, MUSIC_STUDIO_HOME=str(studio))
    out = folder / 'export'
    subprocess.run([sys.executable, folder/'song.py', out], check=True, env=env)
    if not mix_only:
        import pluck
        song = json.loads((out / 'song.json').read_text())
        names = []
        (out / 'stems').mkdir(exist_ok=True)
        for part in song['tracks']:
            if part['sound'].startswith('pluck-'):
                frames = round((song['length_sec'] + song['master']['tail_sec']) * pluck.RATE)
                pluck.render(part, frames, out / 'stems' / (part['name'] + '.wav'))
            else:
                names.append(part['name'])
        subprocess.run([sys.executable, SKILL / 'scripts/render.py', out, '--tracks', ','.join(names)],
                       check=True, env=env)
    for action in ('check.py', 'mix.py'):
        subprocess.run([sys.executable, SKILL / 'scripts' / action, out], check=True, env=env)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('pieces', nargs='+', choices=PIECES)
    parser.add_argument('--mix-only', action='store_true')
    args = parser.parse_args()
    for slug in args.pieces:
        render(slug, args.mix_only)
