# Fang & Feather · Combat audio review

18 December 2026

[Try the sword](https://gamevibe.si/sound-lab/?weapon=sword&listen=field) · [Try the bow](https://gamevibe.si/sound-lab/?weapon=bow&listen=field) · [Play Outfox at 0:35](https://gamevibe.si/soundtrack/?mix=fang-and-feather-1&t=35#outfox)

## What to listen for

- Swing into empty space, then hit a skeleton, a shield and a slime. The same edge should move through the air in each swing. Only a hit adds the material. Attack, contact and a critical hit have separate timing and limits.
- Fire a bow at close range. The string should lead the impact even when the arrow lands in the release frame. At a distance the flight determines the timing. A crossbow adds the latch. A returning glaive travels out, turns and lands in the hand.
- In a crowd, listen for a hit on the hero, low health and a cue from the side a pack will enter. The wolf and hellhound use different calls. North and south change the pitch as well, for mono playback.
- Try Album, Skirmish and Horde in Outfox. Additional parts follow the song clock. At a boss, a fresh piece starts from its downbeat. After the fight the map music resumes where it left off.

## Coverage and measurements

The [new score](../public/audio/music/fang-and-feather/CREDITS.md) runs 32:24, with fifteen arrangements, eleven sets of live parts and a separate trailer cut. The [four effects banks](../tools/foley/README.md) contain 764 takes across 285 cues. They use 2.90 MB in Ogg or 3.72 MB in MP3. The game loads one version of each bank under normal conditions. Players without Web Audio can stream individual MP3s for the same 285 cues. Those clips add 2.64 MB to the offline archive.

| Check | Observation |
| --- | --- |
| [Game encodes](../public/audio/music/fang-and-feather/manifest.json) and [MP3 copies](../public/audio/music/portable/manifest.json) | Eleven fight masters between −16.03 and −15.99 LUFS integrated. All fifteen pieces below −1.9 dB true peak in both formats. Matching sample counts across formats. |
| [Weapon playback](../tools/weapon-audio-proof.mjs) | 175 cases including all 54 base weapons, their evolutions, six fusions, saved sound choices and mute. The six-weapon case dispatched 337 events and scheduled 147 recorded layers. Highest sample peak 0.613 on a scale of 0 to 1. |
| [Impact comparison](../tools/impact-check.mjs) | 18 attacks, 49 layers. A first pass put a metallic ring on an empty swing. After moving that sound to contact, the quietest of nine sword hits measured 2.62 dB above the louder miss over the first 120 ms. The shield tail measured 8.36 dB above the louder miss tail. |
| [In-game mixer](../tools/combat-mix-check.mjs) | At the default 55% music and 75% effects, 32 seconds of Outfox with individual weapons followed by a crowd peaked at 0.504 in Ogg and 0.478 in MP3. A separate crowd test with fifteen warning, injury and boss cues peaked at 0.434. |
| [Sound Lab](../tools/field-check.mjs) | Chrome and Firefox decoded all four banks and recovered from a corrupt steel file by retrying just that bank in the other format. Chrome, Firefox and WebKit kept the first play button in view at 390 × 844. Switching from sword to axe, previewing and returning to desktop preserved both keyboard focus and the saved Heavy sword choice. |
| [First fight](../tools/audio-smoke.mjs) | A new profile started Through the Gate, played Saltwind and registered a sword hit on slime in Chrome, Firefox and WebKit. Windows WebKit has no Web Audio API. It played individual MP3s and stopped the effects after a preview. Browsers with Web Audio requested no individual clips. |
| [Album](../tools/album-check.mjs) and [game](../tools/music-flow-check.mjs) | Chromium, Firefox and WebKit. All fifteen song previews, map changes, floors, boss entries, looping, pause and recovery. Old song links go to the corresponding destination. |
| [Full night](../tools/night-check.mjs) | A scripted Knight on Normal in the Darkwood used a disposable progressed profile with the Armory filled. No invulnerability or clock skips. Three full 900-second runs each verified all three boss changes, victory music and the same reward after reload. The longest measured music gaps including startup were 0.33 seconds in source, 0.35 seconds in the web build and 0.32 seconds after the last sword and surface change. |
| Release | 2,560 automated game tests passed. Both Windows archives launched, played the new recordings and restored a completed run. The web game, demo, Windows packages and press archive passed verification. |

These measurements describe the game mixer. Actual speakers, headphones and room acoustics affect the balance. A progressed test profile does not measure new-player difficulty.

## Compatibility and provenance

Existing custom weapon choices and music volume settings are preserved. **Field recordings** is the default in Sound Lab. A link with `listen=field` auditions it without writing a preference. Press **Apply** to keep it. On the full mixer a missing recording can fall back to a synthesised voice. Weather and optional sound presets remain available. On a media player without Web Audio, the effects use one take per action and leave the full mixer’s settings intact.

The [score session](../tools/music/fang-and-feather/README.md) uses original arrangements, synthesis and CC0 instrument samples. [Effect credits](../public/audio/sfx/CREDITS.md) link the CC0 sources and retain the separate licences for the optional library. The previous album stays in the [source archive](../tools/music/second-wind/README.md).
