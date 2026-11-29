# What is still left · 29 November 2026

This note follows on from `reviews/2026-11-29-gameplay-review.md` (210 findings) and `reviews/2026-11-29-action-plan.md` (the findings grouped, G1 to G33). It says what was built today, what you decided, and what is still open. Ids are the review's, and G numbers are the plan's.

**Update, later on 29 November:**
- Section 4's bugs are built, except the ones skipped: the two-tab save (L9-09, L9-X1), gems after dawn (L9-08, J4-09), and what was judged not a bug (L8-13, L8-04, J6-06).
- From section 5, these are built:
  - the Dungeon seal line (J6-01 display);
  - far-crypt, hazard and foe hints (L6-01, L6-04, L5-09);
  - relic slots (J4-02);
  - a Codex EVOLUTIONS tab (J4-03);
  - a Controls page read from the real keys (L8-08, J4-05);
  - save to and load from a file (L7-01);
  - one card-words pass.
- The sword-aim item (J1-01, J5-07) was skipped by your choice.
- Sections 6 and 7 were skipped by your choice.

Nothing was run, as your standing rule says: no tests, bots, headless runs or browsers. The tests were updated to the new rules, and CI will be the first to run them.

## 1. Built today

### Batch 1: quick bugs

| Id | What changed | Where |
| --- | --- | --- |
| L3-04 | Blood Pact heals 0.2% of health a kill, as its card says. Before, it healed 0.002 HP. | `game/game.js` |
| L8-01 | Touch: a steering thumb held through a level-up, chest or pause steers again when it moves. Only that same finger is taken back. | `engine/input.js`, `ui/gamescreen.js` |
| L8-05, L1-08 | Touch: a second finger held down in a crypt keeps striking, as a held X does. The words "Tap a second finger" are still true, so they are unchanged. | `engine/input.js` |
| L8-02 | Leaving fullscreen pauses the run. The itch.io frame's own button is caught by a large shrink of the window. | `engine/input.js` |
| L8-12 | A gamepad that drops out mid-run pauses the run. | `engine/input.js` |
| L2-X1 | Nightmare kill credit divides by the stream's real ×6 after 1:00, not ×3. | `shared/population.js`, `game.js`, `profile.js` |
| L9-03 | A Dungeon win counts from 1:30 of play, not 4:00. Old saves keep their 4:00 credit. | `shared/profile.js` |
| L9-06 | No false "NEW RECORD · TIME" at every dawn. | `game/game.js` |
| L6-06 | The Abyss brings about 4 shrines into play, not about 14, so there are no longer some 18 edge arrows. | `topology/plates.js`, `forest.js` |
| L6-X4 | With Options > WEATHER off, the duststorm's haze stays. Only the blowing grains go. | `hazards/haze.js`, README |
| J1-02 (part) | A failed load now says "THE GAME COULD NOT LOAD. RELOAD THE PAGE" instead of torches forever. | `js/boot-guard.js` (new), `index.html` |
| L7-05 (words) | The demo says its progress stays in the demo. Its Dungeon-only goals (Grave Hollow, Quartermaster) say "Available in the full game". | `shared/demo.js`, `profile.js`, `hero-selection.js` |

### Your three decisions

| Your call | What changed |
| --- | --- |
| **Q3: any hero's time recruits the next** (L4-01, L7-03) | One run of the next recruit's bar with any hero brings him in, one a run, in the same order. The hero card, the NEXT line, the results bar, the JOURNEY page and README say "with any hero". Old saves are not re-read under the new rule, so nobody wakes up with 22 heroes. |
| **Q3(d): a win opens the Dungeon** (L7-10) | A night won with any hero opens the Dungeon. Before, only the Necromancer's did. The Dungeon's own ladder (Knight first, then each clear brings the next) and Ranked's gate are unchanged. |
| **Q4: Normal's walk** (J4-01) | Normal moves at 0.68 of the game's speed instead of 0.56: 15% slower than Veteran, not 30%. The hero and the monsters both speed up, and the monsters are still 10% slower again. When Normal should first be winnable was left alone, as you said. |
| **Q5: warned boss blows** (L1-01, L1-X1) | You asked for the higher-quality approach. In well-made action games, a warned attack is a promise: if you stand in the circle when it lands, it hits. A bat's bite should not cancel it. So a boss's warned blow (slam, sweep, stamp, nova, meteor, hedge, fault) now lands through the 0.22 s grace a bite opened. A dodge, a ward, a leap, a revival or the Shadow Dance still protects. Two warned blows still cannot land in one grace, so overlapping meteors don't stack. The hedge, the fault and the Bloater's gas now try again on the next frame when a tick is refused, instead of losing it. Boss fights get somewhat harder. The rest is unchanged: one bite per 0.22 s however many foes touch (L1-02 kept). |

