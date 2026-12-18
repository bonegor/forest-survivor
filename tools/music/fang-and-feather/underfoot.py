"""Underfoot. Left and right hand figures keep crossing the bar as the bass starts again."""
from chart import Score
from motion import beat, hands, bass, arp, held, drop, lift, cycle

score = s = Score('Underfoot',152,'reel',952,.111, Kit=-.6,Hands=1.98,Bass=1.22,Keys=.3,
                  Line=.43, Strings=1.3, space=.42, hall=1.96,echo=-13.6,pump=1.31)
WOOD = 'Bm7 A/B Bm7 F#m7 Gmaj7 Em7 Bm/F# F#7'
HANDS = 'Em7 Bm7 G A D/F# G Em6 F#7'
TOWER = 'G6 A Bm7 D/F# Em7 A G F#7'
HOLE = 'Bmadd9 Bm/A E/G# Gmaj7 D/F# Em7 C#dim F#7'
KNOCK = """
 B3!:2 . D4' .:2 F#4:2 A4!:3 B4 F#4:2 D4:2 |
 E4!:3 F#4 A4:2 E4:2 .:2 D4 E4 C#4:2 A3:2 |
 B3!:2 . D4' .:2 F#4:2 A4!:3 B4 D5:2 B4:2 |
 A4!:3 F#4 E4:2 C#4:2 . C#4 E4 F#4 A4:4 |
 G4:3 F#4 D4:2 B3:2 F#4:3 G4 B4:3 D5 |
 B4:3 A4 G4:3 F#4 E4:3 . B3:2 D4:2 |
 F#4!:2 . A4 .:2 B4:2 D5:3 F#5 D5:2 B4:2 |
 A#4:2 C#5:2 F#4:3 E4 C#4:4 .:4
"""
GRIP = """
 E4:3 G4 B4:3 E5 D5:3 B4 G4:2 E4:2 |
 F#4:2 B4:2 D5:3 B4 F#4:4 .:2 D4:2 |
 G4:3 B4 D5:3 B4 G4:2 F#4:2 D4:3 B3 |
 A3:4 E4:3 A4 C#5:3 B4 A4:3 . |
 F#4:3 D4 F#4:2 A4:2 D5!:3 E5 F#5:2 A4:2 |
 G4<:3 D4 B3:2 G4:2 B4:3 G4 D5:4 |
 E5:2 C#5:2 B4:2 G4:2 E4:3 G4 B4:2 C#5:2 |
 F#5:4 E5:2 C#5:2 A#4:2 F#4:2 C#4:4
"""
UP = """
 B4:2 D5:2 G5!:6 F#5:2 D5:2 B4:2 |
 A4<:5 C#5 E5:2 .:2 C#5:2 A4:4 |
 F#4:3 B4 D5:4 A4:2 B4:2 F#5:4 |
 D5:5 A4 F#4:2 .:2 E4:2 F#4:2 A4:2 |
 G4:2 B4:2 E5:6 D5:2 B4:2 G4:2 |
 E4:5 A4 C#5:2 E5:4 .:2 C#5:2 |
 D5!:3 B4 G4:2 F#4:2 G4:3 B4 D5:2 F#5:2 |
 E5:3 C#5 A#4:2 G4:2 F#4:5 .:3
"""
DOWN = """
 B3:3 D4 F#4:4 B4:6 A4:2 | D4:6 A3:2 B3:4 F#4:4 |
 E4:5 G#4 B4:2 E5:4 .:4 | D5:3 B4 G4:2 F#4:2 D4:4 .:4 |
 A3:4 D4:2 F#4:2 A4:6 D5:2 | B4:6 G4:2 E4:3 F#4 G4:4 |
 E4:3 G4 C#5:5 G4 E4:2 C#4:4 | F#4:5 G4 A#4:2 C#5:4 E5:2 C#5:2
"""
LOGS = ['D..m .tH. .l.t L...','..tD .m.. T.b. .H.c','L..t ..b. ..D. t.h.', '.m.h .b.. c..t H.b.']
POLE = ['K... ..K. S..k ..t.', 'K..k ..g. S..k K..t','K... .kK. S..k ..k.','K.k. ..t. S..g t.T.']
MINES = [
    [(0,2.4,0),(3,2.6,12),(6,2.,0),(8,3.8,7),(12,3.5,0)],
    [(0,5.9,0),(6,1.58,7),(8,2.4,12,2.52),(11,2.6,0),(14,1.6,0)]]
