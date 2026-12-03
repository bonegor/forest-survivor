# Market square and combat balance

## One trip home

From the same east-gate arrival, the old walk to Nanni took 5.1 seconds. On the rebuilt square the same trip took 2.15 seconds at normal speed. The striped awning and purple dice tent are visible from the desktop gate. On a portrait screen an edge sign locates a stall beyond the camera. Choosing Trade walks the hero there, and steering interrupts the walk. Prices and item names are visible together. A player with an old weapon can inspect which technique a replacement would cost them.

On a return visit, Kessa spotted a sealed ring and quoted 30 gold. Tapping her speech opened the stash with the ring selected. In a separate village visit, a Knight with 1,000 gold bought a Leather Cap for 80, wore it, sold it to Nanni for 20 and still had 940 after reload. The same server and offline browser flow also bought gear from the roadside merchant, banked the run, sold that item in the village, reloaded and returned through the gate.

## The first outing without staging

A fresh Knight took Caltrops over Fleetfoot and turned back at 0:22 for three gems about 40–50 pixels behind him. Two scarabs approached from that side. At 0:25 he had collected all three, gained three kills and lost two HP. On the second turn through a crowd scarabs disappeared under Aldric's boots among the Caltrops and blue gems. The player noticed the red vignette too late as the opening blessing expired. At 0:57 the Knight had 82 HP. He died at 1:04, level five, with 101 kills. The results attributed 75 damage to 15 scarab hits in the final five seconds. The 146-gold receipt included 22 from the field, 24 wages, a 25-gold unlock bounty and the 75-gold first Armory grant. Magnetism I cost 50 gold. The player chose it to collect the next trail of gems without making the same dangerous turn. After reload the next Knight had 96 gold, one banked run and a 50.4-pixel pickup radius, up from 42.

## What came out of the tomb

Dreadspine dropped Enchanted armor and opened the stairs. The Knight stayed for Bonespine, the deeper room's lord, who yielded a Common Sunward Falchion. The hunt gives a 75% chance at the weapon. Even this Common roll let a Longsword swing cut an incoming bolt. Back outside, the Knight stepped toward Malgrath's green skull volley. The swing caught a skull and showed **PARRY**. The result screen counted five cuts over the run.

The Knight banked 458 gold, spent 10 identifying the armor and stashed it. After equipping the Falchion, reloading and walking out of the village, the next level-one Knight carried the same piece and had 448 gold. This real-time browser playtest staged encounter positions, the finishing health of the lords and boss, and the 4:30 surface clock. Loot rolls, hits, the receipt, equipment and the replay used ordinary game rules. Separate keyboard, touch and emulated-gamepad checks entered and retreated with the survival clock stopped below ground.

In Frostfell the Ranger earned a Common Rimewake Bow from Hategut with another lord still alive. One ordinary arrow struck seven lined-up enemies. With the find, the same shot still struck seven at close range but reached the eighth at 204 pixels after the Ranger backed up. Arrival, target positions and finishing health were staged. The item roll, projectile collisions and stopped clock ran normally.

## Difficulty

All 23 heroes played the same six-minute Sunscorch opening under the Tactician bot at 60 Hz with six weapon slots, no equipped gear and a small Armory (Might II, Armor II and Recovery I). The comparison below uses seeds 411–413 on both builds, 69 runs per tier per build. The starting revision was `871e56a`. Results in this table describe the consolidation before the final targeted Sentinel adjustment.

| Difficulty | Median survival before | Median survival after | Standing at 6:00 before | Standing at 6:00 after |
| --- | ---: | ---: | ---: | ---: |
| Normal | 3:29 | 6:00 | 14/69 | 41/69 |
| Veteran | 1:02 | 2:59 | 3/69 | 17/69 |
| Elite | 0:06 | 0:10 | 0/69 | 0/69 |
| Nightmare | 0:05 | 0:06 | 0/69 | 0/69 |

**The Armory changes how to read Elite.** With the same heroes, map, three seeds and cap, maxing the permanent ranks raised Elite's median to six minutes and brought 54/69 to the cap. On Nightmare, 45/69 reached the same cap with a full Armory and 47 met the first boss. Both full-Armory samples include the extra slots and revivals purchased by those ranks. Elite's trial description now tells players to bring Armory ranks. Six minutes includes the first Lich at 4:30. It measures opening survival and gives no full-night win rate.

## Heroes and weapons

On the larger five-seed sample (411–415), the Knight led Veteran with mean survival of 5:21 and four runs at the cap. On Normal, the Arcanist and Boltguard reached six minutes on all five seeds. The Sentinel's Veteran mean was 53 seconds and all five ended before the cap. The next-lowest mean was 150 seconds. This made the Watchblade the clearest case for changing a hero's opening.

The Watchblade now carries a cut through fallen enemies. Connecting two cuts lights the Sentinel's shield. On the next swing the bash reaches the second rank. In the same three-enemy formation the old bash staggered one and the new bash staggered all three. The enemy behind her could still hit her. She still has +2 armor and a 6% speed penalty. In five matched Veteran runs her median went from 20.5 to 85.9 seconds and the mean from 52.7 to 73.0. Across ten additional seeds the mean rose from 47.4 to 79.5 seconds. The five matched runs all ended before six minutes. She can still die in the opening wave. Level-eight horde damage moved from 0.40 to 1.17 times the reference. Level one, level eight and Last Bastion each landed inside the project's signature-weapon damage band.

A separate neutral-Knight benchmark ran 2,100 weapon/encounter/seed cases. Each measured 60 seconds after eight seconds of warm-up across a horde, tough pack, surrounding wall or single boss. Measurements compare with the project's fixed Veteran damage anchors. Raise Dead dealt 15.5 times the level-one boss reference and 0.90 times the horde reference. The Crossbow showed a smaller version of the same tradeoff at 4.52 times boss and 0.61 times horde. The Necromancer averaged 4:41 on Veteran, behind the Knight. Those two weapons kept their single-target identity.

The bot uses a fixed movement and upgrade policy. These samples help locate outliers. Physical-controller comfort, mobile hardware performance and whether a first-time human wants another run still need human play.

## Build checks

All 1,965 tests passed on local main. Chromium exercised a fresh start, movement, a roadside purchase, quit and banking, a village sale, reload, gate departure, and touch layouts in portrait and landscape. The same flow passed in the full static build using browser storage. The release builder checked 300 modules.

## Local evidence

The captures show the village from the same gate before and after the change, Kessa's touch prompt, and the two weapon techniques in combat. [Old square](../tools/out/consolidated-balance/playtest/before-desk.png) · [New square](../tools/out/consolidated-balance/playtest/return-desk-ware.png) · [Portrait return](../tools/out/consolidated-balance/playtest/return-phone-seal.png) · [Sunward parry](../tools/out/consolidated-balance/playtest/combat-merge-sunward-fight.png) · [Rimewake long pierce](../tools/out/consolidated-balance/playtest/combat-merge-frost-rime-far.png).

## Reproducing the samples

```sh
node tools/bots.mjs --bot=tactician --hero=all --map=desert --diff=veteran --runs=5 --seed=411 --max=6:00 --hz=60 --armory=might:2,armor:2,recovery:1 --jobs=4
node tools/bots.mjs --bot=tactician --hero=all --map=desert --diff=elite --nightmare --runs=3 --seed=411 --max=6:00 --hz=60 --armory=max --jobs=3
node tools/dps.mjs --seeds=3 --secs=60 --workers=4
```

**When you saw the stairs back up, what made you stay or leave?** Record the player's words before showing the drop odds or explaining the Falchion.
