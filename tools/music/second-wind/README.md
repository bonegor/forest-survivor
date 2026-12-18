# Second Wind · Score book

[Listen](https://gamevibe.si/soundtrack/) · [Credits and running order](../../../public/audio/music/second-wind/CREDITS.md) · [Decoded measurements](../../../public/audio/music/second-wind/manifest.json)

The score has fifteen original instrumental pieces. The eleven fight songs run from 140 to 180 BPM. A change of map, dungeon floor or boss brings in a new composition. The stage menus, camp and two endings each have their own music.

Bar numbers here start at one. Each written bar has four beats. The folk and swing parts subdivide the beat in three. The scores use zero-based section offsets internally. The MIDI files open in Sonar or another sequencer. To edit there, assign instruments to the named parts. For exact articulations, use the Python arrangements.

## Third edition

All fifteen songs keep their themes, game IDs and tempos. The first three scenes introduce the sound of the band. Listen for the picked steel strings at the title, the handoff to the piano in camp and the đàn tranh answering the first jump in Copper Sun. Run with the Stag brings in a second guitarist at the first chorus. In the last fight, the two rhythm guitars play different parts on the left and right while the lead holds the opening notes of the title tune.

[The album player](https://gamevibe.si/soundtrack/#iron-wings) starts with the full recording. On browsers with Web Audio, try **Skirmish** for added percussion or **Horde** for the loudest fight, including the pitched answers. The next entrance follows the bar line. During a written break the band stays out. The MP3 download is always the album arrangement.

### Music during a run

- The first automatic play of a map or Dungeon Run theme starts with the intro. On later visits in the same session two other downbeats take turns with the intro. A pinned choice keeps its start. The game remembers the playhead when returning from a side crypt or boss.
- [The game player](../../../public/js/engine/battle-score.js) counts nearby, active threats and follows a boss’s remaining health. A crowd raises the intensity faster than it falls when the last enemy leaves. Casting an ultimate cues a short accent on the beat and lifts the intensity for eight beats.
- [The extra parts](parts.py) follow the same chords and tempo as each score. The first three slots are two percussion patterns and a turnaround. The fourth is a short accent. The remaining slots hold replies to the fourth bar of a phrase. The two percussion patterns alternate across loops. A zero in the [bar table](../../../public/js/engine/battle-parts.js) keeps all four bars open.
- Only the current fight needs an extra recording. The media element supplies the time. Each slot contains a sixteenth-note pickup and space for the room to decay. When a seek or stall interrupts the music, the game drops pending notes. The parts follow the same volume, ducking and fade as the recording. The full song still plays without the extra recording or Web Audio.

## 01 · [Over the Hill](https://gamevibe.si/soundtrack/#over-the-hill)

**Title** · 112 BPM · D major · 2:34 · [Arrangement](over-the-hill.py) · [MIDI](midi/over-the-hill.mid)

A steel-string guitar plays D–A–B over a rolling twelve-eight pulse. Piano, cello and low horn take turns answering it. Listen for those first three notes again in Skybreaker and the two endings.

1–8 The first ridge · 9–16 Pine needles · 17–24 A road opens · 25–32 Beyond the pines · 33–40 The old watch · 41–48 Open air · 49–56 Step by step · 57–64 Over the Hill · 65–72 The distant call.

## 02 · [Last Orders](https://gamevibe.si/soundtrack/#last-orders)

**Camp** · 126 BPM · G major · 2:17 · [Arrangement](last-orders.py) · [MIDI](midi/last-orders.mid)

Piano and acoustic guitar trade a swung tavern tune over plucked cello. In Window seat the players quiet down to hear the viola, then the hand drums and claps bring everyone back for The wager.

1–8 Pull up a chair · 9–16 The piper · 17–24 Boots on oak · 25–32 A familiar face · 33–40 Window seat · 41–48 The wager · 49–56 An empty cup · 57–64 Last orders · 65–72 One more dance.

## 03 · [Copper Sun](https://gamevibe.si/soundtrack/#copper-sun)

**The Sunscorch** · 160 BPM · F# minor · 2:48 · [Arrangement](copper-sun.py) · [MIDI](midi/copper-sun.mid)

The first leap passes from steel strings to a Vietnamese đàn tranh. A solo fiddle and bowed strings take over above a broken beat, frame drums and darbuka.

1–8 The leap · 9–16 Market · 17–24 Windcatchers · 25–32 The climb · 33–40 Copper Sun · 41–48 The answer · 49–56 The chase · 57–64 The well · 65–72 Sunset · 73–80 Rooftops · 81–88 Signal fires · 89–96 On the ridge · 97–104 No looking back · 105–112 Racing the light.

## 04 · [Whitewater](https://gamevibe.si/soundtrack/#whitewater)

**The Frostfell** · 175 BPM · E minor · 2:34 · [Arrangement](whitewater.py) · [MIDI](midi/whitewater.mid)

Piano and glassy keys tumble into a drum and bass break. A flute answers short phrases from the strings. A wide synth with a bright attack carries the chorus.

1–8 The edge · 9–16 Into the current · 17–24 Spray · 25–32 Whitewater · 33–40 Ice floes · 41–48 Beneath the ice · 49–56 A still lake · 57–64 Daybreak · 65–72 Headlong · 73–80 Under the bridge · 81–88 The falls · 89–96 Updraft · 97–104 Aurora · 105–112 The far bank.

## 05 · [Honey Thief](https://gamevibe.si/soundtrack/#honey-thief)

**The Bloomvale** · 140 BPM · A Dorian · 2:31 · [Arrangement](honey-thief.py) · [MIDI](midi/honey-thief.mid)

A syncopated electric bass and short clean guitar strokes leave room for a trumpet and flute conversation. Marimba answers the offbeats.

1–8 Caught red handed · 9–16 Footprints · 17–24 Honey Thief · 25–32 In the hive · 33–40 Under the leaves · 41–48 Stolen away · 49–56 Queen of the hill · 57–64 Second helping · 65–72 Through the hedge · 73–80 Out in the open · 81–88 Getaway.

## 06 · [Run with the Stag](https://gamevibe.si/soundtrack/#run-with-the-stag)

**The Darkwood** · 144 BPM · B minor · 2:40 · [Arrangement](run-with-the-stag.py) · [MIDI](midi/run-with-the-stag.mid)

A flatpicked reel in twelve-eight opens on steel strings. The electric guitar takes the lead at 0:40. After a sparse bridge the parts trade shorter phrases and the drums build to Open country.

1–8 The first leap · 9–16 Out of sight · 17–24 The chase · 25–32 Run with the Stag · 33–40 The stream · 41–48 Broken trail · 49–56 Through the trees · 57–64 The stag turns · 65–72 Steeper ground · 73–80 The last climb · 81–88 Open country · 89–96 Out of reach.

## 07 · [Black Glass](https://gamevibe.si/soundtrack/#black-glass)

**The Abyss** · 168 BPM · G minor · 2:17 · [Arrangement](black-glass.py) · [MIDI](midi/black-glass.mid)

Muted guitar hits turn into open chords. Two lead guitarists split the solo. Low horn answers the riff above half-time drums, and the piano takes over at the break.

1–8 Broken gate · 9–16 Through the smoke · 17–24 Red light · 25–32 First flight · 33–40 Black Glass · 41–48 Fracture · 49–56 Afterimage · 57–64 Molten rock · 65–72 Splinters · 73–80 Under pressure · 81–88 Skyline · 89–96 Escape.

## 08 · [Lock and Key](https://gamevibe.si/soundtrack/#lock-and-key)

**Crypt and Dungeon I** · 150 BPM · D minor · 2:21 · [Arrangement](lock-and-key.py) · [MIDI](midi/lock-and-key.mid)

A harpsichord sets out the subject. Short plucked violin notes follow it, then the oboe and full bows widen the register over a running bass.

1–8 The brass key · 9–16 The second door · 17–24 Missing stair · 25–32 Behind the walls · 33–40 Labyrinth · 41–48 Keyhole · 49–56 Blind turn · 57–64 Closing in · 65–72 Other side · 73–80 Last lock · 81–88 The door swings.

## 09 · [Bone Parade](https://gamevibe.si/soundtrack/#bone-parade)

**Catacombs** · 144 BPM · C minor · 2:27 · [Arrangement](bone-parade.py) · [MIDI](midi/bone-parade.mid)

A low trombone and a high piano answer set the march swinging. Oboe and marimba slip into the gaps, then the percussion thins for the quieter passages.

1–8 Rattle · 9–16 Bend in the hall · 17–24 Bone Parade · 25–32 Spinning hats · 33–40 Empty chairs · 41–48 Brass neck · 49–56 Shoulder to shoulder · 57–64 A debt · 65–72 A favour · 73–80 An encore · 81–88 Hat in hand.

## 10 · [Fire Below](https://gamevibe.si/soundtrack/#fire-below)

**Inferno** · 174 BPM · F Phrygian dominant · 2:12 · [Arrangement](fire-below.py) · [MIDI](midi/fire-below.mid)

A 3+3+2 hand-drum pattern and claps set up a dance. Zither, fiddle, cello and piano trade the lead before the flute enters and the beat straightens for the refrain.

1–8 Red steps · 9–16 Partner · 17–24 Heel and toe · 25–32 Into the ring · 33–40 Fire Below · 41–48 Double time · 49–56 The duel · 57–64 Updraft · 65–72 A thousand sparks · 73–80 The circle closes · 81–88 Fever · 89–96 The last leap.

## 11 · [Red Flag](https://gamevibe.si/soundtrack/#red-flag)

**First boss and crypt lord** · 178 BPM · E minor · 2:09 · [Arrangement](red-flag.py) · [MIDI](midi/red-flag.mid)

A repeated two-note call lands immediately. Two electric guitars, trumpet, electric bass and a fast punk backbeat break for a passage of stomps and claps.

1–8 Red Flag · 9–16 Break away · 17–24 Back in the ring · 25–32 Hold fast · 33–40 Raise it higher · 41–48 Interception · 49–56 Boots and hands · 57–64 Second round · 65–72 Challenge · 73–80 All in · 81–88 War cry · 89–96 Teeth bared.

## 12 · [Iron Wings](https://gamevibe.si/soundtrack/#iron-wings)

**Second boss** · 162 BPM · D minor · 2:10 · [Arrangement](iron-wings.py) · [MIDI](midi/iron-wings.mid)

Trumpet opens over a piano triplet. Low horn and strings answer, and the acoustic guitar and drum kit alternate between galloping triplets and straight eighths.

1–8 Dive · 9–16 Crosswind · 17–24 Second pass · 25–32 Iron Wings · 33–40 The sun at our back · 41–48 Through the clouds · 49–56 Eye of the storm · 57–64 Escape velocity · 65–72 Glory · 73–80 One last climb · 81–88 Airborne.

## 13 · [Skybreaker](https://gamevibe.si/soundtrack/#skybreaker)

**Final boss** · 180 BPM · B minor to D major · 2:19 · [Arrangement](skybreaker.py) · [MIDI](midi/skybreaker.mid)

A lead guitar plays the call from Over the Hill in B minor over two rhythm guitars. The strings lift it into D major. After a flute interlude, piano adds a counterline above the last refrain.

1–8 Skybreaker · 9–16 Running on air · 17–24 Eclipse · 25–32 The last sunrise · 33–40 Lifting the veil · 41–48 The edge · 49–56 Far from home · 57–64 Black horizon · 65–72 Freefall · 73–80 Charge · 81–88 Daylight · 89–96 To the summit · 97–104 Last stand.

## 14 · [The Long Road](https://gamevibe.si/soundtrack/#the-long-road)

**After a fall** · 86 BPM · B minor · 1:52 · [Arrangement](the-long-road.py) · [MIDI](midi/the-long-road.mid)

A falling piano figure leaves room for cello to answer. Harp and flute pick up the title motif, then the arrangement recedes to make the return to camp feel natural.

1–8 A mile to go · 9–16 Embers · 17–24 A familiar call · 25–32 Over the stile · 33–40 Light in the window.

## 15 · [Raise the Colours](https://gamevibe.si/soundtrack/#raise-the-colours)

**Victory** · 132 BPM · D major · 1:27 · [Arrangement](raise-the-colours.py) · [MIDI](midi/raise-the-colours.mid)

The trumpet sustains a D major fanfare over a piano pickup. Snares and timpani carry a quickstep, the strings pick up the title call and the last phrase lands on D.

1–8 Raise the Colours · 9–16 Through the gates · 17–24 A fine day · 25–32 Flowers in the road · 33–40 Home again · 41–48 For the village.

## Rebuilding the music

Use the Windows Music Studio setup with Python, NumPy, SciPy, DawDreamer, FFmpeg and the [instruments listed in the credits](../../../public/audio/music/second-wind/CREDITS.md). The studio scripts supply songkit, common, render, check and mix. Set `MUSIC_STUDIO_SKILL` to the folder containing their `scripts` directory and `MUSIC_STUDIO_HOME` to your studio folder if you keep them outside the defaults in [score.py](score.py). The game, tests and album player work from the committed recordings without studio software. [steel.py](steel.py) plays the steel-string parts using [Meta Steel Guitar](https://github.com/facebookincubator/Meta-open-sound/tree/514c926efecdb3c7812bf00eedf8e5c8d61dd681/systems/instruments/meta-steel-guitar). It assigns each chord to actual strings and frets, damps notes when a string is picked again and uses the softer takes for lighter strokes. The free instruments and their sound libraries remain separate installations.

From the repository root, cache and verify the CC0 takes, then measure their pitch and attacks. Allow about 2.2 GB for the samples, including the 663 MB [steel-string archive](https://github.com/facebookincubator/Meta-open-sound/releases/tag/meta-steel-guitar-v1.0.0). Dry stems and session exports require additional space.

```powershell
py -B tools/music/second-wind/fetch.py
py -B tools/music/second-wind/steel.py
py -B tools/music/second-wind/players.py
```

[score.py](score.py) handles the bar notation, chord voicings, dynamics and articulation. [band.py](band.py) adds picked strings, alternating strums and timing shared across a four-bar phrase. [orchestra.py](orchestra.py) selects and tunes takes. [synth.py](synth.py) builds the synths and electronic percussion. [build.py](build.py) exports performance data and MIDI, renders the studio instruments and caches the other dry parts. Use a song’s filename without the extension as its id.

```powershell
py -B tools/music/second-wind/build.py copper-sun --score-only
py -B tools/music/second-wind/build.py copper-sun --check --install
```

For a complete set, run the following in a studio checkout. Each song produces its own versioned masters. The catalogue step needs the matching render records for every installed song under `tools/music/out/second-wind/`.

```powershell
py -B tools/music/second-wind/build.py over-the-hill last-orders copper-sun whitewater honey-thief run-with-the-stag black-glass --check --install
py -B tools/music/second-wind/build.py lock-and-key bone-parade fire-below red-flag iron-wings skybreaker the-long-road raise-the-colours --check --install
node tools/music/second-wind/catalogue.mjs
py -B tools/music/second-wind/parts.py
node tools/music/second-wind/covers.mjs
py -B tools/music/second-wind/album.py
```

[finish.py](finish.py) folds the note tails past the end onto the first beat and applies the room, echo, EQ and dynamics across the loop boundary. The fight mixes target roughly −16 LUFS integrated. Both the Ogg and MP3 are decoded again to check duration, true peak, loudness, mono balance and the step at the loop point. Previews open on a chosen downbeat. The main catalogue in [combat-music.js](../../../public/js/engine/combat-music.js) supplies the order, tempo, duration and destination to the game, player and release script.

[album.py](album.py) writes a separate tagged 320 kbps listening edition with cover and playlist to `Finished/Second Wind` in the studio, choosing a new version folder on subsequent runs. The listening edition has ending fades. The game uses seamless loops. Regenerate the five landscape covers from the game’s title scene with `node tools/music/second-wind/covers.mjs` using Chrome and Playwright.

When changing a score, rebuild its parts and check the written breaks and entry bars in the [parts manifest](../../../public/audio/music/second-wind/parts/manifest.json). Bump `SCORE_VERSION` in [music-output.js](../../../public/js/engine/music-output.js) and the matching album page query strings for a new recording release. This updates cached media without changing saved song choices.

Run `node tools/music-flow-check.mjs` for map, floor, boss and loop checks. Use `node tools/music-battle-check.mjs` for all eleven fight recordings and `node tools/album-check.mjs` for the public player. The last two also accept `--mp3` and `--engine=firefox` or `--engine=webkit`. These checks use browser profiles isolated from player saves.
