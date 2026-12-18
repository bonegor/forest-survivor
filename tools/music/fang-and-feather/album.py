"""Versioned session export, game masters, previews, portable audio and mix checks."""
import os
for var in ('OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS'):
    os.environ[var] = '1'
import argparse
import hashlib
import json
import shutil
import subprocess
import time

import numpy as np
from chart import OUT, HERE, STUDIO
from voice import RATE, amp, frames
from play import load, printmix, circular_master, rms, db, lufs, true_peak, write_wav_float

GAME = HERE.parents[2] / 'public/audio/music'
ALBUM = 'Forest Survivor - Fang & Feather'
PIECES = {
    'through-the-gate':'G major', 'fox-and-firkin':'D Mixolydian',
    'saltwind':'C# Phrygian dominant', 'diamond-dust':'Bb minor', 'bramble-jam':'F# Dorian',
    'outfox':'D Dorian', 'all-teeth':'E Phrygian', 'bellwether':'G minor',
    'underfoot':'B minor', 'sulphur-road':'D minor', 'bull-rush':'A minor',
    'wingclap':'F minor', 'sky-hunt':'C minor', 'warm-ash':'E minor', 'gilded-leaves':'G major'
}


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def ff(*args, read=False):
    result = subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y', *map(str,args)],
                            stdout=subprocess.PIPE if read else None, check=True)
    if read:
        return np.frombuffer(result.stdout,dtype='<f4').reshape(-1,2).T


def decode(file):
    return ff('-i',file,'-ac','2','-ar',RATE,'-f','f32le','-',read=True)


def save(path, data):
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8',newline='\n')


def metrics(path, decoded):
    return dict(bytes=path.stat().st_size, sha256=sha(path), samples=decoded.shape[1],
                lufs=round(float(lufs(decoded,RATE)),2),true_peak_db=round(db(true_peak(decoded)),2))


def clip(master, at, target):
    x = master[:, at:at+10*RATE].copy()
    assert x.shape==(2,10*RATE)
    x[:,:frames(.018)] *= np.linspace(0,1,frames(.018))
    x[:,-frames(.32):] *= np.linspace(1,0,frames(.32))
    x *= amp(min(-2.27-db(true_peak(x)), target-lufs(x,RATE)))
    return x


def encode(folder, identifier, wave, preview, sc):
    name = identifier + ('-10s' if preview else '')
    size = wave.shape[1]
    src = folder/(name+'.wav')
    write_wav_float(str(src),RATE,wave)
    metadata = ['-metadata', 'title='+sc.name, '-metadata', 'album='+ALBUM,
                '-metadata','artist=Forest Survivor', '-metadata','track='+str(1+list(PIECES).index(identifier))]
    if not preview:
        ff('-i',src,*metadata,'-sample_fmt','s32','-c:a','flac','-compression_level',8,folder/(name+'.flac'))
    versions = {}
    for ext, codec in (('ogg',['libvorbis','-q:a','5.65']),('mp3',['libmp3lame','-q:a','3','-write_xing','1'])):
        dst = folder/f'{name}.{ext}'
        ff('-i',src,*metadata,'-c:a',*codec,'-fflags','+bitexact',dst)
        y = decode(dst)
        m = metrics(dst,y)
        versions[ext] = m
        if not np.isfinite(y).all() or m['samples'] != size or m['true_peak_db'] > -1:
            raise RuntimeError([name, ext, m])
        if abs(m['lufs']-sc.level) > (.54 if not preview else 2.4):
            raise RuntimeError(['level',name,m])
        if not preview:
            # Programme continuity at the actual decoded seam, before any runtime gain smoothing.
            step = float(np.max(np.abs(y[:,0]-y[:,-1])))
            mono = db(rms(y.mean(axis=0))/rms(y))
            if step >= .077 or mono < -3.4:
                raise RuntimeError(['loop',name,step,mono])
            m.update(wrap_step=round(step,6),mono_db=round(mono,2))
        print(name,ext,m['bytes'],m['lufs'],m['true_peak_db'],m.get('wrap_step',''),flush=True)
    ogg = versions['ogg']
    ogg['file'] = name + '.ogg'
    versions['mp3']['source_sha256'] = ogg['sha256']
    return ogg, versions['mp3']


