# Forest Survivor gameplay and release review

December 2, 2026 · Local full game and demo

## What brings a player back

The largest gap was between a first loss and the decision to play again. A new player could survive, kill enemies and return to camp unable to buy anything. The first ten counted kills now earn a one-time 75-gold Armory grant, accumulated across outings. That opens four permanent purchases to choose from. The results receipt shows where the gold came from. Across 30 simulated fresh Normal openings, all 30 could afford a first rank after one outing, up from six.

The same principle now applies inside a run. Paid rerolls prefer eligible choices the player has yet to see, and the game disables the purchase when it cannot change the offer. Finishing the learned ranks of a weapon earns an opportunity to see its matching relic when eligible. The player still needs room in the build and must earn a chest to evolve. The upgrade card names the required rank, and the pickup feedback names the chosen skill.

## Menus from first launch to replay

A dedicated menu reviewer followed one continuous journey through title, hero selection, combat, pause, upgrades, chest, results, stash, equipment and another run. Side trips covered settings, music, Codex, merchant, trophies and altar. Closing a nested menu restores focus, and spending or equipping at camp leads back to the same hero. The pause screen shows the active build, oath and progress toward the next recruit. Quitting a run asks for confirmation.

The review caught selection errors that isolated screen checks had missed. Dragging past a card on touch could commit it, long entries and short viewports could hide choices, and returning from a reward could lose the active selection. Browser checks exercised keyboard, pointer, emulated gamepad and touch, including portrait and landscape.

## Difficulty and readable danger

Opening enemy mixes now build pressure more gradually across all five maps. Normal gives the player a little more time to recover from contact. Sunscorch introduces the Lich before the Butcher and Pharaoh. Bloater gas marks its boundary before damage begins on Normal, giving the player 0.65 seconds to step out. Crypt lords mark and hold their firing lanes through the windup. A sidestep after the cue can evade the shot. Fast projectiles respect dungeon walls even across a long frame.

| Normal Sunscorch campaign | Previous boss order and gas timing | Revised encounters |
| --- | --- | --- |
| Hazard-aware Knight | No clear in 25 attempts | First clear on attempt 8 |
| Gem-seeking Knight | No clear in 25 attempts | First clear on attempt 17 |

Both campaigns started with a fresh Knight and followed the same seed sequence, 60 Hz simulation and survival-oriented spending rules. They carried eligible gear between runs and stayed on the surface. These figures measure two reproducible play styles. Ten fresh gem-seeking Knights had median survival of 114 seconds on Normal, 49 on Veteran and seven on Elite. Elite remains a severe opening for an ungeared hero. A mature profile cleared Sunscorch on Normal, Veteran and Elite. A separate surface clear unlocked Dungeon, where the subsequent run defeated all three guardians in 12:58, banked 4,748 gold and retained three sealed items through reload.

## Performance and save integrity

Character sprites now decode when needed. Across three clean Edge sessions per version, median title-screen JavaScript heap fell from about 240 MiB to 62 MiB. All 23 heroes completed their idle, left, right and diagonal animation sequences through the game renderer. Storage fixes cover quota fallback, interrupted imports and resets, incomplete server acknowledgements and disputed loot receipts. One limitation remains for simultaneous play. Two tabs that start runs from the same saved run count can bank only one of those runs.

## Release evidence and remaining decisions

All 1,429 automated tests passed. Each ZIP passed its integrity check, was extracted independently, and ran in Chromium. Both editions accepted movement and touch input, displayed level-up choices, banked a run and reopened the save without runtime errors or game-server requests. A byte comparison also matched all 415 source-derived files in each packaged folder to the reviewed source after its edition switches.

The demo supports a store button in About when built with `--demo --product-url=<absolute HTTPS URL>`. The local demo has no destination configured. These checks cover browser behavior and simulated campaigns. Physical gamepads, low-end phones and enjoyment over repeated human sessions remain unverified. For a first human playtest, watch whether a newcomer can explain their first purchase, evade a marked attack on its second appearance and choose a different build without prompting.

The [full ZIP](../dist/2026-12-02/forest-survivor.zip), [demo ZIP](../dist/2026-12-02/forest-survivor-demo.zip), [test log](../output/goty-review/suite-final.log), [hazard-aware campaign](../output/goty-review/campaign-tactician.json), [gem-seeking campaign](../output/goty-review/campaign-gems.json) and [dungeon payout record](../output/goty-review/dungeon-payout.json) are local build and review artifacts.
