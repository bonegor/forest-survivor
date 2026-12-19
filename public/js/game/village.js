// The village between runs: a woodland encampment at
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
// moves. The town's plan below is in town px (0..544, 0..368); everything the Village exposes
// (props, people, zones, spawn, lights) is in world px, the town's place in the bake plus (mx, my).

import { SPR, idleFrame } from '../engine/sprites.js';
import { makeCanvas, clamp, hash2, fbm, valueNoise } from '../engine/util.js';
import { hexPack } from '../engine/pixels.js';
import { layHearth } from '../art/inlays.js';
import { BAYER } from './topology/pixel.js';
import { GRASS } from './darkwood.js';
import { byCreek, paintCreek, drawRipples } from './village-creek.js';
import { atGate, GATE_HALF, gatesFor } from './village-exits.js';
import { glow, shadowSprite } from './fxsprites.js';
import { HEROES, heroLook } from '../data/heroes.js';

// A collision cell, world px: finer than the Dungeon's 16, for posts, lanterns and the stall.
export const VT = 8;
const HEARTH = { x: 272, y: 244, r: 29, embers: 22 };
export const VILLAGE = {
  hearth: HEARTH,
  w: 544, h: 368,                            // the walkable town inside the palisade (68 x 46 cells)
  mx: 232, my: 240,                          // a dark margin of trees all round, never walkable
  ambient: [141, 154, 204],                  // blue hour, with warmer pools beneath the lights
  music: 'village',                          // a separate camp tune when the menu follows the location
  folk: Object.keys(HEROES).length - 1,       // other recruited heroes idling round the campfire
};
// The tree margin around the enclosed town also fills larger camera views.
const MX = VILLAGE.mx, MY = VILLAGE.my, TW = VILLAGE.w, TH = VILLAGE.h;
const BAKE_W = TW + 2 * MX, BAKE_H = TH + 2 * MY;
const GW = BAKE_W / VT, GH = BAKE_H / VT;
const ROAD_X = TW / 2, ROAD_Y = 160;

