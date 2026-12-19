import { P, ink, bright, ramp } from './inks.mjs';
import { dye } from './heads.mjs';

// Blade facets occupy whole runs, including their point. Hilt, grip and
// pommel use the same axis. Clip coordinates belong to the actual swing.
export function sword(a, x, y, tipX, tipY) {
  const { put, stamp } = a;
  const dx = tipX - x,
    dy = tipY - y;
  const n = Math.hypot(dx, dy),
    xStep = dx / n,
    yStep = dy / n;
  const point = (t, off, c) =>
    put(x + Math.round(t * xStep - off * yStep), y + Math.round(t * yStep + off * xStep), c);
  const sword = a.id === 'paladin' ? P.linen : a.id === 'sentinel' ? P.mail : P.steel;
  const slim = ['paladin', 'templar', 'sentinel'].includes(a.id);
  for (let j = Math.min(tipY, y) - 2; j <= Math.max(tipY, y) + 2; j++) {
    for (let i = Math.min(tipX, x) - 2; i <= Math.max(tipX, x) + 2; i++) {
      const along = (i - x) * xStep + (j - y) * yStep;
      const side = (j - y) * xStep - (i - x) * yStep;
      const breadth = Math.min(slim ? 1.06 : 1.34, 0.27 + 0.44 * (n - along));
      if (along < 0.65 || along > n + 0.2 || Math.abs(side) > breadth + 0.67) continue;
      const lighter = side * (xStep < 0 ? -1 : 1);
      put(
        i,
        j,
        Math.abs(side) > breadth
          ? ink
          : lighter < -0.1 || n - along < 1.6
            ? bright
            : lighter < 0.61
              ? sword[4]
              : sword[2]
      );
    }
  }
  const [handX, handY] = [x - Math.round(2 * xStep), y - Math.round(2 * yStep)];
  stamp(handX - 1, handY - 1, ['.23', '132', '#10'], dye);
  point(-3.7, 0, P.gold[3]);
  for (let r = -2.7; r <= 2.7; r += 0.38) point(0, r, r < -0.6 ? P.gold[4] : r < 1 ? P.gold[3] : P.gold[1]);
  point(0, 0, P.gold[2]);
  if (slim) {
    point(0, 0, a.id === 'sentinel' ? P.leaf[4] : a.id === 'paladin' ? P.red[3] : P.ice[4]);
    point(1, -2, P.gold[4]);
    point(1, 2, P.gold[2]);
    if (a.id === 'paladin') point(n - 1, 0, P.gold[3]);
  }
}

