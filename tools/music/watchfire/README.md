# Watchfire score book

These are the twelve pieces behind the default score. [Game credits and licence references](../../../public/audio/music/watchfire/CREDITS.md) list their uses. Each arrangement has a Python score, an editable multitrack MIDI export and a stereo game loop. The musical section numbers below start at bar 1. Python uses zero-based offsets. Understone writes the compound beat as triplets.

## Rehearse or rebuild

Open a MIDI link below in Sonar and assign instruments to its named tracks. The plucked voices are synthesized by `pluck.py`. The two electric guitar articulations use Shreddage key switches. Keep those notes when assigning the original patch. Remove the low switches if playing the line on a different instrument. The MIDI carries timing and dynamics. The instrument timbres and final mix live in the audio render.

The game and its tests need no music production software. Rebuilding the audio uses Python 3.10+, Music Studio with its Python dependencies and locally configured instruments, Cakewalk Studio Instruments, and FFmpeg with libvorbis and libmp3lame. The build looks under `~/.agents/skills/music-studio` and `~/Music/MusicStudio`. To choose other locations, set `MUSIC_STUDIO_SKILL` and `MUSIC_STUDIO_HOME`. Render only with instruments you have licensed.

```powershell
python -B tools/music/watchfire/build.py dune-dancer
python -B tools/music/watchfire/finish.py dune-dancer
python -B tools/music/watchfire/finish.py dune-dancer --install
python -B tools/music/watchfire/portable.py --install
node --test test/combat-music-assets.test.js test/music-playback.test.js
node tools/music-flow-check.mjs
```

1. `build.py` works under the ignored `tools/music/out/watchfire` directory. It copies instrument configuration to a project studio, prepares the SI parts, writes note data and MIDI, renders separate stems and creates numbered listening mixes. Use `--mix-only` for gain changes when the performances have already been rendered. Keep the external instrument states on the render machine.
2. `finish.py` wraps each release into the next first beat. It centers the bass, returns the plucks on dotted eighths, and adds the bell partials and stereo rooms from `space.py`. The filter and compressor process an extra second on each side of the loop. The mix leaves space around 2.4–4.2 kHz for game cues.
3. Every finish creates a new local folder. Only `--install` updates the game files, measurement manifest and MIDI. The checks decode the Ogg files, test the exact sample count and wrap, measure loudness and true peak, and check mono compatibility. If changing tempo, bar count or preview bar, update the corresponding entry in `public/js/engine/combat-music.js` as well.
4. The release masters target −16 LUFS in battle, −18 on victory and −20 at camp and after a fall. The player applies its own volume and transitions. The short previews are separate ten-second files starting at a phrase boundary. The original source titles and MIDI are independent of any of the legacy soundtrack choices.
5. `portable.py` makes MP3 alternatives for players that cannot decode Ogg Vorbis. It finds each installed mix and clip by hash and encodes from the corresponding lossless WAV. On a partial rebuild without the other studio sessions, it can reuse an existing MP3 if the source and destination still match the manifest. For the seven earlier CC0 selections, the input is the released Ogg. The script measures the decoded length, loudness and true peak before installation.

## Arrangement notes

### 01 · [Hearthward](./hearthward.py)

Title and camp · E minor · 84 BPM · 48 bars · [MIDI](midi/hearthward.mid)<br>
Harp rolls carry the open fifth from Briarbound. A low string line answers the electric piano and chimes.<br>
1–8 Smoke in the pines · 9–16 An empty chair · 17–24 Old roads<br>
25–32 Sparks · 33–40 A toast · 41–48 First light

### 02 · [Dune Dancer](./dune-dancer.py)

Sunscorch · D harmonic minor · 156 BPM · 104 bars · [MIDI](midi/dune-dancer.mid)<br>
A doubled oud figure and electric guitar trade short phrases over the running bass and drums.<br>
1–8 Sunscorch · 9–16 Mirage · 17–24 Balcony · 25–32 White stone · 33–40 Up the wall · 41–48 Palm shadow<br>
49–56 Open market · 57–64 Cool water · 65–72 Dance of glass · 73–80 Wind towers · 81–88 The race · 89–96 Cloth of gold · 97–104 Sandstorm

### 03 · [Rime Runner](./rime-runner.py)

Frostfell · B minor · 150 BPM · 88 bars · [MIDI](midi/rime-runner.mid)<br>
Bowed octaves climb over a plucked ostinato. Bell tones double the piano as the drums open up.<br>
1–8 Frostfell · 9–16 River of ice · 17–24 Northern lights · 25–32 The pass · 33–40 Downhill<br>
41–48 On the ridge · 49–56 Silver · 57–64 Eclipse · 65–72 Slide · 73–80 Wings · 81–88 One more hill

### 04 · [Foxglove](./foxglove.py)

