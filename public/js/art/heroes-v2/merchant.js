// Ea-nāṣir keeps his stone eyes, tiered beard and pleated robe. Copper and
// verdigris break up the limestone so the merchant reads against the sand.
export function merchant(pen, a, drop) {
  const { stamp, path, line } = pen;
  const { x, y, base, arms, wave, prep, hit, follow, swing } = a;
  const bend = Math.round(arms * 2);
  const sash = Math.round(swing);
  // Once the copper slips free, fold both stone arms against the robe.
  const tuck = a.folding || 0;
  const left = [x - 10 - bend + Math.round(11 * hit - 4 * prep + 8 * tuck), y - 16 - wave - Math.round(6 * prep + hit)];
  const right = [x + 12 + bend - Math.round(8 * tuck), y - 17 + wave];
  const sleeve = [[x + 4, y - 21], [x + 8 - Math.round(4 * tuck), y - 13], right];
  path(sleeve, '1', 6); path(sleeve, '3', 4);
  // The cut of the skirt reveals the leading foot. Pin the upper folds to
  // the waist while the last rows drag a pixel behind the stride.
  const skirt = [
    '...2223332222221',
    '...12344323323221',
    '..122344324323321',
    '..123443234323321',
    '.12234323432333211',
    '.12233323432343221',
    '.12333234323443221',
    '122332343223432211',
    '12332344323443221',
    '12232343223332211',
    '.1122321MEEEEv11',
    '..11211BDCCCDH1',
  ];
  for (let i = 0; i < skirt.length; i++) {
    stamp(-9 - Math.round(sash * i / skirt.length), base - 16 + i, [skirt[i]]);
  }
  stamp(x - 8, y - 26, [
    '...233332222223',
    '..23444444323332',
    '.234433333323332',
    '23332MEEvEEM3331',
    '23433tMyyytE3321',
    '2343322MBbE33321',
    '.232332222223321',
    '.12343322223321',
    '.12334333333221',
    '..1223344433221',
    '..112223333221',
    '.555666666666655',
    '.67888767yYy6786',
    '.5677767YfME7665',
    '..5555557EM7555',
    '.........575',
  ]);
  stamp(x - 8, y - 41, [
    '......2333332',
    '....23444444332',
    '..23444333344332',
    '.233332222222222',
    '.222667888987876',
    '.568887677M86667',
    '.776555557855655',
    '.222233333333332',
    '1222221113321112',
    '2332134443134443',
    '242214zzw413zzw4',
    '23121wzkkz32zkkz',
    '121214zkk4324kk4',
    '.121233443432443',
    '..82112234443221',
    '..76123333233321',
    '...1232111111231',
    '...1122333332211',
    '...1233432333321',
    '....12221222121',
    '....13432342331',
    '....12211211211',
    '.....134323421',
    '.....112212211',
    '......1221221',
    '......112211',
  ]);
  const arm = [[x - 6, y - 22], [x - 10 + Math.round(3 * tuck), y - 19], left];
  path(arm, '1', 7); path(arm, '3', 5); path(arm, '4', 2);
  stamp(x - 12, y - 24, ['..2333432', '.2344332', '2343322', '23322', '2321']);
  stamp(left[0] - 3, left[1] - 4, ['.vMEEEv', '.678876', '5567765']);
  if (!drop) {
    stamp(right[0] - 4, right[1] - 7, [
      '...bBBbb',
      '..B8y8dOb',
      '.ByfydddOb',
      'B8fyOObBOm',
      'B8dOy8dOBm',
      'bB8O77OEm',
      '.bBBbMEm',
      '..mmmmm',
    ]);
    stamp(right[0] - 4, right[1], ['1222234331', '1234343321', '.12333211', '..11111']);
    const [hx, hy] = left;
    const lash = hit > 0 ? [[hx, hy], [hx + 8, hy - 4], [hx + 15, hy - 5 + Math.round(6 * follow)],
      [hx + 24, hy - 1 + Math.round(8 * follow)], [hx + 28, hy + 2 + Math.round(9 * follow)]] :
      [[hx, hy], [hx - 6, hy + 4], [hx - 7, hy + 8], [hx - 4, hy + 10],
        [hx, hy + 8], [hx + 1, hy + 4], [hx - 2, hy + 2], [hx - 4, hy + 5]];
    path(lash, 'm', 3);
    path(lash, 'B');
    if (!hit) {
      line(hx - 6, hy + 4, hx - 7, hy + 7, 't');
      line(hx - 1, hy + 8, hx + 1, hy + 5, 'd');
    }
    line(hx - 3, hy + 1, hx + 3, hy - 2, '7', 2);
  }
  stamp(left[0] - 2, left[1] - 2, ['.111', '13432', '13342', '12332', '.111']);
}
