# Forest Survivor · Second Wind, third edition

18 December 2026 · [Play](https://gamevibe.si/) · [Album](https://gamevibe.si/soundtrack/?mix=second-wind-3) · [Score book](../tools/music/second-wind/README.md) · [Release kit](../release/README.md)

## Read the direction of a strike

Choose the Knight and turn just before a skeleton closes in. Previously the sword sat behind Aldric, making it hard to tell which way he would strike. His visor, shield and sword now face the same way. The point stays at least 18 sprite pixels ahead of his body even as he draws back his elbow. The guard clears the shield through a moving thrust. Reach, damage and the time of impact are unchanged.

- The Sorcerer leans the staff forward with the far hand. His near sleeve crosses the coat and the fireball leaves the open palm. Try aiming up and down in a crypt.
- The Ranger has matching three-pixel eyes that blink and follow the shot together. Her hood, arrow and bowstring leave both eyes clear.
- The Templar and Swordbearer carry the same forward guard as the Knight. The Footman has a shorter draw. Both axes and both knives keep their cutting edges ahead of their grips.
- The starter chest sits 12 pixels farther from the hero. Its hint clears the longest stride without tracking every change in the weapon’s position. Extra space between four pairs of seats keeps the wider weapons out of neighboring heroes in camp.

The default is V2. [Original V1](https://gamevibe.si/?heroes=v1) remains available for comparison. Using it leaves the saved game alone. The [hero comparison](../tools/hero-versions/) includes a pause button, frame stepping and an eight-direction crypt exercise.

## Hear the players trade the tune

The previous edition used very even note attacks. The effect stood out most at the start of a run. The third edition keeps the themes, tempos and saved song choices. All 15 arrangements or performances changed.

| Start here | What to listen for |
| --- | --- |
| [Over the Hill](https://gamevibe.si/soundtrack/?mix=second-wind-3#over-the-hill) | The opening steel strings ring through one another. The first three notes return in the last boss fight. |
| [Last Orders](https://gamevibe.si/soundtrack/?mix=second-wind-3#last-orders) | The guitar and piano take turns, leaving the beat to the plucked cello. |
| [Run with the Stag at 0:36](https://gamevibe.si/soundtrack/?mix=second-wind-3&t=36#run-with-the-stag) | After four seconds the acoustic lead hands the tune to an electric guitar. Switch to **Horde** to hear how the added percussion and replies fit. |
| [Red Flag at 0:54](https://gamevibe.si/soundtrack/?mix=second-wind-3&t=54#red-flag) | A high held note and a rest break up the fast picking before the bass and drums take over. |
| [Skybreaker](https://gamevibe.si/soundtrack/?mix=second-wind-3#skybreaker) | Two separate rhythm guitars support the lead. The arrangement opens into D major. |

The [steel-string player](../tools/music/second-wind/steel.py) chooses frets and strings from recorded notes. A new stroke damps the last note on that string, while other strings can sustain. The [band](../tools/music/second-wind/band.py) pushes and relaxes the beat together across a four-bar phrase. Melodic accents, upstrokes and muted notes change the attack. The score rejoins the game’s tempo grid for the interactive parts.

These are original instrumental arrangements made with samples, synthesis and virtual instruments. The notation files in the score book are for editing. Players hear the finished audio. See the [instrument credits](../public/audio/music/second-wind/CREDITS.md). A previous album bookmark keeps the selected song. The timeline can cue a passage before Play, without downloading the song while browsing.

## Verification

- The [grip](../test/hero-grips.test.js) and [face](../test/hero-faces.test.js) tests inspect the rendered pixels. Browser checks covered 23 heroes and 56 aimed shots. Both sprite sets cleared 506 roster orders and eight camp arrival positions.
- The [game mixes](../public/audio/music/second-wind/manifest.json) total 34:38. The eleven fight songs measure −16.18 to −15.73 LUFS in Ogg. All 30 full game encodings peak at or below −1.99 dBTP. Both encodings decode to the expected number of samples.
- A separate 12-second stress test paired each fight recording with its extra parts, five evolved weapons and a fusion, a hurt sound and a warning. Each run produced 823 weapon cues. The loudest combined sample was −6.68 dBFS. These figures describe that scene at default volumes.
- The [playback checks](../tools/music-flow-check.mjs) covered the song picker, all 15 loop boundaries, map and floor changes, bosses and endings. The [battle test](../tools/music-battle-check.mjs) exercised all eleven sets of parts with Ogg and MP3, including pause, mute and preview. Chrome and Firefox played the interactive mixes. The Windows WebKit test browser lacked Web Audio and played the base recordings.
- The two Windows archives passed checksum, extraction, music seeking, sound selection, in-game playback, closing a run, relaunch and save export/import checks with disposable profiles. Both HTML builds contain 667 files and occupy 496.7 MB unpacked.

## Darkwood playthrough

A [scripted Knight](../tools/night-check.mjs) completed the full 15 minutes on Normal with every Armory upgrade in a temporary profile. The run used seed 3111 and real-time input. It ended with 29,142 kills, three bosses and four different shops. Red Flag, Iron Wings and Skybreaker each played once. Run with the Stag resumed after each boss. The longest measured silence was 0.34 seconds. The victory screen awarded 4,512 gold. After reload, 155 gold became 4,667 and 60 runs became 61.

Chrome at 1920 × 1080 on this Radeon laptop recorded 63,271 active frame intervals. The median was 13.6 ms, the 95th percentile 21.9 ms and the 99th percentile 27.5 ms. Two exceeded 90 ms, including 252 ms on the first frame. Busy scenes can miss 60 fps.

The Music screen passed a separate selection check. Previewing Iron Wings in **Boss** left **By boss** selected. **Full Album** opened Iron Wings in the third edition.

The live Firefox test caught an unnecessary request when leaving a song. Firefox delivered a cancellation before the old album page closed. The player tried to recover by starting an MP3. The [album checks](../tools/album-check.mjs) now cover cancellation, pausing and genuine failure separately. With an unreadable Ogg file, Chrome and Firefox switched to the MP3 and kept the 0:36 cue.

## Crowd and effects tests

[Fixed-step scenes](../tools/perf-browser.mjs) used seed 3, 60 simulation steps per second and 450 measured frames each. The two Ranger runs began with 2,301 enemies, ended with 1,487 kills and used one atlas page for 409 images each. These are individual runs on one machine. Small time differences between them may be noise.

| Hero | Scene | Median frame interval | 95th percentile |
| --- | --- | ---: | ---: |
| Ranger V1 | Elite Nightmare crowd | 30.1 ms | 52.9 ms |
| Ranger V2 | Elite Nightmare crowd | 29.0 ms | 49.6 ms |
| Sorcerer V2 | Elite Nightmare crowd | 25.6 ms | 32.1 ms |
| Knight V2 | Six evolved weapons | 19.4 ms | 35.1 ms |

## What to check with players

Listen on speakers and headphones at the normal effects level. In the last wave, can a player follow an incoming attack while hearing the tune? After the second boss, does returning to the field feel natural? Fast lead passages remain tightly timed. Listener fatigue, the sound of a particular speaker and performance on other machines need play sessions with people.
