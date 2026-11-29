# Action plan for the 29 November gameplay review

Source: `reviews/2026-11-29-gameplay-review.md` (main at d4efe80, 210 findings). Read only: no code changed, nothing run.

## Summary

The 210 findings fall into 33 groups by cause and six batches, plus a separate track for the loot branch. One fact shapes the order more than any finding: of the files the polish branch changed, 62 under `public/js` were never touched on main since the branch was cut (ef7ddb3). They merge cleanly today. Among them are `spawner.js`, `player.js`, `hud.js`, `hints.js`, `enemies.js`, `pressure.js`, `bosses.js`, `dungeon.js` and every `data/*.js`. Any fix made on main to those files before the merge adds a conflict that does not exist now. So batch 1 is only quick bugs in files neither side touched, or one-line hunks. The merge comes second. Everything else waits for it, including several fixes the report's "Recommended order" puts first (L4-02, J2-01, J3-04, J3-05, L9-01, L8-07). After the merge come clear bugs, then telling the player, then the curve and balance work, which needs measurements the owner must allow. Last come the owner's calls, gathered into one questionnaire of 25 questions. No finding was left unplaced.

## The batches in order

Each batch can ship alone. The owner's standing rule means nothing is tested locally unless he asks, so every batch must update the tests the report names as pinned, and CI runs the suite on deploy.

| Batch | What | Actions | Owner needed | Why here |
| --- | --- | --- | --- | --- |
| B1 | Merge-safe quick fixes | G27.1, G2.1, G2.2 (behaviour only), G2.3, G7.1, G23.1, G4.1, G25.1, G25.2, G32.1, G30.1 | No | Only files neither branch touched (`engine/input.js`, `engine/view.js`, `shared/population.js`, `index.html`) or main-only files (`forest.js`, `hazards/haze.js`, `shared/demo.js`), plus three one-line hunks in `game.js`, `profile.js` and `main.js`. They cost the merge nothing. |
| B2 | The polish merge | G1.1 to G1.5, G7.2 | Yes: Q1, Q2 | It holds 177 fixes and closes or advances about 30 of these findings. Later batches reuse its code: the aim hint, the locked-orb label, the seal display, ME-3 and the strongbox. Building them again on main would duplicate the work and add conflicts. |
| B3 | Clear bugs after the merge | G2.4, G3.3, G4.2 to G4.6, G5.1 to G5.3, G6.1, G6.2, G7.5, G7.6, G11.1, G12.1, G14.1 to G14.4, G15.1, G15.2, G16.1, G16.2, G19.1, G19.2 (flag and loop only), G20.1, G21.1, G21.2, G22.6, G23.2 to G23.4, G28.6 | No | Real defects with no rule in the way. Most sit in files both sides changed or in files only the branch changed. |
| B4 | Telling the player | G2.2 (words), G3.1, G3.2 (steering), G3.4, G4.7, G11.2, G11.3 (words), G15.3, G15.4 (string), G15.6, G17.1, G17.2, G18.1, G19.3, G19.4 (words), G23.5, G23.6, G24.1 to G24.4, G25.3 to G25.5, G26.1 to G26.3, G26.4 (pause line), G26.5, G27.3 (hint only), G29.4, G30.2, G30.3, G34 (README sweep) | No | Words, hints and panels. They change no balance, and most live in `hints.js`, `hud.js`, `data/*.js` and `font.js`, which only the branch touched. |
| B5 | Curve and balance | G7.3, G7.4, G8.1, G8.2, G9.2, G11.3 (poison might), G12.2 to G12.5, G13.1, G13.3, G14.5, G16.3 (Fang), G16.4, G18.3, G19.2 (clock), G19.5, G22.4, G22.5, G23.2 (kill goals), G25.7, G25.8, G27.1 (allowance), G28.5, plus G6.3 once Q5 is answered | Q2 for the measurements; Q5 and Q6 | Numbers that move seeded runs and the bands. Setting them needs tools/dps.mjs or a bot, which the owner must allow. |
| B6 | The owner's calls | Every action marked with a Q below | Yes | Built only after he answers. Each answer is a small batch of its own. |
| Loot track | The loot branch, J7 | G33.1 to G33.13 | Q23 to Q25 | Not on main. Do it on `loot-2026-11-27` after B2, then rebase it onto the merged main. |

### Where this plan differs from the report's "Recommended order"

1. **L1-01 is not a quick fix.** Its own text calls it "the stated design rather than a slip". It makes boss fights harder and says "redo the bot tables". The report also says to decide it together with L1-02. Here it is an owner question (Q5) built in B5.
2. **Six of the report's quick bugs wait for the merge.** L4-02 (`minions.js`), J2-01 (`weapons.js`), J3-04 and J3-05 (`gamescreen.js`, `player.js`), L9-01 (`game.js`, where the branch adds BW-5's lord rest and a test pinning one lord at a time) and L8-07 (`screens.js`) all touch files the merge must already reconcile. L4-02 should also be measured beside the branch's HB-9 minion change.
3. **The merge comes before "telling the player", not after it.** J1-01's fix is to port the branch's aim hint and orb countdown. J6-01's display is the branch's MO-1. L8-X1 is the branch's ME-3. Doing B4 first would mean building these twice.
4. **L2-11 is a merge blocker, not a later balance item.** PD-8 makes ogre champions heavier than the last boss. It must be bent on the branch before it reaches main.
5. **J5-02 belongs to the merge.** The branch cut the Ranger to 70 health on a bot that reads cooldowns no player sees. Settle that before the Ranger ships, which needs the owner's permission to run a bot (Q2).
6. **J6-01's THAW change is not an owner call.** The owner's 27 October reading was "full thaw ≈ half the wait", and README.md:104 says the same. THAW.most 0.5 restores it. Without it, merging MO-1 teaches every player the short route.
7. **L3-02 moves from "telling" to the owner's calls.** Any hint about a locked unknown partner touches rule 16.
8. **L7-01 (save export) needs no owner call.** Rule 8 governs runs, not a profile backup.

## The groups and their action points

Columns: **Closes** lists the ids an action settles ("part" means it settles only part). **Owner** is "none" or the question number from the questionnaire. **When** is the batch and what the action depends on. File paths are the report's.

### G1 · The polish-branch merge

Ids: L5-X1, L5-X2, L6-X1, L8-X1, L1-05, L4-04, L2-11, L5-06, L7-04, J5-02 (10)

Tie: these are fixed by the branch, broken by it, or must be done in the merge commit.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G1.1 | L5-X1, L5-X2, L6-X1, L8-X1; part of L2-01, L2-08, L2-09, L2-13, J6-01, J1-01, J4-08, L8-10, J3-02, J4-06, L7-04 | Merge `polish-2026-11-22` (tip 41e1b0e) in its own worktree, not over the live tree, which holds another session's uncommitted field-studio and `merchant-whip.js` work. 34 code files plus README changed on both sides. Known spots: in six recruit behaviours (arcanist, boltguard, footman, gravebinder, swordbearer, trailblazer), taking the branch side leaves `sfx()` called with only `weaponSfx` imported. The Demon Lord's name differs (`data/difficulty.js:159`). Main deleted the prologue (cffec97), so the branch's caravan pay is lost. | L | Q1 | B2, after B1 | High. Large conflict set, and neither the branch's 1,650 tests nor main's suite can run locally without his ask. CI is the gate. |
| G1.2 | L2-11, L5-06 | On the branch before merging: bend champion health by kind, maxHp × min(1, √(60 / def.hp)) at polish `spawner.js:98, 527-535`. Drop Stoneskin's ×1.4 at `spawner.js:490` and keep its ×0.65. Edit `test/difficulty.test.js:148-153` and `test/maps.test.js:373-378`. | S | none | B2, before G1.1 | Late nights get a little easier. No dice move. |
| G1.3 | L1-05, L4-04 | In the merge commit, port `sentinel-behavior.js` to the branch's recruit template: kills free of the cap, nearest foe on the facing side, then behind, and no turning (rule 6). Set her damage with tools/dps.mjs against the frozen anchors. Update `test/expansion-sentinel.test.js:31-32`. | M | Q2 | B2 | She can leave rule 15's band. Needs the measurement. |
| G1.4 | L7-04 | Keep the branch's unlock bounties (ME-1) and first-runs strongbox (FH-4), which do not need the prologue. Add a runs === 0 fall purse only if first falls still cannot buy a rank. | S | none | B2 | Exact-gold tests: `first-run.test.js:63-66`, `server.test.js:163-170, 267-273`, `profile.test.js:130`. FH-4 reads runFrom, so keep the start-of-run value (see G5.2). |
| G1.5 | J5-02 | Before the branch's 70-health Ranger ships, give the tactician 8 headings and no cooldown reads (`bots/tactician.js:29`, `bots/driver.js:223`) and re-measure the ten directional heroes. Or draw a 1 px cooldown line under the hero's health bar (`hud.js:1296-1305`), which touches neither rule 12 nor rule 13. | S + bot run | Q2 | B2 | Hero bands move, and the Ranger may need her health back. |

### G2 · Touch, focus and pause input

Ids: L8-01, L8-05, L1-08, L8-02, L8-12, L8-04 (6)

