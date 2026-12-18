"""Through the Gate. The title's five-note call returns in the last boss and at victory."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Through the Gate',108,'chill',514,.041,level=-18.7,space=1.6,hall=2.23,
                  Kit=-3.6,Bass=-2.9,Hands=-2.1,echo=-14)
GATE = 'Gadd9 D/F# Em7 Cmaj7 G/B D Am7 C/D'
SUN = 'Cadd9 G/B Am7 Em7 Cadd9 G/B A7 Dsus'
STRAY = 'Em9 Bm7 Cmaj7 G6 D/F# Em7 Am9 D7'
THEME = """
 .:2 G4:2 A4~:2 B4:2 D5!:3 E5~ D5:4 |
 A4:5 F#4 G4:2 A4~:4 .:2 D4:2 |
 E4:4 G4:2 A4~:2 B4!:5 A4 G4:2 |
 E4:6 D4:2 C4:6 .:2 |
 .:2 G4:2 A4~:2 B4:2 D5!:3 E5~ G5:4 |
 F#5:6 E5 D5 A4:5 .:3 |
 E5~:4 C5:3 B4 A4:3 G4 E4:4 |
 D4:4 G4:4 A4:6 .:2
"""
SPARK = """
 D5:4 .:4 G5:4 .:2 B4:2 | D5:5 A4 F#4:2 E4:2 D4:6 |
 .:4 B4:2 D5:2 G5:6 B4:2 | E5:2 D5:2 C5:2 B4:2 G4:8 |
 .:2 D4:2 G4:2 A4:2 B4:3 D5 G5:2 A5:2 | F#5:5 E5 D5:2 .:4 A4:4 |
 .:4 E4:2 A4:2 C5:4 B4:2 A4:2 | G4:8 .:4 D4:2 E4:2
"""
BY_DAY = """
 E5!:7 D5 C5:4 E5:2 G5:2 | B4>D5!:6 .:2 B4:4 A4:2 G4:2 |
 C5:4 B4:2 A4:2 E4:3 G4 A4:4 | B4<:8 .:4 A4:2 B4:2 |
 E5!:6 D5:2 C5:3 E5 G5:4 | B4>D5!:5 E5 G5:2 A5!:6 G5~:2 |
 E5:3 C#5:3 A4:2 G4:3 A4:3 C#5:2 | D5:6 .:2 A4:4 D4:4
"""
UNTOLD = """
 B4:8 .:2 G4:2 F#4:2 E4:2 | D4:6 B3:2 D4:4 .:4 |
 E4:2 G4:2 B4:4 C5:6 B4:2 | G4:10 .:2 B3:2 D4:2 |
 A4:6 F#4:2 D4:4 .:4 | E4:5 G4:3 B4:6 G4:2 |
 A4:6 B4:2 C5:4 E5:2 D5:2 | A4:4 C5:2 B4:2 A4:4 D4:4
"""
ECHO = """
 .:10 D4:2 G4:2 B4:2 | .:8 F#4:2 A4:2 D5:3 A4 |
 .:8 G4:4 E4:4 | .:6 G3:2 C4:3 E4 G4:2 A4:2 |
 .:8 G4:4 B4:4 | .:4 A4:2 D5:2 F#5:4 D5:4 |
 C5:4 .:4 A4:2 C5:2 B4:2 G4:2 | .:4 E4:3 D4 C4:4 .:4
