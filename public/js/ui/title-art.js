// The little brass badges are deliberately only eleven pixels square. The shortest
// title button has thirteen rows, including the two dark outer edges.
import { packedPalette } from '../art/palette.js';
import { fromRows } from '../engine/pixels.js';
import { bufToCanvas } from '../engine/sprites.js';
import { makeCanvas, mulberry32 } from '../engine/util.js';

const MARKS = {
  play: [
    '.........kk',
    '........kXk',
    '.......kXGk',
    '......kXGk.',
    '..k..kXGk..',
    '.kYkkXGk...',
    '..kyXGk....',
    '..kbykk....',
    '.kBkkyk....',
    'kyk..k.....',
    '.k.........',
  ],
  armory: [
    '...kkkkkk..',
    '..kGGGGwnk.',
    '..kgnNBBgk.',
    '.kgNkktkgk.',
    '.kkkktBkk..',
    '...ktBk....',
    '..ktBk..k..',
    '.ktBk..kYk.',
    'kBBk..kYYYk',
    '.kk....kyk.',
    '........k..',
  ],
  codex: [
    '..kkkkkkkk.',
    '.kGGGGGGgk.',
    'kuuuuuuuuk.',
    'kucUUUUUuk.',
    'kucuYuuuuk.',
    'kucYYYuuck.',
    'kucuYuUruk.',
    'kucuuuuruk.',
    'kGGwGGGrgk.',
    '.kkkkkkrkk.',
    '.......k...',
  ],
  records: [
    '.kkkkkkkkk.',
    'kyYYYYYYYyk',
    'kYkYyYYykYk',
    'kykYyoyykyk',
    '.kyYyyyoyk.',
    '..kkYYYkk..',
    '....kyk....',
    '...kYYyk...',
    '..kbbBBbk..',
    '..kYyyyok..',
    '..kkkkkkk..',
  ],
  options: [
    '....kGk....',
    '.kGkNGNkGk.',
    '.gGGGGGggk.',
    '..NGkkkgn..',
    'kNGk...kgNk',
    'gGGk...kggN',
    'kNgk...knNk',
    '..NgkkknN..',
    '.kgnggnnnk.',
    '.kNkngnkNk.',
    '....kNk....',
  ],
  daily: [
    '...kkkk....',
    '..kGcuk....',
    '.kGcuk.....',
    'kGcuk..kYk.',
    'kGcuk...k..',
    'kGcuk......',
    'kGcUuk...kk',
    '.kGcUUkkuck',
    '..kGcccccuk',
    '...kuUUuuk.',
    '....kkkkk..',
  ],
  spoils: [
    '..kkkkkkk..',
    '.kYYyyyyyk.',
    'kYBdByBBbyk',
    'kybBbybbbok',
    'kkkkYYYkkkk',
    'kYyyYkyyyyk',
    'kybByyybbok',
    'kybBbkbbbok',
    'koyyyyyyyok',
    '.kkkkkkkkk.',
    '...........',
  ],
};

const badges = new Map();
export function titleBadge(id) {
  if (id === 'demo') id = 'codex';
  if (!badges.has(id)) badges.set(id, bufToCanvas(fromRows(MARKS[id], packedPalette())));
  return badges.get(id);
}

