// A brass-bound drum under a peacock felt. The cup and coins sit at the
// back so both dice, including their shadows, land on the open felt.
import { board } from './workshop.js';

function diceTable() {
  const b = board(24, 16);
  b.stamp(0, 0,
    '..................tCCtb.',
    '....mDCCCCCCCCDDDDtmhDb.',
    '..yYy3333333322222bBbb..',
    '.bttD22vv111111vvvtDbbD.',
    'Cyytyy221111111111bmmm2D',
    'CDbt2222111111111111112b',
    'C3211111111111111111112D',
    'C3211111111111111111112D',
    'C3211111111111111111112D',
    'C3211111111111111111112D',
    'C3222222222222222222222D',
    'bD323333333333333333333D',
    '.bDDDDtCCCCCCCCtDDDbbbmm',
    '..bbm11332CTTC23311mmm..',
    '....DbDDb212D121bDDbbm..',
    '.....mmmmmbtybmmbbmm....');
  return b.prop();
}
export const v_table = diceTable();
