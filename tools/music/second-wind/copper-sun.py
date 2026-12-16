"""Sunscorch — a rider's song for bows, zither, frame drums and a broken beat."""
from score import Score

S = Score('Copper Sun', 160, 'F# minor', 268, 32, room=1.41)
S.add('Riders', 'strings', db=-2.7, pan=-.14, echo=.08, group='Melody')
S.add('Dancer', 'fiddle', db=-5.4, pan=.09, hall=.43, echo=.18, group='Melody')
S.add('Flame', 'sail', db=-5.2, group='Melody')
S.add('Ridge', 'horn', db=-6.1, pan=.16, echo=.11, group='Melody')
S.add('Silk', 'zither', db=-5, pan=.18, echo=.23, group='Melody')
S.add('Arc', 'bend', db=-6, pan=-.2, echo=.19, group='Melody')
S.add('Sand', 'piano', db=-4.5, pan=-.24, echo=.12, group='Melody')
S.add('Step', 'low', db=-5.5, pan=.20, hall=.21)
S.add('Run', 'bows', db=-8, pan=-.28, hall=.28)
S.add('Heat', 'wire', db=-10, pan=.32, echo=.15)
S.add('drive', db=-1.9, duck=4.4)
S.add('tek', db=-10.3, pan=.33)
S.add('ka', db=-12.3, pan=-.26)
S.add('doum', db=-7.6, pan=-.11)

# The leap to C# and two-note answer persist when piano takes over at bar 57.
HOOK = """
C#5:3 F#5:5 E5:2 C#5:3 A4:3 | B4:3 D5:3 C#5:2 B4:4 A4 G#4 |
A4:4 C#5:2 F#5:2 G#5:3 A5:3 G#5 | E5:7 -:1 C#5:3 B4:1 G#4 A4 |
F#4:3 A4:1 C#5:4 B4:3 A4:1 F#4:4 | E4:3 G#4:3 B4:2 C#5:3 B4:3 G#4 |
A4:4 G#4 F#4 G#4:2 A4:1 B4:1 C#5:2 D5 | C#5:6 -:2 C#5:3 F5:1 F#5:4
"""
REPLY = """
-:6 F#5 E5 D5 C#5 A4 | B4:3 C#5:1 D5:2 E5 F#5:4 E5:4 |
C#5:5 -:1 A5:1 G#5:1 F#5 E5 C#5 B4 | G#4:6 -:2 G#5:2 F#5 B4 E5 |
C#5:6 F#5:1 G#5:1 A5:4 F#5 D5 | B4:5 -:1 E5:1 F#5:1 G#5:4 B5 A5 |
G#5 F#5 E5 C#5 B4:3 C#5:1 D5:3 B4:1 | C#5:6 B4:2 G#4:3 F4:1 F#4:4
"""
VERSE = """
F#4 C#5:3 B4:1 A4 F#4:4 -:2 C#4 | E4 F4 F#4:3 G#4:1 A4:3 G#4:1 F#4:2 - |
D4:3 A4:1 B4:4 C#5 D5:1 C#5:1 B4 A4 | G#4:4 -:2 F4 G#4 A4 B4 C#5 |
F#4:3 C#5:1 F#5:3 E5:1 C#5 A4:4 - | B4:3 D5:1 F#5:4 E5:1 D5:1 C#5 B4 D5 |
C#5:2 A4:1 B4:1 C#5 E5 G#4 B4 G#4 E4 | F4:4 G#4:4 C#5:4 -:4
"""
LIFT = """
F#5:6 A5:2 E5:6 C#5 | B4:4 C#5 D5 B4:4 F#4:4 |
A4:6 C#5:2 G#4:5 -:1 A4 | B4:4 -:2 G#4 C#5:6 B4 |
D5:4 F#5 A5:1 G#5:1 F#5:4 E5 D5 | E5:6 G#5:2 E5:4 C#5:4 |
B4:3 D5:1 F#5:2 G#5 A5:4 F#5:4 | F5:6 G#5:2 C#6:4 -:4
"""
CROSS = """
F#5 A5:1 G#5:1 F#5 E5 C#5 A4:1 B4:1 C#5 E5 | D5:4 B4 C#5:1 D5:1 F#5 D5 B4 G#4 |
A4 C#5 E5 G#5:1 F#5:1 E5 C#5 A4 E4 | F4:3 G#4:1 C#5 G#4 F5:3 C#5:1 B4 G#4 |
D5:3 E5:1 F#5:4 -:2 D5 B4 A4 | G#4:3 E5:1 B4:4 -:2 E5 G#5 E5 |
A5 F#5 E5 C#5 B4 G#4 A4:1 B4:1 C#5 | F5:3 C#5:3 G#4:2 F4:3 G#4:1 C#5:4
"""
HYMN = """
D4:6 A4:2 F#4:4 D4 E4 | B3:6 G#4:2 E4:4 B3:4 |
C#4:4 E4 A4 B4:3 C#5:1 A4:4 | G#4:8 -:2 C#4 E4 G#4 |
A4:4 D5:4 C#5:4 A4:4 | B4:4 E5:4 D5:4 C#5:4 |
C#5:3 B4:1 A4:4 F#4:6 E4 | F4:8 G#4:4 -:4
"""
CHANGES = 'Dmaj7 E F#m C#m7 D E Bm7 C#'
STREET = 'F#m F#m/E Bm C# F#m D A/E C#'
RAMP = 'D Bm A C#m D E Bm C#'
BREAK = 'D E A C#m D E F#m C#'
RUN = [(0,2),(3,2),(6,2,12),(8,2),(10,1.5,7),(12,3),(15,1,7)]
GALLOP = [(0,2),(2,2,12),(4,1),(6,2),(8,2),(11,1,7),(12,2,12),(14,2,7)]
LUNGE = [(0,3),(3,3),(6,2,7),(8,3),(11,1,12),(12,3,7)]


