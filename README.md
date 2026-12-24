# Forest Survivor

A medieval horde survival game for the browser and Windows x64. Pick a hero, auto-attack your way through ever-growing hordes, level up into evolved weapons, **survive** on five maps, each opening the next (the Sunscorch's dunes and the snows of the Frostfell by day, then by night the Bloomvale in flower, the Darkwood and the fires of the Abyss), **delve three dungeon floors** to slay the Lord of Cinders, and see how long you last in **Unlimited Survival (Ranked)**.

[Play Forest Survivor](https://gamevibe.si/) · [Watch the trailer and find your hero’s build](https://gamevibe.si/guide/) · [Listen to Fang & Feather](https://gamevibe.si/soundtrack/) · [Release kit](release/README.md) · [itch.io launch review](reviews/2026-12-22-itch-launch.md) · [Polish pass](reviews/2026-12-24-polish.md)

The game is plain ES modules with no runtime dependencies: pixel-art sprites authored as palette strings or baked sheets, procedurally painted ground, trees and dungeon tiles, a dynamic light map, and sound effects synthesized in `public/js/engine/audio.js` or recorded. Every third-party asset keeps its credits and licence beside it:

- the menus' frames, buttons and title fonts (Foozle's Lucifer RPG UI and Kenney's Fantasy UI Borders, both CC0; the Pixtura12 and Jacquard blackletters by eishiya and Sarah Cadigan-Fried, SIL OFL), baked into `public/assets/ui/` by `tools/bake-ui.mjs` and `tools/bake-fonts.mjs`: `public/assets/ui/CREDITS.md`;
- the weapon effect sprites in `public/assets/art/vfx.js`, baked by `tools/vfx/` from Sprite Fusion's pixel-art VFX (MIT, Copyright (c) 2026 Hugo Duprez): `public/assets/art/VFX-CREDITS.md`;
- the CC0 bosses, shrines, landmarks and crypts baked by `tools/bake-art.mjs`: `public/assets/art/CREDITS.md`; the Plumed Knight: `public/assets/knight-plumed/LICENSE.txt`;
- the [Fang & Feather soundtrack](public/audio/music/fang-and-feather/CREDITS.md), fifteen original pieces with [editable MIDI and arrangement notes](tools/music/fang-and-feather/README.md). [Music credits](public/audio/music/CREDITS.md) cover the earlier choices and [curated CC0 recordings](public/audio/music/curated/CREDITS.md). The playback list is `public/audio/music/tracks.json`.
- the [sound effects](public/audio/sfx/CREDITS.md) and [field recording tools](tools/foley/README.md).

## Weapon sounds

[Play the sword in the Sound Lab](https://gamevibe.si/sound-lab/?weapon=sword&listen=field) or choose **Options → Weapon Sounds**. Choose a rank to hear it against practice targets. **Apply** saves a sound for one weapon. The link opens **Field recordings** for comparison and leaves the saved choice alone.

Players without Web Audio can use a short MP3 for each cue if their browser supports adjustable audio volume. This mode plays one take per sound and keeps your saved choices for a browser that supports the full mix.

Listen for the bowstring and the arrow landing, or a glaive spinning out, passing back and catching in the hero’s hand. Each weapon and evolution has several takes. Its attack and the sound of contact are separate. A miss plays the attack alone. Armour, bone, wood and shields answer differently. See [the recording notes](tools/foley/README.md) to rebuild the banks or render a stereo reel.

## Music

[**Play Fang & Feather**](https://gamevibe.si/soundtrack/?mix=fang-and-feather-1) or open **Music** on the title screen, **Options → Choose Music** or **Pause → Music**. Each of the 15 new songs has a ten-second preview in the game. The website plays full tracks without changing game settings.

Listen for the opening call from [Through the Gate](https://gamevibe.si/soundtrack/#through-the-gate) when it returns in a minor key in [Sky Hunt](https://gamevibe.si/soundtrack/#sky-hunt). In combat, percussion joins as the crowd closes in and other instruments answer the lead as a boss weakens. In [Outfox](https://gamevibe.si/soundtrack/?mix=fang-and-feather-1&t=35#outfox), switch between **Album**, **Skirmish** and **Horde** to compare the same passage. The extra instruments require Web Audio. Downloads contain the full stereo arrangement.

**By place** plays Through the Gate in the menus and Fox & Firkin in camp. **By map** follows the landscape. **By floor** follows each Dungeon Run floor. **By boss** plays Bull Rush, Wingclap and Sky Hunt. The field song picks up where it left off after each fight. Warm Ash follows a fall. Gilded Leaves plays after a win.

New saves use **Fang & Feather**. Old Second Wind links and pins select the new song for the same destination. Earlier default slots move to the new score. Other available selections and volume settings stay as they were. The demo contains the 15 Fang & Feather tracks. An older demo selection outside the album follows the current destination. An old save without a defaults marker cannot distinguish an explicit selection of its original default from an automatic one.

Use **New Score** to switch every tab to Fang & Feather. In the full game, **Classic** and **Watchfire** recall earlier settings. **Undo Score** restores the previous choices until you edit a slot or close the panel. You can also choose an individual song for any tab.

`node tools/music-flow-check.mjs` checks the previews, loop boundaries, map changes, boss return, dungeon floors, endings and saved choices in disposable local browser profiles. Use `--channel=msedge` for Edge, `--engine=firefox` or `--engine=webkit` with the corresponding Playwright browser, and `--dir=dist/itch` for a packaged full build.

The player prefers Ogg Vorbis and can use MP3 copies of the same game mixes and previews. Only the supported format is requested. In a browser without Web Audio, direct playback is available when the browser supports volume control. In that case the game has music only.

The [Fang & Feather playtest](reviews/2026-12-18-fang-and-feather.md) covers the new soundtrack and recorded weapon sounds. The [third edition review](reviews/2026-12-18-second-wind-3.md) covers the weapon poses, Ranger’s face and previous score. The [second edition review](reviews/2026-12-18-second-wind-2.md) covers all 23 hero sheets and the in-game music layers. The [Second Wind review](reviews/2026-12-17-second-wind.md) covers the new score, three progressive gates, equipment, player progression and releases. The [Watchfire playtest](reviews/2026-12-16-watchfire.md) records the previous build. To repeat the full night, run `node tools/night-check.mjs` with Chrome installed. A scripted Knight plays a Normal Darkwood run in a disposable local profile and checks the payout after reload. Allow about eighteen minutes. Timings, music cues and the victory screen go to `tools/out/night`.

## Packages and testing

- `node tools/boot-flow-check.mjs` interrupts a dependency, simulates a stale browser cache and checks that retries stop. Use `--dir=dist/itch` to check the packaged game.
- `node tools/guide-flow-check.mjs` verifies the trailer, text description, hero links and evolution recipes across five screen sizes. The website has a field guide and album player. Packaged editions keep the in-game Journey and Music screens available offline.
- [Build the Windows x64 game and demo](desktop/README.md) with `npm run windows` and `npm run windows -- --demo`. Verify each final ZIP with the corresponding archive check. These unsigned builds run offline and store progress separately from the browser.
- `npm run itch` and `npm run itch -- --demo` produce the two HTML ZIPs. [Store listing and release notes](release/README.md) describe the differences and publisher checks.
- With Chrome and the development dependencies installed, `node tools/village-flow-check.mjs` walks all three gates and checks the return trip on desktop and two phone orientations. Pass `--demo --dir=dist/itch-demo` to check the single gate in the demo.

## Run it

```bash
npm start          # http://localhost:3000
npm run dev        # the same, with developer mode open on this machine and a restart on file changes
npm test           # every suite in test/
npm run bots       # bots play the game headlessly (see Bot play-testing)
npm run lab        # the Sprite Lab, http://localhost:3001
npm run itch       # the itch.io build (see Release for itch.io)
```

Requires Node 22 or later. `PORT` sets the port and `HOST` the address the server listens on (`npm run dev` listens on 127.0.0.1 only; set `HOST=0.0.0.0` to try it from a phone on your network). `node tools/flow-check.mjs` plays first launch, movement, a banked run and the touch card screens in a disposable browser profile; `--dir=dist/itch` checks a local release build instead, and `CHROME_PATH` points it at a browser installed in a custom location.

## Publish it on GitHub Pages

Every push to `main` that changes `public/`, `.github/workflows/pages.yml` or `tools/build-itch.mjs` publishes the game once `npm test` passes. The workflow copies `public/`, switches its copy of `public/js/engine/build.js` to `STATIC`, and adds the itch.io build at an unlisted address on the site, to play what ships before it is uploaded. Nothing else goes out: not the server, the tools or the Sprite Lab.

One-time setup, in the repository's **Settings → Pages**:

1. **Source:** GitHub Actions. Then push, or run **Publish the game** from the Actions tab.
2. **Custom domain:** enter it, and add records at the domain's DNS:
   - a subdomain such as `play.example.com`: a `CNAME` to `bonegor.github.io`
   - the bare `example.com`: `A` records to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, and `www` as a `CNAME` to `bonegor.github.io`.
3. **Enforce HTTPS** once GitHub has issued the certificate.
4. **Verify the domain** in your account's own Settings → Pages, so no one else can attach it to their site.

There is no game server on Pages, and the Pages copy never asks for one, so:

- **The save is in the browser's localStorage** (see Saving). A player can read and edit their own with the browser's tools; that reaches no one else, since players share nothing.
- **Developer mode is off.** Only the debug address (see Developer mode) opens the developer panel there, on the debug game's own save.
- **The page carries the server's content security policy** in a meta tag, all of it but `frame-ancestors`, which a meta tag can't set.
- **Saves belong to the domain.** A move to another domain starts every player afresh, unless they carry their save across with **Options → SAVE FILE**.

## Release for itch.io

After `npm ci`, run `npm run itch` for `dist/forest-survivor-itch.zip` and `dist/itch/`. For a free desktop-sized embed, start at 960 × 540 and enable click to play and fullscreen. The self-contained HTML release bundles the game with esbuild, leaves out developer tools and checks imports and [itch.io’s hosting limits](https://itch.io/docs/creators/html5). It includes sound controls, preview recordings and licences. The Node and Pages tools can still use `node tools/build-itch.mjs` to make an unbundled copy from the same release inputs.

Progress uses local storage where available. In a session-only embed, choose **Save to File** on the results screen before leaving. Restore the file from the title screen with **Options → Save File**.

`npm run itch -- --demo` writes `dist/forest-survivor-demo-itch.zip` and `dist/itch-demo/`. The demo keeps its own profile, the three starters and Sunscorch. It ships the 15 Fang & Feather songs with combat layers and browser fallbacks. Add `--product-url=<absolute HTTPS URL>` to link **About the Demo** to a real store page.

Follow the [release checklist](release/README.md) to package Windows, run cross-site save checks and assemble `dist/itch-launch/index.html`. This offline kit includes the two browser archives, two Windows downloads, a media ZIP, listing text, a captioned trailer and SHA-256 checksums.

## Releases go forward only

Never publish an older tree to undo a bad release. Saves are at version 5 (`VERSION` in `public/js/shared/profile.js`); a build from before it (commit `934b052` and earlier) cannot read crypt-arm weapons or unsettled stall trades, and would drop them from players' saves. Fix forward, or revert the bad commits on top of `main`. A build from version 5 on never reads or writes over a save a newer build wrote (`fromNewerBuild`): it says so and asks for a reload.

## How to play

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD / arrows | left stick / d-pad | drag anywhere |
| Ultimate (when the fury orb is full) | Space / E / Q | X / triggers | tap the fury orb |
| Strike (in crypts; held, it keeps striking) | X / Shift | LB / RB | hold a second finger down |
| Pause | Esc / P | Menu (Start) | ⏸ button |
| Dungeon or crypt map (only there) | Tab / M | View (Back) | the map button beside pause |
| Drink a potion from the belt | C / H | right-stick press | the flask button left of ⏸ (there while a potion is held) |
| Inventory (in the village: the stash) | I, or BAG in the pause menu | BAG in the pause menu | BAG in the pause menu (the Inventory button in the village) |
| Revisit Nanni's roadside stall | Enter or click Trade nearby | A nearby | tap Trade next to Pause |
| Nanni's shop, and the village's panels: the tab before or after | Page Up / Page Down, or Left / Right on the tab row | LB / RB | tap the tab |
| Talk in camp or set out at a gate | Enter | A | TALK or SET OUT |
| Leave through a gate | Walk through it or click its sign or road outside the fence | Push the stick through the opening | Walk through it or tap its sign |
| Show a menu tip when available | Hover or pause after moving focus | Pause after moving focus | Hold the button and lift to dismiss |
| Pet the tabby | Click it, or press Enter nearby | A nearby | Tap it |
| Visit Trade, Gamble, Inventory, Upgrades or Gates. Choose again to skip the walk | 1–5, click a sign, building or button | LB / RB to pick, A to go | tap a sign, building or button |
| In the village: back to the hero menu | Esc / Backspace | B | BACK |
| Pick a level-up card | 1–6, arrows + Enter, click | d-pad + A | tap |
| Reroll level-up | R | Y | button |
| Banish a level-up card | B (the card in focus), or BANISH then the card | left-stick press (arms it, again cancels), then A on the card | hold the card, or BANISH then tap it |
| Always take this filler (build maxed) | Shift + 1–6, or tick ALWAYS under the card | d-pad down to ALWAYS + A | tap ALWAYS |
| Fullscreen (in a fight, F11 only); the frame rate in a run | F11 / F; F3 | | |

**Options → MENU TIPS** turns extra hints on or off. With tips on, you can check what an action does before you buy, sell or leave a menu. A short tap still activates the button.

**Options → CONTROLS** lists the controls for the device in hand, read from the bindings in `public/js/engine/input.js` (`controlLines` in `public/js/ui/menu-copy.js`).

**Begin Adventure** starts a new player's first run in 15-minute Survival in the Sunscorch as Sir Aldric, the Knight, on Normal. Later, **Play** takes you to hero selection and the village. The east road leads to Survival. New gates appear as you unlock other modes. A Survival night on Normal among a save's first three runs opens with a minute of protection (`BLESSING` in `public/js/data/difficulty.js`).

**Sun Seals** appear on Normal Sunscorch around 1:12, 2:16 and 3:50 into Survival. Walk over all three floating suns in any order within 14 seconds. The third pushes back the nearby horde, heals 30% of maximum health before healing modifiers, and grants 25 seconds of Protection (half damage and regeneration). The timer pauses in crypts. You can skip a set without losing anything. On the same map and difficulty, gaining levels 5, 10, 15, 20 and 25 on the surface restores 20% of maximum health before modifiers. The cards show the amount restored.

**Reading a fight** gets easier when you know the signals. A small shield marks a hit reduced by Protection. A Bloater's gas shows an exclamation mark and an expanding ring. Step out before the ring reaches the edge and the sign changes to a skull. On Normal, overlapping clouds deal at most one gas hit per half second. Each ordinary monster and champion also needs one second to land another contact hit. Other enemies can still hurt you.

**Sound and controls** give extra warnings. Listen for the side a swarm or pack approaches from, and for the rising notes when you step on the suns. FLASHES set to SOFT keeps the hero steady during long invulnerability. Controls updates as you switch devices. Use the shoulder buttons to page through long dialogs.

**Aiming on a keyboard** uses the last direction you walked. To keep the Ranger's next volley diagonal, release both directions within 80 milliseconds of one another. Keep holding one direction to turn.

**Weapons fire by themselves**, except in the crypts. Monsters drop soul gems; every level offers cards: new weapons (the hero's own signature and the shared ones), weapon ranks and relics. Cards provide lasting upgrades for the run. The level-up screen pops up mid-fight, so its cards stay greyed for their first 0.75 s and a press then takes nothing (`LEVELUP_DELAY` in `public/js/ui/levelup.js`); Space, the ultimate's key, never takes a card. Rerolls and banishes come from the Armory's Insight and Exile ranks; a banished weapon or relic is never offered again that run. Once few upgrades are left, fillers fill the cards (`FILLERS` in `public/js/data/passives.js`): Blessings of Valor, Haste and Reach, an Overcharge for the strongest weapon at its top, Roast Chicken and a Purse of Gold. **ALWAYS** under a filler takes it at every later level-up without a screen, for the rest of the run (the pause menu's **ASK AGAIN** undoes it). Roast Chicken heals when hurt and grants Valor at full health. Its automatic choice keeps checking your health at each draw. Champions drop chests. A chest evolves the first ready rank-8 weapon in loadout order, or fuses a ready pair when no evolution is due. Other draws improve held weapons and relics while they have ranks left.

**Planning a build.** During a fight, the gold bar under your health fills as your main attack recovers. A full bar means the weapon is ready. Some weapons still need a target in range. Walk over the starter chest to upgrade something you already have.

At **LEVEL UP**, check your free weapon and relic slots. The cards describe changes for this run and warn when the last relic slot would shut out a known partner. **Pause → Details** lists the ranks you have learned, which partners you need and when to open a chest. Each starting weapon shows its recipe from the first run. The Necromancer and Copper Merchant each have two. Discover other pairings and evolution names by making them.

When a Shieldbearer blocks a hit, look for a blue glint. Its guard holds that direction for 0.9 seconds. Circle behind it or use Lightning Strike from above.

Below 35% health, a level-up also reminds you when a potion is ready. On touch, closing a reward gives you up to 0.24 seconds to put your thumb back on the stick. Moving, drinking, attacking or using the ultimate resumes play immediately.

**Journey** is available after banking a run in the full game. See what you earned across seven categories and pick a new objective. SET AT GATE prepares the next adventure, which you can still change at the gate. The selection lasts for this visit and leaves Daily and oath modifiers behind.

**The fury orb** fills from kills (each worth less the faster you kill), from blows on bosses, crypt lords and champions, from your own wounds and from fury orbs. When full, it lets you fire the hero's ultimate (`FURY` in `public/js/game/player.js`).

**Monsters** pass through props and trees and ease apart from one another, so a crowd spreads round the hero (`public/js/game/crowd.js`). Damage never knocks the hero back: monsters pressing on him only ease him off them, never as fast as he walks, and a boss or lord never moves him. A standing hero never turns.

**Quit Run** in the pause menu ends the run there and then. A run is never saved to come back to: progress (gold, wins, records, unlocks, gear) is saved only when a run ends, by death, by Quit Run, or by victory. Closing the game during a live run discards it and its trades.

On the **Collected Gear** screen, review a find to inspect it before you keep or sell it. **Keep All & Continue** puts the remaining finds in your shared inventory if you have room. **Back to Title** leaves undecided finds in **Collected Gear** on the title screen. Finish sorting them before you start the next run.

If you reload or close during the death animation or after winning, the game tries to keep the result and the loot already collected for the next launch. This needs the browser's page-close event and writable storage. Switching tabs pauses play. Use **FINISH** after collecting loot to make sure you bank the full reward.

### Crypts

Crypts lie off the roads of every map. Walk up the steps and the night's clock stops. Below, each hero fights with his signature weapon alone (the Necromancer with Raise Dead), and it strikes only when you strike. Two to four named lords (`cryptLords` in `public/js/game/dungeon.js`) sleep in rooms of their own among their packs, the lords alternating between Skeleton Archers and Skeleton Mages that mark the lanes of their volleys before they fire; a hoard keeper guards a side room (`KEEPER`), and some rooms have rows of spike plates (`TRAP`). Lords drop gear and champion chests (`LORD_DROPS` in `public/js/shared/items.js`); the last one's fall leaves an altar of cards for this run and opens a way out. The stairs you came down always lead back up (`CRYPT_LEAVE`). One crypt in twenty belongs to **Ea-nāṣir** instead (`EA_NASIR_CHANCE` in `public/js/data/enemies.js`): the copper merchant whips, casts fireballs and throws cursed copper discs; each disc that lands turns the hero's weakest ordinary weapon into a **Poor Quality Copper** of the same rank (or fills an empty slot, up to six) that throws by itself for the rest of the run. With the Phoenix Heart, a level-8 disc evolves at a chest into one of six forms (`public/js/data/copper.js`).

### Heroes

Twenty-three heroes, in the order they join (`HERO_ORDER` in `public/js/shared/profile.js`): the first roster's nine (`public/js/data/heroes.js`), thirteen recruits (`public/js/expansion/roster.js`, their weapons in `public/js/expansion/weapons/`), and Ea-nāṣir. Each joins after a run, with any hero, that lasts his time on the clock; Ea-nāṣir joins after a run won holding all six cursed copper slots (evolved ones count). The perks are the game's own text.

| Hero | Signature weapon (+ relic → evolution) | Perk | Ultimate | Joins after |
| --- | --- | --- | --- | --- |
| Sir Aldric, Knight | Longsword (+ Gauntlets of Might → Excalibur) | Bulwark: +1 armor, passive healing and +50% to all regeneration | Whirlwind | from the start |
| Lyra, Ranger | Hunting Bow (+ Eagle Feather → Stormstring) | Eagle Eye: +20% damage & attack speed, +12% crit | Arrow Storm | 5:00 |
| Eldrin, Sorcerer | Fireball (+ Spellbook → Meteor Storm) | Arcane Mind: -10% cooldowns, +10% area, +5% XP | Cataclysm | 5:00 |
| Kael, Shadow | Shadow Blade (+ Swift Boots → Shadowstrike) | Shadowstep: +18% crit, +20% speed & luck | Shadow Dance | 5:00 |
| Morvath, Necromancer | Raise Dead (+ Scholar's Crown → Legion of the Damned) and Miasma (+ Troll Blood → Pestilence), both from the start | Grave Pact: minions last 30% longer, +10% XP | Army of the Dead | 5:00 |
| Dame Seraphine, Paladin | Smite (+ Vitality Amulet → Judgement) | Devotion: all healing ×1.5, kills heal a little | Sanctum | 5:00 |
| Bramwyn, Druid | Snaring Roots (+ Hourglass → World Root) | Grove Warden: +25% damage near trees, regenerates | Overgrowth | 5:00 |
| Ylva Wolf-Tooth, Berserker | Twin Axes (+ Gauntlets of Might → Bloodstorm) | Bloodrage: up to +30% damage & +15% attack speed as health falls, +15% speed | Red Frenzy | 5:00 |
| Mercy Crane, Witch Hunter | Silver Crossbow (+ Eagle Feather → Purifier) | Inquisition: +30% damage to champions, lords & bosses, +10% crit | Purge | 5:00 |
| Garran, Footman | Linebreaker (+ Plate Armor → Iron Advance) | Drilled Guard: +1 armor | Whirlwind | 5:00 |
| Isolde, Marksman | Splitpin Crossbow (+ Eagle Feather → Splinterline) | True Aim: +10% projectile speed | Arrow Storm | 4:00 |
| Edric, Templar | Votive Edge (+ Giant's Belt → Hallowed Boundary) | Oathkeeper: potions, kill-heals and Sanctum ×1.2 | Sanctum | 5:00 |
| Sylva, Trailblazer | Wayline Bow (+ Hourglass → Runewire) | Wayfarer: +12% speed | Arrow Storm | 5:00 |
| Rowan, Thornkeeper | Briar Compass (+ Giant's Belt → Heartwood Convergence) | Bramblecraft: +10% area | Overgrowth | 6:00 |
| Vesper, Wraith | Aftercut Blade (+ Swift Boots → Echo of the Veil) | Phantom Edge: +10% speed and +6% crit | Shadow Dance | 6:00 |
| Nerezza, Gravebinder | Carrion Tithe (+ Spellbook → Ravenous Edict) | Gravecraft: the Army of the Dead stands 15% longer | Army of the Dead | 7:00 |
| Solas, Arcanist | Meridian Pendulum (+ Eagle Feather → Astral Meridian) | Quick Study: −8% cooldowns | Cataclysm | 7:00 |
| Cassian, Praetorian | Shieldward Blade (+ Vitality Amulet → Aegis Reprisal) | Heavy Plate: +1 armor, −5% speed | Whirlwind | 8:00 |
| Aurelia, Seraph | Sunwing Edge (+ Giant's Belt → Aureole Sundering) | Celestial Grace: regenerates 0.25 health per second | Sanctum | 8:00 |
| Bran, Boltguard | Ratchet Crossbow (+ Hunter's Mark → Bastion Crank) | Siege Training: +15% damage to champions, lords and bosses | Arrow Storm | 9:00 |
| Leopold, Swordbearer | Marchsteel Greatsword (+ Swift Boots → Roadbreaker) | Masterwork Steel: +8% damage | Whirlwind | 10:00 |
| Dame Maera, Sentinel | Watchblade (+ Plate Armor → Last Bastion) | Tower Guard: +2 armor, −6% speed | Sanctum | 10:00 |
| Ea-nāṣir, Copper Merchant | Whip (+ Gauntlets of Might → Lion's Lash) and Medium Quality Copper (+ Phoenix Heart → High Quality Copper (not for sale)), both from the start | Private stock: +25% gold; never encounters himself | Liquidation | a run won with six cursed copper slots |

Each hero's `targeting` line in `public/js/data/heroes.js` (the recruits' in `public/js/expansion/roster.js`) says how his weapon aims. Outside the crypts a standing hero idles and a moving one walks, his weapons firing either way; in a crypt the attack animation plays only on a manual strike, landing on the sprite's strike frame.

### Modes

- **Survival: 15 minutes and the final boss.** Night falls and three bosses arrive at 4:30, 9:00 and 13:00 (`SURVIVAL_BOSSES` in `public/js/data/waves.js`, each map naming its own). Both the clock and the final boss must be beaten to win; if the clock runs out first, the fight goes on without fresh hordes. Once both are done the field is safe: gather what is left, open chests, then **FINISH** banks the rewards.
- **Dungeon Run: 3 floors.** Each floor's guardian sleeps behind a seal that breaks once enough foes are slain and enough time spent on the floor; blows on it thaw the seal faster. Kill it, take the stairs, and defeat Azgaroth, Lord of Cinders, on floor 3. The guardians have 0.65, 2.6 and 6 times their own health (`GUARDIAN_HP` in `public/js/game/tuning.js`). The build carries over between floors. On Elite, the first floor’s steady stream builds to full pressure over two minutes. Early gems from those foes are worth up to three times as much XP. Nightmare uses full pressure from the start.
- **The Daily Night** (`public/js/data/daily.js`): one Survival night a day, the same for everyone (by its date in UTC): its map, on Veteran, under two oaths, with its own seed. **RECORDS → DAILY** plays it with any hero, on its map whether the save has opened it or not. The first try each day counts and is kept with the settings with the streak of days played; **COPY** gives its result as a line to paste anywhere. No server is needed: the pasted lines are the leaderboard.
- **Unlimited Survival (Ranked)** has no dawn. The night keeps getting deadlier, and the four lords (`RANKED_BOSSES` in `public/js/data/waves.js`) return in rotation every 4½ minutes. The score is how long you last, kept as a personal best per hero with a rank title (`RANKS` in `public/js/shared/profile.js`: Peasant up to Immortal at an hour). Ranked is always Elite, so each hero keeps one comparable best. The steady stream of enemies builds to its full rate at 2:00. Early kills in that stream give up to triple XP. The bosses and timed packs keep their schedule.

### The Survival maps

The maps (`public/js/data/maps.js`) open in turn: a night won on one, on any difficulty, opens the next (`mapLadder` in `public/js/shared/progress.js`), and the first win on each map on each difficulty pays a one-time bounty (`FIRST_WIN` in `public/js/shared/profile.js`). Each map is the Darkwood's night (the same clock, waves, swarms and three boss slots) on ground and under a look of its own (`public/js/game/biomes.js`, `biomes/`, `topology/`), with a horde of its own whose kinds keep the stats of the Darkwood kinds they stand for (`STANDS_FOR` in `public/js/data/enemies.js`), and four factors on the shared schedule: how many monsters come, the damage the hero takes, the monsters' health and the experience they give. The Abyss's factors above 1 ease in over its first three minutes (`ramp`, `foeAt`).

| Map | 4:30 | 9:00 | 13:00 | Horde | Damage | Health | Experience |
| --- | --- | --- | --- | --- | --- | --- | --- |
| The Sunscorch | the Lich | the Butcher | **Neferkhet**, the Undying Pharaoh | ×0.7 | ×0.7 | ×0.85 | ×1.3 |
| The Frostfell | the Bone King | the Lich | **Hrimgar**, the Frost Giant | ×0.8 | ×0.8 | ×0.9 | ×1.2 |
| The Bloomvale | the Bone King | the Butcher | **Sylvaine**, the Thorn Queen | ×0.95 | ×0.9 | ×0.95 | ×1.05 |
| The Darkwood | the Bone King | the Butcher | the Lich | ×1 | ×1 | ×1 | ×1 |
| The Abyss | the Butcher | **Belzakor**, the Pit Lord | Azgaroth, Lord of Cinders | ×1.2 | ×1.25 | ×1.15 | ×0.9 |

- **The Sunscorch** (open from the start), by day: a band of desert running east and west without end between ranges of red rock the hero can't climb (`topology/corridor.js`, `topology/stone.js`). Quicksand pools slow him to a third of his pace (`QUICKSAND` in `public/js/game/player.js`), and duststorms hide all but about 120 px round him (`hazards/haze.js`). Its crypts are caves in the foot of the northern range.
- **The Frostfell**, by day: a band of snow running north and south between cliffs of ice and rock. On frozen ponds the hero slides the way he came until he reaches snow or strikes something solid (`ICE`); gusts freeze whatever stands in them, the horde for longer than the hero (`hazards/gusts.js`). Its crypts' doors are igloos.
- **The Bloomvale**, at a fae twilight: an endless patchwork of flower fields and farm lanes (`topology/quilt.js`). **The Fae Thread** (`public/js/game/fae-thread.js`, `fae.js`): walking the flowers, the hero trails a silver thread, and closing a loop over it puts every monster inside to sleep for 2 s and pulls in the pickups inside. Bosses, lords, champions and the thief never sleep.
- **The Darkwood**: one endless forest of crossroads, shrines and roads, the same in every run (`public/js/game/darkwood.js`). Ranked, the Dungeon Run and a Survival run that names no map (the tests, the bots, the tools) are spent here.
- **The Abyss**: grey fault plates (`topology/plates.js`) split by rivers of lava or by chasms over the void, one or the other by the run's seed, crossed by walkways of stone, iron or bone and by natural rock causeways; the fissures and the lava light the night, and `topology/abyss.js` paints the floor.

The four map bosses fight with a night boss's kit (`kit` in `public/js/data/enemies.js`, `BOSS_AI` in `public/js/game/bosses.js`) plus one mechanic of their map's own, warned before it lands (`mech`, `public/js/game/boss-mechanics.js`). `node tools/mapgen/endless.mjs` draws a map's land (`--biome=desert`, `frozen`, `meadow` or `hell`; `--run=<seed>` or `--variant=lava|void` for the Abyss).

### Difficulty, Nightmare and oaths

Chosen on the trial screen and remembered with the settings (`public/js/data/difficulty.js`). A new player starts on Normal. Saves and run reports keep the ids `easy`, `medium` and `hard`.

- **Normal:** Veteran with an eighth of its horde (its steady stream then tripled) and no opening burst, everyone moving 15% slower than on Veteran and the monsters slower still. Gold ×0.75.
- **Veteran:** Elite's monsters with 70% less health, every blow the hero takes halved, a third as many of the monsters that shoot or lunge, half Elite's horde and 30% more of it from 9:00. Gold ×1.
- **Elite:** the night at full strength. Gold ×1.5.
- **Nightmare** (an Elite modifier, never Ranked): three times Elite's horde, six times from 1:00, each monster as strong as ever; its gold ×1.5 on top (`NIGHTMARE`).
- **Oaths** (`public/js/data/oaths.js`): vows a Survival night is sworn under on any difficulty, each with its heat (Iron, Glass, Few Hands, the Horde, the Hunted, the Restless, Kings, Famine, Silence, the Dark). Each heat point adds 10% gold, Famine alone doubling it; a win at a higher heat sets that hero's best. Ranked and the Dungeon Run are never sworn.

The clock keeps real time; `GAME_SPEED` in `public/js/data/difficulty.js` sets how fast the hero and the monsters walk, and each difficulty's `pace` scales it. At most 2,500 monsters stand at once (`HORDE_CAP` in `public/js/data/waves.js`); past that a new one takes the place of the farthest well off the screen, which vanishes unseen, with no drop, kill or experience.

### Unlocks

1. A new save has the Knight and Survival in the Sunscorch.
2. Heroes join one a run, in order (table above), when the run that earned them ends, won, fallen or quit.
3. Winning a Survival night on any difficulty with any hero opens the north gate to **Dungeon Run**. Start with the Knight.
4. Beating the Dungeon with one of the first five heroes (Knight, Ranger, Sorcerer, Shadow, Necromancer: `LADDER`) opens it for the next; every later hero may go down as soon as it is open.
5. Beating the Dungeon with the Necromancer opens the west gate to **Unlimited Survival** for every hero. This is the Ranked mode on existing saves. Equip gear and consider Second Wind and Echo before facing its Elite opening.

Weapons and relics open by milestones (`locks` in `public/js/shared/progress.js`): a time, a level, gold or bosses in one run, kills counted as on Veteran, an evolution, wins. A milestone reached mid-run says so at once and opens when the run ends.

### The village, gear and the stash

The east gate marked **Survival** is the only exit on a new save. Winning a Survival night adds the north gate, a road and a bridge to the Dungeon. The west gate opens for Unlimited Survival when the Necromancer clears the Dungeon. The southern fence stays solid. Unlocks also apply to returning players. The demo keeps the east gate only.

Walk through a gate, tap its sign or press **5**. With one gate the shortcut sets off immediately. With two or three it lists the available destinations. Choose again to skip the walk. The Dungeon sign shows a padlock when the current hero still needs a previous hero's clear. Select it to see the requirement or change heroes.

The camp has a clear market road and a fire with a place for every recruited companion. Choose a sign, a shop or a shortcut to walk there. You can steer to take over, or choose the same stop again to arrive immediately.

- **Trade** opens Nanni's shop. Buy identified gear, compare it with your hero's worn pieces, sell gear or switch to **Upgrades**. Nanni offers up to nine permanent ranks. **Full Armory** opens the whole list on the selected rank.
- **Upgrades** goes straight to the forge. Nanni and the forge share prices, unlocks, rank limits and refunds. The preview shows what the next rank does for the equipped hero. The purchase applies to **all heroes** and is saved immediately.
- **Inventory** opens the shared stash, including finds that still need identification. **Gamble** opens Kessa Knucklebones' table. You pick the kind of item. Its rarity is a surprise, at least Enchanted.
- **Set out** confirms your route. Survival offers a map and challenge. Dungeon Run and Unlimited Survival take you directly to the challenge. After returning, press Enter or A while standing at your landing to repeat that gate. Moving cancels the shortcut. Follow the merchant suggestion to inspect a recommended rank or a sealed item before spending.

Gear (helm, armor, gloves, boots, shield, weapon, amulet, ring) is Common, Enchanted or Legendary (`public/js/shared/items.js`). Crypt lords drop it unidentified: its base bonus works at once, its magic only once identified (10 gold, then 10 more each time across the save). There is one gold purse and one shared store of gear, the **stash** or inventory: 12 cells (`MAX_STASH`), open to every hero at any time, in the village, on the hero screen (**GEAR**) and mid-run (**I**, or BAG in the pause menu). Each hero keeps his own eight worn slots. Gear worn mid-run takes effect at once.

During a Survival night **Nanni's roadside stall** sets up at 3:35, 5:50, 8:10 and 12:10 (in Ranked at 2:30 and every three minutes after; `STALL_CLOCK` in `public/js/shared/trade.js`) and stands for 45 s, with BUY, SELL, GAMBLE and SERVICES. The first walk up to each stall opens it. After leaving you can cross the same spot safely. Choose Trade nearby to reopen the same stock. Nothing a run does is saved while it lasts: its report carries the stash as it began and ended, the stall's deals and the bank gold spent, and the save settles them when the run ends. **The potion belt** keeps potions walked over at full health (two places, three with the Belt Pouch; `public/js/game/loot/potion-hud.js`); it lives on the run and ends with it.

### Weapons, relics and evolutions

Each hero's signature weapons (table above) are his alone; every other weapon is **shared by all** (`SHARED_WEAPONS` in `public/js/data/heroes.js`, the weapons in `public/js/data/weapons.js`), and so are the relics (`public/js/data/passives.js`). Learn all eight weapon ranks, hold its matching relic and open a chest to evolve. A bonus weapon rank from gear improves the attack but cannot substitute for learning the final rank. Gear that supplies the right relic counts while you wear it. The **Phoenix Heart** gives one revive. While you hold it, it can replace a matching relic for evolution. If a revival uses it up, it can return to the card pool five levels later.

- Normally, evolve the Knight's Longsword to put the Heart on sale in the Armory. Buy that rank once. In each run evolve a signature weapon to find the Heart on level-up.
- As the Copper Merchant, evolve the Whip in that run to unlock the Heart for Medium Quality Copper. You can skip the Armory purchase.
- Carrying a cursed copper disc also opens the Heart for that run, even if you lost your signature weapon.

| Shared weapon | Opened by | + Relic | Evolves into |
| --- | --- | --- | --- |
| Throwing Axe | open from the start | Giant's Belt | Whirlwind |
| Guardian Blades | open from the start | Plate Armor | Aegis |
| Moonglaive | open from the start | Lodestone | Lodestar |
| Caltrops | open from the start | Lucky Clover | Razor Field |
| Frost Nova | surviving 1:00 in one run | Vitality Amulet | Frozen Heart |
| Lightning Strike | 1,000 monsters slain | Echo Rune | Thunderstorm |
| Firebomb Flask | reaching level 10 | Hourglass | Hellfire |
| Bramble | 15,000 monsters slain | Plate Armor | Briarheart |
| Will-o'-Wisps | reaching level 30 | Lucky Clover | Fae Lanterns |
| Arcane Ray | a boss slain | Giant's Belt | Prismatic Ray |
| Chain Lightning | evolving Lightning Strike | Spellbook | Storm Lash |
| Consecration | falling 10 times | Troll Blood | Sanctuary |

**The second circle**, hidden in the Codex until a night is won:

| Weapon | Opened by | + Relic | Evolves into |
| --- | --- | --- | --- |
| Gale Horn | a night won | Swift Boots | Tempest |
| Lighthouse Lantern | surviving 12:00 in one run | Spellbook | Beacon |
| Banshee Bell | 3 bosses slain in one run | Vitality Amulet | Death Knell |
| Grappling Hook | 60,000 monsters slain | Plate Armor | Kraken Chains |
| Starfall | 1,500 gold picked up in a run | Echo Rune | Comet Shower |
| Runestone | a night won on Elite | Eagle Feather | Runestorm |
| Leech Chains | reaching level 55 | Troll Blood | Blood Tether |
| Grave Hollow | a Dungeon Run won | Lodestone | Abyss |
| Puffcap Spores | 3 nights won | Lucky Clover | Fairy Ring |
| Reaper's Scythe | 120,000 monsters slain | Scholar's Crown | Harvest Moon |
| Hex Hourglass | a night won with 3 different heroes | Hourglass | Doom |

Monsters slain count as on Veteran. Any open shared weapon can be **left at home** in the Codex, never offered in a run until taken along again: up to five at once, a slot opening at each of 10, 500, 3,000, 10,000 and 30,000 monsters slain (`exclusionAt` in `public/js/shared/progress.js`).

- **Fusions** (`public/js/data/fusions.js`): two evolved shared weapons, both held, fuse at a chest that has no evolution to make, freeing a slot.
- **Reactions** (`public/js/data/reactions.js`): Shatter, Scald, Combust and Exposed, one weapon cashing in what another leaves on a foe.
- **Boons** (`public/js/data/boons.js`): relics that bend a rule for a price, offered by a boss's trophy and a crypt's altar, never on a level-up or in a chest.

`tools/dps.mjs` scores each weapon against frozen anchor medians in four fights (a horde, a tougher crowd, a wall that never dies and a boss): signatures belong at 1.5-2.5× the anchors at levels 1 and 8 (2-3× evolved), shared weapons at 0.5-1.2× (0.8-1.6× evolved). It also flags a signature under the anchor's damage on the horde or over 5× on the boss.

### The Armory, the Codex and the records

Gold from runs buys permanent ranks (`UPGRADES` in `public/js/shared/profile.js`): Arsenal and Reliquary (weapon and relic slots; a new save has three of each), Might, Armor, Vitality, Recovery, Haste, Reach, Swiftness, Magnetism, Fortune, Wisdom, Greed, Insight (rerolls), Exile (banishes), Endurance (effect duration), Velocity (projectile speed), Echo (an extra shot, strike or target on supported weapons), Second Wind (up to two revives) and the Phoenix Heart. Each rank costs more than the last; all ranks can be refunded at any time.

A point of **armor**, wherever it comes from, takes a tenth off what is left of a blow, or a whole point of damage where that is more: one point takes 10%, five 41%, ten 65%. Armor never stops more than 95% of a blow, and a blow always does at least 1 (`armored` in `public/js/game/player.js`).

The Codex has WEAPONS, RELICS, ULTIMATES and EVOLUTIONS; RECORDS has OVERVIEW, HEROES, RANKED, DAILY and HISTORY (the last ten runs, kept in this browser). The results screen stamps NEW BEST on every record a run beats and counts the gold home.

## Saving

Where the save lives depends on how the game is served (`public/js/engine/storage.js`):

- **The published game** (GitHub Pages, the itch.io build and the demo) has no server. It keeps the profile in the browser's localStorage, through `saveBox` (`fs_lprofile`; the demo's `fs_demo_profile`). Only where the browser refuses localStorage does it fall back to a cookie, split into chunks where it must; a save still in a cookie moves into localStorage the first time it is read. In a frame of another site's page (itch.io's) that cookie is a partitioned third-party one (`SameSite=None; Secure; Partitioned`), kept for the framing site alone. When the game loads, and after an erase, a throwaway key written and removed again tells whether the browser keeps a save at all (`checkKeeping`): where it keeps none, the title says so at once and the session's progress is kept in hand until the page closes. The save is not encrypted: without a server the key would ship in the page. **Options → SAVE FILE** writes it to a file (`forest-survivor-save-<date>.txt`) and reads one back, through the same checks as the browser's own save (`exportSave`, `readSaveFile`, `importSave`), since such a save lives in that browser alone; in a browser that keeps none, a save file loaded is played in hand for the session.
- **The local Node server** (`server.js`, `npm start`) keeps the profile in an encrypted (AES-256-GCM), HttpOnly cookie, `fs_profile`, behind `/api`. It keeps no database; the only thing it writes to disk is its cookie key (`.data/cookie-secret`, or set `COOKIE_SECRET`). It compresses a large profile before encryption and keeps the cookie under 4,096 bytes, shortening only the presentation history of a large loot record if it must. An older signed cookie is accepted once and re-issued encrypted.
- **The debug address** (see Developer mode) keeps a save and settings of its own in the browser (`fs_dprofile`, `fs_dsettings`), even where the server serves the game, so nothing played there touches the player's own.

Settings (`fs_settings`: volume, screen shake, damage numbers, CRT, FPS, and the difficulty, Nightmare box, oaths and map last chosen) live in the browser's storage, a cookie only where localStorage is refused. Conveniences live in localStorage alone and are simply absent without it: `fs_seen` (what the Codex and level-ups have shown, for the NEW marks), `fs_fusions` (the fusions this browser has made) and `fs_history` (the last ten runs). The report of a run that has ended waits in the browser (`fs_spoils`) until the save has banked it, so a run whose save failed is sent again. A run cookie left by a build that kept runs (`fs_run`, `fs_lrun`, `fs_drun`) is deleted when the game loads.

The same rules apply wherever the save lives (`public/js/shared/profile.js`, shared by the server and the browser; the static save accepts up to 128 KiB, `MAX_STATE`). Every run report is untrusted: gold is capped by the run's length, gear by the crypt lords it could have reached (`MAX_LORDS` in `public/js/shared/items.js`), a victory counts only if the run lasted long enough, a run in a mode the hero hasn't unlocked is refused, and a run that traded at Nanni's stall has every deal rolled again from its keys (`public/js/shared/trade.js`) and paid for before anything is delivered (`applyRun`, `sanitizeRun`). The game runs in the browser, so these are bounds, not proof: a hand-made report within them is still paid.

A save that exists but can't be read (damaged, tampered with, or written under another server key) is reported on the title screen with an offer of a fresh start, and left untouched until the player accepts, so restoring the right key brings it back. A game server that is there but not answering is never mistaken for static hosting: the title screen says it can't be reached and offers to try again.

**If you run the Node server for others, set `COOKIE_SECRET` to a long random value and keep it stable.** If the key changes, for example because `.data/` isn't kept between deploys, every existing save becomes unreadable at once.

### Server API

| Method | Path | Body | Effect |
| --- | --- | --- | --- |
| GET | `/api/state` | — | the profile, with `unreadable: { profile: true }` when the cookie can't be decrypted and `newerSave: true` when a newer build wrote it |
| POST | `/api/run` | the run's report: `{ mode, map, diff, nightmare, hero, victory, time, gold, picked, kills, level, floor, ... }` | a run has ended: pay out its gold, record wins, achievements and Ranked bests; the reward lists anything newly unlocked |
| POST | `/api/run/trades` | the same, with a `trade` block | the same for a run that traded at Nanni's stall or moved gear, settled as above |
| POST | `/api/spoils` | `{ id }`, or a decision on one find | mark a run's spoils revealed, or identify, wear, stash or sell a find |
| POST | `/api/inventory` | `{ hero, source, slot or index, action, expected, ... }` | equip, stash, sell or identify a piece of gear |
| POST | `/api/village` | `{ action: 'buy', ... }` or `{ action: 'gamble', ... }` | buy from Nanni's village shelf or gamble with Kessa; answers the profile and the item |
| POST | `/api/buy` | `{ id, expectedRank? }` | buy a permanent rank at the forge or market. A stale rank is rejected before charging gold |
| POST | `/api/home` | `{ id, on }` | leave a shared weapon at home, or take it along again |
| POST | `/api/refund` | — | refund all Armory ranks |
| POST | `/api/reset` | — | wipe progress |
| GET | `/api/dev` | — | developer mode status: `{ enabled, open, authed }` |
| POST | `/api/dev/login` | `{ key }` | start a 12-hour developer session (with `DEV_KEY`) |
| POST | `/api/dev/logout` | — | end the developer session |
| POST | `/api/dev/profile` | `{ profile }` | replace the whole profile (developer session only; still sanitized) |

A POST must be `application/json` (else 415) holding a JSON object (else 400). Any other path under `/api/` is a 404. A save a newer build wrote is answered with a 409 and never written over. Cookies are `SameSite=Lax`, and `Secure` behind HTTPS (including `X-Forwarded-Proto`).

## Developer mode

A panel for editing the save and bending a run, for testing (`public/js/dev/panel.js`, left out of the itch.io build). Press **`** (backtick) in the game, or add `?dev` to the address for a small **DEV** button (handy on a phone).

| The game served by | Who can use the panel |
| --- | --- |
| `npm run dev` | anyone who can reach the server, no key; it listens on this machine only unless `HOST` says otherwise, and restarts on file changes |
| `DEV_KEY=<long secret> npm start` | whoever logs in with that key; the session lasts 12 hours |
| `npm start` | nobody |
| static files (GitHub Pages, any static server) | only when the game is opened on this machine (localhost, 127.x.x.x, [::1]); the published game has no developer mode |
| the itch.io build or the demo | nobody |

The server checks every edit, so the panel's code unlocks nothing for players.

- **Save file:** presets for each rung of the ladder (fresh start, Survival ladder done, Dungeon open to all, unlock everything, +10 000 gold, max/clear Armory); gold, heroes, achievements, Ranked bests, victories, Armory ranks, records; and a raw JSON editor.
- **This run:** invincibility; freeze; levels; full heal and fury; max or evolve all weapons; give any weapon or relic; raise, lower or remove each weapon and relic (`Game.removeWeapon`); move the clock to any m:ss (`Game.setTime`), the horde, swarms and bosses following the new minute; open a chest; kill all foes; spawn any boss; next dungeon floor; win or die now. Results go through the normal rules, so a developer win records wins and unlocks like a real one.

The browser console's test hook `__fs`, with `__fs.sim(seconds)` to fast-forward the current run with the autopilot bot (`__fs.sim(60, { bot: 'kite' })` with another strategy), exists only when the game is opened on this machine (localhost, 127.x.x.x, [::1]), never on a published copy.

**The debug address.** An unlisted address (a random token as a query flag, `DEBUG_FLAG` in `public/js/engine/debugflag.js`) opens the game with every hero, every mode and every Survival map unlocked, wherever it is served, GitHub Pages too, but never in a release or demo build. Its developer panel is open from the start, and the Armory is free: inspect a tile and choose **ADD RANK**, **CLEAR RANKS** at maximum, or **MAX ALL** and **CLEAR ALL**. It keeps its own save (see Saving).

## Project layout

```
server.js                  the optional Node server: serves public/, keeps the save in an encrypted cookie (/api)
public/index.html          the game's page; public/js/boot-guard.js reports a module that fails to load
public/js/main.js          boot, screens, main loop, the developer panel's loader, the on-this-machine hooks (__fs)
public/js/engine/          view scaling, input, bitmap font, pixel buffers, sprites, audio and music,
                           the save (storage.js), the build flags (build.js), the GPU horde batch (glbatch.js)
public/js/shared/          rules shared by the server and the browser: the profile and its ladder (profile.js),
                           milestones (progress.js), gear (items.js), the traders' stock (trade.js),
                           spoils, run history, the demo's limits
public/js/data/            heroes, weapons, relics, enemies, waves, difficulty, the Survival maps, oaths, boons,
                           fusions, reactions, the Daily Night, copper, loot levers, the traders' words
public/js/expansion/       the thirteen recruits: roster, signature weapons and how each strikes
public/js/game/            a run: game.js (the Game class) and the parts of its prototype (tuning, combat,
                           deck, rewards, horde, worlds, powers, run-end, scene-draw, hero-stage); player,
                           enemies, bosses, weapons, projectiles, effects, pickups, particles, lighting, HUD;
                           the worlds (darkwood.js, forest.js, dungeon.js, village.js), each map's look
                           (biomes.js, biomes/), ground (topology/) and hazards (hazards/); loot/, the
                           potion belt, the run's gear moves and Nanni's stall
public/js/ui/              UI toolkit and menu screens; the run's screen (gamescreen.js) and its overlays
                           (levelup.js, chest.js, pause.js, results.js, card-info.js, overlay-fx.js,
                           trophy.js); the inventory (bag.js), the shops, the village and its panels
public/js/art/             palette and sprite data, procedural scenery, the heroes' sheets (approved-heroes.js,
                           field-heroes.js), the other maps' horde (monsters-maps.js), the map bosses
                           (bosses-reforged.js) and flora (flora-<look>.js), the village (village/)
public/js/bots/            play-testing bots: strategies, level-up policies, driver
public/js/dev/             the developer panel (left out of the itch.io build)
public/assets/             baked art: hero sheets, CC0 art and effects, UI pieces and fonts, with credits
public/audio/              music (tracks.json lists what plays) and recorded sound effects, with credits
public/field-studio/       the Field Studio: each hero's looks compared in the field
public/sound-lab/          the weapon sound dashboard (Options → WEAPON SOUNDS)
public/skins/              the approved hero roster
desktop/                   Windows offline host, saves, notices and two-launch archive check
test/                      node:test suites
tools/                     builds and bakes, previews, headless play-testing, profiling, art and music workbenches
gms/3001/                  the Sprite Lab: compare sprites and pick what the game uses
reviews/                   design and code review notes
```

**The horde on the GPU.** Chrome's 2D canvas pays a fixed cost for every `drawImage`, and each monster takes several a frame (shadow, body, the weapons' mask, night layer, eyes), so a thick horde would cost the frame more than anything else. `public/js/engine/glbatch.js` is a WebGL2 canvas that answers the few 2D calls those passes make, so the game's own draw code runs on it unchanged: each picture is copied once into an atlas and each call only queues a quad (`test/glbatch-passes.test.js` checks the calls; `tools/gl-compare.mjs` compares a frame with the 2D canvas's pixel for pixel). Without WebGL2, on a software GPU, with `?gl=0` in the address, after a lost context, and in Node (the tests and the bots), the 2D canvas draws it all.

### Tool pages

**Options → WEAPON SOUNDS** opens the weapon sound dashboard (`public/sound-lab/`): hear each weapon's level 1, max-level and evolved attacks, or a fusion's, audition the recordings, and **Apply** one for that weapon in this browser and the open game. The **Field Studio** (`public/field-studio/`) shows each hero's looks side by side at the same scale, walking, striking and falling, with a combat trial (**Playtest**) and a shortlist kept in this browser (**My picks**).

### Original hero sprites

All 23 heroes use their original V1 sheets throughout the game. A Wild Mushroom doubles damage and adds 30% movement speed for 20 seconds of play. A second mushroom refreshes the timer. The character, portrait, attack and fall keep their original art. Old links with `?heroes=v1` or `?heroes=v2` open the same game.

The original art files remain intact. [Hero framing](public/js/art/hero-framing.js) holds portrait centers, the Footman’s thrust alignment and the Sentinel’s shield flare position. The sprite engine decodes frames as it needs them. Changing a registration point leaves the hero’s collision circle and attack range alone.

Earlier redraws are available in the source comparison tool. Run `node tools/hero-versions/serve.mjs`, then open [redraw and original](http://127.0.0.1:3019/) or [V2 and original](http://127.0.0.1:3019/?compare=wild). The right side shows the game. Check idles, walks, field combat, crypt strikes, selection and falls. **Eight directions** lets you follow the aim of a bow, crossbow, thrown blade or spell. Both archives stay out of the store builds.

```sh
node tools/hero-versions/check.mjs
node tools/hero-versions/check.mjs --wild
node tools/hero-versions/wild-check.mjs
```

The first two write roster comparisons to `output/hero-versions/`. The third collects a mushroom in the field and checks the same hero remains visible through collection, pausing and expiry. Pass `firefox` or `webkit` to run it with those Playwright browsers installed.

The [third edition review](reviews/2026-12-18-second-wind-3.md) covers the earlier forward guards and performances. The [Watchfire playtest](reviews/2026-12-16-watchfire.md) covers the prior hero designs, camp, menu help and score. The [earlier gameplay review](reviews/2026-12-15-gameplay.md) covers progression and the original V1 to V2 comparison.

### Sprite Lab

Every sprite anyone has proposed for the game is in one place: `npm run lab`, then http://localhost:3001 (`gms/3001`). Online, for the repository's owner only: https://lab.gamevibe.si (below).

- **The game** (the lab's front page) is the real game with any sprite in any part. Walk the hero round, bring monsters, line every part up to compare sizes, recolour what a part wears, and pick what the game uses (`picks.json`, in the private repository below).
- **Compare** (`compare.html`) shows every sprite for one hero class or monster part side by side, at the game's scale with their feet on one line: the game's own sprite, every proposal grouped by batch, your recolours and the scouted packs, walking, standing or attacking, facing either way. Each card can be tried in the game or made the pick.

The proposals are sheets in `gms/3001/sprites/lab/sheets/`, listed in `gms/3001/sprites/lab/catalog.json` (its `about` field gives the format). A new proposal goes in there as a sheet plus an entry, not as a module in `public/js/art`, which holds only what the game draws.

A pick doesn't change the game by itself: the game is public, so what ships is chosen in code. The heroes ship as the approved sheets in `public/assets/heroes-approved/` (written by `tools/import-approved-heroes.mjs` and `tools/animation-round/build.mjs`), drawn by `public/js/art/approved-heroes.js`; the Knight and Ea-nāṣir have art of their own. A look adopted in the Field Studio (`public/js/art/field-picks.js`) is baked by `node tools/bake-field-picks.mjs` into `public/assets/field-heroes/`, and the same bake writes `public/assets/heroes-approved/game.js`, the sheets the game decodes; run it again after rebuilding the approved sheets. The sprites the lab's picks replaced stay in the lab as "Original" (`gms/3001/sprites/lab/src/originals.js`).

The scouted packs, the music scout and the lab's saves (picks and recolours) are in a private repository, `bonegor/forest-survivor-assets`, because several packs forbid redistributing their art. Check it out next to this one, as `forest-survivor-assets`. The lab then serves its files ahead of its own and writes its saves there, committing and pushing each save after pulling what was saved elsewhere. Without it, the lab shows the game's own sprites and the proposals, and keeps its saves in `gms/3001`.

**Online, in a codespace.** https://lab.gamevibe.si is a GitHub Pages redirect from `bonegor/gamevibe-lab`. It opens https://codespaces.new/bonegor/forest-survivor?quickstart=1, which resumes your codespace or offers to create one. `.devcontainer/` asks for access to the private repository, checks it out, and runs the lab on port 3001, which only the codespace's owner can open; the lab opens in a new tab.

**The sprite tuner.** An unlisted page on the site shows every hero, monster, boss and minion as the game ships it, built by the game's own code, and tunes its colours online: brightness, contrast, saturation, hue, gamma, a lift for the darkest tones, the outline's colour and a 1 px pale rim outside the outline. The sliders move the sprite's palette colours, never its pixels. Each sprite is shown at 1×, at 4× and in the night's light over the forest, a crypt and the catacombs, beside the hero for scale, with the mean luma of its pixels before and after. A sprite's look comes out as a code (`FS tune spider lift=40 ink=3a2e4a rim`), or every change as one blob, and `node tools/bake-tune.mjs <file>` bakes them into `public/js/art/tuned.js`, which `public/js/art/defs.js` lays over the art and `spriteBuffers` (`public/js/engine/sprites.js`) draws, in the game and in `tools/preview.mjs`. The art files stay as drawn. `--out=<file>` bakes into another file first, to look with `node tools/preview.mjs spider --tuned=<file>`.

### Development tools

```bash
node tools/preview.mjs knight bat --scale=8      # render sprites to tools/out/sheet.png
node tools/play.mjs smoke                        # headless screenshots (needs the server running)
node tools/play.mjs sim --hero=archer --mode=s15 --secs=900   # bot plays a run, logs progress
node tools/play.mjs ui                           # screenshot the menus and overlays
node tools/balance.mjs --hero=knight --configs=s15:medium,s15:hard --runs=2   # bot balance report (Veteran, Elite)
node tools/watch.mjs --mode=s15 --from=0 --to=600 --every=60                # gameplay screenshots over a run
node tools/bots.mjs --bot=idle,circle,kite --runs=10                         # bots compared headlessly, no server needed
node --expose-gc tools/perf.mjs --detail --sites=20                          # frame cost and garbage around minute 10 (update, drawing, HUD)
node --expose-gc tools/perf.mjs --scene=cap                                  # the same at the horde cap (Elite Nightmare, 12:30)
node tools/perf-browser.mjs --scene=normal --trace                           # real frames in Chrome: frame times, hitches, shader stalls (needs the server)
node tools/perf-browser.mjs --scene=cap --profile "--url=http://localhost:3000/?gl=0"   # the same the 2D way, with the heaviest functions
node tools/gl-compare.mjs --diff=hard --nightmare --at=600                   # one frame drawn by the GPU batch and the 2D canvas, pixel for pixel
node tools/dps.mjs --only=bow,axe --workers=6                                # each weapon's damage a second and its band against the frozen anchors
node tools/mapgen/endless.mjs --biome=desert --views-only                    # a map's land (frozen, meadow, hell; none: the Darkwood)
```

## Bot play-testing

`node tools/sun-seal-playtest.mjs 24 83` compares the same gem-seeking Knight with and without detours for Sun Seals, first on a fresh profile and then with 20 Armory ranks. Both routes run seeds 83–106 at 60 Hz. Each run stops at death or 5:45. The report counts first boss arrivals and survivors at the cutoff.

`node tools/sun-seal-playtest.mjs 24 217 --first-run` focuses on the first 5:02 with a fresh Knight. It adds the opening strongbox at camp and has the bot try to drink a potion below 42% health. See [the gameplay review](reviews/2026-12-12-gameplay-polish.md) for the comparison.

Scripted bots play the real game in Node, with no browser or server: draw calls go to a dummy canvas and `Math.random` is seeded per game, so a seed always replays the same game, many times faster than real time. Compare strategies, heroes and modes over many runs:

```bash
npm run bots                                    # every strategy · Knight · 15-minute night · 3 runs
node tools/bots.mjs --bot=idle,circle,kite --hero=knight --mode=s15 --runs=10 --seed=1
node tools/bots.mjs --bot=kite:r=40,kite:r=60 --hero=all --max=10:00 --each
node tools/bots.mjs --bot=gems --pick=all --armory=max --json=tools/out/gems.json
node tools/bots.mjs --bot=gems --nightmare                # Elite, three times the monsters
node tools/bots.mjs --list                      # strategies, their parameters and the level-up policies
node tools/bots.mjs --bot=autopilot --diff=normal --map=desert --runs=2 --jobs=2
node tools/campaign.mjs --diff=normal --goal=maps --campaigns=1 --runs=20 --jobs=1 --each
node tools/pressure.mjs --diff=normal --map=desert --json=tools/out/pressure-normal.json
```

The bot, pick, hero and mode options take comma lists (or `all`), and the report gets a row per combination: games won, died and still standing, the median, mean and range of time survived, kills, gold picked up and banked, level, damage taken a minute, bosses slain and what landed the final blows. Run *i* of every row plays seed *seed + i*, so rows compare like for like. `--diff` is `normal`, `veteran` or `elite` (the default), `--map=ID` selects a Survival map (Ranked and the Dungeon Run keep to the forest), games step at a fixed 60 Hz (`--hz`), run on all cores but one (`--jobs`) and stop at `--max` game time (an hour by default). `--each` adds a line per game (build, damage by source, what killed it) and `--json=FILE` keeps every result. To compare heroes, play 24 seeds (`--runs=24`) and count the runs that fall before 1:15 (the first wave), at 1:15-3:20 (the second, with the slimes), at 3:20-5:40 (the first boss and the Bloaters) and the wins, not the medians: any change reshuffles the level-up rolls, so a median over a few seeds swings widely.

A campaign starts from a fresh save on the desert, plays with the save's real slots, unlocks and worn gear, banks each run as the browser does and spends its gold in the Armory. It stops at the first win by default; `--goal=maps` continues onto each newly opened map until the ladder is won or the run limit is reached. The pressure calculator (`pressureTable` in `tools/pressure.mjs`) estimates arrivals minute by minute without playing a night, sharing the live spawner's opening delay, head start and swarm batches.

| Strategy (`--bot`) | Plays | Parameters (`name:key=value`) |
| --- | --- | --- |
| `tactician` | collects experience and chests, plans safe steps around terrain and visible hazards, and faces directional attacks at release | |
| `idle` | stands still and lets the weapons work | |
| `circle` | walks a circle around where it started | `r=90`, `dir=1` (-1 turns the other way) |
| `kite` | backs away from foes and missiles within `r`, toward the open side | `r` (30 px for the Knight, whose sword reaches about 35; 60 for the others) |
| `gems` | goes for the best gem or pickup within `reach`, swerving around foes closer than `avoid` | `reach=200`, `avoid=36` |
| `random` | takes a new random heading every `every` seconds | `every=1` |
| `autopilot` | plays like a decent player: circles the horde, dodges missiles and slams, hunts bosses while healthy, loots when calm, finds the dungeon's guardian and stairs | |

All of them press the ultimate when it is ready unless given `ult=0`. None of them walks the village or shops at Nanni's stall; a find is worn when it is the better piece. When a bot doesn't choose its own level-up cards, `--pick` does: `build` (the default: grow weapons, add up to four, the shared ones that suit the hero first, then the relics that evolve them, then useful relics), `tactical`, `first`, `random`, `weapons` or `relics`. A weapon that flies only where the hero faces (the Hunting Bow) fares badly with the strategies that walk away from foes or stand.

### Writing a strategy

A strategy gets a read-only view of the game every tick and says where to walk; it may also choose level-up cards. Save one as a module and pass its path to `--bot`:

```js
// mybot.mjs:  node tools/bots.mjs --bot=./mybot.mjs:panic=40,gems
export default {
  about: 'Runs from anything within `panic`, else walks to the nearest gem',
  params: { panic: 30 },
  make({ panic }) { // once per game; keep any state in this closure
    return {
      tick(v) {
        const foe = v.nearest(panic);
        if (foe) return { x: -foe.dx, y: -foe.dy, ult: v.me.ultReady };
        const gem = v.pickups(300).find((p) => p.kind === 'gem');
        return gem ? { x: gem.dx, y: gem.dy } : { x: 0, y: 0 };
      },
      pick: (cards) => cards.findIndex((c) => c.type === 'weapon'), // -1 leaves it to --pick
    };
  },
};
```

`tick` returns `{ x, y, ult }`: a heading, whose length (capped at 1) is the share of full speed, and whether to press the ultimate. A bare `(v) => ({ x, y })` function works too. Positions are world pixels, `dx, dy` point from the hero to a thing and `d` is its distance; lists come nearest first.

| View | |
| --- | --- |
| `v.t`, `v.dt`, `v.phase`, `v.kills` | seconds survived, the step length, how far the night's enemy mix has advanced, kills |
| `v.me` | `x, y, hp, maxHp, hpFrac, level, fury, ultReady, speed, magnet, armor, weapons, passives` |
| `v.enemies(r)`, `v.nearest(r)`, `v.boss` | awake foes within `r` (`x, y, dx, dy, d, r, hp, type, boss, elite, dmg, speed, fly`); the boss being fought |
| `v.shots(r)`, `v.hazards(r)` | enemy missiles; telegraphed slams yet to land (`shape`, `r`, `left` seconds), and what lies on the ground now and hurts or hinders, with `left` 0 (a Bloater's gas, a map boss's quicksand, ice, thorns or fault) |
| `v.pickups(r)` | gems and loot: `kind`, `value`, `pulled` (already flying in) |
| `v.world` | `dungeon`, `solid(x, y)` (walls, and a Survival map's mountains, cliffs, water, lava and void), `path(x, y)` (next step of the shortest walkable path), `stairs`, `guardian` |
| `v.rng()` | the bot's own seeded dice |

Level-up cards are `{ type: 'weapon' | 'passive' | 'bless' | 'haste' | 'reach' | 'over' | 'heal' | 'gold', id, name, level, isNew }`, and `pick` returns the index of one. The built-ins live in `public/js/bots/strategies.js` and `picks.js`; one added there also works in the browser, where `__fs.sim(60, { bot: 'kite' })` lets you watch it play.
