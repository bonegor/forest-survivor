"""Diamond Dust. Liquid breaks in B flat minor. A tiny glass cell gradually turns into the melody."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Diamond Dust',172,'jungle',394,.026,pump=1.38,hall=2.14,space=1.81,
                  Kit=.94,Bass=1.12,Line=.68,echo=-11.54,Keys=-.6)
SKATE = 'Bbm9 Ab Gbmaj7 Ebm9 Bbm9 Ab Gbsus2 Ab'
THAW = 'Gbmaj7 Ab Bbm7 Db/F Gbmaj7 Ebm7 F7sus F7'
MIRROR = 'Dbmaj9 Ab/C Bbm7 Fm7 Gbmaj7 Db/F Ebm9 Absus'
GLASS = 'Ebm7 Gbmaj7 Bbm9 Ab Ebm7 Gbmaj7 Db F7'
CELL = """
 F5!:3 . Bb4:3 C5 Db5:3 F5 .:2 C5:2 |
 Eb5:5 C5:2 . Ab4:4 .:2 Bb4:2 |
 Db5~:4 Bb4:2 F4:2 Gb4:6 Ab4:2 |
 F4<:3 Gb4:3 Bb4:2 Db5:4 .:4 |
 F5!:3 . Bb4:3 C5 Db5:3 F5 .:2 Ab5:2 |
 Eb5:3 C5:3 Ab4:2 Bb4:4 C5~:4 |
 Db5:3 Gb5 F5:3 Db5 Ab4:6 .:2 |
 C5!:4 Eb5:2 F5:2 Eb5:3 C5 .:2 Ab4:2
"""
SKY = """
 Bb4:2 Db5:2 F5!:7 Eb5 Db5:2 Bb4:2 |
 C5<:6 .:2 Eb5:3 F5~ Ab5:4 |
 F5!:8 .:2 C5:2 Db5:2 Eb5:2 |
 F5~:3 Eb5 Db5:4 Ab4:5 .:3 |
 Bb4:2 Db5:2 F5!:7 Gb5 Ab5:2 Bb5:2 |
 Gb5!:6 F5:2 Eb5:4 Db5:4 |
 Eb5:3 F5 Gb5^:6 F5:2 C5:4 |
 A4!:3 Bb4 C5:4 .:4 F4:2 A4:2
"""
SLOW = """
 Ab4:4 F4:2 Db4:2 C5:8 | Eb5:6 C5:2 Ab4:4 .:4 |
 F4:3 Bb4:5 Db5:6 C5:2 | Ab4:6 .:2 C5:2 Ab4:2 F4:4 |
 Gb4:2 Ab4:2 Bb4:4 F5:6 Eb5:2 | Db5:7 Ab4 F4:4 Db4:4 |
 F4:2 Gb4:2 Bb4:3 Db5 F5:6 Eb5:2 | Ab4:8 .:3 Eb4 F4:2 Ab4:2
"""
SPLIT = """
 Gb4:3 F4 Eb4:2 Bb4:2 F5:2 Eb5:2 Db5:3 Bb4 |
 Ab4:4 Bb4:3 Db5 F5:4 .:2 Eb5:2 |
 Db5:2 C5:2 Bb4:3 F4 Bb4:3 C5 Db5:2 F5:2 |
 Eb5:3 Ab4 C5:4 .:4 Ab4:2 Bb4:2 |
 Gb4<:3 F4 Eb4:2 F4:2 Bb4:3 Db5 F5:2 Eb5:2 |
 Bb4:2 Db5:2 F5:3 Eb5 Db5:2 Gb5:2 F5:2 Db5:2 |
 Ab4:6 F4:2 Ab4:4 Db5:4 |
 C5:2 A4:2 F4:3 C5 A4:4 .:4
