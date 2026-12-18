"""Final boss. The call from Over the Hill, recast in B minor. D major answers it."""
from score import Score

S = Score('Skybreaker', 180, 'B minor to D major', 2303, 0, room=1.73, game=-15.7, mix=-11.9)
S.add('Stone','metal_rhythm',db=-5.3,pan=-.69,duck=1.06,hall=.105)
S.add('Thunder','rock_rhythm',db=-5.8,pan=.69,duck=1.13,hall=.12)
S.add('Star','metal_lead',amp='metal',db=-3.1,pan=.015,hall=.21,echo=.139,group='Melody')
S.add('Heart','horn',db=-5.65,pan=.23,hall=.36,group='Melody')
S.add('Flag','strings',db=-4.85,pan=-.28,hall=.33,group='Melody')
S.add('Beacon','brass',db=-4.5,pan=.07,hall=.37,group='Melody')
S.add('Flash','piano',db=-4.3,pan=-.18,hall=.28,echo=.17,group='Melody')
S.add('Trail','glide',db=-6.1,pan=-.19,hall=.32,echo=.18,group='Melody')
S.add('Starlight','wire',db=-8.8,pan=.25,hall=.32,echo=.18,duck=3.3)
S.add('Wall','aura',db=-8,pan=.08,hall=.27,duck=3.4)
S.add('punch',db=-8.05,pan=.25,hall=.32)
S.add('kit','drums',db=-.8,hall=.19)
S.add('kick',db=-4.2)
S.add('break',db=-8.2)
S.add('march',db=-8.8,pan=.17)
S.add('timpani',db=-6.1,pan=-.18,hall=.41)
S.add('bass',db=-2.3,duck=1.94)
S.add('growl',db=-6,duck=3.7)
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


def guitars(b, i, c, pattern, heavy, light):
    # The left player chugs the low string. The right player answers
    # in fifths and lets the high string ring through the pick strokes.
    root = c.root(40)
    for t, length, mute in pattern:
        if i == 7 and t >= 12 and b not in (31, 71, 95):
            continue
        if mute:
            S.note('Stone', b, t, length, root, 101 if t%2 else 108, .71, 'mute')
        else:
            S.note('Stone', b, t, length, c.guitar(True), 116 if t == 0 else 109, .95, 'sus')
    if b in (8,9,10,40,41,64,65):
        return
    if i == 7:
        stroke = ((0,6),(8,3.8))
    elif light:
        stroke = ((0,7.88),(8,5.46),(14,1.5))
    elif heavy and i%2 == 0:
        stroke = ((0,5.7),(6,2),(8,5.25),(14,1.64))
    elif heavy:
        stroke = ((0,3.7),(4,1.65),(6,4.9),(12,2.9))
    else:
        stroke = ((0,7.41),(8,3.72),(12,3.54))
    for t, length in stroke:
        pitches = [root+7,root+12] if length <= 2 else [root,root+7,root+12]
        for j, pitch in enumerate(pitches):
            S.note('Thunder', b, t+.055+j*.043, length, pitch,
                   (115 if not t else 104)-4*j, .965, 'sus', hum=1.4)


