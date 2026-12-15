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
import { BAYER } from './topology/pixel.js';
import { GRASS } from './darkwood.js';
import { byCreek, paintCreek, drawRipples } from './village-creek.js';
import { fenceOpening } from './village-exits.js';
import { glow, shadowSprite } from './fxsprites.js';
import { HEROES, heroLook } from '../data/heroes.js';

// A collision cell, world px: finer than the Dungeon's 16, for posts, lanterns and the stall.
export const VT = 8;
const HEARTH = { x: 272, y: 244, r: 29, embers: 22 };
export const VILLAGE = {
  hearth: HEARTH,
  w: 544, h: 368,                            // the walkable town inside the palisade (68 x 46 cells)
  mx: 160, my: 240,                          // a dark margin of trees all round, never walkable
  ambient: [141, 154, 204],                  // blue hour, with warmer pools beneath the lights
  music: 'title',                            // the player's menu track, so it plays on seamlessly
  folk: Object.keys(HEROES).length - 1,       // other recruited heroes idling round the campfire
};
// The tree margin around the enclosed town also fills larger camera views.
const MX = VILLAGE.mx, MY = VILLAGE.my, TW = VILLAGE.w, TH = VILLAGE.h;
const BAKE_W = TW + 2 * MX, BAKE_H = TH + 2 * MY;
const GW = BAKE_W / VT, GH = BAKE_H / VT;
// The gap in the palisade's east side where the gate stands (town px, rows of whole cells).
const GAP = [136, 184];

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
  { n: 'v_gate', x: TW - 12, y: 178, lights: [['warm', 60, TW - 13, 157]],
    glows: [[TW - 29, 156, 25, '#ffad38', 0.46], [TW + 5, 156, 25, '#ffad38', 0.46]] },
  // Watch, supply train, cooks and the southern bivouac.
  tent('v_sandTent', 56, 80), tent('v_redTent', 488, 80),
  tent('v_redTent', 64, 287), tent('v_tealTent', 480, 281),
  tent('v_sandTent', 138, 340), tent('v_redTent', 406, 340),
  { n: 'v_cart', x: 474, y: 213, block: [456, 200, 488, 213], fade: true },
  { n: 'v_cask', x: 450, y: 216 }, { n: 'bloom_hay1', x: 500, y: 216 },
  { n: 'v_cask', x: 86, y: 100 }, { n: 'crate', x: 97, y: 105 },
  { n: 'v_cask', x: 464, y: 97 }, { n: 'crate', x: 454, y: 105 },
  { n: 'v_cask', x: 349, y: 98 }, { n: 'crate', x: 294, y: 98 },
  { n: 'v_flowers', x: 58, y: 94 }, { n: 'v_flowers', x: 491, y: 94 },
  { n: 'v_flowers', x: 190, y: 103 }, { n: 'v_flowers', x: 393, y: 105 },
  ...[[35, 106], [42, 223], [85, 226], [505, 112], [512, 291], [226, 346], [316, 349],
    [83, 334], [462, 336], [175, 47], [269, 53], [380, 52]].map(([x, y]) => ({ n: 'v_hedge', x, y })),
  ...[[70, 302], [468, 301], [183, 343], [355, 339], [35, 320], [487, 312]].map(([x, y]) => ({ n: 'v_roll', x, y })),
  ...[[43, 141], [481, 139]].map(([x, y]) => ({ n: 'v_standard', x, y, anim: 7 })),
  ...[93, 448].map(x => ({ n: 'v_watchFire', x, y: 248, anim: 7,
    lights: [['warm', 116, x - 6, 196]], glows: [[x - 6, 196, 44, '#ff962c', 0.47]] })),
  ...[[22, 75], [88, 50], [177, 52], [272, 42], [379, 56], [450, 41], [511, 67],
    [35, 262], [507, 257], [57, 344], [488, 348]].map(([x, y], i) => ({ n: i % 4 ? 'pine1' : 'v_amberTree', x, y, fade: true })),
  lamp(78, 126), lamp(168, 102), lamp(277, 102), lamp(368, 102), lamp(460, 126),
  lamp(35, 187), lamp(504, 187), lamp(103, 289), lamp(445, 283), lamp(172, 321), lamp(374, 321),
];
const CHEST = { x: 320, y: 101, block: [312, 85, 328, 101], light: ['gold', 55, 320, 95], open: 75 };
const PEOPLE = [
  { id: 'nanni', n: 'v_nanni', x: 128, y: 87, face: 1, drawn: 1, phase: 0 },
  { id: 'kessa', n: 'v_kessa', x: 416, y: 89, face: -1, drawn: -1, phase: 1.3 },
];
// Fill in pairs from the fireside outwards. A small party is close enough
// to feel the heat. With the last recruit present the walkway stays clear.
const SEATS = [[55, 245], [41, 204], [47, 291], [94, 260], [85, 201], [130, 224],
  [87, 306], [157, 202], [143, 276], [23, 318], [119, 190]];
