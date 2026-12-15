import { helm } from './helms.js';

// A three-quarter turn. Keep a wide plane of light above the cheek.
// The lock on the near side of the face separates it from the ear.
function face({ stamp, dot }, x, y, blink, beard = false) {
  stamp(x - 4, y + 3, [
    '..@@@@@@@@',
    '.@$@@SSSSS',
    '@$@@SSsssss',
    '@$@BsTTssTT',
    '@@!SkksTskk',
    '@S!skksTsks',
    '.B@stTTTtTs',
    '..@SsssBSs',
    '...!BSSSS',
  ]);
  if (blink) {
    stamp(x, y + 7, ['ss...ss', 'kk...k']);
  } else {
    dot(x, y + 7, 'z');
    dot(x, y + 8, 'm');
  }
  if (beard) stamp(x - 2, y + 9, [
    '@@ssTTTss',
    '@$@@@@@@$',
    '@$%%%$!%%$',
    '.@$%$$$$@',
    '..@$$$@@',
    '...@@$@',
    '.....@',
  ]);
}

function hood({ stamp }, id, x, y, wave) {
  const pointed = id === 'trailblazer' || id === 'necromancer';
  stamp(x - 8, y - 1, [
    pointed ? '2443' : '.....23333',
    pointed ? '1233333333' : '...234443332',
    '..234433333332',
    '.23433322223332',
    '.23332211112333',
    '2332211kk!!!1233',
    '232211k......12',
    '23211k.......1',
    '12211k',
    '122211',
    '.12221k',
    '.112221k',
    '..1112211kk',
    '...k11122221111',
    '.....k11123321',
  ]);
  if (id === 'archer') {
    stamp(x - 4, y + 5, ['.@$', '.$@@', '@$@', '@$@', '.@$@', '.@@', '.88', '.@$', '..@']);
  }
  if (id === 'trailblazer') {
    stamp(x - 13, y - 6 + wave, [
      '..99988',
      '.89889988',
      '8887788998',
      '87...788898',
      '7......7888',
      '........778',
    ]);
    stamp(x - 6, y - 3, ['.88', '..87', '...87', '...76', '...77', '..9798', '..6966', '...66']);
    stamp(x - 4, y + 10, ['.7..677777', '.877888877', '..6777666', '...666']);
  }
  if (id === 'druid') stamp(x - 8, y, ['...4', '43.44', '.4343', '..349', '...7']);
}

function hair({ stamp }, id, x, y) {
  if (id === 'berserker') {
    stamp(x - 7, y - 1, [
      '....$$$..$$@$',
      '..@$%%$$$$$@$',
      '.@$%%$$$@$$@$$',
      '@$%$$$@@$@@$@$',
      '@$$$@!@$@!!$@$$',
      '@$$@!@$@!..!@',
      '@$@@!$@',
      '@$@.!@',
      '.@$@..@',
    ]);
    stamp(x - 6, y + 8, ['@$@..@.u', '@$@..@.u', '.@$@...U', '.@$@', '..77', '..@@', '..$']);
  } else {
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
    if (id === 'seraph') stamp(x - 5, y + 3, ['z', 'zz.....89', '.zG8789Yz99', '..G89']);
  }
}

function hat({ stamp }, kind, x, y) {
  const witch = kind === 'high', wide = kind === 'wide';
  if (witch) stamp(x - 6, y - 4, [
    '....22221',
    '...2333321',
    '..233322221',
    '.2332221122',
    '.23221111221',
    '112211111221',
    '155555789755',
    '066655767755',
  ]);
  else stamp(x - 6, y - 2, [
    '...2333322',
    '..234433332',
    '.23333222221',
    '.23322211221',
    '.26666677661',
    '.15666677661',
  ]);
  if (kind === 'feather') stamp(x - 12, y - 6, [
    '7', '87..7', '887.76', '.887876', '.778786', '..677887', '....67777', '......76', '.......77', '.......76',
  ]);
  stamp(x - 9, y + 4, [
    wide ? '33333333333333333333' : '..3333333333333333',
    '23322222222222222221',
    '11111000000000000011',
  ]);
  if (wide) {
    stamp(x - 6, y - 2, [
      '..3333333322', '.34GGggg33322', '2333333333222', '22n22n22n22n2', '22H66D7DD766H', '23333333322222',
    ]);
    stamp(x - 11, y + 3, [
      '....3333333333333333', '..34GGGGgggg3333333333', '2333333222222222222222', '1111110000000000000111',
    ]);
    stamp(x - 2, y + 9, ['.gNNNNNNg', 'nggNNnNgN', 'nnNgnnNgn', 'nnNNnNNn', '.nNNNNn', '..nnnn']);
  }
}

