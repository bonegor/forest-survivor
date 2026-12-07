# Selected hero roster

This round's picks were Moonsteel Huntress, Ember Sage, Nightveil, Bone Regent, Iron Vow, Oakwarden, Red Fang and the original Witch Hunter. The game draws its heroes from the approved sheets in public/assets/heroes-approved (tools/animation-round) and the Plumed Knight from assets/knight-plumed/recoloured.js; menu poses and in-game animation use the same models.

The LOOK selector is removed. heroLook ignores all legacy appearance settings, so an old original, V3 or alternative choice cannot override the selected roster. /skins/ is a gallery of the nine selected heroes, with no alternative choices. The old public comparison URL redirects there.

Historical originals, V3s, proposals and the old review are under archive/, outside the published public/ tree. They are source material only. Automated checks compare every canonical pixel against the precise approved archive and reject discarded files in the game or release.

Rebuild selected native art with node tools/art-v4/bake.mjs. It reads original timing metadata from archive/ and writes rebuilt snapshots to archive/heroes-v4. Like the other bake tools here it writes only to archive/ and cannot replace the production roster.

For motion verification, set CANVAS_MODULE to an installed @napi-rs/canvas package and run node tools/art-v4/field-capture.mjs. It captures the real Game, world, lighting, HUD, movement and combat without changing saved progress. Outputs remain under output/hero-v4/.
