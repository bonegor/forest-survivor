# Watchfire playtest · 16 December 2026

**The best moment is the turn back through a pack to collect the gems you left behind.** It pays twice. This run gets a level, and the next one gets a little closer to the Armory purchase you picked out. The roughest moments I found were just outside that loop. The fence could open under a player walking along it. A reward button sounded like throwing an item away. The shield that tells a Sentinel when to turn was hidden. Returning from a boss could play the first few bars of the same tune all over again.

This pass follows the [earlier progression review](2026-12-15-gameplay.md). Here is what I would tell a new player.

- **Tonight** — Face the pack as your attack comes ready, cut back for gems, and leave room for the power your weapon needs. For the Knight, take Gauntlets of Might, raise the Longsword to rank 8 and open a champion's chest. Pause → Details tells you what is missing.
- **After the run** — Review an unidentified find to see its magic. Keep it to put it in shared inventory. Equip it on the hero you want to use. Back to Title keeps pending finds in Collected Gear. Finish those decisions before the next run.
- **In camp** — Check Trade and Upgrades before risking gold on a gamble. The upgrade shelf and Armory spend the same gold on the same permanent ranks. The first Might rank costs 75 and gives the starting Knight 5% more damage. Set out chooses the shortest walk through a gate. You can also take any of the four roads yourself.

## Walking through camp

![The camp with the entire roster, four working gates, roads, merchants and the Armory](media/2026-12-16-gates.png)

The palisade stays up. The doors move between fixed posts and only a deliberate outward step in a gate's lane takes you through. Walking parallel to the fence is safe. Clicking through an opening follows its road. Clicking trees behind the fence walks up to the fence. Keyboard shortcuts 1–5, buttons and controller routes go around the fire and buildings. Manual steering takes over immediately.

The old camera could round the hero and camera offset in opposite directions and move the view by a pixel even when it should have stayed put. At 1920 × 1009 I counted 123 such frames. A sign dodging the hero could jump 190 display pixels. The camera now snaps once. Signs share the scenery's pixel grid and fade behind the hero. The tracking arrow uses the tallest pose of the selected hero, so it stays still while the hero walks.

| Check | Result |
| --- | --- |
| 13,776 approaches to the perimeter | All 1,520 valid exits worked. No false exits, clipping or stalls. |
| 2,364 separate wall contacts | A walkable route away from every contact. |
| 1,828 clicks outside the fence | 188 on roads, all correctly routed. No other click triggered a departure. |
| 1,160 guided trips at each of 20, 30, 60 and 144 updates per second | All 4,640 reached the intended stop. Longest walk 3.9 seconds. |
| Repeated north and south walks across nine screen sizes | 6,228 frames. No reverse camera steps, drifting props, jumping signs or bouncing marker. |
| Full roster with each of 23 heroes in control | Idle silhouettes clear one another at the fire and both arrival points. |

I tried bringing Ea-nasir to camp after each possible copper victory. His head could touch the Sorcerer's boots. Shifting the first two pairs of seats apart by four art pixels took **210 overlaps to zero** in 4,048 combinations of unlock timing, party size and controlled hero. A more spread-out arrangement crowded the supply cart and covered part of the south sign.

### What changed underfoot

The eight-pointed floor emblems looked like switches. They appeared at all five Survival starts, at the village fire, and in the clear centres of some dungeon and side-crypt rooms. The fire had a separate compass rose. Bloomvale also used a radial pattern in the straw.

![Darkwood, the village fire and the Sunscorch tomb before and after removing the floor markings](media/2026-12-16-ground.png)

The [five starting areas and village hearth](media/2026-12-16-clearings.png) now have details from their surroundings. In Darkwood, pieces of the old causeway show between a strapped bedroll and fallen branches. Sand covers the glazed stones beside a rug and water jar in Sunscorch. Wolf tracks cross the pass near a pair of skis in Frostfell. In Bloomvale a sheaf of wheat and a flower basket lie in the stubble. The Abyss has cracked basalt, a torn standard and a chain. Split logs, a pot and a cup sit by the village fire.

