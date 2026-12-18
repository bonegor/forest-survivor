# Field recordings

The game uses four mono strips at 44,100 Hz. The steel and wild strips
contain releases, impact contains contacts, and scene contains world,
interaction and hero cues. Each entry in `foley-map.js` starts with a
strip name and an optional impact family. The remaining pairs give a
region's start and duration in source frames. The loader selects one
codec per strip and validates its decoded duration before playing it.

## Build

Run these commands from the repository root with Python 3.12, NumPy,
SciPy, Node, Chromium (Playwright) and FFmpeg with libvorbis and libmp3lame.
The first command fetches the original WAVs into the ignored
`output/strike/raw` directory, checks them against [the pinned CC0 source
list](sources.json), and writes all four Ogg/MP3 pairs and the JS map.
Cached sources are also verified. Each encode is decoded again to check
length, peak, alignment, short-term level and waveform correlation for every take.

```powershell
$env:OPENBLAS_NUM_THREADS = '1'
py -B tools/foley/printbank.py --fetch
node --test test/foley.test.js test/weapon-sounds.test.js
node tools/weapon-sound-review.mjs
node tools/weapon-audio-proof.mjs
```

The last command exercises the game in Chromium. It writes the stereo
weapon reel, six-weapon stress test, recorded layer counts, peaks and
timeline to `output/weapon-audio`. Use `--short` for the first 24 cases.
To audition a specific default without modifying a player's choice,
open `/sound-lab/?weapon=sword&listen=field` and choose a rank.

## Editing

* Source cuts and alternate takes live in `materials.py`. Check the
  original page and keep an entry in `sources.json` for every recording.
* `arsenal.py` handles releases, including separate outgoing, returning and
  catch phases. `impact.py` combines the weapon with what it strikes.
  `world.py` supplies enemies, interactions, rewards, fusions and ultimates.
* A miss plays the release. `Combat.hitEnemy` attaches the material after
  damage mitigation. Periodic damage does not repeat the swing. Weapons
  with no launch sound play on contact. One main voice per volley survives
  the mix limits, with separate priority for blocks and player hurt.
* `session.py` renders the layers. Its random stream and the playback
  stream are independent from combat. Changing either must preserve seeded runs.
* The optional Sound Lab catalogue and procedural presets keep their own
  sources and licences. See [the in-game credits](../../public/audio/sfx/CREDITS.md).
