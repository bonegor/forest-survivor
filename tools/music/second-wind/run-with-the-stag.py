"""The Darkwood. A flatpicked reel, answered by a singing electric guitar.
The 12 pulses in a bar are grouped in four. The game follows the four beats.
"""
from band import Band
from score import Chord

S = Band('Run with the Stag', 144, 'B minor', 109, 24, room=1.27, delay=2/3)
S.add('Hare', 'acoustic', db=-1.46, pan=-.13, hall=.26, echo=.074, duck=.45, group='Melody')
S.add('Stag', 'rock_lead', amp='rock', db=-2.85, pan=.06, hall=.23, echo=.126, duck=.6, group='Melody')
S.add('Brush', 'acoustic', db=-8.8, pan=.44, hall=.22, echo=0, duck=.5)
S.add('Thicket', 'rock_rhythm', db=-5.4, pan=-.08, hall=.13, echo=0, duck=.83)
S.add('Floor', 'bass', db=-1.8, hall=.03, duck=1.52)
S.add('Kit', 'drums', db=-1.1, hall=.20)
S.add('Frame', 'drum', db=-6.3, pan=.22, hall=.28)
S.add('Reeds', 'tamb', db=-13.6, pan=-.28, hall=.16)
S.add('Hind', 'cello', db=-7.65, pan=.20, hall=.33, duck=1.1)
S.add('Embers', 'piano', db=-7.4, pan=-.28, hall=.32, echo=.096)

A = 'Bm G D A Bm G A Bm'
B = 'Bm G D A G D/F# A Bm'
C = 'Em Bm D A G D/F# Em F#'
FRETS = {
    'Bm': (47,54,59,62,66), 'G': (43,50,55,59,62,67), 'D': (50,57,62,66),
    'A': (45,52,57,61,64), 'D/F#': (42,50,57,62,66), 'Em': (40,47,52,55,59,64),
    'F#': (42,49,54,58,61,66),
}

# The REEL is picked in first position. On the last high B, shift up
# the first string for the call. The middle eight answers in a lower register.
REEL = (
    'B3!:2 F#4 F#4/:.75 E4:1.25 D4 B3:2 D4 F#4!:2 A4',
    'G4:2 B4 A4 G4 F#4 E4:2 D4 B3/:2 A3',
    'D4!:3 F#4:2 E4 D4:2 A3 F#3 A3 D4',
    'C#4:2 E4 A4 G4 E4 C#4/:3 A3 B3 C#4',
    'B3:2 F#4 B4!:2 A4 F#4~ G4 F#4 D4:2 B3',
    'G3:2 B3 D4 F#4~ G4 B4:2 G4 D4:2 G3',
    'A3 B3 C#4 E4!:2 D4 C#4:2 A3 E3:2 A3',
    'B3!:5 -:4 F#3 A3 A#3')
TURN = (
    'D4 B3 D4 F#4!:2 E4 D4:3 F#4 A4 C#5',
    'B4!:3 G4:2 D4 E4:2 D4 B3/:2 -',
    'A3 D4 F#4 A4:2 D5 C#5 B4 A4 F#4:3',
    'E4!:2 A3 C#4 E4 A4 C#5:2 B4 A4/:3',
    'F#4:2 D4 F#4!:3 B4:3 C#5 D5 C#5',
    'B4!:3 G4:2 B4 D5:2 B4 G4 F#4 E4',
    'C#4 A3 C#4 E4:3 A4/:2 - E4 F#4 G4',
    'F#4:2 D4 B3!:3 B4/:3 -:3')
CALL = (
    'F#4!:3 B4~:2 C#5 D5!:3 B4:2 A4',
    'G4:5 - B4:2 A4 G4 F#4 E4',
    'F#4!:4 D4 F#4 A4:3 D5:2 A4',
    'C#5:5 A4 E4/:3 -:2 E4',
    'G4:3 B4!:3 A4 G4 F#4 D4:3',
    'F#4!:5 D4 A3:3 F#3:2 D3',
    'A3:2 E4 A4:2 E4 C#4~:2 D4 E4:2 C#4',
    'D4!:8 - A3 B3 C#4')
ECHO = (
    'F#4!:3 B4:1.7 C#5:1.3 D5:2 E5 D5 B4 A4',
    'B4:2 G4:3 D4 G4~:2 A4 B4/:2 -',
    'F#4!:4 A4 D5 C#5~:2 D5 A4:2 F#4',
    'E4:3 C#5:3 B4 A4 E4 C#4/:3',
    'G4:3 B4:3 D5~:2 E5 D5 B4 A4',
    'F#4:6 - A3 D4 A4:2 F#4',
    'E4:2 A4 C#5:3 E5:2 D5 C#5:2 A4',
    'B4!:6 F#4:2 D4 B3/:2 -')
