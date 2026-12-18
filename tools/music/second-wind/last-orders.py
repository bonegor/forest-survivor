"""Village — the fiddler and the flautist take turns on a swung tavern tune."""
from score import Chord, Score

S = Score('Last Orders', 126, 'G major', 331, 16, room=1.09, mix=-15, game=-19.2, delay=1/3)
S.add('Piper', 'flute', db=-3.6, pan=.12, hall=.33, echo=.12, group='Melody')
S.add('Fiddler', 'fiddle', db=-4, pan=-.16, hall=.36, echo=.12, group='Melody')
S.add('Cup', 'wood', db=-5.6, pan=.18, echo=.04, group='Melody')
S.add('Kitchen', 'piano', db=-5.4, pan=-.14, hall=.25, group='Melody')
S.add('Stool', 'plunk', db=-1.85, pan=-.035, hall=.19)
S.add('Embers', 'harp', db=-6.4, pan=.27, echo=.075)
S.add('Table', 'drum', db=-6.1, pan=.10, hall=.24)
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
# The fiddler on the left tunes up in fifths under the piano, and
# steals the tune for the second half of the first eight. The marimba
# is the dry wooden answer on the right, no sustained octave double.
S.add('Bench', 'chop', db=-6.2, pan=-.27, hall=.18)
S.add('Friend', 'viola', db=-6.9, pan=-.22, hall=.33, group='Melody')
S.answers('Cup',0,"""
-:6 D5:2 B4 G4:2 - | -:6 E4:2 G4 A4:3 |
-:6 D4:2 G4 B4:3 | A4:3 -:3 A4 D5 F#5 A5:3 |
-:12 | -:6 G4:2 A4 B4:3 | F#4:3 -:3 A4:3 F#4:3 | G4:3 -:9
""",87,size=12)
S.line('Bench', 0, 'G3:2 -:4 D4:2 -:4 | A3:2 -:4 E4:2 -:4 | B3:2 -:4 D4:2 -:4 | D4:2 -:4 A4:2 -:4',84,size=12,octave=1,gate=.62)
S.rest('Kitchen',4,3)
S.line('Fiddler',4,SONG.split('|',4)[-1],97,size=12)
# A plucked bass walks into the next chord on upbeats.
for start in (0,16,48,56):
    S.answers('Stool', start+2,'B2:3 -:3 D3:2 B2 C3:2 C#3 | D3:4 -:2 A2:3 B2 C3 D3',98,size=12,gate=.84)
    S.answers('Stool', start+6,'D3:4 -:2 A2:2 C3 B2:2 A2 | G2:6 -:3 D3 E3 F#3',98,size=12,gate=.83)
for start in (8,16,40,56):
    for i in (0,1,2,4,5,6):
        S.pulse('Bench', start+i, Chord(S.changes[start+i]), '...10....21.', 91, 56, gate=.80)
S.rest('Piper',16,4)
S.rest('Fiddler',20,2)
S.rest('Cup',24,3)
S.rest('Kitchen',28,3)
S.rest('Piper',36,2)
S.rest('Cup',40,4)
S.rest('Fiddler',44,2)
S.rest('brass',40,2)
S.rest('Piper',56,2)
S.rest('Fiddler',58,2)
S.rest('brass',60,2)
S.answers('Kitchen',64,"""
G3:6 -:3 D4:3 | F#3:3 A3:3 D4:3 F#4:3 |
E4:4 -:2 G4:3 C5:3 | B4:6 -:3 G4 A4 B4 |
C5:3 B4:3 G4:3 E4:3 | D4:3 G4:3 B4:3 D5:3 |
F#4:6 -:3 D5:3 | G4:3 B4:3 -:3 D4 E4 F#4
""",91,size=12,gate=1.18)
S.line('Friend',24,"""
B3:4 G3:2 E3:6 | G3:4 B3:2 D4:3 -:3 |
C4:4 B3:2 A3:6 | G3:6 -:6 |
G3:3 E3:3 C4:6 | B3:3 D4:3 G3:6 |
A3:3 D4:3 C4:3 A3:3 | F#3:6 -:6
""",88,size=12)
S.pocket(('clap','Boots'), 11, 3, 4/3)
S.pocket(('Fiddler','Bench'), -5)
S.pocket(('Cup','Kitchen','Embers'), 3, 8, 4/3)
S.shape(-.65, 0, .4, -.4, -.3, .45, -.8, .7, -.5)
S.shape(0, -0.25, 0.3, -0.88, -0.36, 0, -0.1, -0.12, -0.75, group='Melody')
S.mix = {'Melody': 1.48, 'Drums': -1.8, 'Bass':.3}
