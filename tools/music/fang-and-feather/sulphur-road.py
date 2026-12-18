"""Sulphur Road. Cross-rhythm against a straight four, with the low bell on beat three."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Sulphur Road',168,'dance',417,.018,hall=1.97,space=.54,pump=1.62,echo=-13,
                  Kit=.64,Hands=-.5,Bass=1.15,Strings=.85)
EMBER = 'Dm C Bbmaj7 A7 Dm/F Gm6 Bb A'
HEEL = 'Gm7 Dm/F C/E A7 Dm Gm A7sus A7'
RIVER = 'Bb F C Dm Bb C Dm A7'
ASH = 'Gm9 F/A C Bbmaj7 Gm9 Dm/F Em7b5 A7'
TREAD = """
 D4!:2 A4 D5 F5:3 E5 D5:2 A4:2 F4:3 E4 |
 G4!:3 C5 E5:2 D5:2 C5:3 A4 G4:2 E4:2 |
 F4:2 Bb4 D5 F5:3 D5 A4:3 Bb4 D5:2 F5:2 |
 E5!:2 C#5:2 A4:3 G4 E4:2 A4:2 C#5:2 E5:2 |
 D5:2 A4 F4 D4:2 A4:2 D5!:3 E5 F5:3 A5 |
 G5:2 F5:2 E5:3 D5 Bb4:3 G4 E4:2 G4:2 |
 F4:3 Bb4 D5:2 F5:2 A5!:3 G5 F5:2 D5:2 |
 C#5:2 D5 C#5 A4:3 E4 A4:4 .:4
"""
FRAY = """
 G4:3 Bb4 D5:3 G5 F5:3 D5 Bb4:2 A4:2 |
 F4:2 D4:2 A4:3 D5 F5:4 E5:2 D5:2 |
 C5:3 G4 E4:3 G4 C5:2 E5:2 G5:2 E5:2 |
 C#5:6 Bb4 A4 G4:3 E4 C#4:2 E4:2 |
 F4!:2 A4:2 D5:3 E5 F5:3 D5 A4:2 F4:2 |
 Bb4<:3 D5 G5:2 F5:2 D5:3 Bb4 G4:2 D4:2 |
 E4:2 A4:2 D5:2 E5:2 G5:3 E5 D5:2 A4:2 |
 C#5:3 E5 A5:3 G5 E5:4 .:4
"""
OPEN = """
 F5!:3 D5 Bb4:4 D5:3 F5 G5:2 A5:2 |
 A5<:6 G5:2 F5:4 .:4 |
 E5:3 D5 C5:2 G4:2 C5:3 E5 D5:2 C5:2 |
 D5!:5 E5 F5:2 A4:4 .:2 F4:2 |
 Bb4:3 D5 F5:3 D5 Bb4:2 D5:2 F5:2 G5:2 |
 E5:6 D5:2 C5:4 .:2 G4:2 |
 A4!:3 D5 F5:4 E5:3 F5 D5:2 A4:2 |
 C#5:2 E5:2 G5:3 F5 E5:6 .:2
"""
LULL = """
 D4:2 G4:2 Bb4:6 A4:2 G4:2 D4:2 | F4:6 A4:2 C5:6 A4:2 |
 E4:3 G4 C5:4 E5:4 G5:4 | F5:6 .:2 D5:6 C5:2 |
 Bb4:2 A4:2 G4:4 F4:4 D4:4 | F4:3 A4 D5:7 E5 F5:4 |
 E5:3 D5 Bb4:2 G4:2 E4:4 Bb4:4 | A4:8 C#5:5 .:3
