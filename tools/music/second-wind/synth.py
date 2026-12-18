"""Oscillators and percussion for Second Wind. No recordings or prefabricated loops."""
import numpy as np
from scipy import signal
from players import freq, RATE

TAU = np.pi * 2
PERC = {'kick', 'snap', 'hat', 'wash', 'break', 'sweep', 'down', 'floor'}
BASSES = {'felt', 'drive', 'growl', 'pluck', 'round'}


def filter_sound(a, hz, kind='lowpass', order=2):
    return signal.sosfilt(signal.butter(order, hz, fs=RATE, btype=kind, output='sos'), a)


def saw(x):
    # Polynomial band limitation on each side of the wrap.
    t = x % 1
    step = (x[-1] - x[0]) / (len(x) - 1)
    return 2*t-1 + np.maximum(1 - t/step, 0)**2 - np.maximum(1 - (1-t)/step, 0)**2


def drum(sound, midi, duration, count, rng):
    n = {'kick': .55, 'snap': .47, 'hat': .26, 'wash': 1.65, 'floor': .85, 'break': .75}.get(sound, duration)
    t = np.arange(max(12, round(n*RATE))) / RATE
    noise = rng.normal(size=t.size)
    if sound == 'kick':
        # The beater, a little cone movement and a fast drop to the tuning.
        f = freq(midi)
        p = TAU*(f*t + .93*(1-np.exp(-t*79)) + .62*(1-np.exp(-t*270)))
        y = np.sin(p)*np.exp(-t * (13 if duration < .12 else 10))
        y += .20*np.sin(p*2)*np.exp(-t*20)
        y += (.17*noise + .22*np.sin(23*p))*np.exp(-t*396)
        y += .11*filter_sound(noise, (1800, 5200), 'bandpass')*np.exp(-t*144)
        y = np.tanh(1.85*y)*.68
    elif sound in ('snap', 'break', 'floor'):
        p = TAU*(freq(midi)*t + 1.06*(1-np.exp(-t*71)))
        if sound == 'floor':
            y = np.sin(p)*np.exp(-t*7) + .36*np.sin(p*1.54)*np.exp(-t*11)
            y += filter_sound(noise, (170, 3900), 'bandpass') * .6*np.exp(-t*80)
        else:
            body = .67*np.sin(p)*np.exp(-t*19) + .32*np.sin(p*1.5)*np.exp(-t*39)
            wire = filter_sound(noise, (1350, 10800), 'bandpass')
            brush = filter_sound(noise, (590, 5300), 'bandpass') * (1 - np.exp(-t*190))
            if sound == 'snap':
                tail = .58*wire*np.exp(-t*18) + .43*brush*np.exp(-t*12)
            else:
                tail = .51*brush*np.exp(-t*8) + .31*wire*np.exp(-t*13)
            # Edge of the snare head. Vary the stick angle between hits.
            crack = filter_sound(noise, (1700, 7100), 'bandpass') * np.exp(-t*67)
            y = np.tanh((body*1.12 + tail*.86 + crack*rng.uniform(.31, .55))*1.29)
    elif sound in ('hat', 'wash'):
        rat = rng.uniform(.98, 1.02)
        ring = sum(np.sign(np.sin(TAU*f*rat*t)) for f in (351, 443, 556, 603, 801, 875))
        air = filter_sound(noise + ring*.13, (5950, 15600), 'bandpass')
        openness = .055 if midi > 44 else .018
        y = air * (np.exp(-t/.29)*.57 if sound == 'wash' else np.exp(-t/openness))
    else:
        u = t / n
        if sound == 'down':
            u = 1-u
        y = filter_sound(noise, (350, 11000), 'bandpass')
        y *= .29*(.4 + u*.6) * u**2.5
        y += .038*np.sin(TAU*freq(midi)*n*u*(1+u*.88))*u**3
        y *= np.clip((1-u)*30, 0, 1)
    y *= np.minimum(t*2200, 1) * np.minimum((n-t)*140, 1)
    return np.column_stack((y, y))


def glacier(f, duration, rng):
    """Frostfell lead. Keep the centre solid and let the upper strings
    of the chord spread. The bright attack closes into a rounder vowel.
    """
    t = np.arange(round((duration + .235) * RATE)) / RATE
    drift = rng.uniform(.68, 1.18)
    flex = np.sin(TAU*(4.7 + .28*drift)*t) * np.clip((t-.19)*5, 0, 1)
    p = f * (t - .00032*(1-np.exp(-47*t)) + .00019*flex)
    voices = []
    centre = -.51*np.sin(TAU*p) - .26*np.sin(np.pi*p)
    for side in (-1, 1):
        pool = np.zeros_like(p)
        for cents, weight in ((2.5,.57), (-6,.48), (11.4,.4), (-15.7,.29)):
            waver = .046*np.sin(TAU * drift * t + rng.uniform(0, TAU))
            phase = p * 2**(side * cents / 1200) + waver + rng.uniform(-.17,.17)
            pool += weight * saw(phase)
        # Keep the air high on the first pick. Let it fall away quickly
        # while the body holds through the backbeat.
        bright = filter_sound(pool, 5900)
        warm = filter_sound(pool, min(3150,1150+1.6*f))
        splash = .72*np.exp(-t*9) + .11*np.sin(9*t)
        voice = np.tanh(.94*(centre + warm + (bright-warm)*splash))
        voices.append(voice * (.89+.11*np.exp(-t*11)))
    return np.column_stack(voices) * gate(t, .012, duration, .235)[:, None]


