"""Render shared audio strips for Web Audio and individual MP3s for media-only players."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import re
import subprocess

import numpy as np
from session import RATE, ROOT, OUT, USED, Take, fetch, frames, loud, wavfile
from arsenal import release
from impact import strike, surface, blast, fallen

DEST = ROOT / 'public/audio/sfx/field'
JS = ROOT / 'public/js/engine'
GROUPS = {
    'cut': 'sword scythe orbit echo greatsword guard shield charge votive wing glaive',
    'chop': 'chop throw',
    'shaft': 'bow crossbow ratchet split wire',
    'pierce': 'knife whip hook spikes',
    'crush': 'rune pillar bell horn vortex bones',
    'flame': 'flame glass',
    'ice': 'ice',
    'spark': 'chain storm',
    'spirit': 'ray pendulum lantern star wisp aura hourglass crow',
    'tangle': 'thorn root briar',
    'coin': 'coin penny forge crown return hail arc foundry',
    'venom': 'puff mist drain',
}
PARTS = {p: hit for hit, kinds in GROUPS.items() for p in kinds.split()}


def emit(groups):
    # The same form table drives the alternate presets and offline fallback.
    table = (JS/'weapon-voices.js').read_text('utf8')
    forms = re.findall(r"^  \['(\w+)', '(\w+)', '(\w+)', \d+\]", table, re.M)
    if len(forms) != 54:
        raise ValueError(f'Check the arsenal and update the grouping table for {len(forms)} weapons.')
    for base, evo, part in forms:
        for key in (base, evo):
            up = key == evo
            voice = 'penny' if key.startswith('pqc') else part
            group = 'steel' if voice in GROUPS['cut'].split()+GROUPS['pierce'].split()+GROUPS['chop'].split()+GROUPS['shaft'].split() else 'wild'
            count = 5 if key in ['sword','bow','axe','fireball','daggers','twinaxes'] else 3
            groups[group][key] = [PARTS[voice], [release(Take(key, n), 'furnace' if voice=='forge' else voice, up) for n in range(count)]]
            if voice in ('glaive', 'return'):
                for phase in ('return', 'catch'):
                    groups[group][key + '-' + phase] = [None, [release(Take(key,n), voice, up, phase) for n in range(3)]]
    for k in (*GROUPS, 'critical'):
        groups['impact']['strike-'+k] = [None, [strike(Take(k,n), k) for n in range(4)]]
    for k in 'flesh bone stone shield plate slime shell bark ghost'.split():
        groups['impact']['target-'+k] = [None, [surface(Take(k,n), k) for n in range(4)]]
    for k in 'storm fire iron void blast'.split():
        groups['impact']['blast-'+k] = [None, [blast(Take(k,n), k) for n in range(3)]]
    for k in 'blood bones goo ecto ash dark sand ice sap gold'.split():
        groups['impact']['death-'+k] = [None, [fallen(Take(k,n), k) for n in range(4)]]


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def single_clips(cues):
    """One bounded clip per cue for players that only support media elements.

    A timeupdate event on a long strip can arrive after the next attack
    has started. A complete MP3 also works in players without Blob URLs.
    """
    direct = DEST / 'direct'
    direct.mkdir(exist_ok=True)
    material = {k:wavfile.read(OUT/(k+'.wav'),mmap=True)[1] for k in ('steel','impact','wild','scene')}

    def encode(item):
        key, (group, _, start, length, *_rest) = item
        assert re.fullmatch('[a-zA-Z0-9_-]+',key)
        x = material[group][start:start+length]
        dst = direct / (key+'.mp3')
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(RATE),'-ac','1','-i','-',
                        '-c:a','libmp3lame','-b:a','112k','-fflags','+bitexact',str(dst)],
                       input=x.tobytes(), check=True)
        y = np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(dst),'-f','f32le','-']), '<f4')
        # A final MP3 frame can leave a few zero samples on a short file.
        assert 0 <= len(y)-len(x) < frames(.004) and np.max(np.abs(y)) < .98, key
        assert np.max(np.abs(y[len(x):]),initial=0) < .001, key
        assert abs(loud(x)-loud(y)) < .012, key
        assert np.dot(x,y[:len(x)]) > .84*np.linalg.norm(x)*np.linalg.norm(y), key
        return dst.stat().st_size

    with ThreadPoolExecutor(max_workers=4) as pool:
        sizes = list(pool.map(encode,cues.items()))
    print(len(sizes),'single clips,',sum(sizes),'bytes',flush=True)


def bank(group, material, files, cues):
    gap = np.zeros(frames(.04), dtype='float32')
    samples = [gap]
    cursor = len(gap)
    for name, (impact, versions) in material.items():
        cuts = []
        assert name not in cues
        for n, x in enumerate(versions):
            assert np.isfinite(x).all() and .001 < loud(x) and abs(x).max() < .75, (name,n)
            samples.extend([x, gap])
            cuts.extend([cursor, len(x)])
            cursor += len(x)+len(gap)
        cues[name] = [group, impact, *cuts]
    src = OUT / (group+'.wav')
    wavfile.write(src, RATE, np.concatenate(samples))
    copies = {}
    for fmt, codec in (('ogg', ['-c:a','libvorbis','-q:a','5']), ('mp3', ['-c:a','libmp3lame','-q:a','2'])):
        dst = DEST/f'{group}.{fmt}'
        args = ['ffmpeg', '-v','error','-y','-i', str(src), *codec, '-fflags', '+bitexact', str(dst)]
        subprocess.run(args, check=True)
        x = np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(dst),'-f','f32le','-']), '<f4')
        assert abs(len(x) - cursor) < frames(.004)
        assert np.isfinite(x).all() and np.max(np.abs(x)) < .98
        for name, (_, versions) in material.items():
            for n, raw in enumerate(versions):
                pos = cues[name][2+n*2]
                y = x[pos:pos+len(raw)]
                # The engine plays these exact offsets, even for an unfamiliar encoder.
                similarity = float(np.sum(raw*y) / np.sqrt(np.sum(raw*raw)*np.sum(y*y)))
                assert similarity > .84 and abs(loud(raw)-loud(y)) < .012, (name, fmt, n, similarity)
        copies[fmt] = sha(dst)[:12]
        print(dst.name, round(len(x)/RATE,1), 'seconds', dst.stat().st_size, 'bytes', flush=True)
    files[group] = [cursor, copies['ogg'], copies['mp3']]


def render():
    from world import scene
    OUT.mkdir(exist_ok=True, parents=True)
    DEST.mkdir(exist_ok=True, parents=True)
    groups = {k:{} for k in ('steel', 'impact', 'wild')}
    emit(groups)
    groups['scene'] = scene()
    files, cues = {}, {}
    for group, material in groups.items():
        bank(group, material, files, cues)
    single_clips(cues)
    (OUT/'sources-used.txt').write_text('\n'.join(sorted(USED))+'\n')
    print(len(cues), 'cues,', sum((len(x)-2)//2 for x in cues.values()), 'takes,', len(USED), 'raw recordings.')
    lines = ['// Generated by tools/foley/printbank.py. Offsets and lengths count mono frames at 44100 Hz.',
             '// Banks list frame count and content versions for Vorbis and MP3, respectively.',
             f'export const FIELD_BANKS = {json.dumps(files)};',
             '// Each entry gives the bank, impact family, then [start, length] for each take.',
             'export const FIELD_CUES = {']
    lines += [f'  {json.dumps(key)}: {json.dumps(val)},' for key,val in cues.items()]
    (JS/'foley-map.js').write_text('\n'.join(lines+['};', '']), encoding='utf8', newline='\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--fetch', action='store_true')
    args = parser.parse_args()
    if args.fetch:
        fetch()
    render()
