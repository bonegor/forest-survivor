"""Close Skybreaker's first 32 bars with a trailer-only orchestral cadence."""
import math
from pathlib import Path
import random
import sys

import numpy as np

from score import OUT
from finish import read_wav, write_wav_float, master, lufs, true_peak, hall
from orchestra import perform
from players import RATE


def db(value):
    return 10 ** (value / 20)


def render(out):
    original = max((OUT / 'skybreaker/export').glob('render*/skybreaker.wav'), key=lambda p: p.stat().st_mtime)
    rate, song = read_wav(str(original))
    assert rate == RATE == 44100
    rng = random.Random(22292)
    downbeat = round(32 * 4 / 3 * RATE)
    base = downbeat - RATE  # one second of room for instrument attack offsets
    total = 46 * RATE
    dry = np.zeros((2, total - base + 3 * RATE), dtype='f')

    def note(part, pitch, dur, volume, pan=0, vel=113, delay=0):
        x, lead = perform(part, pitch, vel, dur, 0, rng)
        x = x.T.copy()
        rms = np.sqrt(np.mean(x[:, :9600] ** 2))
        x *= db(volume) / rms
        x *= np.sqrt(np.array([[1 - pan], [1 + pan]], 'f'))
        off = RATE + round(delay * RATE) - lead
        dry[:, off:off + x.shape[1]] += x

    def chord(part, keys, volume, dur, pan, delays):
        for i, nn in enumerate(keys):
            note(part, nn, dur, volume, pan * (1 if not i % 2 else -.55),
                 vel=116 - 6 * (i % 3), delay=delays[i])

    # Answer the fifth with the tonic. A held ninth resolves to D over a
    # descending brass octave. Piano rolls up to the two high bells.
    chord('cello', [38, 45, 50], -27, 1.44, .22, [.006, .010, .020])
    chord('horn', [50, 57, 62], -27, 1.18, .36, [-.013, .003, .008])
    chord('brass', [66, 74], -29, 1.15, -.17, [.006, .013])
    chord('strings', [69, 74, 78], -29, 1.58, -.54, [.004, .012, .002])
    chord('piano', [38, 50, 57, 62, 66, 74, 81, 86], -30, 1.78, -.31,
          [0, .004, .014, .025, .039, .056, .084, .105])
    chord('chime', [81, 86], -36, 2.4, .15, [.024, .185])
    note('strings', 76, .51, -32, .56, 101, .01)
    note('strings', 74, .86, -32, .56, 98, .51)
    note('bone', 50, 1.03, -28, .17, 113, .01)
    note('bone', 38, .8, -28, .23, 112, .17)
    note('crash', 60, .17, -29, -.21, 118, -.003)
    note('timpani', 60, .38, -23, .05, 114, .004)
    note('boom', 60, .25, -24, .02, 125, .0)
    t = np.arange(round(2.1 * RATE)) / RATE
    low = (np.sin(math.tau * 73.416 * t + .55 * np.sin(math.tau * 73.416 * t)) +
           .66 * np.sin(math.tau * 36.708 * t)) * .10 * np.minimum(t * 220, 1.) * np.exp(-2.2 * t)
    dry[:, RATE:RATE + len(low)] += low
    ending = dry + hall(dry, 2.9, 42) * .48
    ending *= db(-14.6 - lufs(ending[:, RATE:RATE * 2], RATE))
    main = np.zeros((2, total), dtype='f')
    main[:, :downbeat] = song[:, :downbeat]
    main[:, downbeat - 300:downbeat] *= np.cos(np.linspace(0, np.pi / 2, 300))
    main[:, base:] += ending[:, :total - base]
    final, report = master(main, RATE, target_lufs=-14.4, tp_ceiling_db=-1.85, glue=False, fade_out_s=.59)
    assert -17 < lufs(final[:, :RATE * 40], RATE) < -12 and -20 < lufs(final[:, downbeat:], RATE) < -11
    assert np.isfinite(final).all()
    out.mkdir(parents=True, exist_ok=True)
    write_wav_float(str(out / 'skybreaker-trailer.wav'), RATE, final)
    print(report)
    print('Outro LUFS', lufs(final[:, downbeat:], RATE), 'peak', true_peak(final))


if __name__ == '__main__':
    render(Path(sys.argv[1]) if len(sys.argv) > 1 else Path('output/trailer'))
