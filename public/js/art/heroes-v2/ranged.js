export function bow({ line, path, stamp }, a, hand, string) {
  const { hit, prep, wave, flight } = a;
  const [x, y] = hand, trail = a.id === 'trailblazer';
  const tip = wave - Math.round(hit * 2);
  // A pair of recurved tips, with the string dark against the face.
  const wood = [
    [x - 4 + tip, y - 12], [x - 5 + tip, y - 10], [x + 1, y - 7],
    [x + 2, y - 4], [x, y], [x + 2, y + 4], [x + 1, y + 7],
    [x - 5 - tip, y + 10], [x - 4 - tip, y + 12],
  ];
  const nock = prep ? string : [x - 6, y];
  path([wood[0], nock, wood.at(-1)], 'g');
  path(wood, 'k', 4);
  path(wood, trail ? 'B' : 'D', 3);
  path(wood, trail ? 'b' : 'H');
  line(x + 1, y - 3, x + 1, y + 3, '8');
  stamp(wood[2][0] - 1, y - 9, ['8', '89', '.8']);
  stamp(wood[6][0] - 1, y + 6, ['.8', '89', '8']);
  stamp(wood[0][0] - 1, y - 12, ['88', '76']);
  stamp(wood.at(-1)[0] - 1, y + 11, ['87', '76']);
  if (flight <= 0) {
    // At rest the arrow is in the rear hand, below the bow grip. Its
    // tail comes level with the front wrist as the draw begins.
    const end = x + (flight === 0 ? 13 : 5);
    const start = flight === 0 ? x + 2 : string[0];
    const row = flight === 0 ? y : string[1];
    const endY = flight === 0 ? y : y + 1;
    line(start, row, end, endY, 'k', 2);
    line(start, row, end, endY, 'C');
    if (flight !== 0) stamp(start - 4, row - 1, ['Gg', '.ggg', 'Ng']);
    stamp(end, endY - 1, ['G', 'wGG', 'g']);
  }
}

export function crossbow({ stamp, line, path }, a, rear, front) {
  const [x, y] = rear, [fx, fy] = front;
  const crank = a.id === 'boltguard', light = a.id === 'marksman';
  const tx = fx + (crank ? 10 : 9), ty = fy - 3;
  const beam = [[x - 6, y - 1], [x, y - 2], [fx, fy - 2], [tx, ty]];
  path(beam, 'k', 5);
  path(beam, crank ? 'N' : 'B', 3);
  path(beam, crank ? 'n' : 'b');
  stamp(x - 7, y - 3, ['.78', '7787', '66', '56']);
  const pull = Math.round(a.prep * 4 - a.hit * 2);
  const height = crank ? 7 : 6;
  const top = [tx - 5, ty - height], bottom = [tx - 5, ty + height];
  path([top, [fx - pull - 2, fy - 3], bottom], 'Z');
  const limb = [top, [tx - 2, ty - height + 1], [tx + 1, ty - 2],
    [tx + 1, ty + 2], [tx - 2, ty + height - 1], bottom];
  path(limb, 'k', 4);
  path(limb, crank ? 'n' : 'H', 3);
  path(limb, light ? 'g' : crank ? 'N' : 'D', 2);
  path(limb, crank || light ? 'G' : 'C');
  for (const [u, v] of [top, bottom]) stamp(u - 1, v - 1, ['87', '86']);
  line(x, y - 3, tx + 1, ty - 1, 'g');
  if (a.flight <= 0) {
    const tip = tx + 3 + Math.round(6 * a.hit);
    const start = fx - pull - 2 + Math.round(a.hit * 7);
    line(start, ty - 1, tip, ty - 1, 'z');
    stamp(tip, ty - 2, ['G', 'wwg', 'N']);
  }
  stamp(tx - 1, ty, ['Nggg', 'nNNn', '.Kn']);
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

export function staff(pen, a, hand) {
  const { line, stamp } = pen;
  const { hero, phase, walking, wave, hit, prep, follow } = a;
  const { focus } = hero;
  const [x, y] = hand;
  const front = focus !== 'sun' && focus !== 'flame';
  // The prow of the raven crook extends beyond the hand on release.
  const reach = focus === 'crook' ? 2 : 5;
  const dx = front ? 3 + wave + Math.round(reach * hit - 2 * prep + 2 * follow)
    : -4 + wave - Math.round(2 * hit - prep);
  const lift = (walking ? Math.round(1.5 * (1 - Math.cos(phase))) : 0) + Math.round(3 * hit + prep);
  const foot = [x - dx, -2 - lift];
  const top = [x + dx, y - 13 + Math.round(.05 * dx * dx)];
  pathWithGrain(pen, [foot, hand, top], focus === 'crook' || focus === 'skull');
  line(foot[0], foot[1] - 2, ...foot, '7', 2);
  const crest = tops[focus];
  const cx = top[0], cy = top[1] - crest.length + 2;
  stamp(cx - Math.floor(Math.max(...crest.map(row => row.length)) / 2), cy, crest);
  if (focus === 'crook' || focus === 'skull') {
    // A pendant set clear of the long fingers.
    line(x + 2, y - 9, x + 5, y - 8, 'g');
    line(x + 5, y - 8, x + 5 + wave, y - 5, 'N');
    stamp(x + 4 + wave, y - 5, ['.g', 'glg', '.g']);
  }
  if (focus === 'skull') stamp(x - 1, y - 5, ['789', '676']);
  if (focus === 'crook') stamp(cx + 1, cy - 2, [
    '..NgNgN', '.NgnNnnN', '.nnKnNnnN', 'nKnKklkngg', 'nKKnKKnNGgg', 'KnnKKnKn..Ng', 'KKKnKnK', '.KKnK',
  ]);
  if (focus === 'briar') {
    stamp(x - 1, y - 10, ['.L..e', '..Eee', '.eE', 'e..E', '...e']);
    stamp(x - 4, y + 3, ['...eL', '.eeE', 'eE', '..Ee', '....e']);
  }
}

function pathWithGrain({ path, dot }, points, iron) {
  path(points, 'k', 3);
  path(points, iron ? 'N' : 'B', 2);
  path(points, iron ? 'n' : 'b');
  const [x, y] = points[0];
  dot(x - 1, y - 3, iron ? 'g' : 't');
}

export function magic(pen, a, [x, y]) {
  const { hero, wave, phase, hit } = a;
  if (hero.focus === 'sun') {
    pendulum(pen, x + 1, y, a);
  } else if (hero.focus === 'flame') {
    fire(pen, x + 1, y - 3 + wave, phase + 1);
  } else if (hit > 0) {
    pen.stamp(x - 2, y - 6 + wave, ['..l', '.lXl', 'lXXXl', '.lXl', '..l']);
  }
}
