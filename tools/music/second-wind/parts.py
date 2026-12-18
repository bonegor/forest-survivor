"""One small collection of beat-aligned performances for each fight.

The full arrangements stand alone. Four percussion cues can enter at any
point. Pitched answers have a specific place every four bars, written
against the actual chord there. The playhead decides which ones to use.
"""
from collections import Counter
import json
from pathlib import Path
import runpy
import tempfile

import numpy as np

import orchestra
import synth
from build import PIECES
from players import RATE, UNPITCHED
from score import Chord, HERE, OUT, DIGITAL
from finish import GAME, db, digest, ff, filter_band, lufs, true_peak, write_wav_float

# Each cell holds four beats, with a quarter beat for the initial
# attack and at least three quarters of a beat for the room to decay.
# Two parts play together in each groove. The first hand leads slightly,
# the second sits just behind it. The third pair is the turn into a hook.
# Set the fourth-bar answers lower than the main theme. Dots are rests.
# The symbols 0,1,2 are the triad, 3,4,5 are its upper octave.
# Each theme also has a pair of safe downbeats for repeat attempts.
PARTS = {
    'copper-sun': (
        'doum', 'tek', 'zither', 52, (32,72),
        ('X..x..X...x.x...', '..+.x..o.x....x.'),
        ('X.....x.X..+..x.', '.o.x...x..x..x.x'),
        ('x.....X....xX...', '..g.x..oX+x+.Xx+'),
        ('.2.3402.', '30..2.10')),
    'whitewater': (
        'break', 'shaker', 'ice', 56, (24,64),
        ('....X..g...+X...', 'xo.X+g.xxo.X.ox.'),
        ('..+.x...g...X.g.', 'X.x+o.X.x+Xox.ox'),
        ('....X..go.X+x.X.', 'xg+.xg+.X..xX.+.'),
        ('.23..52.', '4.321.0.')),
    'honey-thief': (
        'rim', 'clap', 'wood', 54, (16,56),
        ('X..o..x....x..+.', '....x.......X...'),
        ('.+..X..og.X...x.', '....X..o....x..+'),
        ('x..g..X...xX..X+', '....X..o.X..x...'),
        ('..2.3..4..2..1..', '3..2..4..2.1..0.')),
    'run-with-the-stag': (
        'drum', 'jingle', 'pizz', 55, (24,56),
        ('X..x.+X.x..+', '...X.g...x..'),
        ('x.+X..X.ox..', '..o..x...X..'),
        ('X..+..X.xxX.', '..oX..+..X.x'),
        ('3..2.1...0..', '..230.2..2..')),
    'black-glass': (
        'floor', 'snare', 'punch', 39, (32,72),
        ('X..+..X....x..x.', '....g...X..o..+.'),
        ('X.x....oX..xX...', '..x..+..x..g..x.'),
        ('X.....x..x..X.x.', '....X..g.XxXgXx+'),
        ('0..0..2.3...2...', '3.2..1..0..2..0.')),
    'lock-and-key': (
        'frame', 'stick', 'harpsi', 51, (8,56),
        ('X..+..x.X...x...', '..+..x...ox..+x.'),
        ('x..x...+..X...x.', 'X.og..X.o..x..X.'),
        ('X..+..x...X.X...', '..+.x..gX.oxXx.+'),
        ('3.2.1.0.2..31...', '.230..21')),
    'bone-parade': (
        'rim', 'stick', 'plunk', 43, (16,48),
        ('X....xX..+..', '..ox.x..xX.o'),
        ('x..+.xX....x', 'X..x..+.ox.+'),
        ('X..x..X.xx..', '...X.g..xX+x'),
        ('0..2.13..2..', '3.21..2.10..')),
    'fire-below': (
        'drum', 'clap', 'bend', 52, (32,64),
        ('X.....x...x.X...', '...+..X..x..X..o'),
        ('X..x..X.....x...', '....x..x..X...x.'),
        ('X.....X..x..X.X.', '...x...x.X..Xxx.'),
        ('0..2..320.2.3...', '.3.21.20')),
    'red-flag': (
        'snare', 'clap', 'stab', 54, (24,72),
        ('..o.X..g..o.x...', '....X.......X...'),
        ('...x..X...x.X..o', '....x.x.....X..+'),
        ('....X..g..oxXxX.', '....x..+X..x....'),
        ('0.0...2.3..2....', '.230.2.0')),
    'iron-wings': (
        'kettle', 'march', 'call', 38, (24,64),
        ('X..+..X.x..+', '..+Xgo..oX..'),
        ('X....xx..X..', 'g..X.ox..Xgx'),
        ('X..x..X.xx..', '..oX..g.xXXx'),
        ('0..2.13..2..', '3..1..0.23..')),
    'skybreaker': (
        'timpani', 'march', 'bows', 54, (24,72),
        ('X.....X.x..+..x.', '....X..g...oX...'),
        ('x...x.x.X...x...', '..o.X.o..x..X.+.'),
        ('X..+..x.X..xX...', '..o.x..o+gXgxXX.'),
        ('0.2.3..4..23..2.', '3..4..523.2.1.0.')),
}
VELOCITY = {'X':114,'x':99,'+':86,'o':72,'g':59}