const ZONES = [
  { id: 'nanni', x: 128, y: 120, r: 24, label: 'NANNI · TRADE', verb: 'TALK' },
  { id: 'kessa', x: 416, y: 120, r: 24, label: 'KESSA · GAMBLE', verb: 'TALK' },
  { id: 'stash', x: 320, y: 120, r: 24, label: 'INVENTORY', verb: 'OPEN' },
  { id: 'armory', x: 220, y: 120, r: 26, label: 'ARMORY · UPGRADES', verb: 'OPEN' },
  { id: 'gate', x: TW - 16, y: 160, r: 24, label: 'SET OUT', verb: 'SET OUT' },
];
const SPAWN = { gate: { x: TW - 76, y: 160, face: -1 }, home: { x: 248, y: 172, face: 1 } };
const PATHS = [
  ...ZONES.slice(0, 4).map(({ x }) => [x, 95, x, 159, 15]),
  [48, 76, 80, 156, 7], [493, 79, 468, 158, 7],
  [64, 159, 64, 279, 9], [486, 160, 476, 275, 9],
  [62, 207, 151, 238, 8], [477, 213, 400, 233, 8],
  [142, 325, 182, 288, 11], [401, 329, 357, 282, 11],
  [234, 162, 256, 225, 22], [274, 290, 274, 376, 11],
];
const VERGE = 4;
const PLAZA = { x: HEARTH.x, y: HEARTH.y, rx: 166, ry: 88 };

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

// The ground, painted once for every village (it is fixed): a green meadow
// inside the palisade and darker pinewoods outside, the roads and paths with
// a trodden verge (darkwood.js paintChunk's method, without its fields: a slow patch noise sampled
// every 8 px, the Bayer matrix and hash2's noise picking the tone), the fire ring, the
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
      if (hd >= 48 && hd < 79) {
        // Eight compass points set into the earth around the fire. The thin
        // collar and alternating stone faces echo the stars on the standards.
        const theta = Math.atan2((ty - HEARTH.y) * 1.65, tx - HEARTH.x) * 4 / Math.PI;
        const u = Math.round(theta), side = (theta - u) * hd;
        const tip = (u & 1) ? 66 : 78;
        const dist = hd + Math.abs(side) * ((tip - 48) / 10);
        if (dist < tip || hd < 51) {
          px[at] = hd < 49 || dist >= tip - 2 ? EARTH[0] :
            dist < tip - 4 ? SLATE[side > 0 ? 2 : 4] : EARTH[5];
          kind[at] = FLAGS;
          continue;
        }
      }
      if (hd >= 31 && hd < 47) {
        px[at] = fireRing(tx - HEARTH.x, ty - HEARTH.y, hd);
        kind[at] = FLAGS;
        continue;
      }
      const q = Math.hypot((tx - PLAZA.x) / PLAZA.rx, (ty - PLAZA.y) / PLAZA.ry);
      let d = Math.min(Math.abs(ty - 160) - 15, (q - 1) * PLAZA.ry);
      if (inTown) for (const [ax, ay, bx, by, half] of PATHS) {
        d = Math.min(d, segDist(tx, ty, ax, ay, bx, by) - half);
      }
      const edge = b * 3.5 + n * 2.5;
      if (d < edge) {
        const wear = hash2(wx >> 2, wy >> 1, SEED + 31) * 0.6 + hash2(wx >> 4, wy >> 3, SEED + 11);
        const rut = Math.abs(Math.abs(ty - 160) - 9 + Math.round(1.5 * Math.sin(tx / 48)));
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
      if ((x > TW || x < 0) && Math.abs(y - 160) < WOOD.roadClear) continue;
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
    const folk = [...new Set(heroes)].filter(id => id !== hero && Object.hasOwn(HEROES, id)).slice(0, VILLAGE.folk);
    // Fold up spare bedding as the company grows. Only set out camp
    // furniture at unoccupied places, never underneath a recruit.
    for (const [seat, n] of [[2, 'v_bench'], [3, 'v_bench'], [6, 'v_roll'], [7, 'v_cask'],
      [8, 'v_roll'], [9, 'v_bench'], [12, 'v_bench'], [13, 'v_roll'], [16, 'v_cask'], [17, 'v_roll']]) {
      if (seat < folk.length) continue;
      const [radius, y] = SEATS[seat >> 1];
      this.addProp({ n, x: HEARTH.x + (seat % 2 ? radius : -radius), y });
    }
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
    folk.forEach((id, k) => {
      const [radius, y] = SEATS[k >> 1], face = k % 2 ? -1 : 1;
      const x = HEARTH.x - face * radius, spr = SPR[heroLook(id).sprite];
      if (spr) this.npcs.push({ id: 'folk', hero: id, spr, x: x + MX, y: y + MY, face, flip: face < 0, phase: 0.4 + k * 0.9, npc: true });
    });
    this.zones = ZONES.map((z) => ({ ...z, x: z.x + MX, y: z.y + MY }));
    // What each zone belongs to, whose drawn box (_rect, screen px, once drawn) a click on it hits.
    // The full counter and its proprietor are one click target.
    const areas = { nanni: ['v_stall'], kessa: ['v_table', 'v_canopy'], armory: ['v_anvil'] };
    for (const z of this.zones) z.front = this.townProps.filter(p => areas[z.id]?.includes(p.spr.name) ||
      (z.id === 'stash' && p.spr.name === 'v_tealTent' && p.x === MX + CHEST.x));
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
    return k === FLAGS ? 'stone' : 'grass';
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
    for (const [a, b, start, end, sag] of [[80, 106, 105, 57, 8], [150, 195, 59, 70, 11], [246, 296, 68, 61, 13], [345, 396, 57, 54, 18], [436, 462, 54, 106, 7]]) {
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
