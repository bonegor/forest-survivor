// game/topology's terrain fields and how they are read: the contracts every part of the world reads the
// ground by (topology/index.js re-exports them), and the pure sampling of a TerrainChunk: the
// Sunscorch's mountain ranges and quicksand, the Frostfell's cliffs and ice, the Abyss's plates over
// lava or the void and the walkways across. Each is a few signed-distance fields sampled on a 4 px
// lattice per 256 px chunk (65 x 65 points, the 65th the next chunk's first):
//   open   px to the nearest wall or gap edge, + where the hero may stand (land and bridge decks)
//   patch  px into quicksand or ice, + inside
//   deck   px onto a bridge's deck, + on it
// Every point query, every collision, every painted pixel and every test reads the same bilinear
// interpolation of the same numbers, so the edge drawn, the edge that holds the hero and surfaceAt
// agree to within a pixel. Pure: no canvas, no sprites (tools/mapgen/endless.mjs reads it too).

// What the ground is at a point (Forest.surfaceAt, surfaceOf below).
export const SURFACE = Object.freeze({ GROUND: 0, ROAD: 1, WALL: 2, QUICKSAND: 3, ICE: 4, GAP: 5, BRIDGE: 6 });
// Which surfaces stop the hero (Forest.collide, open, free), by SURFACE: the mountains, the cliffs, an
// oasis's water (WALL) and the lava or the void (GAP). Monsters bump into nothing: where the hero is
// stopped a walking monster only goes at a slower pace (Forest.slows, enemies.js WALL_PACE), so
// FOE_SLOWED is the same table under the name its readers ask it by.
export const HERO_BLOCKED = Uint8Array.of(0, 0, 1, 0, 0, 1, 0);
export const FOE_SLOWED = HERO_BLOCKED;
export const TSTEP = 4; // world px between the terrain lattice's points
export const TN = 65; // points a side in a chunk (256 / 4 + 1: its far edge is the next chunk's near one)
export const TMAX = 127; // fields are clamped to ±TMAX px (null field: +TMAX everywhere for open, -TMAX for patch and deck)
export const TCHUNK = 256; // the world's chunk (darkwood.js CHUNK), so this file needs nothing of darkwood's
// A chunk's number, by which the Forest and the Abyss's plates keep its TerrainChunk.
export const tkey = (cx, cy) => (cx + 32768) * 65536 + (cy + 32768);

// The lattice cell of chunk tc holding world (x, y), clamped into the chunk: its first point's index
// c and how far across it the point lies (tx, ty, 0 to 1). One object, filled again by the next call:
// read it at once.
const CELL = { c: 0, tx: 0, ty: 0 };
function cellOf(tc, x, y) {
  let fx = (x - tc.x0) / TSTEP, fy = (y - tc.y0) / TSTEP;
  fx = fx < 0 ? 0 : fx > TN - 1.0001 ? TN - 1.0001 : fx;
  fy = fy < 0 ? 0 : fy > TN - 1.0001 ? TN - 1.0001 : fy;
  const i = fx | 0, j = fy | 0;
  CELL.c = j * TN + i;
  CELL.tx = fx - i;
  CELL.ty = fy - j;
  return CELL;
}

// Bilinear value of field f of chunk tc at world (x, y) (x, y inside the chunk); `none` when f is null.
export function sampleField(tc, f, x, y, none) {
  if (!f) return none;
  const { c, tx, ty } = cellOf(tc, x, y);
  return (f[c] + (f[c + 1] - f[c]) * tx) * (1 - ty) + (f[c + TN] + (f[c + TN + 1] - f[c + TN]) * tx) * ty;
}

// The field `open` and its gradient at (x, y) into `out` ({ open, gx, gy }; gradient per px, not
// normalised). A null field is +TMAX, flat.
export function fieldGrad(tc, x, y, out) {
  const f = tc && tc.open;
  if (!f) {
    out.open = TMAX;
    out.gx = 0;
    out.gy = 0;
    return out;
  }
  const { c, tx, ty } = cellOf(tc, x, y);
  const a = f[c], b = f[c + 1], d = f[c + TN], e = f[c + TN + 1];
  out.open = (a + (b - a) * tx) * (1 - ty) + (d + (e - d) * tx) * ty;
  out.gx = ((b - a) * (1 - ty) + (e - d) * ty) / TSTEP;
  out.gy = ((d - a) * (1 - tx) + (e - b) * tx) / TSTEP;
  return out;
}

// The SURFACE at (x, y): deck > 0 -> BRIDGE; open < 0 -> tc.blocked; patch > 0 -> tc.patchKind;
// within the corridor road's half width of its middle -> ROAD; else GROUND. axis: the corridor's
// ('x' or 'y'); null for the other topologies, which have no road (tc.road null).
export function surfaceOf(tc, x, y, axis) {
  if (!tc) return SURFACE.GROUND;
  if (tc.deck && sampleField(tc, tc.deck, x, y, -TMAX) > 0) return SURFACE.BRIDGE;
  if (tc.open && sampleField(tc, tc.open, x, y, TMAX) < 0) return tc.blocked;
  if (tc.patch && sampleField(tc, tc.patch, x, y, -TMAX) > 0) return tc.patchKind;
  if (tc.road) {
    const u = axis === 'y' ? y - tc.y0 : x - tc.x0, v = axis === 'y' ? x : y;
    let k = Math.round(u / TSTEP);
    k = k < 0 ? 0 : k > TN - 1 ? TN - 1 : k;
    if (Math.abs(v - tc.road[k]) < tc.roadHw[k]) return SURFACE.ROAD;
  }
  return SURFACE.GROUND;
}
