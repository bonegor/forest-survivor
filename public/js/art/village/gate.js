// The gate to the east. A rising sun over a clear arch, between two blue
// stone piers. The road and the hero stay visible through the opening.
import { board, lantern, peacock, shingles } from './workshop.js';

function gate() {
  const b = board(40, 48);
  for (const x of [5, 28]) {
    b.rect(x, 12, 7, 34, 'K');
    for (let y = 16; y < 43; y += 5) {
      b.stamp(x, y, 'gggNNnn', 'gNNNNnn', 'NNNNnnK', 'NNNnnnK', 'nnnnnKK');
    }
    b.stamp(x - 1, 15, 'TTtCCDDbb', 'bBbbBBbbm', '.mhhhmmm.');
    b.stamp(x - 1, 38, 'gGGgggNNn', 'gNNNNNnnK', '.nnnnnnK.');
    b.stamp(x - 2, 41,
      '.gggNNNNnn.',
      '.gNNNNNnnK.',
      'GGggggNNNnn',
      'gNNNNNNNnnK',
      'NnnnnnNNnnK',
      'ngggNnnnnnK',
      'nnnnnKKKKKK');
    // Swallow-tail banners above the road.
    b.stamp(x + 1, 18,
      'DDtDD',
      'rriRR',
      'RrCrR',
      'rCTCR',
      'RrCrR',
      'RrrRR',
      'RrrRR',
      'rR.RR',
      'r...R');
  }
  // The rib rises to the keystone in line with the sun.
  for (let i = 0; i < 10; i++) {
    const bottom = 17 + Math.round(9 - Math.sqrt(81 - (9 - i) ** 2));
    for (const x of [10 + i, 29 - i]) {
      b.rect(x, 12, 1, bottom - 12, 'n');
      b.rect(x, bottom - 3, 1, 4, 'N');
      b.put(x, bottom - 3, 'g');
      b.put(x, bottom, 'K');
      if (!(i % 3)) b.put(x, bottom - 1, 'n');
    }
  }
  b.stamp(18, 14, 'tCCt', 'tTTD', 'bCCb', '.DD.', '.bb.');
  shingles(b, 5, 12, 9, peacock);
  b.rect(1, 12, 38, 1, 'C');
  b.rect(3, 13, 34, 2, 'b');
  b.stamp(0, 9, 't.........', 'CtD.......', 'bCtDDDDDDb', '.bbttCCCCC');
  b.stamp(30, 9, '.........t', '.......DtC', 'bDDDDDDtCb', 'CCCCCttbb.');
  b.stamp(10, 0,
    '.........Ct.........',
    '........CttD........',
    '......CCtbbtDD......',
    '....CCbbybbybbDD....',
    '...CTbbbybbybbbDb...',
    '..CTbybbyooybbybDb..',
    '.CTbbbYyyyyyyYbbbDb.',
    'CTbbybyyYYYYyybybbDb',
    'tbbbyyYYYYYYYYyybbbb',
    'bbdyYYYfffffYYYYydbb',
    'CTTTTTTCCCCCCCCCtDDb',
    '.bBbbbbtCTTCbBbBbbm.',
    '.......bDttDb.......');
  for (const x of [3, 37]) {
    b.stamp(x === 3 ? 2 : 33, 18, 'DDDDD', 'b...b');
    lantern(b, x, 26, 4);
  }
  b.stamp(1, 42, '...L...', '.eeEe..', 'eLeEeve', 'eEeELeE', '.veEEEe', '..v.Ev.');
  b.stamp(30, 44, '...ee.e..', '.LeEeeEe.', 'eEeEEeLev', '.vEEeveE.');
  return b.prop('fY');
}
export const v_gate = gate();
