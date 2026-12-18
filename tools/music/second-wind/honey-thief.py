"""Bloomvale — bass fills, a clipped electric guitar and a horn line in conversation."""
from score import Score

S = Score('Honey Thief', 140, 'A Dorian', 1624, 16, room=1.1, delay=.5)
S.add('Yellow', 'brass', db=-3.9, pan=-.09, hall=.29, echo=.12, group='Melody')
S.add('Bees', 'flute', db=-4.5, pan=.12, hall=.37, echo=.12, group='Melody')
S.add('Queen', 'spark', db=-5.4, pan=.06, hall=.17, echo=.21, group='Melody')
S.add('Nectar', 'wood', db=-4.5, pan=-.17, hall=.25, echo=.13, group='Melody')
S.add('Drone', 'bass', db=-.3, duck=2.7)
S.add('Pocket', 'clean_gtr', db=-7.6, pan=.32, hall=.15, echo=.08)
S.add('Punch', 'stab', db=-8, pan=.28, hall=.27)
S.add('Bop', 'punch', db=-6, pan=-.26, hall=.25)
S.add('Fuzz', 'round', db=-4, duck=3.6)
S.add('kit', 'drums', db=-3.8, hall=.17)
S.add('piano', db=-6.1, pan=-.26, hall=.24)
S.add('snap', db=-6.2)
S.add('clap', db=-10, pan=-.16)
S.add('shaker', db=-15, pan=-.32)

# The break after B is shared by the rhythm section. The flute finishes
# the first phrase and leads the horn back in on the upbeat of bar five.
HOOK = """
-:1 E5:2 D5:1 C5:2 -:1 A4:3 C5:2 E5 G5 | F#5:2 -:1 D5:1 E5:3 -:1 A4:2 B4:1 C5:1 D5:4 |
-:2 E5:1 G5:1 F#5:3 E5:1 D5:2 -:2 B4 D5 | C5:5 B4:1 A4:2 E4:3 -:2 E5:3 |
G5:2 -:1 F#5:1 E5 G5:3 -:1 A5:3 E5:1 C5 | D5:2 -:1 A4:1 B4:3 D5:1 F#5 E5:1 D5:1 B4:4 |
C5 E5:1 G5:1 B5:3 A5:1 G5 E5 D5:3 C5:1 | B4:3 A4:1 G#4:2 E4:3 -:3 E5:2 D5
"""
HIDE = """
A4:4 -:2 C5 E5:3 G5:1 E5:4 | -:2 D5:1 F#5:1 A5:4 -:1 F#5:1 E5 D5 A4 |
B4:3 D5:1 G5:2 -:2 F#5:3 D5:1 B4:4 | A4:8 -:3 G4:1 A4 C5 |
E5:5 C5:1 A4 C5:3 D5:1 E5:2 G5 | F#5:6 -:2 A5:3 F#5:1 D5 A4 |
B4 D5 G5:1 F#5:1 E5 D5:3 C5:1 B4 A4 | B4:6 -:2 G#4 B4 D5 E5
"""
CHASE = """
A5:4 E5 G5 A5:3 C6:1 B5 A5 | D6:4 A5 F#5 E5:3 F#5:1 D5:4 |
G5:4 -:2 B5 A5:3 G5:1 D5 B4 | E5:4 C5:4 -:4 A4 D5 |
E5 G5:1 A5:1 C6:3 A5:1 G5 E5:1 C5:1 A4 C5 | F#5:3 D5:1 E5:2 F#5 A5:4 -:2 A4 |
C5 D5:1 E5:1 F#5 G5 B5:3 A5:1 F#5 D5 | G#5:4 E5:2 B4 D5:2 F5:1 D5:1 B4 G#4
"""
MIDDLE = """
F5:3 E5:1 C5:2 A4 F4:6 A4 | E5:4 G5:4 C6:2 G5 E5 C5 |
F#5:3 E5:1 D5:3 A4:1 B4:3 D5:1 E5 F#5 | E5:8 -:4 G5:2 E5 |
F5:4 C5:6 D5:1 E5:1 F5:4 | B4:6 D5:2 F5:4 B5:4 |
G5:3 E5:1 C5 E5 G5:1 F#5:1 E5 D5 C5 | D5:3 B4:1 G#4 E4 B4:4 -:4
"""
A = 'Am7 D7 Gmaj7 Cmaj7 Am7 D7 Bm7 E7'
B = 'Am7 D7 Gmaj7 Cmaj7 Am7 D7 G E7'
C = 'Fmaj7 Cmaj7 D7 Em7 Fmaj7 Bm7b5 Cmaj7 E7'
GROOVES = [
    [(0,2),(3,1,12),(5,1.7,7),(7,1),(8,2,12),(11,1,10),(12,2,7),(15,1,12)],
    [(0,3),(4,1,12),(6,2,7),(8,2),(10,1,12),(11,1,10),(13,2,7),(15,1,6)],
    [(0,1.7),(2,1.6,7),(5,1,12),(6,2),(9,2,7),(12,1,12),(14,2,7)],
    [(0,3),(4,1,7),(6,1,12),(7,2,7),(10,1,12),(11,1,7),(12,3)]
]


