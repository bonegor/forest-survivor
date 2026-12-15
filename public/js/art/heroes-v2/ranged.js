export function bow({ line, path, stamp }, a, hand, string) {
  const { hero, hit, prep, wave, flight } = a;
  const [x, y] = hand;
  const tip = wave - Math.round(hit * 2);
  const wood = [
    [x - 3 + tip, y - 11], [x - 2 + tip, y - 8], [x + 1, y - 5],
    [x, y], [x + 1, y + 5], [x - 2 - tip, y + 8], [x - 3 - tip, y + 11],
  ];
  const nock = prep ? string : [x - 4, y];
  path([wood[0], nock, wood.at(-1)], 'Z');
  path(wood, 'k', 3);
  path(wood, hero.cloak === 10 ? 'B' : 'D', 2);
  path(wood, 'b');
  line(x + 1, y - 2, x + 1, y + 2, '8');
  stamp(wood[0][0] - 1, y - 11, ['88', '76']);
  stamp(wood.at(-1)[0] - 1, y + 9, ['87', '76']);
  if (prep || flight === 0) {
    const end = x + (prep ? 4 : 13);
    line(nock[0] + (prep ? 0 : 8), y, end, y, 'T');
    stamp(end, y - 1, ['G', 'wGG', 'g']);
  }
}

export function crossbow({ stamp, line, path }, a, rear, front) {
  const [x, y] = rear, [fx, fy] = front;
  const crank = a.id === 'boltguard', length = crank ? 7 : 6;
  const tx = fx + length, ty = fy - 3;
  const beam = [[x - 3, y - 1], [x + 2, y - 2], [fx, fy - 2], [tx, ty]];
  path(beam, 'k', 4);
  path(beam, crank ? 'N' : 'B', 2);
  path(beam, crank ? 'g' : 'b');
  const top = [tx - 3, ty - 5], bottom = [tx - 3, ty + 5];
  const bent = Math.round(a.prep * 4 - a.hit * 2);
  path([top, [fx - bent - 2, fy - 3], bottom], 'Z');
  const limb = [top, [tx - 1, ty - 4], [tx + 1, ty], [tx, ty + 3], bottom];
  path(limb, 'k', 3);
  path(limb, 'N', 2);
  path(limb, 'G');
  line(x + 2, y - 3, tx + 1, ty - 1, 'g');
  if (a.flight <= 0) {
    const tip = tx + 2 + Math.round(6 * a.hit);
    line(fx - bent - 1 + Math.round(a.hit * 7), ty - 1, tip, ty - 1, 'z');
    stamp(tip, ty - 2, ['G', 'wwg', 'N']);
  }
  if (crank) stamp(x + 1, y - 4, ['.GGG', 'GN6Ng', 'g696N', 'nN6Nn', '.nnn']);
  else stamp(x + 1, y - 4, ['.88', '878', '66']);
}

const tops = {
  skull: [
    '..ZZZZ',
    '.ZzzzzZ',
    'ZzzzzzzG',
    'ZggGgggZ',
    'ZklkZklk',
    'gkkgZgkk',
    '.gZGkZG',
    '..gZgZg',
    '..67776',
  ],
  crook: [
    '..778887',
    '.78...787',
    '77.....87',
    '76..l..67',
    '76.lXl.76',
    '.76.l.76',
    '..77.76',
    '...776',
    '...676',
  ],
  bough: [
    '.....L..lL',
    '.lL..LelL',
    '..Ll.eEL..L',
    '...EebB.eLE',
    '.B..BbBeLE',
    '.bB.BbE',
    '..bBbb',
    '...bB',
    '...bB',
  ],
  briar: [
    '..L....Le',
    '.Le.b..Ee',
    '.E..B.Lb',
    '.BbyYybB',
    'bB.YzY.Bb',
    '.BbyYybB',
    '..bBBBb',
    '..EbBbEe',
    '.eLBb..L',
  ],
  flame: ['...7', '.86.68', '.78687', '..797', '..676'],
  sun: ['..8..8', '.8.88.8', '.78..87', '..7887', '...76'],
};

function fire({ line, stamp, dot }, x, y, phase, cold) {
  const shift = Math.round(Math.sin(phase * 2));
  const size = Math.round(Math.cos(phase * 2));
  line(x, y, x + shift, y - 4 - size, cold ? 'U' : 'o', 2);
  dot(x + shift, y - 6 - size, cold ? 'c' : 'Y');
  stamp(x - 2, y - 3, cold ? ['..c.U', 'UccUU', 'UcXcU', 'cXXXc', '.Ucc'] :
    ['o.Y.o', 'oYYyo', 'oYfYo', 'yYzYy', '.oyo']);
}

export function staff(pen, a, hand) {
  const { line, stamp } = pen;
  const { hero, phase, walking, wave, hit, prep, follow } = a;
  const { focus } = hero;
  const [x, y] = hand;
  const front = focus !== 'sun' && focus !== 'flame';
  const dx = front ? 2 + wave + Math.round(5 * hit - 3 * prep + 2 * follow)
    : -2 + wave - Math.round(2 * hit - prep);
  const lift = (walking ? Math.round(1.5 * (1 - Math.cos(phase))) : 0) + Math.round(3 * hit + prep);
  const foot = [x - dx, -2 - lift];
  const top = [x + dx, y - 12 + Math.round(.05 * dx * dx)];
  pathWithGrain(pen, [foot, hand, top], focus === 'crook' || focus === 'skull');
  line(foot[0], foot[1] - 2, ...foot, '7', 2);
  const crest = tops[focus];
  const cx = top[0], cy = top[1] - crest.length + 2;
  stamp(cx - Math.floor(Math.max(...crest.map(row => row.length)) / 2), cy, crest);
  if (!front) fire(pen, cx, cy, phase, false);
  if (focus === 'skull') stamp(x - 1, y - 5, ['789', '676']);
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
  if (hero.focus === 'flame' || hero.focus === 'sun') {
    fire(pen, x + 1, y - 3 + wave, phase + 1, hero.focus === 'flame');
  } else if (hit > 0) {
    pen.stamp(x - 2, y - 6 + wave, ['..l', '.lXl', 'lXXXl', '.lXl', '..l']);
  }
}