// The road crosses the camp at y=160. Every business opens onto the same
// broad street. Only substantial structures have footprints. Lanterns,
// rolls, shrubs and visiting heroes never pinch off a path.
function lamp(x, y) {
  return { n: 'v_lamp', x, y, lights: [['fire', 61, x + 2, y - 15]],
    glows: [[x + 2, y - 18, 38, '#ff962c', 0.53]] };
}
function tent(n, x, y) {
  return { n, x, y, fade: true, block: [x - 24, y - 19, x + 24, y],
    lights: [['warm', 52, x + 18, y - 16]], glows: [[x + 18, y - 16, 25, '#ff9226', 0.46]] };
}
const PLAN = [
  { n: 'v_stall', x: 128, y: 99, block: [104, 80, 152, 99], fade: true,
    lights: [['warm', 77, 146, 75]], glows: [[147, 68, 20, '#feae34', 0.5]] },
  { n: 'v_lodge', x: 220, y: 96, block: [192, 72, 248, 96], fade: true,
    lights: [['fire', 88, 232, 84]], glows: [[232, 83, 34, '#ff892b', 0.55], [200, 83, 21, '#ff992a', 0.33]] },
  { n: 'v_anvil', x: 248, y: 101, lights: [['fire', 40, 254, 83]], glows: [[254, 83, 20, '#ff7625', 0.47]] },
  tent('v_tealTent', 320, 86),
  { n: 'v_canopy', x: 416, y: 88, fade: true,
    lights: [['warm', 62, 405, 68]], glows: [[403, 62, 22, '#ffae44', 0.35], [429, 62, 22, '#ffae44', 0.35]] },
  { n: 'v_table', x: 416, y: 99, block: [400, 80, 432, 99] },
  { n: 'lantern', x: 437, y: 100, lights: [['purple', 70, 437, 90]], glows: [[438, 86, 22, '#c49bd9', 0.45]] },
  { n: 'v_well', x: 64, y: 211, block: [56, 200, 72, 211], fade: true,
    lights: [['cyan', 50, 64, 204]], glows: [[64, 201, 25, '#53d9ff', 0.33]] },
  { n: 'v_hearth', x: HEARTH.x, y: HEARTH.y + 12, block: [256, 232, 288, 256], anim: 12,
    lights: [['fire', 204, HEARTH.x, HEARTH.y - 9], ['warm', 140, HEARTH.x, HEARTH.y + 11]],
    glows: [[HEARTH.x, HEARTH.y - 12, 94, '#ff7826', 0.48], [HEARTH.x, HEARTH.y - 3, 43, '#ff4812', 0.26]] },
  // Watch, supply train, cooks and the southern bivouac.
  tent('v_sandTent', 56, 80), tent('v_redTent', 488, 80),
  tent('v_redTent', 64, 287), tent('v_tealTent', 480, 281),
  tent('v_sandTent', 91, 344), tent('v_redTent', 453, 344),
  { n: 'v_cart', x: 474, y: 213, block: [456, 200, 488, 213], fade: true },
  { n: 'v_cask', x: 493, y: 218 }, { n: 'bloom_hay1', x: 500, y: 216 },
  { n: 'v_cask', x: 86, y: 100 }, { n: 'crate', x: 97, y: 105 },
  { n: 'v_cask', x: 464, y: 97 }, { n: 'crate', x: 454, y: 105 },
  { n: 'v_cask', x: 349, y: 98 },
  { n: 'v_flowers', x: 58, y: 94 }, { n: 'v_flowers', x: 491, y: 94 },
  { n: 'v_flowers', x: 190, y: 103 }, { n: 'v_flowers', x: 393, y: 105 },
  ...[[35, 106], [42, 223], [75, 226], [505, 112], [512, 291], [213, 358], [331, 358],
    [140, 331], [404, 331], [175, 47], [380, 52]].map(([x, y]) => ({ n: 'v_hedge', x, y })),
  ...[[65, 302], [479, 301], [150, 349], [394, 349], [28, 287], [487, 312]].map(([x, y]) => ({ n: 'v_roll', x, y })),
  ...[[43, 141], [481, 139]].map(([x, y]) => ({ n: 'v_standard', x, y, anim: 7 })),
  ...[82, 466].map(x => ({ n: 'v_watchFire', x, y: 263, anim: 7,
    lights: [['warm', 116, x - 6, 211]], glows: [[x - 6, 211, 44, '#ff962c', 0.47]] })),
  ...[[22, 75], [88, 50], [177, 52], [379, 56], [450, 41], [511, 67],
    [35, 262], [507, 257], [37, 344], [505, 348]].map(([x, y], i) => ({ n: i % 4 ? 'pine1' : 'v_amberTree', x, y, fade: true })),
  lamp(78, 126), lamp(168, 102), lamp(368, 102), lamp(460, 126),
  lamp(96, 284), lamp(448, 284), lamp(151, 326), lamp(393, 326),
];
const CHEST = { x: 320, y: 101, block: [312, 85, 328, 101], light: ['gold', 55, 320, 95], open: 75 };
const PEOPLE = [
  { id: 'nanni', n: 'v_nanni', x: 128, y: 87, face: 1, drawn: 1, phase: 0 },
  { id: 'kessa', n: 'v_kessa', x: 416, y: 89, face: -1, drawn: -1, phase: 1.3 },
];
// Each pair faces the fire at this radius and row. Leave room above
// both middle pairs for the merchant's full 46-pixel idle silhouette,
// even when he arrives before the other recruits.
const SEATS = [[50, 251], [39, 204], [37, 297], [101, 248], [90, 201], [151, 196],
  [90, 297], [154, 246], [143, 294], [85, 345], [31, 345]];
