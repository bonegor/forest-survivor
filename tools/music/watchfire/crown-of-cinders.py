"""Crown of Cinders. A minor. Open fifths in threes, skank, double kick and a half-time duel."""
from band import Band, tones, root, power

s = Band('Crown of Cinders', 180, 3071, -11.5)
r = s.guitar('Forgebell', 'metal_rhythm')
l = s.guitar('Flame', 'metal_lead', 'lead')
s.mix = {r: -1, l: -4, s.strings: -2, s.kit: 1, s.bass: 0}

# First an anvil figure. Returns under the solo, this time in the lower strings.
anvil = 'Am Am F E Am C Bb E'
brand = [
    'A3:3 A3:3 E4:4 - C4 B3', 'A3:3 A3:3 E4:4 -:4 G3',
    'F3:3 F3:3 C4:4 - A3 G3', 'G#3:3 B3:3 E4:4 - B3 G#3',
    'A3:3 A3:3 E4:4 C4 B3 A3', 'C4:3 E4:3 G4:4 -:4 C4',
    'D4 C4 Bb3 A3 Bb3 D4 F4 D4', 'E4:6 - B3:3 G#3:3 E3',
]
rush = 'Am F Dm E Am G F E'
warcry = [
    'A4:6 B4 C5:3 B4:1 A4 E4', 'F4:6 E4 C4:4 - E4',
    'D4:3 A4:3 C5 A4:4 F4 D4', 'B3:4 E4:4 G#4:6 -',
    'A4:6 B4 C5:3 B4:1 C5 E5', 'D5:4 B4 G4 D4:4 - B3',
    'C4:3 F4:3 A4 C5:4 B4 A4', 'G#4:8 -:4 B4 G#4',
]
# Four long notes float over a 3+3+2 cycle. The last bar squeezes to a staccato answer.
vault = 'C G Am Em F C Dm E'
anthem = [
    'E5:8 D5 C5 G4 C5', 'D5:8 B4:6 G4',
    'C5:6 E5 C5:4 B4 A4', 'B4:8 G4:3 F#4:1 E4 B3',
    'A4:6 G4 A4:3 B4:1 C5 A4', 'G4:6 E4 C4:4 E4 G4',
    'F4 A4 D5:4 C5 A4 F4 D4', 'E4:3 G#4:3 B4 E5:4 -:4',
]
cross = 'Dm Am Bb F Dm C Bb E'
shadow = [
    'A3:6 F3 D3:4 - A3', 'E3:6 A3 C4:4 B3 A3',
    'F4:6 D4 Bb3:4 F3 Bb3', 'A3:8 -:4 C4 E4',
    'F4:3 A4:3 D5 C5 A4 F4 E4', 'G4:4 E4:4 C4:3 D4:1 E4 G4',
    'F4:4 D4 Bb3 D4:4 F4 D4', 'B3:6 G#3 E3:4 -:4',
]
duel = 'Am Am G F Dm Am F E'
fire = [
    'A3:1 B3:1 C4:1 E4:1 A4:4 G4 E4 C4 E4',
    'C5:3 B4:1 A4:1 G4:1 E4:1 C4:1 A3:4 - G3',
    'B3:1 D4:1 G4:1 A4:1 B4:4 D5:3 B4:1 A4 G4',
    'A4:1 G4:1 F4:1 E4:1 F4 A4 C5:4 - C5',
    'D5:4 A4:1 F4:1 E4:1 D4:1 F4:3 E4:1 D4 F4',
    'E4:1 A4:1 B4:1 C5:1 E5:4 C5:3 B4:1 A4 G4',
    'A4:1 G4:1 F4:1 E4:1 F4:1 E4:1 D4:1 C4:1 D4:1 C4:1 B3:1 A3:1 F3:4',
    'E3:3 G#3:3 B3 E4 G#4 B4 E5',
]
stair = 'F G Am Am Dm F Bb E'
climb = [
    'F3 A3 C4:3 A3:1 F3:4 C4 F4', 'G3 B3 D4:3 B3:1 G3:4 D4 G4',
    'A3 C4 E4:3 C4:1 A3:4 E4 A4', 'C5:6 B4 C5:4 A4 E4',
    'D4 F4 A4:3 F4:1 D4:4 A4 D5', 'C5:6 A4 F4:4 G4 A4',
    'Bb4:3 A4:1 F4 D4 F4:4 Bb4 D5', 'B4:4 - B4 G#4:4 - E4',
]

