"""Fox & Firkin. A tune for the traders. Chairs out of the way, everything a little late."""
from chart import Score
from motion import beat, hands, bass, strum, arp, held, drop, lift, cycle

score = s = Score('Fox & Firkin',118,'wood',85,.27,level=-19.2,hall=1.02,space=-1.87,
                  echo=-19.2, Kit=-4, Hands=.1, Strings=1.2, Bass=-1.7)
JIG = 'D Cadd9 G/B D D C G A7'
ROUND = 'G D/F# Em7 A7 D C G D'
TABLE = 'Bm7 F#m7 Em7 D G Em7 Cadd9 Asus'
DRINK = """
 F#4>A4!:2 A4' D5:3 A4:2 F#4:2 E4 D4 E4:2 F#4:2 |
 G4!:3 E4~ C4:2 E4:2 G4:3 A4 C5:2 B4~:2 |
 G4:2 B4:2 D5:3 E5 D5:3 B4 A4:2 G4:2 |
 F#4!:3 E4 D4:2 F#4:2 A4!:3 . F#4:2 G4:2 |
 A4!:2 A4' D5:3 A4:2 F#4:2 E4 D4 E4:2 F#4:2 |
 G4:3 E4 C4:2 G4:2 E5<:4 D5:2 C5:2 |
 B4:3 D5 B4:2 G4:2 D4:3 G4 B4:2 G4:2 |
 A4!:5 G4~ F#4:2 E4:4 .:2 E4 F#4
"""
BOTTOM = """
 G4:4 B4:3 A4 G4:2 A4:2 B4~:2 D5:2 |
 A4!:5 F#4 E4:2 D4:2 E4 F#4 A4:2 F#4:2 |
 E4!:3 F#4 G4:2 E4:2 B4:3 A4 G4:2 E4:2 |
 C#4:2 E4:2 A4:3 B4 A4:4 .:2 G4:2 |
 F#4>A4:3 D5 F#5!:4 E5:2 D5:2 A4:2 F#4:2 |
 E4:3 G4 C5:2 E5:2 G5!:3 E5 D5:2 C5:2 |
 B4:2 G4:2 D4:3 G4 B4:2 A4:2 G4:2 E4:2 |
 D4!:6 F#4:2 A4:3 . D5':2 .:2
"""
SPILL = """
 D5:4 B4:2 F#4:2 A4<:3 B4~ F#4:2 D4:2 |
 C#4:3 E4 F#4:2 A4:2 C#5:6 .:2 |
 E4:2 G4:2 B4:3 A4 G4:2 F#4:2 E4:3 G4 |
 F#4:6 A4:2 D5!:3 E5 F#5:2 A4:2 |
 G4:3 B4 D5:2 G5:2 F#5:3 E5 D5:2 B4:2 |
 E5:2 B4:2 G4:2 B4:2 A4:3 G4 E4:2 D4:2 |
 C4:4 G4:2 C5:2 E5:3 D5 C5:2 G4:2 |
 A4:6 D5:2 E5:3 D5 A4:4
"""
HOP = 'b..u D.xu b..u D.xu','b..u D... b.du .xU.','b... D..u b.x. D..u','a..u ..U. x... D.u.'
for n,(label,cells,line,player,energy) in enumerate([
    ('Two for the road',JIG,DRINK,'lute',.55), ('Step to the left',ROUND,BOTTOM,'bass',.69),
    ('Raise a cup',JIG,DRINK,'pipe',.87), ('At the long table',TABLE,SPILL,'harp',.51),
    ('Under the bench',ROUND,BOTTOM,'lute',.57), ('Another round',TABLE,SPILL,'clay',.74),
    ('The quick step',JIG,DRINK,'pipe',.91), ('Home',ROUND,BOTTOM,'harp',.63)]):
    a=s.section(label,cells,energy,preview=n==2)
    s.line(a,player,line,97,.94,-.12,-12 if player=='bass' else 0,gate=.89)
    if n in (1,2,5,6):
        s.line(a,'lute' if n!=6 else 'harp',line,89,.1,.33,-12 if n in (2,5,6) else 0,'Answer',.095,.59)
    if n in (0,3,4,7):
        s.line(a,'bass' if n in (0,7) else 'harpblow',
               '. | .:9 G4:3 E4:2 C4:2 | . | .:8 D4:3 F#4 A4:2 D5:2 | . | . | .:8 B3:2 D4:2 G4:4 | .:8 E4:4 .:4'
               if n!=3 else '. | .:8 A4:4 F#4:4 | . | .:7 A4:3 F#4:2 D4:4 | . | .:8 G4:2 E4:2 D4:4 | E4:8 | .',
               89,-.75,.41,group='Answer')
    for i in range(8):
        b=a+i
        root=s.chords[b].pedal
        stop=10 if i==7 and n in (1,3,5,7) else 16
        lean=(n in (0,3,4) and i<4) or (n==7 and i>3)
        fifth=7 if s.chords[b].root%12==root%12 else 0
        bass(s,b,'oak',[(0,4.6,0),(7,1.1,12),(8,4.7,fifth),(14,1.58,0)] if i%2 else [(0,6,0),(8,5.6,fifth)],
             .42,stop=stop,anticipate=i%2==1)
        if not lean:
            s.put(b,0,'upright',root+12,4,91,-.17,1.62,'Keys')
            beat(s,b,cycle(('o... R..o o..v R..r','o..v R..r o.o. R.v.'),i),1.2,stop=stop)
            hands(s,b,cycle(('saS. .aS. sas. ..S.', '..s. saS. ..s. s.as'),i),-1.6,late=5,stop=stop)
            hands(s,b,'..k. .w.. ..k. .w.k',-3,stop=stop)
            if n in (2,5,6):
                beat(s,b,'K... .... k... ....',-.3,stop=stop)
        else:
            beat(s,b,'o... ..r. o... .v..',.1,stop=stop)
        strum(s,b,cycle(HOP,i),'lute' if player!='lute' else 'harp',-2,-.53,54,stop,87,.09)
        if n in (1,2,4,5,6):
            arp(s,b,'upright' if n in (1,4,6) else 'harp',cycle(('...1 2..1 ...1 3.2.','..2. 1.0. ..2. 1..0'),i),
                -1.7,.43,52,81,3.8,stop=stop)
        if n in (2,5,6):
            held(s,b,'organ',-3.1,76,51,stop-.5)
        if i in (0,4) and n in (2,5,6):
            drop(s,b,5,-4)
        if stop<16 and n!=7:
            hands(s,b,'.... .... ..Tt b.d.',-.2)
            beat(s,b,'.... .... .... ..R.',.24)