Underground, an open book and candle stubs give way to broken coffin boards, bones and finally an iron chain. Side rooms keep different bits of debris. The tomb and ice cave borrow from the land above. The tiled Undercroft never had this stamp. All the new details lie flat underfoot and keep the way clear. The [placement tests](../test/ground-props.test.js) check both facings of every idle pose, the stair artwork, and the corners where four sections of the map meet.

## Loot and menus

On a portrait phone the first upgrade hint used to disappear because the label would have crossed the Knight. It now reads “Walk here to upgrade” or “Free upgrade” on the narrowest screens. The pointer stays over the chest until the last step. The rug and jar sit west of the hero so they stay visible while the hint is up. I opened the chest in ten browser layouts, three with a keyboard and seven with simulated touch controls.

![Back to Title explains what is saved and where to resume](media/2026-12-16-loot.png)

“Leave for now” sounded risky, especially under a legendary item. **Back to Title** names the destination, with a permanent reminder just below. The inventory count and page are now in the header. The main action describes a single item, all pages or the need to make space. I tested both leaving and reopening the finds after a reload and the full-inventory path.

Help waits for an intentional hover, keyboard or controller navigation, or a press and hold on touch. Lifting a finger after a tip opens cannot buy or sell the item. A quick tap still works. Options → Menu tips turns explanations off. The reminder about where to find saved loot stays visible.

In Pause, the **Details** tip follows the build. It suggests an available relic or weapon rank, then points to a chest once an evolution or fusion is ready. It respects bans, filled slots and undiscovered recipes. **Quit Run** warns about the end of the run and separately flags a scored Daily Night attempt.

I tested a phone-sized screen with a keyboard attached. Opening Pause with Escape and then holding a finger over Details moved the button out from under the finger by 11 art pixels. The button sizes are now set when Pause opens. I verified the same five tips using a mouse, touch and the switch from keyboard to touch.

### Returning to the travelling stall

In a real-time test, the four roadside stalls opened **12 times**. The player crossed the last one four times in twenty seconds. Even the merchant's goodbye was still on screen when the player returned. This made a good escape route feel like a trap.

Walking up to each new stall still opens it. After leaving, players can dodge straight through the stall. **Trade** opens the same stock while nearby, with Enter, controller A, a click or the touch button beside Pause. Sold items, prices and the free first potion stay settled. The offer disappears when the merchant moves on. In Chrome and Edge I checked the first approach, four more crossings, a deliberate second visit and the merchant's departure. The controller test sends simulated button presses.

## Recognising the hero

![All 23 revised V2 heroes at rest, with the previous V2 artwork on the left of each pair](media/2026-12-16-heroes.png)

[See the whole roster walking together](media/2026-12-16-walk.webp)

The most useful changes are the ones you can see while watching a boss. The Knight has a winged helm, the Swordbearer a long blue plume and the Templar a cross on the shield. The Witch Hunter wears a high hat. The Marksman's red feather is visible from the back of the pack. Seraph's wings fold into the stride and her halo follows the head. The Arcanist carries the pendulum he actually uses.

The same artwork appears in selection, camp and combat. Steps transfer weight across the boots while hands grip the gear, cloaks lag behind and flying characters glide. The fall starts from the last facing and settles on the ground. Ea-nasir has his own exit. V2 remains the default. Add `?heroes=v1` to play with the original sprites.

I checked 4,859 live poses and 1,472 fall frames for clipping. The browser comparison covered both directions, 16 positions in the walk, movement on the diagonal, the field, crypts and defeats. The checks caught floating bodies and equipment hitting the edge of a frame during a fall. These were corrected before capture.

### A combat mismatch behind the artwork

