"""Title — a call in the hills, turned into a travelling song in twelve-eight."""
from score import Score, Chord

S = Score('Over the Hill', 112, 'D major', 421, 24, room=2.14, mix=-15, game=-18.7, delay=1)
S.add('Horizon', 'horn', db=-1.85, pan=.09, hall=.38, echo=.045, group='Melody')
S.add('Daylight', 'strings', db=-3.6, pan=-.28, hall=.36, group='Melody')
S.add('Call', 'brass', db=-7, pan=.17, hall=.40, echo=.06, group='Melody')
S.add('Wind', 'flute', db=-3.8, pan=.14, hall=.47, echo=.18, group='Melody')
S.add('Pines', 'cello', db=-4, pan=.23)
S.add('jingle', db=-16.4, pan=.31, hall=.19)
S.add('Bank', 'piano', db=-3, pan=-.10, hall=.37, echo=.13, group='Melody')
S.add('Clouds', 'aura', db=-9, hall=.20, duck=0)
S.add('felt', db=-2.5)
S.add('timpani', db=-3.7, pan=-.18)
S.add('drum', db=-6)
S.add('march', db=-10.7, pan=.20)
S.add('harp', db=-5, pan=-.24, hall=.34, echo=.12)
S.add('Bells', 'chime', db=-11, pan=.31, hall=.51)

HILL = """
D4:3 A4:3 B4:3 F#4:1 G4:1 A4:1 | B4:6 A4:3 F#4:1 E4:2 |
D4:3 F#4:3 A4:2 B4:1 A4:1 G4:1 F#4:1 | E4:8 -:1 F#4:1 E4:1 D4:1 |
G4:3 D5:3 C#5:3 A4:1 G4:2 | F#4:6 A4:4 E4:2 |
D4:3 E4:1 F#4:2 G4:3 B4:2 A4:1 | A4:7 -:2 C#4:1 D4:1 E4:1
"""
# Dotted quarters are three pulses in the triplet staff.
TRAVEL = """
F#4:3 A4:1 B4:2 A4:2 F#4:1 E4:3 | D4:4 A3:2 D4:2 E4:1 F#4:3 |
G4:2 A4:1 B4:3 D5:2 C#5:1 B4:2 G4:1 | A4:6 -:3 E4:1 F#4:1 A4:1 |
B4:3 D5:2 E5:1 F#5:4 E5:2 | C#5:3 B4:3 A4:3 F#4:3 |
G4:4 F#4:1 E4:1 D4:2 C#4:1 B3:3 | E4:6 -:3 E4:1 A4:2
"""
RISE = """
B4:4 D5:2 F#5:4 A5:2 | G5:5 F#5:1 E5:4 D5:2 |
E5:4 C#5:2 A4:3 C#5:3 | F#5:6 E5:3 D5:3 |
B4:2 D5:1 G5:3 A5:3 B5:3 | A5:4 F#5:2 D5:3 B4:3 |
G4:3 B4:3 E5:3 G5:3 | A5:6 C#5:3 -:3
"""
AIR = """
A4:4 F#4:2 D4:6 | G4:5 A4:1 B4:3 D5:3 |
A4:2 E4:1 F#4:3 D4:3 F#4:3 | E4:8 -:4 |
D4:2 E4:1 G4:3 B4:6 | A4:6 F#4:4 D4:2 |
E4:3 F#4:3 G4:2 F#4:1 E4:3 | E4:9 -:3
"""
HOME = 'D G D/F# A G D/F# Em7 A'
ROAD = 'Bm D G Asus4 G D/F# Em7 A'
LIFT = 'Bm G A D/F# G Bm Em A'


