// The route bar uses the UI canvas. Signs in town keep the same glyph
// scale but follow the scenery with display-pixel precision.
import { clamp, makeCanvas } from '../engine/util.js';
import { bevel, enamel } from './enamel.js';
import { packedPalette } from '../art/palette.js';
import { fromRows } from '../engine/pixels.js';
import { bufToCanvas } from '../engine/sprites.js';
import { drawText, padlock, textWidth } from './ui.js';

const ART = {
  nanni: [
    '...kk..kk....',
    '..ktykkytk...',
    '..kBtSdBbk...',
    '...kYYyyk....',
    '...kbBtbk....',
    '..kttSdBBk...',
    '.kttSddBBbk..',
    '.ktSdBkkkBk..',
    'ktSSBkYYykkk.',
    'kSSBBkYwykYyk',
    'kBBbbkyyykYyk',
    '.kkkkkOOOkook',
    '......kkkkkk.',
  ],
  kessa: [
    '.....kkk.....',
    '...kkzzzkk...',
    '.kkzzzkzzzkk.',
    'kzzkzzzzzkzzk',
    'kGGzzzkzzzjjk',
    'kGkGGzzzjjpjk',
    'kGGGGGkjjppjk',
    'kGGkGGkjjjjjk',
    'kGGGGGkjppjjk',
    'kGGGkGkjpjjjk',
    '.kkGGGkjjjkk.',
    '...kkGkjkk...',
    '.....kkk.....',
  ],
  stash: [
    '..kkkkkkkkk..',
    '.kYYtttttYYk.',
    'kYyStttttSyYk',
    'kyBdddBdddByk',
    'kyBBkkYkkBByk',
    'kkkkkYwYkkkkk',
    'kYnBKYkYKbnYk',
    'kyGBBkykBBGyk',
    'kyGdddddddGyk',
    'kyNBBBBBBBNyk',
    'kyybbbbbbbyyk',
    '.kkkkkkkkkkk.',
    '.............',
  ],
  armory: [
    '.....kkk.....',
    '....kzwGk....',
    '...kzwGGGkk..',
    '..kzwGGgNngk.',
    '..kGGGgNngGGk',
    '...kGgNngGGgk',
    '....knnkGGgNk',
    '...kyyk.kggk.',
    '..kyBk...kk..',
    '.kyBk........',
    'kyBk.........',
    'kBk..........',
    '.k...........',
  ],
  gate: [
    '.kkk.........',
    '.kYk.kkk.....',
    'kYwykiirkkkk.',
    '.kykirrrrirrk',
    '.kykrrYrrrik.',
    '.kykrYYYrrk..',
    '.kykRrYrrrrk.',
    '.kykRRrrrRrrk',
    '.ktkkkRRRRRRk',
    '.kBk..kkkkkk.',
    '.ktk.........',
    '.kBk.........',
    '.kkk.........',
  ],
};
const icons = new Map();
function emblem(id) {
  if (!icons.has(id)) icons.set(id, bufToCanvas(fromRows(ART[id], packedPalette())));
  return icons.get(id);
}

const INK = '#0d0b19', IVORY = '#fff0c4', GOLD = '#fee761';
const type = { outline: null, shadow: INK, align: 'center' };

export function villageButton(ctx, rect, label, lit) {
  const [x, y, w, h] = rect;
  enamel(ctx, x, y, w, h, lit, false);
  drawText(ctx, label, x + w / 2, y + Math.floor((h - 8) / 2), { ...type, color: lit ? GOLD : IVORY });
}

export function routeLabel(r) {
  const [, , w, h] = r.rect;
  return textWidth(r.label) + (h === 29 ? 6 : 24) <= w ? r.label : r.short || r.label;
}