The Sentinel's shield could be ready while the indicator was behind the hero. The glint is now drawn after the body, on the shield gem in the current pose, including when she turns. A normal starting cut showed a crescent reaching roughly 15 pixels to either side. Its collision lane only reached 10. The starting sweep now covers the visible 15. The drawn arc tracks the live width as the weapon grows. Damage, cooldowns and the shield bash are unchanged.

On 24 paired Normal Darkwood openings with no ranks, deaths before 75 seconds went from **8 to 2**. The same test on Sunscorch had no such deaths either way. Only one Sunscorch attempt had reached 5:40 before the change, and none did afterwards. This fixes a misleading hit and a hidden tell. It does not establish a general survival improvement.

### How much the build matters

These are seeded simulations, separate from the browser input checks. I used Normal Darkwood, seed 3111, 60 updates per second, all 23 heroes, tactical card choices, three movement strategies and no equipped gear. The full profile has the Armory ranks and Codex open. The empty profile deliberately forces access to late unlocks. Darkwood is a later map. New players start on Sunscorch.

| Movement | No ranks, wins | Full progression, wins |
| --- | ---: | ---: |
| Tactician | 0 / 23 | 23 / 23 |
| Autopilot | 0 / 23 | 21 / 23 |
| Gem collector | 0 / 23 | 21 / 23 |

I replayed the Sentinel's six cases after her change. She kept three wins with the full profile. Four losses with full progression in the wider test came from playing the Sorcerer and Trailblazer on autopilot, and the Necromancer and Berserker chasing gems. **Every hero cleared the map with the more deliberate route.** One seed cannot rank the heroes or predict what a new player will enjoy. The main risk is players interpreting the first few deaths as mandatory grinding. I would watch whether a first-time player knows when to leave a gem and can say what their next rank or equipment swap will do.

## How the score follows the run

![Watchfire active in the battle picker with By map selected and Use Classic available](media/2026-12-16-score.png)

[Watchfire](../public/audio/music/watchfire/CREDITS.md) is a 27:25 score with 12 original instrumentals. The melody that starts at the fire comes back in Darkwood and at the end of the run. The opener in Sunscorch has an oud and an electric guitar trading phrases at 156 BPM. Frostfell goes to strings. Bloomvale gets a syncopated bass line. The Abyss has heavier guitars. A strong character in one test took only 14 seconds to finish the last boss. Hearing the same opening riff three times missed most of the tune. Each boss now gets its own entrance. The first takes the opening fifths, the second the strings at bar 41 and the last the guitar solo at bar 65. All three hit a 180 BPM downbeat. The dungeon guardians follow the same plan. [Score book and editable MIDI](../tools/music/watchfire/README.md)

A map resumes its phrase after a boss or a trip to a crypt. When the boss track is slow to arrive, the map track comes back after the dramatic pause. A stalled preview also gives the background music back. The pre-run Dungeon picker changes the music played on its floors. Pausing mid-boss to preview **By map** or **By floor** plays the song for the location underneath the fight. An earlier build played the Sunscorch or first-floor excerpt there. Options → Choose Music and Pause → Music expose all four settings. The panel identifies **Watchfire**, **Classic** and **Custom** settings. **Use New Score** and **Use Classic** switch all four tracks. **Undo Score** brings the old set back until the player leaves or changes a setting.

A returning player on gamevibe.si could still hear the earlier harp and battle themes. Earlier releases had written every default to storage even if the player never opened the picker. I reproduced this in an isolated browser with those settings. A new profile on the same live build played Hearthward and Dune Dancer. The game now updates each slot that still matches its former default once. Other choices carry over. The old format lacks a record of which defaults were explicitly chosen, so someone who preferred one of those songs can reselect it or use Classic. New choices persist through a reload.

