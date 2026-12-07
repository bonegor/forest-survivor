// Glacier faces are painted into the cached terrain chunks, in world coordinates. The wall's
// distance is the collision field's distance: snow cornices and blue ice never move its edge.
import { hash2 } from '../../engine/util.js';
import { TCHUNK, TMAX, sampleField } from './terrain.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Neighbouring glacial masses are irregular polygons in world space. Their snow caps stop at
// individual breaks in the rock, instead of following the valley as repeating contour ribbons.
// The nine seed points of a cell are cached; pixel shading only measures their planar distance.
const MASSES = new Map(), CW = 76, CH = 92;
let lastI = NaN, lastJ = NaN, lastMasses = null;
function massesAt(i, j) {
  if (i === lastI && j === lastJ) return lastMasses;
  const key = `${i},${j}`;
  let a = MASSES.get(key);
  if (!a) {
    a = [];
    for (let y = j - 1; y <= j + 1; y++) for (let x = i - 1; x <= i + 1; x++) {
      const r = hash2(x, y, 431), s = hash2(x, y, 433), t = hash2(x, y, 439);
      a.push({ x: (x + 0.15 + r * 0.7) * CW, y: (y + 0.15 + s * 0.7) * CH,
        r, s, t, snow: 2 + t * 24, tilt: (r - 0.5) * 0.65 });
    }
    if (MASSES.size > 256) MASSES.clear();
    MASSES.set(key, a);
  }
  lastI = i; lastJ = j; lastMasses = a;
  return a;
}

// A cliff's pixel at world (wx, wy), h px into the rock: the mass it lies in (massesAt) gives its
// snow shelf, facets, joints and grain; `ridge` (0 to 1, a slow noise) lifts or lowers the shelf.
export function glacierPixel(P, h, wx, wy, ridge) {
  const G = P.glacier;
  if (h < 1.4) return P.foot;
  // Shear the lattice so neither the mass joints nor their shelf tops align with chunk edges.
  const x = wx + wy * 0.19, y = wy;
  const masses = massesAt(Math.floor(x / CW), Math.floor(y / CH));
  let first = Infinity, second = Infinity, m = masses[0], dx = 0, dy = 0;
  for (const q of masses) {
    const ax = x - q.x, ay = (y - q.y) * 0.88, d = ax * ax + ay * ay;
    if (d < first) { second = first; first = d; m = q; dx = ax; dy = ay; }
    else if (d < second) second = d;
  }
  const joint = (second - first) / 130;
  // Each mass has its own tilted snow shelf, a broad underside and two large facets. A few
  // shelves hold much less snow, allowing the blue stone to break up the white shapes.
  const shelf = dy + dx * m.tilt + Math.abs(dx + 8) * 0.22 + (ridge - 0.5) * 3;
  const snowline = m.snow - (m.r < 0.2 ? 21 : 0);
  const sheltered = h > 10 + m.s * 12;
  // A small frost cluster on each block, with whole two-pixel grains and clear space between
  // them. Material detail stays local to the block; there is no screen-wide salt-and-pepper noise.
  const dustX = dx - (m.r - 0.5) * 31, dustY = dy + 8 - m.s * 15;
  const dusty = dustX * dustX * 0.7 + dustY * dustY < 230;
  const grain = dusty ? hash2(wx >> 1, wy >> 1, 479) : 1;
  if (sheltered && shelf < snowline) {
    // Chipped cornice: one or two asymmetric notches, not a row of repeated teeth.
    const notch = Math.abs(dx - (m.s - 0.5) * 37);
    if (shelf > snowline - 3.5 && notch < 2.2 && m.t < 0.7) return G.face[4];
    if (shelf > snowline - 2.2 && joint > 2) return G.frost;
    if (joint < 0.7 && shelf > snowline - 12) return G.snow[0];
    if (grain < 0.12) return G.snow[1];
    // A small wind-polished hollow and its rim, in a different position on each snow cap.
    const hx = dx + 5 - m.t * 19, hy = dy + 13 + m.r * 14;
    const hollow = Math.max(Math.abs(hx) * 0.7 + hy * 0.1, Math.abs(hy) * 0.95 - hx * 0.15);
    if (m.r > 0.62 && hollow < 9 + m.s * 6) return G.snow[2];
    if (dx > 12 + m.s * 9 || shelf > snowline - 7) return G.snow[1];
    return P.snow;
  }
  // Dark breaks are sparse hairlines. Snow sometimes bridges them; no parallel dark stripes
  // encircle the pass, and the exposed inner edge uses these same large crystalline planes.
  if (joint < 0.75) return G.crevice;
  if (joint < 1.7 && dx < 0) return G.face[4];
  const facet = dx + dy * (0.28 + m.r * 0.35);
  let tone = facet < -9 ? 4 : facet < 15 ? 3 : 2;
  if (dy > 29 + m.s * 8) tone--;
  if (h < 9) tone--;
  if (m.t > 0.76 && dy < 22) tone++;
  // One short fracture in a minority of masses, ending well before the next mass's joint.
  if (m.s < 0.38 && dy > 9 && dy < 31 && joint > 6 && Math.abs(dx - dy * 0.3 + m.r * 12) < 0.65) return G.face[1];
  // Short mineral bands wander independently from block to block and stop before its joint.
  // Their angles differ; no band continues around the corridor or repeats at a fixed interval.
  const band = dy + dx * (m.t - 0.4) * 0.8 - 13 - m.s * 18;
  if (joint > 3 && Math.abs(dx + m.r * 9) < 15 + m.s * 7) {
    if (Math.abs(band) < 0.65) return G.face[clamp(tone + 1, 1, 5)];
    if (m.r > 0.65 && Math.abs(band - 8 - dx * 0.25) < 0.55) return G.face[clamp(tone - 1, 1, 5)];
  }
  if (grain < 0.085 && joint > 3) return G.face[clamp(tone + 1, 1, 5)];
  return G.face[clamp(tone, 1, 5)];
}