const guards = [
  [-3, -11, 6, -7],
  [-3, -10, 6, -6],
  [-3, -8, 6, -5],
  [-3, -8, 6, -5],
  [-3, -8, 6, -5],
  [-3, -8, 6, -5],
  [-3, -10, 6, -6],
];
const strides = [
  [-3, -8, 6, -5],
  [5, -11, 14, -16],
  [6, -11, 13, -19],
  [7, -11, 14, -19],
  [3, -10, 12, -15],
  [-1, -10, 7, -6],
  [-6, -9, 1, -2],
  [-5, -9, 2, -2],
];
function plume(a) {
  const { idle, step, attack, x, y, stamp, put } = a;
  const guard = idle >= 0 || a.index === 15 || (attack >= 0 && a.source.attack[attack] === 15);
  // A deep red cloth fold behind the gorget follows the old cape.
  if (attack < 0 || guard) stamp(x - 4, y + 4, ['RTUUTSR', '.RSTSR#'], dye);
  if (guard) {
    const row = idle >= 0 ? guards[idle] : guards[2];
    const waist = row[1];
    // The guard frame is three pixels lower halfway through the breath.
    stamp(
      -7,
      waist - 8,
      ['..#343#..', '.#34W32#.', '.#21221#.', '.#3200#..', '#231#...', '132#....', '.10#....'],
      dye
    );
    stamp(-2, waist - 7, ['S12021#', '.1W4321', '.124321', '.013320', '.#0121#', '..nKnj.'], dye);
    stamp(
      4,
      waist - 7,
      [
        '.#12#..',
        '#3KJH#.',
        '#JRSRH#',
        '#JSTSR1',
        '#HSLSR2',
        '#HLWLS2',
        '#HSKSR1',
        '#HSKSR1',
        '.#GSRH#',
        '..#GH#.',
        '...##..',
      ],
      dye
    );
    sword(a, row[0], row[1], row[2] + 2, row[3] + 1);
  } else if (attack < 0) {
    sword(a, ...strides[step]);
    if (step > 4 || step === 0) {
      const X = step === 0 ? 4 : step === 5 ? 5 : step === 6 ? 7 : 8;
      stamp(X, y + 7, ['#23#', '#JR2', '#ST2', '#SK1', '#LK1', '#SK1', '#SR1', '#RH#', '.##.'], dye);
    }
  }
  if (attack >= 0 && [16, 17].includes(a.source.attack[attack])) {
    stamp(
      3,
      -16,
      ['.#23#.', '#1KJJ#', '#JSTR1', '#HSTK1', '#HLWL1', '#HSKS1', '.GSKR1', '.#HS1#', '..#GH.', '...#..'],
      dye
    );
  }
  // White edge glints on the two plates above the boots.
  if (idle >= 0) {
    for (const side of [-1, 1]) {
      const foot = side < 0 ? -6 : 4;
      put(foot, -4, side < 0 ? P.steel[3] : P.steel[2]);
      put(foot, -3, P.steel[1]);
      put(foot + 1, -2, side < 0 ? P.steel[3] : P.steel[2]);
    }
  }
}

const shields = {
  paladin: [
    4,
    3,
    [
      '...#K#...',
      '..#JLJ#..',
      '.#KSRRK#.',
      '#KSTLTSK#',
      '#JSTLTSJ#',
      '#JSLWLSJ#',
      '#JSKLKSJ#',
      '#HSRKSRH#',
      '.JTSKSSJ.',
      '.HSTKSSH.',
      '.GSRTRSG.',
      '..HSRSJ..',
      '..#JTJ#..',
      '...#H#...',
    ],
  ],
  footman: [
    1,
    3,
    [
      '....#123#....',
      '...#344433#..',
      '..#43momj23#.',
      '.#42ononjmn2#',
      '.#3mnnmnmj12#',
      '#3nonm33nmj1#',
      '#3no#3443jm1#',
      '#3mom3W321m1#',
      '#2mnj2310jm0#',
      '#2mmnj01mnm0#',
      '.1mnnmomnj1#.',
      '.#1mnjmnnm1#.',
      '..#10jmjm1#..',
      '...#11100#...',
      '....#00#.....',
    ],
  ],
  templar: [
    3,
    3,
    [
      '.#JKLK#..',
      '#KL9L8J#.',
      '#J74J36#.',
      '#J34K42#.',
      '#JJJKJJ#.',
      '#G44J32#.',
      '#H34H31#.',
      '#H33H31#.',
      '.H22G2H..',
      '.G2111G..',
      '..H10H...',
      '..#JG#...',
      '...##....',
    ],
  ],
  praetorian: [
    3,
    2,
    [
      '.#HJKJH#..',
      '#KLLKJJK#.',
      '#J1RRRRHJ#',
      '#JRTSRSHH#',
      '#JRSSTRGH#',
      '#JSRSTSGH#',
      '#JTKSRSGH#',
      '#JSKJKSGH#',
      '#JKL4LKGH#',
      '#HKL3JKGH#',
      '#GTKJKSGH#',
      '#HSKSRSGH#',
      '#HRSRTSGH#',
      '#HRRSSRGH#',
      '#HRSRSGGH#',
      '#JHGHGHH#.',
      '.#KJHJH#..',
      '..#GGG#...',
    ],
  ],
  swordbearer: [
    3,
    4,
    [
      '.#23443#..',
      '#34WW443#.',
      '#3tE4Et2#.',
      '#3EtLtt1#.',
      '#3ELLLt1#.',
      '#3KJLKJ1#.',
      '#3EtKtt1#.',
      '#2EtJtt1#.',
      '#2EtJth1#.',
      '.2ttHth1#.',
      '.1tthh1#..',
      '..1tt11#..',
      '..#110#...',
      '...##.....',
    ],
  ],
  sentinel: [
    2,
    3,
    [
      '..#23443#..',
      '.#34WW443#.',
      '#34uwxwu2#.',
      '#3uwxLxwu1#',
      '#2uvLLLvu1#',
      '#2vLLWLLv1#',
      '#1uwLKLwu1#',
      '#1uwwKxvu1#',
      '#10uwJwu1#.',
      '.#1vuwvu1..',
      '..#1uuv1#..',
      '...#1v1#...',
      '....#1#....',
    ],
  ],
};

