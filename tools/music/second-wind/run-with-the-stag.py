"""Darkwood — a twelve-eight reel with drums, folk instruments and a live electric rhythm part."""
from score import Score

S = Score('Run with the Stag', 144, 'B minor', 109, 24, room=1.44, delay=1)
S.add('Hare', 'fiddle', db=-3, pan=-.17, hall=.33, echo=.14, group='Melody')
S.add('Stag', 'strings', db=-4, pan=.05, hall=.40, echo=.06, group='Melody')
S.add('Hound', 'flute', db=-4.5, pan=.17, hall=.33, echo=.13, group='Melody')
S.add('Hill', 'horn', db=-5, pan=.20, hall=.39, group='Melody')
S.add('Whistle', 'whistle', db=-8.9, pan=-.08, hall=.5, echo=.2, group='Melody')
S.add('Bell', 'harp', db=-5.3, pan=-.25, hall=.29, echo=.16)
S.add('Thicket', 'rock_rhythm', db=-6.1, hall=.09, duck=1.4)
S.add('kit', 'drums', db=-2.3)
S.add('Boot', 'drum', db=-6.2)
S.add('timpani', db=-5.5)
S.add('low', db=-5.2, pan=.17)
S.add('round',db=-1.6,duck=2.3)
S.add('jingle',db=-16.4,pan=-.31)
S.add('bows',db=-8.7,pan=-.27)

REEL = """
B4:2 F#5 F#5 E5 D5 B4:2 D5 F#5:2 A5 | G5:2 B5 A5 G5 F#5 E5:2 D5 B4:2 A4 |
D5:3 F#5:2 E5 D5:2 A4 F#4 A4 D5 | C#5:2 E5 A5 G5 E5 C#5:3 A4 B4 C#5 |
B4:2 F#5 B5:2 A5 F#5 G5 F#5 D5:2 B4 | G4:2 B4 D5 F#5 G5 B5:2 G5 D5:2 G4 |
A4 B4 C#5 E5:2 D5 C#5:2 A4 E4:2 A4 | B4:6 -:3 F#4 A4 A#4
"""
HUNT = """
F#5:3 B5:2 C#6 D6:3 B5:2 A5 | G5:6 B5:2 A5 G5 F#5 E5 |
F#5:4 D5 F#5 A5:3 D6:2 A5 | C#6:5 A5 E5:3 -:2 E5 |
G5:3 B5:3 A5 G5 F#5 D5:3 | F#5:5 D5 A4:3 F#4:2 D4 |
A4:2 E5 A5:2 E5 C#5:2 D5 E5:2 C#5 | D5:8 -:1 A4 B4 C#5
"""
BRIDGE = """
G4:3 B4:2 D5 E5:3 G5:2 F#5 | E5:2 D5 B4:3 F#4:6 |
A4:2 D5 F#5:3 E5:2 D5 A4:2 F#4 | E4:3 A4:2 B4 C#5:6 |
G4:3 D5:3 G5:2 F#5 E5:2 B4 | A4:2 D5 F#5:4 E5 D5 B4 A4 F#4 |
E4:3 G4:2 A4 B4:3 D5:2 E5 | F#5:6 C#5:3 A#4:3
"""
RUN = """
B4 D5 F#5 B5 A5 F#5 D5 F#5 B5 A5 F#5 D5 | B4 D5 G5 B5 A5 G5 F#5 G5 E5 D5 B4 G4 |
A4 D5 F#5 A5 F#5 D5 A4 F#4 D4 F#4 A4 D5 | E5 C#5 A4 E4 A4 C#5 E5:3 -:3 |
G4 B4 D5 E5 G5 B5 D6 B5 G5 E5 D5 B4 | F#4 A4 D5 F#5 A5 F#5 E5 D5 A4 D5 F#5 D5 |
E5 A5 E5 C#5 E5 C#5 A4 C#5 A4 E4 F#4 A4 | B4:4 D5 F#5 B5:3 -:3
"""
A = 'Bm G D A Bm G A Bm'
B = 'Bm G D A G D/F# A Bm'
C = 'Em Bm D A G D/F# Em F#'