def play(label, changes, tune, feel, voice, version):
    for bar, i, chord in s.phrase(label, changes):
        odd = (version + i) % 2
        launch = i in (0, 4)
        c = power(root(chord))
        if feel == 'hammer':
            for p in (0, 3, 6, 10, 12, 14):
                s.play(r, bar, p, 3 if p < 6 else 4 if p == 6 else 2, c if p < 10 else c[:2],
                       117 if p < 10 else 104, art='sus' if p < 10 else 'mute')
            s.low(bar, chord, [(0,0),(3,0),(6,0),(10,0),(12,7),(14,0)])
            kick, snare = [0,3,6,10,14], [8,12] if odd else [8]
        elif feel == 'charge':
            # Long-short-short gallop, pulled up by a pair of open chords.
            s.rhythm(r, bar, chord, [(0,'x'),(2,'x'),(3,'x'),(4,'X'),(6,'x'),(8,'x'),(10,'x'),(11,'x'),
                                     (12,'X'),(14,'X' if odd else 'x')])
            s.low(bar, chord, [(0,0),(2,0),(3,0),(4,7),(6,0),(8,0),(10,0),(11,0),(12,12),(14,7)])
            kick, snare = [0,3,4,7,8,11,12] if odd else [0,4,5,8,12,13], [2,6,10,14]
        elif feel == 'cathedral':
            s.rhythm(r, bar, chord, [(0,'X'),(6,'X'),(12,'X')] if odd else [(0,'X'),(6,'x'),(8,'X'),(14,'x')])
            s.low(bar, chord, [(0,0),(2,0),(4,7),(6,0),(8,12),(10,7),(12,0),(14,7)])
            kick, snare = [0,2,3,6,7,8,10,11,14,15] if odd else [0,1,2,3,6,8,9,10,11,14], [4,12]
        elif feel == 'duel':
            s.rhythm(r, bar, chord, [(0,'X'),(8,'X'),(12,'x'),(14,'X')] if odd else [(0,'X'),(6,'x'),(10,'X')])
            s.low(bar, chord, [(0,0),(4,7),(6,12),(10,7),(12,0),(14,0)])
            kick, snare = [0,3,6,10,12,15], [8]
            s.beat(bar, 'tom_floor', [0,6,12], 105)
        else:
            s.rhythm(r, bar, chord, [(0,'X'),(2,'x'),(4,'x'),(6,'X'),(8,'x'),(10,'x'),(12,'X'),(14,'x')])
            s.low(bar, chord, [(0,0),(2,0),(4,0),(6,7),(8,12),(10,7),(12,0),(14,0)])
            kick, snare = [0,2,6,7,8,10,14], [4,12]
        s.line(voice, bar, tune[i], 110 if voice == l else 103)
        if voice == l:
            u, v, w = tones(chord, 48)
            if feel == 'cathedral':
                s.play(s.strings, bar, 0, 12, [u, w], 97)
                s.play(s.strings, bar, 12, 4, [v, u+12], 94)
            elif feel == 'duel':
                s.line(s.strings, bar, brand[i] if changes == anvil else shadow[i], 88, 12)
            else:
                for p in ([0, 6, 10, 12] if odd else [0, 4, 8, 14]):
                    s.play(s.strings, bar, p, 2, [u,w] if p % 4 == 0 else [v,u+12], 91)
        s.beat(bar, 'kick', kick, 119, 12)
        s.beat(bar, 'snare', snare, 116)
        cymbal = 'ride' if feel in ('solo', 'cathedral') else 'chh'
        s.beat(bar, cymbal, range(2 if launch else 0, 16, 4 if feel == 'charge' else 2), 87, 15)
        if launch:
            s.beat(bar, 'crash' if i == 0 else 'crash2', [0], 102)
        if i in (1, 5):
            s.beat(bar, 'ohh', [14], 84)
        if i == 3:
            s.fill(bar, 3)
        if i == 7:
            s.fill(bar, version + bar//8)

play('The bell cracks', anvil, brand, 'hammer', s.strings, 1)
play('War cry', rush, warcry, 'charge', l, 1)
play('Cinders', stair, climb, 'solo', s.strings, 0)
play('The high vault', vault, anthem, 'cathedral', l, 0)
play('Draw breath', cross, shadow, 'duel', s.strings, 1)
play('Second wind', rush, warcry, 'solo', s.strings, 2)
play('Strike sparks', anvil, brand, 'duel', l, 2)
play('Climb the pyre', stair, climb, 'charge', l, 3)
play('A ring of fire', duel, fire, 'solo', l, 1)
play('Procession', cross, shadow, 'hammer', l, 2)
play('The crown', vault, anthem, 'cathedral', l, 1)
play('Ash', rush, warcry, 'charge', s.strings, 4)
s.write()