// At rest the old Paladin, Templar and Sentinel each trailed a point
// behind the calf. Preserve the embedded leg registration on each row.
const backEdge = {
  paladin: [-10, -10, -10, -10, -10, -12, -12, -12, -13, -13, -14, -15, -16, -16],
  templar: [-9, -8, -8, -7, -7, -7, -7, -7, -8, -9, -10, -10, -10, -11],
  sentinel: [-7, -7, -7, -6, -6, -6, -6, -7, -9, -10, -12, -12, -15, -16],
};
const sheaths = {
  paladin: [-6, 13, 10, 9],
  sentinel: [-4, 12, 11, 15],
  templar: [-4, 12, 10, 18],
  footman: [-6, 14, 7, 19],
  praetorian: [-5, 13, 8, 17],
  swordbearer: [-6, 13, 8, 18],
};
const steel = [
  '...#3443#...',
  '..#34WW43#..',
  '.#24434321#.',
  '.#23222210#.',
  '.#120101##..',
  '.#0123#.....',
  '#2332#......',
  '#34W31......',
  '.#2321#.....',
  '..#012#.....',
];
const surcoat = {
  paladin: [
    '.KJ34W43#..',
    '.J3444321#.',
    '.G232K32J#.',
    '.H112J21H..',
    '.HJJHKJHJ..',
    '.KJRTJTSJ..',
    'KJSTJKSTH..',
    'JHRRKJTRH..',
    'GR#SHTRS#..',
  ],
  templar: [
    '.KJ443211#.',
    '.J3443KK1#.',
    '.H111K44H..',
    '.JGJK1KHJ..',
    '.#HKJHHH#..',
    '.J894K42...',
    'J8844K31...',
    'J7444K31...',
    'H7433H2....',
  ],
  footman: ['.J234444321', '.H121111100', '.#012344321', '.#123444311', '..01222110#', '..#01HJJHj.'],
  sentinel: [
    '..23110#...',
    '.#3252K0...',
    '.#01KJKv#..',
    '..vuxwu1#..',
    '..uvxvu01..',
    '..JjKKjnj..',
    '..vuwvw01..',
    '..uvvuu0#..',
  ],
  praetorian: [
    '.STTUUSSR#.',
    '.RSTUSSR#..',
    '.1234RSS#..',
    '.2344332#..',
    '.0132210#..',
    '..011110..',
    '.jmHJKKJH..',
  ],
  swordbearer: ['.#1323443..', '.#2344W43#.', '.#1244432#.', '..0123321#.', '..#01211#..', '..#HJKLKH..'],
};

// The long scutum turns edge-on and catches the light on its boss.
// The sword passes across the shield twice. Leave those bands alone.
export function scutum(a, middle, high = -18) {
  const { read, put, attack } = a;
  const cross = { 1: [-14, -9], 2: [-17, -12], 3: [-20, -15], 8: [-14, -9], 9: [-9, -4] };
  const stripe = cross[attack];
  for (let j = 0; j < 14; j++) {
    const y = high + j;
    if (stripe && y >= stripe[0] && y <= stripe[1]) continue;
    for (let i = -2; i <= 2; i++) {
      const x = middle + i,
        c = read(x, y);
      if (!c) continue;
      const r = Math.abs(i) + Math.abs(j - 6);
      if (r <= 2) put(x, y, P.gold[r === 0 ? 4 : r === 1 ? 3 : 2]);
      else if (i === 2) put(x, y, P.gold[j < 3 ? 3 : 1]);
      else put(x, y, P.red[i === 0 ? 2 : i === -1 ? 1 : 0]);
    }
  }
}

