"""First boss. Two electric guitars answer a two-note call over a punk backbeat."""
from score import Score, Chord

S = Score('Red Flag', 178, 'E minor', 5682, 0, room=1.09, game=-15.7, mix=-11.7, delay=.5)
S.add('Loud', 'rock_rhythm', amp='crunch', db=-3.3, pan=-.17, hall=.13, duck=1.4)
S.add('Riot', 'rock_lead', amp='rock', db=-2.2, pan=.12, hall=.18, echo=.14, group='Melody')
S.add('Captain', 'brass', db=-4.5, pan=-.17, hall=.28, group='Melody')
S.add('High', 'strings', db=-4, pan=.09, hall=.29, group='Melody')
S.add('Whirl', 'spark', db=-4.9, pan=-.12, hall=.24, echo=.18, group='Melody')
S.add('Yell', 'stab', db=-6.3, pan=-.25, hall=.35)
S.add('Rebel', 'punch', db=-6.1, pan=.24, hall=.28)
S.add('kit','drums',db=-1.35,hall=.14)
S.add('kick', db=-2.25)
S.add('snap', db=-6.5)
S.add('bass',db=-1.2,duck=2.2)
S.add('drive', db=-5.4,duck=4)
S.add('clap',db=-10.4,pan=.17,hall=.36)

CALL = """
E4:3 E4:1 - B4 G4 A4:3 G4:1 E4 | - G4 A4 B4 D5:4 B4 G4 |
E4:3 E4:1 - B4 G4 A4:3 G4:1 E4 | F#4:4 - A4 F#4 D4 E4 F#4 |
E4:3 E4:1 - B4 G4 A4:3 G4:1 E4 | D4:3 G4:1 A4 B4 D5:3 E5:1 D5 B4 |
C5:4 A4:3 G4:1 E4 A4 C5 A4 | B4:4 - F#4 B4:4 -:4
"""
RUN = """
- B3 E4:4 G4 A4:1 G4:1 E4 B3 | G3:4 C4:3 E4:1 G4:4 E4 G4 |
B4:3 A4:1 G4 E4 D4 G4 B4:4 | A4:6 -:2 F#4 A4 D5 A4 |
E4:3 G4:1 B4:4 E5:4 B4 G4 | C5:6 B4 A4 G4:1 E4:1 C4 E4 |
A4:4 E4:4 A4:3 B4:1 C5 A4 | D#5:6 B4 F#4:4 -:4
"""
RISE = """
E5:5 D5:1 C5:2 B4:3 C5:1 G4 E4 | F#4:4 A4 D5 A4:6 F#4 |
G4:3 A4:1 B4:4 D5 E5:3 D5:1 B4 | A4:7 G4:1 A4:4 B4 D5 |
E5:6 D5 C5:4 B4 G4 | F#4:3 A4:1 D5:4 A4:4 B4 A4 |
G4:4 B4:3 D5:1 E5:4 B4 A4 | B4:3 A4:1 F#4 D#4 B3:4 -:4
"""
CHASE = """
B4 E5:3 D5:1 B4 G4 A4:1 G4:1 E4 G4 | E5 C5 B4 G4:1 A4:1 G4 E4 C4 E4 |
D4:1 E4:1 G4:1 A4:1 B4 D5 B4 G4 E4 D4 | F#4 A4:1 B4:1 D5 A4 F#4:4 - D4 |
E4:1 G4:1 B4:1 E5:1 D5:1 B4:1 G4 E4:1 G4:1 B4:1 D5:1 E5 B4 | C5:4 G4:1 A4:1 B4:1 C5:1 E5 C5 A4 G4 |
A4 C5 E5:3 D5:1 C5 A4 E4 C4 | D#4:3 F#4:1 B4:4 D#5:4 -:4
"""
A = 'Em C G D Em C Am B'
B = 'C D Em D C D Em B'
HOOK = [(0,2,0),(2,1.8,0),(6,2,1),(8,2,0),(10,2,1),(12,2,1),(14,2,1)]
SKATE = [(0,3.8,0),(4,2,1),(6,2,0),(8,2,1),(10,2,1),(12,3,0),(15,1,1)]
OPEN = [(0,6,0),(6,2,0),(8,2,1),(10,4,0),(14,2,0)]
CHOP = [(0,2,1),(2,2,1),(4,2,1),(6,2,0),(8,2,1),(10,2,1),(12,2,1),(14,2,0)]