Bloomvale · C Lydian · 147 BPM · 96 bars · [MIDI](midi/foxglove.mid)<br>
Syncopated bass and ghost notes carry an electric piano melody. A kalimba answers in the offbeats.<br>
1–8 Bloomvale · 9–16 Brown bee · 17–24 Ring of light · 25–32 Morning dew · 33–40 Scatter · 41–48 Flight<br>
49–56 Thistledown · 57–64 Before rain · 65–72 Puddles · 73–80 Rainbow · 81–88 Fae feet · 89–96 Fox tail

### 05 · [Briarbound](./briarbound.py)

Darkwood · E minor · 160 BPM · 112 bars · [MIDI](midi/briarbound.mid)<br>
The open fifth from camp becomes a fast reel. A lute answers the lead guitar above chords and drums.<br>
1–8 Through the gate · 9–16 Bramble · 17–24 The hare · 25–32 Sky breaks · 33–40 Ford · 41–48 Two riders · 49–56 Greenwood<br>
57–64 Open ground · 65–72 Switchback · 73–80 Footbridge · 81–88 Upstream · 89–96 Ridge · 97–104 Sunburst · 105–112 Chase the tail

### 06 · [The Last Pyre](./the-last-pyre.py)

Abyss · E Phrygian · 168 BPM · 96 bars · [MIDI](midi/the-last-pyre.mid)<br>
Two electric guitars trade falling semitones over a low E. The strings pull against the drums in half time.<br>
1–8 Abyss · 9–16 Iron rain · 17–24 A star falls · 25–32 Splinter · 33–40 Rivet · 41–48 Caldera<br>
49–56 Jagged light · 57–64 Molten sky · 65–72 Wings of ash · 73–80 Riven · 81–88 Last stand · 89–96 Smoke clears

### 07 · [Hollow Bells](./hollow-bells.py)

Crypt and Dungeon I · D minor · 144 BPM · 96 bars · [MIDI](midi/hollow-bells.mid)<br>
Bronze bells ring over a broken beat. Plucked nylon and bowed strings play the replies.<br>
1–8 A locked door · 9–16 Spiral · 17–24 Arches · 25–32 Two shadows · 33–40 Water below · 41–48 Stolen light<br>
49–56 First names · 57–64 Key turns · 65–72 In the dark · 73–80 Last names · 81–88 Open sky · 89–96 Latch

### 08 · [Understone](./understone.py)

Catacombs, Dungeon II · B minor · 140 BPM · 84 bars · [MIDI](midi/understone.mid)<br>
A cittern plays groups of three against a bass pulse. Clean electric guitar and strings trade the reel.<br>
1–4 Three knocks · 5–12 After the current · 13–20 Water wheel · 21–28 River road · 29–36 Sluice<br>
37–44 Through the bars · 45–52 Echo gallery · 53–60 Overhead · 61–68 Downstream · 69–76 A crack of day · 77–84 Turning

### 09 · [Ashen Ascent](./ashen-ascent.py)

Inferno, Dungeon III · E Phrygian dominant · 175 BPM · 100 bars · [MIDI](midi/ashen-ascent.mid)<br>
Bandurria tremolo and piano cut across a 3+3+2 rhythm. Chord stabs lead back into the fast guitar part.<br>
1–8 Red stair · 9–16 Beneath · 17–24 Wind changes · 25–32 Firestorm · 33–40 White flame · 41–44 Vent<br>
45–52 Marble · 53–60 Sparks · 61–68 Scoria · 69–76 Updraft · 77–84 Air · 85–92 Escape · 93–100 Horizon

### 10 · [Crown of Cinders](./crown-of-cinders.py)

Bosses · A minor · 180 BPM · 96 bars · [MIDI](midi/crown-of-cinders.mid)<br>
The three fights enter at bars 1, 41 and 65. Open fifths give way to a high string call and finally a climbing guitar solo.<br>
1–8 The bell cracks · 9–16 War cry · 17–24 Cinders · 25–32 The high vault · 33–40 Draw breath · 41–48 Second wind<br>
49–56 Strike sparks · 57–64 Climb the pyre · 65–72 A ring of fire · 73–80 Procession · 81–88 The crown · 89–96 Ash

### 11 · [One More Ember](./one-more-ember.py)

Defeat · E minor · 80 BPM · 32 bars · [MIDI](midi/one-more-ember.mid)<br>
Electric piano, struck metal and nylon leave space for the gold count. The strings return to the tune from the fire.<br>
1–8 The empty road · 9–16 Hand on the door<br>
17–24 A light within · 25–32 Again

### 12 · [Banners at Dawn](./banners-at-dawn.py)

Victory · A major · 120 BPM · 40 bars · [MIDI](midi/banners-at-dawn.mid)<br>
The opening holds the last chord of the dawn call for four seconds. The strings turn the camp motif into a march with harp and cittern.<br>
1–8 The eastern gate · 9–16 Raise the colours<br>
17–24 The long road back · 25–32 Home again · 33–40 Lower the flags
