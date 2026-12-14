# Forest Survivor playability review · 14 December 2026

This review builds on the [boss, weapon and environment work](2026-12-13-arcade.md) in `f5b5738`. The quickest way to see the changes is to lose sight of the Knight in a dense wave, step into a crypt, then visit the chest with a second hero.

## Holding the centre of a fight

![Same Bloomvale wave before and after the drawing and damage label changes](media/2026-12-14-crowd.png)

A warm rim follows the hero's actual pose as enemies close in. Crowds no longer shine rows of eyes through solid bodies. Ordinary hit numbers yield space to the player, large hits, criticals and words. Optional hints and discovery banners take turns under pressure. Urgent notices can still use both slots.

At 384 or more nearby actors, the renderer sorts by depth in narrow bands and samples five parts of each ordinary walker for cover. This is an approximation. A few edges of a heavily obscured sprite may disappear. Warnings, arrivals, charges, marked foes, bosses and distinct events stay in the draw list. Every monster remains in the simulation. The collision pass reuses neighbouring indices and preserves the order of the pairs and their arithmetic.

### Measured frame intervals

Headless Chrome 159 on Windows, AMD Radeon integrated graphics via ANGLE, 1920 × 1080. The comparison used the same invulnerable Knight, seeded Bloomvale Elite Nightmare wave, six weapons, 30 seconds of fill and 240 measured frames. The simulation advanced at 60 Hz. The table reports wall-clock time between browser frames. Lower is better.

| Run | Median | 95th percentile | Average entries in depth list | Kills at finish |
| --- | ---: | ---: | ---: | ---: |
| Previous GPU renderer, middle of three runs | 35.7 ms | 48.4 ms | 2,363.1 | 3,229 |
| Updated GPU renderer, middle of three runs | 27.8 ms | 37.6 ms | 868.5 | 3,229 |
| Later repeat with the update | 31.5 ms | 44.4 ms | 868.5 | 3,229 |
| Previous Canvas fallback, 180 frames | 125.5 ms | 157.8 ms | 2,365.6 | 3,101 |
| Updated Canvas fallback, 180 frames | 68.9 ms | 87.9 ms | 872.7 | 3,101 |

The first three GPU medians were 38.0, 35.3 and 35.7 ms before and 28.4, 27.8 and 27.7 ms after. All six averaged 2,300.6 live enemies. The draw list also includes scenery. The change cut the median frame interval by 22% in this comparison. The forced 2D fallback was still slow. Experiments with software canvases, image bitmaps and a sprite atlas gave no reliable additional improvement and were left out.

With ordinary elapsed time, the Normal boss approach measured 10.4 ms median and 15.0 ms at the 95th percentile across 1,450 active frames. The extreme encounter averaged 2,348 enemies and measured 33.6 and 45.2 ms across 375 frames. Sustained 60 fps in that wave remains out of reach on this machine.

Four paired frames at each rendering scale, plus four in an Abyss crypt, compared the GPU with Canvas. At most 123 of 2,073,600 pixels differed beyond the eight-level tolerance at full size, 45 at art resolution and zero in the crypt. Repeated Canvas draws matched. Across all 23 heroes, 1,958 pose checks covered idle, movement, strikes, facing and the crowded outline in the open and underground.

## Reading the way home

![Abyss landing, Darkwood approach and Frostfell climb before and after](media/2026-12-14-stairs.png)

The six dungeon palettes now have their own masonry and fire colours. Blue steps rise to the surface. Green steps lead deeper. On entry, the hero stays visible between the braziers. On return, the sign makes room for combat prompts and warns about loose gear only when there is some. Enemies and light on unrevealed crypt tiles stay hidden. The standalone Dungeon Run retains its own visibility rules.

Two short brass sounds line up with the marks on the hold meter. They descend on entry and rise on exit. Releasing early cancels the rest of the sequence. Soft flashes keep the lights steady. The interval checks ran at 23, 60 and 144 Hz. In the isolated render the full cue peaked at 0.254 on a unit scale, the muted path at zero, with no invalid samples. A recorded crossing peaked at −13.5 dBTP. A separate combat capture with the Moonglaive and Bone King peaked at −7.1 dBTP. Both captures were checked by ear.

## Equipment and controls

![The same four finds in the shared village chest](media/2026-12-14-chest.png)

