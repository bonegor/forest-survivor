"""Pack the publisher kit and verify distribution ZIPs from the repository root."""
import hashlib
import json
from pathlib import Path
import runpy
import shutil
import struct
import subprocess
import sys
import zipfile

from itch_kit import build_launch, descriptions

DIST = Path('dist')
KIT = DIST / 'press-kit'
ART = {
    'cover.png': (1260, 1000),
    'share.png': (1200, 630),
    'end-card.png': (1920, 1080),
    'trailer-poster.png': (960, 540),
}
STILLS = runpy.run_path(str(Path(__file__).with_name('press-cut.py')))['STILLS']


def check(ok, what):
    if not ok:
        raise ValueError(f'Check failed for {what}')


def sha(path):
    checksum = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1048576), b''):
            checksum.update(chunk)
    return checksum.hexdigest()


def checksum(path, write=False):
    text = f'{sha(path)}  {path.name}\n'
    sidecar = path.with_suffix('.zip.sha256')
    if write:
        sidecar.write_text(text, encoding='ascii', newline='\n')
    check(sidecar.read_text(encoding='ascii') == text, sidecar)
    print(text.strip())


def verify(zip_path, base, expected):
    with zipfile.ZipFile(zip_path) as z:
        names = [entry.filename for entry in z.infolist() if not entry.is_dir()]
        check(sorted(names) == sorted(expected), zip_path)
        for name in names:
            # ZipExtFile also checks the CRC on the final block.
            digest = hashlib.sha256()
            with z.open(name) as f:
                for block in iter(lambda: f.read(1048576), b''):
                    digest.update(block)
            check(digest.hexdigest() == sha(base / name), name)
        return sum(f.file_size for f in z.infolist())


def verify_builds():
    for demo in (False, True):
        base = DIST / ('itch-demo' if demo else 'itch')
        prefix = 'forest-survivor-demo-' if demo else 'forest-survivor-'
        archive = DIST / (prefix + 'itch.zip')
        files = [p.relative_to(base).as_posix() for p in base.rglob('*') if p.is_file()]
        size = verify(archive, base, files)
        info = json.loads((base / 'release-manifest.json').read_text(encoding='utf-8'))
        check(info['edition'] == ('demo' if demo else 'full'), archive)
        check(info['entry'] == 'index.html' and info['entry'] in files, archive)
        check(size <= 500_000_000 and len(files) <= 1000, archive)
        checksum(archive, write=True)
        windows = DIST / (prefix + 'windows-x64.zip')
        checksum(windows)
        title = 'Forest Survivor Demo' if demo else 'Forest Survivor'
        playable = DIST / title
        contents = [p.relative_to(playable).as_posix() for p in playable.rglob('*') if p.is_file()]
        check({'.itch.toml', title + '.exe', 'resources/app.asar'} <= set(contents), windows)
        verify(windows, playable, contents)


def press():
    images = dict(ART)
    for name, _, _ in STILLS:
        images['screenshots/' + name + '.png'] = (1920, 1080)
    for name, size in images.items():
        with (KIT / name).open('rb') as f:
            data = f.read(24)
        check(data.startswith(b'\x89PNG\r\n\x1a\n') and struct.unpack('>II', data[16:]) == size, name)
    for name, online in [('share.png', 'camp.png'), ('trailer-poster.png', 'guide/poster.png'),
                         ('screenshots/02-camp.png', 'guide/village.png')]:
        check(sha(KIT / name) == sha(Path('public') / online), online)
    video = 'forest-survivor.mp4'
    streams = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-of', 'json', '-show_streams', str(KIT / video)
    ]))['streams']
    v, a = streams
    check((v['width'], v['height'], int(v['nb_frames']), v['r_frame_rate']) ==
          (1920, 1080, 2760, '60/1'), video)
    check(a['codec_name'] == 'aac' and a['channels'] == 2, video)
    check(all(abs(float(s['duration']) - 46) < .024 for s in streams), video)

    subtitles = 'forest-survivor.vtt'
    source = Path('public/guide') / subtitles
    cues = source.read_text(encoding='utf-8')
    check(cues.startswith('WEBVTT') and '00:00:46.000' in cues and cues.count('-->') == 14, subtitles)
    shutil.copyfile(source, KIT / subtitles)
    files = [*images, video, subtitles]
    for name in ('captions.md', 'store-copy.md'):
        shutil.copyfile(Path('release') / name, KIT / name)
        files.append(name)
    for edition, html in descriptions().items():
        name = f'listing-{edition}.html'
        (KIT / name).write_text(html, encoding='utf-8', newline='\n')
        files.append(name)
    # Copy only the text notices shipped in the full web build. Keep their
    # paths intact and leave all game assets, saves and editor files out.
    base = DIST / 'itch'
    for folder in ('assets', 'audio'):
        for p in (base / folder).rglob('*'):
            if not p.is_file() or p.suffix not in ('.md', '.txt', '.json'):
                continue
            name = 'Credits/' + p.relative_to(base).as_posix()
            check(sha(p) == sha(Path('public') / p.relative_to(base)), p)
            (KIT / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(p, KIT / name)
            files.append(name)
    for name in ('assets/ui/CREDITS.md', 'assets/art/VFX-CREDITS.md', 'assets/art/CREDITS.md',
                 'assets/knight-plumed/LICENSE.txt', 'audio/music/fang-and-feather/CREDITS.md'):
        check('Credits/' + name in files, name)
    archive = DIST / 'forest-survivor-press-kit.zip'
    with zipfile.ZipFile(archive, 'w') as z:
        for name in sorted(files):
            info = zipfile.ZipInfo(name)
            if name.endswith(('.md', '.txt', '.json', '.vtt', '.html')):
                info.compress_type = zipfile.ZIP_DEFLATED
            with (KIT / name).open('rb') as f, z.open(info, 'w') as target:
                shutil.copyfileobj(f, target)
    verify(archive, KIT, files)
    checksum(archive, write=True)


if __name__ == '__main__':
    press()
    if '--verify-builds' in sys.argv:
        verify_builds()
        build_launch(DIST, sha)
