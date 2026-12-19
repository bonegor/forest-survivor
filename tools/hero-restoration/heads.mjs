import { P, violet, shade, bright, deep, ramp } from './inks.mjs';

// Colour keys for the small native sprites. Each head keeps the
// silhouette, palette and accessories of its original class.
export const dye = {
  k: deep,
  q: violet,
  z: shade,
  W: bright,
  _: 0,
  ...ramp({}, '012345', P.steel),
  ...ramp({}, 'abcdef', P.skin),
  ...ramp({}, 'RSTUVW', P.red),
  ...ramp({}, 'GHJKL', P.gold),
  ...ramp({}, 'jmnop', P.hide),
  ...ramp({}, 'ABCD', P.tide.slice(2)),
  ...ramp({}, 'uvwxy', P.moss.slice(1)),
  ...ramp({}, 'tEFO', P.ice.slice(2)),
  ...ramp({}, 'hilr', P.ghost.slice(2)),
  ...ramp({}, '6789', P.linen.slice(2)),
};
dye.W = bright;

function plumed(a) {
  const { x, y, stamp, put, read } = a;
  // Red horsehair, a raised brow and an open T visor. The near
  // cheek plate wraps round the face, leaving a glint of the eyes.
  stamp(
    x - 6,
    y - 6,
    [
      '...#1233#..',
      '..#24W443#.',
      '.#13443332#',
      '.#14211233#',
      '#12K2344W43#',
      '#120######0',
      '.#1#kFk3Fk#',
      '.#12#k23k#.',
      '..#12q24#..',
      '...#01K2#..',
      '....#STR...',
    ],
    dye
  );
  if (a.idle >= 0 || (a.step >= 0 && a.attack < 0)) {
    // Pick out the plume only where this phase actually has red cloth.
    for (let j = y - 9; j < y + 2; j++) {
      let i = x - 12;
      while (i < x - 2 && !P.red.includes(read(i, j))) i++;
      if (i >= x - 2) continue;
      const row = P.red;
      if (j < y - 2) {
        if (row.includes(read(i + 1, j))) put(i + 1, j, row[j === y - 5 ? 5 : 4]);
        if (row.includes(read(i + 2, j))) put(i + 2, j, row[3]);
      } else if (row.includes(read(i + 1, j))) put(i + 1, j, row[2]);
    }
  }
}

function ranger(a) {
  const { x, y, stamp } = a;
  // Swept copper hair and the visible tip of the near ear stay above
  // the green collar. Two matching dark eyes under separate brows.
  stamp(
    x - 6,
    y - 6,
    [
      '...#nppo#.',
      '..#np7ppn#',
      '.#np7pnoon#',
      '.mp7pndpmn#',
      'moponddeon#',
      'moommeecjm#',
      '7eb5kef5kc#',
      '.cbckedckc#',
      '.mobdcedc#.',
      '..mnabcab..',
    ],
    dye
  );
}

function greenHood({ x, y, stamp }) {
  stamp(
    x - 6,
    y - 7,
    [
      '.vuvuu#....',
      '.uwwwwv#...',
      '.vwxyxwv#..',
      'uwxxwvuvv#.',
      'uvwwudcbu#.',
      'uvxjcdedc#.',
      'uvwkmdcbm#.',
      'uvw4kde4kc#',
      'uuvbkedbkc#',
      '.uukbcfdc#.',
      '..uukabc#..',
      '...vuuvv...',
    ],
    dye
  );
}

function oracle({ id, x, y, stamp }) {
  if (id === 'arcanist') {
    // Gold band and citrine clasp over a wide, dark brim.
    stamp(
      x - 6,
      y - 7,
      [
        '...tttttE..',
        '..tEtEEtq..',
        '.qq011JGq..',
        'HJJKKLKHj#.',
        'httEEEtthtq',
        'tthhqqqkkkkk',
        '2432aajdbk.',
        '1435kde4kd#',
        '1242kcdbkb#',
        '.#34fW4W4#.',
        '..#34343#..',
        '...#2344#..',
        '....#141#..',
        '....#22#...',
      ],
      { ...dye, h: P.blue[1], t: P.blue[2], E: P.blue[3] }
    );
  } else {
    // Wind-swept silver hair, a long white beard and high collar.
    stamp(
      x - 7,
      y - 6,
      [
        '...#34443...',
        '..#34WW433#.',
        '.#24434324#.',
        '.23342cddc#.',
        '2332bdeeed#.',
        '2322434cb32#',
        '13214kde4kc#',
        '.1342kcdckb#',
        '.#3443f4WW4#',
        '..#24W4343#.',
        '...#3444W3#.',
        '....#3434#..',
        '....#232#...',
        '.....#3#....',
      ],
      dye
    );
  }
}