Tie: inputs that are dropped or never caught, all in `engine/input.js` and the quiet-pause path.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G2.1 | L8-01 | `releaseTouches()` remembers the steering finger's id. That id's next touchmove re-creates the stick. Forget it on touchend. Do not adopt just any finger. | S | none | B1 | Low. `touch.test.js:171-191` stays green. |
| G2.2 | L8-05, L1-08 | `input.down('strike')` returns true while the joystick is on and `taps.size > 0` (`input.js:71-77`). Words: "Hold a second finger" at `game.js:1999`, `hud.js:1316`, `screens.js:1276` and README:60. | S | none (rule 7 holds) | Behaviour B1, words B4 | Low. A tap still works, so the old words stay true until B4. |
| G2.3 | L8-02, L8-12 | Set `input.away` when `document.fullscreenElement` becomes null (`main.js`), when a non-touch device loses a large share of area (`view.js:55-56`), and when a pad that was there last frame vanishes while the device is 'pad' (write `pad.index` at `input.js:56`). Print "P pause" on the PAUSED panel in B4. | S | none | B1 | A flaky Bluetooth link may pause the game, which is harmless. |
| G2.4 | L8-04 | Codex on touch: the first tap focuses a tile and a second tap toggles it (`screens.js:855`), copying the branch's ME-3 Armory pattern. | S | none | B3, after the merge brings ME-3 | Low. `codex.test.js:146-189` stays. |

### G3 · Keys, mouse and the Controls page

Ids: L1-04, L6-08, L1-10, J5-09, J4-10, L8-08, L8-10, L1-12 (8)

Tie: fixed bindings and a Controls text that does not match them.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G3.1 | L8-08 (part) | Build the Controls text from the BIND table for the device in hand, with 1-6 rather than 1-5. Confirm on a volume row steps up (`ui.js:267-270`). The same line also takes J4-05's and J1-06's corrections. | S | none | B4 (`ui.js` is branch-only) | `banish.test.js:279` pins keys, not the text. |
| G3.2 | J4-10 | With no key, pad or stick input and the left button held in play, steer toward the pointer and reach full speed past 18 UI px (`input.js:92-120`). A right click raises 'ult'. A right-click crypt strike waits for Q20. Add one Controls line. | S | none for steering; Q20 for strike | B4 | Low. `input.js` is neutral. |
| G3.3 | J5-09 | Keep the last two-key aim if the axis drops from two keys to one to none within 0.08 s (`player.js:499-537`). | S | none | B3 (`player.js` is branch-only) | No dice. Ranger aim feels different. |
| G3.4 | L8-10 (part) | Page Up/Down and Home/End in the hero roster (`hero-selection.js:174-184`) and the Armory (`screens.js:710-714`). The branch's MX-4 removes most of the roster trip. | S | none | B4 | Low. |
| G3.5 | L1-04, L6-08, L8-08 (rebinding) | Add J/K and Z/C to strike (`input.js:24`), show X alone on the plate and banner (`game.js:1999`, `hud.js:1316`), and decide on rebinding (a settings field, the PREVENT set and the hint strings). | S / M | Q20 | B6 | `hud.test.js:454` and `cave-strike.test.js:96-102` pin today's keys. |
| G3.6 | L1-10, L1-12 | Deferred. See the deferred list. | S | none | Deferred | |

### G4 · Saves, reset and Records

Ids: L7-15, L8-X2, L8-11, L8-X3, L7-01, L8-07, L7-12, L9-06, L7-13, L7-X1, J1-05, L3-15 (12)

Tie: the profile's edges. A reset leaves settings behind, the web save cannot be backed up, Records cannot fit 23 heroes, and the Daily's small slips.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G4.1 | L9-06 | In checkRecords, use `time: this.mode === 's15' ? Math.min(this.time, this.duration) : 0` (`game.js:2645-2656`). | S | none | B1 | None. `events.test.js:88-110` passes. The branch makes the false record louder, so fix it first. |
| G4.2 | L7-15, L8-X2, L8-11 (reset half) | At the reset confirm (`screens.js:1198`) and after startFresh: clear diff, nightmare, oaths, map, daily, firstRunStarted, prologueDone, hints and hintsDone. Reset `app.choice`, then remove `fs_history` and the branch's `fs_fusions`. | S | none | B3 | Low. Only `debug.test.js:79` calls reset. |
| G4.3 | L8-07, L7-12 | Records HEROES and RANKED: two columns when W ≥ about 440 and one column would give rows under 10 px. Draw every stripe before any text, and widen the HEROES panel past its 380 px cap (`screens.js:1064-1075, 1139-1150`). | M | none | B3 | `menu-review.test.js:98-104` must still see every row. |
| G4.4 | L7-X1 | Await `writeText`. Show COPIED only on success and "Copy failed" otherwise (`screens.js:1127`). | S | none | B3 | None. It matters in the itch frame. |
| G4.5 | J1-05 | Gate RECORDS > DAILY > PLAY on `totalWins(p) > 0`, with a grey line saying what opens it (`screens.js:1105-1119`). | S | none | B3 | Low. |
| G4.6 | L7-13 (part) | Write "left at" for a quit, and say "a first look at the …" when today's map is not open (`daily.js`). A seven-day history is deferred. | S | none | B3 | The `daily.test.js:35-46` death line is unchanged. |
| G4.7 | L7-01 | Options gets SAVE TO FILE and LOAD FROM FILE (local mode). Import goes through decodeState and sanitizeProfile behind a confirm naming gold, heroes and runs, and clears the outbox and seen list. The title shows "could not save" while `store.kept` is false. | M | none | B4 (`storage.js` is main-only) | An import is a new trust boundary, so it must sanitize. |
| G4.8 | L8-X3 | Route the run history through saveBox and allow a key in `desktop/save-store.cjs:8-11`. | S | none | Deferred (desktop build only) | |
| G4.9 | L3-15 | Decide what the Daily compares: seeded cards and chests with a fixed hero, or a personal streak. | S | Q22 | B6 | |

### G5 · Run banking, closed tabs and two tabs (rule 8)

Ids: L7-06, L9-05, L8-06, L9-09, L9-X1, J4-08 (6)

Tie: only ResultsOverlay's submit writes a run, so the death scene, dawn, FINISH, a closed tab and a second tab all decide whether a run counts.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G5.1 | J4-08 | After 1 s of the dying state, Enter, a pad's A or a click calls `game.finish(false)`. Never Space (`gamescreen.js:145-171`). Rule 19 is kept. The merge's MX-1 removes the extra presses. | S | none | B3 | `ending.test.js:77` holds. |
| G5.2 | L9-09 | On the first submit build, reload the profile (local) or fetch `/api/state` (server), then set runFrom to the run count. Word the error "another window of the game saved a run first". Keep the start-of-run value for the branch's strongbox. | S | none | B3, after G1.4 | Low. The receipt still pays once. |
| G5.3 | L9-X1 | In settleRun, do not overwrite a waiting report with a different runId whose reveal is pending, and clear only what this call wrote (`storage.js:390-396`). | S | none | B3 with G5.2 (optional, severity 1) | Server mode only. |
| G5.4 | L8-06 | A beforeunload warning while a run is live or a failed save waits. Skip it when `forestDesktop` is set. | S | Q13 | B6 | The dialog is generic and nags deliberate closes. iOS ignores it. |
| G5.5 | L7-06, L9-05 | On pagehide, or visibilitychange to hidden, during dying, dawn or cleared, write a side-effect-free report to the outbox with one synchronous saveBox.write. Do not reuse finish(). | M | Q13 | B6 | Rule 8 is bent at dawn. A Daily's first try could be replayed. Pinned: `saves.test.js:132-154`, `level-completion.test.js:86-106`, `expansion-spoils.test.js:40-60`. |

### G6 · The hit grace and wound feedback

Ids: L1-01, L1-X1, L1-02, L2-02, L1-09, L1-11 (6)

Tie: one shared 0.22 s grace (`player.js:709`) and the in-frame order of touches decide every blow on the hero.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G6.1 | L1-09 | Set the launch immunity at `game.js:2500` to at least ULT_LAUNCH.dur (0.6 s). | S | none | B3 | Seeded runs that press the ultimate shift slightly. |
| G6.2 | L1-11 | Throw the existing hurt burst from the striker's side (`player.js:731`), with the same call and the same number of rolls. Push fliers out only if a screenshot shows them hidden. | S | none | B3 | No dice move. README:163 must follow whichever way it is settled. |
| G6.3 | L1-01, L1-X1 | A second timer set at `player.js:709` and run at 647. Warned boss blows (`bosses.js:74, 150`; `boss-mechanics.js:74, 191, 231`) land through the touch grace, and hedge, fault and gas reset their tick clocks only when hurt() returned more than 0. | S | Q5 | B5 after the merge (all four files are branch-only) | Boss fights get harder and the bot tables go stale. |
| G6.4 | L1-02 | A per-foe bite rest. The report itself argues against 0.66 s. | S | Q5 | B6 | Breaks `bots.test.js:14, 77-80`. |
| G6.5 | L2-02 | A Normal-only grace of 0.35 s at `player.js:709`. | S | Q14(d) | B6 | Normal only. Seeded Elite tests unchanged. |

### G7 · The night's opening and the spawner's inflow

