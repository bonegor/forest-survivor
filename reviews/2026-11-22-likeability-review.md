# Likeability review, 22-23 November 2026

Seventeen lenses reviewed the game against the owner's standard: "a Vampire Survivors that feels like Diablo, extremely likeable, casino bling". They filed 216 findings: 184 to build, 29 for the owner to decide, 3 dropped. The game is not at the standard yet, but its skeleton is. The reward craft is already good: monsters shatter, chests tease, bosses fall in slow motion, the evolution has a ceremony, the results screen builds up in stages, and no fuzzed run crashed or softlocked. Five things hold it back. (1) The roster is split in two. The 10 originals reach about 4:45 on Veteran with half the Armory, while the 12 recruits fall at 0:19-2:04, because their signatures are capped, one-lane cuts that kill 2-5 foes a second against a horde that arrives at 6.4 a second. (2) The difficulty arc is inverted. The night is decided by 5:30: a third of runs die in the same 30 seconds (2:00-2:30), the first boss is the wall (boss blows keep Elite's fuse on Normal, where the hero walks 44% slower), and the final boss is the shortest fight. (3) The first hour is starved. From fresh saves, 235 Normal Knight runs produced 1 win, and the first fall banks about 19 gold against a cheapest rank of 50. (4) Big moments are not bigger than small ones. A fivefold chest looks like a single one, a taken level-up card pays off with one blip, a wound that takes 40% of health shows as faintly as a nibble, and the hero turns into a white silhouette under fire. (5) The game is not smooth. On the owner's PC, Elite Nightmare with 748 foes on screen runs at about 24 fps, and the 2,500 cap runs at 11 fps. A focus bug in the menus also silently changes the hero and the difficulty on the way back into a run. Almost every fix is presentation, a bug fix or a hero-side tune inside the owner's rules. The calls that touch his own numbers or past decisions are listed under "For the owner to decide".

That verdict was written before anything was built. Since then 177 findings were built, in 28 commits on the branch polish-2026-11-22 (cut from main at ef7ddb3; nothing pushed, main untouched): 216 files changed, about 16,000 lines added. The test suite grew from 1,305 tests to 1,650 and all of them pass. One finding was built, measured and taken out again (PF-6), one was done as a measurement (HB-13), four were dropped, and 33 wait for you. On Veteran with half the Armory the roster split is closed: every hero now sits within 0.76-1.23 of the median, against 0.30-1.63 when the tuning rounds began. On Elite with the full Armory it is much narrower, but five of the first heroes still lead, mostly through the Armory's Echo rank, which is your call. Nobody has heard any of the new sounds; they are listed for your ears under "For the owner to decide".

## What was built

One commit per package, in the order they landed. Each commit message says what changed and why, so `git log ef7ddb3..polish-2026-11-22` reads as a changelog. A file that two packages of a wave both edited (README.md above all) went whole with the first of them, so a commit's README hunk can describe a neighbour's change.

**Wave 1: measuring sticks, bugs and safe features** (suite 1,433 tests, green)

| Package | Findings built | Commit |
|---|---|---|
| The tactician bot sees cliffs, lava, the void and Bloater gas | HB-10, PD-3 | 94ce152 |
| The dps bench pinned to the anchors' day, a pressure table without invented swarms, real-frame timing in Chrome | HB-11, HB-12, PD-12, PF-11, WB-6 | fd332f7 |
| Run seams: fusions keep their evolutions, the merchant waits to be chosen, a boss's loot comes out as a fountain | BG-2, BG-3, BG-4, BG-5, BG-7, BG-8, BS-2, BS-8, BS-9, BW-2, BW-3, BW-5, BW-8, BW-10, BW-11, CF-10, DF-1, DF-8, HR-4, MO-8, MO-9 | 828852f |
| Run flow: the way back into a run keeps the hero and tier, the results pay out | CB-9, CB-11, FH-2, FH-5, FH-10, ME-2, MX-1, MX-2, MX-4, MX-7, MX-12 | 44747dc |
| Audio mix: a combat bus that dips, deaths through the limiter, every Epic heard, a hidden tab hushed | AU-1, AU-2, AU-8, AU-9, AU-10, AU-13, CF-6 | 8694805 |
| Boss fairness: warnings as long as the tier's pace needs, warned fans, a struck boss's art kept in sight, wind-up tells | AN-1, AN-5, AN-6, BS-1, BS-5, CF-13, FH-1, HR-7 | 0468408 |
| A held push to leave a crypt, the Dungeon seal shown, gear named in its rarity's colour, HUD collisions | BW-1, DF-2, HR-5, HR-6, HR-9, HR-10, MO-1, MO-3 | 7cac330 |
| Hero motion: he steps out his stop; Ea-nasir steps as often as the others | AN-11, AN-12 | 20e0f18 |
| The Ranger at 3:00 and five relics on the kill ladder (taken out again in 4153a75: yours to decide) | FH-13, ME-4 | ddb1803 |
| Crowd separation on typed arrays; each damage number on a canvas of its own | PF-3, PF-7 | e044759 |
| The Fae Thread while the Thorn Queen stands, crypt whiffs spared, varied blue gear names | BG-6, BW-6, DF-7 | 7773df2 |

**Wave 2: the feel of a run** (suite 1,550 tests, green)

| Package | Findings built | Commit |
|---|---|---|
| Threat feel: wounds by their weight, near death by the heart, bosses' turns and falls, a readable struck crowd, crypt fights, the Hex burst | AN-4, AU-5, AU-6, AU-11, AU-12, BS-4, CF-1, CF-2, CF-5, CF-9, CF-11, DF-6, FH-7, HR-1, HR-2, HR-3, HR-12, MO-4, MO-6, MO-14, PF-9, WB-7 | 2dc0b57 |
| The chest opens for real, draws show what they raised, the world under a screen is kept, a first-run strongbox, unlock bounties, free transfer | AN-3, AN-7, AN-8, AN-10, AU-3, CB-1, CB-2, CB-7, FH-4, ME-1, ME-8, PF-1 | 4d6f70a |
| Armory prices and a purchase beat, the Daily Night on the title, Records and Options keys | CB-8, FH-6, FH-9, ME-3, ME-7, ME-12, MX-3, MX-5, MX-9, MX-10, MX-11, MX-14 | 8efd94b |
| Trophy, altar and merchant screens open like a level-up and take number keys | CB-6, MX-13 | ce81805 |
| The pressure kinds' own sounds, a beat before Bloater gas bites, cheaper Gem Eaters, a crypt bow that lies as a bow | BW-4, DF-9, PD-10, PF-8 | 44b4a93 |
| The caravan's pay and a last stand with the Whirlwind at the road's end | FH-3, FH-8 | 1962e88 |
| The GPU's shaders built at boot, so the first level-up no longer freezes | PF-2 | a7c9514 |

**Wave 3: ceremony and gear** (suite 1,607 tests, green)

| Package | Findings built | Commit |
|---|---|---|
| Ceremony: a taken card flies to its cell, a fusion told as one, champions, hand blows and the dawn given weight, the first-night blessing, a first win on each map paid | AN-2, AU-4, AU-7, BG-1, BG-9, BS-3, BS-6, BS-7, BS-10, BS-11, CB-3, CB-4, CB-5, CB-10, CF-3, CF-4, CF-7, FH-11, HR-8, ME-6, WB-8 | e9b6249 |
| Gear: identified magic lands line by line, upgrade arrows, the slot row at camp, icon cells | CB-13, DF-3, DF-4, DF-5, MX-8 | 338b0fd |
| A Gem Eater swells as it eats and shows the gem it will give back (the horde atlas, PF-6, was measured and left out) | BW-7 | 35a1bb9 |

**Balance** (suite 1,649 tests after the three packages, 1,651 after the tuning rounds, green)

| Package | Findings built | Commit |
|---|---|---|
| The twelve recruit signatures: kills free of the cap, blades aimed at the nearest foe, more and lighter blows | HB-1, HB-2, HB-3, HB-5, HB-7, WB-1, WB-2 | e875cc2 |
| The bow, Smite, Raise Dead and Ea-nasir's Whip in the signature band, the Druid's health, Frost Nova and the Spores from the start | HB-4, HB-6, HB-8, HB-9, WB-3, WB-5, WB-9, WB-11, WB-12 | 7464b0f |
| Night rules: the 2:00 slimes eased in, waves off the set pieces, late champions by health, the Abyss ramp, merchant times, crypt lords and guardians, Overcharge, two relics | BW-9, MO-2, MO-11, PD-2, PD-4, PD-7, PD-8, PD-9, WB-4, WB-10 | f586df2 |
| Tuning round 1: six recruits also strike their other side, Miasma sharper, Ea-nāṣir's backlash, the Ranger and the Witch Hunter trimmed (also holds rounds 2 and 3 in the files it took first) | measured, no finding of its own | 91975c1 |
| Tuning round 2: the Linebreaker cuts through its arc, the raised dead guard their master and cleave | measured | 2c70d8b |
| Tuning round 3: the Briar Compass closes round a second foe every second cast | measured | 66648a7 |

**Closing repairs** (suite 1,650 tests, green)

| Package | What | Commit |
|---|---|---|
| The final audit's two medium issues | The unlock chain (FH-13, ME-4) went back to main's values and is held for you; on the results, the landed gold now stands 1.6 s before a new hero's or land's card covers it | 4153a75 |
| This report | | the commit that adds this file |

## Not built

Whole findings:

| Finding | Why |
|---|---|
| PF-6 (one sprite atlas for the horde) | Built and measured in Chrome, then taken out: frames got no cheaper. The frame is bound by main-thread call cost (about 2 microseconds a drawImage, whatever canvas it reads from), so the micro-benchmark's 27% did not carry over, and atlas rects at fractional positions sampled up to 7/255 differently on edge pixels. The attempt is kept as a patch outside the repo. |
| ME-9 (the Oath of Silence pays a hero whose ultimate is shut) | Dropped by the planner: impact 1, it lasts one run per hero, and the fix touches five files, three of them shared with the other session. |
| MX-6, FH-14 (PLAY AGAIN on the results) | Dropped: you removed TRY AGAIN on 16 October and turned down a re-proposal. With MX-1 fixed the retry is three presses. |
| AN-9 (the hero strikes in the field) | Dropped: those poses shipped on 7 November and came out at your request on 13 November. |
| HB-13 (the baseline table) | Not code. The final measurement under Hero balance replaces it; the old table came from a bot blind to gas and cliffs. |

The 33 calls listed under "For the owner to decide" were not built either. Four of them were build findings that the planner moved to you (PD-1, PD-6, PF-4, PF-10), and two were built and taken out again (FH-13, ME-4).

Parts left out of findings that were built:

| Finding | Part left out | Why |
|---|---|---|
| HB-6 | Its own Whip cooldown (0.9) and Lion's Lash numbers | WB-11's verified Whip, Lash and copper numbers went in, with HB-6's wider lash (3 to 7 px). |
| HB-9 | Skeleton damage 36 at level 8 | Legion of the Damned (29) must beat level 8 on every stat, and raising Legion pushed it over the 2-3 band. Level 8 stays 28. |
| WB-3 | Moving the arrow's start from 18 to 8 px | Worth only 6-8%; the 18 px start is a deliberate fix (the shaft starts ahead of her body), pinned by a test. |
| WB-7 | Spill 1 for Hex and 0.5 for Doom | The pinned rule that an evolution beats its weapon on every stat needs Doom above Hex. Built 0.6 / 0.62: about 0% more on the wall at level 1 (the spec asked 5-15%), 28% at level 8, 88% as Doom. |
| ME-1 | A first-night purse | FH-3's 80 gold from the caravan is the one early purse. |
| FH-2 | A new save's trial screen skipping Destination | Your two-step flow, pinned by test/trial-maps.test.js. |
| ME-2 / FH-10 | A new tip after a horde fall with 50-59 gold | The line still names Magnetism I: it is the only rank that gold buys, and a rank the player can buy is never hidden. |
| MX-12 | Taller Options rows and results buttons | Options has no spare height on a phone held sideways; the two results buttons already get the tap slop. |
| HR-3 | A white blink of the hero's foot bar under 30% health | The red edge, the orb's rim, the ring at his feet and the heartbeat already say it, and the blink read as noise. |
| HR-5 | Lifting a champion's name off the hero's bar | At the usual zoom there is no free line between the champion's body and his bar. The hero's bar, drawn after it, stays whole. |
| DF-6 | A duller hit pitch on Stoneskin champions | 'hit' is a recorded sound and nobody could judge the change by ear. The grey Stoneskin ring is built. |
| CB-8 | A new 'buy' cue, and a coin mark on the results' UPGRADES button | Those files belonged to other packages in that wave. A purchase plays the thunk, a coin chime one step higher each rank, and the milestone fanfare on a last rank. |
| ME-3, FH-6 | Coloured group spines, a warm row tint, the group label in the detail panel, the "N within reach" header tail | The headings and the gold-lit rows the purse covers already say it. |
| ME-12 | The Journey title on the camp's dialog | hero-selection.js is shared with the other session. The percentage shows in Records and on the title's RECORDS button. |
| MO-1 | A SEAL line under the clock, and the seal in the M map | test/hud.test.js pins the clock alone at the top (your 13 November call), so it is yours. The banners and the percentage over the guardian are built. |
| HR-6 | A quiet banner tier | It trades the reward lines' bling for calm, so it is yours. The upward stacking is built. |
| HR-10 | A plate behind the clock and the NIGHTMARE tag | Forbidden by the 13 November pin, so yours. The README sentence and the test title were fixed. |
| AU-8 | A limit on 'heal' | It could have swallowed the potion chime right after a Shaman's rally. The Shaman now plays 'rally' (44b4a93), so 'heal' could be limited now. |
| PD-3 | The map's own quicksand pools and ice sheets as bot hazards | They are blobs the hero crosses all the time and they never hurt; as hazards they would act like walls. A boss's quicksand and ice are shown to the bot. |
| CF-13 | The flash gate in game.js hitEnemy and the thaw-burst line in dungeon.js | Those files belonged to other packages; the draw-side BOSS_FLASH lever does the job. |
| BS-1 | warnFor in data/difficulty.js | The same helper lives in bosses.js as warnSlow; every blow on the list is stretched, map bosses included. |
| MO-2 | Crypt-lord factors for the Fireball and Ea-nasir's Whip | Any factor over 1 put the Sorcerer under 0.8 of the Knight's time at level 6, and Ea-nasir was already at the Knight's pace. |
| MO-11 | Guardian fights of 25-30 / 40-45 / 60-70 s | At the asked health no full-Armory Elite bot survived the Lord of Cinders. Built [0.65, 2.6, 6]: the Butcher's fight is about twice as long, the Lord's 1.3-1.5 times. Longer needs a softer boss. |
| BW-7 | The meal gem over a champion Gem Eater | His health bar and name sit there; showing it beside the bar needs work in hud.js. He still swells. |
| AN-12 | The crypt merchant boss's own walk | He walks at 102 px/s, so even at the new cadence he slides about 6 px a pose. The fix is his anim value in data/enemies.js. |

