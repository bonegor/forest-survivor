"""Short score notation for Second Wind. Positions are sixteenths, bars start at zero."""
from dataclasses import dataclass
import os
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'out/second-wind'
STUDIO = Path(os.environ.get('MUSIC_STUDIO_HOME', Path.home() / 'Music/MusicStudio'))
KIT = Path(os.environ.get('MUSIC_STUDIO_SKILL', Path.home() / '.agents/skills/music-studio')) / 'scripts'
sys.path.insert(0, str(KIT))
from songkit import Song, n, NOTE_INDEX, SHREDDAGE_RANGE, SHREDDAGE_KS, GM

from players import SECTIONS, UNPITCHED
from synth import PERC, BASSES

QUALITY = {
    '': (0, 4, 7), 'm': (0, 3, 7), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10),
    'maj7': (0, 4, 7, 11), 'sus4': (0, 5, 7), 'sus2': (0, 2, 7),
    '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), 'dim': (0, 3, 6), 'dim7': (0, 3, 6, 9),
    'add9': (0, 4, 7, 14), 'm9': (0, 3, 7, 10, 14), 'madd9': (0, 3, 7, 14),
    'aug': (0, 4, 8), 'm7b5': (0, 3, 6, 10), '5': (0, 7), '7sus4': (0, 5, 7, 10),
}


