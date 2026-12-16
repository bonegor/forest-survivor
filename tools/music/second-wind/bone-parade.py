"""Catacombs — a crooked brass band with a bass trombone and a hand-played shuffle."""
from score import Score

S = Score('Bone Parade', 144, 'C minor', 499, 16, room=1.28, delay=2/3)
S.add('Bugle','brass',db=-3.6,pan=.07,hall=.3,echo=.13,group='Melody')
S.add('Sly','reed',db=-4.6,pan=-.11,hall=.31,echo=.10,group='Melody')
S.add('Rat','wood',db=-4.6,pan=.17,hall=.33,echo=.115,group='Melody')
S.add('Grin','bone',db=-3,pan=-.2,hall=.32,group='Melody')
S.add('Chin','punch',db=-6,pan=.21)
S.add('Boot','plunk',db=-3.7,pan=.02)
S.add('Skulls','stick',db=-13.6,pan=-.22,echo=.145)
S.add('Shoulders','stab',db=-7.6,pan=.28,hall=.28)
S.add('Deep','round',db=-1,duck=2.1)
S.add('march',db=-6.7,pan=.14)
S.add('kit','drums',db=-3.8,hall=.21)
S.add('chime',db=-14.4)

# Twelve triplet positions. The three off-beat notes lead to the first
# chord rather than landing on it. Pickup lengths are deliberately uneven.
MARCH = """
- - G4 C5:2 Eb5 G5:2 F5 Eb5 D5 C5 | Ab4:3 C5:2 D5 Eb5:3 - G4 Ab4 |
A4:2 C5 Eb5:2 D5 C5:2 A4 F4:2 A4 | B4:4 - G4 B4 D5 F5 D5:2 B4 |
C5:3 Eb5:2 G5 C6:4 Bb5 A5 | Ab5:2 Eb5 C5:3 Eb5 G5 Ab5 G5:2 Eb5 |
D5:2 F5 D5 C5 Ab4 B4:3 G4:2 B4 | C5:6 -:3 G4 F#4 G4
"""
BOUNCE = """
Eb5:3 G5:2 Bb5 A5:3 G5 F5 Eb5 | D5:2 F5 Bb5:2 Ab5 F5:3 -:3 |
G5:2 Eb5 C5 D5 Eb5 G5:2 Bb5 A5:2 G5 | F5:3 Eb5:2 C5 Ab4:3 C5 Eb5 F5 |
G5:3 F5:3 Eb5 D5 C5 Bb4:3 | A4:2 C5 F5:3 C5 Eb5 F5 A5:2 G5 |
Ab5:2 F5 D5 Eb5 F5 Ab5:3 F5:3 | B4:4 D5 F5 G5:3 -:3
"""
TRIO = """
C5:2 D5 Eb5:3 G5:3 C5:3 | D5:3 F5:3 Ab5:3 F5 D5 C5 |
B4:2 D5 F5:3 G5:4 Ab5 G5 | C5:6 -:3 C5 Eb5 G5 |
Ab5:4 Eb5 D5 C5:2 Ab4 C5:3 | D5 F5 Ab5 D6:3 C6 Ab5 F5 D5:3 |
B4:3 G5:2 F5 Eb5:2 D5 B4:3 | C5:9 -:3
"""
A = 'Cm Ab F7 G7 Cm Ab Dm7b5 Cm'
B = 'Eb Bb7 Cm Ab Eb/G F7 Dm7b5 G7'
C = 'Cm Dm7b5 G7 Cm Ab Dm7b5 G7 Cm'


def band(label, changes, gait, line, *voices):
    a = S.cursor
    for b,i,c in S.block(label,changes):
        mute = gait=='sneak'
        party = gait=='parade'
        root=c.bass(36)
        if i==0:
            S.hits('boom',b,[0],87 if mute else 111)
            S.hits('crash',b,[0],82 if mute else 103)
        for t in (0,8):
            S.note('Boot',b,t,3.8,root+(0 if t==0 else 7),111)
            S.note('Deep',b,t,3.5,c.bass()+(0 if t==0 else 7),102)
            if not mute:
                S.note('Deep',b,t+6.66,1.3,c.bass()+12,88)
                S.note('Chin',b,t,2.4,root,103)
        for t in (4,12):
            S.strum('piano',b,t,3.65,c.voice(54),93,spread=.14)
            if not mute:
                S.note('Shoulders',b,t,1.95,c.voice(56)[:2],93)
        S.hits('Skulls',b,'..x..+..X..o' if i%2 else 'X..g.xX..g.+',96,60+2*(i%2))
        if party:
            S.hits('clap',b,[4,12],95)
            S.pulse('chop',b,c,'.20.32.20.32',95,54)
            S.pulse('low',b,c,'0.20.30.20.2',100,39)
            S.note('chime',b,4,4,c.root(80),90)
        if mute:
            S.hits('rim',b,[4,12],98)
            S.hits('shaker',b,'x.gX.ox.gX.o',95)
            S.pulse('harp',b,c,'.23.42.23.42',90,50,gate=1.38)
        else:
            S.kit(b, 'kick', 'X.g..xX..g.x' if i%2 else 'X..+.gX.x..o',111)
            S.kit(b, 'snare','...X..o..X.g',108)
            S.kit(b, 'ride' if party else 'chh','X.gx.+X.gx.+',93)
            S.hits('kick',b,[0,8] if i%2 else [0,8,10.66],110,32)
            S.hits('march',b,'...X.g...Xgg' if i%2 else '...X.....X..',103)
            if i%4==3:
                S.kit(b,'tom_hi',[10.66],101)
                S.kit(b,'tom_floor',[14.66],114)
            if i==7:
                S.hits('frame',b,'......x+xxXX',104)
    for player,vel,octave in voices:
        S.line(player,a,line,vel,octave=octave,size=12,gate=1.28 if player=='Rat' else .87)


band('Rattle', A, 'march', MARCH, ('Grin',108,-1), ('Rat',106,0))
band('Bend in the hall', B, 'march', BOUNCE, ('Sly',103,0), ('Rat',95,-1))
band('Bone Parade', A, 'parade', MARCH, ('Bugle',109,0), ('Grin',106,-1))
band('Spinning hats', C, 'parade', TRIO, ('Bugle',97,-1), ('Sly',109,0))
band('Empty chairs', A, 'sneak', MARCH, ('Rat',103,0), ('Sly',92,0))
band('Brass neck', B, 'march', BOUNCE, ('Grin',110,-1), ('Bugle',98,0))
band('Shoulder to shoulder', C, 'parade', TRIO, ('Bugle',106,0), ('Grin',108,-1), ('Rat',99,0))
band('A debt', B, 'sneak', BOUNCE, ('Rat',106,0))
band('A favour', A, 'parade', MARCH, ('Grin',108,-1), ('Sly',104,0))
band('An encore', B, 'parade', BOUNCE, ('Bugle',108,0), ('Sly',94,0), ('Grin',99,-1))
band('Hat in hand', C, 'march', TRIO, ('Rat',107,0), ('Grin',104,-1))
S.mix={'Melody':1.2}
