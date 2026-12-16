# Forest Survivor · Second Wind playtest

17 December 2026 · [Play](https://gamevibe.si/) · [Field guide](https://gamevibe.si/guide/) · [Music](https://gamevibe.si/soundtrack/) · [Release checklist](../release/README.md)

## Verdict

The best choice in a run is whether to take power immediately or leave room for an evolution. The worst moments came when the player couldn’t tell which bonuses would carry over, why a door refused them, or whether selling a find could cost them something valuable. These problems deserved attention before adding another activity to the village.

The core loop now has a clearer first goal. Face a pack, collect the gems and get a second slash. Make one lasting purchase when you get home. The camp visibly grows with the roster and the modes you’ve earned. **The highest remaining difficulty risk is the first minute of Unlimited Survival.** Test that transition with players who arrive under-equipped.

## What changed for a player

| Where | Problem and resolution |
| --- | --- |
| First minutes | A player running straight away can miss with a directional weapon. Early advice and each hero’s sheet now explain aiming. The field guide shows 25 starting recipes for 23 heroes, including where each partner comes from. Evolution names are hidden until opened. |
| Level-up | A higher rank could appear to do nothing after rounding, or advertise an effect past its cap. Previews now show effective changes and special behaviours. Offers respect the hero, oaths and available slots. Copper swaps retain earned evolution credit. |
| Loot | Fixed cases where a choice, an action or a later find could be out of reach on a small screen. Valuable sales get an extra check. The exit text and help explain what gets kept. Gear remains with its wearer. The Inventory and the Armory serve different purposes. |
| Camp | Empty stretches of wall stay solid. Only earned gates have signs, a gap and a road. The south fence never opens. A gate remembers where to put you on return. A hero who can’t enter the Dungeon gets the reason and a way to change heroes. |
| Travel | Walk, tap the sign or press **5**. With multiple gates you can choose a road. Press **5** during the approach to skip the walk. Back cancels without changing the last mode. |
| Growth | Both the Trade counter and Upgrades offer permanent Armory ranks at the same prices. Results, challenge setup and the Armory explain helpful purchases. A stall label names the stall even when the merchant is hidden behind the hero. |
| Sound | The title, fire, five lands, three dungeon floors, three boss cues and two endings each have a new recording. The music returns to the interrupted field track after a boss. Older default settings move once. Custom choices, mute and volume are retained. The Music screen can recall either previous score. |
| Saves | Windows keeps a separate local profile, a previous save and manual transfer through Options. Closing mid-run has a warning. A browser or app exit still ends the run. Use Pause → Quit Run and finish the reward screens to bank it. |

The [earlier visual review](2026-12-16-watchfire.md) covers the V2 hero sheets, walking animation, campfire layout, camera and hover help. Its four-exit design and default score have since changed. The field now uses local scenery in place of repeated compass patterns. V1 stays in source.

![The full camp with all 23 heroes and three roads](../public/guide/village.png)

## Progression and difficulty

I kept the existing save milestones. Fresh saves get **Survival** to the east. A Survival win adds **Dungeon Run** to the north. Clear the Dungeon as Knight, Ranger, Sorcerer, Shadow and Necromancer in order to add **Unlimited Survival** to the west. Existing records keep their Ranked identity and Elite rules. This preserves old best times. The three-hero demo keeps the east gate only.

- A scripted profile banked runs and bought upgrades over 35 attempts. It won the Sunscorch on attempt 2, completed the five required Dungeon clears on attempts 3, 4, 5, 9 and 11, and eventually won the Frostfell, Bloomvale, Darkwood and Abyss. The sequence exercised unlocks and rewards. It used different steering for the Dungeon and the surface.
- One 90-second opening on Normal for each hero in both the Sunscorch and Dungeon produced 46 runs at seed 33. All reached level 3 or higher and killed at least 32 enemies. The Dungeon Knight, Ranger and Marksman died before 90 seconds. A less capable controller repeatedly lost with the Ranger. Watch new players aim before drawing a conclusion about damage.
- The upgrade audit exercised 20,489 choices across heroes and builds, including the Iron oath. No blank descriptions, invalid values or flat numeric pairs remained in that sample. 253 entries used an effect description without a single stat comparison.

**Unlimited Survival** was the harshest jump. In a separate scripted comparison, the five original heroes played the same three seeds without equipped gear, for 15 starts per setup. Short tests were stopped after 90 or 180 seconds. The medians below include survivors at their time limit.

| Armory at entry | Median seconds observed | Died before one minute |
| --- | ---: | ---: |
| At unlock | 16.9 | 14 / 15 |
| Add one Echo rank | 25.5 | 12 / 15 |
| Add a Second Wind revive | 26.2 | 14 / 15 |
| Add both | 54.7 | 10 / 15 |
| Fully upgraded | 147.7 | 1 / 15 |

The game now recommends a revive and stronger opening attacks before that gate. The small sample supports pointing out these purchases. It cannot establish an ideal difficulty curve or predict how often people will return.

## Verification

- **2,485 automated tests passed** in the local release run, including old profile data, shop prices, movement against the fence, arrival and cancellation, all 23 silhouettes, gear, input layouts and music. The [village test](../tools/village-flow-check.mjs) drives the full and demo builds with mouse, keys and emulated touch at desktop and both phone orientations. A simulated standard controller drove all three roads, backed out of the gate list, reopened it and paused a moving character on disconnect. The [flow test](../tools/flow-check.mjs) exercises shopping, leaving a run, banking, selling, buying permanent ranks, reload and a refund.
- A [real-time Darkwood night](../tools/night-check.mjs) in Chrome used a disposable, upgraded Knight on Normal, seed 3111. The Knight reached 900 seconds at level 130 with 37,032 kills on the clock. The final tally after the dawn sequence was 37,072. Banked rewards survived reload. The music followed Run with the Stag → Red Flag → field → Iron Wings → field → Skybreaker → field → victory. The longest measured audio gap was 0.32 seconds.
- Frame intervals in that run were 17.4 ms at the median, 27.3 ms at the 95th percentile and 33.9 ms at the 99th. The worst was 353.3 ms at the first frame. Three separate 30-second opening checks in the Darkwood and Sunscorch showed 248 to 299 ms on the first frame and no further pauses over 90 ms. Some crowded intervals reached around 41 ms at the 95th percentile. Other checks were running on the PC. A sustained 60 fps claim would be premature.
- A pre-release browser profile hit the load error on its first visit during deployment. A reload restored play and migrated the old Watchfire choices. The first request did not identify a single cause. The new [loading test](../tools/boot-flow-check.mjs) reproduces a dropped dependency, a persistent outage and a cached incompatible module. The loader retries once, rechecks scripts on a module mismatch and offers **Try Again** when it needs player action. It leaves save errors and games in progress alone.
- Chrome, Edge, Firefox and WebKit exercised playback, previews, the album and the field guide. The 46-second video is opt-in. The guide works without downloading the film and has an expandable description. The two HTML builds and the shared-music site build were checked against the source. The offline checks extract the full and demo Windows ZIPs and use disposable profiles. Both editions matched their corresponding HTML build across all 640 game files.
- The 15 original instrumentals run for 34:38 in total. Eleven fight cues range from 140 to 180 BPM. Decoded battle mixes measured approximately −16.2 to −15.7 LUFS, with peaks below −2 dBTP. I checked rendered excerpts as well as loudness, transitions and playback. The music-only trailer master measured −14.5 LUFS and −2 dBTP. See [credits](../public/audio/music/second-wind/CREDITS.md) and [arrangements](../tools/music/second-wind/README.md).

## Before charging players

The automated runs demonstrate that the routes work. Human players should try a first purchase, their first evolution, a Dungeon loss and the switch to Elite without coaching. Watch what they do after the defeat screen. Check controller comfort on actual hardware, busy fights on a slower phone, and audio balance on speakers and headphones. The [release checklist](../release/README.md) covers signing, licences, store fields and a clean-machine download test. No paid listing, price, sales claims or rating are implied.
