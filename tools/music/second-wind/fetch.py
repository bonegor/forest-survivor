"""Cache the CC0 instrument takes used by Second Wind. No sample files ship with the game."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from hashlib import sha1
import json
from pathlib import Path
import time
from urllib.request import urlopen
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1] / 'out/second-wind/samples'
SOURCES = {
    'ce': ('VSCO-2-CE', '440300901dfe9275fd84e0b7763af1f8443ae62e'),
    'vcsl': ('VCSL', 'c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e'),
}


def used(src, file):
    if not file.endswith('.wav'):
        return False
    if src == 'ce':
        return file.startswith((
            'Strings/Violin Section/', 'Strings/Cello Section/', 'Strings/Viola Section/',
            'Strings/Harp/', 'Strings/Solo Violin/Arco Vib/', 'Strings/Solo Violin/spic/',
            'Brass/F Horn/sus/', 'Brass/F Horn/stac/', 'Brass/Trumpet/susvib/',
            'Brass/Trumpet/stac/', 'Brass/Tenor Trombone/sus/', 'Brass/Tenor Trombone/stac/',
            'Woodwinds/Flute/susvib/', 'Woodwinds/Flute/stac/', 'Woodwinds/Oboe/Vib/',
            'Percussion/Glock/', 'Percussion/Anvil_Hit', 'Percussion/BDrumNewhit',
            'Percussion/Timpani/Timpani', 'Percussion/Marimba/'))
    return any('/' + instrument + '/' in file for instrument in (
        'Frame Drum', 'Darbuka', 'Snare Drum, Rope Tension', 'Tambourine 1', 'Shaker, Small',
        'Claps', 'Clash Cymbals 1', 'Baroque Soprano Recorder')) or (
        '/Dan Tranh/' in file and not file.split('/')[-1].startswith('FX')) or (
        '/Grand Piano, Kawai/' in file and '_sus_' in file) or (
        '/Harpsichord, English/' in file and '_Normal_Sus_' in file)


def get(src, item):
    repo, rev = SOURCES[src]
    filename = item['path']
    dest = ROOT / src / filename
    if not dest.resolve().is_relative_to(ROOT.resolve()):
        raise ValueError(filename)

    def verify(data):
        return data.startswith(b'RIFF') and sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == item['sha']

    if dest.exists() and verify(dest.read_bytes()):
        return
    url = f'https://raw.githubusercontent.com/sgossner/{repo}/{rev}/' + quote(filename)
    for i in range(5):
        try:
            with urlopen(url, timeout=45) as stream:
                raw = stream.read()
            if not verify(raw):
                raise ValueError('Unexpected contents for ' + filename)
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(raw)
            return
        except (ValueError, OSError):
            if i == 4:
                raise
            time.sleep(2**i)


if __name__ == '__main__':
    ROOT.mkdir(parents=True, exist_ok=True)
    jobs = []
    for src, (repo, rev) in SOURCES.items():
        listing = ROOT / (src + '.json')
        if not listing.exists():
            with urlopen(f'https://api.github.com/repos/sgossner/{repo}/git/trees/{rev}?recursive=1', timeout=60) as response:
                listing.write_bytes(response.read())
        index = json.loads(listing.read_text(encoding='utf-8-sig'))
        assert index['sha'] == rev and not index['truncated']
        jobs += [(src, item) for item in index['tree'] if used(src, item['path'])]
    print(len(jobs), 'samples', round(sum(it['size'] for _, it in jobs) / 1e6), 'MB', flush=True)
    failed = []
    with ThreadPoolExecutor(5) as pool:
        futures = {pool.submit(get, s, item): item['path'] for s, item in jobs}
        for n, result in enumerate(as_completed(futures), 1):
            if result.exception():
                failed.append(futures[result])
                print(failed[-1], result.exception(), flush=True)
            if n % 50 == 0:
                print(n, '/', len(jobs), flush=True)
    if failed:
        raise RuntimeError(failed)
    print('All instruments verified.')