function crow({ id, x, y, stamp, attack }) {
  const skull = id === 'gravebinder';
  // A real beak, pinprick eye and overlapping flight feathers on
  // the familiar help separate it from the dark hood below.
  const perched = attack < 0;
  if (perched) {
    const dx = skull ? -12 : -13;
    stamp(
      x + dx,
      y - 6,
      [
        '...#qq#...',
        '..#01rqhH.',
        '..#0qh###.',
        '.#10qh#...',
        '.h1qh0#...',
        'h1qhk#....',
        'qqhk##....',
        'hk#.......',
      ],
      { ...dye, r: skull ? P.tide[4] : P.ghost[5] }
    );
  }
  stamp(
    x - 6,
    y - 5,
    skull
      ? [
          '...#3443#..',
          '..#49W994#.',
          '..2499934#.',
          '.h34W9832#.',
          'ih269798G1#',
          'hq1kk77kk8#',
          'qq2kD7#kD#.',
          'hq#489#89#.',
          'ihq17j7j7#.',
          '.ihq#887#..',
          '..hhiqq#...',
        ]
      : [
          '....#hhi#..',
          '...#hiilih#',
          '..#hiihqqq#',
          '.#hihqdcb#.',
          '.hiqqceddc#',
          'hhq0#rce#r#',
          '.h#qkbcec#.',
          '.hq0#ccca#.',
          '..hq0#ba#..',
          '...#qhl#...',
        ],
    dye
  );
}

function woodland({ id, x, y, stamp }) {
  if (id === 'thornkeeper') {
    stamp(
      x - 6,
      y - 9,
      [
        '.n..o......',
        '.ompn......',
        '..omj.#n...',
        '...no.mn...',
        '..#33994#..',
        '.#3443343#.',
        '.2343bcdc#.',
        '1334cdeee#.',
        '231434dc33#',
        '13b24kde4kc#',
        '.#2c2kdccb#',
        '.#u24W3W44#',
        '...#43434#.',
        '...#3443#..',
        '....#33#...',
        '....#2#....',
      ],
      dye
    );
  } else {
    stamp(
      x - 7,
      y - 6,
      [
        '...#vvvuu..',
        '..#vwwwxv#.',
        '.#vwwxyxwv#',
        '.uvwxwuuuu#',
        'uvwxwqcdec#',
        'uvwwu432d33#',
        'uvvuq4kde4k#',
        'uuvqk3kccdb#',
        '.uuq34W444W#',
        '..uu234343#.',
        '...vu34W3#..',
        '....vu43#...',
        '.....#3#....',
      ],
      { ...dye, ...ramp({}, 'uvwxy', P.leaf.slice(1)) }
    );
  }
}

function veil(a) {
  const { x, y, stamp } = a;
  const cold = a.id === 'rogue';
  stamp(
    x - 5,
    y - 4,
    [
      '..12221#..',
      '.12100q0#.',
      '120q#kkkq#',
      '20qkkAkkA#',
      '0qkCDkkCD#',
      '.qkkAkkA#.',
      '.0qkkkk#..',
      '..10q##...',
      '...##.....',
    ],
    { ...dye, A: cold ? P.tide[2] : P.ghost[3], C: cold ? P.tide[4] : P.ghost[4], D: cold ? P.tide[5] : P.ghost[5] }
  );
}

function brim(a) {
  const { x, y, id, stamp } = a;
  const silver = id === 'boltguard',
    wine = id === 'witchhunter';
  // Three brim silhouettes, copper and silver buckles, and a narrow
  // strip of reflected sky above the eyes. Keep the two pupils level.
  const colours = silver ? { ...dye, j: dye[0], m: dye[1], n: dye[2], o: dye[3], p: dye[4] } : dye;
  stamp(
    x - 6,
    y - 2,
    ['.jmmnojnm#.', 'jmnonbcdec#', 'monm4kde4kc#', 'nojcbkcdckb#', 'mjmmabcddc#', 'onmjmacba#.', 'mmj..#b#...'],
    colours
  );
  stamp(
    x - 10,
    y - 8,
    wine
      ? [
          '......#SRR#...',
          '.....#STUTS#..',
          '....#STTSRTS#.',
          '....RmmJKKmRG.',
          '..RRRmjKLKjSRR...',
          'RSSTTUUJJTTSSRR##',
          '###RRR#######RRR#',
        ]
      : silver
        ? [
            '......#0001#...',
            '.....#011221#...',
            '....#0111221#...',
            '....#q00011q#...',
            '...#0q0q#23qq1#..',
            '..#00111144q000#.',
            '.#11121211111110q#',
            '.###qqq#######qqq#',
          ]
        : [
            '.....#0111#...',
            '....#.1232q#..',
            '....#01221q#..',
            '....#0mnpHJ#..',
            '...0jnnnoJKj..',
            '..#122222111q#...',
            '##01111000000q##.',
            '...##########....',
          ],
    dye
  );
}

function wolf({ x, y, stamp }) {
  stamp(
    x - 8,
    y - 7,
    [
      '...#o8888#...',
      '..#8899948#..',
      '.#p89886788#.',
      '.p8987pdd67#.',
      'p8987pedc67#.',
      '88776cdeecp#.',
      '87pbbjecjm#..',
      '7Kbde4kde4kc#',
      '8n7cbckcdckc#',
      '.7m7pabcddc#.',
      '..6p7nacba#..',
      '...7m.#bb#...',
    ],
    dye
  );
}

