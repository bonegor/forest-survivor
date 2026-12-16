"""Village — the fiddler and the flautist take turns on a swung tavern tune."""
from score import Score

S = Score('Last Orders', 126, 'G major', 331, 16, room=1.09, mix=-15, game=-19.2, delay=1/3)
S.add('Piper', 'flute', db=-3.6, pan=.12, hall=.33, echo=.12, group='Melody')
S.add('Fiddler', 'fiddle', db=-4, pan=-.16, hall=.36, echo=.12, group='Melody')
S.add('Cup', 'wood', db=-4.5, pan=.18, echo=.04, group='Melody')
S.add('Kitchen', 'piano', db=-5.4, pan=-.14, hall=.25, group='Melody')
S.add('Stool', 'plunk', db=-2.2, pan=-.035, hall=.21)
S.add('Embers', 'harp', db=-6.4, pan=.27, echo=.075)
S.add('Table', 'drum', db=-4.8, pan=.10, hall=.28)
S.add('jingle', db=-17, pan=.30, hall=.26)
S.add('clap',db=-11.5,pan=.08,hall=.35)
S.add('Boots', 'frame', db=-8.2, pan=-.17, hall=.27)
S.add('Clink', 'chime', db=-13, pan=.24, hall=.36)
S.add('round', db=-4, duck=0)
S.add('brass', db=-9, pan=-.23, hall=.34, group='Melody')

# A short fall on the off-beat. The band leaves space for the foot taps.
SONG = """
B4:2 D5 G5:4 - D5 B4:2 | C5:2 B4 A4:3 G4:2 E4 D4:3 |
G4:2 D4 G4:2 A4 B4:2 D5 E5:2 G5 | F#5:6 -:3 A4 B4 |
C5:2 E5 G5:2 E5 D5:2 C5 B4:2 A4 | B4:2 A4 G4:3 E4:2 D4 B3:3 |
D4:2 G4 A4:2 F#4 G4:2 A4 D5:2 F#4 | G4:6 -:6
"""
FANCY = """
G4:2 A4 B4 D5 E5 D5:2 B4 D5:2 B4 | A4:3 F#4:2 A4 D5:3 F#5:3 |
E5:2 D5 C5:2 B4 A4:2 G4 E4:2 G4 | B4:4 -:2 B4:2 A4 B4:2 D5 |
E5:3 G5:3 F#5:2 E5 D5:3 | B4:2 D5 G5:2 A5 B5:3 D5:3 |
C5:2 B4 A4:2 F#4 D4:2 F#4 A4:2 C5 | B4:3 G4:6 -:3
"""
SIDE = """
E4:3 B4:3 A4:2 G4 E4:3 | D4:2 E4 G4:3 B4:3 A4:3 |
C5:2 D5 E5:4 D5 C5:2 B4 A4 | B4:6 -:3 G4:2 B4 |
C5:2 D5 E5:3 G5:3 D5:3 | B4:3 G4:2 E4 G4:3 E4:3 |
A4:2 G4 F#4:3 D4:3 B3:3 | D4:6 -:3 D4 E4 F#4
"""
BACK = """
D4:3 G4:3 B4:3 G4:3 | A4:4 -:2 E4:3 D4:3 |
B3:2 D4 G4:4 B4 G4:2 E4 D4 | D4:6 -:6 |
E4:3 G4:3 A4:3 G4:3 | G4:6 B3:3 G3:3 |
F#3:3 D4:3 F#4:3 A4:3 | G4:6 -:6
"""
HOME = 'G Am7 G/B D7 C G D7 G'
JIG = 'G D C G C G/B D G'
LIGHTS = 'Em G Am7 Em C G D7 D'


def play(label, seq, strength, loud=False):
    a = S.cursor
    for b, i, c in S.block(label, seq):
        v = strength
        S.low('Stool', b, c, [(0,3.8),(8,3.8,7),(14.67,1.3,12)] if i%2 else [(0,5),(8,5,7)], v, lo=36)
        if strength>82:
            S.low('round', b, c, [(0,4),(8,3.5,7)], v-7)
        for t in (4,12):
            S.strum('Embers', b, t, 3.8, c.voice(56), v-6, spread=.195)
            if loud or i%2==0:
                S.note('pizz', b, t+.09, 2, c.voice(57)[:2], v-10)
            if loud:
                S.hits('clap', b, [t], v-5)
        if i%2:
            S.pulse('Embers', b, c, '..23.4..2.31', v-8, lo=49, gate=2.3)
        S.hits('Table', b, 'X..+.gX..+..' if loud else 'X.....+.....', v)
        S.hits('Boots', b, '...x....gX..' if i%2 else '...x.....x..', v-2)
        if loud or i>=4:
            S.hits('jingle', b, 'x.gx.+x.gx.+', v-2)
        if i==7:
            S.hits('stick', b, [8, 10.67, 12, 14.67], v+5)
            if loud:
                S.pulse('Cup', b, c, '......234532', v, 49)
        if i in (0,4):
            S.note('Clink', b, 0, 5, c.root(78), v-11)
        if loud:
            S.note('viola', b, 0, 14, c.voice(51)[1], v-13)
    return a


a = play('Pull up a chair', HOME, 93)
S.line('Kitchen', a, SONG, 105, size=12, gate=1.32)
S.line('Cup', a, SONG, 90, size=12, gate=1.29)
a = play('The piper', JIG, 96)
S.line('Piper', a, FANCY, 102, size=12)
S.line('Kitchen', a, BACK, 91, size=12, gate=1.22)
a = play('Boots on oak', HOME, 104, True)
S.line('Fiddler', a, SONG, 107, size=12)
S.line('Piper', a, SONG, 76, size=12, octave=1, lag=.07)
S.line('Kitchen', a, BACK, 85, size=12)
a = play('A familiar face', LIGHTS, 83)
S.line('Cup', a, SIDE, 98, size=12)
S.line('Kitchen', a, SIDE, 101, size=12, gate=1.45)
a = play('Window seat', LIGHTS, 91)
S.line('Piper', a, SIDE, 95, size=12)
S.line('Fiddler', a+4, SIDE.split('|',4)[-1], 91, size=12)
a = play('The wager', JIG, 101, True)
S.line('Fiddler', a, FANCY, 106, size=12)
S.line('Cup', a, FANCY, 92, size=12)
S.line('brass', a, BACK, 85, size=12)
a = play('An empty cup', HOME, 75)
S.line('Kitchen', a, BACK, 93, size=12, octave=1)
S.line('Cup', a+4, SONG.split('|',4)[-1], 82, size=12)
a = play('Last orders', HOME, 106, True)
S.line('Fiddler', a, SONG, 108, size=12)
S.line('Piper', a, SONG, 93, size=12)
S.line('brass', a, BACK, 90, size=12)
a = play('One more dance', JIG, 96)
S.line('Piper', a, FANCY, 94, size=12)
S.line('Kitchen', a, FANCY, 87, size=12, gate=1.24)
S.mix = {'Melody': 1.6, 'Drums': -1.35}
