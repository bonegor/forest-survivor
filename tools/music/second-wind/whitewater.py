"""Frostfell — piano, glass and bowed octaves above a running drum & bass break."""
from score import Score

S = Score('Whitewater', 175, 'E minor', 212, 24, room=1.89, game=-15.9)
S.add('Drop', 'piano', db=-2.14, pan=-.08, hall=.32, echo=.112, group='Melody')
S.add('Ripple', 'ice', db=-7, pan=.12, hall=.31, echo=.28, group='Melody')
S.add('Slide', 'glacier', db=-4.14, group='Melody', hall=.27, echo=.165, duck=1.69)
S.add('North', 'strings', db=-4.03, group='Melody', pan=-.21, hall=.41)
S.add('Ice', 'chime', db=-12.5, pan=.15, hall=.47)
S.add('Lights', 'dust', db=-7, pan=.17, hall=.3, duck=6)
S.add('Cloud', 'aura', db=-8, duck=6.4)
S.add('Lake', 'drive', db=-1.1, duck=5.1)
S.add('River', 'growl', db=-1.7, duck=5.4)
S.add('Snow', 'key', db=-6.5, pan=-.22, echo=.22)
S.add('kit', 'drums', db=-4, hall=.127)
S.add('break', db=-4.7, hall=.16)
S.add('hat', db=-17, pan=-.24, hall=.09)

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
        S.kit(b, 'chh' if not peak else 'ride','X+X.X+xo' if i%2 else 'X+x+Xox.',92)
        S.kit(b, 'ohh',[6] if i%2 else [14],95)
        S.kit(b, 'kick',([0,10],[0,6,11],[0,9,10],[0,3,11])[i%4],112)
        if i in (0,2,5):
            S.kit(b,'snare',[7.16],56)
        if i%4==0 and peak:
            S.kit(b,'crash2',[0],106)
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
            S.pulse('middle',b,c,'02352.3.' if i%2 else '0.323.4.',91,50)
            S.note('viola',b,0,16,c.voice(53)[1],100)
        if i in (0,4):
            S.note('Ice',b,0,7,c.root(81),102)
        if kind=='rise' and i>=4:
            S.hits('march',b,'X.+.x.+.X.x.xxxx' if i==7 else 'X.+.x.+.x.+.x.+.',68+i*4)
        if i==7:
            S.rest('kit', b, start=8)
            if peak:
                S.rest('clap',b,start=8)
            S.fill(b,8,kind='break',roll='k.gsSgkS' if peak else 'sgS..gS.')
            for t,drum in ((8,'kick'),(10,'snare'),(11,'kick'),(12,'snare'),(14,'tom_hi'),(15,'tom_mid')):
                if peak or t<14:
                    S.kit(b,drum,[t],96 if t%2 else 109)
        elif i==3:
            S.rest('kit',b,start=12)
            S.kit(b,'snare',[12],112)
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
# The top voice keeps the shape of the waterfall. Let the glass fall
# between piano phrases, then stretch the same intervals into a cello tune.
S.add('Undertow', 'cello', db=-4.1, pan=.21, hall=.41, group='Melody')
S.answers('Ripple',0,"""
-:8 E6:3 -:1 B5:4 | -:12 A5 E5 | -:6 G5:4 E5:4 - |
-:8 A5:3 F#5:1 D5:4 | -:8 E5:4 G5:4 | -:6 C6:4 A5:3 G5:1 E5 |
B5:5 -:9 B4 | -:6 D5:5 F#5:1 A5:4
""",95)
S.rest('Lights', 2, 2)
S.rest('Cloud', 8, 4)
S.rest('North', 12, 4)
S.line('Undertow',8,"""
E3:11 G3:1 B3:4 | D4:6 -:2 B3:4 G3:4 | C4:6 E4:4 D4 C4:4 | B3:9 -:3 F#3 A3 |
G3:6 E3:6 G3:4 | A3:7 B3:1 D4:8 | C4:6 A3:6 E3:4 | F#3:8 B2:4 -
""",108,gate=.99)
S.rest('Drop',16,3)
S.rest('Snow',19,3)
S.answers('Drop',24,"""
E4:4 G4:3 B4:1 -:4 G4:4 | -:4 C4 E4 A4:4 E4:4 | E4:10 -:4 F#4 |
D4:4 A4:3 D5:1 F#4:8 | G4:5 B4:1 C5:6 -:4 | C5:4 E5:3 A4:1 C5:4 A4:4 |
G4:6 B4:6 E5 D5 | A4:6 F#4:4 D4:4 -
""",101,gate=1.09)
S.rest('Lights',26,2)
S.rest('North',28,2)
S.rest('Slide',32,2)
S.rest('Ripple',32,5)
S.rest('Snow',34,4)
S.rest('Ripple',40,4)
S.rest('Drop',44,2)
S.rest('Cloud',48,6)
S.rest('Snow',50,2)
S.rest('North',52,2)
S.line('Undertow',48,"""
G3:8 B3:6 E4 | D4:6 G3:6 -:4 | C4:10 B3:4 A3 | F#3:8 D4:6 - |
E4:8 D4:6 C4 | A3:8 F#3:8 | E3:6 A3:8 B3 | B3:9 -:7
""",96)
# Thin the break for a single bar. Pick up on the offbeat before the drop.
for part in ('Lake','break','hat','cello','River','snap','Lights'):
    S.rest(part,63,start=4)
