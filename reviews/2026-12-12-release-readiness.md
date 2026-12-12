# Release readiness, 11–12 December 2026

The owner asked for the final fixes and play tests before the game goes to free platforms (itch.io first, not Steam yet). This report says what was checked, what was fixed, what is left for the owner and what was deferred.

## How it was checked

1. **Fourteen playtesters, each with its own lens,** worked on the release build (`tools/build-itch.mjs`, RELEASE on) or the local server. They used headless Chrome and the headless simulation. The lenses:
   - a new player's first hour;
   - the itch.io build in a cross-site frame;
   - phones and tablets;
   - whole nights on every map;
   - a crash sweep;
   - saving;
   - input and the embed;
   - the first load and audio;
   - text and the font;
   - licences and secrets;
   - menus and the village;
   - crypts and the other modes;
   - the known-open list;
   - the new-player curve.
2. **One triage** merged the 115 findings into 86, read the code behind every finding to be fixed, and put those findings into six groups that share no file. There was no blocker. The split: 35 to fix now, 20 owner calls, 29 deferred, 2 not bugs.
3. **Six fixers,** one per group, made the fixes. One reviewer then read the whole diff, and four of its notes were fixed before commit (listed under "Fixed").
4. **The full suite passes:** 2,238 of 2,238 tests (2,183 before; the new tests pin the fixes).

## What the playtest covered

- **Build:**
  - The full zip is 271 MB, 462 files (itch.io allows 500 MB and 1,000 files). 220 MB of it is the eight 15-minute battle tracks.
  - The demo zip holds the same files.
  - Every import and asset path was checked against the zip's exact letter case: nothing missing.
- **First load:** 322 requests and 4.4 MB gzipped before the title. Time to the title:
  - 4.5–7 s on a fast line;
  - about 9–10 s at 10 Mbit/s;
  - about 25 s at 2 Mbit/s.

  Music waits for the first click and streams.
- **Crash sweep:** 454 runs, about 13.8 simulated hours. It covered every hero in every mode (184 of 184 cells), all 114 weapon ids, every relic, oath, boss and fusion, Normal to Elite Nightmare, and uneven frame times. Result: 0 exceptions and 0 broken invariants.
- **In the browser:**
  - About 35 runs won all five maps on Normal in unlock order, plus Veteran, Elite and Nightmare. All 31 results receipts added up, and Records agreed with the save.
  - 13 runs over an hour and a half were played with real keys and mouse: no console error and no failed request.
- **Saves:** tried damaged, old, newer, refused and full storage; a cross-site frame with storage partitioning; two tabs; a save file there and back; the demo and the full game on one origin. Nothing was lost and nothing was duplicated.
- **Touch, keyboard and pad:**
  - Eleven emulated phones and tablets.
  - Keys, mouse and an emulated pad in a cross-origin 960×540 frame.
  - Resizes from 640×360 to 2560×1080.
- **Text:** 22,226 strings were checked against the font, and 3,089 were proofread.
- **Licences:**
  - All 226 audio files are credited, and nothing is NonCommercial, NoDerivs or GPL.
  - The three withheld knight sheets are absent by name and by content.
  - No secret or local path is in `public/` or the build.
- **Not tested anywhere:** Safari and iOS, real phones, a physical gamepad, and itch.io itself.

## Fixed (35)

**First load, audio, display and input**
- The first load showed one still line for 4–26 s. It now counts the files as they come in.
- Many phones drew the game at one CSS pixel per art pixel (7 px text). Small touch screens now get one scale step more for the menus and HUD; the world keeps the same field it had.
- The mouse's back button over the game took the portal page away mid-run.
- An AudioContext that failed to start left the title stuck.
- One failed fetch of the music list silenced the whole session.
- A stray F in the village toggled fullscreen.
- The Controls page had the wrong PlayStation button names, and gave the map button three names.
- Focusing the game on boot scrolled the portal page to the frame.
- The Controls page said Q / E for the shop tabs; they are Page Up / Page Down.

**Saving where the browser refuses**
- Where the browser keeps no save, the game now says so at once. A framed game's fallback cookie is partitioned. Purchases work for the visit.
- A save file can be loaded there for the visit, and the game says it lasts until the tab closes.
- RECORDS > DAILY no longer throws on a malformed setting.
- The keep-check needs room only for the save's growth, not for a second copy. itch.io's storage is shared by every game there.

**Menus, credits and the weapon sound page**
- Options > WEAPON SOUNDS works inside itch.io's frame.
- The Daily's COPY works inside the frame.
- The in-game Credits:
  - credit every default sound, including Lugaru HD and Teeworlds;
  - have an art line;
  - no longer point at a repository path.
- MuseScore General's MIT notice ships with the music.
- The tap that wakes the title no longer presses the menu under the finger.
- RESET PROGRESS forgets every flag.
- The unreadable-save panel speaks of a save file, not a server key.
- The Codex no longer tells touch players to scroll.

