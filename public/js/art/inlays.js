// Low scenery, painted once into the ground in world pixels. A chunk
// clips each object at its own edge so no seam shows between chunks.
import { makeCanvas, hash2 } from '../engine/util.js';
import { bufToCanvas } from '../engine/sprites.js';
import { CAMP_PROPS, ROOM_PROPS, HEARTH_PROPS } from './ground-props.js';
import { CAMP_DETAILS, ROOM_DETAILS } from './trail-details.js';

// The trail goes under the supplies. Keep this order even if the group
// straddles the boundary of two chunks.
const camps = Object.fromEntries(Object.entries(CAMP_PROPS).map(([id, props]) => [id, [...CAMP_DETAILS[id], ...props]]));

const images = new WeakMap();
function place(ctx, [dx, dy, art], x, y) {
  let image = images.get(art);
  if (!image) {
    image = bufToCanvas(art);
    images.set(art, image);
  }
  ctx.drawImage(image, x + dx, y + dy);
}

export function layCamp(ctx, id, x, y, size) {
  for (const prop of camps[id] || []) {
    const [dx, dy, art] = prop;
    if (x + dx < size && y + dy < size && x + dx + art.w > 0 && y + dy + art.h > 0)
      place(ctx, prop, x, y);
  }
}

export function layHearth(ctx, x, y) {
  for (const prop of HEARTH_PROPS) place(ctx, prop, x, y);
}

export function layRoom(ctx, id, x, y, start, variant) {
  const group = ROOM_PROPS[id];
  if (!group) return;
  const alpha = ctx.globalAlpha;
  // A landing gets the full scene. The other clear rooms alternate
  // between the worn floor with its main object and just a loose find.
  const index = Math.floor(variant * group.length);
  if (start || index === 0) {
    ctx.globalAlpha = start ? 0.75 : 0.56;
    place(ctx, ROOM_DETAILS[id], x, y);
  }
  ctx.globalAlpha = start ? 0.88 : 0.66;
  if (start) {
    for (const prop of group) place(ctx, prop, x, y);
  } else place(ctx, group[index], x, y);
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