## Hero balance

Measured on the final tree with the tactician bot (tactical picks, the Darkwood, 15:00 cap, a win counted as 900 s) at three settings: Veteran with half the Armory, Elite with the full Armory, Normal with no Armory. Each cell gives a hero's mean survival over seeds 1-24, his ratio to the median of the 22 heroes' means, and his wins out of 24. A hero is an outlier under 0.65 or over 1.5 on Veteran and Elite, under 0.7 or over 1.4 on Normal (**HIGH** / **LOW**). On Veteran no hero can pass 1.47, since a hero who won every run would score 900 over the median, so there the top is judged by wins and kills a minute. The bot now sees gas, cliffs, lava and the void (HB-10), so no bot table from before this pass, including the review's own, compares with this one.

Roster medians over 24 seeds: Veteran 10:13, Elite 5:03, Normal 3:49. Wins: 260 of 528 games on Veteran (49%), 106 of 528 on Elite (20%), 5 of 528 on Normal (1%, so rule 10 holds).

| Hero | Veteran, half Armory | Elite, full Armory | Normal, no Armory |
|---|---|---|---|
| Knight | 11:16 · x1.10 · 15 won | 11:06 · x2.20 **HIGH** · 11 won | 2:39 · x0.69 **LOW** · 0 won |
| Ranger | 11:39 · x1.14 · 16 won | 8:25 · x1.67 **HIGH** · 11 won | 4:04 · x1.06 · 0 won |
| Sorcerer | 11:08 · x1.09 · 15 won | 10:46 · x2.14 **HIGH** · 14 won | 3:20 · x0.87 · 0 won |
| Shadow | 10:56 · x1.07 · 8 won | 4:14 · x0.84 · 1 won | 3:46 · x0.99 · 0 won |
| Necromancer | 10:50 · x1.06 · 13 won | 4:01 · x0.80 · 2 won | 4:34 · x1.20 · 0 won |
| Paladin | 11:16 · x1.10 · 14 won | 9:28 · x1.88 **HIGH** · 12 won | 2:37 · x0.69 **LOW** · 0 won |
| Druid | 8:36 · x0.84 · 10 won | 6:32 · x1.29 · 7 won | 3:18 · x0.86 · 0 won |
| Berserker | 8:19 · x0.81 · 3 won | 10:01 · x1.98 **HIGH** · 3 won | 2:38 · x0.69 **LOW** · 0 won |
| Witch Hunter | 8:59 · x0.88 · 11 won | 6:36 · x1.31 · 4 won | 4:32 · x1.19 · 2 won |
| Ea-nasir | 8:13 · x0.80 · 9 won | 6:45 · x1.34 · 6 won | 3:42 · x0.97 · 0 won |
| Footman | 11:19 · x1.11 · 15 won | 5:40 · x1.12 · 6 won | 3:33 · x0.93 · 0 won |
| Marksman | 9:40 · x0.95 · 11 won | 4:43 · x0.93 · 3 won | 3:32 · x0.92 · 0 won |
| Templar | 9:49 · x0.96 · 13 won | 4:14 · x0.84 · 3 won | 3:24 · x0.89 · 0 won |
| Trailblazer | 9:58 · x0.98 · 8 won | 4:06 · x0.81 · 0 won | 4:17 · x1.12 · 0 won |
| Thornkeeper | 12:34 · x1.23 · 18 won | 4:52 · x0.96 · 4 won | 3:53 · x1.01 · 0 won |
| Wraith | 9:35 · x0.94 · 9 won | 5:04 · x1.01 · 3 won | 4:32 · x1.19 · 1 won |
| Gravebinder | 9:26 · x0.92 · 11 won | 3:47 · x0.75 · 3 won | 4:05 · x1.07 · 1 won |
| Arcanist | 12:26 · x1.22 · 15 won | 4:58 · x0.99 · 3 won | 5:01 · x1.31 · 0 won |
| Praetorian | 11:49 · x1.16 · 15 won | 6:02 · x1.20 · 4 won | 4:03 · x1.06 · 0 won |
| Seraph | 9:15 · x0.91 · 12 won | 3:23 · x0.67 · 2 won | 3:41 · x0.96 · 0 won |
| Boltguard | 10:27 · x1.02 · 9 won | 3:29 · x0.69 · 1 won | 4:56 · x1.29 · 1 won |
| Swordbearer | 9:22 · x0.92 · 10 won | 5:01 · x0.99 · 3 won | 4:06 · x1.07 · 0 won |

<details>
<summary>The full table: the first seeds and all 24, with kills</summary>

| Hero | (a) Veteran half Armory: mean survival, ratio, wins, kills (seeds 1-12 ; 1-24) | (b) Elite full Armory (seeds 1-12 ; 1-24) | (c) Normal no Armory (seeds 1-8 ; 1-24) |
|---|---|---|---|
| Knight | 629 s x1.07, 7/12 won, 39.5k k ; 676 s x1.10, 15/24 won, 41.8k k | 638 s x2.12 **HIGH**, 5/12 won, 51.2k k ; 666 s x2.20 **HIGH**, 11/24 won, 54.4k k | 147 s x0.66 **LOW**, 0/8 won, 0.6k k ; 159 s x0.69 **LOW**, 0/24 won, 0.7k k |
| Ranger | 703 s x1.20, 8/12 won, 46.6k k ; 699 s x1.14, 16/24 won, 45.7k k | 371 s x1.23, 4/12 won, 30.9k k ; 505 s x1.67 **HIGH**, 11/24 won, 44.3k k | 246 s x1.10, 0/8 won, 1.8k k ; 244 s x1.06, 0/24 won, 2.1k k |
| Sorcerer | 572 s x0.98, 6/12 won, 32.5k k ; 668 s x1.09, 15/24 won, 40.2k k | 629 s x2.09 **HIGH**, 7/12 won, 55.7k k ; 646 s x2.14 **HIGH**, 14/24 won, 56.4k k | 182 s x0.81, 0/8 won, 1.0k k ; 200 s x0.87, 0/24 won, 1.2k k |
| Shadow | 723 s x1.23, 4/12 won, 42.7k k ; 656 s x1.07, 8/24 won, 37.0k k | 266 s x0.88, 1/12 won, 14.3k k ; 254 s x0.84, 1/24 won, 12.7k k | 236 s x1.05, 0/8 won, 1.6k k ; 226 s x0.99, 0/24 won, 1.5k k |
| Necromancer | 624 s x1.06, 6/12 won, 33.5k k ; 650 s x1.06, 13/24 won, 35.7k k | 251 s x0.83, 1/12 won, 12.5k k ; 241 s x0.80, 2/24 won, 13.5k k | 278 s x1.24, 0/8 won, 2.2k k ; 274 s x1.20, 0/24 won, 2.1k k |
| Paladin | 690 s x1.18, 6/12 won, 39.4k k ; 676 s x1.10, 14/24 won, 41.3k k | 592 s x1.97 **HIGH**, 7/12 won, 54.2k k ; 568 s x1.88 **HIGH**, 12/24 won, 49.6k k | 151 s x0.67 **LOW**, 0/8 won, 0.6k k ; 157 s x0.69 **LOW**, 0/24 won, 0.7k k |
| Druid | 547 s x0.93, 5/12 won, 32.9k k ; 516 s x0.84, 10/24 won, 30.1k k | 528 s x1.75 **HIGH**, 6/12 won, 46.3k k ; 392 s x1.29, 7/24 won, 30.2k k | 202 s x0.90, 0/8 won, 1.2k k ; 198 s x0.86, 0/24 won, 1.1k k |
| Berserker | 449 s x0.76, 1/12 won, 17.1k k ; 499 s x0.81, 3/24 won, 21.1k k | 648 s x2.15 **HIGH**, 2/12 won, 46.9k k ; 601 s x1.98 **HIGH**, 3/24 won, 42.4k k | 160 s x0.71, 0/8 won, 0.7k k ; 158 s x0.69 **LOW**, 0/24 won, 0.7k k |
| Witch Hunter | 600 s x1.02, 7/12 won, 36.4k k ; 539 s x0.88, 11/24 won, 31.5k k | 403 s x1.34, 2/12 won, 30.2k k ; 396 s x1.31, 4/24 won, 27.7k k | 197 s x0.88, 0/8 won, 1.1k k ; 272 s x1.19, 2/24 won, 3.6k k |
| Ea-nasir | 463 s x0.79, 3/12 won, 23.8k k ; 493 s x0.80, 9/24 won, 27.4k k | 319 s x1.06, 2/12 won, 20.9k k ; 405 s x1.34, 6/24 won, 30.8k k | 245 s x1.09, 0/8 won, 1.7k k ; 222 s x0.97, 0/24 won, 1.4k k |
| Footman | 702 s x1.20, 7/12 won, 44.7k k ; 679 s x1.11, 15/24 won, 44.5k k | 294 s x0.97, 3/12 won, 23.3k k ; 340 s x1.12, 6/24 won, 28.8k k | 244 s x1.09, 0/8 won, 1.8k k ; 213 s x0.93, 0/24 won, 1.4k k |
| Marksman | 529 s x0.90, 5/12 won, 31.7k k ; 580 s x0.95, 11/24 won, 34.1k k | 257 s x0.85, 1/12 won, 13.8k k ; 283 s x0.93, 3/24 won, 16.3k k | 196 s x0.87, 0/8 won, 1.1k k ; 212 s x0.92, 0/24 won, 1.3k k |
| Templar | 617 s x1.05, 7/12 won, 35.6k k ; 589 s x0.96, 13/24 won, 34.8k k | 266 s x0.88, 2/12 won, 15.9k k ; 254 s x0.84, 3/24 won, 14.0k k | 195 s x0.87, 0/8 won, 1.2k k ; 204 s x0.89, 0/24 won, 1.2k k |
| Trailblazer | 570 s x0.97, 3/12 won, 28.8k k ; 598 s x0.98, 8/24 won, 31.9k k | 199 s x0.66, 0/12 won, 6.8k k ; 246 s x0.81, 0/24 won, 10.3k k | 242 s x1.08, 0/8 won, 1.7k k ; 257 s x1.12, 0/24 won, 1.9k k |
| Thornkeeper | 656 s x1.12, 7/12 won, 37.8k k ; 754 s x1.23, 18/24 won, 47.7k k | 260 s x0.86, 1/12 won, 12.9k k ; 292 s x0.96, 4/24 won, 17.8k k | 218 s x0.97, 0/8 won, 1.4k k ; 233 s x1.01, 0/24 won, 1.5k k |
| Wraith | 516 s x0.88, 3/12 won, 25.3k k ; 575 s x0.94, 9/24 won, 30.4k k | 286 s x0.95, 1/12 won, 14.3k k ; 304 s x1.01, 3/24 won, 18.5k k | 260 s x1.16, 0/8 won, 1.9k k ; 272 s x1.19, 1/24 won, 2.8k k |
| Gravebinder | 564 s x0.96, 6/12 won, 33.7k k ; 566 s x0.92, 11/24 won, 33.4k k | 197 s x0.66, 1/12 won, 10.1k k ; 227 s x0.75, 3/24 won, 14.1k k | 205 s x0.91, 0/8 won, 1.2k k ; 245 s x1.07, 1/24 won, 2.8k k |
| Arcanist | 716 s x1.22, 7/12 won, 44.2k k ; 746 s x1.22, 15/24 won, 46.1k k | 311 s x1.03, 1/12 won, 16.5k k ; 298 s x0.99, 3/24 won, 17.3k k | 364 s x1.62 **HIGH**, 0/8 won, 4.0k k ; 301 s x1.31, 0/24 won, 2.7k k |
| Praetorian | 685 s x1.17, 8/12 won, 40.1k k ; 709 s x1.16, 15/24 won, 42.6k k | 401 s x1.33, 3/12 won, 29.3k k ; 362 s x1.20, 4/24 won, 23.5k k | 219 s x0.98, 0/8 won, 1.4k k ; 243 s x1.06, 0/24 won, 1.7k k |
| Seraph | 540 s x0.92, 6/12 won, 30.2k k ; 555 s x0.91, 12/24 won, 30.7k k | 203 s x0.68, 1/12 won, 10.3k k ; 203 s x0.67, 2/24 won, 10.5k k | 229 s x1.02, 0/8 won, 1.5k k ; 221 s x0.96, 0/24 won, 1.4k k |
| Boltguard | 530 s x0.90, 3/12 won, 26.2k k ; 627 s x1.02, 9/24 won, 35.3k k | 245 s x0.81, 1/12 won, 11.9k k ; 209 s x0.69, 1/24 won, 8.8k k | 347 s x1.55 **HIGH**, 1/8 won, 6.3k k ; 296 s x1.29, 1/24 won, 3.5k k |
| Swordbearer | 501 s x0.85, 4/12 won, 25.3k k ; 562 s x0.92, 10/24 won, 30.0k k | 309 s x1.03, 2/12 won, 22.0k k ; 301 s x0.99, 3/24 won, 20.6k k | 244 s x1.09, 0/8 won, 1.7k k ; 246 s x1.07, 0/24 won, 1.8k k |
</details>

