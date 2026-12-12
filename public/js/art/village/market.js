import { board, lantern } from './workshop.js';

// The dice pavilion. Curved folds, a five-pip die stitched on the scalloped
// valance and two lanterns hanging clear of Kessa's idle animation.
function canopy() {
  const b = board(44, 47);
  for (const x of [3, 38]) {
    b.rect(x, 12, 3, 35, 'm');
    b.rect(x, 12, 1, 34, 'B');
    b.rect(x + 1, 12, 1, 34, 'b');
    b.stamp(x - 1, 42, 'CtDDb', '.DDb.', 'gNggn', 'NnnnK', 'nnnKK');
  }
  for (let y = 0; y < 15; y++) {
    const inset = Math.round(12 * (1 - y / 14) ** 1.8);
    for (let x = inset; x < 44 - inset; x++) {
      const along = (x - inset + 0.5) * 5 / (44 - 2 * inset);
      const pleat = (along * 8 | 0) % 8;
      const panel = Math.floor(along);
      const shade = panel % 2 ? 'qppjjppq' : 'ppjjjjpp';
      b.put(x, y, y === 0 || y === 12 ? 'C' : y >= 13 ? 'q' : shade[pleat]);
    }
  }
  b.stamp(18, 0, 'CtTtttCb', '.bDDDDb.', '..pbpp..');
  for (let i = 0; i < 4; i++) {
    b.stamp(11 * i, 13,
      'ppjpppppppq',
      'Ppppppppppq',
      'CqqpppppqqD',
      '.CtqqqqqDb.',
      '...tDDDb...',
      '.....D.....');
  }
  for (let y = 16; y < 42; y++) {
    // Side curtains gather under the tassels then fall loose at the hem.
    const tuck = Math.min(7, 2 + Math.floor(Math.abs(28 - y) / 2));
    for (let dx = 0; dx < tuck; dx++) {
      const color = y === 28 || y === 29 ? 'C' : y === 41 ? 'D' : 'qpjjppq'[dx];
      b.put(3 + dx, y, color);
      b.put(40 - dx, y, color);
    }
  }
  for (const x of [9, 35]) lantern(b, x, 21, 3);
  b.stamp(17, 7,
    '..DCCCCD..',
    '.CtTTTTtb.',
    '.TqTTTTqt.',
    '.TTTTTTTt.',
    '.TTTTqTTt.',
    '.TTTTTTTt.',
    '.TqTTTTqt.',
    '.tCCCCCCb.',
    '..bDDDDb..');
  return b.prop('fYy');
}
export const v_canopy = canopy();

// The two window boxes are also set along the lane beneath the traders' awnings.
export const v_flowers = { frames: [[
  '...P.i.........fYf...i.....',
  '.PiPi..l...P..YfYf..PiP....',
  '..eE....e.PiP..eE....eE..l.',
  '..Ee.el.E..Ee..Ee..Ee.e.E..',
  '.EeEee.EeeEeEeeEeeeEEeeEe..',
  'bbBBBBBBBBBBBBBBBBBBBBBBBBb',
  'bttbttttbttttbttttbttttbttb',
  '.bBbBBBBbBBBBbBBBBbBBBBbBb.',
  '.mbmbbbbmbbbbmbbbbmbbbbmbm.',
  '..mmmmmmmmmmmmmmmmmmmmmmm..',
]] };
