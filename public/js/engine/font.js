// Bitmap text rendering with outlines, drop shadows and per-row gradients.
// Rendered strings are cached as small canvases and blitted.

import { GLYPHS, BOLD } from './fontdata.js';
import PIXTURA from '../../assets/ui/pixtura12.js';
import JACQUARD24 from '../../assets/ui/jacquard24.js';
import JACQUARD12 from '../../assets/ui/jacquard12.js';
import * as px from './pixels.js';
import { bufToCanvas } from './sprites.js';

const GLYPH_H_ = 9;
export const GLYPH_H = GLYPH_H_;

// A glyph: its rows ('#' inked), its ink's width w, where the ink starts from the pen (x0) and
// how far the pen then moves (adv).
function parseFont(src) {
  const f = {};
  for (const [ch, s] of Object.entries(src)) {
    const rows = s.split('/');
    f[ch] = { w: rows[0].length, x0: 0, adv: rows[0].length + 1, rows };
  }
  return f;
}
function parsePixtura(src) {
  const f = {};
  for (const [ch, g] of Object.entries(src.glyphs)) {
    const rows = g.rows.split('/');
    f[ch] = { w: rows[0].length, x0: g.x0, adv: g.adv, rows };
  }
  return f;
}
// h: the glyph box's height; cap: the rows a gradient spreads over; lead: room on the left for
// ink that reaches back past the pen (Pixtura's capitals). The blackletters are for titles, in
// mixed case, as their capitals alone don't read: 'gothic' is Pixtura12, 'title' Jacquard 24
// (the logo) and 'heading' Jacquard 12 (screen titles, and the panels' plates: Pixtura's own
// capitals misread there at 12 high, U as V, N as ll).
const FONTS = {
  normal: { g: parseFont(GLYPHS), h: GLYPH_H_, cap: 7, lead: 0 },
  bold: { g: parseFont(BOLD), h: GLYPH_H_, cap: 7, lead: 0 },
  gothic: { g: parsePixtura(PIXTURA), h: PIXTURA.h, cap: PIXTURA.ascent, lead: 1 },
  title: { g: parsePixtura(JACQUARD24), h: JACQUARD24.h, cap: JACQUARD24.ascent, lead: 0 },
  heading: { g: parsePixtura(JACQUARD12), h: JACQUARD12.h, cap: JACQUARD12.ascent, lead: 0 },
};
const GOTHIC_SWAP = { '—': '-', '–': '-' };
// Characters the bundled bitmap faces lack, each drawn as its nearest glyph where a face lacks it
// (else it would print '?'): the transliteration accents, the dashes ('1–6'), the curly quotes
// ('Nanni’s') and the minus sign ('−8%').
const NAME_SWAP = { 'ā': 'a', 'ṣ': 's', 'Ā': 'A', 'Ṣ': 'S', '–': '-', '—': '-', '’': "'", '‘': "'", '“': '"', '”': '"', '−': '-' };

function glyph(ch, font) {
  if (!FONTS[font].g[ch]) ch = NAME_SWAP[ch] || ch;
  if (font !== 'normal' && font !== 'bold') return FONTS[font].g[GOTHIC_SWAP[ch] || ch] || FONTS[font].g['?'];
  return FONTS[font].g[ch] || FONTS.normal.g[ch] || FONTS.normal.g['?'];
}

export function textWidth(str, font = 'normal') {
  let w = 0, last = null;
  for (const ch of str) {
    last = glyph(ch, font);
    w += last.adv;
  }
  return last ? Math.max(0, w - last.adv + last.x0 + last.w) : 0;
}

// A line without its {highlight} marks, which take no width.
export const stripMarkup = (s) => String(s).replace(/[{}]/g, '');

// Text cut to w px with an ellipsis, whole when it fits.
export function fitText(str, w, font = 'normal') {
  let s = String(str);
  if (textWidth(s, font) <= w) return s;
  while (s.length > 1 && textWidth(s + '…', font) > w) s = s.slice(0, -1);
  return s + '…';
}

// fitText for a line that may hold {highlight} marks (drawn by drawRich): measured without them.
export function fitRich(str, w, font = 'normal') {
  let s = String(str);
  if (textWidth(stripMarkup(s), font) <= w) return s;
  while (s.length > 1 && textWidth(stripMarkup(s) + '…', font) > w) s = s.slice(0, -1);
  return s + '…';
}

// The rows a font's capitals take.
export const capHeight = (font = 'normal') => FONTS[font].cap;

