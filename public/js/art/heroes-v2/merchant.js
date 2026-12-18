import { merchantHead } from './faces.js';

// Copper catches the light along a struck rim. A patinated recess
// separates it from the limestone fingertips underneath.
function copper({ stamp }, [x, y]) {
  stamp(x - 4, y - 8, [
    '...bBBb',
    '..Btyydb',
    '.BtydodOb',
    'BtYdMEEOBm',
    'BdyoEBOOBm',
    'BOoddoOBbm',
    '.BbOBBBmE',
    '..bbmMEm',
  ]);
  stamp(x - 4, y - 1, ['13...3..3', '1233344331', '.12333321', '..11111']);
}

// The loop opens behind his cuff. At contact the tip travels 28
// pixels from the wrist before curling back into the open coil.
function lash({ path, line, dot }, a, [x, y]) {
  const { hit, prep, flight, wave } = a;
  const loop = prep && flight === -1 ? [
    [-3, 1], [-9, 0], [-13, 1], [-16, 5], [-15, 8], [-11, 10], [-7, 9], [-5, 6],
  ] : hit === 0 ? [
    [-3, 1], [-8 - 3 * prep, 3], [-11 - 4 * prep, 7 + wave],
    [-8 - 3 * prep, 10 + wave], [-3 - 2 * prep, 9], [-1, 5], [-3, 2], [-7, 6],
  ] : flight === 0 ? [
    [4, -1], [10, -2], [15, -2], [25, 1], [28, 4], [27, 6],
  ] : hit > .5 ? [
    [4, -1], [9, -1], [16, 2], [22, 7], [24, 10], [21, 10], [18, 8],
  ] : [
    [4, -1], [4, 3], [0, 7], [-6, 8], [-11, 6], [-12, 3], [-8, 2], [-6, 4],
  ];
  const cord = loop.map(([u, v]) => [x + Math.round(u), y + v]);
  path(cord, 'k', 3);
  path(cord, 'b', 2);
  path(cord, 'B');
  line(...cord[1], ...cord[2], 't');
  dot(...cord.at(-1), 'd');
  // Wrapped handle and copper end caps.
  line(x - 3, y + 1, x + 4, y - 1, 'm', 3);
  line(x - 3, y + 1, x + 4, y - 1, 'B');
  dot(x - 3, y + 1, '7');
  dot(x + 4, y - 1, '8');
}

// Ea-nāṣir keeps his stone eyes, tiered beard and pleated robe. Copper and
// verdigris break up the limestone so the merchant reads against the sand.
export function merchant(pen, a, drop) {
  const { stamp, path, line, dot } = pen;
  const { x, y, base, arms, wave, prep, hit, follow, swing } = a;
  const bend = Math.round(arms * 2);
  const sash = Math.round(swing);
  // Once the copper slips free, fold both stone arms against the robe.
  const tuck = a.folding || 0;
  const display = Math.max(.6 * prep, hit, follow * .7);
  const left = [x - 11 - bend + Math.round(13 * hit - 5 * prep + 8 * tuck), y - 16 - wave - Math.round(5 * prep - follow)];
  const right = [x + 14 + Math.round(arms + display - 9 * tuck), y - 17 + wave - Math.round(8 * display)];
  const sleeve = [[x + 4, y - 20], [x + 9 - Math.round(4 * tuck), y - 13 - Math.round(5 * display)], right];
  path(sleeve, 'k', 6);
  path(sleeve, '1', 5);
  path(sleeve, '3', 3);
  const [rx, ry] = right;
  stamp(rx - 5, ry + 1, ['.vMEE', '.E787', '.5776', '..55']);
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
  merchantHead(pen, x, y);
  const [hx, hy] = left;
  const ex = x - 7 + Math.round(4 * hit - 3 * prep + 3 * tuck);
  const ey = y - 11 - Math.round(5 * prep + 3 * hit);
  line(x - 6, y - 20, ex, ey, '0', 6);
  line(x - 6, y - 20, ex, ey, '2', 4);
  stamp(x - 12, y - 23, ['..1233332', '.2344332', '2343322', '2333221', '132211', '1121']);
  line(ex, ey, hx, hy, '0', 6);
  line(ex, ey, hx, hy, '2', 5);
  line(ex, ey - 1, hx, hy - 1, '3', 3);
  line(ex, ey - 1, hx, hy - 1, '4');
  // A turquoise and copper cuff, perpendicular to his forearm.
  const length = Math.max(4, Math.hypot(ex - hx, ey - hy));
  const ux = (ex - hx) / length, uy = (ey - hy) / length;
  const at = (u, v) => [hx + u * ux - v * uy, hy + u * uy + v * ux];
  line(...at(4, -2), ...at(4, 2), 'E', 2);
  line(...at(3, -2), ...at(3, 2), '7');
  dot(...at(3, 0), '9');
  if (!drop) {
    copper(pen, right);
    lash(pen, a, left);
  }
  stamp(hx - 2, hy - 2, ['.010', '13431', '12342', '12331', '.111']);
}
