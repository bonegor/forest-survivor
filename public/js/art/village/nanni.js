// Nanni the honest trader, standing behind his stall in the village (game/village.js), drawn at
// world density beside the heroes and no taller than they are. He matches his face icon (i_nanni,
// art/icons/loot.js): a soft blue cap pushed back over a rolled cream wool brim, clay-brown skin,
// a dark beard and a gold ring in his ear; below it a tan tunic with its sleeves rolled, a leather
// apron and a coin purse at his belt. Three-quarter view facing right, lit from the upper left as
// the icon is. The build adds the one-pixel outline, so none is drawn here.
//
// Idle: he weighs a coin in his open palm (frames 0 and 1, the coin hopping), lifts it to his eye
// and looks it over with his mouth shut (2), then pockets it in his purse (3) and brings out the
// next. The cycle is held on its rests so the whole of it lasts about six seconds in the village's
// idleFrame clock (steps of 1.6 * idleRate a second).
export const v_nanni = {
  idle: [0, 0, 1, 0, 1, 0, 2, 2, 2, 0, 3, 3, 3, 3],
  idleRate: 1.5,
  frames: [
    // 0: the coin rests on his palm, held out at his waist.
    [
      '.....UUUUUu.........',
      '...UUcUUuUuuu.......',
      '..uUuUUUUUuuuu......',
      '..uCTTTTtCTTTD......',
      '....mBBmbSSSmbB.....',
      '....SbSzkStSzkS.....',
      '....YbBSStttttSB....',
      '....ymaaBmmmmmB.....',
      '.....aAmAmTRTma.....',
      '....TCaaAmamamCD....',
      '...TCDmaAmAmmmCD....',
      '...DCtbmmammmDHCD...',
      '..DCCCbCBbmbbCHCDD..',
      '..DCCCbBbbbbbmHTT.Yy',
      '..DCCCbBbbbbbmhBSSSS',
      '..HDCCbBbbbbbmHDbBB.',
      '..HDCCbBbbbbbmhDH...',
      '..HJJJJJJyJJJJddH...',
      '..SSCCbBbbbbbmdOOH..',
      '..SSCCbBbbbbbmOOdH..',
      '...DCCbBbbbbbmDDH...',
      '...DCCbBbbbbbmCDH...',
      '...DCCbBbbbbbmCDH...',
      '...DDDbBbbbbbmDDH...',
      '....HHHmmmmmmHHH....',
      '.....nnN...nNn......',
      '.....nnN...nNn......',
      '.....nnN...nNn......',
      '....mmbm..mmbbm.....',
      '....hhhh..hhhhh.....',
    ],
    // 1: he bounces it: the palm rises a pixel and the coin hangs in the air above it.
    {
      from: 0,
      rows: {
        11: '...DCCbmmaAmmbHCD.Yy',
        13: '..DCCCbBbbbbbmHTBSSS',
        14: '..DCCCbBbbbbbmhBbBB.',
        15: '..HDCCbBbbbbbmHDD...',
      },
    },
    // 2: the coin raised beside his face, looked over with narrowed eyes and his mouth shut.
    {
      from: 0,
      rows: {
        5: '....SbSmkSSSmkS.....',
        7: '.....aaABmmmmmB..Yy.',
        8: '.....amaAmmmmma.SSSS',
        9: '....DCaAmaAmamCD.BB.',
        10: '...DCCCmaAmamaCDTS..',
        11: '...DCCbmmaAmmbHCTB..',
        13: '..DCCCbBbbbbbmHCD...',
        14: '..DCCCbBbbbbbmHCD...',
        15: '..HDCCbBbbbbbmHDD...',
      },
    },
    // 3: the arm down, his hand at the purse, the coin gone into it.
    {
      from: 0,
      rows: {
        13: '..DCCCbBbbbbbmHCD...',
        14: '..DCCCbBbbbbbmHTT...',
        15: '..HDCCbBbbbbbmhBS...',
        16: '..HDCCbBbbbbbmhBSH..',
        17: '..HJJJJJJyJJJJSSH...',
      },
    },
  ],
};
