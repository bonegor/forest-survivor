"""Sky Hunt at 180 BPM. A 32-bar cut and a 200-frame cadence for the title card."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

import numpy as np
from album import HERE, latest, ff, decode, write_wav_float, RATE, lufs, amp, db, true_peak
from chart import Score
from play import printmix, circular_master
from motion import drop

ROOT = HERE.parents[2]
BAR = RATE * 4 // 3
TRACK = ROOT / 'output/trailer/sky-hunt-trailer.wav'


def cadence():
    """Over the last Bb, the call resolves to Eb, first in the brass, then in the harp."""
    s = Score('Sky Hunt - end card', 180, 'rock', 2205, hall=2.24, space=1.6, echo=-14)
    s.section('Dawn', 'Eb Eb Eb Eb Eb Eb Eb Eb', .97)
    drop(s, 0, 3, -1.6)
    s.kitnote(0, 0, 'kick', 114)
    s.kitnote(0, 0, 'big', 103, -.24, -1)
    s.kitnote(0, 6, 'tom', 96, .18, -2.)
    s.put(0, 0, 'swellbass', 'Eb2', 17., 105, 0, 2.)
    s.chord(0, 0, 'hymn', [51, 58, 63, 67, 70], 17., 97, -.35, 3.)
    s.chord(0, .1, 'grit', [39, 46, 51], 10.1, 96, .43, .9, 'Strings')
    s.line(0, 'brass', 'Bb4!:3 G4:3 Eb4!:10', 104, 3.2, -.09)
    s.line(0, 'tenor', 'G4:3 Eb4:3 Bb3:9', 94, 1.53, .33, group='Answer')
    s.line(0, 'harp', 'Eb3:2 Bb3:2 Eb4:2 G4:2 Bb4:2 Eb5:6', 106, 3.45, -.21, gate=2.3)
    s.line(0, 'vibes', '.:10 Eb5:6', 93, -1.4, .33, group='Answer', gate=1.9)
    # Keep the instrument leads before the beat. Additional silent bars keep
    # room reflections from wrapping around the end of the card.
    return circular_master(printmix(s), -19.2)


def edit():
    song = decode(latest('sky-hunt') / 'sky-hunt.wav')
    assert song.shape == (2, 104 * BAR)
    out = np.zeros((2, RATE * 46), dtype='f')
    out[:, :24*BAR] = song[:, :24*BAR]
    out[:, 24*BAR:32*BAR] = song[:, 88*BAR:96*BAR]
    tag = cadence()
    out[:, 32*BAR:] = tag[:, :out.shape[1]-32*BAR]
    # Fade into the pickup before the downbeat. Keep every kick exactly on frame.
    n = round(.014 * RATE)
    f = .5 + .5 * np.cos(np.linspace(0, np.pi, n))
    for cut, pickup in ((24*BAR, song[:, 88*BAR-n:88*BAR]), (32*BAR, tag[:, -n:])):
        out[:, cut-n:cut] *= f
        out[:, cut-n:cut] += pickup * (1-f)
    out[:, :152] *= np.linspace(0, 1, 152)
    out[:, -RATE:] *= np.cos(np.linspace(0, np.pi/2, RATE)) ** 2
    out *= amp(min(-2.3 - db(true_peak(out)), -16 - lufs(out, RATE)))
    TRACK.parent.mkdir(parents=True, exist_ok=True)
    write_wav_float(str(TRACK), RATE, out)
    print(TRACK, round(lufs(out, RATE), 2), 'LUFS, peak', round(db(true_peak(out)), 2), 'dBTP')


def video_hash(path):
    return subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-map', '0:v:0',
                                    '-c', 'copy', '-f', 'hash', '-hash', 'sha256', '-'])


def replace_audio(path):
    """Update an existing trailer, keeping exactly the same video packets."""
    with tempfile.TemporaryDirectory(dir=TRACK.parent) as temp:
        result = Path(temp) / path.name
        ff('-i', path, '-i', TRACK, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy',
           '-c:a', 'aac', '-b:a', '224k', '-movflags', '+faststart',
           '-metadata', 'comment=Fang & Feather - Sky Hunt (trailer edit)', result)
        meta = subprocess.check_output(['ffprobe', '-v', 'error', '-of', 'json',
                                        '-show_streams', result])
        video, audio = json.loads(meta)['streams']
        vid = video_hash(path)
        assert video_hash(result) == vid and int(video['nb_frames']) == 2760
        assert audio['channels'] == 2 and audio['codec_name'] == 'aac'
        assert all(abs(float(s['duration'])-46) < .024 for s in (video, audio))
        decoded = decode(result)
        assert -17 < lufs(decoded, RATE) < -15 and db(true_peak(decoded)) < -1
        print(path, vid.decode().strip(), audio['duration'], 's', round(lufs(decoded, RATE), 2), 'LUFS')
        shutil.copyfile(result, path)


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--remux', nargs='+', type=Path, default=[])
    opts = args.parse_args()
    edit()
    for movie in opts.remux:
        replace_audio(movie)