The village chest and the trader's sell grid now show the wearer with starting health, armor, damage and speed where space permits. The same calculation feeds the hero menu. A highlight leaves the current stats in place. Equipping armor changes them and storing it again restores them. The chest shows free slots, flags a full pack and has larger targets. All heroes were checked in portrait, including the taller Copper Merchant.

![Options on a 390 by 844 touch viewport before and after](media/2026-12-14-options.png)

Options uses taller rows on phones and two columns in landscape. The volume arrows used to share one half of the button, so pressing the left arrow raised the volume. Now the ends step down and up, and the ten divisions accept a direct tap. The pause test set effects to 80% then 20%, kept the clock still and returned to play.

A fresh input chooses a controller. Losing the active pad pauses the game even with a spare plugged in. Held directions repeat through the hero roster, Armory and Codex, stop at the edge and never repeat an action. Browser checks used simulated Xbox and PlayStation pads. The phone checks used emulated touch, including 320 × 568, 390 × 844 and landscape. Sixty-five first-run and hero captions at each of three sizes fit without losing words.

Chrome and Edge reproduced a stuck fullscreen request in a local cross-site embed. Expanding the game through the host, pressing the game's fullscreen control and returning to the page could disable subsequent requests. The game now checks who owns fullscreen first. A cross-site frame cannot inspect the host document, so the fallback compares its size with the screen and outer window. A frame already filling either may be treated as host-controlled. Both browsers passed the host exit, game entry, return, F11 and permission-denied checks.

## Reproducing the checks

Use a disposable browser profile. With the development server running on its normal port, the matched replay and renderer comparison are available from the repository root.

```sh
npm test
node tools/perf-browser.mjs --scene=cap --map=meadow --seed=3 --weapons=glaive,aura,lightning,fireball,frost --fixedHz=60 --frames=240
node tools/gl-compare.mjs --nightmare --map=meadow --at=720 --fill=30 --weapons=glaive,aura,lightning,fireball,frost --shots=4 --gap=1 --seed=3
node tools/map-polish-check.mjs http://127.0.0.1:3000
node tools/loot-flow-check.mjs http://127.0.0.1:3000
```

Append `--art` to the comparison for reduced resolution. For the Canvas measurement use `--url=http://127.0.0.1:3000/?gl=0` and `--frames=180` on the performance tool. To compare older code, keep the updated harness and change only the server serving the game.

## Release checks

The complete suite passed 2,341 of 2,341 tests. The release builder checked 346 modules. All 487 archive entries passed CRC and byte comparison with the unpacked build. Both Chrome 159 and Edge 158 passed desktop entry and movement, field purchase, quitting, banking the rewards, selling in the village, reloading, leaving town and both touch orientations. The separate loot check covered leaving a reward pending, optional review, a durable reload and making room without selling by accident. The mountain pass checks covered both storms and turning them off.

The tactician bot ran at 60 Hz with ordinary damage and no invulnerability. With the Armory fully upgraded on Normal, the Knight and Ranger cleared all five maps at 15 minutes each on seed 221. Without upgrades, all 23 heroes reached the 2½-minute stop on Sunscorch seed 224. The unupgraded Knight won four of eight full Sunscorch attempts on seeds 220–227. Median survival was 14 minutes 25 seconds. The same bot with no upgrades died much earlier on Darkwood in two trials. This pass leaves difficulty, loot odds and save format unchanged.

The local itch.io archive is `dist/2026-12-14/forest-survivor-polish.zip` (284,205,963 bytes), SHA-256 `f4e1b979f80b6128b2cf079e13b950053796ee091980c8b81eb9823a7daa1486`. The untracked local playback file `output/finesse/forest-survivor-polish.mp4` combines the staged crossing and combat checks. It uses the game mix, short fades and no added soundtrack.

The actual itch.io host, other GPUs, Safari, physical controllers and physical mobile devices remain unverified. Automated survival results depend on the bot and seed. They do not predict a new player's win rate.

All new pixel art and sound cues are original to this project. The accepted hero sheets, music and third-party recordings are unchanged. No new replacement assets are needed. See the [art credits](../public/assets/art/CREDITS.md), [sound credits](../public/audio/sfx/CREDITS.md) and [existing asset notes](2026-12-13-arcade.md#asset-register-and-existing-release-questions).
