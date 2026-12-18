// The shaft lies on the shelf above the grip. Once released, the
// projectile itself owns the arrow, so a firing pose has an empty bow.
function arrow({ line, stamp }, [x, y], tx, ty, feather) {
  line(x, y, tx, ty, 'k', 2);
  line(x, y, tx, ty, 'C');
  stamp(x - 3, y - 1, [feather + 'G', '.ggg', 'Ng']);
  stamp(tx - 1, ty - 2, ['.k', '.Ggk', 'NwwGg', '.gnk', '.k']);
}

export function bow(pen, a, [x, y], rear) {
  const { path, stamp, line } = pen;
  const trail = a.id === 'trailblazer';
  const flex = Math.round(a.prep * 2);
  const height = (trail ? 11 : 12) - flex;
  const reach = 3 + flex;
  const top = [x - reach, y - height], bottom = [x - reach, y + height];
  const nock = a.flight < 0 ? rear : [x - reach + (a.flight === 0 ? 1 : 0), y - 2];
  path([top, nock, bottom], 'Z');
  const limb = [top, [top[0], top[1] + 2], [x, y - 7], [x + 2, y - 4],
    [x, y], [x + 2, y + 4], [x, y + 7], [bottom[0], bottom[1] - 2], bottom];
  path(limb, 'k', 3);
  path(limb, trail ? 'b' : 'H', 2);
  path(limb, trail ? 'd' : 'C');
  for (const [u, v] of [top, bottom]) stamp(u - 1, v - 1, trail ? ['Cz', 'dB'] : ['Cz', 'DC']);
  for (const sign of [-1, 1]) stamp(x, y + sign * 6 - 1, trail ? ['y8', '.B'] : ['DC', '.D']);
  line(x, y - 3, x, y + 3, 'b', 2);
  if (a.flight < 0) {
    const [nx, ny] = nock;
    const tx = nx + 22, ty = ny + Math.round((y - 3 - ny) * 22 / (x - nx));
    arrow(pen, nock, tx, ty, trail ? 'c' : 'z');
  }
}

export function crossbow(pen, a, [x, y], [fx, fy]) {
  const { stamp, line, path } = pen;
  const crank = a.id === 'boltguard', light = a.id === 'marksman';
  // A single rigid stock. Project the rail under both gripping hands
  // so the bolt and string stay on it through lift and recoil.
  const at = u => [x + u, y - 3 + Math.round((fy - y) * u / (fx - x))];
  const [tx, ty] = at(crank ? 20 : light ? 19 : 18);
  const loaded = a.flight < 0 || a.hit < .2;
  const nock = at(loaded ? 4 : a.flight === 0 ? 14 : 11);
  const height = crank ? 8 : light ? 6 : 7;
  const top = [tx - 4, ty - height], bottom = [tx - 4, ty + height];
  path([top, [nock[0], nock[1] - 2], bottom], 'Z');
  const limb = [top, [tx - 1, ty - height + 1], [tx + 2, ty - 2],
    [tx + 2, ty + 2], [tx - 1, ty + height - 1], bottom];
  path(limb, 'k', 3);
  path(limb, crank ? 'N' : light ? 'n' : 'H', crank ? 3 : 2);
  path(limb, crank || light ? 'G' : 'C');
  for (const [u, v] of [top, bottom]) stamp(u - 1, v - 1, light ? ['Nr', 'NR'] : ['DC', 'HD']);
  const stock = [[x - 6, y - 4], [x - 3, y - 4], at(0), [tx, ty]];
  path(stock, 'k', 4);
  path(stock, crank ? 'n' : 'b', 3);
  path(stock, crank ? 'g' : 'B');
  stamp(x - 7, y - 6, ['.D', 'DCB', 'DHB', 'HH', 'II']);
  stamp(x - 1, y - 2, ['mmbm', 'm.mb', 'm.bm']);
  line(x + 2, y - 5, tx, ty - 2, 'n');
  if (loaded) {
    const [u, v] = at(tx - x + 5);
    arrow(pen, [nock[0], nock[1] - 2], u, v - 2, light ? 'r' : 'G');
  }
  stamp(tx, ty, ['Nggg', 'nNNn', '.Kn']);
  if (crank) stamp(x + 2, y - 5, ['.Ggg', 'G787N', 'g8G8N', 'N787n', '.nnn']);
  else stamp(x + 2, y - 4, ['.88', '878', '66']);
}

const tops = {
  skull: [
    'n.........N',
    'N...ZZZ...g',
    'gN.ZzzzZG.N',
    '.NZzzzzzzG',
    '.gZGggGggZ',
    '..ZklkZklk',
    '..gkkgZgkk',
    '...gZGkZG',
    '....gZgZg',
    '...677776',
    '....6lX6',
    '.....66',
  ],
  crook: [
    '....gGGGGg',
    '..nGgNNNggN',
    '.nGNn....Ng',
    'nGNn..l..ng',
    'ngN..lXl.nN',
    'ngn..lXl.ng',
    '.nnN..l..n',
    '..ngg...g',
    '...NgNgn',
    '....N7g',
    '....78M6',
    '.....66',
  ],
  bough: [
    '......lL..L',
    '.L...LL..Le',
    '.LlL.eLelee..L',
    '..LleEEBe..eL',
    '...EeEeB.LeLe',
    '...bBBtBbBeE',
    '.B..B.BbBB',
    '.bB..bBbbb',
    '..BBbBBb...L',
    '....bBb..eL',
    '....BBbeeeE',
    '....bBbE',
  ],
  briar: [
    '...t......t',
    '...B...y..B',
    '.t.B..yYy.B.t',
    '..Bt.yYzYy.BB',
    '...B.yYzYy.B',
    '.L.Bb.yYy.B',
    '.eE.Bb.y.Bb',
    '..Ee.BbbBb',
    '....EbBbB.eL',
    '.....BbtbeE',
    '....bBBbbbb',
    '.....bB',
  ],
  flame: [
    '.....c',
    '....cXc',
    '8..cXwcU..8',
    '7..cXXcU..7',
    '78.UccUu.87',
    '.78.Ucu.87',
    '.678.U.876',
    '..6789876',
    '...77c77',
    '....787',
    '....66',
  ],
  sun: [
    '.....9', '...88988', '..87.8.78', '.87..8..78',
    '98..9Y9..89', '78.9YzY9.87', '.87.9Y9.78',
    '..87.8.78', '...89Y98', '....787', '....696', '.....6',
  ],
};

