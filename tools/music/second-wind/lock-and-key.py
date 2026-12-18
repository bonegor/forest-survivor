"""Crypt — a little fugato for two manuals of harpsichord and a racing string ensemble."""
from score import Score

S = Score('Lock and Key', 150, 'D minor', 57, 8, room=1.77)
S.add('Key','harpsi',db=-3.51,pan=-.21,hall=.259,echo=.078,group='Melody')
S.add('Lock','pizz',db=-5,pan=.21,hall=.35,group='Melody')
S.add('Gate','strings',db=-3.8,pan=-.16,hall=.41,group='Melody')
S.add('Glass','ice',db=-9,pan=.17,hall=.41,echo=.16,group='Melody')
S.add('Torch','reed',db=-4.93,pan=.13,echo=.081,group='Melody')
S.add('Answer','viola',db=-5.4,pan=.24,hall=.34)
S.add('Footsteps','plunk',db=-3.45,pan=-.13,hall=.24)
S.add('Tick','stick',db=-13.6,pan=.27,hall=.32)
S.add('floor',db=-7.65,pan=-.22)
S.add('Latch','cello',db=-4.18,pan=.18,hall=.36,group='Melody')
S.add('Door','frame',db=-6.3,pan=.11,hall=.24)
S.add('kick',db=-1.52)
S.add('march',db=-8.2,pan=.13)
S.add('pluck',db=-1.3,duck=2.7)
S.add('vault',db=-10.64,pan=-.25,hall=.22,echo=.18)
S.add('snap',db=-6.88)
S.add('hat',db=-16.4)

THEME = """
D5 A4:1 Bb4:1 A4 F5 E5:1 D5:1 C#5:1 D5:1 A4 D5 | C#5 A4:1 B4:1 C#5 E5 A5:3 G5:1 E5 C#5 |
D5:3 E5:1 F5 A5:1 G5:1 F5 C5:1 D5:1 Eb5 C5 | Bb4:4 D5 G5 F5 E5:1 D5:1 C5 Bb4 |
A4 D5:1 E5:1 F5 A4 D5:2 F5:1 G5:1 A5 F5 | Bb5:3 A5:1 G5 F5 E5 Bb4:1 C5:1 D5 E5 |
F5 D5:1 E5:1 F5 G5 A5:3 G5:1 F5 E5 | C#5:4 A4:3 G4:1 F4 E4 D4:4
"""
STEPS = """
F5:4 D5 A4 F4:4 A4 D5 | E5:4 C#5 G4 E4:3 G4:1 A4 C#5 |
D5 A4 D5 F5 A5:4 -:2 F5 | G5:4 D5 C5 Bb4:4 D5 G5 |
A5 F5 D5 A4 F4 A4 D5 F5 | G5:3 F5:1 E5 D5 G4:3 Bb4:1 E5 G5 |
F5:6 E5:2 D5:4 E5:2 F5 | E5:3 D5:1 C#5 Bb4 A4:4 -:4
"""
WALLS = """
Bb4:6 D5:2 F5:4 E5 D5 | A4:6 C5:2 E5:3 D5:1 C5:4 |
G4:4 Bb4:4 D5:6 F5:2 | E5:10 C#5 A4 E5 |
F5:3 E5:1 D5 C5 D5:8 | C5:4 Bb4 A4 G4:4 Bb4 D5 |
E5:4 G5:3 F5:1 E5 D5 C#5 B4 | C#5:8 A4:4 -:4
"""
A = 'Dm A Dm Gm Dm Bbmaj7 Dm/A A'
B = 'Bb F Gm A Dm Gm Em7b5 A7'


