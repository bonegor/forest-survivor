"""Abyss — a low G riff with breaks for the drums and a wide half-time chorus."""
from score import Score, Chord

S = Score('Black Glass', 168, 'G minor', 528, 32, room=1.28, game=-15.8, mix=-11.8)
S.add('Basalt', 'metal_rhythm', db=-3.4, duck=1.5)
S.add('Blade', 'glide', db=-3.5, pan=.06, hall=.26, echo=.15, group='Melody')
S.add('Silver', 'strings', db=-3.4, pan=-.13, hall=.37, group='Melody')
S.add('Ash', 'horn', db=-4.5, pan=.14, group='Melody')
S.add('Iron', 'punch', db=-6, pan=.21, hall=.26)
S.add('Night', 'piano', db=-4.9, pan=-.11, echo=.23, group='Melody')
S.add('kit','drums',db=-2.3,hall=.14)
S.add('kick', db=-2)
S.add('growl', db=-2, duck=3.1)
S.add('felt', db=-3)
S.add('anvil', db=-14, pan=.32, echo=.165)
S.add('snare', db=-7.6, pan=.17)
S.add('Drift','aura',db=-7.4,duck=4)
S.add('Lens','spark',db=-7.3,pan=.24,hall=.31,echo=.18)

CUT = """
G4:2 G4:1 Ab4:1 G4:2 -:1 D5:3 C5:2 Bb4 G4 | Ab4:3 G4:1 F4:2 Eb4 C5:3 Bb4:1 Ab4 G4 |
G4:3 D5:1 G5:4 -:2 D5 F5 D5 | Eb5:3 D5:1 C5:3 Bb4:1 A4:4 -:4 |
G4:2 Bb4:1 C5:1 D5:3 Bb4:1 G4:6 - | Eb5:3 D5:1 C5 Bb4 C5:3 Eb5:1 G5:4 |
F5:4 Eb5 D5 C5:3 D5:1 Eb5 F5 | F#5:6 D5:2 A4:3 F#4:1 G4:4
"""
MIRROR = """
D5:5 Bb4:1 C5 D5:4 G5:4 | Ab5:6 G5:2 F5:3 Eb5:1 C5:4 |
D5:4 -:2 Bb4 G4:4 D4:4 | F#4:6 A4:2 D5:4 A4:4 |
Bb4:3 G4:1 G5:4 D5:4 Bb4:4 | C5:3 G4:1 Eb5:4 C5:4 G4:4 |
Ab4:4 C5:3 D5:1 Eb5:4 C5:4 | A4:3 F#4:1 D4:4 D5:6 -
"""
SHINE = """
G5:7 D5:1 Eb5:3 D5:1 Bb4:4 | C5:3 D5:1 F5:4 A5:6 G5 |
D5:6 Bb4:2 G4:3 Bb4:1 D5 F5 | G5:9 -:1 Bb5 G5 D5 |
Eb5:4 G5:2 Bb5:2 C6:4 Bb5 G5 | A5:3 C6:1 F5:4 C5:4 F5:4 |
G5:4 Eb5:4 C5:4 Bb4 C5 | D5:6 F#5:2 A5:4 -:4
"""
SHARDS = """
G4 Bb4:1 D5:1 G5 D5 G5:1 A5:1 Bb5 G5 D5 | Ab5 Eb5 C5 Ab4:1 G4:1 Ab4 C5 Eb5 C5 |
D5:2 G5:1 A5:1 Bb5 G5 F5:1 Eb5:1 D5 Bb4 G4 | A4:3 D5:1 F#5:2 A5 D6:4 -:4 |
D5:1 G5:1 D5:1 Bb4:1 G4:1 Bb4:1 D5:1 G5:1 Bb5:3 G5:1 D5 G5 | Eb5:3 G5:1 C6:4 G5:3 Eb5:1 C5 Eb5 |
Ab5:2 Eb5:1 Ab5:1 G5 F5 Eb5 C5 Ab4 C5 | D5:4 F#5:3 A5:1 D6:4 -:4
"""
A = 'Gm Ab Gm D Gm Cm Ab D'
B = 'Eb F Gm Gm Eb F Cm D'
RIFF = [(0,1,1),(1,1,1),(3,2,0),(6,2,1),(8,1,1),(9,1,1),(11,2,0),(14,2,1)]
HOOK = [(0,5.9,0),(6,2,1),(8,4,0),(12,2,1),(14,2,1)]
STOMP = [(0,2,0),(3,2,0),(6,2,0),(10,1,1),(11,1,1),(12,3,0)]


