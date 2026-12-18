"""Wingclap. The second boss hangs above the beat, then drops through it."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Wingclap',150,'pulse',581,.074,hall=2.19,space=1.27,pump=1.65,
                  Kit=1.04,Bass=1.5,Line=1.13,Hands=.3,echo=-11.7,Keys=-.14)
DIVING = 'Fm9 Dbmaj7 Ab Eb/G Fm7 Db Bbm9 C7'
LIFT = 'Dbmaj7 Ab/C Eb Fm Db Eb Cm7 Fm7'
OPEN = 'Bbm7 Ab/C Db Eb Fm7 Eb Db C7'
WALL = 'Fm Eb/F Dbmaj7 Eb/F Fm Ab Bbm C7'
DROP = """
 F4!:2 . C5 Ab4:4 Eb5!:3 . F5:3 C5 |
 Ab4<:6 F4:2 .:4 Db4:2 F4:2 |
 C5:3 Eb5 Ab5!:6 .:2 G5:2 Eb5:2 |
 Bb4<:6 .:2 G4:3 Bb4 Eb5:3 C5 |
 F5!:3 . C5:2 Ab4:2 Eb5:3 F5 Ab5:3 G5 |
 F5:6 Eb5:2 Db5:3 C5 Ab4:4 |
 Db5:3 F5 C5:3 Bb4 F4:2 Ab4:2 Bb4:2 Db5:2 |
 G4:3 E4 C4:2 G4:2 C5!:4 .:4
"""
UP = """
 Ab4:3 C5 Db5:4 F5!:6 Ab5:2 |
 Eb5<:4 C5:3 Ab4 G4:2 Ab4:2 C5:4 |
 Bb4:3 Eb5 G5!:6 F5:2 Eb5:2 Bb4:2 |
 C5:5 Eb5 F5:2 Ab5:4 .:4 |
 Db5:2 F5:2 Ab5:4 C6!:3 Bb5 Ab5:2 F5:2 |
 G5:6 Eb5:2 Bb4:5 Ab4 G4:2 |
 G4:2 C5:2 Eb5:4 G5:4 Bb5:2 G5:2 |
 Ab5!:4 F5:4 C5:5 .:3
"""
FEATHERS = """
 Db4:3 F4 Bb4:2 C5:2 Db5:5 C5 Bb4:2 | Ab4<:6 Eb4:2 C4:6 Eb4:2 |
 F4:2 Ab4:2 Db5:4 Ab4:2 C5:2 F5:4 | G4:6 Bb4:2 Eb5:4 .:4 |
 C5:3 Ab4 F4:2 G4:2 Ab4:4 C5:4 | Eb5:3 Bb4 G4:3 Eb4 Bb4:4 G4:4 |
 F4:4 Ab4:3 C5 Db5:4 F5:4 | E5:6 G5:2 Bb5:3 G5 E5:4
"""
CHASE = """
 C4!:3 F4 Ab4:2 C5:2 F5!:4 .:2 Eb5:2 | Bb4:3 G4 Eb4:2 G4:2 Bb4:3 Eb5 G5:4 |
 F5:2 Db5 Ab4 F4:4 C5:3 Ab4 Db5:2 F5:2 | G5:4 .:2 Eb5:2 Bb4:3 G4 Eb4:4 |
 Ab4:2 C5:2 F5:2 C5:2 G5:3 F5 Ab5:3 G5 | Eb5:3 C5 Ab4:2 G4:2 Eb4:3 Ab4 C5:4 |
 Db5:3 C5 Bb4:2 F4:2 Db4:2 F4:2 Bb4:2 Db5:2 | C5!:3 G4 E4:4 .:4 G4:2 C5:2
