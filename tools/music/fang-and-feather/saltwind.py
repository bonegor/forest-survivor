"""Saltwind. A wheel of three, three and two beneath a held C sharp."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Saltwind',156,'dust',434,.091, hall=1.47,space=.2, Line=1.1, Hands=1.2,
                  Keys=.4, Strings=-1.1, Bass=.1, echo=-13, pump=1.32)
DUNE = 'C# D/C# C# Bm F#m D Bm C#7'
HEAT = 'F#m D A C#7 F#m E D C#7'
CARAVAN = 'Bm7 F#m/A D C#7 Bm7 F#m E C#'
LAKE = 'Dmaj7 A/C# E Bm D F#m Bm C#7'
FLARE = """
 C#5!:3 . D5 E#5 F#5~:2 E#5:3 D5 C#5:2 G#4:2 |
 A4!:3 B4 C#5:2 D5:2 A4:3 F#4 .:2 B4:2 |
 G#4>C#5:3 . D5 E#5 G#5:2 E#5:3 D5~ C#5:2 G#4:2 |
 B4<:6 A4:2 F#4:3 D4 .:2 B3:2 |
 C#4>F#4!:3 C#5 A4:2 G#4:2 F#4:3 A4~ C#5:2 F#5:2 |
 D5:3 E5 F#5:2 A5:2 F#5:3 E5 D5:2 A4:2 |
 B4:2 D5:2 F#5:2 E5:2 D5:3 B4 A4:2 F#4:2 |
 G#4:3 E#4 C#4:4 .:3 G#4 B4:2 D5:2
"""
SAND = """
 C#4!:3 G#4 C#5:2 B4:2 A4:3 G#4 F#4:2 C#4:2 |
 D4:3 F#4 A4:3 B4 A4:2 .:2 F#4:2 G#4:2 |
 A4<:5 G#4 E4:2 C#4:3 E4~ A4:2 C#5:2 |
 G#4:3 E#4 D4:2 C#4:2 .:4 G#3:2 C#4:2 |
 A4!:4 G#4:2 F#4:2 C#5:3 B4~ A4:2 F#4:2 |
 G#4:3 B4 E5:3 C#5 B4:3 G#4 E4:2 C#4:2 |
 D4!:3 A4 D5:2 F#5:2 E5 D5 C#5:2 A4:3 F#4 |
 E#4<:6 .:2 G#4:3 E#4 C#4:2 B3:2
"""
TWIST = """
 B4:2 F#4 B4 D5!:3 E5 F#5:2 D5:3 C#5 B4:2 |
 A4:3 F#4 C#4:2 F#4:2 A4:4 .:2 C#5:2 |
 D5!:3 A4 F#4:2 A4:2 D5:2 E5:2 F#5:3 D5 |
 C#5!:6 .:2 E#5:2 F#5:2 G#5:2 E#5:2 |
 F#5:3 E5 D5:2 B4:2 F#4:2 B4 C#5 D5:3 B4 |
 C#5:3 B4 A4:2 F#4:2 C#4:5 D4 E4:2 |
 E4>G#4:3 B4 E5:2 G#5:2 E5:3 C#5 B4:2 E4:2 |
 E#4!:3 F#4 G#4:2 B4:2 G#4:3 E#4 C#4:4
"""
GLASS = """
 F#4:6 A4:2 D5:6 E5:2 | C#5<:4 G#4:2 A4~:2 E4:8 |
 E4:3 B4 G#4:2 E4:2 B4:6 E5:2 | D5:4 B4:4 F#4:5 .:3 |
 A4!:3 F#4 D4:4 A4:4 B4:4 | C#5:7 B4 A4:4 G#4:4 |
 F#4:4 B4:2 C#5:2 D5:5 F#5 E5:2 | E#5:7 D5 C#5:5 .:3
