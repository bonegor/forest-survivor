// How game/topology's ground is painted: after darkwood.js paintChunk has painted a chunk's ground,
// roads, tufts and pebbles, this overpaints what the terrain makes of it, from the very fields that
// hold the hero (topology/terrain.js), so the edge seen is the edge felt. Each look's terrain has a
// painter by its `style`:
//   'drystone' the Sunscorch's ranges in dry stone (topology/stone.js), its quicksand and oases here;
//   'glacier'  the Frostfell's cliffs of snow-capped ice masses and its ice sheets (topology/glacier.js);
//   'abyss'    the Abyss's floor, every pixel of it (topology/abyss.js);
// and the Bloomvale's quilt of flower fields (topology/paint-quilt.js), by its topology.
// Pure, on packed pixels as paintChunk: slow noise on an 8 px grid per chunk, never a noise call per
// pixel. The palettes are the look's own (look.terrain, biomes/<look>.js).

import { fbm } from '../../engine/util.js';
import { TN, TMAX, TCHUNK, SURFACE } from './terrain.js';
import { paintStone, groundRows as stoneRows } from './stone.js';
import { paintQuilt } from './paint-quilt.js';
import { paintAbyss } from './abyss.js';
import { glacierPixel, iceBubble, paintIceFractures } from './glacier.js';

// The rows of a chunk whose ground below must be painted, [a, b), for darkwood.js paintChunk (its
// `rows`), or null for all of them. Where a look's terrain paints over every pixel of a row, the ground
// there would never be seen:
//   the Abyss's floor (topology/abyss.js) paints every pixel of its chunks: none;
//   the Sunscorch's dry-stone ranges (topology/stone.js) every pixel above the top range's face and
//     below the bottom range's: the rows between;
//   the Bloomvale's quilt (topology/paint-quilt.js) every pixel but its plazas' and walks' cuts: the
//     rows those span, none in most chunks.
// Every other look's terrain keeps the ground it paints over at its edges, so it gets all of it.
export function groundRows(tc, look, topo) {
  if (!tc || !tc.any || !look.terrain) return null;
  if (look.terrain.style === 'abyss') return [0, 0];
  if (look.terrain.style === 'drystone') return stoneRows(tc.x0, tc.y0, topo);
  return topo && topo.kind === 'quilt' ? quiltRows(tc) : null;
}
// The rows of the chunk the quilt's plazas and walks reach, [a, b) ([0, 0]: none): each cut's box as
// paintQuilt rasterises it into its MASK (a door's apron is painted over as headland, so not counted).
function quiltRows(tc) {
  let a = CH, b = 0;
  for (const c of tc.cuts) {
    if (c.apron) continue;
    const ax = Math.max(0, Math.floor(c.minx - tc.x0)), bx = Math.min(CH - 1, Math.ceil(c.maxx - tc.x0));
    const ay = Math.max(0, Math.floor(c.miny - tc.y0)), by = Math.min(CH - 1, Math.ceil(c.maxy - tc.y0));
    if (ax > bx || ay > by) continue;
    if (ay < a) a = ay;
    if (by + 1 > b) b = by + 1;
  }
  return b > a ? [a, b] : [0, 0];
}

const CH = TCHUNK, N8 = CH / 8 + 1;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);

const R = (c) => c & 255, G = (c) => (c >>> 8) & 255, B = (c) => (c >>> 16) & 255;
const rgb = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const shade = (c, k) => rgb((R(c) * k) | 0, (G(c) * k) | 0, (B(c) * k) | 0);

// A look's palette with every colour as a signed 32-bit number (the same bits): a packed colour with
// its alpha set is past 2^31, which the engine would box each time a helper hands one back; signed, it
// is a small integer, and a Uint32Array stores it as the same colour. Made once per look.
const SIGNED = new WeakMap();
function signed(T) {
  let S = SIGNED.get(T);
  if (S) return S;
  const conv = (v) => (typeof v === 'number' ? (Number.isInteger(v) && v > 0x7fffffff ? v | 0 : v) : Array.isArray(v) ? Int32Array.from(v, (c) => c | 0) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, conv(w)])) : v);
  S = conv(T);
  SIGNED.set(T, S);
  return S;
}

