"""Dune Dancer. D harmonic minor, 156 BPM. Oud and electric guitar trade the opening figure."""
from band import Band, tones, BASS, root

s = Band('Dune Dancer', 156, 9061)
g = s.guitar('Copper', 'rock_lead', 'lead')
o = s.add_track('Oud', 'pluck-oud', 'acoustic', prange=(40, 84))
s.mix = {g: -13.5, o: 0, s.strings: 2.5, s.kit: 0, s.bass: 1.5}

wind = 'Dm A Dm C Bb Gm A A'
hook = [
    'D4:3 F4:1 A4 D5 C#5:1 D5:1 C#5:1 A4:1 F4 D4',
    'E4:3 C#4:1 A3 C#4 E4:4 - A3',
    'D4:3 F4:1 A4 D5 E5:1 D5:1 C5:1 A4:1 F4 D4',
    'E4:3 G4:1 C5 G4 E4:4 - G4',
    'Bb4:4 D5:3 C5:1 Bb4 A4 F4 D4', 'G4:4 Bb4:3 A4:1 G4 F4 D4 Bb3',
    'A3:3 C#4:1 E4 A4 C#5:3 Bb4:1 A4 G4', 'E4:6 - A3 Bb3:1 C#4:1 E4 C#4',
]
chase = 'Dm Bb C Am Dm Gm Bb A'
wander = [
    'A3:3 D4:3 F4 E4:1 F4:1 E4:1 D4:1 A3:4', 'Bb3:6 F3 D3:4 - F3',
    'G3:3 C4:3 E4 D4:1 E4:1 D4:1 C4:1 G3:4', 'A3:6 C4 E4:4 - A3',
    'D4:6 F4 A4:3 G4:1 F4 E4', 'Bb4:4 A4 G4 D4:4 - Bb3',
    'F4 D4 Bb3 D4 F4 G4 A4 Bb4', 'C#5:4 - A4 E4:4 - A3',
]
high = 'F C Dm Bb F Gm Bb A'
sun = [
    'C5:6 A4 F4:3 G4:1 A4 C5', 'E5:6 D5 C5:4 - C5',
    'D5:3 C5:1 A4 F4 D4:4 F4 A4', 'Bb4:6 A4 F4:4 D4 F4',
    'A4:6 G4 F4:3 G4:1 A4 C5', 'D5:6 Bb4 G4:4 D4 G4',
    'F4 Bb4 D5:4 C5 A4 F4 Bb4', 'A4:6 C#5 E5:4 -:4',
]
gate = 'Gm Dm Eb Dm Gm Dm Eb A'
fountain = [
    'G3:4 Bb3 D4 F4:3 E4:1 D4 Bb3', 'A3:4 D4 F4 A4:3 G4:1 F4 D4',
    'Bb3:3 G3:1 Eb3 G3 Bb3:4 D4 Eb4', 'F4:6 E4 D4:4 - F4',
    'G4 A4 Bb4:3 A4:1 G4 F4 D4 Bb3', 'A3 D4 F4:3 E4:1 D4 F4 A4 C5',
    'Bb4:3 G4:1 Eb4 Bb3 G3 Bb3 Eb4 G4', 'E4:6 C#4 A3:4 -:4',
]
heat = 'Bb A Dm F Gm Dm E A'
spin = [
    'D4:1 F4:1 Bb4:1 C5:1 D5:4 Bb4 A4 F4 D4', 'C#4:1 E4:1 A4:1 Bb4:1 C#5:4 A4 G4 E4 C#4',
    'D4:1 F4:1 G4:1 A4:1 D5:3 C#5:1 D5 E5 D5 A4', 'C5 A4 F4 A4 C5:4 - C5',
    'Bb4:1 A4:1 G4:1 F4:1 D4:4 G4 Bb4 A4 G4', 'A4:1 G4:1 F4:1 E4:1 D4:4 F4 A4 G4 F4',
    'E4:1 G#4:1 B4:1 D5:1 E5 D5 B4 G#4 E4 D4', 'C#4:3 E4:3 A4 C#5:4 -:4',
]

def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        peak, light = mode == 'sun', mode == 'well'
        up = (bar//8 + i) % 2
        s.line(voice, bar, tune[i], 110 if voice == g else 102, gate=.94 if voice != o else .82)
        u, v, w = tones(chord, 51)
        if voice != s.strings:
            if peak:
                s.play(s.strings, bar, 0, 10, [u, w], 97)
                s.play(s.strings, bar, 9, 7, [v, u+12], 92)
            else:
                for p in ([0, 6, 12] if up else [0, 5, 8, 11, 14]):
                    s.play(s.strings, bar, p, 2.5, [v, u+12] if p % 4 else [u, w], 90)
        if voice != o:
            b = BASS[root(chord)] + 12
            roll = [b, w, v+12, u+12, b+7, w, v, w] if up else [b, v, w, u+12, b+7, u+12, w, v]
            for j, p in enumerate(roll):
                s.play(o, bar, 2*j, 3.5, p, 96 if j % 4 == 0 else 85, hum_ms=3)
        else:
            for j in (0, 6, 10):
                s.play(o, bar, j, 2.5, BASS[root(chord)]+12, 72)
        s.low(bar, chord, [(0,0),(6,7),(8,12),(12,7)] if light else
              [(0,0),(3,7),(6,12),(7,7),(8,0),(11,7),(14,0)] if up else
              [(0,0),(2,0),(5,7),(6,0),(8,0),(10,7),(12,12),(14,7)])
        s.beat(bar, 'kick', [0,6,11] if light else [0,3,6,8,11,14] if up else [0,5,8,10,14], 116, 10)
        s.beat(bar, 'stick' if light else 'snare', [4,12], 112)
        s.beat(bar, 'tom_low', [0, 10] if up else [0, 6], 96)
        s.beat(bar, 'tom_hi', [3, 14] if up else [5, 11], 82)
        s.beat(bar, 'ride' if peak else 'chh', range(0, 16, 2), 86, 15)
        if i in (0, 4) and not light:
            s.beat(bar, 'crash' if i == 0 else 'crash2', [0], 95)
        if i == 3:
            s.beat(bar, 'snare', [14, 15], 75)
        if i == 7:
            s.fill(bar, (bar//8+2) % 5)

play('Sunscorch', wind, hook, g, 'race')
play('Mirage', chase, wander, o, 'step')
play('Balcony', high, sun, g, 'sun')
play('White stone', gate, fountain, s.strings, 'step')
play('Up the wall', heat, spin, g, 'race')
play('Palm shadow', wind, hook, o, 'well')
play('Open market', chase, wander, g, 'step')
play('Cool water', gate, fountain, o, 'well')
play('Dance of glass', heat, spin, s.strings, 'race')
play('Wind towers', high, sun, s.strings, 'sun')
play('The race', wind, hook, g, 'sun')
play('Cloth of gold', high, sun, o, 'step')
play('Sandstorm', heat, spin, g, 'race')
s.write()
