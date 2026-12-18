"""Sunscorch — a rider's song for bows, zither, frame drums and a broken beat."""
from band import Band

S = Band('Copper Sun', 160, 'F# minor', 268, 32, room=1.41)
S.pulses = 16
S.add('Riders', 'strings', db=-4.14, pan=-.25, echo=.046, group='Melody')
S.add('Dancer', 'fiddle', db=-5.22, pan=.12, hall=.38, echo=.106, group='Melody')
S.add('Flame', 'acoustic', db=-1.38, pan=.03, hall=.21, echo=.071, group='Melody')
S.add('Ridge', 'cello', db=-5.61, pan=.21, echo=.055, group='Melody')
S.add('Silk', 'zither', db=-3.74, pan=.15, echo=.14, group='Melody')
S.add('Arc', 'bend', db=-4.29, pan=-.2, echo=.14, group='Melody')
S.add('Sand', 'piano', db=-4.1, pan=-.24, echo=.12, group='Melody')
S.add('Step', 'low', db=-5.5, pan=.20, hall=.21)
S.add('Run', 'bows', db=-8, pan=-.28, hall=.28)
S.add('Heat', 'wire', db=-10, pan=.32, echo=.15)
S.add('drive', 'bass', db=-2.0, duck=2.14)
S.add('kick', db=-2)
S.add('snap', db=-6.4)
S.add('hat', db=-16)
S.add('punch', db=-9.2, pan=-.21, hall=.29)
S.add('tek', db=-10.3, pan=.33)
S.add('ka', db=-12.3, pan=-.26)
S.add('doum', db=-6.42, pan=-.13)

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
    previous = None
    for b, i, c in S.block(label, changes):
        cushion = c.nearest(previous, 53, 73)
        previous = cushion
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
            S.note('aura', b, 0, 16, cushion, 85+3*i, 1)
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
                S.note('aura', b, 0, 16, cushion, 102, 1)
                for t in ([0,6,12] if i%2 else [0,3,8]):
                    S.note('punch', b, t, 2.2, c.root(39), 101)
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
S.line('Flame', a, HOOK, 87, octave=-1)
S.line('Dancer', a, HOOK, 93, octave=-1)
a = scene('The answer', CHANGES, 'chorus', turn=1)
S.line('Riders', a, REPLY)
S.line('Flame', a, REPLY, 84, octave=-1)
S.line('Ridge', a, HOOK, 101, octave=-1)
a = scene('The chase', STREET, 'race', turn=3)
S.line('Silk', a, CROSS, 113, gate=1.28)
S.line('Dancer', a, CROSS, 104)
a = scene('The well', BREAK, 'well')
S.line('Sand', a, HYMN, 103, octave=1, gate=1.38)
S.line('Ridge', a+4, HYMN.split('|',4)[-1], 93, octave=-1)
a = scene('Sunset', STREET, 'verse', turn=1)
S.line('Ridge', a, VERSE, 105, octave=-1)
S.line('Silk', a, VERSE, 90, gate=1.29)
a = scene('Rooftops', STREET, 'race', turn=1)
S.line('Dancer', a, CROSS, 108)
S.line('Flame', a+4, CROSS.split('|',4)[-1], 85, octave=-1)
a = scene('Signal fires', RAMP, 'rise', turn=3)
S.line('Arc', a, LIFT, 109, octave=-1, gate=1.32)
S.line('Riders', a, LIFT)
S.line('Dancer', a+4, LIFT.split('|',4)[-1], 97)
for text, label, turn in ((HOOK, 'On the ridge', 0), (REPLY, 'No looking back', 1)):
    a = scene(label, CHANGES, 'final', turn=turn)
    S.line('Riders', a, text, 113)
    S.line('Flame', a, text, 91, octave=-1)
    S.line('Ridge', a, HOOK, 106, octave=-1)
    S.line('Dancer', a, text, 104, lag=.06)