def shout(b,c,at):
    for pos in at:
        S.note('Rebel',b,pos,1.8,c.root(38),110)
        S.note('Yell',b,pos,1.8,c.voice(58)[1:],106)


def arena(label, play, changes, tune, *parts):
    a = S.cursor
    for b,i,c in S.block(label,changes):
        ring = play in ('open','crowd')
        march = play=='army'
        if i==0:
            S.hits('boom',b,[0],116)
            S.kit(b,'china' if march else 'crash',[0],118)
            if a and ring:
                S.hits('sweep',b-1,[0],102,74,length=16.5)
        if i==7:
            stop = 8 if play in ('call','army') else 12
            S.rhythm('Loud',b,c,[(0,3,0),(4,2,1),(6,2,1)]+([(8,3,0)] if stop>8 else []))
            S.low('bass',b,c,[(j,2) for j in range(0,stop,2)])
            S.kit(b,'kick',[0,3,6],115)
            S.hits('kick',b,[0,3,6],107,28)
            S.kit(b,'snare',[4],114)
            if stop==8:
                shout(b,c,[8])
                S.kit(b,'crash',[8],110)
            for j,dr in enumerate(('snare','tom_mid','tom_low','tom_floor')):
                S.kit(b,dr,[12+j],104+4*j)
            continue
        if march:
            shout(b,c,[0,2,8,11])
            if i>=4:
                S.rhythm('Loud',b,c,HOOK,110)
            S.low('drive',b,c,[(0,2),(2,2),(6,1,12),(8,2),(11,2),(14,2,7)],113)
            S.hits('clap',b,[4,6,12],116)
            S.kit(b,'tom_floor',[0,2,6,8,11,14],110)
        else:
            if play=='call':
                S.rhythm('Loud',b,c,HOOK if i%2==0 else SKATE,111)
                shout(b,c,[0,2] if not i%2 else [6,8])
            elif play=='verse':
                S.rhythm('Loud',b,c,CHOP,106)
                S.pulse('piano',b,c,'.202.232',95,50)
            else:
                S.rhythm('Loud',b,c,OPEN if ring else SKATE,112)
            walk = [0,0,12,7,0,0,7,12] if i%2 else [0,0,0,7,12,0,0,7]
            if i%4==3:
                walk = [0,0,7,12,0,7,12,14]
            S.low('bass',b,c,[(j*2,2,v) for j,v in enumerate(walk)],111,gate=.93)
            if ring:
                S.low('drive',b,c,[(0,5.9),(6,4),(10,6)],110)
                if play=='crowd':
                    shout(b,c,[0,6,10,14])
                    S.note('viola',b,0,16,c.voice(55),105)
        kick = ('X.x...x.x..x..x.' if march else
                'X..x..x.X..x..x.' if ring else
                'X.x...xxX.x..x..' if i%2 else 'X..x..x.X.x...x.')
        slaps = [8] if march else [4,12]
        S.hits('kick',b,kick,107,28)
        S.hits('snap',b,slaps,103)
        S.kit(b,'kick',kick,113)
        S.kit(b,'snare',slaps,116)
        if not march:
            S.kit(b,'ride' if ring else 'chh','XoX+XoX+',108)
            if i%2:
                S.kit(b,'ohh',[14],106)
            if i%4==3:
                S.kit(b,'snare',[13,14,15],99)
            if i==4:
                S.kit(b,'crash',[0],117)
    for name,lvl,octave in parts:
        S.line(name,a,tune,lvl,octave=octave,gate=.89 if name=='Riot' else .96)


