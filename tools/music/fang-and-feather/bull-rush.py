"""Bull Rush. First boss. Short horn jabs on the back of a charging break."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Bull Rush',174,'jungle',318,.046, hall=1.41,space=.17,pump=1.21,
                  Kit=.91,Bass=1.39,Line=.74,Hands=-.12,echo=-16.)
CHARGE = 'Am7 Am/G D/F# Fmaj7 Am7 C D7 E7'
HORNS = 'Fmaj7 G C/E Am Dm7 G E7sus E7'
HOOF = 'Am F Dm E7 Am G D/F# E7'
BREATH = 'Dm7 Am/C G/B Fmaj7 Dm7 Am F E7'
KICK = """
 A3!:3 . A3' C4 E4:2 G4!:3 . E4:2 C4:2 |
 A3!:3 . C4:2 E4:2 A4!:3 . G4:2 C4:2 |
 D4:2 F#4:2 A4:3 F#4 D4:2 A3:2 D4:3 E4 |
 F4<:6 E4:2 C4:3 A3 F3:3 G3 |
 A3!:3 . A3' C4 E4:2 G4!:3 . A4:2 G4:2 |
 E4:2 G4:2 C5:3 B4 G4!:3 . E4:2 C4:2 |
 D4:2 F#4:2 A4:3 B4 C5!:3 A4 F#4:2 D4:2 |
 E4:3 G#4 B4:2 D5:2 E5!:4 .:4
"""
STAMPEDE = """
 A4:2 C5:2 F5!:6 E5:2 D5:2 C5:2 |
 B4<:3 D5 G5!:4 .:2 D5:2 B4:2 G4:2 |
 E4:3 G4 C5:4 E5!:4 D5:2 C5:2 |
 A4!:4 . C5 D5 E5 A5:5 .:3 |
 F5:3 E5 D5:4 A4:2 C5:2 D5:2 F5:2 |
 G5!:5 E5 D5:2 B4:5 A4 G4:2 |
 E4:2 A4:2 D5:4 E5:3 D5 B4:2 A4:2 |
 G#4:3 B4 E5:2 G#5:2 B5!:4 A5 G#5 E5 B4
"""
WALL = """
 E4:3 C4 A3:2 C4:2 E4:3 G4 A4:4 |
 C5!:2 A4:2 F4:3 E4 F4:3 . A4:2 C5:2 |
 D5:3 A4 F4:2 E4:2 D4:3 F4 A4:2 D5:2 |
 B4:2 G#4:2 E4:2 D4:2 E4:4 .:4 |
 A4:3 C5 E5!:4 C5:2 A4:2 E4:3 C4 |
 D4:2 G4:2 B4:2 D5:2 G5:3 D5 B4:2 G4:2 |
 F#4:3 A4 D5:3 E5 F#5:3 E5 D5:4 |
 B4:2 G#4:2 E4:2 G#4:2 B4!:3 . .:4
"""
RISE = """
 D4:3 F4 A4:4 D5:6 C5:2 | E4:2 A4:2 C5:4 B4:4 A4:4 |
 G4:3 B4 D5:4 G5:6 E5:2 | C5:6 A4:2 F4:4 .:4 |
 A4:3 C5 D5:2 E5:2 F5:6 A5:2 | E5:2 D5:2 C5:4 A4:3 E4 G4:4 |
 F4:4 A4:4 C5:3 E5 F5:2 A5:2 | G#5:6 E5:2 B4:4 .:4
