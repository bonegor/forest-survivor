// The shared inventory. Curved staves, heavy gilt straps and an enamel boss
// around a luminous lock. Its lid and sides keep their value under the gold light.
import { board } from './workshop.js';

function chest() {
  const b = board(24, 18);
  b.stamp(0, 0,
    '...mmDDmmmmmmmmmmDDmm...',
    '..bTTCCTtttttttttCCtBb..',
    '.bTdyCTDBdddddddbCTDdBb.',
    '.tdBoCTDbdddddddbCTDbdb.',
    'tBBByCTDbBBBBBBBbCTDbBBb',
    'BbbbdCTDbbbbbbbbbtDDbbbb',
    'BbmbbCDCbbbbbbbbbtDDbmbm',
    'CTTttDTDDDDDDDDDDtDDDDDb',
    'Dbbbbbmmmmmmmmmmmmbbbbbm',
    'bbbbbtCDbBBBBBBbmtDbmbbm',
    'bBbbbtCdbddddddbbtDbbbbm',
    'bBbBbCCDbBBBBBBbbtDbbBbm',
    'bBbmbtCDbbbbbbbbbtDbmBbm',
    'bBbbbtDDbbbbbbbbbtDbbbbm',
    'mmbbbtCDbBBBBBBbbtDbmbmm',
    'CTTttDyDtDDDDDDDDyDDDDDb',
    'bDDbbbbbmmmmmmmmbbbbbbmm',
    '.HHH................HHH.');
  b.stamp(8, 5,
    '..mCCm..',
    '.mCTTCb.',
    'mC3MM32b',
    'mT2ff11b',
    'mC2fy11b',
    '.t31y1D.',
    '..tbbD..',
    '...bm...');
  return b.prop('f');
}
export const v_chest = chest();