def chase(label, changes, gait):
    a = S.cursor
    for b,i,c in S.block(label, changes):
        peak = gait in ('race','chorus')
        quiet = gait=='rest'
        if i==0 and not quiet:
            S.hits('boom', b, [0],111)
            S.hits('crash', b,[0],98)
            if b and peak:
                S.hits('sweep',b-1,[0],95,83,length=16.95)
        S.pulse('Bell',b,c,'0234.32.3432' if i%2 else '0.2324.52.32',90 if quiet else 100,48,gate=2.25)
        S.note('cello',b,0,15.9,c.bass(38),87 if quiet else 105)
        if quiet:
            S.strum('piano',b,0,12,c.voice(53),94,spread=.32)
            if i>=4:
                S.hits('Boot',b,[0,8],93)
                S.hits('march',b,'...x.....xgg',91)
            continue
        S.low('round',b,c,[(0,3.8),(4,2.4,7),(6.67,1.3,12),(8,3.9),(12,2.5,7),(14.67,1.3,12)],105)
        S.hits('Boot',b,'X.+x..X.ox.g',103)
        S.hits('jingle',b,'x.+X.ox.+X.g',93)
        S.hits('timpani',b,[0,8],91 if not peak else 108)
        S.pulse('low',b,c,'0.20.30.2023' if i%2 else '0.20020.2020',101,37)
        S.pulse('bows',b,c,'.32.43.32.54',90 if not peak else 101,53)
        S.kit(b, 'kick', 'X.+..xX..x.+' if peak else 'X.....X.x..+', 114)
        S.kit(b, 'snare', '...X.g...X.g' if i%2 else '...X.....X..', 111)
        S.kit(b, 'ride' if peak else 'chh','Xo+Xo+Xo+Xo+',99)
        if i%4==0:
            S.kit(b,'crash',[0],110)
        if i%4==3:
            for j,dr in enumerate(['snare','tom_hi','tom_low','tom_floor']):
                S.kit(b,dr,[10.67+4*j/3],104+j*3)
        if peak or gait=='hounds':
            S.hits('kick',b,[0,8],105,30)
            S.hits('clap',b,[4,12],95)
            S.rhythm('Thicket', b, c,
                     [(0,7.8,False),(8,3.9,False),(12,2.5,True),(14.67,1.3,True)] if gait=='chorus' else
                     [(0,2.5,True),(2.67,1.3,True),(4,3.9,False),(8,2.5,True),(10.67,1.3,True),(12,3.9,False)],109)
    return a


def phrase(name, chords, gait, text, *parts):
    a = chase(name,chords,gait)
    for part,vel,octave in parts:
        S.line(part,a,text,vel,octave=octave,size=12,gate=.93 if part=='Hare' else .975)


phrase('The first leap', A, 'hounds', REEL, ('Hare',110,0), ('Hound',100,0))
phrase('Out of sight', C, 'trot', BRIDGE, ('Hill',103,0), ('Hare',95,0))
phrase('The chase', A, 'race', REEL, ('Stag',110,0), ('Hound',102,0))
phrase('Run with the Stag', B, 'chorus', HUNT, ('Stag',111,0), ('Hill',111,-1), ('Whistle',92,0))
phrase('The stream', B, 'race', RUN, ('Hare',108,0), ('Hound',106,0))
phrase('Broken trail', C, 'rest', BRIDGE, ('Hound',92,0))
phrase('Through the trees', A, 'trot', REEL, ('Hare',108,0), ('Hill',99,-1))
phrase('The stag turns', B, 'chorus', HUNT, ('Stag',109,0), ('Hill',108,-1))
phrase('Steeper ground', B, 'hounds', RUN, ('Hare',109,0), ('Whistle',106,0))
phrase('The horn sounds', C, 'trot', BRIDGE, ('Hill',108,0), ('Hound',98,0))
phrase('Open country', B, 'chorus', HUNT, ('Hare',110,0), ('Stag',110,0), ('Hill',112,-1))
phrase('Out of reach', A, 'race', REEL, ('Stag',110,0), ('Hound',107,0), ('Hare',99,0))
# The reel goes round the circle. Change players at the bow lift, and
# give the fiddler the last two notes as a pickup to the next phrase.
def trade(first, caller, reply):
    for i in range(8):
        S.rest(reply if i in (0,2,3,5) else caller, first+i, end=9 if i in (3,7) else 12)

