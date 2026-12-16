"""Rime Runner. Bowed octaves over a metronomic frost pattern, 150 BPM."""
from band import Band, tones, BASS, root

s = Band('Rime Runner', 150, 920)
ice = s.add_track('Ice', 'pluck-ice', 'acoustic', prange=(46, 84))
p = s.add_track('Glacier', 'battle_keys', 'keys', prange=(48, 84))
s.mix = {ice: -4.5, p: 1.5, s.strings: 2, s.bass: 2, s.kit: 1}

hill = 'Bm G D A Bm G Em F#'
race = [
    'F#4:4 B4:3 C#5:1 D5:4 - A4', 'B4:3 A4:1 G4 F#4 G4:4 D4 E4',
    'F#4:4 A4:3 B4:1 D5:4 - E5', 'C#5:6 B4 A4:4 E4 F#4',
    'D5:6 E5 F#5:4 E5 D5', 'B4:3 A4:1 G4 F#4 D4:4 - D4',
    'E4 F#4 G4 B4 E5:4 D5 B4', 'A#4:6 F#4 C#4:4 - F#4',
]
west = 'Em A D G C Bm G F#'
ribbons = [
    'B3:4 E4:4 - G4 F#4 E4', 'C#4:3 E4:1 A4 B4 A4:4 - G4',
    'F#4:4 D4 A3 D4 E4 F#4 A4', 'G4:6 B4 D5:4 -:4',
    'C5:4 G4:4 E4:3 D4:1 E4 G4', 'F#4 B3 D4 F#4 B4:4 A4 F#4',
    'G4:4 B4:4 D5:4 B4 G4', 'F#4:8 -:4 C#4 A#3',
]
cloud = 'D A Bm F#m G D Em A'
sweep = [
    'D5:8 A4:4 F#4:4', 'C#5:8 A4:4 - E4',
    'B4:6 C#5 D5:4 F#5 E5', 'C#5:6 A4 F#4:4 - F#4',
    'G4:6 B4 E5:4 D5 B4', 'A4:6 F#4 D4:4 E4 F#4',
    'G4:3 F#4:1 E4 D4 B3:4 E4 G4', 'A4:8 - E4 A4 C#5',
]
whiteout = 'Bm A G F# Em D C F#'
snow = [
    'B3 D4 F#4 B4 D5 C#5 B4 A4', 'C#5 A4 E4 C#4 A3 C#4 E4 A4',
    'B3 D4 G4 B4 E5 D5 B4 A4', 'A#4 F#4 C#4 A#3 F#3 A#3 C#4 F#4',
    'G3 B3 E4 G4 B4 G4 F#4 E4', 'D4 F#4 A4 D5 F#5 E5 D5 A4',
    'G4 E4 C4 G3 C4 E4 G4 C5', 'C#5:4 A#4 F#4 C#4:4 A#3 C#4',
]
dusk = 'G Bm G D Em Bm F# F#'
lights = [
    'D4:4 B3:4 G3:6 -', 'F#3:6 B3 D4:4 C#4 B3',
    'G3:4 D4:4 B3:6 -', 'A3:6 D4 F#4:6 A4',
    'B4:4 G4 E4 B3:4 D4 E4', 'F#4:6 G4 F#4:4 D4 B3',
    'A#3:4 C#4 F#4 A#4:4 F#4 A#4', 'C#5:6 E5 C#5:6 -',
]

def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        peak, soft = mode == 'sail', mode == 'fall'
        s.line(voice, bar, tune[i], 110 if voice == s.strings else 94)
        x, y, z = tones(chord, 51)
        if voice == p:
            s.play(s.strings, bar, 0, 8, [x, z], 91)
            s.play(s.strings, bar, 8, 8, [y, x+12], 88)
        else:
            for j in ([0, 6, 12] if peak else [0, 8]):
                s.play(p, bar, j, 4 if peak else 7, [x, z] if not j else [y, x+12], 80)
            if peak:
                s.line(s.strings, bar, tune[i], 83, shift=-12)
        # Repeated high fifth and an alternating lower voice, reversed on the descent.
        notes = [x+12, z, y+12, z, x+12, y, z+12, y]
        if i % 2:
            notes = [y+12, x, z+12, y, x+12, z, y+12, z]
        for j, pitch in enumerate(notes):
            if soft and j % 2:
                continue
            s.play(ice, bar, j*2, 2.8, pitch, 91 if j % 2 == 0 else 76)
        s.low(bar, chord, [(0,0),(6,7),(8,12),(12,7)] if soft else
              [(0,0),(2,12),(4,7),(6,0),(8,0),(10,12),(12,7),(14,0)] if i % 2 else
              [(0,0),(2,12),(4,0),(6,7),(8,0),(10,12),(12,7),(14,12)])
        s.beat(bar, 'kick', [0,6,12] if soft else [0,4,8,12,15] if i % 2 else [0,4,8,12], 117, 12)
        s.beat(bar, 'snare', [8] if soft else [4,12], 114)
        s.beat(bar, 'ride' if peak else 'chh', range(0, 16, 2), 87, 16)
        if i % 2 == 1 and not soft:
            s.beat(bar, 'ohh', [6, 14], 84)
        if i in (0, 4) and not soft:
            s.beat(bar, 'crash2', [0], 95)
        if i == 3:
            s.beat(bar, 'tom_low', [10,14], 97)
        if i == 7:
            s.fill(bar, (bar//8) % 5)

play('Frostfell', hill, race, s.strings, 'run')
play('River of ice', west, ribbons, p, 'run')
play('Northern lights', cloud, sweep, s.strings, 'sail')
play('The pass', dusk, lights, p, 'fall')
play('Downhill', whiteout, snow, s.strings, 'run')
play('On the ridge', hill, race, p, 'run')
play('Silver', cloud, sweep, s.strings, 'run')
play('Eclipse', dusk, lights, s.strings, 'fall')
play('Slide', whiteout, snow, p, 'run')
play('Wings', west, ribbons, s.strings, 'sail')
play('One more hill', hill, race, s.strings, 'sail')
s.write()
