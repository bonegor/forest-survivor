# Forest Survivor · itch.io launch review

22 December 2026 · [Play](https://gamevibe.si/) · [Field guide](https://gamevibe.si/guide/) · [Release instructions](../release/README.md) · [Store copy](../release/store-copy.md)

**Ready for a private itch.io preview.** The full game and demo have passed local launch checks on Windows and in an embedded browser. The original 23 heroes are back. A blank save reached all five lands and all three gates. [Open the publisher kit](../release/README.md#open-the-publisher-kit) for the upload files, cover, trailer and listing copy.

**What to watch in the first player sessions**

- Can someone recruit the Ranger without coaching, then turn toward enemies just before her arrows release?
- After a loss, can they find the recommended upgrade, afford it and tell what changed? Do they notice empty equipment slots before Elite?
- On a real phone, can they follow boss attacks, select loot and export a save inside the store frame?

[Player experience](#player-experience) · [Hero art](#original-heroes) · [Early balance](#the-first-five-minutes) · [Campaign and economy](#the-path-from-a-blank-save) · [Endgame](#endgame-difficulty) · [Platform checks](#store-and-platform-checks) · [Before selling](#publisher-handoff)

## Player experience

You start as the Knight in the Sunscorch. A clear goal matters more here than a long list of unlocks. A short attempt now tells the player how long to survive in a single run to recruit the Ranger. Zero gold and a level-one exit no longer look like a windfall or a personal record. The Armory suggestion states how much more gold it costs and opens the recommended rank. The title’s demo camp shows the three playable heroes.

A quick trip to the chest by the camp changes the first lesson. The Knight’s first swing aims left or right. His second cuts behind him. The banner used to keep describing the forward cut alone after the chest raised his Longsword. [The new test](../test/telling.test.js) covers getting the backswing before the banner appears and while it is on screen. The changed text gets its full reading time. I collected the chest at both points in Chromium, Firefox and WebKit. In one demo run the chest granted five ranks at once. The hint correctly followed the two swings at rank 6. [See the prompt on a 390-pixel screen](media/2026-12-22-backswing.png).

The Ranger needs a deliberate turn before releasing an arrow. A point-blank test against a small Slimelet exposed a separate collision error. The arrow began checking for hits ahead of a target that was already touching the player. The first movement now checks the swept shaft from the tail. Subsequent movement retains the existing speed, range, damage and aim. The hero description, field guide and early loss tip explain when to face the pack.

**Will a first-time Ranger notice the gold timing line while dodging?** In a targeted set of 24 Elite dungeon openings, a retreating controller died before one minute 21 times. Turning toward a nearby target in the last tenth of a second before each volley reduced that to 11. With an extra rank each of Second Wind and Echo the same comparison went from 16 to 2. That sensitivity is a reason to watch people play before adjusting the damage.

### Learning a build

The hero screen repeated parts of the weapon description. Some descriptions pushed the perk and ultimate far below the fold. Each single-weapon hero now gets one short play tip alongside the aiming and evolution lines. The two dual starters use that space for their second recipe. Their cards, pause panel and Codex name the ingredients even before the first evolution. The result remains hidden until discovered.

The Merchant’s page in the field guide used to direct a player to evolve the Knight’s Longsword and spend Armory gold for Phoenix Heart. That advice was wrong for this hero. Evolving the Whip in the current run is enough. The guide and in-game prompts now use the same condition. When a revive consumes Phoenix Heart the level card and build plan count down the five-level wait for it to return. The [build tests](../test/build-guide.test.js) check both states of the Armory purchase.

### Collecting and keeping loot

A player could tap the 15-pixel-high Sell button beside the action they wanted. On five touch layouts the review buttons now measure 38 to 41 CSS pixels in height. Common items still allow a quick sale. Valuable finds require confirmation. The last page keeps the controls in place, and returning from comparison after rotating the phone puts the same item in focus. **Back to Title** keeps unresolved loot in **Collected Gear**. The items stay there until resolved.

### Using a phone

The hero selection buttons measured 15 to 23 CSS pixels high. On the same five phone layouts they now measure 40 to 44. Attack rate, critical chance and health per second keep their values and units together when they wrap. The Armory uses spare height on a sideways screen for the rank list, purchase and refund controls. Dragging a row and letting go over Buy spends nothing.

The challenge picker keeps Begin in place while changing difficulty. A sweep of 16,416 gate and challenge layouts varied screen size, pixel density, orientation, browser bars and simulated safe insets. It caught the outer maps, Back and some difficulty buttons encroaching on the screen cutout or home bar. The repeat found no overlapping or out-of-bounds hit areas. The focused [layout tests](../test/trial-maps.test.js) include small examples from that sweep.

I also played through the title, Armory, hero selection, equipment, Journey, village, east gate, difficulty picker and run start with touch events in Chromium. This covered 320 × 568, 360 × 740, 390 × 844, 568 × 320 and 844 × 390, with simulated screen insets. One Velocity rank cost 60 of 113 gold. The Ranger’s arrow speed went from 110% to 116.6% in the live run, and the rank and 53 remaining gold survived a reload.

I tested the Low Effects preset on six desktop and touch layouts. The softer flashes, disabled shake, hidden damage numbers and disabled weather survived a reload. Restoring Standard Effects kept the separate music, sound, frame rate and menu tip settings. In the Sunscorch and Frostfell I also checked footsteps, weather at full strength and switching it off mid-storm.

## Original heroes

![The V1 roster at native resolution, starting with the plumed Knight, Ranger and Sorcerer](../public/guide/heroes.png)

The reference is the original roster at [da770746](https://github.com/bonegor/forest-survivor/commit/da770746c22691d558d765bf79865be511dabcef). The game, camp, portraits, falls and Wild Mushroom use the original drawings. A mushroom grants double damage and 30% more speed for 20 seconds. Its spores remain. Old sprite query parameters no longer select alternate art. Earlier experiments remain available in source for comparison and stay out of the four release packages.

- [The roster test](../test/original-roster.test.js) compares all 23 heroes to the reference, including out-of-order frame requests. All 7,192 source frames match. I also verified the rendered sprite buffers in each extracted browser ZIP, including the Footman correction, at the normal address and with each of the two old URL switches. The demo limits play to three heroes.
- The [framing corrections](../public/js/art/hero-framing.js) keep the face inside a stable native-resolution crop, align the Footman’s displaced thrust with his planted stance and keep the Sentinel’s charge light attached to the shield. The Footman has 8 standing and 128 moving strike frames with corrected placement. His boots keep their existing stride. No source sheet was repainted.
- Reading individual frames as needed reduced the size of retained array buffers for a full roster of idle sprites and selection poses from about 114 MB to 11 MB in a Node fixture after garbage collection. This measures buffers in the fixture, excluding browser, GPU and audio memory.
- A separate Chrome session cycled through the whole roster twice. Each of the 46 short starts went through pause, quit, settlement and the village. After forced garbage collection no previous game or screen remained reachable through the test's weak references. The JavaScript heap settled at about 66 MiB in the second pass. Reloading preserved all 46 results in the run count.
- The store stills, guide and 46-second trailer were captured again in the game. The trailer includes English captions and uses the existing *Sky Hunt* cut.

## The first five minutes

I started the Knight from a blank profile in the Sunscorch on Normal, with the opening blessing, no equipped gear and no extra slots. I repeated seeds 90361–90384 at 60 Hz with six control and card strategies from the [headless runner](../tools/headless.mjs). Each test stopped on defeat or at 5:30. For runs still in progress at the cutoff, the gold column is the payout for ending there. The first three strategies deliberately ignore aiming and gem placement.

| Movement and card picks | First choice | Survival time | Gold | Reached 5:00 |
| --- | ---: | ---: | ---: | ---: |
| Stationary, first card | 10.5 s | 100 s | 138 | 0 / 24 |
| Random direction, first card | 14.0 s | 119 s | 173 | 0 / 24 |
| Circle, first card | 20.4 s | 103 s | 140 | 0 / 24 |
| Collect gems, first card | 22.7 s | 163 s | 313 | 1 / 24 |
| Collect gems, build policy | 22.7 s | 162 s | 328 | 0 / 24 |
| Tactician, tactical picks | 13.4 s | ≥ 330 s | 761 | 14 / 24 |

Times and payouts are medians. All 144 openings reached a choice, lasted a minute and earned enough for Might I by the cutoff. The one-time grant on opening the first exclusion slot helps here. Collecting gems mattered more than a clever draft in these short runs. Only the last strategy deliberately faces the sword at release while navigating around visible hazards. The five-minute recruitment target gives a player a reason to spend gold and return.

I also played a fresh browser ZIP with keyboard and mouse events on a blank save. I nudged the Knight toward the first chest and took the left card at each level. The first card appeared at 10 seconds. At 2:26, the Knight fell at level 11 with 427 kills. The results credited 284 gold, including the 75-gold grant. Upgrades opened directly on Armor I. I bought it for 125 and reloaded. The save showed one Armor rank, 159 gold and one completed run.

| First fall in the browser release | Upgrades opened from those results |
| --- | --- |
| ![The Knight receives 284 gold and a recommendation to buy Armor I](media/2026-12-22-fall.png) | ![The Armory shows a price of 125 and predicts Armor rising from 1 to 2](media/2026-12-22-armor.png) |

## Opening difficulty

Unlimited Survival and the first Elite dungeon floor could call in 30 seconds of enemies immediately. Players often died before they could make a build. On those two openings the steady stream starts at one eighth of its usual rate and reaches full strength at two minutes. Early steady kills pay up to three times the usual XP, tapering to normal. Timed packs, bosses, later dungeon floors and Nightmare keep their previous rules. No save, score or personal record was reset.

The table counts **deaths before 60 seconds**. Both samples use matching heroes, seeds and controller strategies. The baseline predates the opening change and arrow fix. These repeatable 60 Hz simulations measure the controllers’ responses to the changes. Actual players may fare differently. The Elite dungeon tests stop at 95 seconds.

| Opening | Earlier build | Launch build |
| --- | ---: | ---: |
| Unlimited Survival, midgame Armory | 27 / 30 | 2 / 30 |
| Elite dungeon, midgame Armory | 114 / 120 | 55 / 120 |
| Elite dungeon, midgame plus one Second Wind and one Echo rank | 66 / 120 | 19 / 120 |
| Elite dungeon, all Armory ranks | 17 / 120 | 4 / 120 |

The dungeon sample used the five founding heroes on 24 consecutive seeds starting at 9191. The matched Unlimited sample used seeds 1115, 2601 and 6621, both movement strategies and the five founders. A follow-up across all 23 heroes on three different seeds had 12 early deaths in 138 starts. The [playtest script](../tools/launch-playtest.mjs) records the exact profiles, caps and seeds. These stress profiles have the shared card pool unlocked, with no worn equipment.

## Reading the fight and finding the exit

I replayed a sequence of eight Bloomvale attempts from the same ongoing save. In the first two minutes of those Bone King fights his ring dealt 842 damage, the five-bone fan 277 and the sword itself 230. The red shapes showed the melee and blast area. Neither showed which way bones would fly out of it. Worse, the boss’s speech and health bar could completely hide the Knight when the boss approached from below.

- The bar and its speech now move together to keep the hero visible. I checked this at 960 × 540 and 640 × 360, in portrait and landscape, including a scene with 50 nearby enemies.
- Gold arrowheads show the directions of the five-bone fan and the 11 or 15 shots around a blast. The [tests](../test/boneking-sweep.test.js) check the visible origin and direction against every shot. The Bone King chooses the angle and shot count when he starts the cast. This keeps the pattern stable even if he changes phase during the warning. It also changes the order of random draws on affected seeds. Speed, damage and wind-up time are unchanged.

A test controller stalled on the second dungeon floor because it ignored open stairs. Replaying the same save with stair navigation cleared the dungeon. A separate browser reproduction found the human problem. An exit eight tiles away behind a wall took a 21-step walk. The map showed a green square in darkness and the arrow pointed at a wall. A green trail now follows the corridors on the floor and map. When stairs open directly beneath a hero, the prompt explains how to step off and back on. It still waits for the player.

I used fixed positions in the browser for these two comparisons. This makes the obstruction and the route easy to check on the same terrain.

| Earlier in the review | After the fix |
| --- | --- |
| ![The boss bar and speech hide the Knight during a sweep](media/2026-12-22-boss-before.png) | ![The Knight and all five incoming directions are visible below the bar](media/2026-12-22-boss.png) |
| ![A green marker for the stairs appears disconnected from the explored corridor](media/2026-12-22-exit-before.png) | ![Green lights lead around the wall from the blue player marker to the stairs](media/2026-12-22-exit.png) |

## The path from a blank save

[Launch route](../tools/launch-route.mjs) starts with the Knight, uses the survival shopping order, and saves, decodes and reloads after each run. The controller buys upgrades from earned gold. It uses no pre-equipped gear or preset ranks. A wall-aware movement routine takes over when stairs open.

| Milestone on seed 718 | Run |
| --- | ---: |
| Recruit the Ranger | 2 |
| Clear the Sunscorch and open the north gate | 3 |
| Clear the second and third lands | 5, 8 |
| Clear the fourth and fifth lands | 9, 15 |
| Finish three dungeon floors with the Knight, Ranger, Sorcerer, Shadow and Necromancer | 17, 20, 21, 22, 24 |
| Open the west gate | 24 |
| Start Unlimited Survival on Elite | 25 |

The 20 Armory upgrades have 98 ranks worth 66,530 gold in total. I added up every rank from its price and compared the total with the gold paid out, less the wallet balance. All 25 entries matched. The route also checks the refund value on a copy of the reloaded profile after each shopping trip.

| Point reached | Gold earned so far | Gold in ranks | Gold left | Ranks |
| --- | ---: | ---: | ---: | ---: |
| First loss | 468 | 450 | 18 | 5 |
| First win | 5,541 | 5,180 | 361 | 18 |
| Third land cleared | 14,510 | 13,960 | 550 | 30 |
| All five lands cleared | 22,480 | 22,130 | 350 | 38 |
| West gate opens | 45,997 | 45,990 | 7 | 77 |

On this route there were still 21 ranks left in the Armory when the final gate opened. Even clearing all five lands only used one third of the upgrade budget. I left prices unchanged.

The first Unlimited run lasted 113 seconds. This profile had invested in armor and recovery and had no Second Wind or Echo. All 25 runs paid and survived a save round-trip. The controller ended with 21 heroes. A repeat produced the same outcomes, purchases, unlocks and final profile. A separate continuation with the Knight on seed 743 recruited the Sentinel on the next night. The [roster check](../tools/launch-roster.mjs) continues that same save through the final recruit.

<details>
<summary>Hidden recruit test (spoilers)</summary>

After the Sentinel joined I bought Echo and Second Wind. On a selected Darkwood seed, 933, the first crypt contained Ea-nāṣir. The Druid took all six curses, defeated the merchant and evolved all six discs using the Phoenix Heart. An ogre ended the run at 13:53. On a second copy of the same starting save I used the Armory refund, traded three Greed ranks for a second revive and tried the same inputs. That clear unlocked the merchant. The reloaded file had all 23 heroes and all six copper evolutions in the Codex. The save contained 27 finished runs. I also verified the unlock on a different map, the Sunscorch, using the east cave on seed 868. Both tests used selected encounters. Players cannot count on finding the merchant in 27 runs.

I loaded the earned roster in the browser release on four phone layouts. I dragged through the list with simulated touch, checked that releasing a swipe did not pick a hero, selected the Merchant and entered camp. The new run started with the Whip and Medium Quality Copper. After reloading, the profile still had the correct 3,419 gold and 27 runs.

</details>

In a separate first-win check on Normal, 12 full-game paths each started with the Knight. Each switched to the preferred hero as soon as possible. They all cleared the Sunscorch within six attempts. In the demo 11 of 12 paths cleared it within four attempts. One Ranger path never cleared it in eight. These are four seed sequences with three hero preferences. Several paths share their opening attempts. These numbers cannot predict a player win rate.

### Recruiting the Berserker

The Berserker leaps into contact. At 40 base HP, Ylva was often dead before she could benefit from Bloodrage. I used the exact profile from run eight, the first opportunity to pick her on this route. On 24 identical Normal Sunscorch seeds the Knight won 23 times, the Ranger 20 and Ylva five. The other two heroes reached 5:40 on every seed. Ylva died earlier seven times.

I tested four base health values with the same controller, first on seeds 9191–9214 and then on 36531–36554. The last column is a separate stress test with zero Armory ranks, all cards available and six slots of each kind. It covers the first 24 seeds only.

| Base HP | Recruitment wins, set A | Recruitment wins, set B | Recruitment deaths before 5:40 | Wins without Armory |
| ---: | ---: | ---: | ---: | ---: |
| 40 | 5 / 24 | 3 / 24 | 13 / 48 | 0 / 24 |
| 55 | 8 / 24 | 9 / 24 | 1 / 48 | 1 / 24 |
| **65** | **9 / 24** | **10 / 24** | **0 / 48** | **7 / 24** |
| 70 | 10 / 24 | 15 / 24 | 0 / 48 | 12 / 24 |

I chose **65 HP**. It gave her enough time to build while preserving a riskier start than the Knight. At 55 HP she was still the weakest hero without upgrades on the first seed set. At 70 she won half of those runs. A health change can change the order of later rolls, so small differences between these samples should carry little weight. The leap, landing grace, movement, damage and Bloodrage percentages are unchanged.

### Roster stress test

I also compared every hero on the same 24 Sunscorch seeds at 60 Hz with the Tactician controller and tactical card picks. For this test both profiles have six weapon slots, six relic slots, their ultimate and the shared card pool. Both start with empty equipment slots. A new player starts with fewer slots and a narrower pool. The campaign above is the relevant check for that first experience.

The first four columns count deaths in each time range with zero Armory ranks. Together with wins they account for all 24 starts per hero. The last two columns repeat the test with every rank bought.

| Hero | < 75 s | 75–199 s | 200–339 s | ≥ 340 s | Wins | Full, < 340 s | Full, wins |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Knight | 0 | 6 | 8 | 7 | 3 | 0 | 24 |
| Ranger | 0 | 4 | 1 | 1 | 18 | 0 | 24 |
| Sorcerer | 0 | 6 | 6 | 6 | 6 | 0 | 24 |
| Shadow | 0 | 3 | 4 | 9 | 8 | 0 | 24 |
| Necromancer | 0 | 0 | 4 | 14 | 6 | 0 | 24 |
| Paladin | 0 | 1 | 6 | 6 | 11 | 0 | 24 |
| Druid | 0 | 2 | 7 | 4 | 11 | 0 | 24 |
| Berserker | 0 | 3 | 3 | 11 | 7 | 0 | 24 |
| Witch Hunter | 0 | 0 | 1 | 5 | 18 | 0 | 24 |
| Footman | 0 | 3 | 2 | 6 | 13 | 0 | 24 |
| Marksman | 0 | 4 | 4 | 8 | 8 | 0 | 24 |
| Templar | 0 | 0 | 7 | 11 | 6 | 0 | 24 |
| Trailblazer | 0 | 0 | 3 | 14 | 7 | 0 | 24 |
| Thornkeeper | 0 | 0 | 2 | 11 | 11 | 0 | 24 |
| Wraith | 0 | 4 | 5 | 10 | 5 | 0 | 24 |
| Gravebinder | 0 | 4 | 4 | 7 | 9 | 0 | 24 |
| Arcanist | 0 | 0 | 0 | 13 | 11 | 0 | 23 |
| Praetorian | 0 | 3 | 2 | 12 | 7 | 0 | 24 |
| Seraph | 0 | 0 | 2 | 8 | 14 | 0 | 24 |
| Boltguard | 0 | 0 | 1 | 15 | 8 | 0 | 24 |
| Swordbearer | 0 | 0 | 4 | 15 | 5 | 0 | 24 |
| Sentinel | 0 | 8 | 3 | 2 | 11 | 0 | 24 |
| Copper Merchant | 0 | 3 | 9 | 5 | 7 | 0 | 24 |
| **All 552** | 0 | 54 | 88 | 200 | 210 | 0 | 551 |

No hero died in the first 75 seconds without upgrades. Of the 342 losses, 200 came after 5:40. The Knight won three times. The Ranger and Witch Hunter each won 18. Once the Knight had the actual purchases and unlocks from run eight, he won 23 times. That reversal is why I kept his stats. The full Armory turned the same beginner land into a reliable win for every hero. The sole loss came on seed 9203 after 735.7 seconds. The Arcanist had one evolution and fell to a Sand Golem after two bosses. I repeated that seed on the final code. The run again ended at level 86 with 12,362 kills and two bosses down. The last blows came from Sand Golems, Anubite Guards and a Cultist’s bolt. I saw no evidence of a progression lock.

To repeat this comparison, run the command below twice, changing `--armory=none` to `--armory=max` for the second batch. Each batch runs 552 nights. Allow several hours.

```sh
node tools/bots.mjs --mode=s15 --map=desert --diff=normal --bot=tactician --pick=tactical --hero=all --armory=none --max=1250 --hz=60 --seed=9191 --runs=24 --jobs=4 --priority=low
```

### Endgame difficulty

I tested full nights with the Knight, Ranger and Arcanist. Each started with the full Armory and empty equipment slots. I reused the 24 seeds per hero, 9191–9214, at each step. All three heroes cleared the first land on most attempts at every difficulty. On Elite the Arcanist fell seven times, five to a Cultist’s bolt.

| Land and difficulty | Knight wins | Ranger wins | Arcanist wins | Total |
| --- | ---: | ---: | ---: | ---: |
| Sunscorch · Normal | 24 | 24 | 23 | 71 / 72 |
| Sunscorch · Veteran | 24 | 23 | 23 | 70 / 72 |
| Sunscorch · Elite | 24 | 21 | 17 | 62 / 72 |
| The Abyss · Elite | 5 | 2 | 0 | 7 / 72 |

On the last land, 52 of 72 attempts ended before the first boss arrived at 4:30. The same happened only twice in the Sunscorch on Elite. Ten Ranger attempts ended before 1:15. This is the end of the map ladder on the hardest base difficulty, without the optional Nightmare modifier.

To measure the value of gear I repeated the Elite Abyss seeds on two identical test profiles for each hero. Both had 24 prior runs, a 15-minute best, all 98 ranks and 3,440 gold. One kept the gold. The other bought everything the hero could wear from the current shelf at Trade, with no gambling. Seven enchanted pieces and one pair of common Wool Gloves filled all eight slots. The Knight took the Longsword. Both ranged heroes took the War Bow. After saving and reloading, the Knight went from 145 HP and 7 armor to 163 HP and 14 armor. The Ranger and Arcanist each went from 6 to 13 armor. To repeat the comparison, run `node tools/launch-playtest.mjs outfit 4`.

| Elite Abyss | Empty slots | Village set | Deaths before 4:30, empty → equipped |
| --- | ---: | ---: | ---: |
| Knight | 5 wins | 13 wins | 14 → 0 |
| Ranger | 2 wins | 19 wins | 19 → 0 |
| Arcanist | 0 wins | 12 wins | 19 → 1 |
| **Total** | **7 / 72 wins** | **44 / 72 wins** | **52 → 1** |

All 72 empty-slot replays matched the earlier outcomes, times, kills and levels. With gear, 40 losses became wins and three wins became losses. The same seeds can lead to different builds once combat changes. There were still 28 defeats with equipment, 21 after the final boss’s scheduled arrival at 13:00. I kept the challenge intact. This is one shelf and three heroes controlled by a bot. The result is a good reason to teach equipment before the last land. It does not predict a human win rate.

The upgrade advice used to say the Armory was complete when Phoenix Heart was still locked. The debrief now explains how to unlock it. If the player owns every rank, the next tip looks for a wearable item for an empty slot in the shared Inventory, then checks the current Trade shelf. It skips weapons for a different class and sold stock. Elite and Unlimited Survival also check equipment once their recommended starting ranks are full. I saw the offer change from gloves to a shield when the shop rotated on the next visit, with both pieces priced at 80 gold. [Regression tests](../test/camp-upgrades.test.js) cover the unlock, prices, buying and gear suggestions.

## Store and platform checks

Both HTML archives meet [itch.io’s published limits](https://itch.io/docs/creators/html5). The full edition contains 611 files and occupies 484,824,077 bytes extracted. The demo contains 510 files and occupies 156,151,419 bytes. Both have a root index, relative asset paths and a self-contained score. The largest files are about 29 MB and 15 MB respectively. The trailer and press material are separate.

A clean checkout of the staged build inputs exposed an older Windows line-ending difference in two licences, two source lists and the icon. I matched the local copies to the repository’s LF text. With Node 24.19.0 and the pinned dependencies, both browser ZIPs then reproduced byte for byte from the clean inputs. I repeated that comparison after changing the Knight’s tutorial and the Armory advice. Both clean archives still matched the local releases. A comparison against the previous test builds also found identical art, audio and other non-code assets.

On six fresh Chrome contexts per build, the packaged full game made **18 requests** through the title screen, down from 366 when serving the same release as separate modules. Median time to title fell from 3.40 s to 0.67 s. The demo took 0.72 s. Each packaged game transferred about 3.70 MB through the title, excluding headers. This was an alternating local test with one warm-up per edition, gzip for text, a 960 × 540 frame, HTTP/1.1 and a 30 ms delay on every response. An actual store or mobile connection can behave differently.

When rendering falls behind, the game can reuse the existing field canvas at the native art resolution. It keeps the same camera bounds and draws the interface separately. On a slow accelerated path it can also try Canvas 2D and keep it only if the measured cost drops. On this machine a 960 × 540 headless Firefox test went from about 70 to 17 ms per frame. Chrome kept its accelerated path. The Windows WebKit test was still slow at 1440 × 810 and on a simulated phone at triple density. The latter missed a 21.5-second test timeout at 4.27 seconds of gameplay. I allowed more time for the test and confirmed that the second slash and its hint both worked. These are local software and hardware combinations. Test actual target phones separately.

I ran [the Chrome frame tests](../tools/perf-browser.mjs) in alternating blocks of 44 frames at 1920 × 1080. I used the same seed, simulated at 60 Hz and checked positions, kills and enemy counts between blocks. The game used the AMD Radeon integrated GPU. I dropped the warm-up block and four frames per switch. Each side contributed 560 frames per scene. I repeated the comparison after closing the other test workloads.

| Median frame interval | Previous version | V1 release | Previous version, repeat | V1 release, repeat |
| --- | ---: | ---: | ---: | ---: |
| Normal, approaching the first boss | 14.6 ms | 14.4 ms | 10.1 ms | 9.9 ms |
| Normal, six weapons at 12:22 | 26.5 ms | 26.5 ms | 17.4 ms | 17.3 ms |
| Elite Nightmare, forced crowd near the limit | 45.9 ms | 46.4 ms | 27.6 ms | 28.7 ms |

In the last scene the character could not die and the enemy count reached about 2,500. An ordinary run may never reach that density. The game slowed appreciably in both builds. A first comparison in separate sessions appeared worse on the new build while CPU load approached 100%. Reversing the order of the final crowd test gave 27.1 ms for the release and 27.5 ms for the earlier build. The small difference changed direction. The timings include the automated controller. Avoid promising a fixed frame rate.

I opened the extracted games in sandboxed cross-origin frames under a nested path. The [browser checks](../tools/itch-flow-check.mjs) covered 12 combinations of edition, browser, viewport, pixel density and storage across Chromium, Firefox and WebKit. Each started a fight, lost focus, paused, left the run, reloaded and exported. The blocked-storage cases also tested a file restore. Firefox headless required attaching the file to the input programmatically because its native dialog cancelled immediately. All tests used disposable profiles. I repeated the full Chromium journey at five other display sizes. The tested viewports were 1366 × 688 at 1.25× density, 1280 × 800, 2560 × 1080, 1920 × 1080 at 2× and 720 × 900 at 1.5×. The tests completed a fight exit, reload and file export on each.

In the same frame I opened Weapon Sounds twice and returned to the same Options screen. Chrome and Firefox received two different choices. WebKit on this PC offered a single take and played its preview. Desktop fullscreen worked in all three engines. When phone-sized WebKit declined fullscreen, the game explained the host controls and let me continue.

A gamepad in an unfocused embed could unpause a run. Background input is now ignored. Buttons held through focus changes need to be released, including when a hidden tab skipped frames. A two-controller browser test covers stick movement, an outside click, held confirm, disconnect, handoff, quit cancellation and a single final payout. This uses the standard browser interface with simulated devices.

When browser storage is blocked, the title and results advertise a session-only save. A player can download that run straight from the results and restore it from Options. Demo files are named separately. Importing a save replaces the current adventure. Keep an export first.

I also loaded an existing 26-run save from [the previous release](https://github.com/bonegor/forest-survivor/commit/29cb6b984a906e07bb08bdf506338dfc35abde0b) in all three browser engines. Its 21 heroes, worn gear, Armory ranks and gold survived. The two unresolved finds appeared on launch, survived deferral and entered the stash exactly once. Automatic demo storage stayed separate. A stale tab now checks the saved version just before writing, erasing or importing. In tests all three operations protected a newer file even before the other tab's storage event arrived.

I checked the risk of carrying progress back into the smaller demo. Re-exporting the older full save from the demo made a three-hero copy. The demo now explains the restriction before import, including for files with no edition label. Loading that copy in the full game warns about the 18 missing heroes. Back is selected by default. I tested both confirmations with mouse and touch at five sizes. A win with any of the three demo heroes carries the victory, gold, ultimate, Frostfell access and Dungeon Run into the full game.

### Release verification

- The local Node suite passed all **2,622 tests** with zero skips. I also ran the browser checks for a missing module, retry after a stale module, movement, village shops, gates, Armory, loot and the field sound library. The demo offered the east gate alone. The earned full save offered all three.
- Both Windows x64 downloads passed checksum verification, extraction and launch. Each played the score, loaded recorded attacks and impacts, returned from the sound library, cancelled a close, finished a run, relaunched and loaded a portable file. The full game imported a save from a storage-blocked phone demo without modifying the original file.
- The [itch.io command-line validator](https://itch.io/docs/itch/integrating/manifest/validating-your-manifest.html) identified the intended executable or root HTML in all four staged directories. I compared the shared assets in the Windows archives with the extracted browser files. Each edition matched, including all 293 field recording files and 82 files under Fang & Feather.
- I rendered 18 attacks through the mixer from each browser ZIP, including nine sword impacts on different surfaces. The quietest of those impacts measured 2.62 dB above the louder of two misses. The [contact check](../tools/impact-check.mjs) also verified critical hits, arrow travel time and the sound layers for each target. Both builds used the intended recordings.
- The music checks covered all 15 loop boundaries, previews, boss transitions, floor changes, pause, mute and both Ogg and MP3. In the demo a retained choice of a full-edition song resolved to the right local cue, including the combat layers in Chromium and Firefox. Windows WebKit played the stereo mix on its media-only path. Two early WebKit runs lost the page during a browser screenshot. Both a run capturing the canvas directly and a repeat of the unchanged browser test completed on all three screen sizes. The cause of the two failed captures remains unconfirmed.
- The [real-time check](../tools/night-check.mjs) played a full 15-minute fight in each browser ZIP at 1920 × 1080 in Chrome. Both used the Knight and a progressed test save with 155 gold. In Darkwood he defeated three bosses, reached level 115 and earned 4,067 gold. In the demo’s Sunscorch he defeated three bosses, reached level 112 and earned 3,439 gold. Both profiles advanced from 60 runs to 61. Reloading preserved the exact balances of 4,222 and 3,594 gold. I checked the return to the field music after *Bull Rush*, *Wingclap* and *Sky Hunt*, then the switch to victory at 15:00. The longest intervals of silence in the music were 0.35 s in the full edition and 0.32 s in the demo. Neither page reported an error.
- The 46-second master and the guide cut each decoded through frame 2,760 with matching audio duration. I checked the ten stills and captions against the final shots. The [offline launch kit](../release/README.md#open-the-publisher-kit) passed local link, video, caption, file path, clipboard and manual-copy checks at 1440, 390 and 320 pixels. The packer checked each ZIP against its own SHA-256 file. There are five entries in the combined checksum list.

## Publisher handoff

The local launch page at `dist/itch-launch/index.html` pairs each edition with its ZIP and listing copy. The press archive is for the publisher. Keep it separate from game downloads. The Windows builds are unsigned. The full browser game remains freely available, which the Windows description discloses.

The store page has not been published. Before accepting payment, check the page in itch.io’s private preview, test a download on a separate PC with a physical controller, review the [credits and licences](../release/README.md#rights-and-notices), and confirm the account, support contact, price and disclosure fields. Include a new player in the final check. Automated play can catch bad transitions and stranded builds, but it cannot measure enjoyment.
