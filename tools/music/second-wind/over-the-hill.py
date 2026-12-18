"""Title. A single guitar plays the call, then passes it up the hillside."""
from band import Band
from score import Chord

S = Band('Over the Hill', 112, 'D major', 421, 24, room=1.94, mix=-15, game=-18.7, delay=1)
S.add('Horizon', 'acoustic', db=-1.46, pan=-.14, hall=.34, echo=.083, duck=.2, group='Melody')
S.add('Bank', 'piano', db=-2.6, pan=.12, hall=.32, echo=.078, group='Melody')
S.add('Oak', 'cello', db=-4.5, pan=.16, hall=.39, duck=.1, group='Harmony')
S.add('Daylight', 'strings', db=-6.5, pan=-.22, hall=.40, duck=.25, group='Harmony')
S.add('Below', 'horn', db=-7.6, pan=.24, hall=.5, group='Harmony')
S.add('Stone', 'timpani', db=-5.75, pan=-.14, hall=.40)
S.add('Boots', 'drum', db=-4.7, hall=.32)
S.add('Trail', 'march', db=-11.4, pan=.24, hall=.30)
S.add('Snow', 'chime', db=-12.3, pan=.31, hall=.50)
S.add('Branches', 'harp', db=-8.5, pan=-.28, hall=.32, echo=.1)

HILL = """
D4:3 A4:3 B4:3 F#4:1 G4:1 A4:1 | B4:6 A4:3 F#4:1 E4:2 |
D4:3 F#4:3 A4:2 B4:1 A4:1 G4:1 F#4:1 | E4:8 -:1 F#4:1 E4:1 D4:1 |
G4:3 D5:3 C#5:3 A4:1 G4:2 | F#4:6 A4:4 E4:2 |
D4:3 E4:1 F#4:2 G4:3 B4:2 A4:1 | A4:7 -:2 C#4:1 D4:1 E4:1
"""
# Dotted quarters are three pulses in the triplet staff.
TRAVEL = """
F#4:3 A4:1 B4:2 A4:2 F#4:1 E4:3 | D4:4 A3:2 D4:2 E4:1 F#4:3 |
G4:2 A4:1 B4:3 D5:2 C#5:1 B4:2 G4:1 | A4:6 -:3 E4:1 F#4:1 A4:1 |
B4:3 D5:2 E5:1 F#5:4 E5:2 | C#5:3 B4:3 A4:3 F#4:3 |
G4:4 F#4:1 E4:1 D4:2 C#4:1 B3:3 | E4:6 -:3 E4:1 A4:2
"""
RISE = """
B4:4 D5:2 F#5:4 A5:2 | G5:5 F#5:1 E5:4 D5:2 |
E5:4 C#5:2 A4:3 C#5:3 | F#5:6 E5:3 D5:3 |
B4:2 D5:1 G5:3 A5:3 B5:3 | A5:4 F#5:2 D5:3 B4:3 |
G4:3 B4:3 E5:3 G5:3 | A5:6 C#5:3 -:3
"""
AIR = """
A4:4 F#4:2 D4:6 | G4:5 A4:1 B4:3 D5:3 |
A4:2 E4:1 F#4:3 D4:3 F#4:3 | E4:8 -:4 |
D4:2 E4:1 G4:3 B4:6 | A4:6 F#4:4 D4:2 |
E4:3 F#4:3 G4:2 F#4:1 E4:3 | E4:9 -:3
"""
HOME = 'D G D/F# A G D/F# Em7 A'
ROAD = 'Bm D G Asus4 G D/F# Em7 A'
LIFT = 'Bm G A D/F# G Bm Em A'

