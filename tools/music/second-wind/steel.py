"""Fretted steel-string guitar from the CC0 Meta Open Sound recordings.
One performer per part, with a separate picking and muting hand on each guitar.
"""
from functools import lru_cache
from hashlib import sha256
from io import BytesIO
from itertools import combinations
import re
from urllib.request import urlopen
import zipfile

import numpy as np
from players import RATE, ROOT, source, pitch_name, estimate

URL = ('https://github.com/facebookincubator/Meta-open-sound/releases/download/'
       'meta-steel-guitar-v1.0.0/meta-open-sound-meta-steel-guitar-wav.zip')
DIGEST = 'caaa8a9c07217f4a82d1dfd9f5657c286155464b66bf4dd27797811c2558a909'
CACHE = ROOT.parent / 'steel' / 'meta-steel-guitar-wav.zip'
STRINGS = ('LowE', 'A', 'D', 'G', 'B', 'HighE')
OPEN = (40, 45, 50, 55, 59, 64)


def verify(path):
    digest = sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            digest.update(chunk)
    if digest.hexdigest() != DIGEST:
        raise ValueError(f'Unexpected Meta Steel Guitar archive checksum at {path}')


def fetch():
    if CACHE.is_file():
        verify(CACHE)
        return
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    partial = CACHE.with_suffix('.partial')
    with urlopen(URL, timeout=120) as src, partial.open('wb') as dest:
        for block in iter(lambda: src.read(1024 * 1024), b''):
            dest.write(block)
    verify(partial)
    partial.replace(CACHE)


@lru_cache(maxsize=1)
def instrument():
    if not CACHE.is_file():
        raise FileNotFoundError('Run python tools/music/second-wind/steel.py to fetch Meta Steel Guitar.')
    verify(CACHE)
    takes = {}
    with zipfile.ZipFile(CACHE) as z:
        for name in z.namelist():
            m = re.fullmatch(r'INSGuitarSteel_String(\w+)_Vel0([1-3])_(\w+)_01.wav', name)
            if m:
                note = pitch_name('_' + m[3].replace('s', '#') + '_')
                takes[STRINGS.index(m[1]), note, int(m[2])] = name
    if len(takes) != 375:
        raise ValueError('Incomplete Meta Steel Guitar library')
    return takes