Ids: L2-01, L2-08, L2-09, L2-10, L2-X1, L2-12, L9-02 (7)

Tie: the 2:00 stack (slime pocket, the 120 s wave, the first bat batch), the Nightmare factor, and the per-frame cap on the stream.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G7.1 | L2-X1 | killCredit divides by the Nightmare factor the stream uses at that minute: 3 before 1:00, 6 after (`population.js:37-42`). Update `population.test.js:19` and check the server's report bounds. | S | none | B1 (`population.js` is neutral) | Low. Ladder progress under Nightmare halves. |
| G7.2 | L2-01 (front half) | Take the branch's PD-2 weights as merged and stop there. Keep the skeleton's first arrival at 2:30-3:00 and casters under 1 in 20. The back-half curve is PD-5 (Q24). | S | none | B2 | `maps.test.js:236-262` and README:48. |
| G7.3 | L2-09 | Move the first bat batch to 1:30 (EVENTS[0].at 2.5 to 2.1, `waves.js:113`). Update `maps.test.js:432` onward and README's 1:47. Check first whether PD-4 already clears it. | S | none (the 2-5 roll stays) | B5 | No dice move. |
| G7.4 | L2-08 (12:00 half) | Goblins leave at 12:30 (`waves.js:19-20`; every map mirrors POCKETS). The 9:00 step stays, as the owner decided under D14. | S | none | B5 | Keep casters at most 1 in 20 per pocket. |
| G7.5 | L2-10 | Divide the Nightmare head start by NIGHTMARE.more × nightmareLateFactor (`spawner.js:232-234`), so the night opens with Elite's 184. | S | none | B3 | Seeded Nightmare runs change. tools/pressure.mjs follows. |
| G7.6 | L2-12, L9-02 | Carry a fraction between frames: `n = floor(frac + 360·dt)` (`spawner.js:268`). This stays 6 at 1/60. Correct README:165. | S | none | B3 | Recheck `maps.test.js:251` (dt = 1). |

### G8 · Level-up cadence and the filler stretch

Ids: L2-03, L3-01, L3-06, L3-10 (4)

Tie: the level curve predates the ×4 horde, so screens come fast early and the build is full by 4:30-8:30. After that every level-up and chest is a filler.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G8.1 | L2-03 | One gate method in Game that both the screen and the bot driver call. At most one screen per 6 s, released at once when a boss stirs, a floor or night ends, or the hero is under half health. Leave xpFor alone. | M | Q6 | B5 | Rerun the levelup, moments, opening, autopick, events and touch tests. A gate in the UI alone would split the bots from the browser. |
| G8.2 | L3-01 | A fillers-only screen offers Overcharge for three maxed weapons chosen by rule, with no dice: top dealer, signature, fewest Overcharges. Carry the weapon id beside autoPick. Do G12.1 first. | M | none | B5 | Six cards become eight. Pinned: `overcharge.test.js:47-60`, `autopick.test.js:88, 424`. |
| G8.3 | L3-10 | A short chest screen when every draw is a filler, still drawing rollChest's size roll and chestGold's roll. | S | Q16(a) | B6 | Pinned: `autopick.test.js:290, 311, 376`, `chests.test.js`. |
| G8.4 | L3-06 | Measure one full-Armory night with ALWAYS on gold, then cap purses by count if needed. | S + bot | Q2, Q16(b) | B6 | README:68 and `autopick.test.js:332-345`. |

### G9 · The tier ladder and Normal's pace

Ids: J4-01, L1-06, L6-13, L2-04, L2-07, L4-09, L5-14 (7)

Tie: Normal is Veteran with cuts (rule 14). Its slow walk, its tripled stream and its eighth-size events make the gaps the other findings feel.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G9.1 | J4-01 | Name the run on which a new Normal save should first win, then set NORMAL.pace (`difficulty.js:118`, 0.56 to about 0.68), steadyMore and the Normal-only boss factor with a bot campaign on main. | M | Q4, Q2 | B6 | Every Normal number moves. |
| G9.2 | L1-06, L6-13 | Scale the crowd's push cap: `most = 40 × g.move / GAME_SPEED` in Game.separate (`game.js:3137`). That gives 22 / 32 / 40 px/s. Elite is unchanged and rule 3 holds. Fix the "slowest hero 70" message in `box-toss.test.js:81`. | S | none | B5 | Seeded Normal and Veteran runs with foes on the hero replay differently. |
| G9.3 | L2-04 | Packs ×3 in EVENTS (wolves 8 to 24, goblins 18 to 54; check Elite's 249 wolves first), and Normal's events ×3 from the first boss (PD-11). | S | Q14(a)(b) | B6 | `difficulty.test.js:349-352`. |
| G9.4 | L2-07, L4-09 | Leave as is (recommended), or set Normal's stream to steadyRate(Veteran) × 0.375. | S | Q14(c) | B6 | Breaks `difficulty.test.js:400-415` and README:165. It takes about a third off Normal's late XP and gold. |
| G9.5 | L5-14 | Scale the horde's pace by min(1, the hero's bare pace / 70) in Enemy.update. Only the Sentinel and the Praetorian are affected. | S | Q14(e) | B6 | Their bot-table rows move. |

### G10 · Ultimates

Ids: L1-03, L4-03, L4-X2, J5-05 (4)

Tie: the six pure-damage ultimates deal flat blows times might while horde health grows thirteenfold.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G10.1 | L1-03, L4-03, L4-X2 | A damage floor as a share of a plain foe's max health for Arrow Storm (`effects.js:1513`) and the meteor burst (`effects.js:1043`, from `game.js:2565`), never for bosses, lords or champions. Arrow Storm steps past a foe already hit, keeping one pick() a shot. Multiply both radii by area (`effects.js:1510`, `game.js:2565`). | S | Q7 | B6 | `ultimate.test.js` and seeded runs that press the ultimate. tools/dps.mjs cannot see it. |
| G10.2 | J5-05 | A two-charge orb (cap 200, 100 a press, a second pip). | S | Q7 (recommend no unless G10.1 is yes) | B6 | Against the 16 October "not permanently ready". |

### G11 · Reactions typed wrong

Ids: L3-03, J3-07, L3-12 (3)

Tie: Scald and Combust need a 'fire' blow, and the Hellfire pool and the Ember Heart's burns are not typed so. Exposed is never told.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G11.1 | L3-03 | Type POOL_LOOK.hell as fire. Pool.update passes type 'fire' and num: look.num, and hitEnemy's colour reads `o.num || o.type` (`effects.js:506, 583`; `game.js:1464`). Add a test through a real Hellfire pool. | S | none | B3 | Hellfire thaws frozen foes, and Miasma under it combusts about once a second. Re-score its band with Q2. |
| G11.2 | J3-07 | Make the words true: reactionOf uses FIRE.has for Scald. Fix the Codex line, `data/reactions.js:40` and README:243. Making Ember Heart really Scald is a balance change for later. | S | none | B4 | None. |
| G11.3 | L3-12 | An Exposed card line, a first-time hint, and the Frost Nova and Frozen Heart ids on the Codex line (`data/reactions.js:77-78`) in B4. Might on Combust's poison share (`reactions.js:45`) in B5. | S | none | B4 / B5 | `reactions.test.js:116-125` must pass. |

### G12 · Weapon fire loops that lose hits

Ids: J2-02, J2-08, J2-10, J2-11, J2-09 (5)

Tie: shared per-weapon hit locks, volleys reset by the next cast, wasted cooldowns and unled aim all throw away damage the cards promise.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G12.1 | J2-11 (part) | Leave weapons with no dmg stat out of overTarget (`game.js:929`), so Overcharge stops sinking into the Hex and Doom. Scaling share and bleed in recompute can follow in B5. | S | none | B3 | Low. Fixes ALWAYS's target. |
| G12.2 | J2-08 | Hold the cooldown at zero while a volley's queue is non-empty (`weapons.js:224-237`). | S | Q2 (re-band) | B5 | Excalibur, Thunderstorm, Storm Lash, Fae Lanterns and Shadowstrike gain damage near the cooldown floor. |
| G12.3 | J2-02 | A per-glaive memory for the Moonglaive (the Rune.seen pattern, `weapons-light.js:151`). Guardian Blades lock for min(tick, 0.9 × the pass interval). | S | Q2 | B5 | Two shared weapons roughly double late. Rule 15 re-band. |
| G12.4 | J2-10 | Leech re-fires 0.4 s after a chain ends. Bramble searches within its reach. Fireball picks again. Gale, Bell and Hollow fire at 3 foes, or 1 s after the first. | S | Q2 | B5 | Shared bands move. |
| G12.5 | J2-09 | Lead Star and Meteor aim by heading × pace × fall time (`weapons-light.js:613-626`). Multiply Hollow's pull (`crowdfx.js:226`) and Hellfire's creep (`effects.js:568`) by g.move. | S | Q2 | B5 | Stronger on Veteran and Elite. |

### G13 · Stat caps against the bands

Ids: L3-08, L3-X1, J3-03, J3-06, J5-10 (5)

