"""Bellwether. Two hands answering a bell on the last beat. In the middle they trade registers."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Bellwether',142,'smoke',909,.27,hall=2.83,space=1.94,pump=1.23,
                  Line=.47,Kit=.62,Hands=.46,Keys=-1.67,echo=-16.)
VAULT = 'Gmadd9 Gm/F Ebmaj7 D7 Gm/Bb Cm6 Gm/D D7'
BELLS = 'Eb F Gm Gm/F Eb Cm D7sus D7'
SHADOW = 'Cm7 Gm/Bb F/A Gm Ebmaj7 Cm7 Am7b5 D7'
LOCK = """
 G4!:3 Bb4 D5:2 A4:2 .:2 G4 D4 Bb3:2 D4:2 |
 F4<:3 G4 Bb4:2 D5:2 .:2 A4 Bb4 G4:4 |
 Bb4!:3 D5 Eb5:2 G5:2 D5:3 Bb4 G4:2 Eb4:2 |
 F#4:2 A4:2 C5:3 Bb4 A4:4 .:2 D4:2 |
 G4!:3 Bb4 D5:2 A4:2 .:2 D5 A4 G4:2 F4:2 |
 Eb4:2 G4:2 C5:3 A4 G4:3 Eb4 D4:2 C4:2 |
 D4:3 G4 Bb4:2 D5:2 G5!:4 F5 E5 Eb5 D5 |
 C5:3 A4 F#4:2 D4:2 .:6 A3:2
"""
RING = """
 G4:2 Bb4:2 Eb5!:6 D5:2 Bb4:2 G4:2 |
 A4:6 C5:2 F5:3 Eb5 D5:2 C5:2 |
 Bb4:3 D5 G5!:6 .:2 D5:2 G5:2 |
 F5:2 D5:2 Bb4:2 A4:2 G4:8 |
 Eb5<:6 D5:2 Bb4:3 G4 Bb4:2 D5:2 |
 C5:3 Eb5 G5:3 F5 Eb5:3 C5 G4:2 Eb4:2 |
 D4:2 G4:2 A4:3 C5 D5:4 G5:2 A5:2 |
 F#5:6 D5:2 C5:2 A4:2 F#4:4
"""
REVERSE = """
 Eb4:3 C4 G3:2 C4:2 Eb4:4 G4:2 Bb4:2 |
 D5:4 Bb4:2 G4:2 D4:3 F4 Bb4:4 |
 C5:3 A4 F4:2 C4:2 F4:2 G4:2 A4:2 C5:2 |
 D5:6 .:2 Bb4:4 G4:2 D4:2 |
 Bb3:2 G4:2 Eb4:4 D4:3 Eb4 G4:2 Bb4:2 |
 C5:3 G4 Eb4:2 C4:2 Bb3:4 C4:4 |
 A3:3 C4 Eb4:2 G4:2 Eb5:4 D5:2 C5:2 |
 F#4:3 A4 C5:2 D5:2 F#5:4 .:4
"""
GRAVE = ['K... ..gk S..k ..g.', 'K..k .... S..g ..K.', 'K... .gk. S.K. ..gk', 'K..k ..k. S... g.t.']
STEPS = ['0.2. 4.1. .3.1 ..20','0..1 3.2. .1.3 2..0','0.1. 2.4. .3.. 1.2.', '0.2. .1.2 4..1 3..2']
for n,(chords,mel,lead,energy) in enumerate([
    (VAULT,LOCK,'cither',.85), (SHADOW,REVERSE,'upright',.76),
    (BELLS,RING,'vibes',.97), (VAULT,LOCK,'organ',.82),
    (SHADOW,REVERSE,'harp',.37), (BELLS,RING,'tines',.84),
    (SHADOW,REVERSE,'organ',.93), (VAULT,LOCK,'ember',.88),
    (BELLS,RING,'vibes',1.), (VAULT,LOCK,'cither',.76)]):
    name=['Into the dark','The echo','Big bell','Dead air','Along the wall',
          'Headstones','The long climb','A bell behind','High water','Out of reach'][n]
    a=s.section(name,chords,energy,preview=n==2)
    s.line(a,lead,mel,99,.9,-.08,0 if n!=3 else -12,gate=.89 if n!=4 else 1.15)
    if n in (0,1,3,7,9):
        s.line(a,'upright' if n!=1 else 'kalimba',mel,88,.38,.28,-12 if n!=3 else 0,'Answer',.095,.94)
    if n in (2,5,8):
        s.line(a,'hymn' if n==8 else 'organ',RING,91,2.1,.19,-12,'Answer',.085,1.02)
    if n in (4,6):
        s.line(a,'bow' if n==4 else 'cither',REVERSE,91,.31,.23,12,'Answer',.18,.88)
    for i in range(8):
        b=a+i
        end=12 if i==7 else 16
        lean=n==4 or n==9 and i>=4
        if not lean:
            beat(s,b,cycle(GRAVE if n not in (2,6,8) else ['K..k S..g ..K. S..k','K... S.K. K..g S.t.'],i),stop=end)
            hands(s,b,cycle(('x..x pi+. ..xx p..i','X.xi ...p x.xx ..+.'),i),.35,late=9,stop=end)
            hands(s,b,'..W. .k.. ..l. .w.k' if i%2 else 'L..w ..k. l..w ..k.',-1.11,late=5,stop=end)
            bass(s,b,'swellbass' if n not in (2,8) else 'growl',
                 [(0,5.92,0),(6,2.,12,-3.1),(8,4.92,0),(13,2.73,7)] if i%2 else
                 [(0,3.8,0),(4,2.,7),(6,2.,12),(8,5.74,0),(14,1.8,0)],-.19,stop=end,anticipate=i==7)
            if i%2==1:
                s.kitnote(b,12,'bell',80,-.51,-4,-522)
        else:
            beat(s,b,'B... .... .... ....',-6.)
            if n==4 and i>=4:
                bass(s,b,'round',[(0,14.4,0)],-2.67)
        if n!=1:
            held(s,b,'veil' if n in (0,2,3,4,9) else 'cloud',1.8,88,49,end-.42)
        arp(s,b,'harp' if n in (0,7,8,9) else 'mbira',cycle(STEPS,i),-1.11,.47,51,89,2.61,'Strings',stop=end)
        if n in (2,5,6,8):
            arp(s,b,'kalimba',cycle(('.2.0 .2.1 .3.1 ..02','0..1 2..3 ..2. 1.0.'),i),-1.6,-.56,55,91,2.1,stop=end)
        else:
            s.put(b,12,'vibes',s.chords[b].stack(62)[-1],4.6,94,.53,1.2,'Keys')
        if i==0:
            drop(s,b,6 if n in (0,4,9) else 3,-2)
        if i==7:
            if n in (1,5,7):
                beat(s,b,'.... .... .... SttT',-2)
            else:
                hands(s,b,'.... .... .... l..W',-2)
            lift(s,b,1 if n%2 else 4,-2)
