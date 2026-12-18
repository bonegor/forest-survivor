# Forest Survivor · Second Wind, second edition

18 December 2026 · [Play](https://gamevibe.si/) · [Iron Wings](https://gamevibe.si/soundtrack/#iron-wings) · [Arrangement notes and MIDI](../tools/music/second-wind/README.md) · [Release kit](../release/README.md)

## Two places to start

Choose the Ranger. In the roster, follow the gap between the hood and her bowstring. In a crypt, walk past a target and fire up, diagonally and down. Her drawing hand releases at the collar, the bow pivots in her other hand and her feet keep their stride. Previously the hood, face and bow ran together, and the arrow could fly up while the bow pointed sideways.

Start [Iron Wings](https://gamevibe.si/soundtrack/#iron-wings) with **Album** selected. The brass leaves room for a flute reply. The gallop gives way to a quieter passage, then returns. Switch to **Horde** during the gallop. The added parts enter at the next musical opening. Listen through the quieter passage to hear them step back. **Skirmish** keeps the percussion and leaves more space for the tune.

## Heroes in play

- All 23 heroes have revised V2 sheets. Faces and helmets have their own outlines. Arms now connect the shoulder, elbow and glove to the grip. The double axes, shields, crossbows and staves have different resting silhouettes. Boots, cloth and equipment carry through a step or a fall. The portrait uses a fixed crop so a wide weapon no longer shrinks the face.
- The seven heroes who manually fire aimed projectiles in crypts have five elevations and mirrored facings. The launch position comes from the releasing hand, including the moving pose. After the first 22 world pixels the drawing eases back to its ordinary trajectory, reaching it by 66 pixels. Hit tests, speed, damage and the release clock stay the same. Automatic field fire keeps the running pose.
- Enemy arrows have a red head and a distinct trail. A Cultist’s orb has a dark edge, a smaller halo and a bright centre so you can count nearby shots. The shading behind a surrounded hero reaches above the hood. A shield effect stays visible in front of the hero. Quicksand covers the feet. At camp the larger weapons leave room for the neighboring recruits. The same artwork appears in the shop, Journey, records, guide, album covers and trailer.
- The game draws the 6,423 possible sheet frames on demand. [Original V1](https://gamevibe.si/?heroes=v1) remains available for one tab. Run `node tools/hero-versions/serve.mjs` to compare the two sheets at [localhost](http://127.0.0.1:3019/). Choose **Crypt · eight directions** for a moving target or pause and step through a strike. Neither switch writes to a save.

## What changed in the music

All 15 songs retain their themes and saved IDs. In [Run with the Stag](https://gamevibe.si/soundtrack/#run-with-the-stag), listen for the breaks in the dance rhythm. In [Skybreaker](https://gamevibe.si/soundtrack/#skybreaker), the two guitars have separate amplifiers and different articulations. The sustained upper line can move against the short rhythm strokes. The opening theme from the title returns in the final fight.

The eleven fight scores follow nearby enemies and boss health. An ultimate adds an accent on the beat. The arrangement leaves specific phrases clear even in a crowd. Repeat visits to a map or dungeon can start on a different written downbeat. Returning from a boss or side crypt resumes the interrupted song. Choosing a particular song in Music keeps that preference.

The [game masters](../public/audio/music/second-wind/manifest.json) put the eleven fight songs between −16.23 and −15.86 LUFS. The table shows how much the level moves *within* each recording. It measures the difference between the 5th and 95th percentiles of 400 ms mono RMS windows in decoded Ogg files. It excludes the interactive parts and game sounds.

| Song | First edition | Second edition |
| --- | ---: | ---: |
| Iron Wings | 2.7 dB | 7.2 dB |
| Fire Below | 2.6 dB | 7.0 dB |
| Skybreaker | 3.1 dB | 5.9 dB |
| Run with the Stag | 7.0 dB | 9.9 dB |

Web Audio is needed for the additional instruments. A failed download of a part leaves the complete recording playing. The album downloads contain that same arrangement. The [credits](../public/audio/music/second-wind/CREDITS.md) list the instruments and libraries. There are no borrowed songs or commercial song samples.

## Checks and limits

A scripted Knight finished a 15-minute Normal Darkwood run. The music went from the field to Red Flag, Iron Wings and Skybreaker, resumed the field after each encounter and reached the victory cue. The longest observed quiet interval was 0.35 seconds. The browser kept the result after a reload. The median active frame took 16.8 ms and the 95th percentile took 29.5 ms on this machine. Busy waves can still fall below 60 fps.

The [crowd benchmark](../tools/perf-browser.mjs) used a fixed seed, automated movement and a 1920 × 1080 window. With about 2,300 enemies, the Ranger runs on V1 and V2 both reached 1,136 kills over the same simulated interval. The V2 median frame interval was 28.3 ms and V1 was 27.2 ms. Both used one texture atlas for the horde. The Knight’s six-weapon effects test had a median interval of 15.5 ms. These are stress tests with an invulnerable hero. The simulation includes the cost of the automated player.

The [hero check](../tools/hero-versions/check.mjs) exercises both sheets in Chrome. Separate tests cover the moving grips, faces, projectile origins and overlays. The [battle check](../tools/music-battle-check.mjs) plays each adaptive recording in a disposable browser profile. The [album check](../tools/album-check.mjs) exercises the same controls on the website. Both Ogg and MP3 playback were checked in Chrome, as well as native playback in Firefox and the music-only fallback in Windows WebKit.

For playtesting, use the normal camera scale and default effects volume. Check whether a new player can spot the hero and tell an approaching hostile arrow apart from a friendly one in the last wave. Try the boss transitions with speakers and headphones. The automated checks can detect a dropped part or an obstructed face. They cannot establish listener fatigue, preference or real-device performance.
