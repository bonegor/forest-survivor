// A packed charge can have dozens of bodies on the same few pixels. Draw the front
// ranks, keeping the simulation, targeting grid, contact damage and drops untouched.
// The grid is anchored in world space. A pan, shake or change of zoom can't reshuffle it.
import { NIGHT_PAD } from '../engine/sprites.js';
import { HOVER } from './enemies.js';

const CELL = 4;
const PAD = 128;
let cover = new Uint8Array(0);
let heads = new Int32Array(0), links = new Int32Array(0), depth = new Float64Array(0);
const actors = [];

// The list contains many differently shaped objects. Read y once per object, distributing
// the sort into half-pixel bands. Within a band compare the actual depths, preserving
// insertion order at equal y (including the hero). Far-off shrines share the end bands.
export function sortRanks(list, cam) {
  const bands = Math.ceil((cam.H + 2 * PAD) * 2);
  if (heads.length < bands) heads = new Int32Array(bands);
  if (links.length < list.length) {
    links = new Int32Array(list.length * 2);
    depth = new Float64Array(links.length);
  }
  const head = heads, next = links, ys = depth, base = cam.y - PAD;
  head.fill(-1, 0, bands);
  for (let i = list.length - 1; i >= 0; i--) {
    const o = list[i], y = o.y;
    actors[i] = o;
    ys[i] = y;
    const row = Math.min(bands - 1, Math.max(0, Math.floor((y - base) * 2)));
    let j = head[row], prev = -1;
    while (j !== -1 && ys[j] < y) {
      prev = j;
      j = next[j];
    }
    if (prev === -1) head[row] = i;
    else next[prev] = i;
    next[i] = j;
  }
  let k = 0;
  for (let row = 0; row < bands; row++) {
    for (let i = head[row]; i !== -1; i = next[i]) {
      list[k++] = actors[i];
      actors[i] = null;
    }
  }
}

// Only a walking, overlapping rank can be folded into the one ahead. Never hide a
// warning, charge, named monster, marked target, stolen gem or arrival. Shaking a
// monster rolls a draw-time die, so it must also stay in the list for seeded games.
function ordinary(e) {
  return e.state === 'move' && !e.elite && !e.shake && !e.speech && !e.ate && !e.sealed &&
    e.def.ai !== 'flee' && !(e.brandT > 0 || e.curseT > 0 || e.confuseT > 0);
}

// A y-sorted draw list, including scenery, allies and the hero. Only called for
// large crowds. Five samples cover the head, shoulders, chest and feet. A lone
// overlapping edge mustn't remove a whole figure. Translucent spirits can cover
// one another in a stack but never screen an opaque monster.
export function frontRanks(list, cam) {
  const xBase = Math.floor((cam.x - PAD) / CELL), yBase = Math.floor((cam.y - PAD) / CELL);
  const cols = Math.ceil((cam.W + PAD * 2) / CELL) + 2;
  const rows = Math.ceil((cam.H + PAD * 2) / CELL) + 2;
  const area = cols * rows;
  if (cover.length < area) cover = new Uint8Array(area);
  else cover.fill(0, 0, area);
  const mask = cover;
  const edge = 3 + 2 / cam.S; // feet, shadow and pixel rounding
  const x0 = cam.x - edge, x1 = cam.x + cam.W + edge;
  const y0 = cam.y - edge, y1 = cam.y + cam.H + edge;
  let to = list.length;
  for (let i = to - 1; i >= 0; i--) {
    const e = list[i];
    if (e.def && !e.minion && !e.prop && !e.boss && !e.lord && e.spawnT <= 0) {
      const x = e.x, y = e.y - 0.5 * e.h - (e.def.fly ? HOVER.up : 0);
      const rx = 0.32 * (e.spr.body ? e.spr.body[0] : e.spr.w) * e.drawScale, ry = 0.32 * e.h;
      const l = Math.floor((x - rx) / CELL) - xBase, r = Math.floor((x + rx) / CELL) - xBase;
      const top = Math.floor((y - ry) / CELL) - yBase, bot = Math.floor((y + ry) / CELL) - yBase;
      if (l >= 0 && top >= 0 && r < cols && bot < rows) {
        const mx = Math.floor(x / CELL) - xBase, row = (Math.floor(y / CELL) - yBase) * cols;
        const bit = e.alpha < 1 ? 2 : 1;
        if ((mask[top * cols + mx] & mask[row + l] & mask[row + r] & mask[row + mx] &
          mask[bot * cols + mx] & bit) && ordinary(e)) {
          e._rect = null;
          continue;
        }
        const ink = bit === 1 ? 3 : 2;
        for (let row = top * cols; row <= bot * cols; row += cols) {
          for (let j = row + l; j <= row + r; j++) mask[j] |= ink;
        }
      }
      // A walker gathered in the outer margin can cover another rank. Keep
      // its coverage above, but skip all its passes if even the widest
      // frame, shadow and night rim miss the screen. Enemy.resize bounds
      // the body including hover and squash. The rim stretches up to 1.4x.
      if ((x < x0 || x > x1 || e.y < y0 || e.y > y1) && ordinary(e)) {
        const unit = e.drawScale;
        const radius = Math.max(e.reach, e.spr.w * unit / 2, e.spr.below * unit * 1.12) + NIGHT_PAD * 1.4 * unit;
        if (x + radius < x0 || x - radius > x1 || e.y + radius < y0 || e.y - radius > y1) {
          e._rect = null;
          continue;
        }
      }
    }
    list[--to] = e;
  }
  if (to) {
    list.copyWithin(0, to);
    list.length -= to;
  }
}