export function routeButton(ctx, r, number, lit) {
  const [x, y, w, h] = r.rect, gate = r.id === 'gate';
  const label = routeLabel(r), lw = textWidth(label), icon = emblem(r.id);
  enamel(ctx, x, y, w, h, lit, gate);
  // Portrait: a full row for the emblem, a second for its word. In landscape
  // the key sits in its own dark recess to the right of the legend.
  // Change the whole row together. Inventory is the widest word.
  const stack = h === 29 && w < 68;
  const key = number && w >= 78;
  const cx = x + (w - (key ? 14 : 0)) / 2;
  const ix = Math.round(cx - (stack ? 13 : lw + 16) / 2);
  const iy = stack ? y + 3 : y + Math.floor((h - 13) / 2);
  ctx.drawImage(icon, ix, iy);
  const ty = stack ? y + 17 : y + Math.floor((h - 8) / 2);
  drawText(ctx, label, cx + (stack ? 0 : 8), ty, { ...type, color: lit ? GOLD : gate ? '#ffda89' : IVORY });
  if (key) {
    const kx = x + w - 14;
    ctx.fillStyle = lit ? '#af6f44' : '#46516e';
    ctx.fillRect(kx, ty - 1, 10, 11);
    ctx.fillStyle = INK;
    ctx.fillRect(kx, ty - 2, 10, 11);
    drawText(ctx, String(number), kx + 5, ty, { ...type, color: lit ? IVORY : '#bfcee4' });
  }
}

// Measure on the same display grid as the buildings. In particular a
// 2px world step must not become a 3px UI step on a 1366x768 display.
function project(value, cam, view) {
  return Math.round(value * cam.S) / view.S;
}

function intersects([x, y, w, h], [a, b, u, v]) {
  return x < a + u + 1 && x + w + 1 > a && y < b + v + 1 && y + h + 1 > b;
}

// The stalls share a street. Leave an aisle between the two inner boards
// at low zoom. Stack off-screen directions only when squeezed to one edge.
export function shopSign(z, route, c, view, middle, foot, row) {
  const delta = z.x - middle;
  const minScale = Math.abs(delta) < 70 ? 0.8 : 0.64;
  const spread = delta * Math.max(0, minScale - c.S / view.S);
  const w = textWidth(route.sign) + 14;
  const projected = Math.round((z.x - c.x) * c.S + (spread - w / 2) * view.S) / view.S;
  const x = clamp(projected, view.safe.left + 5, view.W - view.safe.right - 5 - w);
  const y = project(z.y - c.y - 15, c, view);
  const rect = [x, clamp(y, 26, foot), w, 13];
  while (row.some(other => intersects(rect, other))) rect[1] -= 15;
  if (rect[1] < 24) return null;
  row.push(rect);
  return { ...route, rect, projected };
}

// Keep each mode label just below its gatehouse.
// A direction arrow appears when a board reaches the edge of the view.
export function gateSign(g, c, view, foot) {
  const { safe, W } = view;
  const cx = project(g.x - c.x, c, view);
  const x0 = safe.left + 5, x1 = W - safe.right - 5;
  if (g.dy && (cx < x0 || cx > x1)) return null;
  // On narrow views point down the cross street. Putting an offscreen
  // gate label under its pillar would cover the heroes at the fire.
  const sideOffset = c.W < 410 ? -10 : 48;
  const y = project(g.y + (g.dx ? sideOffset : 9) - c.y, c, view);
  const sign = g.sign, locked = g.verb === 'INFO';
  const w = textWidth(sign) + (locked ? 24 : 14);
  const projected = cx - Math.floor(w / 2);
  const x = clamp(projected, x0, x1 - w), top = clamp(y, 24, foot);
  return { sign, locked, ink: g.ink, rect: [x, top, w, 13], projected, dy: top !== y ? g.dy : 0 };
}

// Let the hero walk in front of a board without flinging it up over
// the roof. Use fixed bounds for the body and marker across every pose.
export function signOpacity([x, y, w, h], obstacles) {
  let opacity = 1;
  for (const [a, b, u, v] of obstacles) {
    const gap = Math.max(a - x - w, x - a - u, b - y - h, y - b - v);
    opacity = Math.min(opacity, clamp((gap + 3) / 5, 0, 1));
  }
  return opacity;
}

