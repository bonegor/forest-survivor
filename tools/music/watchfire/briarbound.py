"""Briarbound. A bright running tune in E minor, a G-major refrain and a Dorian turn."""
from band import Band, tones, root, BASS

s = Band('Briarbound', 160, 735)
g = s.guitar('Rhythm', 'rock_rhythm')
f = s.guitar('Fiddle guitar', 'rock_lead', 'lead')
a = s.add_track('Lute', 'pluck-lute', 'acoustic', prange=(40, 84))
s.mix = {g: -1.5, f: -7, a: -.5, s.strings: 2, s.bass: 0, s.kit: 0}

# The call leaps up a fifth, curls back to the tonic and leaves a gap for the answer.
chase = 'Em C G D Em C Am B'
call = [
    'E4:3 B4:3 A4 G4:4 - E4', 'G4:3 E4:1 D4 E4 C4:4 - D4',
    'B3:3 D4:3 G4 B4:4 A4 G4', 'F#4:6 - A4:3 G4:1 F#4 D4',
    'E4:3 B4:3 A4 G4 E4 G4 B4', 'C5:4 B4 A4 G4:3 E4:1 D4 E4',
    'A4:4 E4:3 C4:1 B3 C4 E4 A4', 'F#4:3 D#4:3 B3 - B3 D#4 F#4',
]
hedge = 'Em D C G Am Em F# B'
answer = [
    '-:4 B3:3 G3:1 E3:4 - E4', 'D4:4 F#4:3 E4:1 D4:4 -:4',
    '- C4:3 B3:1 C4 E4:6 G4', 'D4:4 B3 G3 B3:4 - G3',
    'A3 E4:3 D4:1 C4 A3:4 E3 G3', 'B3:6 - G3 A3 B3 E4',
    'A#3:3 C#4:3 F#4 A#4:4 C#4 F#4', 'B4:6 - B3 D#4 F#4 A4',
]
sun = 'G D Em C G D Am B'
refrain = [
    'B4:6 A4 G4:3 D4:1 G4 B4', 'A4:6 F#4 D4:4 - D4',
    'E4:3 G4:3 B4 E5:4 D5 B4', 'C5:6 B4 A4 G4 E4 G4',
    'D5:6 B4 G4:3 A4:1 B4 D5', 'A4:4 F#4 A4 D5:4 B4 A4',
    'C5:4 B4 A4 G4 E4 A4 C5', 'B4:8 -:4 F#4 D#4',
]
stream = 'Am D G C F#m Bm Am B'
bridge = [
    'A3:4 C4 E4 A4:3 G4:1 E4 C4', 'D4:6 F#4 A4 D5 A4 F#4',
    'B4:3 A4:1 G4 D4 G4:6 B4', 'C5:6 D5 E5:4 D5 C5',
    'C#5:3 B4:1 A4 F#4 C#4 F#4 A4 C#5', 'D5:4 F#4 B4 B3:4 - D4',
    'C4 E4 A4:3 G4:1 C5:3 B4:1 A4 E4', 'F#4:4 D#4:4 B3:4 -:4',
]
# The relative major answers the second time around. A different leading tone tips us back into E.
turn = 'C G Am Em C A D B'
steps = [
    'E4 G4 C5:3 B4:1 A4 G4 E4 D4', 'B3 D4 G4 B4 D5:4 B4 G4',
    'A4:3 G4:1 E4 C4 A3 C4 E4 G4', 'B4:4 G4:4 E4:6 -',
    'G4 E4 G4 C5 E5:3 D5:1 C5 B4', 'C#5:4 A4 E4 A3:4 E4 C#5',
    'D5:3 A4:1 F#4 A4 D4:3 F#4:1 A4 D5', 'D#5:6 B4 A4 F#4 D#4 B3',
]
dart = 'Em Em C D Em G C B'
pulse = [
    '-:8 B3:3 G3:1 A3 B3', 'E4:3 D4:1 B3 G3 E3:4 -:4',
    '-:8 E4:3 G4:1 E4 D4', 'F#4:3 E4:1 D4 A3 D4:4 -:4',
    'E4 G4:3 A4:1 G4 E4:4 - B3', 'D4 G4:3 A4:1 B4 G4:4 B4 D5',
    'E5 D5 C5 B4 A4 G4 E4 C4', 'B3:6 D#4 F#4:4 A4 B4',
]

