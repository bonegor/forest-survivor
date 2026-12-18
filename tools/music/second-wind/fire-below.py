"""Inferno. A dancer's 3+3+2 stomp gives way to a straight racing chorus."""
from score import Score

S = Score('Fire Below', 174, 'F Phrygian dominant', 964, 24, game=-16, room=1.38)
S.add('Spur', 'zither', db=-2.7, pan=.12, hall=.28, echo=.14, group='Melody')
S.add('Sparks', 'piano', db=-3.9, pan=-.18, hall=.32, group='Melody')
S.add('Dervish', 'fiddle', db=-4.15, pan=.11, hall=.31, echo=.085, group='Melody')
S.add('Coal', 'cello', db=-3.5, pan=-.15, group='Melody')
S.add('Steam','flute', db=-3.35, pan=.09, hall=.39, echo=.118, group='Melody')
S.add('Strings','bend',db=-6.93,pan=-.33,hall=.26,echo=.061)
S.add('Torch','wire',db=-10.3,pan=.37,hall=.24,echo=.126,duck=2)
S.add('ka',db=-12,pan=.16)
S.add('tek',db=-9,pan=-.24,hall=.34)
S.add('clap',db=-10.83,pan=.17,hall=.38)
S.add('round','bass',db=-1.49,duck=1.77)
S.add('kick',db=-2.1)
S.add('Frame','frame',db=-7.55,pan=.24,hall=.22)
S.add('doum',db=-7.37,pan=-.14,hall=.27)
S.add('kit','drums',db=-4.92,hall=.18)
S.add('snap',db=-6.91)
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
        if i!=7 and not bare:
            S.hits('shaker',b,'X+o+x+o+X+o+x+o+' if i%2 else 'X+x+Xox+',87)
        if i%4 != 3 and not bare:
            S.hits('Frame',b,'X..+.gX..x..X.o.' if i%2 else 'X..+..X..o..X...',101)
        if not bare or i>3:
            S.hits('doum',b,[0,6,12] if i%2 else [0,6,9,12],101)
        if race:
            S.kit(b, 'kick', [0,4,8,12] if i!=7 else [0,4], 110)
            S.kit(b, 'snare', [4,12] if i!=7 else [4], 114)
            S.kit(b, 'ride', 'XoX+XoX+' if i!=7 else 'XoX+....', 91)
            if i==7 and b!=47:
                for j, drum in enumerate(('snare','kick','tom_hi','snare','tom_mid','tom_floor')):
                    S.kit(b,drum,[10+j],(106,99,113,91,104,116)[j])
        if kind in ('answer','duel','solo','stomp'):
            for t in (0,6,12) if not bare else (0,3,6,10,12):
                strings = c.voice(54)
                if (b+t//3)%2:
                    strings = strings[::-1]
                S.strum('Strings',b,t,2.31,strings,99 if t%6==0 else 82,
                        spread=.12 if t else .195,gate=.83)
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
# The lower dancer holds the F as it turns from major third to flat
# second. At the repeat the cello plays this in the foreground.
STOMP = """
F3!:5 C4:1 A3:4 Gb3 F3:4 | Gb3:6 Bb3:4 Db4 Gb4:4 |
F4:6 Db4:2 Bb3:4 F3:4 | A3:7 Gb3:1 F3:6 - |
Bb2:6 F3:4 Db3 Bb2:4 | Ab2:5 Eb3:1 Ab3:6 C4:4 |
Db4:3 C4:1 Bb3:4 Gb3:4 Bb3:4 | A3:6 F3:6 -:4
"""
S.answers('Coal',0,STOMP,106)
S.rest('Strings',0,2)
S.rest('Spur',3,1)
S.rest('middle',4,3)
S.rest('Sparks',8,3)
S.rest('Dervish',11,2)
S.rest('aura',12,4)
S.rest('Sparks',13,2)
S.rest('round',15,start=9)
S.rest('Dervish',16,2)
S.rest('Sparks',18,2)
S.rest('Dervish',20,2)
S.rest('Strings',20,3)
S.rest('Spur',24,2)
S.rest('Torch',26,3)
S.rest('Steam',28,2)
S.rest('low',30,2)
S.answers('Sparks',32,"""
Db4:6 Ab4:6 F4:4 | C4:6 Eb4:6 Ab4:4 |
Db5:5 C5:1 Bb4:6 Db5:4 | A4:6 F4:8 - |
Gb4:6 Bb4:6 Db5:4 | C5:6 Eb5:6 C5:4 |
Bb4:4 F4:2 Gb4:6 Db4:4 | C4:4 F4 A4:6 -:4
""",99,gate=1.09)
S.rest('Torch',32,4)
S.rest('shaker',36,4)
S.rest('low',38,2)
S.rest('Spur',40,2)
S.rest('Sparks',42,2)
S.rest('Strings',42,4)
S.rest('Spur',44,2)
S.rest('Torch',44,4)
for part in ('ka','tek','shaker','clap','drum','round','snap','low','kick','wash','hat'):
    S.rest(part,47,start=8)
    S.rest(part,48,2)
S.rest('harp',48,2)
S.rest('Strings',48,3)
S.rest('Spur',48,3)
S.rest('Coal',51,3)
S.rest('Sparks',64,2)
S.rest('Dervish',66,2)
S.rest('Torch',68,3)
S.rest('Dervish',56,2)
S.rest('Spur',58,3)
S.rest('Dervish',61,2)
S.rest('harp',60,3)
S.answers('Coal',72,STOMP,112)
S.rest('Sparks',72,2)
S.rest('middle',72,3)
S.rest('Strings',74,4)
S.rest('Dervish',80,3)
S.rest('Steam',83,2)
S.rest('low',85,2)
S.rest('Torch',88,4)
S.rest('Sparks',88,4)
S.rest('Spur',92,2)
S.rest('Steam',94,2)
S.pocket(('clap','ka'),10)
S.pocket(('tek','Strings'),-5)
# Leave a hole for the hand drum on the way into the held flute
# notes. The second player carries the high run over a lower ostinato.
S.rest('drum',3,start=8)
S.rest('snap',3,start=8)
S.rest('clap',3,start=8)
S.rest('kick',3,start=8)
S.rest('Strings',3,start=8)
S.rest('Frame',9)
S.rest('Spur',15,start=9)
S.rest('Steam',30,start=12)
S.rest('Sparks',69,2)
S.rest('Spur',89)
S.rest('Torch',92,2)
S.rest('doum',47,start=8)
S.rest('clap',95,start=8)
S.rest('kit',95,start=10)
S.answers('Steam',24,"""
F5!:7 C5:1 Db5:4 Ab5:3 -:1 | G5:5 Ab5:1 Eb5:4 C5:4 - |
Db5:3 F5:1 Bb5:6 -:3 F5:3 | A5:6 Gb5 F5:4 -:4
""",105,gate=.982)
S.answers('Steam',88,"""
Ab5:6 F5:2 Db5:6 - | C5:5 Eb5:1 Ab5:6 -:4 |
F5:6 Db5:1 Bb4:1 F5:5 Db5:1 C5 | A4:4 C5:4 F5:4 -:4
""",103,gate=.986)
S.line('Coal',32, """
F3:6 Ab3:2 Db4:5 -:3 | C4:4 Eb4:2 C4:2 Ab3:4 Eb3:4 |
F3:4 Bb3:4 Db4:3 C4:1 Bb3:4 | A3:4 C4:3 Gb3:1 F3:5 -:3
""",102)
S.phrase('Dervish','Coal',stress=(-2,1,3,-4),lag=-9)
S.phrase('Steam',stress=(4,-2,2,-3),lag=-7)
S.phrase('Spur',lag=2,connected=.94)
S.pocket(('Frame',),-7,6,grid=1)
S.pocket(('doum','round'),3,3,grid=1)
S.shape(-.5,-1.3,-.25,.25,.58,.2,-3.3,-.9,.45,-1.35,.27,1.15)
S.shape(-.2,-.55,-.25,.25,.1,.25,-2.5,-.4,.15,-.7,.1,.3,group='Drums')
S.shape(-0.1, 1.55, 1.82, 0.55, 0.42, 1.23, -0.5, 0.35, 1.4, 0.15, 1.15, 1.5, group='Melody')
S.mix={'Melody':2.2,'Bass':-1.6,'Harmony':-.7,'Drums':-.38,'Room':-.4}