"""
BREAKS = ['K..k S..g ..K. S.g.', 'K... S.K. ..K. Sk.g', 'K.g. S..k .gK. S..k', 'K.K. S..g K..k S.gt']
DRIVE = [[(0,3.8,0),(4,1.81,0),(6,2.,12,-4.),(8,1.82,7),(10,4.2,0),(15,.9,12)],
         [(0,2.77,0),(3,2.7,7),(6,2.62,12),(9,2.66,0),(12,3.73,0)],
         [(0,4.81,0),(5,2.6,12),(8,1.9,0),(10,1.93,7),(12,3.78,12,2.84)],
         [(0,4.,0),(4,1.98,12),(6,2.87,0),(9,4.21,7),(14,1.74,0)]]
for n,(label,cells,line,player,energy) in enumerate([
    ('Heads down',CHARGE,KICK,'tenor',1.),('The corridor',HOOF,WALL,'grind',.9),
    ('Vault the barricade',HORNS,STAMPEDE,'beam',1.), ('The long way',CHARGE,KICK,'brass',.86),
    ('Out of air',BREATH,RISE,'upright',.44),('Stamping',HOOF,WALL,'tenor',.78),
    ('The rush',CHARGE,KICK,'grit',.97),('Overhead',HORNS,STAMPEDE,'wavelet',1.),
    ('Stagger',BREATH,RISE,'sax',.73), ('Charging',HOOF,WALL,'grind',.95),
    ('Final sprint',HORNS,STAMPEDE,'beam',1.),('Through the wall',CHARGE,KICK,'tenor',1.)]):
    a=s.section(label,cells,energy,preview=n==0)
    s.line(a,player,line,99,.9,-.15,-12 if n==5 else 0,gate=.76 if line==KICK else .93)
    if line==KICK:
        s.line(a,'sax',KICK,94,1.54,.27,12 if n not in (3,6) else 0,'Answer',.043,.58)
        if n!=3:
            s.line(a,'grit' if n!=6 else 'tenor',KICK,90,.63,-.44,0,'Answer',.027,.69,cents=-8)
    if line==STAMPEDE:
        s.line(a,'sax' if n!=7 else 'brass',STAMPEDE,95,1.48,.36,-12,'Answer',.076,.78)
    if line==WALL:
        s.line(a,'grit' if n!=5 else 'tenor',WALL,93,1.72,.35,-12 if n!=5 else 0,'Answer',.066,.73)
    if line==RISE:
        s.line(a,'vibes',RISE,95,.0,.41,0,'Answer',.141,.85)
    for i in range(8):
        b=a+i
        end=12 if i==7 else 16
        lean=n==4 or n==5 and i<4
        if not lean:
            beat(s,b,cycle(BREAKS,i) if n!=8 else 'K.k. ...k S..k ..K.',stop=end,late=-1.5)
            hands(s,b,cycle(('X.xi p.xx +.x. x.xi','Xix. x.x. o.xi x.xi','x.xi X.x. xixi x.+.','x.+i p.xi X.x. o..i'),i),
                  -.17,late=5,stop=end)
            if n not in (1,3,8):
                hands(s,b,'r... ..r. r... ..r.',-2.37,stop=end)
                if i%2:
                    beat(s,b,'.... ..a. ...a ..g.',-3.,stop=end)
            bass(s,b,'rolling' if line==STAMPEDE else 'growl',cycle(DRIVE,i),-.29,stop=end,anticipate=i==7)
            if line!=WALL:
                root=s.chords[b].pedal
                for pos in cycle(([0,3,6,10,14],[0,2,6,8,11,14]),i):
                    if pos<end:
                        s.put(b,pos,'grit',root,2.46,98,-.53,1.74,'Strings')
            if n in (1,2,6,7,9,10,11):
                arp(s,b,'chordcut','0..2 3..1 ..2. .1..',-.2,.42,57,96,2.06,stop=end)
        else:
            beat(s,b,'B... .... T... ..t.',-2.1,pitch=-206)
            hands(s,b,'D..b ..t. d..m ..H.',-1.6)
            if i>=4 or n==5:
                bass(s,b,'swellbass',[(0,8.41,0),(10,5.63,7)],-1.8)
            arp(s,b,'lute','0..1 ..3. 4..1 ..2.',-1.01,.41,56,92,3.54,'Strings')
        held(s,b,'hymn' if line==STAMPEDE else 'bloom',1.42 if not lean else .13,low=52,length=end-.12)
        if not i:
            drop(s,b,4 if line==KICK else 3,-1.34)
        if i==7:
            if n not in (3,8):
                beat(s,b,cycle(['.... .... .... StTK','.... .... .... tT.g'],n),-.5)
            lift(s,b,3 if n in (1,5,9) else 4,-1.6)