// A leaf-littered bank behind the party, a trampled hollow and a path leading
// out toward the viewer. Cache with the scenery so resizing always gives the
// same ground under the heroes, even as the distant woods drift behind them.
export function fireRing(W) {
  const c = makeCanvas(W, 54), g = c.getContext('2d'), rng = mulberry32(1679);
  const mid = Math.round(W / 2), roll = n => Math.floor(rng() * n);
  const dab = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(mid + x, y + 30, w, h);
  };
  for (let y = -24; y < 24; y++) {
    const r = Math.round(134 * Math.sqrt(Math.max(0, 1 - ((y + 3) / 23) ** 2)));
    if (!r) continue;
    dab(-r + roll(15), y, r * 2 - 20 + roll(8), 1, '#131225');
    const span = Math.max(y > 0 ? 9 + y : 0, Math.round(r * 0.72) - 6 - roll(6));
    if (span > 0 && y > -22) dab(-span, y, span * 2, 1, '#211826');
  }
  // Flattened flecks of grit. Less contrast as the ground recedes.
  for (let i = 0; i < 495; i++) {
    const x = roll(248) - 124, y = roll(43) - 24;
    const d = (x / 122) ** 2 + ((y + 3) / 21) ** 2;
    if (d >= 1) continue;
    const color = d > 0.54 ? '#252039' : i % 4 ? '#34222b' : '#513134';
    dab(x, y, 1 + roll(y > 0 ? 6 : 4), 1, color);
    if (i % 7 === 0) dab(x + 1, y + 1, 4, 1, '#120f1f');
  }
  // Scattered pairs of stones with a warm edge toward the fire.
  for (const [x, y, w] of [[-98, 3, 10], [-88, 5, 5], [-64, -10, 7], [-42, 9, 6], [-34, 10, 4],
    [35, -7, 5], [81, 7, 6], [89, 6, 11], [58, 12, 4], [50, 11, 6], [67, -10, 6]]) {
    const h = Math.round(w / 2), side = x < 0 ? x + w - 3 : x + 1;
    dab(x - 2, y, w + 4, 1, '#0c0a19');
    dab(x, y - h + 1, w, h - 1, '#252037');
    dab(x + 1, y - h, w - 2, 2, '#4e3b4a');
    dab(side, y - h, 2, 1, '#92604f');
  }
  // Two travelling lanterns at the edge of camp. Bronze hooks, an amber wick
  // behind a cage of dark iron and a few bright blades at the base of each post.
  for (const sign of [-1, 1]) {
    const x = 105 * sign, y = sign < 0 ? -7 : -3, hook = x - sign * 8;
    dab(x - 4, y, 10, 2, '#0c0a19');
    dab(x - 1, y - 22, 3, 22, '#311f2b');
    dab(x - sign, y - 22, 1, 22, '#73403b');
    dab(Math.min(hook, x) - 2, y - 20, 13, 2, '#513039');
    dab(Math.min(hook, x) - 2, y - 20, 13, 1, '#966045');
    dab(x - 1, y - 19, 3, 2, '#af6f44');
    dab(hook, y - 18, 1, 3, '#ce925d');
    dab(hook - 3, y - 15, 7, 9, '#1a1524');
    dab(hook - 2, y - 14, 5, 6, '#963a2d');
    dab(hook - 1, y - 14, 3, 6, '#e78b3c');
    dab(hook, y - 13, 1, 4, '#fff0a8');
    dab(hook - 2, y - 7, 5, 1, '#734035');
    dab(hook - 2, y, 6, 1, '#92604f');
    dab(hook - 4, y + 2, 5, 1, '#483c36');
  }
  // Tufts of sedge. All three blades meet at the same root.
  for (let i = 0; i < 112; i++) {
    const side = i % 2 ? 1 : -1;
    const x = (25 + roll(114)) * side, y = i < 54 ? -11 - roll(10) : 7 + roll(8);
    const h = 2 + roll(5);
    if (Math.abs(x) < 72 && y < 0 || Math.abs(x) > 85 && Math.abs(y) < 10) continue;
    for (let j = 0; j < h; j++) {
      const shade = j === h - 1 ? '#425046' : '#1e2b37';
      dab(x - side * (j >> 1), y - j, 1, 1, shade);
      if (j < h - 1) dab(x + side * j, y - j, 2, 1, '#283440');
    }
    dab(x - side * 2, y - 2, 1, 2, '#483c36');
    dab(x - 2, y + 1, 6, 1, '#0e0d1b');
  }
  return c;
}