const helms = {
  footman: [
    '....#3443#...',
    '...#34WW43#..',
    '..#13443432#.',
    '..#12333332#.',
    '.#121222221#.',
    '.#12K344443#.',
    '.#120kkk2kk#.',
    '..#122k04k0#.',
    '..#13210411#.',
    '..#13101301#.',
    '...#1201201#.',
    '...#0122210#.',
    '....#######..',
  ],
  templar: [
    '...KJH#...',
    '..JLHG#...',
    '.JK#JKLKJ#',
    '.H#K34W43H#',
    '.H#133K342#',
    '..#12JKLJJ#',
    '..#20kkLkk#',
    '..#1133K32#',
    '...#021J20#',
    '...#013H10#',
    '....#1KJ1#.',
    '.....#JG#..',
  ],
  praetorian: [
    '..S#12332#..',
    '..#134W443#.',
    '.#134434432#',
    '.#123321233#',
    '.#132112232#',
    '.#1K2234443#',
    '.#10#kkKkk#.',
    '.#12#2kJk2#.',
    '..#13q0H01#.',
    '..#121#R1#..',
    '...#21#R0#..',
    '....SSTR#...',
  ],
  swordbearer: [
    '....#234#...',
    '...#24443#..',
    '..#234W432#.',
    '..#1322231#.',
    '.#123344433#',
    '.#12K1#######',
    '.#110#kkk#k#',
    '..#12123K21#',
    '..#12310210#',
    '...#1201301#',
    '....#01221#.',
    '.....####...',
  ],
};
function iron({ id, x, y, stamp }) {
  stamp(x - 6, y - 6, helms[id], dye);
  if (id === 'praetorian') {
    stamp(
      x - 10,
      y - 8,
      ['...#RSSR#..', '..#STUUTS#.', '.#STUVUS#..', '.RTUUTR#...', 'RSTUTR#....', 'RSTSR#.....', 'RSR#.......'],
      dye
    );
  }
}

function valiant({ id, x, y, stamp }) {
  if (id === 'sentinel') {
    stamp(
      x - 7,
      y - 6,
      [
        '...#13443#..',
        '..#124W433#.',
        '.#124433322#',
        '.#123321002#',
        '.#21K123332#',
        '.#1223444443#',
        '.#jmn4kde4kc#',
        '.#jmcbkcdckb#',
        '..jnobcdec#..',
        '...mnjabc#...',
        '....#0vJ#....',
      ],
      dye
    );
  } else if (id === 'seraph') {
    stamp(
      x - 7,
      y - 6,
      [
        '...#6ppo#....',
        '..#p878op#...',
        '.#p8766nop#..',
        '.n876cddep#..',
        '.njpJKLMHJ#..',
        'nmonjmdcmj#..',
        'monpc4kde4kc#',
        'nmnopckcdckc#',
        '.jmoobcdefc#.',
        '..#monabca#..',
        '...#m#bb#....',
      ],
      { ...dye, M: P.ice[4] }
    );
  } else {
    stamp(
      x - 6,
      y - 6,
      [
        '...#RSSR#..',
        '..#STUTSR#.',
        '..STUVUTS#.',
        '.STUTTnbc#.',
        'RSTUSJKLKJ#',
        'STUSmmecdj#',
        'SRUn4kde4kc#',
        'RTonckcdckc#',
        'TUpmabdec#.',
        'Upnm#bca#..',
        'p87m.##J#..',
      ],
      dye
    );
  }
}

function copper({ x, y, stamp }) {
  // Cut shadows, not skin tones. Keep the limestone idol's long ridged
  // beard and the two shallow drilled eyes of the old merchant.
  stamp(
    x - 7,
    y - 7,
    [
      '...2.2442.....',
      '..243665442...',
      '..4655544432..',
      '.46544455543..',
      '.45456555432..',
      '2456533365532.',
      '25415a45a3142.',
      '2536j3543j352.',
      '2444556535542.',
      '2355546644432.',
      '2453323433322.',
      '.256656656542.',
      '.243333332232.',
      '.246555555432.',
      '.234332232232.',
      '..35556555432.',
      '..34322223232.',
      '..34555555432.',
      '...3432222322.',
      '...3455554432.',
      '....43322323..',
      '....34455432..',
      '.....233332...',
    ],
    { ...ramp({}, '0123456', P.clay), a: P.clay[1], j: P.oak[0] }
  );
}

const painters = {
  paladin: valiant,
  sentinel: valiant,
  seraph: valiant,
  eanasir: copper,
  footman: iron,
  templar: iron,
  praetorian: iron,
  swordbearer: iron,
  witchhunter: brim,
  marksman: brim,
  boltguard: brim,
  berserker: wolf,
  knight: plumed,
  archer: ranger,
  trailblazer: greenHood,
  mage: oracle,
  arcanist: oracle,
  rogue: veil,
  wraith: veil,
  necromancer: crow,
  gravebinder: crow,
  druid: woodland,
  thornkeeper: woodland,
};
export function face(a) {
  painters[a.id]?.(a);
}