How the spread moved (best and worst ratio):

| Setting | When the review was filed (8 seeds, gas-blind bot) | When the tuning rounds began (seeds 1-12, Normal 1-8) | Final, same seeds | Final, 24 seeds |
|---|---|---|---|---|
| Veteran, half Armory | originals about 4:45, recruits 0:19-2:04 | 0.30-1.63; 9 heroes LOW, 2 HIGH | 0.76-1.23; no outlier | 0.80-1.23; no outlier |
| Elite, full Armory | the same split | 0.30-3.54; 8 LOW, 7 HIGH | 0.66-2.15; 5 HIGH | 0.67-2.20; 5 HIGH |
| Normal, no Armory | flat, about 2:00-3:20 | 0.80-2.37; 2 HIGH | 0.66-1.62; 2 HIGH, 2 LOW | 0.69-1.31; 3 LOW |

What was tuned, in order (every signature stayed inside its rule-17 band on the pinned bench after each step):

- **Recruit signatures (e875cc2).** A foe the blow kills no longer uses up its limit of foes. The six blades cut toward the nearest foe on the side the hero faces, else the one behind him, and he never turns. The Linebreaker and the Greatsword also cut the nearest foe on his other side. Every recruit weapon strikes a third to two thirds more often for much less per hit, and their "+1 foe" levels widen the weapon instead. On Veteran with half the Armory, recruit deaths before 1:15 fell from 194 of 288 runs to 8.
- **Original heroes (7464b0f).** The bow looses two arrows from level 1 (Stormstring eight) and the Ranger went from 104 to 92 health. Smite drops two pillars from level 1, so the Paladin's deaths before 1:15 went from 13 of 24 to 1. The Druid went from 143 to 186 health. Raise Dead hits harder early. Ea-nasir's Whip, its lash (3 to 7 px wide), Lion's Lash and his private copper were raised, and the two dud Phoenix copper fates strike many more foes. Every tenth Frost Nova shard freezes from level 1 with no dice roll, and the Puffcap Spores poison, so Shatter, Scald and Combust happen in ordinary builds.
- **Night rules (f586df2).** The 2:00 slime wall eases in. The waves run on a clock of their own that stands still during a swarm, ring, pack or boss arrival, and the second bat batch and the first wolf pack swapped places. Late champions are drawn by weight times health. The Abyss's extra strength builds over its first three minutes. The merchant sets up four times a night in the lulls. In crypts Smite (2.4), the Twin Axes (2.3), the Roots (2.2) and the Shadow Blade (1.4) hit lords harder. Every second Overcharge also ranks up the hero's own signature, Berserker's Torc gives something at full health, and Thornmail's spikes hit every foe close by.
- **Round 1 (91975c1).** The Wraith and the Praetorian also cut the nearest foe on their other side, the Arcanist swings a twin crystal, and the Trailblazer, Boltguard and Gravebinder loose a second arrow, bolt or crow there (never by hand in a crypt), each with less damage per blow to stay in band. Miasma's poison is harder and its cloud wider, and Ea-nāṣir's Whip cracks a backlash. The Ranger's bow fires every 0.8 s (was 0.7). Health: Witch Hunter 130 to 110, Footman 92 to 104, Seraph 88 to 100, Swordbearer 82 to 94, Wraith 62 to 72.
- **Round 2 (2c70d8b, some values in 91975c1).** The Linebreaker strikes every foe in the arc it draws. The Greatsword's lanes are wider (18, Roadbreaker 23) and the Swordbearer has 110 health. Miasma slows. Skeletons take a foe at their master's feet first and each swing cleaves one more foe. Trims: the Ranger to 70 health, the Druid to 176 with World Root at 155, the Sorcerer to +5% experience, the Boltguard to 80 health, Excalibur to 52 a blow.
- **Round 3 (66648a7, some values in 91975c1).** Every second cast the Briar Compass also closes round the nearest foe within 60 px on the Thornkeeper's other side. The Meridian Pendulum cuts 6 px either side of its path, the Aftercut sweeps wider and the Wraith has 84 health. The Army of the Dead's knights no longer take the foe at their master's feet (that had lifted the Gravebinder far over the pack on Normal). The Knight's regeneration is half as much again instead of doubled, still 0.3 a second without the Armory.

What is left:

- **Elite, full Armory: five first heroes lead.** The Knight (2.20), the Sorcerer (2.14), the Berserker (1.98), the Paladin (1.88) and, over 24 seeds only, the Ranger (1.67). Elite is "evolve by about 2:30 or die": these five evolve in most runs, while the other 17 mostly fall at the 2:00 gate. Most of their lead is the Armory's Echo rank, which adds one to every weapon: that doubles a one-shot signature (Longsword, Fireball, Twin Axes) but gives a recruit's signature one foe more a cast. On seeds 1-12 without Echo the Knight drops from 2.23 to 1.21, the Sorcerer from 2.25 to 1.19 and the Paladin from 2.11 to 0.64; the Berserker does not move. Trims to their evolutions, experience and regeneration stayed inside seed noise and were put back. Echo is a meta-progression change, so it is yours.
  - The Berserker is high by time, not wins: he wins 3 of 24, the roster's median, and late elites kill him at 68-84 health.
  - The Ranger is a coin flip: with Stormstring (14 of 24 runs) she wins 11; without it she falls at 0:55-2:33 to rats and bats closing from her sides.
  - The Druid's 1.75 on seeds 1-12 is seed luck (1.29 over 24).
- **Normal, no Armory: the Knight, Paladin and Berserker sit at 0.69.** Their runs did not change; the recruits got better around them. They fall in the 2:00 wave at 85, 55 and 40 health. This is rule 10. The Arcanist (1.62) and the Boltguard (1.55) were high on seeds 1-8 only, 1.31 and 1.29 over 24.
- **Nearest the low line:** the Seraph (0.67) and the Boltguard (0.69) on Elite, who fall to the opening bats and rats when their signature has not evolved, and the Gravebinder (0.75), who lost a little on Elite when the Army of the Dead stopped guarding her. On Veteran the lowest are Ea-nasir (0.80, a coin flip between his two signatures), the Berserker (0.81) and the Druid (0.84).
- **Owner calls from the tuning:** the Ranger's health was cut three times in this pass (104 to 70) with no finding asking for it; Medium Quality Copper stays under the signature band (whether it should be a full second signature is yours, as WB-11 says); the 1x horde floor in tools/dps.mjs (HB-11) is a proposal.

## Known issues left

None of these breaks a run. They are the reviewers' open items and the final audit's low-severity findings, smallest fix first within each group where it was clear.

**Merging and the branch**

- The other session's uncommitted work in the main tree touches the same shared files, and some of this branch's hunks there are large: hero-selection.js (equipment() and inventory() rewritten, 338b0fd), screens.js (Armory, Records and the Daily tab, mostly 8efd94b) and gamescreen.js (+550/-100 over four commits). Apply commit by commit with `git apply --3way` and look at those hunks first.
- When the demo work lands, gate the title's DAILY NIGHT button and the RECORDS daily and Journey hooks with !DEMO: a demo replaces RECORDS and must not open full-game maps through the daily.
- Only each wave's final tree was tested, plus the tuning commits' trees. At 20e0f18 the BG-6 tests in test/cave-strike.test.js fail until 7773df2 lands, and e9b6249's README describes the Gem Eater and the camp gear row before their code.
- Bot numbers from before this pass (the review's tables, the 22 November balance pass, the README's historical table) do not compare with today's bot, which sees gas and terrain. tools/perf.mjs now draws at zoom 0.75, so its old default-scene numbers do not compare either.

**In the game**

- Hero screen: the Knight's perk still says "All regeneration is doubled"; it is +50% since 91975c1 (PERK_COPY.knight in ui/hero-selection.js).
- The first 15 seconds of a fresh save pile up six banners and two overlays: the strongbox lies 36 px from the hero, so his first step opens the chest screen at about 3.4 s while the map and blessing banners are still up. On runs 2 and 3 the strongbox banner pushes the blessing banner out, so the blessing shows only as its 60-second icon. Suggested: STRONGBOX.dx about 100, and the blessing in the map banner's sub-line.
- A new save's first level-up card shows "Fuses: ???" before the player has met an evolution.
- The chest's change line says "Count 1 → 2" where the evolution lines say "Slashes" or "Glaives".
- After 2:00 the locked orb's "WHIRLWIND · NEXT RUN" stays in reward gold for the rest of the night.
- A struck hero's dark outline turns red with the rest of him (the hurt tint keeps only the OUTLINE colour, which hero frames do not use), so under heavy contact he reads as a soft red blob.
- Gear name labels on the ground draw across a lord's "slain" banner: drawNames runs before the banners are laid out.
- The Codex and Records count differently: Records counts a relic for sale in the Armory as had (12/25 against 11/25) and ultimates out of all 22 heroes (1/22 against 1/2).
- Options > CONTROLS reads "Level-up: 1?5 choose": the small font has no en dash. Older than this pass.
- fs_fusions is not cleared by a save reset (storage.js reset() clears fs_seen only, and history.js caches the list), so after a reset the fusion recipes stay known.
- On the Pharaoh and the Pit Lord a fan aims from feet to feet but fires from the chest, so the middle bolt passes over a hero standing level with them. Older; the new lanes show it honestly.
- The crypt merchant boss (Ea-nasir) still slides, and when he stands he walks on the spot at a quarter rate (see AN-12 above).
- The camp's own identify dialog still shows every line at once; only the after-run claim screen lands them one by one (both specs asked for that).
- An unidentified blue whose seed picks the third base has the same name as an unidentified legendary of that slot (the rarity colour still tells them apart). Some blue names read oddly ("Gilded Gold Ring", "Swift" on a Longsword).
- On the results, a press during the spoils' wait plays 'deny', though it does bring the spoils on.
- The merchant's card backs use the level-up's gold back, which on a level-up means "completes an evolution".
- The crypt-cleared tally counts the lords' chests, not the hoard keeper's.
- Thornmail's card still reads "Damage back 8 -> 16" (gamescreen.js RELIC_LINE); the Thornkeeper's aim line on the hero screen does not mention her twin; the Fairy Ring's text does not mention its poison; the Ratchet Crossbow's "bolts are wider" levels widen its hitbox but not its sprite.
- README: the hero table still says the Ranger has "+50% health" and the Knight "+180%" (stale before this pass); the Neferkhet lanes' "0.45 s" is Elite's figure.
- A held boss number's crit flash is drawn with a negative alpha and works by accident (numbers.js drawOne).
- A gamepad stick held just past its dead zone creeps the hero slowly; with Swiftness that now shows a slow walk without turning.

**Bots, tools and tests**

- The tactician bot never heads for the Dungeon Run stairs: once the guardian falls it stands beside them until the cap, which skews Dungeon numbers. Older than this pass.
- Enemy ids keep counting across games in one process (enemies.js nextId), so a seeded game played second differs from the same game played first, and a bots.mjs soak line depends on --jobs. Older than this pass; players are not affected.
- fusable() allocates a small array every frame while two fusible evolutions are held (e9b6249), outside what test/frame-garbage.test.js covers.
- The bot driver still reports a fresh Bloater cloud as biting now, though the gas waits 0.5 s, and test/bot-tactician.test.js's wording says so. It spots a boss's Hedge and Fault by their field names (guarded by tests).
- test/gpu-warm.test.js fails on purpose when someone adds a blend mode warm.js does not draw. The warm-up is tuned to Chrome and adds 0.2-0.35 s to a first visit's boot.
- test/audio-ladder.test.js reads the text of game.js between deathFx and breakProp, and fails with a clear message if either is renamed.
- Crowd separation still allocates about 74-95 KB a frame at the cap, writing each foe's x and y back (it was 1.3-9.9 MB).
- The developer panel's setTime does not move the stall clock, so a jump forward sets up each skipped stall.

## How to try it

```
cd C:/Users/I/Desktop/GIT/forest-survivor-polish && PORT=3005 node server.js
```

Then open http://localhost:3005/. Stop any server already on port 3005 first: Node keeps the shared/profile.js it started with, and an old one pays run rewards by the old rules. The work is on the branch polish-2026-11-22 in that worktree; nothing is pushed and the main tree is untouched. The first-hour pieces (the caravan's pay, the strongbox, the blessing, the bounties) show on a fresh save.