def section(name, changes, kind, v):
    start = S.cursor
    for b, i, c in S.block(name, changes):
        high = kind in ('flag', 'sun')
        soft = kind in ('valley', 'far')
        notes = c.voice(51)
        S.note('Pines', b, 0, 15.9, c.bass(38), v, .99, hum=7)
        S.note('Clouds', b, 0, 16, notes, v-3, 1)
        if (i == 0 or i == 4 and high) and not soft:
            S.hits('boom', b, [0], v+6)
            S.hits('crash', b, [0], v-5)
        if i==0 and high and b:
            S.hits('sweep', b-1,[0], 95, 74, length=16.95)
        S.pulse('harp', b, c, '0.234.3.2.1.' if i%2 else '0.23452.342.', v-7, 46, gate=2.73)
        if not soft:
            S.low('felt', b, c, [(0,8),(8,5.3),(13.33,2.67,7)], v-3)
            S.hits('timpani', b, 'X.....+.....' if i%2 else 'X.....x..+..', v-5)
            S.hits('drum', b, 'X..x.+X.x+..', v)
            S.hits('march', b, '...X.g...x.g' if i%2 else '...x.....X..', v-3)
            S.pulse('low', b, c, '0.002.0.002.' if i%2 else '00.20.00.23.', v, 38)
            if high or kind == 'climb':
                S.pulse('bows', b, c, '.23.42.23.42', v-3, 53)
                S.strum('piano', b, 0, 8, [c.bass(34)]+c.voice(56), v-2)
                S.strum('piano', b, 8, 6, c.voice(60), v-13)
                S.hits('jingle', b, 'x.+x.gx.+x.g', v-4)
            S.note('viola', b, 0, 8, notes[-1], v-14)
            S.note('viola', b, 8, 8, notes[0]+12, v-12)
        elif i >= 4:
            S.note('felt', b, 0, 12, c.bass(), 74)
            S.hits('frame', b, [0,8], 81)
        if i==7 and kind != 'far':
            for j in range(6):
                S.note('march', b, 8+j*4/3, .7, 60, 62+j*10)
        if i==7 and kind=='far':
            S.hits('roll', b, [0], 92, length=16)
    return start


a = section('The first ridge', HOME, 'flag', 104)
S.line('Horizon', a, HILL, 113, size=12, gate=.97)
S.line('Daylight', a, HILL, 104, octave=1, size=12)
S.line('Bells', a, 'D6:4 | B5:4 | A5:3 | E6:4 | G6:4 | F#6:4 | D6:4 | E6:4', 86)
a = section('Pine needles', ROAD, 'valley', 81)
S.line('Bank', a, TRAVEL, 95, octave=1, gate=1.5, size=12, hum=6)
S.line('Wind', a+4, TRAVEL.split('|',4)[-1], 81, size=12)
a = section('A road opens', ROAD, 'road', 93)
S.line('Daylight', a, TRAVEL, 98, size=12)
S.line('Wind', a, TRAVEL, 99, octave=1, size=12)
a = section('Beyond the pines', LIFT, 'sun', 101)
S.line('Daylight', a, RISE, 108, size=12)
S.line('Horizon', a, RISE, 109, octave=-1, size=12)
S.line('Call', a+4, RISE.split('|',4)[-1], 97, octave=-1, size=12)
a = section('The old watch', HOME, 'road', 92)
S.line('Horizon', a, AIR, 101, size=12)
S.line('Bank', a, HILL, 92, octave=1, size=12)
a = section('Open air', HOME, 'valley', 85)
S.line('Wind', a, AIR, 92, octave=1, size=12)
S.line('Bank', a, AIR, 93, size=12, gate=1.5)
a = section('Step by step', LIFT, 'climb', 98)
S.line('Daylight', a, RISE, 102, size=12)
S.line('Horizon', a, RISE, 104, octave=-1, size=12)
a = section('Over the Hill', HOME, 'sun', 108)
S.line('Call', a, HILL, 101, size=12)
S.line('Daylight', a, HILL, 111, octave=1, size=12)
S.line('Horizon', a, HILL, 113, size=12)
S.line('Bells', a, 'D6:4 A6:3 | B6:4 | D6:4 | A5:4 | G6:4 D7:4 | F#6:4 | G6:4 | A6:4', 95)
a = section('The distant call', HOME, 'far', 85)
S.line('Bank', a, HILL, 88, octave=1, size=12, gate=1.4)
S.line('Horizon', a+4, HILL.split('|',4)[-1], 84, size=12, gate=.94)

