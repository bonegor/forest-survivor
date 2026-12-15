// Distinct profiles are important even at 1x. The eyes / slit sit on row 6.
const visors = {
  visor: [
    '....NGGgN',
    '..NgGwwGGgN',
    '.NgGwwGgNGgN',
    '.gGGGggGNGGg',
    'NgNnNnNnNgGGg',
    'NgGgGGGGwwGGGN',
    'NgnNNkkkkkkkk',
    'nNNgnkkkKnNg',
    'nNgGNnggGGGwG',
    '.NGgNnGNnGNGg',
    '.nNgnnGNnGNGN',
    '..nNNnNgNGgN',
    '....KnnNNnK',
  ],
  barrel: [
    '..nnNNNNNNNNn',
    '.NgGGGGGGGGGgN',
    '.gGwwGGGGGGGgN',
    '.NgGGgNgGgNgNN',
    '.NgggNNggNNNNn',
    '.nNnNnNNNNnNnn',
    '.NgGGGGGgggggN',
    '.NgNnkkkkkgkkN',
    '.NggNNnnnNgNNn',
    '.NgNgNNgNNgNnN',
    '.nNNgnNgnNgNnN',
    '.nNNgnNgnNgNnN',
    '..nNNggNNggNn',
    '...nnNNNNNnn',
  ],
  cross: [
    '...67888876',
    '..78zz998887',
    '..7GwwGG88G7',
    '..7GGggN87g6',
    '.677777798777',
    '.89zz999z99887',
    '.6NNkkkk97kkN',
    '.6GgNNnN97gNn',
    '.6GGgNnN97GNn',
    '.6GgNnNn87gNn',
    '.6gNNnNn87gNn',
    '..6NnnnN76Nn',
    '...66778776',
  ],
  crest: [
    '....NGGgN',
    '..NgGwwGGgN',
    '.NgGGGGGgggN',
    '.gGGGggNnggN',
    'NggNnnN77NNg',
    'Nn66789YY98876',
    '.N69876kkkkkk',
    '.nNnNnGgkkzkk',
    '..n67NGGgkmS',
    '..n67nNGggkT',
    '...65nNgGgkS',
    '....KnNgnkm',
    '.....KnnK',
  ],
  sallet: [
    '......ggGGg',
    '....gGGwwGGg',
    '...gGwwGGNgGN',
    '..NgGGggNggGN',
    '.NgGGggNGGggN',
    '.NgggggGGGGGgN',
    'nNNnnnNkkkkkkk',
    'NgGGGGgNggGGGgN',
    'nNgggNNnNGGgGN',
    '..nnKnGgNNggn',
    '....KnNGGggN',
    '.....nNNgNn',
  ],
  open: [
    '....NgGGg',
    '..NgGGwwGgn',
    '.NgGwwGGgngN',
    '.NGGGgggNgGN',
    'nGggggNNgGggn',
    'NggNnNGGGGGGgN',
    'NNnNNggNNNNNN',
    '.NnNGg@Ssssss',
    '.NnNGg@sksTkk',
    '.nNNgN@skssks',
    '..nNgN@sssTTs',
    '..@nNN!SSssS',
    '...@@!kmmSs',
  ],
};

export function helm(pen, hero, x, y, wave, tipping = 0) {
  const { stamp } = pen;
  if (hero.helm === 'crest') {
    stamp(x - 9, y - 6, [
      '....122333321',
      '..1233444433321',
      '.12333333333321',
      '12332222222221',
      '1222115667651',
      '121...57775',
      '11....57775',
    ]);
  }
  if (hero.helm === 'cross') stamp(x - 4, y - 4, ['......8', '.....797', '....89z98', '.....797', '......7']);
  if (hero.helm === 'sallet') {
    // Split pennant. Fasten the last two rows to the same point on the helm.
    stamp(x - 14, y - 5 + wave, [
      '.34',
      '..343333',
      '2223333333332',
      '.12222222233332',
      '...1111111222332',
      '...........1122',
    ]);
    stamp(x - 4, y - 2, ['..2232', '...2277', '....676', '....576']);
  }
  stamp(x - 6, y, visors[hero.helm]);
  if (hero.helm === 'visor') {
    // A swept wing on the near hinge reads against both snow and foliage.
    // As the face rolls to the ground the hinge turns away.
    stamp(x - 10 + Math.round(2 * tipping), y - 4, [
      'wG',
      'gwwG',
      '.gwwGG',
      'GNgGwwwG',
      'gGgNgGwwG',
      '.NgGGgNGGg',
      '..ngGGgNgGg',
      '..GNNggggNg',
      '...ggNNNgNN',
      '.....nNGgN',
      '......NGgN',
      '.......nN',
    ]);
  }
}
