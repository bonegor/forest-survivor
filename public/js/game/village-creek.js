// The strip of forest above the north wall is most visible on portrait displays.
// The same bends place the water, keep trunks out of it and steer the reflections.
import { hash2 } from '../engine/util.js';
import { hexPack } from '../engine/pixels.js';

const bend = x => Math.round(-54 + 10 * Math.sin(x / 53) + 4 * Math.sin(x / 21));
const bank = x => Math.round(14 + 3 * Math.cos(x / 39) + 2 * Math.cos(x / 11));
const water = ['#102839', '#163b50', '#1d5166', '#27667a', '#3f8991', '#69b9b3'].map(c => hexPack(c));
const shore = ['#112736', '#254249', '#3a5550', '#41775d', '#65924e'].map(c => hexPack(c));
const wood = ['#201b2a', '#472c2e', '#744335', '#95563a', '#b7774b', '#d99961', '#f7cd8b'].map(c => hexPack(c));
const HALF = 21;

export function byCreek(x, y) {
  return y < 0 && Math.abs(y - bend(x)) < bank(x) + 3;
}

export function paintCreek(px, w, mx, my, roadX) {
  for (let x = 0; x < w; x++) {
    const center = my + bend(x - mx), radius = bank(x - mx);
    for (let dy = -radius - 5; dy <= radius + 5; dy++) {
      const y = center + dy, i = y * w + x, fleck = hash2(x, y, 65);
      const d = radius - Math.abs(dy) + Math.floor(2 * fleck);
      if (d < -4) continue;
      if (d < 1) {
        px[i] = shore[d === 0 ? 0 : d === -1 ? 1 : d === -2 ? 2 : 3];
      } else {
        // Long, broken brush strokes across the current. Rocks shade the far bank.
        const k = hash2(Math.floor((x + y * 7) / 10), y, 101);
        const dark = dy < 0 && d < 5 + hash2(x >> 2, 0, 12) * 3;
        const base = dark ? 0 : d < 4 ? 3 : d < 8 ? 2 : 1;
        px[i] = water[base + (k > 0.96 ? 2 : k > 0.6 ? 1 : 0)];
      }
    }
  }
  for (let x = 9; x < w - 12; x += 17) {
    const near = hash2(x, 0, 32) < 0.5 ? 1 : -1;
    const y = my + bend(x - mx) + near * bank(x - mx);
    // Reeds along the bank, little rafts of lily pads towards the shallows.
    for (let j = 0; j < 5; j++) {
      const h = Math.round(2 + hash2(x, j, 6) * 6);
      for (let n = 0; n < h; n++) px[(y - n) * w + x + 2 * j] = shore[n === h - 1 ? 4 : n < 3 ? 2 : 3];
    }
    if (hash2(x, y, 72) < 0.54) continue;
    for (let j = 0; j < 3; j++) {
      const at = (y - near * (6 + j * 2)) * w + x - j * 4;
      px.fill(water[0], at + w - 1, at + w + 4);
      px.fill(shore[3], at - 1, at + 4);
      px.fill(shore[4], at - w, at - w + 3);
      px[at + 2] = water[1];
      if (!j) {
        px[at - w] = hexPack('#f18fbd');
        px[at - 2 * w + 1] = hexPack('#ffe5c7');
        px[at - w + 2] = hexPack('#ca659d');
      }
    }
  }
  if (roadX != null) bridge(px, w, mx + roadX, my + bend(roadX));
}

// Span both banks with transverse oak planks and two low, studded rails.
// Bake the bridge after the reeds, in the same pixels as the road.
function bridge(px, w, cx, cy) {
  const set = (x, y, ink) => { px[(cy + y) * w + cx + x] = wood[ink]; };
  for (let y = -29; y <= 30; y++) {
    const plank = Math.floor((y + 29) / 5), edge = (y + 29) % 5;
    for (let x = -HALF; x <= HALF; x++) {
      const d = HALF - Math.abs(x);
      const grain = hash2(x >> 2, y, 65) + hash2(0, plank, 77);
      const shade = d < 4 || (x < 0 && d < 7);
      const tone = (grain > 1.4 ? 4 : grain < 0.6 ? 2 : 3) - Number(shade);
      set(x, y, !d || !edge ? 0 : edge === 1 ? tone + 1 : tone);
      if (d === 5 && edge === 3) set(x, y, 6);
    }
  }
  for (const x of [1 - HALF, HALF - 1]) {
    for (let y = -31; y <= 28; y++) {
      set(x - 1, y, 5);
      set(x, y, 3);
      set(x + 1, y, 1);
    }
    for (let y = -30; y <= 30; y += 12) {
      for (let i = -2; i <= 2; i++) {
        set(x + i, y, 0);
        for (let j = -5; j < 0; j++) set(x + i, y + j,
          Math.abs(i) === 2 || j === -5 ? 0 : j === -4 ? 6 : j === -3 ? 4 : i < 0 ? 3 : 1);
      }
    }
  }
}

export function drawRipples(ctx, c, t, mx, my, roadX) {
  if (c.y > my - 20 || c.y + c.H < my - 90) return;
  const S = c.S;
  for (let i = Math.floor((c.x - mx) / 8) - 1; i < (c.x + c.W - mx) / 8; i++) {
    const phase = hash2(i, 0, 39), age = (phase + t * 0.37) % 1;
    const x = i * 8 + Math.floor(age * 7), y = bend(x) + Math.round(hash2(i, 0, 82) * 12 - 6);
    if (roadX != null && x >= roadX - HALF - 6 && x <= roadX + HALF + 2) continue;
    const left = Math.round((mx + x - c.x) * S), top = Math.round((my + y - c.y) * S);
    const shine = Math.sin(Math.PI * age);
    ctx.fillStyle = phase > 0.6 ? '#bde7e2' : '#7bcbce';
    ctx.globalAlpha = 0.75 * shine;
    ctx.fillRect(left, top, Math.ceil(5 * shine) * S, S);
    if (phase > 0.6 && shine > 0.95) ctx.fillRect(left + 2 * S, top - S, S, 3 * S);
  }
  ctx.globalAlpha = 1;
}