const ZONES = [
  { id: 'nanni', x: 128, y: 120, r: 24, label: 'NANNI · TRADE', verb: 'TALK' },
  { id: 'kessa', x: 416, y: 120, r: 24, label: 'KESSA · GAMBLE', verb: 'TALK' },
  { id: 'stash', x: 320, y: 120, r: 24, label: 'INVENTORY', verb: 'OPEN' },
  { id: 'armory', x: 220, y: 120, r: 26, label: 'ARMORY · UPGRADES', verb: 'OPEN' },
];
// The full idle silhouettes of the walker and companions stay clear at
// both arrivals, including the archer's bow and the Arcanist's staff.
const HOME = { x: ROAD_X + MX, y: ROAD_Y + MY + 4, face: 1 };
const PATHS = [
  ...ZONES.map(({ x }) => [x, 95, x, 159, 15]),
  [48, 76, 80, 156, 7], [493, 79, 468, 158, 7],
  [64, 159, 64, 279, 9], [486, 160, 476, 275, 9],
  [62, 207, 151, 238, 8], [477, 213, 400, 233, 8],
  [142, 325, 182, 288, 11], [401, 329, 357, 282, 11],
  // Split the cartway around the fire, through the ring of paving.
  ...[-1, 1].flatMap(side => [
    [ROAD_X, 185, ROAD_X + side * 51, HEARTH.y, 15],
    [ROAD_X + side * 51, HEARTH.y, ROAD_X, 303, 15],
  ]),
];
const VERGE = 4;
const PLAZA = { x: HEARTH.x, y: HEARTH.y, rx: 166, ry: 88 };

// The margin's trees, on a grid this many px apart, each nudged off it by up to JITTER px; only
// low growth within LOW px of the palisade (and deeper below it, where a tree would stand in front
// of the town), and none within ROAD_CLEAR px of the road out.
const WOOD = { step: 28, jitter: 18, low: 14, south: 44, roadClear: 29 };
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

// The company lays a low ring of slate around the fire. Concentric boot
// tracks and a scuffed ochre verge fade into the grass outside it.
const EARTH = P(['#493437', '#5a4040', '#694b45', '#7b5647', '#89604c', '#9c7254']);
const SLATE = P(['#403c50', '#5d576a', '#696073', '#746978', '#867783', '#978991', '#ad9c9b']);
function fireRing(dx, dy, radius) {
  const ring = Math.floor((radius - 31) / 8);
  const unit = (Math.atan2(dy * 1.65, dx) / (Math.PI * 2) + 1) * (18 + 4 * ring) + (ring & 1) * 0.5;
  const edge = unit % 1, v = (radius - 31) % 8;
  if (v < 1 || edge < 0.08) return SLATE[0];
  const k = Math.floor(hash2(Math.floor(unit), ring, SEED) * 3);
  return SLATE[k + (v < 2.4 ? 4 : v < 6.8 ? 2 : 1)];
}
const RUGS = [
  { x: 128, y: 105, w: 42, h: 17, colors: P(['#50303a', '#8b4246', '#ac5851', '#ddb578']) },
  { x: 416, y: 104, w: 35, h: 17, colors: P(['#342d45', '#59456c', '#795b85', '#cbaa8a']) },
  { x: 220, y: 103, w: 45, h: 19, colors: P(['#4a2d37', '#97432c', '#bc5b31', '#ffcf7e']) },
  { x: 320, y: 102, w: 39, h: 20, colors: P(['#192948', '#245664', '#3d7777', '#dabb84']) },
];
function rugAt(x, y, rug) {
  const dx = Math.abs(x - rug.x), dy = Math.abs(y - rug.y);
  if (dx > rug.w / 2 || dy > rug.h / 2 + 1) return 0;
  if (dy > rug.h / 2) return (x & 1) ? 0 : rug.colors[3];
  const edge = Math.min(rug.w / 2 - dx, rug.h / 2 - dy);
  return rug.colors[edge < 1 ? 0 : edge < 2 || (Math.abs(dx % 10 - 5) + dy === 4) ? 3 : (y & 1) ? 1 : 2];
}

