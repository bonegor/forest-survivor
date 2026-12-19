import { P, ink, shade, bright, ramp } from './inks.mjs';
import { dye } from './heads.mjs';

// The same coordinates paint the fingers around a release and tell the
// renderer where to set the first few pixels of the moving projectile.
const arrow = [
  [12, -28],
  [13, -23],
  [12, -19],
  [14, -13],
  [11, -10],
];
const arrowUp = (a) => arrow[a.aim + 2];

// Hardware in a local coordinate system along and across the shot.
// Rotate individual joints and draw between them with integer strokes.
// Rotating a painted bitmap would leave holes at the diagonals.
function local(a, [x, y]) {
  const pitch = (a.aim * Math.PI) / 4,
    c = Math.cos(pitch),
    s = Math.sin(pitch);
  const point = (u, v) => [x + Math.round(c * u - s * v), y + Math.round(s * u + c * v)];
  return {
    point,
    dot(u, v, colour) {
      a.put(...point(u, v), colour);
    },
    line(u1, v1, u2, v2, colour) {
      a.line(...point(u1, v1), ...point(u2, v2), colour);
    },
  };
}

function bow(a, grip, pull, arrowReady, green) {
  const { dot, line, point } = local(a, grip);
  const wood = green ? P.oak : P.hide;
  // Taut silver string and recurved yew limbs bound with horn.
  for (const s of [-1, 1]) {
    const radius = green ? 9 : 10;
    line(-4, s * radius, -pull, 0, P.string[0]);
    line(0, 0, 1, s * 4, wood[2]);
    line(1, s * 4, -3, s * 8, wood[2]);
    line(0, s * 4, -4, s * 8, wood[4]);
    line(-4, s * 8, -4, s * radius, wood[3]);
    dot(-4, s * radius, P.gold[3]);
    dot(-2, s * 6, green ? P.moss[4] : P.gold[2]);
    dot(0, s * 2, P.gold[3]);
    dot(0, s * 3, P.gold[1]);
    dot(0, s * 4, wood[4]);
  }
  if (arrowReady) {
    line(-pull, 0, 16 - pull, 0, P.linen[3]);
    line(-pull - 1, -1, 1 - pull, 0, P.leaf[4]);
    line(-pull - 1, 1, 1 - pull, 0, P.leaf[3]);
    dot(16 - pull, -1, P.steel[3]);
    dot(17 - pull, 0, bright);
    dot(16 - pull, 1, P.steel[2]);
    const [x, y] = point(-pull, 0);
    a.stamp(x - 2, y, ['mde', 'ncm'], dye);
  }
  a.stamp(grip[0] - 2, grip[1] - 1, ['nde', 'occ', 'mj#'], dye);
}