Tie: heroStats' area and Echo rules, and the recruits' hard caps, decide what a stat card really adds. All of it rests on rule 15's bands.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G13.1 | J3-03, J3-06 | Recruit caps grow with the hero's bonus (MAX + p.amount in the seven Math.min lines) and reach caps rise to what a full build reaches (Seraph area 2 to 3, 58 to 87 px, 65 to 98 px, 52 to 78 px, a fourth tripline). Then re-band with tools/dps.mjs. | S each | Q2 | B5, after the merge (the branch rebuilt these files) | Evolved signatures rise. Rule 15. |
| G13.2 | L3-08, L3-X1 | An area cap of 2.5 for always-on kinds, and no Echo for the 'lantern' kind (`weapons.js:33`), only if a measurement shows it matters. | S | Q2 | Deferred | Miasma is a signature, so its band must be re-scored. |
| G13.3 | J5-10 | Draw the Templar's seal over the crowd. The ward lasts until the next swing, and SEAL_REACH goes from 6 to 10 px (`templar-behavior.js:8`). It sits on top of the branch's HB-2. | S | none (re-bench with Q2) | B5 | The Templar's ceiling rises a little. |

### G14 · Crypt targeting and the Necromancer's minions

Ids: J2-01, L3-09, J2-07, L4-02, J2-05 (5)

Tie: in a crypt only the hero's own weapon fires (rule 7). Evolutions that drop the hand aim and minions that ignore sight or pace break that one weapon.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G14.1 | J2-01 | When struck by hand, half of Meteor Storm's meteors aim at w.handTarget. The rest choose only foes that pass g.inView and are awake (`weapons.js:516-530`). Divide the fall by s.speed or delete the stat. Keep the rand() count and order. Add a cave-strike test. | S | none (rule 7 kept) | B3 | Low if the dice are kept. |
| G14.2 | J2-07 | Minion.best skips dormant and sleeping foes, and any that fail g.inView, in crypts (`minions.js:179`). | S | none | B3 | Low. |
| G14.3 | L3-09 | When the Shadow strikes by hand at a target, the volley flies as a fan at that foe (honour radial in `weapons.js:253-266`). The ring stays for the night. | S | none (no band moves) | B3 | `shadow-cadence.test.js:35`. |
| G14.4 | L4-02 | Minion pace × max(1, g.move) (`minions.js:78`). | S | none | B3, measured beside the branch's HB-9 | Seeded Necromancer replays diverge, because the leash's rand() fires less often. |
| G14.5 | J2-05 | LOOKS.knight swings every 0.6 s and walks 64 px/s, then trim Legion's damage. Add swing time and pace to what `signature-weapons.test.js` compares. | S | Q2 | B5 | Rule 15 band. |

### G15 · Silent evolution dead ends and gear grants

Ids: J3-04, J3-05, J3-11, L3-02, L4-05, L3-13, L4-06, J4-03, L3-11 (9)

Tie: an evolution can be blocked by a locked relic, a gear grant, a full bar or a cursed weapon, and the game says nothing. Rule 16 limits what may be told.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G15.1 | J3-04 | Take a card's text and stat line from `def.levels[effectiveRank − 2]`. When the boosted rank does not change, print "Learned rank 8: ready to evolve", and show "+1 gear" beside LV (`gamescreen.js:315-321, 366`). | S | none | B3 | `expansion-gear.test.js:97`. |
| G15.2 | J3-05 | Count a worn relic grant as the partner in evolvable, completesEvolution and evoState (`p.passives.has(r) \|\| p.gearRanks.passives.has(r)`). Fix "Its learned cap is 5" (`gear-preview.js:82`). | S | none (rule 16 holds) | B3 | `expansion-gear.test.js:117` changes. |
| G15.3 | L3-13 (words) | Armory row: "offered after your signature evolves, while a relic slot is free". A pause line: "Phoenix Heart waits for a free relic slot". | S | none | B4 | No test reads them. |
| G15.4 | L4-06 | Say the deal on the first disc (`game.js:558`). Letting the Heart come with a full bar while cursed copper is held is Q11(a). | S | none for the words; Q11 | B4 / B6 | |
| G15.5 | L3-02, L4-05 | Either the hint reads "Its relic is still locked" with no name (evoState, `game.js:773-776`), or Scholar's Crown and the Hourglass open at 5:00 (`progress.js`, ME-4). | S | Q10 | B6 | `levelup.test.js:269` and `progress.test.js:136` stay green either way. |
| G15.6 | J4-03 | A fourth Codex tab, EVOLUTIONS n/54: "???" until an evolution is made, the recipe after. A relic tile says "Evolves X" once known, and Records gets an "Evolutions found" row. Copper needs its own words. | M | none (rule 16 kept) | B4 | The branch's CB-5 adds the chest stamp. This is the page. |
| G15.7 | J3-11 | Draw a named weapon from weaponsFor(hero) and the save's unlocked weapons (`items.js:207-213`), or label it "fights beside you at rank 1". | S | Q19 | B6 | `expansion-gear.test.js:109-120`. |
| G15.8 | L3-11 | Five exclusion slots shared by weapons and relics, with relics as one bitmask. Settle G15.5 first. | M | Q10(b) | B6 | Cookie room (`server.test.js:384`). |

### G16 · Dead and near-dead cards and wares

Ids: J3-08, L7-X2, L3-05, J3-09, L3-07 (5)

Tie: cards and wares still dealt when an earlier choice or the game state has made them worthless.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G16.1 | L3-07 (part) | Skip the Fortune Cards ware while fillersOnly() (`game.js:1177`). The other wares are Q21. | S | none | B3 | Touches no test. |
| G16.2 | J3-08 | In upgradePool, skip relics whose only stat is battleFury while the ultimate is locked. trophyChoices drops Miser's Ring then, keeping the same number of Math.random calls. Under the Hollow Crown, completesEvolution returns null (the branch already does) and the hint says "Sealed by the Hollow Crown". | S | none | B3 | The draw count must not change. |
| G16.3 | L3-05 | Fang: FANG_MOST × (0.8 + 0.2 × rank). Ram's Horn: a new job, or retired from the pool. | S | none for the Fang; Q24(c) for the Horn | B5 / B6 | No test reads the Fang cap. |
| G16.4 | J3-09 | Bulwark Seal: shorten the rest by 1.2 s a rank, and judge "heavy" before the difficulty halving (`player.js:704`). | S | none | B5 | Small. |
| G16.5 | L7-X2 | Under Iron, deal Plate Armor only as an evolution partner. | S | none | Deferred (severity 1) | |

### G17 · Card and kit words that do not match the code

Ids: L4-10, J2-12, J3-10, J2-06, J2-03, J3-02, L3-14, L4-07, L7-14, L8-09 (10)

Tie: text-only untruths and missing glyphs. One words pass fixes them. Kit changes wait for the merge, because the branch rewrote these weapons.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G17.1 | L8-09 | Six NAME_SWAP entries (U+2013, U+2212, U+2018, U+2019, U+201C, U+201D) in `font.js:47`. | S | none | B4 (`font.js` is branch-only) | None. |
| G17.2 | L4-10, J2-12, J3-10, J2-06, J2-03 (words), L3-14, L4-07, L7-14 (b, c) | One words pass:<br>- L4-10's three lines (`heroes.js:61`, `roster.js:22, 30`).<br>- J2-12's eleven (`data/weapons.js`, `data/passives.js`), with Frost Nova's ring at a fixed 30 px.<br>- J3-10 (a)(b)(d)(f), and the shrine "adds" (e).<br>- The Maelstrom and Aegis texts (`fusions.js:26-28`).<br>- Echo, Hollow Crown and Mirror Shard naming what they reach (`profile.js:117`, `boons.js:9`, `game.js:212`).<br>- The Clover and Fortune's 4th-card line, and a damage share on each pause row.<br>- Rename the Knight's ultimate, not the axe evolution: tests pin the axe's name, so this replaces J2-12's rename. Keep the id 'whirlwind'. Sanctum: "the hero heals".<br>- "A Normal kill counts about double" (`menu-copy.js:58`), and "crypt lords count" in the Codex detail. | M in total | none | B4 | A few card-text tests. J3-10(c), the Kings phase, is a code change. Keep it with the words. |
| G17.3 | J3-02 | Reword the Hourglass ("Pools, orbits, curses and summons last +12% longer"). The merge's ME-2 drops Velocity from the cheapest-rank tip. A per-weapon reader table on relic cards follows later. | S / M | none | B4 / deferred | |
| G17.4 | J2-03 (make true) | Fields take the hero's cooldown on their tick (`weapons.js:38`), only after G13.2. The Lantern gets a partner relic it can use. | M | Q2 | Deferred | Bands. |

### G18 · Champions: holds and affixes

Ids: J2-13, J2-04, L5-10 (3)

Tie: what may stop or change a champion or a lord: holds, affixes, and what the cards say about holds.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G18.1 | J2-04 | "Held foes cannot strike" in the hints for Lightning Strike, Frost Nova, Puffcap Spores and Banshee Bell. "Stuns" on Thunderstorm's card (`data/weapons.js:726`). Real heal rates for Sanctuary and Bloodstorm. | S | none | B4 | None. |
| G18.2 | J2-13 | Choose one rule. If champions are strong, add e.elite beside boss and lord in rootFoe and stunFoe (`effects.js:1566, 1575`) and in the freeze test (`game.js:1459`). Otherwise say so in Rimeheart and the README. | S | Q18 | B6 | Lightning builds get weaker against champions. |
| G18.3 | L5-10 | A lord's Vampiric heals on a shot that lands (the shooter is passed at branch `enemies.js:877`). Brutal stays on the touch. | S | none | B5, after the merge | Never put Brutal on shots: it stacks on L5-02. |

