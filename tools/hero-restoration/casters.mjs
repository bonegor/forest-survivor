import { P, ink, ramp } from './inks.mjs';
import { dye } from './heads.mjs';

const fire = { ...dye, ...ramp({}, 'sXYZ56', P.ember) };
const leaf = { ...dye, ...ramp({}, 'uvwxy', P.leaf.slice(1)) };

function arcanist(a) {
  const { x, y, stamp, block, line, attack, dx, dy } = a;
  const grip = -10 + dx;
  block(-19, -38, 12, 24, 0);
  block(-8, -32, 4, 5, 0);
  block(-8, -27, 2, 7, 0);
  // A blackthorn wand crowned with a moving flame. Keep a little
  // negative space between it and the floppy brim of the hat.
  for (const [off, c] of [
    [-1, ink],
    [1, ink],
    [0, P.oak[3]],
  ]) {
    line(grip + 2 + off, -2, grip + off, -17 + dy, c);
    line(grip + off, -17 + dy, grip - 2 + off, -27 + dy, c);
  }
  stamp(
    grip - 5,
    -34 + dy,
    [
      a.idle % 6 >= 3 ? '..Y....' : '....Y..',
      '...X5..',
      '..XZ5..',
      '.XY65Y.',
      '.Y56ZX.',
      '..ZYX..',
      '.J#X#H.',
      '..HKJ..',
      '...H#..',
    ],
    fire
  );
  stamp(grip - 2, -19 + dy, ['..#H#tEt.', '.#eKKtE#.', '.#ecGt#..', '.#bmH#...', '..#n#....'], dye);
  stamp(
    x - 10,
    y + 6,
    ['.tEttqhH.', 'tEtthqKJ.', 'EtthqJtE.', 'thhqHtEt.', 'hhqHtEtq.', '.jHJKLKHJH', 'HKT#KJH#t.'],
    { ...dye, t: P.blue[2], E: P.blue[3], h: P.blue[1], T: P.ember[3] }
  );
  if (attack < 0 || attack > 3) {
    stamp(
      x + 6,
      y + 3,
      ['...Y...', '..XZY..', '.XY5Y..', '.Y565X.', '.XZ6ZY.', '..X5X..', '#deec#.', '.#bc#..'],
      fire
    );
  }
}

function grimoire(a) {
  const { x, y, stamp, attack } = a;
  // Feathered mantle. The gold-bound book remains against the ribs
  // while the far hand pushes the curse forward.
  stamp(
    x - 11,
    y + 3,
    [
      '...q1ihqh..',
      '..h11ih#i#.',
      '.h1ihqk#JL#',
      'hi0hqkqh#K#',
      '0hqqkq1h.h.',
      'hqkkqh#....',
      'qkiqhq.....',
      'khqh#......',
    ],
    dye
  );
  const low = attack >= 0 && attack <= 3;
  stamp(
    x - (low ? 6 : 3),
    y + (low ? 7 : 5),
    ['.#98##89#', '#JHK99KHH', '#HSRJJRTH', '.GShKLhSH', '.#GSJJSG#', '..#GSGG#.', '..#HH##..'],
    dye
  );
  stamp(x - (low ? 7 : 4), y + (low ? 10 : 8), ['ced', 'dbc', 'ab#'], dye);
  if (!low) stamp(x + 4, y + 6, ['ec#', 'db#', 'ab#'], dye);
}

// A solid length of oak sits in front of the passing leg. Its cap
// follows the original contact and passing frames of the stride.
function shaft(a, x, top, base, colour) {
  const lift = a.step >= 0 && [3, 4, 5, 11, 12, 13].includes(a.step) ? 1 : 0;
  for (const off of [-1, 1, 0]) a.line(x + off, top, base + off, -2 - lift, off ? ink : colour);
  a.put(base, -2 - lift, P.oak[4]);
  for (let i = base - 1; i <= base + 1; i++) a.put(i, -1 - lift, ink);
}

