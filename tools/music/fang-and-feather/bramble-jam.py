"""Bramble Jam. A syncopated two-horn stop-time number with a walking turnaround."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Bramble Jam',146,'brass',93,.151,hall=1.14,space=-1.41,echo=-18.7,pump=.81,
                  Kit=.34,Bass=1.1,Line=.66,Strings=1.09,Hands=-.36)
GREEN = 'F#m7 B9 F#m7 B7 Dmaj7 C#m7 Bm7 C#7'
BOOGIE = 'B9 B9 F#m7 F#m7 A7 G#7 C#m7 C#7'
CUT = 'Dmaj7 E6 C#m7 F#m7 B9 C#m7 Bm7 E7'
YELL = """
 F#4!:2 . A4 C#5!:3 . B4:2 A4 F#4~:3 . E4 |
 D#4:2 F#4:2 A4':2 . B4<:3 . F#4':2 .:3 |
 . F#4 A4:2 C#5:3 F#5' E5:2 C#5:2 B4~:3 A4 |
 B4!:3 . A4:2 F#4:2 D#4:4 .:2 C#4 E4 |
 F#4<:4 A4:2 C#5:2 .:3 D5 C#5:2 A4:2 |
 G#4:3 . E4:2 F#4:2 G#4!:3 B4 C#5:2 E5:2 |
 D5:2 B4 . A4:3 F#4 B4:3 . A4':2 .:2 |
 G#4:3 E#4 C#4:2 .:2 .:4 C#4 E4 F4 F#4
"""
STABS = """
 .:3 E4' F#4!:2 . D#4 A4:3 F#4 .:4 | B4<:5 . A4:2 F#4:2 . D#4 F#4:2 A4:2 |
 C#5:2 A4:2 . F#4:2 E4 F#4:4 .:2 A4:2 | E5:3 . C#5:2 A4:2 . C#5 A4:2 F#4:3 . |
 C#5!:3 E5 G5:2 . E5 C#5:3 B4 A4:2 G4:2 |
 G#4:4 .:3 B#4 D#5:2 F#5' . D#5:2 B#4:2 |
 C#5<:6 B4:2 G#4:3 . E4:2 C#4:2 | G#4!:3 B4 C#5:2 .:2 . G#4 B4:2 C#5' .:3
"""
SIDE = """
 A4:4 C#5:3 D5 F#5:4 E5:3 D5 | C#5:3 B4:3 G#4:2 E4:4 .:4 |
 . E4 G#4:2 B4:2 C#5:2 G#4:3 E4 G#4:2 B4:2 | A4:5 G#4 F#4:2 C#4:3 . E4:2 F#4:2 |
 B4<:6 A4:2 F#4:3 D#4 F#4:2 B4:2 | E5:3 C#5 B4:2 G#4:2 E4:4 .:2 G#4:2 |
 B4:3 D5 F#5:4 E5:2 D5:2 A4:3 B4 | G#4:2 B4:2 E5!:3 D5 B4:3 G#4 .:4
