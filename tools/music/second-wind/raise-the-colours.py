"""Victory. Trumpets over rolling snares, then a quickstep back to the hill."""
from score import Score

S = Score('Raise the Colours', 132, 'D major', 1002, 0, room=1.99, game=-17.5, mix=-13.6, delay=.5)
S.add('Gold','brass',db=-3.9,pan=-.08,hall=.43,echo=.055,group='Melody')
S.add('Hero','horn',db=-2.9,pan=.15,hall=.41,group='Melody')
S.add('Sky','strings',db=-3.5,pan=-.16,hall=.42,group='Melody')
S.add('Light','flute',db=-5,pan=.16,hall=.44,group='Melody')
S.add('punch',db=-6,pan=.18,hall=.3)
S.add('stab',db=-8,pan=.25,hall=.34)
S.add('march',db=-7.6,pan=-.18,hall=.32)
S.add('drum',db=-6.1,pan=.11,hall=.27)
S.add('timpani',db=-4,pan=-.15,hall=.45)
S.add('chime',db=-11,pan=.18,hall=.48)
S.add('round',db=-3,duck=2)
S.add('harp',db=-6.1,pan=.2,hall=.36)
S.add('piano',db=-5,pan=-.18,hall=.36)

FLAG = """
D5:3 A4:1 D5:3 F#5:1 A5:6 F#5 | G5:3 F#5:1 E5 D5 B4:4 D5:4 |
F#5:4 D5:4 A4:3 B4:1 D5 F#5 | E5:10 - E5:1 F#5:1 G5 |
A5:4 D5:3 E5:1 F#5:4 A5:4 | B5:6 A5 G5:4 F#5 E5 |
D5:4 E5:3 F#5:1 G5:3 F#5:1 E5 C#5 | D5:10 -:6
"""
ROAD = """
B4:3 A4:1 G4:2 B4 D5:4 G5:4 | F#5:4 A4:4 D5:3 E5:1 F#5 A5 |
B5:4 A5 G5 F#5 E5 D5 B4 | E5:6 D5 C#5:4 - E5 |
F#5:3 G5:1 A5 F#5 D5 A4 D5 F#5 | G5:4 E5 C#5 A4:4 C#5 E5 |
G5:4 B5:3 A5:1 G5 F#5 E5 D5 | C#5:4 A4:4 E5:6 -
"""
HILL = """
D5:4 A5:4 B5:4 F#5 G5:1 A5:1 | B5:6 A5 F#5:3 E5:1 D5:4 |
D5:4 F#5:4 A5 B5:1 A5:1 G5 F#5 | E5:9 D5:1 C#5 E5 A5 |
G5:4 D5:4 B4:3 A4:1 G4 B4 | A4:4 D5:3 E5:1 F#5:4 D5:4 |
E5:4 C#5:4 A4:3 E5:1 G5 E5 | D5:10 -:6
"""
A = 'D G D A D G A D'
B = 'G D Bm A D A G A'
C = 'D G D A G D A D'


def flags(label, kind, harmony, line, *parts):
    a = S.cursor
    for b,i,c in S.block(label,harmony):
        parade = kind in ('cheers','march')
        if not i or (i==7 and harmony!=B):
            S.hits('boom',b,[0],119 if not i else 106)
            S.hits('crash',b,[0],107)
            S.note('chime',b,0,9,c.root(81),87)
        if i%2==0:
            S.hits('timpani',b,[0,3,6,8] if i==0 else [0,8],104)
        S.hits('drum',b,[0,6,8,14] if i!=7 else [0,6,8],101)
        S.hits('march',b,'X.g.x..gX.g.x.g+' if i%2==0 else 'x.g.Xgggx..gX..g',95 if parade else 81)
        S.low('round',b,c,[(0,5.6),(6,2,7),(8,6),(14,2,12)],104)
        S.strum('piano',b,0,11,c.degrees(45)[:4],97,spread=.14)
        if parade or kind=='gold':
            S.pulse('low',b,c,'0.230.23',102,36)
            for t in (0,6,8) if i%2 else (0,3,8):
                S.note('punch',b,t,2.1,c.root(38),105)
                S.note('stab',b,t,2.2,c.voice(58),101)
            if kind=='cheers':
                S.note('viola',b,0,16,c.voice(56),101,1)
                S.hits('tamb',b,'o+oXo+oX',98)
        if kind!='gold':
            S.pulse('harp',b,c,'02345432' if i%2 else '0.232454',101,49,length=3.4)
            S.pulse('bows',b,c,'.202.232',95,55)
        if i==7 or i==3:
            S.hits('kettle',b,[12,14,15],105)
            S.hits('roll',b,[9],97)
            S.hits('march',b,[12,13,14,15],106)
    for part,vel,octave in parts:
        S.line(part,a,line,vel,octave=octave,gate=.943)


