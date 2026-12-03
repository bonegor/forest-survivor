// The loot layer's icons (28 November 2026): Nanni the trader's face, the wrapped bundle he
// gambles with, the belt pouch he sells and the pack the inventory opens.
// The sprite builder adds the one-pixel outline around each 14 x 14 drawing.
export const LOOT_ICONS = {
  // Nanni: a clay-brown, dark-bearded trader in three-quarter view, looking right, under a soft
  // blue cap pushed back over a rolled wool brim; a gold ring in his ear. A candidate look for
  // the owner: with this key taken out, his cart (i_stall) stands in (art/fallbacks.js).
  i_nanni: {
    frames: [[
      '...UUUUu......',
      '..UUUUUUUuu...',
      '..UUUUUUUuuuu.',
      '.zTTTTTTTTTTCD',
      '.TCTCTCTCTCTCD',
      '...mBSSSSSSBb.',
      '...mBmmmSSmmb.',
      '..SbSzkSSSzkb.',
      '..YbBSSSBttSS.',
      '...aaABmmmmmB.',
      '...amaAmRRmma.',
      '....aAmaAmam..',
      '....maAmamaa..',
      '....amaAmam...',
    ]],
  },
  // Wrapped bundle: a lump of undyed cloth cross-tied with red cord, a bow on top. Its top rows
  // are left clear, so a weapon's icon drawn under it shows over the cloth.
  i_bundle: {
    frames: [[
      '..............',
      '..............',
      '..............',
      '....rr.rr.....',
      '....rrRrR.....',
      '...zTTrTCCD...',
      '.zTTTTrTCCCD..',
      'zTTTTCTrCCCCD.',
      'TTTTCTTrCCDCDD',
      'rrTCTTTrCCCRRR',
      'TTrrrrrrrRRDDH',
      'TTTCCCTrCDDDHH',
      '.CCCCCCrDDDHH.',
      '..DDDDDRDDHH..',
    ]],
  },
  // Belt pouch: a small tan leather pouch hung from a dark belt by two loops, its flap shut
  // with a brass buckle.
  i_pouch: {
    frames: [[
      'bbbBtbbbbBtbbb',
      'mmmBdmmmmBdmmm',
      '...ttttttdd...',
      '..tTtttttddB..',
      '.ttttttttddBB.',
      '.tttttttdddBB.',
      '.tttttttdddBB.',
      '.dtttttddddBB.',
      '.bbdddddddBbb.',
      '.BBbbdYydbbBb.',
      '.BdBBbyobbBBb.',
      '.BBBBBbbBBBbb.',
      '..BBBBBBBBbb..',
      '...bbbbbbbb...',
    ]],
  },
  // Pack: a brown leather backpack, its flap held by two buckled straps, an olive bedroll
  // strapped across the top.
  i_pack: {
    frames: [[
      '..1111111122..',
      '.1112b222b233.',
      '..222b222b33..',
      '..tBbBBBBbBb..',
      '.ttBbBBBBbBBb.',
      '.tBBbBBBBbBBb.',
      '.BBByBBBByBbb.',
      '.bBBYBBBBYbbb.',
      '.mbbbbbbbbbbm.',
      '.BBBbBBBBbBbb.',
      '.BtBBBBBBBBbb.',
      '.BBBBBBBBBbbb.',
      '.bBBBBBBBbbbm.',
      '..bbbbbbbbbm..',
    ]],
  },
};
