// Stand-ins for art not drawn yet: name -> an existing sprite drawn in its place until a sprite of
// that name is in the art (engine/sprites.js buildSprites). This is the one place they live.
export const ART_FALLBACKS = {
  // The Armory's Arsenal and Reliquary (21 October 2026): an axe and a clover until their own.
  i_arsenal: 'i_axe',
  i_reliquary: 'i_luck',
  // The loot layer's four (art/icons/loot.js, 28 November 2026): each is drawn, so its stand-in
  // shows only once its key is taken out of LOOT_ICONS. Nanni's face is a candidate look: without
  // it his cart stands in.
  i_nanni: 'i_stall',
  i_bundle: 'i_reroll',
  i_pouch: 'potion',
  i_pack: 'i_arsenal',
  // (The Bloomvale's moonblooms and the Survival maps' new ground stood in here until drawn, 28
  // October 2026: all drawn now, in art/flora-meadow.js and art/terrain.js.)
};
