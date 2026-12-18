"""Village. Guitar and plucked cello under a swung tune for two friends."""
from band import Band
from score import Chord

S = Band('Last Orders', 126, 'G major', 331, 16, room=1.09, mix=-15, game=-19.2, delay=1/3)
S.add('Traveller', 'acoustic', db=-2.43, pan=-.14, hall=.25, echo=.05, group='Melody')
S.add('Kitchen', 'piano', db=-2.3, pan=.17, hall=.23, echo=.027, group='Melody')
S.add('Stool', 'plunk', db=-2.7, pan=-.035, hall=.23, group='Bass')
S.add('Fireside', 'viola', db=-7.55, pan=-.21, hall=.34)
S.add('Table', 'drum', db=-5.4, pan=.08, hall=.19)
S.add('Step', 'frame', db=-8, pan=-.16, hall=.26)
S.add('Hands', 'clap', db=-13.85, pan=.11, hall=.25)
S.add('Bells', 'jingle', db=-16.3, pan=-.33, hall=.23)
S.add('Wood', 'stick', db=-11.4, pan=.14, hall=.17)

SONG = """
B4:2 D5 G5:4 - D5 B4:2 | C5:2 B4 A4:3 G4:2 E4 D4:3 |
G4:2 D4 G4:2 A4 B4:2 D5 E5:2 G5 | F#5:6 -:3 A4 B4 |
C5:2 E5 G5:2 E5 D5:2 C5 B4:2 A4 | B4:2 A4 G4:3 E4:2 D4 B3:3 |
D4:2 G4 A4:2 F#4 G4:2 A4 D5:2 F#4 | G4:6 -:6
"""
FANCY = """
G4:2 A4 B4 D5 E5 D5:2 B4 D5:2 B4 | A4:3 F#4:2 A4 D5:3 F#5:3 |
E5:2 D5 C5:2 B4 A4:2 G4 E4:2 G4 | B4:4 -:2 B4:2 A4 B4:2 D5 |
E5:3 G5:3 F#5:2 E5 D5:3 | B4:2 D5 G5:2 A5 B5:3 D5:3 |
C5:2 B4 A4:2 F#4 D4:2 F#4 A4:2 C5 | B4:3 G4:6 -:3
"""
SIDE = """
E4:3 B4:3 A4:2 G4 E4:3 | D4:2 E4 G4:3 B4:3 A4:3 |
C5:2 D5 E5:4 D5 C5:2 B4 A4 | B4:6 -:3 G4:2 B4 |
C5:2 D5 E5:3 G5:3 D5:3 | B4:3 G4:2 E4 G4:3 E4:3 |
A4:2 G4 F#4:3 D4:3 B3:3 | D4:6 -:3 D4 E4 F#4
"""
BACK = """
D4:3 G4:3 B4:3 G4:3 | A4:4 -:2 E4:3 D4:3 |
B3:2 D4 G4:4 B4 G4:2 E4 D4 | D4:6 -:6 |
E4:3 G4:3 A4:3 G4:3 | G4:6 B3:3 G3:3 |
F#3:3 D4:3 F#4:3 A4:3 | G4:6 -:6
"""
HOME = 'G Am7 G/B D7 C G D7 G'
JIG = 'G D C G C G/B D G'
LIGHTS = 'Em G Am7 Em C G D7 D'

FRETS = {
    'G': (43,50,55,59,62,67), 'Am7': (45,52,55,60,64), 'G/B': (47,50,55,59,62,67),
    'C': (48,52,55,60,64), 'D7': (50,57,60,66), 'D': (50,57,62,66), 'Em': (40,47,52,55,59,64),
}
# The second time around, break the phrase across two short pickups
# and a rest. The piano keeps the guitar's falling offbeat response.
AGAIN = """
G4:2 B4 D5:2 G5 B5:2 A5 G5/:2 D5 | C5:3 E5:2 C5 A4:2 G4 E4:3 |
G4:2 B4 D5:3 B4:2 D5 E5:2 G5 | A5/:3 F#5:2 D5 C5:3 - D5 E5 |
G5:2 E5 C5~:2 D5 E5:2 G5 A5:2 E5 | D5:2 B4 G4:2 B4 D5:2 B4 G4:2 E4 |
D4:2 G4 A4:2 C5 A4:2 F#4 D4 E4 F#4 | G4:3 B4:2 A4 G4/:3 -:3
"""
CHART = (
    ('Pull up a chair', HOME, SONG, 1),
    ('The piper', JIG, FANCY, 2),
    ('Boots on oak', HOME, AGAIN, 3),
    ('A familiar face', LIGHTS, SIDE, 1),
    ('Window seat', LIGHTS, SIDE, 0),
    ('The wager', JIG, FANCY, 3),
    ('An empty cup', HOME, BACK, 0),
    ('Last orders', HOME, SONG, 3),
    ('One more dance', JIG, FANCY, 2),
)
P = S.stroke


