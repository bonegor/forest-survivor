"""Frostfell — piano, glass and bowed octaves above a running drum & bass break."""
from score import Score

S = Score('Whitewater', 175, 'E minor', 212, 24, room=1.89, game=-15.9)
S.add('Drop', 'piano', db=-2.3, pan=-.09, hall=.41, echo=.14, group='Melody')
S.add('Ripple', 'ice', db=-7, pan=.12, hall=.31, echo=.28, group='Melody')
S.add('Slide', 'glide', db=-4, group='Melody', echo=.13, duck=2.2)
S.add('North', 'strings', db=-4, group='Melody', pan=-.14, hall=.41)
S.add('Ice', 'chime', db=-12.5, pan=.15, hall=.47)
S.add('Lights', 'dust', db=-7, pan=.17, hall=.3, duck=6)
S.add('Cloud', 'aura', db=-8, duck=6.4)
S.add('Lake', 'drive', db=-1.1, duck=5.1)
S.add('River', 'growl', db=-1.7, duck=5.4)
S.add('Snow', 'key', db=-6.5, pan=-.22, echo=.22)
S.add('kit', 'drums', db=-7.6, hall=.1)
S.add('break', db=-3.4, hall=.16)
S.add('hat', db=-15.2, pan=-.21, hall=.11)

PIANO = """
E5:3 G5:1 B5:4 -:1 A5:3 G5 E5 | C5:3 B4:1 A4:4 -:2 C5 B4 A4 |
B4:3 E5:1 F#5:2 G5 -:1 B5:3 G5 E5 | D5:6 E5:2 F#5:3 D5:1 A4:4 |
G4:2 B4:1 D5:1 E5:5 D5:1 B4 D5 G5 | E5:4 C5:3 B4:1 A4:6 - |
G4 B4 E5 G5 B5:3 G5:1 E5 D5 | F#5:3 A5:1 D5:2 A4 F#4:3 A4:1 D5:4
"""
TIDE = """
G5:7 E5:1 D5:4 B4 E5 | C5:6 A4:2 E5:3 D5:1 C5 B4 |
B4:4 -:2 E5 F#5:3 G5:1 B5:4 | A5:8 -:3 F#5:1 G5 A5 |
B5:6 G5:2 E5:3 D5:1 B4:4 | C5:6 E5:2 G5:3 E5:1 C5 D5 |
E5:5 B5:1 A5 G5:3 F#5:1 E5 G5 | F#5:8 -:4 D5 E5
"""
HIGH = """
G5:3 B5:1 D6:3 E6:1 B5:4 G5 E5 | A5:4 G5 E5 C5:6 E5 |
G5:4 -:2 E5 B5:3 A5:1 G5 F#5 | A5:4 D6:4 F#5:4 -:4 |
B5:7 A5:1 G5:3 B5:1 D6:4 | C6:6 B5:2 A5:4 E5 G5 |
B5:3 G5:1 E5:3 G5:1 B5:3 A5:1 F#5 D5 | A5:6 F#5:2 D5:4 -:4
"""
ICE = """
B4:4 E5 F#5 G5:6 E5 | D5:6 G4:2 A4:4 B4:4 |
A4:4 E5:4 D5:4 B4 A4 | B4:10 -:2 G4 A4 |
B4:4 D5:4 E5:6 G5 | F#5:6 A5:2 D5:4 A4:4 |
C5:4 B4 A4 E5:3 D5:1 C5 B4 | F#4:6 A4:2 B4:4 -:4
"""
RUSH = 'Cmaj7 Am7 Em7 D Cmaj7 Am7 Em D'
FALL = 'Em G Am7 Bm7 C D Am Bm'
BREAKS = ('x.........x..+..','X.....+...x....+','X........xx.....','X..+......x..x..')


