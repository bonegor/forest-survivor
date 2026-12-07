# Production cleanup, 6-7 December 2026

The owner asked for a code review to get the game to production: "right now it's chaotic slop that was revised oh so often." This is what the review found, what changed, the calls made without the owner, and what is left.

## How it was done

1. **Review.** One whole-client review workflow read every part of the code (game, UI, art, data, save and server, tools, tests, deploy) and filed findings; each one was checked by independent verifiers before it counted. 214 findings held up.
2. **Five fix waves.** Each wave split its work into groups that own disjoint files. In every group one agent fixed, a second agent reviewed independently (with its own test runs), and where the reviewer objected, one repair pass followed by a second review. Every group's change was committed on its own, and the full suite ran after each wave.
   - Wave 1: bugs and production risks.
   - Wave 2: dead code and stale designs.
   - Wave 3: cross-file leftovers and duplicates.
   - Wave 4: structure (splitting the two god files, one music setting, test hygiene).
   - Wave 5: comments and the README.
3. **Rules held throughout.** Seeded runs replay the same dice (no `Math.random` call added, removed or moved in the update path); art stays pixel-identical (fingerprinted before and after); the owner's settled gameplay rules stay as they are; no bot runs.

## What changed

**For players**
- Saves are at version 5. A build never reads or writes over a save a newer build wrote: it says so and asks for a reload. Two tabs finishing runs keep both runs.
- Bug fixes:
  - the ultimate pressed at the win;
  - fusion Overcharges and copper;
  - frost on crypt lords;
  - relic ranks for gear already at its top;
  - boss charges ending inside rock;
  - crypt holes over fountains and lamps;
  - the mushroom cap;
  - dark bell echoes;
  - lost-GPU recovery;
  - music the browser refused until the first gesture;
  - the Abyss's start stall and doubled walkway posts;
  - recruits' hand blows aimed past their reach.
- A readable error screen replaces a dead one. Developer hooks are off on published copies; `__fs` and developer mode work only on this machine.
- Gear has one path: every find stays sealed until the Kit decides it. **TRANSFER GEAR** (the Quartermaster's) is now a one-step move through the shared inventory, with the inventory's own checks and wording. One difference: the recipient's worn piece in that slot is swapped into the inventory, where the old transfer refused the move.
- The Gem Eater's meal is drawn as the gem it drops. A full-health potion goes to the belt.
- The game downloads only the hero sheets it draws: about 586 KB (gzipped) less on the first load.

**For the code**
- `public/js/game/game.js` went from 4,755 to 790 lines. Game is still the one class with the same public API; its methods moved word for word into prototype parts (`tuning`, `combat`, `deck`, `rewards`, `horde`, `worlds`, `powers`, `run-end`, `scene-draw`), checked method by method against the old file.
- The menus draw their heroes on a small `HeroStage` instead of half-built Game objects.
- `public/js/ui/gamescreen.js` went from 2,934 to 268 lines: the overlays live in `levelup.js`, `chest.js`, `pause.js`, `results.js`, `card-info.js` and `overlay-fx.js`.
- One copy each of what was copied many times over:
  - text fitting (`fitText`);
  - the wear rule (`wearRefusal`);
  - item panes;
  - pixel and flora painting helpers;
  - packed-frame decoding;
  - fall keyframes;
  - boss helpers;
  - `fmtClock`;
  - the run's gold multiplier (`goldMul`);
  - pitch runs.
- The battle-music choice lives only in `musicTracks`, and old saves migrate.
- Deleted:
  - the Islands ground;
  - the old hero-sheet pipeline;
  - dead HUD slots, loot levers, save fields and menu routes;
  - unused art (old boss sprites, spare crypt doors, thorn bushes);
  - the fee-less transfer API and its server route;
  - 17 dead music tracks.
- `public/js` holds 3,616 KB in 277 files (3,774 KB in 264 before the cleanup), with smaller modules.
- Comments describe the code as it is now. Dates, review ids, owner quotes and "was X, now Y" history are gone; the design rules they carried stay as plain rules. The comment pass was checked mechanically: every edited file's code, with comments and whitespace stripped, is identical to the code before it.
- The README was rewritten to match the code: saving, the full roster, the project layout, the Sprite Lab pipeline, the Abyss, forward-only releases and the developer-mode limits.

**Deploy**
- The Pages artifact went from about 921 MB to 603 MB, and the build stops past 900 MB.
- The itch copy on the site shares the site's music instead of carrying its own.
- Each push is tested once.
- Releases go forward only (noted in `pages.yml` and the README): a build from before save version 5 (934b052 and earlier) cannot read crypt-arm weapons or unsettled stall trades.

**Tests**
- 2,180 tests in 265 files, all passing (1,998 in 242 files before the cleanup).
- Tests that pinned source text (method slices, regexes over screens) now test behaviour.
- A new test draws a populated game through the GPU batch to catch any 2D call it would drop.

## Calls made without the owner

| Call | Why |
|---|---|
| TRANSFER GEAR kept, as a thin wrapper over the inventory | Removing it would take away a Quartermaster unlock players earned. |
| Desktop (Electron) save store kept | Steam is planned later. |
| 15-minute legacy combat tracks and the menu audition music kept | They are still selectable. |
| A two-tab bank shortfall is still forgiven (finding #37) | A run spends bank gold from a snapshot taken at its start; if another tab spends the same gold meanwhile, the save clamps the result at 0 instead of charging the difference. Needs an owner rule; behaviour unchanged. |
| SELL kept on the hero screen's gear dialog, now asking twice | Same as the inventory's. |
| The lantern prop's light deleted rather than wired | Nothing lit it; wiring it would change the night's look. |
| Gem Eater scan performance (#106) not changed | Not hot in practice; low value against risk. |
| Dummy `Math.random` rolls in the spawner kept | Removing them would change every seeded run. |
| Bots wear finds through the Kit and take trophy boons, like players | Bot balance numbers from before are no longer current. They were not re-measured (no bot runs without the owner). |

## Open questions for the owner

1. **#37:** when a run and a second tab both spend the same bank gold, should the shortfall come out of the run's reward (and show on the results), or should other tabs be barred from spending while a run is out?
2. **Shop keys:** the run shop's and the village shop's keyboard hint lines differ. Should they match?
3. **Sunscorch caves:** should the cave doors (`CAVE_PALETTE` in `public/js/art/terrain.js`) be retoned to the red sandstone of the desert cliffs?
4. **Unused art references:** `tools/animation-round/variants` (about 20 MB) and the review "before" folders are no longer read by any test. They still serve review pages. Move them to the private assets repo?
5. Earlier reviews' open questions still stand (see the 27 October and 29 November reviews).

## Left for later

- Splitting `public/js/ui/screens.js` (about 1,300 lines) and fitting the results rows outside `draw` (#18, stages 2 and 3).
- A shared seeded-Game test helper exists (`test/helpers/game.js`). Three files use it; about 90 more could.
- `UI` has a dead `pointerOnly` option, and `heroAttackPose` reads `inCrypt.preview` as "on the plinth" (a separate flag would be clearer).
- The old tool pages `tools/hero-redesign` and `tools/hero-v2` no longer load (they import deleted modules); they are not shipped.
