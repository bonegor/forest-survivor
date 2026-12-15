// Every part is drawn relative to the contact point under the boots.
// Allow room for the merchant's lash, the longest staff and the fall.
import { makeBuf } from '../../engine/pixels.js';
import { packedPalette } from '../palette.js';

export const W = 80, H = 64, X = W / 2, Y = 56;
const pal = packedPalette();

// Numbers in a pattern are the cloth and trim ramps, punctuation the hair.
// Resolve the ramps once, including when a ramp itself uses olive keys 1–4.
export function dyes(cloth, trim, hair) {
  const keys = '0123456789!@$%';
  const colors = { ...pal };
  for (const [i, key] of [...(cloth + trim + hair)].entries()) colors[keys[i]] = pal[key];
  return colors;
}

export function sheet(colors) {
  const buf = makeBuf(W, H), data = buf.d;
  function dot(x, y, key) {
    data[(Y + Math.round(y)) * W + X + Math.round(x)] = colors[key];
  }
  function stamp(x, y, rows) {
    const start = (Y + Math.round(y)) * W + X + Math.round(x);
    for (let row = 0, at = start; row < rows.length; row++, at += W) {
      const pattern = rows[row];
      for (let i = 0; i < pattern.length; i++) {
        const key = pattern[i];
        if (key !== '.') data[at + i] = colors[key];
      }
    }
  }
  function line(x, y, x1, y1, key, width = 1) {
    x = Math.round(x); y = Math.round(y); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = x1 - x, dy = y1 - y, count = Math.max(1, Math.abs(dx), Math.abs(dy));
    const r = Math.floor(width / 2);
    for (let step = 0; step <= count; step++) {
      const left = Math.round(x + dx * step / count) - r;
      const top = Math.round(y + dy * step / count) - r;
      for (let j = 0; j < width; j++) {
        const i = (top + Y + j) * W + left + X;
        if (width === 1) data[i] = colors[key];
        else data.fill(colors[key], i, i + width);
      }
    }
  }
  function path(points, key, width) {
    for (let i = 1; i < points.length; i++) line(...points[i - 1], ...points[i], key, width);
  }
  // Stroke once at the silhouette. The parts use their own occlusion lines.
  function finish() {
    const out = data.slice();
    for (let i = W; i < data.length - W; i++) {
      if (!data[i] && (data[i - 1] || data[i + 1] || data[i - W] || data[i + W])) out[i] = pal.k;
    }
    buf.d = out;
    return buf;
  }
  return { dot, line, path, stamp, finish };
}
