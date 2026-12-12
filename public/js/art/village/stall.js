import { board, lantern } from './workshop.js';

// Nanni's striped booth. He stands twelve pixels higher than the counter's
// foot, so the open band between valance and counter is his top 22 rows.
function booth() {
  const b = board(48, 50);
  for (const x of [1, 43]) {
    b.rect(x, 4, 4, 46, 'm');
    b.rect(x, 5, 1, 44, 'B');
    b.rect(x + 1, 5, 2, 44, 'b');
    b.stamp(x, 11, 'CTDb', 'HDDb', 'tBbm');
    b.stamp(x, 45, 'CDBb', 'Dbmm', 'Ngnn', 'nnnK', 'nnnK');
  }
  for (let y = 0; y < 9; y++) {
    const inset = Math.max(0, 4 - y);
    const section = (48 - inset * 2) / 9;
    for (let x = inset; x < 48 - inset; x++) {
      const t = (x - inset + 0.5) / section;
      const stripe = Math.floor(t), centre = Math.abs(t - stripe - 0.5);
      const red = !(stripe % 2);
      if (y === 8 && centre > 0.23) continue;
      const shade = red ? 'irrrirRRt' : 'zTTTzTCdt';
      b.put(x, y, y === 7 && centre > 0.35 ? 'D' : shade[y]);
    }
  }
  // A set of little copper pans and the brass scale above them.
  b.stamp(5, 7,
    '....D....',
    '....C....',
    '...CTD...',
    'DDtTtDtDD',
    '.D..D..D.',
    'D.D.D.D.D',
    'tTt.D.tTt',
    '.b..D..b.',
    '...tCt...',
    '...bbb...');
  b.stamp(39, 12, '...tBbm.', '..tbbBm.', '...b.B..');
  lantern(b, 43, 19, 2);
  // A lockbox and a polished helm to his left, bolts of silk and coloured
  // glass to the right. Keep the centre clear for the coin in his palm.
  b.stamp(4, 19,
    'mCttBBbmm.',
    'bDbbbDbbm.',
    'tttDDDbbm.',
    'bBbCbbbbm.',
    'bBbBbmbmm.',
    'mbbggggNm.',
    'bgGggggnN.',
    'gGgNgGNNNn',
    'gggNnnNnnn',
    'GGgggNNNnn',
    'nnnnnnnnnK');
  b.stamp(34, 22,
    '....C....',
    '....M...C',
    '...2M3.PP',
    '..23M2.Pi',
    '..3232.PP',
    'CTTTCCCTC',
    'PijPPjPjp',
    'tCCCCTCCb');
  b.rect(3, 30, 42, 19, 'm');
  b.rect(2, 30, 44, 1, 'T');
  b.rect(2, 31, 44, 2, 'B');
  b.rect(3, 33, 42, 1, 'b');
  for (let x = 4; x < 44; x += 5) {
    b.rect(x, 35, 4, 11, 'b');
    b.rect(x, 36, 1, 10, 'B');
    b.put(x + 2, 37, 'D');
  }
  b.rect(3, 46, 42, 1, 'B');
  b.rect(4, 47, 40, 1, 'b');
  b.stamp(14, 33,
    'CMMMMMMM33333333MMMD',
    'D323222223222222232D',
    'C322111111111111122D',
    'D32111C11yYy11C1112D',
    'C3211C11yTTTy11C112D',
    'D321C111yCbyt111C12D',
    'C3211C11ttyyt11C112D',
    'D32111C11bbt11C1112D',
    'C322111111111111122D',
    'D322222222222222222D',
    'TTttTTttTTttTTttTTtD',
    '3b3b3b3b3b3b3b3b3b3b',
    'D.D.D.D.D.D.D.D.D.D.');
  return b.prop('fY');
}
export const v_stall = booth();
