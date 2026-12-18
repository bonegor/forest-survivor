// The collar travels with the head, the waist with the pelvis. A one-pixel
// overlap lets a breath lift the collar without disconnecting the belt.
const cuirass = [
  '..KnNNnnnKnnK',
  '.KngggNgNnnNNnK',
  'nNGggggGNggggNn',
  'ngGwwGGggGGGgNn',
  'nNGGGGggGGGggNn',
  '.nNgggNgGGgNnnK',
  '..nNNnNgGgNnnK',
  '..KnnnNgNnnnK',
  '...nggggNNnnK',
  '...nNNNNnnnK',
  '...KnggNNnnK',
  '....KnnnnnK',
];

const breast = {
  footman: [
    '.mbbmmbbbbbm',
    'mbBBbbbbbbbm',
    'bBtBBBBBBbbbm',
    'bBBBBBBBBbbbm',
    '.bBBBBBbbbbb',
    '.mbbbbbbbbbm',
    '..mbbbbmbbm',
    '..mmmmmmbbm',
    '...bbbbbmm',
  ],
  templar: [
    'HCCzzzCCCCCH',
    '.DzzzzzTCCCH',
    '.DCzzRRzTCC',
    '.DCzZrrzTCC',
    '.DCrrrrrrCC',
    '..CzZrrzTC',
    '..CzzRRzTC',
    '..CzzRRzTC',
    '..DCzRRTCD',
  ],
  praetorian: [
    '5B7888888866',
    '.5779TTy87766',
    '.6788y7877766',
    '.6778Yy77766',
    '.66789876665',
    '..567876665',
    '..677887766',
    '...5666665',
    '...6788876',
  ],
};

// A cloth surcoat or a lit upper rim, set off from the sword in front.
function armour({ stamp }, x, y, { id, hero }) {
  stamp(x - 7, y - 22, cuirass);
  if (breast[id]) stamp(x - 5, y - 21, breast[id]);
  if (hero.helm === 'visor') {
    stamp(x - 5, y - 22, ['nKKKKKKKKKKKn', '.nngNNnnNNgn', '..nNGGGGGgn', '...KnNggnK', '.....KnnK']);
  } else if (hero.gilded) {
    stamp(x - 4, y - 21, [
      '62.......26', '688.....886', '.6898789876', '..667Y8766', '...67876', '....686',
    ]);
  } else if (hero.helm !== 'crest') {
    stamp(x - 4, y - 22, [
      '11........1', '123333222221', '.12233332211', '..112222211', '...0178700', '.....76',
    ]);
  }
}

// The overlap between the lapels and the scarf is always dark. In
// particular Lyra needs a clean gap below the chin and under her braid.
const jerkin = [
  '..0001111110',
  '.123333222221',
  '.233333332221',
  '1233322332221',
  '1233222222211',
  '.122211222211',
  '.11221122211',
  '..1221222110',
  '..1232222110',
  '..1222221110',
  '...11111110',
];
function leather({ stamp }, x, y, { hero, id }) {
  stamp(x - 6, y - 21, jerkin);
  stamp(x - 4, y - 20, [
    'mBBb', '.bBBbm', '..btBbm', '...bBBbm', '....bDCbm',
    '.....HDbm', '......bBBm', '.......mbBm', '........mbm',
  ]);
  if (hero.brim) {
    stamp(x - 6, y - 22, [
      '.21.......3', '2332.....32', '13333223321', '01233332211',
      '.011212211', '..01m11221', '...mBBm21', '....mBBm',
    ]);
    if (id === 'boltguard') stamp(x - 2, y - 19, ['nNggGGgNK', '.nNgGGgNK', '..nNNggNK', '..KnnnnK']);
    else stamp(x, y - 20, ['m666666665', '.68777665', '..676655', '...555']);
  } else if (id === 'archer') {
    stamp(x - 6, y - 22, [
      '.11.......1', '2332.....21', '12333322321', '.1123333211', '..00112211',
      '....mmtbm', '.....bTCm', '......mm',
    ]);
    // Tanned leather side panels leave the sage-green inset visible.
    stamp(x - 2, y - 18, ['b.....bm', 'tB...bBm', 'bBbm.mbBm', '.bBbm.bb', '..bbm.bb']);
  } else {
    stamp(x - 5, y - 22, ['65......65', '6776...675', '.788777875', '..6788876', '...56655', '....65']);
  }
}

function hides({ stamp }, x, y, { hero, id }) {
  stamp(x - 6, y - 21, [
    '..122111111', '.23332221221', '2333222222221', '1222211222211',
    '.12221122221', '.12221222221', '.12222222211', '..121222211',
    '..111222211', '...1222111', '...1111110',
  ]);
  if (hero.fur) {
    stamp(x - 4, y - 21, [
      'nGzggmsTTsGg', 'ggGTGBsTTsGZ', 'gnGgsSsssBGn', '.nGBbsSsSBgn',
      '..gBBbSSBmn', '..mBDBbBbm', '...mBBtbm', '....mBbm',
    ]);
  } else {
    stamp(x - 5, y - 21, [
      '.12.....32', '2334...3321', '.2333233321', '..12333321', '..12212211',
      '...11bBm', '....mBbBm', '.....mBbBm', '......mBbm',
    ]);
    if (id === 'thornkeeper') stamp(x - 3, y - 17, ['..DDmm..HH', '...DCCCDD', '....H8yD', '.....H6']);
  }
}

