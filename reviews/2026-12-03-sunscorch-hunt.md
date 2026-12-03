# The choice after the first lord

## What happened on the original build

I chose Begin Adventure on a fresh profile and headed east on Normal Sunscorch, layout seed 416. At 0:09 the hint promised a crypt about a minute away. That was the first risk I wanted to take. At 0:54 I chose the Longsword's backswing over Caltrops. At 0:58 I had 30 health, took Troll Blood and turned uphill. The clock stopped at 1:04.62.

I lost track when a level-up interrupted Doomclaw's archery volley. I took Plate Armor, came back to the same corner and fainted three seconds later. A Carrion Vulture finished the run at 1:23. The receipt explained all 107 gold, including the 75-gold grant. I spent 60 on Recovery. Next time I wanted to step out of Doomclaw's lane and turn the sword back on him.

On the next outing I stayed on the surface, evolved Excalibur and reached the Lich. A merchant sold me a reroll. When the three remaining upgrades were already on screen, the button kept my charge. In a separate purchased-Insight check with more alternatives, a single reroll replaced all three cards and I took Troll Blood.

## Three gaps we changed

1. **The road fork hid the reason to turn.** On seed 319 the caravan road passed 127 world pixels below the cave. Its original reward panel first appeared about 1.4 seconds before entry. The fork now names the hunt and technique while a passing player can still steer. After the first kill, stairs appear near that chamber. Walking up sweeps the loot and seals the tomb. Staying offers another lord and, on a clear, the altar.
2. **Reading the volley avoided damage but hardly moved the lord's health bar.** In a repeated rank-one encounter, the original Knight fainted with 3,509 of 3,672 enemy health remaining. Five dodges followed by fresh, timed strikes now killed the same archer in 15 seconds. The first Normal Sunscorch tomb also has smaller escorts. In a fresh run from spawn, the Knight cleared both lords and emerged with 49 health. The surface clock read 1:05.46 before the fights and 1:05.50 on the first frame back outside.
3. **A sealed weapon had nothing to teach in daylight.** A fresh Knight on seed 319 reached the tomb at 1:07.74 with 25 health. A potion helped him reach Plaguethorn. He passed the way up with a Padded Jerkin and 28 health, fought Bloodeye for 15 seconds and returned with a +5% damage Sunward Falchion. Carrion Vultures and Scarabs caught him at 1:55. He banked 222 gold, equipped both finds, reloaded and started his next outing with the technique active. This run began at the usual spawn and used the generated drops. A bot drove the final stretch after 13 seconds back in daylight.

That fresh Knight never saw a bolt before he died. The first compatible Falchion carried outside now gives one regular Cultist a place in the returning horde. At the same finishing-blow checkpoint, the original return fight had only scarabs for 14 seconds. On the revised return I turned toward the Cultist and cut its first bolt 6.35 seconds after emerging, at 85 health.

The fresh Knight died before the first surface boss. In a separate developed-Knight replay, I brought out an enchanted Falchion, evolved Excalibur and turned into a Lich projectile at 4:32. The result at 4:40 recorded one bolt cut. I spent identification gold on the shield, equipped the still-unidentified blade and used its technique on the next outing. The crypt, boss and menus ran at normal speed. The game's Tactician advanced the middle stretch of surface fighting.

The Frostfell gives a different reason to descend. In the first keeper checkpoint a level-one Ranger reached level 17 from one gem. On the final seed-11 replay she took one Hunting Bow upgrade, saw the stairs again and brought an enchanted Rimewake Bow outside with a lord still below. In a paired firing lane, the same arrow killed six aligned Frostbitten with an ordinary bow and seven with Rimewake. Its trail turns ice blue when the extra pierce is ready.

[The decision at the stairs](media/2026-12-03-tomb-stairs.png) · [Excalibur cutting a Lich bolt](media/2026-12-03-lich-parry.png)

## Verification

The browser routes covered passing the fork, climbing out with a lord alive, fainting and clearing both rooms. Keyboard, touch events and an emulated gamepad all climbed the new stairs. Reload preserved the paid run, equipped blade and gold. On seeds 319–324, the five ordinary archer encounters ended in five wins for the sidestep-and-counter bot and five faints for the straight approach. The sixth seed generated the copper merchant. All six road-only Knights reached level five by 1:00.

For a Node deployment, restart the server when publishing the client. The old process in the first local test still had the previous item decoder in memory and omitted the marked weapon from the receipt. The restarted server accepted the original report with both weapons. A separate uninterrupted run on the updated server also banked and reloaded the blade.

`npm test` passed all 1,441 tests. `node tools/flow-check.mjs` passed desktop entry, movement, quit, banking, reload and both touch layouts. Physical gamepads and human playtest responses are still unverified.

## What to ask in the next playtest

“When you saw the stairs back up, what made you stay or leave?” Record the first reason the player gives and the health and loot they had at the stairs.
