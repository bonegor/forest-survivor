# Second Wind

[Archived tracks](./) · [Arrangements and MIDI](https://github.com/bonegor/forest-survivor/tree/main/tools/music/second-wind)

Fifteen original instrumentals for Forest Survivor. A complete pass through the loops takes **34 minutes 38 seconds**. The first three notes of Over the Hill return at the start of Skybreaker. In camp the band plays Last Orders.

| Scene | Song | Tonality | BPM | Loop |
| --- | --- | --- | ---: | ---: |
| Title | [Over the Hill](over-the-hill.ogg) | D major | 112 | 2:34 |
| Camp | [Last Orders](last-orders.ogg) | G major | 126 | 2:17 |
| The Sunscorch | [Copper Sun](copper-sun.ogg) | F# minor | 160 | 2:48 |
| The Frostfell | [Whitewater](whitewater.ogg) | E minor | 175 | 2:34 |
| The Bloomvale | [Honey Thief](honey-thief.ogg) | A Dorian | 140 | 2:31 |
| The Darkwood | [Run with the Stag](run-with-the-stag.ogg) | B minor | 144 | 2:40 |
| The Abyss | [Black Glass](black-glass.ogg) | G minor | 168 | 2:17 |
| Crypt and Dungeon I | [Lock and Key](lock-and-key.ogg) | D minor | 150 | 2:21 |
| Catacombs | [Bone Parade](bone-parade.ogg) | C minor | 144 | 2:27 |
| Inferno | [Fire Below](fire-below.ogg) | F Phrygian dominant | 174 | 2:12 |
| First boss and crypt lord | [Red Flag](red-flag.ogg) | E minor | 178 | 2:09 |
| Second boss | [Iron Wings](iron-wings.ogg) | D minor | 162 | 2:10 |
| Final boss | [Skybreaker](skybreaker.ogg) | B minor to D major | 180 | 2:19 |
| After a fall | [The Long Road](the-long-road.ogg) | B minor | 86 | 1:52 |
| Victory | [Raise the Colours](raise-the-colours.ogg) | D major | 132 | 1:27 |

The [master list](manifest.json) records the exact loop lengths, preview points, file checksums and levels. The [MP3 list](../portable/manifest.json) pairs each portable file with its Ogg counterpart. Both game encodings come from the same lossless master.

## Third edition

Steel-string guitar takes the first three notes of Over the Hill. In Last Orders the guitar trades phrases with the piano. In Run with the Stag, an electric guitar takes the lead forty seconds into the run. In a fight, percussion enters as enemies close in. At high intensity the band answers the lead in the fourth bar of a phrase. [The additional recordings](parts/manifest.json) use original synthesis and individual hits and notes from the two Versilian libraries below. Each recording contains the finished parts for one fight theme. The [score book](https://github.com/bonegor/forest-survivor/tree/main/tools/music/second-wind) explains how to play and rebuild them.

## Composition and recording

All melodies, harmonies, rhythms and arrangements in Second Wind were written for this game. There are no vocals, borrowed songs, backing tracks or stock phrase loops. The recordings combine original synthesis, sampled acoustic instruments and virtual instruments.

- Versilian Studios and contributors supplied individual notes and percussion hits through [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) and [Versilian Community Sample Library](https://versilian-studios.com/vcsl/). Both libraries are released under CC0. The sample references and pinned revisions are in [fetch.py](https://github.com/bonegor/forest-survivor/blob/main/tools/music/second-wind/fetch.py).
- [Meta Steel Guitar](https://github.com/facebookincubator/Meta-open-sound/tree/514c926efecdb3c7812bf00eedf8e5c8d61dd681/systems/instruments/meta-steel-guitar) provided the steel-string recordings under [CC0](https://github.com/facebookincubator/Meta-open-sound/blob/514c926efecdb3c7812bf00eedf8e5c8d61dd681/systems/instruments/meta-steel-guitar/LICENSE). The [guitar part](https://github.com/bonegor/forest-survivor/blob/main/tools/music/second-wind/steel.py) chooses strings and frets for each note, damps strings as the hand moves and varies the pick attack.
- The electric guitars use Shreddage 3 Stratus Free in Kontakt and Guitar Rig 7. See the [Impact Soundworks manual](https://www.impactsoundworks.com/manuals/Shreddage%203.5%20Stratus%20FREE%20Manual.pdf#page=39) and the [Native Instruments agreement](https://www.native-instruments.com/pages/end-user-license-agreement).
- Studio Instruments provided the kit and electric bass. See [Cakewalk content terms](https://store.steampowered.com//eula/606290_eula_0).
- The game distributes the finished mixes, their ten-second extracts and the additional fight parts. Instrument software, presets and unprocessed sample libraries remain outside this release. The CC0 dedications above apply to the two Versilian libraries and Meta Steel Guitar.
- The [earlier soundtrack choices](../../../../public/audio/music/CREDITS.md) have separate credits. The cover uses the game’s own menu scene, heroes and [title lettering](../../../../public/assets/ui/CREDITS.md).
