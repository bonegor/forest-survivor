"""Warm Ash. Four short verses for a single quiet room. A held breath before the last verse."""
from chart import Score
from motion import arp, held, cycle

score = s = Score('Warm Ash',81,'chill',101,.09,level=-19.2,hall=2.17,space=1.1,Line=.82,
                  Keys=1.71,Strings=1.06,echo=-18)
OLD = 'Emadd9 Cmaj7 G/B Dadd9 Em7 Cadd9 Am7 B7'
FAR = 'Cmaj7 D Em9 Bm Cadd9 G/B Am9 D7'
HOME = 'Em7 D/F# G Am7 C Dsus B7 Emadd9'
DAWN = """
 .:2 B4:3 G4:3 F#4:5 E4:3 | G4:6 E4:2 C4:6 .:2 |
 D4:3 G4:3 A4:2 B4:6 G4:2 | E4:4 F#4:4 A4:6 .:2 |
 B4:3 E5:3 F#5:2 G5:5 F#5 E5:2 | D5:4 G4:3 B4 C5:6 E4:2 |
 E4:3 A4:3 C5:2 B4:4 G4:4 | F#4:6 D#4:2 B3:6 .:2
"""
GLOW = """
 E4:4 G4:2 A4:2 B4:5 G4:3 | F#4:3 A4:3 D5:2 E5:6 D5:2 |
 B4:5 G4 F#4:2 E4:4 .:2 B3:2 | D4:3 F#4:3 B4:2 A4:8 |
 G4:2 C5:2 E5:6 D5:2 B4:4 | D5:3 B4:3 A4:2 G4:6 B3:2 |
 C4:3 E4:3 A4:2 B4:3 C5 A4:2 E4:2 | F#4:8 .:4 G4:2 A4:2
"""
REST = """
 B4:4 E5:3 D5 B4:2 G4:2 E4:4 | A4:5 F#4:3 D4:6 .:2 |
 G4:2 A4:2 B4:2 D5:3 E5:3 D5:4 | C5:6 A4:2 E4:6 .:2 |
 E4:4 G4:4 C5:8 | A4:5 G4:3 E4:4 D4:4 |
 D#4:3 F#4:3 A4:2 B4:5 F#4:3 | E4:12 .:4
"""
for n,(chords,label,line,voice) in enumerate([(OLD,'First light',DAWN,'upright'),
                                             (FAR,'A little further',GLOW,'harp'),
                                             (OLD,'Window open',DAWN,'bass'),
                                             (HOME,'Settle',REST,'upright')]):
    a=s.section(label,chords,[.22,.31,.36,.19][n],preview=n==1)
    s.line(a,voice,line,92,.31,-.12,0,gate=1.06)
    if n==1:
        s.line(a,'upright','.:6 C4:6 G4:4 | A3:4 D4:4 .:8 | .:8 B3:4 D4:4 | .:8 B3:3 D4 F#4:4 | .:8 E4:4 G4:4 | B3:8 .:8 | .:6 A3:2 E4:8 | D4:7 .:9',
               89,2.4,.28,group='Answer')
    if n==2:
        s.line(a,'upright',line,85,.28,.23,12,'Answer',.089,1.21)
    for i in range(8):
        b=a+i
        last=n==3 and i==7
        root=s.chords[b].pedal
        s.put(b,0,'upright',root+12,14.7 if not last else 10.1,78,-.31,1.7,'Keys')
        if not last:
            arp(s,b,'harp' if n!=1 else 'upright',cycle(('...0 ..2. ..1. 0...','0... ..1. .3.. ..2.','..0. 1... 2..1 ...0','.... 0..1 ..2. ....'),i),
                -.33,.39,51,78,6.6,'Strings')
        if n in (1,2) or i in (0,4,6):
            held(s,b,'halo',-.4,77,51,14.8)
        if n==1 or n==2 and i%2==0:
            s.put(b,.06,'oak',root,11.8,81,0,-1.2,'Bass')
        if n==3 and i<6:
            s.put(b,7,'vibes',s.chords[b].stack(61)[1],8.,76,.41,-1.42,'Answer')
        if i==7 and n in (0,2):
            s.fx(b,6,'sigh',9.87,-11,.21)
