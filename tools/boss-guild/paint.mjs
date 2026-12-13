// Offline only. One cell is one world pixel. A source number travels through
// the rig in place of its colour, so every original joint and hit edge survives.
import { packedPalette } from '../../public/js/art/palette.js';
import { hexPack } from '../../public/js/engine/pixels.js';
import { rigFrames, packRig } from '../boss-art/build.mjs';

// The engine keys its glowing rims off the exact auto-outline colour. These
// are painted interior seams, not automatic outlines.
const ink = hexPack('#151225') >>> 0;
const palette = { ...packedPalette(), k: ink };
const size = 128; // Atlas cells have two texels per world pixel.
const indexMask = size * size - 1;
const median = values => values.sort((a, b) => a - b)[values.length >> 1];

// The small internal accents brighten as the blow is prepared and subside
// during recovery. The simulation owns the release clock.
function charge(poses, n) {
  for (const [name, seq] of Object.entries(poses)) {
    const i = seq.indexOf(n);
    if (i < 0) continue;
    if (name === 'dash') return 2;
    if (name === 'charge' || name.endsWith('Wind')) return i < seq.length / 2 ? 1 : 2;
    if (name === 'slam' || name === 'nova') {
      if (i < 9 || i > 20) return 0;
      return i >= 14 && i <= 18 ? 2 : 1;
    }
    if (['recover', 'summon', 'volley'].includes(name)) return i < 3 ? 2 : i < 6 ? 1 : 0;
  }
  return 0;
}

// Stable, deliberately chunky head stamps. Faces move by the median
// displacement of their own patch, so two eyes stay separated as a brow
// nods across half a pixel. An arm passing in front still occludes the face.
function portrait(pixels, coords, width, art, tone) {
  const { x, y, rows } = art, xc = x + rows[0].length / 2, yc = y + rows.length / 2;
  const dx = [], dy = [];
  for (let i = 0; i < coords.length; i++) {
    const cell = coords[i];
    if (!cell) continue;
    const u = (cell % size) / 2, v = Math.floor(cell / size) / 2;
    if (Math.abs(u - xc) > 4 || Math.abs(v - yc) > 4) continue;
    dx.push(i % width - u);
    dy.push(Math.floor(i / width) - v);
  }
  if (!dx.length) throw Error('Missing head anchor');
  const left = Math.round(x + median(dx)), top = Math.round(y + median(dy));
  for (const [j, row] of rows.entries()) {
    for (let k = 0; k < row.length; k++) {
      const i = (top + j) * width + left + k, cell = coords[i];
      if (!cell || !pixels[i] || row[k] === '.') continue;
      const u = (cell % size) / 2, v = Math.floor(cell / size) / 2;
      if (Math.abs(u - x - k) > 3 || Math.abs(v - y - j) > 3) continue;
      pixels[i] = tone(row[k]);
    }
  }
}

function paint(frame, paintAt, art, level) {
  const { w, h, d } = frame, width = w / 2;
  const coords = new Uint16Array(w * h / 4), pixels = new Uint32Array(coords.length);
  const tone = key => {
    const shade = art.lights?.[key]?.[level] || key;
    if (!palette[shade]) throw Error('Missing material ' + shade);
    return palette[shade];
  };
  // Sample the dominant source material once for each two-by-two cell.
  for (let i = 0; i < pixels.length; i++) {
    const start = 2 * (i % width) + Math.floor(i / width) * 2 * w;
    const cell = [d[start], d[start + 1], d[start + w], d[start + w + 1]];
    let count = 0;
    for (const p of cell) {
      if (!p) continue;
      const c = paintAt[p & indexMask];
      let votes = 0;
      for (const q of cell) if (q && c === paintAt[q & indexMask]) votes++;
      if (votes > count) {
        coords[i] = p & indexMask;
        count = votes;
        pixels[i] = typeof c === 'number' ? c : tone(c);
      }
    }
  }
  portrait(pixels, coords, width, art.face, tone);
  const out = new Uint32Array(d.length);
  for (let i = 0; i < pixels.length; i++) {
    if (!pixels[i]) continue;
    const start = 2 * (i % width) + Math.floor(i / width) * 2 * w;
    // Keep fine chains and stems when they cannot spare an outline pixel.
    const filled = [i - 1, i + 1, i - width, i + width].filter(j => pixels[j]);
    const edge = filled.length < 4 && filled.some(j => pixels[j - 1] && pixels[j + 1] && pixels[j - width] && pixels[j + width]);
    const c = edge ? ink : pixels[i];
    for (const j of [start, start + 1, start + w, start + w + 1]) if (d[j]) out[j] = c;
  }
  return { w, h, d: out };
}

export async function buildRig(id, src, art) {
  // Retain the game's own hand-plotted limb facets and grip shapes under the
  // new native costume designs. The atlas supplies geometry only.
  if (src.w !== size || src.h !== size) throw Error('Unexpected rig dimensions for ' + id);
  const { default: planes } = await import('../boss-chunky/' + id + '.mjs');
  const base = planes(src);
  const paintAt = Array.from(base, c => c === packedPalette().k ? ink : c);
  for (const [x, y, ...rows] of art.costume) {
    for (const [j, row] of rows.entries()) for (let k = 0; k < row.length; k++) {
      if (row[k] === '.') continue;
      const p = 2 * (y + j) * src.w + 2 * (x + k);
      for (const i of [p, p + 1, p + src.w, p + src.w + 1]) paintAt[i] = row[k];
    }
  }
  const d = src.d.map((p, i) => p ? 0xff000000 | i : 0);
  const { frames, meta } = rigFrames(id, { ...src, d });
  return packRig(frames.map((frame, i) => paint(frame, paintAt, art, charge(meta.poses, i))), meta);
}