for n,(label,cells,line,player,energy) in enumerate([
        ('Three knocks',WOOD,KNOCK,'balafon',.9),('In a circle',HANDS,GRIP,'mbira',.79),
        ('Open the trap',TOWER,UP,'bass',.99),('Footfall',WOOD,KNOCK,'kalimba',.87),
        ('The shaft',HOLE,DOWN,'vibes',.4),('The rope',HANDS,GRIP,'balafon',.69),
        ('Rising damp',TOWER,UP,'wavelet',1.),('Wrong turning',HOLE,DOWN,'ember',.75),
        ('Overtake',WOOD,KNOCK,'mbira',.89),('More hands',HANDS,GRIP,'bass',.96),
        ('To the light',TOWER,UP,'wavelet',1.)]):
    a=s.section(label,cells,energy,preview=n==2)
    s.line(a,player,line,99,.9,-.08,gate=.94)
    if line==KNOCK:
        s.line(a,'bass' if n!=3 else 'mbira',KNOCK,98,1.82,.31,0,'Answer',.049,.77)
    if line==UP:
        s.line(a,'kalimba' if n!=10 else 'pipe',UP,97,1.54,.34,0 if n!=10 else -12,'Answer',.062,.8)
    if line==GRIP:
        s.line(a,'lute' if n==1 else 'harp',GRIP,94,1.1,.35,0,'Answer',.09,.73)
    if line==DOWN:
        s.line(a,'mbira',DOWN,92,1.17,.43,12,'Answer',.41,.7)
    for i in range(8):
        b=a+i
        end=12 if i==7 and n!=9 else 16
        lean=n==4 or n==5 and i<4
        hands(s,b,cycle(LOGS,i),1 if lean else -.1,stop=end,late=-3)
        if not lean:
            beat(s,b,cycle(POLE if n not in (2,6,9,10) else ['K..k S.K. ..K. S..k','K..K S..g K..k S.t.'],i),stop=end)
            hands(s,b,cycle(['.s.a .s.. as.a .s..','sa.. sa.. sa.s a..s'],i),.14,stop=end,late=5)
            if n not in (0,1,7):
                hands(s,b,'..x. +..i .x.. +.xi',-.72,stop=end)
            bass(s,b,'rubber' if n not in (2,6,10) else 'rolling',cycle(MINES,i),.34,stop=end,anticipate=i==7)
            if i%2==0:
                beat(s,b,'B... .... .... ....',-5)
        else:
            if i==0:
                s.fx(b,0,'smoke',28,-2,.31)
            if i%2==0:
                beat(s,b,'T... ..t. .... ..t.',-1.6,pitch=-356)
            bass(s,b,'oak',[(0,8.5,0),(11,2.66,7)],-1.83)
        # Interlock in groups of six sixteenths, irrespective of the four-beat line.
        for p in range((6-b*16)%6, end, 6):
            s.kitnote(b,p,'wood',84,-.59,.18)
            if p+2<end:
                s.kitnote(b,p+2,'log',88,.54,.27)
        if n!=5:
            held(s,b,'veil' if n in (0,4,8) else 'bloom',1.8 if n in (2,6,10) else -1,low=51,length=end-.03)
        arp(s,b,'harp' if n!=4 else 'upright',cycle(('0..3 ..2. .1.. 2.0.','2..0 ..1. 0..2 ...1'),i),-1.37,-.46,50,91,4.2,'Strings',stop=end)
        if n in (2,6,9,10):
            arp(s,b,'balafon',cycle(('...1 .2.. 3.2. ..1.','0..2 .1.. 4.3. .2..'),i),-.37,.52,57,88,2.26,stop=end)
        if i==0 and not lean:
            drop(s,b,3 if energy>.91 else 2,-2.1)
        if i==7:
            if end<16:
                hands(s,b,'.... .... .... HtbD',.57)
                beat(s,b,'.... .... .... t..T',-.27)
            lift(s,b,1 if n in (1,5,8,9) else 4,-2.)
