"""Hollow Bells. D minor with a Dorian middle eight, tolling keys and a broken beat."""
from band import Band, tones, root, BASS

s = Band('Hollow Bells', 144, 1293, -13)
k = s.add_track('Bells', 'battle_keys', 'lead', prange=(48, 84))
a = s.add_track('Nylon', 'pluck-nylon', 'acoustic', prange=(40, 84))
s.mix = {k: 7, a: -1, s.strings: 1.5, s.kit: 0, s.bass: 1.5}

# Two bells a fourth apart. Their answer is played on the low strings, in inversion.
vigil = 'Dm Dm Bb A Dm F Gm A'
bell = [
    'A4:3 -:1 D5:4 - A4 F4 A4', 'E5:3 F5:1 E5 D5 A4:4 -:4',
    'F4:3 -:1 Bb4:4 - F4 D4 F4', 'E4:4 C#4 E4 A4:4 C#5 E5',
    'D5:3 -:1 A4:4 - D5 E5 F5', 'C5:3 D5:1 C5 A4 F4:6 -',
    'Bb4:3 A4:1 G4 D4 F4 G4 A4 Bb4', 'C#5:6 E5 A4:4 -:4',
]
escape = 'F C Dm Am Bb Gm Dm A'
song = [
    'A4:4 C5:3 F5:1 F5:6 E5', 'D5:4 C5:6 - G4 E4',
    'F4:4 A4:3 D5:1 D5:6 C5', 'B4:3 C5:1 B4 G4 E4:4 - A4',
    'F5:6 D5 Bb4:3 A4:1 F4 D4', 'G4:3 Bb4:3 D5 G5:4 F5 E5',
    'F5:3 E5:1 D5 A4 F4 D4 F4 A4', 'E5:6 C#5 A4:6 -',
]
stair = 'Dm C Bb A Gm Dm E A'
reply = [
    'D4:4 A3:4 - D4 C4 A3', 'G3:3 A3:1 C4 G3 E3:4 - G3',
    'Bb3:4 F3:4 - Bb3 A3 F3', 'E3:3 F3:1 E3 C#3 A3:4 - C#4',
    'D4:6 G3 Bb3 D4 E4 F4', 'E4 D4 F4 A4 D4:4 - D4',
    'B3:4 E4:3 D4:1 B3:4 G#3 B3', 'C#4:6 B3 A3:4 -:4',
]
fountain = 'G Em Dm Dm G Am Dm A'
mirror = [
    'B4:3 D5:3 G5 F5 E5 D5 B4', 'G4:4 E4:4 - B4 D5 E5',
    'A4:3 D5:3 F5 E5 D5 A4 F4', 'E4 D4 F4 A4 D5:4 - C5',
    'B4 G4 B4 D5 G5:3 F5:1 E5 D5', 'E5:6 D5 C5:3 B4:1 A4 G4',
    'F4:3 A4:1 D5 E5 F5 E5 D5 A4', 'C#5:4 E5:4 A5:6 -',
]
deeper = 'Bb F C Dm Bb C Gm A'
arc = [
    'D4:8 C4:4 Bb3:4', 'A3:6 C4 F4:4 E4 D4',
    'E4:8 C4:4 G3:4', 'A3:6 D4 A4:4 G4 F4',
    'D4:6 F4 Bb4:4 A4 G4', 'E4:6 G4 C5:4 Bb4 A4',
    'G4:4 F4 D4 Bb3 D4 G4 Bb4', 'A4:8 -:4 E4 C#4',
]

def play(label, changes, tune, feel, voice, swap=0):
    for bar, i, chord in s.phrase(label, changes):
        odd = (swap+i) % 2
        quiet = feel == 'echo'
        high = feel == 'vault'
        long = feel == 'hymn'
        s.line(voice, bar, tune[i], 100 if voice == k else 105, shift=swap if voice == k else 0)
        x, y, z = tones(chord, 55)
        base = BASS[root(chord)] + 12
        if voice != s.strings:
            u, v, w = tones(chord, 48)
            if high or long:
                s.play(s.strings, bar, 0, 7, [v,w], 94)
                s.play(s.strings, bar, 6, 11, [u,v+12], 91)
            else:
                for pos, pitch in [(0, u), (3, w), (6, v), (10, u), (12, v), (14, w)]:
                    if not quiet or pos in (0, 6):
                        s.play(s.strings, bar, pos, 2.5, pitch, 91)
        elif not quiet or odd:
            # Let the piano's high bells answer the descending string line.
            for pos, pitch in [(0, z+12), (6, y+12), (10, x+12)]:
                s.play(k, bar, pos, 4, pitch, 88 if pos else 99)
        roll = [base, x, z, y, x+12, z, y, x] if odd else [base, y, x+12, z, base+7, x, y, z]
        for j, note in enumerate(roll):
            if high and j in [2, 6]:
                continue
            s.play(a, bar, j*2, 3.8, note, (92 if j % 2 else 103) - (6 if quiet else 0))
        pattern = ([(0,0),(6,7),(10,12)] if quiet else
                   [(0,0),(4,7),(6,0),(9,12),(12,7),(14,0)] if odd else
                   [(0,0),(3,0),(6,7),(8,12),(11,7),(14,0)])
        s.low(bar, chord, pattern)
        kick = [0,6,11] if quiet else [0,3,7,10,14] if odd else [0,3,6,8,11]
        s.beat(bar, 'kick', kick, 113, 9)
        s.beat(bar, 'stick' if quiet else 'snare', [8] if quiet else [4,12], 110)
        if not quiet:
            s.beat(bar, 'snare', [6, 9, 15] if odd else [7,10], 51)
        s.beat(bar, 'ride' if high else 'chh', [0, 6, 10, 14] if quiet else range(0, 16, 2), 80, 14)
        if i in (0, 4) and not quiet:
            s.beat(bar, 'crash2' if i == 4 else 'crash', [0], 91)
        if i % 2 and not quiet:
            s.beat(bar, 'ohh', [10], 77)
        if i == 3:
            s.beat(bar, 'tom_low', [13,15], 84)
        if i == 7:
            s.fill(bar, (bar//8) % 5)

play('A locked door', vigil, bell, 'broken', k)
play('Spiral', stair, reply, 'broken', s.strings)
play('Arches', escape, song, 'vault', k)
play('Two shadows', deeper, arc, 'hymn', s.strings)
play('Water below', fountain, mirror, 'echo', k)
play('Stolen light', stair, reply, 'vault', k, 12)
play('First names', vigil, bell, 'hymn', s.strings)
play('Key turns', fountain, mirror, 'broken', k)
play('In the dark', stair, reply, 'echo', s.strings, 1)
play('Last names', deeper, arc, 'vault', k, 12)
play('Open sky', escape, song, 'vault', s.strings, 1)
play('Latch', deeper, arc, 'broken', s.strings)
s.write()
