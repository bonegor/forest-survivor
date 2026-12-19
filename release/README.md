# Forest Survivor · Release kit

[Play](https://gamevibe.si/) · [Trailer and guide](https://gamevibe.si/guide/) · [Original soundtrack](https://gamevibe.si/soundtrack/) · [Store copy](store-copy.md) · [Music and combat audio](../reviews/2026-12-18-fang-and-feather.md) · [Hero review](../reviews/2026-12-18-second-wind-3.md) · [Playtest report](../reviews/2026-12-17-second-wind.md)

## Choose what to publish

The full game is already available in a browser. The clearest paid offer is the **offline Windows x64 edition**, with a local backup and a standalone window. Make the browser option clear on the product page. Price, publisher account, signing identity, store disclosures and publication are publisher decisions. No build step sets them.

| File under `dist/` | Intended use |
| --- | --- |
| `forest-survivor-windows-x64.zip` | Full Windows download. Extract everything and run Forest Survivor.exe. |
| `forest-survivor-demo-windows-x64.zip` | Free Windows demo with a separate save. |
| `forest-survivor-itch.zip` | Full HTML game for an HTML host. Serve the extracted root over HTTP or HTTPS. |
| `forest-survivor-demo-itch.zip` | HTML demo. Three heroes, one map, Survival, crypts, equipment, upgrades and evolutions. |
| `forest-survivor-press-kit.zip` | Cover art, campaign stills, trailer, captions, copy and credits. For the publisher. |
| `*.zip.sha256` | SHA-256 for the corresponding ZIP. Recalculate after any signing or repackaging. |

For a paid Windows listing, choose **Downloadable** and attach the full Windows ZIP as the paid file. Mark the demo as free. A browser listing uses donations under [itch.io’s HTML5 policy](https://itch.io/docs/creators/html5). The two browser packages each have 667 files and about 496.7 MB of extracted contents. The build enforces a 500,000,000-byte limit. Keep the promotional video, store kit and other media outside these packages. The similarly sized demo shares the data and audio, then limits the playable content. It is a trial and offers no copy protection.

Use the [store copy](store-copy.md) as a draft. The trailer and screenshots show a progressed save. Mention fantasy combat, flashing effects, optional gambling with in-game gold, the single-player personal records and the lack of mid-run resumption. Include the AI disclosure in the store’s own fields as well as the description. [itch.io’s quality guidelines](https://itch.io/docs/creators/quality-guidelines) describe those fields. Complete any local age and content questionnaires with the actual game in hand.

## Before accepting payments

1. Compare the package hashes to the published checksums. Extract the complete Windows ZIP into a new folder. The executable is unsigned. If signing, apply the publisher’s certificate before archiving and test the signed archive again.
2. On a separate Windows PC, test the actual download without developer tools. Check first launch, mouse, physical controller, fullscreen, music levels, pause, closing a run, relaunch, a previous save and export. Confirm the full game and demo stay separate. The automated test uses a disposable profile on the build PC.
3. Confirm purchase terms, tax and payout configuration, support contact, refund policy and the product page in the store account. Test delivery and updates through the store’s private preview. The game has no built-in checkout.
4. Review the [asset register](#rights-and-notices), the publisher’s actual licences and any local obligations. Retain all notices in both editions. Do a final listening and play session with people who have never seen the game.

## Rights and notices

The new score uses original melodies and arrangements. Its 15 songs and the trailer have no vocals or samples of commercial songs. The finished tracks use synthesis, individual notes and drum hits from [VSCO Community](https://versilian-studios.com/vsco-community/), [VCSL](https://versilian-studios.com/vcsl/) and [Meta Steel Guitar](https://github.com/facebookincubator/Meta-open-sound/tree/514c926efecdb3c7812bf00eedf8e5c8d61dd681/systems/instruments/meta-steel-guitar), all CC0, and separately licensed virtual instruments. The licences apply to different materials. Do not mark the entire game or soundtrack CC0.

- [Fang & Feather credits](../public/audio/music/fang-and-feather/CREDITS.md) list the new music and its individual instrument recordings. The [sound credits](../public/audio/sfx/CREDITS.md) cover the field recordings, weather and selectable clips. Keep the credits and licence files bundled with each release.
- [Other music](../public/audio/music/CREDITS.md) includes the earlier score, seven [curated CC0 tracks](../public/audio/music/curated/CREDITS.md) and the [long combat choices](../public/audio/music/combat/README.md). Two older country tracks now have newly rendered steel guitar parts using MuseScore_General. Leave the prior mixes out of new packages. This avoids an ambiguity over distributing the original instrument sounds inside software under [Ample Sound §6(d)](https://www.amplesound.net/en/EULA-Ample.pdf#page=6).
- Preserve the [effects and source credits](../public/audio/sfx/CREDITS.md), including the licences and adaptation details for the CC BY and CC BY-SA recordings. The trailer contains music only.
- Keep the [art notices](../public/assets/art/CREDITS.md), [visual effect notices](../public/assets/art/VFX-CREDITS.md), [font and UI licences](../public/assets/ui/CREDITS.md), [Knight licence](../public/assets/knight-plumed/LICENSE.txt), and Electron and Chromium notices with the game. The Windows ZIP includes a readable Credits folder.

This register records sources and packaging decisions. It cannot certify the publisher’s ownership or the licences associated with a particular account.

## Repeat the builds

Use Node 24, Chrome, the pinned dependencies from `npm ci`, and the [Windows build instructions](../desktop/README.md). Run from the repository root. The game itself has no runtime npm dependencies on the web.

```powershell
npm test
npm run itch
npm run itch -- --demo
node tools/boot-flow-check.mjs --dir=dist/itch
node tools/flow-check.mjs --dir=dist/itch
node tools/village-flow-check.mjs --dir=dist/itch
node tools/village-flow-check.mjs --demo --dir=dist/itch-demo
node tools/music-flow-check.mjs --dir=dist/itch --channel=chrome
node tools/music-battle-check.mjs --dir=dist/itch
node tools/field-check.mjs --dir=dist/itch
node tools/combat-mix-check.mjs --dir=dist/itch --warnings
node tools/weapon-audio-proof.mjs
node tools/album-check.mjs
node tools/hero-versions/check.mjs
node tools/guide-flow-check.mjs
npm run windows
npm run windows:check -- --archive
npm run windows -- --demo
npm run windows:check -- --demo --archive
```

Add `--product-url=https://...` to the HTML demo build only after a real store page exists. Save format 5 is shared with the web game. Keep old saves readable by deploying forward.

## Refresh the store media

The source of the captures is a local game with the full roster, purchased Armory ranks, ordinary health, no invulnerability and the restored V1 sheets. A Wild Mushroom brings out a hero's V2 outfit for 20 seconds of play. An automated player supplies movement. The recorder advances real game logic to each scene and renders every presentation frame of the selected shot. Each location and timestamp is in [press-clips.mjs](../tools/press-clips.mjs).

Use Chrome and FFmpeg with x264. The music step needs the [studio prerequisites and lossless Sky Hunt master](../tools/music/fang-and-feather/README.md). The commands below use the ignored working directory `output/trailer/`. Use an empty folder for a new shoot. The recorder skips clips with a completed frame log. Allow several GB of temporary space.

```powershell
node tools/press-art.mjs --frames=output/trailer/end
node tools/press-clips.mjs
python -B tools/music/fang-and-feather/trailer.py
python -B tools/press-cut.py
```

[The edit](../tools/press-cut.py) uses 80 frames per bar at 180 BPM. A 32-bar cut leads into [the brass and harp cadence](../tools/music/fang-and-feather/trailer.py). The master contains 2,760 frames in 46 seconds at 1920 × 1080 and 60 fps. For a soundtrack change alone, run `python -B tools/music/fang-and-feather/trailer.py --remux public/guide/forest-survivor.mp4 dist/press-kit/forest-survivor.mp4` to replace the audio and verify the original video streams by hash. Watch each cut after a gameplay change. A different drop or level-up can change a shot.

The website streams a smaller copy on demand. After checking the master, generate the guide copy and copy the matching village frame.

```powershell
ffmpeg -i dist/press-kit/forest-survivor.mp4 -i output/trailer/sky-hunt-trailer.wav -map 0:v:0 -map 1:a:0 -vf "scale=960:540:flags=area,format=yuv420p" -c:v libx264 -preset slow -threads 6 -crf 21 -maxrate 6200k -bufsize 7500k -g 120 -c:a aac -b:a 192k -movflags +faststart public/guide/forest-survivor.mp4
Copy-Item -LiteralPath dist/press-kit/screenshots/02-camp.png -Destination public/guide/village.png
node tools/guide-flow-check.mjs
```

Check the [captions](captions.md) against the final shots. Run `python -B tools/press-pack.py --verify-builds` once the HTML and Windows packages are complete. This compares the artwork with the live site’s source, builds the press ZIP from an explicit file list, checks the contents and writes or verifies the five SHA-256 files. Without `--verify-builds`, the tool only creates and checks the press kit. It needs the current full HTML build for its credits.

Keep ZIPs, profile files and private keys outside version control.
