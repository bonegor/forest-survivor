"""Gilded Leaves. The title tune returns in full daylight, with horns and a second ending."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Gilded Leaves',128,'brass',123,.092,level=-17.5, Kit=-2.24,Hands=-1,
                  Line=.47,Bass=-1.24,space=1.3,hall=1.82,echo=-14.53)
HILL = 'G D/F# Em7 Cadd9 G/B Am7 D7sus G6'
GOLD = 'Cmaj7 G/B Am7 D7 Em7 C Dsus D'
HOME = 'Em7 Bm7 C G/D Am7 G/B C D7'
THEME = """
 G4!:2 A4:2 B4:2 D5!:3 E5 D5:4 .:2 |
 A4:5 F#4 G4:2 A4:4 .:2 D4:2 |
 E4:4 G4:2 A4:2 B4!:5 A4 G4:2 |
 E4:3 G4 C5:4 E5:4 .:2 G4:2 |
 G4!:2 A4:2 B4:2 D5:3 E5 G5!:4 F#5:2 |
 E5:3 D5 C5:3 B4 A4:4 .:4 |
 D4:2 G4:2 A4:2 C5:2 D5!:4 A4:4 |
 B4<:3 D5 G5!:8 .:4
"""
COLOUR = """
 E5:4 G5:3 E5 D5:3 C5 B4:2 G4:2 | D5:6 B4:2 G4:4 .:2 D4:2 |
 E4:2 A4:2 C5:4 E5:3 D5 C5:2 A4:2 | F#4:3 A4 D5:3 E5 F#5:4 .:4 |
 G5!:2 F#5:2 E5:3 B4 G4:2 B4:2 D5:2 E5:2 | E5:4 C5:3 B4 G4:6 A4:2 |
 A4:3 D5 G5:4 E5:3 D5 A4:4 | F#4:4 A4:4 D5:6 .:2
"""
PORCH = """
 B4:5 G4 F#4:2 E4:4 G4:2 A4:2 | B4:6 F#4:2 D4:4 .:4 |
 E4:2 G4:2 A4:4 B4:3 D5 C5:2 B4:2 | D5:6 G4:2 B4:4 .:2 G4:2 |
 A4:2 B4:2 C5:2 D5:2 E5:4 A4:4 | B4:3 D5 G5:3 E5 D5:3 B4 G4:4 |
 C5:3 G4 E4:2 G4:2 C5:4 E5:4 | D5:6 C5:2 A4:3 F#4 D4:4
"""
for n,(label,cells,line,player,energy) in enumerate([
    ('The standard',HILL,THEME,'brass',.92),('The way home',GOLD,COLOUR,'pipe',.76),
    ('The road behind',HOME,PORCH,'upright',.45), ('One more hill',GOLD,COLOUR,'lute',.76),
    ('Gilded leaves',HILL,THEME,'pipe',.97), ('Leave the gate open',HILL,THEME,'harp',.52)]):
    a=s.section(label,cells,energy,preview=n==0)
    s.line(a,player,line,98,.64,-.11,gate=.93)
    if n in (0,1,3,4):
        s.line(a,'sax' if n in (0,4) else 'tenor',line,91,.83,.33,-12,'Answer',.037,.83)
        if n==0:
            s.line(a,'pipe',line,88,.43,-.31,0,'Answer',.031,.91,cents=4)
    if n in (2,5):
        s.line(a,'vibes',line,82,-1.7,.32,0,'Answer',.125,.84)
    for i in range(8):
        b=a+i
        end=12 if i==7 and n!=5 else 16
        lean=n==2 or n==5
        if not lean:
            beat(s,b,cycle(('K..k S... K..k S..g','K... S.K. ..k. S.T.','K..k S... ..K. S..g','K.K. S..g K..t S.g.'),i),
                 -.61,stop=end)
            hands(s,b,cycle(('s.as .aS. s.as ..s.','S..a s.s. ..s. sa..'),i),-.16,late=4,stop=end)
            hands(s,b,'...h ..b. ..m. .t.h' if i%2 else 'D..b ..t. d... ..t.',-2.,stop=end)
            strum(s,b,cycle(('a..u ..D. .xu. d.u.','D..u d... b.u. ..U.'),i),'lute',-2,-.48,52,end,88)
            bass(s,b,'pick' if n in (0,4) else 'oak',
                 [(0,5.67,0),(6,2.,12),(8,3.8,7),(12,3.76,0)],.74,stop=end)
        else:
            s.put(b,0,'upright',s.chords[b].pedal+12,12,86,-.24,2.4,'Keys')
            if i>=4 and n==2:
                beat(s,b,'B... .... T... ..t.',-4.1,pitch=-206)
                bass(s,b,'oak',[(0,8.35,0),(10,5.5,7)],-1.6)
        arp(s,b,'harp' if n!=5 else 'upright',cycle(('0..1 ..3. 4..1 ..2.','0..3 ..2. .1.. 2.0.'),i),
            -.43,.41,55,91,4.87,'Strings' if lean else 'Keys',stop=end)
        held(s,b,'halo' if lean else 'bloom',1.38,88,51,end-.14)
        if i==0 and not lean:
            drop(s,b,3 if n in (0,4) else 5,-2.14)
        if i==7 and not lean:
            beat(s,b,'.... .... .... StTK',-3.1)
            lift(s,b,1,-4)
