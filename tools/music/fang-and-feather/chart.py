"""Fang & Feather score. Bars start at zero. Lengths and positions are sixteenths."""
from dataclasses import dataclass
import os
from pathlib import Path
import random
import re
import sys
import json

from fetch import HERE, OUT
from voice import PATCH, TIME, PITCHED
from osc import BASSES, KEYS, EFFECTS
STUDIO = Path(os.environ.get('MUSIC_STUDIO_HOME', Path.home() / 'Music/MusicStudio'))
KIT = Path(os.environ.get('MUSIC_STUDIO_SKILL', Path.home() / '.agents/skills/music-studio')) / 'scripts'
sys.path.insert(0,str(KIT))
from songkit import Song

QUALITY = {
    '': (0,4,7), 'm': (0,3,7), '5': (0,7,12), '7': (0,4,7,10),
    'm7': (0,3,7,10), 'maj7': (0,4,7,11), '6': (0,4,7,9), 'm6': (0,3,7,9),
    'add9': (0,4,7,14), 'madd9': (0,3,7,14), 'm9': (0,3,7,10,14), '9': (0,4,7,10,14),
    'maj9': (0,4,7,11,14), 'sus': (0,5,7), 'sus2': (0,2,7), '7sus': (0,5,7,10),
    'dim': (0,3,6), 'dim7': (0,3,6,9), 'm7b5': (0,3,6,10), 'aug': (0,4,8),
}
PERCUSSION = dict(zip(['kick','snare',*PATCH],[
    36,38,35,35,64,62,63,52,40,38,38,37,37,38,39,43,47,77,76,64,64,60,61,62,63,
    46,42,44,46,51,70,82,73,53,49,55]))
GROUP = {'Kit':'drums', 'Hands':'drums', 'Bass':'bass', 'Bed':'pad',
         'Strings':'rhythm', 'Keys':'keys', 'Line':'lead', 'Answer':'other', 'Air':'other'}
PC = dict(zip('CDEFGAB',(0,2,4,5,7,9,11)))


def number(n):
    if isinstance(n,int):
        return n
    m = re.fullmatch('([A-G])([b#]?)([0-9])', n)
    if not m:
        raise ValueError(n)
    return 12*(1+int(m[3])) + PC[m[1]] + {'#':1, 'b':-1, '':0}[m[2]]


def closetone(n, goal):
    return int(n + round((goal-n)/12)*12)


class Chord:
    def __init__(self, symbol):
        m = re.fullmatch(r'([A-G][b#]?)([a-z0-9]*)(?:/([A-G][b#]?))?',symbol)
        if not m:
            raise ValueError(symbol)
        self.name = symbol
        self.quality = m[2]
        self.root = number(m[1]+'3')
        self.pedal = closetone(number((m[3] or m[1])+'2'),36.25)
        self.notes = [self.root+i for i in QUALITY[self.quality]]
        self.triad = self.notes[:3]

    def stack(self, low=54):
        return sorted(set(low + (n-low)%12 for n in self.notes))

    def close(self, prev, low=54):
        options = [self.stack(i) for i in range(low-3,low+6)]
        if not prev:
            return self.stack(low)
        # Minimise inner motion and top-line leaps across changing chord sizes.
        def cost(notes):
            line = abs(notes[-1]-prev[-1]) + abs(notes[0]-prev[0])
            return line + .6*abs(notes[0]-low) + sum(min(abs(n-m) for m in prev) for n in notes)
        return min(options, key=cost)


@dataclass
class Event:
    pos: float
    key: str
    note: int
    length: float
    vel: int
    pan: float
    db: float
    group: str
    rr: int
    cents: float
    bend: float
    legato: bool