function scout(a) {
  const { id, attack, x, y, stamp, block, line, put } = a;
  const green = id === 'trailblazer';
  const rest = attack < 0 || attack === a.source.attack.length - 1;
  const gap = attack - a.source.attackRelease;
  const loose = !rest && (gap === 0 || gap === 1);
  // Remove just the old string, stave and forward hand beyond the coat.
  block(5, -34, 19, 24, 0);
  block(5, -10, 14, 4, 0);
  if (green) {
    // The old recurved tip crossed the edge of the trouser on the downbeat.
    for (let j = -11; j <= -4; j++)
      for (let i = 4; i <= 8; i++) {
        const c = a.read(i, j);
        if (P.steel.slice(2).includes(c) || P.skin.slice(2).includes(c) || c === bright) put(i, j, 0);
      }
    if (a.step < 0) block(3, -9, 6, 6, 0);
  }
  if (a.step < 0) {
    // Each boot has a folded cuff, a warm shin and a planted dark sole.
    stamp(-8, -8, ['...#mn', '..#pnm', '..nmj#', '.#mj#.', '.onj..', '#nm#..', '#mno#.', '####..'], dye);
    stamp(-1, -8, ['#mo#..', '#noj..', '#nm#..', '#mn#..', '.#mn..', '.#mm#.', '.#mno#', '.#####'], dye);
  }
  if (!green) {
    // Quiver with forked white fletching. Half-hidden by copper locks.
    stamp(
      x - 12,
      y - 3,
      ['4..4...', '24.24..', '.34.24.', '..n..n.', '..#KKJ#', '..#noj#', '...mom#', '...jmm#'],
      dye
    );
  } else {
    stamp(x - 10, y + 1, ['.Kw#', '..m#', '..nk', '.#JK', '032#', '24#.', '3#..'], dye);
  }
  // Leaf-green mantle, split collar with a clasp and a worn belt.
  stamp(
    x - 7,
    y + 3,
    [
      '.vwwwv#..',
      'wyxxxwwuu#',
      'xwwuvvxxK#',
      'vuu#nvwHH#',
      'unm#mnvv#.',
      'jom#vmnvu#',
      'jmm#uvmnu#',
      '.nj#jnKojn',
      '...uvvuuv#',
      '..vwv#vuw#',
    ],
    green ? { ...dye, ...ramp({}, 'uvwxy', P.leaf.slice(1)) } : dye
  );
  const grip = loose ? arrowUp(a) : rest ? [10, y + 6] : gap < 0 ? [gap < -1 ? 10 : 12, -19] : [10, -16];
  const [gx, gy] = grip;
  const reachY = y + 5,
    elbow = a.aim === -2 ? 8 : Math.max(6, Math.floor(gx * 0.58));
  const bend = gy < reachY - 2 ? Math.max(reachY - 3, gy + 4) : gy + 1;
  line(2, reachY, elbow, bend, green ? P.leaf[2] : P.moss[2]);
  line(2, reachY - 1, elbow, bend - 1, green ? P.leaf[3] : P.moss[3]);
  line(2, reachY + 1, elbow, bend + 1, P.moss[1]);
  if (a.aim === -2) {
    line(elbow + 1, bend, gx + 1, gy, P.hide[2]);
    line(elbow - 1, bend, gx - 1, gy, P.gold[1]);
  }
  line(elbow, bend + 1, gx - 1, gy + 1, ink);
  line(elbow, bend, gx, gy, P.hide[3]);
  line(elbow, bend - 1, gx - 1, gy - 1, P.hide[2]);
  put(elbow, bend, P.gold[3]);
  put(elbow, bend - 1, P.gold[1]);
  if (rest || gap >= 1) {
    stamp(x - 8, y + 9, ['.nKj', '.nmj', 'jdcm', '.dc#'], dye);
  } else {
    // The string hand travels from the cheek to just behind the ear.
    stamp(x - 6, y + 4, ['.vuuvv##', 'jmnpoKec', '.jmnmmbb', '..##.##.'], dye);
  }
  bow(a, grip, gap === -1 ? 11 : gap < 0 && !rest ? 8 : 4, gap < 0 && !rest, green);
}

const spark = [
  [12, -28],
  [16, -25],
  [17, -20],
  [16, -14],
  [11, -10],
];
const ember = { ...dye, ...ramp({}, 'sXYZ56', P.ember) };
function mage(a) {
  const { x, y, dx, dy, attack, stamp, put, block, line } = a;
  const cast = attack === 2 || attack === 3;
  // Free the original lantern from the hair. The brass cage leans
  // forward above the hand, with the ferrule behind the heel.
  block(-17, -44, 14, 20, 0);
  block(-16, -24, 8, 7, 0);
  const sx = -8 + dx,
    sy = y + 9;
  for (const [offset, c] of [
    [-1, ink],
    [1, ink],
    [0, P.oak[3]],
  ]) {
    line(sx - 3 + offset, -2, sx + offset, sy, c);
    line(sx + offset, sy, sx + 2 + offset, sy - 13, c);
  }
  stamp(
    sx - 2,
    sy - 19,
    [
      '....#K#..',
      '...#JLK#.',
      '..#JGHHJ#',
      '..#H#Y#G#',
      '..#JXZYG#',
      '..#JZ65H#',
      '..#H5ZXG#',
      '..#GJKHJ#',
      '...#KH#..',
      '...#J#...',
    ],
    ember
  );
  stamp(
    sx - 2,
    sy - 3,
    [
      '...#4498K3#.',
      '..#34W4K3t#.',
      '..#44KJtE#..',
      '.#pJKtEt#...',
      '.#ed95#.....',
      '.#bc8K#.....',
      '..#mG#......',
    ],
    dye
  );
  put(sx - 3, -3, P.gold[3]);
  put(sx - 3, -2, P.gold[1]);
  // The split robe stays over the stride. A lapis sash and belt
  // carry through the crouch and the two-handed release.
  stamp(
    x - 7,
    y + 10,
    ['4KtEttK#.', 'tEtthH3..', 'HJJJKLJH.', '34W4#K#K.', '4W4#tEh#.', '34K#tE#..', '4KHtEt#..'],
    dye
  );
  // Aiming swings the actual sleeve, palm and hovering spell.
  block(8, -30, 22, 18, 0);
  if (a.aim) block(10, -12, 14, 4, 0);
  const [gx, gy] = cast ? spark[a.aim + 2] : [12 + dx, -17 + dy];
  const ax = 5 + dx,
    ay = y + 10;
  const ex = Math.round(ax + (gx - ax) * 0.53),
    ey = Math.round((ay + gy) / 2) + 1;
  for (const [off, c] of [
    [-2, ink],
    [2, ink],
    [-1, P.steel[3]],
    [1, P.steel[2]],
    [0, P.steel[4]],
  ]) {
    line(ax, ay + off, ex, ey + off, c);
    line(
      ex,
      ey + off,
      gx,
      gy + off,
      Math.abs(off) === 2 ? ink : off < 0 ? P.skin[3] : off > 0 ? P.skin[1] : P.skin[4]
    );
  }
  stamp(ex - 2, ey - 2, ['.4WK#', '4WKt#', '4KEt#', '3Jt#.', '.2H#.'], dye);
  stamp(gx - 1, gy - 1, ['.de#', 'cec#', 'ab#'], dye);
  const [ox, oy] = cast ? local(a, [gx, gy]).point(4, 0) : [gx + 1, gy - 4];
  const beat = a.step >= 0 ? a.step : a.idle;
  stamp(
    ox - 3,
    oy - 4,
    [
      beat % 4 < 2 ? '....F..' : '..E....',
      '...FE..',
      '..tOF..',
      '.tFOFE.',
      'tEO4OFt',
      '.EFWOE.',
      '..tFE..',
      '...t...',
    ],
    dye
  );
}

