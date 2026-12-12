import { board, shingles } from './workshop.js';
import { archDoor, chimney, ivy, planter, plinth, windowLight } from './houses.js';

// On the west, a stone woodcutter's cottage under russet tiles. The pile of
// logs and a small lean-to tuck under the eave on the left.
function woodcutter() {
  const b = board(56, 48);
  b.rect(4, 22, 48, 24, 'n');
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const x = 4 + 9 * j;
      b.stamp(x, 25 + i * 4, 'NgggNNngN', 'gggNNNnNN', 'nNNnnnnNN', 'NNnggggNn');
      if ((i + j) % 3 === 0) b.stamp(x + 2, 25 + i * 4, 'gGGg', 'ggNN');
    }
  }
  plinth(b, 4, 48);
  shingles(b, 5, 23, 8, 'mbBdT');
  b.rect(2, 24, 52, 1, 'b');
  b.rect(4, 25, 48, 1, 'K');
  chimney(b, 42, 0);
  ivy(b, 7, 17);
  ivy(b, 46, 20);
  // A leaded loft light and its peaked hood.
  b.stamp(15, 8,
    '.......D.......',
    '......Ctb......',
    '.....CTbtb.....',
    '....CtmbBbb....',
    '...Ctmbbbbbb...',
    '..CtmbmFombbb..',
    '.CtmboFbFombbb.',
    'CtmbbFFbFFobbbb',
    '.bmbboFbFobbbb.',
    '..mbbbbbbbbbm..',
    '..tTttttBbbbm..',
    '...mmmmmmmmm...');
  archDoor(b, 22);
  windowLight(b, 40, 34);
  planter(b, 40, 39);
  b.stamp(0, 29,
    '.........tb...',
    '.......ttbb...',
    '.....ttBbbb...',
    '...ttBBbbmm...',
    '.ttBBbbmmmm...',
    'tBBbbmmmmmm...',
    'bbmmmtTbmmb...',
    'mmmmtBdtbmb...',
    'mTtbbttbbtb...',
    'tBdtbbmbtBt...',
    'bttbmtTbbtb...',
    'mbbmtBdtbmb...',
    'mtTbBttbbTb...',
    'tBdtbbmbtBt...',
    'bttbmtTbbtb...',
    'mbbmtBdtbmb...',
    'bTtbBttbbTb...',
    'tBbtbmmbtBt...',
    'vEbbmmmbbEb...');
  return b.prop('fFY');
}

// The east cottage belongs to the herbalist. A round attic window set in a
// high swept gable, lavender drying on the eaves and roses on the trellis.
function herbalist() {
  const b = board(56, 48);
  b.rect(3, 21, 50, 25, 'C');
  for (const x of [3, 9, 28, 49]) {
    b.rect(x, 22, 4, 23, 'b');
    b.rect(x, 25, 2, 19, 'B');
  }
  b.rect(3, 24, 50, 2, 'm');
  b.rect(3, 35, 50, 1, 'b');
  plinth(b, 3, 50);
  shingles(b, 7, 23, 8, 'KqpjP');
  chimney(b, 14, 0);
  for (let y = 1; y <= 26; y++) {
    const dx = Math.floor(y * 0.69);
    b.rect(31 - dx, y, 2 * dx + 1, 1, y === 26 ? 'm' : '1');
    if (dx >= 3) b.rect(34 - dx, y, dx * 2 - 5, 1, y < 25 ? '2' : '1');
    b.stamp(29 - dx, y, 'jPqC');
    b.stamp(30 + dx, y, 'Cpqq');
  }
  b.stamp(25, 0,
    '.....CDb.....',
    '......D......',
    '.....CtD.....',
    '......b......');
  b.stamp(25, 10,
    '....mCCCm....',
    '..mCtbbbtCm..',
    '.mtbbFFFbbtm.',
    '.tboFFbFFobt.',
    'mCbFFfbfFFbCm',
    'mtbFFfbfFFbtm',
    'mtbbbbbbbbbtm',
    'mDbFFfbfFFbDm',
    '.bbFFFbFFFbb.',
    '.mbboFbFobbm.',
    '..mbbbbbbbm..',
    '...mmtbtmm...');
  b.stamp(5, 24, '..D..D.', '.Lp..L.', '.ej.jLe', 'pjp.Pjp', '.j..jp.', '.p..p..');
  b.stamp(25, 21, 'CCtttttttttDD', '.D2D1D1D1D2D.', '..D..D.D..D..');
  // Sea-green shop door with a little diamond of amber glass.
  b.stamp(12, 26,
    'tTCtttttttttDBm',
    'bBBbbbbbbbbbbbm',
    '.bC333333333bm.',
    '.bD322222221bm.',
    '.bD3212D2121bm.',
    '.bD32bCTCb21bm.',
    '.bD3bCFYFCb1bm.',
    '.bD32bCFCb21bm.',
    '.bD3212D2121bm.',
    '.bD321222121bm.',
    '.bD321222121bm.',
    '.bD3tD222121bm.',
    '.bD3DD222121bm.',
    '.bD321222121bm.',
    '.bD321222121bm.',
    '.bD321222121bm.',
    '.bD222111111bm.',
    '.bDHDDDDDDDDbm.',
    '.bmmmmmmmmmmmb.',
    'tTTTTttttttttBb',
    'bbbBBBbbbbbbbbb',
    'mmmmmmmmmmmmmmm');
  windowLight(b, 40, 34);
  planter(b, 40, 39);
  ivy(b, 46, 19);
  ivy(b, 0, 37);
  b.stamp(1, 31, '...Le.', '.PieiP', 'ePiErP', 'eeLLei', '..veE.', '...e..');
  b.stamp(46, 35, '.....e...', '...ieiP..', '...rPLLe.', '..eevEe..', '....eve..', '....eE...', '...iPLee.', '...rPiee.', '..eEeEE..', '....eE...', '...LLe...', '..eEeeEv.', '.vEEEvvE.');
  return b.prop('fFY');
}

export const v_cottage = woodcutter();
export const v_cottage_east = herbalist();
