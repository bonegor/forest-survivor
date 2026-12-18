"""Short musical answers for the live, sample-aligned BattleScore player."""
import math
import numpy as np
from album import OUT, GAME, HERE, RATE, PIECES, load, save, sha, ff, decode, db, amp, frames, lufs, true_peak, write_wav_float
from chart import Score
from motion import beat
from play import layer, circ_filter

# Four-beat hand parts and turnarounds. The last pattern names chord tones,
# beginning on the chord's root and running across two octaves. Dots rest.
LINES = {
    # Two safe alternate entrances, first hand, second hand, turnaround, answering instrument, figure
    'saltwind': ([24,56], 'D..h ..T. .mbt H.h.', 'H..m .tD. ..Ht ..c.', 'B..k ..t. ...t T.g.', 'lute', '2..3 ..4. 2..1 0...'),
    'diamond-dust': ([16,48], 'x..s .+.. X..s .a..', '.a.. s..i .x.. +.x.', 'b... ..a. ...a .tg.', 'vibes', '..4. 2..3 ..1. 2...'),
    'bramble-jam': ([24,64], '..m. h..t ..H. .mb.', 'D..h .m.. T.b. c..b', 'o... r..v ..r. .tt.', 'tenor', '...2 4..3 .0.. 2...'),
    'outfox': ([24,80], 'L..m ..t. d..c ..T.', 'D... ..T. .h.m .bt.', 'B..t ..g. T... .tg.', 'harp', '0..2 ..3. 4.2. .1..'),
    'all-teeth': ([16,64], 'B... K..t ..T. ..t.', 'T..t ..B. .u.. t.T.', 't.T. ..t. ..Tg .tt.', 'grit', '0..2 ..3. .0.. 2...'),
    'bellwether': ([16,64], 'L..w .k.. .l.. ..k.', '..w. ..L. ...k W..l', 'o... ..v. .R.. ..t.', 'kalimba', '.3.. 1..4 ..3. 2...'),
    'underfoot': ([16,48], 'T..w ..L. t..h ..c.', 'D..m .H.. B..H .t..', 't..T .v.. t.t. T...', 'mbira', '0..3 ..2. .1.. 3...'),
    'sulphur-road': ([16,48], 'D..t .mH. ..h. ..B.', 'H..b ..t. .Dh. T.h.', 'T... .t.. .tt. .T..', 'lute', '0..2 .3.. 2.4. .3..'),
    'bull-rush': ([16,56], 'B..t ..T. .g.. t...', '.u.. t..v ..T. ..t.', 'B..k ..t. T.gt .T..', 'sax', '2..3 .4.. ..3. 2...'),
    'wingclap': ([24,48], 'B..t ..K. ...g ..t.', 'T... ..t. ...T t.g.', 'B..t .t.. ..gt T...', 'brass', '0..3 ..2. 4..3 .0..'),
    'sky-hunt': ([16,80], 'B... ..T. t..T .t..', 'T..g ..t. .B.. t.T.', 'B..t ..T. t.g. Tt..', 'grind', '..2. 3..4 2..1 0...')
}
JS = GAME.parents[1] / 'js/engine/battle-parts.js'


def part(sc, slots, index, stride):
    effects = np.zeros((2,stride),dtype='f')
    for event in slots.events:
        layer(sc,event,effects,event.pos+1)   # one sixteenth of pre-roll
    effects = circ_filter(effects,72 if index < 4 else 158,13800)
    # No circular carry-over between unrelated slots.
    dry = effects.copy()
    for ch in range(2):
        at = frames(.021+.018*ch)
        effects[ch,at:] += dry[1-ch,:-at]*.14
        if index>=4:
            at = frames(sc.s*3.0)
            effects[ch,at:] += dry[1-ch,:-at]*.19
    effects[:,:frames(.022)] = 0
    effects[:,-frames(.19):] *= np.linspace(1.,0.,frames(.19))**2
    # Keep the occasional ultimate head above the groove without competing with its own weapon.
    target = [-24.8,-25.1,-24.4,-21.6][index] if index<4 else -23.6
    effects = np.tanh(effects*amp(-18-lufs(effects,RATE))*1.87)
    effects *= amp(min(target-lufs(effects,RATE),-5.0-db(true_peak(effects))))
    return effects