def frets(b, i, chord, level, top):
    keys = FRETS[chord.name]
    if top:
        # Keep the inner voice below the travelling note. Drop the
        # thumb out for the high answer on the turn.
        for t, note, force in ((0,0,81),(3,1,69),(6,0,73),(9,1,64)):
            if (i == 7 and t > 3) or (i%2 and t == 9) or (note and b in (0,32,49,71)):
                continue
            # Let the melody take the string when it crosses the thumb.
            at = b*16 + t*4/3
            if any(key == keys[note] and start - .7 < at < start + duration
                   for start, duration, key, *_ in S.tracks['Traveller']['notes'][-14:]):
                continue
            pitch = 55 if b == 13 and t == 6 else keys[note]
            P('Traveller', b, t, 3.48 if note else 5.79, pitch, force, -11 if not note else 9)
        return
    if level == 0:
        for j,t in enumerate((0,2,3,5,6,9)):
            if b in (48,49) and j > 1:
                return
            P('Traveller', b, t, (6.2,3.8,2.1,2.2,5.25,2.72)[j],
              keys[(0,1,-1,-2,1,-3)[j]], (74,61,65,57,71,68)[j], 4)
        return
    S.brush('Traveller', b, 0, keys[:3], 78 + 2*level, 2.45)
    S.brush('Traveller', b, 3, keys[-4:], 84 + 2*level, 1.17 if i%2 else 1.84)
    if i == 7:
        return
    if i in (0,2,6):
        S.brush('Traveller', b, 5, keys[-2:], 59, .7, True)
    S.brush('Traveller', b, 6, keys[:3], 75, 2.33)
    S.brush('Traveller', b, 9, keys[1:], 82 + 3*level, 1.27)
    if i in (1,5):
        S.brush('Traveller', b, 11, keys[-2:], 64, .79, True)


def friends(b, i, chord, level, top):
    root = chord.bass(36)
    fifth = root+7 if chord.name != 'G/B' else 50
    if b not in (0,1,32,48):
        P('Stool', b, 0, 3.3, root, 83 + 4*level, -10)
        if i != 7:
            P('Stool', b, 6, 2.43 if i%2 else 3.6, fifth if i%4 != 2 else root+12, 78+4*level, -12)
        if level >= 2 and i in (1, 3, 5):
            next_bass = Chord(S.changes[(b+1)%72]).bass(36)
            P('Stool', b, 9.08, 1.87, root+12, 73, -4)
            P('Stool', b, 11, .83, next_bass+1 if next_bass < root else next_bass-1, 67, -16)
    if top and b > 1 and (level > 0 or i in (2,4,6)):
        dyad = chord.nearest(S.last, 53, 71)
        S.last = dyad
        for t in ((3,9) if i not in (3,7) else (3,)):
            if not level and t == 3:
                continue
            P('Kitchen', b, t, 1.48 if t == 3 else 1.82, dyad[1:], 55 + 6*level, 15, noise=9)
    if b//8 in (2,3,6,7) and i not in (0,3,7):
        P('Fireside', b, 0, 8.86 if i%2 else 11.46,
          chord.root(48) if i != 6 else chord.root(48)+7, 64+3*level, -36)
    if b == 0 or level == 0 and i != 7:
        return
    for t in (0,6):
        if i == 7 and t:
            continue
        P('Table', b, t, 1.15, 60, (88 if t == 0 else 76) + 6*level, -3)
    if i == 7:
        if b not in (23,31,47,71):
            for t, key, v in ((6,61,80),(8,62,66),(9,60,103),(11,61,63)):
                P('Step', b, t, .85, key, v, 4)
        return
    for t in (3,9):
        P('Step', b, t, .93, 60, 82 + 5*level + (i%2)*2, 8)
        if level == 3 and b not in (18,44,57,60):
            P('Hands', b, t, 1.5, 60, 92 if t == 9 else 75, 24, noise=8)
    if level >= 2:
        for t in (2, 5, 8, 11):
            if t == 8 and i%2 == 0:
                continue
            P('Bells', b, t, .77, 60, 72 if t != 11 else 88, 8)
        if i in (1,3,5):
            P('Wood', b, 4.94, .8, 60, 57, -3)
            P('Wood', b, 10.91, .86, 59, 61, 8)


for label, harmony, _, _ in CHART:
    S.block(label, harmony)
S.last = None
for bar, name in enumerate(S.changes):
    section, i = divmod(bar,8)
    _, _, tune, level = CHART[section]
    chord = Chord(name)
    guitar = section in (0,3,5,8) and i < 4 or section in (1,2,4,7) and i >= 4
    line = tune.strip().split('|')[i]
    if guitar:
        S.sing('Traveller',bar,line,77+level*3,acoustic=True,lag=5,octave=-1)
    else:
        S.sing('Kitchen',bar,line,74+level*4,lag=8,octave=1 if section==6 else 0)
    frets(bar,i,chord,level,guitar)
    friends(bar,i,chord,level,guitar)
# Let the piano's melody come through before a soft viola answers.
for bar, pitch, pulses in ((33,'D4',8.4),(34,'C4',10.6),(35,'B3',9.4),(37,'D4',8.1),(38,'C4',10.8)):
    P('Fireside',bar,0,pulses,pitch,56,-27)
S.damp()
S.shape(-.65,.24,.63,-.6,-.6,.34,-1.27,.55,-.35)
S.shape(-.17,-.55,1.14,.15,.24,-.05,.75,.4,-.45,group='Melody')
S.shape(0,0,0,0,1.1,0,0,0,0,group='Bass')
S.mix = {'Drums':-.6, 'Harmony':-.3, 'Bass':1.68}