def render(score, slug):
    low, high, lead, floor, entries, a, b, fill, motifs = PARTS[slug]
    beat = 60 / score.bpm
    # Store whole MPEG frames. Some decoders otherwise append up to
    # 46 samples of padding to a short final MP3 packet.
    size = int(np.ceil(5 * beat * RATE / 1152)) * 1152
    rng = np.random.default_rng(score.seed)
    counts = Counter()

    def cue(lines, target):
        wave = np.zeros((2, size), dtype='f')
        for voice, pattern, gain, pan, delay, chord in lines:
            if not chord and voice not in UNPITCHED and voice not in DIGITAL:
                raise ValueError(f'Pitched instrument in untuned groove: {voice}')
            subdivision = 4 * beat / len(pattern)
            for i, symbol in enumerate(pattern):
                if symbol == '.':
                    continue
                velocity = (108 if not i else 98) if chord else VELOCITY[symbol]
                velocity += int(rng.integers(-4, 5))
                pitch = chord.degrees(floor)[int(symbol)] if chord else (43 if voice == 'floor' else 60)
                after = next((j for j in range(i+1, len(pattern)) if pattern[j] != '.'), len(pattern))
                length = subdivision * min(2, after-i) * (.93 if chord else .62)
                play = synth.render if voice in DIGITAL else orchestra.perform
                key = voice, pitch
                note, ahead = play(voice, pitch, velocity, length, counts[key], rng)
                counts[key] += 1
                t = .25 * beat + i * subdivision + delay + rng.normal(0, .002)
                at = round(t * RATE) - ahead
                start = max(0, at)
                end = min(size, at + len(note))
                level = gain * np.sqrt([[1-pan], [1+pan]])
                wave[:, start:end] += note[start-at:end-at].T * level
        wave = filter_band(wave, 108 if lead != 'punch' else 79, 14500)
        # A few short room reflections, without copying a tail into the pickup.
        dry = wave.copy()
        for lag, level in ((.021,.17),(.039,.12),(.074,.10),(.111,.07),(.163,.035)):
            pos = round(lag*RATE)
            wave[:,pos:] += dry[::-1,:-pos] * level
        wave[:, :512] *= np.linspace(0, 1, 512)
        wave[:, -4096:] *= np.linspace(1, 0, 4096)**2
        # Round peaks independently, so a crash cannot turn the next cue down.
        wave *= 10**((target - lufs(wave, RATE))/20)
        wave = .46*np.tanh(wave/.46)
        return wave

    # Keep the metallic offbeats behind the guitar under a full horde.
    # Leave space for the snare when extra claps join the band.
    rhythm = {'fire-below':-25.5, 'red-flag':-25.5, 'run-with-the-stag':-24.25}.get(slug, -22.5)
    upper = .49 if high == 'jingle' else .78
    sounds = [cue([(low, left, 1, -.12, -.003, None), (high, right, upper, .16, .006, None)], rhythm)
              for left, right in (a, b, fill)]
    # An unpitched, single-beat response to an ultimate.
    sounds.append(cue([(low, 'X.x.............', 1, 0, 0, None),
                       ('crash', 'x...............', .48, .17, .003, None),
                       (high, 'X..+............', .78, -.19, .002, None)], -22.25))
    answers = {}
    grid = []
    assert len(score.curves['mix']) * 8 == score.cursor
    for bar in range(3, score.cursor, 4):
        # Even at maximum pressure, keep the written breaks and quiet solos.
        if score.curves['mix'][bar//8] <= -1.65:
            grid.append(0)
            continue
        name = score.changes[bar]
        phrase = motifs[bar % 8 == 7]
        if (name, phrase) not in answers:
            answers[(name, phrase)] = len(sounds)
            sounds.append(cue([(lead, phrase, 1, .16 if bar%8 == 7 else -.19, -.004, Chord(name))], -23.75))
        grid.append(answers[(name, phrase)])
    assert all(0 < n < score.cursor and n%8 == 0 and grid[n//4] for n in entries)
    return np.concatenate(sounds, axis=1), dict(bpm=score.bpm, entries=entries, grid=grid, stride=size)


def build():
    meta, table = {}, {}
    assert tuple(PARTS) == PIECES[2:-2]
    OUT.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=OUT) as work:
        for slug in PARTS:
            score = runpy.run_path(str(HERE/(slug+'.py')))['S']
            audio, info = render(score, slug)
            mix = Path(work)/(slug+'.wav')
            write_wav_float(str(mix), RATE, audio)
            report = dict(samples=audio.shape[1], rate=RATE, **info)
            dests = [('ogg', 'second-wind', 'libvorbis'), ('mp3', 'portable/second-wind', 'libmp3lame')]
            for fmt, base, codec in dests:
                dest = GAME/base/'parts'/(slug+'.'+fmt)
                encoded = mix.with_suffix('.'+fmt)
                ff('-i', mix, '-c:a', codec, '-q:a','4', '-metadata','title='+score.title+' - Battle parts', encoded)
                decoded = np.frombuffer(ff('-i',encoded,'-f','f32le','-',capture=True),'<f4').reshape(-1,2).T
                if decoded.shape != audio.shape or not np.isfinite(decoded).all():
                    raise ValueError(f'Bad {fmt} decode on {slug}: {decoded.shape} != {audio.shape}')
                peak = db(true_peak(decoded))
                strips = np.split(decoded, audio.shape[1]//info['stride'], axis=1)
                levels = [round(float(lufs(clip, RATE)),2) for clip in strips]
                if max(levels) > -20 or min(levels) < -28 or peak > -3.5:
                    raise ValueError(f'Check levels on {slug} {fmt}: {levels}, peak={peak}')
                report[fmt] = dict(lufs=levels, peak=round(peak,2), sha256=digest(encoded), bytes=encoded.stat().st_size)
                dest.parent.mkdir(exist_ok=True,parents=True)
                dest.write_bytes(encoded.read_bytes())
            meta[slug] = report
            table[slug] = info
            print(slug, info['grid'], len(strips), flush=True)
    (GAME/'second-wind/parts/manifest.json').write_text(json.dumps(meta,indent=2)+'\n', encoding='utf-8', newline='\n')
    output = GAME.parents[1]/'js/engine/battle-parts.js'
    rows = ['// Generated from tools/music/second-wind/parts.py at 44100 Hz.',
            '// One entry per four bars. Zero preserves an arranged break.',
            'export const BATTLE_PARTS = Object.freeze({']
    for slug, info in table.items():
        rows.append(f"  '{slug}': {{ bpm: {info['bpm']}, entries: {list(info['entries'])}, "
                    f"stride: {info['stride']}, grid: {info['grid']} }},")
    output.write_text('\n'.join(rows)+'\n});\n', encoding='utf-8', newline='\n')


if __name__ == '__main__':
    build()