// A field on the 8 px grid of the chunk (33 x 33), and its bilinear value at a pixel.
function grid(x0, y0, fn) {
  const a = new Float32Array(N8 * N8);
  for (let j = 0; j < N8; j++) for (let i = 0; i < N8; i++) a[j * N8 + i] = fn(x0 + i * 8, y0 + j * 8);
  return a;
}
const at8 = (a, x, y) => {
  const i = x >> 3, j = y >> 3, tx = (x & 7) / 8, ty = (y & 7) / 8, c = j * N8 + i;
  return (a[c] + (a[c + 1] - a[c]) * tx) * (1 - ty) + (a[c + N8] + (a[c + N8 + 1] - a[c + N8]) * tx) * ty;
};

// paintTerrain(tc, px, glow, look, topo): tc the chunk's TerrainChunk, px its CHUNK x CHUNK packed
// pixels as paintChunk left them, glow the chunk's glow pad (the light the Abyss's lava and fissures
// give the night, Forest.generate), or null where none is kept (headless tools).
export function paintTerrain(tc, px, glow, look, topo) {
  if (!look.terrain || !tc.any) return;
  const P = signed(look.terrain);
  if (P.style === 'abyss') return paintAbyss(tc, px, glow, P, topo);
  if (topo && topo.kind === 'quilt') return paintQuilt(tc, px, P, topo);
  const { x0, y0, open: O, patch: PT } = tc, s = topo.s || 0;
  // The Sunscorch's ranges are painted after the rest, over every pixel of rock (topology/stone.js);
  // this loop keeps only its oases and quicksand. The Frostfell's rock is painted here, a pixel at a
  // time (glacierPixel); a look of neither style leaves its rock as paintChunk painted it.
  const stone = P.style === 'drystone', glacier = P.style === 'glacier';
  let minOpen = TMAX;
  if (O) for (let c = 0; c < O.length; c++) if (O[c] < minOpen) minOpen = O[c];
  // The ridges the glacier's snow shelves follow, on the 8 px grid, only where there is rock.
  const ridgeG = glacier && minOpen < 0 ? grid(x0, y0, (x, y) => 1 - Math.abs(2 * fbm(x / 90, y / 60, s + 71, 3) - 1)) : null;
  // Land farther than this from an edge is left as paintChunk painted it (the shade by a wall and an
  // oasis's wet rim reach 3 px).
  const keep = 3;
  const ice = tc.patchKind === SURFACE.ICE && PT;
  const iceG = ice ? grid(x0, y0, (x, y) => fbm(x / 60, y / 60, s + 91, 2)) : null;
  // The pools (an oasis's water) near this chunk.
  const pools = tc.pools;

  for (let y = 0; y < (stone && !pools.length && !PT ? 0 : CH); y++) {
    const j = y >> 2, fy = (y & 3) * 0.25, wy = y0 + y;
    for (let x = 0; x < CH; x++) {
      const i = x >> 2, fx = (x & 3) * 0.25, c = j * TN + i, wx = x0 + x, k = y * CH + x;
      let o = TMAX, gx = 0, gy = 0;
      if (O) {
        const a = O[c], b = O[c + 1], d = O[c + TN], e = O[c + TN + 1];
        o = (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy;
        if (o < 48) {
          gx = (b - a) * (1 - fy) + (e - d) * fy;
          gy = (d - a) * (1 - fx) + (e - b) * fx;
        }
      }
      let pt = -TMAX;
      if (PT) {
        const a = PT[c], b = PT[c + 1], d = PT[c + TN], e = PT[c + TN + 1];
        pt = (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy;
      }
      if (o > keep && pt < -4) continue;
      const bay = BAYER[((wy & 3) << 2) | (wx & 3)];
      const gl = Math.sqrt(gx * gx + gy * gy) || 1, nxo = -gx / gl, nyo = -gy / gl; // out of the land, into the wall
      if (o < 0) {
        const h = -o;
        // An oasis's water: lighter 2 px in from its edge.
        let pool = false;
        for (let q = 0; q < pools.length && !pool; q++) {
          const p = pools[q];
          if (Math.abs(wx - p.x) < p.ext + 3 && Math.abs(wy - p.y) < p.ext + 3) pool = true;
        }
        if (pool) {
          px[k] = P.water[h > 14 + bay * 4 ? 0 : h > 7 + bay * 3 ? 1 : h > 2 ? 2 : 3];
          continue;
        }
        if (!glacier) continue;
        const ci = (y >> 3) * N8 + (x >> 3), tx = (x & 7) / 8, ty = (y & 7) / 8, w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        const ridge = ridgeG[ci] * w00 + ridgeG[ci + 1] * w10 + ridgeG[ci + N8] * w01 + ridgeG[ci + N8 + 1] * w11;
        px[k] = glacierPixel(P, h, nxo, nyo, wx, wy, ridge, 0, bay);
        continue;
      }
      // On land.
      if (pt > -1.5 && tc.patchKind) {
        if (tc.patchKind === SURFACE.QUICKSAND) {
          if (pt >= 0) px[k] = sandPixel(P, pt, wx, wy, bay, tc);
        } else px[k] = icePixel(P, pt, wx, wy, bay, iceG, x, y);
        if (pt >= 0 || tc.patchKind === SURFACE.ICE) continue;
      }
      // Its edge: a wet rim round an oasis's water; shade along a wall to the west or north (the light
      // comes from the top left).
      if (o < 2.5) {
        let wet = false;
        for (let q = 0; q < pools.length && !wet; q++) {
          const p = pools[q];
          if (Math.abs(wx - p.x) < p.ext + 6 && Math.abs(wy - p.y) < p.ext + 6) wet = true;
        }
        if (wet) {
          px[k] = P.quicksand[1];
          continue;
        }
      }
      if (!stone && o < 3 && (nxo < -0.3 || nyo < -0.3)) px[k] = shade(px[k], 0.78 + o * 0.05);
    }
  }
  // The Sunscorch's ranges and its caves' arches in dry stone; the Frostfell's ice sheets' fractures.
  if (stone) paintStone(tc, px, P, topo);
  if (glacier && ice) paintIceFractures(tc, px, P);
}

// Quicksand: darker than any sand, deeper darker, a still spiral of ripples a tone lighter, a pale dry
// rim and a wet dark ring inside it.
function sandPixel(P, pt, wx, wy, bay, tc) {
  if (pt < 1.5) return P.qsRim;
  if (pt < 3) return P.qsWet;
  const Q = P.quicksand;
  let t = 4 - Math.floor(Math.min(1, pt / 12) * 3 + bay * 0.8 + 0.4);
  // The spiral round the nearest pool's middle.
  let best = null, bd = Infinity;
  for (const p of tc.patches) {
    const d = (wx - p.x) ** 2 + (wy - p.y) ** 2;
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  if (best) {
    const dist = Math.sqrt(bd), ang = Math.atan2(wy - best.y, wx - best.x);
    if (Math.sin(dist * 0.55 + ang * 2) > 0.55) t += 1;
  }
  return Q[t < 0 ? 0 : t > 4 ? 4 : t];
}

// Ice (the Frostfell's sheets): the snow's blue shadow just outside it and a white rim, then cloudy
// depth by a slow noise under an uneven snow rim, small groups of frozen bubbles (glacier.js iceBubble)
// and broad, soft reflection bands; the sheet's fractures are painted as strokes after
// (paintIceFractures).
function icePixel(P, pt, wx, wy, bay, iceG, x, y) {
  if (pt < 0) return P.iceEdge;
  if (pt < 1.2) return P.iceRim;
  const cloud = at8(iceG, x, y);
  if (pt < 3 + cloud * 2.5) return P.ice[3];
  const bubble = pt > 7 && iceBubble(wx, wy, 93);
  if (bubble) return bubble === 2 ? P.glacier.frost : P.ice[2];
  const sheen = (wx * 0.55 + wy * 0.8 + cloud * 39) / 64;
  const f = sheen - Math.floor(sheen);
  let t = Math.floor(cloud * 3.5 + bay * 0.3 - Math.min(0.7, pt / 55));
  if (f > 0.53 && f < 0.66) t++;
  return P.ice[t < 0 ? 0 : t > 3 ? 3 : t];
}
