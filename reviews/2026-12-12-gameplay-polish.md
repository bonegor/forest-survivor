# Forest Survivor playtest review, 12 December 2026

The strongest moments are the ones that ask the player to change direction. A sun on the other side of a pack, a closing gas ring and the first boss approaching all compete for attention. The biggest remaining question is whether a new player can read those choices in time. The next playtest should start with the sound off and no coaching.

![A staged encounter shows the gas warning, active skull, Protection shield and heal prompt](media/2026-12-12-guard.png)

## What changed in combat

One Quicksand Ooze champion could bite again in about a quarter second. On Normal, each ordinary enemy or champion now needs one second to repeat a successful contact hit. Other attackers, projectiles and bosses keep their timing. Every fifth level through 25 on the surface of Normal Sunscorch also restores 20% of maximum health before modifiers. The cards display the actual gain.

We compared longer general invulnerability, stunning the attacker, and making just that attacker wait. The last approach stopped repeated damage from a single pursuer and kept a group dangerous. Early healing gives a player who stays on the gem route a way to recover.

### A fresh Knight on 24 new seeds

| Route | Median before | Median now | Reached Lich before | Reached Lich now |
| --- | ---: | ---: | ---: | ---: |
| Follow gems | 3:00 | 3:52 | 0/24 | 1/24 |
| Detour for Sun Seals | 4:01 | 4:16 | 3/24 | 9/24 |

Each cell compares the same 24 starting seeds, 217–240, at 60 Hz. Each seed ran twice on each ruleset, making 96 simulations. Both had Sun Seals, the Normal blessing and an opening chest, and both tried a potion below 42% health. The comparison toggled contact recovery and level healing together. The gem collector used the same upgrade logic. On the second route it steered toward the nearest unlit sun. Runs stopped at death or 5:02, with crypts disabled. Arrival means the boss spawned at 4:30. Reproduce the current rules with `node tools/sun-seal-playtest.mjs 24 217 --first-run`.

Eight of the 24 seal-seeking Knights still fell to gas. A player now sees a warning mark, a wave that reaches the boundary as the gas arms, and a skull once it is dangerous. The gem collector does not respond to that warning. Only a human session can tell us whether the new cue is clear in the crowd.

### Longer runs on all five maps

The Tactician bot played to death or completion on Normal using seed 1212. The fresh Knight fell at 2:37. The Knight with 20 Armory ranks and prior progression finished all 15 minutes on Sunscorch and defeated three bosses. On later maps we supplied the same ranks and unrestricted equipment slots to check combat without replaying the unlock ladder. The Ranger finished Bloomvale, the Sorcerer reached 6:03 on Frostfell, the Shadow lasted 2:56 in Darkwood and the Necromancer fell at 2:37 in the Abyss. Each combination had a single run. These are smoke tests and say little about relative hero strength.

## What changed around the fight

- Moving shadows give the two daylight maps depth. Trees and props cast pixel silhouettes that fade in storms. Hawks cross the ground without changing the combat rolls.
- Approaching swarms and packs have directional sound. Each lit sun adds to a rising musical phrase. The music crossfade keeps its level through the middle. Chromium's offline audio test found a silent mute, working mono fallback and no clipped samples in the combat stress mix.
- The title shows progress toward the next hero. The destination picker shows each land even on narrow screens. Players can swipe through hero details and skip a village walk. Long menus support shoulder-button paging. Controls follow the device currently in use.
- Low health calls out an available flask. Touch shows its refill time. Soft flashes keep the hero steady during long invulnerability and Shadow Dance.

![Journey screen showing gains on the left and a playable next goal on the right](media/2026-12-12-journey.png)

The full game's Journey screen is optional after banking. A player can review gains, choose a goal, keep the loot and reach the gate with that adventure selected. The choice is temporary and editable. Daily seeds and oaths stay behind. This pass leaves save fields and reward rates unchanged.

## Performance and release checks

In a 1080p Chromium sample on integrated Radeon graphics, the opening with active seals had a median frame interval of 9.7 ms. The synthetic Elite Nightmare test started with about 2,500 enemies and six weapons. When six consecutive world draws take over 15 ms in a large crowd, the game now draws the world at its original pixel-art resolution and scales it up by a whole number. The camera, HUD and simulation retain their scale. Fewer than 400 foes returns it to full resolution.

At that stress setting the median frame interval was 39.3 ms in one control run and 34.8 and 36.1 ms in two runs with the change. The 95th percentiles were 71.7, 73.6 and 64.1 ms respectively. Enemy counts and machine load varied between samples. Motion can still stutter in this extreme case.

All 2,284 automated tests passed. The full and demo builds passed Chromium checks for movement, a field purchase, quitting, banking, selling equipment, reloading, leaving the village and opening upgrade cards on both phone orientations. We also checked a staged victory through unlock cards, gear and the next Dungeon start. Test profiles were disposable. The 467-file full release ZIP passed integrity checks.

## What still needs a player

Watch a new player decide between the second set of suns and a tempting drop. After the first fall, ask which enemy hurt them and what they intend to try next. If they cannot answer either question, improve those cues before adding another mechanic. Physical phones, controllers, headphones and Safari still need hands-on testing. On a particularly short 240×210 layout, long track titles are abbreviated.
