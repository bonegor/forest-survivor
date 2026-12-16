// The light rolls over the crown, then breaks at the brow. The darkest
// line is always the eye slit. Each helm sits on the same neck pivot.
const visors = {
  visor: [
    '.....NGGGgN',
    '...NgGwwwGGgN',
    '..NgGwwGGgNGgN',
    '.nNGGGgggNnNGg',
    '.nNgggNNnnNngNn',
    '.nNnNGGGGwwGGGgN',
    '.NggNNgGGGGggNn',
    '.nGNgnkkkkkkkkK',
    '.nNnnKkkKKkkNGGg',
    '.KnNNngNGGGGwwGg',
    '..nNNnNgKNKNggN',
    '..KnNnNgKnKNgNn',
    '...nNnnNGGGgNn',
    '....KnNnnNGNn',
    '......KnnnK',
  ],
  barrel: [
    '.....gGGGGggN',
    '...gGwwwwGGGgg',
    '..nGgggggNgNNgN',
    '..nggNNgNNNNNNn',
    '..NggNNNNnnnNnn',
    '.nNnKKKKKkkkkkk',
    'NgGGGwwGGGGGGGgN',
    'nNNgggggNNNNNNNn',
    '..KnNkkkkkkgkkk',
    '..NgnKKKnnNGNNn',
    '..nNggggNgGGggN',
    '..nNNnKnNnNGKNn',
    '...ngnKnNnNgKnn',
    '...nNNNNgggNNn',
    '....KKnnnnnnK',
  ],
  cross: [
    '....DCTTzzTTC',
    '...CTzzzzzTCDH',
    '...DGwGGGDzTNGH',
    '...DGGggNDTTNgH',
    '...DggNnNDTCNgH',
    '..HDTzzzzTzTTTC',
    '..D897779zY87786',
    '..HggKkk7Y8kkkD',
    '..HgNNnK8Y8KngH',
    '..HGGGNn8Y8nNgH',
    '..DggNgN8Y8gnNH',
    '..DgNKgN8y7gKNH',
    '..HNNKNN8y7NKnn',
    '...HnNnn787nnH',
    '....HDCDC87CD',
    '......HHHHH',
  ],
  crest: [
    '....NgGGGgN',
    '...NGwwGGGgN',
    '..NGwGGggNNgN',
    '..gGGggNnNnNNn',
    '.NgggNNnKn7787',
    '.n6789Y9Y9Y9Y876',
    '.n7898766787666',
    '..gD7DgNNkkkkkk',
    '..NG67Gggkkzzkk',
    '..nN67NGGgkmSss',
    '...H67nNGggkSTs',
    '...H67nNGGGNBS',
    '....56KngGGgkS',
    '.....5KnNNNnk',
    '.......KKnnK',
  ],
  sallet: [
    '......NgGGGGg',
    '....nGGwwwwGGg',
    '...NgGwwGGGGNgN',
    '..NgGwwwGgNnNgN',
    '..gGGGggnNNgGGgn',
    '.NgggNNNGGwwGGGg',
    '.NNNNNnNggggggn',
    'nggggGNkkkkkkkk',
    'gGGGGGNnngGGGGGGg',
    'NGgggNNnNGwwwGGg',
    'ngNNnnKnNgggGNgn',
    '.nKKKKnNNnNnNgN',
    '....KunNgggNNn',
    '.....unNNNnnn',
    '......uuKKu',
  ],
  open: [
    '......6787',
    '....NgG788GGg',
    '...NgGww87wGGg',
    '..ngGwwG87GGNgN',
    '..gGGGgg87ggNNN',
    '.NgNgNNg87NNnNn',
    'ngGGGGGT99TGwGGN',
    'NgggNNg8777ggNNn',
    'ngNNgNn!BBSBBB',
    '.nNGNg@$sTTsTTs',
    '.nggNn@!kkTsskk',
    '..NgNn@SzkTTszk',
    '..@NNn@StsTTsSs',
    '..!ggn!BsssBss',
    '...@Nn!mBsssS',
    '....!!EeeEbb',
  ],
};

export function helm(pen, hero, x, y, wave, tipping = 0) {
  const { stamp } = pen;
  if (hero.helm === 'crest') {
    stamp(x - 11, y - 7, [
      '......2223333332',
      '....22333FFFFy332',
      '..22333FFyyF333322',
      '.23333333232222111',
      '23332322212111m',
      '232222111m7788',
      '22211m...b7887',
      '1211.....b7776',
      '111......b6766',
      '11',
      '1',
    ]);
  }
  if (hero.helm === 'cross') stamp(x - 4, y - 4, ['......8', '.....797', '....89z98', '.....797', '......7']);
  if (hero.helm === 'sallet') {
    // Split pennant. The knot stays riveted to the crown as it ripples.
    stamp(x - 16, y - 6 + wave, [
      '...3',
      '..3443332',
      '23333333333',
      '.222223333333',
      '..1122222233332',
      '.122211111222332',
      '111........11223',
    ]);
    stamp(x - 4, y - 3, ['.22333', '..2778', '...787', '...676', '...566']);
  }
  if (hero.helm === 'open') stamp(x - 6, y - 3 + wave, ['22...222', '.333322', '..3422', '...2332', '....222']);
  stamp(x - 7, y, visors[hero.helm]);
  if (hero.helm === 'visor') {
    // Three lames meet at the round cheek pivot. Keep a strong dark
    // break between this wing and the steel of the brow.
    stamp(x - 12 + Math.round(2 * tipping), y - 4, [
      'G',
      'wGg',
      'gwwGGN',
      '.gGGwwGGn',
      '.nNgGGGwwg',
      'GGnnNNgGGGN',
      '.wGGggnNGgN',
      '.nGGGGGGNNn',
      '..nnNNggNnK',
      '..GGggnNgGN',
      '...nggNgwGn',
      '.....nNNgNK',
      '.......nnK',
    ]);
  }
}
