# Fang & Feather

[Listen](https://gamevibe.si/soundtrack/?mix=fang-and-feather-1) · [Running order and credits](../../../public/audio/music/fang-and-feather/CREDITS.md) · [Game masters and measurements](../../../public/audio/music/fang-and-feather/manifest.json) · [Editable MIDI](midi/)

Forest Survivor uses fifteen original pieces. Each has its own score in this directory, including the form, voicings, bass, drum figures, melody, responses and mix direction. The game plays the stereo recordings. The MIDI exports are for editing.

## Listening guide

- The opening call in [Through the Gate](through-the-gate.py) returns in [Sky Hunt](sky-hunt.py) and [Gilded Leaves](gilded-leaves.py). [Fox & Firkin](fox-and-firkin.py) uses a dance rhythm in camp. [Warm Ash](warm-ash.py) gives a lost run time to settle.
- The five maps play [Saltwind](saltwind.py), [Diamond Dust](diamond-dust.py), [Bramble Jam](bramble-jam.py), [Outfox](outfox.py) and [All Teeth](all-teeth.py). Listen to [the Darkwood entry at 0:35](https://gamevibe.si/soundtrack/?mix=fang-and-feather-1&t=35#outfox) with the album, skirmish and horde settings.
- The dungeon moves from [Bellwether](bellwether.py) through [Underfoot](underfoot.py) to [Sulphur Road](sulphur-road.py). A floor change switches both the piece and its available live parts.
- [Bull Rush](bull-rush.py), [Wingclap](wingclap.py) and [Sky Hunt](sky-hunt.py) open on their first downbeat. Leaving a boss fight restores the previous map or floor playhead.

## Session

The game needs none of the studio programs below. The committed music and previews work in both the web and Windows builds.

For a new performance, use Python 3.12 with NumPy, SciPy and mido, the Music Studio scripts `songkit.py` and `common.py`, and FFmpeg with libvorbis, libmp3lame and FLAC. The default script directory is `~/.agents/skills/music-studio/scripts`. Set `MUSIC_STUDIO_SKILL` to the parent of the scripts directory to override it. The default listening folder is `~/Music/MusicStudio/Finished`. Set `MUSIC_STUDIO_HOME` to its parent to change it.

Run from the repository root. [fetch.py](fetch.py) checks 674 individual instrument recordings against the Git blob IDs in [takes.json](takes.json). [instruments.py](instruments.py) resamples the performances, measures pitch and velocity, and drops an outlier. The 673 usable recordings stay in the ignored working directory, `tools/music/out/fang-and-feather/`. The source library and its licence are linked in the [credits](../../../public/audio/music/fang-and-feather/CREDITS.md).

```powershell
py -B tools/music/fang-and-feather/fetch.py
py -B tools/music/fang-and-feather/instruments.py
py -B tools/music/fang-and-feather/play.py outfox --start 24 --count 8
```

[chart.py](chart.py) measures time in sixteenths from bar zero. In a melody, `G4:3` holds a dotted eighth and `.:2` rests an eighth. `!` accents, `'` shortens, `~` connects, and `<` scoops into the note. [motion.py](motion.py) plays the section patterns. [voice.py](voice.py) selects and joins recorded performances. [osc.py](osc.py) supplies the original electronic instruments and effects.

[play.py](play.py) prints the instrument groups, compressor sidechain, space and stereo mix. The reverbs, delays and mastering pass wrap around the seam. Use [album.py](album.py) for the full prints. Each pass gets a new numbered export folder, including its MIDI, source snapshot, stems, stereo master, FLAC, encoded copies, ten-second preview and measurements.

```powershell
py -B tools/music/fang-and-feather/album.py record
py -B tools/music/fang-and-feather/album.py verify outfox
py -B tools/music/fang-and-feather/album.py install
py -B tools/music/fang-and-feather/parts.py
node tools/music/fang-and-feather/catalogue.mjs
py -B tools/music/fang-and-feather/album.py edition
```

Append one or more song IDs to `record`, `verify` or `install` to work on individual tracks. `verify` renders in memory and checks the result against the most recent completed WAV in this workspace. `install` copies the latest completed takes into the release paths. `catalogue.mjs` requires matching local render records for every installed song. It checks the hashes of both codecs and previews, title, BPM, cue point and sample counts before writing the manifests. `edition` creates a separate numbered FLAC, MP3 and MIDI set with cover art and portable playlists. Keep enough disk space for lossless stems and previous takes.

The fight masters target −16 LUFS integrated. The title, camp and endings use quieter targets. The renderer uses game copies decoded from the finished 44.1 kHz Ogg and MP3 files for its length, true peak, loudness, mono balance and loop continuity checks. See the [portable manifest](../../../public/audio/music/portable/manifest.json).

## Live parts and listening checks

[parts.py](parts.py) records additional gestures for each of the eleven fight tracks. The [battle player](../../../public/js/engine/battle-score.js) follows the actual media clock. One sixteenth of lead time lets a part reach the beat after its attack. A zero in the [grid](../../../public/audio/music/fang-and-feather/parts/manifest.json) leaves an arranged break clear. Other entries select a response over the fourth bar of a phrase. The player eases in percussion under pressure, marks an ultimate, and adds instrumental answers as the fight builds. An unavailable part leaves the full arrangement playing.

Use Node 24, the project’s Playwright dependency and Chrome. Firefox and WebKit can also run the album and game checks with `--engine=firefox` or `--engine=webkit`. Only browsers with Web Audio play the additional parts. The [effects notes](../../foley/README.md) cover the weapon checks.

```powershell
node tools/audio-smoke.mjs
node tools/album-check.mjs
node tools/music-flow-check.mjs
node tools/music-battle-check.mjs
node tools/music-battle-check.mjs --mp3
node tools/combat-mix-check.mjs
node tools/night-check.mjs
```

After deployment use `node tools/audio-smoke.mjs --live` and repeat with `--mp3`. The test starts an ordinary first run in a disposable browser profile. It checks the four banks, a sword hit, the first battle theme and its live parts. A retired Darkwood bookmark must open Outfox at 0:36 and wait for Play.

Bump `SCORE_VERSION` in [music-output.js](../../../public/js/engine/music-output.js) and the album page’s matching tags when replacing game recordings. Regenerate the five landscape covers with `node tools/music/fang-and-feather/covers.mjs`. For the trailer cut, use [trailer.py](trailer.py) with the Sky Hunt WAV and the [press instructions](../../../release/README.md).