### G19 · The pressure kinds (Shaman, Bloater, Shieldbearer)

Ids: L5-01, L5-07, L5-12, J5-03, L5-13 (5)

Tie: all in `pressure.js`. The rally loop has no limits, a freeze does not stop the AI, and the gas and the block give no tell.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G19.1 | L5-12 | shamanAI keeps its first roll, then returns while frozen or stunned. gemEaterAI returns at its top while frozen (`pressure.js:67-113`). | S | none | B3 | Keep the rand() line before the return. |
| G19.2 | L5-07 | wicked: true on the Shaman (`data/enemies.js:51`), as G10 asked, and `if (f.def.rally) continue` in the rally loop (B3). A per-foe rally clock on g.clock follows in B5. | S | none | B3 / B5 | The rally clock changes seeded nights from 7:00. |
| G19.3 | L5-01 | Gas gets a drawThreat: a steady rim at about 0.5 alpha in a squashed ellipse, drawn in the over-horde pass (`game.js:3496`), not in #9ee562. | S | none | B4 | Draw only. |
| G19.4 | L5-13 | Correct README:148 and `pressure.js:6-8` now (B4). A clang on a clock and a grey number style come with them. Whether a pierce passes is Q18(b). | S | Q18(b) | B4 / B6 | Pierce passing makes bows 3.3× stronger against this kind. |
| G19.5 | J5-03 | A Shaman struck a moment ago loses its next rally (rallyT = max(rallyT, 2)), rather than moving it to another pace class. Change README's "a few of each". | S | none | B5 | Seeded nights from 7:00. |

### G20 · Bosses: the first boss, bosses left behind, Ranked

Ids: L5-05, L9-01, L6-05, L6-X2, L6-X3, L2-14, L2-06, L5-03 (8)

Tie: Game.relocate never brings a boss back (`game.js:3165`), and the Sunscorch's Butcher is both too tough a first boss and the easiest to walk away from. Decide them together.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G20.1 | L9-01, L6-X2, L5-05 (Ranked half) | Ranked only: a tooFar lord is put back on his own bearing at half the screen's diagonal + 30 px, with cdT ≥ 1.5 and no dice. Keep one lord at a time, as the branch's BW-5 test pins. Check the Ranked records for stalled rotations first. | S | none | B3, after the merge | Low. Ranked's later lords finally come. |
| G20.2 | L5-05 (Survival half), L6-X3, L6-05 | (a) Hold runMech, Azgaroth's meteors and summons while their boss is tooFar. (b) A Butcher-kit leash, placed without dice. | S | Q12(b)(c) | B6 | (a) makes walking away easier and (b) harder. Seeded runs shift. |
| G20.3 | L2-06, L5-03 | Open the Sunscorch with the Lich, then the Butcher, then the Pharaoh (`data/maps.js:40`), and change README:122. | S | Q12(a) | B6 | Nobody has measured the Lich as a first boss. |
| G20.4 | L2-14 | Measure when full-Armory heroes past dawn fall before touching Ranked's curve. | M | Q2 | Deferred | Stored bests stop comparing. |

### G21 · After 15:00: overtime and the cleared state

Ids: L5-08, L9-04, L9-08, J4-09 (4)

Tie: once the clock reaches 15:00, overtime has no clock of its own, and after dawn the safe state still deals cards and freezes every animation.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G21.1 | L9-08 | After dawn a gem gives no XP. Add `&& !g.levelComplete` to the heartbeat and the red edge. Add a separate drawClock, moved by real time in dawn and cleared, for draw and HUD animations. Never add it to clock, which runReport reads. | S | none | B3 | Gems as gold would be a new gold source, so no. |
| G21.2 | J4-09 | When the state turns cleared, mark every gem, coin and gold pile pulled (`game.js:2989`, `pickups.js:185`). Leave chests, gear, the trophy and box loot to be walked to. | S | none (rule 5 kept) | B3 with G21.1 | FINISH stays a deliberate press. |
| G21.3 | L5-08, L9-04 | Say it in the 15:00 banner, and set the living final boss fierce after a 60 s grace. | S | Q12(d) | B6 | A Butcher kit then outruns every hero. |

### G22 · Crypts: the lord's volley and the crypt economy

Ids: L5-02, J6-02, L5-04, L2-05, L6-02, J6-03, L6-03, J6-06 (8)

Tie: a crypt is the gear chase's core. The lord's aim at release, flat lord XP against packs that grow with the night, and a free heal set its price.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G22.1 | L5-02, J6-02 | The lord takes its aim when the 0.35 s wind-up starts, as Ea-nasir does (`enemies.js:844-848`, released at 824). Speed, spread, count and README:114 stay. | S | Q8(a) (recommended yes) | B6 | Elite gets easier too. |
| G22.2 | L5-04 | Scale homing shots and boss volleys by g.diff.pace in bosses.js shoot(). Leave the Cultist's 61.2 and the lords' 340 alone. | S | Q8(b) | B6 | Never stack it with a lord-speed change. |
| G22.3 | L2-05, L6-02 | MO-7. Option A: a lord pays his killer's next three levels at the kill (after the gem drop, `game.js:1521`), with the 1.1 and growth divided out. Option B: the start door stays shut until 1:00 (`game.js:3066`). | S | Q9 | B6 | Option A also flattens Ea-nasir's premium and doubles late lords' pay. |
| G22.4 | J6-03 | Cap crypt packs' health at the night's 5:00 value (`dungeon.js:1045`), and change README:110. The packs use the crypt's own rng. | S | none | B5 | Late crypts get easier. |
| G22.5 | L6-03 | In a crypt, skip regeneration above the hero's entry health (`player.js:616`). | S | none | B5 (optional) | A hero who enters at 30% stays there without a potion box. |
| G22.6 | J6-06 | Lay the spike row two tiles off centre (`dungeon.js:1030`). | S | none | B3 | The plates use their own dice. |

### G23 · The Dungeon Run

Ids: J6-01, L2-13, J6-07, J6-09, L9-03, J6-08, J6-04, L6-11, L6-07, L9-10, J6-05 (11)

Tie: the seal's rule (`dungeon.js:1124-1135`) is untold and lopsided, the walls work one way, and the mode has no number of its own.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G23.1 | L9-03 | MIN_WIN_TIME.dungeon 240 to 90 (`profile.js:193`). Keep 240 in fromBefore (`profile.js:459`). | S | none | B1 | No test pins 240. |
| G23.2 | J6-01, L2-13 (display) | With the merged MO-1 seal display, set THAW.most to 0.5 (`dungeon.js:268`), so a full thaw halves the wait as README:104 and the owner's 27 October call say. Raise the kill goals one step only after measuring (B5). | S | none | B3, straight after the merge | `dungeon.test.js:198-214` should hold (five blows still give 22%). |
| G23.3 | J6-04 | No boss kit starts a cast while its boss stands in rock on throughWalls floors (bosses.js, as `enemies.js:842` does for casters). | S | none (rule 4 kept) | B3 | Low. |
| G23.4 | L6-07 (stairs) | openStairs searches from two tiles off the loot point (`dungeon.js:1236`). The hole stays a touch exit. | S | none | B3 | `dungeon.test.js:159, 190-192` ask only for open floor. |
| G23.5 | J6-08 | Floor 1's banner gets a second line ("Your weapons fight alone. The horde walks through walls."). The map hint shows for the first 12 s of every floor (`hud.js:1342`). Rename floor 1 (`waves.js:225`). | S | none | B4 | None. |
| G23.6 | J6-09 | A best time per hero and tier for a won Dungeon Run, shown as NEW RECORD on the results and the trial card. | M | none (rule 13 kept) | B4 | The profile cookie is nearly full. Measure the room first. |
| G23.7 | J6-07 | Count the seal in kill effort (`dungeon.js:346, 1126`). | S | none | Deferred (severity 1) | |
| G23.8 | L6-11 | The hero's shots pass walls on throughWalls floors (`projectiles.js:246`). | S | Q17(a) | B6 | Reverses the 27 October B7 answer. |
| G23.9 | L9-10, J6-05 | Leave the side-room chest unless its room was seen. Each shrine breaks a quarter of the seal. | S / M | Q17(b) | B6 | Reverses B1's "nothing is lost between worlds". |

### G24 · First-run teaching

Ids: J1-01, J5-07, J5-08, J1-06, J1-04 (5)

Tie: Begin Adventure skips the hero screen, which is the only place the aim rules and the locked orb are told.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G24.1 | J1-01, J5-07 | Longsword card (`data/weapons.js:52, 55`): "A quick steel cut to the side you face, left or right." and "Also cuts to your other side." Wire the merged aim hint and the locked orb's name and countdown to Begin Adventure, not the deleted prologue. Move FIELD_TARGETING into data so the 'weapons' hint can show the hero's line. | S | none (rule 6 kept) | B4, after the merge | Check tests that pin the card text. |
| G24.2 | J5-08 | The 'weapons' hint for facing-aimed signatures: "Tap a direction to aim. Stand, and you keep it." Make the 'move' hint hero-neutral (`hints.js:28-31`). | S | none | B4 | None. |
| G24.3 | J1-06 | A grey level-up foot line while the save owns no reroll or banish. Drop "R reroll · B banish" from Controls until owned (`gamescreen.js:1026`, `screens.js:1276`). | S | none (rule 10 kept) | B4 | None. |
| G24.4 | J1-04 | The crypt hint adds "your own weapon alone, struck by hand" (`hints.js:37`). The distance part is G25.3. | S | none | B4 | None. |

