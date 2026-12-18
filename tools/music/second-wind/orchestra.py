"""Stereo instrument performance, with distinct resonances, articulation and dynamics."""
from collections import defaultdict
from fractions import Fraction
from functools import lru_cache
import json

import numpy as np
from scipy import signal
from players import ROOT, INDEX, RATE, SECTIONS, SUSTAIN, STRINGS, UNPITCHED, PEDAL, source


@lru_cache(maxsize=1)
def orchestra():
    records = json.loads(INDEX.read_text())
    out = {}
    for part in SECTIONS.keys() | UNPITCHED.keys():
        rows = [r for r in records if r['part'] == part and r['level'] > .00008]
        if not rows:
            raise ValueError(f'No recordings found for {part}')
        # A few brass and bass takes speak more strongly at the octave.
        # Infer the numbering convention from the entire section.
        octave = round(np.median([(r['measured'] - r['midi'])/12 for r in rows])) if part in SECTIONS else 0
        pitches = defaultdict(lambda: defaultdict(list))
        for take in rows:
            key = take['midi'] + octave * 12 if part in SECTIONS else 60
            take['root'] = key
            pitches[key][take['velocity']].append(take)
        out[part] = pitches
    return out


@lru_cache(maxsize=48)
def raw(path):
    return source(ROOT / path)


@lru_cache(maxsize=100)
def pitched(path, ratio, lead):
    src = raw(path)
    # Keep a little sound on the near side of the anchor to avoid clipping a bow.
    first = max(0, lead - 4700)
    ratio = Fraction(ratio).limit_denominator(520)
    wave = signal.resample_poly(src[first:], ratio.numerator, ratio.denominator, axis=0)
    return wave, round((lead - first) * ratio)


def perform(part, midi, velocity, duration, count, rng):
    # Release the bow and allow the brass players to tongue a short
    # note. A truncated 110 ms sustain can otherwise be mostly breath.
    short = {'horn':'call', 'brass':'stab', 'bone':'punch', 'strings':'bows',
             'viola':'middle', 'cello':'low', 'fiddle':'chop', 'whistle':'tongue'}
    # The flute staccatos start at concert A4. Below that, keep the
    # low flute's natural attack. Slower notes have time to bloom.
    if part == 'flute' and midi >= 69 and duration < .147:
        part = 'pipe'
    if part in short and duration < (.16 if part in STRINGS else .18):
        part = short[part]
    patches = orchestra()[part]
    pitch = midi if part in SECTIONS else 60
    keys = sorted(patches, key=lambda x: abs(pitch-x))
    # A repeated short bow can come from the neighbouring string, as well as a different take.
    key = keys[0]
    if part in SECTIONS and part not in PEDAL and len(keys) > 1 and abs(pitch-keys[1]) <= 2 and rng.random() < .18:
        key = keys[1]
    bank = patches[key]
    layers = sorted(bank)
    f = (velocity - 34 + rng.uniform(-5, 5)) / 84
    i = int(np.clip(round(f * (len(layers) - 1)), 0, len(layers)-1))
    choices = bank[layers[i]]
    r = choices[count % len(choices)]
    correction = 0
    if part in SECTIONS:
        deviation = (r['measured'] - key + 6) % 12 - 6
        if abs(deviation) < .43:
            correction = deviation * (.85 if part in SUSTAIN | PEDAL else .50)
    # Use small discrete variations so repeated notes do not phase-lock.
    if part in UNPITCHED:
        pitch += (midi - 60) + (.0, .13, -.09, .04)[count % 4]
    elif part not in PEDAL:
        pitch += (0, .022, -.026)[count % 3]
    ratio = 2 ** ((key + correction - pitch) / 12)
    take, ahead = pitched(r['path'], round(ratio, 6), r['anchor'])
    length = max(180, round(duration * RATE)) + ahead
    if part in SUSTAIN:
        release = round(RATE * (.14 if part in STRINGS else .09))
    elif part in PEDAL:
        release = round(RATE * (.39 if part in ('piano', 'harp', 'chime') else .23))
    elif part in UNPITCHED:
        release = round(RATE * (2 if part in ('boom', 'crash', 'anvil') else .39))
    else:
        release = round(RATE * .105)
    wave = take[:length + release].copy()
    # Dynamics are relative to the body of each take. Prevent soft velocity
    # layers with a long inhale from hitting harder than an accented note.
    energy = max(r['level'], np.max(abs(wave)) / (11 if part not in SUSTAIN else 6))
    wave *= (.105 / energy) * (velocity / 108)**1.73
    onset = min(len(wave), 175 if part in SUSTAIN else 27)
    wave[:onset] *= np.linspace(0, 1, onset, dtype=np.float32)[:, None]
    if part in SUSTAIN:
        # Crescendo into the vowel of long notes. Leave the start of short
        # articulations crisp. Section samples have their own natural vibrato.
        if duration > .36:
            crest = rng.uniform(.38,.62)
            wave *= np.interp(np.arange(len(wave)), [ahead, ahead + (length-ahead)*crest, length*.8, length],
                              [.81, 1.07, 1.01, .82]).astype('f')[:, None]
        if len(wave) > length:
            wave[length:] *= np.cos(np.linspace(0, np.pi/2, len(wave)-length, dtype='f'))[:, None]**2
    elif len(wave) > length:
        wave[length:] *= np.exp(np.linspace(0, -5, len(wave)-length, dtype='f'))[:, None]
    tail = min(len(wave), 700)
    wave[-tail:] *= np.linspace(1, 0, tail, dtype='f')[:, None]
    return wave, ahead
