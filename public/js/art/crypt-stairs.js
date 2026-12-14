// The return to daylight and the way down to the next floor. The stonework belongs
// to the room, the travelling line of light always tells the direction of travel.
// Anchor is (19,10). The walkable steps span ±12 and end at +14, like onStairs.
import { makeBuf, hexPack, fromRows } from '../engine/pixels.js';
import { bufToCanvas, Frame } from '../engine/sprites.js';

// Shadow, riser, stone, lip, trim and glint.
const stone = {
  crypt:      ['1b162b', '312944', '575070', '8883a0', 'b68055', 'ffdc9c'],
  catacombs:  ['231820', '473036', '77544c', 'b2886e', 'bd9a79', 'f7dbab'],
  undercroft: ['241a22', '493436', '74504a', 'ae8066', '799267', 'ebcd84'],
  tomb:       ['351d22', '6a3830', 'aa6234', 'e19e54', '26878a', 'ffe89b'],
  icecave:    ['19203d', '2c4168', '476f97', '8ebfdf', '6bb8d1', 'e2ffff'],
  inferno:    ['200f22', '442032', '763445', 'b65841', 'ef802b', 'ffcf75'],
};
const colors = hex => hex.map(s => hexPack('#' + s));
const sky = colors(['224366', '307bb4', '54bed9', 'aeedff', 'f6fffa']);
const deep = colors(['1e3d3d', '277153', '48b875', 'adf58d', 'eeffd6']);
const ink = hexPack('#110e1c');

// Twin votive fires mark the room with the original way out. Each flame leans
// and sheds a spark in its own time. The masonry and brass are motionless.
const flames = [
  ['......o....', '...........', '.....o.....', '.....O...o.', '...o.Oo....', '...oO*O.o..', '..oO**OOo..', '..oO***Oo..'],
  ['...........', '....o......', '.......o...', '...o..o....', '...Oo.o.o..', '...oOOOo...', '..oO*O*Oo..', '..oO***Oo..'],
  ['...o.......', '...........', '......o....', '.....oo..o.', '..o..Oo....', '...oO*Oo...', '...OO**Oo..', '..oO***Oo..'],
  ['...........', '........o..', '....o......', '....o.o....', '..o.OoOo...', '...oO*OOo..', '..oOO**Oo..', '..oO***Oo..'],
];
const stand = [
  'k.O*****O.k', 'kgtgOOOgtgk', 'kltltttltlk', '.kmmtgtmdk.', '..kddtddk..',
  '...ktttk...', '..kggtttk..', '...klmdk...', '...klmdk...', '...ktttk...',
  '...klmdk...', '...klmdk...', '..klgmmdk..', '.kllllmmdk.', '.kmdmddsdk.', 'kkkkkkkkkkk',
];
const coals = {
  crypt: ['purple', '8033ae', 'd080ff', 'fdf1ff'],
  icecave: ['cyan', '397bd0', '55dafa', 'f0ffff'],
  tomb: ['cyan', '117a89', '37e8cb', 'ffffc4'],
  undercroft: ['green', '318256', '8be777', 'f8ffcf'],
  inferno: ['fire', 'df2a20', 'ff8a2c', 'fff294'],
  catacombs: ['fire', 'da582c', 'ffb738', 'fff7d9'],
};
const braziers = new Map();
export function brazier(look) {
  if (!braziers.has(look)) {
    const [s, d, m, l, t, g] = colors(stone[look] || stone.crypt);
    const [color, ...heat] = coals[look] || coals.crypt;
    const [o, O, star] = colors(heat), light = new Set([o, O, star]);
    const palette = { s, d, m, l, t, g, o, O, '*': star, k: ink };
    const frames = flames.map(f => new Frame(fromRows([...f, ...stand], palette), light));
    braziers.set(look, { frames, light: [color, 54] });
  }
  return braziers.get(look);
}