## For the owner to decide

Six pairs overlap: CB-12 and HR-11 are the same gold ticker, DF-10 and ME-14 are the same identification cap, DF-13 and BS-13 option A both bring back the boss's title on his arrival card, FH-13 and ME-5 both bring the Ranger in before 5:00, PD-1 and BS-12 both give the night's last boss more health, and PD-6 and FH-12 are the same Normal boss factor. The review's own calls come first; the calls this pass made while you were away, the numbers and words it chose, and the sounds nobody has heard follow at the end of this section.

**CB-12 / HR-11: No gold counter during play.** Since 13 November the run's gold shows only at chests, the merchant and on pause, so a coin or a pile never makes a number go up. Proposed: a transient tally top-right that appears while gold is rising (about 2.5 s, then fades), with the coins flying into it. It is draw-only and adds no save field. The corner stays empty otherwise.

**CB-14: Should a milestone level (10, 25, 50, 100) always deal four cards?** Today the gold title and fanfare land on the same three cards, so the loudest level-up cue pays nothing. Proposed: a milestone always deals four. This is a gain tied to a level (it brushes rule 9) and makes LUCKY! and the Clover slightly cheaper, so it is your call. The dice count stays the same.

**DF-10 / ME-14: The identification price rises forever.** At 10 gold times every identification ever made, the 13th already costs more than a blue sells for (120), and the 31st costs 310, so the sensible play becomes selling blues unseen. Proposed: cap the price at 150 (one line in profile.js, no save change), or at 120 so seeing a blue never costs more than it sells for. Pricing by rarity is the alternative.

**DF-11: Night bosses drop no gear in Survival and Ranked.** Only crypt lords drop gear, so a player who never goes down the stairs never meets the item chase. Proposed: each night boss drops one piece beside his chest, rolled from the run's seed (no new Math.random), with a better depth for the last boss. It is a new gear faucet into an economy you tuned.

**DF-12: Legendary families.** The legendary names already form six families (Dawn, Long Night, Darkwood, Bone King, Barrow, Cinder). Proposed: a small bonus for two worn pieces (+8% damage, +8% health) and for three (+1 armor, +10% area), shown as a "2 of 3 worn" line. It is a new permanent power layer the bots cannot measure.

**DF-13: Bring back flavour lines on arrival only.** The proposal is to restore a boss's title ("The Bone King"), "Warden of the Vault of the Nameless" for a lord, and a champion's affix ("Vampiric") as the second line of the arrival card or banner. Nothing would return over heads, over bars or in the results. Three string changes, but they partly reverse your 13 November cut.

**ME-10: An ultimate earned at 2:00 stays locked for the rest of that run.** A new hero can play and even win a whole first night with a padlocked orb. Proposed: the ultimate becomes the one lock that opens on the spot, with the orb full, except under the Oath of Silence. The profile still saves only at run end.

**ME-11: Gold has nothing to buy after the Armory.** Once the Armory is bought out, gold only goes to identification and the transfer fee, yet Oaths pay the hardest nights in gold. Proposed: a camp gambler for gear. As filed (400 gold) it would replace crypts as the gear source: one full-Armory run would buy about 17 pieces. It needs your answers on price, odds, chosen or random slot, and gating before anything is built.

**ME-13: Second Armory ranks cost four times the first, and Normal prints x0.75 on the player's gold.** On Normal the shop drops from a purchase most runs to about one +5% rank every two runs. Proposed: (a) rank prices go up linearly (Might 75, 150, 300, 450). The Armory total falls from 66,530 to 50,080, with a one-time credit for old saves. (b) Separately: stop showing a markdown on the new player's tier.

**CF-8: The hero's own heavy blows never move the camera.** Shake is reserved for wounds and boss blows. Proposed: one small jolt, at most one every 2.5 s, when a frame kills 20 or more or a weapon meteor lands. It needs a bigger amplitude than filed to be visible, so it changes what the shake means.

**CF-12: Music closes in near death.** Proposed: a low-pass on the music that tightens as health runs out and opens again on a heal, giving the heartbeat room. It is built off by default and needs your ears, since a hero without the Armory spends long stretches under 30% health.

**BS-12: The Darkwood's final boss is its quickest kill.** He dies in a median 28 s on Veteran with the full Armory, against 69 s for the mid boss. Proposed: (a) a floor of 8,400 base health on the night's last boss in Survival only, about 56 s on Veteran full Armory. Alternatives: (b) swap the Darkwood's boss order, or (c) leave it.

**BS-13: A wide named boss bar.** The boss's health strip is narrower than the weapon belt and vanishes when he leaves the view. Three options, smallest first: A, his title on the arrival card; B, a fallback bar under the clock only while he is off screen; C, restore the full top bar. All three reverse part of your 13 November simplification.

**FH-12: Normal's bosses have Veteran's health.** On Normal they face a hero about 14 levels behind, so the first boss fight lasts about 1.2 times as long as on Veteran. Proposed: a Normal-only boss health factor, 0.8 for parity with Veteran or 0.6 to make it easier. Horde, champions, lords and the thief would stay as they are.

**AU-14: Music level, title loudness and the 26.5 s battle loop.** The title plays near -37 LUFS, 3.9 dB under the battle tracks, the effects bury the music, and the default battle track repeats about 34 times a night. Proposed: raise the music bus or the new-save default, raise the menu tracks' gain to about 1.4, and change the default battle track to a longer one ('fairy-battles' or 'boss-battle-6'). All of it has to be judged by ear.

**MO-5: The Knight's hand-struck Longsword in crypts.** In crypts the hand strike still swings sideways only, while every recruit blade swings at the foe struck at. Proposed: in crypts only, the Knight's hand strike swings where he aims. The field stays sideways-only. It overturns rule 16 inside crypts.

**MO-7: The start crypt pays +21 levels at 0:00 with the clock stopped.** One lord takes a fresh hero to level 16 and two take him to 22, the strongest opening in the game, and no balance pass has measured it. Proposed options: (A) a lord is worth 3 levels at any minute, so the 0:00 crypt pays 6 cards and late crypts pay more; (B) keep the jackpot but keep the origin crypt's door shut until 1:00; or leave it as the first-timer's jackpot.

**MO-10: Ranked shows a bare clock, and a crypt shows no lords count.** Proposed (option A): a transient line under the clock only in the last 30 s before the next rank or the hero's best ("CHAMPION IN 12 S", "BEST IN 30 S"). The top HUD stays clock-only at all other times. You removed these lines on 13 November and a test pins the bare clock.

**MO-12: Gold found in a Dungeon Run cannot be spent there.** Proposed: one merchant stall beside the start of floors 2 and 3, with no timer and one purchase, as in the night. The stall was kept off Dungeon floors on purpose. Not verified.

**MO-13: Every crypt lord is a ranged kiter.** Proposed: a third, melee lord (Crypt Warden) who walks at 0.6 of the bare Knight's pace and charges after a 0.7 s warning. As filed it would more likely annoy, and it needs a sprite of its own, so it is listed rather than built.

**BW-12: Two waves land to the second on the first boss and the Wraith ring.** Every run, the first boss arrives in the one quarter-minute when the horde comes at 2.5 times its rate. Proposed: hold back any wave whose window holds a boss arrival or a ring until 20 s after it. The alternative is moving the first wave from 45 to 60 s. Not verified. Since then PD-4 (f586df2) runs the waves on a clock of their own that stands still during a swarm, ring, pack or boss arrival, which is most of this; what is left is WAVE's own first, every, length and peak, your numbers. With the hold a night has about 8 waves instead of 12.

**PD-5: The night's growth is weighted to its first minutes.** After 5:30 nothing can hurt a hero, and the damage curve in rule 18 is not what Survival has run since 18 November (c835afa). Proposed: (A) put Survival's blows back on the 23 October curve, softer before 9:00 and harder after, and possibly (B) bend health growth the same way. Neither alone gives the back half teeth for ranged heroes. Not verified.

**PD-11: On Normal the announced set pieces are only a few seconds of the ordinary horde.** Proposed: from the first boss on, Normal's timed events at three times their size (the last stand would go from 117 to about 350). The 1:47 swarm and the 3:13 ring would stay small. Not verified.

**PF-5: The renderer cannot show the horde the cap allows.** Elite Nightmare with the full Armory runs at 11-25 fps on your machine. Proposed (A): an automatic, draw-only detail governor that drops far-off particles, shadows, then eyes when frames pass 20 ms, and restores them under 14 ms. Alternatives: (B) a lower horde cap, or (C) accept it. Not verified.

**FH-13 / ME-5 and ME-4: The unlock chain.** The Ranger opens after 5:00 with the Knight, 30 s past the first boss (4:30), and most early runs die to that boss just short of her: in fresh-save Knight campaigns she came on run 11-29 (Normal) and 13-38 (Veteran). Proposed: bring her in at 3:00 (FH-13, then by run 3-7) or at 4:00 (ME-5), every other hero's time unchanged. Separately (ME-4), after a burst of 13-16 milestones in runs 1-10, 16-34 runs in a row open nothing, because five relics wait behind deeds past the first boss that then open together: Lucky Clover (500 gold in a run), Hourglass (8:00), Berserker's Torc (7:00), Rime (800 gold) and Bulwark Seal (two bosses in a run). Proposed: move them onto the kill ladder at 40,000, 60,000, 85,000, 115,000 and 150,000 kills counted as on Veteran; on six bot campaigns they then opened one every 5-8 runs up to run 41. Both were built in this pass and taken out again: the unlock chain (G11 of the 21 November review) is held for you beside the other session's demo work in shared/profile.js. Each is a few lines in shared/profile.js and shared/progress.js, plus their tests.

**PD-1: Give the night's bosses health by their slot, not by their body.** (Filed to build; the planner moved it to you because it moves your boss numbers.) Each boss gets 0.8 of his own base health, so the Darkwood's last boss arrives with less than its second (Veteran: the Butcher 56.4k at 9:00, the Lich 50.6k at 13:00), and the Sunscorch, the map that says "start here", opens with the beefiest first boss of any map. Proposed: the three slots carry 4,000, 8,000 and 13,000 base health whoever fills them; Ranked, the Dungeon Run and crypt lords stay as they are. Bosses 2 and 3 would last longer, and the final boss would often still stand at the last stand. It overlaps BS-12.

**PD-6: A Normal-only boss health factor.** (Moved to you by the planner.) The same change as FH-12, proposed there at 0.8 or 0.6 and here at 0.65, against the README's "Normal bosses as ever".

**PF-4: Draw the horde once instead of twice.** (Moved to you by the planner.) The weapons mask redraws every monster each frame, about 7.5 ms of a 38 ms late Elite frame. Drawing the horde into a layer instead changes how translucent monsters (wraiths, spawn fades), a champion's ring and a sealed guardian's ice sit over the weapons at night, so it needs your eye on a night screenshot.

**PF-10: Borrowed query arrays and an evolvable() flag.** (Moved to you by the planner.) About 1.5 MB of frame garbage at the cap outside the crowd code. A borrowed array released too early would corrupt a hit loop, which is a lot of risk for an impact-2 gain.

### Calls this pass made while you were away

Each is built and has one switch or number to undo it.

**Balance**

- **The Armory's Echo rank** gives most of the first heroes' lead on Elite (see Hero balance above). Changing it is a meta-progression change, so it was left alone.
- **The Ranger's health went from 104 to 70** in three steps (7464b0f, 91975c1, 2c70d8b), and her bow fires every 0.8 s (was 0.7). No finding asked for it: with the bow brought into its band she led every setting.
- **tools/dps.mjs** flags a signature under 1x the anchor on the horde (HB-11), not the spec's 1.5x, which would have flagged the Longsword and the Fireball. Also yours: whether to re-freeze the anchors at today's monster health (it would move every band), whether Ea-nasir's Whip and copper belong in the signature band, and whether Medium Quality Copper should become a full second signature (it scores 0.77 / 0.53 / 1.28).
- **Crypt lords** (MO-2): Smite 2.4, the Twin Axes 2.3, the Roots 2.2 and the Shadow Blade 1.4 against lords halve how tough a lord is for those heroes; lord health x20 is untouched, the Ranger and the recruits are still 2-3 times quicker than the Knight in crypts, and the hoard keeper gets no factor. The Dungeon guardians' health is GUARDIAN_HP [0.65, 2.6, 6] (MO-11).
- **Overcharge** (WB-4): when one of the Necromancer's or Ea-nasir's two signatures is the target, the other rides along every second card.
- **Thornmail** (WB-10) now answers any hurt, gas and lava ticks included, at most every 0.4 s.
- **Fusion marks** (BG-7): burn and bleed no longer take might twice, a nerf at high might to Steamvent, Briar Road and Stampede. FUSION.burn and FUSION.bleed raise them again.
- **The caravan's blessing** (FH-11): 60 s of Protection on a Normal Survival night among a save's first three runs. It does not stop a hero without the Armory from falling, so it was judged inside rule 10. BLESSING.runs = 0 turns it off.
- **Gold:** first-win pay FIRST_WIN 250 / 500 / 1,000, up to 8,750 a save, and the Daily Night pays it too (ME-6); an unlock bounty, PROGRESS.bounty in shared/progress.js, which multiplied five-run gold 2-4 times in bot campaigns (ME-1); a free gear transfer, TRANSFER_FEE = 0 (ME-8; 10 and the five old dialog strings undo it); the first night can open with up to about 180 gold (road 48, last stand 52, pay 80).
- **Records:** best gold now counts gold spent at the stall, while the results' "Gold found" row stays net, so the two can differ (BG-1). After a win fewer dice are rolled, and the dawn banner counts "· N burned away", a one-time payout tally that sits close to rule 12 (BS-3).
- **The Fae Thread** (BW-6) lasts past 14:00 while the Thorn Queen stands, so a loop can put the last stand's ring to sleep for 2 s, at most once every 8 s. Limiting it to overtime would keep the last stand clean.
- **The hero's ground ring** (HR-2) is 13x6 px, 2 px thick, at 0.9 alpha over a crowd, and the ultimate's READY ring is pink: both are ground rings in his own colours, but they sit near rule 13. HERO_MARK reverts the first.