def battery(b, i, kind, light):
    half = kind in ('hit','dawn')
    open_ride = light or kind=='solo'
    turn = i in (3,7)
    if half:
        kicks = (0,3,6,10,11,14) if i%2 else (0,1,6,10,11)
    elif kind == 'wind':
        kicks = (0,2,6,8,10,11,14)
    else:
        kicks = ((0,2,3,6,8,10,11,14), (0,1,4,6,7,10,11,14,15),
                 (0,2,4,5,7,8,10,11,14), (0,1,2,6,8,10,12))[i%4]
    stop = (8 if i == 7 else 12) if turn else 16
    for t in kicks:
        if t < stop:
            S.kit(b, 'kick', [t], 115 if t%4==0 else 94 if t%2 else 108)
    for t in ([8] if half else [4,12]):
        if t < stop:
            S.kit(b,'snare',[t+.068],119 if t!=4 else 114)
            S.hits('break',b,[t],105)
    if not turn and i in (1,4,6):
        S.kit(b, 'snare', [6.94 if half else 10.96], 54)
    for t in range(0,stop,2):
        if not t and i in (0,4):
            S.kit(b,'crash' if light else 'china',[0],117)
        elif t == 14 and i in (1,6) and not open_ride:
            S.kit(b,'ohh',[t],95)
        else:
            cymbal = 'ride_bell' if t==8 and open_ride else 'ride' if open_ride else 'chh'
            S.kit(b,cymbal,[t],(100,62,90,71)[t//2%4])
    S.hits('kick',b,[t for t in kicks if t in (0,6,8,10) and t < stop],106,30)
    if turn:
        # Cut the whole band for a breath going into the bridge.
        fills = (('snare','kick','tom_mid','tom_floor'),
                 ('snare','tom_hi','snare','kick','tom_mid','tom_low','kick','tom_floor'),
                 ('snare',None,'kick','snare'),
                 ('snare','kick','kick','tom_mid','snare','snare','tom_low','tom_floor'))
        roll = fills[(b//8)%2*2+(i==7)]
        for j, piece in enumerate(roll):
            if piece:
                S.kit(b, piece, [stop+j], (116,93,105,109)[j%4])
        if i==7 and kind in ('summit','steel'):
            S.hits('march',b,'........XgxgXgxg',98)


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
        guitars(b, i, c, pattern, heavy, light)
        if kind in ('steel','hit','summit'):
            for t,ln,mute in pattern:
                if not mute:
                    S.note('punch',b,t,1.81,c.root(38),107 if not t else 99)
            S.low('growl',b,c,[(0,5.8),(6,2),(8,3.8),(12,4,7)],111)
        if light or kind=='wind':
            S.note('Wall',b,0,16,c.voice(56),112,1)
            S.pulse('Starlight',b,c,'0.23024.30.24325',99,48)
        else:
            S.pulse('low',b,c,'0.2.0.320.2.0.32',103,36,length=1.8)
        # Lock the bass to the kick, with a different pickup into each turn.
        if i == 7:
            notes = [(0,5.7),(6,2,7),(8,3.7),(12,2,12),(14,1.48,7)]
        elif light or i%2:
            notes = [(0,3.8),(4,2),(6,1.88,7),(8,3.67),(12,2,12),(14,1.79,7)]
        else:
            notes = [(0,2),(2,1.79),(4,2),(6,2,7),(8,2),(10,1.68,12),(12,3.55)]
        S.low('bass', b, c, notes, 109, gate=.94)
        battery(b, i, kind, light)

    for name,lvl,octave in parts:
        S.line(name,a,tune,lvl,octave=octave,gate=.95 if name=='Star' else .97)


leap('Skybreaker','steel',A,SUMMIT,('Heart',111,-1),('Flag',107,1),('Star',106,0))
leap('Running on air','wind',A,STORM,('Flash',108,1),('Star',107,0))
leap('Eclipse','hit',A,SUMMIT,('Beacon',109,0),('Trail',103,1))
leap('The last sunrise','dawn',B,DAWN,('Star',111,0),('Flag',104,1))
leap('Lifting the veil','summit',B,DAWN,('Heart',111,-1),('Flag',107,1))
leap('The edge','solo',A,RUN,('Flash',109,0),('Trail',107,0))
leap('Far from home','quiet',B,DAWN,('Reed',104,1))
leap('Black horizon','hit',A,STORM,('Heart',107,-1),('Flag',104,1))
leap('Freefall','solo',A,RUN,('Trail',105,0),('Flag',110,0))
leap('Charge','steel',A,SUMMIT,('Star',111,0),('Beacon',109,0))
leap('Daylight','dawn',B,DAWN,('Heart',107,-1),('Flag',108,1))
leap('To the summit','summit',B,DAWN,('Star',111,0),('Beacon',107,0),('Flag',104,1))
S.line('Flash',S.cursor-8,COUNTER,98)
leap('Last stand','hit',A,SUMMIT,('Heart',111,-1),('Star',110,0),('Flag',104,1))
# The opening three notes come from Over the Hill. A held F sharp
# keeps the minor third against the horn when the guitar takes off.
CREST = """
F#5:8 D5:4 B4:4 | G4:6 A4:2 B4:4 D5:4 |
A4:6 D5:2 F#5:4 D5:4 | C#5:6 B4:2 A4:6 - |
D5:3 F#5:1 B5:6 A5:2 F#5:4 | D5:6 B4:2 D5:6 G5 |
E5:4 C#5:4 A4:4 E5:4 | F#5:4 E5:4 C#5:6 -
"""
BANNER = """
F#4:6 D4 A3:6 - | C#4:6 B3:2 A3:6 E4 |
D4:4 F#4:4 B3:6 D4 | G3:6 D4:2 B3:4 G3:4 |
A3:6 B3:2 D4:6 F#4 | E4:7 C#4:1 A3:8 |
B3:4 G3:4 D4:6 B3 | A3:6 E4:2 A4:6 -
"""
for bar in (0,96):
    S.answers('Flag',bar,CREST,108)
S.rest('Flag',0,2)
S.rest('Heart',2,3)
S.rest('punch',4,3)
S.rest('low',6,2)
S.rest('Flash',8,3)
S.rest('Starlight',10,3)
S.rest('Flash',13,2)
S.rest('Trail',16,2)
S.rest('Beacon',18,2)
S.rest('Trail',20,2)
S.rest('low',20,2)
S.rest('growl',22,2)
S.rest('Starlight',24,3)
S.rest('Flag',24,2)
S.rest('Flag',27,2)
S.line('Heart',24,BANNER,103,octave=-1)
S.rest('Heart',26,2)
S.rest('Flag',33,2)
S.rest('Heart',35,2)
S.rest('Starlight',36,4)
S.rest('Trail',40,2)
S.rest('Flash',42,2)
S.rest('Trail',44,2)
S.rest('Flash',46,2)
# Hold the last break, then relative major. The flute starts alone,
# the cellos join as the rope drum calls the band back.
for part in ('break','kit','kick','march','bass','Stone','low'):
    S.rest(part,47,start=10)
S.rest('Wall',48,3)
S.rest('harp',48,2)
S.rest('timpani',48,4)
S.rest('boom',48)
S.rest('crash',48)
S.add('Hearth','cello',db=-3.7,pan=.19,hall=.48,group='Melody')
S.line('Hearth',48,BANNER,99,gate=.98)
S.rest('Hearth',48,2)
S.rest('Flag',56,3)
S.rest('Heart',59,2)
S.rest('Flag',61,2)
S.rest('punch',56,2)
S.rest('Trail',64,2)
S.rest('Flag',66,2)
S.rest('Trail',68,2)
S.rest('low',68,4)
S.rest('Beacon',72,3)
S.rest('Beacon',77,2)
S.rest('growl',76,2)
# Reserve a massed unison for the last phrase of the major-key return.
S.rest('Heart',82,2)
S.rest('Flag',84,2)
S.rest('Beacon',88,4)
S.answers('Flag',88,BANNER,108,octave=1)
S.rest('Flash',90,2)
S.rest('Flag',92,2)
S.rest('Starlight',92,4)
S.rest('Flag',96,2)
S.rest('Heart',98,2)
S.rest('punch',100,2)
S.rest('Thunder',47,start=10)
# Long, exposed notes let the guitarist pull the pitch up and release
# it. Don't play the same melody on synth, strings and guitar all at once.
S.answers('Star',0,"""
D4!:5 A4:3 B4:6 A4:1 F#4:1 | G4:6 A4:1 B4:1 D5:6 - |
D5:3 C#5:1 A4:5 B4:1 A4:1 F#4:1 D4:4 | E4:8 -:3 E4:1 F#4 A4 |
B4!:5 A4:1 F#4 D4:4 F#4 A4 | G4:8 - D4 G4 A4 |
C#5:6 B4 A4:3 E5:1 C#5 A4 | A#4:5 F#4:1 A#4 B4:1 A#4:1 F#4 -:4
""",106,gate=.96)
S.rest('Heart',0,2)
S.rest('Star',11)
S.rest('Star',30)
S.rest('Beacon',75)
S.rest('Flag',101)
S.rest('Hearth',54,2)
S.line('Star',54,'-:6 G4 B4:4 D5:4 | C#5:5 A4:1 E4 A4:4 -:4',99)
# High notes of the former horn part belong to the violins. The horn
# answers the pickup down on a held chord tone in the middle register.
for b in (32,80):
    S.answers('Heart',b,"""
D3:4 A3:4 B3:7 -:1 | E3:6 A3:2 C#4:6 A3 |
-:16 | -:16 | D3:6 A3:2 B3:6 A3 |
C#4:5 A3:1 F#3:6 E3:4 | B3:4 G3:4 D3:3 G3:1 B3:4 |
A3:6 E3 A3:4 -:4
""",105)
S.answers('Heart',34,'B3:4 A3:4 F#3:3 A3:1 B3:4 | G3:6 D3:2 G3:4 -:4',108)
S.rest('Heart',36)
for b in (6,62,102):
    S.answers('Heart',b,'C#4:6 B3 A3:4 E3:3 -:1',104)
# The flute that opened the break carries across the downbeat.
# It releases before the high string entry on the fourth bar.
S.line('Reed',56,'-:6 D5 F#5:6 D5 | B4:5 D5:1 G5 F#5:3 E5:1 D5:4 | A4:6 D5 F#5:4 -:4',97)
S.phrase('Star',stress=(4,-3,1,-2),lag=-4,connected=.97)
S.phrase('Flag','Heart',stress=(-2,1,3,-4),lag=-11)
S.phrase('Reed','Beacon','Hearth',lag=-6)
S.phrase('Trail',breath=2,lag=3)
S.pocket(('bass',),4)
S.pocket(('Stone',),-4)
S.pocket(('punch','Beacon'),-6)
S.pocket(('march','break'),7)
S.shape(-.1,-1.32,-.35,-.65,.57,-.2,-2.62,-.82,-.1,.24,-.24,1.12,.62)
S.shape(.18,-.82,-.14,-.38,.1,-.28,-1.43,-.44,.05,.22,-.13,.46,.18,group='Drums')
S.shape(-.7,-.85,.3,-.25,2.4,6.53,-.42,3.55,4.23,-.55,3.5,-.4,-.7,group='Melody')
S.shape(.3,.4,.03,.2,-.92,-1.7,-1.1,-1.47,-1.07,.42,-.33,0,0,group='Guitars')
S.mix={'Melody':2.38,'Guitars':1.26,'Harmony':-.55,'Bass':-.4,'Room':-.33}