export function stairPixels(look, down, phase) {
  const b = makeBuf(38, 26), lit = down ? deep : sky;
  const [shade, dark, mid, light, trim, gold] = colors(stone[look] || stone.crypt);
  const line = (x, y, w, c) => b.d.fill(c, y * b.w + x, y * b.w + x + w);
  const pair = (x, y, w, c) => {
    line(x, y, w, c);
    line(b.w - x - w, y, w, c);
  };
  const slab = (y, r, c) => line(19 - r, y, r * 2, c);

  // The cut in the floor. Up opens into daylight and down narrows into shadow.
  for (let y = 3; y <= 24; y++) slab(y, y < 5 ? 13 : y >= 23 ? 15 : 17, ink);
  for (let y = 4; y <= 22; y++) slab(y, 13, shade);
  for (let y = 0; y < 6; y++) {
    slab(y + 2, 6 + y, down ? dark : lit[Math.max(0, 4 - y)]);
    pair(12 - y, y + 2, 2, gold);
    pair(11 - y, y + 2, 1, ink);
  }
  // Slim joints stagger along the six risers. Their chipped leading edges catch
  // a glint one at a time without ever moving the masonry.
  for (let i = 0; i < 6; i++) {
    const y = 6 + i * 3, rank = down ? 5 - i : i, r = 7 + rank;
    const seam = 16 + (i * 5 % 7);
    slab(y, r + 1, ink);
    slab(y + 1, r + 1, ink);
    slab(y + 2, r + 1, ink);
    slab(y, r, light);
    slab(y + 1, r, mid);
    slab(y + 2, r, dark);
    line(seam, y, 1, mid);
    line(seam, y + 1, 1, dark);
    line(20 - r, y, 2, gold);
    line(16 + r, y, 2, mid);
    const pulse = (rank + phase) % 6;
    if (pulse < 3) slab(y, 5 - pulse, lit[3 - pulse]);
    if (down && rank < 2) slab(y + 1, r, shade);
  }
  if (down) {
    for (let j = 0; j < 4; j++) slab(20 + j, 8 - j, ink);
  }
  // Receding cheek walls, broken into alternating capstones.
  for (let i = 0; i < 16; i++) {
    const x = 6 - Math.floor(i / 4), y = 7 + i;
    pair(x - 1, y, 5, ink);
    pair(x, y, 3, i % 4 === 3 ? dark : mid);
    pair(x, y, 1, i % 4 === 3 ? shade : light);
    pair(x + 2, y, 1, i % 4 === 0 ? gold : trim);
  }
  // Two metal-clasped lamp housings, with a different crown on each kind of stone.
  for (const [j, w] of [1, 2, 3, 4, 4, 4, 4, 4, 4, 3, 4, 4, 3].entries()) {
    const x = 5 - w, y = 1 + j;
    pair(x, y, 2 * w, ink);
    if (w > 1) pair(x + 1, y, 2 * w - 2, j === 3 || j === 10 ? trim : dark);
    if (w > 2) pair(x + 1, y, 1, light);
  }
  for (let j = -2; j <= 2; j++) {
    const r = 2 - Math.abs(j);
    pair(5 - r, 7 + j, r * 2, lit[2 + ((phase + j + 6) % 6 < 2 ? 1 : 0)]);
    pair(4, 7 + j, 1, j < 1 ? lit[4] : lit[1]);
  }
  pair(2, 4, 4, gold);
  pair(2, 11, 3, light);
  if (look === 'icecave' || look === 'inferno') {
    for (let i = 0; i < 4; i++) pair(1, i + 1, 1 + (i >> 1), i < 2 ? gold : trim);
  } else if (look === 'tomb') {
    pair(1, 2, 8, ink);
    pair(2, 2, 6, gold);
    pair(3, 3, 4, trim);
  } else if (look === 'undercroft' || look === 'catacombs') {
    pair(3, 1, 4, light);
    pair(3, 2, 4, shade);
    pair(4, 3, 2, gold);
  }
  // Tiny waymark worked into the foot of the stairs, legible without colour.
  for (let j = 0; j < 3; j++) {
    const y = down ? 22 - j : 18 + j;
    pair(18 - j, y + 1, 1, ink);
    pair(18 - j, y, 1, lit[4]);
  }
  return b;
}

const cache = new Map();
export function stairArt(look, down, time, soft) {
  const phase = soft ? 0 : Math.floor(time * 5) % 6;
  const key = look + (down ? '-down-' : '-up-') + phase;
  let c = cache.get(key);
  if (!c) {
    c = bufToCanvas(stairPixels(look, down, phase));
    cache.set(key, c);
  }
  return c;
}
