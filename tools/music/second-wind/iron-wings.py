"""Second boss. Galloping triplets, brass calls and a straight-time break."""
from score import Score

S = Score('Iron Wings', 162, 'D minor', 2691, 0, room=1.84, game=-15.8, mix=-12.3, delay=1)
S.add('Hawk','horn',db=-2.3,pan=.13,hall=.36,group='Melody')
S.add('Eagle','brass',db=-3.6,pan=-.12,hall=.4,echo=.074,group='Melody')
S.add('Tail','strings',db=-3.2,pan=-.1,hall=.38,group='Melody')
S.add('Alto','viola',db=-4.5,pan=.23,hall=.33,group='Melody')
S.add('Gale','sail',db=-4.2,pan=.08,hall=.29,echo=.19,group='Melody')
S.add('Light','piano',db=-3.2,pan=.14,hall=.32,echo=.15,group='Melody')
S.add('anvil',db=-13.6,pan=.26,hall=.47)
S.add('march',db=-7.6,pan=-.12,hall=.27)
S.add('kettle',db=-6,pan=.17,hall=.34)
S.add('punch',db=-4.8,pan=-.21,hall=.31)
S.add('stab',db=-7.5,pan=.25,hall=.32)
S.add('kick',db=-.6)
S.add('break',db=-4.8)
S.add('rumble',db=-6,pan=.17,hall=.3)
S.add('drive',db=-2.3,duck=2.9)
S.add('Steel','dust',db=-8.1,hall=.21,duck=4)
S.add('Feather','ice',db=-8,pan=.24,hall=.41,echo=.19,duck=3.5)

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
A = 'Dm Bb F A Dm Gm Bb A'
B = 'Bb C Dm F Gm C Dm A'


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
        if i%4==0:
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
            S.hits('kettle',b,[0,8] if i%2 else [0,8/3,8,12],103)
            S.pulse('low',b,c,'0.20.30.20.1',105,36)
            S.pulse('bows',b,c,'.202302.3230' if i%2 else '023023023234',98,55,gate=.76)
            if kind in ('steel','flight'):
                for j in (0,8/3,8,12):
                    S.note('punch',b,j,2.1,c.root(38),109)
                    if j in (0,8):
                        S.note('stab',b,j,2.2,c.voice(55),105)
        else:
            S.low('drive',b,c,[(0,3.8),(4,2),(6,2,7),(8,3.8),(12,2,12),(14,2,7)],111)
            S.drums(b,'X..xX...X..xX..+' if i%2 else 'X...X...X.x.X..x',[4,12],'oXoXoXoX',115,kind='break')
            S.hits('wash',b,[2,6,10,14],101)
            S.hits('march',b,'....X..g...gX..g',110)
            S.hits('kettle',b,[0,6,8,14],109)
            S.pulse('low',b,c,'0..20.230..20..2',101,36,length=1.74)
            S.pulse('Feather',b,c,'2302453234352435',94,48)
        if open_sky:
            S.note('Steel',b,0,16,c.voice(55),109,1)
            S.pulse('middle',b,c,'03.20.324.32' if triplet else '0.32.231',103,48)
        if i%4==3:
            S.fill(b,8 if i==7 else 12,kind='break',roll='Sk0s12.3' if i==7 else '0.12')
            if i==7:
                S.hits('timpani',b,[8,10,12,14],109)
    for name,lvl,octave in parts:
        S.line(name,a,tune,lvl,octave=octave,size=12)


wings('Dive','steel',A,WINGS,('Hawk',110,-1),('Eagle',105,0))
wings('Crosswind','sprint',A,HEAT,('Tail',110,0),('Gale',102,-1))
wings('Second pass','steel',A,WINGS,('Alto',103,-1),('Tail',110,0))
wings('Iron Wings','sky',B,SOAR,('Gale',107,0),('Hawk',108,-1))
wings('The sun at our back','flight',B,SOAR,('Eagle',110,0),('Tail',104,0))
wings('Through the clouds','sprint',A,FLIGHT,('Light',110,0),('Gale',103,-1))
wings('Eye of the storm','storm',A,HEAT,('Hawk',108,-1))
wings('Escape velocity','flight',A,FLIGHT,('Tail',109,0),('Light',103,-1))
wings('Glory','sky',B,SOAR,('Tail',110,0),('Gale',105,-1))
wings('One last climb','flight',B,SOAR,('Eagle',108,0),('Hawk',109,-1),('Tail',97,0))
wings('Airborne','sprint',A,WINGS,('Eagle',109,0),('Gale',105,-1))
S.mix={'Melody':1.68}
