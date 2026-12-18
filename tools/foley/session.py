"""Mono game effects built at 44.1 kHz from raw recordings. Times in seconds."""
from functools import lru_cache
from pathlib import Path
import hashlib
import json
import math
import urllib.request
import warnings

import numpy as np
from scipy import signal
from scipy.io import wavfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'output/strike'
RAW = OUT / 'raw'
RATE = 44100
USED = set()


def fetch():
    RAW.mkdir(parents=True, exist_ok=True)
    for name, info in json.loads((HERE / 'sources.json').read_text('utf8')).items():
        path = RAW / (name + '.wav')
        if not path.exists():
            print('Reading', name, flush=True)
            data = urllib.request.urlopen(info['wav'], timeout=90).read()
            if hashlib.sha256(data).hexdigest() != info['sha256']:
                raise ValueError(f'Source changed: {name}')
            path.write_bytes(data)
        elif hashlib.sha256(path.read_bytes()).hexdigest() != info['sha256']:
            raise ValueError(f'Check your local copy of {name}')


@lru_cache(maxsize=24)
def source(name):
    with warnings.catch_warnings():
        warnings.filterwarnings('ignore', category=wavfile.WavFileWarning)
        return wavfile.read(RAW / (name + '.wav'), mmap=False)


def frames(t):
    return int(round(t * RATE))


def amp(dB):
    return 10 ** (dB / 20)


def band(x, lo, hi):
    if lo:
        x = signal.sosfilt(signal.butter(2, lo, 'highpass', fs=RATE, output='sos'), x)
    if hi:
        x = signal.sosfilt(signal.butter(2, hi, 'lowpass', fs=RATE, output='sos'), x)
    return x


def loud(x, window=.04):
    # Max sliding RMS. A partial window is padded with silence.
    w = frames(window)
    if len(x) <= w:
        return np.sqrt(np.dot(x, x) / w)
    p = np.cumsum(np.pad(x*x, (1, 0)))
    return math.sqrt(np.max(p[w:] - p[:-w]) / w)


def fade(x, att, rel):
    a, r = (min(len(x), max(1, frames(t))) for t in (att, rel))
    x[:a] *= np.sin(np.linspace(0, math.pi/2, a)) ** 2
    x[-r:] *= np.sin(np.linspace(math.pi/2, 0, r)) ** 2
    x[-1] = x[0] = 0
    return x


@lru_cache(maxsize=384)
def cut(name, start, duration, ratio):
    rate, audio = source(name)
    x = audio[round(rate*start):round(rate*(start + duration * ratio))].astype(np.float64)
    if x.ndim > 1:
        x = x.mean(axis=1)
    if not len(x) or not np.max(np.abs(x)):
        raise ValueError((name, start, duration))
    x -= np.mean(x)
    # Pad the ends so speed changes don't wrap the tail onto the attack.
    pad = round(.012*rate)
    y = signal.resample(np.pad(x, pad), frames((len(x) + 2*pad)/rate/ratio))
    offset = frames(pad/rate/ratio)
    return y[offset:offset+frames(len(x)/rate/ratio)]


