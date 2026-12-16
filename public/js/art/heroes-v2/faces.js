import { helm } from './helms.js';

// Facing right, the near eye is two pixels wide. Leave a sliver of
// light on the cheek, even in the shade of a hood or a wide hat.
function face({ stamp }, x, y, blink, beard) {
  stamp(x - 5, y + 3, [
    '..@@@@@@@@@',
    '.!@$@@!BBBBB',
    '.@@!!BSsssssS',
    '.@@!BSssTTsTs',
    '!@!BS!mmsssmm',
    'S!@BsTzkTTsTk',
    'SB!BsTskTTsTk',
    '.B!BSssTsTBss',
    '..!@BssssssS',
    '...!BSSSmbbS',
    '.....BSSssS',
  ]);
  if (blink) stamp(x, y + 8, ['ss...ss', 'mk...mk']);
  if (beard) stamp(x - 3, y + 10, [
    '@@sssSTTssS',
    '@$@@$$%%$$@',
    '@%$$%$@!$%$',
    '@$$$@$$$$@',
    '.@$@%$%$$@',
    '.!@$%$$$@',
    '..@$%$$@',
    '...@$$@',
    '....@@',
  ]);
}

function hood({ stamp }, id, x, y, wave) {
  const pointed = id === 'trailblazer' || id === 'necromancer';
  stamp(x - 8, y - 1, [
    pointed ? '342' : '......233322',
    pointed ? '23443332221' : '....234443322',
    '.2333444333332',
    '.23443333223332',
    '2343332221133321',
    '2333221111112221',
    '2332211kk!!!1122',
    '232211k......11',
    '12211k',
    '12221k',
    '.12221',
    '.12221k',
    '..11221k',
    '..1112211kk',
    '....11122222211',
    '.....k11123321',
  ]);
  if (id === 'archer') {
    stamp(x - 5, y + 5, ['..@$$', '.@$@@', '.$@!', 'S@@', '!$@', '.@$@', '..@$!', '.@$$', '..DCD', '..@$@', '..!$@', '...@']);
    stamp(x - 7, y + 7, ['67', '787', '676', '.6']);
  }
  if (id === 'trailblazer') {
    stamp(x - 14, y - 4 + wave, [
      '...988877',
      '.8999998887',
      '89988088887',
      '88.777.88887',
      '7........887',
      '..........78',
    ]);
    stamp(x - 7, y - 1, ['.88', '..87', '...87', '...76', '...77', '..9798', '..6966', '...66']);
    stamp(x - 4, y + 12, ['.7..67777777', '.877888877', '..6777666', '...666']);
  }
  if (id === 'druid') stamp(x - 10, y - 2, ['...4', '44.43.4', '.443334', '..33323', '...233', '.....78', '.....76']);
  if (id === 'necromancer') {
    stamp(x - 8, y + 2, ['..7', '.68', '.78', '67', '67', '6', '6']);
    stamp(x - 7, y + 9, ['.67', '.78', '.6', '6l6', '5X5', '.l']);
  }
}

function hair({ stamp }, id, x, y) {
  if (id === 'berserker') {
    stamp(x - 8, y - 2, [
      '....$$$..$$@$',
      '..@$%%$$$$$@$',
      '.@$%%$$$@$$@$$',
      '@$%$$$@@$@@$@$',
      '@$$$@!@$@!!$@$$',
      '@$$@!@$@!..!@$',
      '@$@@!$@.!.!..@',
      '@$@.!@..!..!',
      '.@$@..@.',
      '.@$$@',
    ]);
    stamp(x - 6, y + 7, ['@$@..@', '@$@..@', '.@$@...u', '.@$@...U', '..77....U', '..@$@', '..$$@', '...@']);
    return;
  }
  stamp(x - 6, y, [
    '....@$$$$$',
    '..@$%$$$$$$@',
    '.@$%$$$@@@$@',
    '.@$$$@@@@!@$@',
    '@$$@@@!!...@',
    '@$@@@..',
    '@$@!!',
    '@$@..',
    '.@$@!',
    '.@$@!',
    '..@$@',
    '..@$$@',
    '...!@',
  ]);
  if (id === 'paladin') {
    stamp(x - 8, y, [
      '......$$$$$@@',
      '....$$%%%$$$$@',
      '...$%%%$$$@@$$@',
      '..$%$$$$@@!!@$$@',
      '.$$$$@@!BsST!@$@',
      '.$$@@!mBssTTs!@',
      '.$@@!m..BSSssS',
      '$@$$@',
      '@$@$@',
      '@@$@!..@',
      '.$$@!.!',
      '..@$@..',
      '...@$@',
      '....@$',
    ]);
    stamp(x - 6, y + 4, ['9..7......79', '98.88888889987', '.877667778Y87', '..7.......7']);
  }
  if (id === 'seraph') {
    stamp(x - 6, y - 1, ['.....$%%%%$$', '...$%%%$$$%$$', '..$%%$$7$$@$@', '.$%$$@@$@!@$$', '.$$$@@$@...@$']);
    stamp(x - 8, y + 3, ['z', 'zz.......8', '.zG8788999Yz99', '..G89...78788', '...7']);
    stamp(x - 6, y - 6, ['....99999999', '.99Y........Y9', '9Y....zz......9', '.999YzzYYYY999']);
  }
}