class Score:
    def __init__(self, name, bpm, kit, seed, swing=0., level=-16., **mix):
        self.name, self.bpm, self.kit, self.swing, self.seed = name, bpm, kit, swing, seed
        self.s = 15/bpm
        self.level, self.mix = level, mix
        self.rng = random.Random(seed)
        self.score = Song(name,bpm,seed=seed,target_lufs=level)
        self.events = []
        self.bars = 0
        self.chords = []
        self.sections = []
        self.rr = {}
        self.dynamic = []
        self.preview = None
        self.comments = []

    def section(self, name, chords, energy, preview=False):
        a = self.bars
        cells = chords.split() if isinstance(chords,str) else chords
        if not 0 <= energy <= 1 or len(cells)%4:
            raise ValueError(name)
        self.bars += len(cells)
        if preview:
            assert self.preview is None
            self.preview = a
        self.chords.extend(Chord(c) for c in cells)
        self.score.section(a,self.bars,name)
        self.sections.append([a,self.bars,name])
        self.dynamic.extend([energy]*len(cells))
        return a

    def put(self, bar, pos, key, note, length, vel=94, pan=0, db=0, group=None, cents=0,
            bend=0., slur=False, push=0., human=4., swing=None):
        """push and human are milliseconds. Swing moves the back sixteenth of each pair."""
        if key in PERCUSSION:
            note = PERCUSSION[key]
            if not group:
                group = 'Kit' if key in ('kick','snare','rough','snap','tom','rack','break') else 'Hands'
        elif key in EFFECTS:
            group, note = 'Air', 84
        else:
            assert key in PITCHED or key in BASSES or key in KEYS, key
            group = group or ('Bass' if key in BASSES else 'Strings')
            note = number(note)
        assert 14 < note < 117 and length > 0, (key,note,length)
        t = bar*16+pos
        groove = self.swing if swing is None else swing
        t += (1-abs(1-t%2))*groove + (push+self.rng.uniform(-human,human))*.001/self.s
        vel = min(127,max(1,round(vel+self.rng.uniform(-3,3))))
        rr = self.rr.get(key,0)
        self.rr[key] = rr+1
        self.events.append(Event(t,key,note,length,vel,pan,db,group,rr,cents,bend,slur))
        track = key if key not in PERCUSSION else (group+' drums')
        if track not in self.score.tracks:
            idx = len(self.score.tracks)%15
            self.score.add_track(track, key, GROUP[group], channel=9 if key in PERCUSSION else idx + (idx>=9))
        self.score.play(track,0,t,length,note,vel,gate=1.,hum_ms=0,vel_jitter=0)

    def kitnote(self, b, pos, key, v=99, pan=0., db=0., cents=0, ahead=0.):
        duration = TIME.get(key,.22)
        fixed = key == 'kick'
        self.put(b,pos,key,0,duration/self.s,v,pan,db,cents=cents,
                 human=.5 if fixed else 3.9, push=ahead+(4 if key=='snare' else 0))

    def line(self, a, key, music, v=96, db=0, pan=0, octave=0, group='Line', delay=0, gate=.94, cents=0):
        """D5:3 is a dotted eighth. < scoops in, ~ joins, ! accents, ' cuts short.
        G4>D5 places an ornament before the note. A trailing rest can be left implicit.
        A comma separates notes when an entire bar is written in sixteenths.
        """
        prev = None
        end = -100.
        for i, measure in enumerate(music.strip().strip('|').split('|')):
            b = a+i
            if b >= self.bars:
                raise ValueError((b,self.bars,measure))
            pos = 0.
            for raw in measure.replace(',',' ').split():
                tok, _, count = raw.partition(':')
                length = float(count or 1)
                if tok in ('.','-'):
                    pos += length
                    continue
                tag = tok.strip("~!<'^")
                accented = '!' in tok
                linked = '~' in tok and (b*16+pos-end) < .31 and prev
                cut = "'" in tok
                if '>' in tag:
                    before, tag = tag.split('>')
                    self.put(b,pos-.49+delay,key,number(before)+octave,.47,v-22,pan,db,group,cents, -.31, human=2)
                n = number(tag)+octave
                bend = -1.42 if '<' in tok else 1.24 if '^' in tok else 0
                if linked:
                    bend = max(-2.31,min(2.31,(prev-n)*.76))
                g = .54 if cut else .99 if linked else gate
                tone = v+(8 if accented else 0)+(3 if pos in (0,8) else -4 if pos%2 else 0)
                if length < 2:
                    tone -= 4
                self.put(b,pos+delay,key,n,length*g,tone,pan,db,group,cents,bend,bool(linked),
                         push=1 if pos%4==0 else 4, human=4)
                pos += length
                end,prev = b*16+pos,n
            if pos > 16.001:
                raise ValueError((self.name, b, pos, measure))

    def chord(self, b, pos, key, notes, length, vel, pan, db, group='Bed', spread=.048, reverse=False):
        pitches = sorted(notes,reverse=reverse)
        for i,n in enumerate(pitches):
            delay = i*spread
            self.put(b,pos+delay,key,n,max(.45,length-delay),vel+(-3 if i else 1),
                     pan + (i-(len(notes)-1)/2)*.057,db,group,cents=self.rng.uniform(-3,3), human=2)

    def fx(self, bar, pos, key, dur, db=0, pan=0):
        self.put(bar,pos,key,0,dur,100,pan,db, human=0, swing=0)

    def export(self, folder):
        folder.mkdir(parents=True,exist_ok=True)
        self.score.export(str(folder))
        (folder/'session.json').write_text(json.dumps(dict(name=self.name, bpm=self.bpm, kit=self.kit, seed=self.seed,
            chords=[c.name for c in self.chords], dynamic=self.dynamic, preview=self.preview, mix=self.mix,
            events=[vars(e) for e in self.events]), separators=(',',':')),encoding='utf8')