const bowguns = {
  witchhunter: { kind: 'bolt', ready: 14, strike: 17, stock: P.hide, metal: P.gold },
  marksman: { kind: 'splitpin', ready: 16, strike: 18, stock: P.oak, metal: P.steel },
  boltguard: { kind: 'ratchetBolt', ready: 15, strike: 18, stock: P.mail, metal: P.steel },
};

function rail(gun) {
  return [
    [12, -26],
    [14, -23],
    [13, -gun.strike],
    [14, -12],
    [11, -10],
  ];
}

function crossbow(a) {
  const { id, x, y, dx, dy, stamp, block, line, attack, aim } = a;
  const gun = bowguns[id],
    { stock, metal } = gun;
  const active = attack >= 0 && attack <= 3;
  const focus = attack === 2 || attack === 3;
  const silver = id === 'boltguard',
    wine = id === 'witchhunter';
  // Relieve the long coat and keep its coloured facings behind the stock.
  block(5, -21, 29, 12, 0);
  block(8, -9, 16, 2, 0);
  if (wine) block(7, -24, 24, 3, 0);
  if (aim && active) block(3, -18, 4, 8, 0);
  const colours = wine
    ? dye
    : { ...dye, ...ramp({}, 'RSTUV', silver ? P.mail : P.steel), ...ramp({}, 'GHJKL', P.steel) };
  stamp(
    x - 9,
    y + 6,
    [
      '...RTUTSR..',
      '..STUSqRJH#',
      '.TTSRq#SRK#',
      'SUSq#0SRJ#.',
      'TRj#q0SRH..',
      'Rq#qoKJnoH.',
      'R#0HSJH#T..',
      'qRSTHq#RS..',
    ],
    colours
  );
  const centre = focus
    ? rail(gun)[aim + 2]
    : active
      ? [10 + attack, -gun.strike + 1 - attack]
      : [wine ? 8 + dx : 10 + dx, -gun.ready + dy];
  const { point, dot, line: stroke } = local(a, centre);
  const [rx, ry] = point(-8, 2),
    [gx, gy] = point(-3, 2);
  // Sleeved trigger arm and braced off hand. Every angle keeps
  // a connected elbow and two separate fingers under the rail.
  for (const [x0, y0, tx, ty] of [
    [x - 5, y + 7, rx, ry],
    [x - 1, y + 7, gx, gy],
  ]) {
    for (let i = -1; i <= 1; i++) line(x0, y0 + i, tx, ty + i, [colours.T, colours.S, colours.R][i + 1]);
  }
  stroke(-12, 2, -8, 0, stock[1]);
  stroke(-12, 1, -8, 0, stock[3]);
  stroke(-10, 1, 3, 1, stock[2]);
  stroke(-11, 0, 4, 0, stock[3]);
  stroke(-8, -1, 4, -1, metal[3]);
  dot(-5, -1, metal[4]);
  for (const s of [-1, 1]) {
    stroke(-7, 0, -2, s * 5, shade);
    stroke(-2, s * 5, 1, s * 2, metal[2]);
    stroke(-1, s * 5, 2, s * 2, metal[4]);
    stroke(2, s * 2, 2, 0, metal[3]);
    dot(0, s * 3, metal[4]);
    dot(-2, s * 5, stock[4]);
  }
  if (!focus) {
    stroke(-7, -1, 4, -1, P.steel[4]);
    dot(-7, -2, wine ? P.red[3] : P.ice[3]);
    dot(5, -1, bright);
    dot(4, -2, P.steel[3]);
  } else if (!aim && wine && attack === 2) {
    // Retain the little departing silver bolt on Mercy's plinth preview.
    stroke(6, -1, 12, -1, P.gold[3]);
    dot(13, -1, bright);
  }
  if (silver) {
    for (let i = -7; i <= -4; i += 2) dot(i, 0, P.ice[4]);
  }
  stamp(rx - 1, ry - 1, ['ndc', 'mob', 'jm#'], dye);
  stamp(gx - 1, gy - 1, ['edc', 'ccb', 'a#'], dye);
}