// Small frozen air bubbles, occurring in little groups inside the ice instead of sparkling
// everywhere. Both the bubbles and their highlights remain fixed while the hero walks past.
export function iceBubble(wx, wy, seed) {
  const cx = Math.floor(wx / 17), cy = Math.floor(wy / 19);
  const r = hash2(cx, cy, seed + 107);
  if (r > 0.24) return 0;
  const x = wx - cx * 17 - 4 - Math.floor(r * 31);
  const y = wy - cy * 19 - 5 - Math.floor(hash2(cx, cy, seed + 109) * 8);
  const d = x * x + y * y;
  if (d >= 2 && d <= 5) return y <= 0 ? 2 : 1;
  return x === 4 && y === 4 ? 1 : 0;
}

// Branching angular fractures are local to each sheet, clipped to its real surface. Constructing
// these few strokes once per cached chunk keeps the ice calm and avoids noise-contour loops.
export function paintIceFractures(tc, px, P) {
  if (!tc.patch) return;
  const put = (wx, wy, color) => {
    const x = wx - tc.x0, y = wy - tc.y0;
    if (x < 0 || y < 0 || x >= TCHUNK || y >= TCHUNK) return;
    if (sampleField(tc, tc.patch, wx, wy, -TMAX) < 4 || sampleField(tc, tc.open, wx, wy, TMAX) < 0) return;
    px[y * TCHUNK + x] = color;
  };
  const stroke = (ax, ay, bx, by, light) => {
    const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)));
    for (let k = 0; k <= n; k++) {
      const t = n ? k / n : 0, x = Math.round(ax + (bx - ax) * t), y = Math.round(ay + (by - ay) * t);
      put(x, y, P.iceCrack);
      if (light) put(x + 1, y - 1, P.glacier.frost);
    }
  };
  for (const p of tc.patches) {
    const r = hash2(Math.round(p.x), Math.round(p.y), 191);
    const x = p.x + (r - 0.5) * p.r * 0.5, y = p.y + (hash2(p.i || 0, Math.round(p.x), 193) - 0.5) * p.r * 0.3;
    const angle = r * 6.28, arms = p.r > 45 ? 3 : 2;
    for (let arm = 0; arm < arms; arm++) {
      const a = angle + arm * (2.1 + r * 0.4), ca = Math.cos(a), sa = Math.sin(a);
      const mx = x + ca * p.r * 0.42, my = y + sa * p.r * 0.34;
      const ex = x + Math.cos(a + 0.35 - r * 0.6) * p.r * 1.1;
      const ey = y + Math.sin(a + 0.35 - r * 0.6) * p.r * 0.9;
      stroke(x, y, mx, my, arm === 0);
      stroke(mx, my, ex, ey, arm === 0);
      if (p.r > 35 && arm !== 1) stroke(mx, my, mx + Math.cos(a + 0.8) * p.r * 0.28, my + Math.sin(a + 0.8) * p.r * 0.25, false);
    }
  }
}