def forge(label, kind, harmony, tune, *parts):
    a = S.cursor
    for b,i,c in S.block(label,harmony):
        chorus = kind in ('flight','reprise')
        if i==0:
            S.hits('boom', b, [0],117)
            S.hits('crash',b,[0],99)
            if b and kind!='dark':
                S.hits('sweep',b-1,[0],104,77,length=16.95)
        if i in (0,4):
            S.hits('anvil', b,[0],93)
        if kind=='dark':
            S.note('rumble',b,0,16,c.bass(38),95)
            S.note('felt',b,0,16,c.bass(),96)
            S.strum('Night',b,0,12,c.voice(53),94,spread=.32)
            S.hits('timpani', b, [0,6,12] if i>3 else [0],99)
            S.pulse('Lens',b,c,'.20.32.4',82+i*3,50)
            if i>=4:
                S.hits('snare',b,'X.g.x.g.XgxgXgxg',64+6*i)
            continue
        if kind=='verse':
            S.rhythm('Basalt',b,c,[(0,2,1),(3,1,1),(6,2,0),(10,2,1),(12,2,1)],103)
            S.pulse('low',b,c,'020.0230',104,37)
            S.pulse('Lens',b,c,'2..324..52..4.3.',98,48)
        else:
            pattern = HOOK if chorus else STOMP if kind=='heavy' or i%4==3 else RIFF
            if pattern is RIFF and i%2==0:
                for t,ln,mute in pattern:
                    chord = c if mute else Chord('Bb' if t<8 else 'F')
                    S.rhythm('Basalt',b,chord,[(t,ln,mute)],111)
            else:
                S.rhythm('Basalt',b,c,pattern,113)
            for t,ln,mute in pattern:
                if not mute:
                    S.note('Iron',b,t,2.1,c.root(38),104)
            if chorus or kind=='solo':
                S.pulse('Lens',b,c,'0.243.25.234.25.',92,50)
        if chorus:
            S.low('growl',b,c,[(0,6),(6,2,7),(8,5),(13,1,12),(14,2,7)],111)
            S.note('Drift',b,0,16,c.voice(54),108,1)
        elif kind=='heavy':
            S.low('growl',b,c,[(0,2),(3,2),(6,2),(10,1,12),(11,1,12),(12,3)],114)
        else:
            S.low('growl',b,c,[(0,2),(3,2),(6,2,7),(8,2),(11,2),(14,2,7)],109)
        half = kind in ('flight','heavy')
        kicks = ('X..x..x...xxx...' if half else 'x.xx..x.x..x..xx') if i%2 else (
                 'X..x..x...x.x.x.' if half else 'Xxx.X.xxXxx.x.xx')
        if kind=='verse':
            kicks='X..x....X.xx....'
        S.kit(b, 'kick',kicks,112)
        S.kit(b,'snare', '........X......g' if half else '....X.......X..g',116)
        S.kit(b,'ride' if chorus or kind=='solo' else 'chh','XoX+XoX+',103)
        S.hits('kick',b,[0,3,6,12] if kind=='heavy' else [0,6,8,11],106,31)
        S.hits('snare',b,[8] if half else [4,12],110)
        if i%4==0:
            S.kit(b,'china' if kind=='heavy' else 'crash',[0],117)
        if i%4==3:
            for j,dr in enumerate(('snare','tom_hi','snare','tom_mid','tom_low','tom_floor')):
                S.kit(b,dr,[10+j],98+j*4)
    for part,level,octave in parts:
        S.line(part,a,tune,level,octave=octave)