"""
SPIN = ['0..1 ..2. 4..3 ..2.', '0.2. 1..3 ..1. 0.2.', '0..2 3..1 4.2. ..1.', '0... 1.2. .3.. 1...']
for n,(name,chords,energy) in enumerate([
        ('An open door',GATE,.43), ('A green hillside',GATE,.63),
        ('The first ascent',SUN,.86), ('At the turn',STRAY,.52),
        ('The wind picks up',SUN,.81),('Together',GATE,.94),
        ('Beyond the valley',GATE,.45)]):
    a=s.section(name,chords,energy,preview=n==2)
    if n==0:
        s.line(a,'harp',THEME,96,.4,-.15,gate=1.13)
        s.line(a,'upright',SPARK,80,.11,.32,0,'Answer',.068,1.08)
        s.fx(a,0,'birds',19,-5,.45)
        s.fx(a,0,'shimmer',22,-9,-.31)
        s.put(a,0,'bow','D5',17,79,.14,-3,'Bed')
    if n in (1,5):
        s.line(a,'pipe',THEME,94,.7,-.11,gate=.989)
        s.line(a,'upright',ECHO,97,.36,.33,0,'Answer')
        if n==5:
            s.line(a,'lute',THEME,90,-.23,-.33,0,'Answer',.042,.91,cents=4)
    if n in (2,4):
        s.line(a,'pipe' if n==2 else 'bass',BY_DAY,94,.85,-.11,0 if n==2 else -12)
        s.line(a,'harp' if n==2 else 'lute',BY_DAY,94,.61,.22,-12 if n==2 else 0,'Answer',.053,.88)
    if n==3:
        s.line(a,'bass',UNTOLD,94,1.11,-.18,gate=.999)
        s.line(a,'upright',UNTOLD,98,-.3,.27,12,'Answer',.041,1.06)
    if n==6:
        s.line(a,'upright',SPARK,89,1.,-.24)
        s.line(a,'bass',ECHO,92,-.42,.19,group='Answer')
    for i in range(8):
        b=a+i
        active=n in (1,2,4,5)
        last=i==7
        root=s.chords[b].pedal
        if n in (0,3,6):
            s.put(b,0,'upright',root+12,12,84,-.24,2.4,'Keys')
            if i%2==0:
                s.put(b,7,'harp',root+19,6,89,.35,1.6,'Keys')
            if n==3 or i>3 and n==0:
                bass(s,b,'oak',[(0,10,0),(11,3.8,12)],-2.7,vel=90)
        if active:
            beat(s,b,cycle(('K... o..v K..k ..R.','K..o ..o. .k.. v..r','K..k .... o.k. v..o','K... o..k ..o. R...'),i),-1)
            hands(s,b,cycle(('s.a. ..S. s.a. ..s.', '..sa s... ..s. a...','S... ..s. s.as ..s.','s.as ..S. ..s. a...'),i),-.6,late=7)
            if n!=1:
                hands(s,b,'...h ..b. ..m. .t.h' if i%2 else 'D..b ..t. d... ..t.',-2.)
                beat(s,b,'.... s... .... s...',-.3)
            bass(s,b,'oak',cycle(([(0,6.,0),(7,3.5,12),(11,4,7)],[(0,4.8,0),(6,2.,12),(8,5.3,0),(14,1.81,0)]),i),
                 .8,anticipate=i%2==1)
            strum(s,b,cycle(('a..u ..D. .xu. d.u.','D..u d... b.u. ..U.'),i),'lute',-2,-.48,52,vel=87)
        if n!=6 or i<4:
            held(s,b,'halo' if n in (0,3) else 'bloom',1 if active else -1,low=51,vel=83)
        if n in (0,3,6):
            arp(s,b,'harp' if n!=0 else 'lute',cycle(SPIN,i),-1.6,.33,52,82,5.9,'Strings')
        else:
            arp(s,b,'harp',cycle(SPIN,i),1.,.51,57,88,5.6)
            if n in (2,5):
                s.chord(b,0,'upright',s.chords[b].stack(56),6.4,86,-.18,-.4,'Keys',.119)
                if i%2==0:
                    s.chord(b,10,'upright',s.chords[b].stack(64)[-2:],4.,75,.28,-1.7,'Keys',.081)
        if i==0 and n in (1,2,4,5):
            drop(s,b,2 if n in (1,4) else 1,-4)
        if last and n in (0,1,3,4):
            lift(s,b,1 if n in (0,3) else 2,-2)
            beat(s,b,'.... .... .t.. .T..',-5)
        if n==6 and i==7:
            s.fx(b,6,'sigh',10,-11,.28)