function oath(a) {
  const { x, y, id, attack, step, stamp, line, put } = a;
  // A bash uses its own inlaid shield and impact point. The attack
  // sheets keep their full arcs, winding up behind the head.
  if (a.bash || (attack >= 0 && attack !== 0 && attack !== a.source.attack.length - 1)) {
    if (id === 'praetorian') scutum(a, attack >= 4 && attack <= 6 ? 4 : attack >= 8 && attack <= 11 ? 6 : 5);
    return;
  }
  const edge = backEdge[id];
  if (edge) {
    for (const [row, limit] of edge.entries()) a.block(-25, row - 15, 26 + limit, 1, 0);
  }
  const [offsetX, offsetY, endX, endY] = sheaths[id];
  if (id === 'paladin') {
    a.block(-14, -16, 5, 6, 0);
    a.block(-12, -12, 4, 3, 0);
    if (step < 0) {
      a.block(-12, -10, 5, 3, 0);
      stamp(
        -10,
        -9,
        ['..KJH#', '..234#', '.#34K#', '.#143#', '.#32#.', '#342#.', '#1K3#.', '23321#', '######'],
        dye
      );
    }
  }
  const colours = id === 'sentinel' ? { ...dye, ...ramp({}, 'uvwxy', P.leaf.slice(1)) } : dye;
  stamp(
    x - (id === 'footman' ? 10 : 9),
    y + 5,
    steel,
    id === 'templar' || id === 'paladin' ? { ...dye, 2: P.gold[2], 3: P.gold[3], 4: P.linen[5] } : dye
  );
  stamp(x - (id === 'footman' ? 7 : 5), y + 5, surcoat[id], colours);
  const [sx, sy, rows] = shields[id];
  stamp(x + sx, y + sy, rows, colours);
  const hx = x + offsetX,
    hy = y + offsetY;
  if (id === 'paladin') stamp(x - 10, y + 9, ['..HJ4#', '.#3432', '.#3KJ0', '.#32#.', '..01#.'], dye);
  // The hand is two pixels behind the quillons. Close the elbow
  // between the vambrace and the handle before drawing the near edge.
  line(x - 7, y + 11, hx - 2, hy, P.steel[2]);
  line(x - 8, y + 10, hx - 2, hy - 1, P.steel[4]);
  put(hx - 3, hy, P.steel[1]);
  sword(a, hx, hy, x + endX, y + endY);
}

function sunwing(a) {
  const { x, y, stamp, put, read, attack } = a;
  // Pick out the overlapping primaries where the original wing folds.
  // Leave their changing tips, span and downstroke timing intact.
  for (let j = y - 3; j < y + 10; j++) {
    for (let i = x - 26; i < x - 10; i++) {
      const c = read(i, j);
      if (![bright, P.steel[4], P.steel[5], P.linen[5]].includes(c)) continue;
      if (read(i, j + 1) === P.steel[3]) put(i, j, P.linen[4]);
      else if (read(i, j - 1) === P.steel[3]) put(i, j, P.ice[5]);
    }
  }
  if (attack > 0 && attack < a.source.attack.length - 1) return;
  stamp(
    x - 8,
    y + 5,
    [
      '..#344K#43.',
      '.#344LJ44K.',
      '#344K34432.',
      '#23K12443K.',
      '#12H01231..',
      '0KJ#JKJKJ..',
      'KJK.RTJK4..',
      '.JK.STK34..',
      '.23#TRK23..',
      '..#QSRJ1...',
    ],
    { ...dye, Q: P.wine[3] }
  );
  a.block(9, -34, 17, 20, 0);
  stamp(x + 2, y + 7, ['#23K..', '.12J3.', '..#14K', '...#2#'], dye);
  sword(a, x + 7, y + 7, x + 16, y - 5);
}