S.rest('Slide',64,2)
S.rest('Snow',68,4)
S.rest('North',72,2)
S.rest('Ripple',74,4)
S.rest('Slide',80,6)
S.rest('North',88,4)
S.rest('Drop',92,4)
S.rest('Ripple',96,4)
S.rest('Slide',100,2)
S.rest('Lights',104,6)
S.rest('North',108,4)
S.rest('Cloud',111)
S.pocket(('break','snap'), 4, 5, grid=1)
# The flute plays across the spaces in the break. Air and piano
# lead the first ice floe, with the wider synth saved for the drop.
S.add('Stream', 'flute', db=-4.81, pan=.17, hall=.39, echo=.149, group='Melody')
S.rest('North',24,2)
S.rest('Slide',26)
S.rest('North',38)
S.rest('River',39,start=8)
S.rest('Lights',39,start=8)
S.rest('Lights',64,2)
S.rest('North',66,2)
S.rest('Slide',68,2)
S.rest('Ripple',79)
S.rest('Slide',91)
S.rest('North',98,2)
S.line('Stream',25,"""
-:10 E5:4 G5 | B5:5 A5:1 G5:4 F#5:2 E5:4 | D5:8 -:8
""",102)
S.line('Stream',38,'E5:4 G5:4 B5:4 A5 G5 | F#5:6 D5 -:8',103)
S.line('Stream',48,"""
-:16 | -:8 B4:4 G4 A4 |
E5:7 D5:1 C5:3 B4:1 A4:4 | B4:8 -:4 B4 D5 |
E5:4 G5:7 E5:1 B4:4 | D5:4 F#5:6 A5:2 D5:4 |
C5:4 B4:2 A4:6 -:4 | B4:6 -:10
""",94)
S.line('Stream',64,"""
-:6 E5 G5:4 B5:4 | A5:5 G5:1 E5 C5:6 - |
B4:7 E5:1 G5:4 F#5 E5 | D5:4 A5:6 F#5:2 -:4
""",101)
S.phrase('North','Undertow',lag=-10)
S.phrase('Stream',stress=(-2,1,3,-4),lag=-8)
S.phrase('Slide',stress=(4,0,2,-3),lag=-5,connected=.99)
S.phrase('Ripple',breath=2,lag=5,connected=.96)
S.pocket(('Drop',), 3)
S.shape(-.2,-1.7,-.6,.4,.7,-.5,-3.3,-1.7,.45,-.5,-.4,.85,1.15,-.3)
S.shape(-.4,.2,.1,.6,-.2,0,-1.4,-.9,.7,-.3,.25,.25,.1,.1,group='Drums')
S.shape(0.4, 0, 1.25, 3.03, .94, .5, -1.6, -.25, 2.72, .15, 5.95, 2.03, 1.57, 1.6, group='Melody')
S.mix = {'Melody': 1.85, 'Room': -.86, 'Bass': -.45, 'Harmony': -.4}
