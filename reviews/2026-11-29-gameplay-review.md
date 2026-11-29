# Gameplay and playability review · 29 November 2026

This review covers main at d4efe80 as it stands, plus the unmerged loot branch in its own section. It was made from the source only. Under your standing rule nothing was played, and no tests, bots, headless runs or browsers were used. Where a number comes from a bot, it is the polish branch's measurement and says so.

How it was done:

1. Nine reviewers each took one system: combat feel, pacing, builds, heroes, enemies and bosses, the world, the meta, the interface, and the rules engine.
2. Nine more re-read the code and tried to refute every finding.
3. Seven traced whole journeys: a first session, the weapons against their cards, the relics, boons, Armory and gear against their words, the genre benchmark, what the player decides, the Dungeon Run and a crypt by hand, and the loot branch. Their findings were checked the same way.

The result is 210 findings. None was refuted outright, but many came out narrower or a point lower than first filed. Only what stood is written here. Ids: L1–L9 are the systems, J1–J7 the journeys, X entries were noticed while checking. You can approve by id.

## Verdict

The skeleton is good and the reward craft is better than most of the genre: monsters shatter, chests and evolutions have a ceremony, a fall's results say what killed you, the cards tell the truth, the bosses play differently, and the five maps change how you move. The rules engine is disciplined: no softlock, no double pay, no NaN path was found in game.js.

What holds it back, in order:

1. **The night has the wrong shape.** At 2:00 what each monster asks jumps ×2.7 in one frame (slimes, a wave and the first bat batch together), and runs mostly end in minutes 2 to 5. After about 5:00 any contact kills an unprotected hero in under a second, so health stops being a gauge. A level-up screen opens every 6 to 10 s early on (L2-01, L2-02, L2-03).
2. **Choices run out early.** A new save's build is full by about 4:30 on Veteran, a full Armory's by about 8:30. After that every level-up is a filler and the game picks the Overcharge target itself. The second half of the night asks about one question a minute (L3-01, J5-01).
3. **The game tells the player too little.** It does not say:
   - what a hazard or a foe does;
   - how far a crypt is (the first map's nearest is more than a minute away);
   - what the Dungeon seal needs;
   - how many relic slots there are;
   - that boxes hold the only potions;
   - which evolutions are possible, or why a weapon will never evolve (L6-01, L6-04, L5-09, J6-01, J4-02, J4-03, L3-02).

   Begin Adventure now also skips the hero screen, the only place that said how the sword aims (J1-01).
4. **Several cards and kits are quietly wrong.** Blood Pact heals a hundredth of what it says and still blocks potions. Hellfire deals frost. A legendary's rank grant mislabels every weapon card, and can lock an evolution for good. The Necromancer's minions ignore the game's speed, and the Meteor Storm rains through crypt walls (L3-04, L3-03, J3-04, J3-05, L4-02, J2-01).
5. **Touch is second-class.** After any level-up the steering thumb is dead until lifted, and every crypt blow needs a new tap (L8-01, L8-05).

**The biggest single lever is still the polish branch.** It holds 177 fixes for presentation, run flow and recruit balance that main does not have. It is drifting away from main, though:

- both sides have changed the same 34 files since it was cut;
- main deleted the prologue that the branch's first-night purse and Whirlwind taste were built into (L7-04);
- the Sentinel came after the branch, so she keeps the old capped recruit weapon (L1-05).

Merge it soon, and you will need to rework those parts by hand. Of the findings here, 4 are fully fixed on it and 26 partly; everything else is on both.

## Recommended order

**1. Quick, clear bugs (each under an hour, no rule in the way):**

| Id | What |
| --- | --- |
| L3-04 | Blood Pact heals 0.002 HP a kill instead of 0.2% of health (`game.js:1510`: pass `p.maxHp * p.boonLeech`) |
| L3-03 | Hellfire deals frost, so it never scalds |
| L4-02 | Minions ignore the game's speed: on Elite a skeleton walks at 60% of its master's pace |
| L8-01 | Touch: the steering thumb is dead after every overlay |
| J2-01 | Meteor Storm, struck by hand in a crypt, rains on random foes through walls and wakes rooms |
| J3-04, J3-05 | Gear rank grants mislabel cards and can remove a relic from the run |
| L1-01 | A bite in the 0.22 s grace voids a boss's warned slam (add a second timer; the grace stays 0.22 s) |
| L8-02 | In fullscreen, Esc leaves fullscreen and does not pause |
| L9-01 | Ranked: one living lord blocks every later lord |
| L9-03, L9-06 | A Dungeon win under 4:00 is saved as a loss; a false NEW RECORD rings at every dawn |
| L8-07 | The Records tables overprint with 23 heroes |

**2. Telling the player:** show the Dungeon seal and what breaks it (J6-01), crypt distance (L6-01), hazard names on first meeting (L6-04), relic slots in the run (J4-02), why an evolution is blocked (L3-02, needs your call against rule 16), and the sword's aim on the first run (J1-01).

**3. The shape of the night (your numbers):** smooth the 2:00 step (L2-01, data only in `waves.js`), rescale the level curve so cards come less often early (L2-03), and give the back half teeth without touching your per-minute rule (L5-11, J5-01).

**4. Your calls:** the biggest are:

- the hero chain, with only the newest recruit counting (L4-01, L7-03);
- the Dungeon and Ranked hanging on the Necromancer (L7-10);
- flat ultimate damage (L1-03, L4-03);
- crypt lords' flat experience (L6-02, MO-7);
- the sword against an enraged lord's volley (J6-02, L5-02);
- Normal's walking pace (J4-01);
- a save export (L7-01);
- on the loot branch, Nanni's prices, which undercut the Armory about ninefold for armor (J7-01).

They are all in the "Your calls" table below with the rule each one touches.

## Scores by area

| Area | Score | Why |
| --- | --- | --- |
| Combat feel | 5/10 | Verification lowered several severities and made the touch rule an owner question, but the boss-blow shield and the flat ultimates stand, so the first-pass 5 holds. |
| Pacing and difficulty | 5/10 | The 2:00 stack, the level cadence and the small set pieces are real, but the claim that the night is decided before its first boss is not shown, and much of the flat back half and the tier gaps is the owner's own settled numbers. |
| Builds and choices | 5/10 | The checks softened several claims, but the main picture holds: the build is finished early, and two traps (Blood Pact, Hellfire) and the silent dead-end evolution are confirmed, so the score stays at 5. |
| Heroes | 6/10 | Checking the code made five of the ten items smaller: new heroes can wear stash gear for free, the Sentinel is mid-pack on main, and Ea-nasir's disc can be dodged. The chain, the minions' pace and the ultimates still hold the area back. |
| Enemies and bosses | 5/10 | Verification lowered most severities and turned several edges into documented owner decisions, but the concrete gaps (unseen gas, unbounded rally, frozen pressure kinds, silent shield, abandoned bosses) all stand on main, so the score stays at 5. |
| World, crypts and the Dungeon | 6/10 | Verification softened most items from severity 3 to 2, but the two silences that every new and demo player meets (far crypts on the Sunscorch, hazards never named) stand, so the first-pass 6 holds. |
| Meta, economy and modes | 6/10 | Verification lowered seven severities and threw out the bot run counts behind the slowest-ladder claims, so the meta is slow and opaque in places but not as starved as the first pass said. |
| Interface and controls | 5/10 | Every item was confirmed in whole or in part. Five severities came down by a point, and the branch closes almost none of them, so the first score stands. |
| Rules engine | 6/10 | Checking the code confirmed the first verdict: no softlock or broken core rule, and edge defects that are mostly smaller than first filed, with three moved to owner questions. |
| Journey: the first session | 6/10 | The first fight comes fast and is told well, but an untold sword aim, a silent 20 MB load and a demo with no counted goal make the first hour less clear than its systems deserve. |
| Audit: weapons against their cards | 6/10 | Each weapon works and its numbers are honest, but several evolutions, global cards and counts do less than they promise, and nothing on screen shows the gap. |
| Audit: relics, boons, Armory, gear and perks against their words | 6/10 | Relic and boon cards mostly tell the truth, but the best gear in the game makes weapon cards wrong and can silently block evolutions, and several stats a player pays gold for do much less than they say. |
| Benchmark against the genre | 6/10 | The core loop and the results reach the genre's standard, but the first tier is slow, and several things the save already knows (relic slots, evolutions, the map, how close a fall came) never reach the player. |
| Agency: what the player decides | 5/10 | Steering matters for the whole night only for the Ranger, and once the build is full the late night offers few real choices. |
| Journey: the Dungeon Run and a crypt by hand | 5/10 | The crypts play well for ranged heroes and the floors have real set pieces, but the Dungeon Run hides its one verb, has no number of its own to beat, and asks a melee hero to tank a crypt lord. |
| The loot branch (not on main) | 6/10 | The trade is sound and safe, but untuned prices, sealed finds and the walk keep it from feeling like the Diablo loop it aims at. |

## Fix list: severity 3 and up, no rule in the way (32)

Sorted by severity, then by effort. "Branch" says whether the unmerged polish branch already has it.

| Id | Sev | Effort | Type | Branch | Problem |
| --- | --- | --- | --- | --- | --- |
| J6-01 | 4 | S | design | partly on branch | The Dungeon seal has two speeds and neither is told: a full timed wait per floor, or one to two minutes for whoever strikes the ice. |
| J6-02 | 4 | S | balance | also on branch | For a sword hero a crypt lord is an armor check: at blade reach one arrow of every enraged volley lands. |
| L1-01 | 3 | S | bug | also on branch | Any bite opens a 0.22 s grace that also blocks boss slams, so a monster in touch can void a warned blast. |
| L1-03 | 3 | S | balance | also on branch | Arrow Storm and Cataclysm hit for fixed amounts while monster health rises thirteenfold, so by mid-night they kill almost nothing. |
| L2-05 | 3 | S | design | partly on branch | The start crypt pays 16 to 22 levels at 0:00 with the clock stopped and no risk, while a late crypt pays one to three. |
| L2-10 | 3 | S | balance | also on branch | Nightmare opens with 552 rats in about a second and a half, each 21% faster than a bare Knight. |
| L2-11 | 3 | S | balance | also on branch | On the polish branch a third of late champions are ogres with more health than the night's last boss. |
| L3-03 | 3 | S | bug | also on branch | Hellfire, the evolved Firebomb Flask, deals its blows as frost, so it never Scalds and Steamvent's 'frozen scald' never happens. |
| L3-04 | 3 | S | bug | also on branch | Blood Pact heals 0.002 hit points a kill instead of 0.2% of health, yet still stops all potion and elixir healing. |
| L3-09 | 3 | S | balance | also on branch | Shadowstrike's unaimed ring deals a kiting crypt lord a quarter to a third of the level-8 fan's damage, and evolves unasked. |
| L4-02 | 3 | S | bug | also on branch | Minions ignore the game's speed scale, so on Elite the Necromancer's skeletons walk at 60% of his pace. |
| L5-01 | 3 | S | clarity | also on branch | A Bloater's gas shows over the crowd only as faint motes, and boss quicksand, ice and hedges lose their red rim once they land. |
| L5-05 | 3 | S | design | also on branch | A boss left behind is never brought back and keeps casting at the hero, and in Ranked a living lord blocks every later one. |
| L5-07 | 3 | S | balance | also on branch | A Shaman's rally keeps nearby monsters a third faster 86% of the time, rallies other Shamans, and no weapon seeks it. |
| L6-04 | 3 | S | clarity | also on branch | No map hazard is explained in words, and the Sunscorch's first duststorm starts building at 2:00 of every night. |
| L7-04 | 3 | S | pacing | partly on branch | On main about half of first falls cannot buy the cheapest Armory rank, and the branch's cure sat in the deleted prologue. |
| L8-01 | 3 | S | bug | also on branch | On touch, a steering thumb kept down through a level-up, chest, merchant or pause steers nothing until it is lifted. |
| L8-02 | 3 | S | ux | also on branch | In fullscreen the browser keeps Esc: the first press leaves fullscreen and the run goes on unpaused. |
| L8-05 | 3 | S | ux | also on branch | On touch, every crypt blow needs a fresh second-finger tap, while a held key or pad button keeps striking. |
| L9-01 | 3 | S | design | also on branch | Ranked: a living lord blocks every later lord, and the Butcher, with no blow beyond 220 px, can be left behind. |
| J3-04 | 3 | S | bug | also on branch | With a gear grant of +1 rank to held weapons, every weapon card shows the wrong level's text and number line, and the 8th-level card gives nothing. |
| J4-02 | 3 | S | clarity | also on branch | Nothing in a run shows the three relic slots, or warns when a card would take the last one. |
| J6-03 | 3 | S | balance | also on branch | A crypt's sleeping packs grow with the night while its lords stay flat, so from about 10:00 the guards outweigh the lords. |
| L1-05 | 3 | M | balance | main only | The Sentinel joined main after the branch was cut, so she keeps the capped cut the branch reworked for the other recruits. |
| L2-03 | 3 | M | pacing | also on branch | A level-up screen opens every 6 to 10 s through the first five minutes, because the level curve predates the horde's x4. |
| L3-01 | 3 | M | design | partly on branch | From about 4:30 (new save) or 8:30 (full Armory) on Veteran every level-up is a filler, and the game picks Overcharge's weapon. |
| L7-01 | 3 | M | design | also on branch | A web save cannot be backed up or moved: the whole profile lives in one browser's storage. |
| L8-07 | 3 | M | bug | also on branch | The Records HEROES and RANKED tables were sized for nine heroes and overprint with 23 at the base 480x270 layout. |
| J1-02 | 3 | M | performance | also on branch | Before the title the page fetches about 20 MB and decodes every sprite's pixels under one line of text that never changes, even when a file fails. |
| J1-03 | 3 | M | design | main only | The demo's only goal is a won 15:00 night with each of three heroes, never counted, and its results show no distance bar. |
| J2-03 | 3 | M | clarity | also on branch | Cards that promise cooldown, count or area for every weapon each miss part of the arsenal, the Lantern's own partner relic among them. |
| J5-01 | 3 | M | design | also on branch | Once the build is full the night asks little, every detour has one right answer, and each shrine works only once a run. |

## Your calls: findings that touch a settled rule or a dated decision (80)

| Id | Sev | Question | Rule or decision in the way |
| --- | --- | --- | --- |
| L2-01 | 4 | At 2:00 what each monster asks jumps x2.7 in one frame, as a wave starts and the first bat batch is often still landing. | The back half's flat growth is the owner's 18 November rule that Survival adds a fixed amount of health each minute (test/difficulty.test.js:499, README:48). The early ramp starts from a tiny base that a level-1 Longsword overkills, so a steep start is how the night gets anywhere at all. |
| L2-02 | 3 | From about 5:00 on Veteran, or 3:00 on Elite, contact fells a hero with no defensive investment in under a second. | The 0.22 s grace is the owner's of 23 October (0.6 s before), chosen so a crowd hurts more than one foe, and damage went up 20% on 20 October because the game was too easy. Winners take almost nothing after the opening, so the back half needs this threat. |
| L2-04 | 3 | Packs were not tripled with swarms and rings, and on Normal every set piece after 5:00 is under five seconds of its stream. | Normal's 'Timed event sizes stay as before' is the owner's of 29 October, pinned by test/difficulty.test.js:349-352. A pack is meant as a tight strike from one side, and the 27 October pack floor of six was already his answer. |
| L2-06 | 3 | The Sunscorch, where every new player starts, opens on a boss with 38% more health than the Darkwood's first boss. | Boss health numbers and each map's boss order are the owner's: a boss keeps his own body's health so he is the same fight wherever he appears, and the Sunscorch's softer blows and horde already make its Butcher easier. |
| L2-09 | 3 | The first bat batch's length is rolled: in three nights of four it runs into the 2:00 slimes and wave. | The 2-5 swarms per batch is the owner's of 22 October, and this fix keeps it. The longest batch pays about seven levels just when the hero needs them. |
| L3-02 | 3 | A weapon whose partner relic is still locked shows the usual '?' hint, so it never evolves and the player is not told. | Rule 16 (relics stay unknown): any state told about an unknown partner gives away part of the secret, and today the card already says a matching relic is needed and the Codex lists every locked relic with what opens it. |
| L3-07 | 3 | The merchant's Whetstone and Polish go to targets the game picks at prices a level-up beats, and Fortune Cards sell when unusable. | Rule 10 and G6's approved ware list (21 November): the stall is a week old and built as proposed, the draught is a real purchase, and wares with game-picked targets keep a mid-fight modal to one glance. |
| L3-13 | 3 | The Phoenix Heart, bought for 750 gold, is never offered while the relic bar is full, and nothing tells the player so. | His Phoenix Heart design of 16 and 20 October (it needs a signature evolution, evolves any weapon, and is sure on the next two level-ups): a late reward that needs room, and a player who learns this keeps a slot free. |
| L4-01 | 3 | Only a run with the newest recruit opens the next hero, and 20 of the 21 bars lie past the first boss. | The documented chain (README.md:176; expansion/roster.js:15-16), pinned by test/profile.test.js:246-272, with G11 and FH-13 both held. The case for leaving it: a fixed order makes every player meet every hero, and the rule fits in one line on the card. |
| L4-03 | 3 | Ultimates hit for flat damage times might while horde health grows thirteenfold, so the damage ultimates stop killing mid-night. | Rule 2 and the 27 October 2026 call at game.js:1395-1396 that the ultimate grows only with its own strength. The case for leaving it: late in a night the cards carry the damage and the button buys breathing room (Whirlwind halves damage taken, Sanctum stuns and heals). |
| L4-05 | 3 | The Necromancer's Raise Dead and the Druid's Roots cannot evolve until some run on the save passes level 45 or 8:00. | The 21 October 2026 progression call (progress.js:4-10, 'lock as much as possible initially'), held by test/progress.test.js:136. The case for leaving it: the lock lifts for good after one long run, and the Necromancer has a second signature that evolves freely. |
| L5-02 | 3 | An enraged crypt lord aims its three-arrow spread at release, so a full-speed strafe on Normal walks into the outer arrow. | README.md:114 documents the 340 px/s, the 0.35 s wind-up and the enraged spread (commits 01812a7 and 33f95d7), and tests pin it; the case for leaving it is that a lord is meant to be the gear's price, only one arrow lands, and a pillar ends the volley. |
| L5-04 | 3 | No enemy shot is scaled by the tier's pace, so on Normal the hero walks at 56% of Elite's speed against the same bolts. | Rule 14 slows walking only, and whether shots slow too was asked on 23 October and as D5 on 27 October without an answer; the case for leaving it is that Normal already halves every blow, and Veteran's hero is nearest the speed the bones were tuned at on 15 October. |
| L6-01 | 3 | On the Sunscorch, the demo's only map and every new save's first, the nearest crypt is 71-82 seconds' walk away and nothing says so. | A cave near the start would bend the owner's 28 October spacing ('2 mins walk apart', corridor.js:2-4); the hint does not touch it, and the first cave already sits at half that spacing. |
| L6-02 | 3 | Crypt lords pay flat experience: a crypt entered at 0:00 gives about 22 level-ups, a late crypt's four lords only 5 to 11. | MO-7, open since the 22 November report (darkwood.js:239-240: 'going in is meant'). The case for leaving it: a 0:00 crypt is a real fight (lords have 4,320 health on Normal, 80 s or more each for most heroes), and early experience against late gear may be the jackpot he wants. |
| L7-02 | 3 | A second map opens only after a won night, and how many runs that takes a human is not measured. | README:116 and README:181, a night won opens the next map (pinned by test/profile.test.js:445-447): a new land is the natural prize for a first win, and opening it at 9:00 hands that prize to a fall. |
| L7-03 | 3 | Each new hero needs one long run with the hero before him, and nothing adds up across the 21 rungs and 130 minutes. | G11 (21 November, held: ask) and FH-13 / ME-5 under 'For the owner to decide': a deed in one run is the game's whole unlock language, and a cumulative clock would let ten one-minute falls recruit a hero. |
| L7-05 | 3 | The demo sells the whole Armory and gear chase, keeps it in a separate save, and never tells the player. | Commit 2521565 (25 November 2026, 'isolated saves and progression'): a separate save keeps the demo from pre-farming or damaging the full game's profile, and an open Armory makes the demo's loop last. |
| L7-08 | 3 | Worn gear can add up to 20 armor against the Armory's 6, and every balance table was measured with none worn. | His armor rule (16 October: 10% a point, 95% at most) already bounds gear, and a full legendary set is the end of a long chase that should feel armoured. |
| L7-10 | 3 | The Dungeon opens only on a Necromancer win, and Ranked only after five Dungeon clears in a fixed hero order. | README's unlock ladder, items 3-5, pinned by tests and kept on purpose when heroes were added (profile.js:16-17, 20 October 2026): a named hero's deed gives the first five a story and makes sure a player has used a summoner before the crowd-heavy modes. |
| J1-01 | 3 | Begin Adventure skips the hero screen, the only place that says the Longsword cuts sideways and when the padlocked orb opens. | Rule 6 (a standing hero never turns; the sword swings sideways only): unchanged, only told. |
| J2-01 | 3 | Meteor Storm ignores the Fireball's aim: struck by hand in a crypt, it rains on random foes on screen, through walls, and wakes sleeping rooms. | Rule 7 (the hero's own weapon, struck by hand, in a crypt): the fix makes the strike land where the player aims. The rule itself is unchanged. |
| J2-02 | 3 | One hit lock per foe for the whole weapon stops Guardian Blades growing after level 3 and wastes the Moonglaive's extra glaives on one foe. | Rule 15 (shared weapons sit at 0.5-1.2x the median): lifting the lock raises two shared weapons, so they need re-banding. |
| J3-01 | 3 | Greed's '+10% gold' rounds away on every 1-gold coin, and the wage, the win bonus and chest gold never see it. | Rule 1 (the grind is by design): Greed working as written would make the grind a little faster. |
| J3-03 | 3 | Echo's '+1 projectile for every weapon' skips six weapon families and seven recruits' evolved signatures, which already sit on a hard cap. | Rule 15 (signatures at 1.5-2.5x the shared median): lifting the caps raises evolved signatures, so recheck them against the band. |
| J3-05 | 3 | A legendary that names one relic or weapon removes it from the run's cards, so evolutions that need that relic can never happen. | Rule 16 still holds: neither fix names an unknown relic on a card. |
| J4-01 | 3 | Normal, every new save's first tier, moves the hero at 63.5 px a second: about 10 seconds to cross the screen. | Rule 1 (the grind is by design) and the owner's Normal of 23 October ('30% slower'): the pace is his decision; this only asks how long the grind should be. |
| J4-03 | 3 | The save records 54 evolutions, but no page, count or record row ever lists the ones found. | Rule 16 is kept: nothing is named before it has been made once. |
| J4-04 | 3 | After the 66,530-gold Armory, gold buys almost nothing, and the hero line can be advanced only by playing its newest recruit. | G11 (the unlock chain) is held for the owner, and his 28 November loot branch already answers late gold with a gambler; leave it until he rules on both. |
| J4-05 | 3 | Above ground Tab and M do nothing: the map opens only in crypts and the Dungeon Run, though the Controls page lists it unconditionally. | Rule 13 is kept: the map shows only on request, nothing joins the standing HUD. |
| J4-06 | 3 | After a fall, the results never say how much health the boss had left, or that a weapon was one chest from evolving. | Rules 13 and 16 are kept: nothing is added to the HUD and no evolved form is named. |
| J5-02 | 3 | The bot that sets hero balance reads every weapon's cooldown and steers in 24 headings, which no keyboard player can do. | Rule 13 limits only the top HUD, and rule 12 forbids an outline. A line under the hero's own bar touches neither. |
| J5-04 | 3 | Boxes give more potions and fury than anything else, yet three in four are empty and nothing shows which ones hold loot. | Rule 5 and the 14 November 'one box in four' are kept as totals. The owner may still want every box to feel the same. |
| J6-04 | 3 | A Dungeon guardian standing in rock cannot be shot, but his nova, slam and meteors still land through the wall. | Rule 4: the Dungeon Run horde walks through walls. The small fix keeps that and only stops casting from inside rock. |
| L1-02 | 2 | Touch damage is one blow per 0.22 s however many monsters touch, and the first in the list sets its size. | Rule 20, rule 1, and the owner's cut of the grace from 0.6 to 0.22 s on 23 October (commit 0883075). The case for leaving it: the number was tuned by play, and every hero's health and every bot table rests on it. |
| L1-04 | 2 | Crypt strike is bound to X and both Shifts only, and Windows' Shift shortcuts may open a dialog that pauses the run. | Rule 7 and the owner's words of 16 October name X and Shift as the strike keys. Adding keys keeps them, and the case for leaving it is that Shift is the key players expect and the pause is safe. |
| L1-06 | 2 | The crowd's 40 px/s push cap is the same on every tier, so it takes most of Normal's slow pace. | Rule 14 as worded on 23 October says Normal slows walking only, and clocks and attacks keep real time. That blocks stretching the gust's warning, and the case for leaving it is that a gust is meant to catch a hero who stands still. |
| L1-07 | 2 | A potion or elixir walked over at full health is spent for nothing, and so is a fury orb at a full orb. | The 16 October decision that pressing the ultimate 'should be a decision' (player.js:46-48) argues against banking fury orbs. Box loot was halved twice (22 October and 14 November), so allowing more healing that counts is his call. |
| L2-07 | 2 | Normal's stream climbs from 39% of Veteran's at dusk to 72% at dawn, and Elite asks four to six times Veteran's monster health. | Rule 14 (the three tiers, Normal as Veteran with cuts) and the owner's 16 October Veteran numbers (70% less health, half the blows). The ladder measures as designed, and ten Oaths already sit between the rungs. |
| L2-08 | 2 | The night's big composition steps land on set pieces: 9:00 with the second boss, and 12:00 with the Wraith ring and a wave. | The 9:00 step is the owner's 'last 6 minutes, 30% more' of 16 October. D14 raised this exact stack on 27 October and he kept it at 9:00, and the 12:00 ring sits there on purpose to clear the Lich. |
| L2-14 | 2 | Ranked replays the Elite night for fifteen minutes, then health compounds only from 25:00; where top runs really fall is unmeasured. | Ranked's shape is the owner's: a rank ladder to an hour (Hero at 30 minutes, Immortal at 60) and today's curve from D10(b) of 27 October, which he had built. The first fifteen minutes are a full Elite night with three lords. |
| L3-05 | 2 | Ram's Horn adds 2.7 px to a sword blow at full rank, and Vampire Fang ranks 2-5 add nothing after the first minutes. | His knockback cut of 15 October ('drop the pushback by 2/3'): Ram's Horn at 0.5 a rank would give 12.6 px a sword blow, more than before the cut, and the relic does no harm as it is. |
| L3-06 | 2 | A Purse of Gold pays 68-93 gold before greed at every filler level under ALWAYS, and nobody has measured whether that out-earns a won night. | The gold filler under ALWAYS is his design of 16 October, sized in README line 68. It is the one filler that trades power now for progress later, and the whole Armory costs about 66,600 gold. |
| L3-10 | 2 | Once the build is maxed, every chest still plays its full screen to pay fillers and gold, and a boss chest reads 'Blessing x3'. | His chest wording of 16 and 22 October and his 'casino bling' standard, with C13b and C14 still open: the chest is the casino moment and the only evolution trigger, and one press skips it. |
| L4-08 | 2 | A demo built from main today would ship the Ranger's weakest-signature bow and a locked ultimate on each hero's first run. | The first-run ultimate lock (21 October 2026, game.js:408-409) and the straight-firing bow. The case for leaving them: the locked orb gives a first session its first goal. |
| L4-09 | 2 | Normal's steady stream is 39% of Veteran's at dusk and 68% at 13:00, because the tripling comes after the soft cap. | Rule 14 and the 29 October 2026 tripling (data/difficulty.js:106-109). The case for leaving it: the owner tripled the stream because Normal felt empty, and with slower monsters and halved blows a fuller late stream gives a Normal night its horde, experience and gold. |
| L5-03 | 2 | The Sunscorch, a new profile's only open map, opens with a 26.9k Butcher, 38% more health than the Darkwood's first boss. | Boss numbers are the owner's (README.md:155 'as ever', test/maps.test.js:129 quotes 'do not alter their health by too much'), and this already waits as PD-1, BS-12 and FH-12 / PD-6; the case for leaving it is that health is not difficulty, and this slow, plain opener is already beaten more often than rule 1 asks. |
| L5-08 | 2 | By design the horde stops at 15:00 while the final boss stands, and a Butcher-kit boss then leaves a quiet duel with no clock. | README.md:103 and test/level-completion.test.js:108-125 make the hordeless overtime a 30 October decision after his '15 minutes should be 15 minutes' (D15); the case for leaving it is that a hero who survived fifteen minutes should not be ground down by a horde after 0:00. |
| L5-09 | 2 | In play nothing explains a foe: no first-meeting line, no bestiary, and a champion's affix is only a colour. | Rule 13 (bare HUD) touches only affix words on a champion's banner, which is DF-13 and already his to decide; the case for leaving it is that the genre teaches by death and the results already name the killer. |
| L5-14 | 2 | Pace classes are pinned to the bare Knight, so 17 of 23 heroes are slower than the swift class on Elite. | Rule 14 (four classes, swift = the bare Knight, Nightmare swift = 1.05 of a full-Swiftness Knight), set on 20 October after he tried a per-hero pace and dropped it the same day; the case for leaving it is that a slow hero is that hero's trade and the Praetorian stands at 1.16-1.20 of the median. |
| L6-07 | 2 | The Dungeon Run's stairs open on the guardian's loot tile and take the hero at a touch; a crypt's exit hole also leaves at a touch. | The hole is the owner's exit of 15 October (test/dungeon.test.js:220-222). It takes all loot along, so on main a touch exit costs nothing beyond rooms not yet fought. |
| L6-08 | 2 | The crypt's strike has no toggle, and naming Shift beside X invites Windows' Sticky Keys and Filter Keys prompts, which pause the run. | Rule 7 names the keys ('struck by hand, X or Shift'). A LOCK option that keeps striking is no longer 'by hand', and holding Shift is a PC convention most players never trip. |
| L6-10 | 2 | Eight kinds of landmark stand on the maps, and in play they are only scenery and collision posts. | Rule 5 (heals and power-ups come from breakables, the Protection shrine being the one exception) and rule 1 (power comes through the grind). The 17 October review itself warned that rewards from scenery change the crypt economy. |
| L6-11 | 2 | On a Dungeon Run floor the horde walks through walls that stop the hero's arrows, bolts and Arcane Ray. | Rule 4 (27 October: monsters go through walls with a slight speed cut). The 27 October B7 answer kept the walls for shots, README:163 says the walls still stop him, and the same walls shelter him from the floor's shooters. |
| L7-06 | 2 | A fall is banked only after the 3.5 s death scene and a win only at FINISH, so a tab closed earlier loses it. | Rule 8, progress written when the hero falls, the player quits, or wins and returns to the menu: banking at the killing blow fits it, banking at dawn does not quite, and the win panel already says that FINISH banks the rewards. |
| L7-07 | 2 | Oath heat pays on a fall too, and Iron, Silence, Kings and the Dark can cost a fresh hero nothing. | README:161 (heat raises found gold, wage and victory bonus alike) and his 25 November call that Famine doubles the gold (uncommitted, polish worktree): oaths are meant to pay, and paying only on a win would make each oath pure risk for players who lose most nights. |
| L7-11 | 2 | The identification price never comes down: from the 13th reading, a blue costs more to read than to sell. | README:198, the ramp 'across the whole save', pinned by test/identification.test.js: after the Armory gold has almost nothing else to buy, and a rising price keeps late gold meaningful. |
| L8-06 | 2 | A reload or a closed tab ends a run with no warning and keeps none of its gold or gear. | Quit ends the run (16 October): progress is saved only when a run ends. The warning saves nothing, so the rule stands. Making a closed or hidden page count as QUIT RUN would bend it, and cannot be done reliably because submitRun is asynchronous. The case against the warning: the browser's dialog is generic and also nags a player who closes on purpose. |
| L8-08 | 2 | Keys cannot be rebound, the Controls dialog mixes all devices and misses inputs, and Enter on a volume row follows the mouse. | Shift as a strike key is the owner's own choice (16 October, rule 7), and BONE KING and WEAPON SOUNDS were added on purpose and are tested (test/music-menu.test.js:195-201). Leave those three and rebinding to him: two full key sets already cover left-handed and one-handed play. |
| L8-14 | 2 | The demo replaces RECORDS with ABOUT THE DEMO, so demo players see no totals or run list, though a history is written. | The swap was built on purpose with the demo (2521565, 25 November: 'These are product limits'), and the two-step trial flow is the owner's, pinned by test/trial-maps.test.js. Case for leaving it: a demo is thin by design, and ABOUT THE DEMO with its FULL GAME labels advertises the full game. |
| L9-04 | 2 | After 15:00 no fresh horde comes and the final boss gains nothing, so a hero who lives that long can stall him. | Documented and tested design from 30 October: README.md:103, 'the remaining fight continues without fresh regular hordes', pinned by test/level-completion.test.js:108. Overtime keeps a kill-required night winnable for a hero who cannot fell the boss amid the horde. |
| L9-05 | 2 | A run is saved only when the results open, so a tab closed between dawn and FINISH, or at a fall, loses it. | Rule 8 (2026-10-16): no saved runs, progress is saved only when a run ends, never add run checkpoints back without asking. A run is whole or nothing, and the panel already says the rewards bank on FINISH. |
| L9-10 | 2 | Taking the stairs brings the whole floor's loot along by design, so the side-room chest is paid without being found. | aa6112e, 27 October 2026, from B1 of that review: 'Nothing is lost between worlds: a floor's loot comes down the stairs with the hero'. A chest left on a destroyed floor would repeat B1's complaint for a player who missed a room. |
| J1-04 | 2 | The HUD points a first-run Knight at two crypts 61-80 s away, where each lord takes about 88 hand strikes. | Rule 7 (in a crypt only the hero's own weapon, by hand; the clock stops): unchanged. The arrow range is a deliberate choice (topology/corridor.js:47-49). |
| J1-07 | 2 | Every time goal is in minutes survived, but the Survival clock counts down from 15:00. | Rule 13 (the top HUD is a bare clock): unchanged; the fix uses banners. |
| J2-13 | 2 | Champions ignore shoves, fear, pulls, confusion and Rimeheart, yet a weapon's stun, root or freeze holds them fully. Which rule is meant? | No settled rule covers this. It touches the champion rule in the enemies.js:33-35 comment, and holding champions may be a deliberate reward for Lightning builds. |
| J3-06 | 2 | Recruit signatures cap their reach and duration near the evolved weapon's own values, so the Giant's Belt and the Hourglass go dead right after evolution. | Rule 15 (signature band): bigger evolved reach raises these signatures' damage, so recheck them against it. |
| J3-10 | 2 | Six small card and banner untruths: Rimeheart's rest, the Lantern's elixirs, Oath of Kings, Blood Tithe, repeat shrines and luck's potions. | Rule 17 (crypt loot is pure RNG) is untouched: (f) concerns field boxes. |
| J3-11 | 2 | Owner's call: a legendary's grant can give any hero another class's signature weapon, or a weapon the save has not unlocked yet. | Rule 15 (one signature per hero, no shared copies of signatures): the case for leaving it is that a legendary is rare and a borrowed signature at level 1 is a small, fun treat. |
| J4-07 | 2 | Every goal is set in minutes survived, but a Survival run only shows minutes left, so a near goal is invisible. | Rule 13 is kept: the top HUD stays a bare clock. |
| J4-08 | 2 | A fall cannot be cut short: 3.55 seconds of the death scene read no key, then the results need several presses. | Rule 19 is kept: no TRY AGAIN, the walk through camp stays; only the wait becomes skippable. |
| J4-09 | 2 | After 'Dawn breaks!' nothing is swept in: the player walks for loose gems and coins, and what is left at FINISH is lost. | Rule 5 is kept: a box's loot is still not pulled. |
| J5-05 | 2 | A full fury orb wastes every kill, wound and orb that would fill it, so pressing the ultimate as soon as it lights always wins. | The owner's note of 16 October (player.js:46-48) says the orb 'should not be permanently ready'. A banked charge would keep one ready most of the night. |
| J5-06 | 2 | Only 3 of the 23 shared weapons follow the way the hero faces or walks; the rest pick their own targets. | Rule 6 holds (no weapon turns him). Rule 15: the bow stays the only weapon that flies where she walks. |
| J5-07 | 2 | The Knight's blade cuts only left or right, but his cards say 'in front' and 'behind', and the first run skips the screen that explains it. | Rule 6 (sideways only, 45 degrees) is kept. Only the words change. |
| J5-08 | 2 | The run never teaches that a tap aims the Ranger's bow and standing keeps it; its only movement hint is 'Keep moving'. | The bow stays straight and aimed by walking (the owner's weapon model). |
| J6-09 | 2 | The Dungeon Run keeps no best time, so after the first clear a run has nothing of its own to beat. | Rule 13 (a bare clock on the top HUD) is not touched: the record lives on the results and the trial card. |
| L3-15 | 1 | The Daily Night fixes map, oaths, Veteran and world seed, but cards and chests still roll freely and the hero is free. | G5 fixed the hero, the polish branch's MX-5 made him a choice, and equal cards need an equal pool, against his 21 October rule 'lock as much as possible initially'. The Daily is a personal streak with a line to paste. |
| L6-12 | 1 | The Abyss's lava and void nights play the same: both are one wall the hero cannot enter, and lava burns nobody. | The two looks are his request of 28 October (biomes/hell.js:200-203). Because they play the same, neither night is the easy one on the hardest map. |
| J1-06 | 1 | Controls lists R reroll and B banish, but on a new save R does nothing and B only buzzes, and nothing in a run says where they come from. | Rule 10 (rerolls and banishes only from the Armory): unchanged, only told. |

---

# The findings, area by area

Each entry: what the player meets and why, then the fix. Severity 5 spoils runs or progress for many players, 4 clearly hurts fun or fairness on a common path, 3 is noticeable friction, 2 minor, 1 a nit. Effort S is under an hour, M an afternoon, L days. "Confirmed" means a second reviewer re-read the code and agreed; "partly" means only the part written here stood; "noted" was seen while checking something else and not separately traced.

## Combat feel · 5/10

On main the hits feel rewarding and the threats are drawn clearly, but the danger rules are thin in places. Every blow on the hero shares one 0.22 s grace, and touches are tested before effects, so a bite just before a boss's slam voids the slam. Touch damage is the same 4.3 blows a second from one monster or fifty. That is the owner's tuned rule, so changing it is his question, not a defect. Arrow Storm and Cataclysm hit for fixed amounts and kill almost nothing by mid-night, and smaller points cost a few potions, about 30 ms on a reversal and a quarter second of hidden view after an ultimate. The polish branch scales wounds, shake and sound to the blow and keeps the struck hero opaque, but every item here is still present there, and the Sentinel will need the recruits' rework when it merges.

**Keep:**

- Being hurt shoves every foe within 30 px back about 12 px (player.js:733, game.js:2350-2359), which gives a surrounded hero a beat to step out; keep it in any grace rework.
- Foes' shots are drawn unlit over everything at 1.25 times their sprite, are not stopped by the hero's grace, and the hero is drawn last over every blast with his ground ring on top (projectiles.js:396-398, 505-508; game.js:3501-3504).
- Fury is capped at 30 a minute from kills while a whole lost health bar gives 80 (player.js:62-73, 811-823), so the ultimate tends to be ready when the hero is in trouble, and its launch stops the world 0.2 s and ends with a receipt (ultimate.js:11, game.js:2545-2553).
- A fall is explained: the results name the killer and the blows of the last 5 s (player.js:720-724, shared/history.js:14-27).
- Terrain traps are fair by construction: quicksand slows and never holds, a gust is never laid on a hero who cannot move, and frost has a 1.5 s grace after it (player.js:108-118, hazards/gusts.js:93-112, 156-186).
- Feedback is capped so it never buries the fight: tiered damage numbers, sound limits per cue and a particle budget (numbers.js:57-62, audio.js:314-322, game.js:3072).

### L1-01 · Any bite opens a 0.22 s grace that also blocks boss slams, so a monster in touch can void a warned blast.

*Severity 3 · bug · confirmed · effort S · also on branch*

In a boss fight the red warning circle sometimes does nothing. Every blow on the hero sets one shared timer, invuln = 0.22 s, and hurt() refuses all damage while it runs. Each frame, monsters' touches are tested before effects, which is where a boss's slam, sweep and stamp, Sylvaine's hedge and a Bloater's gas land. So a bite in the 0.22 s before the blast voids it. The Bone King's nova does 135 health on Elite and 67 on Veteran and Normal to a bare Knight with 85, and a bat's 10-point bite cancels it. The code is doing what it was written to do, and it favours the player.

**Fix:** Keep invuln as it is. Add a second timer, set only at player.js:709 and run down beside it at 647. Warned boss blows (bosses.js:74, 150; boss-mechanics.js:74, 191, 231) land when invuln is no greater than that timer. Touches, shots and tests that set p.invuln keep their meaning. Boss fights get harder, so redo the bot tables.

**Branch:** Same timer and order on the branch, and BS-1 (longer warnings) and CF-1 (wounds by weight) are spent on blows that can still be voided.

**Correction:** There are no rats at 4:30, steady touch is not the normal state of a night, standing in chaff is no tactic, and this is the stated design rather than a slip, so severity is 3, not 4.

Code: `public/js/game/player.js:709`, `public/js/game/game.js:3025`, `public/js/game/effects.js:1293`, `public/js/game/bosses.js:74`

### L1-03 · Arrow Storm and Cataclysm hit for fixed amounts while monster health rises thirteenfold, so by mid-night they kill almost nothing.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: B10*

Six heroes (Ranger, Marksman, Trailblazer, Boltguard, Sorcerer, Arcanist) have ultimates that only deal damage. Late in a night the receipt banner shows them killing little. Every ultimate blow is a fixed number that only might raises: 26 an arrow, 55 a meteor. B10 (27 October) removed the +4% a level, but the base damage was never retuned. At 10:00 monster health is 9 times its start, and Elite multiplies it by 4.41, so a Skeleton has 635. A full-Armory arrow does 44 and a meteor 77. The other seventeen ultimates keep their main effect (roots, stun, haste, knights).

**Fix:** Give the two pure-damage ultimates a damage floor as a share of the target's max health, for plain foes only (not bosses, lords or champions). The places are Arrow Storm at effects.js:1513 and the meteor burst at effects.js:1043, called from game.js:2565. Leave the Whirlwind, Purge, the knights and the control ultimates as they are. tools/dps.mjs cannot check this because it runs without ultimates. test/ultimate.test.js and seeded runs that press the ultimate will move.

**Correction:** Ultimate blows do grow with might, and only the six pure-damage ultimates are left with nothing. Multiplying by the signature's rank would count Purge's crossbow damage twice.

Code: `public/js/game/effects.js:1513`, `public/js/game/game.js:2565`, `public/js/game/game.js:1395`, `public/js/data/waves.js:93`

### L1-05 · The Sentinel joined main after the branch was cut, so she keeps the capped cut the branch reworked for the other recruits.

*Severity 3 · balance · confirmed · effort M · main only · earlier: HB-1, HB-2, HB-3, WB-1*

On main all thirteen recruits still have capped signature weapons, so today the Sentinel matches her peers. The problem comes when the branch merges. Her Watchblade cuts only on the side she faces, in a lane 32 px long and 14 px across. It hits at most 2 foes, plus 2 on every third swing, and a foe it kills still counts against that cap. That is about 3 foes a second against a Veteran horde arriving at 6.4 a second at 1:00. Her speed of 0.94 makes her the slowest hero: 79.9 px/s on Veteran against rats at 81.6. She is the last recruit of the chain, and nobody has measured her survival.

**Fix:** Do it as a step of the merge, not on main. Give sentinel-behavior.js the branch's blade pattern (as in the branch's footman-behavior.js). Then bench her and re-cut her 130 damage as HB-3 did, or she breaks rule 15's signature band. test/expansion-sentinel.test.js:31-32 pins today's cut. A cut on her other side must not turn her (rule 6).

**Branch:** She is not on the branch, where the twelve other recruits were reworked under HB-1, HB-2, HB-3 and WB-1 (e875cc2).

**Correction:** On main all thirteen recruits are capped alike, the lane is 14 px across, not 7, and she becomes the odd one out only when the branch merges.

Code: `public/js/expansion/weapons/sentinel-behavior.js:47`, `public/js/expansion/weapons/sentinel.js:8`, `public/js/expansion/roster.js:43`, `public/js/expansion/weapons/footman-behavior.js:70`

### L1-02 · Touch damage is one blow per 0.22 s however many monsters touch, and the first in the list sets its size.

*Severity 2 · owner-question · confirmed · effort S · also on branch*

A lone straggler bites as often as a horde: 4.3 blows a second at 60 fps. Each touching foe calls hurt() every frame with no clock of its own, so only the hero's grace limits it. The size of the blow comes from the first toucher in the enemy list, and swap-removal shuffles that list. Late in a night that ranges from a bat's base 3 to an ogre's 20. On the first run (Knight, Normal, the Sunscorch) one scarab at 0:40 takes 5 of his 85 health a blow, 21 a second, so a hero who stands still dies in 4 s. Champions are never shoved back.

**Fix:** His choice. Today's rule is simple: being touched costs about four blows a second. A bite rest per foe would soften lone touchers. Set it only when hurt() returned more than 0, and clear it in Enemy.init. But a 0.66 s rest gives fewer blows than his old 0.6 s grace did. It also eases Normal and the first minutes, refuses dash blows and breaks test/bots.test.js:14 and 77-80. Decide it together with L1-01.

**Your rule:** Rule 20, rule 1, and the owner's cut of the grace from 0.6 to 0.22 s on 23 October (commit 0883075). The case for leaving it: the number was tuned by play, and every hero's health and every bot table rests on it.

**Correction:** The proposed 0.66 s rest per foe would undo the owner's 23 October change for a lone toucher rather than serve it, and there are no rats after minute 3.

Code: `public/js/game/enemies.js:620`, `public/js/game/player.js:707`, `public/js/game/game.js:3025`, `public/js/game/game.js:2353`

### L1-04 · Crypt strike is bound to X and both Shifts only, and Windows' Shift shortcuts may open a dialog that pauses the run.

*Severity 2 · ux · partly · effort S · also on branch*

In a crypt, a player who holds Right Shift to strike may meet a Windows system dialog. Strike is X, ShiftLeft and ShiftRight only (input.js:24), a held key keeps striking, and keys cannot be rebound. By default Windows offers Filter Keys after Right Shift is held 8 s, and Sticky Keys after five Shift taps with no other key between. The dialog takes focus, so the game pauses and no health is lost. A held Left Shift and X are safe. Not checked on a real machine: holding Right Shift for 9 s in a crypt on a stock Windows 11 PC would settle it.

**Fix:** Add J and K, plus Z and C for arrow-key players, to the strike binding at engine/input.js:24 and to the Controls line at ui/screens.js:1276. Leave the on-screen prompt and the mouse alone: a held mouse button would pick a card on release if a level-up screen opened during the hold. test/hud.test.js:454 pins the 'X / SHIFT · READY' label.

**Your rule:** Rule 7 and the owner's words of 16 October name X and Shift as the strike keys. Adding keys keeps them, and the case for leaving it is that Shift is the key players expect and the pause is safe.

**Correction:** A dialog 'about every eight seconds' happens only if the player keeps holding Right Shift and dismisses it each time, and nothing is lost because the game pauses.

Code: `public/js/engine/input.js:24`, `public/js/game/hud.js:1316`, `public/js/game/player.js:663`, `public/js/ui/screens.js:1276`

### L1-06 · The crowd's 40 px/s push cap is the same on every tier, so it takes most of Normal's slow pace.

*Severity 2 · feel · partly · effort S · also on branch · earlier: BS-1*

On Normal, a hero pressed by monsters loses a bigger share of his speed than on the other tiers. The cap, CROWD.hero.most, is 40 px/s on every tier. That is 67% of a speed-1.0 hero's 59.5 px/s on Normal, 47% on Veteran and 38% on Elite. It stays under every hero's walk, so rule 3 holds. There are two smaller points. A foe is pushed out by half the overlap each frame, so one rat moves a standing hero 19, 12 or 6 px/s at 30, 60 or 144 fps. And the Frostfell's gust keeps its 1.2 s warning on Normal, leaving about 0.2 s to react when escaping sideways.

**Fix:** Scale the cap only: most = 40 × g.move / GAME_SPEED in Game.separate (game.js:3137). That gives 22.4 px/s on Normal, 32 on Veteran and 40 on Elite and Ranked. test/box-toss.test.js:79-81 and test/terrain-mechanics.test.js:210-211 check only an upper bound and still pass. Leave the per-frame push-out alone, because a time-based one moves every seeded run. Stretch the gust only if the owner decides Normal's timings stretch.

**Your rule:** Rule 14 as worded on 23 October says Normal slows walking only, and clocks and attacks keep real time. That blocks stretching the gust's warning, and the case for leaving it is that a gust is meant to catch a hero who stands still.

**Branch:** BS-1 on the branch stretches boss warnings only.

**Correction:** The frame-rate push is 19, 12 and 6 px/s, not 29, 16 and 7. Monsters cannot shove him faster than they walk, and escaping a gust up or down takes only 0.61 s.

Code: `public/js/game/crowd.js:18`, `public/js/game/game.js:3137`, `public/js/game/game.js:3119`, `public/js/game/biomes/frozen.js:156`

### L1-07 · A potion or elixir walked over at full health is spent for nothing, and so is a fury orb at a full orb.

*Severity 2 · design · confirmed · effort S · also on branch*

A fragile hero at full health brushes past a potion and loses it, with green sparks and no number. Anything within 14 px is collected and removed before anything else, and heal() at full health mends nothing. One box in four holds loot, and a third of those hold a potion, so about one box in twelve. A fury orb at 100 fury is lost the same way. The horde's own fury orb is pulled in by the magnet from 29 px, so with a full orb it is lost with no choice at all. Everyone meets this, but it costs a few potions a night at most.

**Fix:** Potions and elixirs only: in Pickup.update (pickups.js:200) skip the pickup while hp >= maxHp. No dice are involved. test/box-toss.test.js:62-66 walks a full-health hero onto a potion, so the test must wound him first. Leave fury orbs alone: blocking only the pickup would leave a pulled orb stuck to the hero. Under the Blood Pact, a potion is still eaten for nothing.

**Your rule:** The 16 October decision that pressing the ultimate 'should be a decision' (player.js:46-48) argues against banking fury orbs. Box loot was halved twice (22 October and 14 November), so allowing more healing that counts is his call.

**Correction:** The horde's own fury orb is pulled in by the magnet, not walked over, so a walk-over fix alone would miss it.

Code: `public/js/game/pickups.js:200`, `public/js/game/pickups.js:238`, `public/js/game/pickups.js:270`, `public/js/game/player.js:773`

### L1-08 · On touch, a crypt strike needs a new second-finger tap for every blow, about a hundred taps for one lord.

*Severity 2 · ux · confirmed · effort S · also on branch*

Keyboard and pad players hold one button through a crypt lord, but phone players must tap again for every blow. A second finger adds 'strike' only for the frame its touch begins, and a held strike is read from keys and pad buttons only. A lord has 4,320 health on Normal and Veteran against the Longsword's 42 a cut. That is 103 cuts at level 1, about 93 s of timed taps, for just one of the two to four lords in a crypt. Only touch players in crypts meet it, but it is a real chore there.

**Fix:** In input.down('strike') (engine/input.js:71-77), also answer true while the joystick is on and a finger other than the stick's is down (taps.size > 0). releaseTouches empties that list when a screen opens, so no strike carries into an overlay. test/touch.test.js still passes. The '2ND FINGER' prompt at hud.js:1316 could then say HOLD.

Code: `public/js/engine/input.js:252`, `public/js/engine/input.js:71`, `public/js/game/player.js:664`, `public/js/game/hud.js:1316`

### L1-09 · The ultimate's cut-in and dim outlast the 0.2 s world-stop, hiding the hero's legs while he can be hit.

*Severity 2 · clarity · confirmed · effort S · also on branch*

The ultimate is pressed when surrounded, and its own ceremony hides the surround. The press stops the world for 0.2 s and gives 0.3 s of immunity. The dim and the 92% opaque, full-width band both hold until 0.45 s, and the band has left by 0.6 s. Its top edge sits just above the hero's feet, so it covers his legs, his health bar and 60-90 px of ground south of him. The fight runs live under the full band for 0.25 s and 0.15 s more as it leaves, and he can be hit from 0.3 s. It happens on every press, once in two to four minutes, and costs one bite at most.

**Fix:** Set the launch's immunity at game.js:2500 to at least ULT_LAUNCH.dur (0.6 s), a one-line change. No test pins that number (test/ultimate.test.js:40-56 checks the stop only). Seeded runs that press the ultimate shift a little, and the hero blinks 0.3 s longer. Do not shorten the band's hold instead, because that guts the cut-in.

Code: `public/js/game/ultimate.js:11`, `public/js/game/game.js:2500`, `public/js/game/hud.js:1061`, `public/js/game/hud.js:1084`

### L1-11 · Fliers are not pushed out of the hero, who is drawn over them, and no wound shows which side it came from.

*Severity 2 · clarity · partly · effort S · also on branch*

From 1:00 on every map, a bat can hover on the hero and bite from behind his sprite. The step that pushes foes out of him skips fliers (game.js:3116), a flier steers at his feet, and he is drawn last. So a 14 × 7 px bat can sit behind his 16 × 30 px body. The wound's red burst is centred on him and ignores the striker, so nothing shows the side. On main the struck hero blinks white and half-transparent, which lets some of the bat show. Nobody has looked on screen at how hidden it really is.

**Fix:** Start with the side cue alone. Throw the existing hurt burst from the striker's side when the blow has a source (player.js:731). Keep it the same call with a shifted origin, so the number of random rolls in update does not change. Push fliers out only if a screenshot shows them hidden: a flier north of him stays behind his sprite anyway, and every seeded run would change.

**Branch:** HR-1 keeps the struck hero opaque on the branch, so a bat behind him shows less there than on main.

**Correction:** The hidden-bat effect was worked out from draw order, not seen, and the blinking hero on main lets some of the bat show.

Code: `public/js/game/game.js:3116`, `public/js/game/enemies.js:522`, `public/js/game/game.js:3501`, `public/js/game/player.js:731`

### L1-X1 · A refused tick of Sylvaine's hedge, Belzakor's fault or a Bloater's gas is lost for 0.5-0.6 s instead of tried again.

*Severity 2 · bug · noted · effort S · also on branch*

A hero who is being bitten can walk through Sylvaine's hedge, Belzakor's fault and a Bloater's gas unharmed. Each of these resets its tick clock before it calls hurt(). So a tick refused by the wound grace or by a dodge is lost for 0.6, 0.5 and 0.5 s, instead of being tried again on the next frame. This comes from code reading, not play.

**Fix:** Reset the hedge, fault and gas tick clocks only when hurt() returned more than 0. This is part of L1-01's recommended fix and should ship with it. It makes these hazards harder, so seeded runs in those fights will move.

**Branch:** Same order on the branch (boss-mechanics.js:192-193, 232-233; pressure.js:59-60).

Code: `public/js/game/boss-mechanics.js:189`, `public/js/game/boss-mechanics.js:229`, `public/js/game/pressure.js:36`

### L1-10 · Holding both opposite movement keys stops the hero, which adds about 30 ms to a rolled reversal.

*Severity 1 · feel · confirmed · effort S · also on branch*

A keyboard player who presses the new direction before lifting the old one gets a brief stop. axis() adds the two keys of an axis together, so holding both gives zero. On top of that, velocity eases at rate 16, a time constant of 62.5 ms. A reversal crosses zero at 43 ms and reaches 90% of the new speed after 187 ms. With the keys overlapping for 50 ms it takes 217 ms, 30 ms more, and never more than the overlap. Players who lift before they press lose nothing, and the easing itself is deliberate.

**Fix:** Let the last key pressed win on each axis (engine/input.js:94-98). Fall back to today's sum when the press order is unknown, because some tests write key codes straight into input.held (test/cave-strike.test.js:18). Seeded tests steer through input.bot and are unaffected. Leave the easing rate at 16: changing it moves every seeded run and feeds the ice slide, door push, box toss and the branch's coast animation.

**Branch:** AN-11 on the branch draws the coast that this easing produces.

**Correction:** The claim that each stall costs a bite has nothing behind it: the cancel costs about 30 ms.

Code: `public/js/engine/input.js:94`, `public/js/game/player.js:532`, `public/js/engine/util.js:15`

### L1-12 · Gamepads never rumble and phones never vibrate, on main or on the branch.

*Severity 1 · feel · confirmed · effort S · also on branch*

Pad and touch players feel nothing in their hands when the hero is hit. No code under public/js calls navigator.vibrate or a gamepad's vibrationActuator, although the pad is otherwise fully mapped. A wound on main shakes the camera by about half a world pixel and tints the screen edge red at 0.25 alpha. Pad and Android players are few in a browser and itch build, and iOS has no vibration. This is a missing extra, and it grows in worth if a Steam pad audience comes.

**Fix:** One guarded helper that calls vibrationActuator.playEffect('dual-rumble') and navigator.vibrate. Call it from Player.hurt (stronger for a bigger share of health lost), launchUlt, a boss's blast and onPlayerDeath. Tie it to the existing SCREEN SHAKE setting, not a new Options row. Guard each call: the tests' stand-in navigator has neither API, and playEffect returns a promise that can reject.

**Branch:** The branch scales shake, flash and sound to the wound but has no vibration either.

Code: `public/js/engine/input.js:122`, `public/js/game/player.js:728`, `public/js/ui/screens.js:1201`

**Same mechanism:** L1-01 and L1-02 share one mechanism: one shared grace (public/js/game/player.js:709) and first-come order inside the frame (public/js/game/game.js:3021-3042). Decide them together, because a 'hardest blow of the window' fix for L1-01 would also change all touch damage. · L1-X1 is the tick-clock side of L1-01's grace and ships with L1-01's recommended fix.

## Pacing and difficulty · 5/10

On main the night opens far below a level-1 hero and then climbs very steeply. The worst moment is 2:00. Slimes arrive, a wave starts and the first bat batch is often still landing, all in the same seconds. After about 4:00 the climb flattens, because the owner's 18 November rule adds a fixed amount of health each minute. Late contact kills an unprotected hero in under a second. A level-up screen opens every 7 to 10 s in the first five minutes. Packs and all of Normal's set pieces after 5:00 are too small to notice, the Sunscorch opens on the second-toughest first boss, and Nightmare opens with 552 rats. The polish branch takes apart most of the 2:00 stack (PD-2, PD-4) and shows the Dungeon seal (MO-1), but leaves the level cadence, the grace between blows, the packs, the boss order and the Nightmare opening as they are, and it adds one new problem: ogre champions heavier than the last boss.

**Keep:**

- The rate-based stream sends so many monsters a second whatever already stands, and the 2,500 cap replaces the farthest off-screen monster, so the screen is never empty (public/js/data/waves.js:79-84,221; public/js/game/spawner.js:254-282).
- Every set piece is announced 2 s ahead in its own words, with its side and 'N of M' for a batch (public/js/game/events.js:6-46; public/js/game/spawner.js:163-172).
- A new kind arrives nearly every minute up to 11:00, so no two minutes of the night bring the same horde (public/js/data/waves.js:7-21).
- The last stand at 14:00 brings one ring of every kind the night has sent, by the night's own weights, with three champions (public/js/data/waves.js:132,147-151; public/js/game/spawner.js:411-433).
- The map factors give fewer, weaker monsters more XP, so a hero levels at about the same pace on every map (public/js/data/maps.js:36,53,73,108).
- Once the build is full, ALWAYS resolves later levels with no screen, and a chain of levels is labelled 'x3', '2 of 3' (public/js/game/game.js:978-1003; public/js/ui/gamescreen.js:464-468).

### L2-01 · At 2:00 what each monster asks jumps x2.7 in one frame, as a wave starts and the first bat batch is often still landing.

*Severity 4 · pacing · partly · effort S · partly on branch · earlier: PD-2 (built on the branch), PD-5 (owner call)*

At 2:00 on Veteran and Elite, slimes join the stream, a wave starts at 120 s, and the third to fifth bat swarms land at 2:01, 2:08 and 2:15. Monster health arriving per second rises x2.69 in one frame (x1.83 without the slimelets), and again x1.74 at 3:00 with the ghouls. Every Survival and Ranked night passes this point. After 4:00 growth flattens because health rises by a fixed amount each minute, which is the owner's rule. That the night is decided before the first boss is not shown: Veteran losers die at means of 3:30 to 8:54 by hero.

**Fix:** Take the branch's PD-2 slime and skeleton weights as they stand (waves.js:34-35 there) and stop there. Keep the skeleton's first arrival between 2:30 and 3:00 (test/maps.test.js:236-262, README:48) and keep casters under 1 in 20 per pocket. Leave the back-half health curve to the owner's PD-5 decision. No Math.random call moves.

**Your rule:** The back half's flat growth is the owner's 18 November rule that Survival adds a fixed amount of health each minute (test/difficulty.test.js:499, README:48). The early ramp starts from a tiny base that a level-1 Longsword overkills, so a steep start is how the night gets anywhere at all.

**Branch:** PD-2 eases the slimes in (steps x1.71, x1.65, then x2.03 at 3:00) and PD-4 holds the 2:00 wave off the bat batch. PD-5 is not built.

**Correction:** The claims that the night is decided before its first boss and that a winner is never threatened after 6:00 rest on bot readings the branch report itself disowns, and the proposed constant-share health curve would be 33-48% under today's from 2:00 to 8:00, not 'about where it is'.

Code: `public/js/data/waves.js:28-33`, `public/js/data/waves.js:93-95`, `public/js/shared/population.js:26-30`, `public/js/game/spawner.js:104`

### L2-02 · From about 5:00 on Veteran, or 3:00 on Elite, contact fells a hero with no defensive investment in under a second.

*Severity 3 · owner-question · partly · effort S · also on branch · earlier: PD-5 (owner call) for the late blows*

A bare Knight (85 health, 1 armor) on Veteran takes 6 from a rat at 0:00, 14 from a skeleton at 3:00, 24 from a ghoul at 5:00 and 113 from an ogre at 13:00. The grace between blows is 0.22 s, and a crowd lands about 4.3 blows a second, so sustained contact kills in under a second from 5:00. A built hero fares much better: with the full Armory and both defensive relics on Elite, an imp at 10:00 takes 24 of 253 health, about 2.2 s of contact. Most new saves meet the fast version.

**Fix:** The owner's choice. If he wants it, raise the grace to 0.35 s on Normal only, read at player.js:709. Veteran, Elite, Ranked and the seeded Elite tests stay as they are, and armor loses nothing. A grace that scales with the blow would change every seeded fight and would shrink as armor grows.

**Your rule:** The 0.22 s grace is the owner's of 23 October (0.6 s before), chosen so a crowd hurts more than one foe, and damage went up 20% on 20 October because the game was too easy. Winners take almost nothing after the opening, so the back half needs this threat.

**Branch:** The branch still sets 0.22 s (player.js:764 there) and only scales the wound's shake, flash and sound.

**Correction:** Health and armor do still matter: the 8:00-13:00 rows used level-1 health, an imp's 39 at 10:00 is three blows not two, and a full Armory buys one to two seconds.

Code: `public/js/game/player.js:700-709`, `public/js/game/game.js:472-479`, `public/js/game/enemies.js:619-625`, `public/js/data/passives.js:92`

### L2-03 · A level-up screen opens every 6 to 10 s through the first five minutes, because the level curve predates the horde's x4.

*Severity 3 · pacing · confirmed · effort M · also on branch*

Every hero on every tier meets a card screen with a 0.75 s hold very often in the opening. If everything the stream sends is killed, Veteran Darkwood reaches level 44 at 5:00: 43 screens, one per 7.0 s. Elite is one per 5.9 s and Normal Sunscorch one per 10.3 s. Real runs reach about three quarters of that level count, so in practice a screen every 8 to 14 s. The level curve (xpFor) dates from 15 October, five days before CROWD became 4. One crypt lord killed at level 1 opens 16 screens in a row.

**Fix:** If built, put one gate method in Game that both the screen and the bot driver call. Start it at 6 s, and release it at once when a boss stirs, a floor or night ends, or the hero is under half health. Rerun levelup, moments, opening, autopick, events and touch tests. Each level's shove still fires on time at queueLevelUp.

**Branch:** The branch has the same rule and curve and only adds sounds and a fly-to-slot for the card.

**Correction:** A gate placed only in ui/gamescreen.js would let the bots take every level at once and stop matching the browser, and doubling the level need would move the unlock ladder's level thresholds.

Code: `public/js/game/player.js:120-125`, `public/js/ui/gamescreen.js:158-162`, `public/js/game/game.js:1016-1037`, `public/js/bots/driver.js:87-93`

### L2-04 · Packs were not tripled with swarms and rings, and on Normal every set piece after 5:00 is under five seconds of its stream.

*Severity 3 · owner-question · confirmed · effort S · also on branch · earlier: PD-11 (owner call), D5 of the 27 October review (PACK_LEAST)*

On Veteran 'Wolves on the hunt!' at 6:47 sends 14 wolves, 0.4 s of the stream, and 'A goblin raid!' at 11:04 sends 141, 2.0 s of it. Rings and swarms there are 202 to 966. An unannounced jolt at 6:47 brings 31, twice the announced pack. On Normal the stream was tripled on 29 October but events stayed at an eighth of Veteran's. So 6 wolves, 18 goblins and a last stand of 117 are under five seconds of its stream. A new player learns that banners mean little.

**Fix:** The owner's choice. For packs, raise the base counts in EVENTS by the x3 rings and swarms got (wolves 8 to 24, goblins 18 to 54), and leave the code and its tests alone. Elite would then get 249 wolves, so check that number first. For Normal, PD-11 as filed (x3 from the first boss on) if he says yes.

**Your rule:** Normal's 'Timed event sizes stay as before' is the owner's of 29 October, pinned by test/difficulty.test.js:349-352. A pack is meant as a tight strike from one side, and the 27 October pack floor of six was already his answer.

**Branch:** The branch moves the wolf pack to 5:00, where it is 13 wolves inside the first boss fight; PD-11 is still an owner call.

Code: `public/js/game/spawner.js:58-81`, `public/js/data/waves.js:112-126`, `public/js/data/difficulty.js:106-109`, `public/js/shared/population.js:19-21`

### L2-05 · The start crypt pays 16 to 22 levels at 0:00 with the clock stopped and no risk, while a late crypt pays one to three.

*Severity 3 · design · partly · effort S · partly on branch · earlier: MO-7 (owner call), MO-2 (built on the branch)*

In the Darkwood the start crypt is 78 px away, and 64 px in the Bloomvale. The clock stops below. A crypt lord pays a fixed 1,200 XP, 16 levels from level 1 and 22 for two lords. A fall there is only a faint: the hero wakes at the door and keeps every level. So the trick is free at 0:00. At 10:00 the same crypt pays about 1.6 levels per lord against more lords and packs at the night's health. A new player starts on the Sunscorch, where the nearest crypt is a minute away.

**Fix:** MO-7's option A, stated as levels: a lord pays what the hero's next three levels cost, worked out in the kill path (spawner.js:531 sets xp at spawn, so it must move). That is 45 XP at level 1 and about 2,670 at level 45. Leave the packs until a late crypt is measured. Rerun the crypts, crypt-lord and level-completion tests.

**Branch:** MO-2's hand factors shorten the worst lord fights on the branch; the 1,200 XP, packs and lord counts are unchanged.

**Correction:** A late crypt is not shown to be longer or deadlier, the per-lord times came from the branch's crypt bot and not from main, and 2.5 times the level need would give about one and a half levels at level 1, not five.

Code: `public/js/game/spawner.js:521-531`, `public/js/game/dungeon.js:52`, `public/js/game/game.js:2025-2045`, `public/js/game/darkwood.js:239-242`

### L2-06 · The Sunscorch, where every new player starts, opens on a boss with 38% more health than the Darkwood's first boss.

*Severity 3 · owner-question · confirmed · effort S · also on branch · earlier: PD-1, BS-12 (owner calls)*

BEGIN ADVENTURE starts the Knight on the Sunscorch on Normal, and his first boss is the Butcher with 26.9k health, against 19.5k for the Darkwood's Bone King. Boss health is the body's own base times 0.8 times the night times the map, so the order of bodies decides it. The Bloomvale and Darkwood also end on a boss weaker than their second: 48.1k after 53.5k, and 50.6k after 56.4k. The branch's fresh-save Knight campaigns stalled at that 4:30 Butcher.

**Fix:** The owner's choice. For the first boss alone, swap the Sunscorch's first two bodies in data/maps.js:40 to the Lich, the Butcher, the Pharaoh. First bosses then run 17.4k, 17.5k, 18.5k, 19.5k and 36.4k up the ladder. README:122 needs its row changed. Nobody has measured the Lich as a first boss.

**Your rule:** Boss health numbers and each map's boss order are the owner's: a boss keeps his own body's health so he is the same fight wherever he appears, and the Sunscorch's softer blows and horde already make its Butcher easier.

**Correction:** The Butcher's base damage of 20 is 14 on the Sunscorch after its x0.7, under the Bone King's 16, and the slot-health fix would add 55-110% to the Sunscorch's later bosses and cut the Abyss's first by 38%.

Code: `public/js/data/maps.js:36-43`, `public/js/game/game.js:1308-1310`, `public/js/ui/screens.js:273-275`, `public/js/data/enemies.js:82-103`

### L2-09 · The first bat batch's length is rolled: in three nights of four it runs into the 2:00 slimes and wave.

*Severity 3 · pacing · confirmed · effort S · partly on branch · earlier: PD-2's note on the first bat batch*

At 1:47 on Veteran and Elite the first swarm event rolls two to five swarms of 202 bats (405 on Elite), 7 s apart. The roll sets the length, not the intensity. Two swarms end at 1:54, before the slimes. Three, four or five end at 2:01, 2:08 or 2:15, inside the 2:00 step. That is up to 1,012 bats on Veteran. They fly 27% faster than a bare Knight (42% on Elite), and they are brought back to the screen's edge, never let go.

**Fix:** Keep the 2-5 roll and move the first batch: EVENTS[0].at from 2.5 to 2.1 (1:30). Even five swarms then end at 1:58, before the slimes and wave, and bats are already in the stream from 1:00. The seeded map test (test/maps.test.js:432 on) and README's 1:47 need the new time. The roll stays on the Spawner's first update, so no dice move.

**Your rule:** The 2-5 swarms per batch is the owner's of 22 October, and this fix keeps it. The longest batch pays about seven levels just when the hero needs them.

**Branch:** The roll is unchanged on the branch, but PD-4 delays the 2:00 wave and PD-2 eases the slimes, so the overlap is much lighter.

**Correction:** The roll changes how long the batch lasts, not how dense it is, and the last imp batch has a separate roll of its own.

Code: `public/js/data/waves.js:113`, `public/js/data/waves.js:158`, `public/js/game/spawner.js:138-149`, `public/js/game/game.js:3173-3182`

### L2-10 · Nightmare opens with 552 rats in about a second and a half, each 21% faster than a bare Knight.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: The 16 November bot report (output/survival-playtest/report.md)*

Anyone who ticks Nightmare on Elite starts the night owing 30 s of the steady rate, and that rate already carries Nightmare's x3: 552 rats, six spawn points a frame, so in about 1.5 s. Each runs at 137 px/s against a bare Knight's 113, or 130 with every Swiftness rank. On Nightmare Dungeon floors 2 and 3 the 8 s head start owes 2,371 and 4,410. The 16 November bots fell at a median of 3.6 s, but that was before the first minute became rats only.

**Fix:** In Spawner.initialOwed (spawner.js:232-234), divide the head start by the whole Nightmare part of the rate (NIGHTMARE.more times nightmareLateFactor), so the night opens with Elite's 184 and the tripled stream takes over at once. No test pins 552. Seeded Nightmare runs change, and tools/pressure.mjs follows.

**Correction:** The opening has changed since the 16 November bot medians (rats only since 18 November), so those times are not for today's code, and dividing by NIGHTMARE.more alone would leave the x2 in the Dungeon floors' head start.

Code: `public/js/game/spawner.js:35`, `public/js/game/spawner.js:222-234`, `public/js/game/spawner.js:268`, `public/js/game/enemies.js:131`

### L2-11 · On the polish branch a third of late champions are ogres with more health than the night's last boss.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: PD-8 (built on the branch)*

On the branch PD-8 draws a champion's kind by weight times base health and keeps x13 health. From 13:30 on Veteran that makes 33% ogres and 32% Death Knights, against 9% and 13% on main. At 14:00 an ogre champion has 62.9k on Veteran (209.7k on Elite) against the final boss's 50.6k (168.8k). A Death Knight champion is 39.8k. Expect one or two champions heavier than the Lich between 11:00 and dawn. One still alive at dawn burns and leaves no chest. Nobody meets this today.

**Fix:** Before PD-8 merges, bend a champion's health by its kind after the spawn: maxHp times Math.min(1, Math.sqrt(60 / def.hp)). That gives an ogre 28.1k and a Death Knight 22.4k at 14:00 on Veteran and leaves a skeleton at 3.35k. Apply it to maxHp, not hpMul, or difficulty.test.js:148-170 and maps.test.js:377-408 break. No dice move.

**Branch:** This is the branch's own PD-8 (f586df2, spawner.js:98, :527, :535 there).

**Correction:** Only the ogre outweighs the last boss, so one or two late champions are heavier than him, not three or four.

Code: `C:/Users/I/Desktop/GIT/forest-survivor-polish/public/js/game/spawner.js:98`, `C:/Users/I/Desktop/GIT/forest-survivor-polish/public/js/game/spawner.js:527-535`, `public/js/game/spawner.js:480-505`

### L2-07 · Normal's stream climbs from 39% of Veteran's at dusk to 72% at dawn, and Elite asks four to six times Veteran's monster health.

*Severity 2 · owner-question · partly · effort M · also on branch*

A player stepping up a tier meets uneven rungs. Normal's x3 stream is applied after the soft cap, so it is 39% of Veteran's at dusk, 60% at 10:00 and 72% at dawn. Normal is still easier late, with events at an eighth of Veteran's, slower walking and monsters a further 10% slower. Elite asks x6.3 Veteran's monster health per second at 0:30 and x3.9 at 14:30, with twice the blows. Measured on the branch, Veteran with half the Armory wins 49% and Elite with all of it 20%.

**Fix:** The owner's choice, and nothing needs to change. Setting late to null on Normal would break test/difficulty.test.js:354 and take 30% off Normal's late events, the opposite of L2-04. A new health Oath to bridge Veteran and Elite would change MAX_HEAT, the profile clamp, the reward receipts and test/oaths.test.js.

**Your rule:** Rule 14 (the three tiers, Normal as Veteran with cuts) and the owner's 16 October Veteran numbers (70% less health, half the blows). The ladder measures as designed, and ten Oaths already sit between the rungs.

**Correction:** Normal does not turn into Veteran after 9:00, since its events, walking pace and monster speed stay well below.

Code: `public/js/shared/population.js:14-30`, `public/js/data/difficulty.js:106-122`, `test/difficulty.test.js:354`

### L2-08 · The night's big composition steps land on set pieces: 9:00 with the second boss, and 12:00 with the Wraith ring and a wave.

*Severity 2 · pacing · confirmed · effort S · partly on branch · earlier: D14 of the 27 October review, PD-4 and PD-2 (built on the branch), BW-12*

At 9:00 the second boss arrives, the late 30% starts and Death Knights join the pocket. Monster health arriving per second rises x1.50 on Veteran and x1.63 on Normal in one frame, where Normal's stream goes from 26 to 34 a second. At 12:00 the Wraith ring (966 on Veteran), the tenth wave and a pocket edge coincide: the goblins leave and the mean health jumps x1.74. Six of the twelve waves start on a set piece when a batch has three swarms or more.

**Fix:** Do only the 12:00 half: let the goblins leave at 12:30 (waves.js:19-20). That is data only, and every map mirrors POCKETS (data/maps.js:15-18). New half-minute pockets must keep casters at 1 in 20 at most (test/cultist.test.js, test/maps.test.js:219-222). No dice move.

**Your rule:** The 9:00 step is the owner's 'last 6 minutes, 30% more' of 16 October. D14 raised this exact stack on 27 October and he kept it at 9:00, and the 12:00 ring sits there on purpose to clear the Lich.

**Branch:** PD-4 holds the waves off set pieces, but the 9:00 late step and the 9:00 and 12:00 pocket edges are unchanged.

**Correction:** lateMore is at population.js:12 not :11, and six waves land on set pieces, not five.

Code: `public/js/data/waves.js:16-21`, `public/js/shared/population.js:12`, `public/js/game/spawner.js:104-110`

### L2-12 · The steady horde is capped at six spawn points a frame, so on Elite Nightmare and late Ranked the frame rate sets the stream.

*Severity 2 · bug · confirmed · effort S · also on branch*

The Spawner sends at most six spawn points per frame. That is 360 a game-second at 60 Hz, 864 at 144 Hz, and 180 at 30 fps or less, where the whole game also slows. Plain Elite at 60 Hz never reaches it. It binds on Elite Nightmare, which asks 346 a second at 7:00 and 687 at dawn, and on Ranked waves from about 21:00. Even there the 2,300-standing stop usually binds first, so the same night can be a slightly different difficulty on another screen.

**Fix:** Scale the cap by the frame's time at spawner.js:268: Math.max(1, Math.round(R.perFrame * dt * 60)). At 60 Hz it stays 6, so the bots and the 1/60 tests are unchanged. test/maps.test.js:251 steps with dt = 1 and needs a recheck. The same change for HORDE_CAP.perFrame in Game.recycleFar is separate.

**Correction:** Under 30 fps the game step is clamped to 1/30 s, so the cap is 180 a game-second, not 150, and a Goblin pick brings three monsters.

Code: `public/js/game/spawner.js:259-268`, `public/js/game/game.js:2891`, `public/js/main.js:104-121`, `public/js/data/waves.js:69-71`

### L2-13 · On Dungeon floors 2 and 3 the seal's kill half fills within the first minute, so the seal becomes a timer.

*Severity 2 · pacing · confirmed · effort S · partly on branch · earlier: MO-1 (built on the branch)*

On a Dungeon Run the seal fills by kills, floor time and blows on the frozen guardian. The kill goals of 900, 1,400 and 1,900 date from 15 October, before the horde's x4. On Veteran floors 2 and 3 the stream is already 30 and 75 a second, so the goals can be met about 0:40 and 0:20 in. The rest is waiting out 4:30 and 5:00 unless the guardian is struck. Main shows none of this: g.objective is read only by the bot driver.

**Fix:** Merge the branch's MO-1 display first and see if the timer still reads as a wait once 'STRIKE IT' is on screen. If kills should matter, raise the goals one modest step and measure. Goals of 6,500 and 15,000 could push weak heroes to the 7:00 stop. Mind test/dungeon.test.js:198-214 and test/hud.test.js:143.

**Branch:** MO-1 shows 'SEAL n% · STRIKE IT' and teaches the thaw, but the goals and times are unchanged, so it will read 50% within the first minute.

Code: `public/js/game/dungeon.js:344-348`, `public/js/game/dungeon.js:1124-1143`, `public/js/bots/driver.js:334`

### L2-14 · Ranked replays the Elite night for fifteen minutes, then health compounds only from 25:00; where top runs really fall is unmeasured.

*Severity 2 · owner-question · partly · effort M · also on branch · earlier: D10 of the 27 October review (built), MO-10 (owner call)*

Ranked is Elite in the Darkwood on Survival's schedule to dawn. Past dawn monster health goes x13 at 15:00, x23 at 25:00, x57 at 35:00 and x125 at 45:00, because the 6% compounding starts only at 25:00. Blows go x3, x3.6 and x5.4. The level cost grows by the square only past level 100. Whether the opening decides the run and the last ten minutes are the real contest is not shown: it rests on two branch bot figures.

**Fix:** The owner's choice. First measure when full-Armory heroes that pass dawn actually fall. Starting the compounding at dawn breaks test/difficulty.test.js:487 and makes every rank above Warlord harder, so stored bests stop comparing. Opening Ranked at 5:00 with a level-20 hero is a new mode start, not a tweak.

**Your rule:** Ranked's shape is the owner's: a rank ladder to an hour (Hero at 30 minutes, Immortal at 60) and today's curve from D10(b) of 27 October, which he had built. The first fifteen minutes are a full Elite night with three lords.

**Correction:** The claim that the first minutes decide a top Ranked run is an estimate from the formulas, not something the source shows.

Code: `public/js/data/waves.js:88-100`, `public/js/game/game.js:476`, `public/js/shared/profile.js:92-93`, `public/js/game/player.js:124`

### L2-X1 · Nightmare kills count double toward the kill ladder, because kill credit divides by 3 while the stream is x6 from 1:00.

*Severity 2 · bug · noted · effort S · main only*

Kill credit under Nightmare still divides by NIGHTMARE_MORE = 3 (population.js:37-42, used in game.js:1502). Since 17 November the Nightmare stream is x6 from 1:00 (spawner.js:32-35). So from the first minute each Nightmare night counts about twice the kill progress it should toward the kill ladder. test/population.test.js:19 pins today's credit.

**Fix:** Divide kill credit by the same Nightmare factor the stream uses at that minute (3 before 1:00, 6 after) in killCredit, and update test/population.test.js:19 to match. Server report validation reads the same bounds, so check it too.

Code: `public/js/shared/population.js:37-42`, `public/js/game/game.js:1502`, `public/js/game/spawner.js:32-35`, `test/population.test.js:19`

**Same mechanism:** L2-01, L2-08 and L2-09 describe one 2:00 stack: the slime pocket edge (waves.js:31), the wave starting at 120 s (spawner.js:104) and the first bat batch's 2-5 roll (waves.js:158); the branch's PD-2 and PD-4 take most of it apart. · L2-04's Normal half and L2-07's Normal half share one mechanism: Normal's stream was tripled on 29 October (steadyMore 3) while its events stayed at an eighth of Veteran's.

## Builds and choices · 5/10

On main, build choices are real for roughly the first third of a run and at the three boss trophies, then they run out. A new save fills its 38 picks by about 4:30 on Veteran at best, a full Armory its 77 by about 8:30, and after that every level-up and most chest draws are fillers whose Overcharge target the game chooses. Two picks are plain traps: Blood Pact heals a hundredth of what its card says but still blocks potions, and Hellfire deals its blows as frost, so the Flask's evolution loses Scald. Several things are hidden from the player: a weapon whose partner relic is still locked can never evolve and gets no hint, the Phoenix Heart is never offered while the relic bar is full, Exposed is told nowhere, and Ram's Horn and the Fang's later ranks add almost nothing. Most of the rest (merchant wares, chest screens after the build is maxed, Purse of Gold, area stacking, the Daily's dice) are smaller or unmeasured, and several touch decisions the owner has already made. The polish branch closes a small part of the gap: Frost Nova freezes from level 1, Spores poison, stalls move to better times, the Sealed Casket comes in, and the signature rides along on every second Overcharge. None of the bugs above is fixed there.

**Keep:**

- The hero's own signature weapon weighs 6 against 3 and 1 and is forced onto every third screen, so every hero has an identity and most runs make a first evolution (public/js/game/game.js:127-130, 867-875).
- A silent x2.5 weight on the partner relic of a held weapon makes evolution by accident likely without naming the pair (public/js/game/game.js:732-735).
- Boss trophies offer three of nine boons with real prices, TAKE NONE, and use no slot. This is the best decision in a run (public/js/data/boons.js:7-17, public/js/game/game.js:1128-1131).
- Cards are honest: each shows one before-and-after line for this hero, a Synergy line and a reaction line, and a card that completes an evolution gets a gold back (public/js/ui/gamescreen.js:258-265, 312-357).
- When only fillers are left, ALWAYS and ASK AGAIN take over, and no reroll or banish is ever spent on a filler screen (public/js/game/game.js:978-1025).
- A fusion frees a weapon slot, so new weapon cards come back late in the night (public/js/game/game.js:676-691, 725-727).

### L3-01 · From about 4:30 (new save) or 8:30 (full Armory) on Veteran every level-up is a filler, and the game picks Overcharge's weapon.

*Severity 3 · design · confirmed · effort M · partly on branch · earlier: D8, G9, WB-4*

A new save holds 38 picks (3 weapon slots and 3 relic slots). A full Armory holds at most 77 (6 and 6). At the best possible XP supply, a Veteran Darkwood hero reaches level 39 at about 4:30 and level 60 at about 8:20. About 65% of the night's XP arrives in the last three minutes. After that every screen offers Valor, Haste, Reach, Overcharge, a heal or gold, and a won night holds about 50-90 of these filler levels. Overcharge (the filler that grows a maxed weapon) always goes to the weapon with the most damage dealt, even when ALWAYS picks it. These times are ceilings, so a real hero gets there later.

**Fix:** On a fillers-only screen in levelChoices, offer Overcharge for three maxed weapons chosen by rule, with no dice: the top dealer, the signature, and the weapon with the fewest Overcharges. Keep the weapon id beside autoPick in autoReady, resolveAutoLevels, the pause line and the chest's filler draw. Leave xpFor alone. The screen grows from six cards to eight. Tests pinned: test/overcharge.test.js:47-60, test/autopick.test.js:88 and :424.

**Branch:** WB-4 lets the signature ride along on every second Overcharge, but the game still picks the target and xpFor is unchanged.

**Correction:** The severity is 3, not 4, and the smallest fix as first written miscounted the cards (seven, not five) and added a dice roll in levelChoices.

Code: `public/js/game/player.js:120-125`, `public/js/game/game.js:832-841`, `public/js/game/game.js:929-933`, `public/js/ui/gamescreen.js:586`

### L3-02 · A weapon whose partner relic is still locked shows the usual '?' hint, so it never evolves and the player is not told.

*Severity 3 · owner-question · confirmed · effort S · also on branch · earlier: 7 Nov design review, ME-4*

A player takes Caltrops (open from run 1) to rank 8 and opens chest after chest, and nothing happens. Its relic, the Lucky Clover, stays locked until 500 gold is earned in one run. The Firebomb Flask needs the Hourglass (8:00 survived), and so do the Druid's Snaring Roots. Lightning Strike needs the Echo Rune (two bosses in one run). evoState, the function behind the evolution hint, returns 'unknown' before it checks for a locked relic. So the card reads 'Learned rank 8 / Matching relic + chest' and pause shows '?'. The polish campaigns counted 16-34 runs before those relics open.

**Fix:** His choice. The smallest step that stays inside the rule: when the unknown partner is locked on this save, the hint's second line reads 'Its relic is still locked', with no name. Never tell 'banished'. 'No slot left' is his call. Or fix the cause in the unlock table (ME-4, held for him). Add the new key only when something blocks, so test/levelup.test.js:269 still passes.

**Your rule:** Rule 16 (relics stay unknown): any state told about an unknown partner gives away part of the secret, and today the card already says a matching relic is needed and the Codex lists every locked relic with what opens it.

**Branch:** Same lines on the branch. ME-4's unlock-table change was built and then taken out, held for the owner.

**Correction:** The Necromancer can still reach the Phoenix Heart through Miasma, so a locked partner shuts the Heart for the Druid only.

Code: `public/js/game/game.js:768-777`, `public/js/ui/gamescreen.js:235-248`, `public/js/shared/progress.js:76-90`, `public/js/data/weapons.js:324`

### L3-03 · Hellfire, the evolved Firebomb Flask, deals its blows as frost, so it never Scalds and Steamvent's 'frozen scald' never happens.

*Severity 3 · bug · confirmed · effort S · also on branch*

A player evolves the Flask beside Frost Nova or Frozen Heart and expects the fire reactions that the card, the Codex, the README and the Steamvent fusion all promise. Hellfire's pools use the 'hell' look, whose number colour is 'frost' (chosen for blue numbers). Pool.update passes that colour as the blow's type, and Scald and Combust need type 'fire'. So Hellfire never Scalds and Combusts only through an Ember Heart burn. In Steamvent the Frozen Heart half only sets a burn tick, which cannot react. No other fire weapon is typed wrong. The tests pass 'fire' by hand, so none of them catches it.

**Fix:** Mark POOL_LOOK.hell as fire, have Pool.update pass type: 'fire' with num: this.look.num, and let hitEnemy's number colour read o.num || o.type (game.js:1464). This leaves reactions.js alone. Add a test through a real Hellfire pool. Knock-ons: Hellfire will thaw frozen foes (fewer Shatters), and a Necromancer's Miasma under it will combust about once a second, so re-score the bands. Seeded runs with Hellfire beside frost or poison will replay differently.

**Correction:** 'The Flask out-damages Hellfire on frozen packs' holds only per foe standing in a pool. A Scald happens once per freeze, and Hellfire covers about twice the ground.

Code: `public/js/game/effects.js:506`, `public/js/game/effects.js:583`, `public/js/game/reactions.js:24-28`, `public/js/data/fusions.js:23`

### L3-04 · Blood Pact heals 0.002 hit points a kill instead of 0.2% of health, yet still stops all potion and elixir healing.

*Severity 3 · bug · confirmed · effort S · also on branch*

A player takes Blood Pact from a boss trophy as the sustain pick. It is offered in about one first trophy in three. The card says 'Every kill heals 0.2%'. boonStats sets boonLeech to 0.002, and killEnemy passes it to Player.leech, which counts hit points, not a share of health. So 50 kills a second heal 0.1 HP a second, a hundredth of the card's figure at 100 health. The price is still charged in full: potions (30% of health) and elixirs heal nothing. The test only checks that boonLeech is above 0. Moonlit Edge does what its card says.

**Fix:** game.js:1510: p.leech(p.maxHp * p.boonLeech), with a test that 100 kills heal what the card says, up to the cap. Also give the Pact its own allowance, or raise KILL_HEAL.most while it is held. The allowance of 1% of health a second is shared, so for the Paladin's Devotion or a Bloodstorm holder the mended boon would still add nothing. No dice, and the bots take no trophies.

**Correction:** Moonlit Edge's and Hollow Crown's numbers are G7's approved balance (21 November), not defects.

Code: `public/js/data/boons.js:11`, `public/js/data/boons.js:38-41`, `public/js/game/game.js:1510`, `public/js/game/player.js:442-447`

### L3-07 · The merchant's Whetstone and Polish go to targets the game picks at prices a level-up beats, and Fortune Cards sell when unusable.

*Severity 3 · owner-question · partly · effort S · partly on branch · earlier: G6, PD-7, BW-2, BG-5, DF-8*

In Survival and Ranked the merchant comes five times a night: 2:30, 5:30, 8:30, 11:30 and 14:30. A Whetstone costs 122, 159 or 273 gold for one level of the weapon the game picks (the lowest). A Polish costs 95-212 for one rank of the lowest relic. The night gives the same levels for free. Fortune Cards (68-152) are still sold when the build is maxed, and then the level-up screen has no REROLL, so they are dead. The Healing Draught (half the hero's health for 54-121) is a real choice for a hurt hero. Until the Armory is bought out, banking gold for its 50-200 first ranks usually wins.

**Fix:** Now: skip the reroll ware when fillersOnly() is true. That is one line at game.js:1177 and touches no test. The other wares are his call, with the polish branch's Sealed Casket (a champion chest for 150) already selling an evolution. A Banish ware would break rule 10. Any new ware must stay dice-free, because the stall runs by the clock without rolls.

**Your rule:** Rule 10 and G6's approved ware list (21 November): the stall is a week old and built as proposed, the draught is a real purchase, and wares with game-picked targets keep a mid-fight modal to one glance.

**Branch:** PD-7 moved the stalls to 3:35, 5:50, 8:10 and 12:10, BW-2 and BG-5 mended the modal, and DF-8 added the Sealed Casket. Targets, prices and the reroll ware are unchanged.

**Correction:** The draught is a real purchase, so 'never a real choice' goes too far, and 'a level every 5-8 s' is the XP ceiling's fastest stretch (about 11.5 s a level from 5:00 to 10:00).

Code: `public/js/game/stall.js:8-16`, `public/js/game/game.js:1168-1179`, `public/js/ui/gamescreen.js:984-987`, `public/js/shared/profile.js:719-724`

### L3-09 · Shadowstrike's unaimed ring deals a kiting crypt lord a quarter to a third of the level-8 fan's damage, and evolves unasked.

*Severity 3 · balance · partly · effort S · also on branch · earlier: MO-2*

The Shadow (45 health) fights crypt lords with this weapon alone. At level 8 the Shadow Blade throws a 4-blade fan at the nearest foe, 115 damage a second on one target. Shadowstrike throws 8 blades of 20 damage every 0.32 s in a ring 45 degrees apart, unaimed even when struck by hand. A boss at 50 px still takes 82-116 a second, about what the fan gave. At 100 px it takes 41-61. A crypt lord keeps about 105 px away and takes 28-41 a second, so the fight lasts about three times as long. A chest evolves the weapon unasked. These are hand estimates, not measurements.

**Fix:** Change hand blows only: when the Shadow strikes by hand at a target, the volley flies as a fan at that foe (let aim in game/weapons.js:253-266 honour radial). The ring stays for the night, so no weapon band moves (rule 15) and no dice are added. Nothing pins the ring's shape (test/signature-weapons.test.js:173-192). test/shadow-cadence.test.js:35 pins the crypt cadence.

**Branch:** MO-2's x1.4 against a lord struck by hand helps both forms alike, so the gap stays.

**Correction:** Blades strike about 6 px wide and hit the foe's whole body, so a boss at arm's length loses little and a lord takes a quarter to a third of the fan's damage, not a fifth.

Code: `public/js/game/weapons.js:687-709`, `public/js/game/weapons.js:253-266`, `public/js/data/weapons.js:275-291`, `public/js/game/game.js:1079-1083`

### L3-13 · The Phoenix Heart, bought for 750 gold, is never offered while the relic bar is full, and nothing tells the player so.

*Severity 3 · owner-question · confirmed · effort S · also on branch*

A mid-progression player buys the Phoenix Heart for 750 gold with three or four relic slots, and may play many nights without seeing it. It enters the pool only after a signature has evolved and while a relic slot is free. Its two sure showings come from that pool, so with a full bar none is shown or spent. The Armory row says only 'Relic available', and the Codex says 'Revive + evolution aid'. On a full save the reverse happens: once the Heart is held, every rank-8 weapon evolves without its relic, so the pairing puzzle is over.

**Fix:** Tell both conditions, which breaks nothing. The Armory row: 'offered after your signature evolves, while a relic slot is free'. A pause line when it is bought, the signature has evolved and the bar is full: 'Phoenix Heart waits for a free relic slot'. No test reads these texts. Evolving one weapon per boss chest, or a swap into a full bar, is his decision.

**Your rule:** His Phoenix Heart design of 16 and 20 October (it needs a signature evolution, evolves any weapon, and is sure on the next two level-ups): a late reward that needs room, and a player who learns this keeps a slot free.

**Correction:** The tactical bot rates it second, behind a ready partner relic, not above every relic.

Code: `public/js/game/game.js:731-737`, `public/js/game/game.js:849-861`, `public/js/shared/profile.js:120`, `public/js/ui/screens.js:602`

### L3-05 · Ram's Horn adds 2.7 px to a sword blow at full rank, and Vampire Fang ranks 2-5 add nothing after the first minutes.

*Severity 2 · balance · confirmed · effort S · also on branch · earlier: WB-10*

A player who takes Ram's Horn spends up to five picks and a relic slot. Its stat only lifts a blow's shove. A Longsword blow moves a Skeleton 3.6 px, or 6.3 px at rank 5. Champions only stagger, and bosses resist 97-99%. Only inside a fast knockback field such as Aegis does it show. Vampire Fang heals 0.4% of damage per rank, but its allowance refills at 1.2% of max health a second at any rank. Rank 1 hits that cap at damage of three times max health a second (255 for the bare Knight), about 2:30 on Veteran. The card still promises '0.4% -> 0.8%'.

**Fix:** Fang: keep rank 1 as it is and let the cap grow gently, FANG_MOST x (0.8 + 0.2 x rank), so 1.2% to 2.2% of max health a second. No test reads it, and there are no dice. Ram's Horn: his choice between a new job and retiring it from the pool ({ retired } keeps its save bit). A stagger on every blow needs a per-foe rest, or fields will stun-lock the horde.

**Your rule:** His knockback cut of 15 October ('drop the pushback by 2/3'): Ram's Horn at 0.5 a rank would give 12.6 px a sword blow, more than before the cut, and the relic does no harm as it is.

**Branch:** WB-10 fixed the Torc and Thornmail only.

**Correction:** Ram's Horn is not quite nothing (it shows inside a fast knockback field), and the Fang's cap is reached about 2:30 on Veteran, later on Normal and on heroes with more health.

Code: `public/js/data/passives.js:24-25`, `public/js/game/game.js:1441-1449`, `public/js/game/player.js:459-465`, `public/js/game/player.js:629`

### L3-06 · A Purse of Gold pays 68-93 gold before greed at every filler level under ALWAYS, and nobody has measured whether that out-earns a won night.

*Severity 2 · owner-question · partly · effort S · also on branch*

Once the build is maxed, a player who ticks ALWAYS on the Purse of Gold takes one at every filler level and every filler chest draw. A Purse is 30 x (1 + phase/10) x greed: 68 gold at 9:00 and 93 at dawn, and up to x1.8 with the Armory's Greed. Nothing caps the run's gold against it. But a hero who takes gold gains no late power while monster health rises by two thirds. At half the XP supply he ends near level 99 with about 40 purses, some 3,400 gold. A win pays 2,200-4,100 today. Nobody has measured this.

**Fix:** His choice. Measure first: one full-Armory bot night that ticks ALWAYS on gold at the first fillers-only screen, which he would have to ask for. If the gap is real, cap purses by count, and let ALWAYS fall back to Valor as a capped Blessing does (game.js:919-925). Any change rewrites test/autopick.test.js:332-345 and README line 68.

**Your rule:** The gold filler under ALWAYS is his design of 16 October, sized in README line 68. It is the one filler that trades power now for progress later, and the whole Armory costs about 66,600 gold.

**Correction:** The 4,300-12,800 gold totals came from bots that spent their filler levels on Overcharge, so they say nothing about a hero who takes gold.

Code: `public/js/game/game.js:911`, `public/js/game/game.js:978-999`, `public/js/game/game.js:1102`, `public/js/shared/profile.js:185-192`

### L3-08 · Area multiplies to x3.75 at most, taking Sanctuary from 47 to 177 px and Beacon to 439 px late in a full-Armory night.

*Severity 2 · balance · partly · effort S · also on branch*

Late in a full-Armory night an always-on field can reach about half the screen's height. Hero area is Armory Reach (up to x1.25) times (1 + Giant's Belt 0.5 + Blessing of Reach 0.05 x 20). An Overcharge adds up to x1.2 on its weapon. That makes x3.75 at most, or x4.125 for the Sorcerer. Sanctuary (area 1.75, radius 27 px x area) grows from 47 to 177 px, 14 times the ground. Every term has a cap. Getting there takes the Belt at rank 5, twenty Reach fillers and ten Overcharges on that weapon, around minute 11-12. No measurement shows that it decides the late night.

**Fix:** Only if a measurement shows it matters: in heroStats, cap the hero-area factor that always-on kinds take (say min(p.area, 2.5)), and withhold Echo from the 'lantern' kind as from 'aura' (see L3-X1). Leave BLESSING.reachMost alone, because test/autopick.test.js:417 and README line 68 pin twenty. Miasma is a signature, so a cap must be re-scored against rule 15's band.

**Correction:** Every term is capped, the full stack comes at minute 11-12 rather than 9, and the bots' 45-80% damage share comes from Overcharge, not area.

Code: `public/js/game/player.js:240`, `public/js/data/passives.js:87-92`, `public/js/game/effects.js:809-811`, `public/js/game/weapons.js:29-39`

### L3-10 · Once the build is maxed, every chest still plays its full screen to pay fillers and gold, and a boss chest reads 'Blessing x3'.

*Severity 2 · owner-question · confirmed · effort S · also on branch · earlier: C13, C13b, C14*

After the build is maxed, a player meets six to ten chests a night. Each draw is then the ALWAYS filler or a Blessing, so a boss chest reads 'Blessing x3' or 'x5'. A champion's chest holds one draw four times in five, and the player chooses none of it. Every chest still opens its screen with shakes, reels and COLLECT, while level-ups of the same worth pass unseen under ALWAYS. Each chest costs a second or two and pays gold: 27.5 x (1 + phase/10) on average, three times that from a boss. Before the build is maxed, the chest is the only evolution and fusion trigger and earns its screen.

**Fix:** His choice. Inside today's rules: when every draw is a filler, run a short screen (no shakes, straight to the count) instead of removing it. The short path must still draw rollChest's size roll and chestGold's random roll, or seeded runs move. Pinned: test/autopick.test.js:290, :311, :376 and test/chests.test.js.

**Your rule:** His chest wording of 16 and 22 October and his 'casino bling' standard, with C13b and C14 still open: the chest is the casino moment and the only evolution trigger, and one press skips it.

**Branch:** CB-1 and CB-2 made the ceremony richer. The contents are unchanged.

**Correction:** The first account left out the chest's gold and its role as the only evolution and fusion trigger, and its severity was 3 rather than 2.

Code: `public/js/game/game.js:1076-1114`, `public/js/game/chests.js:102-114`, `public/js/ui/gamescreen.js:159-166`, `public/js/ui/gamescreen.js:1130-1138`

### L3-11 · Unlocks thin the card pool about fourfold, relics cannot be left at home like weapons, and ten relics pair with no weapon.

*Severity 2 · design · partly · effort M · also on branch · earlier: D4, D6*

A build-minded player on a well-unlocked save sees any one card less and less often. A new relic card weighs 0.55 and a new weapon card 1. On a new save a given relic is on the first screen 16.5% of the time, and a given weapon 28.7%. With 23 weapons and 24 relics open, the figures are 4.05% and 7.3%. Ten relics pair with no weapon. The five exclusion slots take shared weapons only. For everyone else, the signature's weight 6, its pity rule, the partner weight, rerolls and banishes already steer the pool.

**Fix:** If he wants it: the same five exclusion slots shared by weapons and relics, with relics stored as one bitmask number to spare the save cookie (test/server.test.js:384), and the Phoenix Heart exempt. Settle L3-02 first, because a relic left at home may be a held weapon's unknown partner, one more silent dead end. setHome and sanitizeProfile change too (test/exclusions.test.js:19, :90).

**Correction:** The new-save odds were understated (16.5% and 28.7%, not 11% and 21%), and only Ram's Horn comes near to doing nothing, not two relics.

Code: `public/js/game/game.js:127`, `public/js/shared/profile.js:499-503`, `public/js/ui/screens.js:775-777`, `public/js/shared/progress.js:75-121`

### L3-12 · Exposed (up to +25% crit on held or slowed foes) is told nowhere in a run, and Combust's poison share skips might.

*Severity 2 · clarity · partly · effort S · partly on branch · earlier: G1, WB-5, WB-9*

A player with Frost Nova or any slow gets extra crits and never learns why. Exposed adds +25% crit on a held foe and +25% times the slow's depth on a slowed one, so a level-1 Frost Nova's 45% slow gives +11 points. It has no card line, no word over the foe and no hint. The Codex line leaves out Frost Nova and Frozen Heart. The main payoffs of Shatter (x1.5) and Combust (0.6 splash) grow with the blow. Only Shatter's death burst (33 at dawn, before might) and Combust's poison share (at most 18, dealt raw) stay flat.

**Fix:** Add an Exposed card line, a first-time hint, the two missing ids (Frost Nova, Frozen Heart) on the Codex line in data/reactions.js:77-78, and might on the poison share at game/reactions.js:45. Keep test/reactions.test.js:116-125 passing (sword with axe stays null). Leave Shatter's burst until it is measured, because 6% of max health would lift Frozen Heart past its band. No new rolls.

**Branch:** WB-5 (Frost Nova freezes from level 1) and WB-9 (Spores poison) are built. Exposed is still untold, and the flat parts are unchanged.

**Correction:** The main payoffs of Shatter and Combust grow with the blow. Only the death burst and the poison share are flat.

Code: `public/js/game/reactions.js:17-20`, `public/js/game/reactions.js:44-58`, `public/js/data/reactions.js:55-58`, `public/js/data/reactions.js:77-78`

### L3-14 · The Clover's and Fortune's texts never mention the fourth card, and weapon damage shows only on the results screen, not in pause.

*Severity 2 · clarity · partly · effort S · also on branch*

A player weighing the Lucky Clover or the Armory's Fortune reads only 'luck: crits, drops and chests'. Luck's best effect is the fourth card. It comes at 6% + 60% x (luck - 1), about +6 points for a first rank and 81% with both full. The screen does stamp LUCKY! when it happens, but no card says how often. Each weapon's damage and an MVP star appear on the results screen. During the run, pause shows only 'LV n/8', although that damage decides where every Overcharge goes.

**Fix:** Clover text: '... and a 4th card more often', with a number line from the hero's real luck (luck compounds, so a Clover rank on full Fortune is +9 points). Fortune's text gets the same. Add a short damage share at the end of each pause row. The pause panel is tight on low screens (ui/gamescreen.js:1585-1594). Display only: no dice, and no test reads the Clover's text.

**Correction:** The screen does say LUCKY! and the results list each weapon's damage, so neither is 'never shown'.

Code: `public/js/game/game.js:935-937`, `public/js/data/passives.js:18`, `public/js/ui/gamescreen.js:1626`, `public/js/ui/gamescreen.js:701-709`

### L3-X1 · Beacon takes Echo's extra beams, unlike auras, and with enough area five beams light the whole circle around the hero.

*Severity 2 · balance · noted · effort S · also on branch*

heroStats withholds extra projectiles from the 'aura' kind only, so the 'lantern' kind takes them. Beacon's 2 beams plus the Armory's Echo plus two Echo Rune ranks make 5. Each beam reaches min(0.7, 0.4 x sqrt(area)) rad to either side. At Beacon's own area of 1.5, five beams light 78% of the circle at any moment. From weapon area 3.06 (hero area 2.04: Armory Reach x (1 + Giant's Belt + three Blessings of Reach)), five beams cover all 360 degrees. That is a permanent field of 240 px and up, ticking every 0.22 s with a +25% brand. This is arithmetic only.

**Fix:** If a measurement agrees, withhold Echo from the 'lantern' kind in heroStats as from 'aura' (game/weapons.js:33), then re-score Lantern and Beacon against their bands. Changing the beam count changes the weapon's look and its shared-weapon band. No dice are involved.

**Branch:** The branch's heroStats has the same aura-only rule.

Code: `public/js/game/weapons.js:33`, `public/js/game/weapons-light.js:45-57`, `public/js/data/weapons.js:798`

### L3-15 · The Daily Night fixes map, oaths, Veteran and world seed, but cards and chests still roll freely and the hero is free.

*Severity 1 · owner-question · confirmed · effort S · also on branch · earlier: G5, MX-5*

Players who paste Daily Night lines compare nights that share a map, two oaths, Veteran and the world seed (weather, crypts). Level-up cards, the fourth-card roll, chest sizes and chest draws all use Math.random, and the hero is whoever was chosen last. G5 as approved also fixed the hero. But saves differ far more than the dice: Armory ranks, gear, slots, unlocks and exclusions shape each pool. Seeded cards would therefore match only between identical saves.

**Fix:** His choice first: decide what the Daily compares. Equal footing needs a fixed hero and pool as well as seeded dice. If he wants seeded dice anyway: for this.daily only, draw choiceCount, levelChoices and rollChest from mulberry32, seeded by the day and the level or chest number. Other runs keep their dice, so seeded tests stay as they are.

**Your rule:** G5 fixed the hero, the polish branch's MX-5 made him a choice, and equal cards need an equal pool, against his 21 October rule 'lock as much as possible initially'. The Daily is a personal streak with a line to paste.

**Branch:** Dice unchanged. MX-5 lets the hero be chosen on the Daily's tab.

**Correction:** It was not shown that the cards are 'the largest source of variance', because saves differ first in Armory, gear, unlocks and hero.

Code: `public/js/data/daily.js:27-34`, `public/js/game/game.js:249-253`, `public/js/game/game.js:832-841`, `public/js/engine/util.js:34-44`

**Same mechanism:** L3-01, L3-06 and L3-10 describe the same fillers-only stretch after the build is maxed: levelChoices returns only fillers, ALWAYS takes them, and chest draws become fillers (public/js/game/game.js:832-834, 978-999, 1102). · L3-05 and L3-11 both count Ram's Horn and Vampire Fang as dead relics. L3-05 holds the facts, and L3-11's 'two do nothing at all' is wrong. · L3-08 and L3-X1 share one mechanism: heroStats' area and Echo rules for always-on fields (public/js/game/weapons.js:29-39). · L3-02 and L3-11 meet at the unknown partner relic: excluding relics would add more silent dead-end evolutions until L3-02 is settled.

## Heroes · 6/10

On main the ten original heroes play distinct and honest kits, and the recruits bring the roster's best weapon ideas. The largest cost is the chain: only a run with the newest recruit opens the next hero, and 20 of its 21 bars lie past the first boss. This is the owner's documented design, so changing it is his call. Two real defects sit in the kits. Minions ignore the tier's speed scale, so on Elite the Necromancer's skeletons walk at 60% of his pace. The Necromancer's Raise Dead and the Druid's Roots cannot evolve until some run on the save passes level 45 or 8:00, and the card cannot say why. Damage ultimates fall behind the horde's thirteenfold health from mid-night, and Ea-nasir's contract hides one trap. The unmerged polish branch fixes the Ranger's bow and rebuilds twelve recruits, but it leaves the chain, the minions' pace, the ultimates and the relic locks as they are, and it has no Sentinel.

**Keep:**

- The ten original signatures each ask for a different stance and none is a reskin: the sideways sword, the bow along the last step, the leaping axes, Smite on the mightiest foe, the crossbow on the wicked first (public/js/game/weapons.js:415-514, 1003-1094).
- The recruit weapons' positional ideas (the Templar's seal, the Swordbearer's charge, the Wraith's shade that cuts again, the Trailblazer's tripline, the Boltguard's cranking bolt) should survive any rebalance.
- A signature card weighs 6 against a held weapon's 3 and is offered for certain after two screens without it, so the hero's own weapon always grows first (public/js/game/game.js:127-130).
- Crypt strikes by hand land on the sprite's strike frame, turn a recruit's blade to the foe struck at, and repeat while the key is held (public/js/game/game.js:1892-1930).
- The ultimate's staging (the 0.2 s stop, the live kill count beside the orb, the receipt line) is good: fix what it does, not how it is shown (public/js/game/ultimate.js:1-13).
- Ea-nasir's fight reads well: a whip lane, a quick fireball and a slow, shouted copper disc are three distinct tells (public/js/game/eanasir-boss.js:1-13, 91).

### L4-01 · Only a run with the newest recruit opens the next hero, and 20 of the 21 bars lie past the first boss.

*Severity 3 · owner-question · partly · effort M · also on branch · earlier: G11, FH-13 / ME-5*

A player who loves the Knight recruits the Ranger with him and then nobody more. Only a run with the hero just recruited can open the next one (applyRun, profile.js). The 21 bars add up to 130 minutes over 21 runs with 21 heroes. Bosses come at 4:30, 9:00 and 13:00, and only the Marksman's 4:00 bar comes before the first. Crypt time does not count, and a hero's first run has a locked ultimate. The Dungeon and Ranked are gated by named heroes in the same way. Every player walks this chain.

**Fix:** His choice. To remove the dead end, change applyRun alone (profile.js:1136, nextHeroUnlock(p) in place of unlocksNext(p, run.hero)), one recruit a run. Leave sanitizeProfile alone: it runs over old bests and would open all 22 heroes on old saves. Drop the ultEarned shortcut (profile.js:444-447) and update the card's bar and the NEXT line. test/profile.test.js:246-272 pins today's rule. Cheaper: FH-13, the first bar before the first boss.

**Your rule:** The documented chain (README.md:176; expansion/roster.js:15-16), pinned by test/profile.test.js:246-272, with G11 and FH-13 both held. The case for leaving it: a fixed order makes every player meet every hero, and the rule fits in one line on the card.

**Branch:** Same rule and same bars on the branch (polish profile.js:1146-1147).

**Correction:** A new hero does not start without gear: worn gear moves through the stash onto any recruited hero for free, and the 10x transfer is a second, paid route.

Code: `public/js/shared/profile.js:1136`, `public/js/shared/profile.js:307`, `public/js/expansion/roster.js:17`, `public/js/data/waves.js:177`

### L4-02 · Minions ignore the game's speed scale, so on Elite the Necromancer's skeletons walk at 60% of his pace.

*Severity 3 · bug · confirmed · effort S · also on branch · earlier: HB-9*

On Veteran and Elite the Necromancer outwalks his own skeletons, and so does every monster. The hero and the horde are multiplied by the tier's speed (g.move: 0.85 on Normal, 1.214 on Veteran, 1.518 on Elite). Minions walk at their drawn 64 px/s on every tier. Against a speed-1 master that is 108% on Normal, 75% on Veteran and 60% on Elite, where even the slowest monster class walks 79 px/s. New skeletons rise near him every 3.4 s, and strays are fetched back at 260 px. Both soften the problem. It affects every Necromancer run above Normal, both necromancers' Army of the Dead, and Raise Dead from gear.

**Fix:** Add one factor in the minion constructor (minions.js:78): times Math.max(1, g.move). Normal stays as it is today, and Veteran and Elite skeletons keep pace with the hero (77.7 and 97.2 px/s). Re-measure together with the branch's HB-9 damage. test/minions.test.js may shift. No Math.random is added, but the leash's rand() at minions.js:150 fires less often, so seeded Necromancer replays diverge.

**Branch:** The branch added a guard range and a cleave but left the pace untouched (polish minions.js:16-17, 78).

**Correction:** The polish branch's per-tier table is weak support, since the Gravebinder's signature has no minions and the Trailblazer shows the same slope.

Code: `public/js/game/minions.js:78`, `public/js/game/minions.js:116`, `public/js/game/player.js:468`, `public/js/data/difficulty.js:146`

### L4-03 · Ultimates hit for flat damage times might while horde health grows thirteenfold, so the damage ultimates stop killing mid-night.

*Severity 3 · owner-question · confirmed · effort S · also on branch · earlier: B10*

Late in a night, Arrow Storm and Cataclysm print small kill counts. Each ultimate blow is a constant times might. Whirlwind does 660 to a foe over 3.5 s. Arrow Storm drops 86 arrows of 26 on random foes. Cataclysm drops about 19 meteors of 55 with a flat 34 px blast. Horde health grows x5 by 5:00, x8.2 by 9:00 and x13 at dawn, while might reaches perhaps x2-3. On Veteran a Whirlwind still fells Ghouls at 13:00 (422 health) but not Orcs (1,281). Arrow Storm and Cataclysm fall off from about 5:00 on Veteran, and every damage ultimate does on Elite from about 9:00.

**Fix:** His choice. Leave the general path in Game.hitEnemy alone: the ult flag also rides the Witch Hunter's crossbow bolts during Purge (weapons.js:1085-1086). Either retune the base numbers of the pure-damage ultimates, as B10 asked, or scale only weaponless ultimate blows (o.ult with no o.w) on ordinary foes by the night's growth. For Arrow Storm, keep one pick() roll per arrow but step past a foe already hit, so seeded replays keep their dice.

**Your rule:** Rule 2 and the 27 October 2026 call at game.js:1395-1396 that the ultimate grows only with its own strength. The case for leaving it: late in a night the cards carry the damage and the button buys breathing room (Whirlwind halves damage taken, Sanctum stuns and heals).

**Branch:** Same constants and the same random aim on the branch.

**Correction:** Might is not fixed (the Armory, gear and Blessings of Valor lift it), so on Veteran a Whirlwind still clears the light kinds to dawn.

Code: `public/js/game/game.js:1392`, `public/js/game/effects.js:1496`, `public/js/game/game.js:2556`, `public/js/data/waves.js:93`

### L4-05 · The Necromancer's Raise Dead and the Druid's Roots cannot evolve until some run on the save passes level 45 or 8:00.

*Severity 3 · owner-question · confirmed · effort S · also on branch · earlier: D3*

A player recruits the Necromancer (hero 5), takes Raise Dead to rank 8, opens a chest, and nothing comes. Its partner relic, Scholar's Crown, opens only after some run reaches level 45 (12,575 experience, about nine minutes of a night). The Druid's (hero 7) Snaring Roots need the Hourglass, which an 8:00 run opens. The card shows only 'Rank 8 + pair + chest', because evoState answers 'unknown' before it checks 'locked'. The other milestone relics open before their heroes arrive. The Necromancer can still evolve Miasma with Troll Blood.

**Fix:** His choice. Keep the lock and say so: for an unknown evolution whose partner is still shut, print 'Matching relic not yet opened' without naming it (evoState, game.js:773-776). Or lower the two milestones in progress.js so each opens before its hero is recruited: Scholar's Crown at a level a 5:00 run reaches, the Hourglass at 5:00. Both keep test/progress.test.js:136 green.

**Your rule:** The 21 October 2026 progression call (progress.js:4-10, 'lock as much as possible initially'), held by test/progress.test.js:136. The case for leaving it: the lock lifts for good after one long run, and the Necromancer has a second signature that evolves freely.

**Branch:** Same code and same milestones on the branch.

**Correction:** Only two of the six milestone relics can still be shut when their hero arrives: the Spellbook, Giant's Belt, Hunter's Mark and the Eagle Feather open first.

Code: `public/js/game/game.js:749`, `public/js/game/game.js:773`, `public/js/shared/progress.js:87`, `public/js/shared/progress.js:90`

### L4-04 · The Sentinel keeps the old capped recruit template, and the polish branch has no file for her.

*Severity 2 · balance · partly · effort M · main only · earlier: HB-1, HB-2, HB-3, HB-5, WB-1*

On main the Sentinel cuts straight out to the side she faces: 32 px long, at most two foes a cut, with kills counted against the cap. After two hits she bashes four foes. That puts her mid-pack among the four recruit blades on main. At rank 1 she fells about 3.0 foes and deals 453 damage a second, against the Praetorian's 2.0 and 420 and the Footman's 3.7 and 692. She is the slowest hero (speed 0.94). The problem comes with a merge: the polish branch rebuilt the other twelve recruits and has no Sentinel, so she alone would keep the old template.

**Fix:** Nothing on main. In the merge commit, port her to the branch's recruit template (kills free of the cap, nearest foe on the facing side, then behind) and set her damage with tools/dps.mjs against the frozen anchors. Do not aim for main's peer numbers: the branch cut recruit blades' damage per hit about sevenfold. Aiming behind breaks test/expansion-sentinel.test.js:32.

**Branch:** The branch has no Sentinel; it rebuilt the other twelve recruits in e875cc2.

**Correction:** Her blade is not the smallest (the Swordbearer's uncharged lane is the same 32 x 7 px), she is not weak on main, and only six of the twelve branch files conflict on sound.

Code: `public/js/expansion/weapons/sentinel-behavior.js:31`, `public/js/expansion/weapons/sentinel.js:8`, `public/js/expansion/roster.js:42`, `test/expansion-sentinel.test.js:32`

### L4-06 · Ea-nasir's copper contract tells its terms only at the sixth disc and hides that the Phoenix Heart needs a free relic slot.

*Severity 2 · design · confirmed · effort S · also on branch*

One crypt in twenty holds Ea-nasir. Each copper disc that lands swaps the hero's lowest-rank weapon for Poor Quality Copper (8 damage every 1.5 s at rank 1) and bars the old weapon for the run. The banner says 'No refunds'. What the deal is for appears only at 6 of 6. The first disc also opens the Phoenix Heart, the copper's only evolution partner. But the Heart is offered only while a relic slot is free, so a full relic bar quietly ends the attempt. The disc is slow, announced and avoidable, and the stairs stay open.

**Fix:** Make two small changes. Say the deal on the first disc: one string at game.js:558, and no test pins it. While cursed copper is held, let the Phoenix Heart card come even with the relic bar full (guards at game.js:731 and 949). Leave the 5% roll, the save and the victory rule alone: they touch the nearly full cookie, the server's sanitizeRun and several tests.

**Branch:** Same contract code on the branch, which retuned only his own weapons.

**Correction:** The disc is a straight shot after a 0.85 s spoken wind-up and can be dodged, and the copper's own card does name the Phoenix Heart.

Code: `public/js/game/game.js:558`, `public/js/game/game.js:731`, `public/js/data/copper.js:35`, `public/js/game/eanasir-boss.js:86`

### L4-07 · Thirteen recruits reuse seven ultimates unchanged, two things are named Whirlwind, and Sanctum's line says 'she' for the Templar.

*Severity 2 · content · partly · effort S · also on branch · earlier: G11*

From the tenth hero on, a new recruit's ultimate is one the player has already seen. The recruit loop copies the ultimate, its name and its line whole, so 23 heroes share ten ultimates (Whirlwind, Arrow Storm and Sanctum four each). The Knight's ultimate and the Throwing Axe's evolution are both called Whirlwind on the orb, the receipt banner and a weapon card. Sanctum's line reads 'she heals' for Edric the Templar. The signature weapons do differ in code, so the heroes do not play as one another.

**Fix:** Now: rename the Knight's ultimate, not the axe evolution, whose name test/menu-review.test.js:114 and test/weapon-sounds.test.js:12 pin. Keep the id 'whirlwind' (player.js:471, 833). Change Sanctum's line to 'the hero heals' (heroes.js:138). Leave per-hero ultimate twists to G11: they are new content for thirteen heroes, and each one needs balance.

**Correction:** The grouped heroes have distinct signature rules, and the Boltguard's ultimate is Arrow Storm, so Purge's crossbow test is no defect.

Code: `public/js/data/heroes.js:206`, `public/js/data/heroes.js:39`, `public/js/data/heroes.js:138`, `public/js/data/weapons.js:656`

### L4-08 · A demo built from main today would ship the Ranger's weakest-signature bow and a locked ultimate on each hero's first run.

*Severity 2 · design · partly · effort S · main only · earlier: WB-3, ME-10*

Nobody meets this today: the demo switch is off. A demo built from main would hold the Knight, the Ranger and the Sorcerer in the Sunscorch. The Ranger's bow is 36 damage, one arrow every 0.7 s. It measured as the weakest signature (0.62-0.67 of the anchors) and is rebuilt on the polish branch. Each hero's first demo run has a locked ultimate orb, by the owner's rule. No hero is recruited in the demo, but weapons, relics, ultimates and the Armory still unlock.

**Fix:** Build any demo from a tree with the polish branch's whole weapon pass merged, not from commit 7464b0f alone. That commit also carries other weapons, and the branch later slowed the bow and cut the Ranger's health because she overshot. Leave the first-run lock and the trio to the owner (test/itch.test.js:138-151 pins the lock). Swapping in the Necromancer would need Scholar's Crown among the demo's starting relics.

**Your rule:** The first-run ultimate lock (21 October 2026, game.js:408-409) and the straight-firing bow. The case for leaving them: the locked orb gives a first session its first goal.

**Branch:** The branch has no demo; its bow is 56 damage, two arrows every 0.8 s.

**Correction:** It is the weakest signature, not the weakest weapon. The hero card says the bow fires along the last step, and things still unlock in a demo. The '1 win in 235' is a bot count with no map named.

Code: `public/js/shared/demo.js:5`, `public/js/data/weapons.js:118`, `public/js/shared/profile.js:222`, `test/itch.test.js:138`

### L4-09 · Normal's steady stream is 39% of Veteran's at dusk and 68% at 13:00, because the tripling comes after the soft cap.

*Severity 2 · owner-question · confirmed · effort S · also on branch · earlier: PD-11*

A Normal night fills up late much more than 'three eighths of Veteran' suggests. Normal asks for an eighth of Veteran's steady rate, the soft cap bends that little, and then steadyMore triples it. Veteran's larger ask is bent hard. Normal sends 1.2 / 10.3 / 33.7 / 57.1 foes a second at 0:00 / 4:30 / 9:00 / 13:00, against Veteran's 3.2 / 23.0 / 58.2 / 84.3, with Veteran's monster health. Timed swarms stay at an eighth. This is the owner's 29 October call, and README.md:165 prints these numbers. Every Normal night past 9:00 meets it.

**Fix:** His choice. If three eighths of what Veteran actually sends was meant, set Normal's steady rate to steadyRate(phase, Veteran) x 0.375: 21.8 a second at 9:00 and 31.6 at 13:00. This breaks test/difficulty.test.js:400-415 by design and puts README.md:165 out of date. It takes about a third off Normal's late experience and gold, and it changes every seeded Normal run's spawns.

**Your rule:** Rule 14 and the 29 October 2026 tripling (data/difficulty.js:106-109). The case for leaving it: the owner tripled the stream because Normal felt empty, and with slower monsters and halved blows a fuller late stream gives a Normal night its horde, experience and gold.

**Branch:** population.js is identical on the branch.

Code: `public/js/shared/population.js:18`, `public/js/data/difficulty.js:106`, `public/js/data/difficulty.js:110`

### L4-10 · Five perk and card lines claim more than they do: Gravecraft, the Praetorian's guard, Arrow Storm, the Templar's healing, the Marksman's speed.

*Severity 2 · clarity · confirmed · effort S · partly on branch · earlier: G11*

The Gravebinder's 'summons last 15% longer' only stretches her Army of the Dead from 11 s to 12.65 s, because her Carrion Tithe is not a summon. The Praetorian's guard charges only off enemy shots (Cultists, crypt lords and bosses), and his rank 2 adds just 0.05 s. Arrow Storm's 'every foe in sight' is 86 arrows at random foes. The Templar's 'healing x1.2' skips regeneration and Sanctuary. The Marksman's +10% projectile speed is small but real (bolt 285 to 313.5 px/s). These lines are read on every recruit run, but no run is lost to them.

**Fix:** Fix the words now; no test pins them. Use 'Arrows rain on the horde for 3 seconds' (heroes.js:61), 'Oathkeeper: potions, kill-heals and Sanctum x1.2' (roster.js:22) and 'Gravecraft: the Army of the Dead stands 15% longer' (roster.js:30). Kit changes wait for the merge: the branch rewrote these weapons, and tests pin the Gravebinder's two siphons and the Praetorian's guard.

**Branch:** The branch's Praetorian rank 2 also widens the lane; the other four lines are unchanged.

**Correction:** The Praetorian's guard also has every night's boss to sense, and the Marksman's perk speeds his shared projectile weapons too.

Code: `public/js/expansion/roster.js:30`, `public/js/expansion/roster.js:22`, `public/js/data/heroes.js:61`, `public/js/expansion/weapons/praetorian.js:11`

### L4-X1 · Worn gear moves between heroes for free through the stash, so the paid 10x Transfer Gear after a Dungeon clear buys nothing.

*Severity 2 · design · noted · effort S · main only*

On main, a player can take worn gear off one hero with MOVE TO INVENTORY and put it on any recruited hero with EQUIP, at no cost. The game also offers TRANSFER GEAR, which needs a Dungeon clear and costs ten times the item's sale price. Next to the free route, the paid one is redundant. Either the fee or the free stash route is unintended.

**Fix:** His choice of which route is meant. Either remove TRANSFER GEAR (profile.js:615-631 and its button) or put a fee or rule on moving worn gear through the stash (profile.js:1059-1065). Check server.js:364-367, which accepts the stash equip.

Code: `public/js/shared/profile.js:1059`, `public/js/shared/profile.js:615`, `public/js/ui/hero-selection.js:431`

### L4-X2 · Cataclysm's blast and Arrow Storm's splash have a flat size, so area bonuses do nothing for those two ultimates.

*Severity 1 · balance · noted · effort S · also on branch*

Whirlwind, Sanctum and Red Frenzy grow with the hero's area. Cataclysm's meteor blast is a flat 34 px and Arrow Storm's splash a flat 9 px. The Sorcerer's +10% area and Giant's Belt do nothing for his own ultimate.

**Fix:** Multiply both radii by the hero's area stat, as the other ultimates do (game.js:2565, effects.js:1510). Pair this with any retune from L4-03.

Code: `public/js/game/game.js:2565`, `public/js/game/effects.js:1510`, `public/js/game/effects.js:1408`

**Same mechanism:** L4-03 and L4-10 both cover Arrow Storm's random aim (public/js/game/effects.js:1496-1498): one fix to the aim or the line settles both. · L4-07 and L4-10 both restate G11's point that recruit perks are one small stat (reviews/2026-11-21-gameplay-review.md:31, 268).

## Enemies and bosses · 5/10

On main the bosses are the strong half of this area: four kits that play differently, one map mechanic each, and a clear red warning language. The horde under them is thinner. After 8:00 no new kind brings a new behaviour, champions are plain multipliers, and nothing in play explains what a foe does. Several sharp edges are documented design and now wait for the owner: the crypt lord's spread, enemy shot speed on Normal and Veteran, the hordeless overtime, the Sunscorch's heavy first boss and the Knight-pinned pace classes. Real defects remain. A Bloater's gas has no standing outline over the crowd, Shaman rallies have no limits and no weapon seeks the Shaman, a frozen Shaman or Gem Eater keeps acting, the Shieldbearer's block is silent, and a boss left behind keeps casting while in Ranked he blocks every later lord. The unmerged polish branch closes only a small part of this: longer warnings and red lanes for the fans, body tells for affixes, and the thief and chime fixes for the rally. Every other finding here is still present on it.

**Keep:**

- The four boss kits play differently and each map boss adds one mechanic of its own map (public/js/game/bosses.js:179-408, public/js/game/boss-mechanics.js:20-25): keep four fights.
- The Butcher's red lane is computed from the real dash at the tier's pace and is as wide as his touch, so stepping out of the red is always enough (public/js/game/bosses.js:281-282).
- The warning language: a filling red shape plus an unlit flashing outline drawn over every glow, and a blow that never lands once its caster is dead (public/js/game/effects.js:1300-1330, public/js/game/bosses.js:101-110).
- The Lich gives melee a window: no new blink within about 4.5 s, and he lands 85-120 px from the hero, never off the screen (public/js/game/bosses.js:318-331).
- Ea-nasir's three tells all aim where the hero stood when the wind-up began, so plain movement dodges each, including his enraged three (public/js/game/eanasir-boss.js:80-121).
- Champions stagger instead of being shoved, at most once every 0.6 s, and event warnings come 2 s ahead with a side arrow and a ground ring (public/js/game/enemies.js:756-760, public/js/game/events.js:6).

### L5-01 · A Bloater's gas shows over the crowd only as faint motes, and boss quicksand, ice and hedges lose their red rim once they land.

*Severity 3 · clarity · confirmed · effort S · also on branch · earlier: PD-10, PD-3, HB-10*

From 4:00 on every map, a Bloater's gas is a dithered green disc (alpha 0.38, 68 px across, 4 s) painted under every monster. Over the crowd it shows only as six 1 px motes a second, and it has no warning. At 8:00 in the Darkwood it bites 17 a tick on Normal and Veteran and 34 on Elite, twice a second. A hero the crowd is already biting takes almost none of it because of the 0.22 s grace. A hero walking free takes all of it. Boss patches and hedges get 1.0-1.3 s of red rim, then nothing for 4-8 s.

**Fix:** Start with the gas alone, because it has no warning at all. Give Gas a drawThreat in pressure.js: a steady, faint rim (about 0.5 alpha, like the map pools' tell in topology/draw.js:47-54), drawn as the same squashed ellipse (0.8 of its height). Use a colour other than #9ee562, the Shaman's ring. Draw only, no dice. Do not raise the mote rate instead: that roll is in update.

**Branch:** PD-10 adds a 0.5 s arming beat but draws it at half alpha in the same ground layer.

**Correction:** The gas is not invisible over the crowd: it sheds glow motes on top, and every boss hazard gets a red rim for about a second before it lands.

Code: `public/js/game/pressure.js:20-50`, `public/js/game/game.js:3370`, `public/js/game/game.js:3496`, `public/js/game/effects.js:1317-1330`

### L5-02 · An enraged crypt lord aims its three-arrow spread at release, so a full-speed strafe on Normal walks into the outer arrow.

*Severity 3 · owner-question · confirmed · effort S · also on branch · earlier: MO-2, MO-13*

Below half health a crypt lord looses three arrows 0.2 rad apart at 340 px/s, about every 1.24 s, aimed where the hero stands at release. A hero crossing the line is caught by an outer arrow at every range up to 175 px on Normal (heroes walk 55.9-71.4 px/s). On Veteran the Knight is caught inside 120 px. In sword reach (60 px) anything under 113 px/s is caught on every tier. Each arrow does 21 / 34 / 48 at night-minute 0 / 5 / 10 on Normal and Veteran. Only one arrow of a volley can land, and a fall costs the crypt, not the run.

**Fix:** His choice. The gentlest change: aim the volley as Ea-nasir does, with the angle taken when the 0.35 s wind-up starts (enemies.js:844-848). A hero then has 0.66 s at 105 px to clear 29 px, about 44 px/s, which every Normal hero walks. Speed, spread, count, README.md:114 and the tests stay. It also eases Elite. Do not also scale shot speed by pace (L5-04): that is the same lever.

**Your rule:** README.md:114 documents the 340 px/s, the 0.35 s wind-up and the enraged spread (commits 01812a7 and 33f95d7), and tests pin it; the case for leaving it is that a lord is meant to be the gear's price, only one arrow lands, and a pillar ends the volley.

**Branch:** Same volley; there the lord also comes round a corner after two shots break on a wall, so cover helps less.

**Correction:** Crypts are not the only gear source (Dungeon Run guardians drop gear too), only one arrow of a volley can land, and from 80 px out a tap can use a 5-19 px gap between arrows.

Code: `public/js/game/enemies.js:812-858`, `public/js/data/enemies.js:57-64`, `public/js/game/projectiles.js:506-508`, `README.md:114`

### L5-04 · No enemy shot is scaled by the tier's pace, so on Normal the hero walks at 56% of Elite's speed against the same bolts.

*Severity 3 · owner-question · partly · effort S · partly on branch · earlier: D5 (2026-10-27), BS-1, BS-5*

An enemy shot flies at its raw speed on every tier, but the Knight walks 63.5 / 90.7 / 113.4 px/s on Normal / Veteran / Elite. The Bone King's ring at 85 px/s can be out-walked on Veteran and Elite, not on Normal. The unwarned firebolt fans of the Pharaoh and Pit Lord need about 60 px/s sideways: Normal's Knight makes it and 70-speed heroes (59.5) miss by a hair. Homing skulls are not the problem: a late side-step beats them on every tier. Normal halves every blow, which softens all of this.

**Fix:** His choice. If yes, scale only homing shots and boss volleys, in bosses.js shoot(), by g?.diff?.pace (test/maps.test.js:87 builds a shot with g = null). Leave the Cultist's 61.2 px/s and the lords' 340 px/s alone: those are set numbers, and crypt-upgrade.test.js:42 pins 340. Never apply this together with L5-02's speed fix.

**Your rule:** Rule 14 slows walking only, and whether shots slow too was asked on 23 October and as D5 on 27 October without an answer; the case for leaving it is that Normal already halves every blow, and Veteran's hero is nearest the speed the bones were tuned at on 15 October.

**Branch:** BS-1 stretches warnings by 1/pace and BS-5 gives the Pharaoh, Pit Lord and Azgaroth fans 0.45 s red lanes with locked aim, but shot speeds and the Lich's unwarned ring are unchanged.

**Correction:** A homing skull is beaten by a late side-step on every tier, the unwarned fans are 8 px firebolts (60 px/s to clear, not 62-72), and test/cultist.test.js runs on Elite, so it pins nothing on Normal.

Code: `public/js/game/projectiles.js:453-503`, `public/js/game/bosses.js:79-99`, `public/js/game/bosses.js:221`, `public/js/game/player.js:467-468`

### L5-05 · A boss left behind is never brought back and keeps casting at the hero, and in Ranked a living lord blocks every later one.

*Severity 3 · design · confirmed · effort S · also on branch*

relocate() returns everything far away to the screen's edge except bosses (game.js:3165). The Butcher's, Hrimgar's and Azgaroth's kits, and the Bone King's until half health, are slower than most heroes. The Butcher follows at 49 / 78 / 108 px/s on Normal / Veteran / Elite, charges included. A boss two screens away still drops his map stamp, quicksand or meteors at the hero's feet, with nothing on screen to explain it. In Ranked the next lord waits for the last to fall. Leaving the 4:30 or 9:00 lord alive removes every later lord, although README.md:106 promises one every 4½ minutes.

**Fix:** Two small changes. In Ranked, let a lord that is World.tooFar stop blocking the next one: one condition at spawner.js:347 (bossDefeated already copes with two lords alive). Hold runMech, Azgaroth's meteors and the summons while their boss is too far. Leave Survival's bosses where they are. Holding those casts removes rolls, so seeded runs that leave a boss behind shift from then on.

**Correction:** It is three kits, not two (the Bone King also walks slower until half health), Ranked can stall from 4:30, not 9:00, and a skip also costs 96 gold, an elixir, the boss's gem and the tally.

Code: `public/js/game/game.js:3159-3183`, `public/js/game/spawner.js:344-350`, `public/js/game/boss-mechanics.js:32-41`, `public/js/game/bosses.js:368-403`

### L5-07 · A Shaman's rally keeps nearby monsters a third faster 86% of the time, rallies other Shamans, and no weapon seeks it.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: G10, BW-3, BW-4*

From 7:00, every 3.5 s, a Shaman gives everything within 70 px 3 s of x1.3 pace and 8% of its full health. That is 86% uptime. The heal adds up per Shaman, and Shamans rally themselves and one another. A rallied swift monster walks 97.1 px/s on Elite and 87.4 on Veteran, against a fastest hero of 84 and a Knight of 74.7. Shamans arrive 0.6 / 1.2 / 1.8 a second at 8:00 (Normal / Veteran / Elite, Darkwood). Weapons take the nearest foe, and the Witch Hunter's mark skips the Shaman, although G10 said it should light up her bonus.

**Fix:** Smallest first: wicked: true on the Shaman (data/enemies.js:51), as G10 asked, and `if (f.def.rally) continue` in the rally loop so Shamans never haste or heal one another. Then add a per-foe rally clock on g.clock, reset in Enemy.init. Halving the haste or its length would change every seeded night from 7:00, and no test pins the figures.

**Branch:** The branch only keeps the rally off the Gilded Thief (BW-3) and gives it its own sound (BW-4).

**Correction:** The haste is set to 1.3, never stacked: more Shamans only close the half-second gap, and only the heal adds up.

Code: `public/js/game/pressure.js:64-85`, `public/js/data/enemies.js:51`, `public/js/game/effects.js:2021-2024`, `public/js/game/enemies.js:453-456`

### L5-03 · The Sunscorch, a new profile's only open map, opens with a 26.9k Butcher, 38% more health than the Darkwood's first boss.

*Severity 2 · owner-question · partly · effort S · also on branch · earlier: PD-1, BS-12, FH-12 / PD-6, D5 (2026-10-27)*

Every new player's first boss, at 4:30 on Normal with the Knight, is the Sunscorch's Butcher with 26.9k health. The other maps open with 17.5k (Frostfell), 18.5k (Bloomvale) and 19.5k (Darkwood). This has been true since 28 October, when the Sunscorch became the first rung of the map ladder. But he is also the plainest opener. He has no bolts and no summons and walks 27.8 px/s on Normal, 44% of the Knight's pace, on a map that cuts blows and horde to 0.7. The bare-Knight bot wins that night 3 times in 10.

**Fix:** His choice, through PD-1 (health by slot). If he takes a per-map first-slot factor instead, pass the slot as an option from Spawner.survivalBosses (spawner.js:366-368), not inside spawnBoss: test/maps.test.js:382-408 calls spawnBoss directly, and test/difficulty.test.js:158-171 holds the Veteran-to-Elite ratio. PD-1 also triples the Darkwood's last boss, which feeds L5-08.

**Your rule:** Boss numbers are the owner's (README.md:155 'as ever', test/maps.test.js:129 quotes 'do not alter their health by too much'), and this already waits as PD-1, BS-12 and FH-12 / PD-6; the case for leaving it is that health is not difficulty, and this slow, plain opener is already beaten more often than rule 1 asks.

**Correction:** Commit cffec97 did not cause this (it only skips the menus on the first press), and two plain touches (78) do not kill an 85-health Knight.

Code: `public/js/game/game.js:1308-1310`, `public/js/data/maps.js:32-40`, `public/js/shared/progress.js:140`, `public/js/game/spawner.js:366-368`

### L5-06 · On three maps a late Ogre champion out-tanks the final boss, and Stoneskin's two multipliers make it 2.15 times as tough.

*Severity 2 · balance · confirmed · effort S · also on branch · earlier: PD-8, BS-12 / PD-1*

A champion has 13 times its kind's health at the night's growth, with no cap. Stoneskin adds x1.4 health and x0.65 damage taken. At 12:00 on Veteran an Ogre champion has 54.6k (76.5k with Stoneskin, 118k effective), against the Lich's 50.6k at 13:00. This tops the final boss only in the Darkwood, Bloomvale and the Sunscorch. On main about one late champion in five or six is an Ogre or Death Knight. The branch's PD-8 makes heavies the usual draw: its last stand of three carries 110k against the boss's 50.6k.

**Fix:** Drop only Stoneskin's x1.4 at spawner.js:490 and keep the x0.65. Then edit test/difficulty.test.js:148-153 and test/maps.test.js:373-378, which divide that 1.4 out. If a taper is wanted, x13 x sqrt(min(1, 85 / base health)) keeps the kinds in order. On the branch, weigh champions by the square root of health, not by health. No dice.

**Branch:** PD-8's draw by weight times health makes the heavy champion the usual one.

**Correction:** Only the three maps whose final boss has 4,000-4,200 base health are affected (Hrimgar has 70.5k, Azgaroth 90k).

Code: `public/js/game/spawner.js:480-505`, `public/js/game/game.js:1413`, `public/js/data/waves.js:132`

### L5-08 · By design the horde stops at 15:00 while the final boss stands, and a Butcher-kit boss then leaves a quiet duel with no clock.

*Severity 2 · owner-question · partly · effort S · also on branch · earlier: D15 (2026-10-27), PD-1 / BS-12*

If the final boss is alive at 15:00, the horde, events and champions stop. The clock reads 0:00, and one 3.5 s banner asks for the boss. The night ends only when he dies. This is the written rule (README.md:103, tested). Three of the four kits keep summoning round the hero every 9-13 s, and Hrimgar's stamp falls on the hero every 11 s. Only a Butcher-kit boss leaves real silence. A hero needs to fail to do 41k-90k in two minutes to meet this, and branch bots with a full Armory drop the boss in a median 28 s.

**Fix:** His choice. The smallest change is one flag: where the 'Time survived!' banner is raised (game.js:3056-3058), set fierce on the living final boss. README.md:103 stays true. A Butcher-kit boss then chases at 74 / 117 / 163 px/s (Normal / Veteran / Elite), faster than every hero. Do not reuse burnBoss: it fades the boss out, rolls Math.random each frame and kills him.

**Your rule:** README.md:103 and test/level-completion.test.js:108-125 make the hordeless overtime a 30 October decision after his '15 minutes should be 15 minutes' (D15); the case for leaving it is that a hero who survived fifteen minutes should not be ground down by a horde after 0:00.

**Correction:** Hrimgar does act beyond 220 px (his stamp has no range), and no boss heals, so the duel cannot last forever against a hero whose weapons reach him.

Code: `public/js/game/spawner.js:239-244`, `public/js/game/game.js:3055-3059`, `README.md:103`, `test/level-completion.test.js:108-125`

### L5-09 · In play nothing explains a foe: no first-meeting line, no bestiary, and a champion's affix is only a colour.

*Severity 2 · clarity · confirmed · effort S · partly on branch · earlier: DF-13, DF-6*

First-week players meet champions from 2:20, the four pressure kinds from 4:00-7:00 and the first boss warning at 4:30. Nothing says what any of them does. The hint banners have nine ids, none for a foe or a boss's red ground. The Codex has WEAPONS, RELICS and ULTIMATES. A champion's banner is its name over an empty line in the affix colour. A Shieldbearer's block shows nothing. Only after a fall do the results name what hurt (for example 'a Bloater's gas').

**Fix:** Add four hint ids through saw() in hints.js, kept as plain keys. Each is said the first time its kind acts on screen. Tests read settings.hints.<id> === 1, so do not pack the flags. Each id needs its own entry in words(): unknown ids fall through to the crypt's line (hints.js:36-37). New hints queue behind the first-run hints for banner room. A FOES Codex tab is the owner's call.

**Your rule:** Rule 13 (bare HUD) touches only affix words on a champion's banner, which is DF-13 and already his to decide; the case for leaving it is that the genre teaches by death and the results already name the killer.

**Branch:** DF-6 gives each affix a body tell, but the hint list, the three Codex tabs and the bare champion banner are unchanged.

**Correction:** Settings are stored in localStorage first, so the hint flags do not sit in a nearly full cookie (the tight budget is the server's profile cookie).

Code: `public/js/game/hints.js:12-38`, `public/js/ui/screens.js:738`, `public/js/game/spawner.js:500`, `public/js/game/player.js:720`

### L5-10 · Champion affixes are plain multipliers, and a crypt lord's Brutal or Vampiric affects only its touch, never its shots.

*Severity 2 · content · confirmed · effort S · partly on branch · earlier: DF-6, DF-13*

Swift is x1.45 pace, Brutal x1.5 touch, Stoneskin x1.4 health and x0.65 damage taken. Vampiric heals three times a touch's damage: 67 of a Veteran skeleton champion's 1,375 at 5:00, and 419 of an Ogre champion's 54.6k at 12:00. No affix adds an attack, aura or death effect. A crypt lord rolls only Brutal or Vampiric, but it fights with shots. Shot damage ignores the lord's own damage and has no source, so neither affix touches its shots. They apply only if the hero walks into the lord.

**Fix:** For lords, the smallest honest step is to let Vampiric heal on a shot that lands. The shot needs its shooter, which the branch already passes at enemies.js:877. Brutal stays with the touch. Or keep both cosmetic and drop the branch's tell on lords. Do not put Brutal x1.5 on shots: it stacks on L5-02. 'Roll no affix' breaks test/crypt-lord.test.js:58 and moves a seeded roll.

**Branch:** DF-6 tells are built for lords too, so on the branch the tell marks a difference only the lord's touch has.

**Correction:** A lord's affix does work on its touch (15, or 22.5 if Brutal), so it is not 'nothing at all'.

Code: `public/js/game/enemies.js:352-353`, `public/js/game/spawner.js:485-496`, `public/js/game/spawner.js:515`, `public/js/game/enemies.js:828`

### L5-11 · After 8:00 no new horde kind brings a new behaviour: what is new late is only the bosses and set pieces.

*Severity 2 · content · confirmed · effort M · also on branch · earlier: PD-5, G10, D15*

The Shaman (7:00) and the Cultist and Orc (8:00) are the last kinds with behaviour of their own. Then come the Death Knight (9:00) and Ogre (11:00), which only walk. The Imp (10:00) runs the bat's code with 30 health. The Hellhound (11:00) is the wolf's charge at 165 px/s. Out of doors nothing is solid, so a Wraith's phasing is a walk. The back half does bring bosses at 9:00 and 13:00, imp swarms at 10:30 and 14:17, the goblin pack, the Wraith ring and the last stand. The only measurement is PD-5.

**Fix:** A design wish, for the owner with PD-5. If he wants it, do not give a kind that arrives about four a second a red Telegraph. That red is reserved for boss warnings. Do not reuse the bosses' strike(), which scales by bossDamage. Do not write a rush as def.charge, which makes the kind 'few'. Any new AI rolls dice in update from 9:00, and the map kinds copy it (test/maps.test.js:138-150).

**Correction:** The late night is not empty: its new things are bosses and set pieces rather than kinds, and the same remark was answered before as D15 and G10.

Code: `public/js/data/waves.js:11-21`, `public/js/data/enemies.js:39-45`, `public/js/game/enemies.js:515-571`, `public/js/data/waves.js:112-132`

### L5-12 · A frozen Shaman still rallies, and a frozen Gem Eater still eats a gem right beside it.

*Severity 2 · bug · confirmed · effort S · also on branch · earlier: B6 (2026-10-27)*

Freeze builds (Frost Nova, Frost Rune, Rimeheart) and the Frostfell's gusts meet this from 5:00. Enemy.update sets a frozen foe's pace to 0 but still runs its AI. shamanAI and gemEaterAI never check freezeT, so a rally can burst out of an ice block. A frozen Gem Eater eats any gem within about 9 px. The caster was fixed for this on 27 October (B6). A freeze lasts 1.6 s against the 3.5 s rally clock, so the effect is small, but it looks broken. A rooted foe keeps acting by the game's own rule.

**Fix:** In shamanAI keep the first roll where it is, then return while frozen or stunned: `e.data.rallyT ??= rand(0.5, R.every); if (e.freezeT > 0 || e.stunT > 0) return [0, 0, 0];` before the countdown. The rally clock then waits for the thaw. A return placed before the rand() line would move a seeded roll. gemEaterAI rolls nothing and can return at its top.

**Correction:** A rooted Shaman rallying is correct by the game's rule, and stopping a stunned one goes beyond the caster precedent.

Code: `public/js/game/enemies.js:457`, `public/js/game/pressure.js:67-85`, `public/js/game/pressure.js:92-113`, `public/js/game/enemies.js:808-810`

### L5-13 · A Shieldbearer's 70% block is silent, the hero cannot flank it, and it stops piercing shots the README says pass.

*Severity 2 · clarity · confirmed · effort S · also on branch · earlier: G10*

From 6:00, about one monster in twenty is a Shieldbearer. A blow whose push points within 60 degrees of the hero-to-monster line does 30%, with no spark, sound or number colour. The test uses the hero's own position, so he can never come at it from behind himself. Every hero projectile, the Arcane Ray, sword cuts and orbiting blades are blocked, piercing or not. At 30%, its 60 health works like 200, more than a Death Knight's 190. Pools, burns, most lightning and minions from the far side get through whole.

**Fix:** Correct README.md:148 and pressure.js:6-8 now. Then ask the owner whether a pierce should pass, as G10 said: pass pierce in the blow's options and return 1. That makes bows, bolts and the ray 3.3 times as strong against this kind. For a tell: a constant-pitch clang on a clock, no rand() in particle arguments, and a grey number style added to PLAIN (numbers.js:53).

Code: `public/js/game/pressure.js:53-62`, `public/js/game/game.js:1415`, `public/js/game/projectiles.js:289-294`, `README.md:148`

### L5-14 · Pace classes are pinned to the bare Knight, so 17 of 23 heroes are slower than the swift class on Elite.

*Severity 2 · owner-question · confirmed · effort S · also on branch*

Swift monsters walk 74.7 px/s in every run. Elite has no slow-down factor, so 17 heroes are slower than them: fourteen at 70, the Praetorian at 66.5 and the Sentinel at 65.8. On Veteran (swift 67.2) only those two heavy heroes are out-walked, and on Normal (60.5) nobody is. On Nightmare swift is 90.2 px/s. With all three Swiftness ranks a 70-speed hero walks 80.5, and only the Ranger, the Berserker and the Shadow beat swift. The two heroes under 70 came after the rule was set.

**Fix:** His choice. If he wants anything, add a floor at the old roster's slowest: scale the horde's pace by min(1, the hero's bare pace / 70) in Enemy.update, not in hordePace, so the hordePace tests still pass. It touches only the Sentinel and the Praetorian and moves their rows of the 22 November bot tables. No dice.

**Your rule:** Rule 14 (four classes, swift = the bare Knight, Nightmare swift = 1.05 of a full-Swiftness Knight), set on 20 October after he tried a per-hero pace and dropped it the same day; the case for leaving it is that a slow hero is that hero's trade and the Praetorian stands at 1.16-1.20 of the median.

Code: `public/js/game/enemies.js:113-138`, `public/js/game/player.js:467-468`, `public/js/data/heroes.js:36-198`, `test/difficulty.test.js:326-343`

### L5-X1 · A Shaman's rally also speeds up and heals the Gilded Thief, which then out-runs the hero on Elite.

*Severity 2 · bug · noted · effort S · fixed on branch · earlier: BW-3*

The rally loop has no exclusion for the fleeing Gilded Thief. The haste is applied before the thief's own pace scaling. A rallied thief therefore runs at 0.8 x 1.3 = 1.04 of the hero's bare pace on Elite. This breaks the rule that the thief is at least 20% slower than the hero. Any run past 7:00 where a thief passes near a Shaman can meet it.

**Fix:** Skip the fleeing kind in the rally loop at pressure.js:75, as the branch does at its pressure.js:96 (BW-3). No dice move.

**Branch:** BW-3 excludes the thief from the rally.

Code: `public/js/game/pressure.js:75`, `public/js/game/enemies.js:453-456`, `public/js/game/enemies.js:593`

### L5-X2 · Every Shaman rally plays the hero's own heal chime, unthrottled and from off the screen.

*Severity 2 · feel · noted · effort S · fixed on branch · earlier: BW-4*

Each rally plays the hero's 'heal' chime, with no throttle and no distance check, even for Shamans off the screen. In the second half of a night this is one to three chimes a second. It sounds like the hero is being healed when he is not, and it adds noise to every run past 7:00.

**Fix:** Give the rally its own sound, throttled and limited to Shamans on screen, as the branch's BW-4 does (pressure.js:81).

**Branch:** BW-4 gives the rally its own sound.

Code: `public/js/game/pressure.js:81`

**Same mechanism:** L5-02 (first fix) and L5-04 use one lever, shot speed times the tier's pace: apply it once at most, or a lord's arrow flies at 107 px/s on Normal. · L5-03 and L5-05 pull opposite ways on the same Butcher (too much health for a first boss, yet easy to walk away from): decide them together. · L5-06 and L5-10 both change Stoneskin (public/js/game/spawner.js:490, public/js/game/game.js:1413). · L5-01, L5-09 and L5-13 all ask for tells that share the one over-the-horde pass (public/js/game/game.js:3496). · L5-07, L5-12 and L5-X1 all touch the same rally loop in shamanAI (public/js/game/pressure.js:67-85).

## World, crypts and the Dungeon · 6/10

On main the world is sound to walk in: nothing traps the hero, loot and stairs always land on ground he can reach, and the five maps differ in the shape of movement. Its weak side is telling the player things. The first map's crypts sit more than a minute's walk away with arrows that show no distance, no hazard is ever named in words, and the Sunscorch's duststorm closes in at 2:00 on every run. Crypts are generous, as the owner meant them: lords pay flat experience (MO-7, still his call) and regeneration keeps running while the night stands still, though the door seals behind the hero after one visit. Most other findings are smaller than they first looked. Bosses left behind keep coming, the Dungeon Run's sweep keeps the floor's chests, and X is named before Shift. The unmerged polish branch fixes only the crypt's one-frame stairs up and the fading boss trophy. Every item below is still present there.

**Keep:**

- Crypts as a change of pace: the clock stops, packs sleep until the hero is within 120 px and in sight, each lord has his own room, the last lord opens a moonlit way out, and everything lying on the floor comes along when he leaves (public/js/game/dungeon.js:1042-1070, public/js/game/game.js:2086-2104).
- The Fae Thread pays for the circle-kiting a survivors player already does: a loop needs about 226 px of path, the loop is previewed within 30 px, and it has its own two teaching banners (public/js/game/fae-thread.js:21-42, public/js/game/fae.js:164-186).
- The Frostfell's gusts give a 1.2 s tell, are never aimed at a hero who is held or sliding, and freeze the horde 3 s against the hero's 1.5 s, so the player can use them (public/js/game/hazards/gusts.js:95-133).
- One signed-distance field per chunk serves drawing, collision and every query, so the edge you see is the edge that holds, and loot, boxes, the thief and stairs fall back to reachable ground (public/js/game/topology/terrain.js:1-12, public/js/game/forest.js:707-750).
- The Abyss is reachable by construction: every land node gets a way home, nearly always a second one, and lone rivers are never under 32 px (public/js/game/topology/plates.js:395-474).
- Fixed, learnable maps: roads, shrine types, landmarks and pools are the same every run, while crypt interiors, weather, gusts and lava-or-void change with the seed (public/js/data/maps.js:34, public/js/game/forest.js:71).

### L6-01 · On the Sunscorch, the demo's only map and every new save's first, the nearest crypt is 71-82 seconds' walk away and nothing says so.

*Severity 3 · clarity · confirmed · effort S · also on branch*

A new save starts as a Normal Knight on the Sunscorch, and the demo has only that map. Its two caves stand about 4,865 px east and 4,990 px west of the start. On Normal that is 77 s for the Knight (63.5 px/s), 82 s for the Sorcerer and 71 s for the Ranger, one way. Both caves get an edge arrow from the first frame, but the arrow shows no distance. The crypt hint waits until a door is on screen. A shrine stands on the way at about 2,300 px (36 s). The Frostfell is the same. The other three maps put a crypt 81-95 px from the start.

**Fix:** Add a one-time hint of its own for a far crypt, for example 'A crypt lies a minute's walk along the road', fired in Hints.update when a crypt arrow first shows. It needs a new hint id: reusing 'crypt' marks that hint as said (hints.js:57-64), and then the door's own hint never shows. No map change, no dice. Tests near Hints: test/opening.test.js, test/leftovers.test.js.

**Your rule:** A cave near the start would bend the owner's 28 October spacing ('2 mins walk apart', corridor.js:2-4); the hint does not touch it, and the first cave already sits at half that spacing.

**Branch:** topology/corridor.js is identical there and the demo edition (shared/demo.js) does not exist on the branch.

**Correction:** The first account left out the arrowed shrine about 36 s along the same road, so the walk is not empty.

Code: `public/js/game/topology/corridor.js:143`, `public/js/game/hints.js:96`, `public/js/game/hud.js:1478`, `public/js/shared/demo.js:6`

### L6-02 · Crypt lords pay flat experience: a crypt entered at 0:00 gives about 22 level-ups, a late crypt's four lords only 5 to 11.

*Severity 3 · owner-question · partly · effort S · also on branch · earlier: MO-7*

Each lord pays 60 x 20 = 1,200 experience at any minute, or 1,320 after the 1.1 bonus in Survival and Ranked (1,452 for the Sorcerer and the Necromancer). Two lords at 0:00 lift a hero to level 23, about 22 cards, dealt inside the crypt. A crypt entered after 10:00 holds four lords and pays 5,280: about 11 levels at level 30, 5.6 at level 45. On the Darkwood, the Bloomvale and the Abyss a crypt stands 81-95 px from the start, so a player who knows opens with it. New players on the Sunscorch and the Frostfell do not meet it. Late crypts still roll better gear.

**Fix:** His choice (MO-7). Option A: pay a lord the cost of his killer's next three levels, set at the kill (after the gem drop at game.js:1521), not in spawnLord. Divide out the 1.1 and growth, or 'three levels' becomes 3.3-5.4. This also flattens Ea-nasir's 3,000 premium and doubles late lords' pay. Option B: keep the start door shut until 1:00 (one condition at game.js:3066). It mends only the opening.

**Your rule:** MO-7, open since the 22 November report (darkwood.js:239-240: 'going in is meant'). The case for leaving it: a 0:00 crypt is a real fight (lords have 4,320 health on Normal, 80 s or more each for most heroes), and early experience against late gear may be the jackpot he wants.

**Branch:** spawnLord is unchanged there, and the branch lists MO-7 under 'For the owner to decide'.

**Correction:** The first account used raw experience and missed Survival's 1.1 bonus, so it gave levels 16 and 22 and '5-6 levels' late, where the real figures are 17 and 23, and 5 to 11 levels late.

Code: `public/js/game/spawner.js:531`, `public/js/game/player.js:780`, `public/js/game/game.js:1521`, `public/js/game/darkwood.js:239`

### L6-04 · No map hazard is explained in words, and the Sunscorch's first duststorm starts building at 2:00 of every night.

*Severity 3 · clarity · confirmed · effort S · also on branch*

Quicksand, the ice slide, gusts, the duststorm and the Abyss's walkways have no hint, banner or pause-screen line. The only word is 'Frozen!', after a gust has already caught him. Each hazard has a drawn tell (pool and ice outlines within 160 px, the gust's 1.2 s ring). Only the Bloomvale explains its rule. Every forecast stays clear until 120 s, and on the Sunscorch the clear spell can only turn into a 60-110 s duststorm. So every first run and every demo run loses sight from about 2:11, worst from 2:25. Beyond 200 px the sand is 82% opaque. Options > WEATHER off removes it.

**Fix:** Add one-time hints in Hints.update, each when its hazard first bites: quicksand (player.wade > 0.5), the first ice slide, the first gust ring within 120 px, the duststorm (murk over 0.4). No dice, and they show only when a banner slot is free. Tests near Hints: test/opening.test.js, test/leftovers.test.js. Also name each hazard on its map card (data/maps.js:32, 49, 104). The first battle skips the map cards, so the hints are still needed.

**Branch:** weather.js is identical there and the branch's only new hint is the weapon's aim.

**Correction:** Sight starts closing at about 2:11, not 2:00, and the 2:00-2:30 death peak came from headless bots, mostly in the Darkwood (PD-2's slime wall), so it is no proof that the storm kills.

Code: `public/js/game/hints.js:18`, `public/js/game/weather.js:94`, `public/js/game/biomes/desert.js:102`, `public/js/game/hazards/haze.js:33`

### L6-03 · Regeneration keeps running in a crypt while the night stands still, so a door can be spent once as a safe full heal.

*Severity 2 · balance · partly · effort S · also on branch*

In a crypt only the night's clock stops. Player.update still heals by regeneration. The first room has no pack, and the other packs sleep until the hero is within 120 px and in sight. A Knight (0.3 health/s, 85 health) heals from empty to full in 283 s with no Recovery rank, or 65 s with five. The boss outside waits. The price: leaving seals the door for the rest of the run, so a crypt left uncleared also gives up its lords, gear and altar. Seven of the first ten heroes have no regeneration without Recovery, Troll Blood or gear.

**Fix:** In Player.update, while g.inCrypt, skip the regeneration line when this.hp >= g.inCrypt.hp (recorded at game.js:1978). Warning: a hero who goes down at 30% then stays at 30% for a 3-9 minute crypt unless a box gives a potion. The same line also switches off a Protection shrine's regeneration carried below. Kill heals and potions are untouched. No dice.

**Correction:** The first account missed that the door seals after one visit, and the code's 'no place to heal' comments cover only the faint and the elixir, not regeneration.

Code: `public/js/game/player.js:616`, `public/js/game/game.js:2901`, `public/js/game/game.js:2015`, `public/js/game/game.js:1978`

### L6-05 · A boss left behind is never brought back, and the Butcher is the one boss a hero can simply walk away from.

*Severity 2 · design · partly · effort S · also on branch · earlier: D15*

Game.relocate brings back packs and champions that fall behind, but it skips bosses. A boss still walks after the hero under a red edge arrow. The Bone King kit raises 7-10 foes round the hero every 9-12.5 s at any distance. The Lich kit blinks next to him, and the Demon Lord drops meteors on his spot. The Butcher walks at 0.44 / 0.49 / 0.54 of a bare Knight's pace on Normal / Veteran / Elite (about 0.77-0.95 with his dash) and cannot hurt him from far off. He is the first boss of the Sunscorch and the Abyss. Walking away costs his chest, trophy, elixir and 96 gold.

**Fix:** His choice. If he wants a leash, use it for the Butcher kit only. After several seconds beyond Forest.tooFar, place him without dice, at the screen edge's distance on the line from the hero to the boss. Do not use Forest.spawnPoint: its Math.random inside update would break seeded runs. Exclude Dungeon Run guardians. Warning: it takes away the escape from the 4:30 boss on every tier.

**Branch:** polish game.js:3760 has the same skip; the branch only added a health readout on the boss's arrow.

**Correction:** The boss is not lost: he keeps walking after the hero under an edge arrow, and three of the four kits reach the hero from any distance.

Code: `public/js/game/game.js:3165`, `public/js/game/bosses.js:273`, `public/js/game/bosses.js:206`, `public/js/game/game.js:1739`

### L6-06 · The Abyss rings the screen with about eighteen edge arrows, because every unused shrine within 2,400 px gets one.

*Severity 2 · ux · confirmed · effort S · also on branch*

Every shrine within SHRINE_NEAR = 2,400 px and every crypt in range gets an edge arrow, with no cap and no order. Arrows keep off the HUD boxes but not off one another. The Abyss lays shrines on a 1,150 px grid, 3.4 times as thick as on the Darkwood and the Bloomvale. At the start that makes about 14 shrine arrows and 4 crypt arrows, against 4 in all on the Darkwood and the Bloomvale and 3-4 on the lanes. It is there on every second of every Abyss night. Each arrow points true, but eighteen together tell the player little.

**Fix:** Give the plates a shrine range of their own, as each map type already has a crypt range (forest.js:260). About 1,300-1,700 px puts some four shrines in play, the Darkwood's number, and leaves the HUD and the other maps alone. Or cap the arrows at the nearest four, found in one pass without sorting. 'Nearest two' would cut the Darkwood's four roads. Tests: test/hud.test.js:66-82 and 347-362, test/frame-garbage.test.js:186-208.

Code: `public/js/game/forest.js:36`, `public/js/game/forest.js:253`, `public/js/game/hud.js:1411`, `public/js/game/topology/plates.js:87`

### L6-07 · The Dungeon Run's stairs open on the guardian's loot tile and take the hero at a touch; a crypt's exit hole also leaves at a touch.

*Severity 2 · ux · partly · effort S · also on branch · earlier: 27 October B1; BW-1 / MO-3*

When a Dungeon Run guardian falls, his chest, coins, gold and elixir drop on one point, and the stairs open on that same tile. After the hero has stepped off once, touching the 24 x 20 px box takes him down with no prompt. Everything lying on the floor comes with him, the side room's chest too, and he arrives 30% healed. What he does lose: the floor's two shrines if unused, its unbroken boxes (the mode's only potions) and foes still standing. In a crypt, the hole after the last lord also leaves at a touch, and it takes all the loot with him.

**Fix:** Start openStairs's search two tiles from the loot point (dungeon.js:1236). That is the unbuilt half of 27 October B1. No dice, and test/dungeon.test.js:159 and 190-192 ask only for open floor. Merge the branch's held push for the crypt's stairs up. Leave the hole as it is: a hold there breaks test/dungeon.test.js:239-243.

**Your rule:** The hole is the owner's exit of 15 October (test/dungeon.test.js:220-222). It takes all loot along, so on main a touch exit costs nothing beyond rooms not yet fought.

**Branch:** Both are unchanged there, and the branch's new hoard keeper makes a touch exit by the hole cost a chest.

**Correction:** The floor's other chest is not lost: enterFloor gathers every pickup, the side-room chest included, before it clears the floor.

Code: `public/js/game/game.js:1762`, `public/js/game/dungeon.js:1236`, `public/js/game/dungeon.js:1156`, `public/js/game/game.js:2086`

### L6-08 · The crypt's strike has no toggle, and naming Shift beside X invites Windows' Sticky Keys and Filter Keys prompts, which pause the run.

*Severity 2 · accessibility · partly · effort S · also on branch · earlier: 7 November design review (fixed bindings)*

In crypts the hero strikes by pressing or holding X or either Shift. There is no toggle and no mouse button. The banner says 'Press or hold X or Shift', and the plate under the hero reads 'X / SHIFT · READY' for a crypt's first ten blows. With Windows' default settings, five bare Shift taps offer Sticky Keys, and the right Shift held 8 s offers Filter Keys. Accepting Filter Keys is the real trap. The game pauses when it loses focus, so a prompt only interrupts. X, the left Shift held, the pad and touch are not affected.

**Fix:** Show X alone on the plate and in the banner (game.js:1999, hud.js:1316). Keep both Shifts bound and listed in Controls. This breaks test/hud.test.js:454, which pins 'X / SHIFT · READY'. Moving the alias off Shift would break test/cave-strike.test.js:96-102 and test/autopick.test.js:198-250.

**Your rule:** Rule 7 names the keys ('struck by hand, X or Shift'). A LOCK option that keeps striking is no longer 'by hand', and holding Shift is a PC convention most players never trip.

**Correction:** The game names X first, not Shift, and a prompt pauses the run rather than ending it.

Code: `public/js/engine/input.js:24`, `public/js/game/game.js:1999`, `public/js/game/hud.js:1316`, `test/hud.test.js:454`

### L6-09 · On the Frostfell's north-south lane most of the horde spawns about 200 px above and below the hero, in the Longsword's blind wedges.

*Severity 2 · balance · confirmed · effort S · also on branch*

The steady horde spawns 22 px past the view's edge, retrying when the point lands in rock. On a 640 x 360 view the top edge is 210 px from the hero, the bottom 194 px and each side 342 px. For a hero mid-lane, 76% of Sunscorch spawns come from the sides, but 95% of Frostfell spawns come from top and bottom. Off-centre that falls to about 65%, and about 62% while he walks. A swift foe on Normal (51.4 px/s) reaches him in 6.7 s from a side and 3.9 s from above. The open maps take 63% from top and bottom, so the gentle map is really the Sunscorch.

**Fix:** In Forest.spawnPoint, on a lane that runs along y, push a top or bottom point out along the lane to the side edges' distance (cam.W / 2 + margin). That is still inside tooFar (544 px). No new Math.random, but retry counts change, so every seeded Frostfell run replays differently. At 342 px the spawner's 'screen is thin' rule sees fewer foes. It makes map two easier for every hero.

**Correction:** Off-centre and while walking the Frostfell's share falls to about 62-65%, and the open maps already take 63% from the same short edges.

Code: `public/js/game/forest.js:620`, `public/js/game/biomes/frozen.js:192`, `public/js/game/weapons.js:395`, `test/topology.test.js:645`

### L6-10 · Eight kinds of landmark stand on the maps, and in play they are only scenery and collision posts.

*Severity 2 · owner-question · confirmed · effort M · also on branch · earlier: reviews/gameplay-review.md item 8 (17 October); 27 October review, 'Left out' (line 119)*

Stone circles, ruins, graveyards, gallows, a sword in a stone, woodcutters' camps, oases and a giant's bones are laid out and lit on the maps. Nothing in the game reads a landmark's kind. The oasis heals nothing and the sword stays in the stone. Only shrines and crypts reward walking somewhere: boxes spawn 190-260 px ahead of the hero wherever he goes, and the stall sets up ahead of him. So on every Survival night, on every map, the most hand-made places give nothing. This gap was already raised on 17 and 27 October.

**Fix:** His choice. If yes, build one kind first, on a list of its own. Do not use g.shrines: its entries get the shrine glow, typed arrows and gust exclusion. Choose a reward that needs no dice, because Spawner.spawnElite rolls Math.random inside update. Mind the density: the Abyss has about eight times the Darkwood's landmarks per area.

**Your rule:** Rule 5 (heals and power-ups come from breakables, the Protection shrine being the one exception) and rule 1 (power comes through the grind). The 17 October review itself warned that rewards from scenery change the crypt economy.

Code: `public/js/game/forest.js:316`, `public/js/game/darkwood.js:321`, `public/js/game/topology/places.js:67`, `public/js/game/topology/plates.js:89`

### L6-11 · On a Dungeon Run floor the horde walks through walls that stop the hero's arrows, bolts and Arcane Ray.

*Severity 2 · owner-question · confirmed · effort S · also on branch · earlier: 27 October B7; 7 November design review (line 199)*

The horde spawns 176-352 px off in a straight line and walks through rock at 0.8 pace. The hero's arrows, bolts and the Arcane Ray end at the wall, and his aim picks a foe in rock only when no foe stands in the open. Rooms are three tiles of rock apart and corridors are 48 px wide, so a foe can be shot only once it steps out. Fireballs burst on the wall face and still hit foes inside the rock. Enemy shots also break on walls, except the Lich's skulls and the Thorn Queen's thorns, and casters in rock do not fire. It affects projectile heroes in this one mode.

**Fix:** His choice. If yes, let the hero's shots pass walls on floors where world.throughWalls is true (projectiles.js:246). The aim's preference for foes in the open must then go too. The ray, roots and copper weapons keep their own wall tests, and fireballs would stop bursting on wall faces. Shots could also hit the sealed guardian and break boxes in other rooms. No dice.

**Your rule:** Rule 4 (27 October: monsters go through walls with a slight speed cut). The 27 October B7 answer kept the walls for shots, README:163 says the walls still stop him, and the same walls shelter him from the floor's shooters.

**Correction:** Fireball bursts do reach foes in the rock, and walls also stop enemy shots, so the walls are not one-sided.

Code: `public/js/game/projectiles.js:246`, `public/js/game/game.js:149`, `public/js/game/dungeon.js:1524`, `public/js/game/effects.js:207`

### L6-13 · The crowd's push on the hero is capped at 40 px/s on every tier, two thirds of a slow Normal hero's walk.

*Severity 2 · balance · confirmed · effort S · also on branch*

When foes stand in the hero, their push is capped at 40 px/s. Only quicksand scales the cap, never the run's pace. Heroes walk 59.5-71.4 px/s on Normal, 85-102 on Veteran and 106-128 on Elite. So the cap is 67%, 47% and 38% of the slowest hero's walk. A Normal Sorcerer pushing into a crowd nets 19.5 px/s, an Elite one 66. The cap binds only while several foes keep walking into him, so on Normal it shows in a ring or the last stand. Rule 3 still holds on every tier.

**Fix:** Scale the cap by the run's pace in Game.separate: most = 40 x g.move / GAME_SPEED (about 22 on Normal, 32 on Veteran, 40 on Elite). One term, no dice, Elite unchanged. test/box-toss.test.js:69-82 and test/terrain-mechanics.test.js:197-212 stay true. Seeded Normal and Veteran runs with foes on the hero will replay differently.

Code: `public/js/game/crowd.js:18`, `public/js/game/game.js:3137`, `public/js/data/difficulty.js:118`, `public/js/game/player.js:468`

### L6-14 · The Druid's Grove Warden has almost no tree to stand by on the Sunscorch, the Frostfell and the Abyss.

*Severity 2 · balance · partly · effort S · also on branch · earlier: 7 November design review (line 131); 27 October 'Left out' (line 119)*

Grove Warden gives the Druid +25% damage within 48 px of a tree, never in crypts. The lanes are nearly bare. No tree grows within 55 px of a road, they thin out up to 165 px, and the lane maps and the Abyss keep only 0.6, 0.9 and 0.25 of the Darkwood's tree share. A hand estimate gives the Abyss about 1.7 trees a view against the Darkwood's 9.1, and its pillars already count as trees. So on three of five maps he goes without a quarter of his damage most of the time. The Bloomvale was tuned for him: about a sixth of its ground is in reach.

**Fix:** Give the three bare maps a grove reach of their own, about 72 px on the Sunscorch, the Frostfell and the Abyss, read where the 48 px is used (forest.js:578). No tree moves and no dice. The Bloomvale's tuning, pinned by test/quilt.test.js:254-262, stays. Check test/new-heroes.test.js:198-220, which uses the 48 px reach.

**Branch:** The branch raised the Druid's health to 176 and left the perk and the trees as they are.

**Correction:** The Bloomvale's trees were laid for this perk and leave about a sixth of its ground in reach, not 2.7 times the Darkwood's.

Code: `public/js/data/heroes.js:152`, `public/js/game/forest.js:578`, `public/js/game/darkwood.js:588`, `public/js/game/biomes/meadow.js:93`

### L6-X1 · On main the crypt's stairs up leave on one frame of walking up, and a boss's trophy, elixir and coins fade 1,400 px away.

*Severity 2 · bug · noted · effort S · fixed on branch · earlier: BW-1 / MO-3; BG-3*

On main, one frame of walking up the crypt's stairs takes the hero out. A boss's trophy, elixir and coins fade once the hero is 1,400 px away from them. No item in this section lists either for main. Both are fixed only on the unmerged polish branch (BW-1 / MO-3 and BG-3).

**Fix:** Merge the branch's held push for the crypt's stairs up and its BG-3 change that keeps a boss's drops from fading.

Code: `public/js/game/dungeon.js:1169`, `public/js/game/game.js:60`, `public/js/game/game.js:3186`

### L6-X2 · In Ranked, a lord left alive and far behind stops the whole lord rotation.

*Severity 2 · bug · noted · effort S · also on branch*

In Ranked the next lord comes only when no boss is alive, and a boss is never brought back toward the hero. So a lord left alive and behind stops the whole rotation for the rest of the run. Worth one look at the Ranked records.

**Fix:** Check the Ranked records for runs where the rotation stalled. If there are any, let the rotation move on once the living lord has been far off for a while, or bring Ranked lords back without dice as in L6-05's better fix.

**Branch:** polish spawner.js:391 still waits for no living boss.

Code: `public/js/game/spawner.js:345`, `public/js/game/game.js:3165`

### L6-X3 · A boss's summons rise round the hero at any distance and are never the ones recycled at the monster cap.

*Severity 2 · balance · noted · effort S · also on branch*

A boss's summons rise in a ring round the hero, however far away the boss is. A Bone King kit left 3,000 px behind still raises 7 to 10 foes at the hero every 9 to 12.5 s until dawn. Summons are never the foes recycled when the monster cap is reached.

**Fix:** Stop summoning beyond Forest.tooFar, or let far summons be recycled at the cap like other sent foes. Mind seeded runs: no Math.random may move into update.

**Branch:** Not re-checked on the branch beyond its identical boss skip in relocate (game.js:3760).

Code: `public/js/game/game.js:1358`, `public/js/game/bosses.js:210`, `public/js/game/game.js:3221`

### L6-X4 · Turning Options > WEATHER off removes the duststorm's blinding haze, so a display option removes one map's hazard.

*Severity 2 · bug · noted · effort S · also on branch*

Options > WEATHER, and the low-effects preset that turns it off, switch off the duststorm's haze, which cuts sight to a small circle on the Sunscorch. They do not switch off the Frostfell's gusts. So a display option removes one map's hazard and leaves the other.

**Fix:** Keep the storm's sight cut as a plain, still dim when WEATHER is off, so the option turns off only the moving effects. Or state in Options that WEATHER also removes the duststorm.

**Branch:** hazards/gusts.js is identical on the branch.

Code: `public/js/game/hazards/haze.js:35`, `public/js/ui/screens.js:1240`, `public/js/game/hazards/gusts.js:78`

### L6-12 · The Abyss's lava and void nights play the same: both are one wall the hero cannot enter, and lava burns nobody.

*Severity 1 · design · confirmed · effort S · also on branch*

The run's seed picks lava or void for the Abyss. Both are the same surface. The hero cannot enter it, walking foes cross at 0.8 pace, flying foes at full pace, and it hurts nobody. The differences are only looks: the paint, animated lava tiles, ash specks over the void, and light, since lava lights the night around it. The only burning ground on the map is the Pit Lord's fault. Every Abyss night plays the same either way, at no cost to anyone.

**Fix:** Words only, if anything: name the night's variant in the second line of the opening banner (game.js:439). A lava that burns walking foes would be a new rule. It would kill the horde for free, set off Combust and Scald, and make lava nights easier than void nights.

**Your rule:** The two looks are his request of 28 October (biomes/hell.js:200-203). Because they play the same, neither night is the easy one on the hardest map.

Code: `public/js/game/topology/plates.js:142`, `public/js/game/topology/terrain.js:15`, `public/js/game/enemies.js:472`, `public/js/game/biomes/hell.js:200`

**Same mechanism:** L6-01 and L6-02: a cave near the Sunscorch's start (desert.js:223) would bring the start-crypt experience jackpot (spawner.js:531) to the first map, so the two should be decided together. · L6-05, L6-X2 and L6-X3 share one mechanism: Game.relocate never brings a boss back (game.js:3165). · L6-07 and L6-X1 share the crypt exits that take the hero at a touch (dungeon.js:1169-1175).

## Meta, economy and modes · 6/10

On main the meta layer's rules are sound: purchases, unlocks and gear moves are checked, a finished run's save survives a reload, and a failed write is told in words. What it lacks is reach and legibility. A web save cannot be backed up, the demo keeps its own save without saying so, and the hero line, the map ladder and the Dungeon and Ranked gates each hang on one long run or one named hero. How long those gates hold for a human is not measured, because the bot run counts behind them are ones the polish report itself disowns. Gear, oaths, the Daily Night and Records tell less than they should: crypt timing is never shown, heat can cost a fresh hero nothing, the Daily keeps one line, and the Records tables print 6-8 pixel rows at 1080p. The polish branch makes recruits stronger, makes the gear transfer free, pays unlock bounties and a first-runs strongbox, and puts the Daily on the title. Every save, gate, gear and Records item here is still present on it.

**Keep:**

- Run-end saving is robust and honest: the report goes to an outbox before any request, receipts are idempotent, boot resumes an unsaved run, and a failed save is said in words (public/js/engine/storage.js:394-396; public/js/ui/gamescreen.js:2225-2228).
- One rule file for server and browser sanitises every input, so stale tabs, double sales and replayed runs are refused by revision and exact-item checks (public/js/shared/profile.js:1023-1040, 1073-1104).
- Milestones are told the moment a run reaches them ('yours when this run ends'), and the results' NEXT bar shows the real distance to the next hero (public/js/game/game.js:2700-2715; public/js/ui/gamescreen.js:1728-1735).
- The merchant's stall gives in-run gold a real choice, grow now or bank for the Armory (public/js/game/stall.js:8-16).
- Refund All pays every Armory rank back in full at any time, so experiments are never punished (public/js/shared/profile.js:790-798).
- The second circle of 11 weapons stays hidden until the first won night, and an evolution's relic stays unknown until made once, so a first win is a real reveal (public/js/shared/progress.js:94-104).

### L7-01 · A web save cannot be backed up or moved: the whole profile lives in one browser's storage.

*Severity 3 · design · confirmed · effort M · also on branch*

On the Pages site, the itch copy and the demo, the whole profile (gold, Armory ranks, heroes, worn gear, stash) is one string in this browser's localStorage, fs_lprofile. Nothing exports or imports it. If the string is gone, the game opens as a new player with no message. The Armory alone is 66,530 gold over 98 ranks. Players lose it all when they clear site data, change browser or device, or play in a frame that drops storage. That is a minority at any time. The desktop build already keeps saves.json with a backup.

**Fix:** Local mode only. OPTIONS gets SAVE TO FILE (the fs_lprofile string as a text download) and LOAD FROM FILE (a hidden file input, then decodeState and sanitizeProfile, behind a confirm that names gold, heroes and runs). An import must also clear the run outbox and the seen list. Leave out clipboard codes and storage.persist(). Show the existing 'could not save' line on the title while store.kept is false.

**Branch:** Same saveLocal and reset on the branch, no export, and no demo keys (it forked before the demo).

**Correction:** The results line is not the first word of a failed write: an Armory purchase, a refund, a Codex switch or a gear transfer tells it earlier.

Code: `public/js/engine/storage.js:319-326`, `public/js/engine/storage.js:347-354`, `public/js/ui/screens.js:1127`, `public/js/ui/gamescreen.js:2289`

### L7-02 · A second map opens only after a won night, and how many runs that takes a human is not measured.

*Severity 3 · owner-question · partly · effort S · also on branch*

A new save plays only the Sunscorch until it wins a night there: 15:00 on the clock and the last boss dead. The maps open in order: Sunscorch, Frostfell, Bloomvale, Darkwood, Abyss. The title's NEXT line never names a map. The padlocked tab and the hero screen's JOURNEY dialog do tell the rule, and the Daily Night lets any save play any of the five maps. The only run counts come from crypt-less bot campaigns that the polish report itself disowns. A terrain-aware bot won 3 of 10 Normal nights with no Armory.

**Fix:** His choice. If the gate stays, say it where the player plans: the NEXT line or the results read 'Win a night to open the Frostfell', wording only. Measure a human or crypt-using campaign before moving the gate. A 9:00 clause in mapsEarned breaks test/profile.test.js:445-447, opens the Frostfell silently on old saves at load, and on the branch pays the 300 gold map bounty for a fall.

**Your rule:** README:116 and README:181, a night won opens the next map (pinned by test/profile.test.js:445-447): a new land is the natural prize for a first win, and opening it at 9:00 hands that prize to a fall.

**Branch:** The branch pays a first win and 300 gold when a map opens, but the gate is still a won night.

**Correction:** 'Forty-odd runs' and 'four hours' come from cliff-blind, crypt-less bots, and the padlocked tab is not the only place that tells the rule.

Code: `public/js/shared/profile.js:383-388`, `public/js/shared/profile.js:680-695`, `public/js/shared/progress.js:139-140`, `public/js/ui/hero-selection.js:545`

### L7-03 · Each new hero needs one long run with the hero before him, and nothing adds up across the 21 rungs and 130 minutes.

*Severity 3 · owner-question · partly · effort S · partly on branch · earlier: G11, FH-13, ME-5, ME-10*

22 heroes stand in one line. Each is recruited when one run with the hero before reaches a set time, and the bar shows that hero's best run. The rungs add up to 130 minutes: eight of 5:00, then 4 to 10 minutes each for the recruits. A 4:50 fall moves the bar only when it is a new best. Short runs never add up. Each recruit starts with empty gear slots, and gear moves piece by piece, three to a page. On main the recruits fell at 0:19-2:04 on Veteran with half the Armory. The fixes are only on the branch.

**Fix:** His choice. The smallest steps are already built on the branch: the Ranger at 3:00 (ddb1803, one number) and the recruit balance commits (e875cc2, 7464b0f), which make the later rungs reachable without changing the rule. A cumulative clock is not small: a new per-hero list in the save, cookie room, and tests in test/profile.test.js:296-347, results, hero-selection, campaign and itch.

**Your rule:** G11 (21 November, held: ask) and FH-13 / ME-5 under 'For the owner to decide': a deed in one run is the game's whole unlock language, and a cumulative clock would let ten one-minute falls recruit a hero.

**Branch:** The single-run rule is unchanged, but recruits are rebalanced and the gear transfer is free (still locked until a Dungeon clear).

**Correction:** The ultimate is shut only until one 2:00 run with the hero, not for every rung run, and the Ranger's 'run 11-29' comes from disowned bot campaigns.

Code: `public/js/shared/profile.js:61-70`, `public/js/shared/profile.js:1136-1137`, `public/js/expansion/roster.js:17-43`, `public/js/ui/hero-selection.js:402-418`

### L7-04 · On main about half of first falls cannot buy the cheapest Armory rank, and the branch's cure sat in the deleted prologue.

*Severity 3 · pacing · confirmed · effort S · partly on branch · earlier: FH-3, FH-8, ME-1, FH-4*

BEGIN ADVENTURE starts the Knight's first night at once, on Normal in the Sunscorch, with 0 gold. A fall pays the gold found x 0.75 plus 0.375 gold a second, so 31 s is 12 gold of wage. The cheapest rank, Magnetism I, costs 50, and Might costs 75. No champion chest can come before 2:20. In bot runs, run 1 banked 17-79 gold and 3 of 6 campaigns could buy nothing. It mends itself by the second or third run. The branch's 80 gold of caravan pay lived in the prologue files that cffec97 deleted.

**Fix:** First merge the branch's unlock bounties (ME-1) and first-runs strongbox (FH-4). Neither needs the prologue. If a purse is still wanted, pay it only on a fall at runs === 0, as its own results stamp with a receipt field. Any purse breaks exact-gold tests: test/first-run.test.js:63-66, test/server.test.js:163-170 and 267-273, test/profile.test.js:130.

**Branch:** The caravan pay is orphaned by cffec97, but the strongbox (branch ui/gamescreen.js:49-108) and unlock bounties (branch shared/progress.js:39) would still merge.

Code: `public/js/ui/screens.js:273-280`, `public/js/shared/profile.js:879-890`, `public/js/shared/profile.js:207`, `public/js/game/spawner.js:83`

### L7-05 · The demo sells the whole Armory and gear chase, keeps it in a separate save, and never tells the player.

*Severity 3 · owner-question · confirmed · effort S · main only*

The demo limits heroes to three, maps to the Sunscorch and modes to Survival. Everything else is open: all 98 Armory ranks (66,530 gold), Elite, Nightmare, the Oaths, crypts and gear. Its save keys are its own and the full game never reads them, so a player who moves up starts from nothing. Neither ABOUT THE DEMO nor the title says so. Two goals point at the Dungeon, which the demo cannot enter: Grave Hollow's 'Win a Dungeon Run' and the Quartermaster transfer lock. No demo build is published yet, so nobody meets it today.

**Fix:** Now: one line in DEMO_DETAILS ('Demo progress stays in the demo') and 'Available in the full game' on the Grave Hollow and Quartermaster lines, with the words from ladder.js:50. Carry-over and any Armory cap are one call for him before a demo ships. A rank cap needs buyUpgrade, the Armory rows and the results' cheapest-rank line. Carry-over depends on L7-01, and test/itch.test.js:115-188 pins the isolation.

**Your rule:** Commit 2521565 (25 November 2026, 'isolated saves and progression'): a separate save keeps the demo from pre-farming or damaging the full game's profile, and an open Armory makes the demo's loop last.

**Branch:** The branch forked before the demo.

**Correction:** Hero marks are not gone in the demo: the stars still show on the hero panel and trial cards. Only the RECORDS tables, the Daily and the history are missing.

Code: `public/js/shared/demo.js:5-13`, `public/js/shared/demo.js:25-30`, `public/js/shared/profile.js:727-731`, `public/js/ui/hero-selection.js:386-388`

### L7-08 · Worn gear can add up to 20 armor against the Armory's 6, and every balance table was measured with none worn.

*Severity 3 · balance · confirmed · effort M · also on branch · earlier: MO-7, PD-5*

Five slots carry base armor, even unidentified: 1 on a Common or Enchanted piece, 2 on a Legendary. Helm, body armor, boots and shield can roll more as an affix, and Titan adds 2. So gear can give 20 points against the Armory's 6. Five Commons equal 3,625 gold of Armory Armor: a blow keeps 59%. With the Armory's 6 added it keeps 31%. A full legendary set plus the Armory keeps 6.5%. The bots wear no gear and keep crypts shut. Five pieces take about 18 drops, or 6-12 crypts.

**Fix:** No code change yet. Give the bot harness gear presets (five Commons, eight Enchanted, eight Legendaries) and read the hero tables again before choosing any bound. Do not touch item bases: saved items are checked against them and would be dropped (items.js:295-301). A cap of 6 would make legendary armor affixes and Titan's armor dead text.

**Your rule:** His armor rule (16 October: 10% a point, 95% at most) already bounds gear, and a full legendary set is the end of a long chase that should feel armoured.

**Correction:** +5 armor needs a piece in each of five slots, about 18 drops, so a hero does not reach it in the first hour.

Code: `public/js/shared/items.js:86-95`, `public/js/game/player.js:76-79`, `public/js/game/player.js:235`, `tools/headless.mjs:55`

### L7-10 · The Dungeon opens only on a Necromancer win, and Ranked only after five Dungeon clears in a fixed hero order.

*Severity 3 · owner-question · confirmed · effort S · also on branch*

The Dungeon opens only when the Necromancer, fifth in the line, has won a night. Ranked opens only when the Knight, Ranger, Sorcerer, Shadow and Necromancer have cleared the Dungeon in that order, each clear at least four minutes. The other 18 heroes' wins and clears open no mode. Every player on the way to the Dungeon or Ranked meets this. On main the Necromancer is a 65-health summoner who never won on Veteran or Elite in the bot tables (HB-9). His buff is only on the branch.

**Fix:** His choice. The smallest step: let a won night by any of the first five open the Dungeon (one line in modeUnlocked), and keep the Dungeon order and Ranked's gate. The words in nextGoal, goalText, lockReason, Records, JOURNEY and README follow. Tests: test/profile.test.js:290-347, test/menu-review.test.js:89, trial-maps, server. Old saves would find the Dungeon open at load with no announcement.

**Your rule:** README's unlock ladder, items 3-5, pinned by tests and kept on purpose when heroes were added (profile.js:16-17, 20 October 2026): a named hero's deed gives the first five a story and makes sure a player has used a summoner before the crowd-heavy modes.

**Branch:** The gates are unchanged, but the Necromancer is stronger there (7464b0f).

**Correction:** 'Dungeon 0 of 4' for the Necromancer comes from a bot that never heads for the stairs. HB-9 is the better evidence.

Code: `public/js/shared/profile.js:652-666`, `public/js/shared/profile.js:193`, `public/js/ui/ladder.js:31-38`, `test/profile.test.js:296-347`

### L7-06 · A fall is banked only after the 3.5 s death scene and a win only at FINISH, so a tab closed earlier loses it.

*Severity 2 · owner-question · confirmed · effort M · also on branch · earlier: 7 November game-design review (line 219)*

The run report is sent only when the results open. After the killing blow the death scene plays 3.55 s of real frames (2.8 s for older falls, longer for Ea-nasir), and frames stop in a hidden tab. After a win come 5 s of dawn, then the LEVEL COMPLETE panel waits for FINISH. No pagehide or beforeunload handler exists. A tab closed or dropped in that window loses the run's gold and unlocks. After a win that can be the night that opens the second map. It is rare and mostly happens on phones.

**Fix:** His choice. Write the outbox only when the page is hidden (visibilitychange to hidden, or pagehide) while the state is 'dying', 'dawn' or 'cleared'. It needs GameScreen's runId, runFrom, gearRev and gearStart. A run resumed at boot skips recordDaily, saveHistory and FIRST FIND marks, so a Daily's first try could be played again. test/level-completion.test.js:86-106 pins the deliberate FINISH.

**Your rule:** Rule 8, progress written when the hero falls, the player quits, or wins and returns to the menu: banking at the killing blow fits it, banking at dawn does not quite, and the win panel already says that FINISH banks the rewards.

Code: `public/js/ui/gamescreen.js:1915`, `public/js/ui/gamescreen.js:195-218`, `public/js/game/game.js:2926-2932`, `public/js/engine/storage.js:394-396`

### L7-07 · Oath heat pays on a fall too, and Iron, Silence, Kings and the Dark can cost a fresh hero nothing.

*Severity 2 · owner-question · partly · effort S · also on branch · earlier: ME-9*

Heat multiplies found gold, wage and bonus by 1 + 0.1 a point, win or fall, and OATHS is open on any Survival night. Take an armor-less hero (eight of the nine originals) on runs that end before the 4:30 boss. Iron (2), Silence (2, the ultimate is locked until a 2:00 run), Kings (2) and the Dark (1) cost him nothing: 7 points, x1.7 gold. Once his ultimate is open, 5 points stay free. Best heat is kept only on a won night, so that ladder is not inflated. Only players who open OATHS and read it meet this.

**Fix:** His choice. Leave the gold as it is. Make an oath that gives up nothing unswearable for that hero: Iron when hero, Armory and worn gear give 0 armor, Silence while his ultimate is locked. The picker needs the hero's start armor and openFor().ult. The game's flag builder needs the same check, or an oath remembered in the settings is sworn anyway.

**Your rule:** README:161 (heat raises found gold, wage and victory bonus alike) and his 25 November call that Famine doubles the gold (uncommitted, polish worktree): oaths are meant to pay, and paying only on a win would make each oath pure risk for players who lose most nights.

**Branch:** In the branch's worktree Famine alone doubles the gold, so a fall under oaths pays more there.

**Correction:** The best-heat ladder does not start points up for free: best heat is kept only for a night won, where Kings and Silence do cost.

Code: `public/js/shared/profile.js:879-889`, `public/js/data/oaths.js:32`, `public/js/game/player.js:235`, `public/js/game/game.js:410`

### L7-09 · Crypt gear is about ten times likelier to be legendary late in the night, and no screen in the game says so.

*Severity 2 · clarity · partly · effort S · also on branch*

A piece's legendary odds are 1.0% at 0:00, 4.7% at 5:00, 8.1% at 10:00 and 10.5% at 14:00. A crypt holds 2, 3 or 4 lords by the minute it is entered, and each drops gear three times in four. That makes 0.015 legendaries a crypt at dusk against 0.315 at 14:00. A lord's health does not grow with the night. The door prompt shows only the lord count, and the hint says only 'lords guard their gear'. Every crypt user meets this. Early crypts still pay levels and +1 armor pieces.

**Fix:** Door prompt only. doorInfo reads rarityOdds(minute, depth), and the prompt says 'Two lords below · plain gear', then 'fine gear', then 'royal gear'. Show no grade on an Ea-nasir crypt. Do not use 'hoard', which the branch's hoard keeper already uses. Leave the entry banner alone, because test/crypts.test.js:80 pins its words. Rule 17 holds: the odds are only told.

**Correction:** The crypt 78 px from the start is the Darkwood's. A new save's Sunscorch has its nearest crypts about 4,500 px away, and the hint fires only when a door first comes on screen.

Code: `public/js/shared/items.js:170-187`, `public/js/game/game.js:1976-1981`, `public/js/game/hud.js:1362`, `public/js/game/hints.js:37`

### L7-11 · The identification price never comes down: from the 13th reading, a blue costs more to read than to sell.

*Severity 2 · owner-question · partly · effort S · also on branch · earlier: DF-10, ME-14*

Each identification costs 10 gold x (identifications ever made + 1), for the whole save. The first 12 cost 780 gold in all, 60 cost 18,300 and 100 cost 50,500. The 13th costs 130 against a blue's sale price of 120, and the 76th costs 760 against a legendary's 750. Around the 50th, reading a late crypt's 2.6 pieces costs about 1,350 gold, more than that crypt pays. A full-Armory night earns about 6,963 gold, so the 100th reading is about 15% of a night. Players deep in the gear chase feel it in the middle game.

**Fix:** His choice: DF-10's cap, one Math.min in identificationCost at 120 or 150 gold. The first dozen prices and their tests stay as they are. Do not reset the count each night: twelve unread pieces read one a run at 10 gold would kill the sink, and it breaks test/identification.test.js (lines 26, 35, 58, 67, 150).

**Your rule:** README:198, the ramp 'across the whole save', pinned by test/identification.test.js: after the Armory gold has almost nothing else to buy, and a rising price keeps late gold meaningful.

**Correction:** Reading a late crypt's finds can cost more than that crypt pays, not more than a whole night pays.

Code: `public/js/shared/profile.js:49-50`, `public/js/shared/profile.js:1012-1020`, `public/js/shared/items.js:40-42`, `public/js/shared/items.js:170-187`

### L7-12 · Records' HEROES and RANKED tabs squeeze 23 heroes into 6-8 pixel rows at 1080p, and each stripe wipes half the name above.

*Severity 2 · bug · confirmed · effort S · also on branch*

At 1080p full screen, at 4K and in a 540-pixel itch frame the UI is 270 pixels high. At 1440p it is 288. HEROES spaces its rows at min(18, floor((H - 112) / 24)) and RANKED at min(22, floor((H - 86) / 23)). That gives 6-7 and 8 pixels a row under a 9-pixel glyph. Each even row paints its stripe from 2 px above itself after the row before was drawn. At 6 px each odd row keeps only its top four pixel rows. Rows reach 10 px only from H = 352.

**Fix:** Two columns of twelve, with the step never under LINE_H (10): 12 px a row on HEROES and 15 px on RANKED at 270. Draw every stripe before any text. HEROES needs narrower star cells to fit. Do not list only recruited heroes, because test/menu-review.test.js:98-104 expects every HERO_ORDER row at 480 x 270.

**Branch:** Same two formulas with 22 heroes: 6 and 8 pixels at 270.

**Correction:** A 4K screen is 270 pixels high, not 309, because MAX_PIXELS halves it.

Code: `public/js/ui/screens.js:1064-1073`, `public/js/ui/screens.js:1139-1148`, `public/js/engine/view.js:80-83`, `public/js/engine/font.js:11`

### L7-13 · The Daily Night keeps only its last line: yesterday is overwritten, the streak counts nothing, and a quit reads 'fell at'.

*Severity 2 · design · confirmed · effort S · partly on branch · earlier: G5, ME-7, MO-9, MX-5*

On main the Daily sits under RECORDS' fourth tab and stores one result, so each day replaces the last. The days-in-a-row count is only printed. The hero is the last one chosen, which is the Knight after every page load. Only the world is seeded. The line's bosses include crypt lords, and a quit is written 'fell at'. The map is drawn from all five, opened or not, and the tab does not say so. Such a night pays but opens no map. Only players who come back daily meet this, and they lose nothing.

**Fix:** First the two one-liners: 'left at' for a quit (keyed on neither died nor victory), and 'a first look at the Abyss' when today's map is not open. test/daily.test.js:35-46 pins the line '... fell at 6:40 · 1 boss · 900 kills' for a death. Keeping seven lines beside settings.daily is a new feature, about 1 KB. A night-boss count needs its own field, taken from stats.bossLog.

**Branch:** The branch puts DAILY NIGHT on the title after a won night and adds a hero stepper. The line and its storage are unchanged.

Code: `public/js/data/daily.js:27-34`, `public/js/data/daily.js:43`, `public/js/data/daily.js:52-59`, `public/js/ui/screens.js:1105-1130`

### L7-14 · The ladder's words drift from its rules: 'Survive' means win, 'a Normal kill as eight' is about double, lords count as bosses.

*Severity 2 · clarity · confirmed · effort S · also on branch*

(a) Goal and lock lines say 'Survive 15 minutes with...' and 'Survive the night in...', but a win also needs the last boss dead. (b) The Codex says 'a Normal kill as eight', but the code credits 2.59 at 0:00, falling to 1.38 at 15:00. On Normal, kill milestones are three to six times further off than promised. (c) 'Slay 2 bosses in one run' counts crypt lords. (d) A hero's best heat shows only in OATHS and on the results. (e) 'Every trial is open' shows while maps may still be shut. Only (b) misleads by a real factor.

**Fix:** Do (b) now: one string in menu-copy.js:58, 'a Normal kill counts about double', with the same words in README:322 and the progress.js:151-152 comment. Say 'crypt lords count' in the Codex detail panel, not in needText (its tiles are 112-152 px wide). (a) breaks test/trial-maps.test.js:119 and 265-266. (e) breaks test/profile.test.js:343. (d) waits on L7-12.

Code: `public/js/ui/ladder.js:25-34`, `public/js/ui/menu-copy.js:58`, `public/js/shared/population.js:34-42`, `public/js/shared/progress.js:156`

### L7-15 · ERASE ALL PROGRESS keeps the old tier, Nightmare box, oaths, hints, Daily line and run history, and the last hero in memory.

*Severity 2 · bug · confirmed · effort S · also on branch · earlier: Polish report, Known issues (line 218)*

reset() clears only the seen list, the run outbox and the profile. The settings keep the difficulty, the Nightmare box, the oaths, the hints already shown, the Daily result and streak, and firstRunStarted. fs_history stays too, though the dialog promises to delete 'records'. So the fresh save shows START RUN, not BEGIN ADVENTURE, and opens on the old tier and oaths, possibly Elite Nightmare. app.choice still names the last hero. RECORDS > DAILY > PLAY then starts a night with a hero the new save does not own. The run is refused at its end and pays nothing.

**Fix:** In the Options handler, and after startFresh on the title: await the reset, then drop diff, nightmare, oaths, map, daily, firstRunStarted and prologueDone from the settings. Put app.choice back to its boot value and remove the history key. Keeping the hints is defensible. Only test/debug.test.js:79 calls reset, so no test pins the leftovers.

**Branch:** The branch's own fs_fusions key survives the reset too.

**Correction:** The first account missed the hero choice kept in memory, and the cleanup cannot all go in reset(): the settings and app.choice belong to main.js and the history key to history.js.

Code: `public/js/engine/storage.js:631-644`, `public/js/main.js:76-85`, `public/js/shared/history.js:29-44`, `public/js/ui/screens.js:1112-1117`

### L7-X1 · The Daily's COPY button says COPIED even when the copy failed.

*Severity 1 · bug · noted · effort S · also on branch*

In RECORDS > DAILY the COPY button calls navigator.clipboard.writeText inside a try/catch. writeText returns a promise, so the catch never sees a refusal, as in a cross-origin frame such as itch's. Where navigator.clipboard is undefined (plain http) the optional call does nothing. In both cases the button still says COPIED, and the player pastes nothing.

**Fix:** Await writeText and show COPIED only when it resolves. On a refusal, or when navigator.clipboard is missing, show 'Copy failed' and leave the line on screen to copy by hand. No Math.random involved.

**Branch:** Same call on the branch (ui/screens.js:1291).

Code: `public/js/ui/screens.js:1127`

### L7-X2 · Under the Oath of Iron the Plate Armor relic gives nothing but is still dealt as a card.

*Severity 1 · bug · noted · effort S · also on branch*

Iron zeroes armor, so Plate Armor adds nothing, but upgradePool has no oath check and deals it anyway. A player can spend a level-up or chest pick on a dead card. It cannot just leave the pool, because it is the evolution partner of the Orbiting Blades, the Thorns, the Hook and the Footman's and Sentinel's signatures.

**Fix:** Under Iron, deal Plate Armor only when a held weapon needs it to evolve, or mark the card 'evolution only' in its text. Keep the draw count unchanged so seeded tests keep their dice.

Code: `public/js/game/game.js:717-740`, `public/js/game/player.js:235`, `public/js/data/weapons.js:97`

**Same mechanism:** L7-03 and L7-10 are the same kind of gate: progress that waits on a fixed hero order. · L7-08 and L7-09 both rest on crypt gear that the bot harness never collects. · L7-05's save carry-over depends on L7-01's import or export. · L7-14(d), best heat in RECORDS, waits on L7-12's layout fix.

## Interface and controls · 5/10

On main the interface is solid for a keyboard, thinner for a pad and weakest on touch. The level-up input guard, the prompts that name the device in hand and the auto-pause when the window is left all hold up. Touch has the heaviest defects: a steering thumb kept down through any overlay steers nothing afterwards, and every crypt blow needs a fresh tap. In fullscreen the first Esc leaves fullscreen and does not pause, and the Records HEROES and RANKED tables overprint at the base 480x270 layout. The rest are small: no stats or boon text on the pause screen, '?' in twelve strings, no key repeat in menus, one-press SELL, no warning before a closed tab, and the demo without Records. The unmerged polish branch fixes the Armory's tap-to-buy and shortens the roster trip by opening on the last hero. Every other entry here is the same on the branch.

**Keep:**

- Level-up cards take nothing for 0.75 s and show a fill bar. A press in that time is dropped, Space never takes a card, and a Shift held from the crypt is not read as ALWAYS until released (public/js/ui/gamescreen.js:440-450, 511-518).
- Prompts name the device in hand (keys, Xbox or PlayStation symbols, touch) in the hints, the fury orb, the crypt label and the level-up foot (public/js/game/hints.js:25-38; public/js/engine/input.js:169-172).
- The run pauses itself when the window, tab or itch frame is left, and lets go of held keys and fingers (public/js/engine/input.js:196-210; public/js/ui/gamescreen.js:147-149).
- Destructive choices ask first: QUIT RUN needs two presses with a 0.5 s lock, the overflow sale and the refund open a dialog, and RESET PROGRESS sits apart from the list (public/js/ui/gamescreen.js:1670-1685; public/js/ui/reward-reels.js:111-119).
- Level-up cards show the change for this hero ('Damage 46 to 48'), the evolution partner's state and a synergy or reaction line (public/js/ui/gamescreen.js:235-248, 312-357).
- The comfort switches FLASHES SOFT, SCREEN SHAKE, DAMAGE NUMBERS, WEATHER and LOW EFFECTS can all be reached from the pause (public/js/ui/screens.js:1235-1261).

### L8-01 · On touch, a steering thumb kept down through a level-up, chest, merchant or pause steers nothing until it is lifted.

*Severity 3 · bug · confirmed · effort S · also on branch*

When any overlay opens (level-up, chest, trophy, merchant, altar, pause), the game lets go of every finger, so lifting the steering thumb cannot click a card. When the overlay closes, nothing takes that thumb back. The hero stands still and the stick ring vanishes. The next finger that lands becomes the stick, so a tap meant as a crypt strike steers instead. Play resumes with only the normal 0.22 s hit grace. Touch players with a two-thumb grip meet this at every overlay, dozens of times a run.

**Fix:** In input.js, make releaseTouches() remember the steering finger's id. While joystickEnabled is true and no stick is active, that id's next touchmove re-creates the stick at its current point. Forget the id on its touchend. Do not adopt just any moving finger: a thumb sliding off the pause, map or fury button would walk the hero. test/touch.test.js:171-191 pins the release and stays green.

**Correction:** It was first rated 4. It is a 3, because one-finger players never meet it and the adopt-any-finger fix would let a thumb walk the hero off the touch buttons.

Code: `public/js/engine/input.js:65-69`, `public/js/engine/input.js:249-276`, `public/js/ui/gamescreen.js:136-144`, `public/js/ui/gamescreen.js:187-191`

### L8-02 · In fullscreen the browser keeps Esc: the first press leaves fullscreen and the run goes on unpaused.

*Severity 3 · ux · confirmed · effort S · also on branch*

Esc is the game's pause key and back key, and every menu foot says 'ESC back'. In fullscreen, Chromium and Firefox use Esc to leave fullscreen and do not pass the key to the page. The game has no fullscreenchange listener, and leaving fullscreen fires no blur, so the quiet pause never runs. A player who presses Esc in a boss fight gets a smaller window and a fight still going. P, pad Start and Backspace still work. Desktop keyboard players in fullscreen, the usual way to play in the itch frame, meet this on every Esc. The browser part was not run here.

**Fix:** In main.js, add a fullscreenchange listener that sets input.away = true when document.fullscreenElement becomes null. The itch frame's own button sends the game no event, so also add a shrink check to onResize (view.js:55-56): a large loss of area on a non-touch device sets input.away. Print 'P pause' on the PAUSED panel. Leave out navigator.keyboard.lock: it is Chromium-only, not for frames, and asks permission.

**Correction:** The PAUSED panel prints no key line, so the 'pause hint' the first fix wanted to extend does not exist. keyboard.lock would not help in the itch frame, and the listener alone misses the itch frame's button.

Code: `public/js/engine/input.js:19-20`, `public/js/main.js:69-73`, `public/js/engine/view.js:55-56`, `public/js/ui/gamescreen.js:147-149`

### L8-05 · On touch, every crypt blow needs a fresh second-finger tap, while a held key or pad button keeps striking.

*Severity 3 · ux · confirmed · effort S · also on branch*

In a crypt, a held X, Shift, LB or RB strikes each time the weapon is ready. On touch, a strike is a one-frame press made when a second finger lands. Holding that finger does nothing more, and the first finger down is always the stick. The game's own words say so: 'Tap a second finger' against 'Press or hold X or Shift'. A crypt lord has 4,320 health in the Darkwood and 3,672 on the Sunscorch. With the rank-1 Longsword's 42 every 0.9 s, that is about 103 or 88 taps per lord, and a crypt holds two to four lords. Touch players meet this in every crypt, the only source of gear.

**Fix:** In input.down(), for 'strike', return true while joystickEnabled is on and the tap list (input.js:45) is not empty. Its only caller is player.js:664, and caveStrike is false outside crypts. Change the words to 'Hold a second finger' at game.js:1999, hud.js:1316, screens.js:1276 and README.md:60. Rule 7 holds: the blow is still struck by hand.

**Branch:** The branch's lord factors (MO-2) shorten the fight for four heroes but not for the Knight.

**Correction:** A crypt holds two to four lords, not up to three, and 4,320 is the Darkwood figure. On the Sunscorch, where a new player starts, a lord has 3,672.

Code: `public/js/engine/input.js:71-77`, `public/js/engine/input.js:249-252`, `public/js/game/player.js:662-665`, `public/js/game/game.js:1999`

### L8-07 · The Records HEROES and RANKED tables were sized for nine heroes and overprint with 23 at the base 480x270 layout.

*Severity 3 · bug · confirmed · effort M · also on branch*

The row pitch shrinks as heroes are added: 6 px on HEROES and 8 px on RANKED at 270 high (7 and 8 px at 288). Capitals are 7 px tall with a 1 px outline. Each even row's stripe starts 2 px above its row, so at 6 px it wipes the bottom 3 pixel rows of the name above, and every name gets the next name's top row printed over it. On RANKED the bottom pixel row and the descenders go. H is 270 in the itch frame, at 1080p and at 4K fullscreen. With nine heroes the pitches were 15 and 20 px. Anyone who opens these tabs at that layout sees it.

**Fix:** Switch to two columns when W is about 440 or more and one column would give a pitch under 10 px. That gives 15 px on RANKED and 12 px on HEROES at 270. HEROES needs the panel wider than its 380 px cap. Keep one column on narrow upright screens. Do not scroll: test/menu-review.test.js:98-104 wants every RANKED row on screen.

**Correction:** A minimum 10 px pitch with scrolling would break test/menu-review.test.js:98-104. Two columns keep it.

Code: `public/js/ui/screens.js:1064-1075`, `public/js/ui/screens.js:1139-1150`, `public/js/engine/font.js:11-13`, `public/js/shared/profile.js:61-63`

### L8-03 · During a run, the hero's stats, what a boon or relic does, the difficulty tier and the oaths are shown nowhere.

*Severity 2 · clarity · confirmed · effort M · also on branch*

The pause shows TIME, LV, KILLS and GOLD, weapons as 'LV n/8', and powers as name and rank. DETAILS and GEAR RANKS list names with no text. Maximum health, armor, damage, cooldown, area, speed, luck and crit appear only on a level-up card that raises them. Worst is a boss trophy's boon: Glass Heart (+40% damage, -30% health) shows as 'Glass Heart · 1'. The opening banner names the map. The tier and the oaths are never shown, and the results never name the tier. Every player who pauses to check a build meets this.

**Fix:** Smallest step: give the DETAILS dialog each power's description line (boons, relics, blessings, shrines) and add 'Health cur/max · Armor n' to the pause's first line. loadoutItems() (loadout.js:31-44) must then carry the id. Keep unknown pairings as '?' (rule 16). A full stat page from p.derived() can follow. Six tests draw the pause: hud, levelup, autopick, expansion-gear, music-menu and touch.

**Correction:** The map is not hidden, since the opening banner names it (game.js:439). Only the tier and the oaths go unshown, and the results never name the tier either.

Code: `public/js/ui/gamescreen.js:1598`, `public/js/ui/gamescreen.js:1626-1635`, `public/js/game/loadout.js:31-44`, `public/js/data/boons.js:8-16`

### L8-04 · Codex on touch: reading a weapon's text needs a tap, and that tap also switches the weapon out of runs.

*Severity 2 · ux · partly · effort S · also on branch · earlier: ME-3*

A Codex tile is a switch, and a tap on it calls setHome at once. With a mouse, hovering selects a tile, so click-to-switch is the documented design. Touch has no hover, so the only way to bring a weapon's text into the panel is the tap that excludes it. The game does say so: the corner switch flips, the panel prints 'Excluded: never offered in runs' in red, and a second tap undoes it. It costs one weapon per free exclusion slot. The first slot opens at 10 counted kills (about 3.75 Normal kills), so right after the first run.

**Fix:** At screens.js:855, read ui.focused(fid) before ui.item(). When input.device === 'touch' and the tile was not in focus, the tap only focuses it. A tap on the focused tile toggles it. The branch made the same change for the Armory (ME-3). Mouse and keys stay as they are, and test/menu-review.test.js:21-30 and test/codex.test.js:146-189 stay green.

**Branch:** The branch fixed this pattern in the Armory only, and the Codex toggle is unchanged there.

**Correction:** The mouse's click-to-switch is the documented design. The feedback is a red line in the panel being read plus a flipped switch, and the slot opens after the first run, not in the second session.

Code: `public/js/ui/screens.js:855`, `public/js/ui/screens.js:932-937`, `public/js/ui/screens.js:798`, `public/js/ui/ui.js:62-67`

### L8-06 · A reload or a closed tab ends a run with no warning and keeps none of its gold or gear.

*Severity 2 · ux · confirmed · effort S · also on branch*

Nothing from a run is saved before its results screen, and there is no beforeunload or pagehide handler. QUIT RUN keeps the gold found. F5, Ctrl+R, Ctrl+W, a mouse back button or the window's close box keep nothing. Some slips are already blocked: Ctrl is bound to nothing, Backspace and the arrows are swallowed (which also stops Alt+arrow), and overscroll is off. A phone browser that drops a background tab does the same. It is rare, but the whole run is lost when it happens.

**Fix:** In the main.js boot code, add a beforeunload listener that calls preventDefault() and sets returnValue while a run is live, and also on a results screen whose save failed (SAVE AGAIN). Skip it when globalThis.forestDesktop is set, because in the Electron edition it would block the close button with no dialog. It saves nothing. iOS Safari ignores it. No test loads the main.js boot code.

**Your rule:** Quit ends the run (16 October): progress is saved only when a run ends. The warning saves nothing, so the rule stands. Making a closed or hidden page count as QUIT RUN would bend it, and cannot be done reliably because submitRun is asynchronous. The case against the warning: the browser's dialog is generic and also nags a player who closes on purpose.

Code: `public/js/ui/gamescreen.js:80-81`, `public/js/ui/gamescreen.js:1943-1972`, `public/js/engine/input.js:43`, `public/js/engine/storage.js:110-113`

### L8-08 · Keys cannot be rebound, the Controls dialog mixes all devices and misses inputs, and Enter on a volume row follows the mouse.

*Severity 2 · accessibility · partly · effort S · also on branch · earlier: 7 November game-design review (fixed bindings), 22 November report known issue ('1–5')*

The bindings are one fixed table, and Options has no row for them. Every action already has two or three keys on physical positions: WASD and arrows, Space/E/Q, X and both Shifts, Esc/P. Options > CONTROLS is one paragraph for keys, pad and touch together. It says '1–5' where the card keys go to 6. It leaves out pad Y, L3, LB/RB, Q/E for tabs, Shift+number, Page Up/Down and Backspace. Enter or pad A on a volume row steps the way the mouse pointer last pointed, and down if the mouse never crossed the canvas. Windows' Sticky Keys prompt only pauses the run.

**Fix:** Do the two small parts. Build the Controls text from the BIND table for the device in hand, with 1-6. Make confirm on a volume row step up (one line in stepper(), ui.js:267-270, which only the two volume rows reach). Rebinding would need a settings field, the PREVENT set and every hint string to follow the table. test/banish.test.js:279 and test/cave-strike.test.js:98-102 pin today's keys.

**Your rule:** Shift as a strike key is the owner's own choice (16 October, rule 7), and BONE KING and WEAPON SOUNDS were added on purpose and are tested (test/music-menu.test.js:195-201). Leave those three and rebinding to him: two full key sets already cover left-handed and one-handed play.

**Branch:** MX-10 on the branch fixed only the arrows' path through Options.

**Correction:** BONE KING and WEAPON SOUNDS are deliberate and tested, Shift is the owner's chosen strike key, the Sticky Keys prompt only pauses the run, and rebinding was already raised on 7 November.

Code: `public/js/engine/input.js:5-42`, `public/js/ui/screens.js:1276`, `public/js/ui/ui.js:258-271`

### L8-09 · Twelve hero-screen, card and menu strings print '?' where an en dash, minus sign or curly apostrophe should be.

*Severity 2 · clarity · confirmed · effort S · also on branch · earlier: 22 November report known issue ('1?5' line only)*

The body font has no en dash, minus sign or curly quotes, and a missing character prints as '?'. The hero screen shows the Arcanist, Praetorian and Sentinel perks as 'Quick Study: cooldowns ?8%', 'Heavy Plate: +1 armor, ?5% speed' and 'Tower Guard: +2 armor, ?6% movement speed'. The Arcanist and Wraith weapon texts read 'foe?s' and 'arc?s', three NEXT RUN STATS lines have it, and Controls says '1?5'. There are twelve strings in all. Anyone who looks at those heroes, plays the Arcanist or Wraith, or compares gear sees it.

**Fix:** Add six entries to NAME_SWAP in public/js/engine/font.js:47: U+2013 and U+2212 to '-', U+2018 and U+2019 to the straight apostrophe, U+201C and U+201D to the straight quote. glyph() reads NAME_SWAP only when the font lacks a character, and textWidth() uses glyph() too, so widths stay right. No test pins these strings.

**Branch:** Same font table on the branch, with ten of the twelve strings.

**Correction:** There are twelve such strings, not ten.

Code: `public/js/engine/font.js:45-53`, `public/js/expansion/roster.js:32`, `public/js/expansion/weapons/arcanist.js:7`, `public/js/ui/gear-preview.js:31`

### L8-10 · Held arrows, d-pad and stick never repeat in menus: 19 presses down the Armory, up to 21 in a full roster.

*Severity 2 · ux · partly · effort S · partly on branch*

A key counts only on its first keydown, a pad button only on its first press, and the stick only when its direction changes. Each press moves the focus one step. The Armory's 20 rows, met from the first day, take 19 presses from top to bottom. The hero roster lists only recruited heroes plus the next one, so it is short on a new save. Near a full save the last hero is 21 presses away, there are no page keys, and each session opens on the Knight. Keyboard and pad players meet this every session. The mouse wheel, a click or a drag avoid it.

**Fix:** First add Page Up/Down and Home/End to the hero roster (hero-selection.js:174-184) and the Armory (screens.js:710-714). Key repeat for a held direction can follow. It should be switched on per menu screen and stay off in a run's overlays. It must feed input.virtual, which pressed() reads first. Keep it off the volume steppers, or a held Left will run the volume down.

**Branch:** There is no repeat on the branch, but MX-4 opens each session on the hero last played, which removes most of the roster trip.

**Correction:** On most saves the roster does not have 23 rows: it lists the recruited heroes plus the next one.

Code: `public/js/engine/input.js:187-190`, `public/js/ui/ui.js:100-102`, `public/js/ui/hero-selection.js:130-131`, `public/js/ui/screens.js:710-714`

### L8-11 · No hint says boxes hold potions, and RESET PROGRESS keeps every hint already shown, so a fresh start gets no teaching.

*Severity 2 · clarity · confirmed · effort S · also on branch*

The nine hints cover moving, gems, weapons, fury, crypts, the first level-up and three reactions. None mentions boxes. Three boxes in four are empty and a potion is a third of the rest, so about one box in twelve holds one. Box loot also lands 26 px aside, and the magnet does not pull it. The hints already shown are kept in the settings, and ERASE ALL PROGRESS clears only the profile, the NEW marks and the outbox. Afterwards the title says START RUN, no hint returns, and the last difficulty, Nightmare box, oaths and map are still chosen. First-week players meet the box gap. The reset gap meets anyone who erases a save or shares a browser.

**Fix:** At screens.js:1198, beside app.store.reset(), clear settings.hints, hintsDone, firstRunStarted and prologueDone, then save the settings. store.reset() cannot do it, because main.js owns the settings object and would write the old hints back. Decide the box hint separately, and its words must not promise a potion. Nearby tests: test/opening, test/first-run.test.js:67-93, test/leftovers.test.js:55, test/debug.test.js:79.

**Correction:** The reset must be cleared where it is confirmed in OptionsScreen, not in store.reset(), and four settings fields need clearing, not two.

Code: `public/js/game/hints.js:57-64`, `public/js/game/game.js:181-199`, `public/js/engine/storage.js:630-644`, `public/js/ui/screens.js:1198`

### L8-12 · A gamepad that sleeps or drops out mid-run does not pause the game, so the hero stands while the horde hits.

*Severity 2 · ux · confirmed · effort S · also on branch*

Each frame the game reads the first connected pad. When the pad goes, its buttons and axes read empty, so the hero stands still. The quiet pause runs only on window blur or a hidden tab, and nothing handles a pad disconnecting. The player must reach Esc or P on the keyboard while the horde keeps hitting. With no saved runs, a lost run stays lost. It is rare: it needs a pad that sleeps, runs out of battery or loses its cable.

**Fix:** In input.update(), keep a 'had a pad last frame' field (pad.index at input.js:56 is declared but never written). When a pad was there last frame, is gone now and the device is 'pad', set this.away = true. The flag reaches GameScreen.frame in the same frame. A flaky Bluetooth link may trigger it. Headless tests have no getGamepads, so none change.

Code: `public/js/engine/input.js:125-152`, `public/js/engine/input.js:201-210`, `public/js/ui/gamescreen.js:147-149`

### L8-13 · SELL works on one press with no confirm, even for a Legendary, and one duplicate-legendary claim opens with focus on SELL.

*Severity 2 · ux · confirmed · effort S · also on branch*

After a crypt night, the claim screen shows EQUIP and SELL +N side by side, 15 px high and 6 px apart, and SELL happens at once. When an identified find's legendary power is already worn, the screen opens with the focus on SELL, behind a 0.2 s lock. At camp, INSPECT lists SELL among 16 px rows, but the focus opens on BACK. A Legendary sells for 750 gold and an Epic for 300. The overflow sale, the stored-item sale and QUIT RUN already ask twice. A slip needs a missed button or a stray Enter on that one screen.

**Fix:** For Epic and Legendary only, on both screens, make the first press of SELL arm it ('SURE? SELL +750') with a 0.5 s lock, as QUIT RUN does. Reset the arm in openClaim(), and open the duplicate case on STASH. Do not arm every unidentified find: every find above Common starts unidentified. Check the rarities in test/expansion-spoils.test.js:144, 195, 231 and test/gear-menu.test.js:76, 91, 95. The local loot branch is redesigning this flow.

**Correction:** Arming every unidentified find was too wide, because all finds above Common start unidentified. The SELL focus default needs an identified find whose power is already worn, and camp opens on BACK.

Code: `public/js/ui/reward-reels.js:325-332`, `public/js/ui/reward-reels.js:364-365`, `public/js/ui/hero-selection.js:444-461`, `public/js/shared/items.js:36-42`

### L8-14 · The demo replaces RECORDS with ABOUT THE DEMO, so demo players see no totals or run list, though a history is written.

*Severity 2 · owner-question · confirmed · effort S · main only · earlier: 22 November report merge notes (line 203)*

In a demo build (DEMO is false in the repository) the title's fourth button is ABOUT THE DEMO, and nothing else opens Records. Demo players still get NEW BEST on the results and 'Longest run with this hero' on the hero screen. They lose the totals and the list of recent runs. The demo still writes a run history under 'fs_demo_history' that no screen reads. Until cffec97 (27 November) the title held six buttons, so a sixth would fit. The demo build was read, not run.

**Fix:** The owner's choice. If he wants it: a demo Records with OVERVIEW, cut to the three demo heroes, and HISTORY only. DAILY must stay out, because its map skips demoChoice (gamescreen.js:51-58), and RANKED too. HEROES walks all 23 heroes and has L8-07's overprint. Leave the trial screen's two steps alone, since test/trial-maps.test.js pins them.

**Your rule:** The swap was built on purpose with the demo (2521565, 25 November: 'These are product limits'), and the two-step trial flow is the owner's, pinned by test/trial-maps.test.js. Case for leaving it: a demo is thin by design, and ABOUT THE DEMO with its FULL GAME labels advertises the full game.

**Branch:** The demo title and trial labels exist only on main.

**Correction:** The demo keeps NEW BEST and each hero's longest run, and opening the trial screen on CHALLENGE goes against the owner's two-step flow.

Code: `public/js/ui/screens.js:159`, `public/js/ui/screens.js:268-272`, `public/js/ui/gamescreen.js:1894`, `public/js/shared/history.js:29`

### L8-X1 · On main, a tap on an Armory row still buys the upgrade at once on touch, spending gold before the text is read.

*Severity 2 · ux · noted · effort S · fixed on branch · earlier: ME-3*

On a phone, a tap on an Armory row buys that upgrade at once, and the hint says 'Tap an upgrade to buy'. A touch player who taps to read an upgrade has already spent the gold. The select-then-BUY fix (ME-3) exists only on the unmerged polish branch. Unlike the Codex switch in L8-04, this spends gold.

**Fix:** Port the branch's ME-3 change: on touch, a tap on a row that is not in focus only focuses it, and BUY or a second tap buys. Update the hint at screens.js:696 to match.

**Branch:** Fixed on the branch at forest-survivor-polish/public/js/ui/screens.js:757-758.

Code: `public/js/ui/screens.js:665`, `public/js/ui/screens.js:696`

### L8-X2 · RESET PROGRESS leaves the run history and the Daily Night streak, so Records HISTORY still lists the erased save's runs.

*Severity 1 · bug · noted · effort S · also on branch*

The run history is stored directly in localStorage under 'fs_history', and store.reset() never clears it. After ERASE ALL PROGRESS, Records > HISTORY still shows the old save's runs. settings.daily, the Daily Night streak, also survives the reset.

**Fix:** Clear 'fs_history' and settings.daily where the reset is confirmed (screens.js:1198), together with the hint fields from L8-11, then save the settings.

Code: `public/js/shared/history.js:29-40`, `public/js/engine/storage.js:630-644`, `public/js/ui/screens.js:1198`

### L8-X3 · In the desktop edition the run history never reaches the save file, because it bypasses the save store.

*Severity 1 · bug · noted · effort S · main only*

The run history is written to localStorage directly, not through saveBox. The desktop edition's save file allows no history key, so its saves never hold the run history.

**Fix:** Route the history through saveBox and allow a history key in desktop/save-store.cjs:8-11.

Code: `public/js/shared/history.js:32`, `public/js/shared/history.js:40`, `desktop/save-store.cjs:8-11`

**Same mechanism:** L8-08 and L8-09 both file the '1?5' line of Options > CONTROLS (public/js/ui/screens.js:1276). L8-09's font fix settles the glyph, and the 'five cards, not six' part belongs to L8-08. · L8-04 and L8-X1 are one pattern: on touch there is no hover, so the tap that selects a tile or row also commits it (Codex switch, Armory buy). · L8-11 and L8-X2 are one gap: RESET PROGRESS clears only the profile, so settings fields and the run history survive. Both are fixed at the reset confirm, screens.js:1198. · L8-02 and L8-12 share one fix route: both set input.away so the existing quiet pause catches an event it misses today.

## Rules engine · 6/10

The run's state machine on main is sound. The hero cannot be hurt outside play, a fall beats a win in the same frame, pooled monsters are checked by id, and a results screen that reloads pays once. What is wrong sits at the edges. In Ranked one living lord stops every later lord. A Dungeon win under 4:00 would be saved as a loss. Every dawn after the first full night rings a false time record. Chest gold ignores Greed, and a run open in a second tab can fail to save. Three items are owner questions, not defects: overtime with no horde, saving only at the results, and the Dungeon's whole-floor sweep. The unmerged polish branch closes none of the ten, and it makes the false record louder by putting it over the staged dawn.

**Keep:**

- The hero cannot be hurt in any state but play, and within one frame a fall beats a win and a win beats a crypt door, so no run is lost after dawn and no dead hero wins (player.js:680, game.js:3055-3071).
- Every handle on a pooled monster is checked by id before use: handTargetId, stillTarget, the bosses' still(e, id) and a held number's holdId (weapons.js:197, 284-287; bosses.js:36; numbers.js:108).
- A crypt sets the forest aside whole, and clearTransient runs on every change of world, so shots, telegraphs and chains never cross between worlds (game.js:1953-2132).
- The run outbox and applyRun's one-receipt rule mean a results screen that reloads or is submitted twice pays once (storage.js:385-428, profile.js:1111-1119).
- The level-up guards against carried input: a 0.75 s hold, Space never confirms, a held Shift is not ALWAYS (gamescreen.js:440-450, 512-518, 1042-1052).
- The gem fold at 380 gives the farthest gem's XP to the new one, so XP is never lost and the pickup list stays bounded (game.js:2239-2257).

### L9-01 · Ranked: a living lord blocks every later lord, and the Butcher, with no blow beyond 220 px, can be left behind.

*Severity 3 · design · confirmed · effort S · also on branch*

In Ranked (always Elite) the next lord comes only when no boss is alive. A boss is never moved back to the hero and never recycled. On Elite the Butcher walks 61 px/s (89 enraged), the Sentinel 100 px/s and the Knight 113. Inside 220 px his charge averages about 108 px/s, so the player must sidestep once. After that the Butcher has no blow at all. From 9:00 the Lich, the Demon Lord and every later lord never come, and the boss music never stops. This is open on every Ranked run. Records are personal.

**Fix:** Ranked only, in relocate() (game.js:3165): when the living lord is tooFar, put him back on his own bearing from the hero, at half the screen's diagonal plus 30 px, with no dice. Set cdT = Math.max(cdT, 1.5) so he does not charge on arrival. Do not use Forest.spawnPoint: it rolls Math.random inside update. Keep one lord at a time. A branch test pins it.

**Branch:** Spawner.rankedLord keeps the 'no boss lives' gate and adds BW-5's 20 s rest. test/ranked-lord-rest.test.js there pins one lord at a time.

**Correction:** A hero does not simply out-walk him: inside 220 px his charge averages about 108 px/s, faster than a hero at base pace, so escaping needs one sidestep or a start beyond 220 px.

Code: `public/js/game/spawner.js:344-350`, `public/js/game/game.js:3165`, `public/js/game/bosses.js:272-299`

### L9-02 · The steady horde's inflow is capped at six spawn points a frame, so on Elite Nightmare its ceiling follows the frame rate.

*Severity 2 · bug · partly · effort S · also on branch · earlier: PF-5*

The horde adds at most 6 spawn points a frame and keeps only 1 s of backlog. The step is clamped to 1/30 s. So the ceiling is 360 points a second at 60 Hz, 864 at 144 Hz and 180 under 30 fps. Elite Nightmare asks 570 at 12:00 and 687 at 15:00, so a 60 Hz screen gets about half by 15:00. Usually the 2,300 standing limit sets density. The cap sets how fast a cleared field refills: 6.4 s at 60 Hz, 12.8 s under 30 fps. Under 30 fps the clock also runs slow (0.8x at 24 fps).

**Fix:** In Spawner.update (spawner.js:268) carry a fraction between frames: n = Math.floor(frac + perSecond * dt), with perSecond 360. That is 6 at a 1/60 step, so seeded tests hold, and it is exact at any refresh rate. Leave HORDE_CAP.perFrame in recycleFar and the 1/30 clamp alone. Then correct README.md:165, or raise perSecond on purpose after measuring with the GPU batch merged.

**Branch:** Same loop and clamps. The GPU horde batch there raises the frame rate, so it also raises the inflow ceiling on machines that were under 60 fps.

**Correction:** A spawn point is not a monster (a Goblin point brings three, so 60 Hz clipping starts near 10:00, not 7:00), the 2,300 limit sets the usual density, and in Ranked at 60 Hz only wave tops are cut until past 60:00 (about 4% at 30:00).

Code: `public/js/game/spawner.js:254-282`, `public/js/data/waves.js:79`, `public/js/game/game.js:2891`, `README.md:165`

### L9-03 · A Dungeon Run won in under 4:00 of play would be saved as a loss while the results say VICTORY.

*Severity 2 · bug · confirmed · effort S · also on branch*

sanitizeRun (the save's report check) keeps a Dungeon win only if the run lasted 240 s of play over the three floors. A refused win still pays gold and wage, so no 'unsaved' line shows. But it loses the victory bonus, the win count, the hero's Dungeon mark and best.dungeon 4. Meanwhile the results print VICTORY and 'Dungeon - Conquered - NEW BEST'. On Elite the kill goals can be due 85, 21 and 14 s into the floors, but the guardians' health is the real limit. No real run has been measured under 4:00.

**Fix:** Lower MIN_WIN_TIME.dungeon (profile.js:193) to 90. No test pins 240. Keep 240 in fromBefore (profile.js:459), which reuses the constant for version 1-3 saves, or they lose their 4:00 lock credit. One seeded full-Armory run reading game.time at victory would show if it matters today. Aside: EVO_AFTER reads the night's clock, which stops in crypts. Move it and Game.lockReached to realTime together.

**Branch:** Same constant. MO-1's 'STRIKE IT' seal banners teach the thaw there, so fast clears get likelier.

**Correction:** 'Right at 4:00 for a strong Elite hero' was too hopeful: on Elite the guardians' 327,000 health to thaw and kill sets the pace, so Veteran with a full Armory and Elite Nightmare are the likelier tiers.

Code: `public/js/shared/profile.js:193`, `public/js/shared/profile.js:820`, `public/js/shared/profile.js:1147-1168`, `public/js/ui/gamescreen.js:1930`

### L9-04 · After 15:00 no fresh horde comes and the final boss gains nothing, so a hero who lives that long can stall him.

*Severity 2 · owner-question · partly · effort S · also on branch · earlier: D15*

After 15:00 Spawner.update only retries bosses. No steady horde, events, champions, thief or new boxes come. The boss gets only the 'Time survived!' banner, and the win needs both the clock and the kill. A hero who survives 13:00-15:00 beside the last boss, through the 14:00 last stand, then fights him in a quieter field. The field is not empty: the last stand's foes and the boss's summons stay at the screen's edge. Every last boss, the Frost Giant too, reaches the hero anywhere. Mostly weak builds meet this.

**Fix:** The owner's choice. To put a clock on overtime: say so in the 15:00 banner, and after a grace of, for example, 60 s set the boss fierce (e.fierce = true, as the Oath of Kings does at game.js:1313). Keeping the steady horde instead would break README.md:103 and test/level-completion.test.js:108-125, and would add Math.random rolls to overtime frames.

**Your rule:** Documented and tested design from 30 October: README.md:103, 'the remaining fight continues without fresh regular hordes', pinned by test/level-completion.test.js:108. Overtime keeps a kill-required night winnable for a hero who cannot fell the boss amid the horde.

**Branch:** Same early return. BS-12 and PD-1 (the last boss's health) wait for the owner there.

**Correction:** The Frost Giant is not harmless beyond 220 px (his rime stamp lands where the hero stands every 11 s), and the field does not empty at once.

Code: `public/js/game/spawner.js:239-244`, `public/js/game/game.js:3055-3060`, `public/js/game/game.js:2717-2719`, `README.md:103`

### L9-05 · A run is saved only when the results open, so a tab closed between dawn and FINISH, or at a fall, loses it.

*Severity 2 · owner-question · confirmed · effort M · also on branch*

Only the results screen (ResultsOverlay) writes a run. After a win the game shows dawn for 5 s, then waits in the cleared state until FINISH, with no countdown. After a fall the results wait for the death scene: 2.8 s, 3.55 s, or as long as Ea-nasir's soul takes to walk off at 50 px/s. No pagehide or beforeunload hook saves anything. Close the tab, lose power or have a phone discard it in that time, and the won night, its gold and its unlocks are gone. The cleared panel does say rewards are banked on FINISH.

**Fix:** The owner's choice. If he agrees: on pagehide, and on visibilitychange to hidden, in dawn, cleared or dying only, write a report with no side effects into the outbox with one synchronous saveBox.write. FINISH or the death scene overwrites it as today. Do not reuse finish(): it pays queued chests. Tests that pin today: saves.test.js:132-154, level-completion.test.js:86-106, expansion-spoils.test.js:40-60.

**Your rule:** Rule 8 (2026-10-16): no saved runs, progress is saved only when a run ends, never add run checkpoints back without asking. A run is whole or nothing, and the panel already says the rewards bank on FINISH.

**Correction:** The player is told in the cleared state that rewards are not yet banked: only the 5 s of dawn show the win without that line.

Code: `public/js/ui/gamescreen.js:1885-1961`, `public/js/game/game.js:2740-2744`, `public/js/engine/storage.js:392-396`, `test/level-completion.test.js:86-106`

### L9-06 · Once the best Survival time is 15:00, every later dawn rings a false 'NEW RECORD - TIME'.

*Severity 2 · bug · confirmed · effort S · also on branch*

checkRecords compares the live clock with the saved best time, and the saved best is clamped to 900 s. In the frame the clock passes 15:00 it reads about 900.01. So the 'NEW RECORD · TIME' banner and the record sting fire, lock banners are held 2.5 s, and 'Dawn breaks!' or 'Time survived!' comes in the same frame. The results then show no NEW BEST on Time, because 900 > 900 is false. This happens in every win after the first. Ranked's 'New personal best!' can also come up to a second early.

**Fix:** In checkRecords (game.js:2645-2656) use time: this.mode === 's15' ? Math.min(this.time, this.duration) : 0. test/events.test.js:88-110 still passes, Ranked is untouched, and no Math.random is involved.

**Branch:** Unchanged and louder there: it lands on the staged dawn (BS-3) and its fanfare (AU-4).

Code: `public/js/game/game.js:2645-2656`, `public/js/game/game.js:2808`, `public/js/ui/gamescreen.js:1926`, `public/js/shared/profile.js:1173`

### L9-07 · A chest's gold ignores Greed, the Cursed Skull's +50% and greed on gear, though every other gold takes them.

*Severity 2 · balance · confirmed · effort S · also on branch*

A chest's gold (chestGold) is 15-40 times (1 + phase/10), times 3 for a boss's chest, with no greed. Coins, gold piles, swept loot and the Purse of Gold card all take greed, even when a chest draws the Purse. The Armory rank promises '+10% gold' and each skull 'gold +50%'. Chests give about 1,340 gold in a full night, 554 of it from the three boss chests. That is about a third of a won night's found gold, outside every gold bonus. Anyone with Greed ranks, gold gear, Ea-nasir or a skull meets it on every chest.

**Fix:** Multiply chestGold by this.player.greed (game.js:1117-1119). One line covers rollChest and the unopened chests paid at the end. It keeps the single rand and changes nothing at greed 1, where the tests run. Expect about +1,070 gold a won night at full Greed. Leave Fortune's double out. If that gold is unwanted, change the words instead: Greed '+10% gold picked up', the skull 'coins and purses +50%'.

**Correction:** A Shrine of Fortune should not apply to a chest, because its gold comes when the chest screen opens, not while the buff runs. The 1,000-1,300 gold estimate was a little low.

Code: `public/js/game/game.js:1110-1119`, `public/js/game/player.js:249`, `public/js/game/pickups.js:222`, `public/js/shared/profile.js:112`

### L9-08 · After dawn the safe state still deals level-up cards and the heartbeat, while everything drawn by the game's clock stands still.

*Severity 2 · ux · confirmed · effort S · also on branch · earlier: BW-11*

Between 'Dawn breaks!' and FINISH, gems still give XP. The level-up screen still opens in the cleared state, each one with its 0.75 s hold, and up to 380 gems may lie about. Under 30% health the heartbeat plays on, though nothing can hurt the hero. Only a hero without regeneration stays under 30%. The game's clock moves only in play. So the fog, lava, quicksand, campfires, the light's flicker, shrine frames, the hero's ring, the HUD's pulses and the red edge all freeze. This happens on every won Survival night and Dungeon Run.

**Fix:** After dawn, a gem gives no XP (sparkle only). Add && !g.levelComplete to the heartbeat and the red edge. Keep a separate drawClock, moved by real time in dawn and cleared, for the draw and HUD animations. Do not add it to clock: runReport reads clock as realTime, which would raise the gold and gear caps. Turning gems into gold would be a new gold source, an owner number.

**Branch:** All three remain. The heartbeat is louder there (AU-6, CF-2).

**Correction:** The red edge does not pulse in the safe state: its pulse runs on the frozen clock, so it shows as a steady red edge.

Code: `public/js/ui/gamescreen.js:158-162`, `public/js/game/game.js:2900-2904`, `public/js/game/game.js:3043`, `public/js/game/player.js:652-658`

### L9-09 · If another tab saves a run first, this tab's run fails: 'Progress changed before this run could be saved'.

*Severity 2 · bug · confirmed · effort S · also on branch*

When a run begins, the game screen notes the profile's run count and sends it as runFrom. applyRun refuses a report whose runFrom no longer matches the run count. The store then clears the report, with no retry: SAVE AGAIN shows only when a server is down. So if a run is paused or still playing in tab A while tab B finishes any run, A's run is lost whole when it ends, a win included. Server mode ends the same way. The message names no cause the player can act on. Traced from the code, not reproduced.

**Fix:** In ResultsOverlay.submit, on the first build only: store.reload() in local mode, or a /api/state fetch in server mode, then runFrom = store.profile.runs. The outbox and SAVE AGAIN keep that value, so an old receipt still cannot pay twice. Word this error as 'another window of the game saved a run first'.

**Branch:** On the branch, runFrom also decides the first three runs' strongbox, so a fix must keep the start-of-run value for that.

Code: `public/js/ui/gamescreen.js:45-46`, `public/js/ui/gamescreen.js:1954-1958`, `public/js/shared/profile.js:1117`, `public/js/engine/storage.js:418-422`

### L9-10 · Taking the stairs brings the whole floor's loot along by design, so the side-room chest is paid without being found.

*Severity 2 · owner-question · partly · effort S · also on branch · earlier: B1*

In a Dungeon Run, enterFloor starts with sweepLoot, which collects every pickup on the floor: gems as XP, coins as gold, chests into the chest queue. Each floor has one champion-grade chest in a side room. A player who never visits it still gets its chest screen after the descent. On floor 3 the win pays its gold. So skipping the side room costs nothing. Shrines and boxes are not swept and still reward exploring. The whole-floor sweep was built on purpose on 27 October. This happens on every descent where the side room was skipped.

**Fix:** The owner's choice. If he wants exploring to pay: in sweepLoot (game.js:2086-2103), leave a Dungeon chest laid with pop false behind unless its room has been seen. Everything else still comes along. Seeded Dungeon bot runs will differ after the first descent, because the chest screen they skip rolls dice. No test pins the side chest's sweep.

**Your rule:** aa6112e, 27 October 2026, from B1 of that review: 'Nothing is lost between worlds: a floor's loot comes down the stairs with the hero'. A chest left on a destroyed floor would repeat B1's complaint for a player who missed a room.

**Correction:** The side chest was not swept by accident: the whole-floor sweep was a dated fix, and exploring still pays the shrines and boxes.

Code: `public/js/game/game.js:483-486`, `public/js/game/game.js:2086-2103`, `public/js/game/dungeon.js:1007-1010`

### L9-X1 · In server mode, a refused run report can erase another tab's waiting report from the browser's one shared outbox.

*Severity 1 · bug · noted · effort S · also on branch · earlier: L9-09*

settleRun writes the new report over whatever waits in the browser's single run outbox before the server can refuse it. The refusal then clears the outbox. Say another tab's run is settled but its spoils are not yet shown. Its outbox copy is erased, and a truncated server receipt needs that copy to rebuild the gear ledger. This is rare: server mode and two tabs, the same case as L9-09.

**Fix:** In settleRun (storage.js:390-396), do not overwrite an outbox report with a different runId whose reveal is still pending. Check the waiting report's own pending state, not this tab's possibly stale pendingRun. Clear only the report this call wrote.

**Branch:** settleRun is the same on the branch.

Code: `public/js/engine/storage.js:390-396`, `public/js/engine/storage.js:412-422`, `public/js/engine/storage.js:277-289`

**Same mechanism:** L9-09 and L9-X1 share one mechanism: two tabs settling runs through settleRun and the browser's one shared outbox (storage.js:385-422). · L9-05 and L9-09 both come from the fact that only ResultsOverlay's submit writes a run (gamescreen.js:1885-1961). A fix to either should be planned with the other.

## Journey: the first session · 6/10

A new player on main reaches a fight two presses after the title. The first minutes are honest: a first card at about 12 s, hints that wait their turn, and a results screen with a bar to the next hero. Three things weaken the first session. First, BEGIN ADVENTURE skips the hero screen, which is the only place that says the Longsword cuts sideways and when the padlocked orb opens. Second, the page loads about 20 MB and decodes every sprite before the title, under one line of text that never changes, even when a file fails to load. Third, the demo's only goal is three won 15:00 nights, with no count and no bar. Smaller gaps: the Daily is open to a save with no runs, R and B are listed as controls but do nothing on a new save, and every time goal is in minutes survived while the clock counts down. The crypt arrows are real and deliberate, but the walk to them is ordinary play. The crypt banner names the hand strike the moment the hero goes in.

**Keep:**

- Two presses from the title to a fight: BEGIN ADVENTURE starts the Knight's Normal Sunscorch night at once (public/js/ui/screens.js:273-281).
- The hints wait their turn and fit the device in hand. They wait under cards, warnings and boss cards, and count as said only once their banner has played out in full (public/js/game/hints.js:66-98).
- The first level-up comes at about 12 s. Its foot line says what the focused card will do (public/js/ui/gamescreen.js:1016-1024).
- Progress is told the moment it is earned and kept on a fall: 'yours when this run ends' for each lock, the ultimate at 2:00, the next hero at 5:00 (public/js/game/game.js:2590-2597, 2700-2715).
- The results of a fall show the killer, NEW BEST stamps, UNLOCKED chips and a NEXT bar with the real distance to the next hero (public/js/ui/gamescreen.js:1728-1735, 2276-2288).
- The demo is well shaped: three heroes, its own save keys, and the relics each hero needs to evolve open from the start (public/js/shared/demo.js:5-10; public/js/shared/profile.js:221).

### J1-01 · Begin Adventure skips the hero screen, the only place that says the Longsword cuts sideways and when the padlocked orb opens.

*Severity 3 · clarity · confirmed · effort S · partly on branch · earlier: Polish FH-5 and FH-7; L7-04 (the branch's first-run work sat on the prologue main deleted).*

Every new save's first run is started from BEGIN ADVENTURE, with no hero screen in between. The Longsword cuts only to the side the Knight faces, in a 45 degree arc of 30 px. He starts facing right, and walking straight up or down keeps that side. Only the hero screen says 'Slashes left or right, toward the side you face'. The weapon's own card says 'at everything in front of you'. The fury orb shows a padlock with no words for 2:00, and the fury hint cannot fire while fury cannot fill. The first word on it is the 2:00 banner.

**Fix:** Port the polish branch's in-run 'aim' hint, said on a hero's first run (branch game/hints.js:53, 109 and ui/gamescreen.js:98). Port the locked orb's name and countdown too (branch game/hud.js:1076, lockLabel). Reword data/weapons.js:52 to 'A quick, short steel cut to the side you face.' Both hints live in the run, so they fit Begin Adventure.

**Your rule:** Rule 6 (a standing hero never turns; the sword swings sideways only): unchanged, only told.

**Branch:** The branch has the aim hint and the orb's name and countdown, but the Longsword card still says 'in front of you'.

Code: `public/js/ui/screens.js:273-281`, `public/js/ui/hero-selection.js:61`, `public/js/game/hud.js:928-929`, `public/js/data/weapons.js:52`

### J1-02 · Before the title the page fetches about 20 MB and decodes every sprite's pixels under one line of text that never changes, even when a file fails.

*Severity 3 · performance · confirmed · effort M · also on branch*

The first thing a player sees is a dark page that says only 'LIGHTING THE TORCHES…'. Behind it, main.js imports every screen and all the art at once: public/js (3.1 MB), the hero sheets (9.9 MB) and the baked monster and boss art (7.0 MB), about 20 MB in all, unbundled on Pages. boot() then calls buildSprites(), which decodes every frame of every sprite. Only the canvases and the death animations wait until first use. A new save can play one hero on one map. If any file fails to load, the line stays up for ever, because only a save that cannot be opened is reported. Load time has never been measured.

**Fix:** Measure first: a cold cache on a throttled line. Smallest step: a small same-origin script that turns a failed module load into 'Could not load: reload'. The page's policy allows only same-origin scripts. Next: decode a sprite's frames on first use in engine/sprites.js buildSprite, not all of them in buildSprites. Bolder: import() the sheets of heroes not yet recruited and maps not yet open. The Sprite Lab and the tests call buildSprite too.

Code: `public/js/main.js:150-163`, `public/js/engine/sprites.js:316-320`, `public/js/engine/sprites.js:247-255`, `public/index.html:23-26`

### J1-03 · The demo's only goal is a won 15:00 night with each of three heroes, never counted, and its results show no distance bar.

*Severity 3 · design · confirmed · effort M · main only · earlier: Extends L4-08 and L7-05; L8-14 (no Records in the demo).*

In the demo, the NEXT line on the title, the hero screen and the results always reads 'Survive the Sunscorch with each of the three demo heroes'. There is no count and no time. A 'survive' here means a full won night. heroGoalBar works only for the full game's next-hero goal, so a demo fall ends on that sentence, not on the bar the full game shows. All three heroes are open from the start and no map ever opens. The demo is the edition meant to sell the game, yet a demo win does not say what it would open in the full game. The gear transfer lock, 'Clear the Dungeon with any hero', can never open in the demo.

**Fix:** In ladder.js goalText('demo'), count it: '1 of 3 heroes have won a night'. Give the demo a bar in gamescreen.js heroGoalBar toward this hero's next mark (2:00 while his ultimate is locked, then his best time toward 15:00). On a demo win, add one line on what the full game would open. Label the dead locks 'Full game'.

**Branch:** The branch has no demo edition (DEMO is false, no shared/demo.js).

Code: `public/js/shared/profile.js:681`, `public/js/ui/ladder.js:27-28`, `public/js/ui/gamescreen.js:1728-1730`, `public/js/shared/profile.js:614-615`

### J1-04 · The HUD points a first-run Knight at two crypts 61-80 s away, where each lord takes about 88 hand strikes.

*Severity 2 · design · partly · effort S · also on branch · earlier: Extends L6-01, L2-05 and L6-02.*

From the first frame on the Sunscorch, edge arrows point at both of the start's crypts, 3,900-5,100 px along the lane. The Normal Knight walks at 63.5 px/s, so the walk takes 61-80 s. A code comment shows this is on purpose. The crypt hint waits until a door is on screen. Below, each of the two lords has 600 x 20 x 0.36 x 0.85 = 3,672 health. At 42 a strike every 0.9 s, that is 88 strikes and about 79 s per lord, at level 4 to 6. A fall below is a faint: he wakes at half health and the door seals.

**Fix:** Smallest: in the hint at hints.js:37, add what waits below: 'your own weapon alone, struck by hand'. Optionally, on a save's first two runs, draw the crypt arrows only once the crypt hint has been said or the clock passes 2:00 (hud.js:1412). The distance on the arrow is L6-01's fix.

**Your rule:** Rule 7 (in a crypt only the hero's own weapon, by hand; the clock stops): unchanged. The arrow range is a deliberate choice (topology/corridor.js:47-49).

**Correction:** The walk does not lead away from the horde, which keeps spawning round him along the lane. The clock stops below, so he does not come back into the 1:47 swarm. The entry banner already says 'Your Longsword alone · Press or hold X or Shift'.

Code: `public/js/game/hud.js:1412`, `public/js/game/topology/corridor.js:47-50`, `public/js/game/hints.js:37`, `public/js/game/game.js:1999-2000`

### J1-05 · RECORDS > DAILY > PLAY lets a save with no runs start a Veteran night under two oaths on any of the five maps.

*Severity 2 · design · confirmed · effort S · also on branch · earlier: Polish MX-5 and ME-7.*

A curious new player who opens RECORDS before BEGIN ADVENTURE finds the DAILY tab's PLAY button open. The Daily is always Veteran, with two oaths, on any of the five maps, open or not, played with the Knight after a page load. So a save with no runs can have its first night in the Abyss on Veteran, before any hint. The run counts, runs becomes 1, and BEGIN ADVENTURE is gone for good. It also uses up the day's one counted try. This is rare, and only in the full game.

**Fix:** Gate the tab's PLAY in screens.js drawDaily the way the polish branch gates its title button: totalWins(p) > 0. At the least, require one banked run. Show a grey line saying what opens it.

**Branch:** The branch gates the title's Daily button behind a won night but leaves this tab's PLAY open (branch ui/screens.js:1275).

Code: `public/js/ui/screens.js:1105-1119`, `public/js/data/daily.js:27-34`, `public/js/ui/screens.js:72-76`, `public/js/main.js:37`

### J1-07 · Every time goal is in minutes survived, but the Survival clock counts down from 15:00.

*Severity 2 · clarity · confirmed · effort S · partly on branch*

The goals read 'Survive 5 minutes with the Knight', 'Survive 2:00 with this hero' and 'Survive 1:00 in one run'. The results say '03:30 of 05:00'. The Survival HUD and the pause screen show the time left. So the Ranger opens when the clock reads 10:00, the ultimate at 13:00, and the first boss comes at 10:30. A player chasing '13 s from the Ranger' must work out 10:13. Every Survival player meets this on every time goal.

**Fix:** Keep the bare clock. Add a banner 60 s and 10 s before a hero mark the save has not reached ('1:00 to the Ranger'), next to heroMilestone in game.js. Or word the goals by the clock's reading: 'until the clock shows 10:00'.

**Your rule:** Rule 13 (the top HUD is a bare clock): unchanged; the fix uses banners.

**Branch:** The branch's locked-orb label counts down to the ultimate, but nothing tells the distance to the next hero.

Code: `public/js/game/hud.js:326-327`, `public/js/game/hud.js:809-817`, `public/js/ui/ladder.js:30`, `public/js/game/game.js:2590-2597`

### J1-06 · Controls lists R reroll and B banish, but on a new save R does nothing and B only buzzes, and nothing in a run says where they come from.

*Severity 1 · clarity · confirmed · effort S · also on branch · earlier: Beside L8-08 and L8-11.*

Options > CONTROLS says 'Level-up: 1–5 choose · R reroll · B banish'. A new save starts with 0 of each, and the level-up screen draws no button for either. R is ignored without a sound, and B on a card plays the deny sound. Their source is told only by two Armory rows, Insight and Exile, at 125 gold for the first rank, and by the stall's Fortune Cards. New players meet this for their first several runs.

**Fix:** While a save owns neither, show one grey line in the level-up foot for its first few runs: 'Rerolls and banishes: the Armory's Insight and Exile' (gamescreen.js:1026-1027). Leave 'R reroll · B banish' out of the Controls line until the save owns one (screens.js:1276).

**Your rule:** Rule 10 (rerolls and banishes only from the Armory): unchanged, only told.

Code: `public/js/ui/screens.js:1276`, `public/js/shared/progress.js:24-27`, `public/js/ui/gamescreen.js:994-1001`, `public/js/shared/profile.js:113-114`

**Same mechanism:** J1-01 shares a cause with L7-04: the branch's first-run fixes were built on the prologue main deleted. · J1-03 extends L4-08 and L7-05 (the demo's padlocked first runs and nothing carried over). · J1-04 extends L6-01 (the walk to the first crypt, no distance shown) and L2-05 (a crypt's length). · J1-06 sits beside L8-08 (the Controls page).

## Audit: weapons against their cards · 6/10

The weapons mostly tell the truth line by line: level cards match their data, and every evolution keeps or raises each stat it shares with its level-8 weapon. The trouble sits one layer up. Meteor Storm drops the Fireball's aim, so the Sorcerer's only crypt weapon rains on random foes through walls and wakes rooms. The Necromancer's skeletons also pick sleepers behind walls. Two counts are quietly lost. One hit lock per foe for the whole weapon caps Guardian Blades and the Moonglaive. A volley still leaving is thrown away when the weapon fires again near the cooldown floor. The stat cards that say "every weapon" each miss part of the arsenal. Holds (stun, freeze, confusion, fear) are the real defence and are never named as such. All thirteen points are also present on the polish branch.

**Keep:**

- All 250 level-card lines match the weapon data, and the green before-and-after line is built from the same heroStats the weapon fires with (public/js/ui/gamescreen.js:312-323, public/js/game/weapons.js:29-40).
- Every delayed blow checks the foe's id before it follows it, so a pooled foe is never struck in another's name (public/js/game/weapons.js:197, 284-287; public/js/game/effects.js:1607, 2132).
- Weapons with nothing in reach wait 0.2-0.4 s instead of spending their cooldown on empty ground (public/js/game/weapons.js:210, 741-750, 806, 834).
- The copper's and the whip's crypt aim checks sight before choosing a foe, which is the pattern Meteor Storm and the skeletons need (public/js/game/weapons-copper.js:79-83, public/js/game/merchant-whip.js:121).
- The Runestone remembers per stone whom it struck, so every stone thrown counts (public/js/game/weapons-light.js:151, 180-182). This is the model for the glaives.
- Hitboxes are swept between frames, so a fast axe or arrow never skips a foe (public/js/game/hitbox.js:56-64, public/js/game/projectiles.js:268-280).

### J2-01 · Meteor Storm ignores the Fireball's aim: struck by hand in a crypt, it rains on random foes on screen, through walls, and wakes sleeping rooms.

*Severity 3 · bug · confirmed · effort S · also on branch · earlier: L3-09 (Shadowstrike drops the Shadow Blade's aim, the same kind of fault)*

A Sorcerer who evolves the Fireball and walks into a crypt loses his aim. The Fireball's hand strike sends every shot at the foe struck at. Meteor Storm has no aim step. Each of its 4 meteors picks a random foe from enemiesOnScreen, which checks only dead, prop and spawn time, with no sight or sleep test. With a lord, his guard and two or three sleeping rooms on screen, most meteors miss the lord. A meteor that lands on a sleeper wakes its whole pack. Meteors land 0.6 to 1.08 s after aiming, with no lead. The evolution's speed 1.2 is read by nothing.

**Fix:** In KINDS.meteor.fire (weapons.js:516), when w.hand is set, aim half the meteors at w.handTarget. Choose the rest only among foes that pass g.inView(e) and are neither dormant nor sleeping. Divide the 0.6 s fall by s.speed, or delete speed from the data. Keep the rand() calls in the same count and order, because seeded tests replay this.

**Your rule:** Rule 7 (the hero's own weapon, struck by hand, in a crypt): the fix makes the strike land where the player aims. The rule itself is unchanged.

**Branch:** The branch's BG-6 gave Smite and the Roots a sight test in crypts. Meteor Storm's code is the same as main's.

Code: `public/js/game/weapons.js:516-530`, `public/js/game/weapons.js:253-268`, `public/js/game/game.js:2293-2300`, `public/js/game/game.js:1381-1384`

### J2-02 · One hit lock per foe for the whole weapon stops Guardian Blades growing after level 3 and wastes the Moonglaive's extra glaives on one foe.

*Severity 3 · balance · confirmed · effort S · also on branch*

Guardian Blades locks a foe for 0.45 s, whichever blade cut it. A blade passes a given foe every 0.95 s at level 1, 0.51 s at level 3, 0.38 s at level 5 and 0.25 s at level 8. So one foe takes about 1.05, 1.6 and 2.0 cuts a second at levels 1-3, and at most 2.2 after that. The extra blades and spin at levels 5, 6 and 8 add almost nothing to a foe that stays at the ring. Moonglaive glaives leave 0.12 s apart on one shared 0.3 s lock, so on a single foe 2, 3 and 4 glaives land 2, 2 and 4 hits. Both are open from the first run.

**Fix:** Moonglaive: give each glaive its own memory of whom it struck, with a 0.3 s rest, as Rune.seen does (weapons-light.js:151). Guardian Blades: lock a foe for min(s.tick, 0.9 x the pass interval), or turn levels 5 and 8 into damage cards. Lifting the lock roughly doubles late damage, so re-measure with tools/dps.mjs.

**Your rule:** Rule 15 (shared weapons sit at 0.5-1.2x the median): lifting the lock raises two shared weapons, so they need re-banding.

Code: `public/js/game/effects.js:709-722`, `public/js/data/weapons.js:82-97`, `public/js/game/weapons.js:886-910`, `public/js/game/projectiles.js:281-288`

### J2-03 · Cards that promise cooldown, count or area for every weapon each miss part of the arsenal, the Lantern's own partner relic among them.

*Severity 3 · clarity · confirmed · effort M · also on branch · earlier: L3-08, L3-05, L8-03*

Consecration, Sanctuary, Miasma, Pestilence, the Lantern and Beacon have no fire step, so cooldown never reaches them. Their tick is fixed. The Spellbook, Haste and the Shrine of Haste do nothing for them, yet the Lantern evolves with the Spellbook. The Gale Horn, Grave Hollow and Banshee Bell never read count, and auras are denied it. Even so, the Armory's Echo says '+1 projectile for every weapon', the Hollow Crown 'Every weapon fires +1 projectile' and the Mirror Shard 'Every weapon strikes once more'. Area does nothing for the Bow's arrows. No card shows which weapons it reaches.

**Fix:** Correct the three absolute lines (Echo in profile.js:117, Hollow Crown in boons.js:9, Mirror Shard in game.js:212) to name the weapons they reach. Give the Lantern a partner relic it can use, such as the Giant's Belt. Letting fields take the hero's cooldown on their tick (weapons.js:38) would make the cards true, but only after L3-08's area cap.

**Correction:** The Armory's Echo costs 1,250 gold (the first rank is half of 2,500) and is not its dearest rank: Second Wind's second rank is 3,600.

Code: `public/js/game/weapons.js:29-40`, `public/js/game/weapons.js:186-190`, `public/js/data/weapons.js:468`, `public/js/shared/profile.js:117`

### J2-04 · A stunned, frozen, confused or frightened foe cannot bite, which is the game's real defence, and no card says so.

*Severity 2 · clarity · partly · effort S · also on branch · earlier: L2-02, L3-04*

A monster bites only while its freeze, stun, confusion and fear timers are all zero. A rooted foe still bites. Thunderstorm stuns 6 foes for 1 s every 1.1 s and splashes a 0.6 s stun round each, so the ring round the hero is held almost all the time. Its card never says 'stun'. Against a crowd landing 27 health a second at 0:00, the healers mend little. Sanctuary's heal drains at 4 health a second at most. Bloodstorm heals 0.5% a kill, capped at 1% of health a second.

**Fix:** Add 'held foes cannot strike' to the hints for Lightning Strike, Frost Nova, Puffcap Spores and Banshee Bell. Add 'stuns' to Thunderstorm's card (data/weapons.js:726). Give Sanctuary and Bloodstorm their real heal rates. Consider giving Bloodstorm its own cap instead of the shared 1% a second (KILL_HEAL, player.js:83).

**Correction:** Lightning Strike's card already says 'stunning them' and Frost Nova's says 'freeze foes solid'. Only Thunderstorm's card and the general rule are missing.

Code: `public/js/game/enemies.js:620-626`, `public/js/game/effects.js:1564-1576`, `public/js/data/weapons.js:720-727`, `public/js/game/player.js:442-456`

### J2-05 · Legion of the Damned's knights swing and walk slower than the level-8 skeletons, so a single crypt lord takes about 10% less from each.

*Severity 2 · balance · partly · effort S · also on branch · earlier: L4-02*

On paper Legion is higher on every stat (damage 28 to 29, count 5 to 6, life 13 to 14 s). But a knight swings every 0.75 s and walks 58 px/s, while a skeleton swings every 0.6 s and walks 64 px/s. One skeleton deals 46.7 a second to its foe. One knight deals 38.7 a second, or about 41.8 counting its longer life and its soul burst (1.5x damage) when its time runs out. Against a lord only as many as fit round his body strike, so the evolution is weaker exactly where the Necromancer has only this weapon. Against the horde its cleave makes it far better.

**Fix:** LOOKS.knight in minions.js:17: atk 0.6 and speed 64, then trim Legion's damage if the band needs it. Or keep the heavy swing and raise Legion's damage to about 36. Add the minion's swing time and pace to what test/signature-weapons.test.js compares.

**Branch:** The branch's HB-9 kept level 8 at 28 so Legion stays higher on paper, but left the knight's swing and pace unchanged.

**Correction:** The 17% drop counts only the swing rate. The knight's extra second of life and its burst on crumbling bring the gap to about 10%.

Code: `public/js/game/minions.js:15-18`, `public/js/game/minions.js:219-240`, `public/js/data/weapons.js:526-542`, `public/js/data/weapons.js:776-783`

### J2-06 · Maelstrom's and Hallowed Aegis's descriptions promise effects the code does not have, and Steamvent's fire freezes only one hit in five.

*Severity 2 · clarity · confirmed · effort S · also on branch · earlier: L3-03*

Each half of a fusion carries its partner's mark, and the mark table has no entry for the Abyss, the Aegis or the Lodestar. In Maelstrom the gale carries nothing and still blows foes away from the hero. The pit's slow lands only on its cave-in, after the drag is over. In Hallowed Aegis the blades turn at 46 px, inside Sanctuary's 47 px ground, which already slows everything in it by 0.35. The blades' 0.4 mark adds 5 points. The README words these correctly, but the description the chest ceremony prints does not.

**Fix:** Rewrite the Maelstrom and Hallowed Aegis descriptions in data/fusions.js:26-28 to match the README. Or make them true: give Hallowed Aegis a root mark, and let Maelstrom's pit slow while Hollow.update drags (crowdfx.js:218-235).

Code: `public/js/data/fusions.js:8-29`, `public/js/game/game.js:694-706`, `public/js/game/crowdfx.js:218-246`, `README.md:237`

### J2-07 · In a crypt the Necromancer's skeletons choose sleeping foes behind walls, then stand pressed against the wall.

*Severity 2 · bug · confirmed · effort S · also on branch*

Minion.best takes any foe within 130 px of the skeleton and 230 px of the Necromancer that is not dead or a prop. There is no sight test and no sleep test. Each skeleton already on a foe makes that foe count 40 px farther, and a wall counts nothing. So with one lord awake, the second or third skeleton often prefers a sleeper in the next room 48 px past the wall. It walks straight at it with no path-finding and stops at the wall. If a gap lets it through, its first blow wakes that pack. This happens in every crypt, where Raise Dead is his only weapon.

**Fix:** In Minion.best (minions.js:179), skip e.dormant, e.sleeping and any foe that fails g.inView(e) while in a crypt. This is one condition beside the dead and prop test. Dungeon Run floors keep their IN_ROCK rule.

Code: `public/js/game/minions.js:160-167`, `public/js/game/minions.js:179-192`, `public/js/game/game.js:1948-1950`

### J2-08 · Near the cooldown floor a weapon fires again before its volley has finished, so Excalibur throws 3 of 5 cuts and Fae Lanterns 4 of 8.

*Severity 2 · bug · confirmed · effort S · also on branch · earlier: L3-01*

Weapon.burst resets the queue each time the weapon fires, and update fires as soon as the cooldown runs out. Only shots that leave before the next cast ever fly. At the 0.35 floor with Echo: Excalibur (0.245 s cooldown, 0.11 s gap) throws 3 of 5 cuts. Thunderstorm throws 5 of 9 bolts, Storm Lash 3 of 5, Fae Lanterns 4 of 8 and Shadowstrike 6 of 9. Before the floor, a full Spellbook with the Armory's Haste (cooldowns x0.55) already loses each one's last shot. The same shots are lost every time, so more Haste adds little or nothing.

**Fix:** In Weapon.update (weapons.js:224-230), do not fire while a volley is still leaving. Hold the cooldown at zero while queue > 0. Or let burst add to the queue instead of resetting it. Then treat Haste as capped for that weapon once its cooldown is under its volley length.

Code: `public/js/game/weapons.js:224-237`, `public/js/game/weapons.js:415-423`, `public/js/game/player.js:22`, `public/js/game/player.js:241`

### J2-09 · Stars and meteors land where a foe stood, and the pit's pull is a fixed speed, so these weapons do less on Veteran and Elite.

*Severity 2 · balance · partly · effort S · also on branch · earlier: L4-02, L5-04*

Walking speed follows the difficulty, but weapon delays and pulls do not. Swift-to-slow monsters walk 36-51 px/s on Normal, 57-82 on Veteran and 79-113 on Elite. A star lands 0.3 s after aiming, with no lead, on a 13 px circle. In that time a foe moves 11-15 px on Normal and 24-34 px on Elite. Grave Hollow pulls at 45-80 px/s. That holds every class on Normal and none on Elite. In a dense horde a missed star still hits whoever follows, so the loss is real mainly against bosses, champions and thin fields.

**Fix:** Lead the aim: Star and Meteor aim at the foe's position plus its heading times its pace times the fall time. Multiply Hollow's pull (crowdfx.js:226) and the Hellfire pool's 24 px/s creep (effects.js:568) by g.move, as walking is.

**Correction:** Against a dense horde the missed stars and the slow creep mostly still hit something, because foes walk toward the hero. The loss is against lone or sparse targets.

Code: `public/js/game/weapons-light.js:613-626`, `public/js/game/crowdfx.js:218-235`, `public/js/game/enemies.js:450-451`, `public/js/data/difficulty.js:91-94`

### J2-10 · Some timed weapons spend themselves badly: a freed Leech chain waits for the next cast, and Bramble aims up to 97 px beyond its reach.

*Severity 2 · design · confirmed · effort S · also on branch*

Leech Chains free a chain whose foe died only at the next cast, up to 1.5 s later. The 0.4 s retry runs only when no chain could be placed. The nearest foes die first to everything else, so the stronger the build, the less the chains mend. The Gale Horn, the Banshee Bell and Grave Hollow fire their 3.8-5 s cooldown at the first stray in reach. Bramble picks foes up to 160 px away, but its line of 7 thorns 9 px apart reaches only 63 px at level 1. If a Fireball's target dies between shots, the shot flies along the hero's facing instead of choosing again.

**Fix:** Leech (weapons.js:734): when a chain ends by death or snap, let the weapon fire again after 0.4 s. Gale, Bell and Hollow: fire when 3 foes are in reach, or 1 s after the first. Bramble (weapons.js:920): search within 9 x area x len px. Fireball: a shot with no living target picks again from the nearest foes.

Code: `public/js/game/weapons.js:734-753`, `public/js/game/weapons.js:802-847`, `public/js/game/weapons.js:912-925`, `public/js/game/effects.js:1108-1115`

### J2-11 · An Overcharge on the Hex or Doom gives only +2% curse reach, and on the Hook it never strengthens the bleed.

*Severity 2 · bug · confirmed · effort S · also on branch · earlier: L3-01*

Weapon.recompute multiplies only damage (dmg) and damage over time (dot) by the Overcharge, and widens area. The Hex and Doom have no dmg stat, so each rank gives +2% area and nothing else. The card still says 'Doom: damage +10%, area +2% in all'. The curse's payoff is credited to the Hex, so it can lead the damage table and become the automatic Overcharge target. Every Overcharge then goes to it, including those taken under ALWAYS. The same lines skip the Hook's and Kraken Chains' bleed, about half of what they deal.

**Fix:** In recompute (weapons.js:123-133), scale share (capped at 1) and bleed as dmg and dot are scaled, and apply FUSION.dmg to them too. Or leave weapons with no dmg out of overTarget (game.js:929).

**Branch:** After the branch's WB-7 makes Doom pay more, it leads the damage table more often, so this matters more there.

Code: `public/js/game/weapons.js:123-133`, `public/js/data/weapons.js:369`, `public/js/ui/gamescreen.js:380-384`, `public/js/game/crowdfx.js:166-168`

### J2-12 · Eleven weapon and relic texts say small things the code does not do.

*Severity 2 · clarity · confirmed · effort S · also on branch · earlier: L4-10*

Examples checked in the code. Pestilence bursts only foes its own blows killed, not every foe dying in the cloud. Razor Field 'bleeds' but its pools apply no bleed. Frost Nova draws a ring 30 x area px wide, but its shards neither widen nor reach farther. Rimeheart says 'bosses only slow', but crypt lords and champions only slow too. Thunderstorm's card never mentions its 1 s stun. Bloodstorm's heal is capped. Smite's brand (+15% damage from all blows for 3 s) is told nowhere. 'Whirlwind' names both the Knight's ultimate and the Throwing Axe's evolution. Each is minor alone.

**Fix:** Text edits in data/weapons.js and data/passives.js: 'foes it kills burst', 'cuts the slowed horde', 'stunning them' for Thunderstorm, 'bosses, lords and champions only slow' for Rimeheart, the brand's numbers on Smite. Rename the Axe's evolution (for example Axe Storm). Draw Frost Nova's ring at a fixed 30 px.

Code: `public/js/data/weapons.js:768-790`, `public/js/game/weapons.js:868-884`, `public/js/game/game.js:2366-2376`, `public/js/data/passives.js:26`

### J2-13 · Champions ignore shoves, fear, pulls, confusion and Rimeheart, yet a weapon's stun, root or freeze holds them fully. Which rule is meant?

*Severity 2 · owner-question · confirmed · effort S · also on branch · earlier: L5-12*

The champion rule in enemies.js:33-35 says a champion can be stopped for 0.2 s at most every 0.6 s, 'so hits can't pin it'. Shoves, scares, confusion and Rimeheart all leave champions out. But rootFoe and stunFoe spare only bosses and lords, and a shard's freeze spares only bosses. Lightning Strike aims at the toughest of the 6 nearest foes, which is the champion. Thunderstorm holds it 1 s of every 1.1 s, and it can neither move nor bite. Frozen Heart holds it 1.6 s of every 1.8 s.

**Fix:** Choose one rule. If champions are strong, add e.elite beside e.boss and e.lord in rootFoe and stunFoe (effects.js:1566, 1575) and in the freeze test (game.js:1459), so holds only slow them. If weapons may hold them, say so in Rimeheart's line and in the README.

**Your rule:** No settled rule covers this. It touches the champion rule in the enemies.js:33-35 comment, and holding champions may be a deliberate reward for Lightning builds.

**Branch:** The branch's BG-8 stopped crypt lords from being frozen. Champions were not part of it.

Code: `public/js/game/enemies.js:33-35`, `public/js/game/enemies.js:663-665`, `public/js/game/effects.js:1561-1576`, `public/js/game/game.js:1459`

**Same mechanism:** J2-01 and L3-09 share a mechanism: an evolution drops its base weapon's aim and hand target. · J2-01 and J2-07 share a mechanism: crypt targeting with no sight or sleep test (enemiesOnScreen, Minion.best). · J2-04 and J2-13 share the hold rules (stunFoe, rootFoe, the freeze test). J2-12 items 3, 5 and 10 repeat parts of J2-04 and J2-13. · J2-03 and J2-08 both concern cooldown cards that buy nothing for some weapons. · J2-11 extends L3-01 (the game picks the Overcharge target). · J2-05 sits beside L4-02 (minions ignore the game's speed). · J2-06 sits beside L3-03 (Steamvent's scald).

## Audit: relics, boons, Armory, gear and perks against their words · 6/10

Most of what relic, boon, shrine and Armory cards say is true, because each card's before-and-after line is worked out by the same function the run uses. The real untruths come from three places. First, a legendary's rank grant: it makes every weapon card show the wrong level's line, and when it names one relic or weapon it takes that card out of the run, which can lock the hero out of an evolution for good. Second, some words cover less than they seem to: Greed's '+10% gold' is lost to rounding on every 1-gold coin, Echo does nothing for six weapon families or for seven recruits' evolved signatures, and projectile speed and duration reach fewer than half the weapons. Third, cards that an earlier choice has already made useless are still dealt. Every claim in the eleven findings was checked against the code and stands. Nothing was run, so the gold shares and the Bulwark Seal's worth are hand arithmetic. The polish branch fixes only small parts: the Hollow Crown's 'completes' line, the wrong suggestion of Velocity on the results screen, and some recruit caps.

**Keep:**

- A card's before-and-after line is worked out by Player.derived, the same function the run plays by (public/js/ui/gamescreen.js:312-330, public/js/game/player.js:226-281), so relic cards are true for the hero in hand.
- Each stat has one additive sum for relics, gear and Blessings, which is then multiplied by the Armory and the hero (public/js/game/player.js:233-248): easy to predict, and nothing counts twice.
- Caps are shown where they bite: Blessing of Haste leaves the list at the 0.35 floor, and the gear screen names the cooldown cap and refuses a second copy of a power (public/js/game/game.js:919-925, public/js/ui/gear-preview.js:26).
- Rule 17 holds in code: luck touches no lord's drop, no gear rarity and no chest size (public/js/game/game.js:1803-1812, public/js/shared/items.js:170-193).
- The gear preview builds two real heroes and prints only what differs (public/js/ui/gear-preview.js:28-35), so its numbers cannot drift from the game.
- Pilgrim's Cord heals by distance walked, not by time (public/js/game/expansion-relics.js:4-10), so it rewards the genre's core verb.

### J3-01 · Greed's '+10% gold' rounds away on every 1-gold coin, and the wage, the win bonus and chest gold never see it.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: L9-07, L3-06*

Each coin is worth Math.max(1, Math.round(value x greed)). Horde and box coins are worth 1, so Greed ranks I to IV leave them at 1. Coins worth 2 (bosses, lords, thieves) first gain at rank III. Only gold piles and the Purse card get the full percentage. Chest gold, the wage (0.5 a second) and the win bonus ignore Greed. A won Veteran night pays about 3,150 gold, and Greed I adds about 50 of it, about 1.5%. On a 3:00 fall it adds 0 to 2 gold. Ea-nasir's +25% does nothing on 1-gold coins but turns a 2-gold coin into 3.

**Fix:** In Pickup.collect (pickups.js:222) and sweepLoot (game.js:2094), add value x greed to a running g.goldFrac and bank only its whole part. Then multiply chestGold by greed (L9-07's one line), or reword the row, the ring and the skull to '+10% from coins, piles and purses'. Neither change adds a Math.random call.

**Your rule:** Rule 1 (the grind is by design): Greed working as written would make the grind a little faster.

**Branch:** Same rounding at the polish branch's pickups.js:288, and its chestGold still ignores Greed.

**Correction:** Ea-nasir's perk is not lost on every coin: Math.round(2.5) is 3, so his 2-gold coins pay 50% more.

Code: `public/js/game/pickups.js:222`, `public/js/game/game.js:2094`, `public/js/game/game.js:1118`, `public/js/shared/profile.js:879-886`

### J3-03 · Echo's '+1 projectile for every weapon' skips six weapon families and seven recruits' evolved signatures, which already sit on a hard cap.

*Severity 3 · balance · confirmed · effort S · partly on branch · earlier: L1-05, L4-04*

Echo (2,500 gold in the Armory), the Echo Rune, a legendary's Echo power, the Hollow Crown and the Mirror Shard all add +1 projectile. Auras never get it, and Miasma, the Gale Horn, Grave Hollow, the Banshee Bell and the Scythe never use it. Seven recruit signatures cap their hit count, and each evolved version lands exactly on its cap: Templar 4+6=10, Trailblazer 5+2=7, Thornkeeper 3+5+4=12, Wraith 5+2=7, Praetorian 5+1=6, Seraph 4+6=10, Gravebinder 6. So from the first evolution of their signature, every +1 does nothing for these heroes, while the card still reads 'Extra projectiles 1 -> 2'.

**Fix:** Let each recruit cap grow with the hero's bonus: use MAX + p.amount in the seven Math.min lines (templar-behavior.js:45, seraph-behavior.js:35 and the others). For the six families, either give the stat a meaning or word it 'for every weapon that fires volleys'. Check the hero balance bands (tools/dps.mjs) afterwards.

**Your rule:** Rule 15 (signatures at 1.5-2.5x the shared median): lifting the caps raises evolved signatures, so recheck them against the band.

**Branch:** The polish branch raises the Trailblazer's caps (9 trips, 5 lines) and keeps the other six.

**Correction:** The Armory's Echo costs 2,500 gold, not 1,250.

Code: `public/js/game/weapons.js:33`, `public/js/expansion/weapons/templar-behavior.js:45`, `public/js/expansion/weapons/seraph-behavior.js:35`, `public/js/expansion/weapons/gravebinder-behavior.js:78`

### J3-04 · With a gear grant of +1 rank to held weapons, every weapon card shows the wrong level's text and number line, and the 8th-level card gives nothing.

*Severity 3 · bug · confirmed · effort S · also on branch*

A worn weapon grant makes each weapon fight one rank above its learned level, up to 8. The card takes its text and stat line from the learned level's row, but its numbers from the boosted levels, so the two never match. A Knight wearing it gets a first sword card that says 'Also slashes behind you' with 'Count 2 -> 2', and a second that says 'Damage +2' with 'Damage 44 -> 44 (+0%)'. The LV 8 card changes nothing, yet it must be taken, because only learned rank 8 can evolve. A quarter of legendaries carry this grant.

**Fix:** In cardChange and choiceInfo (gamescreen.js:315-321, 366), take both the text and the stat from def.levels[weapon.effectiveRank(c.level) - 2]. When the boosted rank does not change, print 'Learned rank 8: ready to evolve' in place of a number line. Show '+1 gear' beside LV on the card and in the pause menu.

Code: `public/js/game/weapons.js:116-120`, `public/js/ui/gamescreen.js:315-321`, `public/js/ui/gamescreen.js:366`, `test/expansion-gear.test.js:97`

### J3-05 · A legendary that names one relic or weapon removes it from the run's cards, so evolutions that need that relic can never happen.

*Severity 3 · design · confirmed · effort S · also on branch · earlier: L3-02, L4-05*

A quarter of legendaries name one relic. Worn, it gives that relic's rank-1 stat without a slot, and from then on it is never offered and is refused if drawn. Evolutions check only learned relics, so every weapon that pairs with it is locked out. A Knight wearing '+1 rank · Gauntlets of Might' can never make Excalibur, and so can never be offered the Phoenix Heart either. His sword card still says 'Partner missing', as if the relic could come. The gear preview says 'Its learned cap is 5', which cannot be reached while the item is worn. A named weapon he does not hold stays at level 1 all run.

**Fix:** Smallest fix: count a worn relic grant as the partner in evolvable, completesEvolution and evoState (p.passives.has(r) || p.gearRanks.passives.has(r)). Better: keep the named relic and weapon in the pool and let learned ranks stack under the grant, as effectivePassiveRank already allows. test/expansion-gear.test.js:117 pins today's rule and changes with it.

**Your rule:** Rule 16 still holds: neither fix names an unknown relic on a card.

Code: `public/js/game/player.js:206-208`, `public/js/game/game.js:734`, `public/js/game/game.js:1063-1066`, `public/js/game/game.js:775`

### J3-02 · Projectile speed and effect duration reach fewer than half the weapons, and no card or Armory row says which ones.

*Severity 2 · clarity · confirmed · effort M · partly on branch · earlier: L4-10*

Every weapon carries the hero's projectile speed and duration, but only each weapon's own code decides whether to use them. The Longsword, the Throwing Axe (its throw speed is fixed) and Consecration ignore projectile speed, along with many more. By hand count, about 19 of 46 base weapons read speed and 20 read duration. The Hourglass does not lengthen shrine buffs (always 30 s x the Lantern), power-ups or ultimates, except the Army of the Dead's knights. Projectile speed is the only stat that makes Raise Dead's skeletons faster, and no card says so. The results screen points new saves at Velocity I as the cheapest rank.

**Fix:** On relic cards and in the Armory detail panel, show which held weapons read the stat, or 'No weapon of yours uses this yet', from one table of reads per weapon kind. Reword the Hourglass to 'Pools, orbits, curses and summons last +12% longer'. Take Velocity out of the cheapest-rank suggestion, as polish ME-2 does.

**Branch:** The polish branch's results screen (ME-2) no longer suggests Velocity, but the cards are unchanged.

Code: `public/js/game/weapons.js:36-37`, `public/js/data/passives.js:14-15`, `public/js/game/game.js:2483`, `public/js/ui/gamescreen.js:1703-1717`

### J3-06 · Recruit signatures cap their reach and duration near the evolved weapon's own values, so the Giant's Belt and the Hourglass go dead right after evolution.

*Severity 2 · balance · confirmed · effort S · partly on branch · earlier: L3-08*

The Seraph's blade caps area at 2. Aureole Sundering has 1.55, so with the Armory's Reach (x1.25) the first Giant's Belt rank already passes the cap (2.13). Belt ranks 2-5 and every Blessing of Reach then add nothing to her blade. The Thornkeeper caps at 58 px (24 x 1.55 x 1.1 is 41 px), so with Reach ranks 3-5 are dead. The Wraith caps at 65 px, the Swordbearer at 52 px and the Gravebinder at 58 px. The Trailblazer keeps 3 lines, one every 0.62 s, so Runewire's 2.1 s lines are replaced before they run out and the Hourglass, her own evolution relic, adds nothing.

**Fix:** Raise the caps to what a full build reaches (Seraph area 2 to 3, 58 px to 87 px, 65 px to 98 px, 52 px to 78 px, and a fourth tripline). Or use one rule for both rosters: bend area with a square root above 1.3, which also answers L3-08. Check the balance bands afterwards.

**Your rule:** Rule 15 (signature band): bigger evolved reach raises these signatures' damage, so recheck them against it.

**Branch:** The polish branch widens the Swordbearer (40 px reach, 76 px max) and gives the Trailblazer 5 lines, but keeps the Seraph, Thornkeeper, Wraith and Gravebinder caps.

Code: `public/js/expansion/weapons/seraph-behavior.js:28`, `public/js/expansion/weapons/thornkeeper-behavior.js:38`, `public/js/expansion/weapons/trailblazer-behavior.js:10`, `public/js/expansion/weapons/wraith-behavior.js:96`

### J3-07 · Ember Heart and the Ember Crown cannot Scald a frozen foe, though cards, the Codex and the README say they do.

*Severity 2 · bug · confirmed · effort S · also on branch · earlier: L3-03, L3-12*

For cards and the Codex, the game counts the Ember Heart as fire, so a card beside Frost Nova or Rimeheart reads 'Scald: ...' and the Codex says 'Fire: Scalds the frozen'. In play, a Scald needs the blow itself to be fire. Ember Heart only lights a burn after a blow, and burn ticks are never allowed to set off a reaction. The 'lit' exception works for Combust only. So Ember Heart plus a freezer never makes a Scald, the one reaction the first review found worth building for.

**Fix:** Make it true: in Game.hitEnemy, when lit is set on a frozen non-boss foe that can react, call react(this, e, 'scald', d, o.w), as Combust does. Or make the words true: in reactionOf, use FIRE.has for Scald and keep fire() for Combust, and fix the Codex line and the comment at data/reactions.js:40.

Code: `public/js/data/reactions.js:53-58`, `public/js/game/reactions.js:24-28`, `public/js/game/game.js:1476-1487`

### J3-08 · Useless cards are still dealt: War Drum and Miser's Ring while the ultimate is locked, and 'completes evolution' lines under the Hollow Crown.

*Severity 2 · design · confirmed · effort S · partly on branch · earlier: L7-07*

A hero's ultimate is locked for his whole first run (until he has a 2:00 run) and under the Oath of Silence. Then fury never fills and the horde drops no fury orbs. War Drum still comes up as a relic card with 'Combat Fury +0% -> +7%', and Miser's Ring is still one of a trophy's three, with both its gift and its price at nothing. Under the Hollow Crown nothing can evolve, yet cards still say 'COMPLETES EXCALIBUR' and weapon cards still say 'Partner owned'. Each of the 23 heroes has such a first run.

**Fix:** In upgradePool, skip relics whose only stat is battleFury while player.ultLocked. Give trophyChoices a filter that drops misersring at that time. In completesEvolution, return null when p.noEvolve (polish already does this), and have the evolution hint say 'Sealed by the Hollow Crown'. trophyChoices draws with Math.random, so keep the same number of calls.

**Branch:** The polish branch's completesEvolution checks noEvolve, but War Drum and Miser's Ring are still dealt.

**Correction:** The Phoenix Heart is offered under the Crown only if the signature evolved before the Crown was taken, and its revive still works, so it is not a dead card.

Code: `public/js/game/game.js:410`, `public/js/game/game.js:728-738`, `public/js/data/boons.js:63-67`, `public/js/game/game.js:1043-1057`

### J3-09 · Bulwark Seal softens one heavy blow in eight seconds, about 1% of crowd damage at five ranks, against 10% per Plate Armor rank.

*Severity 2 · balance · confirmed · effort S · also on branch · earlier: L3-05, L3-11*

The Seal cuts one blow of at least 10% of max health by 8% per rank, then rests 8 s. In a crowd, a blow can land every 0.22 s, so about 36 blows go through untouched during each rest. At five ranks it saves 40% of one blow in about 37, roughly 1.1%. Rank 1 saves about 0.2%. One rank of Plate Armor cuts about 10% off every blow. The 10% test is made after Normal's and Veteran's halving, so on those tiers fewer blows count as heavy. It is worth its text only against single boss slams. This is hand arithmetic, not a measurement.

**Fix:** Shorten the rest by 1.2 s a rank (3.2 s at five), or take 4% a rank off every heavy blow with no rest. Judge 'heavy' before the difficulty halving (player.js:704). BULWARK_SEAL is in data/passives.js:3.

Code: `public/js/game/expansion-relics.js:13-20`, `public/js/data/passives.js:3`, `public/js/game/player.js:704-709`

### J3-10 · Six small card and banner untruths: Rimeheart's rest, the Lantern's elixirs, Oath of Kings, Blood Tithe, repeat shrines and luck's potions.

*Severity 2 · clarity · confirmed · effort S · partly on branch · earlier: L3-14*

(a) Rimeheart's card does not say it rests 7 s (less 0.6 s a rank), or that champions and lords are only slowed too, not just bosses. (b) The Lantern of Truth also halves elixirs, and its doubled shrines still announce 'for 30s'. (c) Under Oath of Kings the three-phase Demon Lord starts in his middle phase, not his fiercest. (d) Blood Tithe takes a fifth of full health but never the last point, so at low health it is nearly free. (e) A second shrine of the same kind restarts the timer instead of adding to it. (f) Luck raises only rare box finds, so at x2.25 luck potions fall from 33% to 27% of box loot and Cursed Skulls nearly double.

**Fix:** (a) add 'Rests 7s' to the card. (b) say 'potions and elixirs heal half' and build the banner from 30 x shrineMul. (c) put the Demon Lord in phase 2 under Kings, or reword the oath. (d) say 'a fifth of your full health'. (e) in addBuff, add the new time to what is left. (f) say 'rare finds' on the Clover.

**Your rule:** Rule 17 (crypt loot is pure RNG) is untouched: (f) concerns field boxes.

**Branch:** On the polish branch a second shrine keeps the longer timer, but it still does not add; the other five are unchanged.

Code: `public/js/data/passives.js:26`, `public/js/game/pickups.js:242`, `public/js/game/bosses.js:351`, `public/js/game/game.js:185-200`

### J3-11 · Owner's call: a legendary's grant can give any hero another class's signature weapon, or a weapon the save has not unlocked yet.

*Severity 2 · owner-question · confirmed · effort S · also on branch*

A legendary that names one weapon draws it from every unevolved weapon, signatures included, with no check of the wearer or the save. Worn, the weapon fires beside the hero at level 1 all run, outside his slots. The test's own example is a Knight raising the Necromancer's dead. Level-up cards keep to the hero's own signature plus shared weapons, and eleven shared weapons stay hidden until their milestones, yet the item prints the weapon's name and it shows up on the field. About half of single-weapon grants name another hero's signature.

**Fix:** If rule 15 holds everywhere, draw the named weapon from weaponsFor(hero) when the hero is known (rollItem already takes hero, items.js:207), and skip weapons the save has not unlocked. If cross-class weapons are wanted, say so on the item ('fights beside you at rank 1') and keep them. test/expansion-gear.test.js:109-120 uses Raise Dead on a Knight.

**Your rule:** Rule 15 (one signature per hero, no shared copies of signatures): the case for leaving it is that a legendary is rare and a borrowed signature at level 1 is a small, fun treat.

Code: `public/js/shared/items.js:98`, `public/js/shared/items.js:207-213`, `public/js/game/game.js:580-583`, `test/expansion-gear.test.js:109-120`

**Same mechanism:** J3-04, J3-05 and J3-11 share one mechanism: gear rank grants (items.js:207-213, effectiveRank, gearRanks in the card pool). · J3-03 and J3-06 share the recruit-signature hard caps in public/js/expansion/weapons/*-behavior.js, which L1-05 and L4-04 also touch. · J3-01 extends L9-07 (chest gold ignores Greed) and L3-06 (Purse card). · J3-05 is a gear-made case of L3-02 and L4-05 (silent evolution dead ends). · J3-06 is the recruit half of L3-08 (area stacking without limit on the original heroes' fields). · J3-07 is in the same family as L3-03 (Hellfire is not fire) and L3-12. · J3-08's Oath of Silence half touches L7-07.

## Benchmark against the genre · 6/10

Set beside the genre, Forest Survivor is ahead where it reports a run. The results of a fall, honest cards, boss trophies and unlocks told in the run are better than most rivals. Its skeleton is at par: one press to a first run, a 15-minute night, chests, an Armory that refunds. It falls behind where the genre holds players. Normal, the tier every new save starts on, walks at 63.5 px a second, so the hero needs about 10 s to cross the screen (7.1 s on Veteran). The relic limit, the evolutions found, the map above ground and the distance to the next goal are all known to the code and never shown. All eleven findings stand at least in part. Two have numbers to correct: Records already shows 'Heroes recruited 1/23', and the win counts for Normal come from bot runs on the polish branch, not on main. Most fixes are under an hour. J4-01 and J4-04 are questions for the owner, not defects.

**Keep:**

- BEGIN ADVENTURE: one press from the title to a first run on a fresh save (public/js/ui/screens.js:273-280).
- The results of a fall: damage by weapon, wounds by source, the killer named and a bar to the next hero (public/js/ui/gamescreen.js:1855-1864, 1924-1941, 2276-2288).
- Unlocks told the moment they are reached and granted on a win, a fall or a quit (public/js/game/game.js:2590-2597, 2700-2715).
- The hero's own weapon dealt first: weight 6, and certain after two screens without it (public/js/game/game.js:127-130).
- Boss trophies: three priced boons or none, the best decision in a run (public/js/data/boons.js).
- The run pauses itself when the window is left, with held keys let go (public/js/engine/input.js:196-210).

### J4-01 · Normal, every new save's first tier, moves the hero at 63.5 px a second: about 10 seconds to cross the screen.

*Severity 3 · owner-question · partly · effort M · also on branch · earlier: L2-01, L2-07, L4-09, L7-02; L1-06, L5-04, L6-13; FH-12, PD-6 on the branch*

A new player starts on Normal. There the Knight walks 70 x 1.067 x 1.518 x 0.56 = 63.5 px a second. Crossing a 640 px view at 1080p takes 10.1 s, against 7.1 s on Veteran and 5.7 s on Elite. The slowness is the owner's '30% slower' of 23 October. Shots, gusts and the crowd's 40 px/s push are not slowed with the hero, so the slow pace also feeds L1-06, L5-04 and L6-13. In fresh-save bot campaigns on the polish branch, the first won night came on run 44-48. No campaign has been run on main.

**Fix:** An owner question. Name the run on which a new Normal save should first win, and say whether Normal's kindness should come from slowness. The levers: NORMAL.pace in data/difficulty.js:118 (0.56 to about 0.68), steadyMore 3 in shared/population.js:21, and the Normal-only boss factor (FH-12 / PD-6). Set the values with a bot campaign on main, not on the branch.

**Your rule:** Rule 1 (the grind is by design) and the owner's Normal of 23 October ('30% slower'): the pace is his decision; this only asks how long the grind should be.

**Branch:** Same 0.56 pace and the same tripled stream on the branch.

**Correction:** The 44-48-run first win and the 1-in-235 Normal record come from bot runs on the polish branch's balance, not on main's. 'Main's balance data is unchanged since' was not checked. The genre tempo figures are from the reviewer's memory.

Code: `public/js/data/difficulty.js:110-122`, `public/js/data/difficulty.js:149-153`, `public/js/shared/population.js:19-22`, `public/js/game/player.js:18`

### J4-02 · Nothing in a run shows the three relic slots, or warns when a card would take the last one.

*Severity 3 · clarity · confirmed · effort S · also on branch · earlier: L3-02, L8-03*

A new save has 3 relic slots. On the Knight's first level-up the pool holds 4 shared weapons, 6 relics and his Longsword (weight 6). At least one NEW RELIC card shows on 82% of first screens. A player who takes what is new fills all three slots in a few levels, and with them his first evolution's partner. The HUD plates show relics only once held. The pause column reads POWERS with no count, and every such card says NEW RELIC. The only warning is one Codex line.

**Fix:** Head the pause column 'RELICS 2/3' and move blessings, boons and buffs under POWERS (ui/gamescreen.js:1626). In choiceInfo, tag a card that fills the last free slot LAST RELIC SLOT or LAST WEAPON SLOT (ui/gamescreen.js:369, 376, against g.maxRelics and g.maxWeapons). Leave the HUD's plates as they are: test/hud.test.js:360 pins them.

Code: `public/js/game/game.js:731-737`, `public/js/ui/gamescreen.js:376`, `public/js/ui/gamescreen.js:1626-1627`, `public/js/game/loadout.js:29-34`

### J4-03 · The save records 54 evolutions, but no page, count or record row ever lists the ones found.

*Severity 3 · content · confirmed · effort M · partly on branch · earlier: L3-02; WB-8 and CB-5 on the branch*

Each evolution made is kept as a bit in the save: 54 in all. Rule 16 turns each one into a discovery. The game uses that knowledge only to name the relic on a card and in one Codex line under the base weapon. The Codex has three tabs: WEAPONS, RELICS and ULTIMATES. An evolved weapon has no tile, and a relic's tile never says what it evolves. Records has no evolution row. The chest's EVOLUTION! screen marks the moment, but afterwards nothing keeps a list. This matters most to players at 3 to 20 hours.

**Fix:** Add a fourth Codex tab, EVOLUTIONS n/54. Give one tile per PROGRESS.evolutions entry: its icon, name and recipe once made, a dark '???' under the base weapon before. Add 'Evolves the Longsword' to a relic's tile once known, and an 'Evolutions found' row in Records. Copper evolutions are random (evo.random), so they need their own wording.

**Your rule:** Rule 16 is kept: nothing is named before it has been made once.

**Branch:** CB-5 (e9b6249) stamps NEW DISCOVERY in the chest and tells RECIPE LEARNED on the results; no page and no count.

**Correction:** 'Nothing ever says a recipe is now known' overstates it: the chest's EVOLUTION! screen shows the new weapon. What is missing is any record afterwards.

Code: `public/js/shared/progress.js:126-131`, `public/js/shared/profile.js:413-428`, `public/js/ui/screens.js:738`, `public/js/ui/menu-copy.js:74-81`

### J4-04 · After the 66,530-gold Armory, gold buys almost nothing, and the hero line can be advanced only by playing its newest recruit.

*Severity 3 · owner-question · partly · effort M · also on branch · earlier: L4-01, L7-03, G11, ME-11*

Gold buys Armory ranks (66,530 in all), identification (10 gold more each time) and gear transfers. Oaths pay only more gold, up to x2.4. The hero line opens one hero at a time, by a single run with the hero just before him: 130 minutes of bars over at least 21 runs. The next recruit's card shows only HERO LOCKED. The numbers are right. Selling recruits for gold is a design proposal on the chain the owner holds (G11). The owner's loot branch (28 Nov) already adds a gambler and a shared purse.

**Fix:** For the owner: a RECRUIT, N GOLD button on the next recruit's card (ui/hero-selection.js:154), validated like an Armory purchase (shared/profile.js:719-731). At N = 150 gold a minute of bar, the whole line costs 19,500 gold. Settle this with the loot branch's gold sinks first, so that gold is not given two new uses at once.

**Your rule:** G11 (the unlock chain) is held for the owner, and his 28 November loot branch already answers late gold with a gambler; leave it until he rules on both.

Code: `public/js/shared/profile.js:98-121`, `public/js/shared/profile.js:1136-1137`, `public/js/expansion/roster.js:17-43`, `public/js/ui/hero-selection.js:154`

### J4-05 · Above ground Tab and M do nothing: the map opens only in crypts and the Dungeon Run, though the Controls page lists it unconditionally.

*Severity 3 · design · confirmed · effort M · also on branch · earlier: L6-01, L6-06*

The map key is read only on a Dungeon floor or inside a crypt, and only the Dungeon world can draw a map. The Controls page still says 'Map: Tab / M' with no condition. In Survival and Ranked the player has only edge arrows to shrines within 2,400 px, crypts, chests, the stall and the boss. None of the arrows shows a distance. Each map's layout is fixed by its seed, and every ground can already list its shrines and crypts. The player meets this on every night, most on the Sunscorch, whose first crypt is 77-82 s' walk away (L6-01).

**Fix:** Give the surface worlds a drawMinimap as game/dungeon.js:1816 has. It should show the hero, the roads or lane, shrines by type (used ones dim), crypt doors, the boss, chests and the stall, with the scale given in seconds of walking. Open it with Tab or M, or from the pause. Until then, make the Controls line say 'in crypts and the Dungeon'.

**Your rule:** Rule 13 is kept: the map shows only on request, nothing joins the standing HUD.

**Correction:** test/hud.test.js:433 only stubs drawMinimap to test the HUD's hook. It does not ask for a surface map.

Code: `public/js/ui/gamescreen.js:150`, `public/js/game/hud.js:603`, `public/js/game/hud.js:1406-1412`, `public/js/ui/screens.js:1276`

### J4-06 · After a fall, the results never say how much health the boss had left, or that a weapon was one chest from evolving.

*Severity 3 · ux · confirmed · effort S · also on branch*

When he falls to a boss, the player learns the time, kills, killer and wounds. He does not learn that the Butcher had 9% left. Game.boss holds that at the moment of the fall. A log of every boss's arrival, level, health and kill time is kept on the result, but no screen reads it. The boss bar is hidden whenever the boss is off screen, so in a scrum the player often never saw it. The game also knows each frame which weapons stand ready to evolve (evoReady), and the results do not say so. Early saves meet this on most runs, which end near the 4:30 boss.

**Fix:** In Game.finish (game/game.js:2763-2786), keep bossLeft (the name and hp / maxHp of a standing boss) and evoReady (the weapon names) on the result. In the fall's notes, add 'The Butcher: 38% of his health left' and 'The Longsword was ready to evolve: it wanted only a chest' (ui/gamescreen.js:2086-2104). Nothing touches the HUD.

**Your rule:** Rules 13 and 16 are kept: nothing is added to the HUD and no evolved form is named.

**Branch:** HR-9 on the branch shows the bar while the boss is off screen; the results are unchanged.

**Correction:** The bar's off-screen guard is at hud.js:990, not hud.js:303.

Code: `public/js/game/game.js:1336`, `public/js/game/game.js:2763-2786`, `public/js/game/hud.js:990`, `public/js/ui/gamescreen.js:2086-2104`

### J4-07 · Every goal is set in minutes survived, but a Survival run only shows minutes left, so a near goal is invisible.

*Severity 2 · clarity · confirmed · effort S · also on branch · earlier: L7-14, MO-10*

The top clock and the pause's 'TIME LEFT 07:18' count down from 15:00. Every goal counts up: 'Survive 5 minutes with the Knight to unlock the Ranger', 'Survive 4:00 in one run', the ultimate's 2:00. A goal reached gets a banner. A goal 25 s away gets nothing during the run. A player at 10:25 on the clock must work out for himself that he is 25 s from a new hero. The results show it only after the fall: '04:31 of 05:00 · 29 s from the Ranger'. Every new player chasing the Ranger meets this.

**Fix:** Keep the clock and the pinned pause line (test/hud.test.js:270-293). Add one line under it on the pause panel: 'NEXT: the Ranger at 05:00 survived · 0:25 to go'. Take it from g.unlocks and the nearest time lock in g.locks (game/game.js:277, 320). A banner at 30 s is the owner's call.

**Your rule:** Rule 13 is kept: the top HUD stays a bare clock.

Code: `public/js/game/hud.js:324-327`, `public/js/ui/gamescreen.js:1598`, `public/js/ui/ladder.js:30`, `public/js/game/game.js:277`

### J4-08 · A fall cannot be cut short: 3.55 seconds of the death scene read no key, then the results need several presses.

*Severity 2 · ux · confirmed · effort S · partly on branch · earlier: L7-06, L9-05; MX-1, MX-4 on the branch*

In the dying state only the timer runs: 3.55 s for a staged fall, 2.8 s for the others, longer for Ea-nasir, whose soul walks off screen. A press first counts 0.3 s after the results open, and only to show the full tally. The buttons wake after a 1 s lock. Then RETURN TO CAMP, PLAY and BEGIN. On main the focus bug (MX-1) adds presses and can drop a Ranger player onto the Knight on Normal. A new save meets this some forty times before a first win.

**Fix:** In GameScreen.frame (ui/gamescreen.js:145-171), once the dying state has played 1 s, let Enter, a pad's A or a click call game.finish(false). Never Space, the ultimate's key. test/ending.test.js:77 still holds, because the fall plays in full when nothing is pressed. Merging the branch's MX-1 fix removes the extra presses.

**Your rule:** Rule 19 is kept: no TRY AGAIN, the walk through camp stays; only the wait becomes skippable.

**Branch:** MX-1 and MX-4 (44747dc) cut the retry to three presses; the fall itself still cannot be cut short.

**Correction:** The first press that counts comes about 3.85 s after the blow (show-all after 0.3 s), not 4.55 s. Only the buttons wait the full 1 s.

Code: `public/js/game/game.js:78-79`, `public/js/game/game.js:2926-2932`, `public/js/ui/gamescreen.js:1883`, `public/js/ui/gamescreen.js:2057-2061`

### J4-09 · After 'Dawn breaks!' nothing is swept in: the player walks for loose gems and coins, and what is left at FINISH is lost.

*Severity 2 · feel · confirmed · effort S · also on branch · earlier: L9-08; BS-3 on the branch*

A won night burns the horde over 5 s and leaves the field cleared under 'Collect loot, then finish to bank rewards'. Pickups behave as in the fight: pulled only within the 42 px magnet, a box's loot never. Only a Dungeon Run win sweeps the floor. In Survival, FINISH pays the chests already queued and nothing still on the ground. Up to 380 gems may lie about. Each still gives experience, so the walk opens card screens for a build that will not fight again (L9-08). The coins lost are few, but every won night ends in this chore.

**Fix:** When the state turns cleared (game/game.js:2989), mark every gem, coin and gold pile pulled, read at game/pickups.js:185. Pay gems as gold, as L9-08 proposes, so no card screen follows. Leave chests, gear, the trophy and box loot to be walked to. FINISH stays a deliberate press (test/level-completion.test.js:86).

**Your rule:** Rule 5 is kept: a box's loot is still not pulled.

**Branch:** BS-3 stages the sunrise but sweeps no loot.

Code: `public/js/game/game.js:2974-2991`, `public/js/game/game.js:2772-2779`, `public/js/game/pickups.js:182-185`

### J4-10 · The mouse cannot move the hero: a left press does nothing in play and the right button is never read.

*Severity 2 · accessibility · confirmed · effort S · also on branch · earlier: L8-08, L6-08*

In play, direction comes only from the keys, a pad's stick or the touch stick. The touch stick starts only on touchstart. A mouse press sets mouse.down and nothing reads it in the field. The right button sets mouse.rclicked, and no file reads that either. Menus, cards, the Armory and the results all take clicks, so a visitor can click his way into a run and then cannot move. This hits one-handed players, laptop players and the itch visitor who clicks the canvas first, in every mode.

**Fix:** In input.axis (engine/input.js:92-120), when no key, pad or touch stick gives a direction and the left button is held in play (joystickEnabled), steer toward the pointer from the view's centre. Reach full speed past 18 UI px, as the touch stick does. Let a right click raise 'ult' in the field and 'strike' in a crypt through input.virtual. Add one line to the Controls page.

Code: `public/js/engine/input.js:92-120`, `public/js/engine/input.js:219-233`, `public/js/engine/input.js:241-258`

### J4-11 · The hero screen says '1 RECRUITED' with no total, and the demo promises 'more heroes' without a number or a link.

*Severity 2 · content · partly · effort S · also on branch · earlier: L4-01, L7-05, L8-14*

The hero screen, where every run after the first begins, reads '1 RECRUITED' and lists the recruited heroes plus the next one. The total of 23 shows only in the JOURNEY dialog and on Records' OVERVIEW tab. In a demo build, ABOUT THE DEMO ends 'The full game adds more heroes, four more Survival lands...' with no hero count and no address. Once the demo is won, its line becomes 'Demo mastered!' and points nowhere. DEMO is false in the repository, so the demo part matters only for itch builds.

**Fix:** Print '1 OF 23 RECRUITED' at ui/hero-selection.js:211. In the demo, print '3 OF 23 · 20 MORE IN THE FULL GAME'. Give DEMO_DETAILS the numbers (shared/demo.js:25-30). Keep one STORE_URL constant that ABOUT THE DEMO and the 'Demo mastered' line (ui/ladder.js:28) open in a new tab once a store page exists.

**Branch:** The branch has no demo build; its header reads the same.

**Correction:** 23 does not appear only in the JOURNEY dialog: Records' OVERVIEW also shows 'Heroes recruited 1/23' (ui/screens.js:1063).

Code: `public/js/ui/hero-selection.js:209-211`, `public/js/shared/demo.js:25-30`, `public/js/ui/ladder.js:28`, `public/js/ui/screens.js:1063`

**Same mechanism:** J4-01 shares its mechanism with L2-01, L2-07, L4-09 and L7-02 (the Normal curve and gates), and the pace link with L1-06, L5-04 and L6-13. · J4-02 and J4-03 both come down to evolution state the game holds but does not show; both extend L3-02. · J4-06 and J4-07 are the same near-miss gap: how close a run came, known to the game and not told (during the run for J4-07, after it for J4-06). · J4-08 extends L7-06 and L9-05 (the fall is banked only after the death scene). · J4-09 extends L9-08 (the cleared state still deals cards). · J4-04 extends L4-01, L7-03 and the branch's ME-11; J4-11 touches the same hero-screen rows as L4-01, L7-05 and L8-14.

## Agency: what the player decides · 5/10

The facts behind this journey are mostly right, but it reaches further than the code supports in places. Up to the last real card the night asks many small questions. After it, the asking falls to trophies, merchants and a lit ultimate. Every detour (start crypt, thief, chest) has one clear answer, and a shrine works only once. The Ranger is the one hero whose steering decides every kill. The Knight's blade asks for one side-on habit that his cards describe badly. The recruits' step-here ideas (the Templar's seal) are hard to see and pay little. Several findings repeat first-pass ids (L3-01, L5-07, L1-07, L4-03, L6-09). The new, solid points are the bot's cooldown reading and 24 headings, the lost keyboard diagonal, the box arithmetic and the seal drawn under the horde. The Bloater's cost to a blade is the owner's intent, not a defect.

**Keep:**

- The Hunting Bow as it is: straight, aimed by walking, the aim kept while she stands (game/weapons.js:446-451, game/player.js:534-537).
- Set pieces warned 2 s ahead with their side (game/events.js:6), so reading the arrow is enough to step out of a swarm's lane.
- Boss trophies: three priced boons and TAKE NONE (game/game.js:1126-1131), the one late prompt with more than one good answer.
- Box loot tossed 26 px to one side and never pulled (game/game.js:181, 1693-1709): a small detour every few seconds.
- Fury from wounds (game/player.js:711), so the orb is often full when the hero is in trouble.
- The spawner reads the last step: the boxes, the merchant and part of the stream come from ahead (game/spawner.js:560, game/game.js:1146-1148).

### J5-01 · Once the build is full the night asks little, every detour has one right answer, and each shrine works only once a run.

*Severity 3 · design · partly · effort M · also on branch · earlier: L3-01, L2-03, L3-07, L6-02, L6-10*

After the last real card (about 5:00 on a new Veteran save) the late night offers few choices: 3 trophies, 4 merchants, set pieces, ultimates and chests that pick for themselves. The start crypt, the thief and a Treasure Map chest are always worth taking. A shrine is spent for good on first touch (useShrine sets used, and forest.js remembers it by key), so in the Darkwood the nearest unused ones end up 1,900-2,200 px away. Monsters left more than 544 px behind are deleted with their soul gems' worth. The overall point is mostly a repeat of L3-01 and L2-03.

**Fix:** Smallest new part: let a used shrine wake again after 180 s. Store the time in useShrine (game.js:2481), clear s.used in the shrine loop (game.js:3050-3053), and keep a key-to-time map in place of forest.js usedShrines. Edge arrows (hud.js) then come back on their own. Check the Abyss, which already has about eighteen shrine arrows (L6-06).

**Correction:** Most of the 'nothing to decide' case is L3-01 (filler levels) and L3-07 (merchant). Only the one-use shrine and the deletion of the left-behind stream are new.

Code: `public/js/game/game.js:2480-2490`, `public/js/game/forest.js:245-256`, `public/js/game/game.js:3050-3053`, `public/js/game/game.js:832-834`

### J5-02 · The bot that sets hero balance reads every weapon's cooldown and steers in 24 headings, which no keyboard player can do.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: L4-08*

Hero health is cut until the tactician bot loses a Normal night without the Armory and wins it with the Armory full. That bot is handed each weapon's cooldown (driver.js:223). In the last 0.14 s before a blow it turns a directional hero toward the nearest foe, and it picks from 24 headings. In the field a player sees no cooldown at all: the READY bar is drawn only in crypts. Keys give 8 headings. This weighs most on the Ranger and on the nine blade heroes. The polish branch cut the Ranger from 104 to 70 health on this bot's results.

**Fix:** Either show the player the bot's information or take it from the bot. For the first, draw a 1 px line under the hero's health bar (hud.js:1296-1305) that fills with the main weapon's cooldown, as the crypt's bar does (hud.js:1325-1328). For the second, give the tactician 8 headings and no cd. Re-measure the ten directional heroes before the branch's 70-health Ranger is merged.

**Your rule:** Rule 13 limits only the top HUD, and rule 12 forbids an outline. A line under the hero's own bar touches neither.

**Branch:** The branch's tactician is the same, and its Ranger is already at 70 health and a 0.8 s bow.

**Correction:** The aim is a +1.2 weight among danger costs, not a guaranteed turn, so the bot does not always 'flick' onto the foe.

Code: `public/js/bots/tactician.js:29`, `public/js/bots/driver.js:223`, `public/js/game/hud.js:1307-1329`, `public/js/data/heroes.js:13-22`

### J5-04 · Boxes give more potions and fury than anything else, yet three in four are empty and nothing shows which ones hold loot.

*Severity 3 · design · confirmed · effort S · also on branch · earlier: L8-11, L1-07*

A site of 2-5 boxes comes every 5.3-8.7 s ahead of a walking hero, about 30 boxes a minute. Three in four hold nothing. Of the rest, a third hold a potion and a third a 40-fury orb. Breaking every box would give about 2.5 potions and 100 fury a minute. All the horde's kills together give at most 30 fury a minute. No weapon aims at a box, so the hero must steer through them. Barrels, crates, urns and lanterns all look equally empty, so a new player learns to ignore them. The balance bot never goes for a box.

**Fix:** In breakProp (game.js:1655), let an urn always hold something and a barrel, crate or lantern hold one time in sixteen. Urn sites are 20% of sites (spawner.js:562-563), so the total stays at about one box in four, with the same single roll. Add L8-11's hint, and correct README.md:203 ('half of them hold nothing').

**Your rule:** Rule 5 and the 14 November 'one box in four' are kept as totals. The owner may still want every box to feel the same.

Code: `public/js/game/game.js:175-181`, `public/js/game/game.js:1649-1673`, `public/js/game/spawner.js:556-575`, `public/js/data/waves.js:198`

### J5-03 · The Shaman meant to be 'killed first' walks in the slow class at the back, and nothing lets a player single it out.

*Severity 2 · design · partly · effort S · also on branch · earlier: L5-07, L5-13*

The Shaman and the Bloater walk in the slow class (0.7 of the bare Knight) and the Shieldbearer in the steady class. So they trail the rats, wolves and goblins they come with. No starter weapon of the Knight, the Ranger or the Templar can pass over the front rank to reach them. Their numbers also outgrow the README's 'a few of each'. On Veteran at 10:30 the stream is about 68 a second, so each kind comes at roughly 1.5-3 a second. The Bloater's gas biting a melee hero is intended: pressure.js says 'a blade swung at it in the crowd costs'.

**Fix:** In shamanAI (pressure.js:67-71), a Shaman struck a moment ago (e.flash > 0, set at game.js:1439) loses its next rally: rallyT = max(rallyT, 2). Or move PACE_OF.shaman to 'quick' (enemies.js:126). A test pins the pocket weights at no less than the Cultist's (waves.js:8-10), so change the README's 'a few' rather than the weights.

**Branch:** The branch adds GAS.arm 0.5 s before the Bloater's first bite and leaves the Shaman as on main.

**Correction:** The Bloater's cost to a blade is the owner's stated design, not a defect. The pocket minutes are phase minutes (1.4 a real minute), so the shares quoted are slightly off.

Code: `public/js/game/pressure.js:67-82`, `public/js/game/enemies.js:119-127`, `public/js/data/waves.js:8-21`, `README.md:148`

### J5-05 · A full fury orb wastes every kill, wound and orb that would fill it, so pressing the ultimate as soon as it lights always wins.

*Severity 2 · owner-question · partly · effort S · also on branch · earlier: L1-07, L1-03, L4-03*

addFury stops at 100 (player.js:802). While a full orb waits, kill fury, wound fury and picked-up 40-fury orbs are all lost. Set pieces come at fixed times and are warned only 2 s ahead, and the ultimate's damage is flat (L1-03). So keeping it for later rarely pays, and the right play is to press when it lights. The bot's quick press is only a test setting, not something the player meets. The orbs lost at full are L1-07, and Arrow Storm's random targets are L4-03.

**Fix:** Let the orb hold two charges: cap 200 at player.js:802, take 100 per press (player.js:672-675), and show a second pip on the HUD orb. The orb then fills at about 30 a minute from kills. Do this with L1-03's damage scaling, or holding a charge still pays little.

**Your rule:** The owner's note of 16 October (player.js:46-48) says the orb 'should not be permanently ready'. A banked charge would keep one ready most of the night.

**Correction:** The bot pressing at once is a test setting and not a player-facing defect. The wasted-orb part repeats L1-07.

Code: `public/js/game/player.js:46-48`, `public/js/game/player.js:798-805`, `public/js/game/pickups.js:267-274`, `public/js/game/events.js:6`

### J5-06 · Only 3 of the 23 shared weapons follow the way the hero faces or walks; the rest pick their own targets.

*Severity 2 · design · partly · effort M · also on branch · earlier: L3-12, L5-07*

Only three shared weapons take a direction from the hero: the Throwing Axe (the side he faces), Caltrops (behind his last step) and the Gale Horn (a cone ahead). The others hit the nearest, the toughest, a random foe on screen, or ring round him. On a full build of the signature and five shared weapons, aiming therefore steers mainly the signature. Where the hero stands still matters for the rings and for 'nearest'. So the claim that steering points one weapon in six is too strong. The Knight's evolved blade still cuts only left and right, at 0 and ±31.5 degrees.

**Fix:** Have four 'nearest' weapons rank foes ahead of his last step first: Arcane Ray (weapons.js:968), Chain Lightning (664), Bramble (920) and the Flask (567-568). Add a card line saying 'toward the way you walk'. This adds no new dice, but which foe is nearest-first changes, so seeded replays will shift.

**Your rule:** Rule 6 holds (no weapon turns him). Rule 15: the bow stays the only weapon that flies where she walks.

**Correction:** Where the hero stands still aims the 'nearest' weapons and the rings, and data/weapons.js:686 is the Whirlwind's line, not Stormstring's.

Code: `public/js/game/weapons.js:538`, `public/js/game/weapons.js:567-568`, `public/js/game/weapons.js:968`, `public/js/game/crowdfx.js:22-31`

### J5-07 · The Knight's blade cuts only left or right, but his cards say 'in front' and 'behind', and the first run skips the screen that explains it.

*Severity 2 · clarity · confirmed · effort S · also on branch · earlier: L6-09*

The Longsword swings straight out to the side the sprite faces, in a 45 degree arc. A second slash cuts the other side. The card reads 'A quick, short steel cut at everything in front of you', and level 1 adds 'Also slashes behind you'. A player walking north takes 'in front' to mean north. The true line ('Slashes left or right, toward the side you face') is only on the hero screen. Begin Adventure skips that screen on a first run (screens.js:274-276), and the in-run hints say only 'Keep moving'. On the Sunscorch's east-west lane the habit works anyway; on the Frostfell it does not (L6-09).

**Fix:** data/weapons.js:52: 'A quick steel cut to the side you face, left or right.' data/weapons.js:55: 'Also cuts to your other side.' Move FIELD_TARGETING (ui/hero-selection.js:59-83) into data, and let the 'weapons' hint (hints.js:31) show the hero's line when no firstChoice is set. Check tests that pin the card text.

**Your rule:** Rule 6 (sideways only, 45 degrees) is kept. Only the words change.

**Correction:** 'In front' is not false for the sprite's facing, only misleading, so severity 2 rather than 3.

Code: `public/js/data/weapons.js:52-55`, `public/js/ui/hero-selection.js:59-61`, `public/js/ui/screens.js:273-281`, `public/js/game/hints.js:28-31`

### J5-08 · The run never teaches that a tap aims the Ranger's bow and standing keeps it; its only movement hint is 'Keep moving'.

*Severity 2 · clarity · partly · effort S · also on branch · earlier: L4-08*

Arrows fly along the hero's last heading. A one-frame tap turns the bow with almost no travel, and standing keeps the aim. Inside a run, nothing says so. The movement hint tells every hero 'Keep moving: the horde closes in', and the bow's card says 'Looses arrows straight ahead'. A Ranger who walks away from the pack hits nothing behind her. A pack lined up and then faced loses up to six foes to each arrow. The hero screen does say 'Fires along your last movement direction', and the Ranger is always picked there.

**Fix:** For heroes whose signature fires the way they face, the 'weapons' hint (hints.js:31) reads 'Tap a direction to aim. Stand, and you keep it.' Make the 'move' hint's second line (hints.js:28) hero-neutral. Optionally show the crypt's aim chevron (hud.js:1331-1338) for the first minute of her first run.

**Your rule:** The bow stays straight and aimed by walking (the owner's weapon model).

**Correction:** The hero screen does state her aim rule, and the Ranger can only be chosen through that screen.

Code: `public/js/game/hints.js:28-31`, `public/js/game/player.js:529-537`, `public/js/game/weapons.js:446-451`, `public/js/data/weapons.js:122`

### J5-09 · On keys a diagonal aim is lost on stopping: whichever key lifts last turns the bow straight up, down, left or right.

*Severity 2 · feel · confirmed · effort S · also on branch*

The aim is set from the key axis in every frame where a key is held (player.js:534-537). Each key leaves the held set on its own keyup (input.js:195). If W and D are lifted more than one frame apart (16.7 ms at 60 Hz), one frame has a single key held. The aim snaps to a straight direction, and standing keeps it. Most two-finger releases are that far apart. A Ranger on a keyboard stopping to shoot diagonally usually fires straight instead. The same aim places Caltrops, the next jolt and the merchant's stall.

**Fix:** In Player.update, remember the last two-key aim. If the axis drops from two keys to one and then to none within 0.08 s, restore that aim. It needs two fields on the player and no Math.random, so seeded tests keep their dice. A stick and touch are unaffected.

Code: `public/js/game/player.js:499-537`, `public/js/engine/input.js:92-102`, `public/js/engine/input.js:195`, `public/js/game/weapons.js:446-451`

### J5-10 · The Templar's gold seal is drawn under the horde, lasts 0.88 s on a 6 px spot, and gives back only 0.36 s.

*Severity 2 · feel · confirmed · effort S · also on branch · earlier: L5-01*

The ward is laid at the nearest foe within 33 px on the side the Templar faces. It lasts min(dur, 1.9) = 0.88 s and cuts 5 foes. Stepping within 6 px of its centre gives back 30% of the 1.2 s cooldown: 0.36 s, which raises his ceiling from about 4.2 to 6.0 foes a second. The ward is painted in drawGround, before pickups, shadows and the horde (game.js:3369-3370). So the seal sits under the foe standing on it. Every Templar player meets it, and the reward rarely pays for stepping into the pack.

**Fix:** Draw the seal over the crowd, as drawHero redraws the hero's ground ring (game.js:3662). Let the ward last until the next swing is due (dur = the weapon's cooldown), and widen SEAL_REACH from 6 to 10 px (templar-behavior.js:8). This fits on top of the branch's HB-2 Templar.

**Branch:** The branch reworked the Templar's charges and aim but left SEAL_REACH 6, the 1.9 s cap and the ground layer as on main.

**Correction:** He does not have to leave and come back: leftSeal starts true whenever he stands more than 6 px from the ward, so one step onto it is enough.

Code: `public/js/expansion/weapons/templar-behavior.js:8`, `public/js/expansion/weapons/templar-behavior.js:41-49`, `public/js/expansion/weapons/templar-behavior.js:83-92`, `public/js/game/game.js:3369-3370`

**Same mechanism:** J5-01 repeats L3-01 (filler levels), L2-03 (card screens) and L3-07 (merchant), and adds the one-use shrine. · J5-03 shares the Shaman mechanism with L5-07, and J5-10 shares 'painted under the horde' with L5-01. · J5-05 shares the full-orb waste with L1-07 and the flat damage and random Arrow Storm with L1-03 and L4-03. · J5-07 extends L6-09 (the Knight's blind wedges on the Frostfell). · J5-02, J5-08 and J5-09 share one mechanism: the bow follows the last heading, which the player cannot see timed, is not taught, and loses its diagonal on keys. All three extend L4-08.

## Journey: the Dungeon Run and a crypt by hand · 5/10

The Dungeon Run works but has two lengths that nothing on screen tells apart. A player who never strikes the frozen guardian waits the full 4:00, 4:30 and 5:00 on the three floors. A player who strikes it breaks the seal in one to two minutes, because on Veteran the kill half fills in 36 s on floor 2 and 17 s on floor 3. Crypts in Survival are the stronger half of this journey: the Ranger's hand-struck bow, the lords as set pieces and the night set aside whole all hold up in the code. For a sword hero a crypt lord's enraged volley cannot be side-stepped at blade reach (the same mechanism as L5-02), and late in the night the sleeping packs carry more health than the lords they guard. Guardians on a Dungeon floor walk through rock where the hero's shots cannot reach them, while their own novas, slams and meteors still land. The traps, the tier-blind kill goal and the missing best time are smaller costs.

**Keep:**

- The thaw's own show: ice chips and a drop of meltwater on every blow, the frost thinning with the percentage, then a burst, a white flash and the full arrival (public/js/game/dungeon.js:1076-1098, 1124-1153). Add a number to it and keep the picture.
- The arrival charge on floors 2 and 3: on Veteran 243 or 597 monsters come within the first second and a half of play (public/js/game/spawner.js:181-190, 252-256). It is the mode's best beat.
- Nothing is lost at the stairs: gems become experience, and gold, the chest, the trophy and the elixir come along (public/js/game/game.js:483-486, 2086-2104).
- A crypt sets the night aside whole: the horde, the boss, the thief, the weather and the warnings wait exactly as he left them (public/js/game/game.js:1961-1998, 2047-2069).
- The Ranger's hand-struck bow aims itself at the nearest foe in sight within 230 px and repeats while the key is held, so for her a lord is a short strafing duel (public/js/game/game.js:1892-1930; public/js/game/weapons.js:449).
- Lords as set pieces: a dressed room each, waking with their guard, always slower than the hero, a drop banner, the altar, and the wall breaking open on a lit way out (public/js/game/dungeon.js:846-881; public/js/game/game.js:1781-1825).

### J6-01 · The Dungeon seal has two speeds and neither is told: a full timed wait per floor, or one to two minutes for whoever strikes the ice.

*Severity 4 · design · confirmed · effort S · partly on branch · earlier: L2-13; polish MO-1*

The seal breaks when kills, floor time and thaw add up to 2, each at most 1 (dungeon.js:1125-1135). Without striking, every tier waits 4:00, 4:30 and 5:00. With the thaw whole, kills alone are enough: on Veteran 1,400 and 1,900 monsters have come by 36 s and 17 s on floors 2 and 3. A blow on the ice shows no damage number, and the 'Break the seal' text goes only to g.objective, which only the bots read. Floor 3's monster damage climbs from x3.36 to x5.10 while the waiter stands there. Every Dungeon Run meets this on all three floors.

**Fix:** Set THAW.most to 0.5 (dungeon.js:268): a full thaw then cuts the wait to exactly half, as README.md:104 promises. Show the seal on screen as the polish branch's drawSeal does. test/dungeon.test.js:198-214 checks the objective string and a rise of at least 20%. Five blows still give 22%, so that test should hold.

**Branch:** The branch shows the seal's percentage and teaches it with banners (SEAL_TELL), but THAW is unchanged, so after a merge every player takes the short route.

**Correction:** The 1,400 and 1,900 are monsters spawned, not killed, and the 16-minute and 6-7-minute run lengths assume about a minute per guardian fight, which nobody measured.

Code: `public/js/game/dungeon.js:1124-1153`, `public/js/game/dungeon.js:256-268`, `public/js/game/game.js:1430-1433`, `README.md:104`

### J6-02 · For a sword hero a crypt lord is an armor check: at blade reach one arrow of every enraged volley lands.

*Severity 4 · balance · confirmed · effort S · also on branch · earlier: L5-02; polish MO-5, MO-13*

A lord aims at the moment it lets go. Below half health it shoots three arrows 0.2 rad apart about every 1.24 s, at 340 px/s (enemies.js:812-833). At the Longsword's reach of about 45 px an arrow flies 0.13 s. In that time a bare Veteran Knight (91 px/s) moves 12 px, but the fan covers about 17 px either side. On the Knight in the Darkwood one arrow does 29 at 3:00 and 48 at 10:00. Over the lord's enraged half, about 28 volleys, that is roughly 800 damage against his 85 health. Every melee hero meets it at every lord.

**Fix:** Fix the lord's aim when it starts to draw, as Ea-nasir's shots already do (eanasir-boss.js:80-88, 110-112): store the hero's position when the wind-up starts (enemies.js:844) and aim at it on release (enemies.js:824). A step aside during the 0.35 s draw then clears all three arrows. Ranged heroes keep their edge.

**Branch:** The branch adds hand-strike multipliers for four recruit weapons, not the sword, and its lords aim the same way.

**Correction:** At the bare Veteran Knight's 91 px/s, a sideways run clears the fan only beyond about 118 px, not 90 px. This repeats the mechanism of L5-02.

Code: `public/js/game/enemies.js:807-861`, `public/js/data/enemies.js:12`, `public/js/game/projectiles.js:500-526`, `public/js/game/eanasir-boss.js:80-112`

### J6-03 · A crypt's sleeping packs grow with the night while its lords stay flat, so from about 10:00 the guards outweigh the lords.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: L2-05, L7-09, L6-02*

Pack monsters use the night's health (dungeon.js:1045; spawner.js:209-212), which on Veteran is x4.5 at 3:00 and x11.9 at 10:00. A lord always has 4,320 (spawner.js:520-522). At 10:00 a pack Death Knight has about 2,260. At 13:00 a pack Ogre has about 4,520, more than the lord it guards. Packs pay plain experience with no factor, while a lord pays 1,200. A late crypt is minutes of one-weapon work on sleepers before the lords, and late is when legendary gear is likeliest.

**Fix:** In populateCrypt (dungeon.js:1045), cap the packs' health at the night's 5:00 value instead of passing spawner.stats(phase). README.md:110 ('as strong as the minute you went in') must change with it. Packs are spawned from the crypt's own seeded rng, so no new Math.random call is added to update.

Code: `public/js/game/dungeon.js:1042-1066`, `public/js/game/spawner.js:209-212`, `public/js/game/spawner.js:512-533`, `README.md:110`

### J6-04 · A Dungeon guardian standing in rock cannot be shot, but his nova, slam and meteors still land through the wall.

*Severity 3 · balance · confirmed · effort S · also on branch · earlier: L6-11*

On a Dungeon floor a guardian walks straight at the hero through walls at 0.8 of his pace (enemies.js:466, 672-675; dungeon.js:1527-1531). The hero's arrows, bolts and fireballs break on the wall's face (projectiles.js:247, 313-316). The guardian's own kits check nothing but distance: the nova blast, the slam, the Demon Lord's meteors and summons (bosses.js:65-76, 190-203, 273-296, 374-403). The horde's casters, by contrast, hold fire while standing in rock (enemies.js:838-843). Ranged heroes meet this in all three guardian fights whenever a fight leaves the room.

**Fix:** In bosses.js, let no kit start a cast while the boss stands in rock (g.world.throughWalls && g.world.solid(e.x, e.y)), as enemies.js:842 already does for casters. In rock he only walks. This keeps rule 4 whole: he still walks through walls.

**Your rule:** Rule 4: the Dungeon Run horde walks through walls. The small fix keeps that and only stops casting from inside rock.

**Correction:** A shot still strikes a guardian whose body reaches past the wall's face, because a shot hits what it passed before it breaks. The Bone King's enraged pace was not checked.

Code: `public/js/game/bosses.js:65-76`, `public/js/game/bosses.js:190-203`, `public/js/game/enemies.js:838-843`, `public/js/game/projectiles.js:242-247`

### J6-05 · A Dungeon floor has fifteen rooms, but only kills and blows on the guardian move the seal, so exploring earns little.

*Severity 2 · design · confirmed · effort M · also on branch · earlier: L9-10; polish MO-6*

Seal progress counts kills made anywhere and blows on the guardian (dungeon.js:1126-1128), and the horde spawns 11-22 tiles round the hero wherever he stands (dungeon.js:1193-1205). A floor of up to 15 rooms holds two shrines (30 s buffs), one side chest and one row of 2-5 boxes per room. Three boxes in four are empty. The chest and every gem and coin come along at the stairs whether found or not. Every run meets this, and a second run offers no more to find than the first.

**Fix:** Let each of the two shrines also break a quarter of the seal when used (Game.useShrine, game.js:2480, adding a share read at dungeon.js:1127). The edge arrows already point at the shrines. Leave the side chest where it stands instead of sweeping it (L9-10).

**Branch:** MO-6 on the branch gave a crypt's side rooms a purpose, not a Dungeon floor's.

Code: `public/js/game/dungeon.js:1001-1016`, `public/js/game/dungeon.js:1124-1135`, `public/js/game/game.js:2480-2486`, `public/js/game/game.js:2086-2104`

### J6-06 · A crypt's spike row lies on the middle lane of the corridors that enter its room, so walking along it cannot be timed.

*Severity 2 · design · confirmed · effort S · also on branch*

Plates are laid wall to wall on the room's centre row, or its centre column when the room is taller than wide (dungeon.js:1028-1032). Corridors are cut three tiles wide from room centre to room centre (dungeon.js:419-438), so a side corridor's middle lane runs onto the plates for half the room. Neighbouring plates rise half a turn apart, so no stretch of the row is safe for more than 0.85 s. A plate hits like a lord's arrow: 29 at 3:00 on the Veteran Knight. One tile to the side, the row is no trap at all.

**Fix:** Lay the row two tiles off centre (ty = r.cy - 2 or tx = r.cx - 2 at dungeon.js:1030). Side corridors then never run along it, and every way through the room's middle crosses it once, by timing. The plates use their own dice (mulberry32), so crypt layouts do not move.

**Correction:** Only a player who walks the corridor's own line takes the hits. One tile to the side, the row is harmless, so the real cost is a trap that rarely does its job.

Code: `public/js/game/dungeon.js:38-45`, `public/js/game/dungeon.js:419-438`, `public/js/game/dungeon.js:1024-1033`, `README.md:112`

### J6-08 · Dungeon floor 1 is called 'The Crypt' but plays by none of a crypt's rules, and keyboard and pad players are never told about its map.

*Severity 2 · clarity · confirmed · effort S · also on branch · earlier: polish MO-1*

Floor 1 is announced as 'Floor 1 / The Crypt' (waves.js:225; game.js:507). In a Survival crypt, X or Shift strikes, the clock stops, walls stop monsters and a fall is only a faint. On a Dungeon floor the weapons fire on their own and the strike key does nothing (caveStrike is true only in a crypt, game.js:1881-1883). The horde comes through walls and a fall ends the run (player.js:743-763). The 'PRESS M FOR MAP' line appears only inside a crypt (hud.js:1341-1345), though M also opens the floor's map. Every first Dungeon Run meets this.

**Fix:** Give floor 1's banner a second line ('Your weapons fight alone. The horde walks through walls.'). Show the map hint for the first 12 s of each floor too (hud.js:1342, when g.mode is 'dungeon' and g.floorTime < 12). Rename floor 1 (waves.js:225) so that 'crypt' means one thing.

Code: `public/js/data/waves.js:224-228`, `public/js/game/game.js:1878-1883`, `public/js/game/hud.js:1341-1345`, `public/js/ui/gamescreen.js:150-153`

### J6-09 · The Dungeon Run keeps no best time, so after the first clear a run has nothing of its own to beat.

*Severity 2 · content · confirmed · effort M · also on branch · earlier: L9-03, L7-10*

On a floor the clock counts up (hud.js:326-327), but the save keeps only the deepest floor (0-4) and a count of clears (profile.js:217, 263). The in-run records are kills, level and a Survival-only time (game.js:2647). A clear pays a fixed bonus of 400 times the tier on top of gold found (profile.js:128), gear at fixed odds and, once, a feat. The ladder asks for Dungeon clears hero after hero, so the same errand repeats. Striking the ice, the mode's one skill, only shortens the errand.

**Fix:** Keep a best time per hero and tier for a won run and show NEW RECORD on the results and the trial card. Settle it together with the 4:00 minimum for a counted win (profile.js:193, L9-03), since a thawed run can come close to it.

**Your rule:** Rule 13 (a bare clock on the top HUD) is not touched: the record lives on the results and the trial card.

Code: `public/js/game/hud.js:324-327`, `public/js/shared/profile.js:193`, `public/js/shared/profile.js:263`, `public/js/game/game.js:2645-2656`

### J6-07 · The seal's kill goal ignores the tier, which only matters to a player who strikes the ice: about 2:27 on Normal against 1:36 on Veteran.

*Severity 1 · balance · partly · effort S · also on branch · earlier: L2-13*

sealGoal is 900, 1,400 and 1,900 raw kills on every tier (dungeon.js:344-346, 1126). Without striking, every tier must wait the time share anyway: 4:00 on floor 1. On Normal the steady horde alone reaches 900 at 4:12, and the bat swarm and skeleton ring of the same minutes add more, so floor 1 lasts about the same 4:00 as on Veteran. Only with a full thaw does the tier show. Counting the steady horde alone with instant kills, floor 1 breaks at about 2:27 on Normal, 1:36 on Veteran and 1:03 on Elite.

**Fix:** Count the seal in effort, not raw kills: sealStart = g.killEffort (dungeon.js:346) and n = g.killEffort - this.sealStart (dungeon.js:1126). killCredit already weighs a Normal kill as a Veteran share.

**Correction:** Normal's floor 1 can break before 4:12: timed events also count as kills, and a full thaw opens it at about 2:27. Without a thaw, Normal's floor is not longer than Veteran's.

Code: `public/js/game/dungeon.js:344-346`, `public/js/game/dungeon.js:1124-1128`, `public/js/shared/population.js:26-42`, `public/js/game/game.js:1502`

**Same mechanism:** J6-01 and J6-07 share the seal rule at public/js/game/dungeon.js:1126-1131, and both extend L2-13. · J6-02 is L5-02's mechanism (the lord aims at release), with the cost per visit added. · J6-03 extends L2-05 and L7-09 and touches L6-02 (the lord's flat 1,200 experience). · J6-04 is L6-11's walls asymmetry, applied to the guardian fights. · J6-05 shares the stairs sweep with L9-10 and the seal rule with J6-01. · J6-09 shares the 4:00 minimum for a counted win with L9-03 and the five-clear ladder with L7-10.

## The loot branch (not on main) · 6/10

The loot branch does what the owner asked on 28 November. There is one purse, one shared 12-cell stash open in the run, gear traded by Nanni in the village and at the stall, and every change settled at run end. The engineering is careful: deals are rolled again from their keys, paid before delivery, and there is no loop that makes gold. Prices and friction have had no pass yet. Nanni's flat 80-gold Common pieces sell +5 armor for 400 gold, where the Armory charges 3,625. Finds are the weak half: they stay sealed unless the player finds the I key, cannot be read in the run, and soon cost more to read than a new piece. The village adds a 4-8 s walk whenever the run starts from the hero menu, and it leaves the Armory out. The stall still sells the four old services from the bank, which the 'gear and potions only' call does not include.

**Keep:**

- Settlement at run end rolls every purchase again from its keys, takes payment before delivery and never multiplies sales by the night's rate (public/js/shared/profile.js:1191-1307).
- One price everywhere: sell 20 / 120 / 750, buy at four times that, a gamble dearer than its expected sale, so there is no buy-sell or gamble-sell loop (public/js/shared/trade.js:43-48).
- The mid-fight shop is hard to misuse: 0.6 s hold, first press chooses and the second acts, LEAVE twice, the ultimate's keys dead, SURE? before selling Enchanted or better (public/js/ui/shop.js:14-22).
- Gamble honesty: the rarity is drawn before the kind is read, so a chosen kind can never choose a legendary (public/js/shared/trade.js:85-89).
- The stock never touches the game's dice, so seeded runs and bots replay as before (public/js/game/loot/stock.js:1-7).
- After a run the hero stands 14 px inside the gate, so the next night is about a second away (public/js/ui/gamescreen.js:2367; public/js/game/village.js:103).

### J7-01 · LOOT BRANCH: Nanni sells five Common pieces with +1 armor each for 400 gold, where five Armory Armor ranks cost 3,625

*Severity 4 · balance · confirmed · effort M · main only · earlier: L7-08*

After his first runs a player meets Nanni's village shelf, where every Common piece costs 80 gold and every Enchanted piece 480, whatever it holds. Helm, armor, gloves, boots and shield each carry +1 base armor even when Common. So 400 gold buys +5 armor. In the Armory, five Armor ranks cost 125 + 500 + 750 + 1,000 + 1,250 = 3,625 gold. Five armor points cut a blow to 0.59 of itself and put small early bites on the 1-damage floor. Gear stacks on the Armory, and the stall sells the same prices at 2:30. The full Enchanted-set comparison (3,840 against about 13,900) is an estimate only.

**Fix:** Price shelf pieces by what they hold in shared/trade.js buyPrice (for example 240 for a Common with base armor, about 900 for Enchanted), keep Kessa's throws dearer than the shelf, then do one bot pass with a shelf set worn. Warning: the server re-rolls and checks prices in settleTrades and villageTrade, and test/trade-settle.test.js pins today's prices.

**Your rule:** Rule 1 (the grind is by design): the 28 November call set the trade, not its prices, so the prices are open to tuning.

**Correction:** The armor arithmetic stands. The Enchanted-set equivalence of about 13,900 gold is an expectation estimate, not a checked sum.

Code: `public/js/shared/trade.js:43-47`, `public/js/shared/items.js:51`, `public/js/shared/profile.js:108`, `public/js/game/player.js:76-79`

### J7-02 · LOOT BRANCH: every run started from the hero menu begins with a walk of about 480 px, 7.5 s on Normal, before the gate

*Severity 3 · pacing · confirmed · effort S · main only*

PLAY on the hero menu opens the village without the gate spawn. The hero stands at the lodge door (72, 352), and the gate's zone is at (548, 200) with radius 24, so he has about 480 px to walk. The figure walks at the run's pace, GAME_SPEED times the difficulty's pace (Normal 0.56). The Knight covers about 63 px/s on Normal, 91 on Veteran and 113 on Elite: 7.5 s, 5.2 s and 4.2 s. Nothing skips the walk. The welcome line names Nanni, Kessa and the chest but not the gate. This hits every session start, every Armory trip and every hero change.

**Fix:** In ui/village.js makeFigure, walk the village at GAME_SPEED with pace 1 whatever the difficulty. In ui/hero-selection.js:157, pass atGate: true, or move SPAWN.home to the plaza (game/village.js:103). Add 'gate: set out' to the foot line KEYS (ui/village.js:48). Tests that pin the spawn may need updating.

**Your rule:** 28 November call: a walkable village. The walk itself is his call, but its pace and the start point are not.

Code: `public/js/ui/hero-selection.js:157`, `public/js/game/village.js:95-103`, `public/js/ui/village.js:156`, `public/js/data/difficulty.js:153`

### J7-03 · LOOT BRANCH: a find stays undecided unless the player opens the inventory, and no prompt names its key

*Severity 3 · design · confirmed · effort S · main only · earlier: L8-11*

When a crypt lord drops gear, the banner reads '... found · Wear or stash it from the inventory'. No key is named, and the hints are unchanged on the branch. The inventory is I, or pause then BAG (a 36 x 12 px button). A find the player never handles stays undecided. At the results it is reported 'sealed' and becomes a claim on the old spoils screen, exactly as on main. The owner's note for the redesign says that gear sealed during a run is gone. A player who never presses I sees no change, and every crypt find goes through two pipelines.

**Fix:** Smallest: name the key by device in Game.queueItem's banner (game/game.js:2169), and add a one-time hint for I and for the belt's C. For the owner: put a find in the stash on pickup when there is room (Kit.stashFind), so the claim screen appears only when the stash is full. Warning: queueItem must not draw any dice.

**Your rule:** 28 November call: 'can send to stash mid game unless full'. The words allow a manual send, but the same call says sealed gear is gone.

Code: `public/js/game/game.js:2165-2170`, `public/js/game/loot/kit.js:143-151`, `public/js/shared/spoils.js:61-68`, `public/js/engine/input.js:28`

### J7-04 · LOOT BRANCH: a find cannot be identified in the run, and from the 48th identification reading one costs more than a new Enchanted piece

*Severity 3 · design · confirmed · effort M · main only · earlier: L7-11, ME-14*

Only Common finds arrive identified, so most crypt finds are sealed: 46% at dusk, more later in the night. An unidentified piece gives its base stat alone. A ring or amulet gives nothing. In the run, a find's sheet offers WEAR, TO STASH and SELL, but no IDENTIFY, and the compare line shows '+1 armor' for both pieces. Between runs, identification costs 10 gold x (identifications so far + 1). The 40th costs 400, the price of one of Kessa's throws. The 48th costs 480, the price of a known Enchanted piece on the shelf. An unread Enchanted find sells for 120 either way.

**Fix:** Cap identificationCost (shared/profile.js:54-55) at the piece's sale price, or make it flat. Then add IDENTIFY to a find's sheet while Nanni's shop is open (game/loot/loot.js:225-235), paid from the purse and carried in the report for settleTrades to charge. Warning: the hero menu's GEAR dialog and the chest both read identificationCost.

**Branch:** The polish branch has the same rising price, filed there as owner call ME-14.

**Correction:** IDENTIFY is not only at the chest: the hero menu's GEAR dialog offers it too (ui/hero-selection.js:432).

Code: `public/js/shared/profile.js:53-55`, `public/js/game/loot/loot.js:225-235`, `public/js/ui/village-trade.js:200-204`, `public/js/shared/items.js:215`

### J7-09 · LOOT BRANCH: the stall still sells the four old services, now paid from the bank, beside the 'gear and potions only' call

*Severity 3 · owner-question · confirmed · effort S · main only · earlier: L3-07*

In every Survival and Ranked run, Nanni's shop has four tabs: BUY, SELL, GAMBLE and SERVICES. SERVICES is main's merchant: Healing Draught, Whetstone, Relic Polish and Fortune Cards, one a visit. Game.takeCard now pays them through Kit.pay, which takes the bank first, where main used tonight's gold only. With thousands banked, a Whetstone at every one of the five stalls is a weapon level for small change. The old choice between growing now and banking for later is gone. The Belt Pouch is also still sold.

**Fix:** Owner to choose: drop the SERVICES tab (ui/shop.js:34, game/loot/loot.js:312-334), or keep it and pay it from tonight's gold alone (game/game.js:1245), so the stall keeps one in-run decision. Either way, fix the stale header in game/stall.js:5-6. Tests pin the four tabs.

**Your rule:** 28 November call: the in-run stall sells gear and potions only. The case for keeping the services is that the stall stays a grow-now choice.

**Correction:** LOOT.grossGold, cryptGear, purse and scale are read by the code and are live switches, not dead levers.

Code: `public/js/ui/shop.js:34`, `public/js/game/game.js:1242-1245`, `public/js/game/loot/kit.js:59-67`, `public/js/game/stall.js:1-16`

### J7-05 · LOOT BRANCH: moving gear between heroes goes one piece at a time, and the paid transfer costs ten times the sale price

*Severity 2 · ux · partly · effort M · main only · earlier: ME-8, L8-13*

Worn gear stays with each hero. The only route between heroes is the 12-cell stash, one saved move per piece. A full eight-slot set takes eight moves to the stash and eight back, with a hero change in between. The hero menu's TRANSFER GEAR is unchanged from main. It charges ten times the sale price (1,200 for Enchanted, 7,500 for Legendary), stays locked until a Dungeon clear, and needs the recipient's slot empty, while a new Enchanted piece is 480 at Nanni's. Every one of the 21 recruitments meets this.

**Fix:** Set the fee in transferQuote (shared/profile.js:626) to 0 and drop the Quartermaster gate, as the polish branch did with TRANSFER_FEE = 0. Then add 'hand all to ...' at the chest: one saved call that moves every fitting worn piece. Update the dialog text at ui/hero-selection.js:389 that names 'ten times'.

**Your rule:** 28 November call: gear persistent and usable by all heroes. The stash satisfies the letter of it, so this is about cost and clicks.

**Branch:** The polish branch already makes the transfer free (TRANSFER_FEE = 0, ME-8).

**Correction:** The hero menu's GEAR dialog can move gear to and from the stash for any hero without the village walk, so the '75 inputs' figure is an overestimate.

Code: `public/js/shared/profile.js:622-637`, `public/js/ui/hero-selection.js:387-398`, `public/js/ui/hero-selection.js:431-435`, `public/js/shared/profile.js:1043-1089`

### J7-06 · LOOT BRANCH: the new gear sheets compare a piece with the worn one in a single line, often only its base armor

*Severity 2 · ux · confirmed · effort M · main only · earlier: L8-13*

In the run's shop and inventory, and in the village panels, the only comparison is 'Worn: <name> · <first line>'. The first line is the base stat, so two Enchanted helms both read '+1 armor', and the worn one's three affixes are hidden. A short pane drops even that line. The results' claim screen still draws NEW and WORN cards side by side. Each Kessa legendary takes 12-21 Enchanted throws, and each new piece has to be checked against the worn one by leaving the sheet.

**Fix:** List the worn piece's lines in full under the piece's own lines, marking each stat better or worse: paneLines in ui/loot-ui.js:256-264 already scrolls. Use the same wornLine change in game/loot/loot.js:507-510 and ui/village-trade.js:51-56.

Code: `public/js/game/loot/loot.js:507-510`, `public/js/ui/village-trade.js:51-56`, `public/js/ui/loot-ui.js:239-240`, `public/js/ui/reward-reels.js:351-355`

### J7-07 · LOOT BRANCH: Kessa's nightly limit is 999 throws, so only the 12-cell stash slows gambling, and REFUND ALL feeds the same purse

*Severity 2 · design · partly · effort S · main only · earlier: ME-11*

GX_MAX is 999, so Kessa's 'Enough for one night' line is never heard. A throw costs 400-600 and returns 150-171 gold of sale value on average (Legendary 4.7-8.1% at 750, otherwise Enchanted at 120). The only brake is the stash: every 12 throws, the player must sell to make room. REFUND ALL pays every Armory rank back in full into the same purse, so Armory ranks can be turned into gambling gold at any time. Her pane shows no throw count, and the count resets at every run's end, even a run quit at 0:00.

**Fix:** Set GX_MAX in shared/trade.js:50 to about 6, show 'n of 6 left tonight' in her pane (ui/village-trade.js:173), and keep the count through runs that ended before 2:30 (shared/profile.js:1354). Warning: gx is also a seed key, so a lower cap changes nothing in replays.

**Correction:** The 12-cell stash does slow the throws: they are not quite limitless without a sell between.

Code: `public/js/shared/trade.js:50`, `public/js/shared/profile.js:1132`, `public/js/shared/profile.js:798-806`, `public/js/shared/profile.js:1353-1354`

### J7-08 · LOOT BRANCH: the village is on the way to every run but holds no Armory, and the Armory's BACK leads to the title

*Severity 2 · design · confirmed · effort M · main only · earlier: L7-04*

The town has four zones: Nanni, Kessa, the stash and the gate. The tavern, lodge, cottage and well are scenery. The Armory, where the grind of rule 1 is spent, opens only from the title and from the results' UPGRADES. Its BACK and Esc always go to the title. Falling, buying a rank and going again is now UPGRADES, buy, BACK, START RUN, PLAY, the village walk from the lodge, SET OUT, trial, BEGIN. That is the village screen and its walk more than on main. A new save's first fall pays about 19 gold, and the cheapest village ware is 80 gold.

**Fix:** Give the lodge a zone in game/village.js ZONES that opens the Armory with a back target of 'village'. ArmoryScreen BACK and Esc (ui/screens.js:703, 724) should then return where they were opened from, landing at the gate.

**Your rule:** 28 November call named Nanni, a gambler and the stash for the village. An Armory door would extend that call, not bend it.

Code: `public/js/game/village.js:95-100`, `public/js/ui/screens.js:703`, `public/js/ui/screens.js:724`, `public/js/ui/gamescreen.js:2370-2371`

### J7-10 · LOOT BRANCH: the stall's stock is seeded by the save's run count, so a closed tab gives a free look at a stall's throws

*Severity 2 · bug · confirmed · effort M · main only · earlier: L8-06, L9-05*

A run takes runFrom from the save's run count, and nothing is saved until the run ends. The stall's wares and throws are seeded by runFrom, stall number and cell, and mid-run payments live only in the run's kit. A player can gamble at 2:30, read the results and close the tab. Bank, gear and stash are untouched, and the next run's first stall holds the same throws, to buy only if one is a legendary. A run quit at 0:00 still adds one to the count and resets Kessa's counter, which re-rolls the village shelf in about 20 s. Nothing asks before a tab closes. The cost of the trick is replaying to 2:30.

**Fix:** Write one small counter as a run starts and seed the stall streams with it (ui/gamescreen.js:50, shared/trade.js:92-105). Move the shelf's seed only for runs past 2:30. Add a beforeunload prompt while kit.touched. Warning: the server's settleTrades must rebuild the same seed.

**Your rule:** Rule 8 (no saved runs) stays: a run counter is not a saved run.

Code: `public/js/ui/gamescreen.js:50`, `public/js/shared/trade.js:78-105`, `public/js/shared/profile.js:1353-1354`

### J7-11 · LOOT BRANCH: a gamepad has no button for the inventory, and on touch BAG is a 36 x 12 px button inside the pause

*Severity 2 · ux · confirmed · effort S · main only · earlier: L8-08*

The inventory action is bound to the I key only, with no pad button. In a run, a pad player opens it by Start, moving the focus up to BAG, then A. In the village, the pad's foot line offers walk, talk and hero menu, and the stash opens only by walking to the chest, about 400 px from the gate spawn. Pad Y is used only as reroll on level-up screens. On touch, BAG is 36 x 12 px, and the flask button is 32 x 18 px, 5 px from the pause region.

**Fix:** Add pad 3 (Y) to bag in engine/input.js:28, since reroll reads it only on level-up screens, and add it to padKeys in ui/village.js:49. On touch, show a BAG button beside pause while a find is undecided, and make the flask and BAG at least 24 px high.

Code: `public/js/engine/input.js:27-33`, `public/js/ui/gamescreen.js:1676`, `public/js/ui/village.js:48-49`, `public/js/game/loot/potion-hud.js:85-100`

### J7-12 · LOOT BRANCH: a box's potion goes to the belt only at exactly full health, otherwise it is drunk for whatever is missing

*Severity 2 · design · confirmed · effort S · main only · earlier: L1-07*

When the hero walks over a potion, it goes to the belt only if health is exactly full. One point short, it heals up to 30% and is gone. After any scratch most heroes stay below full for a long time, because few have regeneration without Recovery (the Knight has 0.15 a second, doubled). With both belt and health full, the potion is still used up. So the belt fills mostly from Nanni, and a nearly healthy hero wastes most of a field potion.

**Fix:** In game/pickups.js:237, when the belt has room, tuck the potion if less than half its heal is missing. Leave it on the ground when belt and health are both full. Warning: the pickup is in update, so add no Math.random.

**Your rule:** Rule 5 is untouched: the potion still comes only from boxes.

Code: `public/js/game/pickups.js:236-239`, `public/js/game/loot/loot.js:86-95`

### J7-13 · LOOT BRANCH: the stall takes bank gold before tonight's gold, which on Normal makes every purchase a third dearer

*Severity 2 · balance · confirmed · effort S · main only*

Kit.pay draws on the bank before tonight's gold, so that tonight's gold keeps its full rate at dawn. That rate is 1.5 on Elite but 0.75 on Normal. On Normal, a coin kept in hand banks as 0.75, while the bank coin spent in its place was worth 1. A Normal player who spends 300 at the stalls with 300 in hand ends the run 75 gold poorer than if he had paid from hand. Every stall purchase costs 1.33 times what it needs to. This falls on the default difficulty and the poorest players. On Veteran the order makes no difference.

**Fix:** In game/loot/kit.js pay, take tonight's gold first while the night's multiplier (DIFF_GOLD x Nightmare x heat, as in runReward) is under 1, and the bank first otherwise. Update README line 216, which says the bank pays first.

Code: `public/js/game/loot/kit.js:59-67`, `public/js/data/loot.js:19`, `public/js/shared/profile.js:129`, `public/js/shared/profile.js:893-898`

### J7-14 · LOOT BRANCH: the demo has the whole loot layer, unlimited gambling included, and nothing says its progress stays in the demo

*Severity 2 · owner-question · confirmed · effort S · main only · earlier: L7-05, L8-14*

The village and its trades have no demo gate beyond the hero list. ABOUT THE DEMO now advertises 'keep the gear you find in one stash your heroes share. Trade it in the village'. The demo's three heroes can chase legendaries at Kessa's table without limit. This lengthens the demo and holds nothing of the trade back for the full game. The demo's save is its own, and nothing tells the player that it does not carry over.

**Fix:** Owner to decide what the demo keeps, for example Nanni but not Kessa, or a throw limit (gate it in villageTrade, shared/profile.js:1099). Add one line to DEMO_DETAILS (shared/demo.js:25-30) saying demo progress stays in the demo.

**Your rule:** The demo's contents are the owner's choice, linked to the open DEMO work.

Code: `public/js/shared/profile.js:1099-1142`, `public/js/ui/village.js:88-98`, `public/js/shared/demo.js:25-30`

**Same mechanism:** J7-02 and J7-08 share one mechanism: the hero-menu route into the village (lodge spawn, no Armory door) puts a walk in front of every Armory trip. · J7-03 and J7-04 both concern finds kept sealed in the run. J7-04 extends L7-11 and the polish branch's ME-14. · J7-07 and J7-09 both come from the one purse spending banked gold (refund money at Kessa, services from the bank). J7-13 is the same Kit.pay bank-first order. · J7-10 repeats the mechanism of L8-06 and L9-05: nothing is saved until the results, and there is no beforeunload. · J7-05 repeats ME-8 (transfer fee), already fixed on the polish branch.

---

# Appendix

## Refuted on checking (0)

These were filed and did not stand when the code was re-read.


## Housekeeping (stale README lines, tests and comments)

- README.md:163 says monsters 'can't stand inside the hero', but fliers, the Lich among them, can (public/js/game/game.js:3116 skips them; public/js/data/enemies.js:98). Fix the README or the code, depending on how L1-11 is settled.
- README.md:169 says 'no more than 900 monsters stand at once', but HORDE_CAP.most is 2,500 (public/js/data/waves.js:221); the branch fixed this under PD-12, main has not.
- README.md:48 describes the 2:00 slime and 2:30 skeleton opening and the fixed health per minute; it must change with any L2-01 pocket change (test/maps.test.js:236-262 pins the skeleton's first arrival between 2:30 and 3:00).
- README.md:122 lists the Sunscorch's boss order and README's 1:47 first batch time must change if L2-06 or L2-09 is built.
- test/difficulty.test.js:354 (NORMAL.late equals VETERAN.late) and :352 (Normal's events an eighth of Veteran's) pin behaviour that L2-04 and L2-07 would change.
- test/levelup.test.js:320 builds the 'locked' evoState by hand. In play that state (ui/gamescreen.js:243, 'Locked: <need>') can show only for an evolution first made with a Phoenix Heart, because game.js:773 returns 'unknown' first.
- README line 239 and public/js/data/reactions.js:76 call Hellfire fire, and public/js/game/reactions.js:59 comments 'a crowd in Miasma under a Hellfire'. All are false until L3-03 is fixed. test/fusions.test.js:74 and test/reactions.test.js:61-88 pass type 'fire' by hand, so they hide it.
- test/boons.test.js:59 checks only that boonLeech is above 0, so it cannot catch L3-04.
- README.md:87 is stale: it says Ea-nasir's stock morphs with the Spellbook into a random one of six copper evolutions, but the code pairs Medium Quality Copper with the Phoenix Heart and always forges High Quality Copper (public/js/data/copper.js:57-63).
- Merge note for public/js/expansion/weapons/*-behavior.js: weaponSfx lines carry over cleanly in marksman, praetorian, seraph, templar, thornkeeper and wraith. They conflict in arcanist, boltguard, footman, gravebinder, swordbearer and trailblazer, where taking the branch's side leaves an sfx() call with only weaponSfx imported, an error on the weapon's first blow.
- README.md:169 says 'no more than 900 monsters stand at once', but HORDE_CAP.most is 2,500 (public/js/data/waves.js:221); the branch's README:191 already has it right (PD-12).
- README.md:148 and public/js/game/pressure.js:6-8 say a pierce comes through a Shieldbearer whole; the code blocks every hero projectile (public/js/game/projectiles.js:289-294), see L5-13.
- test/difficulty.test.js:343 still calls 70 px/s 'the slowest hero' when checking the thief; the Sentinel walks 65.8 and the Praetorian 66.5, so the message no longer matches what it tests.
- The polish branch's reviews/2026-11-22-likeability-review.md (PD-1) calls the Sunscorch's opener 'the beefiest first boss of any map'; the Abyss's Butcher has 36.4k against its 26.9k.
- public/js/game/hud.js:1425 Hud.drawWarningIndicators has had no caller in public/js since commit 7b84daa (14 November); only test/frame-garbage.test.js:186-208 still uses it.
- README.md:169 gives the monster cap as 900; public/js/data/waves.js:221 has 2,500.
- README.md:140 still describes the Abyss as the 28 October islands; fault plates replaced them on 29 October (public/js/game/biomes/hell.js:204-208).
- test/box-toss.test.js:81 checks the crowd's cap against 70 px/s as 'the slowest hero', but the slowest Normal hero walks 59.5 px/s (public/js/data/difficulty.js:118), so the test would pass a cap that breaks rule 3 on Normal.
- README:322 still says Records has three tabs with 'all nine heroes' and repeats 'a Normal kill as eight'; the live figure is about 2.6 falling to 1.4 (public/js/shared/population.js:34-42).
- public/js/shared/progress.js:151-152: comment says 'an eighth as many will do' for Normal kills, which no longer matches population.js.
- README.md:322 is stale in three places: 'a Normal kill as eight' (it is 2.67, public/js/shared/population.js:19-23, 34-35), 'Records has three tabs' (five, public/js/ui/screens.js:1051) and 'all nine heroes' personal bests' (23).
- public/js/engine/input.js:22-24 says of Ctrl+W that 'no page can stop it'. A beforeunload handler can at least ask first (see L8-06).
- public/js/engine/input.js:56 declares pad.index, which is never written (see L8-12).
- public/js/data/waves.js:214-215: stale comment. HORDE_CAP.perFrame no longer meters the steady horde, which stops 200 short of the cap or comes with room set (spawner.js:265-267, game.js:1289).
- public/js/game/game.js:3199: stale comment, same point. recycleFar's per-frame limit is reached only by slime splits (1553) and the Oath of the Restless's risen (1547).
- test/monster-cap.test.js:150-160: pins the per-frame limit through a bare spawnEnemy call that the live steady horde never makes.
- public/js/data/weapons.js:52: the Longsword's desc 'at everything in front of you' contradicts the sideways-only swing in game/weapons.js:394-398.
- public/js/ui/screens.js:1276: the Controls line lists R reroll and B banish, which a new save does not have (progress.js:26-27).
- public/js/game/hints.js:1-5: the header lists the hints but not when the ultimate's hint can never fire (a locked orb, player.js:800).
- README.md:207 and public/js/data/weapons.js:7-8 say an evolution is 'better than it in every way'. Legion's knights swing and walk slower than the level-8 skeletons, and test/signature-weapons.test.js compares only the stat block.
- public/js/shared/profile.js:117: Echo's line '+1 projectile for every weapon' is false for auras, horns, bells and the Hollow.
- public/js/data/weapons.js:719: Meteor Storm's speed 1.2 is read by nothing.
- public/js/data/fusions.js:26 and 28: the Maelstrom and Hallowed Aegis descriptions disagree with README.md:237.
- public/js/data/passives.js:26: Rimeheart says 'bosses only slow', but rimeFreeze (game.js:2372) slows lords and champions too.
- test/cave-strike.test.js:56-67 pins sight-checked crypt aim for the bow and sword heroes only. Meteor Storm and Raise Dead have no such test.
- public/js/data/reactions.js:40 says 'Ember Heart's burn counts as fire', but a burn cannot Scald (game/reactions.js:24-26).
- README.md:243 says 'The Ember Crown's burns ... feed the reactions above': true for Combust only, not Scald.
- public/js/ui/gear-preview.js:82 says 'Its learned cap is 5' for a named relic grant, but that relic can never be learned while the item is worn.
- public/js/data/passives.js:26 Rimeheart's text says 'bosses only slow', but rimeFreeze (game.js:2372) only slows champions and lords too.
- public/js/ui/gamescreen.js:1663 pause note 'Evolutions use learned ranks and relics' does not say that a named grant also takes the relic out of the card pool.
- public/js/game/hud.js:678: Hud.drawSlots, with its locked relic cells, is called only by test/codex.test.js:133 and test/expansion-passives.test.js:49; the game draws the HUD through loadout.js plates, so those tests exercise a path players never see.
- public/js/game/hud.js:684-685: the comment 'Chest reveals may still show both build rows, including their locked slots' describes drawSlots, which no game code calls.
- public/js/ui/screens.js:1276: Controls lists 'Map: Tab / M' with no condition, though the key works only in crypts and the Dungeon (ui/gamescreen.js:150).
- test/hud.test.js:433: 'the full map remains available on request' stubs drawMinimap on a Survival world that has none; the name suggests a surface map exists.
- README.md:430 says 'None of the strategies aims', but bots/tactician.js turns directional heroes toward a target (line 66).
- README.md:203 says 'Half of them hold nothing'; PROP_DROP.empty has been 0.75 since 14 November (game/game.js:181).
- bots/tactician.js:3 says it turns 'just as their visible cooldown expires', but no field cooldown is visible to the player (hud.js draws it in crypts only).
- README.md:148 'a few of each' for the pressure kinds no longer matches the pocket weights (data/waves.js:12-21), which give 1.5-3 a second on Veteran late.
- README.md:104 says the blows break the seal 'in as little as half the time'. With THAW.most 1 it breaks as soon as the kills are whole, often within the first minute on floors 2 and 3.
- public/js/game/dungeon.js:260-264: the comment 'breaks the seal in about half the time' has the same stale claim.
- README.md:110 says each crypt chamber has 'a row or two of boxes along its walls (2 to 10)'. PROP_SITES.crypt is [1, 1] with 2-5 boxes a row, so it is one row of 2-5 (public/js/data/waves.js:198).
- test/dungeon.test.js:198-214 checks the 'Break the seal' objective string, which no player sees (only public/js/bots/driver.js:334 reads g.objective).
- public/js/data/difficulty.js:159: the main branch's mode card says 'Defeat the Demon Lord', while the polish branch says 'Lord of Cinders'. A merge must settle the boss's name in one place.
- public/js/game/stall.js:5-6: the header still says the stall sells 'for the night's own gold: what is spent there is not banked', but spending now comes from the bank first.
- public/js/ui/hero-selection.js:389: the dialog still offers transfer 'for ten times its sale value' beside the free shared stash.
- public/js/data/kessa.js:16: the 'spent' line ('Enough for one night') can never be heard while GX_MAX is 999 (shared/trade.js:50).
- README.md:216: 'the bank first' is described as keeping tonight's full rate, which is false on Normal (DIFF_GOLD easy 0.75).

