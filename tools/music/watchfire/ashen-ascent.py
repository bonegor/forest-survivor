"""Ashen Ascent. E Phrygian dominant, guitar tremolo over a fast 3+3+2 groove."""
from band import Band, tones, BASS, root

s = Band('Ashen Ascent', 175, 9331, -12)
r = s.guitar('Coals', 'rock_rhythm')
a = s.add_track('Ember', 'pluck-bandurria', 'acoustic', prange=(40, 84))
k = s.add_track('Glass', 'battle_keys', 'lead', prange=(48, 84))
s.mix = {k: 7, r: -3.5, a: -2.5, s.strings: 1.5, s.bass: 0, s.kit: 0}

stair = 'E F E Dm Am G F E'
cinder = [
    'E4 F4:1 G#4:1 B4:4 - E4 F4 G#4', 'A4:4 F4:3 E4:1 D4 C4 F4 A4',
    'B4:6 G#4 E4:3 D4:1 C4 B3', 'A3:4 D4 F4 A4:3 G4:1 F4 E4',
    'C5:3 B4:1 A4 E4 C4 E4 A4 C5', 'B4:3 A4:1 G4 D4 B3 D4 G4 B4',
    'A4:4 G4 F4 E4:1 F4:1 G4:1 A4:1 Bb4 A4', 'G#4:6 F4 E4:4 -:4',
]
wall = 'E E F E E Am Dm E'
smoke = [
    'E3:4 - E3 G#3 B3 D4 C4', 'B3:4 - G#3 F3:3 G#3:1 E3 B3',
    'C4:4 - A3 F3 A3 C4 F4', 'E4:3 D4:1 B3 G#3 E3:4 -:4',
    'E3:4 - E3 G#3 B3 D4 G#4', 'A4:4 - E4 C4:3 B3:1 A3 C4',
    'D4:3 E4:1 F4 A4 D5:4 C5 A4', 'G#4:3 F4:1 E4 B3 G#3:4 B3 D4',
]
open_sky = 'Am G C F Dm Am F E'
thunder = [
    'A4:6 E4 C5:6 B4', 'D5:6 B4 G4:6 A4',
    'E5:6 D5 C5:3 B4:1 A4 G4', 'A4:6 G4 F4:4 - F4',
    'D5:6 A4 F5:3 E5:1 D5 C5', 'E5:6 C5 A4:4 - A4',
    'C5:3 A4:3 F4 A4:4 G4 F4', 'E4:6 B4 G#4:4 F4 E4',
]
coal = 'Dm Bb F E Dm Bb A E'
scar = [
    'F4:3 E4:1 D4 A3 D4 F4 A4 D5', 'F5:3 E5:1 D5 Bb4 F4 D4 Bb3 D4',
    'C4 F4 A4 C5 F5 E5 C5 A4', 'B4:4 G#4:4 E4:6 -',
    'A4:3 F4:3 D4 A3 D4 F4 A4', 'Bb4:3 A4:3 F4 D4 F4 Bb4 D5',
    'C#5:3 D5:1 E5 C#5 A4 E4 C#4 E4', 'B3:3 E4:3 G#4 B4:4 -:4',
]
fuse = 'F E Dm E F G Am E'
river = [
    'C5 A4 F4 E4 F4:1 A4:1 C5:1 D5:1 E5 F5',
    'E5 B4 G#4 F4 E4:1 F4:1 G#4:1 A4:1 B4 D5',
    'C5 A4 F4 E4 D4:1 E4:1 F4:1 G4:1 A4 C5',
    'B4:4 G#4:4 F4:3 E4:1 D4 B3',
    'C4:1 E4:1 F4:1 A4:1 C5:4 A4 G4 F4 E4',
    'D4:1 F4:1 G4:1 B4:1 D5:4 B4 A4 G4 F4',
    'E4:1 G4:1 A4:1 C5:1 E5:4 D5 C5 B4 A4',
    'G#4:1 A4:1 B4:1 C5:1 B4 G#4 E4:4 -:4',
]

def play(label, changes, tune, mood, part, octave=0):
    for bar, i, chord in s.phrase(label, changes):
        rise, run, air = mood == 'rise', mood == 'run', mood == 'air'
        odd = i % 2
        s.line(part, bar, tune[i], 104 if part == k else 109, shift=octave)
        x, y, z = tones(chord, 55)
        b = BASS[root(chord)] + 12
        if part == k:
            if rise:
                s.play(s.strings, bar, 0, 10, [x, z], 91)
                s.play(s.strings, bar, 9, 7, [y, x+12], 86)
            else:
                for pos in (0, 6, 12) if odd else (0, 3, 6, 8, 11, 14):
                    s.play(s.strings, bar, pos, 2, [x-12, z] if x >= 57 else [x, z], 95)
        elif not air:
            for pos, pitch in [(3,z+12), (6,y+12), (11,x+12), (14,z)]:
                s.play(k, bar, pos, 2, pitch, 86)
        if air or i == 6:
            for beat, low in enumerate([b, x, b+7, y]):
                s.play(a, bar, beat*4, 3, low, 102)
                for pos in (1, 2, 3):
                    s.play(a, bar, beat*4+pos, 1, z+12 if beat < 2 else x+12, 86 + pos*4)
        else:
            for j, p in enumerate([b, x, y, z, b+7, y, x+12, z]):
                s.play(a, bar, j*2, 2.8, p, 94 if j % 3 else 107)
        if not air:
            strokes = ([(0,'X'),(6,'X'),(12,'X')] if rise else
                       [(0,'X'),(3,'X'),(6,'X'),(8,'x'),(10,'x'),(11,'x'),(12,'X'),(14,'x')] if run else
                       [(0,'x'),(2,'x'),(3,'X'),(6,'x'),(7,'x'),(8,'X'),(11,'X'),(14,'x')])
            s.rhythm(r, bar, chord, strokes)
        s.low(bar, chord, [(0,0),(6,7),(8,12),(14,7)] if air else
              [(0,0),(3,7),(6,0),(8,12),(11,7),(14,0)] if odd else
              [(0,0),(2,0),(4,7),(6,0),(8,12),(10,7),(12,0),(14,7)])
        s.beat(bar, 'kick', [0,6,8,14] if air else [0,3,6,8,11,14] if odd else [0,2,6,8,10,14,15], 116, 10)
        s.beat(bar, 'snare', [8] if air else [4,12], 116)
        s.beat(bar, 'ride' if rise else 'chh', range(0, 16, 2), 86, 15)
        s.beat(bar, 'tom_floor' if odd else 'tom_low', [3,11], 98 if not rise else 80)
        if i == 0:
            s.beat(bar, 'crash2', [0], 102)
        if i in (3, 7):
            s.fill(bar, (bar//4 + odd) % 5)

play('Red stair', stair, cinder, 'run', s.strings)
play('Beneath', wall, smoke, 'coal', k)
play('Wind changes', coal, scar, 'coal', s.strings)
play('Firestorm', open_sky, thunder, 'rise', k)
play('White flame', fuse, river, 'run', k)
play('Vent', 'F E Dm E', river, 'air', s.strings)
play('Marble', wall, smoke, 'air', s.strings)
play('Sparks', stair, cinder, 'coal', k)
play('Scoria', coal, scar, 'run', k)
play('Updraft', open_sky, thunder, 'rise', s.strings)
play('Air', stair, cinder, 'air', s.strings)
play('Escape', fuse, river, 'run', k)
play('Horizon', open_sky, thunder, 'rise', k)
s.write()
