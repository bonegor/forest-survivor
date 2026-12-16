"""Inferno. A dancer's 3+3+2 stomp gives way to a straight racing chorus."""
from score import Score

S = Score('Fire Below', 174, 'F Phrygian dominant', 964, 24, game=-16, room=1.38)
S.add('Spur', 'zither', db=-2.7, pan=.12, hall=.28, echo=.14, group='Melody')
S.add('Sparks', 'piano', db=-3.9, pan=-.18, hall=.32, group='Melody')
S.add('Dervish', 'fiddle', db=-3.8, pan=.06, hall=.35, echo=.13, group='Melody')
S.add('Coal', 'cello', db=-3.5, pan=-.15, group='Melody')
S.add('Steam','sail', db=-4.8, pan=.09, hall=.35, echo=.21, group='Melody')
S.add('Strings','zither',db=-6,pan=-.3,hall=.3,echo=.1)
S.add('Torch','wire',db=-9,pan=.32,hall=.3,echo=.16,duck=2)
S.add('ka',db=-12,pan=.16)
S.add('tek',db=-9,pan=-.24,hall=.34)
S.add('clap',db=-8,pan=.17,hall=.38)
S.add('round',db=-1.9,duck=3.9)
S.add('snap',db=-5.4)
S.add('floor',db=-6)
S.add('drum',db=-5.9,pan=-.19)
S.add('hat',db=-15)

STEPS = """
F4:3 Gb4:1 A4 C5:3 F5:1 E5:1 Db5:1 C5:4 | Db5:3 C5:1 Bb4 Gb4 A4:1 Bb4:1 Gb4 F4:4 |
F4 Gb4:1 A4:1 Bb4:3 A4:1 F4 F4:1 A4:1 C5 Db5 | C5:5 A4:1 Gb4:2 F4:5 -:3 |
Db5:3 C5:1 Bb4 C5 Db5:1 Eb5:1 F5:4 Db5 | C5 Bb4 Ab4:3 Bb4:1 C5:3 Eb5:1 Ab5:4 |
Gb5:3 F5:1 Eb5 Db5 Bb4:1 C5:1 Db5:1 Bb4:1 Gb4:4 | A4:3 C5:1 A4 Gb4:1 F4:1 F4:6 -
"""
CINDER = """
A4:6 F4:2 Gb4:3 F4:1 Eb4 C4 | Db4:4 Gb4:2 Bb4:2 Db5:5 C5:1 Bb4 |
Db5:4 F5:6 C5:2 Bb4 Ab4 | A4:6 -:2 C5 A4 Gb4 F4 |
Db4:3 F4:1 Bb4:4 Bb4:3 Db5:1 F5:4 | Eb5:8 C5:3 Ab4:1 Bb4 C5 |
Db5:3 C5:1 Bb4:3 Ab4:1 Gb4:4 Bb4 Gb4 | F4:4 A4:4 C5:4 -:4
"""
RUSH = """
F5:6 Db5 C5:3 Db5:1 F5 Ab5 | G5:5 Ab5:1 Eb5:4 C5:2 Bb4 C5 |
Db5:3 F5:1 Bb5:6 Ab5 F5 Db5 | C5:5 A4:1 C5 F5:4 -:4 |
Bb5:5 F5:1 Gb5:2 Db5:3 F5:1 Gb5:4 | Ab5:3 Eb5:1 C5:4 Bb4 Eb5 Ab5 C6 |
Db6:6 C6 Bb5:3 Ab5:1 Gb5 F5 | A5:3 Gb5:1 F5:8 -:4
"""
FAN = """
F4:1 A4:1 C5:1 F5:1 A5 F5 A5:1 Gb5:1 F5 C5 A4 | Bb4:3 Db5:1 Gb5 Db5 Gb5 Bb5 Gb5 Db5 |
F5:1 Eb5:1 Db5 C5:1 Bb4:1 A4:1 Bb4:1 Db5 F5 Db5 Bb4 | A4 C5:1 F5:1 A5:4 - C5:1 Bb4:1 A4 F4 |
Db4:1 F4:1 Bb4:1 Db5:1 F5:1 Gb5:1 F5:1 Eb5:1 Db5:1 C5:1 Bb4 F4 Bb4 | C5 Eb5 Ab5:3 Bb5:1 C6:4 Bb5 Ab5 |
Bb5:3 Ab5:1 Gb5:1 F5:1 Eb5:1 Db5:1 Bb4:1 Db5:1 Gb5 F5 Db5 | C5:3 A4:1 F4:4 -:2 A4 C5 F5
"""
A = 'F Gb Bbm F Bbm Ab Gb F'
B = 'Db Ab Bbm F Gb Ab Gb F'


