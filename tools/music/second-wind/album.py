"""Tag the separate studio masters and create a local album without re-encoding."""
import json
import os
from pathlib import Path
import re
import shutil
import subprocess

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'out/second-wind'
PUBLIC = HERE.parents[2] / 'public'
STUDIO = Path(os.environ.get('MUSIC_STUDIO_HOME', Path.home() / 'Music/MusicStudio'))
TITLE = 'Second Wind'


def album():
    pieces = json.loads((PUBLIC / 'audio/music/second-wind/manifest.json').read_text(encoding='utf-8'))
    cover = PUBLIC / 'soundtrack/forest.png'
    folder = STUDIO / 'Finished' / TITLE
    version = 1
    while folder.exists():
        version += 1
        folder = folder.with_name(f'{TITLE} v{version}')
    folder.mkdir(parents=True)
    playlist = ['#EXTM3U']
    shutil.copyfile(cover, folder / 'cover.png')
    for num, (slug, piece) in enumerate(pieces.items(), 1):
        title = piece['title']
        sources = (OUT / slug / 'export/session/out').glob(title + ' v*.mp3')
        master = max(sources, key=lambda p: int(re.search(r' v(\d+)$', p.stem)[1]))
        dest = folder / f'{num:02d} - {title}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-nostdin', '-i', master, '-i', cover, '-map', '0:a:0',
                        '-map', '1:v:0', '-c', 'copy', '-disposition:v:0', 'attached_pic', '-id3v2_version', '3',
                        '-metadata', 'title=' + title, '-metadata', 'artist=Forest Survivor',
                        '-metadata', 'album=Forest Survivor - ' + TITLE, '-metadata', 'genre=Game Soundtrack',
                        '-metadata', f'track={num}/{len(pieces)}', '-metadata:s:v', 'comment=Cover (front)',
                        dest], check=True)
        result = subprocess.check_output(['ffprobe', '-v', 'error', '-of', 'json', '-show_format', '-show_streams', dest])
        info = json.loads(result)
        stream = next(s for s in info['streams'] if s['codec_type'] == 'audio')
        seconds = float(stream['duration'])
        if (int(stream['bit_rate']) != 320000 or stream['channels'] != 2 or
                abs(seconds - piece['audio']['samples'] / piece['rate']) > .1 or
                info['format']['tags']['title'] != title):
            raise ValueError(f'Check the studio master for {slug}')
        playlist.extend([f'#EXTINF:{round(seconds)},Forest Survivor - {title}', dest.name])
        print(dest.name, master.name, flush=True)
    (folder / (TITLE + '.m3u8')).write_text('\n'.join(playlist) + '\n', encoding='utf-8')
    print(folder)


if __name__ == '__main__':
    album()