function reliquary(a) {
  const { x, y, stamp, attack } = a;
  const resting = attack < 0 || attack >= 4;
  stamp(
    x - 9,
    y + 3,
    ['..liihihq.', 'ilihhqhhK.', 'lhhiqqhJLK', 'hhqqhhiKJ.', 'qqhhqih#..', 'qhhi##li..', 'ihq#q.ih..'],
    dye
  );
  if (!resting) return;
  const sx = x + 7,
    sy = y + 9;
  a.block(7, -33, 9, 13, 0);
  a.block(7, -16, 3, 10, 0);
  a.block(7, -6, 2, 5, 0);
  shaft(a, sx, sy - 8, 8, P.oak[2]);
  stamp(
    sx - 3,
    sy - 15,
    ['..#npo#.', '.#on#no#', '.np#C#pj', '.n#CDC#m', '.n#BCB#m', '.no#A#n#', '..Jjnn#.', '..#KH#..', '...n#...'],
    { ...dye, A: P.leaf[3], B: P.leaf[4], C: P.leaf[5] }
  );
  stamp(sx - 3, sy - 1, ['.hLK8#', 'qh687#', 'qhlG#.', '.#.n#.'], dye);
  stamp(x - 9, sy, ['.lqq', 'q9G#', 'h89#', 'q6G#', '.q#.'], dye);
}

function bough(a) {
  const { x, y, stamp, attack } = a;
  stamp(
    x - 12,
    y + 4,
    [
      '...uwxywv...',
      '..wxxwvvuvv.',
      '.vwwuuvvwKJ.',
      'uwwuvvuwxLK.',
      'wvuvwwuvvx..',
      'vuvwvuuwu...',
      '.vuuvww.....',
      'u.vwwv......',
      '..uv........',
    ],
    leaf
  );
  if (attack >= 0 && attack <= 3) return;
  a.block(7, -14, 5, 8, 0);
  shaft(a, x + 5, y - 2, 9, P.oak[3]);
  stamp(
    x + 4,
    y - 12,
    [
      '......xy...',
      '.npon.wv...',
      'om.jopv.wx.',
      'm...no#xwv.',
      '....mnj.v..',
      '....onwxyv.',
      '...on#uwv..',
      '..onj#.....',
      '..mn#......',
      '..nm#......',
      '..n#.......',
    ],
    leaf
  );
  stamp(x + 2, y + 5, ['.xx#eo#', '#wwddc#', 'uvmbba#', '..#n#..'], leaf);
  stamp(x - 8, y + 7, ['..wwvo', 'vwwvnp', 'wwvnm#', 'uuHKKH', 'uvvwv.'], leaf);
}

function briar(a) {
  const { x, y, stamp, attack } = a;
  stamp(
    x - 9,
    y + 3,
    [
      '..wxxwvv..',
      '.vxwvvuv..',
      'vwwuvuvu..',
      'wvuuvwjuv.',
      'vuu#jnmKJ.',
      'u9#jmnmoH.',
      '88#mnmoj..',
      '67jnnmjj..',
      'ccjjJKKHHJ',
    ],
    leaf
  );
  if (attack >= 0 && attack <= 3) return;
  a.block(7, -15, 4, 10, 0);
  shaft(a, x + 7, y - 1, 8, P.oak[3]);
  stamp(
    x + 4,
    y - 9,
    [
      '...#nn#..',
      'w.#pojno.',
      'xvon#Y#n.',
      'vwm#Z5#n.',
      '.uo#65#ow',
      '..noZnopv',
      '.wvnmnov.',
      '.xw#on#w.',
      'vu..n#.x.',
    ],
    { ...fire, ...ramp({}, 'uvwx', P.leaf.slice(1, 5)) }
  );
  stamp(x + 5, y + 5, ['..m#..', '.edc#.', 'Kdeb#.', '8mab#.', '..n#..'], dye);
}

const painters = { druid: bough, thornkeeper: briar, necromancer: grimoire, gravebinder: reliquary, arcanist };
export function casters(a) {
  painters[a.id]?.(a);
}