def record(identifier):
    sc = load(identifier)
    assert sc.preview is not None and sc.bars == len(sc.chords) and sc.bars % 4 == 0
    base = OUT / identifier / 'export'
    index = max([int(x.name.split('-')[-1]) for x in base.glob('render-*')]+[0])+1
    folder = base / f'render-{index:02}'
    folder.mkdir(parents=True)
    print(identifier,folder.name,sc.bars,'bars at',sc.bpm,flush=True)
    tracks = folder / 'stems'
    tracks.mkdir()
    sc.export(folder)
    for src in [HERE/(identifier+'.py'), HERE/'chart.py', HERE/'osc.py', HERE/'motion.py',
                HERE/'play.py', HERE/'voice.py', HERE/'instruments.py', HERE/'album.py']:
        shutil.copyfile(src, folder/src.name)
    raw = printmix(sc,folder=tracks,verbose=True)
    wave = circular_master(raw,sc.level)
    assert wave.shape==(2,frames(240*sc.bars/sc.bpm))
    del raw
    entry = dict(id=identifier,title=sc.name, key=PIECES[identifier],bpm=sc.bpm,
                 bars=sc.bars,rate=RATE,preview_start=240*sc.preview/sc.bpm)
    excerpt = clip(wave, frames(entry['preview_start']), sc.level)
    copies = {}
    for part, buffer in [('audio',wave),('preview',excerpt)]:
        sub = 'previews/' if part=='preview' else ''
        ogg,mp3 = encode(folder,identifier,buffer,part=='preview',sc)
        entry[part]=ogg
        copies[f'{HERE.name}/{sub}{ogg["file"]}']=mp3
    save(folder/'record.json',dict(piece=entry,portable=copies))
    print('Ready',folder,flush=True)


def latest(identifier):
    dirs = (OUT / identifier / 'export').glob('render-*')
    return max((d for d in dirs if (d/'record.json').exists()), key=lambda d:int(d.name.split('-')[-1]))


def verify(identifier):
    """Recreate the stereo performance without writing a new take."""
    sc = load(identifier)
    d = latest(identifier)
    wave = circular_master(printmix(sc),sc.level).astype('f')
    expected = decode(d/(identifier+'.wav'))
    if wave.shape != expected.shape:
        raise ValueError(f'{identifier} changed length')
    error = np.max(np.abs(wave-expected))
    print(identifier,d.name,'maximum sample difference',float(error),flush=True)
    if not error <= 1e-6:
        raise ValueError(f'{identifier} differs from its session master')


def install(identifier):
    d = latest(identifier)
    data = json.loads((d/'record.json').read_text('utf8'))
    sc = load(identifier)
    assert (d/(identifier+'.py')).read_bytes()==(HERE/(identifier+'.py')).read_bytes(), identifier
    mdir = HERE/'midi'
    mdir.mkdir(exist_ok=True)
    shutil.copyfile(next(d.glob('*.mid')),mdir/(identifier+'.mid'))
    for part in ('audio','preview'):
        info = data['piece'][part]
        sub = 'previews/' if part=='preview' else ''
        file = f'{HERE.name}/{sub}{info["file"]}'
        assert sha(d/info['file']) == info['sha256']
        for target in [GAME/file,(GAME/'portable'/file).with_suffix('.mp3')]:
            target.parent.mkdir(exist_ok=True,parents=True)
            shutil.copyfile(d/target.name,target)
    print(sc.name,d.name)


def extras(folder):
    cover = GAME.parents[1] / 'soundtrack' / 'forest.png'
    if cover.exists():
        shutil.copyfile(cover,folder/'Cover.png')
    for ext in ('flac','mp3'):
        playlist = ['#EXTM3U']
        for n,identifier in enumerate(PIECES,1):
            data = json.loads((latest(identifier)/'record.json').read_text('utf8'))['piece']
            title = data['title']
            file = folder / ext.upper() / f'{n:02} {title}.{ext}'
            assert file.exists() and sha(file) == sha(latest(identifier)/(identifier+'.'+ext))
            duration = round(data['audio']['samples']/data['rate'])
            playlist.extend([f'#EXTINF:{duration},Forest Survivor - {title}',file.relative_to(folder).as_posix()])
        (folder/f'Fang & Feather ({ext.upper()}).m3u8').write_text(
            '\n'.join(playlist)+'\n', encoding='utf8', newline='\n')


def edition():
    base = STUDIO / 'Finished'
    i = 1
    while (base/f'Fang & Feather v{i}').exists():
        i += 1
    folder = base / f'Fang & Feather v{i}'
    for ext in ('flac','mp3','mid'):
        (folder/ext.upper()).mkdir(parents=True)
    for n,identifier in enumerate(PIECES,1):
        d = latest(identifier)
        name = f'{n:02} {load(identifier).name}'
        for ext in ('flac','mp3','mid'):
            src = d/(identifier+'.'+ext) if ext!='mid' else next(d.glob('*.mid'))
            shutil.copyfile(src,folder/ext.upper()/(name+'.'+ext))
    extras(folder)
    print(folder)


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('action',choices=['record','install','edition','verify'])
    args.add_argument('songs',nargs='*')
    opts = args.parse_args()
    if opts.action=='edition':
        edition()
    else:
        for key in opts.songs or PIECES:
            start = time.time()
            {'record':record, 'install':install, 'verify':verify}[opts.action](key)
            print('Seconds',round(time.time()-start,1),flush=True)