BRIDGE = (
    'G3:3 B3:2 D4 E4:3 G4:2 F#4',
    'E4:2 D4 B3:3 F#3:5 -',
    'A3:2 D4 F#4:3 E4:2 D4 A3:2 F#3',
    'E3:3 A3:2 B3 C#4:5 -',
    'G3:3 D4:3 G4:2 A4 B4:2 G4',
    'A4:2 D5 F#4:4 E4:2 D4 A3:2',
    'E3:2 G3 A3 B3:3 D4:2 E4 G4 F#4',
    'F#4!:6 C#4:3 A#3/:3')
RUN = (
    'B3 D4 F#4 B4 A4 F#4 D4 F#4 B4 A4 F#4 D4',
    'B3 D4 G4 B4 A4 G4 F#4 G4 E4 D4 B3 G3',
    'A3 D4 F#4 A4 F#4 D4 A3 F#3 D3 F#3 A3 D4',
    'E4 C#4 A3 E3 A3 C#4 E4:3 -:3',
    'G3 B3 D4 E4 G4 B4 D5 B4 G4 E4 D4 B3',
    'F#3 A3 D4 F#4 A4 F#4 E4 D4 A3 D4 F#4 D4',
    'E4 A4 E4 C#4 E4 C#4 A3 C#4 A3 E3 F#3 A3',
    'B3:4 D4 F#4 B4/:3 -:3')
SOLO = (
    'B3!:3 -:2 D4 E4~:2 F#4 A4 B4 D5',
    'B4!:4 G4:2 B4~:1.5 A4:.5 G4 D4:3',
    '- D4 A4 D5!:3 E5~ D5 C#5 A4 D5 F#4',
    'E4!:5 C#4 E4 A4 C#5 E5/:2 -',
    'D5:3 B4:2 G4 B4:2 D5 E5 D5 B4',
    'A4:3 F#4/:2 -:2 E4 F#4 D4:2 F#4',
    'E4:2 C#4 A3 E4 A4 C#5:3 E5:2 C#5',
    'B4!:7 -:2 A4 F#4 D4')

# Order and bar lengths are shared with the interactive percussion
# and the short responses heard at high crowd pressure.
CHART = (
    ('The first leap', A, REEL, 1),
    ('Out of sight', C, BRIDGE, 2),
    ('The chase', A, TURN, 3),
    ('Run with the Stag', B, CALL, 4),
    ('The stream', B, RUN, 3),
    ('Broken trail', C, BRIDGE, 0),
    ('Through the trees', A, REEL, 2),
    ('The stag turns', B, ECHO, 4),
    ('Steeper ground', B, SOLO, 3),
    ('The last climb', C, BRIDGE, 1),
    ('Open country', B, CALL, 5),
    ('Out of reach', A, TURN, 3),
)
for name, changes, _, _ in CHART:
    S.block(name, changes)

P = S.stroke