const cache = new Map();
const CACHE_MAX = 1200;
const OUTLINE = '#181425';

function colorAt(color, row, cap = 7) {
  if (!Array.isArray(color)) return color;
  // Spread the gradient over the cap height (rows 0-6 of the 5x7 font).
  const r = Math.max(0, Math.min(row, cap - 1));
  return color[Math.min(color.length - 1, Math.floor((r / cap) * color.length))];
}

export function textCanvas(str, color = '#ffffff', outline = OUTLINE, shadow = null, font = 'normal') {
  const key = `${font}|${color}|${outline}|${shadow}|${str}`;
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const c = bufToCanvas(textBuf(str, color, outline, shadow, font));
  cache.set(key, c);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return c;
}

// The pixels textCanvas shows (a pixel buffer, pixels.js), made anew.
export function textBuf(str, color = '#ffffff', outline = OUTLINE, shadow = null, font = 'normal') {
  const pad = outline ? 1 : 0, F = FONTS[font];
  const { w, h, mask } = textMask(str, font, pad, shadow ? 1 : 0);
  const buf = px.makeBuf(w, h);
  const ring = new Uint8Array(w * h);
  if (outline) {
    for (let y = 0; y < h; y++) {
      for (let xx = 0; xx < w; xx++) {
        if (mask[y * w + xx]) continue;
        let on = false;
        for (let dy = -1; dy <= 1 && !on; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = xx + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < w && ny < h && mask[ny * w + nx]) { on = true; break; }
          }
        }
        if (on) ring[y * w + xx] = 1;
      }
    }
  }
  if (shadow) {
    const sc = px.hexPack(shadow);
    for (let y = h - 2; y >= 0; y--) {
      for (let xx = 0; xx < w; xx++) if (mask[y * w + xx] || ring[y * w + xx]) buf.d[(y + 1) * w + xx] = sc;
    }
  }
  if (outline) {
    const oc = px.hexPack(outline);
    for (let i = 0; i < ring.length; i++) if (ring[i]) buf.d[i] = oc;
  }
  const rowColors = [];
  for (let y = 0; y < h; y++) rowColors.push(px.hexPack(colorAt(color, y - pad, F.cap)));
  for (let y = 0; y < h; y++) {
    for (let xx = 0; xx < w; xx++) if (mask[y * w + xx]) buf.d[y * w + xx] = rowColors[y];
  }
  return buf;
}

// Text painted anew many times a second (the damage numbers: a crit changes colour 16 times a
// second, a merged hit changes the string) is painted from layers made once rather than as a new
// canvas from textCanvas each time: the bold font's digits and signs (DIGITS), each one's ink and
// its outline ring round it, by char code. x counts from one pixel left of the glyph's pen, y down
// the outlined box. All the glyphs' shadows, then all their outlines, then all their fills
// (paintDigits) is textCanvas's order, so the pixels are its very own (numbers.test.js).
const DIGITS = '0123456789+-';
const DIGIT = [];
for (const ch of DIGITS) {
  const g = FONTS.bold.g[ch], W = g.x0 + g.w + 2, H = FONTS.bold.h + 2;
  const m = new Uint8Array(W * H), ink = [], ring = [];
  for (let gy = 0; gy < g.rows.length; gy++) {
    for (let gx = 0; gx < g.w; gx++) if (g.rows[gy][gx] === '#') m[(gy + 1) * W + g.x0 + gx + 1] = 1;
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (m[y * W + x]) {
        ink.push(x, y);
        continue;
      }
      let on = false;
      for (let dy = -1; dy <= 1 && !on; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && m[ny * W + nx]) { on = true; break; }
        }
      }
      if (on) ring.push(x, y);
    }
  }
  DIGIT[ch.charCodeAt(0)] = { adv: g.adv, end: g.x0 + g.w, ink: Uint8Array.from(ink), ring: Uint8Array.from(ring) };
}

// The colours of an outlined string of DIGITS in the bold font, as textCanvas would paint it: each
// row's fill, the outline and the shadow (0: none); and its height.
export function digitLayers(color, outline = OUTLINE, shadow = null) {
  const F = FONTS.bold, h = F.h + 2 + (shadow ? 1 : 0), fill = new Uint32Array(h);
  for (let y = 0; y < h; y++) fill[y] = px.hexPack(colorAt(color, y - 1, F.cap));
  return { h, fill, edge: px.hexPack(outline), shadow: shadow ? px.hexPack(shadow) : 0 };
}

