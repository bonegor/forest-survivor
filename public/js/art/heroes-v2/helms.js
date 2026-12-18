// Neutral steel has one light source. Break the white edge at the visor
// so the eye slit stays clear in the shadow of a plume or raised sword.
const visors = {
  visor: { x: -9, y: -38, rows: [
    '......nNgGGggN',
    '....nNgGwwwwGGg',
    '...nNgGwwwGGggNn',
    '..nNGGwwGGggNNgnn',
    '.ngGGGGgggNNnnNNn',
    '.NgGGggnNgGGGGGgNn',
    '.nggNNnGGGwwwGGGGgn',
    '.nNNgnnNGGGGGgggGNn',
    '..nNgNKknngggggNNn',
    '..nNNgNKkkkkkkkkKn',
    '..nnNgNnKkkkkkKnggg',
    '...nNNnNggNggGGwGgn',
    '...KnnnNgGNGGgGGNn',
    '....KnnngKNKNgGGNn',
    '.....KnNnKnKnNGNn',
    '......KnnNNNNNNn',
    '.......KnnnnnnK',
    '.........KKKK',
  ] },
  barrel: { x: -9, y: -38, rows: [
    '......gGGGGgN',
    '....NgGwwwwGGgN',
    '...NGGwwGGGgggNn',
    '..ngGGggggNNnNNNn',
    '..NGggNNNNNNNNnnn',
    '.nNgnnnnnnnnnnnKKn',
    '.nnnKbbbbbbbbbbmbb',
    'ngNNNGgGGGwwwGGGGGN',
    'NgGGggNNNgggggggNnn',
    '..nNnkkkKKkkkkgkkk',
    '..NgnKKkkkkkkkNkkK',
    '..nNnNgGGgggnggggN',
    '..nNtgNNNNNNngNgNn',
    '...NngnknknknGnkn',
    '...NgNnknknknGnkn',
    '....nNNnnnnnnNNn',
    '.....nKnnnnnnnK',
    '......KKnnnnKK',
  ] },
  cross: { x: -9, y: -38, rows: [
    '....DCzzzzzzTTC',
    '...CTzzzzzTTTCDH',
    '..DwwGGGGGDzTGgDH',
    '..DGGGGggNDTTNgDH',
    '..DGGgggNNDTCNgDH',
    '..DgggNNNNDTCDgDH',
    '.HDTzzzzzzTzTTTCDH',
    '.HD8977778zY98776H',
    '.HDnkKKkkk8Y8kkkDH',
    '.HDNNnkkkk8Y8kkkDH',
    '.HDgggNNnN8Y8NgNDH',
    '.HDggNgNgN8Y8gnNDH',
    '.HDgNknknN8y7gkNDH',
    '.HDNNknknN8y7gknDH',
    '..HnNnnnnn787nnDH',
    '...HDCCTCTT87CDH',
    '....HHDDDDC76DH',
    '......HHHHHHH',
  ] },
  crest: { x: -9, y: -38, rows: [
    '......NggGGgN',
    '.....NGwwGGGgN',
    '...nGGwwGGGggNn',
    '..nGGwGGggNNgNNn',
    '..NGGggNNnnNNNNn',
    '.NgNNnnnnnN7887Nn',
    '.n677789Y999Y98876',
    '.n7899877678876666',
    '.gD7DgNnknnn87knK',
    '.gN67GNkmmmB87bmbb',
    '.nN67NgmkkkS87kkSb',
    '..H67nNzzkkB87zkSb',
    '..H67nNgzzkS76zkSb',
    '...56KnGGgSS66SSBm',
    '....5KNgGgNbbbBSm',
    '......KnNNnBSSBm',
    '.......KKnnKmmK',
  ] },
  sallet: { x: -12, y: -38, rows: [
    '.........nNgGGGGg',
    '.......nNGGwwwwGGg',
    '......NgGGwwGGGGNgN',
    '.....NgGGwwwGgNnNgNn',
    '.....gGGGGggnNNgGGgn',
    '....NggggNNNGGwwGGGgN',
    '....NNNNNNnNggggggggN',
    '...ngggggG7nkkkKKKKKn',
    '...NgGGGGG8nkkkkkkkkK',
    '...NgGggNNnnnKNNggGGgg',
    '..ngggNnnnKnnNGGwwwGgN',
    '..nNNnnKKKnNNggGGGGgn',
    '...nKKKKunNnnNgggGGNn',
    '........unNNnnNnggNn',
    '.........nNNnnNNNnn',
    '..........KnNgnnnK',
    '...........KnnnnK',
    '............KuuK',
  ] },
  open: { x: -9, y: -39, rows: [
    '.......nDCDg',
    '.....NgGDTCGggN',
    '....NgGwDTCwGGgN',
    '...ngGwwDTCGGNgN',
    '..nGGGggDTCggNNNn',
    '..NgNgNNDTCNNnNnn',
    '.nGGGGGGT99TGwGGgNn',
    'ngGGGggDD878gGGGggN',
    'NggNNgN6BBSBBBnnnb',
    'ngNNNN!!BSSsssSSSb',
    '.nGNgn!BmmssTTssbm',
    '.nGgNn!mkkkSSBkkSm',
    '.NGgNn!zzkkTTszkSm',
    '.nNgNn!szEkTTszESm',
    '..ngNn!BBSsTSsssBm',
    '..@gNn!mSSsbbbSSm',
    '...nNn!0mBSSssBm',
    '....!@!..mmmmmm',
    '.....!..1111',
  ] },
};