def scene(label, changes, kind, *, turn=0):
    opening = S.cursor
    for b, i, c in S.block(label, changes):
        peak = kind in ('race', 'chorus', 'final')
        soft = kind in ('well', 'out')
        if i == 0:
            S.hits('boom', b, [0], 91 if soft else 115)
            S.hits('crash', b, [0], 77 if soft else 108)
            if b and not soft:
                S.hits('sweep', b-1, [0], 108, 79, length=16.95)
        if i in (0, 4) and peak:
            S.hits('down', b, [0], 105, 78, length=19)
        if kind != 'well':
            S.hits('doum', b, [0,6,10] if i%2 else [0,3,8,14], 104)
            S.hits('tek', b, [4,7,12,15] if i%2 else [4,6,11,12], 101)
            S.hits('ka', b, [3,9,13] if i%2 else [1,5,9,15], 93)
            if i%2:
                S.hits('shaker', b, 'x+Xox+Xo', 89)
        if soft:
            S.strum('Sand', b, 0, 9.5, [c.bass(34)]+c.voice(51), 89)
            S.pulse('harp', b, c, '.2.423.5' if i%2 else '..2.4532', 88, gate=2.1)
            S.note('cello', b, 0, 16, c.bass(39), 83+i)
            if i >= 4:
                S.hits('drum', b, [0,6,10,14], 89+3*i)
            if kind == 'out':
                S.low('drive', b, c, [(0,4),(6,2),(8,5)], 98)
                S.drums(b, 'x.....x...x.....', '........x.......', 'xoxoXoxo', 100)
            continue
        if kind == 'verse':
            S.drums(b, 'x.....x...x....+' if i%2 else 'X..x....x..x....', '....x..g....X...', 'xoX+xgX+' if turn else 'x...+...x...+.o.', 109)
            S.low('pluck', b, c, RUN if i%2 else LUNGE)
            S.pulse('Step', b, c, '0.20.323' if i%2 else '0.230..2', 103, 37)
            S.strum('Sand', b, 6 if i%2 else 3, 5, c.voice(56), 89)
            if turn:
                S.pulse('Heat', b, c, '2..4.325..34.2.3', 98, 56)
                S.note('viola', b, 0, 16, c.voice(54)[-1], 91)
        elif kind == 'rise':
            S.low('drive', b, c, [(0,6),(6,2),(8,4),(12,4,12)], 100)
            S.pulse('Step', b, c, '02030203', 88+3*i, 37)
            S.pulse('Run', b, c, '.3..2.4.' if i<4 else '.32.4234', 86+3*i, 52)
            S.drums(b, 'x...x...x...x...' if i>=4 else 'X.....x...x.....','....+.......x...', 'x+X+x+X+', 102+i)
            S.note('aura', b, 0, 16, c.voice(53), 85+3*i, 1)
            if i>=5:
                S.hits('march', b, 'x.x.x.x.x.x.xxxx' if i==7 else 'x..+x..+x..+x..+', 85+i*3)
        else:
            S.drums(b, ('X....+x...x..x..','X..x....x.x....+','X....+x.x..x..x.','X..x..x...x..x..')[i%4],
                    '....X..g....X..g' if i%2 else '....X.......X...', 'XoX+xgX+x+XgXoX+' if peak else 'x+Xox+Xo', 114)
            S.hits('clap', b, [4,12], 102 if peak else 82)
            S.low('drive', b, c, GALLOP if i%2 else RUN, 110)
            S.pulse('Step', b, c, '00302032' if i%2 else '02030032', 104, 37)
            S.pulse('Run', b, c, '.32..42.' if i%2 else '.24.3.2.', 101, 51)
            if kind != 'race':
                S.note('aura', b, 0, 16, c.voice(55), 102, 1)
                for t in ([0,6,12] if i%2 else [0,3,8]):
                    S.note('punch', b, t, 2.4, c.root(37), 106)
            if peak:
                S.pulse('Heat', b, c, '2..324.3.23.43.2', 96, 53)
                if i%2==0:
                    S.hits('wash', b, [0], 106, 52)
        if i in (3,7):
            S.fill(b, 10 if i==7 else 12, roll=['sg12kS','S.23','skgs23','sgk3'][turn%4] if i==7 else 'sgS.')
    return opening


