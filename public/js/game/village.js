// The village between runs: a small walled town at
// dusk where the hero chosen in the hero menu walks up to Nanni (buy and sell gear), Kessa
// Knucklebones (gamble it), the stash chest every hero shares, the lodge that is the Armory's door
// (the permanent upgrades), and the paths out to the night.
// This is its world only: the fixed layout, the ground baked once, the collision grid, the props,
// the people and their lights. The screen that steers the hero, follows him and opens the panels
// is ui/village.js.
//
// Everything is fixed data, the same town every visit: no dice, no clock (the screen hands the time
// in), no input and no store; the DOM only through makeCanvas, as the Dungeon's bake. What scatters
// (the margin's trees, the tufts and pebbles) is placed by hash2 of fixed coordinates, so it never
// moves. The town's plan below is in town px (0..416, 0..272); everything the Village exposes
// (props, people, zones, spawn, lights) is in world px, the town's place in the bake plus (mx, my).

import { SPR, idleFrame } from '../engine/sprites.js';
import { makeCanvas, clamp, hash2, fbm, valueNoise } from '../engine/util.js';
import { hexPack } from '../engine/pixels.js';
import { BAYER } from './topology/pixel.js';
import { GRASS } from './darkwood.js';
import { byCreek, paintCreek, drawRipples } from './village-creek.js';
import { fenceOpening } from './village-exits.js';
import { glow, shadowSprite } from './fxsprites.js';
import { HEROES, heroLook } from '../data/heroes.js';

// A collision cell, world px: finer than the Dungeon's 16, for posts, lanterns and the stall.
export const VT = 8;
export const VILLAGE = {
  w: 416, h: 272,                            // the walkable town inside the palisade (52 x 34 cells)
  mx: 160, my: 240,                          // a dark margin of trees all round, never walkable
  ambient: [141, 154, 204],                  // blue hour, with warmer pools beneath the lights
  music: 'title',                            // the player's menu track, so it plays on seamlessly
  folk: 4,                                   // other recruited heroes idling round the campfire
};
// The tree margin around the enclosed town also fills larger camera views.
const MX = VILLAGE.mx, MY = VILLAGE.my, TW = VILLAGE.w, TH = VILLAGE.h;
const BAKE_W = TW + 2 * MX, BAKE_H = TH + 2 * MY;
const GW = BAKE_W / VT, GH = BAKE_H / VT;
// The gap in the palisade's east side where the gate stands (town px, rows of whole cells).
const GAP = [136, 184];

