# Field recordings

The game uses four mono strips at 44,100 Hz. The steel and wild strips
contain releases, impact contains contacts, and scene contains world,
interaction and hero cues. Each entry in `foley-map.js` starts with a
strip name and an optional impact family. The remaining pairs give a
region's start and duration in source frames. The loader selects one
codec per strip and validates its decoded duration before playing it.

On players without Web Audio, [field-output.js](../../public/js/engine/field-output.js)
plays one MP3 per cue on demand. These contain the first take from each strip.
Complete files let an effect stop at the right moment on slower devices, even
when the next frame is late. The player shares the collision and scheduling
logic with the full mixer, with up to eight active voices and twenty cached players.
This path needs adjustable media volume. It has no stereo positioning, alternate
takes or custom presets. A refused Web Audio context stays silent.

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
node tools/impact-check.mjs
node tools/field-check.mjs
node tools/field-check.mjs --engine=webkit
node tools/combat-mix-check.mjs
node tools/combat-mix-check.mjs --warnings
```

`weapon-audio-proof.mjs` exercises the game in Chromium. It writes the stereo
weapon reel, six-weapon stress test, recorded layer counts, peaks and
timeline to `output/weapon-audio`. Use `--short` for the first 24 cases.
To audition a specific default without modifying a player's choice,
open `/sound-lab/?weapon=sword&listen=field` and choose a rank.

Use `impact-check.mjs` to compare misses and hits at a fixed volume. The 18-second
`output/weapon-audio/contacts.wav` opens with two empty swings. Then come flesh,
bone, slime, plate, shield, stone, wood, ghost and ice. At 0:10 a bow misses,
hits at point blank range, then shoots to the right and left. Two axe strikes and
a critical sword hit finish the reel. The check compares attack and tail levels
after the game compressor. It also checks each layer against its expected timing.
See `contacts.json` for the actual cues and levels.

`field-check.mjs` measures sound at the master output, checks real Ogg and MP3 decoding
and verifies that a corrupt bank retries only that file. Use `--engine=firefox` for the
second engine, `--engine=webkit` for the Windows media player, `--dir=dist/itch`
for the package, or `--live` for the public site. The
live check leaves production responses alone and uses a disposable browser profile.

`combat-mix-check.mjs` captures the game mixer at its normal music and effects volumes.
The first 24 seconds give the sword, bow, axe, fireball, glaive and chain lightning four
seconds each. Six weapons share the final eight seconds. `--warnings` plays the full
crowd throughout, with enemy warnings, damage, an ultimate and boss cues. Use `--mp3`
to check the portable files. Compare `effects.wav`, `music.wav` and the final `mix.wav`
in `output/weapon-audio/ogg/` or the matching format and test directory. `report.json`
records the timeline, sample rate, peaks and active fight instruments.

## Editing

* Source cuts and alternate takes live in `materials.py`. Check the
  original page and keep an entry in `sources.json` for every recording.
* `arsenal.py` handles releases, including separate outgoing, returning and
  catch phases. `impact.py` combines the weapon with what it strikes.
  `world.py` supplies enemies, interactions, rewards, fusions and ultimates.
  `calls.py` adds warnings, boss arrivals, low health, stairs and movement.
  Every horn uses an isolated note from a bugle. The game places the pack and
  swarm calls at the warning arrow and moves them toward the player.
* A miss plays the release. `Combat.hitEnemy` attaches the material after
  damage mitigation. Periodic damage does not repeat the swing. Weapons
  with no launch sound play on contact. One main voice per volley survives
  the mix limits, with separate priority for blocks and player hurt.
* `session.py` renders the layers. Its random stream and the playback
  stream are independent from combat. Changing either must preserve seeded runs.
* The optional Sound Lab catalogue and procedural presets keep their own
  sources and licences. See [the in-game credits](../../public/audio/sfx/CREDITS.md).
