"""Shared staff notation and instruments for the Watchfire score."""
import os
from pathlib import Path
import sys

SKILL = Path(os.environ.get('MUSIC_STUDIO_SKILL', Path.home() / '.agents/skills/music-studio'))
sys.path.insert(0, str(SKILL / 'scripts'))
from songkit import Song, n, power, BASS, drum, SHREDDAGE_KS, SHREDDAGE_RANGE

# Durations in sixteenths. Unmarked notes are eighths. A rest is "-".
def notes(score):
    pos = 0
    for word in score.split():
        name, _, duration = word.partition(':')
        length = int(duration or 2)
        if name != '-':
            yield pos, length, n(name)
        pos += length
    if pos != 16:
        raise ValueError(f'Bar has {pos} sixteenths: {score}')


def root(chord):
    return chord.removesuffix('m')


def tones(chord, low=52):
    first = BASS[root(chord)]
    third = 3 if chord.endswith('m') else 4
    return sorted(low + (first + d - low) % 12 for d in (0, third, 7))


class Band(Song):
    def __init__(self, title, bpm, seed, loudness=-12, beat=True):
        super().__init__(title, bpm, seed=seed, target_lufs=loudness)
        if beat:
            self.kit = self.add_track('Kit', 'drums', role='drums')
            self.bass = self.add_track('Bass', 'bass', role='bass', prange=(28, 55))
        self.strings = self.add_track('Strings', 'battle_strings', role='pad', prange=(45, 80))
        self.bar = 0

    def guitar(self, part, preset, role='rhythm'):
        return self.add_track(part, preset, role, keyswitches=SHREDDAGE_KS, prange=SHREDDAGE_RANGE)

    def line(self, part, bar, score, velocity=109, shift=0, gate=.94):
        art = 'sus' if self.tracks[part]['keyswitches'] else None
        for pos, length, note in notes(score):
            accent = 6 if pos % 8 == 0 else -6 if length == 1 else 0
            self.play(part, bar, pos, length, note + shift, velocity + accent, art=art, gate=gate, hum_ms=2)

    def phrase(self, label, changes):
        chords = changes.split()
        self.section(self.bar, self.bar + len(chords), label)
        for i, chord in enumerate(chords):
            yield self.bar, i, chord
            self.bar += 1

    def beat(self, bar, instrument, positions, velocity, offbeat=0):
        for pos in positions:
            drum(self, self.kit, bar, pos, instrument, velocity - (offbeat if pos % 4 else 0))

    def fill(self, bar, variant):
        # Do not clip the cymbal time on beat three in the two short fills.
        rolls = [
            (12, 'snare snare tom_mid tom_floor'), (10, 'snare - snare tom_hi tom_mid tom_low'),
            (8, 'tom_hi - tom_mid tom_mid snare - tom_low tom_floor'),
            (12, 'snare - snare snare'), (8, 'snare snare - tom_hi - tom_mid tom_floor -'),
        ]
        start, parts = rolls[variant % len(rolls)]
        self.remove(self.kit, bar, start - .1, 15.9)
        for pos, name in enumerate(parts.split(), start):
            if name != '-':
                self.beat(bar, name, [pos], 91 + 3 * (pos - start) + (9 if pos % 2 == 0 else 0))
        self.beat(bar, 'kick', [start if start != 10 else 12], 110)

    def low(self, bar, chord, pattern):
        base = BASS[root(chord)]
        # Pattern entries are onset and interval, with the next attack ending the note.
        for i, (pos, step) in enumerate(pattern):
            stop = pattern[i+1][0] if i+1 < len(pattern) else 16
            pitch = base + step
            if pitch < 28:
                pitch += 12
            self.play(self.bass, bar, pos, stop - pos, pitch, 112 if pos % 4 == 0 else 100,
                      gate=.88, hum_ms=2)

    def rhythm(self, track, bar, chord, pattern):
        # Capital strokes ring. Small strokes are damped intervals.
        for i, (pos, stroke) in enumerate(pattern):
            stop = pattern[i+1][0] if i+1 < len(pattern) else 16
            if stroke == '-':
                continue
            mute = stroke.islower()
            voices = power(root(chord), octave=not mute)
            self.play(track, bar, pos, stop - pos, voices, 101 if mute else 116,
                      art='mute' if mute else 'sus', hum_ms=2)

    def write(self):
        if not self.bar or len(self.sections) != len({label for _, _, label in self.sections}):
            raise ValueError('Each passage needs a unique title')
        self.export(sys.argv[1])