### G25 · World signposts, hazards and lane maps

Ids: L6-01, L6-04, L6-06, J4-05, L7-09, L6-X4, L6-12, L6-09, L6-14 (9)

Tie: what the maps tell and how the lanes shape a fight. Far crypts, unnamed hazards, arrow clutter and one-sided spawns.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G25.1 | L6-06 | Give the plates a shrine range of their own, about 1,300-1,700 px (`forest.js:36, 253`). | S | none | B1 (`forest.js` is main-only) | Check `hud.test.js:66-82, 347-362`. |
| G25.2 | L6-X4 | With WEATHER off, keep the duststorm's sight cut as a plain, still dim (`haze.js:35`). | S | none | B1 | None. |
| G25.3 | L6-01, L6-04 | A far-crypt hint with its own id when a crypt arrow first shows. One-time hazard hints when each first bites: quicksand, the first slide, a gust ring within 120 px, murk over 0.4. Name each hazard on its map card (`data/maps.js`). | S | none | B4 | `opening.test.js`, `leftovers.test.js`. |
| G25.4 | L7-09 | The door prompt grades the gear: plain, fine or royal from rarityOdds, and no grade on an Ea-nasir crypt (`game.js:1976-1981`, `hud.js:1362`). | S | none (rule 17 kept) | B4 | `crypts.test.js:80` pins only the entry banner. |
| G25.5 | J4-05 | Controls: "Map: Tab / M (in crypts and the Dungeon)" now. A surface minimap is deferred. | S | none | B4 | None. |
| G25.6 | L6-12 | Name the lava or void night in the opening banner. | S | none | Deferred (severity 1) | |
| G25.7 | L6-09 | On a lane that runs along y, push top and bottom spawn points out along the lane (`forest.js:620`). | S | none | B5 | Every seeded Frostfell run replays. Map two gets easier. |
| G25.8 | L6-14 | A grove reach of about 72 px on the Sunscorch, the Frostfell and the Abyss (`forest.js:578`). | S | none | B5 | `new-heroes.test.js:198-220`. |

### G26 · What a run tells the player

Ids: J4-02, L8-03, J4-06, J1-07, J4-07, L5-09 (6)

Tie: things the game knows each frame and never shows: relic slots, stats, how close a goal or a boss came, and what a foe does.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G26.1 | J4-02 | The pause column reads "RELICS 2/3", with blessings and buffs under POWERS. Cards tag LAST RELIC SLOT and LAST WEAPON SLOT (`gamescreen.js:369, 376, 1626`). | S | none | B4 | Leave the HUD plates (`hud.test.js:360`). |
| G26.2 | L8-03 | DETAILS gives each power's line. The pause's first line shows "Health cur/max · Armor n". Show the tier and the oaths, and name the tier on the results (`loadout.js:31-44` carries the id). | M | none | B4 | Six tests draw the pause. |
| G26.3 | J4-06 | Keep bossLeft and evoReady on the result, and add two lines to the fall's notes (`game.js:2763-2786`, `gamescreen.js:2086-2104`). | S | none (rules 13, 16 kept) | B4 | None. |
| G26.4 | J4-07, J1-07 | A pause line: "NEXT: the Ranger at 05:00 survived · 0:25 to go" (B4). Banners 60 s and 10 s before an unreached mark are Q15. | S | Q15 for the banners | B4 / B6 | `hud.test.js:270-293` pins the pause clock line. Add below it. |
| G26.5 | L5-09 | Four first-meeting foe hints through saw(), each with its own words() entry. A FOES Codex tab and affix words on the banner (DF-13) stay with the owner. | S | none | B4 | Unknown ids fall through to the crypt's line. |

### G27 · Sustain: boxes, potions and kill-heals

Ids: L1-07, J5-04, L3-04 (3)

Tie: since the 15 October rule, boxes and kill-heals are the only healing. One is broken, one wastes, and one cannot be read.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G27.1 | L3-04 | `p.leech(p.maxHp * p.boonLeech)` at `game.js:1510`, with a test that 100 kills heal what the card says (B1). The Pact's own allowance follows in B5. | S | none | B1 / B5 | Low. The bots take no trophies. |
| G27.2 | L1-07 | Potions and elixirs are not picked up at full health (`pickups.js:200`). Wound the hero in `box-toss.test.js:62-66`. | S | Q16(c) | B6 | More healing counts. |
| G27.3 | J5-04, L8-11 (box hint) | A box hint that promises no potion (B4). Urns always hold something and other boxes 1 in 16, with the same single roll (`game.js:1655`), is Q16(d). Correct README:203. | S | Q16(d) for the odds | B4 / B6 | Totals are kept (rule 5). |

### G28 · Gold and gear economy

Ids: J3-01, L9-07, L7-07, L7-11, L4-X1, L7-08, L8-13 (7)

Tie: what gold and gear bonuses really pay, and the sinks and routes around them.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G28.1 | J3-01, L9-07 | A running goldFrac in Pickup.collect (`pickups.js:222`) and sweepLoot (`game.js:2094`), and chestGold × greed (`game.js:1117-1119`). Or reword Greed, the ring and the skull. | S | Q16(e) | B6 | About +1,070 gold a won night at full Greed (rule 1). |
| G28.2 | L4-X1 | Remove TRANSFER GEAR, or charge for the stash route. The merge brings the branch's free transfer (ME-8). | S | Q16(f) | B6 | `server.js:364-367`. |
| G28.3 | L7-11 | Cap identificationCost with one Math.min. | S | Q16(g) | B6 | `identification.test.js` first-dozen prices stay. |
| G28.4 | L7-07 | An oath that gives up nothing for this hero cannot be sworn, in both the picker and the flag builder. | S | Q16(h) | B6 | |
| G28.5 | L7-08 | No code. Give the bot harness gear presets and read the hero tables again before any armor bound. Never touch item bases. | M | Q2 | B5 | Saved items are checked against the bases. |
| G28.6 | L8-13 | Epic and Legendary SELL arms first ("SURE? SELL +750", 0.5 s lock). The duplicate-legendary claim opens on STASH. | S | none | B3, unless the loot branch replaces this screen first | Check the rarities in `expansion-spoils.test.js` and `gear-menu.test.js`. |

### G29 · Unlock gates

Ids: L4-01, L7-03, J4-04, L7-02, L7-10 (5)

Tie: progress that waits on one long run with one named hero: the hero chain, the map ladder, and the Dungeon and Ranked gates. G11 holds these for the owner.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G29.1 | L4-01, L7-03 | applyRun uses nextHeroUnlock(p) in place of unlocksNext(p, run.hero) (`profile.js:1136`), and drops the ultEarned shortcut. Leave sanitizeProfile alone. Cheaper: FH-13, the Ranger at 3:00 (ddb1803). | M / S | Q3 | B6 | `profile.test.js:246-272`. Old saves would open heroes at load if sanitizeProfile were touched. |
| G29.2 | J4-04 | RECRUIT for N gold a bar-minute on the next recruit's card (`hero-selection.js:154`). Settle it with the loot branch's gold sinks. | M | Q3(c) | B6, after the loot branch | Gold gets two new uses at once. |
| G29.3 | L7-10 | A won night by any of the first five heroes opens the Dungeon (modeUnlocked). Ranked's gate stays. | S | Q3(d) | B6 | Old saves find the Dungeon open with no announcement. |
| G29.4 | L7-02 | Keep the gate, and say it where the player plans: "Win a night to open the Frostfell" on the NEXT line and the results. | S | none (wording only) | B4 | None. |

### G30 · The demo edition

Ids: L7-05, J1-03, L8-14, L4-08, J4-11 (5)

Tie: the demo is the product meant to sell the game, but it does not count its goal, does not say its save is separate, and names no total.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G30.1 | L7-05 (words) | "Demo progress stays in the demo" in DEMO_DETAILS, and "Available in the full game" on the Grave Hollow and Quartermaster lines (`demo.js`, `ladder.js`, both main-only). | S | none | B1 | None. |
| G30.2 | J1-03 | Count it in goalText('demo'): "1 of 3 heroes have won a night". Give the demo a bar in heroGoalBar. A demo win says what the full game would open. Label dead locks "Full game". | M | none | B4 | Demo build only. |
| G30.3 | J4-11 | "1 OF 23 RECRUITED" (`hero-selection.js:211`). In the demo, "3 OF 23 · 20 MORE IN THE FULL GAME". One STORE_URL constant. | S | none | B4 | None. |
| G30.4 | L4-08 | Build any demo from the merged tree, never from 7464b0f alone. | S | Q23(d) for the trio and the first-run lock | After B2 | |
| G30.5 | L8-14, L7-05 (carry-over, cap) | Demo Records (OVERVIEW and HISTORY only), carry-over of demo progress, an Armory cap. | S / M | Q23 | B6 | Carry-over needs G4.7. `itch.test.js:115-188` pins the isolation. |

