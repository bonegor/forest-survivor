"""One More Ember. A quiet answer to the camp song after a fall. E minor, 80 BPM."""
from band import Band, tones, BASS, root

s = Band('One More Ember', 80, 1757, -16, beat=False)
l = s.add_track('Nylon', 'pluck-nylon', 'acoustic', prange=(40, 84))
k = s.add_track('Celesta', 'battle_keys', 'keys', prange=(48, 84))
s.mix = {s.strings: 4, l: -3, k: 3}

# A falling answer to the open fifth in the tune around the fire. Give the first
# two notes to a single voice, leaving the space between for the gold tally.
home = [
    'B4:5 A4:1 G4 E4:6 -', 'E4:4 - D4 C4:6 -',
    'B3:4 E4:3 F#4:1 G4:4 F#4 E4', 'D4:8 -:4 B3 D4',
    'E4:5 F#4:1 G4 A4:4 G4 E4', 'D4:6 B3 G3:4 - B3',
    'C4:4 E4:3 G4:1 B4:4 A4 F#4', 'D#4:8 -:4 B3 D#4',
]
ward = [
    'E4:6 B4 A4:3 G4:1 E4:4', 'D4:4 G4:4 B4:6 -',
    'A4:4 C5:3 B4:1 A4:4 E4 G4', 'F#4:6 D4 A3:4 B3 D4',
    'C4:3 E4:3 G4 B4:6 A4', 'G4:4 E4:4 B3:6 -',
    'F#4:6 E4 C#4:4 A#3 C#4', 'B3:8 -:4 B3:4',
]
returning = [
    'G4:3 A4:1 B4:4 D5:4 B4 A4', 'G4:6 E4 C4:6 -',
    'E4:6 G4 A4:3 B4:1 C5:4', 'D5:8 A4:4 F#4 A4',
    'B4:5 A4:1 G4 E4:6 B3', 'C4:4 G4:4 E4:4 C4 D4',
    'E4:6 G4 F#4:4 D#4 F#4', 'E4:10 -:4 B3',
]
vow = [
    'E4:4 B4:4 A4:4 G4:4', 'E4:6 D4 C4:4 B3 C4',
    'B3:4 D4 G4 B4:4 D5 B4', 'A4:8 F#4:6 -',
    'G4:4 E4:4 C4:6 -', 'B3:4 G3:4 E3:6 -',
    'C4:4 G4:4 E4:4 C4 D4', 'D#4:6 B3 -:4 D#4 F#4',
]


def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        b = BASS[root(chord)] + 12
        u, v, w = tones(chord, 54)
        s.line(voice, bar, tune[i], 83 if mode == 'rise' else 74, gate=.98)
        # One thumb note, then a cluster rolled just behind the beat. Fill
        # the silence after each phrase with a little descending answer.
        for j, p in ((0, b), (4.1, u), (4.35, w), (8, b+7), (10, v), (13, u)):
            if (bar == 0 and j < 8) or (mode == 'fade' and i > 4 and j >= 8):
                continue
            s.play(l, bar, j, 6 if j != 13 else 3, p, 80 if j == 0 else 69, hum_ms=6)
        if mode == 'rise' or (mode == 'walk' and i % 2 == 0):
            s.play(l, bar, 2, 4, v, 73)
            s.play(l, bar, 6, 5, v+12 if i % 2 else u+12, 72)
        if voice == k:
            if bar:
                lo, mid, hi = tones(chord, 45)
                s.play(s.strings, bar, 0, 16, [lo, hi], 62, gate=1, hum_ms=3)
        elif i % 2 or mode == 'rise':
            s.play(k, bar, 8, 4, v+12, 61, hum_ms=4)
            s.play(k, bar, 12, 4, u+12, 63, hum_ms=4)


play('The empty road', 'Em C Em G Am G Am B', home, k, 'rest')
play('Hand on the door', 'C G Am D C Em F# B', ward, s.strings, 'walk')
play('A light within', 'G C Am D Em C B Em', returning, s.strings, 'rise')
play('Again', 'Em C G D Am Em C B', vow, k, 'fade')
s.write()