# The opening alternates thumb notes and a higher string melody.
# Preserve the third string as a drone when moving the first finger.
SHAPES = {
    'D': (50,57,62,66), 'G': (43,50,55,59,62,67), 'D/F#': (42,50,57,62,66),
    'A': (45,52,57,61,64), 'Em7': (40,47,50,55,62,64), 'Em': (40,47,52,55,59,64),
    'Bm': (47,54,59,62,66), 'Asus4': (45,52,57,62,64),
}
PIANO = (
    '-:9 F#4 G4 A4', 'G4:6 -:3 E4:3', '-:5 F#4 A4:2 B4 A4:3', 'C#5:6 -:3 C#4 D4 E4',
    'B4:5 A4 D5:3 B4:3', 'A4:4 -:2 F#4:3 E4:3', 'B3:3 G4:6 F#4:2 E4', 'E4:5 C#4:4')
DUSK = (
    'D4!:4 A4:2 B4:4 F#4:2', 'G4~:2 A4 B4:5 A4:3',
    'D4:3 F#4:3 A4:3 D5:3', 'C#5:4 B4:2 A4:5',
    'G4:3 D5:3 B4:4 A4:2', 'F#4:5 A4 D4:5',
    'E4:3 G4:3 B4:3 E5:2 D5', 'C#5:4 A4:3 -:2 E4:2 -')
P = S.stroke


def pluck(b, i, chord, intensity, melody):
    shape = SHAPES[chord.name]
    if melody:
        # Keep the ringing low D under the travelling melody. Leave
        # the last two beats of a cadence to the thumb and the room.
        for t, j, length, force in ((0,0,5.75,81),(2,1,3.8,58),(6,0,4.59,68),(8,1,2.38,54)):
            if (t == 8 and i%2 == 0) or (i == 7 and t >= 6) or b in (68,69,71) and t > 0:
                continue
            # Let open D and G ring under the melody when the left
            # hand shifts to the high frets.
            bass = shape[j]
            if j == 0 and (b in (4, 12, 68) or (b == 33 and t == 6)):
                bass = 55
            elif b == 13 and t < 6:
                bass = (50, 57)[j]
            elif j == 0 and t == 6 and b in (2, 58, 66):
                bass = 50
            P('Horizon', b, t, length, bass, force+intensity, -17 if t == 0 else 4)
    elif intensity < 2:
        for j,t in enumerate((0,2,3,5,6,8,9)):
            if b in (8,9,40,41) and j > 1:
                continue
            indices = (0,1,-2,-1,1,-3,-2) if i%2 else (0,2,-1,1,-2,2,-1)
            P('Horizon', b, t, (6.2,2.41,4.79,3.2,5.1,2.67,2.4)[j], shape[indices[j]],
              (74,59,63,52,69,57,61)[j], -6)
    else:
        def strum(t, keys, force, ring, up=False):
            S.brush('Horizon', b, t, keys, force, ring, up)
        strum(0, shape[:4], 85, 4.65 if i%2 else 2.71)
        if i%2 == 0:
            strum(3, shape[-3:], 71, 2.1)
        if i != 7:
            strum(5, shape[-2:], 54, .74, True)
            strum(6, shape[:4], 76, 2.65)
            if i in (0,4,6):
                strum(8, shape[-2:], 52, .87, True)
            strum(9, shape[1:], 70, 2.62)


