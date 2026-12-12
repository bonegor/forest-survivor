// The gardens around the square. A stamp can overhang the edge of a cluster.
function garden(w, h, draw, extras = {}) {
  const rows = Array.from({ length: h }, () => Array(w).fill('.'));
  function ink(x, y, line) {
    if (!rows[y]) return;
    for (let i = 0; i < line.length; i++) {
      if (x + i >= 0 && x + i < w && line[i] !== '.') rows[y][x + i] = line[i];
    }
  }
  function stamp(x, y, lines) { lines.forEach((s, j) => ink(x, y + j, s)); }
  draw(ink, stamp);
  return { frames: [rows.map(r => r.join(''))], ...extras };
}

// Old pear tree in autumn. Branches show through between overlapping fans of leaves.
export const v_amberTree = garden(48, 54, (ink, stamp) => {
  stamp(11, 30, [
    'bBm.....bBm..bBm.......bm', '.bBbm...bBbmbBbmm....bBm', '..bBbbm..bBbBBbm...bBbm',
    '...mbBbbmBBBBbm..bBbbm', '.....mbBBbbBbbmbBbbm', '.......mbtBbbmBbbmm',
    '........mbtBbBbmm', '.........btBbBbm', '.........btBbbmm', '.........bBBbbmm',
    '.........bBBmbmm', '.........bBBmbbm', '.........bBBmbbm', '.........bBbmBbm',
    '.........BbbmBbm', '........bBBmbBbm', '........bBBmbBbmm', '........bBbbbBbbm',
    '.......bBBbbbBbbmm', '.......bBbbbbBBbbmm', '......bBBbbmmbBBbbmmm', '....bBBbbbmmmmbBBbbbmmm',
    '..bbbbbmmm...mmbbbm.mmmm', '.mmmmmm........mmmm',
  ]);
  const cloud = [
    '....121..21', '..12232222110', '.1223233221120', '.2232221222110',
    '122221211111100', '122121111101010', '01111011100000', '.011001000.000', '..00..00',
  ];
  for (const [x, y, ramp] of [
    [6, 22, 'mbRO'], [23, 24, 'mbRO'], [13, 27, 'mbRO'], [29, 21, 'mbRO'], [0, 20, 'bROd'],
    [5, 10, 'bROd'], [28, 8, 'bROd'], [16, 5, 'bROd'], [32, 16, 'bROd'], [11, 18, 'bROd'],
    [21, 19, 'bROd'], [2, 15, 'ROdo'], [23, 4, 'ROdo'], [13, 0, 'OdoF'], [9, 7, 'OdoF'],
    [18, 12, 'ROdo'], [28, 13, 'ROdF'], [7, 23, 'bROd'], [18, 24, 'bROd'], [0, 26, 'bROd'],
    [28, 27, 'mbRO'], [15, 30, 'mbRO'],
  ]) stamp(x, y, cloud.map(s => s.replace(/\d/g, i => ramp[i])));
  for (const [x, y] of [[5, 16], [11, 10], [19, 2], [21, 15], [25, 7], [32, 14], [12, 24], [7, 28]]) {
    ink(x, y, 'y..y'); ink(x - 1, y + 1, 'FF');
  }
  ink(0, 15, 'O'); ink(3, 10, 'dO'); ink(46, 22, 'dO'); ink(30, 37, 'OO'); ink(10, 36, 'O');
  ink(14, 50, 'e.E'); ink(12, 51, 'EeEeE'); ink(9, 52, 'vEEvv'); ink(32, 51, 'e.e'); ink(32, 52, 'vEEv');
}, { palette: { R: '#a6392a', O: '#d34a23', d: '#ea691f', o: '#fa922a', F: '#ffac3a', y: '#ffda65' }, burst: false });

export const v_hedge = garden(28, 16, (ink, stamp) => {
  for (const [x, y] of [[0, 6], [6, 2], [14, 5], [18, 3], [3, 7], [15, 8]]) {
    stamp(x, y, ['..ee.Le', '.eLeeeEe', 'eEeEeeEleE', 'eEEEeEeeEE', 'EEEeEEEvvE', 'vEEvEEvEvv', '.vvEvvvvv', '..vvvvvv']);
  }
  for (const [x, y, petal, heart] of [[3, 8, 'P', 'i'], [9, 1, 'i', 'Y'], [15, 6, 'P', 'i'], [21, 4, 'i', 'f'], [23, 9, 'P', 'i']]) {
    stamp(x, y, ['.' + petal, petal + heart + petal, '.' + petal]);
  }
  ink(9, 10, 'Y'); ink(17, 4, 'Y'); ink(24, 2, 'f');
}, { palette: { v: '#113039', E: '#165650', e: '#298462', L: '#80bb55' }, burst: false });