// The two halves of the coat open over the leading knee. The tail
// stays behind the legs, so sunlight can show between the boots.
function skirts({ stamp }, a, waist) {
  const { hero, id, base, swing } = a;
  const near = Math.round(swing), y = base - 12;
  if (hero.dress === 'plate') {
    if (id === 'praetorian') {
      stamp(waist - 7, y, [
        '.bbbbbbbbbbbb', 'bBBmBbmBbmBbbm', 'bBBmBbmBbmBbbm',
        'bBbmBbmBbmBbbm', 'mDmmDmmDmmDbm', '.m..m..m..m',
      ]);
    } else if (id === 'footman') {
      stamp(waist - 7, y, [
        '.mbbbbbbbbbb', '.bBBBbbbbbBbm', 'bBBBBbbmbbBbbm', 'bBbbbmmbbbBbbm',
        'bbbbbmmmbbbbbm', 'mmbmm...mmmbm', '.Nm.......nK',
      ]);
    } else {
      stamp(waist - 7 + near, y, ['.nnNNnnnnnnnn', '.nNNgggNNNNnn', 'nNGGgNKnnNNNnn', 'nNggNK..KnnnnK', 'KnnnK....KKKK']);
      if (id === 'templar') stamp(waist - 3, y, ['DDCCTTCD', 'DCCzTTC', 'DCzZzTC', 'DCzzCTC', 'HCCzTCD', '.DCzCC', '.HCCD', '..HD']);
      else if (hero.gilded) stamp(waist - 1, y, ['677876', '622326', '621326', '621226', '678876', '.5665']);
      else if (id !== 'knight') stamp(waist - 2, y, ['12231', '123321', '123321', '123221', '.1761', '..1']);
    }
  } else {
    stamp(waist - 6, y, [
      '.12222222221', '1223332212221', '1233222111221',
      '12222110111221', '011110..01111', '0010......00',
    ]);
    if (hero.brim) stamp(waist - 7 + near, y, [
      '23321', '23221', '32211', '2211', '211', '11', '1',
    ]);
  }
}

// Two winding folds, a contrasting facing, then the split over the boot.
// The shadow stays broad enough to read as cloth at one pixel per texel.
const gown = [
  '..1122332221112211', '..1223332221122221', '..1223322211122221',
  '.112233221116722211', '.122332211167822211', '.122332211678782221',
  '12233221167811282211', '12232211678211188211', '11222116782111167811',
  '.6788877811...116876', '.56666661......11665',
];
function robes({ stamp }, x, y, a) {
  const { base, walking, phase, id, tipping = 0 } = a;
  for (let i = 0; i < gown.length; i++) {
    const t = i / 10;
    const wind = walking ? (3.4 + 1.4 * Math.sin(phase - 2*t)) * t : t * Math.sin(phase - 1);
    const ox = Math.round(-9 + (1-t)*x*.4 - wind - tipping*t*2);
    stamp(ox, base - 13 + i, [gown[i]]);
  }
  stamp(x - 6, y - 22, jerkin);
  stamp(x - 6, y - 22, [
    '23.........32', '2332.....23322', '13333322333211',
    '1188833333876', '.16678888766', '...1667X766', '....16686',
    '.....1676', '.....1676', '.....166',
  ]);
  if (id === 'gravebinder') stamp(x - 1, y - 18, ['...86', '..8l76', '.7lXl76', '..676', '...6']);
}

function spirit({ stamp }, x, y, id) {
  stamp(x - 7, y - 22, [
    '..322111111122', '.223332111112332', '2112223333333221', '1111122222222111',
    '1112211111112111', '.11122223333221', '.11112222222211', '..111122332211',
    '..112211221121', '...1122221121', '...111122221',
  ]);
  stamp(x - 3, y - 18, id === 'rogue' ?
    ['8888877776', '.67788876', '...66676', '.....66'] :
    ['gGg.....GN', '.NgGgggGN', '..nNgGgn', '...n7X7', '....67', '.....6']);
  stamp(x - 6, y - 13, [
    '11nnnNNNnNNn', 'nnNNggNnN8GN', 'KNnKKKKnN7N', '.1112221nn',
  ]);
}

export function torso(pen, a) {
  const { x, y, hero, swing, base, id } = a;
  const chest = x - Math.round(swing), waist = Math.round(x * .45);
  if (hero.floating) return spirit(pen, chest, y, id);
  if (hero.dress === 'robe') robes(pen, chest, y, a);
  else {
    skirts(pen, a, waist);
    if (hero.dress === 'plate') armour(pen, chest, y, a);
    else if (hero.dress === 'hide') hides(pen, chest, y, a);
    else leather(pen, chest, y, a);
  }
  const steel = hero.helm === 'visor';
  const belt = steel ? ['KKnnnnnNNnKK', 'nnNNnnGggNnn', 'KKnnnnNnnKKK'] :
    ['mbbbbbbmDCCDbm', 'mmbbBbbmDHHDbm', '.mmmmmmmHDDHm'];
  pen.stamp(waist - 6, base - 13, belt);
}