# The lower brass only marks the first two hills and the homecoming.
S.add('Vale', 'bone', db=-7.6, pan=-.27, hall=.34)
for a in (0, 24, 56):
    for i, pitch in enumerate(('D3','G2','F#2','A2','G2','F#2','E2','A2') if a != 24 else
                              ('B2','G2','A2','F#2','G2','B2','E2','A2')):
        S.note('Vale', a+i, 0, 9.5 if i%2 else 13.5, pitch, 91 if i%2 else 103, .96)
# Give the horn the ridge all to itself. Two strings move in contrary
# motion around it. The octave doubling is saved for the homecoming.
S.add('Hearth', 'viola', db=-6.1, pan=.27, hall=.33)
S.add('Lark', 'reed', db=-5.0, pan=.17, hall=.45, echo=.09, group='Melody')
S.add('Glint', 'pizz', db=-8, pan=.26, hall=.32)
S.answers('Daylight',0,"""
-:6 F#4:3 E4:3 | D4:6 -:3 B4:1 A4:2 |
F#4:6 -:2 A4 G4:2 F#4 | E4:3 C#5:6 -:3 |
B4:3 A4:3 G4:6 | A4:3 -:2 D5 C#5:3 F#4:3 |
G4:6 E4:3 D4:3 | C#4:6 -:3 E4 G4 A4
""",95,size=12)
S.rest('Horizon',6,1)
S.rest('march',0,2)
S.rest('jingle',0,4)
S.rest('low',0,2)
S.rest('bows',0,4)
S.rest('Bells',1,3)
S.rest('Bells',5,3)
S.line('Lark', 4, """
-:6 B4:3 D5 E5 F#5 | A5:3 F#5:3 -:6 |
D5:3 E5 F#5 G5 G5:2 B5:2 A5:2 | E5:6 -:6
""",95, size=12)
# Carry a two-beat hand-off across the softer valleys. The last note of
# this descent foreshadows the piano and cello figure after a defeat.
S.line('Hearth',8,"""
-:12 | -:6 F#3:3 A3:3 | B3:6 D4:3 B3:3 | A3:6 E4:6 |
D4:4 B3:2 G3:6 | A3:3 D4:3 F#3:6 | G3:3 B3:3 D4:4 E4:2 | C#4:8 -:4
""",87,size=12)
S.rest('Wind',16,4)
S.rest('Daylight',20,2)
S.rest('Call',28,2)
S.answers('Horizon',24,"""
B3:6 F#3:3 B3:3 | D4:6 G3:6 | A3:6 E4:3 C#4:3 | D4:6 F#4:3 A4:3 |
G4:6 D4:3 G3:3 | B3:3 D4:3 F#4:6 | E4:4 D4:2 B3:3 G3:3 | A3:9 -:3
""",108,size=12)
for b in (24,48,56):
    S.choir('Hearth',b,vel=94,lo=51,hi=69,omit=(3,7))
for b in (8,16,40,64):
    for j in (0,1,2,4,5,6):
        chord = Chord(S.changes[b+j])
        S.pulse('Glint', b+j, chord, '...2.3...12.' if j%2 else '.2.3.....22.', 90, 56, gate=.62)
S.rest('Bank',34,2)
S.rest('Horizon',36,2)
S.rest('Wind',40,2)
S.rest('Bank',42,2)
S.rest('Horizon',48,4)
S.line('Lark',48, RISE.split('|',4)[0]+' | '+RISE.split('|')[1],102,size=12)
# Do not replay all three voices in unison for eight bars.
S.rest('Call',56,2)
S.rest('Daylight',58,2)
S.rest('Call',60,2)
S.rest('Horizon',61,1)
S.rest('Clouds',64,8)
S.rest('Pines',64,2)
S.rest('harp',68,2)
S.pocket(('harp', 'Glint'), 5, 5, 4/3)
S.pocket(('drum','timpani'), -4)
S.shape(-.8, -1.6, -.9, .8, -.2, -1.2, -.8, 1.3, -1.8)
S.shape(-2.2,-1.5,-1.4,0,-1.7,-2,-1.1,.6,-1.9,group='Drums')
S.shape(0, -0.15, 0, 0.85, 3.2, -0.15, 0.85, 1.1, 0, group='Melody')
S.mix = {'Melody': 1.7, 'Harmony': -.9,'Drums':-.5, 'Bass':.7}
