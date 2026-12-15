// Ea-nāṣir keeps his stone eyes, tiered beard and pleated robe. Copper and
// verdigris break up the limestone so the merchant reads against the sand.
export function merchant(pen, a, drop) {
  const { stamp, path, line } = pen;
  const { x, y, base, arms, wave, prep, hit, follow, swing } = a;
  const bend = Math.round(arms * 2);
  const sash = Math.round(swing);
  const left = [x - 8 - bend - Math.round(4 * prep) + Math.round(11 * hit), y - 16 - wave - Math.round(6 * prep + hit)];
  const right = [x + 9 + bend, y - 18 + wave];
  const sleeve = [[x + 4, y - 21], [x + 8, y - 14], right];
  path(sleeve, '1', 6); path(sleeve, '3', 4);
  stamp(-8 - sash, base - 16, [
    '..2223333333332',
    '..3344444433332',
    '.234434434434332',
    '.234434434434332',
    '.234434434434332',
    '.234434434434332',
    '12344344344343321',
    '12344344344343321',
    '12344344344343321',
    '12344344344343321',
    '12233233233233211',
    '.112212212212211',
  ]);
  stamp(x - 7, y - 27, [
    '...333333333',
    '.2344444444332',
    '234443444333332',
    '234433343343332',
    '234332343343332',
    '.2333234334332',
    '.1233223333332',
    '..123322333332',
    '..123332233332',
    '..123333223332',
    '..112222222221',
    '.66777787877661',
    '.77877798987776',
    '.56666678766665',
  ]);
  stamp(x - 6, y - 40, [
    '....2333332',
    '..23444444332',
    '.2344433433432',
    '.2222222222222',
    '.6787889878776',
    '.5666678766665',
    '.2333333333332',
    '12322222332222',
    '2324zz43234zz4',
    '242zkz4323zkz4',
    '23244433233443',
    '.2322334433222',
    '.2333334433332',
    '..322222222222',
    '..23334443332',
    '..12222222221',
    '..12333333332',
    '...222222222',
    '...233433332',
    '...122222221',
    '....2333332',
    '....1222221',
  ]);
  const arm = [[x - 6, y - 22], [x - 10, y - 19], left];
  path(arm, '1', 6); path(arm, '3', 4); path(arm, '4', 2);
  if (!drop) {
    stamp(right[0] - 4, right[1] - 5, [
      '..bbbbb',
      '.btyyyBb',
      'byYFFyydm',
      'btFBddydm',
      'byydBodBm',
      '.BdBbeEm',
      '..bbbmm',
    ]);
    stamp(right[0] - 3, right[1], ['13434', '1233332', '.112221']);
    const [hx, hy] = left;
    const lash = hit > 0 ? [[hx, hy], [hx + 8, hy - 4], [hx + 15, hy - 5 + Math.round(6 * follow)],
      [hx + 24, hy - 1 + Math.round(8 * follow)], [hx + 28, hy + 2 + Math.round(9 * follow)]] :
      [[hx, hy], [hx - 6, hy + 4], [hx - 7, hy + 8], [hx - 4, hy + 10],
        [hx, hy + 8], [hx + 1, hy + 4], [hx - 2, hy + 2], [hx - 4, hy + 5]];
    path(lash, 'm', 3);
    path(lash, 'B');
    line(hx - 3, hy + 1, hx + 3, hy - 2, '7', 2);
  }
  stamp(left[0] - 2, left[1] - 2, ['.111', '13432', '13342', '12332', '.111']);
}
