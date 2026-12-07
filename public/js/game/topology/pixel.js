// Pixel helpers shared by the ground painters (darkwood.js paintChunk, game/topology), the crypts'
// tiles (dungeon.js) and the Fae Thread's sown circles: the Bayer dither, a packed colour's channels
// and blends, and a slow noise sampled on a chunk's 8 px grid.
// Pure: no canvas, so the Node tools paint as the game does.

import { TCHUNK } from './terrain.js';

// A 4 x 4 Bayer matrix in [-0.5, 0.5), read by world pixel: BAYER[((wy & 3) << 2) | (wx & 3)], so
// neighbouring chunks agree.
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);

// A packed colour's channels; an opaque colour packed from three, a colour mixed t of the way to d,
// one shaded by k. Each is a signed 32-bit number (the same bits a Uint32Array stores): a packed
// colour past 2^31 would be boxed each time one is handed back.
export const R = (c) => c & 255, G = (c) => (c >>> 8) & 255, B = (c) => (c >>> 16) & 255;
export const rgb = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
export const mix = (c, d, t) => rgb((R(c) + (R(d) - R(c)) * t) | 0, (G(c) + (G(d) - G(c)) * t) | 0, (B(c) + (B(d) - B(c)) * t) | 0);
export const shade = (c, k) => rgb((R(c) * k) | 0, (G(c) * k) | 0, (B(c) * k) | 0);

// A field on a chunk's 8 px grid (N8 x N8 points from its top left corner (x0, y0), fn(world x, world
// y) at each): the slow noise is worked out there and read between the points, never per pixel.
export const N8 = TCHUNK / 8 + 1;
export function grid8(x0, y0, fn) {
  const a = new Float32Array(N8 * N8);
  for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) a[j * N8 + i] = fn(x0 + i * 8, y0 + j * 8);
  return a;
}