def answer(b, i, section, c, lift):
    # The horn answers in its resonant low register. No unison,
    # fast tongued notes or transposition across the C4 to D5 sample gap.
    if section in (2,3,6,7) or b in (4,5,36,37,44,45):
        if section in (3,6):
            pitch = ('F#3','G3','E3','F#3','G3','F#3','B3','A3')[i]
        elif section == 2:
            pitch = ('F#3','A3','G3','A3','B3','A3','G3','E3')[i]
        else:
            pitch = ('D3','G3','F#3','E3','B3','A3','G3','A3')[i]
        if i in (1,3,4,5,7) or section == 7:
            P('Below', b, 0, (10.4,7.85,9.21,6.53,10.38,8.52,10.28,6.35)[i], pitch,
              65 + 7*lift + (8 if i == 4 else 0), -19)
    if 2 <= b < 68 and b not in (8,9,40,41):
        # Cello supports the root, steps into the next change, then
        # sustains the D under the high piano answer at the summit.
        bass = c.bass(36)
        P('Oak', b, 0, 8.53 if i%2 else 11.61, bass, 77 + lift*6, -29)
        if i in (1,3,5) and lift >= 1:
            P('Oak', b, 9.1, 2.7, bass+7, 71+lift*4, -26)
    if lift >= 1 and (section != 0 or i >= 4):
        choices = c.nearest(S.prev, 54, 75)
        S.prev = choices
        for j,pitch in enumerate(choices):
            if (j == 0 and lift < 3) or (i == 7 and j > 1):
                continue
            P('Daylight', b, 0, S.rng.uniform(11.45,12.05) if i<7 else 8.6,
              pitch, 59+lift*7+j*3, -32+13*j, noise=9)
    if section in (1,3,5,7) and i not in (2,5):
        seq = c.degrees(49)
        for t,j in ((.1,0),(2,2),(3,3),(5,4),(8,5),(9,4)):
            if i == 7 and t>3:
                continue
            P('Branches', b, t, 3.25 + .16*j, seq[j], 65 + 3*lift + (5 if t == .1 else 0), 15)
    if section in (3,7) and i in (0,4,6) or b in (7,63):
        P('Snow', b, .08, 5.2, c.root(79), 72, 3)


def ascent(b, i, lift, c):
    if b in (7,15,23,47,55):
        for t,v in ((6,70),(8,82),(9,98),(10,95),(11,114)):
            P('Boots', b, t, 1.21, 60, v, 4)
        return
    if b < 4 or lift == 0 or b in (31,39,63):
        return
    if lift > 1 or i in (0,4):
        P('Stone', b, 0, 5.4, c.bass(40), 87+4*lift, -7)
    for t, v in ((0,98),(5,66),(6,89),(8,69),(11,60)):
        if t not in (0,6) and (lift == 1 or (t == 11) == (i%2 == 0)):
            continue
        P('Boots', b, t, 1.57, 60, v+4*lift, 7)
    if lift >= 2:
        for t in (3,9):
            P('Trail', b, t, 1.38, 60, 75+lift*5, 14)
        if i in (3,6):
            P('Trail', b, 10.77, .92, 60, 63, 12)


S.prev = None
for section, (name, changes, tune, lift) in enumerate((
        ('The first ridge',HOME,HILL,1), ('Pine needles',ROAD,TRAVEL,0),
        ('A road opens',ROAD,TRAVEL,2), ('Beyond the pines',LIFT,RISE,3),
        ('The old watch',HOME,AIR,1), ('Open air',HOME,AIR,0),
        ('Step by step',LIFT,RISE,2), ('Over the Hill',HOME,HILL,3),
        ('The distant call',HOME,DUSK,0))):
    line = tune.strip().split('|') if isinstance(tune, str) else tune
    for b, i, c in S.block(name, changes):
        melody = section in (0,4,8) or section in (1,6) and i >= 4 or section == 7 and i < 4
        if melody:
            S.sing('Horizon', b, line[i], (80 if lift else 70) + 2*lift, acoustic=True, lag=0,
                   octave=-1 if section == 6 else 0)
            if b >= 2 and section not in (1,6,8) and i in (1,2,3,5,7):
                S.sing('Bank', b, PIANO[i], 63 + 4*lift, lag=8, octave=1)
        else:
            S.sing('Bank', b, line[i], 74+6*lift, lag=-12, octave=1 if section in (5,7) else 0)
            if section in (3,7):
                P('Bank', b, 0, 5.93, c.bass(39), 73, -22)
                P('Bank', b, 6, 4.91, c.bass(39)+7, 61, 8)
        pluck(b,i,c,lift,melody)
        answer(b,i,section,c,lift)
        ascent(b,i,lift,c)
S.damp()
S.shape(-.65,-.55,-.15,.85,-.35,-1.05,.05,1,-1.55)
S.shape(0,-.25,1.4,2.38,1.18,.42,2.4,1.56,-1.7,group='Melody')
S.shape(-1.3,0,-1.7,-2.62,-1.3,0,-2.0,-1.3,-.5,group='Harmony')
S.mix = {'Harmony':-.3, 'Drums':-.38}