def play(label, changes, tune, feel, voice, variation):
    for bar, i, chord in s.phrase(label, changes):
        landing = i == 7
        main = feel in ('race', 'soar')
        half = feel == 'brook'
        # Down/up acoustic picking is the thread through the quieter passages.
        x, y, z = tones(chord, 55)
        base = BASS[root(chord)] + 12
        if feel != 'soar' or i % 2:
            picking = [base, y, z, x, base+7, x, y, z] if i % 2 else [base, x, z, y, base+7, z, x, y]
            for j, pitch in enumerate(picking):
                if main and j in (0, 4):
                    continue
                s.play(a, bar, j*2, 3.5, pitch, 91 if j % 2 else 101, hum_ms=3)
        if voice:
            s.line(voice, bar, tune[i], 108 if voice == f else 101, gate=.95)
        # Bowed answer, moving contrary to the top line, or short chord stabs.
        u, v, w = tones(chord, 49)
        if voice != s.strings:
            if feel == 'soar':
                s.play(s.strings, bar, 0, 8, [u, w], 93)
                s.play(s.strings, bar, 8, 8, [v, w+12] if variation == 2 else [v, u+12], 86)
            elif not half:
                for pos in ([0, 6, 12] if i % 2 == 0 else [0, 6, 10, 14]):
                    s.play(s.strings, bar, pos, 2, [u, w] if pos in (0, 10) else [v, u+12], 90)
        if not half or i >= 6:
            if feel == 'soar':
                strokes = [(0,'X'),(6,'X'),(8,'x'),(10,'X'),(14,'X')] if i % 2 else [(0,'X'),(6,'X'),(12,'X')]
            elif feel == 'race':
                strokes = [(0,'X'),(3,'x'),(4,'x'),(6,'X'),(8,'x'),(10,'x'),(12,'X'),(14,'x')]
            else:
                strokes = [(0,'x'),(2,'x'),(4,'x'),(6,'X'),(10,'x'),(12,'x'),(14,'X' if i % 2 else 'x')]
            if landing and variation % 2 == 0:
                strokes = [(0,'X'),(3,'X'),(6,'X'),(10,'-')]
            s.rhythm(g, bar, chord, strokes)
        walking = [(0,0),(2,0),(4,7),(6,12),(8,0),(10,7),(12,0),(14,7 if i % 2 else 12)]
        if half:
            walking = [(0,0),(6,7),(8,12),(12,7)]
        elif (i+variation) % 3 == 0:
            walking = [(0,0),(3,0),(6,7),(8,0),(10,0),(12,12),(14,7)]
        s.low(bar, chord, walking)
        s.beat(bar, 'kick', [0,6,10] if half else [0,3,6,8,11,14] if (i+variation) % 2 else [0,6,8,10,14], 115, 8)
        s.beat(bar, 'snare', [8] if half else [4,12], 116)
        if i % 2 and not half:
            s.beat(bar, 'snare', [7], 54)
        s.beat(bar, 'ride' if feel == 'soar' else 'chh', range(2 if i == 0 else 0, 14, 2), 87 if main else 79, 16)
        s.beat(bar, 'ohh' if i % 2 else 'chh', [14], 80)
        if i == 0 or i == 4 and main:
            s.beat(bar, 'crash' if i == 0 else 'crash2', [0], 102 if not half else 81)
        if i == 3:
            s.beat(bar, 'tom_low', [10, 15], 85)
        if landing:
            s.fill(bar, variation + bar//8)

play('Through the gate', chase, call, 'race', f, 1)
play('Bramble', dart, pulse, 'stalk', s.strings, 1)
play('The hare', hedge, answer, 'stalk', f, 2)
play('Sky breaks', sun, refrain, 'soar', f, 0)
play('Ford', stream, bridge, 'brook', s.strings, 1)
play('Two riders', turn, steps, 'race', f, 2)
play('Greenwood', chase, call, 'stalk', s.strings, 3)
play('Open ground', sun, refrain, 'soar', f, 1)
play('Switchback', dart, pulse, 'stalk', f, 4)
play('Footbridge', hedge, answer, 'brook', s.strings, 2)
play('Upstream', stream, bridge, 'race', f, 3)
play('Ridge', turn, steps, 'race', s.strings, 3)
play('Sunburst', sun, refrain, 'soar', f, 2)
play('Chase the tail', chase, call, 'race', s.strings, 4)
s.write()
