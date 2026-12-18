"""Sky Hunt. The five-note call from the gate, now in C minor and answered at double speed."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Sky Hunt',180,'rock',2019,.015,hall=2.04,space=.6,Line=1.34,Kit=.77,
                  Hands=.94,Bass=.8,Strings=1.4,pump=1.27,echo=-13.)
FALL = 'Cm Bb/D Eb Fm7 Ab Bb G7sus G7'
FANG = 'Cm Ab Fm G7 Cm Bb Ab G7'
LIGHT = 'Eb Bb/D Cm Ab Eb/G Bb Fm7 Bb'
DAWN = 'Abmaj7 Eb/G Fm7 Cm Bb/D Eb Ab G7'
DARK = 'Cmadd9 G/B Abmaj7 Eb/G Fm7 Cm/Eb Dm7b5 G7'
CALL = """
 C5!:2 D5:2 Eb5:2 G5!:3 Ab5 G5:4 .:2 |
 F5:3 D5 Bb4:2 F4:2 Bb4:3 C5 D5:2 F5:2 |
 G5!:5 F5 Eb5:2 Bb4:3 G4 Bb4:2 Eb5:2 |
 C5:3 Ab4 F4:2 C4:2 F4:3 G4 Ab4:2 C5:2 |
 C5!:2 D5:2 Eb5:2 G5!:3 Ab5 C6:4 Bb5:2 |
 D5:3 F5 Bb5:3 Ab5 F5:3 D5 Bb4:2 D5:2 |
 F5:2 D5:2 C5:3 G4 D5:2 F5:2 G5:2 C6:2 |
 B5!:4 G5:4 D5:4 .:4
"""
HUNT = """
 C4!:3 G3 C4:2 D4:2 Eb4:2 G4:2 C5!:3 G4 |
 Ab4:3 G4 Eb4:2 C4:2 Ab3:2 C4:2 Eb4:4 |
 F4:2 Ab4:2 C5:3 Ab4 F4:3 C4 Ab3:2 C4:2 |
 B3:3 D4 G4:2 B4:2 D5!:3 . G4:2 B4:2 |
 C5!:2 G4:2 Eb4:2 C4:2 G4:3 C5 Eb5:2 G5:2 |
 F5!:3 D5 Bb4:2 F4:2 Bb4:3 D5 F5:2 Bb5:2 |
 Ab5:2 G5:2 Eb5:3 C5 Ab4:3 G4 Eb4:2 C4:2 |
 D4:3 B3 G3:4 .:2 G4:2 B4:2 D5:2
"""
GATE = """
 .:2 Eb4:2 F4~:2 G4:2 Bb4!:3 C5~ Bb4:4 |
 F4:5 D4 Eb4:2 F4~:4 .:2 Bb3:2 |
 C4:4 Eb4:2 F4~:2 G4!:5 F4 Eb4:2 |
 C4:6 Bb3:2 Ab3:6 .:2 |
 .:2 Eb4:2 F4~:2 G4:2 Bb4!:3 C5~ Eb5:4 |
 D5:6 C5 Bb4 F4:5 .:3 |
 C5:4 Ab4:3 G4 F4:3 Eb4 C4:4 |
 Bb3:4 Eb4:4 F4:6 .:2
"""
WINGS = """
 Eb5:2 C5:2 Ab4:3 C5 G5!:4 Ab5:2 Bb5:2 |
 G5<:6 Eb5:2 Bb4:3 G4 Eb4:2 G4:2 |
 C5:3 Ab4 F4:2 G4:2 Ab4:2 C5:2 Eb5:2 F5:2 |
 G5!:5 Eb5 D5:2 C5:4 .:4 |
 Bb4:2 D5:2 F5:3 Bb5 Ab5:3 G5 F5:2 D5:2 |
 Eb5:6 G5:2 C6!:3 Bb5 Ab5:2 G5:2 |
 C5:2 D5:2 Eb5:2 G5:2 Ab5:3 F5 Eb5:2 C5:2 |
 D5:3 B4 G4:2 D4:2 G4:5 .:3
"""
ECHO = """
 C4:4 D4:2 Eb4:2 G4:6 Ab4:2 | G4:8 D4:6 B3:2 |
 C4:6 G4:2 Eb4:8 | Bb3:3 Eb4 G4:4 D4:6 Eb4:2 |
 F4:3 G4 Ab4:4 C5:4 Eb5:4 | G4:6 Eb4:2 C4:4 D4:4 |
 F4:4 Ab4:2 C5:2 D5:6 F5:2 | B4:6 D5:2 G5:4 .:4