a = scene('Racing the light', BREAK, 'out')
S.line('Silk', a, HYMN, 104, gate=1.56)
S.line('Riders', a+4, HYMN.split('|',4)[-1], 105, octave=1)
S.fill(a+7, 8, roll='kgsg0123')

# A live kit doubles only the big hits, leaving space for the hand drums.
S.add('kit', 'drums', db=-4.76, hall=.15)
for begin in (0, 32, 40, 48, 72, 88, 96):
    S.kit(begin, 'crash2', [0], 106)
    for i in range(8):
        b = begin + i
        S.kit(b, 'snare', [4,12] if i!=7 else [4], 109+i%3)
        S.kit(b, 'kick', [0,6,8] if i%2==0 else [0,3,8], 105)
        S.kit(b, 'ride' if begin >= 32 else 'chh', ('XoX+XoX+', 'X+XoX+oX','X.X+XoXo','XoX+X...')[i%4], 95)
        if i%4==3:
            S.kit(b, 'ohh', [10], 90)
            S.kit(b, 'tom_hi', [12.5], 104)
            S.kit(b, 'tom_mid', [13.5], 102)
            S.kit(b, 'tom_floor', [15], 114)
# The two riders crest the dune in turns. The zither throws a rising
# three-note answer across the gap, then follows the second rider down.
S.add('Swallow', 'flute', db=-5, pan=.23, echo=.10, hall=.36, group='Melody')
S.add('Dapple', 'middle', db=-6.8, pan=.25, hall=.26)
S.rest('Dancer', 0, 4)
S.rest('Riders',4,2)
S.rest('punch',0,2)
S.rest('clap',0,4)
S.rest('Run',1,1)
S.rest('Step',2,2)
S.answers('Ridge',0, """
F#3:6 A3:2 D4:6 - | E4:4 -:4 B3:6 C#4 |
C#4:6 A3:2 F#3:4 -:4 | E3:6 G#3:2 B3:6 C#4 |
D4:4 C#4:4 A3:6 F#3 | G#3:4 B3:4 E4:4 -:4 |
D4:5 C#4:1 B3:4 A3:2 B3:4 | G#3:8 -:4 C#4:4
""",102,gate=.94)
S.line('Silk',0,"""
-:10 F#4 A4 C#5 | E5:4 -:6 B4 G#4 E4 |
-:12 A4 C#5 | E5:3 C#5:1 G#4:4 -:8 |
-:9 A4:1 B4 C#5 F#5 | G#5:4 -:4 E5 B4 G#4 E4 |
D4:4 F#4:3 G#4:1 A4:4 B4:4 | G#4:4 -:12
""",101,gate=1.28)
S.line('Swallow', 10, '-:8 F#5:3 G#5:1 A5:3 F#5:1 | F5:6 -:10',101)
# The first half of the build belongs to the rider. Add the upper
# register only after the open snare has made a space for it.
S.rest('Ridge',24,4)
S.rest('Flame',32,2)
S.rest('Dancer',34,4)
S.rest('Riders',36,2)
S.rest('Riders',42,2)
S.rest('Flame',44,2)
S.rest('Dancer',48,2)
S.rest('Silk',50,2)
S.rest('Ridge',66,2)
S.rest('Silk',68,2)
S.rest('Riders',80,3)
S.rest('Flame',88,2)
S.rest('Dancer',88,4)
S.rest('Ridge',92,2)
S.rest('Riders',96,2)
S.rest('Dancer',98,4)
S.rest('Flame',102,2)
S.line('Swallow', 36, """
A4:6 C#5 F#5:6 E5 | E5:4 B4:4 -:6 G#4 |
F#4:6 F#5 D5:4 B4:4 | G#4:6 -:2 C#5:6 B4
""",104)
# A different turn through the market each time. The descending
# bass outlines the upper chord, rather than a fifth of the slash.
for a in (8,16,64):
    S.answers('pluck',a+1,'E2!:3 E2:1 C#3:3 A2:1 E2:3 F#2:1 A2:3 A#2:1',103,gate=.81)
    S.answers('pluck',a+6,'E2:3 A2:3 E3:2 E2!:3 E2:1 C#3:2 B2:2',105,gate=.82)
    S.answers('pluck',a+7,'C#2!:3 G#2:1 C#3:2 C#2:2 G#2:3 -:1 C#2:2 F2:2',108,gate=.88)
