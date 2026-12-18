"""Outfox. A double cut on the D is answered by the low recorder in bar four."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Outfox',164,'reel',137,.071, hall=1.46, space=.37, pump=1.12, Kit=-.55, Hands=-1.9, Strings=.7)
CHASE = 'Dm9 G Fmaj7 C/E Dm7 G Bbadd9 C'
HOOK = """
 A4>D5!:3 . F5:2 E5~:2 D5:3 A4 G4:2 A4~:2 |
 B4!:3 A4~ G4:4 .:2 D5:2 B4:3 A4 |
 C5:3 A4 C5:2 D5:2 F5!:3 E5~ D5:2 C5~:2 |
 G4:3 E4~:5 .:4 G4:2 A4:2 |
 A4>D5!:3 . F5:2 E5~:2 D5:3 C5 A4:2 C5:2 |
 B4:2 G4:2 . D5:3 B4:2 A4~:2 G4:3 F4 |
 F4>Bb4!:4 A4:2 G4:2 F4:3 D4 F4:2 G4:2 |
 E4:4 .:2 G4:2 A4<:3 G4 F4:2 E4:2
"""
CHASE_BACK = """
 .:8 D4:2 A4:3 G4 F4:2 | .:9 G4:3 D4:2 G4:2 |
 .:8 C5:3 A4 G4:2 F4:2 | E4:3 G4 A4:2 G4 D4 E4:3 G4:2 .:3 |
 .:8 F4:2 E4:2 D4:2 A3:2 | D4:2 .:6 D4:4 B3:2 D4:2 |
 .:8 D4:4 C4:2 Bb3:2 | C4:3 D4 E4:2 G4:2 A4:4 .:4
"""
RUN = (
 [(0,2.7,0),(3,2,12),(6,2.,0),(9,2.63,7),(12,1.63,0),(14,1.87,12,-2)],
 [(0,3.8,0),(5,1.65,7),(7,1.8,0),(10,2,12),(13,2.81,0)],
 [(0,2.7,0),(3,2,12),(6,2.,0),(8,1.77,0),(11,2.8,7),(14,1.68,0)],
 [(0,4.7,0),(6,1.92,12),(8,3.1,0),(12,1.65,0),(14,1.71,0)],
)
BREAK = ('K..k S..g ..K. S.k.', 'K... S.K. .k.g S..k', 'K..k S..g K..k S.k.', 'K... S.k. K.kg S.g.')
PICK = ('b..u d.u. b..x d.u.', 'b..d ..U. x.u. d.u.')
RILL = ('0..1 ..2. 4..3 ..2.', '0..2 .1.. 3.2. ..1.')


def chase(key='pipe', double=False, first=False):
    a = s.section('On the scent' if first else 'The double cut', CHASE, .96, preview=first)
    s.line(a,key,HOOK,104,2.4,-.085,gate=1.006)
    s.line(a,'wavelet' if key=='pipe' else 'pipe',HOOK,96,-1,.21,0,'Answer',.071,.91,cents=6)
    s.line(a,'lute',CHASE_BACK,88,-2.4,-.31, group='Answer')
    if double:
        s.line(a,'clay',HOOK,91,-1.9,-.24,12,'Answer',.027,.83,cents=-8)
    for i in range(8):
        b = a+i
        end = i==7
        stop = 12 if end else 16
        beat(s,b,cycle(BREAK,i),stop=stop)
        hands(s,b,cycle(['X... x.xi p.xx +.x.', 'X.x. ..xi x.xi x.o.', 'X.i. x.x. i.X. .ix.', 'X.xi p.x. x.+. x...'],i),-1,stop=stop)
        hands(s,b,'..sa ..sa s.as ..s.',-1,stop=stop)
        hands(s,b,'...h ..b. ...t .b.t' if i%2 else 'D..m ..t. d..c ..T.',-3,late=5,stop=stop)
        bass(s,b,'rolling',cycle(RUN,i),stop=stop,anticipate=i in (3,7))
        strum(s,b,cycle(PICK,i),'lute',-4.1,-.48,55,stop=stop)
        arp(s,b,'harp',cycle(RILL,i),-1,.53,low=55,stop=stop)
        held(s,b,'bloom',.7,length=stop-.13)
        if i in (0,4):
            drop(s,b,3 if not i else 1,-1.1 if not i else -4.7)
        if i==3:
            beat(s,b,'.... .... .... .gtT',-2)
        if end:
            beat(s,b,'.... .... .... StTK',-1)
            lift(s,b,1)


HUNT = 'Dm7 Dm7 G/D C Dm7 F G C'
PIPER = """
 D4>A4!:3 G4 F4:2 D4:2 .:4 D4 F4 G4 A4 |
 C5:3 A4~:3 G4:2 F4:3 E4~ D4:2 F4:2 |
 B4<:6 A4:2 G4!:3 . F4:2 D4:2 |
 E4:4 G4 A4 G4:2 E4:5 .:3 |
 A4!:3 G4 F4:2 D4:2 C5:3 A4:2 G4 F4:2 |
 C4>F4:3 G4 A4:3 C5 F5!:4 E5~:3 D5 |
 B4:3 G4 D4:2 G4:2 A4~:3 B4 D5:2 B4:2 |
 C5!:4 G4:2 E4:2 .:3 A4 G4:2 E4:2
