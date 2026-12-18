"""Fetch only the pinned CC0 performances for Fang & Feather from VCSL."""
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from time import sleep
from urllib.request import urlopen
from urllib.parse import quote

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'out' / HERE.name
TAKES = json.loads((HERE / 'takes.json').read_text('utf8'))
VCSL = 'https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/'


def get(key, name, sha):
    source = TAKES[key][0] + '/' + name + '.wav'
    path = OUT / 'samples' / key / (name + '.wav')
    if not path.resolve().is_relative_to(OUT.resolve()):
        raise ValueError(source)

    def verify(data):
        return data.startswith(b'RIFF') and hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == sha

    if path.exists() and verify(path.read_bytes()):
        return
    for attempt in range(5):
        try:
            with urlopen(VCSL + quote(source), timeout=50) as stream:
                raw = stream.read()
            if not verify(raw):
                raise ValueError(source)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
            return
        except (ValueError, OSError):
            if attempt == 4:
                raise
            sleep(2**attempt)


if __name__ == '__main__':
    failed = []
    with ThreadPoolExecutor(6) as pool:
        futures = {pool.submit(get, key, name, sha): name for key, (_, takes) in TAKES.items()
                   for name, sha in takes.items()}
        for n, result in enumerate(as_completed(futures), 1):
            if result.exception():
                failed.append(futures[result])
                print(failed[-1], result.exception(), flush=True)
            if n % 50 == 0:
                print(n, '/', len(futures), flush=True)
    if failed:
        raise RuntimeError(failed)
    print('Verified', len(futures), 'source recordings.')
