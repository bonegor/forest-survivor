"""Make a playable chamber ensemble from individual instrument recordings.

Measure each take rather than assume that all instruments use the same octave
numbering or dynamic scale. Keep repeated articulations and natural breaths.
"""
import json
import re
import warnings

import numpy as np
from scipy import signal, fft
from scipy.io import wavfile

from fetch import ROOT

RATE = 44100
INDEX = ROOT / 'index.json'
# Instrument, directory, file name filter (for instruments sharing a folder).
SECTIONS = {
    'strings': ('Violin Section/susVib', ''),
    'viola': ('Viola Section/susvib', ''),
    'cello': ('Cello Section/susvib', ''),
    'bows': ('Violin Section/Spic', ''),
    'middle': ('Viola Section/spic', ''),
    'low': ('Cello Section/spic', ''),
    'quiver': ('Violin Section/Trem', ''),
    'shiver': ('Viola Section/trem', ''),
    'rumble': ('Cello Section/trem', ''),
    'pizz': ('Violin Section/Pizz', ''),
    'plunk': ('Cello Section/pizzT', ''),
    'fiddle': ('Solo Violin/Arco Vib', ''),
    'chop': ('Solo Violin/spic', ''),
    'harp': ('Strings/Harp', ''),
    'horn': ('F Horn/sus', ''),
    'call': ('F Horn/stac', ''),
    'brass': ('Trumpet/susvib', ''),
    'stab': ('Trumpet/stac', ''),
    'bone': ('Tenor Trombone/sus', ''),
    'punch': ('Tenor Trombone/stac', ''),
    'flute': ('Flute/susvib', ''),
    'pipe': ('Flute/stac', ''),
    'reed': ('Oboe/Vib', ''),
    'chime': ('Percussion/Glock', ''),
    'wood': ('Percussion/Marimba', ''),
    'piano': ('Grand Piano, Kawai', '_sus_'),
    'harpsi': ('Harpsichord, English', '_Normal_Sus_'),
    'zither': ('Dan Tranh', r'^[A-G]#?\d_[fm]'),
    'bend': ('Dan Tranh', '_vib_'),
    'whistle': ('Baroque Soprano Recorder', '_Sus_'),
    'tongue': ('Baroque Soprano Recorder', '_Stac_'),
}
STRINGS = {'strings', 'viola', 'cello', 'fiddle', 'shiver', 'quiver', 'rumble'}
SUSTAIN = STRINGS | {'horn', 'brass', 'bone', 'flute', 'reed', 'whistle'}
PEDAL = {'harp', 'piano', 'zither', 'bend', 'harpsi', 'chime', 'wood'}
UNPITCHED = {
    'anvil': 'Anvil_Hit', 'boom': 'BDrumNewhit', 'drum': 'HDrumL_Hit_', 'frame': 'HDrumS_Hit_',
    'rim': 'HDrumL_HitMuted', 'doum': 'Darbuka_1', 'tek': 'Darbuka_4', 'ka': 'Darbuka_5',
    'snare': 'RopeSnare_low_sn_', 'march': 'RopeSnare_hi_sn_', 'stick': 'RopeSnare_stick_',
    'clap': 'Clap_rr', 'tamb': 'Tamb1_Hit', 'jingle': 'Tamb1_Shake', 'roll': 'Tamb1_Roll',
    'shaker': 'Mid_ShakerHighFaster_', 'crash': 'cymbal_crash1_(?:mf|f)',
    'timpani': 'Timpani3_Hit', 'kettle': 'Timpani5_Hit',
}


def freq(m):
    return 440 * 2**((m - 69) / 12)