def sing(b, i, verse, intensity):
    section = b//8
    # Change players at the end of a phrase. In the soft sections
    # leave room for the guitar bass and the piano to play together.
    unplugged = section in (0, 4, 5) or section in (2, 6, 11) and i < 4 or section == 9 and i < 2
    if section == 1 and i < 4 or section == 9 and 2 <= i < 4:
        S.sing('Embers', b, verse[i], 87, lag=-16, octave=1)
    elif unplugged:
        S.sing('Hare', b, verse[i], 78 + intensity*3, acoustic=True, lag=-8)
    else:
        S.sing('Stag', b, verse[i], 98 + 2*intensity, electric=True, lag=-18)
    if section in (3, 7, 10):
        # Pinch the upper interval at the second and fourth answers.
        response = ('', '-:5 D5 B4~:2 A4 G4:3', '', '-:7 C#4 E4 A4:2 C#5',
                    '', '-:6 D4 A4 D5 F#5:2 D5', '', '-:6 B3:2 D4 F#4:3')[i]
        if response:
            S.sing('Hare', b, response, 74 + (6 if section == 10 else 1), acoustic=True, lag=9)
    if section == 10 and i in (0, 2, 4, 6):
        S.sing('Embers', b, ('D5:3 F#5:3 B5:6', 'D5:6 F#5:3 A5:3',
                             'B4:3 G5:3 B5:6', 'C#5:3 E5:3 A5:6')[i//2], 83, lag=-5)
    if section in (1, 3, 7, 9, 10) or (section in (2, 5) and i >= 4):
        bottom = ('E3','F#3','A3','E3','D3','F#3','G3','F#3') if section in (1,5,9) else (
                  'B2','D3','F#3','E3','G3','A3','C#4','B3')
        if section == 2 and i in (4,5):
            bottom = ('B2','D3','F#3','E3','B2','G3','C#4','B3')
        P('Hind', b, 0, (10.91,8.52,11.43,9.34,10.88,11.79,11.31,6.74)[i],
          bottom[i], 76 + 3*intensity + i, -52)
    if section == 5:
        S.sing('Embers', b, (
            '-:5 B4 E5:4 G5:2', 'D5:4 F#4:6', '-:6 A4:3 F#4:2 D4', 'E5:5 - C#5:4',
            'B4:2 D5 G5:3 B5:5', 'A5:3 D5:8', 'B4:3 E5:3 G5:3 A5:3', 'A#5:4 F#5:4 -:4')[i], 72, lag=7)


def guitar(b, i, chord, intensity):
    frets = FRETS[chord.name]
    final = i == 7
    if intensity <= 1 and not (b == 0 or final):
        # Thumb and middle finger together on the downbeat. Let the
        # lower pair ring over the treble notes on the open shapes.
        strings = [0,-1,1,-2,2,-1,1,-2] if b%2 else [0,-2,1,-1,2,-3,-1,-2]
        for j, t in enumerate((0,0,2,3,5,6,8,9)):
            if (b < 4 and j in (1,3,6)) or (b in (40,41,72) and j > 3):
                continue
            P('Brush', b, t, (6.28,3.8,3.1,2.4,6.3,4.2,2.1,2.45)[j], frets[strings[j]],
              (87,63,59,72,61,74,60,78)[j] + 4*intensity, 6 if j else -11)
        if b in (40,41,72):
            return
    else:
        def brush(t, notes, force, ring, up=False):
            S.brush('Brush', b, t, notes, force, ring, up)
        brush(0, frets[:4], 90+intensity, 5.42 if final else 2.43)
        if not final:
            if i%2 == 0:
                brush(2, frets[-2:], 59, .8, True)
            brush(3, frets[-4:], 82+intensity, 1.21 if i%2 else 1.79)
            if i not in (2,6):
                P('Brush', b, 5, .76, frets[-1], 57, -6)
            brush(6, frets[:3], 90, 2.83)
            if i in (1,2,5):
                brush(8, frets[-2:], 62, 1.02, True)
            brush(9, frets[1:], 82+intensity, 1.61 if i%2 else 2.2)
            if i in (1,5):
                brush(11, frets[-3:], 61, .61, True)
    if intensity < 2 and b not in (6,7,78,79) or intensity == 2 and i in (0,1,3):
        return
    root = 50 if chord.name == 'D/F#' else chord.root(40)
    power = (root, root+7)
    def hit(t, hold, force, mute=False, single=False):
        P('Thicket', b, t, hold, root if single else power, force, -11 if mute else -6, 'mute' if mute else 'sus')
    hit(0, 5.41 if final else 2.57, 110+intensity)
    if final:
        if b in (23,55,79):
            hit(6, 2.76, 110)
        return
    if intensity < 4 and i%2 == 0:
        hit(3, 1.8, 92, True)
        hit(5, .78, 89, True, True)
        hit(6, 3.8, 113)
    elif i in (1,3,5):
        hit(3, 2.78, 108)
        hit(6, 1.68, 96, True)
        hit(8, .83, 87, True, True)
        hit(9, 2.18, 110)
    else:
        hit(3, .81, 102, True)
        hit(4, .76, 85, True, True)
        hit(5, .84, 94, True, True)
        hit(6, 2.85, 117)
        hit(9, 1.82, 110)
        hit(11, .77, 94, True, True)


def floor(b, i, chord, intensity):
    if b < 2 or b in (40,41,72):
        return
    root = chord.bass()
    fifth = root+7 if chord.name != 'D/F#' else 45
    target = Chord(S.changes[(b+1) % S.cursor]).bass()
    def pull(t, length, pitch, force):
        P('Floor', b, t, length, pitch, force + intensity, 7 if t % 3 == 0 else -2)
    if i == 7 or intensity == 0:
        pull(0, 5.55 if i == 7 else 9.2, root, 101)
        if b not in (7,39,47,95):
            pull(6, 2.85, root+12, 92)
            pull(9, 1.75, fifth, 89)
            pull(11, .75, target + (1 if target < root else -1), 81)
        return
    pull(0, 2.66 if i%2 else 4.68, root, 102)
    if i%2:
        pull(3, 1.71, fifth, 88)
    pull(5, .76, root+12 if i != 3 else fifth, 74)
    pull(6, 2.88, root, 103)
    if i in (0, 4):
        pull(9, 2.61, fifth, 94)
    elif i in (1, 5):
        pull(9, 1.8, root+12, 91)
        pull(11, .8, target-1 if target > 28 else target+2, 78)
    else:
        pull(9, .88, root+12, 92)
        pull(10, .83, fifth, 81)
        pull(11, .78, target+2, 89)


def drums(b, i, intensity):
    def kit(piece, t, force, lag=0, hold=.67):
        S.kit_hit(b, t, piece, force, lag, hold)
    def hand(t, force):
        P('Frame', b, t, 1.15, 60, force, 9)
    if b in (40,41,42,72,73):
        return
    if b not in (9,10,11,45,46,74,75):
        hand(0, 107 if b%2 else 114)
        if i != 7:
            hand(6, 92 + intensity*3)
            if intensity <= 2:
                hand(8 if i%2 else 5, 65)
    if intensity <= 1 and i < 4:
        if b in (2,3,43):
            kit('kick', 0, 103)
            kit('tom_floor', 6, 88)
            if b == 3:
                kit('snare', 9, 103, 10)
                kit('tom_mid', 10, 87)
                kit('tom_floor', 11, 99)
        return
    if i == 7:
        kit('kick', 0, 114, -4)
        kit('crash2', 0, 104 if intensity > 1 else 83, -7, 3)
        if b in (39, 95):
            kit('snare', 3, 107, 9)
            return
        if b in (7, 47, 71):
            kit('tom_mid', 3, 93, 7)
            kit('tom_floor', 5, 82)
            kit('kick', 6, 112)
            return
        if b in (15, 31, 63, 87):
            kit('snare', 3, 112, 6)
            kit('tom_floor', 6, 113, 9)
            kit('kick', 8, 98)
            kit('snare', 9, 108, 9)
            kit('tom_hi', 10, 91)
            kit('tom_floor', 11, 110, 4)
            return
        kit('snare', 3, 114, 7)
        kit('kick', 6, 115)
        kit('tom_mid', 6, 95)
        for t, force in ((8.55,53),(9,106),(9.5,73),(10,95),(10.5,72),(11,118)):
            kit('snare', t, force, 5)
        return
    if intensity <= 1:
        for t in (0,6):
            kit('kick', t, 103, -6)
        kit('tom_floor', 3, 95)
        kit('snare', 9, 104, 7)
        if b in (46,78):
            kit('snare', 10, 76)
            kit('tom_mid', 11, 104)
        return
    # Four-beat groove. The drummer sits just behind the pick and
    # alternates ghost strokes and rim accents on the backbeat.
    if intensity >= 4 and i not in (3,5):
        kicks = (0,2,5,6,8,11) if i%2 else (0,1,2,6,8)
    else:
        kicks = ((0,2,6,8),(0,5,6,11),(0,5,6,8),(0,2,6))[i%4]
    for t in kicks:
        kit('kick', t, 112 if t%3==0 else 89 + intensity, -4)
    for t in (3,9):
        kit('snare', t, 105 + (5 if t == 9 else 0) + intensity, 9)
    if i in (0, 4):
        kit('crash' if i == 0 else 'crash2', 0, (101 if i == 0 else 89)+intensity, -7, 3.9)
    elif i%2:
        kit('snare', 4.12, 48, 9)
    if i == 3:
        kit('snare', 9.96, 65, 5)
        kit('tom_mid', 10.92, 102, 3)
    elif i%2 == 0:
        kit('snare', 10.86, 47, 16)
    ride = intensity >= 4 or 64 <= b < 68
    for t in (0,2,3,5,6,8,9,11):
        if (t == 0 and i in (0,4)) or (t > 8 and i == 3) or (i == 6 and t == 11):
            continue
        cymbal = 'ride' if ride else 'chh'
        if t == 11 and i in (1,5):
            cymbal = 'ohh'
        if ride and t == 6 and i in (1,5):
            cymbal = 'ride_bell'
        kit(cymbal, t, (84 if t%3 == 0 else 59)+S.rng.randint(-6,7), -3 if t%3 else 3)
    if i == 6:
        kit('tom_floor', 11, 93)
    if intensity >= 4 or 48 <= b < 52:
        for t in (3,9):
            P('Reeds', b, t, 1.47, 60, 92 if t == 3 else 104, 15)


for bar, name in enumerate(S.changes):
    section, i = divmod(bar, 8)
    _, _, tune, level = CHART[section]
    chord = Chord(name)
    sing(bar, i, tune, level)
    guitar(bar, i, chord, level)
    floor(bar, i, chord, level)
    drums(bar, i, level)
S.damp()
S.shape(-.9,-.35,-.2,.35,-.4,-1.65,-.25,.25,-.2,-1,.6,-.05)
S.shape(-.45,.15,.25,-.25,1.14,.58,-.35,0,.25,-.93,-.15,-.3,group='Melody')
S.mix = {'Drums':.25, 'Harmony':-.3, 'Room':.25}