"""
AMEN = ['K... S..g ..K. S...', 'K..p S... .gK. S..k','K... S..g ..K. S.g.', 'K.k. S... k.Kg S.a.']
ROLL = [[(0,6.52,0),(7,2.51,12),(10,5.8,0,-1.7)],
        [(0,3.8,0),(4,5.7,12,2.7),(10,5.85,0)],
        [(0,9.93,0),(10,2.6,7),(13,2.95,12,-2.14)],
        [(0,3.85,0),(4,1.96,12),(6,2.,0),(8,5.93,0),(14,1.78,0)]]
SHARDS = ['..2. .1.. ..32 .1..','0..1 ..3. 4..1 ..2.','..2. 4..3 ..2. ..02','0..3 ..1. ..2. 3...']

for n,(title,cells,mel,lead,dynamic) in enumerate([
    ('Over the ice',SKATE,CELL,'vibes',.83), ('Sun dogs',MIRROR,SLOW,'tines',.75),
    ('First light',THAW,SKY,'wavelet',1.),('Ice shelf',GLASS,SPLIT,'ember',.88),
    ('In the still pool',MIRROR,SLOW,'upright',.3),('Snowblind',GLASS,SPLIT,'vibes',.68),
    ('Blue hour',SKATE,CELL,'beam',.97), ('Tilt',THAW,SKY,'wavelet',1.),
    ('Echo chamber',GLASS,SPLIT,'tines',.68),('Two horizons',MIRROR,SLOW,'bloom',.81),
    ('Broken glass',THAW,SKY,'beam',1.),('Whiteout',SKATE,CELL,'vibes',.95)]):
    a=s.section(title,cells,dynamic,preview=n==2)
    s.line(a,lead,mel,99,.9,-.08,-12 if lead=='bloom' else 0,gate=.98)
    if n in (0,1,3,6,9,10,11):
        s.line(a,'wavelet' if n in (0,1,9,11) else 'vibes',mel,93,.7,.27,0 if n!=3 else -12,
               'Answer',.049,.93,cents=5)
    if n in (2,7):
        s.line(a,'vibes',""".:10 Gb4:2 Db5:2 Eb5:2 | .:6 Ab4:2 C5:2 Eb5:2 C5:4 |
            .:8 F4:2 Ab4:2 Bb4:2 C5:2 | Db5:6 .:2 F4:2 Ab4:2 Db5:2 Ab4:2 |
            .:8 F4:4 Bb4:4 | .:8 Eb4:2 F4:2 Gb4:2 Bb4:2 |
            C5:4 .:3 F4 Bb4:4 .:4 | .:8 F5:2 Eb5:2 C5:2 A4:2""",97,1.3,-.38,group='Answer')
    if n in (4,5,8):
        s.line(a,'wine' if n==4 else 'bow',mel,91,-.32,.48,0,'Answer',.08,1.12)
    for i in range(8):
        b=a+i
        end=12 if i==7 and n not in (0,1,6,11) else 16
        lean=n==4 or n==5 and i<4
        if not lean:
            beat(s,b,cycle(AMEN,i) if n!=8 else 'K... ..pg S..k ..K.',stop=end)
            hands(s,b,cycle(['X.xi x.x. xixi x.+.','X.x. p.xi X.x. o.xi','Xixi x.xi x.x. xix.','X.+. x.x. x.xi +.x.'],i),
                  -.23,stop=end,late=-1)
            if n not in (1,8):
                hands(s,b,'..sa ..as ..sa ..as',-.62,stop=end,late=5)
                if i%2==1:
                    beat(s,b,'.... ..a. ...a ..g.',-4.1,stop=end)
            if n in (2,6,7,10,11):
                hands(s,b,'r... ..r. r... ..r.',-3.,stop=end)
            bass(s,b,'rolling' if n in (2,6,7,10,11) else 'swellbass',cycle(ROLL,i),
                 0,stop=end,anticipate=i%4==3)
            if n in (3,7,8,11):
                strum(s,b,'..u. .s.. ..u. .s..','chordcut',-1.6,-.46,58,end,91,.01)
        else:
            if i>=4 or n==5:
                beat(s,b,'K... .... R... ..p.',-4.2)
                bass(s,b,'round',[(0,14.61,0)],-2.7)
            if i==0:
                s.fx(b,0,'shimmer',27,-3.1,-.28)
        held(s,b,'halo' if lean else 'chord',1.6 if not lean else -.2,low=51,length=end-.19)
        arp(s,b,'vibes' if n in (4,5,9) else 'tines',cycle(SHARDS,i),-.2,.55,61,92,3.51,stop=end)
        if n!=5:
            arp(s,b,'upright' if lean else 'kalimba',cycle(('0..3 ..1. ..2. .1..','..02 .... 1..4 ..3.'),i),
                -1.51,-.47,55,89,4.2,'Strings',stop=end)
        if i==0:
            drop(s,b,3 if dynamic>.89 else 2,-2.2)
        if i==7:
            if n in (1,5,9):
                lift(s,b,5,-2.8)
            elif end<16:
                beat(s,b,'.... .... .... Sa.g',-.37)
            lift(s,b,3 if n in (1,5,6,9) else 4,-3.1)