def source(path):
    with warnings.catch_warnings():
        warnings.simplefilter('ignore', wavfile.WavFileWarning)
        rate, raw = wavfile.read(path)
    audio = raw.astype(np.float32)
    if raw.dtype.kind == 'i':
        audio /= 2**(raw.itemsize * 8 - 1)
    if audio.ndim == 1:
        audio = np.column_stack((audio, audio))
    if rate != RATE:
        from math import gcd
        g = gcd(rate, RATE)
        audio = signal.resample_poly(audio, RATE // g, rate // g, axis=0)
    return audio[:, :2].copy(order='C')


def pitch_name(name):
    match = re.search(r'(?:^|_)([A-G])(#?)(-?[0-9])(?:_|$)', name)
    if not match:
        raise ValueError(name)
    return 'C.D.EF.G.A.B'.index(match[1]) + len(match[2]) + (int(match[3]) + 1) * 12


def dynamics(name):
    match = re.search('_v[l]?(\\d+)', name)
    if match:
        return int(match[1])
    for index, pattern in enumerate(('p|soft', 'mp', 'mf|med', 'f|loud', 'ff')):
        if re.search('_(?:' + pattern + r')\d*(?:_|$)', name):
            return index + 1
    return 1


def estimate(wav, midi):
    # Compare harmonic series for the printed pitch and its octave neighbours.
    # Average the spectra across the first second to smooth section vibrato.
    x = wav[:RATE, :].mean(1)
    if len(x) < 400:
        raise ValueError('Bad sample')
    mag = abs(fft.rfft(x * signal.windows.tukey(len(x), .16), n=65536))
    mag = (mag / max(mag.max(), 1.e-6))**.69
    # Probe +/- one semitone to catch a mistuned take.
    offsets = np.arange(-100, 101, 2)
    candidates = midi + np.arange(-12, 25, 12)[:, None] + offsets / 100
    bins = freq(candidates) * 65536 / RATE
    harmonics = sum(np.interp(bins * i, np.arange(len(mag)), mag) / i**.63 for i in range(1, 10))
    i = np.unravel_index(harmonics.argmax(), harmonics.shape)
    return float(candidates[i]), round(float(harmonics[i]), 3)


def analyse(path):
    stem = path.stem
    for part, (folder, pattern) in SECTIONS.items():
        if ('/' + folder + '/') in path.as_posix() and re.search(pattern, stem):
            midi = pitch_name(stem)
            break
    else:
        for part, pattern in UNPITCHED.items():
            if re.match(pattern, stem):
                midi = None
                break
        else:
            return
    raw = source(path)
    # First meaningful energy in 3 ms windows. Align the bow before the beat
    # and keep the original attack, including the preceding breath or rosin.
    win = 132
    blocks = raw[:len(raw)//win*win].reshape(-1, win*2)
    rms = np.sqrt(np.mean(blocks*blocks, axis=1))
    peak = float(np.quantile(rms, .99))
    if peak < 1e-5:
        raise ValueError(path)
    start = int(np.argmax(rms > peak * .055) * win)
    attack = int(np.argmax(rms > peak * (.48 if part in SUSTAIN else .3)) * win)
    anchor = min(attack, start + (3800 if part in SUSTAIN else 600))
    pcm = raw[start:]
    measured, strength = estimate(pcm, midi) if midi is not None else (0, 0)
    energy = float(np.sqrt(np.mean(pcm[:RATE//(2 if part in SUSTAIN else 7)]**2)))
    return dict(part=part, path=path.relative_to(ROOT).as_posix(), velocity=dynamics(stem), midi=midi,
                measured=round(measured, 3), strength=strength, anchor=anchor, level=round(energy, 8),
                seconds=round(len(pcm)/RATE, 3))


if __name__ == '__main__':
    from concurrent.futures import ThreadPoolExecutor
    import sys
    with ThreadPoolExecutor(4) as pool:
        records = [r for r in pool.map(analyse, sorted(ROOT.rglob('*.wav'))) if r]
    for part in SECTIONS.keys() | UNPITCHED.keys():
        section = [r for r in records if r['part'] == part]
        if not section:
            print('Missing', part)
        elif part in SECTIONS:
            diff = [r['measured'] - r['midi'] for r in section]
            pitches = [r['midi'] for r in section]
            print(part, len(section), min(pitches), max(pitches), np.round(np.percentile(diff, [2, 50, 98]), 2))
    if '--inspect' not in sys.argv:
        INDEX.write_text(json.dumps(records, indent=1) + '\n')
