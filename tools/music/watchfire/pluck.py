"""Original plucked-string voices, synthesized from modes of a stiff string.

A plectrum excites each mode according to its distance from the bridge.
The two courses differ in tuning and pick position. No sampled instrument,
preset, impulse response or recorded performance is used here.
"""
from functools import lru_cache

import numpy as np
from scipy import signal
from scipy.io import wavfile

RATE = 44100
# bridge distance, brightness, decay, detuning (cents), course level, stiffness
COURSES = {
    'harp': (.184, 1.22, .88, 1.7, .26, 6.3e-6),
    'oud': (.143, 1.28, .4, 3.2, .75, 4.1e-5),
    'ice': (.087, 1.15, .81, 4.4, .45, 6.1e-5),
    'kalimba': (.211, 1.23, .18, 3.5, .15, 2.4e-4),
    'lute': (.173, 1.16, .43, 4.8, .68, 3.2e-5),
    'nylon': (.206, 1.32, .52, 1.9, .18, 1.1e-5),
    'cittern': (.109, 1.19, .35, 6.1, .64, 5.3e-5),
    'bandurria': (.132, 1.12, .29, 4.4, .58, 4.8e-5),
}


@lru_cache(maxsize=240)
def voice(style, midi, stroke):
    position, slope, decay, cents, pair, stiff = COURSES[style]
    rng = np.random.default_rng(7630 + midi * 23 + stroke)
    # A millimetre or two of variation in the pick, slightly sharp on attack.
    position += .004 * (stroke - 1)
    t = np.arange(round(RATE * 1.25)) / RATE
    pitch = 440 * 2 ** ((midi - 69) / 12)
    out = np.zeros((2, len(t)))
    for take in (0, 1):
        course = np.zeros(len(t))
        freq = pitch * 2 ** ((cents if take else -.4*cents) / 1200)
        delay = .005 + .0013 * stroke if take else 0
        time = np.maximum(0, t - delay)
        phase = time + .00021 * (1 - np.exp(-time/.046))
        for mode in range(1, 25):
            hz = freq * mode * np.sqrt(1 + stiff * mode**2)
            if hz > 10800:
                break
            pull = np.sin(np.pi * mode * (position + take * .014)) / mode**slope
            # The darkest partials ring longest. Model air and wood resonances.
            body = .68 + .55 / (1 + ((hz-204)/49)**2) + .28 / (1 + ((hz-470)/91)**2)
            damp = (1 + .21 * (mode-1) + .006 * mode**2) / decay
            course += (pull * body * np.exp(-time*damp) *
                       np.sin(2*np.pi*hz*phase + rng.uniform(-.17, .17)))
        click = signal.sosfilt(signal.butter(2, (1300, 7200), 'bandpass', fs=RATE, output='sos'),
                               rng.normal(size=len(t))) * .093 * np.exp(-time/.007)
        wave = (course + click) * (1 - np.exp(-time/.0019))
        out[0] += wave * (pair*.62 if take else 1)
        out[1] += wave * (pair if take else .78)
    return out.astype(np.float32)


def render(track, frames, path):
    style = track['sound'].removeprefix('pluck-')
    audio = np.zeros((2, frames), dtype=np.float32)
    for i, (start, length, note, velocity, _) in enumerate(track['notes']):
        pos = round(start * RATE)
        wave = voice(style, note, i % 3)
        count = min(wave.shape[1], round((length+.28)*RATE), frames - pos)
        duration = np.arange(count)/RATE
        damp = np.exp(-np.maximum(duration-length, 0)/.058)
        damp[-100:] *= np.linspace(1, 0, 100)
        audio[:, pos:pos+count] += wave[:, :count] * damp * (velocity/110)**1.7
    audio = signal.sosfilt(signal.butter(2, 112, 'highpass', fs=RATE, output='sos'), audio)
    rms = np.sqrt(np.mean(audio**2))
    if not np.isfinite(rms) or rms < .001:
        raise ValueError(f'No plucks in {style}')
    audio *= 10**(-19/20) / rms
    wavfile.write(path, RATE, audio.T.astype(np.float32))
    print(f"Rendered {style} ({track['n_notes']} strokes, peak {np.max(abs(audio)):.2f})", flush=True)