"""
RUSH = ['K..k S..k K.K. S..k','K.kk S.K. K..k S.gg','K..K S..g K.kk S..k','Kkk. S..g K.K. S.tt']
FLY = ['K... K... K... K..k','K... K..g K... K.k.','K..p K... K... K..g','K... K..k K.k. K...']
RUN = [[(0,3.8,0),(4,1.76,7),(6,2.,12,-3.),(8,3.81,0),(12,1.76,7),(14,1.88,12)],
       [(0,2.7,0),(3,2.8,12),(6,2.,7),(8,4.81,0),(13,2.84,0)]]
for n,(label,cells,line,player,energy) in enumerate([
    ('The call',FALL,CALL,'beam',1.),('Teeth',FANG,HUNT,'grind',.91),
    ('Feathers',DAWN,WINGS,'brass',.95),('The open gate',LIGHT,GATE,'pipe',.87),
    ('Clash',FANG,HUNT,'grit',.97),('In shadow',DARK,ECHO,'upright',.3),
    ('Storm front',FALL,CALL,'hymn',.69), ('Pursuit',DAWN,WINGS,'roar',1.),
    ('Homeward',LIGHT,GATE,'pipe',.93),('The last pass',FANG,HUNT,'grind',1.),
    ('Summit',FALL,CALL,'beam',1.),('The gate in sight',LIGHT,GATE,'wavelet',1.),
    ('No retreat',DAWN,WINGS,'beam',1.)]):
    a=s.section(label,cells,energy,preview=n==0)
    s.line(a,player,line,99,-.53 if n==8 else .41,-.09,12 if n in (8,11) else -12 if n in (2,6) else 0,gate=.93)
    if line==CALL:
        s.line(a,'sax' if n!=6 else 'organ',line,95,1.37,.38,0 if n==6 else -12,'Answer',.038,.78)
    if line==HUNT:
        s.line(a,'tenor' if n!=4 else 'grind',line,96,1.59,.43,-12,'Answer',.09,.79)
    if line==GATE:
        s.line(a,'harp' if n!=11 else 'grind',line,96,2.26,.36,12 if n==3 else 0,'Answer',.071,.91)
        if n==11:
            s.line(a,'pipe',line,93,.8,-.4,0,'Answer',.02,.92,cents=-4)
    if line==WINGS:
        s.line(a,'wavelet' if n==2 else 'brass',line,97,.89,.34,0 if n==2 else -12,'Answer',.062,.93)
    if line==ECHO:
        s.line(a,'bow',line,92,1.67,.43,12,'Answer',.21,1.13)
    for i in range(8):
        b=a+i
        end=11 if i==7 and n not in (2,4,8) else 16
        lean=n==5 or n==6 and i<4
        if not lean:
            beat(s,b,cycle(FLY if line==GATE or n in (7,10) else RUSH,i),-.18,stop=end)
            if line==GATE or n in (7,10):
                beat(s,b,'.... S... .... S...',-.48,stop=end,late=3)
            hands(s,b,cycle(('x.xi X.x. o.xi x.xi','X.+. x.xi x.X. +.xi','Xix. x.+. x.xi x.+.','r.xi p.xx +.x. o.x.'),i),
                  -.41,stop=end,late=3)
            if n not in (3,6,9):
                hands(s,b,'r... ..r. r... ..r.',-2.37,stop=end)
            bass(s,b,'rolling' if line in (CALL,GATE) else 'growl',cycle(RUN,i),-.24,stop=end,anticipate=i==7)
            if line!=HUNT:
                root=s.chords[b].pedal
                for pos in cycle(([0,3,6,8,11,14],[0,2,6,8,12,14]),i):
                    if pos<end:
                        s.put(b,pos,'grit',root,2.31,97,-.55,1.74,'Strings')
            else:
                strum(s,b,'d..U ..s. x.d. u.x.' if i%2 else 'b..u s.d. ..u. .D..','chop',-.68,-.46,56,end,95,.04)
            arp(s,b,'tines' if line==GATE else 'pulse',cycle(('0.2. 4.3. 1.2. 3.2.','0..1 3.2. .1.3 2..0'),i),
                -.33,.53,57,96,1.78,stop=end)
        else:
            if i>=4 or n==6:
                beat(s,b,'B... ..t. S... ..T.',-3.1)
                bass(s,b,'swellbass',[(0,8.35,0),(10,5.5,7)],-1.6)
            arp(s,b,'harp','0..1 ..3. 4..1 ..2.',-.34,-.41,56,94,5.54,'Strings')
        held(s,b,'hymn' if line in (CALL,GATE) and n!=6 else 'organ',1.84,87,51,end-.1)
        if i==0:
            drop(s,b,3 if not lean else 2,-.55)
        if i==4 and not lean:
            drop(s,b,1,-4)
        if i==7:
            if n not in (4,8,12):
                beat(s,b,cycle(['.... .... ...g StTK','.... .... ...s tT.g'],n),-.5)
            if n==12:
                s.fx(b,11,'stop',3.3,-4)
            lift(s,b,3 if n in (1,6,8,9,10) else 4,-2.)