// The town's plan, town px. Each thing: its sprite, its foot (bottom centre), what of the grid it
// blocks ([x0, y0, x1, y1], whole cells over it; 'cell': the one cell its foot stands on; 'trunk':
// the cells under a tree's trunk), whether it fades while the hero stands behind it (a roof or a
// tree, as forest.js drawProp fades a canopy), its lights ([key, r, x, y]) and the soft glows laid
// over it unlit ([x, y, size, colour, alpha]: lamps and windows).
function lamp(x, y) {
  return { n: 'v_lamp', x, y, block: 'cell', lights: [['fire', 58, x + 2, y - 15]],
    glows: [[x + 2, y - 18, 38, '#ff962c', 0.53]] };
}
const PLAN = [
  { n: 'v_tavern', x: 208, y: 89, block: [172, 56, 244, 89], fade: true,
    lights: [['fire', 58, 196, 75], ['fire', 58, 220, 75]], glows: [[196, 72, 28, '#feae34', 0.45], [220, 72, 28, '#feae34', 0.45]] },
  { n: 'v_cottage', x: 83, y: 76, block: [55, 52, 111, 76], fade: true, lights: [['warm', 53, 95, 64]], glows: [[95, 63, 24, '#ff992a', 0.41]] },
  { n: 'v_cottage_east', x: 333, y: 80, block: [305, 56, 361, 80], fade: true, lights: [['warm', 53, 345, 68]], glows: [[345, 67, 25, '#ff992a', 0.41]] },
  { n: 'v_lodge', x: 73, y: 215, block: [45, 192, 101, 215], fade: true, lights: [['warm', 60, 85, 203]], glows: [[85, 202, 26, '#ff992a', 0.45], [53, 202, 19, '#ff992a', 0.28]] },
  { n: 'v_stall', x: 136, y: 126, block: [112, 102, 160, 126], fade: true,
    lights: [['warm', 75, 154, 102]], glows: [[155, 95, 20, '#feae34', 0.5]] },
  { n: 'v_canopy', x: 268, y: 112, block: null,
    lights: [['warm', 46, 257, 92]], glows: [[255, 86, 22, '#ffae44', 0.35], [281, 86, 22, '#ffae44', 0.35]] },
  { n: 'v_flowers', x: 66, y: 86 }, { n: 'v_flowers', x: 348, y: 91 },
  { n: 'v_flowers', x: 56, y: 222, block: 'cell' }, { n: 'v_flowers', x: 179, y: 93, block: 'cell' },
  { n: 'v_table', x: 268, y: 123, block: [256, 105, 280, 123] },
  { n: 'lantern', x: 289, y: 124, block: 'cell', lights: [['purple', 70, 289, 114]], glows: [[290, 110, 22, '#c49bd9', 0.45]] },
  { n: 'v_well', x: 204, y: 162, block: [196, 154, 212, 162], fade: true,
    lights: [['cyan', 50, 204, 155]], glows: [[204, 152, 25, '#53d9ff', 0.33]] },
  { n: 'v_hearth', x: 284, y: 224, block: [276, 210, 292, 218], anim: 9, lights: [['fire', 94, 284, 208]],
    glows: [[284, 208, 54, '#ff7826', 0.48], [284, 213, 25, '#ff4812', 0.25]] },
  { n: 'v_gate', x: 404, y: 178, block: null, lights: [['warm', 54, 403, 157]],
    glows: [[387, 156, 25, '#ffad38', 0.46], [421, 156, 25, '#ffad38', 0.46]] },
  { x: 398, y: 141, block: [392, 128, 400, 140] },
  { x: 398, y: 191, block: [392, 184, 400, 192] },
  lamp(376, 136), lamp(379, 201), lamp(33, 138), lamp(156, 228), lamp(240, 228),
  { n: 'v_cart', x: 65, y: 137, block: [48, 128, 80, 136], fade: true },
  { n: 'crate', x: 98, y: 128, block: 'cell' }, { n: 'v_cask', x: 91, y: 137, block: 'cell' },
  { n: 'v_cask', x: 237, y: 96, block: 'cell' },
  { n: 'crate', x: 300, y: 103, block: 'cell' }, { n: 'urn', x: 307, y: 109, block: 'cell' },
  { n: 'bloom_hay1', x: 356, y: 220, block: 'cell' }, { n: 'bloom_hay1', x: 362, y: 228, block: 'cell' },
  { n: 'banner', x: 237, y: 90, lift: 12 }, lamp(114, 204),
  { n: 'v_bench', x: 349, y: 123, block: [340, 119, 358, 123] },
  { n: 'v_bench', x: 196, y: 230, block: [187, 225, 205, 230] },
  { n: 'v_bench', x: 221, y: 230, block: [212, 225, 230, 230] },
  ...[[36, 101], [47, 166], [29, 199], [380, 107], [350, 110], [376, 239], [166, 232],
    [158, 241], [237, 241], [309, 136], [382, 199], [103, 189]].map(([x, y]) => ({ n: 'v_hedge', x, y })),
  { n: 'v_amberTree', x: 32, y: 92, block: 'trunk', fade: true },
  { n: 'pine1', x: 125, y: 58, block: 'trunk', fade: true },
  { n: 'oak2', x: 156, y: 67, block: 'trunk', fade: true },
  { n: 'pine2', x: 293, y: 64, block: 'trunk', fade: true },
  { n: 'v_amberTree', x: 264, y: 70, block: 'trunk', fade: true },
  { n: 'v_amberTree', x: 382, y: 103, block: 'trunk', fade: true },
  { n: 'oak1', x: 28, y: 188, block: 'trunk', fade: true },
  { n: 'pine2', x: 382, y: 231, block: 'trunk', fade: true },
  { n: 'v_amberTree', x: 30, y: 247, block: 'trunk', fade: true },
];
const CHEST = { x: 116, y: 221, block: [108, 213, 124, 228], light: ['gold', 44, 116, 215], open: 64 };
const PEOPLE = [
  { id: 'nanni', n: 'v_nanni', x: 136, y: 114, face: 1, drawn: 1, phase: 0 },
  { id: 'kessa', n: 'v_kessa', x: 268, y: 113, face: -1, drawn: -1, phase: 1.3 },
];
const FOLK = { x: 284, y: 218, r: 23, at: [170, 225, 300, 350] };
const ZONES = [
  { id: 'nanni', x: 136, y: 140, r: 20, label: 'NANNI · TRADE', verb: 'TALK' },
  { id: 'kessa', x: 268, y: 138, r: 19, label: 'KESSA · GAMBLE', verb: 'TALK' },
  { id: 'stash', x: 117, y: 241, r: 17, label: 'INVENTORY', verb: 'OPEN' },
  // Before the lodge's door: the Armory's screen opens from it (ui/village.js).
  { id: 'armory', x: 73, y: 238, r: 14, label: 'ARMORY · UPGRADES', verb: 'OPEN' },
  // Its circle holds every place a body can stand against the town's east edge in the gate's gap
  // (town x 411, y 141 to 179). Walking out on any side is handled by village-exits.js.
  { id: 'gate', x: 400, y: 160, r: 24, label: 'SET OUT', verb: 'SET OUT' },
];
// Both approaches face the square. A returning hero is still one short walk from the gate.
const SPAWN = { gate: { x: 339, y: 160, face: -1 }, home: { x: 178, y: 184, face: 1 } };
const PATHS = [
  [207, 159, 207, 81, 11], [167, 193, 122, 234, 10], [122, 234, 72, 234, 9], [73, 234, 73, 210, 8],
  [117, 231, 117, 220, 12], [222, 169, 282, 218, 9], [285, 215, 307, 218, 12],
  [77, 70, 77, 90, 6], [77, 90, 104, 106, 6], [104, 106, 106, 149, 6], [61, 138, 106, 154, 7],
  [326, 77, 326, 114, 7], [326, 114, 300, 158, 7],
];
const VERGE = 4;
const PLAZA = { x: 204, y: 158, rx: 100, ry: 51 };
const HEARTH = { x: 284, y: 216, r: 16, embers: 12 };
// The margin's trees, on a grid this many px apart, each nudged off it by up to JITTER px; only
// low growth within LOW px of the palisade (and deeper below it, where a tree would stand in front
// of the town), and none within ROAD_CLEAR px of the road out.
const WOOD = { step: 28, jitter: 18, low: 14, south: 44, roadClear: 18 };
const TREES = ['oak1', 'oak2', 'oak3', 'pine1', 'pine2'];
const SHRUBS = ['bush1', 'bush2', 'rock1', 'rock2', 'rock3'];
// Half the width of a tree's trunk at its foot (forest.js TRUNK).
const TRUNK = { oak1: 3.5, oak2: 3.5, oak3: 3.5, pine1: 2.5, pine2: 2.5 };

// The ground's colours beyond the Darkwood's exported grass and road: tufts, flowers, pebbles, ash
// and embers (the first three as darkwood.js paints them).
const P = (list) => list.map((h) => hexPack(h));
const MEADOW = P(['#123239', '#174440', '#245746', '#34694b', '#528552']);
const TUFT = { oak: P(['#3a6a44', '#4a7d4e', '#2f5a3a']), pine: P(['#2f5a46', '#3a6a52', '#264c3c']) };
const FLOWER = P(['#e8e8d0', '#feae34', '#f6757a', '#8fb8ff', '#c49bd9']);
const PEBBLE = P(['#5a6988', '#3a4466', '#8b9bb4']);
const ASH = P(['#1d1918', '#2a2522', '#3a3430']);
const EMBER = P(['#be4a2f', '#f77622', '#feae34']);
const SEED = 0x5e771e;
// What each ground pixel is, for what is strewn over it.
const GROUND = 0, VERGE_K = 1, ROAD_K = 2, FLAGS = 3, WOODS = 4, ASH_K = 5;