def room(label, changes, kind, tune, *parts):
    a = S.cursor
    for b,i,c in S.block(label,changes):
        full = kind in ('trap','run')
        quiet = kind=='shadow'
        if i==0:
            S.hits('boom',b,[0],95 if quiet else 112)
            if full:
                S.hits('wash',b,[0],96)
                S.hits('down',b,[0],97,78,length=17)
        if i%2==0:
            S.hits('Tick',b,[0,8],105)
        else:
            S.hits('Tick',b,[4,12],95,65)
        if not quiet:
            S.drums(b,'x..+..x..+x.....' if i%2 else 'X..x..x.x..x..+.',
                    '....X..g....X.g.' if full else '........X.....g.', 'x+Xox+Xo',110,tone=29)
            S.hits('march',b,'....x......gx.gg' if full else '...+....x.......',97)
            if i%4 in (0,3):
                S.hits('floor',b,[3,10] if i%2 else [6,14],93,46)
            if i != 7:
                S.hits('Door', b, ('X..o..x.X..+..o.', 'X.....o.x.o...+.',
                                  'X..+.g..X.....x.', 'X.x...+.X..g....')[i%4],104 if full else 89)
            if i%4==3:
                S.fill(b,12,roll='sg23' if i==7 else 'sk.g')
            if i==7:
                S.hits('sweep',b,[4],99,72,length=12.7)
            S.low('pluck',b,c,[(0,3),(3,2,7),(6,2,12),(8,3),(11,1,7),(12,2,12),(14,2,7)],111)
            S.pulse('Footsteps',b,c,'0.02.032' if i%2 else '0.2.0.32',103,36)
            S.pulse('middle',b,c,'.20.2.1.' if not full else '.2302302',95,48)
            if full:
                S.hits('shaker',b,'ox+Xox+X',90)
                S.pulse('vault',b,c,'3.2..0.23..42.12',89,51)
                S.note('Answer',b,0,8,c.voice(53)[1],97)
                S.note('Answer',b,8,8,c.voice(53)[0],104)
                S.pulse('low',b,c,'02020320',99,39)
        else:
            S.strum('piano',b,0,10,c.voice(55),90)
            S.pulse('Footsteps',b,c,'0.20.321',94,37)
            S.note('cello',b,0,16,c.bass(39),96)
            S.low('felt',b,c,[(0,8),(10,4,7)],85)
    for part,level,shift in parts:
        S.line(part,a,tune,level,octave=shift,gate=1.25 if part in ('Key','Glass') else .95)
    return a


a=room('The brass key',A,'turn',THEME,('Key',110,0),('Lock',100,0))
a=room('The second door',A,'trap',THEME,('Gate',108,0),('Key',102,-1))
S.line('Glass',a,STEPS,101)
a=room('Missing stair',A,'turn',STEPS,('Torch',104,0),('Lock',96,0))
a=room('Behind the walls',B,'run',WALLS,('Gate',108,0),('Glass',100,0))
a=room('Labyrinth',A,'trap',STEPS,('Key',110,0),('Gate',99,-1))
S.line('Lock',a,THEME,93)
a=room('Keyhole',B,'shadow',WALLS,('Glass',106,0),('Torch',94,0))
a=room('Blind turn',A,'turn',THEME,('Key',107,0),('Torch',102,0))
a=room('Closing in',A,'run',STEPS,('Gate',112,0),('Lock',96,0))
S.line('Key',a,THEME,97,octave=-1)
a=room('Other side',B,'run',WALLS,('Torch',105,0),('Key',106,0))
a=room('Last lock',A,'trap',THEME,('Gate',109,0),('Glass',103,0),('Key',97,-1))
a=room('The door swings',A,'turn',STEPS,('Key',109,0),('Lock',99,0))
# The latch. Two voices meet on the downbeat and pass the little
# four-note turn from hand to hand. No third voice doubles it.
LATCH = """
D4:4 - A4 F4:4 E4 D4 | -:4 E4 A4 C#5:3 B4:1 A4:4 |
A4:4 F4:4 D4:6 A4 | G4:3 F4:1 D4:4 -:4 G4 A4 |
A4:6 D5:2 C5 Bb4 A4:4 | D5:4 -:2 Bb4 G4:4 F4 D4 |
D4:3 E4:1 F4:4 E4:4 D4:4 | E4:6 C#4:2 A3:4 -:4
"""
S.answers('Lock',0, LATCH, 103, gate=.78)
S.rest('middle',0,3)
S.rest('Footsteps',4,3)
S.rest('Glass',8,3)
S.rest('Key',10,2)
S.rest('Gate',12,2)
S.rest('vault',8,4)
S.rest('Lock',16,2)
S.rest('Torch',18,2)
S.rest('Lock',20,3)
S.rest('Glass',24,5)
S.rest('Gate',29,2)
S.rest('middle',24,4)
S.rest('low',28,2)
S.answers('Answer',24,"""
D4:4 F4:3 G4:1 F4:4 Bb3:4 | C4:6 A3:2 F3:4 G3 A3 |
Bb3:6 C4:2 D4:6 G4 | E4:8 C#4:4 A3:4 |
A3:6 F3 D3:4 A3:4 | G3:4 Bb3 C4 D4:4 G4:4 |
G4:6 E4:2 D4:4 Bb3:4 | A3:6 E4:2 C#4:4 A3:4
""",106)
S.rest('Lock',32,5)
S.rest('Key',35,1)
S.rest('Gate',36,4)
S.rest('vault',36,4)
# At the centre of the maze the clock disappears for two bars.
S.rest('Glass',40,2)
S.rest('Torch',42,2)
S.rest('Tick',43,2)
S.rest('Footsteps',43,2)
S.rest('Glass',45,2)
S.rest('Torch',48,3)
S.rest('Key',51,2)
S.rest('Torch',53,2)
S.answers('Lock',56,LATCH,106,gate=.85)
S.rest('Key',56,4)
S.rest('Gate',60,2)
S.rest('low',56,2)
S.rest('Footsteps',58,3)
S.rest('Torch',65,2)
S.rest('Key',67,2)
S.rest('Torch',69,2)
S.rest('vault',64,4)
for part in ('snap','kick','march','middle','Footsteps','shaker','pluck','vault','low','hat','floor'):
    S.rest(part,71,start=10)