"""
BIG = ['K..k ..K. S..g ..K.', 'K... .gk. S.K. ..gk','K.K. ..k. S..K .kk.', 'K... ..K. S..g t.T.']
PUSH = [
    [(0,2.77,0),(3,2.9,12,-5.24),(6,3.8,0),(10,1.88,7),(12,3.3,0)],
    [(0,5.88,0),(6,1.92,12),(8,4.4,0),(13,2.76,12,-7.)]]
WINGS = [[(0,2.6),(3,2.4),(6,1.6),(10,3.1),(14,1.4)],[(0,5.75),(6,1.8),(9,2.8),(12,3.6)],
         [(0,1.8),(2,2.6),(5,2.6),(8,3.75),(12,1.53),(14,1.5)],[(0,6.87),(9,2.44),(12,3.21)]]
for n,(label,cells,line,player,energy) in enumerate([
    ('Impact',DIVING,DROP,'brass',1.),('Watch the sky',WALL,CHASE,'sax',.79),
    ('On the wing',LIFT,UP,'wavelet',.95),('Free fall',DIVING,DROP,'roar',1.),
    ('Afterimage',OPEN,FEATHERS,'vibes',.46),('A second shadow',WALL,CHASE,'ember',.88),
    ('Shock wave',DIVING,DROP,'brass',1.), ('Gliding',OPEN,FEATHERS,'veil',.7),
    ('Altitude',LIFT,UP,'beam',.96), ('High speed',WALL,CHASE,'tenor',.92),
    ('Landing',DIVING,DROP,'roar',1.)]):
    a=s.section(label,cells,energy,preview=n==0)
    s.line(a,player,line,99,.63,-.09,-12 if n in (7,9) else 0,gate=.93)
    if line==DROP:
        s.line(a,'tenor',DROP,98,1.81,.31,-12,'Answer',.062,.83)
    if line==CHASE:
        s.line(a,'brass' if n!=9 else 'sax',CHASE,92,1.27,.43,-12 if n!=9 else 0,'Answer',.106,.84)
    if line==FEATHERS:
        s.line(a,'upright',FEATHERS,94,1.51,.44,0,'Answer',.058,.93)
    if line==UP:
        s.line(a,'hymn',UP,97,1.47,.24,-12,'Answer',.077,1.03)
    for i in range(8):
        b=a+i
        end=12 if i==7 else 16
        lean=n==4 or n==7 and i<4
        if not lean:
            beat(s,b,cycle(BIG if n not in (2,5,8,9) else ['K... S..g K..k S.K.','K.K. S..k ..K. S.gk'],i),stop=end)
            hands(s,b,cycle(('X..x p.xi X.x. +.xi','x.xi X.x. ..xi Xix.','X.xi x.xi +.x. x.xi','r.xi p.xx +.x. o.x.'),i),
                  -.37,stop=end,late=-2)
            if i%2==0:
                s.kitnote(b,0,'big',96,0,-1.7,-314)
            if line==DROP:
                # A pair of wide, syncopated chord swells, and holes on the drum accents.
                for j,(at,length) in enumerate(cycle(WINGS,i)):
                    if at<end:
                        notes=s.chords[b].stack(52)
                        s.chord(b,at,'chord',notes,length,94,-.46,2.02,'Strings',.013)
                        s.chord(b,at+.049,'bloom',[x+12 for x in notes[:3]],length,93,.48,1.52,'Strings',.012)
            else:
                strum(s,b,'d..U ..s. x.d. u.x.' if i%2 else 'b..u s.d. ..u. .D..','tines',-.27,-.47,56,end,95,.04)
            bass(s,b,'growl' if line==DROP else 'rolling',cycle(PUSH,i),-.57,stop=end,anticipate=i==7)
        else:
            if i==0:
                s.fx(b,0,'smoke',28,-3,-.24)
            if i>=4 or n==7:
                beat(s,b,'K... ..k. S... ..k.',-3.74)
                bass(s,b,'round',[(0,8.35,0),(10,5.5,7)],-1.6)
            held(s,b,'halo',1.7,84,53,14.81)
        held(s,b,'veil' if line==DROP else 'bloom',1.1 if lean else 1.94,low=51,length=end-.16)
        arp(s,b,'vibes' if n!=4 else 'kalimba',cycle(('..1. 3..2 4.1. .2..','2..0 ..1. 0..2 ...1'),i),-1.44,.41,60,91,3.81,stop=end)
        if i==0:
            drop(s,b,3 if not lean else 2,-.8)
        if i==7:
            if n not in (3,6,10):
                beat(s,b,'.... .... .... StT.',-.17)
            else:
                s.fx(b,10,'stop',3.3,-4)
            lift(s,b,3 if n in (2,5,7,9) else 4,-1.72)
