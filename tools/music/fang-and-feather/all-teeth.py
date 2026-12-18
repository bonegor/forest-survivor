"""All Teeth. Low bowed metal against a high, open vowel. The last bar drops a beat of drums."""
from chart import Score
from motion import beat, hands, bass, arp, held, drop, lift, cycle

score = s = Score('All Teeth',158,'rock',72,.013,hall=1.76,space=.3,Kit=1.18,Bass=.88,
                  Line=.47,Hands=-1.38,echo=-13.,pump=1.6)
JAWS = 'E5 F E5 Am/E E5 C F E5'
HELL = 'Am F C G/B Am F Dm E7'
WAR = 'E5 Dm/F E5 Csus2 Am G F B7'
SINK = 'Fmaj7 Em7 Dm Am/C F C/E Dm B7'
BITE = """
 E3!:3 . E3' F3~:2 E3 B3<:3 . E3:2 G3:2 |
 F3!:4 C4:3 F3 E3:2 F3:2 C4:3 . |
 E3!:3 . E3' F3:2 E3 D4<:3 . B3:2 G3:2 |
 A3:2 C4:2 B3:3 G3 A3!:5 .:3 |
 E3!:3 E3' . F3:2 E3 B3<:3 . D4:2 E4:2 |
 G4!:3 E4~ C4:4 G3:3 . C4:3 G3 |
 A3:2 F3:2 C4:3 A3 F3:3 . E3 F3 G3 F3 |
 E3!:6 .:2 B2:3 E3 F3:2 E3':2
"""
FIRE = """
 E5!:5 D5 C5:2 B4:3 A4 G4:2 A4:2 |
 C5:5 A4:3 F4:4 .:2 C5:2 |
 G5!:6 E5:2 D5:3 C5 G4:2 C5:2 |
 B4<:6 D5:2 G5:5 .:3 |
 A5!:5 G5 E5:2 C5:3 B4 A4:2 E5:2 |
 F5:3 E5 D5:2 C5:2 A4:4 C5:2 E5:2 |
 D5~:4 A4:2 F4:2 D4:2 F4:2 A4:2 D5:2 |
 G#4<:5 B4:3 E5:5 .:3
"""
FEED = """
 B3:2 E4:2 F4:3 E4 B3:3 . G3:2 E3:2 | A3:3 F3 D3:2 F3:2 A3:2 D4:2 E4:2 F4:2 |
 B3:2 E4:2 F4:3 E4 G4!:3 . E4:2 B3:2 | C4:6 D4:2 G4!:3 . E4:2 D4:2 |
 C4:3 A3 C4:2 E4:2 G4:2 E4:3 D4 C4:2 | B3:4 D4:3 G4 B4!:4 A4:2 G4:2 |
 F4<:6 E4:2 C4:3 A3 F3:2 A3:2 | D#4:3 F#4 B4:2 A4:2 F#4:3 D#4 B3:4
"""
BREATH = """
 F4:6 A4:2 C5:5 E5 D5:2 | B4:6 G4:2 E4:8 |
 D4:4 F4:4 A4:6 G4:2 | E4:6 C4:2 A3:6 .:2 |
 C4:3 F4 A4:4 D5:5 C5:3 | G4:6 E4:2 C4:8 |
 D4:2 A4:2 F5:4 E5:4 D5:4 | D#5:6 F#5:2 A5:3 F#5 D#5:2 B4:2
"""
TRIP = [[(0,2.77,0),(4,.81,12),(5,2.,0),(7,1.,0),(8,3.8,7),(12,1.,0),(14,1.71,0)],
        [(0,3.8,0),(4,2.6,12),(7,1.,0),(8,4.7,0),(13,2.7,7,-4)]]
RISE = [[(0,3.9,0),(4,2.7,7),(7,3.8,12),(11,2.78,0),(14,1.81,0)],
        [(0,6.,0),(6,2.,12),(8,4.,7),(12,3.87,0)]]