New tests: `test/warned-blows.test.js`. Changed tests: the Blood Pact heal, touch steering after an overlay, the held strike, the Nightmare credit, the haze with weather off, Normal's pace, and the any-hero chain and Dungeon gate.

**Risks to watch when CI runs:** seeded tests on Normal (the pace change), seeded boss and Bloater fights (blows that used to be voided now land), and any test that expected the Dungeon to stay shut after a non-Necromancer win.

## 2. The polish branch: on hold

You asked what it is. It is not graphics. It is the 22–24 November "likeability pass": 177 small fixes, on a local branch `polish-2026-11-22` that was never merged. It covers:

- **Presentation:** HUD, hints, menus, the seal display, banners, the dawn and its fanfare.
- **Run flow:** fewer extra presses after a fall, a bigger first-night purse, a first-runs strongbox, unlock bounties.
- **Recruit balance:** recruit signature weapons ×1.8–6.7, the Necromancer buffed, the Ranger cut to 70 health.
- **Speed:** the GPU horde batch (WebGL2).

Leaving it alone means:

- The plan's "wait for the merge" items can now be done on main. The cost is a harder merge later, if you ever merge. These are L4-02, J2-01, J3-04, J3-05, L9-01, L8-07 and most of batch 3 below.
- Anything the branch already fixed is still broken on main. It fully fixes 4 findings and partly fixes 26: L5-X1, L5-X2, L6-X1 and L8-X1 in full, and parts of L2-01, L2-08, L2-09, L2-13, J6-01, J1-01, J4-08, L8-10, J3-02, J4-06 and L7-04. Those parts would have to be rebuilt on main.
- G1 (the merge itself, L2-11, L5-06, L1-05, L4-04, L7-04, J5-02) waits.

## 3. Skipped: work that needed measurements

You said to skip the bot runs. These items were meant to be set with `tools/dps.mjs` or a bot. They can still be done by judgment, but the numbers would be guesses, and the weapon bands (rule 15) would not be checked:

| Id | What it needed the measurement for |
| --- | --- |
| J5-02 | Whether the branch's 70-health Ranger is fair (only matters if the branch is merged) |
| L1-05, L4-04 | The Sentinel's damage on the branch's recruit template (only if merged) |
| J2-08, J2-02, J2-10, J2-09 (G12) | Weapons that lose hits. Fixing them raises their damage, so their bands would need re-scoring. |
| J3-03, J3-06, L3-08, L3-X1 (G13) | Stat caps against the bands |
| J2-05 | The Necromancer's skeleton knight swing speed and Legion's damage |
| L3-06 | Whether the Purse of Gold needs a cap |
| L7-08 | Gear presets for the bot, before any armor cap |
| L2-14 | When full-Armory heroes fall in Ranked past dawn |
| J1-02 (rest) | How slow a cold load is, before making sprite decoding lazy |
| J7-01 | Nanni's prices on the loot branch |

My suggestion: leave these until you want a balance pass, then allow one measurement session for all of them at once.

## 4. Left: clear bugs, no decision needed

These are real defects with no rule of yours in the way. Each is S effort (under an hour) unless marked.

**Cards and kits that are quietly wrong**
- L3-03: Hellfire deals frost, so it never scalds. Make it fire.
- J3-04, J3-05: a legendary's weapon-rank grant shows the wrong card text, and can lock an evolution for the run.
- L4-02: minions ignore the game's speed (on Elite a skeleton walks at 60% of its master's pace).
- J2-01: Meteor Storm struck by hand in a crypt rains through walls and wakes rooms.
- J2-07, L3-09: in crypts, minions go for sleeping foes, and the Shadow's hand strike flies as a ring instead of at the target.
- J2-11 (part): Overcharge sinks into weapons with no damage stat.
- J3-08, L3-07 (part): dead cards and wares offered when they can do nothing.

**Run flow**
- L1-09: the ultimate's launch immunity ends before the launch does.
- L1-11: the hurt burst comes from the wrong side.
- J4-08: after a fall, Enter or A should go straight to the results.
- L9-09, L9-X1: two open tabs can each save the same run.
- L2-10: Nightmare's head start ignores its own doubling.
- L2-12, L9-02: the spawner loses fractions of a monster each frame at high frame rates.
- L9-08, J4-09: after dawn, gems give no experience, but the heartbeat and pickups behave as if they did.
- L5-12, L5-07: frozen Shamans still rally, and rally targets ignore other rallies.