def play(name, prog, mode, shift=0):
    a = S.cursor
    for b,i,c in S.block(name, prog):
        big = mode in ('dance','brass')
        if mode!='garden':
            S.kit(b, 'kick', 'X...x...x...x...' if big else 'x....+x.x..x..+.', 110)
            S.kit(b, 'snare', '....X..g....X.g.' if i%2 else '....X.......X...', 112)
            S.kit(b, 'chh','xoXgxoXgxoXgxoXg' if big else 'x+Xox+Xo', 89)
            S.kit(b, 'ohh', [6,14] if i%2 else [2,10], 90)
            S.hits('kick', b, [0,4,8,12] if big else [0,6,8,11],106,33)
            S.hits('snap',b,[4,12],103,56)
            if big:
                S.hits('clap', b,[4,12],101)
                S.hits('shaker',b,'o+XoX+Xo',91)
            if i==0:
                S.kit(b,'crash', [0],110)
                if b:
                    S.hits('sweep',b-1,[8],96,78,length=8.5)
            if i in (3,7):
                for j, tom in enumerate(('snare','tom_hi','tom_mid','tom_floor')):
                    S.kit(b,tom,[12.55+j*.91],103+j*4)
            S.low('Drone',b,c,GROOVES[(i+shift)%4],106,lo=28,gate=.76)
            if big:
                S.low('Fuzz',b,c,[(0,3),(6,1),(8,3),(12,2)],95)
            for k,t in enumerate((2,5,7,10,14) if i%2 else (1,3,6,9,13)):
                S.strum('Pocket', b, t, 1.15 if k!=2 else 1.9, c.voice(56)[-3:], 92 + (9 if k==2 else 0), spread=.049,gate=.78)
            if mode != 'hive':
                S.strum('piano',b,0,4,c.voice(53),94,spread=.08)
                S.strum('piano',b,7,3.8,c.voice(61),91,spread=.08)
            if big or i%4==3:
                for t in ((0,3,10) if i%2 else (6,11,14)):
                    S.note('Punch',b,t,1.7,c.voice(59)[:2],98)
                    S.note('Bop',b,t,1.9,c.root(41),103)
        else:
            S.hits('rim',b,[4,12],90)
            S.hits('hat',b,'x+X+x+X+',88,42)
            S.low('Fuzz',b,c,[(0,5),(6,2,7),(8,5),(14,2,12)],106)
            S.strum('piano',b,0,11,c.voice(50),100,spread=.29)
            S.pulse('harp',b,c,'.243.2.3',89,51,gate=1.72)
    return a