def tone(kind, f, duration, rng):
    if kind == 'glacier':
        return glacier(f, duration, rng)
    pad = kind in ('aura', 'dust')
    low = kind in BASSES
    rel = .086 if low else .72 if pad else .37 if kind in ('ice', 'key', 'wire') else .141
    t = np.arange(round((duration+rel)*RATE)) / RATE
    vib = (.19 / 12) * np.clip((t-.186)*4, 0, 1)*np.sin(TAU*rng.uniform(4.7,5.6)*t)
    a = .003
    if low:
        p = TAU*(f*t + .021*(1-np.exp(-t*74)))
        sine = np.sin(p)
        if kind == 'felt':
            y = sine + .21*np.sin(p*2)
        elif kind == 'round':
            y = np.sin(p + 1.7*np.exp(-t*23)*np.sin(p*2)) + .35*sine
            y *= .64+.36*np.exp(-t*8)
        elif kind == 'pluck':
            y = sine + (.14 + np.exp(-t*15)*.64)*np.sin(2*p+np.exp(-t*8)*np.sin(3*p))
            y += .23*np.sin(3*p)*np.exp(-t*21)
            y *= .46 + .54*np.exp(-t*10)
        else:
            overtone = saw(f*t*2.013) + saw(f*t*1.985 + .048)
            drive = kind == 'drive'
            amp = .58 if drive else 1.22
            y = np.tanh(amp * (sine - overtone*(1.7 + .48*np.sin(t*21))))
            y = filter_sound(y, 620 if drive else 1210) + sine*.76
        return np.column_stack([y, y]) * gate(t, a, duration, rel)[:, None]
    # Only the hammered and plucked voices start above pitch. A fixed
    # pitch scoop on every fast lead note made runs sound out of tune.
    strike = .00055 if kind in ('ice', 'key', 'wire') else 0
    p = f * (t + strike * (1-np.exp(-91*t)))
    if kind in ('ice', 'key', 'wire'):
        # Bell tine, two-op reed and glass pluck.
        p *= TAU
        ratio, index, decay = {'ice': (3.987, 1.74, 3.2), 'key': (2., .94, 6), 'wire': (1., 2.96, 11)}[kind]
        y = np.sin(p + index*np.exp(-t*decay)*np.sin(p*ratio))
        y += .20*np.sin(p*2.003)*np.exp(-t*4)
        y *= .15 + .85*np.exp(-t*decay*.88)
        return np.column_stack([y, y]) * gate(t, a, duration, rel)[:, None]
    p += f * np.cumsum(vib) / RATE * (.36 if pad else .66)
    if kind == 'aura':
        a = min(.18, duration*.45)
    if kind == 'reed':
        a = .012
    stereo = []
    for side in (-1, 1):
        if kind == 'spark':
            y = saw(p) - saw(p + .26 + .071*np.cos(t*7))
            y = filter_sound(y, 2800)*.62 + .39*np.sin(TAU*p)
            y *= .48 + .52*np.exp(-t*12)
        elif kind == 'ocarina':
            y = np.sin(TAU*p) + .22*np.sin(TAU*p*2.002) + .20*np.sin(TAU*p*3.004)
            y += .05*filter_sound(rng.normal(size=len(p)), (2000, 7200), 'bandpass')
            a = .017
        elif kind == 'vault':
            y = .4*np.sin(TAU*p) + .86*np.sin(TAU*p + .50*np.sin(TAU*1.998*p))
        elif kind in ('sail', 'dust', 'aura', 'glide'):
            if kind == 'glide':
                p2 = p - .00081*f * (1-np.exp(-t*28))
            else:
                p2 = p
            y = saw(p2) + .58*saw(p2*(1+.0031*side)+.18)
            y += .44*saw(p2*(1-.0065*side)+.68) + .27*saw(p2*(1+.0092*side)+.31)
            y = filter_sound(y, {'sail':3400,'dust':2200,'aura':1560,'glide':3600}[kind])
            if not pad:
                # The lead comes to the front with a soft second harmonic.
                # Let the top of a long note settle before the next answer.
                y -= np.sin(TAU*p2)*.52
                y += .18*saw(p2*2+.09) * np.exp(-t*6)
                y *= .81 + .19*np.exp(-t*9)
                a = .009
            if kind == 'dust':
                y *= .23+.77*np.exp(-t*9)
        else:
            raise ValueError(kind)
        stereo.append(y*gate(t, a, duration, rel))
    return np.column_stack(stereo)


def gate(t, attack, duration, release):
    return np.clip(t/attack, 0, 1) * np.exp(-np.maximum(t-duration, 0) * (6.6/release)) * np.minimum(1, (t[-1]-t)*350)


def render(kind, midi, velocity, duration, count, rng):
    if kind in PERC:
        note = drum(kind, midi, duration, count, rng)
    else:
        note = tone(kind, freq(midi), duration, rng)
    return (note * (.19 * (velocity/108)**1.43)).astype('f'), 0