MARCH = ['K... Kk.k S... K.k.','K.k. ...k S..K .kk.', 'K... K..k S.k. K..k', 'K.kk ...g S... tTT.']
RACE = ['K..k S..k K.kk S...', 'K.k. S.K. K..k S.kk', 'K..k S..k K.k. Sk.k', 'K.K. S..k Kkk. S..g']
for n,(label,cells,line,player,energy) in enumerate([
    ('The maw',JAWS,BITE,'grind',.91),('Above the smoke',WAR,FEED,'roar',.82),
    ('The furnace',HELL,FIRE,'beam',1.),('Reflections',SINK,BREATH,'hymn',.56),
    ('Snap',JAWS,BITE,'grit',.9),('Blood and iron',WAR,FEED,'grind',.91),
    ('Throat',SINK,BREATH,'organ',.34),('Boil',JAWS,BITE,'grind',.88),
    ('In free fall',HELL,FIRE,'roar',.98),('The last breath',SINK,BREATH,'beam',.87),
    ('Infernal',HELL,FIRE,'beam',1.)]):
    a=s.section(label,cells,energy,preview=n==2)
    s.line(a,player,line,99,.17,-.14,-12 if player=='roar' and n==8 else 0,gate=.87 if line==BITE else .98)
    if line==BITE:
        s.line(a,'grit' if n!=4 else 'grind',BITE,96,2.8,.52,-12,'Answer',.095,.69,cents=-9)
        s.line(a,'hymn', 'B4:11 .:5 | A4:7 F4:5 .:4 | B4:7 D5:6 .:3 | C5:12 .:4 | E5:13 .:3 | G4:13 .:3 | A4:8 C5:6 .:2 | B4:10 .:6',
               89,-.64,-.31,group='Answer')
    if line==FIRE or n==9:
        s.line(a,'grind',line,92,1.42,.34,0 if n==8 else -12,'Answer',.08,.88,cents=-5)
    if n in (1,5):
        s.line(a,'organ',FEED,97,1.7,.3,12,'Answer',.052,.74)
    for i in range(8):
        b=a+i
        end=12 if i==7 else 16
        lean=n==6 or n==3 and i<4
        if not lean:
            beat(s,b,cycle(MARCH if n in (0,3,7,9) else RACE,i),.3,stop=end)
            hands(s,b,cycle(('X.+. x.x. o.X. x.xi', 'x.xi X.+. x.X. o.xi', 'r.X. r.x. r.X. r.x.', 'r.x. o.x. r.x. r...'),i),-.32,stop=end)
            if n in (0,1,3,5,7,9):
                beat(s,b,'B... .... .... ....' if i%2 else 'B... ..t. .... ..T.',-3.,stop=end,pitch=-170)
            bass(s,b,'growl' if line!=BREATH else 'rolling',cycle(TRIP if line==BITE else RISE,i),-.34,stop=end)
            if line!=BITE:
                root=s.chords[b].pedal+12
                for pos in cycle(([0,3,6,8,11,14],[0,2,4,7,10,12,14]),i):
                    if pos>=end:
                        break
                    s.chord(b,pos,'grit',[root-12,root-5],1.61 if pos%4 else 2.26,98,-.53,-2,'Strings',.024)
            arp(s,b,'lute',cycle(('0..0 1..0 2..0 .1..','0.0. ..2. 0..1 3..1'),i),-2.67,.51,51,89,1.5,stop=end)
        else:
            if i>=4 or n==3:
                beat(s,b,'B... .... T... ..t.',-2.2)
                bass(s,b,'swellbass',[(0,13.7,0)],-2.1)
            arp(s,b,'cither','0..2 3..1 ..2. .1..',-1.6,.41,62,88,4.6,'Strings')
            if i in (0,4):
                drop(s,b,6,-3)
        held(s,b,'veil' if n in (2,6,8,10) else 'organ',1.8,86,52,end-.17)
        if i==0 and not lean:
            drop(s,b,4 if line==BITE else 3,-1.7)
        if i==7:
            if n not in (2,5,10):
                beat(s,b,'.... .... .... StTK',-.62)
            lift(s,b,3 if n in (1,6,9) else 4,-2)