forge('Broken gate','riff',A,CUT,('Blade',108,0),('Ash',102,-1))
forge('Through the smoke','verse',A,MIRROR,('Silver',106,-1),('Night',104,0))
forge('Red light','riff',A,CUT,('Silver',108,0),('Ash',107,-1))
forge('First flight','flight',B,SHINE,('Silver',110,0),('Blade',106,-1))
forge('Black Glass','reprise',B,SHINE,('Blade',110,0),('Ash',109,-1))
forge('Fracture','heavy',A,CUT,('Ash',112,0),('Silver',102,-1))
forge('Afterimage','dark',A,MIRROR,('Night',103,0))
forge('Molten rock','verse',A,MIRROR,('Silver',105,0),('Blade',94,-1))
forge('Splinters','solo',A,SHARDS,('Blade',110,0),('Night',98,-1))
forge('Under pressure','heavy',A,CUT,('Blade',105,-1),('Silver',111,0))
forge('Skyline','flight',B,SHINE,('Ash',107,-1),('Silver',110,0))
forge('Escape','reprise',B,SHINE,('Blade',111,0),('Silver',109,0),('Ash',112,-1))
# The darker second guitar enters in fragments of CUT. In the solo
# the first half is picked, the synth finishes the line a register up.
S.add('Flint','metal_lead',amp='metal',db=-3.3,pan=-.085,hall=.17,echo=.13,group='Melody')
S.rest('Ash',0,2)
S.rest('Blade',2,2)
S.rest('Ash',4,2)
S.rest('kick',6,2)
S.rest('Silver',8,2)
S.rest('Night',10,2)
S.rest('Lens',12,3)
S.rest('Silver',14,2)
S.rest('Ash',16,4)
S.rest('Silver',18,2)
S.line('Flint',18,"""
G3:3 D4:1 G4:6 -:2 F4 D4 | F#4:4 A4:3 G4:1 F#4:4 D4:4
""",113)
BRASS = """
Bb3:6 G3:2 Bb3:4 Eb4:4 | C4:6 A3:2 F3:4 A3:4 |
Bb3:6 A3:2 G3:6 D3 | G3:6 D4:2 F4:4 D4:4 |
Eb4:8 D4:4 Bb3:4 | C4:7 A3:1 F3:8 | G3:4 C4:4 Eb4:6 C4 | A3:6 F#3:2 D3:4 -:4
"""
for bar in (24,80,88):
    S.answers('Ash',bar,BRASS,109)
    S.rest('Lens',bar,4)
S.rest('Blade',24,6)
S.rest('Blade',34,2)
S.line('Flint',34,"""
D4:6 Bb3 G3:3 Bb3:1 D4 F4 | G4:9 -:1 Bb4 G4 D4 |
Eb4:4 G4 Bb4 C5:4 Bb4 G4 | A4:3 C5:1 F4:4 C4:4 F4:4
""",112)
S.rest('Ash',36,2)
S.rest('Silver',40,2)
S.rest('Ash',42,2)
S.rest('kick',44,2)
# Stop as a band just before the piano, and save the sixteenth-note
# double kick for the run out of the bridge.
for part in ('Basalt','Iron','growl','kick','kit','snare','Silver','Ash'):
    S.rest(part,47,start=9)
S.rest('Blade',56,3)
S.rest('Silver',59,2)
S.rest('Lens',60,4)
S.rest('Blade',64,4)
S.rest('Night',64,6)
S.line('Flint',64,'|'.join(SHARDS.split('|')[:4]),116,octave=-1)
S.rest('Silver',72,2)
S.rest('Blade',74,2)
S.rest('growl',79,start=8)
S.rest('Blade',88,4)
S.rest('Silver',92,2)
S.rest('Ash',94,2)
S.pocket(('Silver','Ash'),-12)
S.pocket(('snare',),8)
S.pocket(('Lens',),6,4)
S.shape(-.4,-1.7,-.3,0,.7,-.25,-2.4,-1,.45,-.35,.35,1.15)
S.shape(-.5,-1,-.3,-1,.3,0,-1,-.9,.45,0,-.55,.55,group='Drums')
S.shape(3.7, 0.7, -0.58, 0.4, -0.17, 2.4, 0.15, 1.4, -0.22, 0.55, 0.3, 0.2, group='Melody')
S.mix = {'Melody': 2.15, 'Guitars':.6, 'Bass':-.8, 'Harmony':-.62, 'Room':-.15}