S.line('Dapple',88,"""
- D4:3 F#4:1 A4:4 - D4 F#4 | E4:3 G#4:1 -:4 B4:4 G#4:4 |
A4:4 - F#4:4 A4:2 C#5:4 | E4:4 G#4:2 B4:2 G#4:4 -:4 |
D4:6 A4 F#4:4 E4:4 | E4:6 G#4 B4:3 -:1 B4 G#4 |
B4:3 A4:1 F#4:4 D4:6 C#4 | C#4:2 F4 G#4:4 C#5:6 -:2
""",100,gate=.72)
# Leave the hand drums and zither hanging on the final pickup.
for part in ('drive','snap','kick','Step','Run','punch'):
    S.rest(part, 47, start=10)
# The two plucked instruments introduce the leap across the octave,
# and the bow answers it. Accent the thumb in groups of three, three, two.
S.rest('Riders',0,2)
S.rest('Ridge',0)
S.rest('Heat',32,3)
S.rest('Ridge',41,2)
S.rest('Run',40,2)
S.rest('Step',64,2)
S.rest('hat',64,2)
S.rest('snap',64,2)
S.rest('Dancer',76,2)
S.rest('Silk',104,2)
S.sing('Flame',0,'C#4!:3 F#4:5 E4~:2 C#4:3 A3:3',88,acoustic=True)
S.sing('Flame',1,'B3:3 D4:3 C#4:2 B3/:4 A3 G#3',86,acoustic=True)
S.sing('Flame',2,'A3:4 C#4 F#4/:2 -:8',85,acoustic=True)
S.sing('Flame',3,'-:8 C#4:3 B3:1 G#3 A3',84,acoustic=True)
for k, passage in enumerate(VERSE.strip().split('|')):
    if k in (0,1,6,7):
        S.sing('Flame', 8+k, passage, 77, acoustic=True, octave=-1, lag=-4)
        S.rest('Silk',8+k,start=0,end=8 if k%2 else 6)
# Use the decay of the zither as a pickup into the last chorus.
S.rest('Riders',87,start=9)
S.rest('Dancer',87,start=9)
S.line('Silk',87,'-:9 G#4:1 B4:1 C#5:1 F5:3 G#5:1',104,gate=1.36)
for k, passage in enumerate(HYMN.strip().split('|')[:4]):
    S.sing('Flame',104+k,passage,78,acoustic=True,lag=2)
S.phrase('Ridge','Dancer',stress=(2,-4,4,-3),lag=-8)
S.phrase('Riders','Swallow',stress=(0,2,4,-4),lag=-6)
S.phrase('Flame',breath=2,lag=5,connected=.972)
S.damp('Flame','drive')
S.pocket(('drive',),3,3)
S.pocket(('clap','snap'), 8, 2)
S.pocket(('tek','ka','shaker'), -2, 8, grid=1)
S.pocket(('Run','Step'), -4)
S.shape(.3, -1.05, -.6, -1.65, .8, .25, 0, -1.6, -1.15, -.5, -1.45, .8, 1.1, -1)
S.shape(0, -.75, 0, -.6, .5, .2, -.6, 0, -.7, .1, -.4, .45, .55, -.3, group='Drums')
S.shape(0, 0, 0.2, -0.25, 0.85, 2.1, 0, -0.8, 4.3, 1.6, -0.3, 0, 0.4, -0.7, group='Melody')
S.mix = {'Melody': 1.82,'Harmony':-.95,'Drums':-.7,'Bass':.25}