- The 12 stereo game loops decode to their intended bar lengths at 44.1 kHz. Each has a separate ten-second preview. The masters target −16 LUFS in battle, −20 at the fire and after defeat, and −18 at victory.
- I measured the audio buses during fights. In a deliberately noisy jump to a late battle with a burst of unlocks, effects exceeded the music by 12.2 dB before the changes and 7.5 dB afterwards. In the repeat with the unlocks already earned, the difference was 3 dB. The mixer eases down piles of overlapping impacts. Warnings, the hurt cue, gem pings and level-up sounds keep their own levels.
- The browser checks covered the music settings, migration, undo, all five maps, all three dungeon floors, three distinct boss entrances, a map interruption at 23 seconds, both endings and the return to camp. Chrome, Edge, Firefox and the Windows WebKit test browser each crossed all twelve loop boundaries with a single active player. I also checked the packaged game's decoded audio at those boundaries and found no sustained silence.
- The [credits](../public/audio/music/CREDITS.md) include source and instrument references. No borrowed song was used in Watchfire. The older optional country recordings have a separate licence note.

### A silent browser

The Windows WebKit test browser refused Vorbis and lacked the Web Audio mixer. It could play MP3s. The game now checks format support before asking for a recording. The MP3s for Watchfire come from the lossless game mixes and have the same decoded length as the original loops. The seven earlier CC0 songs and their previews have compatibility copies too. The full download grows by about 58 MiB. A web player requests just one format.

I also saw this player reset a loop to zero and pause, with no end event. Sometimes it reported zero one frame before the pause, losing the information that the song had reached its end. Direct playback now remembers the last beat until the next loop advances. Stopping a song, switching tabs or pausing elsewhere keeps it quiet. All 12 tracks crossed the loop boundary four times each in the repeated WebKit check. I measured boss entries when the media player confirmed playback, including when a second boss reused a player still fading out. This player has music only. Sound effects still require Web Audio. These were desktop browser tests with simulated touch, including a Windows WebKit build. Real phones need their own listening test.

### A chest and the next guardian

A music test in Edge and Firefox caught a crash while staging a guardian's arrival at the same time as a chest. The game had changed floors, but the enemy index still referred to positions on the previous floor. The next ordinary update normally rebuilds it. A reward can leave play waiting before then. A regression case returned 39 enemies for a floor with 37. The index is now rebuilt on arrival, including both directions of crypt travel. The regression checks count each enemy once and check its cell before the first normal update. The browser test forces the encounter early. I did not see this crash during a normal walk down the stairs.

## When the hero gets hard to see

In one complete run the Knight combined Excalibur, Beacon, extra projectiles and a large area bonus. The glow of several wide beams and a volley of crescents covered the space where you need to see the next hit coming.

I replayed that build with two seeds and counted pixels with red, green and blue all at least 250 in a 480 × 480 square around the Knight. At the same instants, the share of near-white pixels fell from **22% to 4.5%** and **27% to 4.0%**. The wider the attack, the less light each overlapping effect now adds. Beacon keeps a blue rim that shows its reach. The hit area, attack timing and damage stay the same. Setting **Flashes** to **Soft** reduces the glare further.

[Earlier frame](media/2026-12-16-fight-before.png) · [Same fight with the new lighting](media/2026-12-16-fight.png)

![A late fight with the outer edges of Beacon and the incoming poison circles visible around the Knight](media/2026-12-16-fight.png)

## Performance under pressure

The expensive case on this laptop was a later Elite Nightmare fight. Hundreds of drops added individual draw calls. Each layer of the scene was also processing walkers that were outside the picture. Loot now shares the existing shadow and glow batches. Ordinary off-screen walkers still count for combat and crowd overlap. Their drawing stops past the outermost possible sprite edge. The shot layer masks out monsters directly, saving a full copy of the scene. The separate glow pass still preserves the colour of translucent monsters.

A paired 1080p Chrome replay on AMD Radeon graphics used seed 16, a fully upgraded invulnerable Knight, a 60 Hz simulation and the CPU profiler. I played to 7:29 before sampling 740 frames, finishing at 7:41. Both runs ended on 121,647 kills. The clock advanced the same amount per frame to compare the same fights. The real gaps between frames are below.

