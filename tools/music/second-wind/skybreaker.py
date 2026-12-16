"""Final boss. The call from Over the Hill, recast in B minor. D major answers it."""
from score import Score

S = Score('Skybreaker', 180, 'B minor to D major', 2303, 0, room=1.73, game=-15.7, mix=-11.9)
S.add('Stone','metal_rhythm',db=-3.3,pan=-.08,duck=1.3,hall=.14)
S.add('Star','metal_lead',db=-3.8,pan=.1,hall=.23,echo=.155,group='Melody')
S.add('Heart','horn',db=-2.9,pan=.16,hall=.43,group='Melody')
S.add('Flag','strings',db=-3.8,pan=-.15,hall=.38,group='Melody')
S.add('Beacon','brass',db=-4.5,pan=.07,hall=.37,group='Melody')
S.add('Flash','piano',db=-4.3,pan=-.18,hall=.28,echo=.17,group='Melody')
S.add('Trail','glide',db=-4.9,pan=-.11,hall=.35,echo=.19,group='Melody')
S.add('Starlight','wire',db=-8.8,pan=.25,hall=.32,echo=.18,duck=3.3)
S.add('Wall','aura',db=-8,pan=.08,hall=.27,duck=3.4)
S.add('punch',db=-6,pan=.2,hall=.32)
S.add('kit','drums',db=-1.85,hall=.16)
S.add('kick',db=-2.2)
S.add('break',db=-5.7)
S.add('march',db=-8.8,pan=.17)
S.add('timpani',db=-6.1,pan=-.18,hall=.41)
S.add('bass',db=-1.8,duck=2.6)
S.add('growl',db=-4,duck=3.7)
S.add('Reed','flute',db=-4,pan=-.17,hall=.49,echo=.22,group='Melody')

SUMMIT = """
D4:4 A4:4 B4:4 F#4 G4:1 A4:1 | B4:6 A4 F#4:3 E4:1 D4:4 |
D4:4 F#4:4 A4 B4:1 A4:1 G4 F#4 | E4:7 F#4:1 E4:4 -:4 |
B4:3 A4:1 F#4:4 D4 E4 F#4 A4 | G4:6 F#4 G4:3 A4:1 B4 D5 |
C#5:6 B4 A4:3 B4:1 C#5 E5 | D5:4 C#5:3 B4:1 A#4:4 -:4
"""
STORM = """
B3:3 F#4:1 B4:4 F#4:3 E4:1 D4 B3 | G3:4 D4 G4 B4:5 A4:1 G4 |
F#4 E4:1 D4:1 F#4 A4 D5:4 A4 F#4 | E4:6 A4 F#4:4 E4 D4 |
B3:3 D4:1 F#4:4 A4:3 F#4:1 D4 B3 | D4:3 E4:1 G4 B4 D5:4 B4 G4 |
A4:3 B4:1 C#5 E5 C#5 B4 A4 E4 | F#4:4 A#4:3 B4:1 C#5:6 -
"""
DAWN = """
D5:7 A4:1 B4:3 A4:1 F#4:4 | E4:4 A4:3 B4:1 C#5:6 A4 |
B4:4 D5:4 F#4:3 A4:1 B4 D5 | E5:7 D5:1 B4:4 -:4 |
D5:4 A4:3 D5:1 E5:4 D5 A4 | C#5:3 A4:1 F#4:4 C#4 E4 F#4 A4 |
B4:3 G4:1 D4:3 G4:1 B4 D5 B4 G4 | A4:4 E5:3 D5:1 C#5:4 -:4
"""
RUN = """
B3 D4:1 F#4:1 B4:1 C#5:1 D5 F#4 B4 D5 F#5 | G5:3 F#5:1 D5 B4 G4 D4:1 G4:1 B4 D5 |
A4:1 D5:1 F#5:1 A5:1 D6 A5 F#5:1 E5:1 D5 A4 F#4 | E4 A4 C#5 E5 C#5:3 A4:1 E4:4 |
F#4 B4 D5:1 F#5:1 B5 A5:3 F#5:1 D5:1 C#5:1 B4 | G4 B4 D5 G5 B5:3 A5:1 G5 D5 |
E5:1 F#5:1 E5:1 C#5:1 A4:1 C#5:1 E5:1 F#5:1 A5:1 F#5:1 E5 C#5 A4 | A#4:3 C#5:1 F#5:4 A#5:4 -:4
"""
COUNTER = """
F#4 A4 D5:3 A4:1 F#4 A4 D5 F#5 | E5:6 C#5 A4:3 B4:1 C#5 E5 |
F#5:6 D5 B4 D5 F#5:4 | G5:6 F#5 D5:3 B4:1 G4 D4 |
F#4:3 A4:1 D5 F#5 A5:3 F#5:1 D5 F#5 | E5:3 C#5:1 A4 C#5 E5:4 F#5 E5 |
D5:4 B4:3 A4:1 G4 B4 D5 G5 | E5:4 A5:3 F#5:1 E5:4 -:4
"""
A = 'Bm G D A Bm G A F#'
B = 'D A Bm G D A G A'
SWORD = [(0,2,0),(2,1,1),(3,1,1),(4,2,1),(6,2,0),(8,2,0),(10,1,1),(11,1,1),(12,2,1),(14,2,0)]
VAMP = [(0,2,1),(2,2,1),(4,2,0),(7,1,1),(8,2,1),(10,2,1),(12,2,0),(14,2,1)]
SKY = [(0,6,0),(6,2,1),(8,4,0),(12,2,0),(14,2,1)]
HIT = [(0,4,0),(6,2,0),(8,4,0),(12,2,1),(14,1,1),(15,1,1)]


