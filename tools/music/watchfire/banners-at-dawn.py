"""Banners at Dawn. The victory sting finishes in A major. Stay on A for its four seconds."""
from band import Band, tones, BASS, root

s = Band('Banners at Dawn', 120, 1760, -14)
h = s.add_track('Harp', 'pluck-harp', 'acoustic', prange=(40, 84))
c = s.add_track('Cittern', 'pluck-cittern', 'acoustic', prange=(40, 84))
s.mix = {h: -4.5, c: -3, s.strings: 6, s.kit: -2, s.bass: 1.5}

# Strengthen the end of the dawn call, then turn the camp theme into a march.
arch = [
    '-:8 A3:4 E4:4', 'A4:6 C#5 E5:4 C#5 A4',
    'F#4:3 A4:3 C#5 B4:4 A4 F#4', 'G#4:6 E4 B3:4 E4 G#4',
    'A4:4 F#4:3 E4:1 D4:4 - E4', 'E4:3 A4:3 B4 C#5:6 A4',
    'D5:3 C#5:1 B4:4 A4:4 F#4 A4', 'G#4:6 B4 E5:6 -',
]
air = [
    'A4:3 E5:3 D5 C#5:4 B4 A4', 'F#4:4 A4:4 D5:6 -',
    'C#5:3 B4:1 A4 F#4 E4:4 - F#4', 'G#4:6 E4 B3:4 E4 G#4',
    'A4:4 C#5:4 E5:3 D5:1 C#5 B4', 'A4:4 D5:4 F#5:6 E5',
    'D5:3 C#5:3 B4 A4:4 B4 D5', 'C#5:10 - A4 E4',
]
road = [
    'F#4:3 A4:3 B4 C#5:4 A4 F#4', 'E4:6 C#4 G#3:4 C#4 E4',
    'D4:4 A4:3 B4:1 C#5:4 B4 A4', 'E4:6 C#4 A3:6 -',
    'B3:4 F#4:4 D4:4 B3 D4', 'E4:3 F#4:3 G#4 B4:4 G#4 E4',
    'A4:6 F#4 D4:4 F#4 A4', 'B4:8 -:4 E4 G#4',
]
coda = [
    'E5:4 D5:3 C#5:1 B4:4 A4 E4', 'A4:8 F#4:4 D4 E4',
    'F#4:6 C#5 A4:4 F#4 E4', 'B4:4 G#4:4 E4:6 -',
    'D4:4 E4:4 F#4:4 A4 B4', 'C#5:6 B4 A4:4 - E4',
    'F#4:4 D4:4 A3:4 D4 F#4', 'G#4:8 B4:4 E4:4',
]


def play(label, changes, tune, voice, mode):
    for bar, i, chord in s.phrase(label, changes):
        rise = mode == 'rise'
        soft = mode == 'quiet' or bar < 2 or bar > 37
        s.line(voice, bar, tune[i], 100 if rise else 88, gate=.99)
        b = BASS[root(chord)] + 12
        u, v, w = tones(chord, 54)
        if voice == s.strings:
            for j in ([6, 14] if soft else [2, 6, 10, 14]):
                s.play(c, bar, j, 2, [u, w] if j == 6 else [u, v], 73 if soft else 78)
        else:
            lo, mid, hi = tones(chord, 45)
            s.play(s.strings, bar, 0, 16, [lo, hi], 68, gate=.99, hum_ms=3)
        seq = [b, v, w, v, u+12, w, v, w] if i % 2 else [b, u, v, w, b+7, v, w, u+12]
        for j, p in enumerate(seq):
            if (soft and j in [1, 5, 7]) or (bar == 0 and j < 4):
                continue
            s.play(h, bar, j*2, 5, p, 84 if j % 4 == 0 else 71, hum_ms=3)
        if not bar:
            continue
        if soft:
            s.low(bar, chord, [(0, 0), (10, 7)])
            s.beat(bar, 'tom_floor', [0], 76)
            s.beat(bar, 'tom_mid', [10, 12], 68)
        else:
            s.low(bar, chord, [(0, 0), (6, 7), (8, 12), (12, 7), (14, 12)] if rise else [(0, 0), (6, 7), (8, 12)])
            s.beat(bar, 'kick', [0, 6, 8, 11] if rise else [0, 8], 105, 11)
            s.beat(bar, 'snare', [4, 12], 103)
            s.beat(bar, 'snare', [3, 5, 10, 11] if i % 2 else [7, 11, 14], 56)
            s.beat(bar, 'ride' if rise else 'chh', range(0, 16, 2), 80, 19)
            if i == 0 or bar == 2:
                s.beat(bar, 'crash2', [0], 85)
        if i == 7 and bar < 32:
            s.fill(bar, [1, 0, 4, 2][bar//8])


play('The eastern gate', 'A A F#m E D A Bm E', arch, s.strings, 'walk')
play('Raise the colours', 'A D F#m E A D E A', air, s.strings, 'rise')
play('The long road back', 'F#m C#m D A Bm E D E', road, c, 'quiet')
play('Home again', 'A D F#m E A D E A', air, s.strings, 'rise')
play('Lower the flags', 'A D F#m E D A D E', coda, c, 'walk')
s.write()
