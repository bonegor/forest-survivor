// Carved, weathered marks laid flush with the ground. Drawn once at the world's
// own pixel scale, below footprints, decals, actors, coloured light and fog.
import { makeCanvas, hash2 } from '../engine/util.js';

// Each drawing is the right half, from the spine out. A darker bevel below
// the tesserae and missing chips let the road or floor show through.
const wing = [
  '...........#', '..........##', '..#.....####', '.+.#..####..', '+++.##..###',
  '++#.####..##', '###..#.###..', '...#..##.##', '###.#..##..', '#.#..#...#',
  '#..#..#', '#...#', '+',
];
const pine = [
  '#', '##', '+##', '#..#', '#.#', '+.##', '#.###', '###..#',
  '#..#', '#.###', '#.#.##', '###..##', '#..##..#', '#....#', '#', '#', '##..#', '#.##',
];
const frost = [
  '#', '#..#', '#.#....#', '##....#', '#..#.##..#', '#...#.###',
  '#..##', '.##....#', '+.#####', '.##....#', '#..##',
  '#...#.###', '#..#.##..#', '##....#', '#.#....#', '#..#', '#',
];
const bud = [
  '#', '#....#', '.#..##', '.#.##.', '.##.#..##', '+..##.##', '++.#..#',
  '++.#.#', '+.#.#', '.###', '##..#####', '#.##...#', '#...###', '#',
];
const devil = [
  '.......#', '......##', '.....##', '#...###', '###..##', '########', '#####..##',
  '##..###', '##.++.#', '###..#', '#.###', '###.#', '#.#', '#.#', '#',
];
const sword = [
  '+', '+#', '#', '#', '#......#', '##....##', '+######', '###....#',
  '.#', '.#', '.#', '.#', '.#..#', '.#', '.#', '.#', '#', '+',
];
const marks = {
  desert: [wing, '#ad7242', '#f3d9a1', '#794936', '#608e80'],
  frozen: [frost, '#6692b5', '#e3fcff', '#466589', '#f7ffff'],
  forest: [pine, '#89664b', '#cda568', '#411f28', '#8ba664'],
  meadow: [bud, '#b68758', '#ffe4a0', '#8a5133', '#b95576'],
  hell: [devil, '#9d4c37', '#e99a55', '#221929', '#ffb444'],
  crypt: [sword, '#716684', '#cda77a', '#120f26', '#7ce4e2'],
  tomb: [wing, '#bf8948', '#efd084', '#2b1928', '#74c4ad'],
  icecave: [frost, '#6692b5', '#e3fcff', '#202a43', '#cdfcff'],
  catacombs: [sword, '#94625a', '#d2ad83', '#221529', '#eca37b'],
  inferno: [devil, '#99413e', '#e29055', '#170f1d', '#ffb455'],
};

const seals = new Map();
function makeSeal(id) {
  const [pattern, base, light, shadow, jewel] = marks[id];
  const canvas = makeCanvas(73, 73), g = canvas.getContext('2d');
  function block(x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(x + 36, y + 36, w, h);
  }
  for (let y = -36; y <= 36; y++) for (let x = -36; x <= 36; x++) {
    const d = Math.sqrt(x * x + y * y), h = hash2(x, y, 56);
    if (h < 0.035 || hash2(x >> 2, y >> 2, 14) < 0.04) continue;
    const a = Math.atan2(y, x) * 16 / Math.PI;
    const joint = Math.abs(a - Math.round(a)) < 0.08;
    let color;
    if (d >= 26 && d < 31) {
      color = joint || d < 27 || d >= 30 ? shadow : d < 28 || h < 0.1 ? light : base;
    } else if (d >= 23 && d < 24) color = base;
    else if (d > 31 && d < 36 && Math.abs(a - Math.round(a / 4) * 4) * 7 + d < 36) color = d < 33 ? base : light;
    else if (d > 32 && d < 33 && joint) color = base;
    if (color) block(x, y, 1, 1, color);
  }
  for (let pass = 0; pass < 2; pass++) for (let j = 0; j < pattern.length; j++) {
    const y = j * 2 - pattern.length;
    for (let i = 0; i < pattern[j].length; i++) {
      const t = pattern[j][i];
      if (t === '.') continue;
      for (const sign of i ? [-1, 1] : [1]) {
        const x = i * 2 * sign - 1;
        if (!pass) block(x, y + 1, 2, 2, shadow);
        else {
          block(x, y, 2, 2, t === '+' ? jewel : base);
          if (hash2(x, y, 97) < 0.65) block(x, y, 1, 1, light);
        }
      }
    }
  }
  return canvas;
}

export function laySeal(ctx, id, x, y, opacity) {
  if (!marks[id]) return;
  if (!seals.has(id)) seals.set(id, makeSeal(id));
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = opacity;
  ctx.drawImage(seals.get(id), x - 36, y - 36);
  ctx.globalAlpha = alpha;
}

// Contact shade plus the little plants growing at a tree's sheltered foot.
// Variants share canvases across chunks. No plant creates a hidden obstacle.
const banks = {
  forest: ['#172432', '#25604d', '#538657', '#96bb6b', '#82d8c6'],
  meadow: ['#274658', '#39775c', '#58a373', '#a8cf86', '#fcc2d4'],
  frozen: ['#6c86ad', '#89a8cb', '#b0cfe4', '#d5e9f4', '#ffffff'],
  desert: ['#a87445', '#96734a', '#ab954c', '#d4b971', '#eedb91'],
  hell: ['#211922', '#452b30', '#713b35', '#9d4b30', '#d37841'],
};
const roots = new Map();
export function footShade(id, tree, variant) {
  const key = tree ? id + variant : 'shade';
  if (roots.has(key)) return roots.get(key);
  const c = makeCanvas(48, 16), g = c.getContext('2d');
  const paint = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x + 24, y + 8, w, h);
  };
  for (let y = -4; y <= 4; y++) {
    const w = Math.round(Math.sqrt(21 - y * y) * 3);
    paint(-w, y, 2 * w, 1, '#170c292e');
    if (Math.abs(y) < 3) paint(-w + 5, y, 2 * w - 10, 1, '#170c293f');
  }
  if (tree && banks[id]) {
    const p = banks[id];
    for (let i = -20; i < 21; i++) {
      const h = hash2(i, variant, 4);
      if (Math.abs(i) < 5 || h < 0.31 || (Math.abs(i) > 15 && h < 0.65)) continue;
      const y = Math.floor(hash2(i, variant, 3) * 6) - 2;
      const n = Math.round(h * (id === 'frozen' || id === 'hell' ? 3 : 6));
      const dir = i > 0 ? 1 : -1;
      paint(i - 2, y, 4, 1, p[0]);
      paint(i, y - n + 1, 1, n, p[1]);
      paint(i + dir, y - n, 1, n >> 1, p[2]);
      paint(i + dir, y - n, 1, 1, p[h > 0.93 ? 4 : 3]);
    }
  }
  roots.set(key, c);
  return c;
}