def leap(label, kind, harmony, tune, *parts):
    a = S.cursor
    for b,i,c in S.block(label,harmony):
        light = kind in ('dawn','summit')
        heavy = kind in ('hit','steel')
        if not i:
            S.hits('boom',b,[0],119)
            S.hits('crash',b,[0],110)
            if a and (light or heavy):
                S.hits('sweep',b-1,[0],107,75,length=16.95)
        if i%2==0 or light:
            S.hits('timpani',b,[0,6,8] if i%4==0 else [0],111)
        if kind=='quiet':
            S.note('felt',b,0,16,c.bass(30),102)
            S.note('Wall',b,0,16,c.voice(53),112,1)
            S.strum('Flash',b,0,14,c.degrees(48)[:4],101,spread=.32)
            S.pulse('harp',b,c,'02345432',96,48)
            if i>=4:
                S.hits('march',b,'X+oxXo+xXgxgXgxg',49+8*i)
                S.hits('kick',b,[0,4,8,12],107,30)
                S.pulse('low',b,c,'0.20.232',95,36)
            continue
        pattern = SKY if light else HIT if kind=='hit' else VAMP if kind=='wind' else SWORD
        S.rhythm('Stone',b,c,pattern,113 if kind!='wind' else 104)
        if kind in ('steel','hit','summit'):
            for t,ln,mute in pattern:
                if not mute:
                    S.note('punch',b,t,2.1,c.root(37),110)
            S.low('growl',b,c,[(0,5.8),(6,2),(8,3.8),(12,4,7)],111)
        if light or kind=='wind':
            S.note('Wall',b,0,16,c.voice(56),112,1)
            S.pulse('Starlight',b,c,'0.23024.30.24325',99,48)
        else:
            S.pulse('low',b,c,'0.2.0.320.2.0.32',103,36,length=1.8)
        line = [0,0,0,7,12,0,0,7] if i%2==0 else [0,7,0,12,0,7,12,7]
        S.low('bass',b,c,[(2*j,2,v) for j,v in enumerate(line)],111)
        half = kind in ('hit','dawn')
        kicks = ('X..x..x...xxx...' if half else
                 'X.x...x.X.xx..x.' if kind=='wind' else
                 'Xxx.X.xxXxx.X.x.' if i%2 else 'X.x.Xx.xX.xxXx.x')
        S.kit(b,'kick',kicks,113)
        S.kit(b,'snare',[8] if half else [4,12],117)
        S.kit(b,'ride' if light or kind=='solo' else 'chh','XoX+XoX+',105)
        S.hits('break',b,[8] if half else [4,12],111)
        S.hits('kick',b,[0,6,8,11] if heavy else [0,4,8,12],107,30)
        if i%4==0:
            S.kit(b,'crash' if light else 'china',[0],118)
        if i%4==3:
            S.kit(b,'crash',[8],108)
            for j,dr in enumerate(('snare','snare','tom_hi','snare','tom_mid','tom_low','tom_floor')):
                S.kit(b,dr,[9+j],101+j*3)
            if i==7:
                S.hits('march',b,'........XgxgXgxg',110)
    for name,lvl,octave in parts:
        S.line(name,a,tune,lvl,octave=octave,gate=.93 if name=='Star' else .975)


leap('Skybreaker','steel',A,SUMMIT,('Heart',111,0),('Flag',107,1),('Star',106,0))
leap('Running on air','wind',A,STORM,('Flash',108,1),('Star',107,0))
leap('Eclipse','hit',A,SUMMIT,('Beacon',109,0),('Trail',103,1))
leap('The last sunrise','dawn',B,DAWN,('Star',111,0),('Flag',104,1))
leap('Lifting the veil','summit',B,DAWN,('Heart',111,0),('Flag',107,1))
leap('The edge','solo',A,RUN,('Flash',109,0),('Trail',107,0))
leap('Far from home','quiet',B,DAWN,('Reed',104,1))
leap('Black horizon','hit',A,STORM,('Heart',107,0),('Flag',104,1))
leap('Freefall','solo',A,RUN,('Trail',105,0),('Flag',110,0))
leap('Charge','steel',A,SUMMIT,('Star',111,0),('Beacon',109,0))
leap('Daylight','dawn',B,DAWN,('Heart',107,0),('Flag',108,1))
leap('To the summit','summit',B,DAWN,('Star',111,0),('Beacon',107,0),('Flag',104,1))
S.line('Flash',S.cursor-8,COUNTER,98)
leap('Last stand','hit',A,SUMMIT,('Heart',111,0),('Star',110,0),('Flag',104,1))
S.mix={'Melody':1.68,'Guitars':.6}