a = scene('The leap', CHANGES, 'open')
S.line('Riders', a, HOOK)
S.line('Dancer', a, HOOK, 96, lag=.07)
S.line('Ridge', a, HOOK, 100, octave=-1)
a = scene('Market', STREET, 'verse')
S.line('Silk', a, VERSE, 108, gate=1.48)
S.line('Ridge', a+4, 'C#4:8 A3:8 | B3:8 D4:8 | E4:8 B3:8 | C#4:10', 95)
a = scene('Windcatchers', STREET, 'verse', turn=1)
S.line('Arc', a, VERSE, gate=1.23)
S.line('Riders', a+4, VERSE.split('|',4)[-1], 101)
a = scene('The climb', RAMP, 'rise', turn=2)
S.line('Riders', a, LIFT)
S.line('Ridge', a, LIFT, 102, octave=-1)
a = scene('Copper Sun', CHANGES, 'chorus', turn=2)
S.line('Riders', a, HOOK, 111)
S.line('Flame', a, HOOK, 106)
S.line('Dancer', a, HOOK, 93, octave=-1)
a = scene('The answer', CHANGES, 'chorus', turn=1)
S.line('Riders', a, REPLY)
S.line('Flame', a, REPLY)
S.line('Ridge', a, HOOK, 101, octave=-1)
a = scene('The chase', STREET, 'race', turn=3)
S.line('Silk', a, CROSS, 113, gate=1.28)
S.line('Dancer', a, CROSS, 104)
a = scene('The well', BREAK, 'well')
S.line('Sand', a, HYMN, 103, octave=1, gate=1.38)
S.line('Ridge', a+4, HYMN.split('|',4)[-1], 93)
a = scene('Sunset', STREET, 'verse', turn=1)
S.line('Ridge', a, VERSE, 108)
S.line('Silk', a, VERSE, 90, gate=1.29)
a = scene('Rooftops', STREET, 'race', turn=1)
S.line('Dancer', a, CROSS, 108)
S.line('Flame', a+4, CROSS.split('|',4)[-1], 102)
a = scene('Signal fires', RAMP, 'rise', turn=3)
S.line('Arc', a, LIFT, 109, octave=-1, gate=1.32)
S.line('Riders', a, LIFT)
S.line('Dancer', a+4, LIFT.split('|',4)[-1], 97)
for text, label, turn in ((HOOK, 'On the ridge', 0), (REPLY, 'No looking back', 1)):
    a = scene(label, CHANGES, 'final', turn=turn)
    S.line('Riders', a, text, 113)
    S.line('Flame', a, text, 112)
    S.line('Ridge', a, HOOK, 106, octave=-1)
    S.line('Dancer', a, text, 104, lag=.06)
a = scene('Racing the light', BREAK, 'out')
S.line('Silk', a, HYMN, 104, gate=1.56)
S.line('Riders', a+4, HYMN.split('|',4)[-1], 105, octave=1)
S.fill(a+7, 8, roll='kgsg0123')

# A live kit doubles only the big hits, leaving space for the hand drums.
S.add('kit', 'drums', db=-7.6, hall=.12)
for begin in (0, 32, 40, 48, 72, 88, 96):
    S.kit(begin, 'crash2', [0], 106)
    for i in range(8):
        b = begin + i
        S.kit(b, 'snare', [4,12] if i!=7 else [4], 109+i%3)
        S.kit(b, 'kick', [0,6,8] if i%2==0 else [0,3,8], 105)
        S.kit(b, 'ride' if begin >= 32 else 'chh', 'XoX+XoX+', 93)
        if i%4==3:
            S.kit(b, 'ohh', [10], 90)
            S.kit(b, 'tom_hi', [12.5], 104)
            S.kit(b, 'tom_mid', [13.5], 102)
            S.kit(b, 'tom_floor', [15], 114)
S.mix = {'Melody': 1.65}