function hat({ stamp }, kind, x, y) {
  if (kind === 'high') {
    stamp(x - 12, y - 6, [
      '........nNNNNn',
      '.......nNggNnKn',
      '.......nNNnnKKK',
      '......nNNnnKKKKk',
      '......nNnnKKKKKk',
      '......nnnKKKKKkk',
      '.....nNKKKKKKKKk',
      '.....RRrriir89z98',
      '.....RrrrrRR8kR88',
      'g....mRRRmmm78776...gN',
      'NNnNNgggggNNnnnnNNNNnn',
      'nNNnnnnnnnnnnnnnnnnnn',
      '.nnKKKKKKKKKKKKKKKKK',
      '...kkkkkkk...kkkkkk',
    ]);
    stamp(x - 8, y + 8, ['@$$@', '@$@!', '$@$@', '$@$@', '@!$@', '.@@!']);
    stamp(x - 6, y + 12, ['23......11', '12333333221', '.111222231', '...11222', '......11']);
  } else if (kind === 'feather') {
    stamp(x - 8, y - 2, [
      '.....2333332', '...2344433332', '..234433333221', '..233332221121', '.2332221111121',
      '.6666667776676', '.6555566776656', '...333333344443332', '....233222222222221', '.......01111111111',
    ]);
    stamp(x - 13, y - 6, [
      '7', '87..7', '887.76', '.887876', '.778786', '..677887', '....67777', '......76', '.......77', '.......76',
      '........7Y9', '........696', '.........6',
    ]);
  } else {
    stamp(x - 10, y - 2, [
      '......3333333322', '.....34GGggg33322', '....2333333333222', '....22n22n22n22n2',
      '....nHCDDC8TT8DDH', '...233nnnngCDg222', '..334GGGGgggg333333', '234GGGGggggggg33333332',
      '23333332222222222222222', '11111110000000000000111',
    ]);
    stamp(x - 6, y + 10, ['.nnNgGGGGggggN', 'ngNNgggNNggNgN', 'nNnNKgKgNgKgn', '.nNNKNKNKNKn', '...nNNggNNn', '....KnnNnK']);
  }
}

function wizard({ stamp }, x, y, wave) {
  stamp(x - 10, y - 8 + wave, ['....222333', '..223444333', '.2333223332', '12211..1222', '7', '8']);
  stamp(x - 9, y - 5, [
    '.....2333332',
    '.....23333332',
    '....2332222332',
    '....23222212332',
    '...232221112332',
    '...2222111179872',
    '..6577777779Y976',
    '..55566666678765',
    '1222333333333333333221',
    '0112222111111111122211',
    '....000000000000',
  ]);
}

function ghost({ stamp }, id, x, y, wave) {
  if (id === 'rogue') {
    // A peaked, folded hood. Leave ink between the eyes and the scarf.
    stamp(x - 11, y - 3, [
      '.......22333332',
      '....233344433332',
      '..233333332223332',
      '233322222111122332',
      '.232211111122232233',
      '.122211122233321122',
      '..12211223000001112',
      '..12112210kkkkkk011',
      '.12212310kkkkkkkk01',
      '.1211200kkkkuukkku0',
      '.1211100kkkkcXukkcX',
      '..121100kkkkkvkkk00',
      '...12210000kkkkkk0',
      '....11221116666661',
      '....0112278887776',
      '.....01116667776',
      '......001111110',
    ]);
    stamp(x - 12, y - 1 + wave, ['32', '.3222', '..1222', '...112']);
    return;
  }
  stamp(x - 9, y - 2, [
    '.....234444332',
    '...2343332222332',
    '..233332211112332',
    '.2333222123321223',
    '.2322112332233212',
    '23221233210002212',
    '2321232100kkk0012',
    '221232100kkkkkk01',
    '2123210kkk6kkk660',
    '2122100kkkjX6kjX0',
    '1221100kkk050k050',
    '.1221100nNggNnNg',
    '..122111nGgNGgGg',
    '...12221NnGNGnN',
    '....11221nnKnKn',
    '.....01111nknK',
  ]);
  // Three uneven silver tines hold the amethyst over the mask.
  stamp(x - 9, y - 9, [
    '............G',
    'g..........gN.....G',
    'GN.........GN....gN',
    'gGN.......gGg...gG',
    '.gGN..g...G7g..NGg',
    '.NgGN.gN.N7X7g.gGN',
    '..NgGNNgNg7X7GgGN',
    '...NgGgGGN777gGN',
    '....NnngGg676NN',
    '......nNNgN6Nn',
    '........nnNn',
  ]);
}