trade(0, 'Hare','Hound')
S.rest('Bell',2,2)
S.rest('low',4,3)
S.rest('Hare',8,3)
S.rest('Hill',11,2)
S.rest('Hare',14,2)
S.rest('bows',8,4)
S.rest('timpani',8,4)
S.answers('Hound',16,"""
-:6 F#5:3 D5 E5 F#5 | G5:5 D5 B4:3 -:3 | A4:3 D5:3 F#5:6 | E5:3 C#5:3 -:3 A4 B4 C#5 |
D5:3 B4:3 F#4:3 A4:3 | G4:6 -:3 D5 E5 F#5 | E5:6 C#5:4 B4 A4 | B4:4 -:8
""",103,size=12)
# A much slower call crosses the rushing upper strings.
ANTLER = """
D4:6 F#4:4 E4 D4 | B3:6 G3:4 A3 B3 |
D4:6 A3:3 F#3:3 | E3:6 A3:4 -:2 |
B3:6 D4:3 E4:3 | F#4:4 E4 D4 A3:3 D4:3 |
C#4:6 E4:3 C#4:3 | B3:8 -:4
"""
for bar,v in ((24,107),(56,109),(80,114)):
    S.answers('Hill',bar,ANTLER,v,size=12)
    S.rest('low',bar,2)
    S.rest('Bell',bar+2,4)
S.rest('Whistle',24,6)
S.rest('Hound',32,2)
S.rest('Hare',34,2)
S.rest('Hound',36,2)
S.rest('Hare',38,2)
S.rest('bows',32,4)
S.rest('low',36,2)
S.rest('Bell',41,2)
S.answers('cello',40,"""
E3:6 G3:3 A3:3 | B3:5 A3 F#3:3 D3:3 | D3:6 F#3:3 A3:3 | C#4:4 B3 A3 E3:3 C#3:3 |
G2:6 D3:3 G3:3 | F#3:5 E3 D3:5 C#3 | B2:3 E3:3 G3:6 | F#3:7 -:5
""",103,size=12)
trade(48,'Hare','Hill')
S.rest('Boot',48,2)
S.rest('timpani',48,4)
S.rest('Hill',58,2)
trade(64,'Whistle','Hare')
S.rest('Bell',64,4)
S.rest('bows',68,3)
S.rest('low',72,4)
S.rest('Hound',72,3)
S.rest('Hill',75,3)
# The footfalls stop for the held dominant.
for part in ('bows','kit','Boot','round','jingle','timpani','Bell','low'):
    S.rest(part,79,start=8)
S.rest('Hare',80,3)
S.rest('Stag',83,2)
S.rest('Hound',88,4)
S.rest('Hare',92,4)
S.rest('Stag',89,2)
S.rest('Stag',92,2)
S.pocket(('Boot','jingle'), 6, grid=4/3)
S.pocket(('Hare','Hound'), 1, 4, grid=4/3)
S.pocket(('Hill','Stag'), -12)
S.shape(0,-1.3,-.25,.25,-.2,-2.5,-1.15,.45,-.4,-1.05,1,.35)
S.shape(-.55,-.7,.1,.25,-.15,0,-.8,.1,.1,-.5,.4,.3,group='Drums')
S.shape(0.6, 0.1, 0.6, 1.05, 2, 0.1, 0.1, 1.35, 3.3, 0.33, 0.2, 2, group='Melody')
S.mix = {'Melody': 1.94, 'Guitars':.2, 'Harmony':-.45,'Room':-.35}
