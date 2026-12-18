"""Second boss. Galloping triplets, brass calls and a straight-time break."""
from band import Band

S = Band('Iron Wings', 162, 'D minor', 2691, 0, room=1.84, game=-15.8, mix=-12.3, delay=1)
S.add('Hawk','horn',db=-4.05,pan=.19,hall=.36,group='Melody')
S.add('Eagle','brass',db=-4.15,pan=-.13,hall=.35,echo=.05,group='Melody')
S.add('Tail','strings',db=-3.9,pan=-.23,hall=.37,group='Melody')
S.add('Alto','viola',db=-4.5,pan=.23,hall=.33,group='Melody')
S.add('Gale','acoustic',db=-1.24,pan=.05,hall=.24,echo=.078,group='Melody')
S.add('Light','piano',db=-3.2,pan=.14,hall=.32,echo=.15,group='Melody')
S.add('anvil',db=-13.6,pan=.26,hall=.47)
S.add('march',db=-7.6,pan=-.12,hall=.27)
S.add('kettle',db=-6,pan=.17,hall=.34)
S.add('punch',db=-7.55,pan=-.28,hall=.31)
S.add('stab',db=-9.05,pan=.31,hall=.32)
S.add('Kit','drums',db=-1.75,hall=.18)
S.add('Spokes','acoustic',db=-6,pan=.41,hall=.18,duck=.4)
S.add('kick',db=-5.6)
S.add('break',db=-8.44)
S.add('hat',db=-21)
S.add('rumble',db=-6,pan=.17,hall=.3)
S.add('drive','bass',db=-2.18,duck=1.73)
S.add('Steel','dust',db=-9.78,hall=.21,duck=4)
S.add('Feather','ice',db=-10.64,pan=.24,hall=.41,echo=.19,duck=3.5)

# A pair of clipped pickup calls and a long answer. Expose the
# triplet after each held note, then hand the melody to the violins.
DIVE = """
D5!:2 D5 A4:2 D5 F5:3 E5 D5 C5 | D5:5 - Bb4:2 A4 G4 A4 Bb4 |
C5:3 - C5 F5 A5:3 G5:2 F5 | E5:2 F5 E5:2 D5 C#5:3 -:3 |
D5!:2 D5 A4:2 D5 F5:3 E5 D5 C5 | Bb4:3 - G4 Bb4 D5:3 G5:2 F5 |
F5:3 D5 C5 Bb4 D5:3 C5:2 Bb4 | A4:4 - E5 C#5:3 - A4 C#5
"""
WINGS = """
D5:2 D5 A4:2 D5 F5:3 E5 D5 C5 | D5:4 - A4 Bb4:2 A4 G4 A4 Bb4 |
C5:3 C5:2 F5 A5:3 G5:2 F5 | E5:2 F5 E5:2 D5 C#5:4 -:2 |
D5:2 D5 A4:2 D5 F5:3 E5 D5 C5 | G5:4 D5:2 Bb4:3 A4 G4 A4 |
Bb4:3 D5:2 F5 G5:2 F5 E5 D5 C#5 | E5:3 A5:2 E5 C#5:3 -:3
"""
HEAT = """
A4:4 G4 F4 D4:2 F4 A4 C5 D5 | F5:3 D5:3 Bb4:2 A4 G4:2 F4 |
A4:3 C5:2 D5 F5:4 C5 Bb4 | A4:2 E4 F4:2 D4 C#4:3 E4:3 |
F4:2 A4 D5:4 C5 A4:2 F4 E4 | D4:3 G4:3 Bb4:3 D5:2 G5 |
F5:3 D5:2 C5 Bb4:2 G4 F4:2 D4 | E4:2 F4 A4:2 D5 C#5:4 -:2
"""
SOAR = """
D5:6 F5:3 A5:2 G5 | E5:3 G5:4 F5 E5 D5:3 |
F5:5 E5 D5:2 A4 D5:2 E5 | F5:4 A5:2 C6:3 -:3 |
Bb5:5 A5 G5:2 F5 D5:3 | C5:3 G5:3 E5:2 F5 G5:2 C6 |
A5:4 G5 F5 E5:3 D5:2 C5 | C#5:3 E5:2 G5 A5:4 -:2
"""
FLIGHT = """
F5 A5 D6 C6 A5 F5 D5 F5 A5 D6:3 | Bb5:2 G5 F5 D5 Bb4 G4 Bb4 D5 G5:2 F5 |
A5 C6 A5 F5 A5 F5 C5 F5 C5 A4:2 C5 | E5 G5 A5 C#6 A5 E5 C#5:4 -:2 |
A4 D5 E5 F5 E5 D5 A4 F5 A5 D6:2 A5 | Bb5 A5 G5 D5 F5 G5 Bb5 D6 Bb5 G5 D5 Bb4 |
F5:2 G5 Bb5:2 G5 F5 D5 Bb4 F4:2 D4 | E4 A4 C#5 E5 G5 A5 C#6:3 -:3
"""
A = 'Dm Bb F A7 Dm Gm Bb A7'
B = 'Bbmaj7 C Dm F/A Gm7 C Dm/A A7'