a = play('Caught red handed', A, 'brass')
S.line('Yellow',a,HOOK,110,gate=.82)
S.line('Bees',a,HOOK,98,lag=.05)
a = play('Footprints', B, 'sneak',1)
S.line('Nectar',a,HIDE,110,gate=1.28)
S.line('Queen',a+4,HIDE.split('|',4)[-1],99,octave=-1)
a = play('Honey Thief', A, 'dance')
S.line('Bees',a,CHASE,107)
S.line('Queen',a,CHASE,107,octave=-1)
a = play('In the hive', A, 'hive',2)
S.line('Yellow',a,HIDE,106)
S.line('Nectar',a,HIDE,99,gate=1.26)
a = play('Under the leaves', C, 'garden')
S.line('Bees',a,MIDDLE,92)
S.line('Nectar',a,MIDDLE,95,octave=-1,gate=1.46)
a = play('Stolen away', A, 'brass')
S.line('Queen',a,HOOK,107)
S.line('Yellow',a,HOOK,103,octave=-1)
a = play('Queen of the hill', B, 'sneak',1)
S.line('Bees',a,HIDE,105)
S.line('Nectar',a,HIDE,104,gate=1.2)
a = play('Second helping', A, 'dance',2)
S.line('Yellow',a,CHASE,109,octave=-1)
S.line('Bees',a,CHASE,106)
a = play('Through the hedge', C, 'sneak',3)
S.line('Nectar',a,MIDDLE,107,gate=1.22)
S.line('Queen',a,MIDDLE,100)
a = play('Out in the open', A, 'dance')
S.line('Yellow',a,HOOK,109)
S.line('Queen',a,HOOK,101,octave=-1)
S.line('Bees',a,HOOK,103)
a = play('Getaway', A, 'hive',1)
S.line('Nectar',a,CHASE,110,octave=-1,gate=1.27)
S.line('Bees',a+4,CHASE.split('|',4)[-1],105)
# The thief whistles at the lookout. On the reply the horns stop short,
# just before the bass walks past F natural to the Dorian sixth.
SIGNAL = """
-:8 E5:1 G5:1 A5:3 -:3 | A5:3 -:6 F#5:1 E5 D5:4 |
-:8 B5:1 A5:1 G5:3 F#5:1 D5 | -:4 G5:5 E5:1 C5:3 -:3 |
-:9 E5:1 A5:3 C6:1 B5 | A5:3 F#5:1 D5:2 -:4 A4 C5 D5 |
-:6 F#5:3 D5:1 B4:3 -:3 | -:7 B4:1 D5:3 E5:1 -:4
"""
S.answers('Bees',0,SIGNAL,107,gate=.89)
for bar in (1,3,5,7):
    S.rest('Yellow',bar,start=8 if bar!=3 else 4)
S.rest('Bop',0,2)
S.rest('Punch',4,2)
S.rest('piano',0,4)
S.rest('Fuzz',4,4)
S.rest('Queen',14,2)
S.rest('Queen',16,3)
S.rest('Bees',20,2)
S.rest('Nectar',24,2)
S.rest('Yellow',26,2)
S.rest('Nectar',28,2)
S.rest('Yellow',30,2)
S.answers('Drone',24,"""
A1!:3 E2:1 -:1 C3:1 A2:1 -:1 A1:3 E2:1 F2 F#2 |
D2:3 -:1 A2:3 C3:1 D3:2 -:1 C3:1 A2 F#2 |
G1:3 -:1 B1 D2:3 -:1 F#2:1 G2:1 B2 D2 |
C2:4 G2:1 A2:1 C3:3 -:1 G2:1 E2:1 - B1 |
A1!:3 C2:1 E2:2 -:1 G2:1 A2:3 E2:1 C2:1 C#2:3 |
D2:3 -:1 A1:1 D2:1 F#2:3 -:1 A2:1 C3:1 D3:3 -:1 |
B1:3 F#2:1 A2:2 B2:2 -:3 A2:1 F#2:2 F2:2 |
E2!:3 B1:1 D2:2 E2:3 -:7
""",111,gate=.82)
S.rest('Bees',32,2)
S.rest('Nectar',34,2)
S.rest('Fuzz',36)
S.rest('Yellow',40,2)
S.rest('Queen',42,2)
S.rest('piano',44,4)
S.rest('Nectar',48,4)
S.rest('Bees',52,2)
S.rest('Bees',56,2)
S.rest('Yellow',58,2)
S.rest('Nectar',66,2)
S.rest('Queen',68,3)
# Break in unison, one silent beat and a short pickup to the last chorus.
for part in ('kit','kick','snap','Drone','Pocket','Bop','Punch','piano'):
    S.rest(part,71,start=8,end=14)
S.rest('Queen',72,6)
S.answers('Bees',72,SIGNAL,111,gate=.96)
S.rest('Fuzz',76,2)
S.rest('Yellow',75,start=4)
S.rest('Yellow',77,start=8)
S.rest('Nectar',84,2)
S.pocket(('Punch','Bop','Yellow'),-6)
S.pocket(('clap','snap'), 10)
S.pocket(('Nectar','piano','shaker'),6,10,grid=1)
S.shape(-.3,-1.15,.45,-.58,-2.35,.2,-1,.6,-1.35,1.1,-.45)
S.shape(-.3,-.25,0,.7,-.85,0,0,-.3,0,.35,-.3,group='Bass')
S.shape(0.5, 4.35, 3.8, 1.3, -0.25, 0, 4, 0.85, 3.1, 0.38, 4.23, group='Melody')
S.mix={'Melody':1.68,'Guitars':2.65,'Harmony':-.7,'Bass':-.1}