// The width of str outlined in the bold font (textCanvas's), or 0 if it isn't all DIGITS.
export function digitsWidth(str) {
  let w = 0, last = null;
  for (let i = 0; i < str.length; i++) {
    last = DIGIT[str.charCodeAt(i)];
    if (!last) return 0;
    w += last.adv;
  }
  return last ? w - last.adv + last.end + 2 : 0;
}

// Paints str (all DIGITS) in layers L (digitLayers) onto the clear pixels d, a row `stride` wide,
// its top-left at index `at`: every glyph's shadow (its ink and ring, a row down), then every
// outline, then every fill.
export function paintDigits(str, L, d, stride, at = 0) {
  if (L.shadow) {
    for (let i = 0, x0 = at + stride; i < str.length; i++) {
      const g = DIGIT[str.charCodeAt(i)];
      put(g.ink, d, stride, x0, L.shadow);
      put(g.ring, d, stride, x0, L.shadow);
      x0 += g.adv;
    }
  }
  for (let i = 0, x0 = at; i < str.length; i++) {
    const g = DIGIT[str.charCodeAt(i)];
    put(g.ring, d, stride, x0, L.edge);
    x0 += g.adv;
  }
  for (let i = 0, x0 = at; i < str.length; i++) {
    const g = DIGIT[str.charCodeAt(i)], P = g.ink;
    for (let k = 0; k < P.length; k += 2) d[x0 + P[k + 1] * stride + P[k]] = L.fill[P[k + 1]];
    x0 += g.adv;
  }
}

function put(P, d, stride, x0, c) {
  for (let k = 0; k < P.length; k += 2) d[x0 + P[k + 1] * stride + P[k]] = c;
}

// The inked pixels of str (1s), with pad clear pixels round it and extra more below.
export function textMask(str, font = 'normal', pad = 0, extra = 0) {
  const F = FONTS[font];
  const w = Math.max(1, textWidth(str, font)) + pad * 2 + F.lead, h = F.h + pad * 2 + extra;
  const mask = new Uint8Array(w * h);
  let x = pad + F.lead;
  for (const ch of str) {
    const g = glyph(ch, font);
    for (let gy = 0; gy < g.rows.length; gy++) {
      const row = g.rows[gy];
      for (let gx = 0; gx < g.w; gx++) {
        const mx = x + g.x0 + gx;
        if (row[gx] === '#' && mx >= 0 && mx < w) mask[(gy + pad) * w + mx] = 1;
      }
    }
    x += g.adv;
  }
  return { w, h, mask };
}

// Draws at 1:1 on a pixel canvas (UI). (x, y) is the top-left of the glyph box.
export function drawText(ctx, str, x, y, opts = {}) {
  const { color = '#ffffff', outline = OUTLINE, shadow = null, align = 'left', font = 'normal' } = opts;
  if (!str) return 0;
  const c = textCanvas(String(str), color, outline, shadow, font);
  const pad = outline ? 1 : 0, lead = FONTS[font].lead, tw = c.width - pad * 2 - lead;
  let dx = x - pad - lead;
  if (align === 'center') dx = Math.round(x - tw / 2) - pad - lead;
  else if (align === 'right') dx = x - tw - pad - lead;
  ctx.drawImage(c, Math.round(dx), Math.round(y - pad));
  return tw;
}

// Word wrap; understands {highlight} markup (braces don't count as width).
export function wrapText(str, maxW, font = 'normal') {
  const lines = [];
  for (const para of String(str).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? line + ' ' + word : word;
      if (line && textWidth(stripMarkup(test), font) > maxW) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    lines.push(line);
  }
  // Re-balance braces so each line is self-contained.
  let open = false;
  return lines.map((l) => {
    let out = open ? '{' + l : l;
    for (const ch of l) {
      if (ch === '{') open = true;
      else if (ch === '}') open = false;
    }
    if (open) out += '}';
    return out;
  });
}

// Text with {highlighted} spans.
export function drawRich(ctx, str, x, y, opts = {}) {
  const { color = '#c0cbdc', hi = '#feae34', align = 'left' } = opts;
  const parts = String(str).split(/([{}])/);
  let total = textWidth(stripMarkup(str));
  let cx = align === 'center' ? Math.round(x - total / 2) : align === 'right' ? x - total : x;
  let inHi = false;
  for (const p of parts) {
    if (p === '{') { inHi = true; continue; }
    if (p === '}') { inHi = false; continue; }
    if (!p) continue;
    const w = drawText(ctx, p, cx, y, { ...opts, align: 'left', color: inHi ? hi : color });
    cx += w + 1;
  }
  return total;
}
