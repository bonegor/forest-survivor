// The Armory. A flame-coloured shield hangs from the deep gable, above
// bronze-studded doors. The furnace lights the stone at the smith's bench.
import { board, peacock, shingles } from './workshop.js';
import { chimney, plinth } from './houses.js';

function lodge() {
  const b = board(56, 48);
  b.rect(3, 23, 50, 23, 'K');
  for (let y = 25; y < 44; y += 4) {
    for (let x = 4; x < 50; x += 8) b.stamp(x, y, 'NNNnnnNN', 'ggNNnnNN', 'NNnnnnnn', 'nnnNNNNn');
  }
  plinth(b, 3, 50);
  for (const x of [3, 16, 36, 49]) {
    b.rect(x, 24, 4, 20, 'm');
    b.rect(x, 25, 2, 18, 'B');
    b.rect(x + 2, 25, 1, 18, 'b');
    b.stamp(x, 27, 'CTDb', 'bDDm');
    b.stamp(x, 41, 'gNNn', 'nKnK');
  }
  // Firelit arch and an anvil silhouette in the open bay.
  b.stamp(37, 28,
    '....GGggg....',
    '..GgnnnnngN..',
    '.ggnkkkkknNn.',
    '.gnooooFookn.',
    'gNoFFoFFFookn',
    'gNoFFoFYFFokn',
    'gNoFYFFYFYokn',
    'gNFYYFYffFFkn',
    'gnFYfYYffFYkn',
    'gnYfffffffYKn',
    'gnoFFFoFFookn',
    'NNNnnnnnnnnnn');
  b.stamp(40, 35,
    '.....ggg...',
    'gGGGGgggNNN',
    '.NNnnnnnnn.',
    '..KKnnnnK..',
    '....KnnK...',
    '...nnNNnn..',
    '..ggNNNNnn.',
    '..bbbbbbbm.',
    '..Bbbbbmbm.',
    '..BBBbbmbm.',
    '..bbbbbbbm.',
    '..mmmmmmmm.');
  b.stamp(7, 29,
    'bDCCCCDDb',
    'bmKmKmKmb',
    'bKBmBmBmb',
    'bBmFmFmBb',
    'bBbFmbFBb',
    'bBbFmbFBb',
    'bBmFmFmBb',
    'bKBmBmBmb',
    'bDmBmBmDb',
    'Ctttddtdb',
    'mbbbbbbbm');
  shingles(b, 6, 24, 9, peacock);
  chimney(b, 42, 2);
  b.rect(0, 24, 56, 1, 'D');
  b.rect(2, 25, 52, 1, 'b');
  b.rect(3, 26, 50, 1, 'm');
  // Wide, swept roof over a timber gable with a hammered metal crest.
  for (let y = 1; y <= 25; y++) {
    const dx = Math.floor(y * 0.75);
    for (let x = 27 - dx; x <= 28 + dx; x++) b.put(x, y, 'mbbmb'[x % 5]);
    b.stamp(24 - dx, y, 'M31tDm');
    b.stamp(26 + dx, y, 'mtD21K');
  }
  b.stamp(21, 0,
    'TD..........CT',
    '.tDC......tDD.',
    '..bttD..CDDb..',
    '....bttDDb....',
    '.....bDDb.....');
  b.stamp(18, 6,
    '.........Ct.........',
    '........CTtD........',
    '...ggCCTTttttCDNN...',
    '..gTTrrrrrrrrRRCDn..',
    '..gCrriiiirrrRRoDn..',
    '..gCrrirrTYrrRRRDn..',
    '..gCrrrrrTYrrRRRDn..',
    '..gCrrrTYffYTrrRDn..',
    '..gCrrrTYffYTrrRDn..',
    '...CrRRRrYTrrrRRD...',
    '...gCRRRrYTrrRRDn...',
    '....gCRRRrRRRRDn....',
    '.....gCRRRRRRDn.....',
    '......gtCRRDDn......',
    '........gtDn........',
    '.........gn.........');
  b.stamp(17, 23, 'CTTttttBBBBtBBBBBBttDb', 'bBBbBbbbbbbbbbbbbbbbBm', '.mbbbbbbbbbbbbbbbbbmm.');
  for (const x of [20, 28]) {
    b.rect(x, 26, 8, 19, 'm');
    b.rect(x + 1, 27, 6, 17, 'b');
    b.rect(x + 1, 27, 1, 17, 'B');
    b.rect(x + 4, 27, 1, 17, 'm');
    b.stamp(x, 29, 'nNgggNNn', 'KDnnnnDn', 'KKnnnnKK');
    b.stamp(x, 40, 'nNgggNNn', 'KDnnnnDn', 'KKnnnnKK');
  }
  b.stamp(23, 34, '.DTb..DTb.', 'mbHb..bHbm', 'C..D..D..D', '.DD....DD.');
  b.stamp(18, 45, '.GGGGgggggggggggNNn.', 'gNNNNNNNNNnNNNNNnnnK', 'NnnnnnnnnnKnnnnnnnnK');
  return b.prop('fFY');
}
export const v_lodge = lodge();