def wings(label, kind, harmony, tune, *parts):
    a = S.cursor
    for b,i,c in S.block(label,harmony):
        open_sky = kind in ('sky','flight')
        triplet = kind not in ('sky','sprint')
        if not i:
            S.hits('boom',b,[0],119)
            S.hits('crash',b,[0],110)
            if a and (open_sky or kind=='sprint'):
                S.hits('sweep',b-1,[0],108,74,length=16.95)
        if i == 0 and kind in ('steel','flight'):
            S.hits('anvil',b,[0],108)
        if kind=='storm':
            S.note('rumble',b,0,16,c.root(36),103)
            S.note('felt',b,0,16,c.bass(),105)
            S.pulse('harp',b,c,'023542034532',95,48)
            S.strum('Light',b,0,9,c.voice(54),101,spread=.44)
            S.hits('kettle',b,[0,4],110)
            if i>=4:
                S.hits('kick',b,[0,8],105,30)
                S.hits('march',b,'XgxXggXggXgg',64+6*i)
            continue
        if triplet:
            S.low('drive',b,c,[(0,2.4),(8/3,1.3,12),(4,3.8),(8,2.4),(32/3,1.3,7),(12,4)],111)
            S.drums(b,'X.xX.xX.xX..' if i%2 else 'X.x..xX..X.x','...X....gX..','Xo+X++Xo+X++',112,kind='break')
            S.hits('march',b,'...X.g..gX.g' if i%2 else '..gX.g...Xgg',96)
            if i in (0, 3, 4, 7):
                S.hits('kettle',b,[0,8] if i%2 else [0,8/3,8,12],103)
            S.pulse('low',b,c,'0.20.30.20.1',105,36)
            if kind != 'flight' or i % 2:
                S.pulse('bows',b,c,'.202.02..230' if i%2 else '023.23.232.4',97,55,gate=.76)
            if kind in ('steel','flight'):
                for j in (0,8/3,8,12):
                    S.note('punch',b,j,1.9,c.root(39),106 if j else 112)
                    if j in (0,8):
                        S.note('stab',b,j,2.2,c.voice(55),105)
        else:
            S.low('drive',b,c,[(0,3.8),(4,2),(6,2,7),(8,3.8),(12,2,12),(14,2,7)],111)
            S.drums(b,'X..xX...X..xX..+' if i%2 else 'X...X...X.x.X..x',[4,12],'oXoXoXoX',115,kind='break')
            S.hits('wash',b,[2,6,10,14],101)
            S.hits('march',b,'....X..g...gX..g',110)
            S.hits('kettle',b,[0,6,8,14],109)
            S.pulse('low',b,c,'0..20.230..20..2',101,36,length=1.74)
            S.pulse('Feather',b,c,'2..3..2.34.5.4.5' if i%2 else '.30.4.32.4..2.35',94,48)
        if open_sky:
            S.note('Steel',b,0,16,c.voice(55),109,1)
            S.pulse('middle',b,c,'03.20.324.32' if triplet else '0.32.231',103,48)
        if i%4==3:
            S.fill(b,8 if i==7 else 12,kind='break',roll='Sk0s12.3' if i==7 else '0.12')
            if i==7:
                S.hits('timpani',b,[8,10,12,14],109)
    for name,lvl,octave in parts:
        S.line(name,a,tune,lvl,octave=octave,size=12)