arena('Red Flag','call',A,CALL,('Riot',111,0),('Captain',97,0))
arena('Break away','verse',A,RUN,('Whirl',108,1),('High',98,0))
arena('Back in the ring','call',A,CALL,('Captain',111,0),('High',101,1))
arena('Hold fast','open',B,RISE,('Riot',110,0),('High',105,1))
arena('Raise it higher','crowd',B,RISE,('Riot',110,0),('Whirl',105,1))
arena('Interception','solo',A,CHASE,('Riot',112,0))
arena('Boots and hands','army',A,CALL,('Captain',109,0))
arena('Second round','verse',A,RUN,('High',108,1),('Riot',104,0))
arena('Challenge','solo',A,CHASE,('Whirl',111,1),('High',98,0))
arena('All in','open',B,RISE,('Captain',108,0),('High',105,1))
arena('War cry','crowd',B,RISE,('Whirl',105,1),('Riot',111,0),('High',106,0))
arena('Teeth bared','call',A,CALL,('Riot',112,0),('High',100,1))
# The crowd answers only the back half of the chant. Leave the first
# two notes for the guitar so the pick attack is easy to follow.
S.answers('Captain',0,"""
-:8 B4:3 A4:1 G4:4 | E5:4 -:4 G4 C5 E5:4 |
-:8 G4:3 A4:1 B4:4 | A4:6 -:4 D4 F#4 A4 |
-:8 B4:3 A4:1 G4:4 | E5:3 D5:1 C5:6 -:2 C5 G4 |
A4:6 E4:4 - C5 A4 | B4:4 -:4 B4!:3 -:5
""",106,gate=.83)
S.rest('Rebel',2,2)
S.rest('Yell',4,2)
S.rest('Whirl',8,2)
S.rest('High',10,3)
S.rest('Whirl',13,2)
S.rest('piano',10,2)
S.rest('High',16,2)
S.rest('Captain',18,2)
S.rest('High',20,2)
# In the chorus the strings move from the ninth through the chord
# while the guitar goes up to the fifth.
RIOT_LINE = """
D5:3 C5:1 G4:4 E4:6 G4 | A4:6 D5:2 F#5:6 D5 |
B4:7 A4:1 G4:4 E4:4 | F#4:6 A4:6 D5:4 |
G5:8 E5:4 D5 C5 | A4:3 D5:1 F#5:6 E5 D5:4 |
B4:6 G4:2 B4:4 E5:4 | D#5:6 B4:6 -:4
"""
for first in (24,72,80):
    S.answers('High',first,RIOT_LINE,105,gate=.99)
    S.rest('drive',first+2,2)
S.rest('Whirl',32,3)
S.rest('Rebel',34,3)
S.rest('Yell',36,2)
S.rest('Whirl',38,2)
# The bass takes the last two beats of the eighth guitar bar.
S.answers('bass',47,'B1!:3 F#2:1 B2 D#3 F#3:3 D#3:1 B2 F#2',112,gate=.86)
S.rest('kick',48,3)
S.rest('snap',48,3)
S.rest('Yell',48,2)
S.rest('Captain',50,1)
S.rest('High',56,3)
S.rest('piano',58,3)
S.rest('High',61,2)
S.rest('Whirl',64,2)
S.rest('High',66,2)
S.rest('Whirl',68,2)
S.rest('High',70,2)
S.rest('High',72,2)
S.rest('Captain',74,2)
S.rest('Whirl',80,3)
S.rest('Yell',80,2)
S.rest('High',83,2)
S.rest('Whirl',85,2)
S.rest('High',88,4)
S.rest('High',94,2)
S.pocket(('Captain','Yell','Rebel'), -6)
S.pocket(('snap','clap'),9)
S.pocket(('High',), -13)
S.shape(-.3,-1.2,-.25,.25,.58,-.2,-2.55,-1.3,-.25,-.2,1.08,.22)
S.shape(-.1,-.8,0,.2,.05,-.2,-1.8,-.4,-.2,.1,.4,.15,group='Drums')
S.shape(-1.3,1.05,1.25,-.25,-.4,-.9,.45,-1.35,1.6,1.2,-.33,-.55,group='Melody')
S.mix={'Melody':1.68,'Guitars':1.13,'Harmony':-.3,'Room':-.15,'Bass':.3}