export function head(pen, a) {
  const { id, hero, x, wave, blink } = a;
  const y = a.y - 35, { stamp } = pen;
  if (hero.helm) {
    helm(pen, hero, x, y, wave, a.tipping);
    if (!a.walking && !a.knee && a.idle >= 6 && a.idle <= 9 && hero.helm !== 'crest') {
      const u = a.idle - 6;
      stamp(x - 3 + 2 * u, y + 3 - Math.min(1, u), ['wG']);
    }
    return;
  }
  if (hero.floating) return ghost(pen, id, x, y + 2, wave);

  const beard = id === 'mage' || id === 'arcanist' || id === 'druid' || id === 'thornkeeper';
  face(pen, x, y, blink, beard);
  if (id === 'necromancer') {
    stamp(x - 3, y + 6, ['.NgGGGGGggN', '.Nggggggggg', 'nNgkkkgNkkk', '.NgklkGgklk', '.nNgGGZgGGZ', '..NgZgkkgg', '..KNZzGzGg', '...KnNgnN']);
  }
  if (hero.hood) {
    hood(pen, id, x, y, wave);
    if (id === 'druid') {
      stamp(x - 2, y + 10, ['.sssBTSss', '@$$%$%$$@', '@$%%@!$$@', '@%$@$$@$', '.@$%$%$', '.@@$$$', '..@$@', '..77', '...$']);
    }
    if (hero.quiver) {
      stamp(x - 6, y + 7, ['s', 'Bs', '.BS']);
      if (!blink) stamp(x + 1, y + 9, ['u...u']);
    }
    return;
  }
  // A soft hat slips back as the head tips onto the ground.
  const hatX = x - Math.round(3 * (a.tipping || 0));
  if (id === 'arcanist') return wizard(pen, hatX, y, wave);
  if (id === 'gravebinder') {
    stamp(x - 9, y - 2, [
      '......@$%%%$@', '....@$%%$$$$$@', '..@$%%%$$@@$%$@',
      '.@$%%$$@@!@@$$$@', '.@$$$@@!!..@!@@$', '@$%$@@!...!@..@',
      '@$$$@!...!@!..!', '@$$@!....@', '@$@!.@..!', '@$@$..@',
      '@@$@!..@', '.@$@!!', '.@@$$@', '..@$$!7', '...@@!8', '.....!$',
    ]);
    stamp(x - 4, y + 10, ['.11..2222321', '.1122333321', '..11212221', '...122211', '..11211', '.11222']);
    stamp(x - 4, y + 8, ['.6', '676', '6l6', '.6']);
    return;
  }
  hair(pen, id, x, y);
  if (hero.brim) return hat(pen, hero.brim, hatX, y);
  if (id === 'mage') {
    stamp(x - 9, y - 2, [
      '...%..$$%$@$@', '...$%%%$$%$$$@@', '...@$%$$$@@@@$$@', '..@$%$$@@@!!@@$@',
      '.@$$@@!!....!@@', '..@$!..7...7', '.@$$@', '.@$@!', '@$$@',
      '.@$@', '@$@', '@@$!', '.@$$!', '...@!',
    ]);
    stamp(x - 6, y + 2, ['78......79', '.87777779Y98', '..7888889c98', '....77778U87', '.........6']);
    stamp(x - 2, y + 12, ['.zg', 'GzGGgGzG', '.GzGgGg', '.gzGGGg', '..GzGg', '..gzGg', '...Gg', '..gg', '..g']);
  }
  if (id === 'thornkeeper') {
    stamp(x - 10, y - 7, [
      '.C......t', '.D..t...B........t', '..CHB...B.....t..B', 'C.DDt..DB.....B.Dt..C',
      '.DDHB..DBt...BBD...D', '...BDDBB....DB..t.DB', '....HBDDB....BbBtDB', '...L..HBDB...BBbBB',
      '....Ee.HBB..BBbH', '.....EeHHb..Bb', '.....eLleE.Hb',
      '.....EEeELLeE', '....E..tbEeeLelE', '.......Bt...elbBL',
    ]);
  }
}
