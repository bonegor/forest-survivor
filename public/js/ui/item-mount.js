// The jewelled bezels behind the game's item sprites. One small cached drawing
// per size and ink, independent of panel width or animation time. The long
// horizontal ornaments only appear when both sides of the gem have room.
import { makeCanvas } from '../engine/util.js';

const mounts = new Map();
const INK = '#0c0c19';

function bezel(r, color) {
  const c = makeCanvas(2 * r + 1, 2 * r + 1), g = c.getContext('2d');
  const corner = Math.round(r * 0.6);
  for (let y = -r; y <= r; y++) {
    const x = r - Math.max(0, Math.abs(y) - (r - corner));
    g.fillStyle = INK;
    g.fillRect(r - x, y + r, x * 2 + 1, 1);
    if (Math.abs(y) >= r) continue;
    g.fillStyle = color;
    g.globalAlpha = y < 0 ? 0.6 : 0.32;
    g.fillRect(r - x + 1, y + r, x * 2 - 1, 1);
    g.globalAlpha = 1;
    if (Math.abs(y) >= r - 1) continue;
    g.fillStyle = INK;
    g.fillRect(r - x + 2, y + r, x * 2 - 3, 1);
    g.fillStyle = color;
    g.globalAlpha = y < -r / 2 ? 0.18 : y < r / 3 ? 0.1 : 0.05;
    g.fillRect(r - x + 3, y + r, x * 2 - 5, 1);
    g.globalAlpha = 1;
  }
  // Two bevels catch the light, and a small pin sits in each cardinal point.
  g.fillStyle = '#fff0c4';
  g.fillRect(r - 2, 1, 5, 1);
  g.fillRect(1, r - 2, 1, 3);
  g.fillStyle = color;
  g.fillRect(2 * r - 1, r - 1, 1, 3);
  g.fillRect(r - 2, 2 * r - 1, 5, 1);
  return c;
}

export function itemMount(ctx, cx, cy, radius, room, color) {
  const r = Math.min(radius, Math.floor((room - 1) / 2));
  if (r < 9) return;
  cx = Math.round(cx);
  cy = Math.round(cy);
  const key = r + color;
  if (!mounts.has(key)) mounts.set(key, bezel(r, color));
  ctx.drawImage(mounts.get(key), cx - r, cy - r);
  const w = Math.min(42, Math.floor((room - 1) / 2) - r);
  if (w < 10) return;
  const a = ctx.globalAlpha;
  ctx.fillStyle = color;
  for (const sign of [-1, 1]) {
    const edge = cx + sign * (r + 2), pin = edge + sign * (w - 4);
    ctx.globalAlpha = a * 0.45;
    ctx.fillRect(edge, cy, sign * (w - 6), 1);
    ctx.fillRect(edge, cy - 3, sign * Math.floor((w - 4) * .65), 1);
    ctx.fillRect(edge, cy + 3, sign * Math.floor((w - 4) * .4), 1);
    ctx.globalAlpha = a;
    ctx.fillRect(pin - 1, cy, 3, 1);
    ctx.fillRect(pin, cy - 1, 1, 3);
  }
}
