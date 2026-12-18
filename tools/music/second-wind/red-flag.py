"""First boss. Two electric guitars answer a two-note call over a punk backbeat."""
from band import Band
from score import Chord

S = Band('Red Flag', 178, 'E minor', 5682, 0, room=1.09, game=-15.7, mix=-11.7, delay=.5)
S.add('Loud', 'rock_rhythm', amp='crunch', db=-3.5, pan=-.325, hall=.108, duck=1.15)
S.add('Riot', 'rock_lead', amp='rock', db=-2.68, pan=.14, hall=.164, echo=.126, group='Melody')
S.add('Captain', 'brass', db=-4.93, pan=-.11, hall=.28, group='Melody')
S.add('High', 'strings', db=-4, pan=.09, hall=.29, group='Melody')
S.add('Whirl', 'piano', db=-3.34, pan=.26, hall=.23, echo=.127, group='Melody')
S.add('Yell', 'stab', db=-7.55, pan=-.17, hall=.35)
S.add('Rebel', 'punch', db=-7.17, pan=.265, hall=.28)
S.add('kit','drums',db=-1.15,hall=.19)
S.add('kick', db=-3.75)
S.add('snap', db=-8.55)
S.add('bass',db=-1.65,duck=1.7)
S.add('drive', db=-6.78,duck=3.23)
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
            fills = (('snare','tom_mid','tom_low','tom_floor'),
                     ('snare','snare','kick','snare'), ('kick','tom_hi','snare','tom_low'),
                     ('tom_mid','kick','tom_low','tom_floor'))
            if b not in (15, 47, 79, 95):
                for j,dr in enumerate(fills[b//8%4]):
                    S.kit(b,dr,[12+j],(106,91,105,117)[j])
            else:
                S.kit(b,'snare',[12.04],118)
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
            # Connect the next downbeat with a fretted one-note pickup.
            target = Chord(changes.split()[i+1]).bass()
            walk = ((0,0,0,7,12,0,0,7), (0,0,12,7,0,0,7,12),
                    (0,7,12,0,0,7,0,12), (0,0,7,12,0,7,12,14))[i%4]
            for j, v in enumerate(walk):
                if j == 7 and i in (1,3,6):
                    pitch = (target-1 if target > 28 else target+1)
                else:
                    pitch = c.bass()+v
                if j==5 and i%2 and not ring:
                    continue
                S.note('bass', b, 2*j, 1.94 if ring else 1.86, pitch,
                       (113,91,104,97,111,93,106,100)[j], .96, hum=3)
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
        S.kit(b,'snare',[p+.072 for p in slaps],115 if i%2 else 119)
        if not march:
            cymbal = 'ride' if ring else 'chh'
            S.kit(b,cymbal,('.oX+XoX+', 'X+XoXoX.', 'XoX+XgXo', 'X+XoXox.')[i%4],104)
            if i%4 == 1:
                S.kit(b,'ohh',[14],101)
                S.kit(b,'snare',[10.93],49)
            if i%4==3:
                S.kit(b,'snare',[13.06],72)
                S.kit(b,'tom_mid',[14],105)
                S.kit(b,'tom_floor',[14.96],112)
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
# Reach the high E and let it ring over the snare. The first solo
# has a breath here. The later piano chase keeps racing through it.
S.answers('Riot',44,'E4:1 G4:1 B4:1 E5!:7 D5:2 -:4',111,gate=.99)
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
# Keep the fifth up in the air on the second call. The drum break
# catches the last two notes. More space makes the repeat recognizable.
S.answers('Riot',0,"""
E4!:3 E4:1 - B4 G4 A4:3 G4:1 E4 | - G4 A4 B4 D5:6 - |
E4!:3 E4:1 - B4 G4 A4:3 G4:1 E4 | F#4:5 A4:1 F#4 D4:4 -:4 |
E4!:3 E4:1 - B4 G4 A4:3 G4:1 E4 | D4:3 G4:1 A4 B4 D5:4 -:4 |
C5:4 A4:3 G4:1 E4 A4 C5 A4 | B4:6 - B4!:4 -:4
""",108,gate=.96)
S.rest('Captain',0)
S.rest('Captain',3,start=8)
S.rest('Captain',4)
S.rest('Yell',0)
S.rest('Yell',2)
S.rest('Rebel',4)
S.rest('High',14,start=10)
S.rest('Whirl',12)
S.rest('High',27)
S.rest('Riot',29,start=8)
S.rest('Riot',37)
S.rest('drive',35,2)
S.rest('Yell',39)
S.rest('Riot',47,start=8)
S.rest('Loud',47,start=8)
S.rest('Riot',58,start=10)
S.rest('Whirl',70,start=10)
S.rest('Captain',77,start=8)
S.rest('Riot',82,start=8)
S.rest('Yell',84)
S.rest('Rebel',86,2)
S.rest('High',93)
S.rest('Captain',54,start=8)
S.answers('Captain',48,"""
E4!:6 B4:2 G4:5 -:3 | A4:4 G4:3 E4:1 C5:5 -:3 |
-:16 | F#4:6 A4:2 D5:4 -:4
""",106)
S.phrase('Riot',stress=(4,-3,2,0),lag=-5,connected=.975)
S.phrase('Captain','High',lag=-10)
S.phrase('Whirl',stress=(-2,1,3,-4),lag=3)
S.pocket(('Yell','Rebel'),-6)
S.pocket(('bass',),5,3)
S.pocket(('Loud',),-4,2)
S.damp('Loud','Riot','bass')
S.pocket(('snap','clap'),9)
S.shape(-.3,-1.2,-.25,.25,.58,-.2,-2.55,-1.3,-.25,-.2,1.08,.22)
S.shape(-.1,-.8,0,.2,.05,-.2,-1.8,-.4,-.2,.1,.4,.15,group='Drums')
S.shape(-1.48,4.83,1.25,-.25,-.4,-1.3,.45,-1.64,3.41,1.2,-.33,-.55,group='Melody')
S.shape(.17,-1.54,0,0,0,.2,0,.24,-.44,0,0,.17,group='Guitars')
S.mix={'Melody':1.68,'Guitars':1.13,'Harmony':-.3,'Room':-.15,'Bass':.3}