flags('Raise the Colours','gold',A,FLAG,('Gold',109,0),('Hero',106,-1))
flags('Through the gates','walk',B,ROAD,('Sky',105,0),('Light',98,0))
flags('A fine day','march',C,HILL,('Hero',110,-1),('Sky',106,0))
flags('Flowers in the road','walk',B,ROAD,('Hero',107,-1),('Light',103,0))
flags('Home again','cheers',C,HILL,('Gold',107,0),('Sky',104,0))
flags('For the village','cheers',A,FLAG,('Hero',110,-1),('Gold',106,0),('Sky',102,0))
# The opening fanfare and final salutation share a lower harmony.
# On the way home trade the trumpet and snare for a little flute duet.
HOME = """
F#4:6 A4:2 D4:8 | B3:6 G3:2 D4:6 E4 |
F#4:7 E4:1 D4:4 A3:4 | C#4:8 A3:8 |
F#3:6 A3:2 D4:4 F#4:4 | G4:6 F#4:2 E4:4 D4:4 |
C#4:4 A3:4 E4:4 A4:4 | F#4:4 D4:8 -:4
"""
for first in (0,40):
    S.answers('Hero',first,HOME,110)
S.rest('stab',2,2)
S.rest('punch',4,2)
S.rest('low',4,2)
S.rest('Light',8,2)
S.rest('Sky',10,3)
S.rest('Light',13,2)
S.rest('bows',8,3)
S.rest('drum',8,2)
S.rest('timpani',10,4)
S.rest('Sky',16,2)
S.rest('Hero',18,2)
S.rest('punch',18,2)
S.rest('stab',20,2)
S.rest('low',20,3)
for part in ('march','timpani','drum','round','bows'):
    S.rest(part,24,4)
S.rest('Hero',24,2)
S.rest('Light',26,2)
S.rest('Hero',28,2)
S.add('Lark','whistle',db=-5.8,pan=-.12,hall=.48,group='Melody')
S.line('Lark',24,"""
-:6 G5 A5:3 G5:1 D5 B4 | A4:6 D5:2 F#5:6 - |
D5:3 B4:1 F#4:4 B4:6 D5 | C#5:7 B4:1 A4:4 -:4
""",95)
S.rest('Gold',32,3)
S.rest('Sky',35,2)
S.rest('punch',32,2)
S.rest('stab',34,2)
S.rest('Gold',37)
S.rest('Sky',40,3)
S.rest('Gold',43)
S.rest('bows',44,2)
S.rest('Hero',44)
for part in ('march','tamb','low','punch','stab','bows','drum','round','kettle','roll','harp'):
    S.rest(part,47,start=6)
S.pocket(('Sky','Hero'),-13)
S.pocket(('Gold','stab','punch'),-5)
S.pocket(('drum','tamb'),8)
S.shape(0,-1.55,-.3,-1.75,.4,1.15)
S.shape(.3,-.6,.15,-1.1,.1,.4,group='Drums')
S.mix={'Melody':1.76,'Harmony':-.3,'Room':-.15}