function wizard({ stamp }, x, y, wave) {
  stamp(x - 12, y - 6 + wave, ['...222333', '.223444333', '12333223332', '1211..1222', '1']);
  stamp(x - 9, y - 4, [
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

function ghost({ stamp, dot }, id, x, y, wave) {
  if (id === 'wraith') {
    stamp(x - 11, y - 3 + wave, ['12', '.12222', '..122332', '...122223', '...11122', '..11']);
  }
  stamp(x - 8, y - 1, [
    '......2333332',
    '....2334443332',
    '..2333332222332',
    '.233322211113332',
    '.232222110000123',
    '232221100kkkkk12',
    '2222110kkkkkkk01',
    '1221100kkkX56kXk',
    '1222110kkk75kk7k',
    '.1222110kkkkkkk',
    '..12221100000k',
    '...11222111121',
    '....011222221',
    '.....0011110',
  ]);
  if (id === 'rogue') {
    dot(x + 2, y + 6, 'c'); dot(x + 6, y + 6, 'c');
    stamp(x - 4, y + 9, ['.766', '..87776666', '...6677887', '....55666']);
  } else {
    stamp(x, y + 8, ['.nnnggg', '.nNnNnN', '..nKnK']);
    stamp(x - 6, y - 6, [
      '7......7.....7', '76....77....76', '77....87....76', '.76..787...76', '.776677776776',
      '..7777577776', '..6677X87766', '...66787666', '......76',
    ]);
  }
}

export function head(pen, a) {
  const { id, hero, x, wave, blink } = a;
  const y = a.y - 32, { stamp } = pen;
  if (hero.helm) {
    helm(pen, hero, x, y, wave, a.tipping);
    if (!a.walking && !a.knee && a.idle >= 6 && a.idle <= 9 && hero.helm !== 'crest') {
      const u = a.idle - 6;
      stamp(x - 3 + 2 * u, y + 3 - Math.min(1, u), ['wG']);
    }
    return;
  }
  if (hero.floating) return ghost(pen, id, x, y, wave);

  const beard = id === 'mage' || id === 'arcanist' || id === 'druid' || id === 'thornkeeper';
  face(pen, x, y, blink, beard);
  if (id === 'necromancer') {
    stamp(x - 2, y + 6, ['.ZggZggZg', '.Zkkkggkk', '.ZklkgZkl', '.NZgZZgZg', '..NgGzGz', '...NgGg']);
  } else if (id === 'gravebinder') {
    stamp(x - 8, y, ['...@$$@@', '.@$%%$$$@@', '@$%$@@@@$$', '@$$@!!!@$$$', '@$@....@@$$', '@$@......@$']);
    stamp(x - 1, y + 9, ['33433332', '2333332', '1222211', '11221']);
  }
  if (hero.hood) {
    hood(pen, id, x, y, wave);
    if (hero.quiver) {
      stamp(x - 6, y + 7, ['s', 'Bs', '.BS']);
      if (!blink) stamp(x + 1, y + 8, ['u...u']);
    }
    return;
  }
  if (id === 'arcanist') return wizard(pen, x, y, wave);
  hair(pen, id, x, y);
  if (hero.brim) return hat(pen, hero.brim, x, y);
  if (id === 'mage') stamp(x - 5, y + 3, ['67.....87', '.788887c87', '..6777787']);
  if (id === 'thornkeeper') stamp(x - 7, y - 4, ['7..7......7', '77.7.....77..7', '.777.....7..77', '...77...77777', '....7..77', '....7667']);
}