@dataclass
class Chord:
    name: str

    def __post_init__(self):
        main, _, bottom = self.name.partition('/')
        root, colour = re.fullmatch('([A-G][b#]?)(.*)', main).groups()
        self.key = NOTE_INDEX[root]
        self.steps = QUALITY[colour]
        self.low = NOTE_INDEX[bottom or root]

    def root(self, lo=40):
        return lo + (self.key-lo) % 12

    def bass(self, lo=28):
        return lo + (self.low-lo) % 12

    def voice(self, lo=55):
        return sorted(lo + (self.key-lo+s) % 12 for s in self.steps)

    def nearest(self, previous, floor=46, ceiling=77):
        """Close chord inversions with common tones held by the same player."""
        if not previous:
            return self.voice((floor + ceiling - 12) // 2)
        candidates = set()
        for low in range(floor, ceiling - 5):
            chord = tuple(self.voice(low))
            if chord[-1] <= ceiling:
                candidates.add(chord)
        def distance(chord):
            # Keep the outer voices in place as sevenths enter or leave.
            movement = sum(min(abs(p-q) for q in previous) for p in chord)
            return (movement + abs(chord[0]-previous[0]) + abs(chord[-1]-previous[-1]), chord)
        return list(min(candidates, key=distance))

    def degrees(self, lo=48):
        r = self.root(lo)
        return [r, r+self.steps[1], r+self.steps[2], r+12, r+12+self.steps[1], r+12+self.steps[2], r+24, r+26]

    def guitar(self, octaves=False):
        r = self.root()
        return [r, r+7, r+12] if octaves else [r, r+7]


def phrases(text, size=16):
    for bar in text.strip().strip('|').split('|'):
        pos = 0
        events = []
        for word in bar.split():
            note, _, value = word.partition(':')
            length = float(value or (1 if size == 12 else 2))
            if note != '-':
                events.append((pos*16/size, length*16/size, n(note.strip('!')), 8 if '!' in note else 0))
            pos += length
        if pos > size + .01:
            raise ValueError(f'Too many notes in {bar} ({pos}/{size})')
        yield events


# Gain in dB relative to an active stem. The percentages to the right are
# pan, hall send, rhythmic delay send and kick ducking depth in dB.
PATCH = {
    'kick': (0, 0, .013, 0, 0), 'snap': (-4, 0, .24, 0, 0), 'break': (-4, 0, .23, 0, 0),
    'floor': (-4, .11, .26, 0, 0), 'hat': (-14, .26, .10, 0, 0), 'wash': (-12, -.18, .38, 0, 0),
    'sweep': (-15, 0, .55, 0, 0), 'down': (-17, 0, .44, 0, 0),
    'boom': (-3, 0, .30, 0, 0), 'crash': (-12, .12, .38, 0, 0),
    'tamb': (-13, .32, .20, 0, 0), 'shaker': (-16, -.29, .13, 0, 0),
    'clap': (-10, .02, .25, 0, 0), 'timpani': (-4, -.22, .39, 0, 0),
    'piano': (-4, -.12, .30, .11, 1.1), 'harp': (-6, .22, .37, .1, 1),
    'strings': (-5, -.18, .39, 0, 1.1), 'viola': (-7, .23, .42, 0, 1.5),
    'cello': (-6, .16, .33, 0, 1.4), 'fiddle': (-5, -.08, .38, .08, .65),
    'horn': (-5, .15, .41, 0, 1.2), 'brass': (-6, -.15, .39, .03, 1),
    'low': (-6, .20, .25, 0, 1.6), 'middle': (-8, .26, .25, 0, 1.2),
    'bows': (-7, -.24, .31, 0, 1), 'chime': (-12, .27, .39, .15, .6),
    'aura': (-10, 0, .23, 0, 2.8), 'dust': (-8, 0, .28, .12, 3.2),
    'sail': (-6, 0, .23, .16, 1.8), 'glide': (-6, 0, .27, .15, 1.5),
    'kit': (-5, 0, .13, 0, 0), 'guitar': (-6, 0, .13, 0, 1.1),
}
DIGITAL = PERC | BASSES | {'key', 'wire', 'ice', 'sail', 'dust', 'aura', 'glide', 'glacier', 'spark', 'ocarina', 'vault'}


class Score(Song):
    def __init__(self, title, bpm, key, seed, preview, *, room=1.55, mix=-12, game=-16, delay=.75):
        super().__init__(title, bpm, seed=seed, target_lufs=mix)
        self.seed, self.preview, self.key = seed, preview, key
        self.room, self.delay, self.game = room, delay, game
        self.cursor = 0
        self.parts, self.groups, self.changes = {}, {}, []
        self.curves, self.amps = {}, {}

    def add(self, track, timbre=None, *, db=None, pan=None, hall=None, echo=None, duck=None, group=None, amp=None):
        timbre = timbre or track
        role = 'keys'
        cfg = timbre
        ks, limits = None, None
        if timbre == 'drums':
            cfg, role = 'kit', 'drums'
        elif timbre in ('metal_rhythm', 'rock_rhythm', 'clean_gtr', 'metal_lead', 'rock_lead', 'clean_echo'):
            cfg, role = 'guitar', 'rhythm'
            ks, limits = SHREDDAGE_KS, SHREDDAGE_RANGE
        elif timbre == 'acoustic':
            # Six steel strings, from open low E to high E at fret 20.
            cfg, role, limits = 'guitar', 'acoustic', (40, 84)
        elif timbre in PERC | UNPITCHED.keys():
            role = 'drums'
        elif timbre in BASSES or timbre == 'bass':
            role = 'bass'
            if timbre == 'bass':
                limits = (28,55)
        elif timbre not in DIGITAL | SECTIONS.keys():
            raise ValueError(timbre)
        if amp is not None:
            if role != 'rhythm' or amp not in ('crunch', 'rock', 'metal'):
                raise ValueError(f'Unsupported amplifier {amp} for {timbre}')
            self.amps[track] = amp
        if track in self.parts:
            raise ValueError(f'Duplicate part {track}')
        patch = PATCH.get(cfg, (-2, 0, 0, 0, 4) if role == 'bass' else
                          (-9, .06, .23, 0, 0) if role == 'drums' else (-7, 0, .32, .085, 1.1))
        self.parts[track] = tuple(x if x is not None else p for x, p in zip((db, pan, hall, echo, duck), patch))
        self.groups[track] = group or dict(drums='Drums', bass='Bass', keys='Harmony', rhythm='Guitars', acoustic='Guitars')[role]
        channel = 9 if role == 'drums' else [n for n in range(16) if n != 9][len(self.tracks) % 15]
        return self.add_track(track, timbre, role, channel=channel, keyswitches=ks, prange=limits)

    def note(self, part, bar, pos, length, pitch, vel=103, gate=.94, art=None, hum=3):
        if part not in self.tracks:
            self.add(part)
        if isinstance(pitch, str):
            pitch = n(pitch)
        self.play(part, bar, pos, length, pitch, vel, gate=gate, art=art, hum_ms=hum, vel_jitter=4)

    def line(self, part, bar, score, vel=105, *, octave=0, gate=.97, size=16, shift=0, hum=3, lag=0):
        for i, events in enumerate(phrases(score, size)):
            for pos, length, pitch, accent in events:
                accent += 3 if pos in (0, 8) else -8 if length <= 1.4 else 0
                self.note(part, bar+i, pos+lag, length, pitch + 12*octave + shift, vel+accent, gate, hum=hum)

    def hits(self, part, bar, pattern, vel=105, pitch=60, *, length=1, shift=0, hum=3):
        if isinstance(pattern, str):
            seq = pattern.replace(' ', '')
            for i, key in enumerate(seq):
                if key not in '.-':
                    self.note(part, bar, i * 16/len(seq)+shift, length, pitch,
                              vel + {'X':6,'x':0,'+':-11,'o':-20,'g':-35}[key], hum=hum)
        else:
            for i in pattern:
                self.note(part, bar, i+shift, length, pitch, vel, hum=hum)

    def drums(self, bar, kick, snare, hats='', vel=112, *, kind='snap', tone=30, cymbal=True):
        self.hits('kick', bar, kick, vel, tone, hum=1)
        self.hits(kind, bar, snare, vel-2, 52)
        if hats and cymbal:
            self.hits('hat', bar, hats, vel-17, 42, shift=.033)

    def kit(self, bar, part, pattern, vel=108):
        if 'kit' not in self.tracks:
            self.add('kit', 'drums')
        self.hits('kit', bar, pattern, vel, GM[part])

    def pulse(self, part, bar, c, grid, vel=101, lo=48, gate=.79, length=None):
        """One bar. 0/1/2 = triad, 3/4/5/6 = upper notes, 7 = ninth, dot = rest."""
        notes = c.degrees(lo)
        step = 16/len(grid)
        for i, v in enumerate(grid):
            if v != '.':
                accent = 6 if i%4 == 0 else -6 if i%2 else 0
                self.note(part, bar, i*step, length or step, notes[int(v)], vel+accent, gate)

    def low(self, part, bar, c, events, vel=108, lo=28, *, gate=.89):
        r = c.bass(lo)
        for i, item in enumerate(events):
            pos, length, *attrs = item
            interval = attrs[0] if attrs else 0
            offset = attrs[1] if len(attrs) > 1 else (3 if i == 0 else -4 if length < 1.6 else 0)
            self.note(part, bar, pos, length, r+interval, vel+offset, gate, hum=2)

    def strum(self, part, bar, when, length, notes, vel=96, *, spread=.15, gate=.96):
        for i, pitch in enumerate(notes):
            offset = spread * i
            self.note(part, bar, when+offset, max(.3, length-offset), pitch, vel-4+i*3, gate)

    def rhythm(self, part, bar, c, pattern, vel=112):
        for when, length, mute in pattern:
            self.note(part, bar, when, length, c.guitar(not mute), vel+(0 if mute else 5),
                      .77 if mute else .95, 'mute' if mute else 'sus', hum=2)

    def fill(self, bar, start=12, kind='snap', roll='0123'):
        # Pitch descends through a snare/tom hand-off. Replace only the kit notes in the way.
        for p in ('hat','snap','break','kick','floor'):
            if p in self.tracks:
                self.remove(p, bar, start-.15, 15.99)
        for i, word in enumerate(roll):
            if word == '.':
                continue
            t = start+i*(16-start)/len(roll)
            if word == 'k':
                self.hits('kick', bar, [t], 115, 30)
            elif word in 'sSg':
                self.hits(kind, bar, [t], {'s':102,'S':118,'g':79}[word], 52)
            else:
                self.hits('floor', bar, [t], 103+i%2*9, 49 - int(word)*4)

    def block(self, label, changes):
        chords = changes.split() if isinstance(changes,str) else list(changes)
        start = self.cursor
        self.cursor += len(chords)
        self.section(start, self.cursor, label)
        self.changes.extend(chords)
        return [(start+i, i, Chord(ch)) for i, ch in enumerate(chords)]

    def rest(self, part, first, bars=1, start=0, end=16):
        """Leave space in a part, allowing for timing variations at bar lines."""
        for b in range(first, first + bars):
            self.remove(part, b, start - .16, end - .16)

    def shape(self, *levels, group='mix'):
        """One relative level in dB per section, reached on its first beat."""
        if len(levels) != len(self.sections):
            raise ValueError(f'{self.title} {group}: need {len(self.sections)} levels')
        self.curves[group] = levels

    def answers(self, part, bar, phrase, velocity, **kwargs):
        """Replace a passage so the first voice can take a breath."""
        self.rest(part, bar, len(phrase.strip().strip('|').split('|')))
        self.line(part, bar, phrase, velocity, **kwargs)

    def pocket(self, parts, feel=0, swing=0, grid=2):
        """Push or lay back by milliseconds. Delay the offbeats separately."""
        for part in parts:
            for note in self.tracks[part]['notes']:
                beat = note[0] / grid
                offbeat = abs(beat - round(beat)) < .12 and round(beat) % 2
                offset = (feel + (swing if offbeat else 0)) / (1000 * self.s16)
                note[0] = max(0., note[0] + offset)

    def choir(self, part, start, bars=8, vel=94, lo=47, hi=71, gate=1, omit=()):
        """A sustained bed with the inner parts moving by the shortest path."""
        previous = None
        for i in range(bars):
            chord = Chord(self.changes[start+i])
            notes = chord.nearest(previous, lo, hi)
            previous = notes
            if i not in omit:
                self.note(part, start+i, 0, 16, notes, vel + (3 if i % 4 == 0 else -2 if i % 2 else 0),
                          gate=gate, hum=6)

    def phrase(self, *parts, stress=(2, -2, 4, -4), breath=4, lag=0, connected=.986):
        """Shape a solo in groups of bars. Lift on short repeated notes, join steps
        under the same bow or breath, bring out longer notes and leave the
        end of a phrase clear for the reply. Positions are in sixteenths.
        """
        for part in parts:
            notes = sorted(self.tracks[part]['notes'])
            for k, note in enumerate(notes):
                start, length, pitch, velocity, _ = note
                bar = int((start+.32)//16)
                slot = bar % breath
                next_note = notes[k+1] if k+1 < len(notes) else None
                duration = (next_note[0] - start) if next_note else float('inf')
                join = abs(duration-length) < .32 + .11*length
                end = slot == breath-1 and start + length >= (bar+1)*16-.95
                step = join and 0 < abs(next_note[2] - pitch) <= 3
                pickup = length < 1.5
                accent = -9 if pickup else 4 if length >= 4.5 else -3
                if join:
                    # Tongue separated notes and repeated pitches. Do not
                    # overlap repeated notes in the exported MIDI file.
                    gate = connected if step and not end else .81 if end else .905
                    note[1] = max(.24, duration * (gate + self.rng.uniform(-.041, .005)))
                elif length > 2:
                    note[1] *= self.rng.uniform(.87, .987)
                delay = lag + (6 if end else -5 if pickup else 0)
                note[0] = max(0., start + delay / (1000 * self.s16))
                note[3] = min(125, max(28, velocity + stress[slot % len(stress)] + accent))
