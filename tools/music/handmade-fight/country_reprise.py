"""Remix the two long country arrangements from stems, with a new steel-string player.

Pass the paths to Dusty Trail and Bootheel Loop v2's render folders, each
containing export/song.json, export/stems/ and report.json. Never reads the
prior guitar or final mix. Use --install after reviewing the printed checks.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import tempfile

from finish_suites import SR, FRAMES, COMP, ff, meter, verify_mp3

HERE = Path(__file__).resolve().parent
BIN = HERE.parent / 'bin'
BANK = BIN / 'MuseScore_General.sf3'
GAME = HERE.parents[2] / 'public/audio/music/combat'
OUT = HERE.parent / 'out/country-reprise'
PART = runpy.run_path(str(HERE / 'dusty-trail/render.py'))
SONGS = {'dusty-trail-stampede': 'Acoustic Rhythm', 'bootheel-loop': 'Acoustic Chuck'}


def digest(file):
    h = sha256()
    with file.open('rb') as src:
        for chunk in iter(lambda: src.read(1048576), b''):
            h.update(chunk)
    return h.hexdigest()


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def write(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False)+'\n', encoding='utf-8', newline='\n')


def strum(folder, track, bpm):
    mid, raw, stem = [folder / f'steel.{ext}' for ext in ('mid', 'wav', 'eq.wav')]
    # Light raking of the strings and dynamics are written into the part.
    PART['write_part_midi'](track, bpm, 25, mid)
    subprocess.run([BIN / 'fluidsynth/fluidsynth.exe', '-ni', '-F', raw, '-T', 'wav',
                    '-O', 'float', '-r', str(SR), '-g', '.5', '-R', '0', '-C', '0', BANK, mid],
                   check=True)
    chain = ('highpass=f=105,equalizer=f=430:t=q:w=1:g=-2,equalizer=f=3350:t=q:w=1:g=2,'
             'lowpass=f=8300,pan=stereo|c0=.85*c0|c1=.6*c1,aecho=1:.91:43|77:.065|.035,'
             f'apad=whole_len={FRAMES},atrim=end_sample={FRAMES}')
    ff(['-i', str(raw), '-af', chain, '-c:a', 'pcm_f32le', str(stem)], folder/'steel.log')
    return stem, -23.5 - PART['measure'](stem)['rms_db']


def mix(folder, src, identity):
    # Apply the previous balance to the five unchanged stems. Each of the two
    # versions used a different mix bus, so use its effective fader positions.
    score, info = read(src/'export/song.json'), read(src/'report.json')
    assert score['bpm'] == 144 and score['length_sec'] == 900
    assert len(score['tracks']) == 6
    inputs, filters, stems, guitar = [], [], {}, False
    for i, t in enumerate(score['tracks']):
        name, voice = t['name'], t['sound']
        if voice == 'acoustic':
            assert not guitar and name == SONGS[identity]
            guitar = True
            path, gain = strum(folder, t, score['bpm'])
        else:
            assert voice in ('drums', 'bass', 'country_banjo', 'country_piano', 'clean_gtr')
            assert not name.startswith('Acoustic')
            path = src/'export/stems'/(name + '.wav')
            gain = info['stems'][name]['gain_db']
        inputs.extend(['-i', str(path)])
        filters.append(f'[{i}:a]volume={gain:.4f}dB[a{i}]')
        stems[name] = dict(voice='MuseScore General program 25' if voice == 'acoustic' else voice,
                           gain_db=round(gain, 4), sha256=digest(path))
    assert guitar
    filters.append(''.join(f'[a{i}]' for i in range(6)) + 'amix=inputs=6:normalize=0,' + COMP)
    raw = folder / 'mix.wav'
    ff(inputs + ['-filter_complex', ';'.join(filters), '-c:a', 'pcm_f32le', str(raw)], folder/'mix.log')
    ff(['-i', str(raw), '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'], folder/'meter.log')
    gain = -12.85 - meter(folder/'meter.log')['lufs']
    master = folder / 'master.wav'
    chain = (f'volume={gain:.2f}dB,aresample={SR*4},'
             'alimiter=limit=0.707946:attack=5:release=80:level=false:latency=true,'
             f'aresample={SR},afade=t=in:st=0:d=0.01,afade=t=out:st=898.5:d=1.5,'
             f'apad=whole_len={FRAMES},atrim=end_sample={FRAMES}')
    ff(['-i', str(raw), '-af', chain, '-c:a', 'pcm_s24le', str(master)], folder/'master.log')
    return master, stems


def encode(folder, src, identity):
    folder.mkdir()
    print('Recording', identity, flush=True)
    master, stems = mix(folder, src, identity)
    title = 'Dusty Trail Stampede' if identity == 'dusty-trail-stampede' else 'Bootheel Loop'
    full = folder / (identity + '-steel-15m.mp3')
    clip = folder / (identity + '-10s.mp3')
    def export(dest, options, bitrate):
        ff(['-i', str(master), *options, '-c:a', 'libmp3lame', '-b:a', bitrate, '-write_xing', '1',
            '-metadata', 'title='+title+' (Steel String)', '-metadata', 'artist=Forest Survivor', str(dest)],
           folder/(dest.stem + '.log'))
    export(full, [], '192k')
    export(clip, ['-af', 'atrim=start=445:end=455,asetpts=PTS-STARTPTS,afade=t=in:d=0.07,afade=t=out:st=9.8:d=0.2'], '256k')
    metrics = verify_mp3(full, folder/'verified.log')
    ff(['-i', str(clip), '-af', 'ebur128=peak=true:framelog=verbose',
        '-f', 'f32le', str(folder/'clip.f32')], folder/'clip.log')
    excerpt = meter(folder/'clip.log')
    assert (folder/'clip.f32').stat().st_size == SR*10*2*4 and excerpt['true_peak_db'] < -.5
    def entry(path, levels):
        return dict(file=path.name, bytes=path.stat().st_size, sha256=digest(path),
                    encoded_lufs=levels['lufs'], encoded_true_peak_db=levels['true_peak_db'])
    result = dict(id=identity, title=title, seconds=900, samples=FRAMES, bpm=144,
                  stems=stems, full=entry(full, metrics), preview=entry(clip, excerpt))
    write(folder/'reprise.json', result)
    print(identity, metrics, excerpt, flush=True)


def install(folder):
    main, previews = read(GAME/'manifest.json'), read(GAME/'previews/manifest.json')
    report = []
    for identity in SONGS:
        item = read(folder/identity/'reprise.json')
        assert item['id'] == identity
        for manifest, key, target in [(main, 'full', GAME), (previews, 'preview', GAME/'previews')]:
            record = next(t for t in manifest['tracks'] if t['id'] == identity)
            data = item[key]
            path = folder / identity / data['file']
            assert path.parent == folder / identity and digest(path) == data['sha256']
            shutil.copyfile(path, target/path.name)
            record.update(data)
            if key == 'full':
                record['approved_version'] = data['file']
                record['mix'] = 'Steel String'
            else:
                record.update(source_file='combat/'+item['full']['file'], source_sha256=item['full']['sha256'])
        report.append(item)
    main['description'] = ('Eight original fifteen-minute recordings with midpoint previews. '
                           'The two Steel String mixes replace the original acoustic guitar parts.')
    write(GAME/'manifest.json', main)
    write(GAME/'previews/manifest.json', previews)
    write(HERE/'steel-string.json', report)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path, nargs='*')
    parser.add_argument('--install', type=Path, help='reviewed output folder')
    args = parser.parse_args()
    if args.install:
        install(args.install)
    else:
        if len(args.sources) != 2:
            parser.error('pass the two source folders, or --install DIR')
        assert digest(BANK) == '5b85b6c2c61d10b2b91cddd41efcce7b25cd31c8271d511c73afafbef20b6fa3'
        OUT.mkdir(exist_ok=True, parents=True)
        session = Path(tempfile.mkdtemp(prefix='rendition-', dir=OUT))
        print(session, flush=True)
        for slug, source in zip(SONGS, args.sources):
            encode(session / slug, source, slug)
