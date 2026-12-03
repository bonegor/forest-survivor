// Kessa Knucklebones' face for the village panel's header (ui/village-shop.js), drawn in the
// manner of Nanni's i_nanni (art/icons/loot.js): 14 x 14, one frame, the sprite builder adding
// the one-pixel outline. She is in three-quarter view looking left, an old dice-woman under a
// peaked indigo hood with a stitched patch on its crown, grey hair showing at the brow, a thin
// sly mouth, a grey braid falling over her near shoulder and one bone die hung on a cord at her
// throat. The palette turns the violet keys q, p and j into the hood's three indigo shades
// (dark, mid, lit from the left); the same three suit her seated figure (v_kessa) if it wants
// to match. An icon never dies in a burst, so its colours stay off the particle list.
export const i_kessa = {
  palette: { q: '#26234f', p: '#3b3880', j: '#5653ad' },
  burst: false,
  frames: [[
    '.......qqq....',
    '.....qpjjpq...',
    '...qpjjjpNTq..',
    '..pjjpqqqqTNq.',
    '..jpqgGGgGgqpq',
    '.pjqGbbSSbbBqq',
    '.jqSkBSSSkzSqq',
    '.psSsBSSSBSBpq',
    '.qBSSSSBSBBqpq',
    '..qSSbRbBSBqpq',
    '..qqBSSSBBqGgq',
    '.pjqqmSSmqGgqp',
    'pjjppmzZmpgGpq',
    'jjjppmZkmpGgqq',
  ]],
};
