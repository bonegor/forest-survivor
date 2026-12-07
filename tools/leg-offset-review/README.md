# Hero leg registration review

One independent Astra 6.2 reviewer at max reasoning compares each hero's current main-game sheet with its legs moved one native pixel back and forward. Ranger already has an accepted one-pixel backward registration. Each other hero owns a module under `heroes/`; it preserves idle poses, standing attacks, torso and equipment. Current wins a tie.

Run from the repository root:

```powershell
node tools/leg-offset-review/capture.mjs knight
python tools/leg-offset-review/package.py knight
node tools/leg-offset-review/serve.mjs
```

`CANVAS_MODULE` can locate `@napi-rs/canvas`; the capture defaults to the bundled desktop package. Python needs Pillow. The server defaults to port 3001 (`LEG_REVIEW_PORT` overrides it). Its three synchronized game views support both facings, diagonals, rest, combat, keyboard movement, and matching selection previews. Captures and recommendations live under the ignored `output/leg-offset-review/<hero>/` directory.

The capture uses the real Game, Player, camera, lighting, HUD and sprite builder with disposable profiles. It records at 60 fps for gaits above 30 poses per second, otherwise 30 fps. GIF rounding preserves total elapsed time. Full native pose sheets include every phase in both directions. No saved progression is touched.

After all 22 other heroes have recommendations and passing coverage, `node tools/leg-offset-review/bake.mjs` stores the selected changed frames in `public/assets/hero-legs/` and records every choice in `decisions.json`. Unchanged winners keep their existing sheets. Each bake checks that its reviewed source is still the current main sprite before writing.

Run `node tools/leg-offset-review/verify.mjs` to compare the actual game sprites with the recorded winners, including their pixels, standing poses and motion settings. With the preview server running, `node tools/leg-offset-review/verify-preview.mjs` checks every available three-way comparison, keyboard movement and crypt attacks. The normal game tests also check that every recorded winner is loaded.

The bake validates every source and captured candidate before replacing any generated files. The retained source and winner hashes allow a clean checkout to rebuild the chosen sheets without the local capture output. New visual reviews require fresh captures.

## Review choices

Each of the 22 other heroes received a separate Astra 6.2 review at max reasoning. Offsets are relative to the facing direction. The chosen travelling poses are baked into the game; stationary poses and animation clocks are retained. The complete reasons and source fingerprints are in `decisions.json`.

| Hero | Chosen leg position |
| --- | --- |
| Ranger (previously accepted) | Back 1 pixel |
| Knight | Forward 1 pixel |
| Sorcerer | Original |
| Shadow | Original |
| Necromancer | Original |
| Paladin | Original |
| Druid | Original |
| Berserker | Original |
| Witch Hunter | Original |
| Copper Merchant | Original |
| Footman | Original |
| Marksman | Original |
| Templar | Original |
| Trailblazer | Original |
| Thornkeeper | Original |
| Wraith | Original |
| Gravebinder | Original |
| Arcanist | Original |
| Praetorian | Original |
| Seraph | Back 1 pixel |
| Boltguard | Original |
| Swordbearer | Original |
| Sentinel | Back 1 pixel |