@lru_cache(maxsize=160)
def take(name, key):
    # Some takes have 40 ms of pick noise, others speak immediately.
    # Place the attack, preserving the quiet sound before the string rings.
    with zipfile.ZipFile(CACHE) as z:
        wave = source(BytesIO(z.read(name)))
    mono = wave.mean(axis=1)
    power = np.mean(mono[:RATE//44*44].reshape(-1, 44)**2, axis=1)
    rise = int(np.argmax(power > power.max() * .003))
    hit = int(np.argmax(power > power.max() * .055))
    attack = min(hit, rise + 14) * 44
    pitch, _ = estimate(wave[attack:], key)
    # A couple of high fret positions have a dominant second harmonic.
    cents = ((pitch - key + 6) % 12 - 6) * 100
    if abs(cents) > 32:
        raise ValueError(f'Check tuning for {name}: {pitch}')
    # Keep a little intonation. The hardest notes sound slightly sharp.
    correction = (cents - np.clip(cents * .46, -3, 5))
    # Compensate for mic position. Blend short-term loudness with
    # peak energy so a thin note never turns into a very loud click.
    ringing = np.sqrt(np.mean(mono[attack:attack + RATE//5]**2))
    peak = np.sqrt(np.max(power))
    gain = .053 / (ringing**.74 * (peak/2.5)**.26)
    return wave[:3*RATE], attack, correction, gain


def fingering(notes):
    """Choose one playable shape per strum. Re-use the same string for a
    melodic line where possible, keeping held notes on the others ringing.
    """
    if not notes:
        return []
    groups = []
    for voice in sorted(notes):
        if not groups or voice[0] - groups[-1][0][0] > .045:
            groups.append([])
        groups[-1].append(voice)
    used = {}
    neck = 2
    ready = []
    last = -2
    for group in groups:
        group.sort(key=lambda x: x[2])
        start = min(n[0] for n in group)
        keys = [n[2] for n in group]
        if start - last > .8:
            neck = 2 if max(keys) < 70 else 6
        options = []
        for shape in combinations(range(6), len(group)):
            if not all((s, k, 1) in instrument() for s, k in zip(shape, keys)):
                continue
            frets = [k - OPEN[s] for s, k in zip(shape, keys)]
            fingers = [f for f in frets if f]
            stretch = max(fingers) - min(fingers) if fingers else 0
            if stretch > 4:
                continue
            centre = sum(fingers)/len(fingers) if fingers else neck
            # A change in position costs less after a rest. Spread
            # simultaneous notes across distinct adjacent strings.
            cost = .2*sum(frets) + 2.5 * max(0, stretch-3)**2 - frets.count(0)
            cost += .16 * (shape[-1]-shape[0]+1 - len(group))
            cost += (.76 if start - last < .31 else .37) * abs(neck-centre)
            for s, (key, end) in used.items():
                if s in shape:
                    if end > start + .03:
                        cost += min(5, 16 * (end-start))
                    if key == keys[shape.index(s)] and start - last < .28:
                        cost += .53
                elif end > start + .04 and key > OPEN[s] and fingers:
                    cost += 2 * max(0, max(abs(key - OPEN[s] - f) for f in fingers) - 3)
            options.append((cost, shape, centre))
        if not options:
            raise ValueError(f'Unplayable guitar chord at {start}: {keys}')
        _, shape, neck = min(options)
        last = start
        # A chord at zero can lose the rake before the bar line.
        # Recover the pick travel without delaying simultaneous fingerpicking.
        for s, (at, length, key, vel, _) in zip(shape, group):
            if start == 0 and len(group) >= 3:
                at = max(at, .007 * shape.index(s))
            used[s] = key, at + length
            ready.append((at, length, key, vel, s))
    return sorted(ready)


def render(notes, buffer, rng):
    n = len(buffer) - 3 * RATE
    takes = instrument()
    parts = fingering(notes)
    last = {}
    next_on = {}
    for i in range(len(parts)-1, -1, -1):
        at, dur, key, vel, s = parts[i]
        next_on[i] = last.get(s, at + dur + .7)
        last[s] = at
    previous = {}
    for i, (at, dur, key, velocity, s) in enumerate(parts):
        # The written dynamics run from p (50) through f (95). Accent a
        # repeated note by changing the stroke, never doubling the sample.
        force = velocity + rng.normal(0, 3.5)
        layer = 1 if force < 66 else 3 if force > 88 else 2
        if previous.get(s) == (key, layer) and 68 < force < 85:
            layer = 3 if force > 79 else 1
        previous[s] = key, layer
        src, offset, cents, gain = take(takes[s, key, layer], key)
        cents += rng.uniform(-2.2, 2.2)
        gain *= 10**(((velocity-80)*.14 + (layer-2)*.85 + rng.uniform(-.72,.72))/20)
        # A hard mute on a repeated string and a longer open chord
        # release. The other five strings can ring into the next pick.
        release = (.13 if key == OPEN[s] else .082) * rng.uniform(.86, 1.16)
        until = next_on[i] - at
        if dur + release > until:
            release = min(.055, until * .39)
            dur = min(dur, until-release)
        length = min(len(src)-offset-4, round(RATE*(dur+release)))
        if length <= 0:
            raise ValueError(f'Two notes on string {s} at {at}')
        fade = min(length, max(1, round(release * RATE)))
        # Retain the pick transient and subtle tuning variation while
        # keeping the duration and end of the phrase on the written grid.
        ratio = 2 ** (-cents / 1200)
        anchor = round(offset / ratio)
        index = np.arange(min(anchor + length, int((len(src)-1)/ratio))) * ratio
        # A long fretted note gets a little finger vibrato once its
        # attack has settled. Keep the open strings ringing straight.
        if key > OPEN[s] and key >= 58 and dur >= .34:
            t = (np.arange(len(index)) - anchor) / RATE
            push = np.clip((t-.085) / .16, 0, 1) * np.clip((dur-t) / .08, 0, 1)
            rate = 5.25 + .42*np.sin(i*1.23)
            index += 5.2 * push * np.sin(2*np.pi*t*rate)
        left = index.astype(int)
        frac = (index-left).astype('f')[:,None]
        wave = (src[left]*(1-frac) + src[left+1]*frac) * gain
        # Slur the quiet end of a two-note run. The fretting hand
        # sounds the next note without another full pick attack.
        if i and key != OPEN[s]:
            start, hold, prev, weight, string = parts[i-1]
            if (s == string and 0 < abs(key-prev) <= 3 and velocity < weight - 4
                    and start+hold > at-.028 and dur <= .27):
                onset = min(len(wave), anchor + round(.024*RATE))
                wave[:onset] *= np.linspace(.18, .98, onset)[:,None]
        wave[:32] *= np.linspace(0, 1, 32)[:,None]
        wave[-fade:] *= (.5 + .5*np.cos(np.linspace(0, np.pi, fade)))[:,None]
        begin = round(at * RATE) - anchor
        if begin < 0:
            buffer[n+begin:n] += wave[:-begin]
            wave = wave[-begin:]
            begin = 0
        buffer[begin:begin+len(wave)] += wave


if __name__ == '__main__':
    fetch()
    print(CACHE, len(instrument()), 'verified takes')