"""
OAKS = 'Bbmaj7 C Am7 Dm7 Bb6 C/E G7 Asus'
ABOVE = """
 D5:6 F5:2 A5!:5 G5~ F5:2 |
 E5:4 . G4:3 C5:5 D5 E5:2 |
 G5!:6 E5:3 C5 A4:4 G4:2 |
 F4:3 A4:3 D5:2 .:4 A4:2 D5:2 |
 D5>F5:6 G5~:2 D5:6 .:2 |
 E5<:4 G5:2 E5:2 C5:2 G4:3 C5:3 |
 B4:3 D5:3 G5:2 F5^:6 D5:2 |
 E5:6 .:2 D5:3 E5 .:2 A4:2
"""
RIVER = 'G6 A7 Dm C/E Fmaj7 G Em7 A7'
THREAD = """
 G4>D5!:3 . B4:2 G4:2 E5:3 D5 B4:2 G4:2 |
 A4:3 G4~ E4:2 C#4:2 .:4 E4:2 G4:2 |
 F4:3 A4:2 G4 F4:2 D4:6 A3:2 |
 C4:3 D4 E4:2 G4:2 C5:3 B4~ G4:3 E4 |
 F4:2 A4:2 C5:2 E5:2 F5~:3 C5 A4:2 G4:2 |
 G4>B4:3 D5 G5:2 D5:2 B4:3 A4 G4:4 |
 G4:3 B4 E5!:4 D5:2 B4:2 G4:2 E4:2 |
 C#4:5 .:3 E4 G4 A4:2 C#5:2 E5:2
"""
STEPS = 'Dmadd9 C/D G/D Dm7 Bbmaj7 C/E Dm9 A7'
STILL = """
 D4:8 .:4 E4:2 F4:2 | G4:8 E4:6 D4:2 |
 B3:6 D4:2 G4:4 .:4 | A4:10 .:2 E4:2 F4:2 |
 D4:3 F4:5 A4:6 G4:2 | E4:4 G4:4 C5:8 |
 A4:3 D5:5 F5:6 E5:2 | C#5:9 .:3 A4:2 G4:2
