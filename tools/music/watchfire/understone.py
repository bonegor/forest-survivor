"""Understone. B minor reel in compound time, 140 dotted quarters a minute."""
from band import Band, n, tones, BASS, root

s = Band('Understone', 140, 485)
e = s.guitar('Echo', 'clean_echo', 'lead')
a = s.add_track('Cittern', 'pluck-cittern', 'acoustic', prange=(40, 84))
s.mix = {e: -8.5, a: -1.5, s.strings: 2, s.bass: 1.5, s.kit: 0}

# Four groups of three. An underscore extends a note through another triplet eighth.
def reel(part, bar, phrase, velocity, octave):
    seq = phrase.split()
    if len(seq) != 12:
        raise ValueError(f'Bad reel subdivision in {phrase}')
    for j, note in enumerate(seq):
        if note in ('_', '-'):
            continue
        end = j+1
        while end < len(seq) and seq[end] == '_':
            end += 1
        s.play(part, bar, j*4/3, (end-j)*4/3, n(note) + octave, velocity + (9 if j % 3 == 0 else -3),
               gate=.92, hum_ms=2, art='sus' if part == e else None)

arch = 'Bm G D F# Bm G Em F#'
tunnel = [
    'B3 _ D4 F#4 _ D4 B3 D4 E4 F#4 _ _',
    'G4 _ F#4 E4 D4 B3 G3 _ _ - A3 B3',
    'D4 _ F#4 A4 _ F#4 D4 F#4 A4 D5 _ _',
    'C#5 _ B4 A#4 F#4 C#4 F#4 _ _ - F#4 A#4',
    'B4 _ A4 F#4 _ D4 B3 D4 E4 F#4 _ _',
    'G4 _ F#4 E4 D4 B3 D4 _ B3 G3 A3 B3',
    'E4 _ G4 B4 _ A4 G4 E4 D4 B3 _ E4',
    'C#4 _ _ A#3 _ _ F#3 _ _ - F#3 A#3',
]
rush = 'D A Bm G D Em G F#'
river = [
    'F#4 _ _ A4 _ _ D5 _ C#5 B4 A4 F#4',
    'E4 _ _ A4 _ E4 C#4 _ _ - B3 C#4',
    'D4 _ F#4 B4 _ D5 C#5 B4 A4 F#4 _ _',
    'G4 _ _ B4 _ A4 G4 D4 B3 G3 _ _',
    'A3 D4 F#4 A4 _ _ F#4 A4 C#5 D5 _ _',
    'B4 _ G4 E4 _ _ G4 B4 D5 E5 _ D5',
    'B4 _ _ A4 G4 E4 D4 _ E4 G4 _ B4',
    'A#4 _ _ F#4 _ _ C#4 F#4 A#4 C#5 _ _',
]
wheel = 'Em Bm G D Em Bm C F#'
eddy = [
    'E4 B3 G3 E3 G3 B3 E4 _ _ G4 _ E4',
    'D4 B3 F#3 D3 F#3 B3 D4 _ _ F#4 _ D4',
    'B3 G3 D3 G3 B3 D4 G4 _ _ B4 _ G4',
    'A3 F#3 D3 F#3 A3 D4 F#4 _ _ A4 _ F#4',
    'G4 _ E4 B3 E4 G4 B4 _ G4 E4 _ B3',
    'F#4 _ D4 B3 D4 F#4 B4 _ A4 F#4 _ D4',
    'E4 _ C4 G3 C4 E4 G4 _ F#4 E4 D4 C4',
    'A#3 _ C#4 F#4 _ G4 F#4 _ _ - C#4 A#3',
]
span = 'G A D Bm G A Em F#'
light = [
    'D4 _ _ G4 _ _ B4 _ _ A4 G4 F#4',
    'E4 _ _ C#4 _ _ A3 _ _ - A3 C#4',
    'D4 _ _ F#4 _ _ A4 _ _ B4 A4 F#4',
    'D4 _ _ B3 _ _ F#3 _ _ - B3 D4',
    'G4 _ _ D4 _ _ B3 _ D4 F#4 _ G4',
    'A4 _ _ E4 _ _ C#4 _ E4 G4 _ A4',
    'B4 _ _ E5 _ D5 B4 G4 E4 D4 _ E4',
    'F#4 _ _ - A#4 C#5 E5 C#5 A#4 F#4 _ _',
]

def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        driving, low = mode == 'reel', mode == 'low'
        reel(voice, bar, tune[i], 100 if voice == s.strings else 104, 0)
        x, y, z = tones(chord, 54)
        bass = BASS[root(chord)] + 12
        if voice == e:
            for j in ([0, 6, 9] if low else [0, 3, 5, 6, 9, 11]):
                s.play(s.strings, bar, j*4/3, 2 if not low else 4, [x, z] if j % 3 == 0 else y,
                       91 if j % 3 == 0 else 78)
        elif not low:
            for j, p in ((0,z), (5,x+12), (9,y)):
                s.play(e, bar, j*4/3, 3, p, 81, art='sus')
        # A low open string and a pair of upstrokes. On the way back, roll the chords.
        for j in range(12):
            if low and j in [1, 4, 7, 10]:
                continue
            pick = [bass, y, z, x+12, z, y, bass+7, x, y, z, y, x]
            if driving and j % 3 == 0:
                for string, note in enumerate((x,y,z)):
                    s.play(a, bar, j*4/3 + string*.12, 1.8, note, 98)
            elif not driving or j % 3 == 2:
                s.play(a, bar, j*4/3, 2.4, pick[j], 99 if j % 3 == 0 else 83)
        rhythm = [(0,0), (3,7), (6,0), (9,12)] if low else [(0,0), (2,0), (3,7), (5,0), (6,12), (8,7), (9,0), (11,7)]
        s.low(bar, chord, [(j*4/3, p) for j, p in rhythm])
        kick = [0, 6, 8] if low else [0, 2, 5, 6, 8, 11] if i % 2 else [0, 5, 6, 10]
        s.beat(bar, 'kick', [j*4/3 for j in kick], 115, 13)
        s.beat(bar, 'snare', [8] if low else [4,12], 114)
        s.beat(bar, 'ride' if driving else 'chh', [j*4/3 for j in range(12) if j % 3 != 1], 87, 19)
        if i in (0, 4) and not low:
            s.beat(bar, 'crash', [0], 91)
        if i in (3, 7):
            s.remove(s.kit, bar, 11.9, 15.9)
            for j, name in enumerate(['snare', 'tom_mid', 'tom_low'] if i == 7 else ['snare', 'snare', 'tom_hi']):
                s.beat(bar, name, [12+4*j/3], 109 - j*4)
            if driving:
                s.beat(bar, 'tom_floor', [15+1/3], 92)

play('Three knocks', 'Bm G D F#', tunnel, s.strings, 'low')
play('After the current', arch, tunnel, e, 'step')
play('Water wheel', wheel, eddy, s.strings, 'reel')
play('River road', rush, river, e, 'reel')
play('Sluice', span, light, s.strings, 'low')
play('Through the bars', wheel, eddy, e, 'step')
play('Echo gallery', arch, tunnel, s.strings, 'step')
play('Overhead', span, light, e, 'reel')
play('Downstream', rush, river, s.strings, 'step')
play('A crack of day', span, light, e, 'low')
play('Turning', wheel, eddy, s.strings, 'step')
s.write()