function fire({ line, stamp, dot }, x, y, phase) {
  const shift = Math.round(Math.sin(phase * 2));
  const size = Math.round(Math.cos(phase * 2));
  line(x, y, x + shift, y - 4 - size, 'o', 2);
  dot(x + shift, y - 6 - size, 'Y');
  stamp(x - 2, y - 3, ['o.Y.o', 'oYYyo', 'oYfYo', 'yYzYy', '.oyo']);
}

// Solas carries the Meridian Pendulum. Its bob swings farther out as he
// casts. Reducing the drop at each end of the arc keeps the chain taut.
function pendulum({ stamp, line }, x, y, { phase, hit, prep }) {
  const dx = Math.round(3 * Math.sin(phase * 2) + 6 * hit - 2 * prep);
  const dy = Math.round(Math.sqrt(100 - dx * dx));
  line(x, y, x + dx, y + dy, '7', 2);
  line(x, y, x + dx, y + dy, '9');
  stamp(x - 1, y - 4, ['.88', '8zz8', '8778', '.77']);
  stamp(x + dx - 3, y + dy - 2, [
    '...8', '..797', '.7XUc7', '8XwXUu8', '.7cUu7', '..787', '...7',
  ]);
}

export function staff(pen, a, [x, y]) {
  const { line, stamp, dot } = pen;
  const { hero, wave, hit, walking } = a;
  const { focus } = hero;
  const back = focus === 'sun' || focus === 'flame';
  const iron = focus === 'crook' || focus === 'skull';
  // With the fist at its midpoint, the visible shaft is always one
  // rigid line. The ribbon, leaves and cap use that same axis.
  // As the far boot plants, tip a forward staff upright for a beat.
  // This lifts its ferrule outside the moving toe without bending it.
  const rock = walking ? wave - (back ? 0 : Math.round(2.25 * Math.max(0, -a.swing))) : 0;
  const dx = back ? -5 + rock - Math.round(2 * hit) :
    3 + rock + Math.round((focus === 'crook' ? 1 : 4) * hit);
  const rise = Math.round(Math.sqrt(14 ** 2 - dx ** 2));
  const cx = x + dx, fy = y + rise, fx = x - dx;
  const along = u => [x + Math.round(u * dx / rise), y - u];
  line(fx, fy, cx, y - rise, 'k', 3);
  line(fx, fy, cx, y - rise, iron ? 'N' : 'B', 2);
  line(fx, fy, cx, y - rise, iron ? 'n' : 'b');
  line(fx, fy, ...along(2 - rise), iron ? 'g' : 'D', 2);
  dot(fx, fy, iron ? 'N' : 'H');
  // Wrapped handle and a cap where the haft meets the ornament.
  for (const n of [-3, 3, rise - 2]) {
    const [u, v] = along(n);
    stamp(u - 1, v, [iron ? 'gNN' : 'CDH']);
  }
  const crest = tops[focus];
  const cy = y - rise - crest.length + 2;
  stamp(cx - Math.floor(Math.max(...crest.map(row => row.length)) / 2), cy, crest);
  if (iron) {
    // The hanging jewel swings independently from its silver shackle.
    const [u, v] = along(9);
    line(u, v, u + 3, v + 1, 'g');
    line(u + 3, v + 1, u + 3 + wave, v + 4, 'N');
    stamp(u + 2 + wave, v + 4, ['.g', 'glg', '.N']);
  }
  if (focus === 'crook') stamp(cx + 1, cy - 2, [
    '..NgNgN', '.NgnNnnN', '.nnKnNnnN', 'nKnKklkngg', 'nKKnKKnNGg', 'KnnKKnKn..N', 'KKKnKnK', '.KKnK',
  ]);
  if (focus === 'briar') {
    const [tx, ty] = along(9), [bx, by] = along(-6);
    stamp(tx - 2, ty - 1, ['.L..e', '..Eee', '.eE', 'e..E', '...e']);
    stamp(bx - 2, by - 2, ['...eL', '.eeE', 'eE', '..Ee', '....e']);
  }
}

export function magic(pen, a, [x, y]) {
  const { hero, wave, phase, hit } = a;
  if (hero.focus === 'sun') {
    pendulum(pen, x + 1, y, a);
  } else if (hero.focus === 'flame') {
    fire(pen, x + 1, y - 3 + wave, phase + 1);
  } else if (hit > 0) {
    pen.stamp(x - 2, y - 7 + wave, hero.focus === 'briar' ?
      ['..y', '.yYy', 'yYzYy', '.yYy', '..y'] : ['..l', '.lXl', 'lXXXl', '.lXl', '..l']);
  }
}
