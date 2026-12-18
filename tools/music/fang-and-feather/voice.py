"""Small acoustic ensemble. Fit the consonant ahead of the beat and join slurred notes."""
from fractions import Fraction
from functools import lru_cache
import json
import math
import re
import numpy as np
from scipy import signal

from instruments import RATE, PITCHED, OUT

FOLDER = OUT / 'calibrated'
INDEX = json.loads((FOLDER/'details.json').read_text('utf8'))
TWOPI = 2*np.pi
WIND = {'bass', 'pipe', 'clay', 'sax', 'tenor', 'harpblow'}
BOW = {'wine', 'fiddle', 'bow'}
PLUCK = {'harp', 'kalimba', 'lute', 'mbira', 'cither', 'vibes', 'balafon', 'upright'}

# Short and long hits, cross-stick, accents and alternate heads. Only full single hits here.
PATCH = {
    'bassdrum': ('boom', 'drum_hit_mf|drum_hit_f'),
    'big': ('boom', 'drum_hit_ff'),
    'boxlow': ('box', 'hit1'), 'boxtop': ('box', 'hit3'),
    'boxmid': ('box', 'hit2'), 'iron': ('gong', 'gong_mf|gong_p'),
    'rough': ('rough', 'HitSN'), 'break': ('dry', 'HitSN'),
    'snap': ('fast', 'HitSN'), 'rim': ('dry', 'Xstick'),
    'stick': ('fast', 'stick'), 'wire': ('rough', 'HitNS'),
    'slap': ('fast', 'rimshot'), 'tom': ('low', 'HitS'), 'rack': ('high', 'HitS'),
    'log': ('log', 'DrumLo'), 'wood': ('log', 'DrumHi'),
    'skin': ('conga', 'Conga_HitN'), 'fist': ('conga', 'Tumba_HitN'),
    'tip': ('bongo', 'H_Hit1'), 'heel': ('bongo', 'L_Hit1'),
    'mute': ('bongo', 'H_HitMuted'), 'pop': ('conga', 'Quinto_HitN'),
    'sizzle': ('hat', 'HitO_'), 'hat': ('hat', 'HitC_'), 'pedal': ('hat', 'Close'),
    'loose': ('hat', 'HitLoose'), 'ride': ('swell', 'hit_stick'),
    'seed': ('shaker', 'Shake1U'), 'sand': ('shaker', 'Shake1D'),
    'scrape': ('guiro', 'Fast'), 'bell': ('chime', 'HB_'),
    'crash': ('crash', '2_f1|2_fff1|2_mp1'), 'wave': ('swell', 'cresc_1.5'),
}
TIME = {
    'bassdrum': .51, 'big': 1.26, 'boxlow': .21, 'boxtop': .18, 'boxmid': .19,
    'iron': 3.65, 'rough': .38, 'break': .27, 'snap': .23, 'rim': .23, 'stick': .1,
    'wire': .25, 'slap': .17, 'tom': .43, 'rack': .29, 'log': .22, 'wood': .16,
    'skin': .25, 'fist': .31, 'tip': .17, 'heel': .22, 'mute': .12, 'pop': .17,
    'sizzle': .235, 'hat': .084, 'pedal': .09, 'loose': .15, 'ride': .48, 'seed': .092,
    'sand': .128, 'scrape': .26, 'bell': .9, 'crash': 1.96, 'wave': 1.47
}


def hz(n):
    return 440*2**((n-69)/12)


def frames(sec):
    return round(RATE*sec)


def amp(db):
    return 10**(db*.05)


def tvec(duration):
    return np.arange(frames(duration))/RATE


def filters(x, lo=0, hi=0, n=2):
    if lo:
        x = signal.sosfilt(signal.butter(n, lo, fs=RATE, btype='high', output='sos'), x)
    if hi:
        x = signal.sosfilt(signal.butter(n, hi, fs=RATE, output='sos'), x)
    return x.astype('f')


def fade(x, att=.001, rel=.026):
    a = min(len(x), max(1, frames(att)))
    r = min(len(x), max(1, frames(rel)))
    x[:a] *= .5 - .5*np.cos(np.linspace(0,np.pi,a))
    x[-r:] *= .5 + .5*np.cos(np.linspace(0,np.pi,r))
    return x


@lru_cache(maxsize=256)
def region(name):
    return np.load(FOLDER/(name+'.npy'), mmap_mode='r')


