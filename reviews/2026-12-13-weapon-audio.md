# Forest Survivor weapon audio review · 13 December 2026

## What changed

Moonglaive used to call the axe sound at 1.3–1.5 times its usual pitch. The projectile had no sound at either the turn or the catch. Many other families used one shared recording each for every cut, arrow, zap or field contact.

The new Moonglaive throws a pulsing rush of air with a narrow whistling edge. The pulses spread out and fade as the disc leaves, then draw together and swell on the way back. The launch pans out from the player, and the return pans back from the actual turn position. The projectile triggers the turn, estimates travel time from its speed and distance, and triggers the short catch on reaching the player. A wall or timeout can prevent that catch. One leading disc carries the full sound of a volley. The others add just their releases. Lodestar adds a higher singing edge and Returning Copper rings as it spins.

In the practice game, the first Moonglaive launch came at 0.37 seconds, its turn at 1.00 and its catch around 1.45. The game still owns its timing and motion. The return swell estimates the catch time, so moving during the return can bring the actual catch earlier or later.

The instrument table in [weapon-voices.js](../public/js/engine/weapon-voices.js) covers 54 bases, 54 evolutions and the parts of six fusions. Each fusion gives its two components a shared resonant accent.

| Family | Audible details |
| --- | --- |
| Steel, axes, scythe and whip | Different arc lengths, glancing metal, shield knock, short chop, trailing scrape and whip crack |
| Bows, bolts and signatures | String release, falling partials, fletching, ratchet teeth and wire resonance |
| Roots, thorns, hooks and copper | Splintering wood, linked rattles, coin overtones, clinking scatter and heavier forged contacts |
| Fire, frost and storm | Flame crackle, glass, scattered ice, brief electrical arcs and a lower rumbling impact that overlaps several bolts |
| Magic, spirits and fields | Pendulum ticks, tolling bell, rising wisps, breath, bones, star chimes and distinct regular and critical contacts |

Two seeded takes alternate with small playback-rate changes. Synthesis has its own random stream. The voices use 24 kHz mono PCM, a peak ceiling and a 40 ms loudness window, then pass through the regular stereo combat bus and effects slider. A context holds at most 128 buffers, generated on demand. A full volley reuses its buffers. Pressure from recent attacks lowers the gain of subsequent attacks, and rate limits apply per weapon and cue. A busy field cannot consume the player's pickup cue or another weapon's release.

## Listening and verification

The first listening pass exposed a gap between the spin pulses and harsh stacks of thunder and electrical attacks. The final pass sustains the whistle through the turn, adds a firmer hand contact and lets the lower thunder roll out under successive bolts. The revised game mix also lowered generic impacts by 4 dB. The six-weapon stress clip remains intentionally dense, with stationary targets taking hits continuously.

Run these checks from the repository root with Chrome installed. Set `CHROME_PATH` to override the Windows default.

```sh
node --test --test-concurrency=2 test/audio-mix.test.js test/audio-boot.test.js test/audio-ladder.test.js test/weapon-recordings.test.js test/weapon-sounds.test.js test/weapon-voices.test.js test/copper-weapons.test.js test/signature-weapons.test.js test/weapon-identity.test.js
node tools/weapon-audio-proof.mjs
node tools/weapon-sound-review.mjs
```

The focused suite passed 87 tests. It checks every instrument and style, repeatability, gain bounds, stereo motion, volley behavior, actual turn and catch, and a disc lost before its turn. The live browser sound-lab check also passed selection, saved recording playback in a separate game tab, and desktop and mobile layouts without page errors.

The audio proof runs the real practice Game in a disposable Chrome tab for five seconds per case, advancing its schedule in 1/60-second steps. An OfflineAudioContext renders the game's effects graph at 44.1 kHz stereo. Music is excluded. No account or real save is loaded. The instrument checks audition Current in isolation. Saved-choice and crowd checks include other combat sounds.

| Check | Result |
| --- | --- |
| Base, maximum level, evolution and fusion | 168 of 168 stages audible, 1,553 synthesized voices and 20 default axe recordings |
| Moonglaive, Current | Nine voices across three throws, peak 0.315. Loudest stereo 40 ms RMS −19.9 dBFS |
| Stormglaive | 65 gameplay cues, 47 audible voices, peak 0.362 |
| Current, Heavy, Tempered, Arcade stored per weapon | Each produced nine Moonglaive voices for three throws |
| Stored recording override | Three starts for three throws, zero synthetic overlays |
| Muted | Peak 0 with all nine cues still issued |
| Six weapons, effects volume at maximum | 337 gameplay cues, 170 weapon voices. Peak 0.580 including other combat sounds |

All 175 cases rendered finite audio without clipping. A separate local benchmark of one take per non-fusion form used 3,478,248 bytes of PCM. Median first render was 0.9 ms and the 95th percentile was 3.3 ms. Cached lookup averaged under 0.001 ms. These are local desktop figures. The offline checks do not measure device latency, a phone speaker or a full music mix.

The proof writes local artifacts to `output/weapon-audio/`. The `--short` flag regenerates the reel and settings checks only.

- `weapon-reel.wav` runs for 19.85 seconds. Its 17 excerpts start with Moonglaive and end with Knell. See `timeline.txt` for the order.
- `boomerang.wav` contains two complete throws in 3.08 seconds.
- `saved.wav` compares the four presets and an explicit recorded choice. `crowd.wav` contains the six-weapon stress check.
- `levels.json` contains each case's measurements. `timing.json` contains the render benchmark.

## Provenance

All new instruments, including the complete spinning disc, use original code-generated partials, filtered noise, envelopes and reflections. No new sample pack, downloaded sound, dependency or copied game asset was used. The existing axe choices are retained at reduced gain with a procedural air layer. Throwing Axe uses Wolfire Games' *Knife Draw* from Lugaru HD. Whirlwind uses *Katana hit 1* from Teeworlds by Magnus Auvinen and contributors. Their original bytes and [existing CC BY-SA 3.0 credits](../public/audio/sfx/CREDITS.md#weapon-sound-lab-recordings) are unchanged. Explicit recordings retain their [catalog credits](../public/audio/sfx/library/index.json) and play on their own when available.