// Set a bronze arrow into the sill of each gate. The staggered stone
// courses run across the road, with a pair of curbs leading up to them.
const BRONZE = P(['#533741', '#a0653e', '#e1a555', '#ffe1a0']);
function paveGates(px, kind, gates) {
  for (const g of gates) {
    for (let step = -24; step < 24; step++) {
      for (let col = -17; col <= 17; col++) {
        const x = g.x + g.dx * step + g.dy * col, y = g.y + g.dy * step + g.dx * col;
        const at = (y + MY) * BAKE_W + x + MX;
        const edge = Math.abs(col), across = (step + 24) % 6;
        const joint = (col + 27 + (Math.floor(step / 6) & 1) * 4) % 9;
        const chip = hash2(x, y, SEED + 98);
        // A deep slab under the arch reads as a shut door. Carry the
        // dirt track through, with just a shallow sill across the opening.
        if (edge < 15 ? step < 1 || step > 12 : chip < -step / 48) continue;
        const tone = hash2(x >> 2, y >> 2, SEED + 99) < 0.4 ? 1 : 0;
        let tile = !across || !joint ? 0 : across === 1 ? 4 : across === 5 || edge > 14 ? 1 : 2;
        if (chip > 0.93) tile++;
        const arrow = step + Math.floor(edge * 0.75) - 7;
        px[at] = edge <= 8 && arrow >= 0 && arrow <= 5
          ? BRONZE[[0, 1, 2, 2, 3, 0][arrow]]
          : SLATE[tile + tone];
        kind[at] = FLAGS;
      }
    }
  }
}