@lru_cache(maxsize=430)
def transposed(name, pitch, maxlen):
    x = region(name)
    ratio = 2**(pitch/1200)
    a = Fraction(1./ratio).limit_denominator(240)
    count = min(len(x), int(ratio*RATE*maxlen) + 32)
    return signal.resample_poly(x[:count], a.numerator, a.denominator).astype('f')


@lru_cache(maxsize=80)
def pool(patch):
    key, filt = PATCH[patch]
    data = [v for v in INDEX[key] if re.search(filt, v[0])]
    if not data:
        raise ValueError(patch)
    return data


def pick(group, velocity, rr):
    lo = min(t[2] for t in group)
    hi = max(t[2] for t in group)
    target = np.clip((velocity-42)/68, 0, 1)*(hi-lo)+lo
    dif = min(abs(t[2]-target) for t in group)
    takes = [t for t in group if abs(t[2]-target) <= dif+.075]
    return takes[rr%len(takes)]


def drum(patch, vel, rr, cents=0, seconds=None):
    take = pick(pool(patch), vel, rr)
    length = seconds or TIME[patch]
    dx = (0, -17, 7, -9, 15, -3)[rr%6] if patch not in ('bassdrum','big','break','snap') else (0,-5,2)[rr%3]
    x = transposed(take[0], round(cents+dx), math.ceil(length*4)/4+.1)[:frames(length)].copy()
    return fade(x, .00065, min(length*.38, .2))


def perform(key, note, dur, vel, rr, bend=0., slur=False, cents=0):
    # The short articulation is its own performance, with distinct tonguing.
    cut = not slur and (key+'.cut' in INDEX) and dur < .138
    if key == 'fiddle' and dur < .157:
        key = 'ghost'
    takes = INDEX[key + '.cut' if cut else key]
    closest = min(abs(note-round(d[1])) for d in takes)
    cand = [d for d in takes if abs(note-round(d[1])) == closest]
    # Avoid notes breaking up on the same pair of samples in a trill.
    if len(set(round(d[1]) for d in cand)) > 1:
        target = sorted(set(round(d[1]) for d in cand))[rr%2]
        cand = [d for d in cand if round(d[1]) == target]
    name, src, _, _ = pick(cand, vel, rr)
    drift = (0, -2, 1, -3, 3, 0, 1)[rr%7]
    cents0 = round(100*(note-src)+cents+drift)
    att, rel, pre = .003, .064, .004
    if key in WIND:
        att, rel, pre = (.019, .064, .022) if slur else (.004, .064, .016)
    elif key in BOW:
        att, rel, pre = .046, .14, .048
    elif key == 'ghost':
        att, rel, pre = .012, .075, .017
    elif key in PLUCK:
        att, rel, pre = .0014, min(.42, .075+dur*.46), .004
    elif key == 'organ':
        att, rel, pre = .017, .14, .028
    length = frames(dur + rel + pre)
    maxlen = math.ceil((dur + rel + pre+.1)*2)/2
    raw = transposed(name, cents0, maxlen)
    # Enter the new wind note after the tongue when the same breath continues.
    if slur and key in WIND and len(raw) > length+frames(.088):
        raw = raw[frames(.074):]
    if bend or (slur and key in WIND):
        t = np.arange(min(len(raw)-1,length))/RATE
        # The fingering moves fast at first and settles gently. Cubic interpolation
        # avoids smearing the top partials of bowed and plucked instruments.
        curve = bend * np.maximum(0, 1-t / min(.131, .04+dur*.29))**2
        if key in WIND:
            curve += (.05 if slur else .026) * np.sin(33*t+.91*rr) * np.minimum(1, t*3)
        idx = np.cumsum(2**(curve/12))
        idx = idx[idx < len(raw)-2]
        a = idx.astype('i')
        f = (idx - a).astype('f')
        p, q, r, s = raw[np.maximum(0,a-1)], raw[a], raw[a+1], raw[a+2]
        x = q+.5*f*(r-p+f*(2*p-5*q+4*r-s+f*(-p+3*q-3*r+s)))
    else:
        x = raw[:length].copy()
    if not len(x):
        raise ValueError(name)
    if key in WIND and not cut:
        # Crescendo into the middle of held notes, relax into the breath.
        x *= np.interp(np.linspace(0,1,len(x)), [0,.16,.54,.91,1], [.77,.92,1.08,.82,.6])
    if key in ('bow', 'wine') and len(x) < frames(.2):
        x *= 1.4
    x = fade(x, att, min(rel,len(x)/RATE*.49))
    return x, pre