S.rest('Glass',72,3)
S.rest('Key',75,3)
S.rest('Lock',80,3)
S.rest('Key',83,2)
S.rest('Lock',85,2)
# Stop the harpsichord just long enough for a low imitation of
# the four-note turn. Bring the answer back on the second manual.
S.rest('Key',2)
S.rest('Key',6,start=6)
S.rest('Glass',11,start=8)
S.rest('Gate',10,start=6)
S.rest('Gate',32,2)
S.rest('Key',48,start=8)
S.rest('Glass',47,start=12)
S.rest('Gate',75,start=8)
S.rest('middle',74,2)
S.rest('vault',72,3)
S.rest('Tick',86)
S.rest('march',87,start=10)
S.rest('snap',87,start=10)
S.rest('hat',87,start=10)
S.line('Latch',1,"""
-:8 E3:3 G3:1 A3 C#4 | D4:4 A3 F3 D3:5 -:3 |
G3:4 D4:3 Bb3:1 G3:4 -:4 | -:16 | -:16 |
A3:4 D4:3 E4:1 F4:5 D4:3 | C#4:4 A3:4 E3:6 -
""",103,gate=.943)
S.line('Latch',32,'D3:4 A3:4 F3:4 A3:4 | E3:4 A3:4 C#4:6 -',106)
S.line('Latch',42,"""
G3:4 D4:3 Bb3:1 G3:4 D3:4 | E3:5 A3:1 C#4:4 A3:4 - |
D3:4 F3:3 G3:1 A3:6 - | Bb3:3 D4:1 G3:6 D3:5 -:1
""",94)
S.line('Latch',72,"""
D3:4 - A3 D4:3 C#4:1 A3 F3 | E3:6 G3:2 A3:3 B3:1 C#4:4 |
D4:4 F4:4 E4:6 D4 | Bb3:4 G3:6 D3:4 -
""",107)
S.answers('Torch',48,'D5:7 -:1 A4:6 - | C#5:6 E5 A4:5 -:3',99)
S.answers('Gate',8,'D5!:5 E5:1 F5 A5:3 G5:1 F5:4 | E5:5 C#5:1 A4 C#5:6 -',107)
S.rest('Lock',81,start=8)
S.phrase('Gate','Latch',lag=-10)
S.phrase('Torch',stress=(-2,1,3,-4),lag=-8,connected=.97)
S.phrase('Key',breath=2,lag=2,connected=.958)
S.pocket(('Door',),8,5,grid=1)
S.pocket(('Answer',),-11)
S.pocket(('Lock','Tick'),4)
S.pocket(('middle','march'),-4)
S.shape(-.5,.4,-1.2,.15,.45,-2.6,-.9,.45,.2,1.05,-.35)
S.shape(-.4,.15,-.9,-.15,0,-1.75,-.7,.3,.2,.4,-.6,group='Drums')
S.shape(-0.7, 0, -0.8, 0, 0.4, -1.23, -0.88, 0.5, -0.35, 0.1, 0.25, group='Melody')
S.mix={'Melody':1.9,'Room':-.33,'Harmony':-.43,'Bass':-.2}