def build(identifier):
    sc = load(identifier)
    entries, r, l, turn, key, figure = LINES[identifier]
    grid = []
    replies = {}
    for i in range(0,sc.bars,4):
        if sc.dynamic[i] < .6:
            grid.append(0)
            continue
        chord = sc.chords[i+3]
        grid.append(4 + list(replies).index(chord.name) if chord.name in replies else 4+len(replies))
        replies[chord.name] = chord
    assert 0 in grid and grid[0] and all(grid[b//4] for b in entries)
    stride = math.ceil(sc.s*20*RATE/1152)*1152
    voices = []
    for index in range(len(replies)+4):
        slot = Score('Answer',sc.bpm,sc.kit,sc.seed+index,sc.swing)
        if index<3:
            is_hand = identifier in ('saltwind','diamond-dust','bramble-jam','outfox','bellwether',
                                      'sulphur-road','underfoot') and index!=2
            beat(slot,0,[r,l,turn][index],0.,is_hand,1 if index==0 else 6)
        elif index==3:
            slot.kitnote(0,0,'big',105,0,1.3,-278)
            slot.kitnote(0,.01,'crash',106,.31,1.1,-210)
            slot.kitnote(0,0,'slap',113,-.13,1.)
            slot.kitnote(0,3,'rack',101,-.29,-3.3)
            slot.kitnote(0,6,'tom',106,.21,-2.36)
            slot.fx(0,0,'airfall',13,-1.47,-.28)
        else:
            chord = list(replies.values())[index-4]
            tones = chord.triad
            length = 1.36 if key in ['brass','sax','tenor'] else 2.06
            for pos, k in enumerate(figure.replace(' ','')):
                if k=='.':
                    continue
                degree = int(k)
                n = tones[degree%3]+12*(degree//3)
                if key=='grind':
                    n -= 12
                if key in ('vibes','kalimba'):
                    n += 12
                slot.put(0,pos,key,n,length,101 if pos%4==0 else 94,.32 if degree%2 else -.3,0,'Answer')
        voices.append(part(sc,slot,index,stride))
    strip=np.concatenate(voices,axis=1)
    data=dict(bpm=sc.bpm,entries=entries,stride=stride,grid=grid)
    item=dict(**data,samples=strip.shape[1],rate=RATE,chords=list(replies))
    raw = OUT / identifier / 'answers.wav'
    write_wav_float(str(raw),RATE,strip)
    for ext, codec in (('ogg',['libvorbis','-q:a','4.1']),('mp3',['libmp3lame','-q:a','5','-write_xing','1'])):
        dst = (GAME if ext=='ogg' else GAME/'portable') / HERE.name / 'parts' / f'{identifier}.{ext}'
        dst.parent.mkdir(exist_ok=True,parents=True)
        ff('-i',raw,'-c:a',*codec,'-fflags','+bitexact',dst)
        x=decode(dst)
        assert x.shape==strip.shape
        loud = [round(lufs(w,RATE),2) for w in np.split(x,len(voices),axis=1)]
        peak=round(db(true_peak(x)),2)
        item[ext]=dict(bytes=dst.stat().st_size,sha256=sha(dst),peak=peak,lufs=loud)
        print(identifier,ext,dst.stat().st_size,peak,min(loud),max(loud),flush=True)
        assert max(loud)<=-20 and min(loud)>=-28 and peak<-3.5 and dst.stat().st_size<350000
    return data,item


if __name__=='__main__':
    manifest = {}
    lines = ['// Generated from tools/music/fang-and-feather/parts.py at 44100 Hz.',
             '// One cue per four bars. Zero preserves an arranged break.',
             'export const BATTLE_PARTS = Object.freeze({']
    for identifier in PIECES:
        if identifier in LINES:
            data,item=build(identifier)
            manifest[identifier]=item
            props = ', '.join(f'{key}: {value}' for key,value in data.items())
            lines.append(f"  '{identifier}': {{ {props} }},")
    JS.write_text('\n'.join(lines+['});','']),encoding='utf8',newline='\n')
    save(GAME/HERE.name/'parts/manifest.json',manifest)