export const v_lamp = garden(11, 29, (ink, stamp) => {
  stamp(0, 0, [
    '.tB', '.Bb..ttt', 'tBtBtBBBBBb', 'bBbbbbbbbbb', '.Bb.bb.k', '.Bb.b..k',
    '.Bbb..NAN', '.Bb..nAtAn', '.Bb.kBtttBk', '.Bb.boyyyob', '.Bb.byYYYyb', '.Bb.byYwYyb',
    '.Bb.byYYYyb', '.Bb.boyyyob', '.Bb.kBtttBk', '.Bb...AbA', '.Bb....t', '.Bb....O',
    'Nttn', 'nbbn', '.Bb', '.Bb', '.bb', '.bb', 'nNNn', 'nAng', 'nANn', 'nNnnK', 'KKKKK',
  ]);
}, { emissive: 'yYw' });

export const v_bench = garden(22, 12, (ink, stamp) => {
  for (const x of [2, 17]) stamp(x, 0, ['.g', 'nNn', '.nK', '.nK', '.nK', '.nK', '.nK', '.nK', '.nK', '.nK', 'n.K', 'n.K']);
  ink(1, 1, 'ttBtttttttttttBttttt'); ink(1, 2, 'BBnBBBBbbBBBBBBBBnBb'); ink(1, 3, 'b'.repeat(20));
  ink(1, 5, 't'.repeat(20)); ink(0, 6, 'bBBBtBBBBBBBBBBtBBBBBb'); ink(0, 7, 't'.repeat(22)); ink(0, 8, 'b'.repeat(22));
  for (const x of [0, 19]) stamp(x, 4, ['.Nn', 'gnK', 'nK', 'nK', 'KK']);
});

export const v_cask = garden(17, 16, (ink, stamp) => {
  stamp(0, 0, [
    '...BtttttttttB', '.BtBBBBBBBBbBBtB', '.tBBBBBBBBBBBBBt', '.BbBtttttttttBbB',
    'nNNNNgggggNNNNNnn', 'KnnnnNNNNnnnnnnKK', 'bBtBbtBBbBbbBbbmm', 'bBtBbBBBbBbbBbbmm',
    'bBtBbBBBbBbbBbbmm', 'bBBBbBtBbBbbBbbmm', 'bBtBbBBBbBbbBbbmm', 'nNNNNgggggNNNNNnn',
    'KnnnnNNNNnnnnnnKK', '.bBBbBBBbBbbBbbm', '.mbBbBBBbBbbBbbm', '...mbbbbbbbmmm',
  ]);
});

// Barrow of apples, little gold pears and squash, with a pair of iron-bound wheels.
export const v_cart = garden(42, 26, (ink, stamp) => {
  for (const x of [1, 26]) stamp(x, 13, [
    '....NNNNN', '..nNBBBBBNn', '.nBbmmbmmbBn', '.NbB..b..BbN', 'NBm.B.b.B.mBN',
    'NBm..BbB..mBN', 'NBbbbNggbbbBN', 'NBm..BbB..mBN', 'NBm.B.b.B.mBN', '.nbB..b..Bbn',
    '.nbbmmbmmbbn', '..nnbbbbbnn', '....KKKKK',
  ]);
  ink(3, 3, 't'.repeat(33)); ink(3, 4, 'b'.repeat(33));
  for (const [x, y, color, bright] of [[3, 3, 'R', 'r'], [11, 1, 'R', 'r'], [18, 3, 'o', 'y'], [26, 1, 'e', 'L'], [31, 4, 'e', 'L'],
    [5, 6, 'R', 'r'], [13, 6, 'o', 'y'], [21, 6, 'o', 'y'], [28, 7, 'e', 'L']]) {
    stamp(x, y - 1, ['...eL', '...E', '.ABBBBA', 'ABYBBBAA', 'ABBBABAA', '.ABBAAA', '..AAAA'].map(s => s.replaceAll('A', color).replaceAll('B', bright)));
  }
  for (let i = 0; i < 3; i++) {
    ink(2, 10 + i * 3, 't'.repeat(35)); ink(2, 11 + i * 3, 'B'.repeat(35)); ink(2, 12 + i * 3, 'b'.repeat(35));
  }
  for (const x of [3, 18, 34]) stamp(x, 9, ['Nn', 'gn', 'nK', 'nK', 'nK', 'nK', 'nK', 'gn', 'nK', 'nK']);
  ink(36, 16, 'BBBBBt'); ink(36, 17, 'bbbbbb');
  for (const x of [6, 31]) stamp(x, 17, ['.nnn', 'nBtBn', 'nBBBk', '.kkk']);
});