def burst(label, changes, kind):
    start = S.cursor
    for b,i,c in S.block(label, changes):
        peak = kind in ('race', 'high')
        if not i:
            S.hits('crash',b,[0],103 if peak else 82)
            S.hits('down',b,[0],103, 70, length=26)
            if b and kind in ('race','rise','high'):
                S.hits('sweep',b-2,[0],107, 81,length=33.9)
        S.note('Cloud',b,0,16,c.voice(52),107 if peak else 95,1)
        if kind in ('snow','melt'):
            S.pulse('harp',b,c,'0.2435.2',85,lo=47,gate=2.4)
            S.strum('Snow',b,0,10,c.voice(58),91)
            S.note('cello',b,0,15,c.bass(39),93)
            if i>=4 or kind=='melt':
                S.low('Lake',b,c,[(0,13),(14,2,7)],90,gate=.98)
                S.drums(b,'X.....+...x.....','........X......g','x+xoXgxo',105,kind='break',tone=29)
            continue
        S.drums(b,BREAKS[i%4] if kind!='rise' else 'X..+..x..x..x...',
                '....X..g....X.g.' if i%2 else '....X...g...X..o', 'XoX+XgXoXoX+XgXo', 114,kind='break',tone=29)
        S.kit(b, 'snare', [4,12] if i!=7 else [4],109)
        S.kit(b, 'chh' if not peak else 'ride','xoX+X+Xo',88)
        S.kit(b, 'ohh',[6] if i%2 else [14],90)
        S.kit(b, 'kick',[0,10],115)
        if i%2:
            S.hits('snap',b,[5.5,7.5,13.5],82,51)
        if peak:
            S.hits('wash',b,[6] if i%2 else [0],94,49)
            S.hits('clap',b,[4,12],95)
        low = 'River' if peak or kind=='rise' else 'Lake'
        S.low(low, b, c, (
            [(0,9),(10,4),(14,2,12)], [(0,6),(6,3,7),(9,2,12),(11,5)],
            [(0,9),(9,2,7),(11,3),(14,1,7),(15,1,12)], [(0,5),(5,5,12),(10,6)]
        )[i%4],108,lo=28,gate=.99)
        for t in ((2,6,9,14) if i%2 else (0,3,6,11)):
            S.note('Lights',b,t,3.8,c.voice(57),103 if peak else 86)
        S.pulse('Snow',b,c,'.243.2.3' if i%2==0 else '.235.43.',94,55,gate=1.3)
        if kind in ('race','high','rise'):
            S.pulse('bows',b,c,'02352.3.' if i%2 else '0.323.4.',92,50)
            S.note('viola',b,0,16,c.voice(53)[1],100)
        if i in (0,4):
            S.note('Ice',b,0,7,c.root(81),102)
        if kind=='rise' and i>=4:
            S.hits('march',b,'X.+.x.+.X.x.xxxx' if i==7 else 'X.+.x.+.x.+.x.+.',68+i*4)
        if i==7:
            S.fill(b,8,kind='break',roll='k.gsSgkS' if peak else 'sgS..gS.')
        elif i==3:
            S.fill(b,12,kind='break',roll='Sg.k')
    return start


a=burst('The edge',RUSH,'flow')
S.line('Drop',a,PIANO,112,gate=1.24)
S.line('Ripple',a,PIANO,92)
a=burst('Into the current',FALL,'melt')
S.line('Drop',a,ICE,101,gate=1.35)
S.line('North',a+4,ICE.split('|',4)[-1],103,octave=-1)
a=burst('Spray',RUSH,'rise')
S.line('North',a,TIDE,103)
S.line('Drop',a,TIDE,106,gate=1.34,octave=-1)
a=burst('Whitewater',RUSH,'race')
S.line('Slide',a,TIDE,109)
S.line('North',a,TIDE,106,octave=-1)
S.line('Drop',a,PIANO,89,gate=1.22)
a=burst('Ice floes',RUSH,'high')
S.line('North',a,HIGH,101)
S.line('Slide',a,HIGH,106,octave=-1)
S.line('Ripple',a,HIGH,100)
a=burst('Beneath the ice',FALL,'flow')
S.line('Ripple',a,ICE,110,octave=1)
S.line('Drop',a,ICE,106,gate=1.3)
a=burst('A still lake',FALL,'snow')
S.line('Drop',a,ICE,99,octave=1,gate=1.31)
S.line('North',a+4,ICE.split('|',4)[-1],86)
a=burst('Daybreak',RUSH,'melt')
S.line('Drop',a,PIANO,102,gate=1.29)
S.line('Ripple',a+4,PIANO.split('|',4)[-1],92)
a=burst('Headlong',RUSH,'race')
S.line('North',a,TIDE,110)
S.line('Slide',a,TIDE,102,octave=-1)
a=burst('Under the bridge',FALL,'flow')
S.line('Ripple',a,ICE,106,octave=1)
S.line('North',a,ICE,103)
a=burst('The falls',FALL,'rise')
S.line('Drop',a,ICE,108,gate=1.22)
S.line('Slide',a,ICE,101,octave=1)
a=burst('Updraft',RUSH,'high')
S.line('North',a,HIGH,103)
S.line('Slide',a,HIGH,107)
S.line('Drop',a,PIANO,92,octave=-1,gate=1.28)
a=burst('Aurora',RUSH,'race')
S.line('Slide',a,TIDE,112)
S.line('North',a,TIDE,110,octave=-1)
S.line('Ripple',a,HIGH,97)
a=burst('The far bank',RUSH,'flow')
S.line('Drop',a,PIANO,111,gate=1.26)
S.line('North',a,TIDE,94,octave=-1)
S.mix = {'Melody': 1.65, 'Room': -.25}