| Measurement | Before | After |
| --- | ---: | ---: |
| Median world drawing time | 18.5 ms | 15.2 ms |
| Median frame interval | 29.7 ms | 26.2 ms |
| 95th percentile frame interval | 37.6 ms | 34.5 ms |
| Median enemies alive | 1,548 | 1,548 |

The largest difference in the paired final frames was 4 out of 255 in any colour channel. Separately, I compared the WebGL and Canvas renderers over 21 frames across all five maps, a crypt and a dungeon. In the worst frame, 1,656 of the 2,073,600 pixels differed beyond the comparison threshold (0.08%). A late horde still drops below 60 fps. A long isolated interval of 248 ms occurred during the profiled run. The ordinary first run was considerably smoother. These measurements reflect one computer, a scripted player and Chrome. They are useful for finding regressions. Real phones, different graphics drivers, laptop speakers and a human response to a full night of music need separate judgement.

### A fully equipped hero in Normal

I also measured a smaller crowd at 12:21 with six weapons at rank eight, hundreds of drops and over two thousand particles. Repeated slow frames can now trigger rendering at the original art resolution even at that enemy count. The field of view, HUD and full-size hero stay in place. A fast computer keeps full resolution. The change waits for six consecutive expensive draws, then ignores the short lulls between volleys.

| 680 frames at 1080p | Median frame interval | 95th percentile | Kills in both runs |
| --- | ---: | ---: | ---: |
| Seed 3111 | 23.5 → 14.8 ms | 31.4 → 20.6 ms | 2,469 |
| Seed 3112 | 21.7 → 13.9 ms | 29.0 → 18.5 ms | 2,428 |

These short, repeatable scenes start in a fresh browser. The full run below includes rendering, audio, card choices, every boss and the victory payout in one session.

### A full night in the browser

I ran a Knight with full Armory and no worn gear on Normal Darkwood. A scripted player steered, chose cards and closed panels against the normal game clock. No invulnerability or jump ahead. On one pass the Knight beat the three bosses, finished with 29,226 kills and received 3,664 gold. Reloading the local profile showed 3,819 gold, up from 155, and 61 runs, up from 60. The map theme resumed at 2:14, 1:02 and 1:45 after the three bosses. The longest quiet stretch measured on the music bus was 0.35 seconds, including the deliberate cut at a boss entrance.

Ten of the twelve long frames on that pass coincided with starting Chrome's CPU profiler. I repeated the night without profiling or taking combat screenshots. That run finished with 29,218 kills and paid out 3,988 gold. The local profile reloaded at 4,143 gold. Each of four travelling stalls opened once. Only the opening frame took longer than 90 ms. Across 45,251 active frames, the median interval was 20.0 ms and the 95th percentile was 33.9 ms. The longest quiet stretch was 0.34 seconds.

I repeated the full run in a disposable Chrome profile with the old automatic music choices. The three boss entrances landed 0.11, 53.44 and 85.47 seconds into Crown of Cinders. Briarbound resumed at 2:11, 0:59 and 1:30, and the victory cue played at dawn. The longest quiet stretch was 0.38 seconds. The Knight finished with 29,041 kills. The results showed 4,196 gold earned, and the balance went from 155 to 4,351 after reload. Other browser and test jobs shared the computer during this pass, so I excluded it from the frame timing comparison.

### What the short tests missed

Despite the good start, frame intervals rose from about 10 ms near the beginning to over 30 ms near the end. I froze a fight, kept the same 61 monsters in view and added 3,000 small pictures to the browser. Keeping those pictures as live canvases increased the median draw from **3.5 to 12.8 ms**. Keeping the same art as finished bitmaps brought it back to **3.5 ms**. The slow part was copying each lighting and monster layer into the scene.