export function helm({ stamp }, { hero, x, y, wave, tipping = 0, walking, knee, idle, blink }) {
  const type = hero.helm;
  const plate = visors[type];
  stamp(x + plate.x, y + plate.y, plate.rows);
  if (type === 'visor') {
    // The hinges of the three steel feathers fold together on landing.
    stamp(x - 14 + Math.round(2 * tipping), y - 42, [
      'G',
      'wGg',
      'gwwGGN',
      '.GGwwwGGN',
      '.nNgGGwwGGn',
      'GGnnNNgGGGGn',
      '.wGGggNNnNgN',
      '.gGGGGGGNNnK',
      '..nnNNggNnKK',
      '..GGggnNgGNK',
      '...nNGNgwGnK',
      '.....nnNgNK',
      '........nK',
    ]);
  } else if (type === 'cross') {
    stamp(x - 1, y - 42, ['..8', '.797', '89z98', '.797', '..7']);
  } else if (type === 'crest') {
    stamp(x - 12, y - 45, [
      '......223333333332',
      '....22333FFFFy33332',
      '..22333FFyyFF3333322',
      '.2333333323222211111',
      '23332322212111mm',
      '232222111mm7887',
      '22211m....b7897',
      '1211......b6786',
      '111.......b6766',
      '11',
      '1',
    ]);
    // A solid nose guard divides the two lids.
    if (blink) stamp(x - 2, y - 28, ['bSSsS..ss', 'SmmmB..mm', '.BsSS..sS']);
  } else if (type === 'sallet') {
    // Pin the knot to the crown even as the split pennant ripples.
    stamp(x - 17, y - 44 + wave, [
      '...344',
      '..3444333332',
      '23333333333332',
      '.22222333333332',
      '..11222222333332',
      '.1222111112223322',
      '111........112223',
      '..............112',
    ]);
    stamp(x - 4, y - 41, ['.22333', '..2778', '...787', '...676', '...566']);
  } else if (type === 'open') {
    stamp(x - 11, y - 44 + wave, [
      '34',
      '2L43.....3',
      '.2433...23',
      '..23433233',
      '..12233332',
      '...1122333',
      '.....122233',
      '.......12221',
      '.........111',
    ]);
    if (blink) stamp(x - 2, y - 28, ['SsssSTssS', 'SmmmTTsmm', 'BSssTTsss']);
  }
  if (!walking && !knee && idle >= 6 && idle <= 9 && type !== 'crest') {
    const u = idle - 6;
    stamp(x - 3 + 2 * u, y - 35 - Math.min(1, u), ['wG']);
  }
}
