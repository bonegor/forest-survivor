// The horde keeps a little room: foes that overlap ease apart, a share of the overlap each moment
// (CROWD.rate a second), so a crowd spreads round the hero instead of piling into one heap, yet a
// press of them still squeezes together. The foes on the hero ease him off them too (CROWD.hero,
// Game.separate). Only foes push foes: they still pass through props and trees (monsters bump
// into nothing else), and a crypt's walls still hold its walkers (a Dungeon Run floor's horde
// goes through them, Enemy.walled). The lighter foe gives the more (def.mass; a champion
// weighs three times its kind); a boss, a lord or a prop doesn't budge, and a Wraith (ai 'phaser')
// drifts through everything.

import { SpatialGrid } from './grid.js';

export const CROWD = {
  rate: 9, // per second: the share of an overlap undone in 1/rate s (soft, not a wall)
  room: 1.3, // how far apart two foes want to stand, in their radii summed
  // The hero eases off the foes on him at `rate` a second too, but never faster than `most` px/s
  // (slower than any hero walks), so he can always walk out of a crowd, only slower.
  hero: { rate: 10, most: 40 },
};
// Foes up to SMALL across their radius share a fine grid: two of them that touch are always in
// the same cell or neighbouring ones. Bigger ones (an ogre, a champion brute) are few, and each
// looks round itself for whatever it touches.
const SMALL = 8;
const grid = new SpatialGrid(2 * SMALL * CROWD.room, 96, 96);
// From each cell, the neighbours still to be paired with it (steps across, down): every pair of
// cells is met once.
const AX = [1, -1, 0, 1], AY = [0, 1, 1, 1];
const small = [], big = [];
let firm = 0;
// While they are eased, the foes' places, radii, give and ids are worked on in typed arrays, the
// small ones first (by their index in the grid's lists), then the big ones, and their places are
// written back after: read off the foes pair by pair, a horde of 2,300 bunched on the hero costs
// some 20 ms and 9 MB of garbage a frame. The same pairs in the same
// order with the same sums: every foe ends where it did, to the last bit (frame-garbage.test.js).
let X, Y, R, G, ID, near;
grow(2048);

function grow(n) {
  X = new Float64Array(n);
  Y = new Float64Array(n);
  R = new Float64Array(n);
  G = new Float64Array(n);
  ID = new Float64Array(n);
  near = new Int32Array(n);
}

// How far a foe gives way: the inverse of its weight, 0 for one that never moves.
const give = (e) => (e.boss || e.lord || e.prop || e.sleeping || e.dormant ? 0 : 1 / ((e.def.mass || 1) * (e.elite ? 3 : 1)));

// Keep i's changing position in local variables for its whole turn. No neighbour list
// contains i itself. Every other foe's new position is visible to the next pair immediately.
function bump(i, first, end) {
  const x = X, y = Y, r = R, g = G, ids = near;
  const ri = r[i], ga = g[i], room = CROWD.room;
  let xi = x[i], yi = y[i];
  for (let k = first; k < end; k++) {
    const j = ids[k];
    let dx = x[j] - xi, dy = y[j] - yi;
    const rr = (ri + r[j]) * room, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) continue;
    const gb = g[j];
    if (ga + gb === 0) continue;
    let d = Math.sqrt(d2);
    // Two on the very same spot part along a line of their own (the same every time).
    if (d < 1e-3) {
      const t = ((ID[i] * 7919 + ID[j] * 104729) % 628) / 100;
      dx = Math.cos(t);
      dy = Math.sin(t);
      d = 1;
    }
    const push = ((rr - Math.min(d, rr)) * firm) / (ga + gb) / d;
    xi -= dx * push * ga;
    yi -= dy * push * ga;
    x[j] += dx * push * gb;
    y[j] += dy * push * gb;
  }
  x[i] = xi;
  y[i] = yi;
}

// Eases apart every pair of overlapping foes in `list` (the game's enemies), round (cx, cy), over dt.
export function jostle(list, cx, cy, dt) {
  firm = 1 - Math.exp(-CROWD.rate * dt);
  if (firm <= 0) return;
  small.length = big.length = 0;
  for (let k = 0; k < list.length; k++) {
    const e = list[k];
    if (e.dead || e.prop || e.def.ai === 'phaser') continue;
    (e.r > SMALL ? big : small).push(e);
  }
  const n = small.length, all = n + big.length;
  if (X.length < all) grow(all * 2);
  for (let k = 0; k < all; k++) {
    const e = k < n ? small[k] : big[k - n];
    X[k] = e.x;
    Y[k] = e.y;
    R[k] = e.r;
    G[k] = give(e);
    ID[k] = e.id;
  }
  grid.rebuild(small, cx, cy);
  const { head, next, cols, rows } = grid;
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const start = head[gy * cols + gx];
      if (start === -1) continue;
      // The same five linked lists were being walked once per occupant. Pack them once
      // per cell in grid order. Its kth occupant meets the suffix after k, exactly once.
      let end = 0;
      for (let j = start; j !== -1; j = next[j]) near[end++] = j;
      const own = end;
      for (let q = 0; q < 4; q++) {
        const x = gx + AX[q], y = gy + AY[q];
        if (x < 0 || x >= cols || y >= rows) continue;
        for (let j = head[y * cols + x]; j !== -1; j = next[j]) near[end++] = j;
      }
      for (let k = 0; k < own; k++) bump(near[k], k + 1, end);
    }
  }
  // A big one meets the other big ones, then the small ones in the cells round it (grid.query's
  // cells, in its order, round where it stands by then).
  const c = grid.cell;
  // Small neighbours use only the first n slots, leaving the big ones intact.
  for (let j = n; j < all; j++) near[j] = j;
  for (let i = n; i < all; i++) {
    bump(i, i + 1, all);
    const r = (R[i] + SMALL) * CROWD.room;
    let gx0 = Math.floor((X[i] - r) / c) - grid.ox, gx1 = Math.floor((X[i] + r) / c) - grid.ox;
    let gy0 = Math.floor((Y[i] - r) / c) - grid.oy, gy1 = Math.floor((Y[i] + r) / c) - grid.oy;
    if (gx1 < 0 || gy1 < 0 || gx0 >= cols || gy0 >= rows) continue;
    if (gx0 < 0) gx0 = 0;
    if (gy0 < 0) gy0 = 0;
    if (gx1 >= cols) gx1 = cols - 1;
    if (gy1 >= rows) gy1 = rows - 1;
    let end = 0;
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let j = head[gy * cols + gx]; j !== -1; j = next[j]) near[end++] = j;
      }
    }
    bump(i, 0, end);
  }
  for (let k = 0; k < all; k++) {
    const e = k < n ? small[k] : big[k - n];
    e.x = X[k];
    e.y = Y[k];
  }
}