The game now keeps finished images for sprites, effects and type. Older browsers have a canvas fallback. The ultimate banner reads the solid rows of the portrait from its original pixels. That keeps the boots on the bottom rule without asking the graphics card to read back the image.

In a seeded replay at 7:28, with 6,106 kills in both versions, median drawing time fell from **11.4 to 5.4 ms**. Two pixels in the final 1080p picture differed by a single colour step. Both of the 12:21 replays above produced identical final frames before and after the cache change.

I then replayed the full night with the image cache in place. The Knight won at level 122 with 35,330 kills. The peak count of 417 enemies includes those outside the camera. Across 68,606 active frames the median was **13.1 ms**, the 95th percentile **17.8 ms** and the 99th **21.0 ms**. Only the opening frame took longer than 90 ms. Crown of Cinders entered at 0.12, 53.43 and 85.38 seconds and gave way to the map theme after each fight. The longest quiet stretch was 0.33 seconds. The saved balance rose from 155 to 4,743 gold. These runs differ because a scripted player makes its decisions once per displayed frame. The matched replays above isolate the rendering changes.

I also played through the packaged game in Edge to verify the bank. This run ended at level 120 with 31,843 kills. The display showed the wage at 4,244 gold, then the win, first-clear, bounty and Armory rewards brought it to **5,219**. The starting 155 plus 5,219 matched the reloaded 5,374. All three bosses were defeated, three different stalls opened once each and the longest measured quiet stretch was 0.33 seconds. This run shared the laptop with other browser checks, so I excluded it from performance comparisons.

![Chrome shows the 5,443 gold payout and first win after a full night](media/2026-12-16-victory.png)

In a second packaged run, Chrome finished at level 122 with 32,632 kills and all three bosses down. All four stalls opened once. The last line of the tally paid **5,443 gold**, including the Armory grant. After a reload the balance was exactly 5,598 and the run count rose from 60 to 61. This was also a concurrent check.

## Repeating the checks

Use a fresh save when testing a first run. The automated browser checks create their own profiles. Install the project development dependencies and Chrome first. For the performance and rendering tools, set `CHROME_PATH` to an installed Chrome executable if Playwright has no bundled browser. The art and audio production tools are optional.

```powershell
npm test
node tools/hero-versions/check.mjs
node tools/flow-check.mjs
node tools/music-flow-check.mjs
node tools/music-flow-check.mjs --channel=msedge
node tools/night-check.mjs
```

The [real-time check](../tools/night-check.mjs) takes around eighteen minutes and writes a picture of the results, a trace of music and menu changes, frame timings and the before and after balances to `tools/out/night`. It expects a win. The bot makes decisions at each display frame, so two runs with the same seed can still develop differently.

With a local server running, use these for the loot and rendering checks. The scripted Knight is invulnerable in this performance test.

```powershell
node tools/loot-flow-check.mjs
node tools/perf-browser.mjs --scene=natural --fixedHz=60 --hero=knight --map=forest --seed=16 --frames=740 --profile=40
node tools/perf-browser.mjs --scene=effects --fixedHz=60 --hero=knight --map=forest --seed=3111
node tools/gl-compare.mjs --nightmare --diff=hard --at=720 --fill=21 --art --hero=knight --weapons=aegis,axe,glaive,caltrops --seed=16
```

The full suite passed 2,436 tests. Browser checks also covered the first run, purchases, banking, a village sale, permanent upgrades, a reload and an Armory refund. The full and demo packages each contain 575 files with 370 checked JavaScript modules. I matched the installed files to the source by SHA-256, including all 92 music and preview recordings for the 27 available songs. The shared build has 472 files and uses the neighbouring music folder.

The [camp tests](../test/village.test.js) exercise navigation, camera motion and occupied seats. The [menu tests](../test/menu-help.test.js) cover the input delays, safe taps and tooltip placement. The [music tests](../test/combat-music-assets.test.js) verify the game files against the recording manifests.
