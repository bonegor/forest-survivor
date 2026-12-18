"""Bloomvale — bass fills, a clipped electric guitar and a horn line in conversation."""
from score import Score, Chord

S = Score('Honey Thief', 140, 'A Dorian', 1624, 16, room=1.1, delay=.5)
S.add('Yellow', 'brass', db=-4.53, pan=-.135, hall=.27, echo=.062, group='Melody')
S.add('Bees', 'flute', db=-4.5, pan=.12, hall=.37, echo=.12, group='Melody')
S.add('Queen', 'piano', db=-3.27, pan=.09, hall=.24, echo=.097, group='Melody')
S.add('Nectar', 'wood', db=-4.14, pan=-.2, hall=.227, echo=.09, group='Melody')
S.add('Drone', 'bass', db=-.3, duck=2.7)
S.add('Pocket', 'clean_gtr', db=-7.9, pan=.39, hall=.16, echo=.03)
S.add('Punch', 'stab', db=-8, pan=.28, hall=.27)
S.add('Bop', 'punch', db=-6, pan=-.26, hall=.25)
S.add('Fuzz', 'round', db=-4, duck=3.6)
S.add('kit', 'drums', db=-2.44, hall=.16)
S.add('piano', 'key', db=-6.64, pan=-.33, hall=.21)
S.add('kick', db=-2.3)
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
            S.kit(b, 'chh', ('XoX+Xo.gXoX+Xo.g' if i%2 else 'Xo.gXoX+Xo.gXoX+') if big else ('XoX.XoX.' if i%2 else 'X.XoX.Xo'), 91)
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
                S.rest('kit', b, start=12)
                S.rest('kick', b, start=12)
                if i == 7:
                    for j, tom in enumerate(('snare','tom_hi','tom_mid','tom_floor')):
                        S.kit(b,tom,[12.07+j*.97],108+j*2)
                else:
                    S.kit(b,'snare',[12.1],114)
                    S.kit(b,'kick',[13],108)
                    if b%16==3:
                        S.kit(b,'snare',[14.93],55)
            # Walk to the next root. A major seventh wants its leading
            # tone, while half-diminished chords keep the flattened fifth.
            bass = []
            for t, length, *attrs in GROOVES[(i+shift)%4]:
                interval = attrs[0] if attrs else 0
                if interval == 10:
                    interval = c.steps[3] if len(c.steps)>3 else 9
                elif interval == 7:
                    interval = c.steps[2]
                elif interval == 6:
                    next_bass = Chord(prog.split()[(i+1)%8]).bass()
                    interval = (next_bass-1 if next_bass>28 else next_bass+1) - c.bass()
                bass.append((t,length,interval))
            S.low('Drone',b,c,bass,106,lo=28,gate=.82)
            if big:
                S.low('Fuzz',b,c,[(0,3),(6,1),(8,3),(12,2)],95)
            for k,t in enumerate((2,5,7,10,14) if i%2 else (1,3,6,9,13)):
                notes = c.voice(56)[-3:]
                if k%2:
                    notes = notes[::-1]
                S.strum('Pocket', b, t, (.91,1.08,1.9,.98,1.19)[k], notes,
                        (92,75,105,90,81)[k], spread=.055 if k%2 else .081,gate=.76)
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
# Answer the trumpet with a tumbling keyboard pickup, leaving a
# full beat clear before the next brass hit. No doubled attack.
S.answers('Yellow',0,"""
-:1 E5!:3 C5:3 A4:4 -:5 | F#5:3 D5:1 E5:3 -:9 |
-:2 B4:4 D5:3 -:7 | C5:4 -:12 |
E5:3 G5:1 A5:3 -:9 | D5:4 F#5:3 -:9 |
B4:3 D5:1 F#5:4 -:8 | B4:4 G#4:4 -:8
""",106,gate=.89)
S.line('Queen',0,"""
-:8 C5:3 E5:1 G5:3 -:1 | -:7 D4:1 F#4:3 A4:1 D5:3 -:1 |
G4:2 B4:3 -:4 G4:1 B4 D5 F#5 | -:8 E4:3 -:1 G4 C5 |
-:8 A4:3 E5:1 C5:4 | -:8 F#4:4 A4 D5 |
-:8 F#4:3 B4:1 D5:4 | -:8 E4:3 -:1 E5 D5
""",97)
S.rest('Bop',5,2)
S.rest('Punch',7)
S.rest('Queen',20)
S.rest('Yellow',44,2)
S.rest('Bees',54,2)
S.rest('Yellow',62)
S.rest('Bees',77)
S.rest('Fuzz',79,start=8)
S.phrase('Yellow',lag=-6,connected=.91)
S.phrase('Bees',stress=(-2,3,2,-1),lag=2)
S.phrase('Queen',breath=2,lag=5,connected=.96)
S.pocket(('Punch','Bop'),-6)
S.pocket(('Pocket',),-4,9,grid=1)
S.pocket(('Drone',),4,6,grid=1)
S.pocket(('clap','snap'), 10)
S.pocket(('Nectar','piano','shaker'),6,10,grid=1)
S.shape(-.3,-1.15,.45,-.58,-2.35,.2,-1,.6,-1.35,1.1,-.45)
S.shape(-.3,-.25,0,.7,-.85,0,0,-.3,0,.35,-.3,group='Bass')
S.shape(1.72,6.3,6.52,1.58,-.25,2.38,6.11,1.27,7.96,1.18,5.5,group='Melody')
S.shape(-.55,-1.05,-.8,0,0,-.8,-1.15,-.38,-2.36,-.67,-.63,group='Guitars')
S.shape(0,-.76,-.28,0,0,-.59,-.41,0,-1.63,0,-.4,group='Drums')
S.mix={'Melody':1.68,'Guitars':2.65,'Harmony':-.7,'Bass':-.1}