**New numbers to check by eye**

- Merchant: the Sealed Casket's base price 150 (about 203 gold at the 2:30 stall); stalls at 3:35, 5:50, 8:10 and 12:10 (STALL.night).
- Bosses: a second 30-gold pile where the last boss's trophy would stand (TROPHY_GOLD); Ranked's next lord never sooner than 20 s after the last one's fall (RANKED_LORD_REST); a boss's chest screen about 2.1 s after his fall, not 1.5 s; BOSS_FLASH {every 0.35, full 0.05, wash 0.3} (raise every towards 0.5-0.7 if the pops strobe); FAN {wind 0.45, len 130} (Azgaroth's seven- and nine-lane fans make a solid red wedge out to about 80 px); WIND_FLASH 0.4, MOTE, WIND_LEAN 2 px.
- Crypts: leaving takes a 0.5 s hold once the lords are slain and 1.0 s while one stands (CRYPT_LEAVE.lords is a number of ours); a whiffed hand strike is ready again in 0.45 s (WHIFF).
- Looks: GEM_GLOW_BUDGET 48 (Infinity is the old look); FLASH_CROWD {full 40, alpha 0.5}; the red hurt tint at 0.5; a Legendary pickup flashes white at 0.25 and shakes at 0.3; a Gem Eater swells by GLUTTON {per 60, most 0.5}; a Bloater's gas swells for 0.5 s at half strength before it bites (GAS.arm); a run fades in from black over 0.45 s, day maps too.
- Motion: a hero coasts in his stride while over 12 px/s (COAST_GAIT); Ea-nasir's motionRate 4 (2 and walkFps 19.6 bring back his old statelier walk).
- Screens: identified lines land every 0.18 s with the power and rank 0.35 s later; the results hold the landed gold 1.6 s before a card (PAYOUT.reveal); the DAILY NIGHT button shows only once a night has been won; the trial screen's second step opens on BEGIN once a save has a run.

**New words**

"Identify at camp", "The merchant waits / His cheapest ware costs N gold", "Oaths sworn · heat N", "<Crypt> cleared!", "Leave the crypt" with "N lords below · it will not open again", "The guardian sleeps in ice" (on every floor 1, not only a first run), "SEAL n% · STRIKE IT", "STEP BESIDE IT", "HOARD!", "MAXED", "START HERE", "Next also: Longsword", "WHIRLWIND · 52 slain", "Survive 2:00 to use the Whirlwind from your next run.", "FUSION!", "FUSED!", "TWO BECOME ONE", "NEW DISCOVERY", "RECIPE LEARNED", "Fuses: ???", "The caravan's blessing", "FIRST WIN", "First wins x/15", "The final boss stirs…", "Something stirs beyond the dunes…", "1 of 3 bosses slain", "The final boss is down. Dawn in 01:40", and the tip "Armor, Vitality and Recovery hold the horde off longer".

**Sounds nobody has heard**

Every one is synthesised and was placed by measurement only. Each is a one-line change in public/js/engine/audio.js or at its call.

- The mix (8694805): the fight dips 6 dB under the fury chime, rare finds, Enchanted gear and up, chest landings, the warnings, a lord's waking, the hurt and the heartbeat (COMBAT_DUCK.db = 0 turns it off); in a boss's last tenth it also dips on every boss beat. Two Epics on one spoils page slam 0.22 s apart, an Enchanted reel has its own ping, an Epic or Legendary gear drop ducks the music, and a hidden tab goes silent and resumes at the same bar.
- Gear and moments (828852f, 44747dc): 'legendary', 'epic' and 'reveal' on gear pickups by rarity; 'treasure' as the trophy screen opens; 'milestone' when a crypt is cleared and as a won night's results open, over the results music; 'deny' once a stall for "The merchant waits".
- Threat (2dc0b57): the hurt that grows with the blow, the armor's plate ring, the heartbeat's new layers, a boss's own last-tenth beat, Scald, Combust and Shatter, a power-up running out, one chord per ultimate, a louder enemy shot and charge, the snow step, and lifts to pick (menu ticks too), find, the fury chime and Common gear.
- Cards and chests (4d6f70a, ce81805): level-up flips, the LUCKY! run and the pick by card size; the chest's find and treasure on rich rolls; the low held-press blip; the altar's opening on top of its shrine (the same A-major notes, so they may smear), the merchant's two coins, the trophy, altar and merchant flips in G, A and E, and on taking a card 'boon', 'thunk' with 'coin', or 'shrine'.
- The Armory (8efd94b): a purchase plays the thunk, a coin a step higher each rank, and the milestone fanfare on a last rank.
- The horde (44b4a93): the Shaman's rally, the Gem Eater's gulp, the champion's horn and the thief's run of coins.
- Ceremony (e9b6249): a fusion's stinger, a champion's bell (it has no dip of its own, so it may be lost in a fight), the crypt hand blow's knock, red and gold gems' bell, a gold pile, the chest lid by tier, a NEW find, the dawn fanfare, the gem chime rolling past its climb, and ticks in a won night's last ten seconds and the dawn count.

## Hero balance findings

From here on the report is the review as it was filed, one section per lens. Each table's Status column says what became of the finding: built (its commit), skipped, owner or dropped.

The roster is split in two. With tactician bots on the forest, the 10 originals reach about 4:45 on Veteran with half the Armory, while the 12 recruits fall at 0:19-2:04, and Ea-nasir at 1:36. Elite with the full Armory shows the same split. Only Normal without the Armory is flat (about 2:00-3:20, with Praetorian, Swordbearer and Footman low). The cause is not damage or health. Every recruit signature has a hard cap on foes per cast, and three of the blades cut a narrow lane on the facing side only, so they kill 2-5 foes a second against a horde that arrives at 6.4 a second. Yesterday's x1.8-6.7 damage raise bought no survival. A tested package (slain foes free of the cap, blades aimed at the nearest foe including behind, 25% faster, damage cut back into the band) lifts recruits to 1:09-4:21 on Veteran and level with the originals on Normal; they still trail on Veteran and Elite. The Paladin dies inside 75 s in 13 of 24 runs; starting Smite with two pillars cuts that to 1 of 24. The Knight's 10:49 lead was 8-seed noise (4:52 over 24 seeds), so neither he nor the Sorcerer should be trimmed.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| HB-1 | Recruit signatures: a foe the blow kills should not use up the hit budget (all 12) | 5 | M | built (e875cc2) |
| HB-2 | The six recruit blades swing at empty air: aim at the nearest foe, and behind when none is in front | 5 | M | built (e875cc2) |
| HB-3 | Recruit signatures: 25% faster, and damage cut back into the band (yesterday's raise bought nothing) | 4 | M | built (e875cc2) |
| HB-4 | Paladin dies in the first 75 seconds in 13 of 24 runs: start Smite with two pillars | 5 | S | built (7464b0f) |
| HB-5 | With kills free, the recruits' 'hit 1 more foe' level-ups are near-dead cards: make them widen the weapon | 4 | L | built (e875cc2) |
| HB-6 | Ea-nasir is the weakest original: the Whip is too slow and too thin, and Lion's Lash is far under the band | 3 | S | built (7464b0f), with WB-11's numbers |
| HB-7 | Arcanist: the pendulum's arc shrinks to nothing at close range | 3 | S | built (e875cc2) |
| HB-8 | Druid falls at the second wave: more health is the lever that works for him | 3 | S | built (7464b0f) |
| HB-9 | Necromancer never wins on Veteran or Elite: raise the skeletons' damage | 2 | S | built (7464b0f), level 8 kept at 28 |
| HB-10 | The bots cannot see Bloater gas, and it decides most runs after 4:00: teach the tactician before tuning further | 3 | S | built (94ce152) |
| HB-11 | The band score hides a signature that cannot fight a horde: flag the horde and boss ratios separately | 2 | S | built (fd332f7), floor 1x for you to confirm |
| HB-12 | Do not trim the Knight or the Sorcerer: the 8-seed leads are noise; measure with 24 seeds and gate counts | 2 | S | built (fd332f7) |
| HB-13 | Baseline table: 22 heroes at three settings (tactician, tactical picks, forest, seeds 1-8, cap 15:00) | 1 | S | done: re-measured, see Hero balance above (no code) |

## Weapon balance

All 23 classic shared weapons and nine of the ten classic signatures sit inside the rule-17 bands at L1, L8 and evolved, once the bench's foe health is put back to the anchors' day. Out of band: the Hunting Bow (0.62 / 0.65 / 0.67) and all 12 recruit signatures, which are single-target (boss 3-20x the anchor, horde 0.3-0.8x) and whose evolutions score 1.04-1.99 against a 2-3 band. Late builds collapse. Overcharge always feeds the top dealer, so in full-Armory wins one shared weapon ends with 54-89 ranks and 45-80% of all damage, while the signature does 1-10%. The synergy layer rarely fires: Frost Nova cannot freeze before level 6, poison belongs to one hero of 22, Hex does 0-1% of a build's damage, and fusions are never told. tools/dps.mjs reads L8 about 1.7x too high since the 18 November enemy-health change and must be pinned before anyone tunes by it.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| WB-1 | Melee recruit signatures are one-lane, target-capped cuts: out of band at L8 and evolved, and helpless against the opening swarm | 5 | L | built (e875cc2) |
| WB-2 | Ranged recruit signatures: boss 6-20x the anchor, horde 0.3-0.8x, evolutions under the band | 4 | M | built (e875cc2) |
| WB-3 | The Hunting Bow is the weakest signature by far: 0.62 / 0.65 / 0.67 against a 1.5-2.5 / 2-3 band | 4 | S | built (7464b0f), arrow start kept |
| WB-4 | Overcharge always feeds the top dealer; let every second one also charge the hero's own signature | 2 | S | built (f586df2) |
| WB-5 | Frost Nova's card promises Shatter and Scald, but it cannot freeze anything until level 6 | 4 | S | built (7464b0f) |
| WB-6 | tools/dps.mjs measures against a different bench than the frozen anchors: pin its foe health to the anchors' day and print each weapon's band | 2 | S | built (fd332f7) |
| WB-7 | Hex Hourglass pays nothing when its cursed foe dies: make the payoff burst on the foes about it | 3 | M | built (2dc0b57), spill 0.6 / 0.62 |
| WB-8 | Fusions are never told: tell a recipe once it has been made, tease it before, and mark the slots and chests when one is due | 3 | M | built (e9b6249) |
| WB-9 | Combust can only happen for one hero of 22: poison is the Necromancer's alone | 3 | S | built (7464b0f) |
| WB-10 | Two dead relic cards: Berserker's Torc gives nothing at full health, Thornmail's flat 8 to one foe is noise after minute 2. Give Torc a floor and make Thornmail a small burst that grows with the night | 2 | S | built (f586df2) |
| WB-11 | Bring Ea-nasir's Whip into the signature band and lift his private copper to a real sidekick | 2 | S | built (7464b0f) |
| WB-12 | Two Phoenix-forged copper fates are duds: Merchant's Arc 0.12 and Copper Hail 0.44 beside Foundry Burst 1.40; bring both into the 0.8-1.6 band through more targets, not bigger hits | 1 | S | built (7464b0f) |

## Pacing and difficulty

The night has a readable ladder of set pieces (swarm 1:47, ring 3:13, boss 4:30 ... last stand 14:00, dawn), but the arc is inverted on all three tiers. These figures come from about 700 seeded bot nights. Roughly a third of Veteran half-Armory and Elite full-Armory runs die in the same 30 seconds (2:00-2:30). The first boss deals 22-56% of all the damage a Veteran winner takes (40-91% on Normal). A winning Sorcerer's health never leaves 100% from 6:00 to dawn. The final boss is the shortest fight (30 s against 63 s for the first). The damage curve in rule 18 is not what Survival has run since c835afa (18 November). The measuring stick is also off: the tactician bot cannot see cliffs, lava, void or Bloater gas, so every reading off the Darkwood or past 4:00 was wrong. Once the bot sees the cliffs, the Sunscorch on Normal with no Armory goes from 0/10 wins to 3/10.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| PD-1 | The final boss is the shortest fight of the night: give bosses health by their slot, not by their body | 4 | M | owner (with BS-12) |
| PD-2 | Every tier's first wall is the same 30 seconds: ease the slimes in at 2:00 | 4 | S | built (f586df2) |
| PD-3 | The bots cannot see cliffs, lava, void or Bloater gas: every balance reading off the Darkwood or past 4:00 is wrong | 4 | S | built (94ce152) |
| PD-4 | Waves land on the set pieces and the 5:00 bat batch lands inside the first boss fight: slide waves into the gaps, swap the batch with the wolf pack | 3 | M | built (f586df2) |
| PD-5 | Owner: the night's growth is weighted to its first minutes, so after 5:30 nothing can hurt a hero (and rule 18's damage curve is not what Survival runs) | 5 | S | owner |
| PD-6 | Normal's bosses are harder than Veteran's: same health, a hero fifteen levels lower | 4 | S | owner (same change as FH-12) |
| PD-7 | The merchant sets up when the hero is broke, then during a boss arrival, a ring and the last 30 seconds | 3 | S | built (f586df2) |
| PD-8 | Late champions roll from the light kinds and die inside their own name banner | 3 | S | built (f586df2) |
| PD-9 | The Abyss spends all its extra difficulty in the first two minutes | 3 | S | built (f586df2) |
| PD-10 | A Bloater's gas bites about 0.15 s after it bursts: give the cloud a beat to be seen | 3 | S | built (44b4a93) |
| PD-11 | Owner: on Normal the announced set pieces are a few seconds of the ordinary horde | 3 | S | owner |
| PD-12 | tools/pressure.mjs invents imp swarms at 2:00, 6:00 and 10:00; README still says the cap is 900 | 2 | S | built (fd332f7) |

## First hour

The presentation is strong (title, prologue road, slow-motion fall, results, unlock banners, hints), but the first hour does not meet the standard. From fresh saves on Normal with the Knight, 235 bot runs produced 1 win. A walking-in-circles "new player" in the real browser died at 0:31 with 19 gold, and the cheapest rank costs 50. The early runs last 0:30-2:00 and contain no reward moment: the first champion chest cannot come before 2:20, and the ultimate stays locked until the run after a 2:00 survival. The 4:30 boss is a wall the Armory does not move. Mean survival stayed at 4:16-5:18 from run 6 to run 40 while Armory ranks went from 7 to 22, because the Butcher's slam (43 of 85 health) cannot be walked out of at touch range on Normal. A menu bug sends the results' UPGRADES button to the wrong rank, and a retry costs 5 Enters instead of 3.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| FH-1 | Boss warnings ignore the difficulty's walking pace: on Normal the Butcher's slam, the Bone King's nova, Hrimgar's stamp and the Demon Lord's nova cannot be walked out of from close range | 3 | M | built (0468408) |
| FH-2 | Screen changes lose the focus the new screen chose: retry after a death lands on the wrong hero / Normal and takes 5-7 Enters instead of 3; UPGRADES opens on Might instead of the rank the results named | 4 | S | built (44747dc) |
| FH-3 | The first fall buys nothing: about 19 gold against a cheapest rank of 50. Pay the caravan's escort once (80 gold) at the road's end | 3 | S | built (1962e88) |
| FH-4 | A strongbox by the camp on a save's first three runs, so the chest screen is seen in the first ten seconds | 4 | S | built (4d6f70a) |
| FH-5 | Tell how the hero's weapon aims on the first run with each hero (the Knight's sword cuts only to the side he faces), and fix the prologue line that says the opposite | 3 | S | built (44747dc) |
| FH-6 | Armory rows show no price and nothing marks what the gold buys; a purchase lands without a flourish | 3 | M | built (8efd94b) |
| FH-7 | The locked fury orb says nothing: show the ultimate's name and a countdown to its 2:00 over the padlock | 3 | S | built (2dc0b57) |
| FH-8 | A last stand at the road's end: one press of the Whirlwind before the first night locks it | 3 | M | built (1962e88) |
| FH-9 | The difficulty blurbs make Veteran read as easier and better paid than Normal | 3 | S | built (8efd94b) |
| FH-10 | A fall's results tip and its Armory line recommend different upgrades | 2 | S | built (44747dc) |
| FH-11 | A new save's first three Normal nights open under a 60 s blessing (half damage), so no first run ends inside the first minute | 4 | S | built (e9b6249), rule 10 for you to confirm |
| FH-12 | Owner: Normal's bosses keep Veteran's health against a hero some 14 levels behind; offer a Normal-only boss health factor (0.8 parity, 0.6 easier) | 3 | S | owner |
| FH-13 | Owner: open the Ranger at 3:00 with the Knight, before the first boss (every other hero's time unchanged) | 4 | S | owner (built in ddb1803, taken out in 4153a75) |
| FH-14 | Owner: no AGAIN on the results | 3 | S | dropped |

## Meta economy

The meta loop is legible but not generous. In fresh-save Knight campaigns (3 x 60 runs per tier), the first win came on run 44-48 on Normal and 46-57 on Veteran, and the Ranger opened on run 11-29 and 13-38. Run 1 banked 17-79 gold against a cheapest rank of 50, so 3 of 6 campaigns could buy nothing after their first run. About half of all runs ended with nothing bought and nothing unlocked. After a burst of 13-16 milestones in runs 1-10, there were gaps of 16-34 runs with no unlock. Gold is back-loaded (a 4:40 run pays 200-300, a win 2,200-4,100) and second ranks cost four times the first. The Armory and the results screen steer the first purchase to Magnetism and Velocity, not to something the player feels. Confirmed trap and exploit: the 10x gear transfer fee sits beside a free stash route, and the Oath of Silence pays +20% gold to a hero whose ultimate is still locked.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| ME-1 | Run 1 often cannot buy anything: pay a one-time gold bounty for every unlock, and a first-night purse | 4 | M | built (4d6f70a), no first-night purse |
| ME-2 | The results' Armory line names the cheapest rank (Magnetism, then Recovery, then Velocity), against the wound tip printed just above it | 3 | S | built (44747dc) |
| ME-3 | Armory rows show no price or affordability, groups are invisible, no rank total; on touch a tap on a row buys blind | 3 | M | built (8efd94b), no group spines |
| ME-4 | Owner: milestones come as a burst, then a desert of 16-34 runs: continue the kill ladder with five relics so a lock opens every 5-8 runs | 3 | S | owner (built in ddb1803, taken out in 4153a75) |
| ME-5 | Owner: the first recruit sits 30 seconds behind the first boss: bring the Ranger in at 4:00 | 3 | S | owner (with FH-13) |
| ME-6 | Show the 15-cell map x difficulty win grid the save already keeps, and pay a one-time first-win bounty per cell | 3 | M | built (e9b6249) |
| ME-7 | The Daily Night is three clicks deep and the title never says today's is unplayed | 3 | S | built (8efd94b) |
| ME-8 | TRANSFER GEAR charges 10x the sale price for what the shared stash does for free: make the transfer free | 2 | S | built (4d6f70a) |
| ME-9 | The Oath of Silence pays +20% gold and a free 'best heat 2' to a hero whose ultimate is still locked | 1 | S | dropped: impact 1, five files |
| ME-10 | A hero's ultimate reached at 2:00 stays locked for the rest of that run (once per hero, 22 heroes) | 3 | S | owner |
| ME-11 | After the Armory, gold's only sinks are identification and the transfer fee, while Oaths pay the hardest nights in gold: a camp gambler for the owner to decide | 3 | L | owner |
| ME-12 | No single number says how far the save has come: add a derived Journey percentage to Records and the title's RECORDS button | 2 | S | built (8efd94b), not the camp dialog title |
| ME-13 | Owner decides: the second rank of every Armory upgrade costs four times the first, and Normal's results line prints a x0.75 on the player's gold | 3 | M | owner |
| ME-14 | Identification price climbs 10 gold forever; the 13th already costs more than a blue item sells for (owner's ramp: cap it?) | 2 | S | owner |

## Casino bling

The skeleton is at the standard: chest tease, reels, count-up and coin flyers, an evolution ceremony, a staged results cascade, tiered sounds. But big moments are not clearly bigger than small ones. A boss chest of five and the 4% fivefold champion chest both open to five identical grey "LV n" boxes, with no MAX, no deltas and no jackpot signal. A fusion is announced as "EVOLUTION! / EVOLVED!", with one parent cracking and a stale HUD. The trophy, altar and merchant screens (added 21 November) have no reveal or sound of their own. Taking a level-up card, the most frequent reward action, pays off with one blip. An Armory purchase reuses the chest sound with no visual, and a first evolution or a new recruit gets no discovery beat. The chest row (CB-1, CB-2) and the taken card (CB-3) matter most, since they are seen dozens of times a run.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| CB-1 | Chest upgrades land as look-alike grey boxes: no MAX, no numbers, one weapon's draws spread over several boxes | 4 | M | built (4d6f70a) |
| CB-2 | A five-draw chest celebrates exactly like a one-draw chest: give the rich roll its own sound, stamp and bigger burst (no added time) | 3 | S | built (4d6f70a) |
| CB-3 | A level-up card taken flies to its cell on the HUD plates, the cell lights, a pitched note lands, and the hero gets a short beam in the card's colour | 3 | M | built (e9b6249) |
| CB-4 | A fusion is told as an evolution ("EVOLUTION!", "EVOLVED!", one parent cracking) and the HUD plate under it stays stale | 3 | M | built (e9b6249) |
| CB-5 | A first-ever evolution gets no discovery beat: stamp NEW DISCOVERY in the chest and tell RECIPE LEARNED on the results | 3 | S | built (e9b6249) |
| CB-6 | Give the boss TROPHY, crypt ALTAR and MERCHANT screens a themed opening, card flips, a focus ring and a taking beat | 3 | M | built (ce81805) |
| CB-7 | Level-up cards flip in silence: give each flip a rising note, a chime over a gold card, a sting over a FIRST FIND, a stamp for LUCKY! | 3 | S | built (4d6f70a) |
| CB-8 | An Armory purchase is an instant number swap with the chest's arrival sound: give the spend its own beat (row flash, icon pop, gold counting down, coins, a rising buy cue, MAXED) | 3 | M | built (8efd94b), no new buy cue |
| CB-9 | A newly recruited hero, a newly opened land or trial gets a reveal card on the results screen instead of one yellow line | 4 | M | built (44747dc), wait set in 4153a75 |
| CB-10 | The evolution ceremony is drawn over the open chest and its coin burst, and nothing marks the hero when it is collected | 3 | S | built (e9b6249) |
| CB-11 | A won night's results do not celebrate: the title only fades in, the gold lands with a thunk and no visual, the hero is absent | 3 | M | built (44747dc) |
| CB-12 | No gold counter on the play HUD: coins and piles pay into a number seen only at chests, the merchant and pause (owner decides: transient ticker) | 3 | S | owner |
| CB-13 | Identifying gear after a run reveals every hidden line in one frame: land them one by one, the legendary power last | 3 | M | built (338b0fd) |
| CB-14 | A milestone level (10, 25, 50, 100) is a gold title over the same three cards: should it always deal four? | 2 | M | owner |

## Diablo feel

The in-world half is good: dark named crypts, a lord's fall with slow motion, a rarity banner, a pillar of light and a gong for a legendary, and working shrines, altar and merchant. It thins out at the three moments a Diablo player lives for. Picking up a legendary is a 'pick' blip and "Unidentified Gauntlets collected · Manage after the match". Camp shows no gear slots, only a text dialog. Identification is an instant recolour with no upgrade arrows. Champions carry four affixes with no visible tell, and blue names collapse to eight fixed bases (over half of all enchanted helms are "Barbute of Vigor"). The long chase is capped by the ever-rising identification price (310 gold by the 31st against a blue's 120 sale value) and by Survival bosses dropping no gear; both are owner calls.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| DF-1 | Picking up gear has no moment: a Legendary gets the 'pick' blip and "Unidentified Gauntlets collected · Manage after the match" | 3 | S | built (828852f) |
| DF-2 | Gear on the ground gets its name in its rarity's colour; a boss's trophy gets an edge arrow | 3 | S | built (7cac330) |
| DF-3 | Camp shows no gear: add a row of eight slot boxes (rarity frame, icon, tooltip) to the hero header | 3 | M | built (338b0fd) |
| DF-4 | Identification lands like a tooltip refresh: stagger the revealed affixes, with a cue per line and a legendary flourish | 3 | M | built (338b0fd) |
| DF-5 | Collected Gear: green up / red down arrows on each stat line say what equipping the find does | 3 | S | built (338b0fd) |
| DF-6 | Champion and lord affixes have no tell beyond a colour: give Swift, Brutal, Stoneskin and Vampiric each a body tell (no words, no new HUD) | 3 | M | built (2dc0b57), no Stoneskin pitch |
| DF-7 | Blue gear has 3-4 names per slot: over half of all enchanted helms are "Barbute of Vigor" | 3 | S | built (7773df2) |
| DF-8 | The merchant has no gamble: add a Sealed Casket that opens as a champion's chest | 3 | S | built (828852f) |
| DF-9 | Bug: a ranged hero's weapon drop lies on the crypt floor as a sword, then is a bow on the reward screen | 2 | S | built (44b4a93) |
| DF-10 | Owner decides: the account-wide identification price rises without end (10 gold x every identification ever made), so looking at a blue item ends up costing more than selling it blind | 3 | S | owner |
| DF-11 | Owner: the night's bosses drop no gear in Survival and Ranked; only crypt lords do | 3 | M | owner |
| DF-12 | Owner: the legendary names already form families; a small bonus for two or three of one family worn | 2 | M | owner |
| DF-13 | Owner decides: bring a boss's title, a lord's crypt and a champion's affix back as the second line of the arrival card/banner only | 2 | S | owner |

## Combat feel

The reward side meets the standard: pixel shatter, slot-light damage numbers, slow-motion falls. The danger and weight sides do not. A wound shows the same faint way whether it takes 1% or 40% of health (+20/255 red at the edge for 0.17 s, under 2 px of shake). At 20% health the near-death look adds only 4-11/255 of red, and the heartbeat is a 70 Hz sine most speakers cannot play. The hero's blows never move the camera or stop the world (0% shaken frames at 36-53 kills/s). Champions die like big chaff, and crypt hand strikes feel like auto-fire. At scale, the gem chime sits pinned at its top pitch for 40-86% of pickups from minute 3. Skeleton and slime deaths bypass the sound limiter: 40 slimes in one frame pushed the master compressor to -7.8 dB.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| CF-1 | A big wound is told the same faint way as a nibble; the hero's own bar shows no loss | 4 | M | built (2dc0b57) |
| CF-2 | Near death is almost invisible and, on small speakers, inaudible | 4 | S | built (2dc0b57) |
| CF-3 | Past its 24-gem climb the gem chime sits on one shrill note for most of the night; let it roll, and give red and gold gems a bell | 3 | S | built (e9b6249) |
| CF-4 | A champion's fall gets a beat of its own: a short world-stop, a jolt, a gold beam and its own bell | 3 | M | built (e9b6249) |
| CF-5 | Monsters burst the same way whatever killed them: throw the pieces along the killing blow, harder for a crit or an overkill | 3 | S | built (2dc0b57) |
| CF-6 | Bug: skeleton and slime death sounds ('bones', 'goo') skip the sound limiter | 3 | S | built (8694805) |
| CF-7 | A hand-struck crypt blow that lands gets no weight: add a once-per-press hit stop, 1px kick and low knock (browser only) | 3 | S | built (e9b6249) |
| CF-8 | The hero's own heavy blows never move the camera (owner option: one small, gated jolt) | 2 | S | owner |
| CF-9 | The ultimate coming ready is shown only on the corner orb: add a burst and a READY ring at the hero | 3 | S | built (2dc0b57) |
| CF-10 | Piles of soul gems bloom to white and wash out the monsters standing in them: give the small gems a shared glow budget | 3 | S | built (828852f) |
| CF-11 | Armor that turns most of a blow rings and sparks (at most about twice a second) | 2 | S | built (2dc0b57) |
| CF-12 | Music closes in when the hero is near death (owner's ear; spec ready, off by default) | 2 | S | owner |
| CF-13 | Under steady fire a boss is a blank white silhouette for up to a quarter of the fight | 2 | S | built (0468408), draw side only |

## Animation

Heroes (16-frame gaits matched to ground speed, authored falls), boss kits (84-94 frame sheets), pickups, the level-up deal and the HUD are at the standard. The moments around them are thin. A boss under a mid-game build is a white silhouette about 40% of the time (a crypt lord up to 70%), which hides his wind-up poses. A taken level-up card vanishes on the frame it is taken. A chest "opens" by swapping to a near-identical frame. Bosses vanish on the kill frame with no fall of their own. The wind-up tint does not read on red or orange foes (Cultist, Hellhound). The biggest Diablo gap, a hero who never strikes in the field, comes from an owner rule, so AN-9 was dropped.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| AN-1 | A boss or crypt lord under fire is a blank white silhouette 40-70% of the time, hiding his art and his wind-up poses | 4 | S | built (0468408) |
| AN-2 | Taking a level-up card has no follow-through: show the pick landing in its build cell, and a ring on the hero | 3 | M | built (e9b6249), with CB-3 |
| AN-3 | The chest never visibly opens: give it a three-frame lid, a squash-and-pop, and gold that is gold on every tier | 4 | M | built (4d6f70a) |
| AN-4 | Bosses and crypt lords have no fall: the body vanishes on the kill frame. Add a draw-only BossFall (held, flickering, then sinking into the ground) | 3 | M | built (2dc0b57) |
| AN-5 | The wind-up tell does not read on red and orange foes (Cultist, Hellhound): add a pale pulse on any body colour, a gathering mote for frameless casters, and a small rear-back for chargers | 3 | S | built (0468408) |
| AN-6 | Azgaroth's fire volley has no wind-up on his body: show his wing downstroke in the last 0.25 s of the cooldown | 2 | S | built (0468408), as a real wind-up cast |
| AN-7 | The evolution ceremony holds a still picture for 1.1 s: let the hero breathe, the icon float and twinkle, the name pop in | 3 | S | built (4d6f70a) |
| AN-8 | Reward reels stop dead: give the landing a clunk (dip, punch, white wash, glints on rare finds) | 3 | S | built (4d6f70a) |
| AN-9 | The hero never strikes in the field: his body idles while his sword cuts | 5 | S | dropped |
| AN-10 | A run opens as a hard cut to the lit field, and the level-up, chest and pause dims snap on at full strength | 2 | S | built (4d6f70a) |
| AN-11 | Stopping glides: after the key is released the hero slides 3.5-6 world px in his standing pose; let him step out the coast instead | 2 | S | built (20e0f18) |
| AN-12 | Ea-nasir skates: his steps cover a quarter of the ground he travels (hero and crypt merchant boss) | 2 | S | built (20e0f18), boss still slides |

## Bosses and set pieces

The arrival (stir, recoil, music cut, name card, bar slam), the coloured death blast and the boss chest reveal are solid. Fairness is not. Every warned blow and boss bolt is tuned in Elite's seconds, while Normal and Veteran slow only walking. From melee range, the Bone King's nova, the Butcher's slam, Hrimgar's stamp and Azgaroth's nova cannot be escaped at human reaction time on the easier tiers (measured). Set pieces lose weight at the edges: a level-up can open over a name card, two of four kits change phase in silence, the trophy has no ceremony, and the win is a small banner while the horde evaporates in under a second. The final boss is the quickest kill: a median 28 s on Veteran full Armory against 69 s for the mid boss.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| BS-1 | Warned boss blows keep Elite's fuse on Normal and Veteran, where the hero walks 44% / 20% slower: stretch the warnings by the difficulty's pace | 3 | M | built (0468408) |
| BS-2 | A level-up, chest or pause can open over a boss's stir and name card, which then play out unseen | 3 | S | built (828852f) |
| BS-3 | Stage the win in the world: the sunrise sweeps the field east to west and burns the horde as it passes, under a big DAWN BREAKS logo with a live count | 4 | M | built (e9b6249) |
| BS-4 | Bone King and Lich kits (5 of 8 bosses) change phase in silence, and no boss looks different once enraged | 3 | M | built (2dc0b57) |
| BS-5 | Warn the three unwarned aimed fans: Azgaroth's firebolt fan and the Pharaoh's and Pit Lord's phase-2 fan get 0.45 s of red lanes with locked aim | 3 | M | built (0468408) |
| BS-6 | Say which boss is the final one, and what is left of the night when a boss falls (copy only) | 2 | S | built (e9b6249) |
| BS-7 | The boss stir says 'in the dark' at noon on the two day maps and prints onto a banner's sub-line | 2 | S | built (e9b6249) |
| BS-8 | A boss's loot lands as one small pile instead of a fountain | 3 | S | built (828852f), marker in 7cac330 |
| BS-9 | The boss trophy screen has no ceremony: static cards, no open sound, a plain 'pick' on the run's rarest choice | 3 | M | built (828852f), ceremony in ce81805 |
| BS-10 | The last ten seconds of a won night: a rising tick each second and a white blink of the (still small) clock | 2 | S | built (e9b6249) |
| BS-11 | A boss enters 30 px beyond the screen: glow the edge he comes from while his name card is up, with a second ring inside the bars and a short flash | 2 | S | built (e9b6249) |
| BS-12 | The Darkwood's final boss is its quickest kill; the mid boss is the long fight (owner's numbers) | 3 | S | owner |
| BS-13 | Owner decides: bring back a wide named boss bar under the clock, and the boss's title on his arrival card (both removed on purpose on 13 November) | 3 | M | owner |

## Modes

The other modes are sound underneath: no softlock in 100+ bot games and scripted walks. Their goals and pacing are uneven. The Dungeon Run's objective (seal %, "strike it") is computed every frame and drawn nowhere since 13 November, so each floor is a 4-5 minute wait. A crypt lord has a fixed 4,320 health (14,400 on Elite). The crypt bot needs 27-67 s per lord with the Ranger, 80-86 s with the Knight, and 150-277 s with the Sorcerer, Shadow, Paladin, Druid and Berserker. The Knight's aim cue reaches twice as far as his blade. One step up the entry stairs mid-fight seals a crypt for good, side rooms hold nothing, and the 0:00 crypt hands out +16 levels or more with the clock stopped. Ranked and the Daily Night hide their own hooks. The Elite spread is wide: with the full Armory the Sorcerer lasts 37 min in Ranked against the Footman's 1:13, Dungeon wins are Sorcerer 3/4 and Necromancer 0/4, and guardians die in 4-48 s.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| MO-1 | Dungeon Run never shows its goal: teach the seal with banners and show its % on the frozen guardian (top HUD stays clock-only) | 4 | M | built (7cac330), SEAL line under the clock: owner |
| MO-2 | Crypt lords take 2-3x longer than the Knight's for the Paladin, Druid, Berserker, Shadow, Ea-nasir (and the L1 Sorcerer): give those six signatures a lord-only 'by hand' factor up to the Knight's pace | 4 | M | built (f586df2), four of the six |
| MO-3 | One step up the entry stairs during a fight leaves the crypt and seals it for good: make leaving a held push with a prompt, like entering | 4 | S | built (7cac330) |
| MO-4 | Knight's crypt strike aims at foes his sideways swing cannot land on: prefer a landable foe, and say STEP BESIDE IT when there is none | 3 | S | built (2dc0b57) |
| MO-5 | In crypts the hand-struck Longsword still swings sideways only, while every recruit blade swings at the foe struck at (owner decides: rule 16) | 3 | M | owner |
| MO-6 | Crypt side rooms hold nothing worth the detour: one sleeping hoard keeper (a champion carrying a chest) per crypt | 3 | M | built (2dc0b57) |
| MO-7 | The start crypt pays +21 levels at 0:00 with the clock stopped (one lord = L16, two = L22): the strongest opening in the game, and no balance pass has measured it | 4 | S | owner |
| MO-8 | Climbing out of a cleared crypt gets the same 'The crypt is sealed' title as abandoning it: give the clear its own gold banner with a tally and a fanfare | 2 | S | built (828852f) |
| MO-9 | The Daily Night is reachable only through RECORDS, and a sworn night never names its oaths once it starts | 3 | S | built (828852f), title button in 8efd94b |
| MO-10 | Ranked shows a bare clock (no best to chase, no rank held) and a crypt shows no lords count: owner removed these on purpose, ask before restoring | 2 | S | owner |
| MO-11 | Dungeon guardians fall in seconds: the Lord of Cinders, the run's finale, lasts 3-48 s | 3 | M | built (f586df2), fights still short of the target |
| MO-12 | Gold found in a Dungeon Run cannot be spent there: a merchant at the foot of the stairs on floors 2 and 3 | 3 | S | owner |
| MO-13 | Every crypt lord is a ranged kiter: a third, melee lord (Crypt Warden) for the owner to decide, with its own pace and look | 2 | L | owner |
| MO-14 | A lord and a ranged hero can stand off across a wall corner: both 'see' each other, every shot from both dies on the corner | 2 | S | built (2dc0b57) |

## HUD and readability

The hero disappears exactly when the player most needs to see him. Under sustained contact he is a white silhouette or at 45% alpha most of the time: he shows in his own colours on only 30% of frames on Elite at 5:00, and 58% on Veteran at 8:00. This happens in a horde that also flashes white, and his locator ring is a 1 px ellipse hidden under his boots. Hurt and low-health feedback is flat: a rat nibble and a boss slam both add +5 to +12 of red at the edge, and at 18% health by day there is no visible warning. Damage numbers are drawn over enemy shots. Night visibility, telegraph outlines, the fury orb, the XP bar, edge markers and the phone layout all read well at 1280x720, 1920x1080 and on phone. The rest are small collisions and oversized routine banners.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| HR-1 | A struck hero turns into a white silhouette and blinks half-transparent for ~80% of every 0.22 s hit cycle, vanishing among white-flashed monsters; tint him red and blink only on long invulnerability | 4 | S | built (2dc0b57) |
| HR-2 | The hero's locator ring is drawn but hidden under his own boots and health bar | 3 | S | built (2dc0b57) |
| HR-3 | Being hurt and being nearly dead barely show on screen, and every blow looks the same | 4 | M | built (2dc0b57) |
| HR-4 | Draw the foes' shots and warning outlines over the damage numbers, not under them | 3 | S | built (828852f) |
| HR-5 | Edge markers land on the boss's name and health bar; a champion's name can cross the hero's foot bar | 2 | S | built (7cac330), champion name in part |
| HR-6 | Two stacked banners run down onto the hero's head; stack them upward instead (quiet tier left to the owner) | 2 | S | built (7cac330), quiet tier: owner |
| HR-7 | A boss under fire is a white silhouette for a fifth to a third of the fight, wind-ups included: lay its hit flash over it instead, pulsed, in draw only | 3 | S | built (0468408) |
| HR-8 | Touch only: a small health bar top-left, clear of the steering hand, and a bigger pause button | 2 | S | built (e9b6249) |
| HR-9 | A boss off the screen (or with only his head off it) shows no health | 3 | S | built (7cac330) |
| HR-10 | README and a test title still promise a NIGHTMARE tag beside the clock that the simplified HUD no longer draws | 1 | S | built (7cac330), plate and tag: owner |
| HR-11 | Gold is never shown during play (owner removed the counter on 13 Nov; proposal: a tally that appears only while gold is rising) | 2 | S | owner |
| HR-12 | In a thick late-game pack every struck foe turns fully white at once, so the ring round the hero is one white sheet; make the hit flash crowd-aware in draw | 3 | S | built (2dc0b57) |

## Menus and UX

One root-cause bug: when a button press changes screen, the old screen's ui.end() runs in the same frame and throws away the new screen's focus. With keys or a pad, RETURN TO CAMP after a Sorcerer run comes back on the Knight. After a Knight run on Elite, the next PLAY sets the difficulty to Normal, saves it and starts on Normal. The designed three-press way back into play takes 5 Enters, and a fresh session takes 7 Enters from the title. Also measured: one Enter or pad A skips the intro, Left from ELITE lands on OATHS, the arrows skip FULLSCREEN and EFFECTS PRESETS, the Daily Night is buried under Records, and phone menu buttons are 17-23 CSS px tall. Level-up, chest, pause and results are in good shape. The Equipment text dialogs are the weakest screen for a Diablo feel. No real gamepad was driven.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| MX-1 | A screen change from a button press loses the new screen's focus: the hero and the difficulty change silently on the way back into a run | 5 | S | built (44747dc) |
| MX-2 | The intro: walking keys move the menu focus between SKIP INTRO and II (with a tick each time), and Enter or pad A skips the intro at once | 4 | S | built (44747dc) |
| MX-3 | Title to play takes 7 Enters; cut the trial screen's two focus hops (7 -> 5) | 3 | S | built (8efd94b) |
| MX-4 | Menus forget where you came from: BACK always lands on START RUN, UPGRADES after a run drops you at the title, and each session opens on the Knight | 2 | S | built (44747dc) |
| MX-5 | The Daily Night is buried under RECORDS: nothing on the title says it exists, and it cannot be played with a hero of your choice | 3 | M | built (8efd94b) |
| MX-6 | PLAY AGAIN on the results: same hero, trial and difficulty, straight into a new run | 4 | S | dropped |
| MX-7 | Challenge step: sideways arrows leave their row (Left from ELITE lands on OATHS; Left from OATHS or the Nightmare box silently changes the difficulty), and on an upright phone OATHS sits on the Nightmare box | 3 | S | built (44747dc) |
| MX-8 | Equipment and Inventory: icon cells instead of a spaced text list, no paging, and dialogs that open on the useful button instead of BACK | 4 | M | built (338b0fd) |
| MX-9 | The Armory's list shows no prices, and its three groups (Power, Survival, Preparation) have no headings | 3 | S | built (8efd94b) |
| MX-10 | Options: FULLSCREEN and EFFECTS PRESETS are skipped by the arrows, and Left/Right between them jumps elsewhere | 2 | S | built (8efd94b) |
| MX-11 | Records tabs do not follow the focus, Q/E and the shoulders do nothing there, and 'No record' is as gold as a record | 2 | S | built (8efd94b) |
| MX-12 | On a phone every menu button is 17-20 CSS px tall: add touch tap slop, and taller pause and oath rows | 2 | M | built (44747dc), not Options |
| MX-13 | Trophy, altar and merchant cards ignore the number keys, and a merchant you cannot afford opens on a ware that only says no | 2 | S | built (ce81805) |
| MX-14 | On most desktop screens the title's NEXT goal is cut off mid-word | 2 | S | built (8efd94b) |

## Audio

The reward ladder is in sensible order when each cue plays alone, frequent sounds are rate-limited, the music ducks under jackpots, and mute is honoured. The cues the player needs in a fight sit under the combat noise. Measured through the real audio chain (Veteran Knight at 6:00, 150-450 foes, 22 s): the effects bus averages -22.1 dB RMS with -8 dB peaks. Against that, ultimate-ready plays at -28.0, the hero's wound at -26.1, the heartbeat at -28.1, a rare find at -35.9 and an enemy shot at -45.4. Confirmed bugs: an early press on a chest skips the evolution ceremony and its stinger, a second Epic or Legendary on the reels is silent, and skeleton deaths have no voice limit (a Holy Relic over 114 foes scheduled 57 oscillators for 19 skeletons in one frame). Level-up cards have no flip or gold-card sound. The win bell is 5.5 dB quieter than a boss kill. Every recipe is unheard and needs a pass by ear.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| AU-1 | Combat sounds get a bus of their own that dips 6 dB under the reward and danger cues measured below the combat bed | 3 | S | built (8694805) |
| AU-2 | Level-up cards flip, show gold, come four at a time and get taken with no sound of their own | 3 | S | built (8694805), wired in 4d6f70a |
| AU-3 | A first press on an evolving chest lands on the evolution's flash and stinger instead of skipping them | 3 | S | built (4d6f70a) |
| AU-4 | Winning a night gets one shared bell, 5.5 dB quieter than a boss kill: give the win its own fanfare | 3 | S | built (e9b6249) |
| AU-5 | Wounds, enemy shots, charges, small pickups and snow steps are too quiet to hear in combat; a rat bite and a boss slam sound the same | 3 | S | built (2dc0b57) |
| AU-6 | Low-health heartbeat: audible on small speakers, tightens as death nears, and the dying boss gets a beat of its own | 3 | S | built (2dc0b57) |
| AU-7 | Reward sounds grow with what was won: red/gold gems, gold piles, the chest lid by tier, a NEW item, an Armory upgrade's last rank | 3 | S | built (e9b6249) |
| AU-8 | Skeleton and slime deaths have no voice limit: a screen-wide kill schedules dozens of oscillators in one frame | 2 | S | built (8694805), 'heal' not limited |
| AU-9 | Spoils reels: a second Epic or Legendary on a page lands silent, Enchanted sounds like Common, and an Epic/Legendary landing in a run does not duck the music | 2 | S | built (8694805) |
| AU-10 | Borrowed sounds: the Shaman's rally plays the hero's heal chime, the Gem Eater the gem ding, the thief a coin, a champion the charger's whoosh, a boon the fury-orb tick | 3 | S | built (8694805), wired in 44b4a93, ce81805 |
| AU-11 | Reactions (Shatter above all) and a buff running out are silent; ten ultimates share one identical launch sound | 2 | S | built (2dc0b57) |
| AU-12 | Prime the boss piece while the boss stirs, so the music slam lands with the name card on hosted builds | 2 | S | built (2dc0b57) |
| AU-13 | Music and all sound keep playing when the tab is hidden and the run has paused | 2 | S | built (8694805) |
| AU-14 | Owner decides: music sits well under the effects, the title screen plays near -37 LUFS, and the default battle track is a 26.5 s loop | 3 | S | owner |

## Performance

On the owner's PC (Ryzen 7 7735HS, Radeon iGPU, Chrome 158, 1920x1080), real frames measured as follows. Normal at 4:45 with about 290 monsters: 13.5 ms median (p95 22-25 ms). Elite Nightmare at 7:30 with max Armory and 748 on screen: 38.6 ms (update 4.3 + draw 33.2), about 24 fps. The 2,500 cap with the horde on the hero: 89 ms (update 25 + draw 60), 11 fps. The limit is Chrome's per-call canvas cost, about 7 microseconds a drawImage, times five blits per monster; 60 fps at 750 on screen would need a batched (WebGL) horde renderer. Three cheap fixes matter most. The frozen world is fully redrawn under every reward screen. First-use shader compiles freeze the game 170-390 ms twice around the first level-up. Crowd separation costs 20 ms and 8.75 MB of garbage a frame when the horde bunches up (a measured rewrite is bit-identical on 2,307 foes).

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| PF-1 | The frozen world is redrawn in full under every level-up, chest, merchant, pause and results screen | 5 | S | built (4d6f70a) |
| PF-2 | First-use GPU shader compiles freeze the game 170-390 ms, twice around the first level-up | 4 | M | built (a7c9514) |
| PF-3 | Crowd separation costs 20 ms and 8.75 MB of garbage a frame when the horde bunches up | 4 | S | built (e044759) |
| PF-4 | Every on-screen monster is drawn a second time just to build the weapons mask | 3 | M | owner (changes night layering) |
| PF-5 | The renderer cannot show the horde the cap allows; a draw-only detail governor needs the owner | 4 | M | owner |
| PF-6 | Every sprite frame is its own canvas; one atlas for the horde cuts blit cost by about 27% | 3 | L | skipped: built, measured no faster, taken out |
| PF-7 | Damage numbers build up to three new canvases for almost every number | 3 | M | built (e044759) |
| PF-8 | Gem Eaters scan every pickup every frame and allocate arrays as they go | 2 | S | built (44b4a93) |
| PF-9 | Small per-monster work repeated in draw: frameIndex three times, contexts fetched every frame | 2 | S | built (2dc0b57) |
| PF-10 | Per-frame garbage outside the crowd code: query arrays, evolvable(), option objects | 2 | M | owner (risk against impact 2) |
| PF-11 | No tool measures real frames, the cap or the first-use stalls | 2 | S | built (fd332f7) |

## Bugs: game systems

No crash, NaN, shared hit channel, stuck slow motion or orphaned effect turned up in 56 fuzzed headless runs. Those runs covered all 22 heroes, all five maps, Dungeon and Ranked, with forced crypts, strikes, ultimates and trophy, altar and stall cards. A three-floor Dungeon Run completes for four heroes. Nine bugs sit at the seams between the 21 November features (merchant, fusions, trophies, altar, boons) and older systems, all reproduced headless. None freezes the game. The worst two cost the player an unlock the game has just told him is "yours when this run ends". All are small fixes, with no new Math.random in an update path and no new save field.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| BG-1 | Gold spent at the merchant's stall un-earns the "Pick up N gold in a run" unlocks and breaks the mid-run "yours when this run ends" banner | 3 | S | built (e9b6249) |
| BG-2 | A fusion erases its two evolutions from the run report: relic knowledge and the Chain Lightning lock are lost | 3 | S | built (828852f) |
| BG-3 | A boss's trophy vanishes once the hero is 1,400 px away; its chest beside it stays | 2 | S | built (828852f), arrow in 7cac330 |
| BG-4 | Hallowed Aegis (a fusion) keeps its blades and holy ground fighting inside crypts | 2 | S | built (828852f) |
| BG-5 | Merchant, altar and trophy cards are built at touch but shown after the level-up/chest queued before them: a stale Whetstone or Polish takes gold and gives nothing | 2 | S | built (828852f) |
| BG-6 | Crypt hand strike: Paladin, Druid and Gravebinder lose the full cooldown on a strike with no foe in reach; Smite picks (and wakes) foes behind crypt walls | 2 | S | built (7773df2) |
| BG-7 | A fusion's burn and bleed take the hero's might (and fury, brand, bane, rage) twice | 2 | S | built (828852f) |
| BG-8 | The Frost-Bound Sigil (and a fusion's freeze mark) freezes crypt lords solid; every other hold in the game only slows a lord | 2 | S | built (828852f) |
| BG-9 | Under the Hollow Crown nothing can evolve, yet cards and the pause screen still promise an evolution | 1 | S | built (e9b6249) |

## Bugs: world

The world is sound. The walkable ground of all five maps was flood-filled, and 1,200 crypts and 900 Dungeon floors were built, all with every target reachable. God-mode bot nights went to victory on every map, plus a full Dungeon Run, and Ranked was checked to 37 minutes. The faults are in the newest layer (21 November: pressure kinds, map-boss mechanics, the merchant) and one old crypt rule. Worst: one frame of walking up across the first room ends a crypt for good. The merchant opens a modal on your path and is used up even when you can afford nothing. Shamans haste and heal the Gilded Thief, which breaks rule 3, and ring the hero's heal chime 1-3 times a second for the second half of every night. In god-bot nights, Gem Eaters ate 52k-268k XP of gems before giving it back.

| ID | Title | Impact | Size | Status |
|---|---|---|---|---|
| BW-1 | One frame of walking up across the first room's stairs ends a crypt for good | 4 | S | built (7cac330) |
| BW-2 | The merchant's stall opens a modal on your path and is used up by a touch, even with nothing affordable | 4 | S | built (828852f) |
| BW-3 | Shamans haste and heal the Gilded Thief: it outruns the hero (breaks standing rule 3) | 3 | S | built (828852f) |
| BW-4 | Every Shaman rally plays the hero's own heal chime, unthrottled and from off screen; Gem Eaters borrow the gem pickup sound | 3 | S | built (44b4a93) |
| BW-5 | In Ranked the next lord arrives the frame after an overdue one falls, over his death beat | 3 | S | built (828852f) |
| BW-6 | The Fae Thread stops at 14:00 while the Thorn Queen fight goes on, removing her counterplay | 3 | S | built (7773df2) |
| BW-7 | A Gem Eater shows nothing of what it has eaten | 3 | M | built (35a1bb9), no gem over a champion |
| BW-8 | A map boss's quicksand or ice leaks across a crypt visit: invisible, permanent, right at the crypt's door | 2 | S | built (828852f) |
| BW-9 | An unwarned jolt can be a stream of 30 to 480 Gem Eaters | 2 | S | built (f586df2) |
| BW-10 | A Gem Eater let go off screen takes the gems it ate with it | 2 | S | built (828852f) |
| BW-11 | The last boss leaves a trophy whose boons can no longer do anything | 2 | S | built (828852f) |
| BW-12 | Two waves land to the second on the first boss's arrival and on the Wraith ring | 3 | S | owner |