wings('Dive','steel',A,DIVE,('Hawk',110,-2),('Eagle',105,0))
wings('Crosswind','sprint',A,HEAT,('Tail',110,0),('Gale',85,-1))
wings('Second pass','steel',A,WINGS,('Alto',103,-1),('Tail',110,0))
wings('Iron Wings','sky',B,SOAR,('Gale',90,-1),('Hawk',108,-1))
wings('The sun at our back','flight',B,SOAR,('Eagle',110,0),('Tail',104,0))
wings('Through the clouds','sprint',A,FLIGHT,('Light',110,0),('Gale',87,-1))
wings('Eye of the storm','storm',A,HEAT,('Hawk',108,-1))
wings('Escape velocity','flight',A,FLIGHT,('Tail',109,0),('Light',103,-1))
wings('Glory','sky',B,SOAR,('Tail',110,0),('Gale',92,-1))
wings('One last climb','flight',B,SOAR,('Eagle',108,0),('Hawk',109,-2),('Tail',97,0))
wings('Airborne','sprint',A,WINGS,('Eagle',109,0),('Gale',92,-1))
# The flute fills in just after a held brass note. Leave the bright
# register to the strings in the second half of the opening call.
S.add('Kestrel', 'flute', db=-6.7, pan=.32, hall=.44, echo=.12, group='Melody')
S.add('Thermal', 'viola', db=-7.6, pan=-.36, hall=.33)
S.add('Slipstream', 'cello', db=-6.2, pan=.29, hall=.35)
S.rest('Eagle', 4, 4)
S.rest('Hawk', 2, 1)
S.line('Tail',4,DIVE.split('|',4)[-1],109,size=12)
S.line('Kestrel',0,"""
-:9 A5 G5 F5 | F5:3 D5 F5 A5 Bb5:3 -:3 |
-:12 | -:7 A5 G5 E5:2 C#5
""",100,size=12)
# The wind turns in bar 13. Piano and cellos take the rhythm under
# a single held string line before the engines pick up again.
S.rest('Gale', 8, 6)
S.rest('low', 8, 4)
S.rest('march', 8, 4)
S.rest('wash', 8, 4)
S.line('Slipstream', 8, """
F3:6 E3 D3:4 A3:4 | D4:6 A3 Bb3:6 F3 |
C4:4 A3:4 F3:6 G3 | A3:7 B3:1 C#4:4 -:4 |
D4:4 C4:4 A3:4 F3:4 | G3:6 Bb3:2 D4:4 C4:4 |
Bb3:6 F3:2 D4:4 Bb3:4 | A3:4 E3:4 A2:6 -
""",103,gate=.96)
S.rest('Alto', 18, 2)
S.rest('Tail', 20, 2)
S.line('Kestrel',20, DIVE.split('|',4)[-1].split('|')[0]+' | -:3 G5 A5 Bb5 G5:4 -:2',100,size=12)
for b in (24,32,64,72):
    S.choir('Thermal', b, 8, 96 if b in (32,72) else 87, lo=50, hi=71)
S.answers('Hawk',24,"""
F4:6 -:3 D4:3 | E4:6 C4:3 G3:3 |
A3:4 D4:2 F4:6 | C4:6 A3:3 -:3 |
Bb3:3 D4:3 G4:4 F4:2 | E4:3 C4:3 G3:6 |
F3:3 A3:3 D4:3 E4:3 | E4:2 G4 C#4:4 -:5
""",104,size=12,octave=-1)
S.rest('Eagle', 32, 4)
S.rest('Tail', 36, 4)
S.line('Kestrel',32,"""
-:6 F5:3 G5 A5 Bb5 | G5:6 E5:3 -:3 | -:6 A5:3 F5 E5 D5 | C5:5 -:2 A4 C5 F5 A5 C6
""",101,size=12)
S.rest('Gale', 40, 4)
S.rest('Light', 44, 2)
S.rest('Light', 56, 4)
S.rest('Tail', 60, 2)
# Leave the snare and kick out for one beat before the last ascent.
for part in ('march','kick','timpani','break','floor','low','drive'):
    S.rest(part, 63, start=12)
