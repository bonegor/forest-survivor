"""The Last Pyre. A low E pedal, falling semitones and half-time strings, 168 BPM."""
from band import Band, power, tones, root

s = Band('The Last Pyre', 168, 9031, -12)
r = s.guitar('Furnace', 'metal_rhythm')
g = s.guitar('Comet', 'metal_lead', 'lead')
s.mix = {r: 0, g: -3.5, s.bass: 1.5, s.strings: 3, s.kit: 0}

pit = 'Em F Em C Em D F B'
fall = [
    'E4:6 B3 E4:3 F4:1 G4 E4', 'F4:6 C4 F4:3 G4:1 A4 F4',
    'E4:6 B3 G4:3 F4:1 E4 B3', 'C4:4 G3:4 C4:6 -',
    'B3:4 E4 B3 G4:3 A4:1 B4 G4', 'A4:4 F#4 D4 A3:4 - D4',
    'C5:3 B4:1 A4 F4 C4 E4 F4 A4', 'B4:6 F#4 D#4:4 -:4',
]
storm = 'Am F C G Am Dm F E'
flame = [
    'E5:6 C5 A4:4 B4 C5', 'A4:6 F4 C4:4 - A3',
    'G3:3 C4:3 E4 G4:4 B4 C5', 'D5:6 B4 G4:4 - D4',
    'A4:6 E4 C5:3 B4:1 A4 G4', 'F4:4 A4 D5 C5:4 A4 F4',
    'A4:3 G4:3 F4 E4:3 D4:1 C4 B3', 'E4:4 G#4:4 B4:6 -',
]
red = 'Em Em Em Em G F E B'
steel = [
    'E3:3 F3:3 E3:4 - B3 A3', 'G3:3 F3:3 E3:4 -:4 B3',
    'E3:3 F3:3 E3:4 G3 A3 B3', 'C4:3 B3:3 A3:4 - F3 E3',
    'G3:4 D4:3 C4:1 B3:4 A3 G3', 'F3:4 C4:3 B3:1 A3:4 G3 F3',
    'E3:3 G#3:3 B3 E4:4 D4 C4', 'B3:6 D#4 F#4:4 -:4',
]
glass = 'C D Em Em Am Em F B'
rift = [
    'E4:6 G4 C5:4 B4 G4', 'F#4:6 A4 D5:4 C5 A4',
    'B4:8 G4:4 E4:4', 'F#4:6 G4 E4:6 -',
    'E4:4 A4:4 C5:6 B4', 'G4:4 E4:4 B3:6 G3',
    'A3:4 C4:4 F4:4 A4 C5', 'B4:4 A4 F#4 D#4:4 -:4',
]
vault = 'Am G F E Dm Am F E'
fire = [
    'A3:1 C4:1 E4:1 A4:1 C5:3 B4:1 A4 G4 E4 C4',
    'G3:1 B3:1 D4:1 G4:1 B4:3 A4:1 G4 F4 D4 B3',
    'F3:1 A3:1 C4:1 F4:1 A4:3 G4:1 F4 E4 C4 A3',
    'E3:1 G#3:1 B3:1 E4:1 G#4:4 B4 E5 D5 B4',
    'D5:3 C5:1 A4 F4 D4:1 F4:1 A4:1 C5:1 D5:4',
    'E5:3 D5:1 C5 A4 E4:1 G4:1 A4:1 B4:1 C5:4',
    'C5 B4 A4 G4 F4:1 E4:1 D4:1 C4:1 B3 A3',
    'G#3:6 B3 E4:3 F4:1 E4 B3',
]

def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        peak, half = mode == 'scream', mode == 'crawl'
        odd = (bar//8 + i) % 2
        s.line(voice, bar, tune[i], 110)
        if voice == g:
            x, y, z = tones(chord, 48)
            if peak:
                s.play(s.strings, bar, 0, 7, [x, z], 91)
                s.play(s.strings, bar, 6, 11, [y, x+12], 92)
            else:
                for pos in (0, 4, 6, 10, 12):
                    s.play(s.strings, bar, pos, 2, z if pos % 4 else y, 91)
        if mode == 'pedal':
            # The close E-F grind releases onto the chord over the snare.
            for j in (0, 1, 4, 5, 6, 9, 10, 12, 14):
                if j in (6, 12):
                    s.play(r, bar, j, 2, power(root(chord)), 119, art='sus')
                else:
                    s.play(r, bar, j, 1, power('F' if odd and j == 5 else 'E', False), 106, art='mute')
        elif half:
            s.rhythm(r, bar, chord, [(0,'X'),(6,'-'),(8,'X'),(14,'x')] if odd else [(0,'X'),(10,'X')])
        elif peak:
            s.rhythm(r, bar, chord, [(0,'X'),(4,'x'),(6,'X'),(10,'x'),(12,'X'),(14,'X')])
        else:
            s.rhythm(r, bar, chord, [(0,'X'),(2,'x'),(3,'x'),(4,'x'),(6,'X'),(8,'x'),(9,'x'),(10,'X'),(14,'x')])
        s.low(bar, chord, [(0,0),(6,7),(8,0),(12,12)] if half else
              [(0,0),(2,0),(4,7),(6,0),(8,0),(10,12),(12,7),(14,0)] if odd else
              [(0,0),(1,0),(4,0),(5,0),(6,7),(9,0),(10,0),(12,12),(14,7)])
        kick = ([0,6,10,14] if half else [0,1,2,3,6,8,9,10,11,14,15] if peak else
                [0,1,4,5,6,9,10,12,14] if mode == 'pedal' else [0,3,6,7,8,10,14])
        s.beat(bar, 'kick', kick, 115, 12)
        s.beat(bar, 'snare', [8] if half else [4,12], 118)
        s.beat(bar, 'ride' if peak else 'chh', range(0, 16, 2), 86, 13)
        if half or mode == 'pedal':
            s.beat(bar, 'tom_floor', [0, 6, 12], 98)
        if i in (0,4):
            s.beat(bar, 'crash2' if i == 4 else 'crash', [0], 102)
        if i in (3,7):
            s.fill(bar, 3 if i == 3 else (bar//8) % 5)

play('Abyss', pit, fall, s.strings, 'pedal')
play('Iron rain', red, steel, g, 'drive')
play('A star falls', storm, flame, g, 'scream')
play('Splinter', glass, rift, s.strings, 'crawl')
play('Rivet', red, steel, s.strings, 'pedal')
play('Caldera', pit, fall, g, 'drive')
play('Jagged light', glass, rift, g, 'scream')
play('Molten sky', vault, fire, g, 'drive')
play('Wings of ash', storm, flame, s.strings, 'crawl')
play('Riven', pit, fall, g, 'pedal')
play('Last stand', storm, flame, g, 'scream')
play('Smoke clears', glass, rift, s.strings, 'drive')
s.write()
