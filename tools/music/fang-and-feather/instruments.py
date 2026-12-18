"""Condition original VCSL microphone takes. All note labels below use scientific pitch."""
import math
import re
import warnings

import numpy as np
from scipy import signal
from scipy.io import wavfile
from fetch import OUT, TAKES

RATE = 44100
PITCHED = list(TAKES)[:list(TAKES).index('box')] + ['bow', 'vibes']
VIBRATO = {'bass', 'pipe', 'clay', 'sax', 'tenor', 'harpblow', 'fiddle'}
PERC = set(TAKES) - set(PITCHED)
NOTES = 'C C# D D# E F F# G G# A A# B'.split()
NOTE = re.compile(r'_([A-G]#?)(\d)(?:_|$)')
VEL = re.compile(r'_vl?(\d)(?:_|$)')


def note_number(name):
    m = NOTE.search(name)
    return 12*(1+int(m[2]))+NOTES.index(m[1]) if m else None


def read(key, name):
    with warnings.catch_warnings():
        warnings.filterwarnings('ignore', category=wavfile.WavFileWarning)
        rate, x = wavfile.read(OUT / 'samples' / key / (name+'.wav'))
    x = x.astype('f')
    if x.ndim > 1:
        x = x.mean(axis=1)
    if rate != RATE:
        d = math.gcd(rate, RATE)
        x = signal.resample_poly(x, RATE//d, rate//d)
    x = x / max(float(abs(x).max()), 1e-8)
    return x


def strongest(x, window=.04):
    # Mean energy in 5 ms buckets. A loud consonant should not set the level of a whole note.
    size = int(.005*RATE)
    n = len(x) // size
    y = (x[:n*size].reshape(n, size)**2).mean(axis=1)
    count = min(n, max(1, round(window/.005)))
    rms = np.sqrt(np.convolve(y, np.ones(count)/count, mode='valid'))
    return float(np.max(rms)), int(np.argmax(rms)*size)


def onset(x, key):
    # Align to the leading edge of the player, allowing a few milliseconds of pick or breath.
    size = 44
    energy = (x[:len(x)//size*size].reshape(-1, size)**2).mean(axis=1)
    slow = key in VIBRATO or key in ('bow','wine','organ')
    cutoff = (.036 if slow else .062)**2
    start = int(np.argmax(energy > energy.max()*cutoff))
    return size*max(0, start - (13 if slow else 4))


def estimate(x, midi):
    # Three windows keep pick noise and the end of a vibrato from setting the pitch.
    f = 440 * 2**((midi-69)/12)
    start = int(.021*RATE)
    size = min(len(x)-start, int(.19*RATE))
    if size < 800:
        raise ValueError('Short take')
    values = []
    for pos in np.linspace(start, min(len(x)-size, int(.44*RATE)), 3).astype(int):
        if pos > start and np.max(np.abs(x[pos:pos+size])) < .01:
            continue
        z = x[pos:pos+size] * np.hanning(size)
        spectrum = abs(np.fft.rfft(z, n=32768))
        freq = np.arange(len(spectrum))*RATE/32768
        i = int(np.argmax(spectrum*(freq > f*.42)*(freq < f*5)))
        if not i:
            continue
        # A parabolic frequency estimate near the loudest partial.
        y = np.log(1e-12+spectrum[i-1:i+2])
        peak = (i + .5*(y[0]-y[2])/(y[0]+y[2]-2*y[1])) * RATE/32768
        values.append(12*math.log2(peak/(f*max(1, round(peak/f)))))
    # A pluck often peaks on its third or fifth harmonic.
    return np.median(values)


def cache():
    """Detect tuning, trim pre-roll, remove DC/mic rumble and calibrate to equal short-term energy."""
    import json
    folder = OUT / 'calibrated'
    folder.mkdir(exist_ok=True, parents=True)
    data = {}
    for key, (_, files) in TAKES.items():
        data[key] = []
        for name in files:
            x = read(key, name)
            v = VEL.search(name)
            vel = int(v[1]) if v else 1
            highpass = 24 if key in ['boom', 'low', 'upright', 'organ'] else 50
            x = signal.sosfilt(signal.butter(2, highpass, btype='high', output='sos', fs=RATE), x)
            x = x[onset(x, key):]
            x = x[:RATE*6]
            pitch = 0
            if key in PITCHED:
                # The VCSL filenames call middle C "C3". Ignore a ringing second harmonic.
                n = note_number(name) + 12
                cents = (estimate(x, n) + 6) % 12 - 6
                if abs(cents) > .67 and key not in VIBRATO:
                    print('Skip outlier', name, round(cents, 3))
                    continue
                pitch = n + np.clip(cents, -.57, .57) * (.78 if key in VIBRATO else 1)
            rms, peak = strongest(x, .068 if key in PERC else .122)
            x /= max(rms, .0001)
            # Guard against stray high-voltage spikes, and avoid clicks on the first frame.
            n = min(len(x), 45 if key in PERC else 78)
            x[:n] *= np.linspace(0, 1, n)
            np.save(folder/(name+'.npy'), np.clip(x, -10, 10).astype('f'))
            data[key].append([name, float(pitch), vel, len(x)])
    (folder/'details.json').write_text(json.dumps(data), 'utf8')
    print(sum(map(len, data.values())), 'takes ready.')


if __name__ == '__main__':
    cache()