"""
TRANCE = ['K... K... K... K...', 'K... K..p K... K...', 'K... K... K..k K...', 'K... K... K..g K..k']
PALMS = ['x.+. x.x. x.o. p.xi','..o. x.x. x.+. x.o.','X.x. p.o. x.xi +.x.','..o. x.xi ..+. p.x.']
FALL = [
    [(0,1.8,0),(2,1.8,0),(5,1.37,12),(6.5,1.4,0),(8,1.87,7),(10,1.7,0),(13,1.1,12),(14,1.81,0)],
    [(0,1.89,0),(2,1.75,0),(5,1.,7),(6,2.,0),(9,1.,12),(10,1.9,0),(12,1.68,7),(14,1.77,0)]]
STROKE = ['D..x .uD. x.u. d.u.', 'b.u. d.xu D..u .xU.', 'D..u .xU. d.u. d.xu', 'b.u. D.xu .uD. x..u']
for n,(label,cells,line,player,energy) in enumerate([
    ('Hot coals',EMBER,TREAD,'lute',.88),('Anvil',HEEL,FRAY,'grit',.79),
    ('From below',RIVER,OPEN,'beam',1.),('Backdraft',EMBER,TREAD,'pulse',.91),
    ('Still breathing',ASH,LULL,'upright',.4),('The hammer',HEEL,FRAY,'lute',.78),
    ('Floodgates',RIVER,OPEN,'wavelet',1.), ('Flicker',ASH,LULL,'veil',.59),
    ('Heels first',EMBER,TREAD,'lute',.84),('Leap',HEEL,FRAY,'ember',.96),
    ('Break through',RIVER,OPEN,'beam',1.),('Running out',EMBER,TREAD,'grind',.91)]):
    a=s.section(label,cells,energy,preview=n==2)
    s.line(a,player,line,99,.9,-.08,-12 if player in ('grind','grit') else 0,gate=.86)
    if line==OPEN:
        s.line(a,'lute',OPEN,97,1.1,.29,-12,'Answer',.049,.77)
    elif line==TREAD:
        s.line(a,'grit' if n!=11 else 'lute',TREAD,95,-.47,.36,0 if n==11 else -12,'Answer',.07,.62)
    elif line==FRAY:
        s.line(a,'harp' if n!=1 else 'lute',FRAY,98,1.1,.37,0,'Answer',.063,.78)
    else:
        s.line(a,'cither' if n==4 else 'upright',LULL,91,.38,.42,0,'Answer',.13,1.02)
    for i in range(8):
        b=a+i
        end=12 if i==7 and n not in (2,6,9,10) else 16
        lean=n==4 or n==7 and i<4
        if not lean:
            beat(s,b,cycle(TRANCE,i) if n not in (1,5,8) else 'K..k ..K. S..k .t.K',stop=end)
            if n not in (1,5,8):
                beat(s,b,'.... S... .... S...',-.73,stop=end,late=5)
            hands(s,b,cycle(PALMS,i),-.6,stop=end)
            hands(s,b,cycle(('h..D ..mc ..t. H.b.','D..m .tH. .mbt ..c.'),i),.63,late=6,stop=end)
            bass(s,b,'rolling' if n in (2,6,10) else 'buzz',cycle(FALL,i),-.24,stop=end,anticipate=i==7)
            strum(s,b,cycle(STROKE,i),'lute',-3.1,-.53,54,end,93,.049)
            if n in (1,3,5,9):
                arp(s,b,'chop','0.2. .1.3 .0.. 2.3.',-.2,.48,51,91,1.71,'Strings',stop=end)
        else:
            beat(s,b,'B... .... T... ..t.',-5.27,pitch=-430)
            if n==7 or i>3:
                bass(s,b,'oak',[(0,10,0),(12,3,7)],-1.6)
            if i==0:
                s.fx(b,0,'smoke',28,-3,-.24)
        if n!=8:
            held(s,b,'hymn' if line==OPEN else 'cloud',.3 if lean else 1.48,low=51,length=end-.13)
        arp(s,b,'harp',cycle(('0..3 ..2. .1.. 2.0.','2..0 ..1. 0..2 ...1'),i),-1.,.51,55,94,3.8,stop=end)
        if i%2==0:
            s.kitnote(b,8,'bell',80,.31,-3.27,-810)
        if i==0 and not lean:
            drop(s,b,3 if energy>.91 else 1,-2.61)
        if i==7:
            if end<16:
                hands(s,b,'.... .... .... HtbD',.16)
                beat(s,b,'.... .... .... St.T',-.47)
            else:
                lift(s,b,5,-2.9)
            lift(s,b,3 if n in (1,5,9) else 4,-2.)
