// The inn. A jettied half-timbered upper floor under blue slate, with twin
// attic lights, a gilt tankard sign and a barrel by the door.
import { board, shingles } from './workshop.js';
import { chimney, ivy, planter, plinth, windowLight } from './houses.js';

function tavern() {
  const b = board(72, 60);
  b.rect(3, 17, 66, 40, 'C');
  b.rect(4, 33, 62, 22, 'T');
  plinth(b, 3, 66);
  for (const x of [3, 15, 54, 66]) {
    b.rect(x, 32, 3, 24, 'b');
    b.rect(x, 36, 1, 19, 'B');
    b.stamp(x - 1, 53, 'tBBbm', 'bbmmm', 'gNNnn', 'NnnnK');
  }
  for (const x of [6, 55]) {
    b.rect(x, 47, 11, 1, 'B');
    b.rect(x, 48, 11, 1, 'b');
    for (let i = 0; i < 10; i++) b.stamp(x + (x < 30 ? i : 9 - i), 46 - i, 'Bb');
  }
  // The door has a narrow fanlight over two sinuous hinges.
  b.rect(29, 32, 14, 26, 'm');
  b.stamp(29, 34,
    '..tTtttttTbb..',
    '.BboooFFooobb.',
    'tboobFYFYobobm',
    'tbFFFbFfbFFFbm',
    'tbmmbbbbbbmmbm',
    'tbBBbBbbBbbBbm',
    'tbBBbBbbBbbBbm',
    'tbgNNNnNbBbBbm',
    'tbNnnNbbbBbBbm',
    'tbBBbBbbBbbBbm',
    'tbBBbBbbBbbBbm',
    'tbBBbBbbBbbBbm',
    'tbBBbBbbBDCbBm',
    'tbBBbBbbbDbDBm',
    'tbBBbBbbbDDbBm',
    'tbBBbBbbBbbBbm',
    'tbgNNNnNbBbBbm',
    'tbNnnNbbbBbBbm',
    'tbBBbBbbBbbBbm',
    'tbBBbBbbBbbBbm',
    'tbBBbBbbBbbBbm',
    'tbBBbBbbBbbBbm',
    'mbbbbbbbbbbbmm');
  b.stamp(27, 57, '.GGGGgggggggggNNn.', 'gNgggggggNNNNNNnnK', 'NnnnnnnnnnnnnnnnnK');
  for (const x of [24, 48]) {
    windowLight(b, x, 43);
    planter(b, x, 49);
  }
  // Overhanging upper storey and diagonal struts.
  b.rect(1, 18, 70, 13, 'C');
  b.rect(1, 21, 70, 10, 'T');
  for (const x of [1, 18, 51, 68]) {
    b.rect(x, 18, 3, 14, 'b');
    b.rect(x, 21, 1, 10, 'B');
  }
  for (let i = 0; i < 10; i++) {
    b.stamp(20 + i, 30 - i, 'Bb');
    b.stamp(50 - i, 30 - i, 'Bb');
  }
  for (const x of [6, 55]) {
    b.stamp(x, 21,
      'mtttttBBbBm',
      'B321mmb123b',
      'B32bFFob23b',
      'B32bFFob23b',
      'B32bmbmb23b',
      'B32bYFFb23b',
      'B32bFFob23b',
      'B32bmmmb23b',
      'tCCCCTCCDDb',
      'mbbbbbbbbbm');
  }
  b.rect(0, 31, 72, 1, 'B');
  b.rect(0, 32, 72, 1, 'b');
  b.rect(2, 33, 68, 1, 'm');
  for (let x = 4; x < 67; x += 6) b.stamp(x, 33, 'BtB', 'mbm');
  shingles(b, 4, 18, 8, 'KnnNg');
  chimney(b, 55, 0);
  b.rect(1, 18, 70, 1, 'D');
  b.rect(2, 19, 68, 1, 'm');
  for (const x of [9, 41]) {
    b.stamp(x, 7,
      '.....D.....',
      '....tCb....',
      '...tCbtb...',
      '..tCbmbbb..',
      '.tCbFFobbm.',
      'tCbFFbFobmm',
      '.BbFFbFobm.',
      '.Bboobobmm.',
      '.tDDDDDDbb.',
      '..mmbbmmm..');
  }
  // The hanging sign centres a single frothy tankard at native scale.
  b.stamp(26, 13,
    '....D..........D....',
    '....t..........D....',
    '....D..........b....',
    '..CtTTTTTTCCCDDDDb..',
    '.Ct2222222222222DDb.',
    'tC211111z11111111bDb',
    'tC2111zzfzzz11111bDb',
    'tC211zfffffzz1111bDb',
    'tC2111fyYYyzdTTb1bDb',
    'tC2111TyYYydt11C1bDb',
    'tC2111CyFYydt11C1bDb',
    'tC2111CyFYydtCCb1bDb',
    'tC2111Cttttbb1111bDb',
    'tC2111DCCDDDb1111bDb',
    '.Cb22222222222222Db.',
    '..tTTTTTCCCCDDDDDb..',
    '...mbbbbbbbbbbbbm...');
  ivy(b, 0, 15);
  ivy(b, 62, 14);
  b.stamp(6, 37,
    'bCtTTtDDb',
    'bKZggggKm',
    'bKKKKKKKm',
    'bKgKKggKm',
    'bKKKKKKKm',
    'bKggggKKm',
    'mbbbbbbbm');
  b.stamp(4, 51, 'tTtttBBBBBbb', 'bbbbbbbbbbmm', '.Bb......Bm.', '.bm......bm.', '.bm......bm.');
  b.stamp(55, 47,
    '..bbbbbb..',
    '.btTtttBb.',
    'bBbbBbbBbm',
    'gNgNNNNnnK',
    'tBBbBbbBbm',
    'tBBbBbbBbm',
    'tBBbBbbBbm',
    'tBBbBbbBbm',
    'gNgNNNNnnK',
    '.BBbBbbbm.',
    '.bbbbbbbm.',
    '..mmmmmm..');
  return b.prop('fFY');
}
export const v_tavern = tavern();
