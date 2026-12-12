// The village uses its own brass-bound signboards. Everything is drawn on the
// UI canvas, including the 13-pixel emblems, so the camera never scales a glyph.
import { packedPalette } from '../art/palette.js';
import { fromRows } from '../engine/pixels.js';
import { bufToCanvas } from '../engine/sprites.js';
import { drawText, textWidth } from './ui.js';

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

// Two steps at the corners, the edge catching light from above.
function bevel(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y + 2, w, h - 4);
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.fillRect(x + 2, y, w - 4, h);
}

function frame(ctx, x, y, w, h, lit, gold) {
  bevel(ctx, x, y, w, h, INK);
  bevel(ctx, x + 1, y + 1, w - 2, h - 2, lit ? '#d07a35' : gold ? '#81503a' : '#3a425d');
  bevel(ctx, x + 2, y + 2, w - 4, h - 4, lit ? '#473144' : '#171a30');
  ctx.fillStyle = lit ? '#613d42' : '#222a44';
  ctx.fillRect(x + 3, y + 3, w - 6, Math.floor(h / 2) - 3);
  ctx.fillStyle = lit ? '#8a5545' : '#343f5c';
  ctx.fillRect(x + 4, y + 2, w - 8, 1);
  ctx.fillStyle = lit ? GOLD : gold ? '#f0b955' : '#8f7658';
  ctx.fillRect(x + 3, y + 1, w - 6, 1);
  // Brass shoulder pieces and a highlight at the turn of the metal.
  for (const i of [0, 1]) {
    const side = i ? x + w - 2 : x + 1, corner = i ? x + w - 3 : x + 2;
    ctx.fillStyle = lit ? '#fff3a8' : gold ? '#ffe28f' : '#dba569';
    ctx.fillRect(corner, y + 2, 1, 1);
    ctx.fillRect(side, y + 3, 1, 3);
    ctx.fillStyle = lit ? GOLD : gold ? '#eca457' : '#a17950';
    ctx.fillRect(side, y + h - 5, 1, 2);
    ctx.fillRect(corner, y + h - 3, 1, 1);
    ctx.fillRect(i ? corner - 3 : corner + 1, y + h - 2, 3, 1);
  }
}

export function villageButton(ctx, rect, label, lit) {
  const [x, y, w, h] = rect;
  frame(ctx, x, y, w, h, lit, false);
  drawText(ctx, label, x + w / 2, y + Math.floor((h - 8) / 2), { ...type, color: lit ? GOLD : IVORY });
}

export function routeLabel(r) {
  const [, , w, h] = r.rect;
  return textWidth(r.label) + (h === 29 ? 6 : 24) <= w ? r.label : r.short || r.label;
}

export function routeButton(ctx, r, number, lit) {
  const [x, y, w, h] = r.rect, gate = r.id === 'gate';
  const label = routeLabel(r), lw = textWidth(label), icon = emblem(r.id);
  frame(ctx, x, y, w, h, lit, gate);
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

// Shallow painted boards in the square. A sign pinned to an edge points
// off screen toward its stop. Only the chosen or hovered sign gleams.
export function nameplate(ctx, r, rect, projected, lit) {
  const [x, y, w, h] = rect;
  bevel(ctx, x, y, w, h, INK);
  bevel(ctx, x + 1, y + 1, w - 2, h - 2, lit ? '#624035' : '#1c2034');
  ctx.fillStyle = lit ? GOLD : '#99724e';
  ctx.fillRect(x + 3, y + 1, w - 6, 1);
  ctx.fillStyle = lit ? '#feae34' : '#51404a';
  ctx.fillRect(x + 3, y + h - 2, w - 6, 1);
  ctx.fillStyle = lit ? GOLD : '#d9a570';
  ctx.fillRect(x + 3, y + 6, 1, 1);
  ctx.fillRect(x + w - 4, y + 6, 1, 1);
  if (projected !== x) {
    for (let j = 0; j < 3; j++) ctx.fillRect(projected < x ? x - j - 1 : x + w + j, y + 4 + j, 1, 5 - 2 * j);
  }
  drawText(ctx, r.sign, x + w / 2, y + 3, { ...type, color: lit ? GOLD : r.ink });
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
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = INK;
    ctx.fillRect(tip - 4 + i, y + h - 1 + i, 9 - i * 2, 1);
    ctx.fillStyle = '#f4dfb0';
    ctx.fillRect(tip - 4 + i, y + h - 3 + i, 9 - i * 2, 1);
  }
  lines.forEach((line, i) => drawText(ctx, line, x + 7, y + 5 + 10 * i, { color: '#362934', outline: null }));
}