// A baked canvas (the ground, or its unlit embers) on the screen in fixed blocks of the world, each
// block's edges rounded from the world, as the Dungeon's floors are (dungeon.js blitWorld, copied:
// it is private there), so the ground keeps whole pixels against the props as the camera moves.
const BLIT = 128;
function blitWorld(ctx, cam, img) {
  const S = cam.S, W = img.width, H = img.height;
  const bx0 = Math.max(0, Math.floor(cam.x / BLIT)), by0 = Math.max(0, Math.floor(cam.y / BLIT));
  const bx1 = Math.min(Math.ceil(W / BLIT), Math.floor((cam.x + cam.W) / BLIT) + 1), by1 = Math.min(Math.ceil(H / BLIT), Math.floor((cam.y + cam.H) / BLIT) + 1);
  for (let by = by0; by < by1; by++) {
    const y = by * BLIT, h = Math.min(BLIT, H - y), Y0 = Math.round((y - cam.y) * S), Y1 = Math.round((y + h - cam.y) * S);
    for (let bx = bx0; bx < bx1; bx++) {
      const x = bx * BLIT, w = Math.min(BLIT, W - x), X0 = Math.round((x - cam.x) * S), X1 = Math.round((x + w - cam.x) * S);
      ctx.drawImage(img, x, y, w, h, X0, Y0, X1 - X0, Y1 - Y0);
    }
  }
}