S.rest('Gale',64,4)
S.rest('Hawk',72,2)
S.rest('Tail',74,2)
S.rest('Eagle',76,2)
S.rest('Gale',80,3)
S.rest('Eagle',84,2)
S.line('Slipstream', 64, """
D4:7 E4:1 F4:4 D4:4 | E4:8 G3:6 E3 | F3:4 A3:4 D4:6 E4 | F4:6 C4:2 A3:6 C4 |
Bb3:6 G3:2 D4:4 Bb3:4 | C4:8 G3:8 | A3:6 D4:2 F4:6 E4 | C#4:8 -:8
""",104)
# The two players lock to different subdivisions of the same pulse.
# The opening calls bounce in threes, the climb drives straight eighths.
CHORDS = {
    'Dm':(50,57,62,65), 'Bb':(46,53,58,62,65), 'F':(41,48,53,57,60,65),
    'A7':(45,52,55,61,64), 'Gm':(43,50,55,58,62), 'C':(48,52,55,60,64),
    'Bbmaj7':(46,53,57,62,65), 'F/A':(45,53,57,60,65),
    'Gm7':(43,50,53,58,62), 'Dm/A':(45,50,57,62,65),
}


def wingbeat(b):
    section, i = divmod(b, 8)
    if 48 <= b < 56:
        return
    triplet = section in (0,2,4,7,9)
    last = i == 7
    bright = section in (3,4,7,8,9)
    strings = CHORDS[S.changes[b]]
    if b not in (0,1,16,17,45,46,56,57):
        if last:
            S.brush('Spokes', b, 0, strings, 89, 5.5)
            S.brush('Spokes', b, 6, strings[-4:], 82, 2.45)
        elif triplet:
            S.brush('Spokes', b, 0, strings[:3], 90, 2.34)
            S.brush('Spokes', b, 3, strings[-4:], 80, 1.37)
            if i in (0,3,5):
                S.brush('Spokes', b, 5, strings[-2:], 59, .66, True)
            S.brush('Spokes', b, 6, strings[:4], 85, 2.56)
            S.brush('Spokes', b, 9, strings[-3:], 80, 1.22)
            if i%2:
                S.brush('Spokes', b, 11, strings[-3:], 61, .71, True)
        else:
            S.brush('Spokes', b, 0, strings, 87, 4.12)
            if i%2==0:
                S.brush('Spokes', b, 4.5, strings[-3:], 70, 1.25, True)
            S.brush('Spokes', b, 6, strings[:4], 83, 2.8)
            S.brush('Spokes', b, 9, strings[-3:], 76, 1.34)
            S.brush('Spokes', b, 10.5, strings[-2:], 58, .88, True)
    beats = ((0,2,5,6,9,11) if i%2 else (0,2,5,6,8,10)) if triplet else (0,3,4.5,6,9,10.5)
    for t in beats:
        if not last or t < 6:
            S.kit_hit(b,t,'kick',113 if t in (0,6) else 93, -3)
    for t in (3,9):
        if last and t == 9:
            continue
        S.kit_hit(b,t,'snare',111 if t == 3 else 116, 9)
    if i in (2,4,6):
        S.kit_hit(b,7.99 if triplet else 8.19,'snare',52,8)
    for n in range(4 if last else 8):
        t = 3*(n//2)+(2 if triplet else 1.5)*(n%2)
        cymbal = 'ride' if bright else 'chh'
        if n == 0 and not i%4:
            S.kit_hit(b,t,'crash' if not i else 'crash2',109,-5)
        elif n == 7 and i == 3:
            S.kit_hit(b,t,'ohh',95,-1)
        else:
            S.kit_hit(b,t,cymbal,65 if n%2 else 97 if n%4==0 else 86,-6)
    if last:
        roll = ('snare','kick','tom_hi','snare','tom_mid','tom_floor') if triplet else (
            'snare','snare','kick','tom_hi','tom_mid','tom_low','tom_floor','kick')
        for n, piece in enumerate(roll):
            t = 6 + n*6/len(roll)
            if b in (23,47,63,87) and t >= 9:
                break
            S.kit_hit(b,t,piece,93+n*3 if n else 113,3)


for b in range(S.cursor):
    wingbeat(b)
# Leave the trumpet exposed on the first beat and make the guitar
# answer it, then let the strings climb into the high D.
S.rest('stab',0,2)
S.rest('punch',0,2)
S.rest('Hawk',4,3)
S.rest('bows',4,2)
S.sing('Gale', 4, '-:6 A4:2 G4 F4:2 D4', 86, acoustic=True, lag=2)
S.sing('Gale', 5, 'D4:4 -:2 Bb3:2 D4 G4:2 A4', 88, acoustic=True, lag=2)
S.sing('Gale', 6, 'Bb4:4 A4 F4 D4:2 F4 G4/:2 -', 90, acoustic=True, lag=1)
S.answers('Hawk',48, """
A3:5 F3 D3:5 - | F3:3 D3:3 Bb2:2 C3 D3:2 F3 |
A3:5 G3 F3:3 -:3 | A3:3 E3:3 C#3:3 E3:3 |
D3:6 A3:3 F3:3 | G3:4 D3:2 G3:2 Bb3:3 - |
Bb3:4 A3 F3 D3:3 F3:2 D3 | E3:3 F3:2 A3 C#4:4 -:2
""",106,size=12)
S.sing('Gale',48,'A4:4 G4 F4 D4:2 F4 A4 C5 D5',81,acoustic=True)
S.sing('Gale',49,'F5:3 D5:3 Bb4:2 A4 G4:2 F4',80,acoustic=True)
S.sing('Gale',50,'A4:4 C5:2 F5:3 -:3',80,acoustic=True)
S.sing('Gale',51,'A4:4 E4 F4 D4:2 C#4/:2 -:2',84,acoustic=True)
S.rest('Eagle',79,start=8)
S.rest('Hawk',79,start=8)
S.rest('stab',87)
# The trumpet must have time to speak. Pick out the rising triplet on
# piano and let the next call come after a full beat of silence.
S.answers('Eagle',0,"""
D5!:5 A4 F5:5 - | D5:5 -:3 Bb4:4 |
C5:3 F5:3 A5:4 -:2 | E5:5 - C#5:3 -:3
""",105,size=12)
S.answers('Hawk',0,'-:12 | Bb2:7 F3:3 -:2 | -:12 | -:12',105,size=12)
S.rest('Kestrel',0)
S.rest('Kestrel',1,start=8)
S.rest('march',0)
S.rest('low',0)
S.rest('bows',0)
S.rest('bows',2)
S.line('Light',0,"""
D4:2 D4 A3:2 D4 F4:3 E4 D4 C4 | Bb3:3 D4:2 F4 Bb4:3 A4 G4 F4 |
C4:4 C4 F4 A4:3 G4:2 F4 | E4:2 F4 E4:2 D4 C#4:3 -:3
""",101,size=12)
S.phrase('Eagle','Hawk',stress=(4,-3,3,0),lag=-8,connected=.97)
S.phrase('Tail','Alto','Slipstream',stress=(-2,1,4,-3),lag=-12)
S.phrase('Kestrel',lag=-6)
S.phrase('Gale',stress=(3,0,2,-3),lag=5,connected=.981)
S.damp('Spokes','Gale','drive')
S.pocket(('march','break'), 7, grid=4/3)
S.pocket(('bows','stab'), -4)
S.shape(0, -2.3, -.9, .3, .7, -1.5, -4.1, -1, .2, 1.2, .1)
S.shape(0, -2.2, 0, -.5, .2, -1.2, -2.2, -.8, -.2, .4, 0, group='Drums')
S.shape(0.2, 0, 1.1, 2.1, 0, 3.8, 0, 2, 0.8, 0.2, 0, group='Melody')
S.mix={'Melody':2.13,'Bass':.4,'Drums':-.63,'Harmony':-1.3,'Guitars':.3}