// Cache the small painted boards including their arrow and highlight.
// A single blit keeps the brass trim, text and hit target locked together.
const boards = new Map();
export function nameplate(view, r, lit, alpha) {
  const [x, y, w, h] = r.rect;
  const dx = Math.sign(r.projected - x), dy = r.dy || 0;
  const key = [r.sign, r.locked, dx, dy, lit].join('/');
  let img = boards.get(key);
  if (!img) {
    img = makeCanvas(w + 6, h + 6);
    paintBoard(img.getContext('2d'), r, w, h, dx, lit);
    boards.set(key, img);
  }
  const { ctx, S } = view;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, Math.round((x - 3) * S), Math.round((y - 3) * S), img.width * S, img.height * S);
  ctx.globalAlpha = 1;
}

function paintBoard(ctx, r, w, h, dx, lit) {
  const x = 3, y = 3;
  bevel(ctx, x, y, w, h, INK);
  bevel(ctx, x + 1, y + 1, w - 2, h - 2, lit ? '#624035' : '#1c2034');
  ctx.fillStyle = lit ? GOLD : '#99724e';
  ctx.fillRect(x + 3, y + 1, w - 6, 1);
  ctx.fillStyle = lit ? '#feae34' : '#51404a';
  ctx.fillRect(x + 3, y + h - 2, w - 6, 1);
  ctx.fillStyle = lit ? GOLD : '#d9a570';
  ctx.fillRect(x + 3, y + 6, 1, 1);
  ctx.fillRect(x + w - 4, y + 6, 1, 1);
  if (r.dy) {
    for (let j = 0; j < 3; j++) ctx.fillRect(Math.floor(x + w / 2) - 2 + j, y + (r.dy > 0 ? h + j : -1 - j), 5 - 2 * j, 1);
  } else if (dx) {
    for (let j = 0; j < 3; j++) ctx.fillRect(dx < 0 ? x - j - 1 : x + w + j, y + 4 + j, 1, 5 - 2 * j);
  }
  if (r.locked) padlock(ctx, x + 6, y + 2, 1, '#8b9bb4', '#eee3d5');
  drawText(ctx, r.sign, x + w / 2 + (r.locked ? 5 : 0), y + 3, { ...type, color: lit ? GOLD : r.ink });
}

export function caption(ctx, cx, y, w) {
  const x = Math.round(cx - w / 2);
  ctx.globalAlpha = 0.88;
  bevel(ctx, x - 6, y - 3, w + 12, 14, INK);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#b98e54';
  ctx.fillRect(x - 5, y + 1, 1, 5);
  ctx.fillRect(x + w + 4, y + 1, 1, 5);
}

// A paper-coloured speech bubble marks a merchant's tip. The point stays
// above the speaker even when the box slides in from the screen edge.
export function speech(ctx, x, y, w, h, tip, lines) {
  bevel(ctx, x, y, w, h, INK);
  bevel(ctx, x + 1, y + 1, w - 2, h - 2, '#ad7550');
  bevel(ctx, x + 2, y + 2, w - 4, h - 4, '#f4dfb0');
  ctx.fillStyle = '#fff4cc';
  ctx.fillRect(x + 4, y + 2, w - 8, 1);
  ctx.fillStyle = '#d7ae77';
  ctx.fillRect(x + 4, y + h - 3, w - 8, 1);
  for (let i = 0; tip != null && i < 5; i++) {
    ctx.fillStyle = INK;
    ctx.fillRect(tip - 4 + i, y + h - 1 + i, 9 - i * 2, 1);
    ctx.fillStyle = '#f4dfb0';
    ctx.fillRect(tip - 4 + i, y + h - 3 + i, 9 - i * 2, 1);
  }
  lines.forEach((line, i) => drawText(ctx, line, x + 7, y + 5 + 10 * i, { color: '#362934', outline: null }));
}