const axeSpan = [16, 16, 16, 15, 15, 15, 14, 13, 13, 13, 14, 15, 15, 15, 16, 16];
function wolfTooth(a) {
  const { x, y, stamp, block, line, put, step, attack } = a;
  if (attack <= 0 || attack === a.source.attack.length - 1) {
    const limit = step < 0 ? 16 : axeSpan[step];
    block(-21, -21, 14, 14, 0);
    block(6, -22, 16, 15, 0);
    for (const s of [-1, 1]) {
      const edge = step < 0 && s === 1 ? 14 : limit;
      const gx = (edge - 7) * s,
        gy = y + (s < 0 ? 11 : 12);
      line(x + s * 4, y + 9, gx, gy, P.skin[3]);
      line(x + s * 4, y + 10, gx, gy + 1, P.skin[1]);
      line(x + s * 4, y + 8, gx, gy - 1, P.skin[2]);
      line(gx - s, gy + 3, gx + s, gy - 7, P.oak[1]);
      line(gx, gy + 3, gx + s * 2, gy - 7, P.oak[3]);
      put(gx, gy + 3, P.gold[3]);
      // Raised sockets, leather grips and an unbroken crescent edge.
      const hatchet = [
        '.#J#..4..',
        '#3K214W4#',
        '.4K3444W#',
        '.J#1234W#',
        '..n.#134#',
        '..m..24W#',
        '.on..#34#',
        '.mn..#4#.',
      ];
      stamp(s === 1 ? gx : gx - 8, gy - 8, s === 1 ? hatchet : hatchet.map((r) => [...r].reverse().join('')), dye);
      stamp(gx - 1, gy - 1, ['ndd', 'pcb', 'mbm'], dye);
    }
    stamp(
      x - 8,
      y + 4,
      [
        '...#332#...',
        '.#34W443K..',
        '#3442312HG.',
        '#1231201Jc.',
        '.#11HnKJbc.',
        '..#jcKJdec.',
        '...booncbc.',
        '...nmBJmAA.',
        '....ABCAmAB',
        '....jJKKHJA',
        '....BAABCAB',
        '....AnCA.AB',
      ],
      dye
    );
  }
  stamp(x - 7, y + 3, ['...#3K2..', '.#244K3#.', '#34W3K12H', '#121JH1#.', '.#110#...'], dye);
}

function merchant(a) {
  const { x, y, stamp, attack } = a;
  // Leave the wrist and lash exactly where the combat clip expects.
  const stone = {
    ...ramp({}, '0123456', P.clay),
    ...ramp({}, 'mnopj', P.oak),
    ...ramp({}, 'HVKL', P.gold.slice(1)),
  };
  stamp(
    x - 7,
    y + 21,
    ['...34565554332', '..344555544332', '..233334333222', '.2345445444332', '.3455534554432'],
    stone
  );
  if (attack < 0 || attack === 0 || attack === 4)
    stamp(
      x - 12,
      y + 17,
      [
        '.....opj..',
        '....po4..',
        '...om4...',
        '..po.4...',
        '.jpm35...',
        '.nmp3....',
        '.ompn....',
        '..jpooo..',
        '...nmm...',
      ],
      stone
    );
  stamp(
    5 + Math.min(a.dx, 1),
    y + 12,
    ['.mnppom.', 'mpjKHVom', 'pKLVVHon', 'pVHKKVHo', 'oVHHVHom', 'noVHHomn', '.mopppn.', '..nmn...'],
    stone
  );
}

const paint = {
  knight: plume,
  seraph: sunwing,
  berserker: wolfTooth,
  eanasir: merchant,
  paladin: oath,
  templar: oath,
  footman: oath,
  sentinel: oath,
  praetorian: oath,
  swordbearer: oath,
};
export function gear(a) {
  paint[a.id]?.(a);
}