class Take:
    def __init__(self, name, take):
        self.name, self.n = name, take
        seed = hashlib.sha256(f'{name}-{take}'.encode()).digest()[:8]
        self.rng = np.random.default_rng(int.from_bytes(seed, 'little'))
        self.x = np.zeros(frames(3))
        self.end = 0

    def add(self, x, at, db, lo, hi, att, rel):
        x = fade(band(x, lo, hi), att, rel)
        volume = loud(x)
        if volume < 1e-8:
            raise ValueError('Silent layer: ' + self.name)
        i = frames(at)
        self.x[i:i+len(x)] += x * amp(db) / volume
        self.end = max(self.end, i + len(x))
        return self

    def play(self, sample, at=0, db=0, speed=1, dur=.22, *, lo=70, hi=13000,
             att=.001, rel=None, reverse=False, alt=0, peak=None, bend=1.):
        """One recording or a set of real alternate takes. Optionally align the swish crest."""
        if isinstance(sample, list):
            sample = sample[(self.n + alt) % len(sample)]
        name, start = sample
        USED.add(name)
        x = cut(name, start, dur, round(speed, 4))
        if reverse:
            x = x[::-1]
        if bend != 1.:
            # A change in playback rate over a stroke, e.g. the bore
            # dropping in pitch as the air pressure falls in a horn.
            i = np.arange(len(x))
            u = i / len(x)
            x = np.interp(i * (1 + (bend-1) * u * (.85-u*.28)), i, x, right=0.)
        if peak is not None:
            e = np.cumsum(np.pad(x*x, (1, 0)))
            w = frames(.018)
            i = np.argmax(e[w:] - e[:-w]) + w//2
            x = x[max(0, i - frames(peak)):]
        return self.add(x.copy(), at, db, lo, hi, att, min(.072, len(x)/RATE*.36) if rel is None else rel)

    def air(self, at, db, dur, hz, end, rise=.3, width=.6):
        # Turbulence in three overlapping bands. Each layer has a new noise bed.
        t = np.linspace(0, 1, frames(dur))
        y = np.zeros(len(t))
        for u in (0, .5, 1):
            f = hz*(end/hz)**u
            noise = self.rng.normal(size=len(t))
            z = band(noise, f*(1-width), f*(1+width))
            y += z * np.maximum(0, 1 - abs(t-u)*2)**.7 / np.sqrt(f)
        y *= np.interp(t, [0, rise, .84, 1], [0, 1, .14, 0])**1.4
        return self.add(y, at, db, 50, 16500, .001, .01)

    def thump(self, at=0, db=-5, hz=135, dur=.115):
        t = np.arange(frames(dur)) / RATE
        y = np.sin(2*np.pi*hz*(.46*t+.017*(1-np.exp(-43*t)))) * np.exp(-3.1*t/dur)
        return self.add(y, at, db, 33, 1000, .003, .03)

    def modes(self, at, db, dur, hz, ratios, *, drop=.004, rise=.0015):
        """A struck body with inharmonic modes and independently damped high partials."""
        t = np.arange(frames(dur))/RATE
        u = t/dur
        y = np.zeros_like(u)
        for i, ratio in enumerate(ratios):
            f = ratio * hz * self.rng.uniform(.997, 1.003)
            if f >= 17000:
                continue
            phase = f * (t + drop*.019*(1-np.exp(-t/.019)))
            y += np.sin(2*np.pi*phase) * np.exp(-(3.7+.51*i)*u) / (1+.55*i)
        return self.add(y, at, db, 35, 15500, rise, .016)

    def finish(self, db=-20, room=.075, limit=.51):
        x = band(self.x[:self.end], 42, 16300)
        if room:
            t = np.arange(frames(room))/RATE
            ir = self.rng.normal(size=len(t))*np.exp(-5*t/room)
            ir[:frames(.0075)] = 0
            ir = band(ir, 230, 6350)
            ir *= .132 / np.linalg.norm(ir)
            ir[0] = 1
            x = signal.fftconvolve(x, ir)
        # Keep transients intact while fitting both low thuds and brittle metallic hits.
        high = band(x, 1750, None)
        level = max(loud(x), .91 * loud(x + .49*high))
        x *= amp(db) / level
        y = np.tanh(x / limit) * limit
        return fade(y, .0005, .014).astype('float32')

    def space(self, length=.69, level=-10):
        # A diffuse return for distant calls. Leave the attack and its
        # direction clear, with the first reflection after 41 ms.
        t = np.arange(frames(length))/RATE
        ir = band(self.rng.normal(size=len(t)), 153, 3890)
        ir *= np.exp(-5*t/length)
        ir[t < .041] = 0
        ir *= amp(level) / np.linalg.norm(ir)
        tail = signal.fftconvolve(self.x[:self.end], ir)
        self.end = min(len(tail), len(self.x))
        self.x[:self.end] += tail[:self.end]


def takes(name, *times):
    return [(name, t) for t in times]