"""


def path(opening=False, late=False):
    a = s.section('Brushfire' if opening else 'Along the creek' if late else 'The hunt',HUNT,.82 if opening else .73)
    s.line(a,'pipe' if opening else 'lute' if not late else 'ember',PIPER,100,1,-.12)
    if opening or late:
        s.line(a,'lute' if opening else 'bass',PIPER,95,-1,.29,0 if opening else -12,'Answer',.07,.88)
    if not opening:
        s.line(a,'pipe',""".:8 D5:3 C5:2 A4:3 | . | .:10 D5:2 B4:2 G4:2 | .:8 G4:2 E4:2 C4:4 |
            .:8 D5:6 .:2 | C5:6 .:2 A4:4 .:4 | .:8 G4:2 B4:2 D5:4 | E5:4 .:4 G5:3 E5 D5:2 C5:2""",
               93,.8,.39,group='Answer')
    for i in range(8):
        b=a+i
        end=12 if i==7 else 16
        beat(s,b,cycle(['K..k S... ..K. S.g.', 'K... S.K. ..gk S.k.', 'K..k S..g K..k S...', 'K... S.K. K... S..g'],i),
             -.7,stop=end)
        hands(s,b,cycle(['L... ..T. .h.m ..c.', '.t.. ..d. ...H .h.c'],i),-1)
        if i>=2 or opening:
            hands(s,b,cycle(['x.xi X.x. x.x. o.i.', 'x... x.xi +.x. x.p.'],i), -1.6,stop=end)
        bass(s,b,'rubber' if not opening else 'pick',cycle(RUN,i+1),-.6,stop=end)
        arp(s,b,'cither' if late else 'lute','0..1 ..2. 0.1. .3..' if i%2 else '0..2 ..1. 0..3 ..2.',-3.1,-.46,58,98,2.4,'Strings')
        arp(s,b,'harp',cycle(RILL,i),.2,.41,49,94,4.7)
        if opening or i>=4:
            held(s,b,'cloud',1.,length=end-.4)
        if i==0:
            drop(s,b,3 if opening else 2)
        if i==7:
            beat(s,b,'.... .... .... tT.K',-1)
            lift(s,b,4)


def canopy(quiet=False):
    a = s.section('Out of sight' if quiet else 'Over the weir',OAKS,.64 if quiet else .85)
    s.line(a,'clay' if quiet else 'pipe', ABOVE,96,1.52,-.09,-12 if quiet else 0)
    s.line(a,'vibes' if quiet else 'wavelet', ABOVE,97,-2.5,.24, -12,'Answer',.08,1.02)
    for i in range(8):
        b = a+i
        end=11 if i==7 else 16
        beat(s,b,cycle(['K... ..gk S... ..K.', 'K..k .... S..g K.g.'],i) if i<4 else cycle(BREAK,i),-.6,stop=end)
        hands(s,b,'X.x. p.x. x.xi +.xi',-2,stop=end)
        hands(s,b,'..sa ..as ..sa ..as',-2,stop=end)
        bass(s,b,'swellbass',[(0,5.61,0),(6,2.,12),(8,5.88,0),(14,1.6,0)],.1,stop=end,anticipate=True)
        held(s,b,'chord',2.,low=49,length=end-.24)
        if i%2==0:
            strum(s,b,'a... ..b. ..U. x.u.','lute',-2,-.33,58,stop=end)
        arp(s,b,'harp',cycle(('0.2. 3..1 ..2. .1..','0..1 .2.. 32.1 0.2.'),i),0,.41,60,92,4.1)
        if i>=4:
            arp(s,b,'pulse','..1. 3..2 .0.. 2.3.',-4,-.48,54,93,1.67)
        if i==0:
            drop(s,b,1)
        if i==7:
            beat(s,b,'.... .... ...g ttS.',-1)
            lift(s,b,3)


def stream(mark):
    a = s.section(['Downstream','The ford','Leap the fence'][mark],RIVER,[.87,.74,1][mark])
    s.line(a,['wavelet','lute','pipe'][mark],THREAD,101,1.2,-.12)
    s.line(a,['pipe','bass','ember'][mark],THREAD,93,.2,.27,0 if mark!=1 else -12,'Answer',.061,.78)
    for i in range(8):
        b=a+i
        end=11 if i==7 else 16
        beat(s,b,cycle(('K... S..k K..g S.K.','K..k S.K. ..kg S..k','K... S.K. K..k S.g.','K..k S..g K.k. S...'),i),stop=end)
        hands(s,b,'x.x. o.xi x.x. +.xi' if i%2 else 'X..i ..x. x..i o.x.',-1,stop=end)
        hands(s,b,'D..m ..H. t..h ..b.' if i%2 else 'D..b ..t. d.c. .t.b',-2,stop=end)
        bass(s,b,'pick' if mark!=1 else 'rubber',cycle(RUN,i+2),stop=end)
        strum(s,b,cycle(PICK,i+1),'lute' if mark!=1 else 'upright',-3,-.55,55,stop=end)
        arp(s,b,'harp',cycle(RILL,i),.2,.38,low=51,stop=end)
        if mark!=1:
            held(s,b,'bloom',1.8,length=end-.12)
            hands(s,b,'..sa ..sa ..sa ..Sa',-3,stop=end)
        if not i:
            drop(s,b,1 if mark!=1 else 2)
        if i==7:
            if mark==2:
                beat(s,b,'.... .... ...t T...',-.4)
                s.fx(b,12,'sigh',3.9,-4)
            else:
                beat(s,b,'.... .... ...s g.K.',-1)
                lift(s,b,2)


def breath():
    a=s.section('Tracks in the grass',STEPS,.41)
    s.line(a,'harp',STILL,97,1.4,-.21,12)
    s.line(a,'bass',STILL,94,3,.18,0,'Answer',.081)
    s.fx(a,0,'birds',24,-7,.6)
    for i in range(8):
        b=a+i
        arp(s,b,'lute',cycle(('0..2 ..1. 0..2 ..1.','0..1 .2.. .30. 1.2.'),i),-2,.35,53,85,4.7,'Strings')
        held(s,b,'halo',1.41,low=53)
        if i>=2:
            bass(s,b,'round',[(0,13.4,0)],-3)
            hands(s,b,'..s. ..sa ..s. ..as',-1)
        if i>=4:
            beat(s,b,'K..k .... o..k ....',-1.)
        if i==7:
            lift(s,b,5)
            lift(s,b,1)


path(opening=True)
path()
canopy()
chase(first=True)
stream(0)
breath()
path(late=True)
stream(1)
canopy(quiet=True)
chase(key='wavelet')
chase(double=True)
stream(2)
