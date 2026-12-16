"""Foxglove. C Lydian with a tight backbeat, offbeat chords and an agile bass."""
from band import Band, tones, root, BASS

s = Band('Foxglove', 147, 234)
k = s.add_track('Rhodes', 'battle_keys', 'keys', prange=(48, 84))
m = s.add_track('Seeds', 'pluck-kalimba', 'acoustic', prange=(40, 84))
s.mix = {k: 1.5, m: -.5, s.strings: 2, s.kit: .5, s.bass: 3}

fae = 'C D Em G C D Bm Em'
hop = [
    'E4:3 -:1 G4 A4 - G4 E4 C4', 'D4:3 F#4:1 - A4 B4 A4 F#4 D4',
    '- E4:3 G4:1 B4 E5:4 - D5', 'B4:4 - A4 B4:3 A4:1 G4 D4',
    'E4:3 -:1 G4 A4 - C5 B4 G4', 'F#4:3 A4:1 - D5 E5:4 D5 A4',
    'B4 A4:1 B4:1 F#4 D4 B3 D4 F#4 A4', 'G4:6 - E4:3 D4:1 B3 D4',
]
bee = 'Am D Bm Em Am D G G'
wiggle = [
    'A3 E4:3 A4:1 C5:3 B4:1 A4 E4 C4', 'D4 F#4:3 A4:1 D5:3 C5:1 A4 F#4 D4',
    'B3 F#4:3 B4:1 D5:3 C5:1 B4 F#4 D4', 'E4:6 - B3:3 D4:1 E4 G4',
    'A4:4 - G4 E4 C4:3 D4:1 E4', 'F#4:4 - E4 D4 A3:3 B3:1 D4',
    'G3:3 B3:3 D4 E4 G4 B4 D5', 'E5:3 D5:1 B4 G4 D4:4 -:4',
]
circle = 'C G D Em C Am Bm D'
sun = [
    'G4:3 A4:3 B4 E5:6 D5', 'B4:4 G4:6 - D4 G4',
    'F#4:3 G4:3 A4 D5:6 B4', 'E5:4 B4:6 - A4 G4',
    'C5:3 B4:3 A4 G4:3 E4:1 D4 E4', 'A4:4 E4:6 - A4 C5',
    'D5:3 B4:1 F#4 D4 B3:3 D4:1 F#4 B4', 'A4:6 - F#4:6 -',
]
shade = 'Em Bm C G Em Bm Am B'
turn = [
    'E4:4 B3:3 D4:1 G4:4 - B4', 'D5:4 B4:3 A4:1 F#4:4 - D4',
    'C4:4 E4:3 G4:1 B4:4 - C5', 'D5:4 B4:3 A4:1 G4:4 - D4',
    'E4:3 G4:3 B4 D5:4 E5 D5', 'F#5:6 D5 B4:4 A4 F#4',
    'E4:3 A4:3 C5 B4 A4 E4 C4', 'D#4:6 F#4 B4:4 -:4',
]
mist = 'Am Em D C Am Bm C D'
dew = [
    'C5:4 A4 E4 C4:4 D4 E4', 'G4:4 E4 B3 E4:4 G4 B4',
    'A4:3 F#4:3 E4 - D4 E4 F#4', 'G4:4 E4:4 C4:6 -',
    'E4:3 A4:3 B4 C5:4 B4 A4', 'F#4:3 B4:3 C5 D5:4 B4 F#4',
    'G4:1 E4:1 C4:1 D4:1 E4 G4 C5:4 B4 G4', 'A4 F#4 D4 A3 D4:4 -:4',
]

def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        peak, soft = mode == 'fly', mode == 'mist'
        s.line(voice, bar, tune[i], 105 if voice != k else 97, gate=.94 if peak else .83)
        u, v, w = tones(chord, 54)
        if voice != s.strings:
            for j in [0, 6, 11] if peak else [0, 8]:
                s.play(s.strings, bar, j, 4 if peak else 6, [u, w] if j == 0 else [v, u+12], 85)
        if voice != k:
            for j in ([2, 6, 9, 14] if i % 2 else [2, 5, 10, 14]):
                s.play(k, bar, j, 2, [u, v, w], 76, gate=.66)
        if voice != m:
            for j, pitch in [(0, u), (3, w), (5, v+12), (8, v), (11, u+12), (14, v)]:
                s.play(m, bar, j, 2.5, pitch, 86 if j % 4 else 100)
        third = 3 if chord.endswith('m') else 4
        # The short rests belong to the bass. The upper octave ducks under the next snare.
        steps = [(0,0), (3,12), (6,7), (8,0), (11,third), (14,7)]
        if i % 2:
            steps = [(0,0), (2,third), (5,7), (6,12), (9,0), (10,7), (13,0), (15,7)]
        if soft:
            steps = [(0,0), (6,12), (10,7), (14,third)]
        s.low(bar, chord, steps)
        s.beat(bar, 'kick', [0,6,10] if soft else [0,3,7,9,13] if i % 2 else [0,3,6,8,11,14], 114, 12)
        s.beat(bar, 'stick' if soft else 'snare', [4,12], 113)
        s.beat(bar, 'snare', [3, 10, 15] if i % 2 else [7, 9], 49)
        s.beat(bar, 'ride' if peak else 'chh', range(0, 16, 2), 87, 16)
        if not soft:
            s.beat(bar, 'chh', [1,5,11,15], 55)
            s.beat(bar, 'ohh', [6 if i % 2 else 14], 77)
            if i in (0, 4):
                s.beat(bar, 'crash2', [0], 91)
        if i == 7:
            s.fill(bar, (bar//8) % 5)

play('Bloomvale', fae, hop, k, 'step')
play('Brown bee', bee, wiggle, m, 'step')
play('Ring of light', circle, sun, s.strings, 'fly')
play('Morning dew', mist, dew, k, 'mist')
play('Scatter', shade, turn, m, 'step')
play('Flight', bee, wiggle, k, 'fly')
play('Thistledown', fae, hop, s.strings, 'step')
play('Before rain', shade, turn, s.strings, 'mist')
play('Puddles', mist, dew, m, 'step')
play('Rainbow', circle, sun, k, 'fly')
play('Fae feet', fae, hop, m, 'fly')
play('Fox tail', bee, wiggle, s.strings, 'step')
s.write()
