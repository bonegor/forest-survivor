// Shared copper trim and stonework, with one heraldic device per route.
// The east watch keeps the sun. The north arch guards the stairs and
// the west watch bears the red moon of the endless night.
import { board, lantern, peacock, shingles } from './workshop.js';

function pier(b, x, top, base) {
  b.rect(x, top, 9, base - top, 'K');
  for (let y = top + 2; y <= base - 10; y += 5) {
    b.stamp(x, y, 'ggggNNNnn', 'gNNNNNNnn', 'NNNNNnnnK', 'NNNNnnnnK', 'nnnnnnKKK');
    b.rect(x + (y % 2 ? 3 : 6), y, 1, 4, 'n');
  }
  b.stamp(x - 1, top, 'TTtCCCDDDbb', 'bBbbBBBBbbm', '.mhhhmmmmm.');
  b.stamp(x - 1, base - 9, 'gGGggggNNNn', 'gNNNNNNNnnK', '.nnnnnnnnK.');
  b.stamp(x - 2, base - 6,
    '.ggggNNNNnnn.', '.gNNNNNNNnnK.', 'GGgggggNNNnnn', 'gNNNNNNNNnnnK',
    'NnnnnnNNnnnnK', 'ngggNNnnnnnnK', 'nnnnnKKKKKKKK');
}