// The ground, painted once for the current gate layout: a green meadow
// inside the palisade and darker pinewoods outside, the roads and paths with
// a trodden verge (darkwood.js paintChunk's method, without its fields: a slow patch noise sampled
// every 8 px, the Bayer matrix and hash2's noise picking the tone), the fire ring, the
// hearth, then tufts, flowers and pebbles strewn by hash2 thresholds. Returns the packed pixels of
// the ground and of its unlit embers.
function paintGround(roads) {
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
      if (ty >= 90 && ty <= 116) {
        const rug = RUGS.reduce((col, r) => col || rugAt(tx, ty, r), 0);
        if (rug) { px[at] = rug; kind[at] = FLAGS; continue; }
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
      if (hd >= 31 && hd < 47) {
        px[at] = fireRing(tx - HEARTH.x, ty - HEARTH.y, hd);
        kind[at] = FLAGS;
        continue;
      }
      const q = Math.hypot((tx - PLAZA.x) / PLAZA.rx, (ty - PLAZA.y) / PLAZA.ry);
      // Until the western gate opens the cartway ends at the well. Only
      // the north road crosses the creek. The south path ends at the fire.
      const horizontal = !roads.west && tx < 64 ? Math.hypot(tx - 64, ty - ROAD_Y) : Math.abs(ty - ROAD_Y);
      const vertical = ty > HEARTH.y - 55 || (!roads.north && ty < ROAD_Y) ? Infinity : Math.abs(tx - ROAD_X);
      const road = Math.min(horizontal, vertical);
      let d = Math.min(road - 15, (q - 1) * PLAZA.ry);
      if (inTown) for (const [ax, ay, bx, by, half] of PATHS) {
        d = Math.min(d, segDist(tx, ty, ax, ay, bx, by) - half);
      }
      const edge = b * 3.5 + n * 2.5;
      if (d < edge) {
        const wear = hash2(wx >> 2, wy >> 1, SEED + 31) * 0.6 + hash2(wx >> 4, wy >> 3, SEED + 11);
        const along = horizontal <= vertical ? tx : ty;
        const rut = Math.abs(road - 9 + Math.round(1.5 * Math.sin(along / 48)));
        const line = rut < 1.4 && n > -0.3 || Math.abs(q - 0.84) < 0.018 && n > -0.1;
        const tint = wear + b * 0.58 + n * 0.46 + (d < -3 ? 2 : 1) - (line ? 1 : 0);
        px[at] = EARTH[clamp(Math.floor(tint), 0, 5)];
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
  paveGates(px, kind, Object.values(roads));
  paintCreek(px, W, MX, MY, roads.north ? ROAD_X : null);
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

// Keep just the last layout. Rebuild on an unlock, reset or imported save.
let BAKED = null;

// The margin's trees and shrubs, town px: [name, x, y] on a nudged grid, by hash2 alone.
function woodsPlan(roads) {
  const out = [];
  for (let j = 0; j * WOOD.step <= BAKE_H; j++) {
    for (let i = 0; i * WOOD.step <= BAKE_W; i++) {
      const x = Math.round(i * WOOD.step + (hash2(i, j, 61) - 0.5) * WOOD.jitter) - MX;
      const y = Math.round(j * WOOD.step + (hash2(i, j, 62) - 0.5) * WOOD.jitter) - MY;
      const out0 = Math.max(-x, x - TW, -y, y - TH);
      if (out0 <= 4 || byCreek(x, y)) continue;
      if (Math.abs(y - ROAD_Y) < WOOD.roadClear && (x >= TW || roads.west)) continue;
      if (roads.north && y < 0 && Math.abs(x - ROAD_X) < WOOD.roadClear) continue;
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
  // Every recruited companion except the player occupies a place by the fire.
  constructor({ heroes = [], hero = null, modes } = {}) {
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
    this.props = [];
    this.lights = [];
    this.lodge = null;
    for (const q of PLAN) this.place(q);
    this.chest = this.addProp({ n: 'v_chest', x: CHEST.x, y: CHEST.y });
    const folk = [...new Set(heroes)].filter(id => id !== hero && Object.hasOwn(HEROES, id)).slice(0, VILLAGE.folk);
    // Fold up spare bedding as the company grows. Only set out camp
    // furniture at unoccupied places, never underneath a recruit.
    for (const [seat, n] of [[2, 'v_bench'], [3, 'v_bench'], [6, 'v_roll'], [7, 'v_cask'],
      [8, 'v_roll'], [9, 'v_bench'], [12, 'v_bench'], [13, 'v_roll'], [16, 'v_cask'], [17, 'v_roll']]) {
      if (seat < folk.length) continue;
      const [radius, y] = SEATS[seat >> 1];
      this.addProp({ n, x: HEARTH.x + (seat % 2 ? radius : -radius), y });
    }
    const roads = gatesFor(TW, TH, ROAD_X, ROAD_Y, modes);
    this.roads = Object.fromEntries(roads.map(z => [z.id, z]));
    this.layout = roads.map(z => z.id).join('-');
    this.zones = [...ZONES, ...roads].map((z) => ({ ...z, x: z.x + MX, y: z.y + MY }));
    this.gates = this.zones.filter(z => z.gate);
    for (const z of this.gates) this.placeGate(z);
    this.townProps = this.props.slice();
    for (const [n, x, y] of woodsPlan(this.roads)) this.addProp({ n, x, y, fade: true });
    this.fence();
    this.blockRect(CHEST.block);
    this.chestLight = { x: CHEST.light[2] + MX, y: CHEST.light[3] + MY, r: CHEST.light[1], key: CHEST.light[0] };
    // The people: the two who trade, and the folk round the fire.
    this.npcs = [];
    for (const q of PEOPLE) {
      const spr = SPR[q.n];
      if (spr) this.npcs.push({ id: q.id, spr, x: q.x + MX, y: q.y + MY, face: q.face, flip: q.face !== q.drawn, phase: q.phase, npc: true });
    }
    folk.forEach((id, k) => {
      const [radius, y] = SEATS[k >> 1], face = k % 2 ? -1 : 1;
      const x = HEARTH.x - face * radius, spr = SPR[heroLook(id).sprite];
      if (spr) this.npcs.push({ id: 'folk', hero: id, spr, x: x + MX, y: y + MY, face, flip: face < 0, phase: 0.4 + k * 0.9, npc: true });
    });
    // The full counter and its proprietor are one click target.
    const areas = { nanni: ['v_stall'], kessa: ['v_table', 'v_canopy'], armory: ['v_anvil'] };
    const of = { nanni: this.npcs.find((p) => p.id === 'nanni'), kessa: this.npcs.find((p) => p.id === 'kessa'), stash: this.chest, armory: this.lodge };
    for (const z of this.zones) {
      if (z.gate) continue;
      z.prop = of[z.id] || null;
      z.front = this.townProps.filter(p => areas[z.id]?.includes(p.spr.name) ||
        (z.id === 'stash' && p.spr.name === 'v_tealTent' && p.x === MX + CHEST.x));
    }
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
    if (q.n === 'v_lodge') this.lodge = p;
    return p;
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

  // A broad arch faces the vertical road. On the cross street a tall
  // watchtower and a low near post frame the road in depth, keeping the
  // walking surface visible between them.
  placeGate(z) {
    const x = z.x - MX, y = z.y - MY;
    const glowAt = (x, y) => [x, y, 33, z.id === 'west' ? '#ff7555' : '#ffab3d', 0.53];
    z.front = [];
    if (z.dy) {
      const foot = 20;
      z.prop = this.place({ n: 'v_gate', x, y: foot,
        lights: [['warm', 75, x, foot - 16]],
        glows: [glowAt(x - 22, foot - 26), glowAt(x + 21, foot - 26)] });
    } else {
      const frame = z.id === 'west' ? 1 : 0;
      const post = z.dx < 0 ? VT : TW - VT, back = y - GATE_HALF, front = y + GATE_HALF + 20;
      for (const foot of [back - 1, front - 2]) {
        z.front.push(this.addProp({ n: 'v_gateLeaf', x: post + z.dx * 22, y: foot, frame: z.dx < 0 ? 1 : 0 }));
      }
      z.prop = this.place({ n: 'v_gateTower', frame, x: post, y: back,
        lights: [['warm', 66, post, back]], glows: [glowAt(post, back - 11)] });
      z.front.push(this.place({ n: 'v_gatePier', frame, x: post, y: front,
        lights: [['warm', 64, post, front - 16]], glows: [glowAt(post, front - 12)] }));
    }
  }

  // Build art and collision together. Runs are two cells wide across
  // the top and bottom. Their final half-cell pair ends inside a pier.
  fence() {
    // The southern wall is continuous, even with every mode unlocked.
    for (const [cy, gate] of [[0, this.roads.north], [TH / VT - 1, null]]) {
      for (let x = 0; x < TW; x += VT) {
        if (gate && Math.abs(x + VT / 2 - gate.x) < GATE_HALF) continue;
        this.blockCell(x / VT, cy);
        const center = x + VT;
        if (x % (2 * VT) || (gate && Math.abs(center - gate.x) <= GATE_HALF)) continue;
        const frame = center === VT || center === TW - VT ? 1 : 0;
        this.addProp({ n: 'v_fence', x: center, y: (cy + 1) * VT, frame });
      }
    }
    for (const [cx, gate] of [[0, this.roads.west], [TW / VT - 1, this.roads.east]]) {
      for (let y = VT; y < TH - VT; y += VT) {
        if (gate && Math.abs(y + VT / 2 - gate.y) < GATE_HALF) continue;
        this.blockCell(cx, y / VT);
        // The gatehouses themselves occupy the ends of the wall.
        if (gate && y >= gate.y - GATE_HALF - VT && y < gate.y + GATE_HALF + 24) continue;
        this.addProp({ n: 'v_fence', x: (cx + .5) * VT, y: y + VT });
      }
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

  // Resolve the closest face first. Resolving cells in map order used
  // to nudge the walker sideways at tile seams and into a second wall
  // at a corner. Recheck the new footprint after each correction.
  collide(e) {
    this.walker = e;
    const r = Math.min(e.r, 6);
    for (let pass = 0; pass < 4; pass++) {
      const x0 = Math.floor((e.x - r) / VT), x1 = Math.floor((e.x + r) / VT);
      const y0 = Math.floor((e.y - r) / VT), y1 = Math.floor((e.y + r) / VT);
      let nearest = r * r - 1e-8, hitX, hitY;
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (!this.blocked(tx, ty)) continue;
          const x = tx * VT, y = ty * VT;
          const dx = e.x - clamp(e.x, x, x + VT), dy = e.y - clamp(e.y, y, y + VT);
          const d2 = dx * dx + dy * dy;
          if (d2 >= nearest) continue;
          nearest = d2;
          hitX = x;
          hitY = y;
        }
      }
      if (hitX === undefined) break;
      const x = clamp(e.x, hitX, hitX + VT), y = clamp(e.y, hitY, hitY + VT);
      if (nearest > 1e-6) {
        const scale = r / Math.sqrt(nearest);
        e.x = x + (e.x - x) * scale;
        e.y = y + (e.y - y) * scale;
      } else {
        const left = e.x - hitX, right = VT - left, top = e.y - hitY, bottom = VT - top;
        const m = Math.min(left, right, top, bottom);
        if (m === left) e.x = hitX - r;
        else if (m === right) e.x = hitX + VT + r;
        else if (m === top) e.y = hitY - r;
        else e.y = hitY + VT + r;
      }
    }
  }

  // ------------------------------------------------------------------ places --

  // Gateways have parallel sides. The shop counters use a talk radius.
  zoneAt(x, y) {
    let best = null, bd = Infinity;
    for (const z of this.zones) {
      if (z.gate) {
        if (atGate(z, x, y)) return z;
        continue;
      }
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
  spawn(atGate, at = null, mode = 's15') {
    const z = at ? this.zones.find((zone) => zone.id === at) : null;
    if (z) return { x: z.x, y: z.y, face: 1 };
    if (!atGate) return { ...HOME };
    const g = this.gates.find(g => g.mode === mode) || this.gates[0];
    // Stop at the market end of the north approach. On a vertical road
    // a closer landing would obscure the sign behind the returning hero.
    return { x: g.x - 40 * g.dx, y: g.y - 80 * g.dy, face: g.dx ? -g.dx : 1 };
  }

  // ------------------------------------------------------------------ drawing --

  // The ground and its embers, baked the first time any village wants them.
  bake() {
    if (this.canvas) return;
    if (BAKED?.layout !== this.layout) {
      const { px, em, surface } = paintGround(this.roads);
      const canvas = toCanvas(px);
      layHearth(canvas.getContext('2d'), MX + HEARTH.x, MY + HEARTH.y);
      BAKED = { layout: this.layout, canvas, em: toCanvas(em), surface };
    }
    this.canvas = BAKED.canvas;
    this.em = BAKED.em;
    this.surface = BAKED.surface;
  }

  footfall(x, y) {
    this.bake();
    const k = this.surface[Math.floor(y - MY) * TW + Math.floor(x - MX)];
    return k === FLAGS ? 'stone' : 'grass';
  }

  drawGround(ctx, cam, t = 0) {
    this.bake();
    blitWorld(ctx, cam, this.canvas);
    drawRipples(ctx, cam, t, MX, MY, this.roads.north ? ROAD_X : null);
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
    for (const [a, b, start, end, sag] of [[80, 106, 105, 57, 8], [150, 195, 59, 70, 11], [243, 301, 66, 59, 9], [345, 396, 57, 54, 18], [436, 462, 54, 106, 7]]) {
      for (let x = a; x <= b; x++) {
        const u = (x - a) / (b - a);
        const y = Math.round(start + u * (end - start) + 4 * u * (1 - u) * sag);
        pixel(x, y, '#41263b', 1, 2);
        pixel(x, y, '#ba8660');
        const i = x - a;
        if (i % 6 !== 0 || !i || x > b - 4) continue;
        const fold = Math.round(Math.sin(t * 1.65 + x * 0.14));
        if (a === 243 ? i === 12 || i === 48 : i % 24 === 0) {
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
      const x = Math.round((MX + PEOPLE[1].x - 8 + 8 * travel + 6 * i - cam.x) * S);
      const y = Math.round((MY + PEOPLE[1].y - 1 + 2 * i - cam.y) * S) - Math.round(24 * step * (1 - step)) * S;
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
    for (const p of this.props) {
      if (near(p, p.spr.w, p.spr.h)) list.push(p);
      else p._rect = null;
    }
    for (const p of this.npcs) {
      const d = p.spr.hires || 1;
      if (near(p, p.spr.w / d, p.spr.h / d)) list.push(p);
      else p._rect = null;
    }
    return list;
  }

  // One prop or person, foot-anchored (forest.js drawProp): a prop by its frame (or its flame's,
  // `anim` a second), a roof or tree faded while the hero stands behind it; a person by his idle
  // (the title fire's recipe, background.js drawCamp) at his art's density, turned the way he faces.
  // Where it was drawn is kept in p._rect (screen px), for its unlit pixels and for a click on it.
  drawProp(ctx, cam, p, time = this.clock, hero = this.walker) {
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