// How far a point lies from the segment a-b.
function segDist(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

// Slate lanes, radial flagstones, and the inn's eight-pointed star picked out in
// brass and glazed tile. Paint in the plane of the ground, foreshortened towards the inn.
const COBBLE = P(['#474054', '#675969', '#796976', '#897680', '#9c8b87', '#b9a593']);
const RIM = P(['#574455', '#977459', '#ac906c', '#c4a477', '#d2b88a', '#e3ca96']);
const SLATE = P(['#403c50', '#5d576a', '#696073', '#746978', '#867783', '#978991', '#ad9c9b']);
const BLUE = P(['#222940', '#273954', '#275064', '#29616c', '#40787b', '#57a395']);
const BRASS = P(['#65474d', '#985d42', '#b97e46', '#db9d52', '#edbf73', '#ffe09c']);
function rosette(dx, dy) {
  const y = dy * 1.65, radius = Math.hypot(dx, y);
  const phi = Math.atan2(y, dx) * 4 / Math.PI;
  const sector = Math.round(phi), off = (phi - sector) * Math.PI / 4;
  const along = Math.cos(off) * radius, across = Math.sin(off) * radius;
  const facet = Math.abs(across);
  if (radius < 15) return BRASS[radius > 13 ? 4 : radius > 11 ? 1 : 0];
  if (radius < 46) {
    const tip = (sector & 1) ? 37 : 44;
    const edge = along + facet * (tip - 15) / 7;
    if (edge < tip + 3) {
      if (edge >= tip) return BLUE[0];
      if (tip - edge < 4) return BRASS[across > 0 ? 2 : 5];
      return BRASS[across > 0 ? 1 : 3];
    }
    const gem = Math.abs(Math.abs(phi - sector) - 0.5) * 58 + Math.abs(radius - 32);
    if (gem < 5) return gem < 2 ? BRASS[5] : BRASS[2];
    if (radius > 41 || radius < 20) return BLUE[1];
    const cut = (radius - 20) % 7;
    return cut < 1 ? BLUE[1] : cut < 2 ? BLUE[4] : BLUE[2 + (Math.round(phi * 3) & 1)];
  }
  if (radius < 56) {
    if (radius < 47 || radius > 54) return BLUE[0];
    if (radius < 49 || radius > 52.3) return BRASS[y < 0 ? 4 : 3];
    const bead = Math.abs(phi * 4 - Math.round(phi * 4));
    return bead < 0.14 ? BRASS[5] : BLUE[2];
  }
  return 0;
}
function square(x, y, dist) {
  const dx = x - PLAZA.x, dy = y - PLAZA.y;
  const jewel = Math.abs(dx) < 56 && Math.abs(dy) < 34 && rosette(dx, dy);
  if (jewel) return jewel;
  const radius = Math.sqrt(dist) * PLAZA.rx;
  const ring = Math.floor((radius + 2) / 9), around = Math.max(12, ring * 5);
  const angle = Math.atan2(dy * PLAZA.rx, dx * PLAZA.ry) / (Math.PI * 2);
  const u = (angle + 1) * around + (ring & 1) * 0.5;
  const tile = Math.floor(u) % around, edge = u % 1;
  const k = hash2(tile, ring, SEED), v = (radius + 2) % 9;
  if (radius > 98) return edge < 0.09 || radius > 101 ? RIM[0] : RIM[2 + Math.floor(k * 3)];
  if (radius > 92) return radius > 96.5 || radius < 93 ? BLUE[0] :
    Math.abs(edge - 0.5) * 10 + Math.abs(radius - 95) < 2.4 ? BRASS[4] : BLUE[2];
  if (v < 1.1 || edge < 0.07 || (v < 2 && edge > 0.92)) return SLATE[0];
  const tint = Math.floor(k * 3);
  return SLATE[2 + tint + (v < 2.5 && edge < 0.8 ? 2 : v > 7 ? -1 : 0)];
}
function paving(x, y, border) {
  const row = Math.floor(y / 5), u = x + Math.floor(hash2(row, 0, SEED) * 12), stone = Math.floor(u / 11);
  const k = hash2(stone, row, SEED + 2), tint = border ? RIM : COBBLE;
  const dx = u % 11, dy = y % 5;
  if (dy === 4 || dx === 10 || (dy === 0 && (dx === 0 || dx === 9))) return tint[0];
  if (dy === 0 && dx < 3 + Math.floor(6 * k)) return tint[3 + Math.floor(k * 3)];
  return tint[1 + Math.floor(k * 3)];
}
const RUGS = [
  { x: 136, y: 131, w: 42, h: 15, colors: P(['#50303a', '#8b4246', '#ac5851', '#ddb578']) },
  { x: 268, y: 128, w: 35, h: 14, colors: P(['#342d45', '#59456c', '#795b85', '#cbaa8a']) },
];
function rugAt(x, y, rug) {
  const dx = Math.abs(x - rug.x), dy = Math.abs(y - rug.y);
  if (dx > rug.w / 2 || dy > rug.h / 2 + 1) return 0;
  if (dy > rug.h / 2) return (x & 1) ? 0 : rug.colors[3];
  const edge = Math.min(rug.w / 2 - dx, rug.h / 2 - dy);
  return rug.colors[edge < 1 ? 0 : edge < 2 || (Math.abs(dx % 10 - 5) + dy === 4) ? 3 : (y & 1) ? 1 : 2];
}

// The ground, painted once for every village (it is fixed): a green meadow
// inside the palisade and darker pinewoods outside, the roads and paths with
// a trodden verge (darkwood.js paintChunk's method, without its fields: a slow patch noise sampled
// every 8 px, the Bayer matrix and hash2's noise picking the tone), the plaza's flagstones, the
// hearth, then tufts, flowers and pebbles strewn by hash2 thresholds. Returns the packed pixels of
// the ground and of its unlit embers.
function paintGround() {
  const W = BAKE_W, H = BAKE_H;
  const px = new Uint32Array(W * H), em = new Uint32Array(W * H), kind = new Uint8Array(W * H);
  const N = W / 8 + 1, M = H / 8 + 1, patch = new Float32Array(N * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) patch[j * N + i] = fbm((i * 8) / 96, (j * 8) / 96, SEED, 3);
  for (let wy = 0; wy < H; wy++) {
    const ty = wy - MY, j = wy >> 3, fy = (wy & 7) / 8;
    for (let wx = 0; wx < W; wx++) {
      const tx = wx - MX, i = wx >> 3, fx = (wx & 7) / 8, c = j * N + i, at = wy * W + wx;
      const b = BAYER[((wy & 3) << 2) | (wx & 3)], n = hash2(wx, wy, SEED) - 0.5;
      const inTown = tx >= 0 && tx < TW && ty >= 0 && ty < TH;
      const plazaDist = ((tx - PLAZA.x) / PLAZA.rx) ** 2 + ((ty - PLAZA.y) / PLAZA.ry) ** 2;
      if (inTown && plazaDist <= 1.04) {
        const rug = ty > 118 && ty < 141 ? rugAt(tx, ty, RUGS[0]) || rugAt(tx, ty, RUGS[1]) : 0;
        px[at] = rug || square(tx, ty, plazaDist);
        kind[at] = FLAGS;
        continue;
      }
      const hd = Math.hypot(tx - HEARTH.x, (ty - HEARTH.y) * 1.65);
      if (hd < HEARTH.r + b * 2) {
        // Ash darkest at the fire's heart, a few embers glowing in it.
        const k = clamp(Math.floor((hd / HEARTH.r) * 3 + b + n * 0.6), 0, 2);
        const ember = hd < HEARTH.embers && hash2(wx, wy, SEED + 7) < 0.07;
        px[at] = ember ? EMBER[Math.floor(hash2(wx, wy, SEED + 8) * 3)] : ASH[k];
        if (ember) em[at] = px[at];
        kind[at] = ASH_K;
        continue;
      }
      let d = tx >= 100 ? Math.abs(ty - 159) - 10 : Infinity;
      if (inTown) for (const [ax, ay, bx, by, half] of PATHS) {
        d = Math.min(d, segDist(tx, ty, ax, ay, bx, by) - half);
      }
      if (tx > 252 && tx < 322) d = Math.min(d, Math.hypot(tx - HEARTH.x, (ty - 216) * 1.54) - 32);
      const edge = b * 2.2 + n * 1.6;
      if (d < edge) {
        px[at] = paving(tx + MX, ty + MY, d > -1.5);
        kind[at] = ROAD_K;
        continue;
      }
      // How far outside the palisade (px; 0 or less inside), the edge dithered so the meadow does
      // not end on a ruled line.
      const out = Math.max(-tx, tx - TW + 1, -ty, ty - TH + 1);
      const wood = out > b * 6 + n * 3;
      const pv = (patch[c] * (1 - fx) + patch[c + 1] * fx) * (1 - fy) + (patch[c + N] * (1 - fx) + patch[c + N + 1] * fx) * fy;
      let t = pv * 1.25 - 0.12 + b * 0.22 + n * 0.12;
      if (wood) t -= 0.12 + clamp(out / 240, 0, 0.3);
      const q = Math.hypot((tx - PLAZA.x) / PLAZA.rx, (ty - PLAZA.y) / PLAZA.ry);
      const trodden = d < VERGE + edge || (inTown && q < 1 + (VERGE + 2) / PLAZA.ry);
      if (trodden) t -= 0.25;
      const zone = wood ? GRASS.pine : MEADOW;
      px[at] = zone[clamp(Math.floor(t * 5), 0, 4)];
      kind[at] = wood ? WOODS : trodden ? VERGE_K : GROUND;
    }
  }
  // What is strewn over it, each by a hash of its own place: tufts on the grass (the wood's darker),
  // flowers in patches of the town's meadow, pebbles mostly on the paths.
  const put = (x, y, col) => {
    if (x >= 0 && y >= 0 && x < W && y < H && kind[y * W + x] !== FLAGS) px[y * W + x] = col;
  };
  for (let y = 2; y < H - 2; y++) {
    for (let x = 1; x < W - 3; x++) {
      const k = kind[y * W + x];
      if (k === GROUND || k === WOODS) {
        if (hash2(x, y, SEED + 1) < (k === GROUND ? 0.005 : 0.003)) {
          const T = k === GROUND ? TUFT.oak : TUFT.pine, col = T[Math.floor(hash2(x, y, SEED + 2) * 3)];
          put(x, y, col);
          put(x, y - 1, col);
          put(x + 2, y, col);
          put(x + 2, y - 1, T[1]);
          put(x + 1, y + 1, T[2]);
          if (hash2(x, y, SEED + 3) < 0.4) put(x + 1, y - 2, T[1]);
        } else if (k === GROUND && hash2(x, y, SEED + 4) < 0.014 && valueNoise(x / 29, y / 29, SEED + 91) > 0.57) {
          const col = FLOWER[Math.floor(hash2(x, y, SEED + 5) * FLOWER.length)];
          put(x, y, col);
          put(x, y + 1, TUFT.oak[2]);
          if (x & 1) {
            put(x - 1, y + 1, TUFT.oak[1]);
            put(x + 2, y - 1, col);
          }
        }
      } else if ((k === ROAD_K || k === VERGE_K) && hash2(x, y, SEED + 6) < (k === ROAD_K ? 0.008 : 0.002)) {
        put(x, y, PEBBLE[2]);
        put(x + 1, y, PEBBLE[0]);
        put(x, y + 1, PEBBLE[1]);
        put(x + 1, y + 1, PEBBLE[1]);
      }
    }
  }
  paintCreek(px, W, MX, MY);
  // Keep the walkable portion of the material map for matching footfalls to paving.
  const surface = new Uint8Array(TW * TH);
  for (let y = 0; y < TH; y++) {
    const start = (y + MY) * W + MX;
    surface.set(kind.subarray(start, start + TW), y * TW);
  }
  return { px, em, surface };
}

// Packed pixels onto a new canvas of the bake's size.
function toCanvas(pixels) {
  const c = makeCanvas(BAKE_W, BAKE_H), ctx = c.getContext('2d'), img = ctx.createImageData(BAKE_W, BAKE_H);
  new Uint32Array(img.data.buffer).set(pixels);
  ctx.putImageData(img, 0, 0);
  return c;
}

// The ground is the same for every village, so it is baked once and kept.
let BAKED = null;

// The margin's trees and shrubs, town px: [name, x, y] on a nudged grid, by hash2 alone.
function woodsPlan() {
  const out = [];
  for (let j = 0; j * WOOD.step <= BAKE_H; j++) {
    for (let i = 0; i * WOOD.step <= BAKE_W; i++) {
      const x = Math.round(i * WOOD.step + (hash2(i, j, 61) - 0.5) * WOOD.jitter) - MX;
      const y = Math.round(j * WOOD.step + (hash2(i, j, 62) - 0.5) * WOOD.jitter) - MY;
      const out0 = Math.max(-x, x - TW, -y, y - TH);
      if (out0 <= 4 || byCreek(x, y)) continue;
      if (x > TW && Math.abs(y - 159) < WOOD.roadClear) continue;
      const low = out0 < WOOD.low || (y > TH && y - TH < WOOD.south), h = hash2(i, j, 63);
      const list = low || h < 0.12 ? SHRUBS : TREES;
      out.push([list[Math.floor(hash2(i, j, 64) * list.length)], x, y]);
    }
  }
  return out;
}

// Where a prop or person was drawn, [X, Y, w, h, frame] (screen px), in one array each keeps and
// fills again each frame (Village.drawProp), so drawing allocates nothing.
function setRect(p, X, Y, w, h, fr) {
  const r = p._rect || (p._rect = [0, 0, 0, 0, null]);
  r[0] = X;
  r[1] = Y;
  r[2] = w;
  r[3] = h;
  r[4] = fr;
}

export class Village {
  // heroes: the profile's recruited heroes (the folk are the first VILLAGE.folk of them other than
  // hero, the player's).
  constructor({ heroes = [], hero = null } = {}) {
    this.hero = hero;
    this.W = BAKE_W;
    this.H = BAKE_H;
    this.canvas = null;
    this.em = null;
    // The time the screen last handed in (addLights), what the props' flames and the people's idles
    // run by, and the body last pushed out of the walls (collide): the hero, whose place fades a
    // roof he stands behind.
    this.clock = 0;
    this.walker = null;
    this.grid = new Uint8Array(GW * GH).fill(1);
    for (let cy = 0; cy < TH / VT; cy++) for (let cx = 0; cx < TW / VT; cx++) this.grid[(cy + MY / VT) * GW + cx + MX / VT] = 0;
    // The palisade, with the gate's gap in its east side.
    for (let cx = 0; cx < TW / VT; cx++) {
      this.blockCell(cx, 0);
      this.blockCell(cx, TH / VT - 1);
    }
    for (let cy = 0; cy < TH / VT; cy++) {
      this.blockCell(0, cy);
      if (cy * VT < GAP[0] || cy * VT >= GAP[1]) this.blockCell(TW / VT - 1, cy);
    }
    this.props = [];
    this.lights = [];
    this.gate = null;
    this.lodge = null;
    for (const q of PLAN) this.place(q);
    this.chest = this.addProp({ n: 'v_chest', x: CHEST.x, y: CHEST.y });
    this.townProps = this.props.slice();
    for (const [n, x, y] of woodsPlan()) this.addProp({ n, x, y, fade: true });
    this.fence();
    this.blockRect(CHEST.block);
    this.chestLight = { x: CHEST.light[2] + MX, y: CHEST.light[3] + MY, r: CHEST.light[1], key: CHEST.light[0] };
    // The people: the two who trade, and the folk round the fire.
    this.npcs = [];
    for (const q of PEOPLE) {
      const spr = SPR[q.n];
      if (spr) this.npcs.push({ id: q.id, spr, x: q.x + MX, y: q.y + MY, face: q.face, flip: q.face !== q.drawn, phase: q.phase, npc: true });
    }
    const folk = heroes.filter((id) => id !== hero && HEROES[id]).slice(0, VILLAGE.folk);
    folk.forEach((id, k) => {
      const a = (FOLK.at[k] * Math.PI) / 180, x = Math.round(FOLK.x + Math.cos(a) * FOLK.r), y = Math.round(FOLK.y + Math.sin(a) * FOLK.r);
      const spr = SPR[heroLook(id).sprite], face = x < FOLK.x ? 1 : -1;
      this.blockFoot(x, y);
      if (spr) this.npcs.push({ id: 'folk', hero: id, spr, x: x + MX, y: y + MY, face, flip: face < 0, phase: 0.4 + k * 0.9, npc: true });
    });
    this.zones = ZONES.map((z) => ({ ...z, x: z.x + MX, y: z.y + MY }));
    // What each zone belongs to, whose drawn box (_rect, screen px, once drawn) a click on it hits.
    const of = { nanni: this.npcs.find((p) => p.id === 'nanni'), kessa: this.npcs.find((p) => p.id === 'kessa'), stash: this.chest, armory: this.lodge, gate: this.gate };
    for (const z of this.zones) z.prop = of[z.id] || null;
  }

  // ------------------------------------------------------------------ the plan --

  blockCell(cx, cy) {
    this.grid[(cy + MY / VT) * GW + cx + MX / VT] = 1;
  }

  // The whole cells over a town rect [x0, y0, x1, y1].
  blockRect([x0, y0, x1, y1]) {
    for (let cy = Math.floor(y0 / VT); cy < Math.ceil(y1 / VT); cy++) for (let cx = Math.floor(x0 / VT); cx < Math.ceil(x1 / VT); cx++) this.blockCell(cx, cy);
  }

  // The cell a foot at town (x, y) stands on: the row just above its line.
  blockFoot(x, y) {
    this.blockCell(Math.floor(x / VT), Math.floor((y - 1) / VT));
  }

  // One thing of the plan: its blocked cells, its prop (none for a bare post), its lights.
  place(q) {
    if (Array.isArray(q.block)) this.blockRect(q.block);
    else if (q.block === 'cell') this.blockFoot(q.x, q.y);
    else if (q.block === 'trunk') {
      const half = TRUNK[q.n] ?? 3;
      for (let cx = Math.floor((q.x - half) / VT); cx <= Math.floor((q.x + half) / VT); cx++) this.blockCell(cx, Math.floor((q.y - 1) / VT));
    }
    for (const [key, r, x, y] of q.lights || []) this.lights.push({ key, r, x: x + MX, y: y + MY, t: hash2(x, y, 11) * 10 });
    if (!q.n) return;
    const p = this.addProp(q);
    if (q.n === 'v_gate') this.gate = p;
    if (q.n === 'v_lodge') this.lodge = p;
  }

  // A prop at town (x, y), in world px; a name whose sprite is not built is left out (only the
  // drawing misses it: the grid is the plan's alone).
  // Its `light` ([key, r], its first, or null) only says that it shines: addLights adds the lights.
  addProp({ n, spr = SPR[n], x, y, anim = 0, frame = 0, fade = false, lift = 0, lights = null, glows = null }) {
    if (!spr) return null;
    const p = { spr, x: x + MX, y: y + MY, anim, frame, t: hash2(x, y, 11) * 10, light: lights ? lights[0].slice(0, 2) : null, fade, lift,
      glows: glows && glows.map(([gx, gy, size, color, a]) => [gx + MX, gy + MY, size, color, a]) };
    this.props.push(p);
    return p;
  }

  // The palisade's pieces round the town (art/village/fence.js): runs of stakes along the north and
  // south, a piece every 16 px (frame 0) with a post end (frame 1) at each corner; the west and east
  // sides as runs laid one behind the next every 8 px (a side seen at a slant), with a post end
  // either side of the gate's gap.
  fence() {
    for (let x = VT; x < TW; x += 16) {
      const frame = x === VT || x === TW - VT ? 1 : 0;
      this.addProp({ n: 'v_fence', x, y: VT, frame });
      this.addProp({ n: 'v_fence', x, y: TH, frame });
    }
    for (let y = 2 * VT; y < TH; y += VT) {
      this.addProp({ n: 'v_fence', x: VT / 2, y });
      if (y > GAP[0] && y <= GAP[1]) continue;
      this.addProp({ n: 'v_fence', x: TW - VT / 2, y, frame: y === GAP[0] || y === GAP[1] + VT ? 1 : 0 });
    }
  }

  // ------------------------------------------------------------------ the grid --

  // Whether a cell of the grid (world cells, VT px) is blocked: anything off the bake is.
  blocked(tx, ty) {
    return tx < 0 || ty < 0 || tx >= GW || ty >= GH || this.grid[ty * GW + tx] === 1;
  }

  // Whether a point (world px) is on open ground.
  free(x, y) {
    return !this.blocked(Math.floor(x / VT), Math.floor(y / VT));
  }

  // The hero's feet must clear every tile touched by the same circle used by collide.
  open(x, y, r = 5) {
    r = Math.min(r, 6);
    if (!r) return this.free(x, y);
    const x0 = Math.floor((x - r) / VT), x1 = Math.floor((x + r) / VT);
    const y0 = Math.floor((y - r) / VT), y1 = Math.floor((y + r) / VT);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!this.blocked(tx, ty)) continue;
        const dx = x - clamp(x, tx * VT, (tx + 1) * VT);
        const dy = y - clamp(y, ty * VT, (ty + 1) * VT);
        if (dx * dx + dy * dy < r * r) return false;
      }
    }
    return true;
  }

  // Pushes a body (x, y, r) out of every blocked cell under it, as Dungeon.collide does with its
  // tiles: out of the cell's nearest point, or along the shallowest way when its middle is inside.
  // Nothing else ever moves him (damage never shoves the hero; here nothing does).
  collide(e) {
    this.walker = e;
    const r = Math.min(e.r, 6);
    const x0 = Math.floor((e.x - r) / VT), x1 = Math.floor((e.x + r) / VT);
    const y0 = Math.floor((e.y - r) / VT), y1 = Math.floor((e.y + r) / VT);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!this.blocked(tx, ty)) continue;
        const cx = clamp(e.x, tx * VT, tx * VT + VT), cy = clamp(e.y, ty * VT, ty * VT + VT);
        const dx = e.x - cx, dy = e.y - cy, d2 = dx * dx + dy * dy;
        if (d2 >= r * r) continue;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          e.x += (dx / d) * (r - d);
          e.y += (dy / d) * (r - d);
        } else {
          const l = e.x - tx * VT, rr = tx * VT + VT - e.x, u = e.y - ty * VT, b = ty * VT + VT - e.y;
          const m = Math.min(l, rr, u, b);
          if (m === l) e.x = tx * VT - r;
          else if (m === rr) e.x = tx * VT + VT + r;
          else if (m === u) e.y = ty * VT - r;
          else e.y = ty * VT + VT + r;
        }
      }
    }
  }

  // ------------------------------------------------------------------ places --

  // The nearest zone whose circle holds the point (world px), or null.
  zoneAt(x, y) {
    let best = null, bd = Infinity;
    for (const z of this.zones) {
      const d = Math.hypot(x - z.x, y - z.y);
      if (d <= z.r && d < bd) {
        best = z;
        bd = d;
      }
    }
    return best;
  }

  // Where the hero stands as the village opens (world px), and which way he faces: in the square,
  // or just inside the gate, or (at: a zone's id) in that zone, as back from the Armory's screen.
  spawn(atGate, at = null) {
    const z = at ? this.zones.find((zone) => zone.id === at) : null;
    if (z) return { x: z.x, y: z.y, face: 1 };
    const s = atGate ? SPAWN.gate : SPAWN.home;
    return { x: s.x + MX, y: s.y + MY, face: s.face };
  }

  // ------------------------------------------------------------------ drawing --

  // The ground and its embers, baked the first time any village wants them.
  bake() {
    if (this.canvas) return;
    if (!BAKED) {
      const { px, em, surface } = paintGround();
      BAKED = { canvas: toCanvas(px), em: toCanvas(em), surface };
    }
    this.canvas = BAKED.canvas;
    this.em = BAKED.em;
  }

  footfall(x, y) {
    this.bake();
    const k = BAKED.surface[Math.floor(y - MY) * TW + Math.floor(x - MX)];
    return k === ROAD_K || k === FLAGS ? 'stone' : 'grass';
  }

  drawGround(ctx, cam, t = 0) {
    this.bake();
    blitWorld(ctx, cam, this.canvas);
    drawRipples(ctx, cam, t, MX, MY);
  }

  // The three garlands tie to the street lamps and the awnings. Paper lanterns
  // light the flags even in the shade, so draw them after the light map.
  drawBunting(ctx, cam, t) {
    const S = cam.S, ox = Math.round((MX - cam.x) * S), oy = Math.round((MY - cam.y) * S);
    const pixel = (x, y, col, w = 1, h = 1) => {
      ctx.fillStyle = col;
      ctx.fillRect(ox + x * S, oy + y * S, w * S, h * S);
    };
    const flag = ['#ea6751', '#ddaa54', '#40a9a7', '#bd5d91'];
    const aura = glow('#ff9325');
    for (const [a, b, start, end, sag] of [[34, 114, 111, 79, 6], [154, 250, 79, 74, 25], [288, 377, 75, 109, 13]]) {
      for (let x = a; x <= b; x++) {
        const u = (x - a) / (b - a);
        const y = Math.round(start + u * (end - start) + 4 * u * (1 - u) * sag);
        pixel(x, y, '#41263b', 1, 2);
        pixel(x, y, '#ba8660');
        const i = x - a;
        if (i % 6 !== 0 || !i || x > b - 4) continue;
        const fold = Math.round(Math.sin(t * 1.65 + x * 0.14));
        if (i % 24 === 0) {
          const cx = x + fold;
          pixel(x, y, '#f7be60', 1, 3);
          pixel(cx - 2, y + 3, '#4d2840', 5, 7);
          pixel(cx - 3, y + 4, '#a53636', 7, 5);
          pixel(cx - 2, y + 4, '#ff7625', 5, 5);
          pixel(cx - 1, y + 4, '#ffc143', 3, 5);
          pixel(cx, y + 5, '#fff3b4', 1, 3);
          pixel(cx, y + 10, '#fba33b', 1, 2);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.38 + 0.06 * Math.sin(t * 3 + x);
          ctx.drawImage(aura, ox + (cx - 14) * S, oy + (y - 8) * S, 29 * S, 29 * S);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        } else if (i % 12 === 0) {
          const ink = flag[(Math.floor(i / 24) + a) % flag.length];
          pixel(x - 2, y + 1, '#43263d', 6, 3);
          pixel(x - 2, y + 1, ink, 5, 2);
          pixel(x - 1 + fold, y + 3, ink, 3, 2);
          pixel(x + fold, y + 5, '#f9cf81');
        } else {
          pixel(x, y + 1, '#ff982b', 2, 2);
          pixel(x, y + 1, '#fff0a3');
        }
      }
    }
  }

  // Kessa casts a pair of ivory dice across her velvet table. Their resting faces are
  // scenery; the real wager only rolls when a player pays at the table.
  drawDice(ctx, cam, t) {
    const S = cam.S, round = Math.floor(t / 4.2), elapsed = t - round * 4.2;
    for (let i = 0; i < 2; i++) {
      const step = clamp((elapsed - i * 0.12) / 0.75, 0, 1);
      const travel = round % 2 ? 1 - step : step;
      const x = Math.round((MX + 260 + 8 * travel + 6 * i - cam.x) * S);
      const y = Math.round((MY + 112 + 2 * i - cam.y) * S) - Math.round(24 * step * (1 - step)) * S;
      ctx.fillStyle = '#553c44'; ctx.fillRect(x, y, 5 * S, 5 * S);
      ctx.fillStyle = '#eedbb7'; ctx.fillRect(x, y, 4 * S, 4 * S);
      ctx.fillStyle = '#4c3542'; ctx.fillRect(x + S, y + S, S, S);
      if (i || step < 1) ctx.fillRect(x + 2 * S, y + 2 * S, S, S);
    }
  }

  // The hearth's embers, unlit: drawn after the light, with the props' unlit pixels.
  drawGroundEmissive(ctx, cam) {
    this.bake();
    blitWorld(ctx, cam, this.em);
  }

  // The people's shadows on the ground (the hero's is the screen's), as the run lays the hero's:
  // shadowSprite(10) at 0.55 under the feet.
  drawShadows(ctx, cam) {
    const S = cam.S, shd = shadowSprite(10), w = shd.width * S, h = shd.height * S;
    for (const p of this.townProps) {
      if (p.lift || p.x < cam.x - 50 || p.x > cam.x + cam.W + 50 || p.y < cam.y - 20 || p.y > cam.y + cam.H + 20) continue;
      const width = Math.round(p.spr.w * 1.24), depth = Math.max(5, Math.round(width * 0.26));
      const x = Math.round((p.x - cam.x) * S), y = Math.round((p.y - cam.y) * S);
      ctx.globalAlpha = 0.47;
      ctx.drawImage(shadowSprite(width), x - Math.round(width * S / 2), y - Math.round(depth * S * 0.6), width * S, depth * S);
      ctx.globalAlpha = 0.66;
      ctx.drawImage(shadowSprite(width), x - Math.round(width * S * 0.39), y - Math.round(depth * S * 0.38), Math.round(width * S * 0.78), Math.round(depth * S * 0.56));
    }
    ctx.globalAlpha = 0.55;
    for (const p of this.npcs) {
      if (p.x < cam.x - 20 || p.x > cam.x + cam.W + 20 || p.y < cam.y - 10 || p.y > cam.y + cam.H + 10) continue;
      ctx.drawImage(shd, Math.round((p.x - cam.x) * S) - Math.round(w / 2), Math.round((p.y - cam.y) * S) - Math.round(h / 2), w, h);
    }
    ctx.globalAlpha = 1;
  }

  // Adds the props and the people within view to `list`, for the screen to sort by y (their feet)
  // and draw with drawProp. Looked for past the view by each one's own size, so a tall roof whose
  // foot is below the screen is drawn as soon as its top shows.
  collectProps(list, cam) {
    const near = (p, w, h) => !(p.x + w < cam.x || p.x - w > cam.x + cam.W || p.y - h - (p.lift || 0) > cam.y + cam.H || p.y < cam.y - 8);
    for (const p of this.props) if (near(p, p.spr.w, p.spr.h)) list.push(p);
    for (const p of this.npcs) {
      const d = p.spr.hires || 1;
      if (near(p, p.spr.w / d, p.spr.h / d)) list.push(p);
    }
    return list;
  }

  // One prop or person, foot-anchored (forest.js drawProp): a prop by its frame (or its flame's,
  // `anim` a second), a roof or tree faded while the hero stands behind it; a person by his idle
  // (the title fire's recipe, background.js drawCamp) at his art's density, turned the way he faces.
  // Where it was drawn is kept in p._rect (screen px), for its unlit pixels and for a click on it.
  drawProp(ctx, cam, p, time = this.clock, hero = this.walker, exit = null) {
    const S = cam.S;
    if (p.npc) {
      const spr = p.spr, fr = idleFrame(spr, Math.floor((time + p.phase) * 1.6 * spr.idleRate)), img = fr.get(p.flip);
      const d = spr.hires || 1, w = (img.width * S) / d, h = (img.height * S) / d;
      const X = Math.round((p.x - cam.x) * S) - Math.round(w / 2), Y = Math.round((p.y - cam.y) * S) - Math.round((spr.anchorY / d) * S);
      ctx.drawImage(img, X, Y, w, h);
      setRect(p, X, Y, w, h, fr);
      return;
    }
    const frames = p.spr.frames, fr = p.anim ? frames[Math.floor(time * p.anim + p.t) % frames.length] : frames[p.frame] || frames[0];
    const img = fr.c, w = img.width * S, h = img.height * S;
    const X = Math.round((p.x - cam.x) * S - w / 2), Y = Math.round((p.y - p.lift - cam.y) * S - h + S);
    const drop = Math.round(fenceOpening(p, exit) * img.height);
    if (drop) {
      p._rect = null;
      if (drop < img.height) ctx.drawImage(img, 0, 0, img.width, img.height - drop, X, Y + drop * S, w, h - drop * S);
      return;
    }
    const behind = p.fade && hero && hero.y < p.y - 2 && hero.y > p.y - img.height + 4 && Math.abs(hero.x - p.x) < img.width / 2;
    if (behind) ctx.globalAlpha = 0.45;
    ctx.drawImage(img, X, Y, w, h);
    if (behind) ctx.globalAlpha = 1;
    setRect(p, X, Y, w, h, fr);
  }

  // Its unlit pixels over the lit scene (lit windows, lamp flames), then the soft glows of its
  // lamps and windows added on, flickering.
  drawPropEmissive(ctx, cam, p, time = this.clock) {
    if (!p._rect) return;
    const [X, Y, w, h, fr] = p._rect;
    const em = p.flip ? fr.emf : fr.em;
    if (em) ctx.drawImage(em, X, Y, w, h);
    if (!p.glows) return;
    const S = cam.S;
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, size, color, a] of p.glows) {
      const s = Math.round(size * S);
      ctx.globalAlpha = a * (0.85 + 0.15 * Math.sin(time * 9 + x));
      ctx.drawImage(glow(color), Math.round((x - cam.x) * S - s / 2), Math.round((y - cam.y) * S - s / 2), s, s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // The village's lights for this frame (game/lighting.js add): fires flickering, lamps and windows
  // breathing softly, the stash chest's gold brighter while `panel` is its ('stash'). Also keeps the
  // time t, which the props' flames and the people's idles run by.
  addLights(lighting, t, panel = null) {
    this.clock = t;
    for (const l of this.lights) {
      const f = l.key === 'fire' ? 0.85 + 0.15 * Math.sin(t * 13 + l.t) * Math.sin(t * 7.3 + l.t * 2) : 0.94 + 0.06 * Math.sin(t * 3.1 + l.t);
      lighting.add(l.x, l.y, l.r * f, l.key, 1);
    }
    const c = this.chestLight;
    lighting.add(c.x, c.y, panel === 'stash' ? CHEST.open : c.r, c.key, 1);
  }
}