def dance(label, kind, harmony, line, *parts):
    a = S.cursor
    for b,i,c in S.block(label, harmony):
        race = kind in ('race','solo','wide')
        bare = kind == 'duel'
        if not i:
            S.hits('boom',b,[0],101)
            if not bare:
                S.hits('crash',b,[0],111)
            if a and race:
                S.hits('sweep',b-1,[0],94,78,length=16.5)
        if i%2==0:
            S.hits('tek',b,[3,7,10,14,15],87)
        else:
            S.hits('ka',b,[1,5,9,13,15],96)
            S.hits('tek',b,[3,7,12,14],101)
        S.hits('drum',b,[0,6,12] if not race else [0,8],104)
        S.hits('clap',b,[4,7,10,12] if bare else [4,12],109)
        S.hits('shaker',b,'X+o+x+o+X+o+x+o+',91)
        if kind in ('answer','duel','solo','stomp'):
            for t in (0,6,12) if not bare else (0,3,6,10,12):
                S.strum('Strings',b,t,2.1,c.voice(54),101 if t%6==0 else 89,spread=.18,gate=.76)
        if bare:
            S.note('felt',b,0,13,c.bass(),95)
            S.pulse('harp',b,c,'0.123..2',95,47)
            if i>=4:
                S.hits('tamb',b,[2,6,10,14],109)
                S.hits('kick',b,[0,6,12],106,32)
            continue
        if race:
            S.drums(b,'X...x...X...x..+' if i%2 else 'X...x...X...x...', [4,12],'oXoXoXoX',115,tone=29)
            S.hits('wash',b,[2,6,10,14],97)
            S.low('round',b,c,[(0,1.5),(2,2),(6,2,12),(8,1.5),(10,2),(14,2,7)],111)
            S.pulse('Torch',b,c,'0.231.23.2345234',95,48)
            S.pulse('low',b,c,'0.232.10',106,36)
            if kind=='wide':
                S.note('viola',b,0,16,c.voice(55),105,.99)
        else:
            S.drums(b,'X..x..x.x...x.x.' if i%2 else 'X.....X.x..x..x.',[4,12],'oXo+oXo+',111,tone=29)
            S.low('round',b,c,[(0,3),(3,2,7),(6,3),(9,2,12),(12,2),(14,2,7)],106)
            S.pulse('middle',b,c,'0..2..3..2..1.2.',103,50,length=1.9)
            if kind=='answer':
                S.strum('harp',b,0,12,c.degrees(49)[:5],98,spread=.57)
                S.note('aura',b,0,15.8,c.voice(57),99)
        if i==7:
            S.fill(b,8,roll='Sg0k1.23' if race else '0s.s21.3')
            S.hits('roll',b,[9],107)
        elif i==3:
            S.hits('floor',b,[14,15],103,42)
    for part,vel,octave in parts:
        S.line(part,a,line,vel,octave=octave,gate=.86 if part=='Spur' else .975)


dance('Red steps','stomp',A,STEPS,('Spur',109,0),('Coal',100,-1))
dance('Partner','answer',A,CINDER,('Dervish',110,0),('Sparks',102,0))
dance('Heel and toe','stomp',A,STEPS,('Sparks',106,0),('Dervish',104,0))
dance('Into the ring','race',B,RUSH,('Steam',106,0),('Spur',110,-1))
dance('Fire Below','wide',B,RUSH,('Dervish',110,0),('Sparks',103,-1))
dance('Double time','solo',A,FAN,('Sparks',111,0),('Spur',102,-1))
dance('The duel','duel',A,CINDER,('Coal',106,-1),('Spur',110,0))
dance('Updraft','answer',A,STEPS,('Dervish',109,0),('Spur',107,0))
dance('A thousand sparks','solo',A,FAN,('Dervish',108,0),('Sparks',105,-1))
dance('The circle closes','stomp',A,CINDER,('Sparks',107,0),('Coal',106,-1))
dance('Fever','race',B,RUSH,('Steam',108,-1),('Dervish',105,0))
dance('The last leap','wide',B,RUSH,('Spur',109,-1),('Steam',106,0),('Sparks',108,0))
S.mix={'Melody':1.48}
