"""Hearthward. A quiet return to the Briarbound motif at 84 BPM."""
from band import Band, BASS, root, tones

s = Band('Hearthward', 84, 1756, -15.5, beat=False)
h = s.add_track('Harp', 'pluck-harp', 'acoustic', prange=(40, 84))
k = s.add_track('Celesta', 'battle_keys', 'keys', prange=(48, 84))
s.mix = {h: -2, k: 4.5, s.strings: 3.5}

evening = 'Em C G D Am Em C B'
embers = [
    'E4:3 B4:3 A4 G4:6 -', 'E4:6 D4 C4:6 -',
    'B3:3 D4:3 G4 B4:6 A4', 'F#4:8 -:4 A3 D4',
    'E4:4 A4:3 G4:1 E4:4 C4 D4', 'B3:6 G3 E3:6 -',
    'G3:4 C4 E4 G4:4 A4 G4', 'F#4:6 D#4 B3:6 -',
]
table = 'G D Em Bm C G Am D'
toast = [
    'D5:6 B4 G4:4 - A4', 'F#4:4 D4:6 - A3 D4',
    'E4:3 G4:3 B4 E5:4 D5 B4', 'F#4:6 D4 B3:6 -',
    'C4:4 G4:3 F#4:1 E4:4 - C4', 'B3:4 D4 G4 B4:6 A4',
    'G4:3 E4:3 C4 A3:4 - C4', 'D4:4 F#4:4 A4:6 -',
]
snow = 'Am D G C Am Em F# B'
ashes = [
    'A3:4 E4:4 C4:4 - B3', 'A3:4 D4:4 F#4:6 -',
    'G4:6 A4 B4:4 D5 B4', 'C5:6 B4 G4:4 - E4',
    'A4:4 E4:4 C4:6 B3', 'G3:4 B3:4 E4:4 G4 E4',
    'F#4:4 C#4:4 A#3:6 -', 'B3:8 -:4 D#4 F#4',
]
morning = 'C G D Em C G Am B'
dawn = [
    'E4:6 G4 C5:6 B4', 'D5:6 B4 G4:4 - D4',
    'F#4:4 A4:4 D5:4 B4 A4', 'G4:6 E4 B3:6 -',
    'C4:4 E4 G4 C5:6 B4', 'A4:4 G4:4 D4:4 B3 D4',
    'E4:6 C4 A3:4 C4 E4', 'D#4:8 -:4 B3 D#4',
]


def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        x, y, z = tones(chord, 55)
        b = BASS[root(chord)] + 12
        if mode != 'bare':
            s.line(voice, bar, tune[i], 77 if voice == k else 73)
        # Arches of eight notes, with an occasional high string left to ring.
        roll = [b, x, y, z, x+12, z, y, x] if i % 2 else [b, y, z, x+12, b+7, z, y, x]
        for j, p in enumerate(roll):
            if mode == 'hush' and j in [3,5,7]:
                continue
            if mode == 'bare' and j == 4:
                p = y+12
            s.play(h, bar, 2*j, 7 if j % 4 == 0 else 4, p, 79 if j % 4 == 0 else 68, hum_ms=6)
        if voice == k:
            # Sustained lower line never competes with the player's village choices.
            lo, mid, hi = tones(chord, 46)
            s.play(s.strings, bar, 0, 16, [lo, hi], 62, gate=.99, hum_ms=6)
        elif mode == 'bare' or i % 2:
            s.play(k, bar, 0, 11, z, 63, hum_ms=6)
            s.play(k, bar, 10, 5, y, 61, hum_ms=6)


play('Smoke in the pines', evening, embers, s.strings, 'hush')
play('An empty chair', table, toast, k, 'full')
play('Old roads', snow, ashes, s.strings, 'full')
play('Sparks', evening, embers, h, 'bare')
play('A toast', table, toast, s.strings, 'full')
play('First light', morning, dawn, k, 'hush')
s.write()