const knife = [
  [21, -26],
  [23, -21],
  [21, -16],
  [21, -11],
  [17, -10],
];
function shadeBlade(a) {
  const { id, x, y, attack, stamp, block, line } = a;
  const cold = id === 'rogue';
  if (!cold) {
    // Bridge two one-pixel breaks in the Wraith's breathing mantle.
    if (a.idle === 1) a.put(-3, -2, P.ghost[1]);
    if (a.idle === 12 || a.idle === 13) a.put(-8, -20, P.ghost[1]);
  }
  const lining = cold ? P.tide : P.ghost,
    colours = { ...dye, ...ramp({}, 'ABCD', lining.slice(2)) };
  // A steel gorget and the trailing end of the mantle.
  stamp(
    x - 11,
    y + 2,
    [
      '...#101q...',
      '..#1321qq..',
      '.q2331010#.',
      'q113#q00A##',
      '011#qhqABC#',
      '10qkqhAqk0.',
      'qhkqhhqqq..',
      'hq1hiiqq...',
    ],
    colours
  );
  stamp(x - 13, y + 8, ['.hq01A..', 'qq12Cq..', 'h10qqkhh', '100kqhiA', 'qkkqhABq'], colours);
  const gap = attack - a.source.attackRelease;
  const ready = attack <= 0 || attack === a.source.attack.length - 1;
  const launch = cold && (gap === 0 || gap === 1);
  // Keep the original close-to-the-cheek lift, knife flick and recovery.
  if (!ready && !launch) return;
  const centre = launch ? knife[a.aim + 2] : [x + (cold ? 3 : 4), y + 9];
  block(x + 1, -22, 35 - x, 18, 0);
  const [gx, gy] = centre;
  const [ax, ay] = [x - 3, y + 6];
  const high = launch && a.aim < 0;
  const ex = high ? x + 4 : Math.round((ax + gx) / 2),
    ey = high ? y + 7 : Math.round((ay + gy) / 2) + 1;
  for (let off = -1; off <= 1; off++) {
    line(ax, ay + off, ex, ey + off, [P.steel[1], lining[2], ink][off + 1]);
    const q = high ? off : 0,
      v = high ? 0 : off;
    line(ex + q, ey + v, gx + q, gy + v, [P.steel[2], lining[2], ink][off + 1]);
  }
  stamp(ex - 1, ey - 1, ['.23', '10A', 'qq#'], colours);
  const { dot, line: stroke } = local({ ...a, aim: launch ? a.aim : -1 }, centre);
  stroke(1, 0, 7, 0, P.steel[3]);
  stroke(2, -1, 6, -1, bright);
  stroke(2, 1, 4, 1, P.steel[1]);
  dot(7, 0, lining[5]);
  stroke(1, -2, 1, 2, lining[3]);
  dot(1, 0, lining[5]);
  stamp(gx - 2, gy - 1, ['.01', '12A', '0qk'], colours);
}

const painters = {
  archer: scout,
  trailblazer: scout,
  mage,
  rogue: shadeBlade,
  wraith: shadeBlade,
  marksman: crossbow,
  boltguard: crossbow,
  witchhunter: crossbow,
};
export function ranged(a) {
  painters[a.id]?.(a);
}

// Grip metadata is baked from the same five waypoints as the artwork.
// Automatic attacks release in the guard, manual attacks at full reach.
// Only the view moves. Projectiles retain their world-space height.
export function shotOrigin(id) {
  function describe(kind, ready, poses) {
    const [up, , level, , down] = poses;
    return { kind, ready, strike: -level[1], up, down, upWalk: up, downWalk: down };
  }
  if (id === 'archer') return describe('arrow', 19, arrow);
  if (id === 'trailblazer') return describe('waylineArrow', 16, arrow);
  if (id === 'rogue') return describe('dagger', 15, knife);
  if (id === 'mage') return describe('fireball', 17, spark);
  const gun = bowguns[id];
  if (gun) return describe(gun.kind, gun.ready, rail(gun));
}
