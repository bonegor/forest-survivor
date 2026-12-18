"""Players used by the fifteen scores. Drum and bass figures are written in each song."""
from chart import closetone, number

KIT = {
    'K':('kick',110,0), 'k':('kick',94,0), 'p':('kick',78,0),
    'S':('snare',109,0), 's':('snare',96,0), 'g':('snare',62,-.13),
    'R':('rim',109,-.13), 'r':('rim',83,-.17), 'T':('tom',111,.24),
    't':('rack',106,-.26), 'b':('break',96,-.18), 'B':('big',96,0),
    'a':('snap',79,-.08), 'F':('slap',111,.14), 'o':('boxlow',107,.11),
    'u':('wire',103,-.22), 'v':('boxmid',92,.16), 'm':('mute',86,-.33),
}
HANDS = {
    'x':('hat',83,-.27), 'X':('hat',105,-.24), 'i':('hat',69,-.27),
    'o':('sizzle',97,-.21), '+':('loose',95,-.22), 'p':('pedal',81,-.21),
    's':('sand',95,.41), 'a':('seed',84,.4), 'S':('sand',108,.43),
    'r':('ride',93,.34), 'R':('ride',106,.31), 'f':('scrape',80,.51),
    'l':('log',86,.33), 'L':('log',102,.31), 'w':('wood',86,-.41),
    'W':('wood',102,-.41), 'b':('heel',84,.28), 'B':('heel',106,.34),
    't':('tip',85,-.41), 'T':('tip',104,-.39), 'm':('mute',81,-.42),
    'h':('skin',93,-.33), 'H':('skin',108,-.28), 'd':('fist',93,.42),
    'D':('fist',108,.44), 'k':('stick',86,.36), 'c':('pop',89,-.29),
    'C':('pop',107,-.28), 'A':('seed',106,.43), 'e':('bell',81,.53),
}


def cycle(pattern, index):
    return pattern[index % len(pattern)] if isinstance(pattern, (tuple,list)) else pattern


def beat(sc,b,notes,db=0,hand=False,late=0,stop=16,begin=0, pitch=0):
    legend = HANDS if hand else KIT
    cells = notes.replace(' ','')
    if len(cells) != 16:
        raise ValueError((sc.name,b,cells,len(cells)))
    for p,s in enumerate(cells):
        if s in ('.','-') or not begin <= p < stop:
            continue
        key, vel, pan = legend[s]
        sc.kitnote(b,p,key,vel,pan,db,pitch,late+(3 if hand and p%2 else 0))


def hands(sc,b,notes,db=0,**opts):
    beat(sc,b,notes,db,True,**opts)


def bass(sc,b,key,figure,db=0,stop=16,vel=102,anticipate=False):
    """Pattern entries give (position, sixteenths, offset above bass or named note, optional bend)."""
    root = sc.chords[b].pedal
    for hit in figure:
        p,d,k,*expression = hit
        if p >= stop:
            continue
        n = root+k if isinstance(k,int) else number(k)
        if anticipate and p >= 14 and k == 0:
            n = sc.chords[(b+1)%sc.bars].pedal
        if n>51:
            n -= 12
        if n<27:
            n += 12
        bend = expression[0] if expression else 0.
        sc.put(b,p,key,n,min(stop-p,d),vel+(4 if p==0 else -6 if p%2 else 0),db=db,bend=bend,
               push=1 if p%4==0 else -2, human=2)


def held(sc,b,key='cloud',db=0,vel=88,low=55,length=15.8,pan=0,pos=0,spread=.066):
    notes = sc.chords[b].close(sc.chords[b-1].stack(low),low)
    sc.chord(b,pos,key,notes,length,vel,pan,db,'Bed',spread)


def strum(sc,b,pattern,key='lute',db=0,pan=-.3,low=55,stop=16,vel=94,spread=.061, bass_note=False):
    """Alternating down and up strokes with deliberately missed strings."""
    chord = sc.chords[b]
    notes = chord.close(sc.chords[b-1].stack(low),low)
    if bass_note:
        notes = [closetone(chord.pedal,low-4)]+notes
    for p, token in enumerate(pattern.replace(' ','')):
        if token in '.-' or p >= stop:
            continue
        dur = {'D':3.7,'U':2.17,'d':1.39,'u':1.11,'x':.56,'a':5.66,'b':2.9,'s':.84}[token]
        up = token in 'uU'
        volume = vel + (4 if token.isupper() else -18 if token=='x' else -8)
        pitches = notes[-2:] if up or token=='s' else notes[:2] if token=='b' else notes
        sc.chord(b,p,key,pitches,dur,volume,pan,db,'Strings',spread if token!='x' else .016,up)


def arp(sc,b,key,pattern,db=0,pan=.32,low=55,vel=93,dur=3.45,group='Keys',stop=16):
    """Digits are degrees of the current voicing, continuing into the next octave."""
    chord = sc.chords[b]
    notes = chord.stack(low)
    cells = pattern.replace(' ','')
    if len(cells) != 16:
        raise ValueError((b,cells))
    for p,t in enumerate(cells):
        if t in '-.' or p >= stop:
            continue
        j = int(t)
        n = notes[j%len(notes)]+12*(j//len(notes))
        sc.put(b,p,key,n,min(stop-p+.3,dur),vel+(4 if p%8==0 else -7 if p%2 else 0),pan,db,group)


def lift(sc,b,style=1,gain=0):
    """Texture into the next section. Use negative b to wrap a tail into the first bar."""
    if style in (1,3):
        sc.fx(b,0,'takeoff' if style==3 else 'sigh',15.84, -4+gain,-.21)
    if style in (2,3):
        sc.kitnote(b,16-1.42/sc.s,'wave',89,.34,-6+gain)
    if style==4:
        sc.fx(b,8,'sigh',7.9,-8+gain,.41)
    if style==5:
        for i in range(8):
            sc.kitnote(b,8+i,'break',55+i*6,.23-i*.06,-5+gain, -168+i*31)


def drop(sc,b,style=1,gain=0):
    if style in (1,3,4):
        sc.kitnote(b,0,'crash',94,.37,-2+gain, -190 if style==4 else 0)
    if style in (2,3):
        sc.fx(b,0,'airfall',19,-6+gain,.23)
    if style in (3,4):
        sc.fx(b,0,'thunder',12,gain-.6)
    if style==5:
        sc.kitnote(b,0,'bell',80,.41,-4+gain)
    if style==6:
        sc.kitnote(b,0,'iron',92,-.27,-5+gain,-370)
