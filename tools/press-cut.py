"""Cut the store trailer on Skybreaker's downbeats. Requires FFmpeg with x264."""
from pathlib import Path
import json
import shutil
import subprocess
import sys

# 180 BPM, 4/4. Each bar takes 80 frames at 60 fps.
CUT = [
    ('skeletons', 14, 160), ('sun', 6, 160),
    ('summer', 12, 160), ('battle2', 17, 160),
    ('heroes', 5, 240), ('cycle', 4, 240),
    ('dungeon', 11, 160), ('crypt', 44, 160),
    ('frost', 9, 160), ('glacier', 12, 160),
    ('bloom', 13, 320), ('desert', 10, 160),
    ('dusk', 6, 160), ('wave', 2, 160),
    ('end', 0, 200),
]
STILLS = [
    ('01-darkwood', 'wave', 94), ('02-camp', 'cycle', 29),
    ('03-sunscorch', 'desert', 118), ('04-heroes', 'heroes', 77),
    ('05-dungeon', 'crypt', 154), ('06-treasure', 'glacier', 151),
    ('07-bloomvale', 'summer', 147), ('08-abyss', 'dusk', 68),
    ('09-level-up', 'bloom', 281), ('10-frostfell', 'frost', 132),
]
OUT = Path('dist/press-kit')


def cut(source):
    frames = []
    for name, first, count in CUT:
        clip = source / name
        frames.extend(clip / f'{f:04d}.png' for f in range(first, first + count))
        if name != 'end':
            states = dict(json.loads((clip / 'frames.json').read_text()))
            assert all(i in states for i in range(first, first + count)), name
    assert len(frames) == 46 * 60 and all(p.is_file() for p in frames)
    track = source / 'skybreaker-trailer.wav'
    assert track.is_file()
    out = OUT / 'forest-survivor.mp4'
    stills = OUT / 'screenshots'
    stills.mkdir(parents=True, exist_ok=True)
    for name, clip, f in STILLS:
        shutil.copyfile(source / clip / f'{f:04d}.png', stills / (name + '.png'))

    # Stream PNGs directly. The frame rate is fixed even if the capture machine
    # needed more time to draw a busy battle or write a high-resolution frame.
    filters = ('scale=iw:ih:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,'
               'format=yuv420p,fade=t=out:st=45.60:d=0.4')
    args = [
        'ffmpeg', '-v', 'error', '-nostdin', '-y', '-threads', '3',
        '-f', 'image2pipe', '-framerate', '60', '-c:v', 'png', '-i', 'pipe:0', '-i', track,
        '-c:v', 'libx264', '-preset', 'veryfast', '-threads', '6', '-crf', '15',
        '-vf', filters, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart',
        '-metadata', 'title=Forest Survivor', '-metadata', 'comment=Second Wind · Skybreaker (trailer edit)',
        out,
    ]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as encoder:
        for path in frames:
            encoder.stdin.write(path.read_bytes())
        encoder.stdin.close()
        if encoder.wait():
            raise SystemExit('Trailer encode failed')
    meta = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-of', 'json', out,
    ]))
    video, audio = meta['streams']
    assert (video['codec_name'], video['width'], video['height']) == ('h264', 1920, 1080)
    assert video['r_frame_rate'] == '60/1' and int(video['nb_frames']) == len(frames)
    assert audio['codec_name'] == 'aac' and audio['channels'] == 2
    assert all(abs(float(s['duration']) - 46) < .024 for s in (video, audio))
    print(out, len(frames), 'frames,', out.stat().st_size, 'bytes')


if __name__ == '__main__':
    cut(Path(sys.argv[1]) if len(sys.argv) > 1 else Path('output/trailer'))