**Results and the hero menu**
- A first win's UNLOCKED row no longer prints over the tally at the 960×540 embed.
- The results lines keep their numbers and names whole (the gold receipt, the last blows, the NEXT line). A Veteran receipt no longer prints "× 1".
- After a run as long as the next recruit's time, that recruit's card used to say "survive 5 minutes" next to a 12:13 run. It now asks it of the next run, since one recruit joins per run. Only the next recruit's bar fills.
- After a run that opened a land or a trial, the trial screen starts at its destinations, also when the way home goes through the Armory.
- The Inspect item dialog is compact, so a legendary's power and sale line show at the embed size.

**Village**
- The gate lets the hero out anywhere across it.
- A stop's button pressed twice no longer closes its panel.
- Every stop has its sign at 480×270.

**In the run**
- Curly apostrophes and minus signs printed "?" in nine strings.
- The HUD's text no longer shows through the level-up, chest and stall screens.
- A quit Daily is shared as a quit, not a fall.
- The last "camp" words are gone, and BACK TO CAMP went to the title.
- After the dawn, gems no longer level the hero on a won field.

**Tools:** the release browser check (`tools/flow-check.mjs`) pressed 4 for Set out, which is 5 now.

## Left for the owner (20)

The ones that matter before an upload come first.

1. **No statement that AI tools were used.** itch.io asks at upload, and Steam asks for content players see or hear. Decide the wording; the in-game Credits have room for a line.
2. **New-player pacing.** Bots that play like a new player (4 campaigns of 24 nights, Normal, the first map) never won. Their median night stayed about 4:10 from night 2 to night 24, even with 20 Armory ranks bought. People in the browser fell at 2:27–3:57 on their first nights. A careful bot won on night 2 or 6. Possible levers: a longer opening blessing, softer Sunscorch factors on Normal, or more survival per Armory rank.
3. **The store page's mobile mode.** itch.io's fixed 960×540 frame is cut off on a phone. Tick "Mobile friendly" with the orientation and a fullscreen button, and try one real phone.
4. **Owner tools in Options.** BONE KING (floating or legged) and WEAPON SOUNDS mean nothing to a player: keep them, or hide them in a release.
5. **Size.** 220 MB of the 271 MB zip is eight 15-minute tracks. That is fine for itch.io, but over most web portals' caps (about 50 MB).
6. **The demo zip** is the whole game with one switch flipped.
7. **Share-alike sounds.** Ten default sounds and 1,130 library recordings are CC BY-SA. Accept the conditions, or replace the ten defaults with CC0 sounds.
8. **The Knight pack's raw sheet** sits in the public repository, though its licence covers it as part of a game.
9. **Hero design ids** in the code are named after another publisher's game units.
10. **Leaving the page mid-run** asks nothing (open question Q13a).
11. **A won night is banked only at FINISH,** so a reload on LEVEL COMPLETE loses it (Q13b).
12. **Other pages of the same origin can erase the save.** On itch.io every game shares one origin. A line on the store page could point at SAVE FILE.
13. **How much of the battlefield shows** depends on the frame and the display scaling.
14. **A thumb held through a level-up** stops steering when the cards close (a tested rule).
15. **After RETURN TO VILLAGE** the hero stands just short of the gate, so Enter does nothing there.
16. **Day maps are told as nights,** and the crypt banners speak of moonlight by day.
17. **One name for two things:** Whirlwind, Abyss, Knight and Paladin, Wraith, The Crypt.
18. **Several words for one thing:** LV, level and rank, and "elite" for champions.
19. **British spellings** in an otherwise American text.
20. **A save file leaves out the fusion recipes** the player knows.

## Deferred (29)

Real, but small for release day or risky to change now:

- **Before a demo ships:** the demo's copper banner promises a recruit the demo doesn't have (R47).
- **Movement and collision, best done with their seeded tests after release:**
  - the Ranger's two-key diagonal aim drops on release (J5-09, R39);
  - sliding along crypt walls stops at tile seams at steep angles (R40).
- **Fullscreen and input:**
  - the game's fullscreen control dies after itch.io's own fullscreen button;
  - the first listed gamepad is taken as the pad;
  - no key repeat in menus;
  - the pad cannot scroll long dialogs;
  - menu buttons keep their desktop height on phones.
- **Platform gaps:** Ogg-only audio is silent on Safari before 18.4 (not reproduced); FULLSCREEN, SAVE TO FILE and ERASE behave oddly where a frame forbids them.
- **Words and layout slips:**
  - a Codex NEW dot covers a count;
  - scrolling dialogs cut their last line;
  - the inventory panel says INVENTORY three times;
  - an upright phone cuts the village welcome;
  - the stairs sign is drawn over the hero on entering a crypt;
  - crypt foes beyond the revealed floor are drawn in full colour.

The full triage, with every finding's evidence, is kept on the owner's machine (`output/release-2026-12-12/`), outside the repository.

## The reviewer's notes left open

- The title's short NEXT forms (`ui/screens.js`) do not yet say "next run" when a recruit's time is already met. They are still true.
- The touch scale step makes 240-art-pixel-wide layouts common on small phones. On those layouts, locked map tabs show only their padlock. The layout tests do not pin those sizes yet.
- A save file loaded for the visit only still resets the settings' memory, as a stored load does.

## Before the upload

- Use the zip built with today's fixes: `npm run itch` makes `dist/forest-survivor-itch.zip`.
- Hold the demo back until the demo items above are decided.
- Decide the five owner calls at the top of the list.
- Try the build on one real phone and in Safari.