**Records, saves, menus**
- L9-01: Ranked, where one living lord blocks every later lord.
- L6-X2, L5-05 (Ranked half): a lord left far behind in Ranked.
- L8-07, L7-12 (M): the Records tables overprint with 23 heroes.
- L7-15, L8-X2, L8-11: a reset leaves the difficulty, oaths, hints and history behind.
- L7-X1: "COPIED" shows even when the copy failed.
- J1-05: the Daily is offered before the player has won anything.
- L7-13 (part): the Daily's words for a quit and for a locked map.
- L8-13: Epic and Legendary gear sells without a confirm.
- L8-04: the Codex on touch toggles on the first tap.
- J5-09: the two-key diagonal aim drops when releasing keys.

**Crypts and the Dungeon**
- J6-01 with L2-13: show the Dungeon seal and what breaks it, and set THAW.most to 0.5, your own 27 October "full thaw ≈ half the wait". The plan meant to reuse the branch's seal display, so on main it needs building (M).
- J6-04: a boss in rock can still cast on wall-crossing floors.
- L6-07: the way-out stairs can open in an awkward spot.
- J6-06: the spike row sits on the room's centre line.

## 5. Left: telling the player (words, hints, panels)

These change no balance, and each is S unless marked.

- **The seal and crypts:** J6-08 (floor 1 banner: "your weapons fight alone"), L6-01 (how far the nearest crypt is), J1-04 (the crypt hint: "your own weapon alone, struck by hand"), L7-09 (grade the gear behind a crypt door).
- **Hazards and foes:** L6-04 (hazard names on first meeting), L5-09 (first-meeting foe hints, a FOES Codex tab: M), L5-01 (the Bloater's gas rim), J2-04 ("held foes cannot strike").
- **Relics and evolutions:** J4-02 (relic slots "2/3" in the run), J4-03 (an EVOLUTIONS Codex tab: M), L3-13 and L4-06 (when the Phoenix Heart is offered), L3-12 (Exposed told), J3-07 (Scald's words), J3-02 (the Hourglass's words).
- **First runs:** J1-01, J5-07 (how the sword aims; the hero screen that said it is now skipped), J5-08 (facing-aimed weapons: "stand, and you keep it"), J1-06 (no reroll or banish line before you own them).
- **What a run tells:** L8-03 (power lines and health or armor on the pause), J4-06 (why a run had no boss or evolution), J4-07 and J1-07 (a pause line for the next recruit; the banners are Q15 below), L7-02 ("win a night to open the Frostfell" where the player plans).
- **Controls:** L8-08 (a Controls page built from the real bindings), J4-10 (mouse steering), L8-10 (Page Up/Down in long lists), J4-05 ("Map: Tab / M").
- **Words that don't match the code:** L4-10, J2-12, J3-10, J2-06, J2-03, L3-14, L4-07, L7-14 (one words pass), L8-09 (six missing glyphs in the font).
- **Records:** J6-09 (a best Dungeon time per hero).
- **Demo:** J1-03, J4-11 (counts of heroes won and recruited).
- **Save export:** L7-01 (save to and load from a file, M). No rule in the way.
- **Touch words:** "Hold a second finger" for the crypt strike, now that holding works.
- **The README sweep** (housekeeping list in the review).

## 6. Left: curve and balance (numbers)

No rule is in the way of these, but without measurements they are by judgment (section 3).

- **The night's opening:** L2-09 (the first bat batch to 1:30), L2-08 (goblins leave at 12:30). The 2:00 ×2.7 step (L2-01) was meant to come from the polish branch's PD-2 weights. With the branch on hold, it needs its own smoothing in `data/waves.js`.
- **Level-up cadence and fillers:** L3-01 (a fillers-only screen offers Overcharge by rule, not by dice). L2-03 (at most one card screen per 6 s) is Q6 below.
- **Crowd push:** L1-06, L6-13 (the crowd's 40 px/s push is not slowed with the tier's pace).
- **Crypts:** J6-03 (cap crypt pack health at the 5:00 value), L6-03 (no regeneration above entry health in crypts).
- **Cards:** L3-05 (the Vampire Fang's later ranks), J3-09 (Bulwark Seal), J5-10 (the Templar's seal reach).
- **Champions and pressure kinds:** L5-10 (a lord's Vampiric affix), J5-03 (Shaman rally after a hit).
- **Maps:** L6-09 (spawn points on lane maps), L6-14 (grove reach on three maps).
- **Blood Pact's allowance:** the heal now matches the card, but kill-heals share one 1%-a-second allowance, so Blood Pact still adds little for a Paladin.

## 7. Left: your calls

These are your remaining questions from the plan's questionnaire, with the ones you answered taken out. Each touches a rule of yours.

| Q | Question | Ids |
| --- | --- | --- |
| 3(c) | Sell the next recruit for N gold a bar-minute? A number, or no. | J4-04 |
| 6 | At most one card screen per 6 s, released at once for a boss, a floor's end or under half health? | L2-03 |
| 7 | Give Arrow Storm and Cataclysm a damage floor that grows with the night? A two-charge fury orb (plan says no)? | L1-03, L4-03, L4-X2, J5-05 |
| 8 | (a) A crypt lord locks its aim when its draw starts (plan says yes)? (b) Homing shots and boss volleys slow with the tier's pace? | L5-02, J6-02, L5-04 |
| 9 | Should a crypt lord pay his killer's next three levels? If not, should the start crypt stay shut until 1:00? | L2-05, L6-02 |
| 10 | (a) An evolution hint "Its relic is still locked" without naming it? (b) Relics share the five exclusion slots? | L3-02, L4-05, L3-11 |
| 11 | The Phoenix Heart with a full relic bar: offered while cursed copper is held, or as a swap? | L4-06, L3-13 |
| 12 | (a) Open the Sunscorch with the Lich? (b) A boss far behind stops casting? (c) Leash the Butcher kit? (d) The final boss fierce 60 s into overtime? | L2-06, L5-03, L5-05, L6-X3, L6-05, L5-08, L9-04 |
| 13 | (a) Warn before a tab closes mid-run? (b) Bank the run if the page is hidden during the death scene, dawn or the cleared panel? | L8-06, L7-06, L9-05 |
| 14 | Normal and the tiers: packs ×3? Normal's set pieces ×3 from the first boss? A Normal-only grace of 0.35 s? A pace floor for slow heroes? | L2-04, L2-07, L4-09, L2-02, L5-14 |
| 15 | Banners 60 s and 10 s before an unreached recruit mark? | J1-07, J4-07 |
| 16 | Rewards and gold: (a) a short chest screen when all draws are fillers, (b) a purse cap, (c) leave potions at full health, (d) urns always hold loot, (e) Greed on chest gold or reword it, (f) remove TRANSFER GEAR, (g) an identification price cap, (h) oaths that cost nothing are unswearable | L3-10, L3-06, L1-07, J5-04, J3-01, L9-07, L4-X1, L7-11, L7-07 |
| 17 | The Dungeon: (a) the hero's shots pass walls on Dungeon floors? (b) the side-room chest stays unless seen, and each shrine breaks a quarter of the seal? | L6-11, L9-10, J6-05 |
| 18 | (a) Holds only slow champions? (b) Piercing shots pass a Shieldbearer's block? | J2-13, L5-13 |
| 19 | May a legendary's grant name another class's signature or a locked weapon? | J3-11 |
| 20 | Crypt strike keys: add J/K and Z/C, show X alone, right click, rebinding? | L1-04, L6-08, L8-08, J4-10 |
| 21 | Keep the Whetstone and Polish with game-picked targets? | L3-07 |
| 22 | The Daily: seeded cards and chests with a fixed hero? | L3-15 |
| 23 | The demo: carry progress over, cap its Armory, Records, the trio and the ultimate lock, loot? | L7-05, L8-14, L4-08 |
| 24 | Late night: shrines re-arm after 180 s? Keep the fixed per-minute health and leave new late behaviours for later (plan says yes)? Retire Ram's Horn? | J5-01, L2-01, L5-11, L6-10, L3-05 |

Q1 (the merge) and Q2 (measurements) are on hold by your answer. Q4's "on which run should Normal first be won" was left alone.

## 8. The loot branch (`loot-2026-11-27`, not on main)

There are 14 findings, J7-01 to J7-14 (G33). The biggest is J7-01: Nanni sells armor about nine times cheaper than the Armory. Its questions are Q25 (prices, Kessa's throws, auto-stash) and the loot parts of Q16(g), Q21 and Q23(e). Nothing was done there today.

## 9. Not worth doing now

L1-10 (overlapping opposite keys cost about 30 ms), L1-12 (rumble), L6-12 (naming lava or void), L7-X2 (Plate Armor under Iron), L8-X3 (desktop history in the save), J6-07 (the seal's kill goal ignores the tier), L3-08 and L3-X1 (area and Echo caps, only if measured), J2-03's "make it true" half.