"""
FUNK = [
    [(0,2.77,0),(3,1.48,12,-2.14),(5,1.66,0),(7,1.,7),(10,1.34,0),(12,2.76,10),(15,.88,12)],
    [(0,2.,0),(3,1.6,7),(6,2.,10),(8,1.72,12),(11,1.8,7),(14,1.4,0)],
    [(0,3.8,0),(5,1.77,12,2.1),(8,1.,7),(10,1.83,10),(13,1.57,12),(15,.81,10)],
    [(0,2.7,0),(3,.78,12),(6,2.71,0),(10,1,7),(11,1.7,8),(13,1.31,9),(15,.87,10)]]
POCKET = ['K..k S..g ..K. S.gk','K... S.K. k..K S..g','K... Sk.g ..K. S.k.', 'K..k S.g. K..k S..g']
PUSH = ['..xU .x.. ..u. .xU.', '.x.u .xd. .U.. x..u','..U. .x.u .xU. ..xs','..xu .d.. ..u. .sx.']
for n,(label,cells,line,player,energy) in enumerate([
    ('The pickup',GREEN,YELL,'tenor',.97), ('Sax on the fence',BOOGIE,STABS,'sax',.76),
    ('Sun through the canopy',CUT,SIDE,'tines',.84), ('In bloom',GREEN,YELL,'tenor',1.),
    ('Just the pocket',GREEN,None,None,.55),('Call back',BOOGIE,STABS,'balafon',.69),
    ('A mountain of bees',CUT,SIDE,'sax',.88),('One long breath',BOOGIE,STABS,'tenor',.94),
    ('In bloom again',GREEN,YELL,'sax',1.),('At the stile',CUT,SIDE,'tines',.82),
    ('Button', 'F#m7 B9 Dmaj7 C#7',None,None,.85)]):
    a=s.section(label,cells,energy,preview=n==3)
    if line:
        s.line(a,player,line,99,.17,-.16,-12 if player=='tenor' else 0,gate=.77)
    if n in (0,3,7,8):
        s.line(a,'sax' if n!=8 else 'tenor',line,89,1.33,.27,0 if n!=8 else -12,'Answer',.087,.66,cents=4)
    if n in (2,9):
        s.line(a,'tenor',SIDE,96,2.4,.31,-12,'Answer',.05,.86)
    if n in (4,5):
        s.line(a,'upright',""".:3 A4 C#5:2 . E5 F#5:3 E5 C#5:2 A4:2 | F#4:3 A4 B4:3 . D#5:3 C#5 B4:2 A4:2 |
          .:4 C#5:2 E5:2 F#5:2 A5:3 F#5 E5:2 | B4:2 A4:2 F#4:3 . .:4 D#4:2 E4:2 |
          F#4:3 A4 F#5!:4 .:2 E5 C#5 A4:2 F#4:2 | G#4:3 B4 G#5:2 D#5:2 . B4 G#4:3 .:3 |
          B4:6 A4:2 F#4:3 . D4:2 F#4:2 | E#4!:3 G#4 C#5:2 .:2 G#4:4 .:4""" if n==4 else STABS,
               96,.6,.28,group='Answer' if n==5 else 'Line')
    if n==10:
        s.line(a,'tenor','F#3:2 . A3 C#4!:3 . F#4:2 .:6 | B3:3 . .:2 F#3:2 D#3:2 .:6 | D3:2 . A3 D4:2 . C#4 A3:4 .:4 | C#4:3 B3 G#3:2 E#3:2 .:8',
               105,1.,-.12,gate=.7)
    for i in range(len(cells.split())):
        b=a+i
        end=8 if n==10 and i==3 else 11 if i==7 and n in (0,3,6,9) else 16
        lean=n==4 and i<4
        beat(s,b,cycle(POCKET,i),-.46 if lean else .08,stop=end,late=-2)
        hands(s,b,cycle(('xixi X.xi xixi x.+.','x.+i p.xi X.xi xixi','Xix. +.xi x.xi X.xi','x.xi X.ii x.oi X.+.'),i),
              -.37,late=5,stop=end)
        if n!=10:
            hands(s,b,cycle(('...t .b.m ..h. .ct.','D..m ..H. .mbt ..c.'),i),-1.6,late=9,stop=end)
        if n in (1,5,7):
            hands(s,b,'..f. ..s. .... ..s.',-1,stop=end)
        bass(s,b,'rubber' if n in (0,1,4,5,7,8,10) else 'pick',cycle(FUNK,i),.79,stop=end,vel=102,anticipate=i%4==3)
        strum(s,b,cycle(PUSH,i),'chop' if not lean else 'lute',-1.66,-.46,57,end,99,.02)
        if not lean:
            strum(s,b,cycle(('D..x ..s. .u.. ..d.','..U. .xu. x.d. ..s.'),i),'lute',-3.72,.47,54,end,93,.035)
            if n in (2,3,6,8,9):
                held(s,b,'chord',.63,85,54,end-.1)
            else:
                s.chord(b,0,'tines',s.chords[b].stack(52),5,90,.32,-1.37,'Keys')
                if end>11:
                    s.chord(b,10.96,'tines',s.chords[b].stack(57),3.7,83,.26,-1.1,'Keys')
        if i==0 and n not in (1,4,5):
            drop(s,b,1,-2)
        if i==7:
            if end==11:
                beat(s,b,'.... .... ...t gT.S',-1.)
            lift(s,b,4,-4.)
        if n==10 and i==3:
            beat(s,b,'.... .... K... R.g.',-1)
            hands(s,b,'.... .... ..tT .b.H',-.7)