"""
BOOTS = ['K..k ..K. S..k ..K.', 'K... ..k. S.K. ..gk','K..K .gk. S..k K..g','K..k ..K. S..g ..K.']
CUT = ['K..k S.K. ..k. S.K.', 'K... S.kg K..k S..g','K.k. S.K. ..K. S..k','K..k S..g ..K. S.k.']
PEDAL = [[(0,2.4,0),(3,2.3,12,-2.1),(6,2.,0),(9,2,7),(11,2.8,0),(14,1.8,12)],
         [(0,4.7,0),(6,1.5,12),(8,2.81,0),(11,2.3,12),(14,1.7,0)]]
DRIFT = ['0..1 ..3. 1..0 ..2.','0..3 ..2. .1.. 01.2','2..1 ..0. 1..3 .2..','0.23 ..1. ..2. .1..']
for n,(label,cells,line,player,energy) in enumerate([
        ('A spark in the sand', DUNE, FLARE,'lute',.92),('In the lee',HEAT,SAND,'bass',.74),
        ('Long shadows', CARAVAN,TWIST,'cither',.88),('Mirage',DUNE,FLARE,'wavelet',1.),
        ('Salt pan',LAKE,GLASS,'clay',.34),('On the ridge',HEAT,SAND,'lute',.77),
        ('Spinning dust',CARAVAN,TWIST,'pipe',.87),('Open sky',DUNE,FLARE,'pipe',1.),
        ('Heat haze',LAKE,GLASS,'ember',.63),('Close pursuit',HEAT,SAND,'wavelet',.95),
        ('Wildfire',DUNE,FLARE,'lute',1.)]):
    a=s.section(label,cells,energy,preview=n==3)
    s.line(a,player,line,99,.9,-.08,-12 if n==4 else 0,gate=.86 if player in ('cither','lute') else .99)
    if n in (0,2,3,6,7,9,10):
        s.line(a,'lute' if player in ('wavelet','pipe') else 'pipe',line,92,1.77,.28,-12 if n in (2,3,7) else 0,
               'Answer',.049,.77,cents=4)
    if n in (1,5,9):
        s.line(a,'harp',""".:8 F#4:3 G#4 A4:2 C#5:2 | D5:4 .:4 A4:2 D5:2 F#5:4 | . |
             .:8 G#4 E#4 D4 C#4 G#3:4 | . | .:9 G#4:3 B4:2 E5:2 | . | .:4 G#4:2 E#4:2 D4:2 C#4:6""",
               91,1,-.4,group='Answer')
    if n in (4,8):
        s.line(a,'wine' if n==4 else 'bass',GLASS,88,1.1,.29,12 if n==4 else 0,'Answer',.098)
    for i in range(8):
        b=a+i
        end=11 if i==7 and n not in (2,5,9) else 16
        lean=n==4 or n==8 and i<4
        if not lean:
            beat(s,b,cycle(CUT if n in (2,3,7,9,10) else BOOTS,i),stop=end)
            hands(s,b,cycle(['D..t ..H. .mbt H.h.', 'D..m .hB. .t.h ..Cc','D..c ..T. H.mh b.t.','D.d. t.T. .mhd .t.b'],i),
                  .68,late=-2,stop=end)
            hands(s,b,cycle(['..xs .ax. ..s. x.sa','s..i S.x. sa.s .i..'],i),-.37,late=9,stop=end)
            if n in (0,2,3,6,7,9,10):
                hands(s,b,'X..i ..+. x.xi ..o.' if i%2 else 'x.ix ..x. ..x. +.xi',-.8,stop=end)
            bass(s,b,'buzz' if n in (3,7,9,10) else 'rubber',cycle(PEDAL,i),.17,stop=end,anticipate=i==7)
            arp(s,b,'mbira' if n!=3 else 'lute',cycle(DRIFT,i),1.2,-.55,53,92,1.76,'Strings',stop=end)
            if i>=4 or n in (3,7,9,10):
                strum(s,b,'...u ..D. ...x ..U.' if i%2 else 'b..x ..U. x..d ..U.','lute',-2,.51,54,end,93,.042)
        else:
            hands(s,b,'D..m ..H. ...t ..h.',-2.6)
            if n==8 or i>3:
                beat(s,b,'K... ..p. o... ..k.',-2.2)
                bass(s,b,'round',[(0,7.6,0),(8,6.6,12)],-2.4)
            if i==0:
                s.fx(b,0,'smoke',28,-3,-.24)
        if n!=2:
            held(s,b,'cloud' if lean or i%2 else 'bloom',.6 if lean else .13,low=55,length=end-.03)
        arp(s,b,'harp',cycle(('0..3 ..2. .1.. 2.0.','2..0 ..1. 0..2 ...1'),i),-1.6,.41,52,94,4.8,stop=end)
        if not i and not lean:
            drop(s,b,3 if energy>.9 else 2,-2.6)
        if i==7:
            if end<16:
                hands(s,b,'.... .... ...t Cb.D',-.3)
                beat(s,b,'.... .... .... tT..',-.46)
            else:
                beat(s,b,'.... .... .... .gtt',-3)
            lift(s,b,3 if n in (2,6,9) else 4,-1.7)
