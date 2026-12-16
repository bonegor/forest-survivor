"""Layer struck metal under the keys and build short stereo rooms for the quieter music."""
from functools import lru_cache

import numpy as np
from scipy import signal

RATE = 44100
# Title -> room decay time in seconds, wet level in dB relative to melodic parts.
ROOMS = {
    'Hearthward': (1.85, -14),
    'One More Ember': (2.12, -12.5),
    'Hollow Bells': (2.04, -14.5),
    'Rime Runner': (1.58, -16),
    'Banners at Dawn': (1.24, -16.5),
}
METAL = {'Bells': -5.7, 'Celesta': -9.5, 'Glacier': -11.2}


def match(source, layer, db):
    return layer * (10**(db/20) * np.sqrt(np.mean(source**2)/np.mean(layer**2)))


def room(source, decay, db):
    # First reflections from the sides reach the ears at different times.
    # After 55 ms the scattered field takes over. The top dies away first.
    t = np.arange(round(decay*RATE))/RATE
    rng = np.random.default_rng(81462)
    noise = rng.normal(size=(2, t.size))
    lows = signal.sosfilt(signal.butter(1, 1800, fs=RATE, output='sos'), noise)
    field = lows + (noise-lows) * np.exp(-13*t/decay)
    field *= np.clip((t-.038)/.037, 0, 1) * np.exp(-6.91*t/decay)
    field /= np.linalg.norm(field, axis=1, keepdims=True)
    for i, times in enumerate(((24, 35, 41, 58, 76), (29, 32, 47, 53, 71))):
        for ms, level in zip(times, (.38, -.24, .17, -.11, .13)):
            field[i, round(ms * RATE / 1000)] += level
    # Feed the room from both sides. Fold every last reflection into bar one.
    mono = source.mean(axis=0)
    send = signal.sosfilt(signal.butter(2, (225, 7100), 'bandpass', fs=RATE, output='sos'),
                          np.r_[mono[-RATE:], mono])[RATE:]
    wet = signal.oaconvolve(send[None, :], field, axes=1)
    n = mono.size
    wet[:, :wet.shape[1]-n] += wet[:, n:]
    return match(source, wet[:, :n], db)


@lru_cache(maxsize=128)
def strike(midi, bronze):
    # The hum below the strike note and two almost coincident modes near
    # the nominal give the large bell a slow beating tail.
    hz = 440 * 2**((midi-69)/12)
    modes = [(1, 1, .41), (2, .65, .21), (3.98, .30, .135), (5.43, .14, .086), (7.14, .16, .055)]
    if bronze:
        modes += [(.5, .31, .49), (2.006, .31, .29), (2.68, .25, .143), (1.49, .19, .23)]
    t = np.arange(round(1.75*RATE))/RATE
    out = sum(a * np.sin(2*np.pi*hz*f*t) * np.exp(-t/d) for f, a, d in modes if f*hz < 10000)
    return out * (1 - np.exp(-t/.0017))


def chimes(source, part):
    bronze = part['name'] == 'Bells'
    n = source.shape[1]
    result = np.zeros((2, n + 2*RATE))
    for start, duration, midi, velocity, _ in part['notes']:
        pos = round(start*RATE)
        tone = strike(midi, bronze)
        t = np.arange(tone.size)/RATE
        tone = tone * (velocity/100)**1.55 * np.exp(-np.maximum(0, t-duration)/(.43 if bronze else .22))
        pan = np.clip((midi-65)/38, -.42, .42)
        result[0, pos:pos+len(tone)] += tone * (1-pan)
        result[1, pos:pos+len(tone)] += tone * (1+pan)
    result[:, :2*RATE] += result[:, n:]
    return match(source, result[:, :n], METAL[part['name']])