function sun(b, x, y) {
  b.stamp(x, y,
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
}

function stair(b) {
  b.stamp(30, 0,
    '.......tTTCtD.......',
    '.....tCTMMMMCDb.....',
    '....tCM211112MDb....',
    '...tC32KkkkK123Db...',
    '..tC32KKkkkKK123Db..',
    '.tC321KnGGGGnK123Db.',
    'tC321KnNnnnnNnK123Db',
    'tC32KnGGGGGGGGnK23Db',
    'bD21KnNNNNNNNNnK12Db',
    '.bDKggggggggggggKDb.',
    'CTTTTTTCCCCCCCCCtDDb',
    '.bBbbbbtCTTCbBbBbbm.',
    '.......bDttDb.......');
}

function moon(b) {
  b.stamp(5, 0,
    '.......tCTTDt.......',
    '......tDqqqqDb......',
    '.....tDqiiirrDb.....',
    '....tDqifirrrRDb....',
    '...tDqqirrrrRRqDb...',
    '..tDqpqrrrrRRRqpDb..',
    '.tDqpqqRrrRRRRqqpDb.',
    'tDqPqqqqRRRRRqqqpqDb',
    'bqqppqppqqqqqqpqpqqb',
    'CtDDbqqqpqqqqqpbbDDb',
    'CTTTTTTCCCCCCCCCtDDb',
    '.bBbbbbtCTTCbBbBbbm.',
    '.......bDttDb.......');
}

function arch() {
  const b = board(80, 48);
  for (const x of [6, 65]) {
    pier(b, x, 13, 47);
    b.stamp(x + 1, 17,
      'tCCCCCD', '1333321', '1232321', '122C221', '12CTC21', '122C221',
      '1232321', '1232321', '1232321', '1232321', '122C221', '12C.C21', '1C...C1', 'C.....C');
  }
  // Splayed stone ribs rise to the central keystone. The posts meet the
  // ends of the fence, leaving all 48 pixels of the mouth clear at foot level.
  for (let i = 0; i < 26; i++) {
    const bottom = 17 + Math.round(11 * (1 - Math.sqrt(1 - (1 - i / 26) ** 2)));
    for (const x of [14 + i, 65 - i]) {
      b.rect(x, 12, 1, bottom - 12, 'n');
      b.rect(x, bottom - 3, 1, 4, 'N');
      b.put(x, bottom - 3, 'g');
      b.put(x, bottom, 'K');
      if (!(i % 5)) b.rect(x, bottom - 3, 1, 3, 'n');
    }
  }
  b.stamp(37, 14, 'tTCCDt', 'bTTCDb', '.tCCt.', '.bDDb.', '..bb..');
  shingles(b, 5, 12, 11, peacock);
  b.rect(1, 12, 78, 1, 'C');
  b.rect(3, 13, 74, 2, 'b');
  b.stamp(0, 9, 't.........', 'CtD.......', 'bCtDDDDDDb', '.bbttCCCCC');
  b.stamp(70, 9, '.........t', '.......DtC', 'bDDDDDDtCb', 'CCCCCttbb.');
  stair(b);
  for (const x of [18, 61]) lantern(b, x, 22, 4);
  b.stamp(1, 42, '...L...', '.eeEe..', 'eLeEeve', 'eEeELeE', '.veEEEe', '..v.Ev.');
  b.stamp(70, 44, '...ee.e..', '.LeEeeEe.', 'eEeEEeLev', '.vEEeveE.');
  return b;
}

function tower(west) {
  const b = board(30, 44);
  pier(b, 6, 19, 43);
  pier(b, 15, 19, 43);
  // A timber gallery, with slits over the entrance and a projecting
  // lantern. The shorter near post lets the player see along the road.
  b.rect(4, 12, 22, 10, 'm');
  b.rect(6, 14, 18, 6, 'K');
  for (const x of [5, 11, 17, 23]) {
    b.rect(x, 14, 2, 8, 'B');
    b.rect(x, 14, 1, 7, 't');
  }
  b.rect(4, 20, 22, 2, 'b');
  b.rect(3, 20, 24, 1, 'C');
  shingles(b, 5, 13, 11, west ? 'KqRri' : peacock);
  if (west) {
    moon(b);
    for (const x of [6, 19]) {
      b.stamp(x, 21, 'tCCCD', 'RrrrR', 'RrirR', 'RrrrR', 'RrCrR', 'RCTCR',
        'RrCrR', 'RrrrR', 'RrRrR', 'RC.CD', 'C...D');
    }
  } else sun(b, 5, 0);
  b.rect(1, 13, 28, 1, 'C');
  b.stamp(10, 23, 'tTTTCCCCDb', '.bBBBBbbm.', '..mmmmmm..');
  lantern(b, 15, 33, 5);
  return b.prop('fY');
}

function nearPost(west) {
  const b = board(26, 30);
  pier(b, 5, 10, 29);
  pier(b, 12, 10, 29);
  shingles(b, 2, 10, 10, west ? 'KqRri' : peacock);
  b.stamp(10, 0, '..tD..', '.tCCb.', 'tCTTCb', '.bCCb.', '..bb..');
  b.rect(1, 10, 24, 1, 'T');
  b.rect(3, 11, 20, 2, 'b');
  lantern(b, 13, 18, 3);
  return b.prop('fY');
}

// The leaves of a side gate stand open along the road outside the wall.
// Iron straps, square nails and a diagonal brace pick out the oak planks.
function leaf(hingeLeft) {
  const b = board(26, 19);
  for (let x = 1; x <= 24; x++) {
    const top = 2 + Math.floor(x / 8);
    b.rect(x, top, 1, 18 - top, 'mbBtBb'[x % 6]);
    b.put(x, top, 'C');
    b.put(x, top + 1, 'b');
    b.put(x, 16, 'b');
    b.put(x, 17, 'm');
    const brace = 14 - Math.round(x * 0.39);
    b.rect(x, brace, 1, 2, 'b');
    b.put(x, brace, 'S');
  }
  for (const y of [6, 14]) {
    b.rect(1, y, 24, 2, 'K');
    b.rect(1, y, 23, 1, 'n');
    for (const x of [3, 10, 17, 22]) b.put(x, y, 'G');
  }
  b.stamp(0, 0, '.tC.', 'tTTD', 'bBBm', 'mhnK');
  b.rect(0, 4, 4, 15, 'm');
  b.rect(1, 4, 2, 14, 'B');
  for (const y of [5, 13]) b.stamp(0, y, 'NNNN', 'gGnK', 'KKnK');
  return b.frame().map(row => hingeLeft ? row : [...row].reverse().join(''));
}

export const v_gateLeaf = { frames: [leaf(true), leaf(false)] };
export const v_gate = arch().prop('fY');
export const v_gateTower = tower(false);
v_gateTower.frames.push(tower(true).frames[0]);
export const v_gatePier = nearPost(false);
v_gatePier.frames.push(nearPost(true).frames[0]);
