"""Results. A four-note sigh, answered by a fragment of the call from the hill."""
from score import Score

S = Score('The Long Road', 86, 'B minor', 581, 8, room=2.24, mix=-15.8, game=-19.2, delay=1)
S.add('Hope','piano',db=-1,pan=.03,hall=.4,echo=.095,group='Melody')
S.add('Woodsmoke','cello',db=-3.3,pan=.15,hall=.44,group='Melody')
S.add('Cloud','flute',db=-4.5,pan=-.12,hall=.52,echo=.21,group='Melody')
S.add('Edge','strings',db=-5,pan=-.13,hall=.48,group='Melody')
S.add('Dusk','piano',db=-4.8,pan=-.11,hall=.37)
S.add('Horizon','aura',db=-7.6,pan=.04,hall=.38)
S.add('harp',db=-6,pan=.32,hall=.47,echo=.12)
S.add('chime',db=-12.6,pan=.18,hall=.5)
S.add('viola',db=-8.2,pan=-.24,hall=.47)
S.add('felt',db=-4.2,duck=0)
S.add('drum',db=-11,hall=.42)
S.add('shaker',db=-19,pan=-.28)

LEAVES = """
F#5:6 E5 D5:5 B4:1 A4 | B4:7 F#4:1 G4:4 -:2 B4 |
A4:4 D5:3 F#5:1 A5:5 G5:1 F#5 | E5:10 - F#5 E5 |
D5:6 F#4 B4:3 C#5:1 D5:4 | E5:4 B4:4 G4:5 A4:1 B4 |
F#4:4 A4:3 D5:1 F#5:4 E5 D5 | C#5:7 A4:1 E5:6 -
"""
CARRY = """
D5:4 A5:4 B5:4 F#5 G5:1 A5:1 | E5:7 D5:1 C#5:6 - |
B4:4 F#5:4 D5:3 E5:1 F#5 A5 | G5:8 - D5 B4 A4 |
B4:4 E5:4 G5:4 A5:3 B5:1 | A5:5 F#5:1 D5:2 B4:6 A4 |
G4:6 A4 B4:3 E5:1 D5:4 | C#5:6 E5 D5:6 -
"""
LANE = """
D5:6 B4 F#4:4 A4 B4 | E5:4 D5:4 B4:6 G4 |
F#4:6 A4 D5:4 F#5:4 | E5:9 D5:1 C#5 A4:4 |
D5:6 A4 B4:3 F#4:1 G4 A4 | B4:4 G4:4 E4:4 F#4 G4 |
A4:3 D5:1 F#5:4 E5:4 D5:4 | C#5:8 -:8
"""
A = 'Bm7 Gmaj7 Dadd9 A Bm Em7 D/F# Aadd9'
B = 'Gmaj7 A Bm7 G Em7 Bm7 Gmaj7 A'


def walk(name, harmony, line, level, *parts):
    a = S.cursor
    for b,i,c in S.block(name,harmony):
        notes = c.degrees(42)
        quiet = level==0
        S.note('Dusk',b,0,9,c.bass(33),77+level*5,.993,hum=7)
        if i!=7 or level:
            for j,idx in enumerate((2,3,4,3,2) if i%2 else (2,4,3,5,4)):
                if not quiet or j<3:
                    S.note('Dusk',b,j*2+2,4,notes[idx],65+5*level-3*j,.96,hum=9)
        S.note('Horizon',b,0,16,c.voice(53),68+level*10,.99,hum=7)
        if level:
            S.note('felt',b,0,15.7,c.bass(31),84+level*7)
            S.pulse('harp',b,c,'.20.32.4' if i%2 else '0.24.32.',72+level*6,48,length=3.7)
            if level>=2:
                S.hits('drum',b,[0,10] if i%2 else [0,6,8],81)
                S.hits('shaker',b,'X+o+X+o+',79)
                S.note('viola',b,0,16,c.voice(54),89,.998)
            if i%4==0:
                S.note('chime',b,0,6,c.root(81),72)
        elif i%2==0:
            S.strum('harp',b,10,5.8,c.voice(60),66,spread=.61)
    for part,vel,octave in parts:
        S.line(part,a,line,vel,octave=octave,hum=8,gate=.994)


walk('A mile to go',A,LEAVES,0,('Hope',89,0))
walk('Embers',A,LANE,1,('Woodsmoke',93,-1),('Hope',82,0))
walk('A familiar call',B,CARRY,2,('Cloud',92,0),('Hope',91,-1))
walk('Over the stile',A,LEAVES,2,('Edge',95,0),('Woodsmoke',92,-1))
walk('Light in the window',A,LANE,0,('Hope',86,0))
S.mix={'Melody':1.32}
