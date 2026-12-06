# One clean main, 6 December 2026

The owner asked for all the scattered work to be sorted into one clean `main` holding the best of it. This is what main is now, what was kept out, and why.

## Where things stood

- Local `main` was 48 commits ahead of GitHub. Codex had already merged into it, locally, the 22-24 November likeability pass (with the WebGL2 horde batch), the 27-29 November loot branch, and its own 2-4 December village integration (market square, gear merchants, Kessa, double-gold Famine, roadside purchases). None of it had been pushed.
- Two finished pieces of Codex work sat uncommitted in the working tree: the desert and frost map polish (4 December) and the Collected Gear fix (5-6 December).
- 16 branches besides main and 12 extra worktrees remained: in `output/`, beside the repo, under Codex's own folder and in Temp.

## What main holds now

`main` is GitHub's `main` (934b052) plus 58 commits, this report being the last. Besides the 48 above:

| Commit | What |
|---|---|
| 24dc781 | Desert and frost maps: layered sandstone and glacier walls, caravan and expedition camps, fading footprints, wind and glints. Codex's work, committed as found. |
| 56f952f | Collected Gear: KEEP ALL & CONTINUE, LEAVE FOR NOW, the title's COLLECTED GEAR entry, "inventory" wording. Codex's work, committed as found. |
| e2669b2 | The last two "stash" strings players saw; a local folder path removed from the 22 November review. |
| 8005b46 | The First refinement art review and its still, taken from `codex/playability-and-progression` without its 13 MB of GIFs. |
| 3a6fb36 | Fix: the camp pennants never waved and the shelters never faded (layoutChunk dropped `anim` and `fade`); the oldest footprints now fade before they drop; the trail no longer allocates each frame. |
| 0bafab9 | Fix: three tests still expected the old stash wording. CI would have failed and blocked the deploy. |
| 4222a72 | Fix: the demo offered the Daily Night on full-game maps and then threw away that run's gold and finds. Also, a Daily picked while spoils waited took over the player's next run. |
| 8c51184 | Fix: the spoils reels had no way out when confirming failed, the same trap as the one on Collected Gear. |
| 4f035d9 | Fix: the merge had brought back the crypt-stairs sign flicker that the polish pass removed. It also left the Dungeon seal described twice. |

## How it was checked

- Five reviewers read the new and merged code: the map polish, the Collected Gear work, the four merge commits, the player's journeys and dead ends, and what a push would publish (secrets, licences, personal data, large files, debug switches). Each finding of medium severity or worse was re-checked by one or two independent verifiers before anything was fixed. All six held up. Low findings that were cheap and clear were fixed alongside.
- Each fix was made by one agent and approved by a second, with tests that fail without the fix.
- The publish audit came back clean: no secrets, every commit uses the noreply address, none of the three no-redistribution knight sheets is tracked, debug switches are off and developer mode is localhost-only.
- Full test suite on the final main: 1,998 tests, all passing (none skipped), on 6 December after the last fix commit (4f035d9). No bots, simulations or browser runs were made.

## Kept out of main

These refs stay on this PC under `refs/archive/`. They are never pushed by default. List them with `git for-each-ref refs/archive`.

| Ref | Why it is out |
|---|---|
| `codex/hero-animation-v2` | Main already holds all 135 files, byte for byte or in a later repaired form (bdf17ea, c37d2b3). Merging would undo later approved art. A copy also stays on GitHub as `origin/codex/hero-animation-v2`; deleting that remote branch is the owner's call. |
| `codex/nightmare-hero-balance`, `codex/nightmare-xp-balance` | 17 November Nightmare trials that were never measured. Main's later balance pass moved the same values elsewhere. Taking them would slow the recruits' signatures by 20-57%, undo the Ranger trim, and level Nightmare about 2.6 times slower. |
| `codex/playability-and-progression` | Only its review doc and still were taken (8005b46). Its GIF recordings and the standalone Aldric strike page stay here. The Field Studio already has that page's looks. |
| `polish-2026-11-22` | Merged. Its one extra commit is a 25 November work-in-progress (Famine doubles the gold) that main rebuilt in efc32f9. |
| `review-fixes` | Pre-squash history from October. Never push it. |

The ten other branches were fully merged and are deleted. All extra worktrees were removed. Their ignored output (Codex's music logs and render scripts, hero-skin renders) was moved to `output/worktree-leftovers/` (gitignored) rather than deleted.

## Known, left alone

- The Survival stall still rolls its stock's rarity at the old Ranked stall minutes (2.5, 5.5, 8.5, 11.5), not the new stall clock (`shared/trade.js` stallMinute). Client and server agree, so nothing breaks; only the odds are a little early. A fix needs a trade report version bump.
- A game server started before 56f952f does not know KEEP ALL. Restart any running server after pulling.
- Some test titles and comments still name old buttons: WEAR / KEEP in stall-gear, STASH in village and loot-layout. These are words only, not assertions.

## Not pushed

`main` stays local, because a push publishes the village, loot and inventory changes and their new save data to the public game on GitHub Pages. When ready: `git push origin main`, then watch the "Publish the game" run.
