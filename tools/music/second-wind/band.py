"""Shared timing and string technique for the small-band arrangements."""
from math import floor
from score import Score, GM, n


class Band(Score):
    # All parts hear the same slight pushes and pulls over a four-bar
    # phrase. Land exactly on the next phrase for the game's accents.
    pocket_ms = (0, 5, 0, -6, -12, -14, -19, -10, 0, 7, 10, 6, 0, -4, 1, 7, 0)
    pulses = 12

    def stroke(self, part, bar, pos, duration, pitch, velocity, lag=0, art=None, noise=3):
        beat = (bar % 4) * 4 + pos * 4 / self.pulses
        index = floor(beat)
        fraction = beat - index
        a, b = self.pocket_ms[index % 16:index % 16 + 2]
        delay = (a + (b - a) * fraction + lag) / (1000 * self.s16)
        self.play(part, bar, pos * 16 / self.pulses + delay, duration * 16 / self.pulses,
                  n(pitch) if isinstance(pitch, str) else pitch, velocity, art=art, gate=1,
                  hum_ms=noise, vel_jitter=3)

    def kit_hit(self, bar, pos, piece, velocity, lag=0, duration=.67):
        self.stroke('Kit', bar, pos, duration, GM[piece], velocity, lag)

    def brush(self, part, bar, pos, frets, velocity, ring, up=False):
        """Strum successive strings with one moving pick. Stop on the same beat."""
        ms = self.rng.uniform(4.4, 8.5) * (.8 if up else 1)
        for i, pitch in enumerate(reversed(frets) if up else frets):
            offset = i * ms
            self.stroke(part, bar, pos, ring - offset * self.pulses / (16000 * self.s16),
                        pitch, velocity - 3*i, offset - 14, noise=1.6)

    def sing(self, part, bar, line, velocity, *, acoustic=False, lag=-12, octave=0, electric=False):
        """One bar. A stress mark accents a note, ~ ties into the next, / lifts early."""
        pos = 0
        for word in line.split():
            note, _, value = word.partition(':')
            dur = float(value or 1)
            if note != '-':
                pitch = n(note.strip('!~/')) + 12*octave
                on_beat = abs(pos * 4 / self.pulses - round(pos * 4 / self.pulses)) < .12
                force = velocity + (6 if on_beat else -3) + (7 if '!' in note else 0)
                if dur < .7:
                    force -= 18
                length = dur * self.rng.uniform(.91, .988)
                if '/' in note:
                    length *= .63
                elif '~' in note:
                    length = dur + .066
                elif acoustic and pitch in (50, 55, 59, 64):
                    length += .45  # Open strings carry over the change of position.
                self.stroke(part, bar, pos, length, pitch, force,
                            lag + self.rng.uniform(-7, 7), 'sus' if electric else None, noise=2)
            pos += dur
        if pos > self.pulses + .01:
            raise ValueError(f'Bar {bar + 1} overruns by {pos - self.pulses} in {line}')

    def damp(self, *parts):
        """Don't retrigger a sounding string before its previous key-up."""
        for part in parts or self.tracks:
            instrument = self.tracks[part]
            last = {}
            for note in sorted(instrument['notes']):
                if note[2] in last:
                    prior = last[note[2]]
                    available = note[0] - prior[0] - .012/self.s16
                    if available < .1:
                        raise ValueError(f"Double strike in {instrument['name']} at {note[0]}")
                    prior[1] = min(prior[1], available)
                last[note[2]] = note