### G31 · Late-night choices

Ids: L5-11, L6-10, J5-01, J5-06 (4)

Tie: the back half adds bosses and set pieces but no new decisions. Once the build is full, steering, landmarks and shrines decide little.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G31.1 | J5-01 (new part) | A used shrine wakes after 180 s: store the time in useShrine (`game.js:2481`) and keep a key-to-time map in place of usedShrines. The filler part is G8.2. | S | Q24(a) | B6 | More shrine buffs (rule 5's one exception). Check the Abyss's arrows (G25.1). |
| G31.2 | L5-11, L6-10, J5-06 | Late kinds with their own behaviour, one kind of landmark with a reward, and 'nearest' weapons ranking foes ahead of the last step. All are design wishes. | M each | Q24(b) | Deferred until B5 lands | New AI rolls dice in update. Landmark rewards change the crypt economy. |

### G32 · Boot and load

Ids: J1-02 (1)

Tie: about 20 MB and a full sprite decode under one unchanging line, with no failure message.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G32.1 | J1-02 (part) | A small same-origin script turns a failed module load into "Could not load: reload" (`index.html`). | S | none | B1 | The page policy allows only same-origin scripts. |
| G32.2 | J1-02 (rest) | Measure a cold load on a throttled line. Then decode a sprite's frames on first use (`engine/sprites.js` buildSprite), and import() locked heroes' sheets and maps lazily. | M-L | Q2 (a browser check) | Deferred, but before an itch release | The Sprite Lab and the tests call buildSprite too. |

### G33 · The loot branch (not on main)

Ids: J7-01, J7-02, J7-03, J7-04, J7-05, J7-06, J7-07, J7-08, J7-09, J7-10, J7-11, J7-12, J7-13, J7-14 (14)

Tie: the owner's 28 November redesign (one purse, a shared stash, persistent gear and a walkable village) is built, but has had no pass on price or friction. Work it on `loot-2026-11-27`, after B2.

| # | Closes | Change | Effort | Owner | When | Risk |
| --- | --- | --- | --- | --- | --- | --- |
| G33.1 | J7-01 | Price shelf pieces by what they hold in buyPrice (`shared/trade.js`), keeping Kessa's throws dearer than the shelf. Then one bot pass with a shelf set worn. | M | Q25(a), Q2 | Loot track | The server re-rolls and checks prices. `trade-settle.test.js`. |
| G33.2 | J7-02, J7-08 | The village figure walks at GAME_SPEED with pace 1. PLAY from the hero menu spawns at the gate (`hero-selection.js:157`, atGate). Add "gate: set out" to the foot line. A lodge zone opens the Armory, and BACK returns to the village (`screens.js:703, 724`). | S + M | none (the walk stays; only its pace and start move) | Loot track | Spawn tests. |
| G33.3 | J7-03 | Name the inventory key by device in queueItem's banner, plus one-time hints for I and C. Auto-stash on pickup when there is room is Q25(c). | S | Q25(c) | Loot track | queueItem draws no dice. |
| G33.4 | J7-04 | Cap identification at the piece's sale price, decided with G28.3. Add IDENTIFY to a find's sheet while Nanni is open, paid from the purse and charged in settleTrades. | M | Q16(g) | Loot track | The GEAR dialog and the chest also read the cost. |
| G33.5 | J7-09 | Drop SERVICES, or pay it from tonight's gold only (`game.js:1245`). Fix the `stall.js:5-6` header either way. | S | Q21 | Loot track | Tests pin four tabs. |
| G33.6 | J7-05 | Transfer fee 0 and no Quartermaster gate, as polish ME-8 already does. Add "hand all to …" at the chest. | M | none | Loot track | Dialog text at `hero-selection.js:389`. |
| G33.7 | J7-06 | List the worn piece's lines in full, each marked better or worse (`loot-ui.js:256-264`, `loot.js:507-510`, `village-trade.js:51-56`). | M | none | Loot track | Low. |
| G33.8 | J7-07 | GX_MAX from 999 to about 6, with "n of 6 left tonight", and the count kept through runs that end before 2:30. | S | Q25(b) | Loot track | gx is a seed key. |
| G33.9 | J7-10 | Seed the stall streams with a counter written at run start, and move the shelf seed only for runs past 2:30. A beforeunload prompt while kit.touched waits for Q13(a). | M | none (rule 8 stays); Q13(a) | Loot track | settleTrades must rebuild the same seed. |
| G33.10 | J7-11 | Pad Y opens the bag (`input.js:28`, padKeys). On touch, a BAG button shows while a find is undecided, and the flask and BAG are at least 24 px high. | S | none | Loot track | |
| G33.11 | J7-12 | Tuck a potion into the belt when there is room and less than half its heal is missing. Leave it on the ground when belt and health are both full. | S | none (rule 5 untouched) | Loot track | No dice in update. |
| G33.12 | J7-13 | Kit.pay spends tonight's gold first while the night's multiplier is under 1. Fix README:216. | S | none | Loot track | |
| G33.13 | J7-14 | What the demo keeps of the loot layer. | S | Q23(e) | Loot track | |

### G34 · README and comment sweep (housekeeping)

This is not a finding group, so it carries no ids of its own. It is the appendix's stale README lines, done in B4 together with the fixes that change them: README:48, 104, 110, 122, 140, 148, 163, 165, 169 (900 → 2,500), 203, 216, 237, 239, 243, 322 and 430, and the comments at `dungeon.js:260-264`, `stall.js:5-6`, `progress.js:151-152`, `data/reactions.js:40, 76` and `reactions.js:59`. README is a both-sides file, so do it after the merge.

## The owner's questionnaire

Most impactful first. Each answer is yes or no, or a number. "Recommend" marks my lean where the findings support one.

1. **Merge** `polish-2026-11-22` into main now, with the champion-health taper (G1.2) and the Sentinel port (G1.3) done in the merge? *(Recommend yes.)* [G1]
2. **Measurements:** may I run what this plan needs: tools/dps.mjs re-bands, one tactician pass with 8 headings and no cooldown reads, one gear-preset bot pass and one cold-load check? Answer yes, or name which. [J5-02, L1-05, G12, G13, J2-05, L3-06, L7-08, L2-14, J4-01, J1-02]
3. **Hero chain and gates (G11):**
   - (a) Should a run with any hero count toward the next recruit? [L4-01, L7-03]
   - (b) If not, should the Ranger's bar move to 3:00 (FH-13)?
   - (c) Sell the next recruit for N gold a bar-minute? Give a number, or no. [J4-04]
   - (d) May any of the first five heroes' won nights open the Dungeon? [L7-10]
4. **Normal's grind:** on which run should a typical new Normal save first win a night (a number)? And may Normal's walk rise from 0.56 to about 0.68? [J4-01]
5. **The grace:**
   - Should a warned boss blow land even inside the 0.22 s touch grace? The grace stays 0.22 s. [L1-01, L1-X1]
   - Keep one touch blow per 0.22 s however many monsters touch? *(Recommend keep.)* [L1-02]
6. **Level-up cadence:** at most one card screen per 6 s, released at once for a boss, a floor's end or under half health? [L2-03]
7. **Ultimates:**
   - Give Arrow Storm and Cataclysm a damage floor as a share of a plain foe's health, with area growing their blasts? [L1-03, L4-03, L4-X2]
   - A two-charge orb? *(Recommend no.)* [J5-05]
8. **Shots:**
   - (a) Should a crypt lord lock its aim when its 0.35 s draw starts? *(Recommend yes.)* [L5-02, J6-02]
   - (b) Should homing shots and boss volleys slow with the tier's pace? [L5-04]
9. **Crypt experience (MO-7):**
   - Should a lord pay his killer's next three levels?
   - If not, should the start crypt stay shut until 1:00? [L2-05, L6-02]
10. **Rule 16:**
    - (a) May an evolution hint say "Its relic is still locked" without naming it, or should Scholar's Crown and the Hourglass open at 5:00 instead (say which)? [L3-02, L4-05]
    - (b) After that, should relics share the five exclusion slots? [L3-11]
11. **Phoenix Heart** with a full relic bar:
    - (a) offered while cursed copper is held? [L4-06]
    - (b) offered as a swap at any time? [L3-13]
12. **Bosses:**
    - (a) Open the Sunscorch with the Lich? [L2-06, L5-03]
    - (b) A boss far behind stops casting at you? [L5-05, L6-X3]
    - (c) Leash the Butcher kit back? [L6-05]
    - (d) Make the final boss fierce 60 s into overtime? [L5-08, L9-04]
13. **Closing the tab (rule 8):**
    - (a) Warn before a tab closes during a run? [L8-06, J7-10]
    - (b) Bank the run if the page is hidden during the death scene, dawn or the cleared panel? [L7-06, L9-05]
14. **Normal and the tiers:**
    - (a) Packs ×3 on every tier? [L2-04]
    - (b) Normal's set pieces ×3 from the first boss (PD-11)? [L2-04]
    - (c) Cut Normal's late stream to 3/8 of Veteran's? *(Recommend no.)* [L2-07, L4-09]
    - (d) A Normal-only grace of 0.35 s? [L2-02]
    - (e) A pace floor so the Sentinel and Praetorian are never out-walked by the swift class? [L5-14]
15. **Banners** 60 s and 10 s before an unreached hero mark? [J1-07, J4-07]
16. **Rewards and gold:**
    - (a) A short chest screen when every draw is a filler? [L3-10]
    - (b) Cap the Purse of Gold by count, after the measurement? [L3-06]
    - (c) Leave potions on the ground at full health? [L1-07]
    - (d) Urns always hold loot, other boxes 1 in 16, same total? [J5-04]
    - (e) Greed on all gold, chests included (yes), or reword it to "coins, piles and purses" (no)? [J3-01, L9-07]
    - (f) Remove TRANSFER GEAR? [L4-X1]
    - (g) Cap identification at what price? Give a number (150 suggested), or the sale price. [L7-11, J7-04]
    - (h) Oaths that cost this hero nothing become unswearable? [L7-07]
17. **Dungeon:**
    - (a) The hero's shots pass walls on Dungeon floors? [L6-11]
    - (b) The side-room chest stays unless its room was seen, and each shrine breaks a quarter of the seal? [L9-10, J6-05]
18. **Champions and blocks:**
    - (a) Weapon holds (stun, root, freeze) only slow champions? [J2-13]
    - (b) Piercing shots pass a Shieldbearer's block? [L5-13]
19. **Legendary grants:** may one name another class's signature or a locked weapon? Yes keeps it, with a label. [J3-11]
20. **Crypt strike keys:**
    - Add J/K and Z/C?
    - Show X alone on the plate?
    - Right click strikes?
    - Key rebinding at all? [L1-04, L6-08, L8-08, J4-10]
21. **Merchant:**
    - Keep the Whetstone and Polish with their game-picked targets? [L3-07]
    - On the loot branch, drop SERVICES, or pay them from tonight's gold only? [J7-09]
22. **Daily Night:** seeded cards and chests with a fixed hero? [L3-15]
23. **Demo:**
    - (a) Carry demo progress into the full game?
    - (b) Cap its Armory (give a number, or no)?
    - (c) Demo Records (OVERVIEW and HISTORY)?
    - (d) Keep the Knight, Ranger and Sorcerer trio and the first-run ultimate lock?
    - (e) Loot in the demo: Nanni only, or Kessa with a limit? [L7-05, L8-14, L4-08, J7-14]
24. **Late night:**
    - (a) Shrines re-arm after 180 s? [J5-01]
    - (b) Keep the back half's fixed health per minute (PD-5) and leave new late behaviours and landmark rewards for later? *(Recommend yes.)* [L2-01, L5-11, L6-10]
    - (c) Retire Ram's Horn? [L3-05]
25. **Loot prices:**
    - (a) Shelf pieces priced by contents (Common with armor about 240, Enchanted about 900)? Give numbers, or yes. [J7-01]
    - (b) Kessa's throws a night (a number, about 6)? [J7-07]
    - (c) Auto-stash finds on pickup when there is room? [J7-03]

## Deferred: not worth doing now

- L1-10: overlapping opposite keys cost about 30 ms. Last-key-wins can wait.
- L1-12: rumble and vibration. Worth more if a Steam pad audience comes.
- L6-12: lava and void play the same. Naming the variant is a nicety.
- L7-X2: Plate Armor dealt under Iron. Severity 1, and it is still an evolution partner.
- L8-X3: desktop history missing from saves.json. Only matters for the desktop build.
- L9-X1: server-mode two-tab outbox clash. Do it only beside G5.2.
- J6-07: the seal's kill goal ignores the tier. Severity 1, and it only shows with a full thaw.
- L3-08 and L3-X1 (G13.2): area and Echo caps only if a measurement shows they matter.
- L2-14 (G20.4): Ranked's curve until a measurement exists.
- J4-05's surface minimap (M). Fix the Controls words now.
- L8-10's key repeat. Page keys now, repeat later.
- L7-13's seven-day Daily history (about 1 KB of settings).
- J2-03 "make cards true" and J3-02's per-weapon reader table. Fix the words now.
- L4-07's per-hero ultimate twists for thirteen recruits: new content, held with G11.
- L5-11, L6-10, J5-06 (G31.2): design wishes for after the curve work.
- J1-02's lazy loading. Measure first, and do it before an itch release.
- Housekeeping, not worth a commit of its own:
  - dead `Hud.drawWarningIndicators` (`hud.js:1425`) and `Hud.drawSlots` (`hud.js:678`) with their comments;
  - the stale message "slowest hero 70" in `difficulty.test.js:343`;
  - the `hud.test.js:433` stub name;
  - `monster-cap.test.js:150-160` pinning a path the live horde never takes;
  - `waves.js:214-215` and `game.js:3199` stale comments;
  - the unwritten `input.js:56` pad.index (written by G2.3);
  - the `input.js:22-24` Ctrl+W comment;
  - `bots/tactician.js:3` (fold into G1.5);
  - `levelup.test.js:320`, `boons.test.js:59` and `fusions.test.js:74` blind spots (each fixed beside its bug).

## Coverage check

All 210 ids from the review's headings are placed, each in exactly one group. None could not be placed.

| Group | Ids | Count |
| --- | --- | --- |
| G1 Polish merge | L5-X1, L5-X2, L6-X1, L8-X1, L1-05, L4-04, L2-11, L5-06, L7-04, J5-02 | 10 |
| G2 Touch, focus, pause | L8-01, L8-05, L1-08, L8-02, L8-12, L8-04 | 6 |
| G3 Keys, mouse, Controls | L1-04, L6-08, L1-10, J5-09, J4-10, L8-08, L8-10, L1-12 | 8 |
| G4 Saves, reset, Records | L7-15, L8-X2, L8-11, L8-X3, L7-01, L8-07, L7-12, L9-06, L7-13, L7-X1, J1-05, L3-15 | 12 |
| G5 Run banking, tabs | L7-06, L9-05, L8-06, L9-09, L9-X1, J4-08 | 6 |
| G6 Hit grace | L1-01, L1-X1, L1-02, L2-02, L1-09, L1-11 | 6 |
| G7 Night opening, inflow | L2-01, L2-08, L2-09, L2-10, L2-X1, L2-12, L9-02 | 7 |
| G8 Cadence, fillers | L2-03, L3-01, L3-06, L3-10 | 4 |
| G9 Tier ladder, Normal | J4-01, L1-06, L6-13, L2-04, L2-07, L4-09, L5-14 | 7 |
| G10 Ultimates | L1-03, L4-03, L4-X2, J5-05 | 4 |
| G11 Reactions | L3-03, J3-07, L3-12 | 3 |
| G12 Fire loops | J2-02, J2-08, J2-10, J2-11, J2-09 | 5 |
| G13 Caps vs bands | L3-08, L3-X1, J3-03, J3-06, J5-10 | 5 |
| G14 Crypt targeting, minions | J2-01, L3-09, J2-07, L4-02, J2-05 | 5 |
| G15 Evolution dead ends, grants | J3-04, J3-05, J3-11, L3-02, L4-05, L3-13, L4-06, J4-03, L3-11 | 9 |
| G16 Dead cards, wares | J3-08, L7-X2, L3-05, J3-09, L3-07 | 5 |
| G17 Card and kit words | L4-10, J2-12, J3-10, J2-06, J2-03, J3-02, L3-14, L4-07, L7-14, L8-09 | 10 |
| G18 Champions | J2-13, J2-04, L5-10 | 3 |
| G19 Pressure kinds | L5-01, L5-07, L5-12, J5-03, L5-13 | 5 |
| G20 Bosses, Ranked | L5-05, L9-01, L6-05, L6-X2, L6-X3, L2-14, L2-06, L5-03 | 8 |
| G21 After 15:00 | L5-08, L9-04, L9-08, J4-09 | 4 |
| G22 Crypts | L5-02, J6-02, L5-04, L2-05, L6-02, J6-03, L6-03, J6-06 | 8 |
| G23 Dungeon Run | J6-01, L2-13, J6-07, J6-09, L9-03, J6-08, J6-04, L6-11, L6-07, L9-10, J6-05 | 11 |
| G24 First-run teaching | J1-01, J5-07, J5-08, J1-06, J1-04 | 5 |
| G25 World signposts | L6-01, L6-04, L6-06, J4-05, L7-09, L6-X4, L6-12, L6-09, L6-14 | 9 |
| G26 Run information | J4-02, L8-03, J4-06, J1-07, J4-07, L5-09 | 6 |
| G27 Sustain | L1-07, J5-04, L3-04 | 3 |
| G28 Gold and gear | J3-01, L9-07, L7-07, L7-11, L4-X1, L7-08, L8-13 | 7 |
| G29 Unlock gates | L4-01, L7-03, J4-04, L7-02, L7-10 | 5 |
| G30 Demo | L7-05, J1-03, L8-14, L4-08, J4-11 | 5 |
| G31 Late-night choices | L5-11, L6-10, J5-01, J5-06 | 4 |
| G32 Boot and load | J1-02 | 1 |
| G33 Loot branch | J7-01 to J7-14 | 14 |
| **Total** | | **210** |

Unplaced ids: none.
