// Dungeon floors: generated rooms and corridors, baked pixel-art tiles,
// collision, a BFS flow field so a crypt's monsters can path around walls (a
// Dungeon Run floor's come straight through them), fog of war, a map, and
// the guardian whose death opens the stairs down.
//
// The same builds the crypts off the forest roads: ten rooms or so, with no horde and no
// seal. Packs of the night's foes sleep in the rooms, and two to four lords (named Skeleton
// Archers and Mages, cryptLords) each in a room of its own, a pack about it as its guard. The stairs
// you came down lead back up whenever you like. The first lord to fall uncovers a second way up in
// its chamber, the refuge, climbed as the stairs are (climbOut); leaving by either while a lord
// stands seals the crypt with its lords below. Once the last lord falls, the wall nearest the hero
// (at least HOLE_AWAY tiles' walk away) breaks open on a way up, and moonlight runs along the
// shortest walk there (A*).

import { SPR, Frame, bufToCanvas } from '../engine/sprites.js';
import { layRoom } from '../art/inlays.js';
import { brazier, stairArt } from '../art/crypt-stairs.js';
import { textWidth } from '../engine/font.js';
import { panel } from '../ui/ui.js';
import { makeCanvas, mulberry32, hexToRgb, clamp, rand, TAU, pick, shuffle, hash2 } from '../engine/util.js';
import { bakedBuffers } from '../art/baked.js';
import CRYPT_ART from '../../assets/art/crypts.js';
import { FLOORS, PROP_SITES } from '../data/waves.js';
import { MAX_LORDS } from '../shared/items.js';
import { CRYPT_LORD_TYPES, EA_NASIR_CHANCE, ENEMIES, CRYPT_LORD, openingTomb } from '../data/enemies.js';
import { rollChampion } from './spawner.js';
import { SHRINE_TYPES } from './darkwood.js';
import { BAYER } from './topology/pixel.js';
import { drawFootProp, drawFootPropEmissive } from './forest.js';
import { PC, P } from './particles.js';
import { glow } from './fxsprites.js';
import { sfx, stairSound } from '../engine/audio.js';

// A tile's size (px), here T for short.
export const TILE = 16;
const T = TILE;
// How far a monster sees the hero, given a clear line between them: as far as he sees (reveal).
export const SIGHT = 10 * T;
const FLOOR = 0, WALL = 1, LAVA = 2, PROP = 3;
// The whole map's panel: its frame's width, the map that far inside it (drawMap).
const MAP_PAD = 5;
// A crypt's lit way out: its pulses run this fast (px/s), this far apart (px).
const WAY_SPEED = 90, WAY_GAP = 72;
// How far from the hero (tiles' walk) the wall breaks open on a crypt's way out.
export const HOLE_AWAY = 5;
// Spike plates: in a crypt (never on a Dungeon Run floor), a `share` of the rooms off the start and
// the lords' have a row of plates across their middle. Each plate in turn glows `warn` s, stands up
// `up` s (a blow to the hero on it, `dmg` as the night's monsters' blows grow, once in `rest` s; a
// leap carries him over) and lies `down` s; every other plate half a turn behind, so the row is
// crossed by its timing. The horde walks over them unharmed. Laid by dice of their own, so they
// move none of a crypt's packs and boxes.
export const TRAP = { share: 0.35, warn: 0.6, up: 0.5, down: 1.6, dmg: 10, rest: 0.6 };
const TRAP_TURN = TRAP.warn + TRAP.up + TRAP.down;
// A crypt's size in tiles, and how many rooms it has at most: about ten as a rule, room for its
// lords and the packs between them (a Dungeon Run floor is 76 x 64, so the maps fit as theirs do).
const CRYPT_W = 70, CRYPT_H = 56, CRYPT_ROOMS = 12;
// How many lords sleep in a crypt: two in the night's first five minutes, three from minute 5,
// four from minute 10, and one more (still four at most) in a crypt three rings or more from
// the start. Four at most (MAX_LORDS, which the server's bound on a run's gear counts on).
export const cryptLords = (minute, depth = 1) => Math.min(MAX_LORDS, 2 + Math.floor(minute / 5) + (depth >= 3 ? 1 : 0));
// Independent of layout and combat dice: returning to the same crypt never rerolls its merchant.
export const cryptHasEaNasir = (seed, heroId) => heroId !== 'eanasir' && mulberry32((seed ^ 0xea9a51) >>> 0)() < EA_NASIR_CHANCE;
// A lord's guard: the pack in its room, this much of what a room that size holds.
const GUARD = 0.6;
// A crypt's hoard keeper, so its side rooms hold something worth the detour: in the side room
// farthest from the stairs and every lord, a named champion asleep among
// its pack, `health` of a lord's health whatever its kind or the minute (for a rat or a bat its map's
// Skeleton, the map's fallback kind, else `kind`),
// that leaves a chest and gold as a champion does (Game.killEnemy) and wakes with a banner of its
// name (Game.wakePack). None in Ea-nasir's crypt.
export const KEEPER = { health: 0.5, kind: 'skeleton' };
// How far to either side of a shot's line its way must be clear of walls (Dungeon.clearShot), px.
export const CLEAR_SHOT = 3;
// How far off (tiles) a foe is left behind (tooFar): by the walk in a crypt, as the crow flies on a
// Dungeon Run floor, where the horde comes straight through the walls (throughWalls).
const TOO_FAR = 30;
// Where the horde comes in (updateFlow, spawnPoint): between SPAWN_RING's two tiles off, or, with no
// floor there, out to SPAWN_FAR; by the walk in a crypt, as the crow flies on a Dungeon Run floor.
const SPAWN_RING = [11, 22], SPAWN_FAR = 34;
// What steer() and wander() return: the one pair, filled again by the next call.
const HEADING = [0, 0];
const heading = (x, y) => {
  HEADING[0] = x;
  HEADING[1] = y;
  return HEADING;
};

export const THEMES = {
  crypt: {
    floor: ['#2d3453', '#343c5e', '#3b4468', '#434d73'],
    mortar: '#1c1f33',
    face: ['#4a5579', '#3e4868', '#333b58', '#283049'],
    faceMortar: '#1b1d30',
    top: ['#141221', '#181528'],
    rim: '#4a5579',
    accent: ['#2f6a3e', '#3e8948'],
    ambient: [70, 70, 104],
    dust: PC.N,
  },
  catacombs: {
    floor: ['#3a2f36', '#44373e', '#4e4048', '#584951'],
    mortar: '#1f171e',
    face: ['#6b5a5c', '#5c4c50', '#4d3f44', '#3e3238'],
    faceMortar: '#1f171e',
    top: ['#130e13', '#1a1319'],
    rim: '#6b5a5c',
    accent: ['#ead4aa', '#c0b090'],
    ambient: [74, 62, 70],
    dust: PC.a,
  },
  inferno: {
    floor: ['#2e1a20', '#3a2027', '#46262e', '#522c34'],
    mortar: '#140b0f',
    face: ['#5e2b2b', '#4f2424', '#401d1f', '#321719'],
    faceMortar: '#140b0f',
    top: ['#0f0809', '#160b0d'],
    rim: '#7a3530',
    accent: ['#f77622', '#feae34'],
    ambient: [92, 52, 50],
    dust: PC.m,
  },
  // The Undercroft: a crypt's fourth look, laid in 0x72's tiles (tools/art/crypts.mjs) over the
  // same grid (paintTiles). Only some forest crypts (cryptLook); it plays as the crypt its minute
  // makes it (crypt, catacombs or inferno), only its look is its own. The palette is the tiles'
  // own, for what is still painted (a hole broken in its wall). Its fountains light it (addLights).
  undercroft: {
    floor: ['#3a2f2e', '#483b3a', '#56484a', '#775c55'],
    mortar: '#222222',
    face: ['#775c55', '#5e4a46', '#483b3a', '#3a2f2e'],
    faceMortar: '#222222',
    top: ['#120e10', '#171214'],
    rim: '#aa8d7a',
    accent: ['#3d734f', '#4ba747'],
    ambient: [70, 70, 104],
    dust: PC.a,
    tiles: true,
  },
  // The Survival maps' crypts (game/biomes.js crypt.inside): looks alone, as the
  // Undercroft is, each crypt playing as its minute makes it (crypt, catacombs or inferno). The
  // Sunscorch's tombs, cut in sandstone, its painted flecks (the crypt's moss) in ochre; the
  // Frostfell's ice caves, walls of blue ice over a frozen floor, rimed in frost. (The Abyss's are
  // the Inferno's own; the Bloomvale's are the Darkwood's.)
  tomb: {
    floor: ['#4a3a2c', '#554332', '#604c38', '#6b553e'],
    mortar: '#241a14',
    face: ['#9a7a52', '#86683f', '#705634', '#5a4429'],
    faceMortar: '#2e2219',
    top: ['#17110d', '#1e1610'],
    rim: '#b8925f',
    accent: ['#c28569', '#e4a672'],
    ambient: [92, 76, 64],
    dust: PC.t,
  },
  icecave: {
    floor: ['#33465c', '#3b5068', '#445a74', '#4d6580'],
    mortar: '#1a2434',
    face: ['#7aa6c4', '#6690b0', '#527a9a', '#3f6482'],
    faceMortar: '#22324a',
    top: ['#0d1320', '#111a29'],
    rim: '#a9dcff',
    accent: ['#c8f4ec', '#2ce8f5'],
    ambient: [70, 84, 116],
    dust: PC.G,
  },
};

// Which forest crypts wear the Undercroft's look (THEMES.undercroft): about one in three, by its
// crossroads (key 'i,j'), so its name (worlds.js cryptName) and its look agree whenever it is entered.
export const UNDERCROFT_SHARE = 1 / 3;
export function cryptLook(key) {
  const [a, b] = key.split(',').map(Number);
  return hash2(a, b, 44) < UNDERCROFT_SHARE ? 'undercroft' : null;
}

// The crypts' art (public/assets/art/crypts.js, baked by tools/bake-art.mjs): a sprite's frames
// as pixel buffers, and as canvases, each made once and only when first wanted.
const ART = {};
const artBufs = (name) => (ART[name] ??= bakedBuffers(CRYPT_ART[name]));
const CANVASES = {};
const artCanvases = (name) => (CANVASES[name] ??= artBufs(name).map(bufToCanvas));
// One as a prop's sprite (drawProp): its fire, when hot, glowing unlit (drawPropEmissive).
const SPRITES = {};
const isHot = (c) => c >>> 24 && (c & 255) > 180 && ((c >>> 16) & 255) < 90;
function artSprite(name, hot = false) {
  return (SPRITES[name] ??= { frames: artBufs(name).map((b) => new Frame(b, hot ? new Set(CRYPT_ART[name].palette.filter(isHot)) : null)) });
}
// The lava's crust where a pool meets the floor: its outer pixel and its inner one.
const CRUST = ['#140b0f', '#7a2a22'];

// The shortest walk between two tiles of a W x H grid (A*): eight ways, never cutting a corner
// past a blocked tile, a diagonal step costing √2. Returns the tile indices from `from` to
// `to`, both included, or null when `to` can't be reached. blocked(tx, ty): what can't be walked.
const SQRT2 = Math.SQRT2;
const STEPS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2]];
// Its working arrays, kept between calls and refilled: asked again on every tile the hero steps
// onto once the way out is lit (updateWay), it would otherwise make three floor-sized arrays each time.
let scratch = null;
export function findPath(W, H, blocked, from, to) {
  const N = W * H;
  if (from < 0 || to < 0 || from >= N || to >= N) return null;
  const tx = to % W, ty = Math.floor(to / W);
  if (blocked(tx, ty) || blocked(from % W, Math.floor(from / W))) return null;
  // Octile distance: never more than the walk, so the first path out of the heap is a shortest.
  const guess = (i) => {
    const dx = Math.abs((i % W) - tx), dy = Math.abs(Math.floor(i / W) - ty);
    return dx + dy + (SQRT2 - 2) * Math.min(dx, dy);
  };
  if (scratch?.N !== N) scratch = { N, cost: new Float64Array(N), came: new Int32Array(N), done: new Uint8Array(N) };
  const { cost, came, done } = scratch;
  cost.fill(Infinity);
  came.fill(-1);
  done.fill(0);
  // A binary heap of [estimate, tile].
  const heap = [];
  const push = (f, i) => {
    heap.push([f, i]);
    for (let k = heap.length - 1; k > 0; ) {
      const up = (k - 1) >> 1;
      if (heap[up][0] <= heap[k][0]) break;
      [heap[up], heap[k]] = [heap[k], heap[up]];
      k = up;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ; ) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top[1];
  };
  cost[from] = 0;
  push(guess(from), from);
  while (heap.length) {
    const i = pop();
    if (done[i]) continue;
    if (i === to) {
      const path = [to];
      for (let k = to; k !== from; ) path.push((k = came[k]));
      return path.reverse();
    }
    done[i] = 1;
    const x = i % W, y = Math.floor(i / W);
    for (const [dx, dy, step] of STEPS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || blocked(nx, ny)) continue;
      if (dx && dy && (blocked(x + dx, y) || blocked(x, y + dy))) continue;
      const n = ny * W + nx, c = cost[i] + step;
      if (c < cost[n]) {
        cost[n] = c;
        came[n] = i;
        push(c + guess(n), n);
      }
    }
  }
  return null;
}
const pack = (hex, a = 255) => {
  const [r, g, b] = hexToRgb(hex);
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
};

// A Dungeon Run floor's seal (update) holds until two shares are whole, the floor's kills
// (sealGoal) and its time (sealTime), each half of the percentage shown. Blows on the sealed
// guardian break the seal quicker, its ice seen thawing: a third share, the thaw, what the blows
// struck on it would have dealt (strikeSeal), over `hp` of its health. It counts up to
// `most`, as much as either of the others, so with it whole the kills and the time need make up
// only half: a hero who keeps at it breaks the seal in about half the time. A guardian's health is
// what the hero is reckoned to fell by then (Game.spawnBoss's floor multipliers), so a fight's
// worth of blows (hp 1) thaws it all, well inside that half for one who goes to it early.
// Each blow knocks `chips` chips of ice off it and a drop of meltwater; near the hero it drips
// `drip` drops a second at a seal all but broken (fewer the less it is); when the seal breaks
// the ice bursts off in `shards` shards and `melt` drops.
const THAW = { hp: 1, most: 1, chips: 3, drip: 6, shards: 24, melt: 14 };
// The seal is taught, not only shown (a first floor's kills are often done inside two minutes, and
// a wait at an ice statue that nothing explains would follow): on floor 1,
// `first` s in (just after the "Floor 1" banner), a banner says what breaks it; on every floor, once
// the kills are done while blows on it still help, one says to strike it. Each stays `dur` s.
export const SEAL_TELL = { first: 3.4, dur: 4 };
// Leaving a crypt by its stairs or its refuge is meant, as going in is (tuning.js CRYPT_PUSH): he
// holds up on them for `push` s once its lords are slain, `lords` s while one still stands (the
// crypt is lost for good), held on them meanwhile no higher than `top` px below where they lie,
// while a prompt over them says what he leaves behind (Hud.drawReturnStairs). So a step up across
// them in a fight never throws away the crypt's lords, gear and altar.
export const CRYPT_LEAVE = { push: 0.5, lords: 1, top: 2 };
// Whether the hero p stands on stairs s: a floor's stairs down, a crypt's ways up, its hole out.
const onStairs = (p, s) => Math.abs(p.x - s.x) < 12 && p.y > s.y - 6 && p.y < s.y + 14;
// The ice's colours, and its meltwater's (particles).
const ICE = [PC.w, PC.X, PC.c], MELT = [PC.U, PC.c];

// A lava pool's box (x0..x1, y0..y1 in tiles) once laid: an open tile in it from which no walk over
// open floor (four ways: a body can't slip between two corners) leads out of the box goes under
// too, so nothing (a shrine, a chest, a fallen foe's loot) can be set where the hero can't reach.
function sealPool(grid, W, x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (grid[y * W + x] !== FLOOR) continue;
    const seen = [y * W + x];
    let out = false;
    for (let k = 0; k < seen.length && !out; k++) {
      const cx = seen[k] % W, cy = (seen[k] / W) | 0;
      for (let s = 0; s < 4; s++) {
        const nx = cx + STEPS[s][0], ny = cy + STEPS[s][1], i = ny * W + nx;
        if (grid[i] !== FLOOR || seen.includes(i)) continue;
        if (nx < x0 || nx > x1 || ny < y0 || ny > y1) {
          out = true;
          break;
        }
        seen.push(i);
      }
    }
    if (!out) for (const i of seen) grid[i] = LAVA;
  }
}

// A floor's baked canvas (its ground, or the Inferno's glow) on the screen in fixed blocks of the
// world, BLIT px a side, each block's edges rounded from the world, as the Survival ground's chunks
// are (Forest.drawGround). Blitted whole from a pixel cut at the camera, the floor's art pixels would
// take their widths from where that cut fell, so at a fractional scale the bricks and flagstones would
// slip a screen pixel against the props and the actors standing on them whenever the camera moves.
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

export class Dungeon {
  // crypt: { name, theme } for a crypt off the forest road, else a Dungeon Run floor.
  constructor(g, floor, seed, crypt = null) {
    this.g = g;
    // In a crypt monsters chase the hero only once they have seen him (Enemy.aware, sees,
    // wander), round the walls by the flow field. A Dungeon Run floor's horde hunts him from
    // anywhere, and straight through the walls, pillars and lava, following him directly but a
    // little slower while in them (Enemy.update, WALL_PACE; steer, Enemy.walled). The hero's way
    // stays walled.
    this.vision = !!crypt;
    this.throughWalls = !crypt;
    this.floor = floor;
    this.crypt = crypt;
    this.eanasir = !!crypt && cryptHasEaNasir(seed, g.player.hero.id);
    this.info = crypt ? { name: crypt.name, theme: crypt.theme, guardian: null } : FLOORS[floor - 1];
    // How it looks: its theme's, or a crypt's look of its own (crypt.look, cryptLook). What lies
    // where, and what sleeps there, always go by info.theme.
    this.look = (crypt && crypt.look) || this.info.theme;
    this.theme = THEMES[this.look];
    this.seed = seed;
    // A crypt's hoard keeper (KEEPER, populateCrypt): its room, and the champion asleep in it (its
    // id, as a fallen foe's body goes back to the pool and comes out as another).
    this.keepRoom = null;
    this.keeper = null;
    this.keeperId = 0;
    this.dustColor = this.theme.dust;
    this.rng = mulberry32(seed);
    this.props = [];
    this.torches = [];
    this.lavaSpots = [];
    this.stairs = null;
    // The guardian is sealed until enough blood is spilled on this floor.
    this.sealGoal = [900, 1400, 1900][floor - 1];
    this.sealTime = [4, 4.5, 5][floor - 1] * 60; // and enough time to grow stronger
    this.sealStart = g.kills;
    this.sealThaw = 0; // and the blows struck on it while sealed (THAW, strikeSeal)
    // The seal as last reckoned, its percentage and what is left to do (Hud.drawSeal shows them over
    // the guardian), and whether each of its banners has been shown on this floor (SEAL_TELL).
    this.sealPct = 0;
    this.sealAsk = '';
    this.toldSeal = false;
    this.toldStrike = false;
    this.sealed = !crypt;
    this.exit = null;
    this.way = null; // route to the next floor or out of a cleared crypt: { path: [{ x, y, d }], at, t }
    this.huntT = 0;
    this.traps = []; // a crypt's spike plates (TRAP, layTraps): { x, y, off }, a tile's top-left corner
    this.trapT = 0;
    this.trapHitT = 0;
    this.flowT = 0;
    this.seenT = 0;
    this.lastPT = -1;
    this.generate();
    this.bake();
    g.world = this;
    this.populate();
    this.dress();
  }

  // ------------------------------------------------------------- layout --

  generate() {
    const rng = this.rng, small = !!this.crypt;
    const W = (this.W = small ? CRYPT_W : 76), H = (this.H = small ? CRYPT_H : 64);
    const grid = (this.grid = new Uint8Array(W * H).fill(WALL));
    const rooms = (this.rooms = []);
    for (let tries = 0; tries < 600 && rooms.length < (small ? CRYPT_ROOMS : 15); tries++) {
      const w = small ? rng.int(9, 15) : rng.int(9, 17), h = small ? rng.int(8, 12) : rng.int(8, 13);
      const x = rng.int(2, W - w - 3), y = rng.int(3, H - h - 3);
      const r = { x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) };
      if (rooms.some((o) => x < o.x + o.w + 3 && x + w + 3 > o.x && y < o.y + o.h + 3 && y + h + 3 > o.y)) continue;
      rooms.push(r);
    }
    const carve = (x, y) => {
      if (x > 0 && y > 1 && x < W - 1 && y < H - 1) grid[y * W + x] = FLOOR;
    };
    for (const r of rooms) {
      const round = r.w >= 12 && r.h >= 10 && rng() < 0.3;
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (round) {
            const dx = (x + 0.5 - (r.x + r.w / 2)) / (r.w / 2), dy = (y + 0.5 - (r.y + r.h / 2)) / (r.h / 2);
            if (dx * dx + dy * dy > 1.08) continue;
          }
          carve(x, y);
        }
      }
      r.round = round;
    }
    // Minimum spanning tree over room centres, plus a few loops.
    const edges = [];
    const inTree = new Set([0]);
    while (inTree.size < rooms.length) {
      let best = null;
      for (const i of inTree) {
        for (let j = 0; j < rooms.length; j++) {
          if (inTree.has(j)) continue;
          const d = Math.hypot(rooms[i].cx - rooms[j].cx, rooms[i].cy - rooms[j].cy);
          if (!best || d < best[2]) best = [i, j, d];
        }
      }
      inTree.add(best[1]);
      edges.push(best);
    }
    for (let i = 0; i < rooms.length; i++) {
      for (let j = i + 1; j < rooms.length; j++) {
        const d = Math.hypot(rooms[i].cx - rooms[j].cx, rooms[i].cy - rooms[j].cy);
        if (d < 22 && rng() < 0.18 && !edges.some((e) => (e[0] === i && e[1] === j) || (e[0] === j && e[1] === i))) edges.push([i, j, d]);
      }
    }
    for (const [i, j] of edges) {
      const a = rooms[i], b = rooms[j];
      const horizFirst = rng() < 0.5;
      const corridor = (x0, y0, x1, y1) => {
        const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
        let x = x0, y = y0;
        while (x !== x1 || y !== y1) {
          for (let k = -1; k <= 1; k++) {
            if (dx) carve(x, y + k);
            else carve(x + k, y);
          }
          if (x !== x1) x += dx;
          else y += dy;
        }
        for (let k = -1; k <= 1; k++) for (let m = -1; m <= 1; m++) carve(x1 + k, y1 + m);
      };
      if (horizFirst) {
        corridor(a.cx, a.cy, b.cx, a.cy);
        corridor(b.cx, a.cy, b.cx, b.cy);
      } else {
        corridor(a.cx, a.cy, a.cx, b.cy);
        corridor(a.cx, b.cy, b.cx, b.cy);
      }
    }
    // Start in the room nearest a corner; the guardian waits in the room
    // furthest away by walking distance.
    let start = rooms[0];
    for (const r of rooms) if (r.cx + r.cy < start.cx + start.cy) start = r;
    this.startRoom = start;
    const dist = this.bfs(start.cx, start.cy);
    let far = start;
    for (const r of rooms) if (dist[r.cy * W + r.cx] > dist[far.cy * W + far.cx]) far = r;
    this.guardRoom = far;
    this.lordRooms = small ? this.pickLordRooms(start, dist) : [];
    this.start = { x: start.cx * T + T / 2, y: start.cy * T + T / 2 };
    // Pillars in big rooms, lava pools on the last floor (and in the late crypts); none where a
    // guardian or a lord sleeps.
    for (const r of rooms) {
      if (r === start || r === far || this.lordRooms.includes(r)) continue;
      if (r.w >= 13 && r.h >= 10 && !r.round && rng() < 0.55) {
        for (const [px, py] of [[r.x + 3, r.y + 3], [r.x + r.w - 4, r.y + 3], [r.x + 3, r.y + r.h - 3], [r.x + r.w - 4, r.y + r.h - 3]]) {
          grid[py * W + px] = PROP;
          this.props.push({ spr: SPR.pillar, x: px * T + T / 2, y: py * T + T + 1, anim: 0, t: 0 });
        }
      }
      if (this.info.theme === 'inferno' && r.w >= 11 && r.h >= 9 && rng() < 0.6) {
        const lx = r.cx + rng.int(-2, 1), ly = r.cy + rng.int(-1, 1);
        for (let y = ly - 1; y <= ly + 1; y++) for (let x = lx - 2; x <= lx + 2; x++) if (rng() < 0.85) grid[y * W + x] = LAVA;
        sealPool(grid, W, lx - 2, ly - 1, lx + 2, ly + 1);
      }
    }
  }

  // A crypt's lords each sleep in a room of their own, as many as its `lords` (or as there are
  // rooms besides the first): the farthest walk from the stairs first (guardRoom), then each next
  // the room farthest from the stairs and from every lord's room picked so far, so they lie apart.
  pickLordRooms(start, dist) {
    const { W, rooms } = this, n = Math.min(this.eanasir ? 1 : (this.crypt.lords || 2), rooms.length - 1);
    const picked = [], from = [dist];
    while (picked.length < n) {
      let best = null, bd = -1;
      for (const r of rooms) {
        if (r === start || picked.includes(r)) continue;
        const d = Math.min(...from.map((a) => a[r.cy * W + r.cx]));
        if (d > bd) [best, bd] = [r, d];
      }
      if (!best) break;
      picked.push(best);
      from.push(this.bfs(best.cx, best.cy));
    }
    return picked;
  }

  // Whether a solid piece on open tile (x, y) would cut some floor beside it off from the start
  // room's middle (populate's furniture). The grid is left as it was.
  cutsOff(x, y) {
    const { W, grid } = this, i = y * W + x;
    grid[i] = PROP;
    const dist = this.bfs(this.startRoom.cx, this.startRoom.cy, this.reach || (this.reach = new Int16Array(W * this.H)));
    grid[i] = FLOOR;
    return STEPS.slice(0, 4).some(([dx, dy]) => this.tile(x + dx, y + dy) === FLOOR && dist[(y + dy) * W + x + dx] === -1);
  }

  bfs(sx, sy, out) {
    const { W, H, grid } = this;
    const dist = out || new Int16Array(W * H);
    dist.fill(-1);
    const q = this.queue || (this.queue = new Int32Array(W * H));
    let head = 0, tail = 0;
    const s = sy * W + sx;
    if (grid[s] !== FLOOR) return dist;
    dist[s] = 0;
    q[tail++] = s;
    while (head < tail) {
      const c = q[head++];
      const cx = c % W, cy = (c / W) | 0;
      const d = dist[c] + 1;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const n = ny * W + nx;
          if (dist[n] !== -1 || grid[n] !== FLOOR) continue;
          if (dx && dy && (grid[cy * W + nx] !== FLOOR || grid[ny * W + cx] !== FLOOR)) continue;
          dist[n] = d;
          q[tail++] = n;
        }
      }
    }
    return dist;
  }

  // -------------------------------------------------------------- bake --

  tile(x, y) {
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return WALL;
    return this.grid[y * this.W + x];
  }

  isWall(x, y) {
    return this.tile(x, y) === WALL;
  }

  bake() {
    const { W, H, theme } = this;
    // Its torches, cracks and cobwebs by the floor (where its torches stand moves the dice
    // their embers roll); each tile's shading by the seed too (hash), so no two crypts share it.
    const rng = mulberry32(this.floor * 1013 + 7);
    const pw = W * T, ph = H * T;
    const c = (this.canvas = makeCanvas(pw, ph));
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(pw, ph);
    const px = new Uint32Array(img.data.buffer);
    const em = (this.emissive = makeCanvas(pw, ph));
    const ectx = em.getContext('2d');
    const eimg = ectx.createImageData(pw, ph);
    const epx = new Uint32Array(eimg.data.buffer);
    const F = theme.floor.map((h) => pack(h)), FM = pack(theme.mortar);
    const FACE = theme.face.map((h) => pack(h)), FACEM = pack(theme.faceMortar);
    const TOP = theme.top.map((h) => pack(h)), RIM = pack(theme.rim);
    const LAVA_C = ['#be4a2f', '#f77622', '#feae34', '#fee761'].map((h) => pack(h));
    // The Undercroft's banners (tile indices of the faces they hang on) and fountains (tileFaces).
    this.banners = [];
    this.fountains = [];
    const set = (x, y, col) => {
      if (x >= 0 && y >= 0 && x < pw && y < ph) px[y * pw + x] = col;
    };
    const hash = (x, y) => {
      let h = (x * 374761393 + y * 668265263 + this.floor * 2147483647 + Math.imul(this.seed | 0, 1597334677)) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };

    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        const t = this.tile(tx, ty);
        const ox = tx * T, oy = ty * T;
        if (t === WALL) {
          // Dark wall top with a light rim where it meets the floor.
          for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set(ox + x, oy + y, TOP[hash(ox + x, oy + y) < 0.15 ? 1 : 0]);
          const fl = (x, y) => this.tile(x, y) !== WALL;
          if (fl(tx - 1, ty)) for (let y = 0; y < T; y++) set(ox, oy + y, RIM);
          if (fl(tx + 1, ty)) for (let y = 0; y < T; y++) set(ox + T - 1, oy + y, RIM);
          if (fl(tx, ty + 1)) for (let x = 0; x < T; x++) set(ox + x, oy + T - 1, RIM);
          continue;
        }
        // Stagger the courses by half a flagstone. Work in global x so the
        // two halves straddling a tile boundary get the same stone and bevel.
        const shift = ty % 2 ? 8 : 0;
        const sill = this.isWall(tx, ty - 1);
        const kerb = this.isWall(tx - 1, ty) ? 1 : this.isWall(tx + 1, ty) ? -1 : 0;
        for (let y = 0; y < T; y++) {
          for (let x = 0; x < T; x++) {
            const gx = ox + x, gy = oy + y;
            const slab = Math.floor((gx + shift) / T), u = (gx + shift) % T;
            const sv = hash(slab, ty * 3);
            let k = Math.floor(clamp(sv * 3.2 + BAYER[(gy & 3) * 4 + (gx & 3)] * 0.6 + (hash(gx, gy) - 0.5) * 0.5, 0, 3.99));
            let col = F[k];
            if (!y || !u || (u === 1 && y === 1)) col = FM;
            else if (y === 1 || u === 1) col = F[Math.min(3, k + 1)];
            else if (y === T - 1 || u === T - 1) col = F[Math.max(0, k - 1)];
            else if (sv > 0.87 && Math.abs(y - 8) + Math.abs(u - 8) === 4) col = F[y < 8 ? 0 : 3];
            // The foot of a wall casts a scalloped shadow. A slim ledge
            // runs the length of side walls, interrupted by door openings.
            if (kerb) {
              const edge = kerb > 0 ? x : T - 1 - x;
              if (!edge || edge === 3) col = FACEM;
              else if (edge < 3) col = FACE[y === 0 ? 3 : edge === 1 ? 0 : 2];
            }
            if (sill && y < 5) col = y < 2 || u === 0 ? FM : F[Math.max(0, k - 2)];
            set(gx, gy, col);
          }
        }
        // Cracks.
        if (rng() < 0.18) {
          let x = rng.int(2, 13), y = rng.int(2, 13);
          for (let i = 0; i < rng.int(4, 9); i++) {
            set(ox + x, oy + y, FM);
            x = clamp(x + rng.int(-1, 1), 1, 14);
            y = clamp(y + rng.int(0, 1), 1, 14);
          }
        }
        // Ambient occlusion under wall faces and beside walls.
        if (this.isWall(tx, ty - 1)) {
          for (let y = 0; y < 5; y++) for (let x = 0; x < T; x++) if (BAYER[(y & 3) * 4 + (x & 3)] + 0.5 > y / 5) set(ox + x, oy + y, FM);
        }
        if (this.isWall(tx - 1, ty)) for (let y = 0; y < T; y++) if ((y & 1) === 0) set(ox, oy + y, FM);
        if (this.isWall(tx + 1, ty)) for (let y = 0; y < T; y++) if ((y & 1) === 1) set(ox + T - 1, oy + y, FM);
        if (t === LAVA) {
          // Lucifer's lava (crypts.mjs), its first frame: a quarter of its 2x2-tile surface. It
          // moves, and glows unlit, as drawLava paints it again each frame.
          const lb = artBufs('lava')[0], qx = (tx & 1) * T, qy = (ty & 1) * T;
          for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set(ox + x, oy + y, lb.d[(qy + y) * lb.w + qx + x]);
          this.lavaSpots.push({ x: ox + T / 2, y: oy + T / 2, tx, ty });
        }
      }
    }

    // Wall faces (wall with floor below), extended 8px upward for height.
    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        if (!this.isWall(tx, ty) || this.isWall(tx, ty + 1)) continue;
        const ox = tx * T, oy = ty * T - 8;
        for (let y = 0; y < T + 8; y++) {
          const row = Math.floor(y / 6);
          const brickShift = row % 2 ? 4 : 0;
          for (let x = 0; x < T; x++) {
            const gx = ox + x, gy = oy + y;
            let col;
            if (y < 2) col = y === 0 ? RIM : FACE[0];
            else if (y % 6 === 1 || (x + brickShift + tx * 16) % 8 === 0) col = FACEM;
            else {
              const shade = y > T + 3 ? 3 : y > T - 2 ? 2 : (hash(gx >> 3, gy) < 0.2 ? 1 : 0) + (BAYER[(gy & 3) * 4 + (gx & 3)] > 0.3 ? 1 : 0);
              col = FACE[Math.min(3, shade)];
            }
            // Capstones, recessed courses and intermittent brass studs.
            if (y === 2 || y === T + 3) col = FACEM;
            if (y === 3 || y === T + 4) col = x ? FACE[0] : FACEM;
            if (tx % 3 === 0 && x >= 5 && x <= 11) {
              const d = Math.abs(x - 8) + Math.abs(y - 11);
              if (d <= 3) col = d === 3 ? FACEM : d === 2 ? FACE[y < 11 ? 0 : 3] : pack(y < 12 ? '#bb9565' : '#694340');
            }
            set(gx, gy, col);
          }
        }
        // Theme details on faces.
        const r = rng();
        if (this.info.theme === 'catacombs' && r < 0.25) {
          // Skull niche.
          const nx = ox + 4, ny = oy + 8;
          for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) set(nx + x, ny + y, FACEM);
          const sk = SPR.h_skull.frames[0].buf;
          for (let y = 0; y < sk.h; y++) for (let x = 0; x < sk.w; x++) if (sk.d[y * sk.w + x] >>> 24) set(nx + 1 + x, ny + 1 + y, sk.d[y * sk.w + x]);
        } else if (this.info.theme === 'inferno' && r < 0.35) {
          // Glowing crack.
          let x = rng.int(3, 12), y = 4;
          while (y < T + 4) {
            set(ox + x, oy + y, LAVA_C[1]);
            epx[(oy + y) * pw + ox + x] = LAVA_C[rng() < 0.5 ? 1 : 2];
            x = clamp(x + rng.int(-1, 1), 1, 14);
            y++;
          }
        } else if (this.info.theme === 'crypt' && r < 0.12) {
          // Moss.
          for (let i = 0; i < 10; i++) set(ox + rng.int(0, 15), oy + rng.int(10, T + 6), pack(rng.pick(theme.accent)));
        }
      }
    }
    // A look laid in tiles (the Undercroft) over all that was painted: the same grid, the same
    // draws of rng above (the torches below fall where its theme's would), only the pixels its own.
    if (theme.tiles) {
      this.paintTiles(set);
      epx.fill(0);
    }
    // The lava's crust, where a pool meets the floor.
    this.lavaTiles = this.lavaSpots.map((l) => {
      const open = (x, y) => this.tile(x, y) !== LAVA;
      const edges = (open(l.tx, l.ty - 1) ? 1 : 0) | (open(l.tx + 1, l.ty) ? 2 : 0) | (open(l.tx, l.ty + 1) ? 4 : 0) | (open(l.tx - 1, l.ty) ? 8 : 0);
      return { tx: l.tx, ty: l.ty, edges, phase: hash2(l.tx >> 1, l.ty >> 1, 7) };
    });
    const CR = CRUST.map((h) => pack(h));
    for (const { tx, ty, edges } of this.lavaTiles) {
      const ox = tx * T, oy = ty * T;
      for (let k = 1; k >= 0; k--) {
        for (let i = 0; i < T; i++) {
          if (edges & 1) set(ox + i, oy + k, CR[k]);
          if (edges & 2) set(ox + T - 1 - k, oy + i, CR[k]);
          if (edges & 4) set(ox + i, oy + T - 1 - k, CR[k]);
          if (edges & 8) set(ox + k, oy + i, CR[k]);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    ectx.putImageData(eimg, 0, 0);

    // Stamped decor: cobwebs in room corners, bones, blood, banners.
    for (const r of this.rooms) {
      if (!theme.tiles && (r === this.startRoom || hash(r.cx, r.cy) > 0.62)) {
        let clear = true;
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++)
          if (this.tile(r.cx + x, r.cy + y) !== FLOOR) clear = false;
        // Props stay on clear floor either side of the landing. The room
        // hash varies the debris without advancing the floor's random stream.
        if (clear) layRoom(ctx, this.look, r.cx * T + T / 2, r.cy * T + T / 2, r === this.startRoom, hash(r.cy, r.cx));
      }
      if (rng() < 0.6) ctx.drawImage(SPR.cobweb.frames[0].c, r.x * T, r.y * T);
      if (rng() < 0.5) {
        const w = SPR.cobweb.frames[0].cf;
        ctx.drawImage(w, (r.x + r.w) * T - w.width, r.y * T);
      }
      for (let i = 0; i < 3; i++) {
        if (rng() < 0.5) {
          const name = this.info.theme === 'catacombs' ? rng.pick(['bonepile', 'skullpile', 'bonepile']) : rng.pick(['bonepile', 'rubble']);
          const fx = rng.int(r.x + 1, r.x + r.w - 2), fy = rng.int(r.y + 1, r.y + r.h - 2);
          if (this.tile(fx, fy) === FLOOR) ctx.drawImage(SPR[name].frames[0].c, fx * T, fy * T + 6);
        }
      }
      // Torches and banners along the north wall.
      for (let x = r.x + 1; x < r.x + r.w - 1; x += rng.int(3, 5)) {
        let y = r.y;
        while (y < r.y + r.h && !this.isWall(x, y - 1)) y++;
        if (!this.isWall(x, y - 1) || this.tile(x, y) !== FLOOR) continue;
        if (rng() < 0.55) this.torches.push({ x: x * T + T / 2, y: y * T - 4, t: rng() * 10 });
        else if (this.info.theme !== 'catacombs' && rng() < 0.3) {
          // The Undercroft hangs a banner of its own tiles there (tileFaces).
          if (theme.tiles) this.banners.push((y - 1) * W + x);
          else ctx.drawImage(SPR.banner.frames[0].c, x * T + 3, (y - 1) * T - 4);
        }
      }
    }
    if (theme.tiles) this.tileFaces(ctx);

    // Fog of war: one pixel per tile.
    this.seen = new Uint8Array(W * H);
    this.fog = makeCanvas(W, H);
    this.fogCtx = this.fog.getContext('2d');
    this.fogImg = this.fogCtx.createImageData(W, H);
    for (let i = 0; i < W * H; i++) this.fogImg.data[i * 4 + 3] = 255;
    this.fogDirty = true;
    this.flow = new Int16Array(W * H).fill(-1);
  }

  // The Undercroft's tiles (0x72's DungeonTileset II, crypts.mjs) over the baked grid, into its
  // pixels (set): a floor tile on every open tile (lava keeps its own), shadowed under a wall;
  // the dark of a wall's top, with a stone strip along each side of it the floor sees; and on a
  // wall facing the floor its bricks, running 8 px up under their cap as a painted face does.
  paintTiles(set) {
    const { W, H } = this;
    const floors = artBufs('ucFloor'), brick = artBufs('ucFace')[0], cap = artBufs('ucCap')[0], [sideE, sideW] = artBufs('ucSides');
    const TOP = this.theme.top.map((h) => pack(h)), AO = pack(this.theme.mortar);
    // Rows y0 to y1 (not included) of b, their top row at (ox, oy).
    const blit = (b, ox, oy, y0 = 0, y1 = b.h) => {
      for (let y = y0; y < y1; y++) {
        for (let x = 0; x < b.w; x++) {
          const c = b.d[y * b.w + x];
          if (c >>> 24) set(ox + x, oy + y - y0, c);
        }
      }
    };
    // The cap's first row: what lies above it in its tile is clear.
    let capTop = 0;
    while (capTop < cap.h - 1 && !cap.d.slice(capTop * cap.w, (capTop + 1) * cap.w).some((c) => c >>> 24)) capTop++;
    this.capTop = capTop;
    const open = (x, y) => this.tile(x, y) !== WALL;
    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        const t = this.tile(tx, ty), ox = tx * T, oy = ty * T;
        if (t === LAVA) continue;
        if (t !== WALL) {
          // Mostly the plain slab, one in seven a cracked or worn one.
          const h = hash2(tx, ty, 9);
          blit(floors[h < 0.86 ? 0 : 1 + Math.floor(hash2(tx, ty, 10) * (floors.length - 1))], ox, oy);
          if (!open(tx, ty - 1)) for (let y = 0; y < 4; y++) for (let x = 0; x < T; x++) if (BAYER[(y & 3) * 4 + (x & 3)] + 0.5 > (y + 1) / 5) set(ox + x, oy + y, AO);
          continue;
        }
        for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) set(ox + x, oy + y, TOP[hash2(ox + x, oy + y, 11) < 0.15 ? 1 : 0]);
        if (open(tx + 1, ty)) blit(sideE, ox, oy);
        if (open(tx - 1, ty)) blit(sideW, ox, oy);
        if (open(tx, ty - 1)) blit(cap, ox, oy, capTop);
      }
    }
    for (let ty = 0; ty < H; ty++) {
      for (let tx = 0; tx < W; tx++) {
        if (this.tile(tx, ty) !== WALL || !open(tx, ty + 1)) continue;
        const ox = tx * T, oy = ty * T;
        blit(brick, ox, oy - 8, T - 8);
        blit(brick, ox, oy);
        blit(cap, ox, oy - 8, capTop);
      }
    }
  }

  // The Undercroft's faces, once the torches are up (none hidden behind what hangs here): its
  // banners where another crypt's would hang, now and then a broken brick or goo running down to a
  // puddle, and a few fountains (drawn moving: drawGroundProps; lit: addLights), red in a crypt of
  // the Inferno's minutes, else blue. All from a rng of its own: the dungeon's draws are untouched.
  tileFaces(ctx) {
    const { W, H } = this, deco = mulberry32((this.seed ^ 0x2545f491) >>> 0);
    const faces = artCanvases('ucFace'), goo = artCanvases('ucGooBase')[0], top = artCanvases('ucFountainTop')[0];
    // Two colours of banner to a crypt (faces 3-6: red, blue, green, yellow).
    const colours = shuffle([3, 4, 5, 6], deco).slice(0, 2);
    const red = this.info.theme === 'inferno';
    for (let ty = 1; ty < H - 1; ty++) {
      for (let tx = 1; tx < W - 1; tx++) {
        if (!this.isWall(tx, ty) || this.tile(tx, ty + 1) !== FLOOR) continue;
        const ox = tx * T, oy = ty * T, i = ty * W + tx;
        if (this.faceHung(tx, ty)) continue;
        if (this.banners.includes(i)) {
          ctx.drawImage(faces[colours[deco() < 0.5 ? 0 : 1]], ox, oy);
          continue;
        }
        const r = deco();
        if (r < 0.05) ctx.drawImage(faces[r < 0.025 ? 1 : 2], ox, oy);
        else if (r < 0.075) {
          ctx.drawImage(faces[7], ox, oy);
          ctx.drawImage(goo, ox, oy + T);
        } else if (r < 0.16 && this.fountains.length < 6 && this.isWall(tx, ty - 1) && this.isWall(tx - 1, ty) && this.isWall(tx + 1, ty)
          && !this.fountains.some((f) => Math.abs(f.tx - tx) + Math.abs(f.ty - ty) < 8)) {
          ctx.drawImage(top, ox, oy - 8 - this.capTop);
          this.fountains.push({ tx, ty, red, phase: deco() });
        }
      }
    }
  }

  // What the dungeon wears beyond its tiles, once it is filled (so nothing stands where a box or a
  // barrel does), all from a rng of its own: none of it blocks the way or is in anyone's.
  // Every lord's room (a Dungeon Run floor's guardian's) is dressed (dressLordRoom); the Inferno
  // burns Lucifer's torches and hangs its lava lamps and standing flags (dressInferno); the
  // Undercroft raises 0x72's columns where the others stand pillars.
  dress() {
    const deco = mulberry32((this.seed ^ 0x68e31da4) >>> 0), W = this.W;
    this.torchSprite = this.look === 'inferno' ? artSprite('lavaTorch', true) : SPR.torch;
    for (const t of this.torches) {
      t.spr = this.torchSprite;
      t.anim = 9;
    }
    this.flameAt = this.look === 'inferno' ? 19 : 8;
    if (this.look === 'undercroft') for (const p of this.props) if (p.spr === SPR.pillar) p.spr = artSprite('ucColumn');
    const taken = new Set();
    for (const e of this.g.enemies) if (e.prop) taken.add(Math.floor(e.y / T) * W + Math.floor(e.x / T));
    for (const p of this.props) taken.add(Math.floor((p.y - 2) / T) * W + Math.floor(p.x / T));
    const spot = {
      // Open floor no box, barrel or prop stands on.
      free: (x, y) => this.tile(x, y) === FLOOR && !taken.has(y * W + x),
      take: (x, y) => taken.add(y * W + x),
      // A torch, or the Undercroft's fountain, on the face over floor tile (x, y).
      torch: (x, y) => this.faceHung(x, y - 1),
      // The floor tile at the foot of the wall over column x of room r: the first, from the
      // room's top, with a wall to its north; or -1.
      north: (r, x) => {
        for (let y = r.y; y < r.y + r.h; y++) if (this.tile(x, y) === FLOOR && this.isWall(x, y - 1)) return y;
        return -1;
      },
    };
    for (const r of this.crypt ? this.lordRooms : [this.guardRoom]) this.dressLordRoom(r, deco, spot);
    if (this.look === 'inferno') this.dressInferno(deco, spot);
    if (this.crypt) {
      // The landing is a landmark on the way back. Keep the two fires paired,
      // clear of the walls, the path through the middle and any starting chests.
      const { cx, cy } = this.startRoom, spr = brazier(this.look);
      for (const [dx, dy] of [[3, -2], [2, -2], [3, -1], [2, -1]]) {
        const y = cy + dy;
        if (!spot.free(cx - dx, y) || !spot.free(cx + dx, y)) continue;
        for (const sign of [-1, 1]) {
          this.props.push({ x: (cx + sign * dx + 0.5) * T, y: (y + 0.8) * T, spr,
            t: sign + 1, anim: 7, light: spr.light });
        }
        break;
      }
    }
  }

  // A lord's room: Lucifer's red carpet under him, an arched door in the wall behind it, a suit of
  // armour standing to either side of that, and maybe a pool of blood on the floor.
  dressLordRoom(r, deco, spot) {
    const ctx = this.canvas.getContext('2d');
    const carpet = artCanvases('carpet')[0];
    ctx.drawImage(carpet, Math.round(r.cx * T + T / 2 - carpet.width / 2), Math.round(r.cy * T + T / 2 - carpet.height / 2));
    // The door: in a stretch of wall, deep enough for its arch, with no torch on it.
    const door = artCanvases('door')[0];
    let at = r.cx;
    for (const x of [r.cx, r.cx - 1, r.cx + 1, r.cx - 2, r.cx + 2]) {
      const y = spot.north(r, x);
      if (y < 0 || spot.torch(x, y) || !this.isWall(x, y - 2) || !this.isWall(x - 1, y - 1) || !this.isWall(x + 1, y - 1)) continue;
      ctx.drawImage(door, x * T + Math.floor((T - door.width) / 2), y * T - door.height);
      at = x;
      break;
    }
    for (const [side, name] of [[-1, 'armourAxe'], [1, 'armourShield']]) {
      for (const d of [2, 3]) {
        const x = at + side * d, y = spot.north(r, x);
        if (y < 0 || !spot.free(x, y) || spot.torch(x, y)) continue;
        spot.take(x, y);
        this.props.push({ spr: artSprite(name), x: x * T + T / 2, y: y * T + T - 2, anim: 0, t: 0 });
        break;
      }
    }
    if (deco() < 0.65) {
      for (let k = 0; k < 12; k++) {
        const x = deco.int(r.x + 1, r.x + r.w - 2), y = deco.int(r.y + 1, r.y + r.h - 2);
        if (Math.abs(x - r.cx) <= 3 && Math.abs(y - r.cy) <= 3) continue;
        if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => this.tile(x + dx, y + dy) === FLOOR)) continue;
        const pool = bufToCanvas(this.bloodPool(deco));
        ctx.drawImage(pool, Math.round(x * T + T / 2 - pool.width / 2), Math.round(y * T + T / 2 - pool.height / 2));
        break;
      }
    }
  }

  // A pool of blood: a wobbling oval cut from Lucifer's blood (crypts.mjs), rimmed dark, with a
  // few drops about it.
  bloodPool(deco) {
    const tex = artBufs('blood')[0], w = deco.int(20, 28), h = deco.int(11, 14);
    const b = { w: w + 4, h: h + 4, d: new Uint32Array((w + 4) * (h + 4)) };
    const p1 = deco() * TAU, p2 = deco() * TAU, sx = deco.int(0, tex.w - 1), sy = deco.int(10, tex.h - h - 3);
    const inside = (x, y) => {
      const dx = (x + 0.5 - b.w / 2) / (w / 2), dy = (y + 0.5 - b.h / 2) / (h / 2), a = Math.atan2(dy, dx);
      return dx * dx + dy * dy < (1 + 0.16 * Math.sin(3 * a + p1) + 0.1 * Math.sin(5 * a + p2)) ** 2 * 0.8;
    };
    const RIM = pack('#2a0d10');
    for (let y = 0; y < b.h; y++) {
      for (let x = 0; x < b.w; x++) {
        if (inside(x, y)) b.d[y * b.w + x] = tex.d[(sy + y) * tex.w + ((sx + x) % tex.w)];
        else if (inside(x - 1, y) || inside(x + 1, y) || inside(x, y - 1) || inside(x, y + 1)) b.d[y * b.w + x] = RIM;
      }
    }
    for (let k = 0; k < 4; k++) {
      const x = deco.int(0, b.w - 1), y = deco.int(0, b.h - 1);
      if (!b.d[y * b.w + x]) b.d[y * b.w + x] = tex.d[(sy + 2) * tex.w + 3];
    }
    return b;
  }

  // The Inferno: Lucifer's standing flags against the north walls of some rooms, its lava lamps
  // hung on others (glowing, though they light nothing: the floor stays as dark as it was).
  dressInferno(deco, spot) {
    for (const r of this.rooms) {
      if (r === this.startRoom) continue;
      const wants = [deco() < 0.45 && 'flag', deco() < 0.5 && 'lamp'].filter(Boolean);
      for (const what of wants) {
        for (let k = 0; k < 6; k++) {
          const x = deco.int(r.x + 1, r.x + r.w - 2), y = spot.north(r, x);
          if (y < 0 || spot.torch(x, y) || !spot.free(x, y) || !this.isWall(x - 1, y - 1) || !this.isWall(x + 1, y - 1)) continue;
          spot.take(x, y);
          if (what === 'flag') this.props.push({ spr: artSprite('lavaFlag'), x: x * T + T / 2, y: y * T + T - 3, anim: CRYPT_ART.lavaFlag.fps, t: deco() * 12 });
          else this.props.push({ spr: artSprite('lavaLamp', true), x: x * T + T / 2, y: y * T - 2, anim: CRYPT_ART.lavaLamp.fps, t: deco() * 3 });
          break;
        }
      }
    }
  }

  // The lava, moving: each 2x2 tiles of it a frame of Lucifer's bubbling surface of its own
  // (phase), its crust over it where it meets the floor. Lit with the ground (drawGroundProps),
  // and again unlit over the dark (drawOverlay).
  drawLava(ctx, cam, time, crust = true) {
    const S = cam.S, frames = artCanvases('lava'), n = frames.length, fps = CRYPT_ART.lava.fps;
    // World pixels to the screen's, rounded alike for every tile, so neighbours neither gap nor overlap.
    const sx = (wx) => Math.round((wx - cam.x) * S), sy = (wy) => Math.round((wy - cam.y) * S);
    // The world's box (x0, y0) to (x1, y1) on the screen, in the fill colour.
    const fill = (x0, y0, x1, y1) => ctx.fillRect(sx(x0), sy(y0), sx(x1) - sx(x0), sy(y1) - sy(y0));
    for (const l of this.lavaTiles) {
      const x = l.tx * T, y = l.ty * T;
      if (x + T < cam.x || y + T < cam.y || x > cam.x + cam.W || y > cam.y + cam.H) continue;
      const f = frames[Math.floor(time * fps + l.phase * n) % n];
      // The glow alone (crust false) leaves the crust out.
      const e = crust ? 0 : l.edges, a = e & 8 ? 2 : 0, b = e & 2 ? 2 : 0, c = e & 1 ? 2 : 0, d = e & 4 ? 2 : 0;
      const X0 = sx(x + a), Y0 = sy(y + c);
      ctx.drawImage(f, (l.tx & 1) * T + a, (l.ty & 1) * T + c, T - a - b, T - c - d, X0, Y0, sx(x + T - b) - X0, sy(y + T - d) - Y0);
      if (!crust || !l.edges) continue;
      for (let k = 1; k >= 0; k--) {
        ctx.fillStyle = CRUST[k];
        if (l.edges & 1) fill(x, y + k, x + T, y + k + 1);
        if (l.edges & 2) fill(x + T - k - 1, y, x + T - k, y + T);
        if (l.edges & 4) fill(x, y + T - k - 1, x + T, y + T - k);
        if (l.edges & 8) fill(x + k, y, x + k + 1, y + T);
      }
    }
  }

  populate() {
    const g = this.g, rng = this.rng;
    const rooms = this.rooms.filter((r) => r !== this.startRoom && r !== this.guardRoom);
    // Breakables hugging the walls: in each room one row of 2-5 (data/waves.js PROP_SITES.boxes)
    // along one wall, never two on a tile. The rooms' middles, where the hero starts and the
    // guardians sleep, stay clear.
    const boxed = new Set();
    for (const r of this.rooms) {
      // A die drawn and set aside, so that every roll after it (each seed's boxes, furniture and
      // packs) lands where the seeded crypt and floor tests pin it.
      rng();
      const side = rng.int(0, 3), n = rng.int(...PROP_SITES.boxes);
      // The west and east walls run north-south, the north and south ones east-west.
      const along = side < 2, lo = along ? r.y + 1 : r.x + 1, hi = (along ? r.y + r.h : r.x + r.w) - 2;
      const at = clamp(rng.int(lo, hi) - (n >> 1), lo, hi - n + 1);
      for (let k = 0; k < n; k++) {
        const x = along ? (side === 0 ? r.x + 1 : r.x + r.w - 2) : at + k;
        const y = along ? at + k : side === 2 ? r.y + 1 : r.y + r.h - 2;
        if (boxed.has(y * this.W + x) || this.tile(x, y) !== FLOOR) continue;
        boxed.add(y * this.W + x);
        const type = this.info.theme === 'catacombs' ? rng.pick(['urn', 'urn', 'barrel']) : rng.pick(['barrel', 'crate', 'urn']);
        g.spawnEnemy(type, x * T + T / 2, y * T + T - 2, { instant: true });
      }
      // Decorative furniture.
      if (r !== this.startRoom && rng() < 0.5) {
        const x = rng.int(r.x + 2, r.x + r.w - 3), y = rng.int(r.y + 2, r.y + r.h - 3);
        if (this.tile(x, y) === FLOOR && Math.abs(x - r.cx) + Math.abs(y - r.cy) > 2) {
          const name = rng.pick(this.info.theme === 'inferno' ? ['brazier', 'statue'] : ['brazier', 'statue', 'sarcophagus', 'candles']);
          const solid = name !== 'candles';
          // A solid piece goes only where it walls off no floor: by a lava pool it could stand on
          // the one tile a pocket sealPool left open leads out by, and a shrine, a chest or a
          // fallen foe's loot could then lie where the hero can't reach. The pools' tiles are
          // baked by now, so the piece makes way rather than the pocket going under.
          if (solid && this.cutsOff(x, y)) continue;
          if (solid) this.grid[y * this.W + x] = PROP;
          this.props.push({
            spr: SPR[name], x: x * T + T / 2, y: y * T + T - 1, anim: name === 'brazier' ? 8 : name === 'candles' ? 3 : 0, t: rng() * 10,
            light: name === 'brazier' ? ['fire', 100] : name === 'candles' ? ['warm', 50] : null,
          });
        }
      }
    }
    if (this.crypt) return this.populateCrypt();
    // Shrines and a treasure chest in side rooms.
    const shuffled = shuffle(rooms.slice(), rng);
    for (let i = 0; i < Math.min(2, shuffled.length); i++) {
      const r = shuffled[i];
      g.addShrine(r.cx * T + T / 2, r.cy * T + T / 2, rng.pick(SHRINE_TYPES));
    }
    if (shuffled[2]) {
      const r = shuffled[2];
      g.addPickup('chest', r.cx * T + T / 2, r.cy * T + T / 2, 0, { kind: 'elite', pop: false });
    }
    // The guardian sleeps at the far end.
    const gr = this.guardRoom;
    this.guardian = g.spawnBoss(this.info.guardian, gr.cx * T + T / 2, gr.cy * T + T / 2, { sleeping: true });
    if (this.guardian) this.guardian.sealed = true;
    // The spawn ring (spawnCands, farCands) is needed before the first spawn.
    this.updateFlow(true);
  }

  // A crypt: a sleeping pack in every room but the first, and in each lord's room (lordRooms) its
  // lord, asleep in the middle of a smaller pack, its guard (they wake together: wakeLords). The
  // stairs up are where you came in. guardian is the lord of the farthest room, lordCount how
  // many lords there are.
  // A crypt's spike plates (TRAP): a row across the middle of some of its rooms, along its longer side.
  layTraps() {
    const dice = mulberry32((this.seed ^ 0x5b1c3e) >>> 0);
    for (const r of this.rooms) {
      if (r === this.startRoom || this.lordRooms.includes(r) || dice() >= TRAP.share) continue;
      const across = r.w >= r.h;
      for (let i = across ? r.x : r.y, k = 0; i < (across ? r.x + r.w : r.y + r.h); i++, k++) {
        const tx = across ? i : r.cx, ty = across ? r.cy : i;
        if (this.tile(tx, ty) === FLOOR) this.traps.push({ x: tx * T, y: ty * T, off: (k % 2) * TRAP_TURN / 2 });
      }
    }
  }

  // The hoard keeper's room (KEEPER): of the side rooms (neither the stairs' nor a lord's), the one
  // whose middle is the longest walk from the stairs and from every lord's; none in Ea-nasir's
  // crypt. A room whose middle can't be walked to (a pillar, lava) is never picked. No dice.
  pickKeepRoom() {
    if (this.eanasir) return null;
    const { W } = this;
    const from = [this.bfs(this.startRoom.cx, this.startRoom.cy), ...this.lordRooms.map((r) => this.bfs(r.cx, r.cy))];
    let best = null, bd = -1;
    for (const r of this.rooms) {
      if (r === this.startRoom || this.lordRooms.includes(r)) continue;
      let d = Infinity;
      for (const a of from) d = Math.min(d, a[r.cy * W + r.cx]);
      if (d > bd) [best, bd] = [r, d];
    }
    return best;
  }

  // The hoard keeper: a named champion (never Stoneskin or Swift, as a lord) asleep at (x, y) among
  // its room's pack, of the kind that room rolled there (its map's Skeleton for a rat or a bat: a
  // Myconid in the Bloomvale), at half a lord's health whatever its kind or the minute. Its affix and
  // name are a lord's (spawner.js rollChampion), thrown with `dice` (the crypt's own stream: luck
  // plays no part, and Math.random is left alone). No chest stands about: it leaves its own when it
  // falls (Game.killEnemy), as a champion does.
  spawnKeeper(rolled, x, y, pack, dice) {
    const g = this.g, type = ENEMIES[rolled].fry ? g.map.fallback || KEEPER.kind : rolled;
    const { mod, name } = rollChampion(dice, true);
    const hpMul = g.diff.health * g.map.foe.hp * CRYPT_LORD.health * KEEPER.health * ENEMIES[CRYPT_LORD_TYPES[0]].hp / ENEMIES[type].hp;
    const e = g.spawnEnemy(type, x * T + T / 2, y * T + T / 2, { hpMul, dmgMul: 1.3, elite: true, mod, name, instant: true, dormant: true, pack });
    if (!e) return null;
    e.xp *= 8;
    this.keeper = e;
    this.keeperId = e.id;
    return e;
  }

  // What a plate is doing now: 'warn', 'up' or 'down'.
  trapState(t) {
    const u = (this.trapT + t.off) % TRAP_TURN;
    return u < TRAP.warn ? 'warn' : u < TRAP.warn + TRAP.up ? 'up' : 'down';
  }

  populateCrypt() {
    this.layTraps();
    const g = this.g, rng = this.rng, phase = g.phase;
    const st = g.spawner.stats(phase);
    // The hoard keeper's room, and its affix and name on a stream of their own, so the crypt's own
    // dice are untouched (KEEPER).
    this.keepRoom = this.pickKeepRoom();
    this.keeper = null;
    this.keeperId = 0;
    const dice = mulberry32((this.seed ^ 0x7a17) >>> 0);
    let pack = 0;
    this.guardian = null;
    this.lordCount = 0;
    for (const r of this.rooms) {
      if (r === this.startRoom) continue;
      pack++;
      const lordly = this.lordRooms.includes(r);
      const full = Math.min(9, Math.max(3, Math.round((r.w * r.h) / 24)) + Math.floor(phase / 8));
      const packSize = lordly ? Math.round(full * GUARD) : full;
      const n = openingTomb(g) && !this.eanasir ? Math.min(packSize, lordly ? 1 : 2) : packSize;
      for (let k = 0; k < n; k++) {
        const x = rng.int(r.x + 1, r.x + r.w - 2), y = rng.int(r.y + 1, r.y + r.h - 2);
        if (this.tile(x, y) !== FLOOR) continue;
        const type = g.spawner.pickType(phase);
        // The first of the keeper's room's pack to land on its floor is the keeper, where it was rolled.
        if (r === this.keepRoom && !this.keeper) this.spawnKeeper(type, x, y, pack, dice);
        else g.spawnEnemy(type, x * T + T / 2, y * T + T / 2, { ...st, instant: true, dormant: true, pack });
      }
      const type = this.eanasir ? 'eanasir' : CRYPT_LORD_TYPES[this.lordCount % CRYPT_LORD_TYPES.length];
      const lord = lordly && g.spawner.spawnLord(r.cx * T + T / 2, r.cy * T + T / 2, type);
      if (!lord) continue;
      lord.pack = pack;
      this.lordCount++;
      if (r === this.guardRoom) this.guardian = lord;
    }
    // The stairs he came down (entrance), and the way out (exit): the same until the last lord falls.
    // As a way up (climbOut; the refuge too): armed: he has been off them since they came under him;
    // on: he stands still or holds up on them, armed (its prompt's); push: how long he has held up
    // on them; from: where he stood as he began to (CRYPT_LEAVE).
    this.entrance = this.exit = { x: this.start.x, y: this.start.y + 2, armed: false, on: false, push: 0, from: null };
    this.updateFlow(true);
  }

  // ------------------------------------------------------------ the seal --

  // A blow on the sealed guardian e (Game.hitEnemy), d what it would have dealt: it thaws the seal
  // (THAW) and knocks a few chips of ice off it, and a drop of meltwater runs down.
  strikeSeal(e, d) {
    const g = this.g;
    this.sealThaw = Math.min(THAW.most, this.sealThaw + d / (e.maxHp * THAW.hp));
    g.particles.burst(e.x + rand(-3, 3), e.y, e.h * rand(0.35, 0.8), THAW.chips, ICE, 70, 0.45, 1, P.GLOW | P.FADE | P.GROUND, { vz: 50, grav: 300 });
    this.drip(e);
    sfx('shard', { pitch: rand(1.2, 1.5), pan: clamp((e.x - g.player.x) / 200, -1, 1), weaponSound: false });
  }

  // A drop of meltwater running off the sealed guardian e to the ground as its ice thaws.
  drip(e) {
    const s = e.hr * 0.8;
    this.g.particles.emit(e.x + rand(-s, s), e.y + rand(-1, 1), e.h * rand(0.2, 0.75), 0, 0, 0, 0.7, 1, pick(MELT), P.GLOW | P.FADE | P.GROUND, 0, 160);
  }

  // The seal on e breaks: the last of its ice bursts off in shards and meltwater, with a crack and a
  // white flash.
  thawBurst(e) {
    const g = this.g, z = e.h * 0.5;
    g.particles.burst(e.x, e.y, z, THAW.shards, ICE, 150, 0.8, 1, P.GLOW | P.FADE | P.GROUND, { vz: 100, grav: 320, jitter: e.hr * 0.5 });
    g.particles.burst(e.x, e.y, z, THAW.melt, MELT, 45, 1, 1, P.GLOW | P.FADE | P.GROUND, { vz: 20, grav: 200, jitter: e.hr });
    e.flash = 0.12;
    sfx('thaw', { pitch: 0.6 });
  }

  // ------------------------------------------------------------ update --

  update(dt) {
    const g = this.g, p = g.player;
    // The spike plates (TRAP): a plate up under his feet strikes him, once in TRAP.rest s.
    if (this.traps.length) {
      this.trapT += dt;
      this.trapHitT -= dt;
      if (this.trapHitT <= 0 && !p.leap && !p.dead) {
        for (const t of this.traps) {
          if (p.x < t.x || p.x >= t.x + T || p.y < t.y || p.y >= t.y + T || this.trapState(t) !== 'up') continue;
          p.hurt(TRAP.dmg * g.dmgScale, null, 'a spike trap');
          this.trapHitT = TRAP.rest;
          break;
        }
      }
    }
    this.flowT -= dt;
    this.updateFlow(false);
    this.seenT -= dt;
    if (this.seenT <= 0) {
      this.seenT = 0.12;
      this.reveal(p.x, p.y, 10);
    }
    const gd = this.guardian;
    if (this.sealed && gd && !gd.dead) {
      const n = g.kills - this.sealStart;
      const k = Math.min(1, n / this.sealGoal), t = Math.min(1, g.floorTime / this.sealTime), h = this.sealThaw;
      const pct = Math.floor((k + t + h) * 50);
      // How far the seal is broken, which the guardian's ice shows thawing (Enemy.frost).
      gd.thaw = Math.min(1, pct / 100);
      // What is left to do: foes to slay while the kills fall short, the guardian to strike while
      // its thaw does (THAW). With both whole the seal is broken already, whatever the time.
      const ask = k < 1 ? (h < THAW.most ? 'slay foes, strike it' : 'slay foes') : 'strike it';
      this.sealPct = pct;
      this.sealAsk = ask;
      // Taught by banner (SEAL_TELL): no dice, and nothing of the floor waits on a banner.
      if (!this.toldSeal && this.floor === 1 && g.floorTime >= SEAL_TELL.first) {
        this.toldSeal = true;
        g.banner('The guardian sleeps in ice', 'Slay foes and strike it to break the seal', '#2ce8f5', SEAL_TELL.dur);
      }
      if (!this.toldStrike && k >= 1 && h < THAW.most && pct < 100) {
        this.toldStrike = true;
        g.banner('The seal weakens', 'Strike the frozen guardian to break it sooner', '#2ce8f5', SEAL_TELL.dur);
      }
      if (pct >= 100 || g.floorTime > 7 * 60) {
        this.sealed = false;
        gd.sealed = false;
        g.banner('The seal is broken!', `${gd.def.name} stirs in the depths`, '#f6757a', 3);
        g.shake(0.4);
        this.thawBurst(gd);
      } else if (Math.abs(gd.x - p.x) < 260 && Math.abs(gd.y - p.y) < 200 && Math.random() < THAW.drip * gd.thaw * dt) this.drip(gd);
    }
    // Wake the guardian when the hero comes close, or let it hunt them. A crypt's lords keep to
    // their rooms until he comes (wakeLords).
    if (this.crypt) this.wakeLords();
    else if (gd && !gd.dead && gd.sleeping && !this.sealed) {
      this.huntT += dt;
      const d = Math.hypot(gd.x - p.x, gd.y - p.y);
      if ((d < 150 && this.lineOfSight(p.x, p.y, gd.x, gd.y)) || this.huntT > 75) g.bossIntro(gd);
    }
    // The stairs down, once a floor's guardian has fallen, armed as the crypt's ways up are.
    if (this.stairs && g.state === 'play') {
      const s = this.stairs;
      s.t += dt;
      if (Math.random() < 18 * dt) g.particles.emit(s.x + rand(-10, 10), s.y + rand(-4, 8), 0, 0, 0, rand(10, 30), 1, 1, PC.L, P.GLOW | P.FADE, 0);
      // Armed once he is off them: stairs opening under his feet where the guardian fell don't
      // take him down before he has seen what it left.
      if (!onStairs(p, s)) s.armed = true;
      else if (s.armed) g.descend();
    }
    // A crypt's ways back up: the stairs by the door, open whenever the hero likes, and the refuge
    // once the first lord has fallen (revealRefuge), each climbed alike (climbOut). Once the last
    // lord has fallen, the hole its fall broke in the wall leads up too, at once.
    if (this.entrance && g.state === 'play') this.climbOut(this.entrance, dt);
    if (this.refuge && g.state === 'play') this.climbOut(this.refuge, dt);
    if (this.exit && this.exit.hole && g.state === 'play' && onStairs(p, this.exit)) g.leaveCrypt();
    if (this.way) this.updateWay(dt);
    // Torch embers.
    if (Math.random() < 18 * dt && this.torches.length) {
      const t = pick(this.torches);
      if (Math.abs(t.x - p.x) < 260 && Math.abs(t.y - p.y) < 200) g.particles.emit(t.x + rand(-1, 1), t.y - this.flameAt, 0, rand(-4, 4), rand(-6, 0), rand(10, 25), 0.8, 1, PC.y, P.GLOW | P.FADE, 0);
    }
  }

  updateFlow(force) {
    const p = this.g.player;
    const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
    const idx = ty * this.W + tx;
    if (!force && (idx === this.lastPT || this.flowT > 0)) return;
    if (this.tile(tx, ty) !== FLOOR) return;
    this.lastPT = idx;
    this.flowT = 0.12;
    // The flow field, the walk from the hero, leads a crypt's foes round its walls (steer, tooFar).
    // A Dungeon Run floor's horde comes straight through them and reads none, so none is laid.
    if (!this.throughWalls) this.bfs(tx, ty, this.flow);
    // Candidate spawn tiles: a walk of 11-22 tiles away (SPAWN_RING). On a Dungeon Run floor the
    // horde comes straight at him through the walls, so open floor that far as the crow flies: by
    // the walk, a room behind a thin wall would loose them on him from a tile or two off.
    const c = (this.spawnCands = this.spawnCands || []);
    c.length = 0;
    const far = (this.farCands = this.farCands || []);
    far.length = 0;
    const W = this.W, near = SPAWN_RING[0], out = SPAWN_RING[1];
    for (let i = 0; i < this.flow.length; i++) {
      const d = !this.throughWalls ? this.flow[i] : this.grid[i] === FLOOR ? Math.hypot((i % W) - tx, ((i / W) | 0) - ty) : -1;
      if (d >= near && d <= out) c.push(i);
      else if (d > out && d <= SPAWN_FAR) far.push(i);
    }
  }

  reveal(x, y, R) {
    const { W, H } = this;
    const ox = x / T, oy = y / T;
    let changed = false;
    for (let a = 0; a < 200; a++) {
      const ang = (a / 200) * TAU;
      const dx = Math.cos(ang) * 0.5, dy = Math.sin(ang) * 0.5;
      let cx = ox, cy = oy;
      for (let s = 0; s < R * 2; s++) {
        const tx = Math.floor(cx), ty = Math.floor(cy);
        if (tx < 0 || ty < 0 || tx >= W || ty >= H) break;
        const i = ty * W + tx;
        if (!this.seen[i]) {
          this.seen[i] = 1;
          changed = true;
          // Reveal the wall face above a revealed floor tile too.
          if (ty > 0 && !this.seen[i - W]) this.seen[i - W] = 1;
        }
        if (this.grid[i] === WALL) break;
        cx += dx;
        cy += dy;
      }
    }
    if (changed) this.fogDirty = true;
  }

  // A floor's guardian has fallen: the stairs down open where it fell, or as near as open floor
  // allows (Game.bossDefeated brings a fall in a wall out to the nearest floor first, floorNear).
  openStairs(x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    let best = null;
    for (let r = 0; r < 7 && !best; r++) {
      for (let dy = -r; dy <= r && !best; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (this.tile(tx + dx, ty + dy) === FLOOR && this.tile(tx + dx, ty + dy + 1) === FLOOR && this.tile(tx + dx - 1, ty + dy) === FLOOR && this.tile(tx + dx + 1, ty + dy) === FLOOR) {
            best = [tx + dx, ty + dy];
            break;
          }
        }
      }
    }
    // With no such stretch near, the nearest open floor: never a wall, whose stairs the hero could
    // not step onto.
    if (!best) {
      const f = this.floorNear(x, y);
      best = [Math.floor(f.x / T), Math.floor(f.y / T)];
    }
    this.stairs = { x: best[0] * T + T / 2, y: best[1] * T + 2, t: 0, armed: false };
    // The guardian can die across a wall. A straight pointer can lead into
    // a dead end, so mark a walkable route on the floor and on the map.
    this.way = { path: [], at: -1, t: 0 };
    this.updateWay(0);
    const underfoot = onStairs(this.g.player, this.stairs);
    this.g.banner('The way down is open', underfoot ? 'Step off and back to descend' : 'Follow the green lights to the stairs', '#63c74d', 2.8);
  }

  // fn(e) for each of a crypt's lords still standing: looked for among the foes, as a fallen one
  // goes back to the pool and may come again as another foe. Makes no list (asked each frame).
  forEachLord(fn) {
    for (const e of this.g.enemies) if (e.lord && !e.dead) fn(e);
  }

  // The first fallen lord uncovers a way back up in its chamber, the refuge: stairs at the foot of a
  // wall a few tiles' walk from where it fell, so the hero can take the drop or fight on without
  // stepping onto them, climbed as the entrance is (climbOut). Armed at once unless they come up
  // under him.
  revealRefuge(x, y) {
    if (!this.crypt || this.refuge) return;
    const floor = this.floorNear(x, y);
    const spot = this.holeSpot(floor.x, floor.y, 3);
    if (!spot) return;
    const r = { x: spot.tx * T + T / 2, y: (spot.ty + 1) * T + 2, armed: false, on: false, push: 0, from: null };
    r.armed = !onStairs(this.g.player, r);
    this.refuge = r;
    this.g.particles.burst(r.x, r.y + 4, 3, 14, [PC.c, PC.w], 28, 1, 1, P.GLOW | P.FADE, { vz: 24 });
    sfx('shard');
  }

  // How many lords still stand (asked each frame he stands on the stairs up).
  lordsStanding() {
    let n = 0;
    this.forEachLord(() => n++);
    return n;
  }

  // How long he holds up on a way up to leave the crypt (CRYPT_LEAVE): longer while a lord stands.
  // lords: how many still stand, when the caller has counted them already.
  leaveNeed(lords = this.lordsStanding()) {
    return lords ? CRYPT_LEAVE.lords : CRYPT_LEAVE.push;
  }

  // One frame on a crypt's way up e (the entrance, the refuge; CRYPT_LEAVE): armed once he is off it.
  // Armed, holding up on it (no leap) he climbs onto it and no higher, and leaves once he has held
  // for leaveNeed(); steering sideways slides him off, and stepping off or letting go starts over.
  // Its prompt (on) while he stands on it or holds up on it, not while he only walks across it.
  climbOut(e, dt) {
    const g = this.g, p = g.player;
    if (!onStairs(p, e)) {
      e.armed = true;
      e.on = false;
      e.push = 0;
      e.from = null;
      return;
    }
    if (!e.armed) return;
    const up = p.moving && !p.leap && Math.sin(p.aim) < -0.5;
    e.on = up || (!p.moving && !p.leap);
    if (!up) {
      e.push = 0;
      e.from = null;
      return;
    }
    if (e.from === null) e.from = p.y;
    // Up onto it from below; never set back down if he came onto it higher.
    const hold = Math.min(e.y + CRYPT_LEAVE.top, e.from);
    if (p.y < hold) p.y = hold;
    const before = e.push, need = this.leaveNeed();
    e.push += dt;
    stairSound(before, e.push, need, 'exit');
    if (e.push >= need) g.leaveCrypt();
  }

  // The prompt over a way up e (the entrance, or the refuge) while he stands or holds up on it,
  // armed (Hud.drawReturnStairs): where it is, how many lords he would leave below and how far his
  // push has gone, 0 to 1; null while he is off it or only walks across it. One object, filled
  // again each time.
  leaveInfo(e = this.entrance) {
    if (!e || !e.armed || !e.on) return null;
    const L = (this.leaving ??= { x: 0, y: 0, lords: 0, k: 0 }), n = this.lordsStanding();
    L.x = e.x;
    L.y = e.y;
    L.lords = n;
    L.k = clamp(e.push / this.leaveNeed(n), 0, 1);
    return L;
  }

  // Each of a crypt's lords sleeps until the hero comes near enough to see it, it is struck, or
  // its guard wakes; and as it wakes, so does its guard.
  wakeLords() {
    const g = this.g, p = g.player;
    for (const e of g.enemies) {
      if (!e.lord || e.dead) continue;
      if (e.sleeping) {
        const near = (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 150 * 150 && this.lineOfSight(p.x, p.y, e.x, e.y);
        if (near || (e.pack && g.enemies.some((o) => o.pack === e.pack && !o.lord && !o.dead && !o.dormant))) g.bossIntro(e);
      }
      if (!e.sleeping && !e.data.roused) {
        e.data.roused = true;
        if (e.pack) g.wakePack(e);
      }
    }
  }

  // A crypt's last lord has fallen: no stairs down. The wall breaks open, once, on a way up near
  // the hero (holeSpot), and the moonlight runs to the hole along the shortest walk there from
  // wherever he stands (updateWay). With no wall to break, to the stairs he came down.
  lightWayOut() {
    if (!this.crypt || !this.exit || this.way) return;
    const hole = this.holeSpot();
    if (hole) this.openHole(hole);
    this.way = { path: [], at: -1, t: 0 };
    this.updateWay(0);
    // Under a map spent by day (the Sunscorch, the Frostfell) the light that comes down is the sun's.
    this.g.banner(hole ? 'The wall breaks open' : 'The way out is lit', this.g.look?.sun ? 'Follow the light up' : 'Follow the moonlight up', '#2ce8f5', 2.8);
  }

  // Where the wall gives way: a stretch of wall face (solid wall above it and to both sides, open
  // floor below it and to both sides of that, nothing drawn over it: faceCovered) at least
  // HOLE_AWAY tiles' walk from the hero; the nearest such, by walk, then as the crow flies.
  holeSpot(x = this.g.player.x, y = this.g.player.y, away = HOLE_AWAY) {
    const { W, H } = this;
    const px = Math.floor(x / T), py = Math.floor(y / T);
    const dist = this.bfs(px, py, new Int16Array(W * H));
    let best = null;
    for (let ty = 1; ty < H - 1; ty++) {
      for (let tx = 1; tx < W - 1; tx++) {
        if (!this.isWall(tx, ty) || !this.isWall(tx, ty - 1) || !this.isWall(tx - 1, ty) || !this.isWall(tx + 1, ty)) continue;
        if (this.tile(tx, ty + 1) !== FLOOR || this.tile(tx - 1, ty + 1) !== FLOOR || this.tile(tx + 1, ty + 1) !== FLOOR) continue;
        if (this.faceCovered(tx, ty)) continue;
        const d = dist[(ty + 1) * W + tx];
        if (d < away) continue;
        const e = Math.hypot(tx - px, ty + 1 - py);
        if (!best || d < best.d || (d === best.d && e < best.e)) best = { tx, ty, d, e };
      }
    }
    return best;
  }

  // Whether a torch or the Undercroft's fountain hangs on the wall face at (tx, ty).
  faceHung(tx, ty) {
    return this.torches.some((t) => t.x === tx * T + T / 2 && t.y === (ty + 1) * T - 4) || this.fountains.some((f) => f.tx === tx && f.ty === ty);
  }

  // Whether something drawn over the baked ground each frame would hide a hole painted into the
  // wall face at (tx, ty) (paintHole): a torch or fountain on it (faceHung), or a prop or stairs
  // hung on it or standing at its foot (an Inferno lava lamp or flag, a suit of armour, the refuge).
  faceCovered(tx, ty) {
    if (this.faceHung(tx, ty)) return true;
    const x0 = tx * T, y0 = ty * T;
    const on = (o) => !!o && o.x >= x0 && o.x < x0 + T && o.y > y0 && o.y < y0 + 2 * T;
    return on(this.entrance) || on(this.refuge) || this.props.some(on);
  }

  // The wall at (tx, ty) breaks open: a dark way up through it, moonlight spilling down its steps,
  // rubble at its foot. Standing before it leaves the crypt (update).
  openHole({ tx, ty }) {
    const g = this.g, W = this.W;
    this.exit = { x: tx * T + T / 2, y: (ty + 1) * T + 2, armed: true, hole: true };
    for (const i of [ty * W + tx, (ty - 1) * W + tx, ty * W + tx - 1, ty * W + tx + 1, (ty + 1) * W + tx]) this.seen[i] = 1;
    this.fogDirty = true;
    this.paintHole(tx, ty);
    const x = tx * T + T / 2, y = (ty + 1) * T;
    g.particles.burst(x, y, 6, 24, [PC.a, PC.A, PC.N, PC.w], 70, 0.9, 2, P.GROUND | P.FADE, { vz: 70, grav: 240 });
    g.particles.burst(x, y - 8, 10, 16, [PC.c, PC.w], 40, 1.2, 1, P.GLOW | P.FADE, { vz: 30, drag: 1 });
    g.shake(0.45);
    sfx('slam');
  }

  // The hole, painted into the baked ground over the wall's face (which runs 8 px above its tile):
  // an arched opening with a dark rim, moonlight at its top, steps climbing away into the dark,
  // cracks round it and fallen bricks at its foot. Rows from the face's top, columns across the tile.
  paintHole(tx, ty) {
    const ctx = this.canvas.getContext('2d'), th = this.theme;
    const C = { o: '#0b0911', k: '#141625', s: '#1f2538', S: '#38456a', m: '#4f6f9c', M: '#a9dcff', c: th.faceMortar, r: th.face[2], R: th.face[0] };
    const ox = tx * T, oy = ty * T - 8;
    const put = (x, y, ch) => {
      ctx.fillStyle = C[ch];
      ctx.fillRect(ox + x, oy + y, 1, 1);
    };
    // The opening: columns 3-12 (centre 7.5), its arch over rows 4-8, open down to the floor (row 23),
    // its sides broken a pixel further here and there.
    const LEFT = { 10: 2, 11: 2, 15: 2, 19: 2, 20: 2 }, RIGHT = { 12: 13, 13: 13, 17: 13, 21: 13 };
    const inside = (x, r) => {
      if (r < 4 || r > 23 || x < (LEFT[r] ?? 3) || x > (RIGHT[r] ?? 12)) return false;
      if (r >= 9) return true;
      const dx = (x - 7.5) / 5, dy = (9 - r) / 5.5;
      return dx * dx + dy * dy <= 1;
    };
    for (let r = 2; r <= 23; r++) {
      for (let x = 1; x <= 14; x++) {
        if (!inside(x, r)) {
          // The rim: what touches the opening.
          if (inside(x - 1, r) || inside(x + 1, r) || inside(x, r + 1) || inside(x, r - 1)) put(x, r, 'o');
          continue;
        }
        let ch;
        if (r <= 6) ch = 'M';
        else if (r <= 8) ch = 'm';
        else {
          // Steps climbing away: a lit lip every three rows, the lower ones nearer and brighter.
          const step = Math.floor((r - 9) / 3), lip = (r - 9) % 3 === 0, inset = Math.max(0, 2 - Math.floor(step / 2));
          if (x - 3 < inset || 12 - x < inset || x < 3 || x > 12) ch = 'k';
          else ch = lip ? (step >= 3 ? 'S' : 's') : step >= 4 && (r - 9) % 3 === 1 ? 's' : 'k';
        }
        put(x, r, ch);
      }
    }
    // Cracks running off the opening, bricks knocked loose round it, and a heap of fallen ones at
    // each side of its foot.
    for (const [x, y] of [[0, 11], [1, 12], [0, 13], [15, 7], [14, 8], [15, 15], [14, 16], [5, 1], [6, 2], [10, 2], [11, 1], [12, 0]]) put(x, y, 'c');
    for (const [x, y] of [[1, 7], [2, 7], [13, 10], [14, 10], [1, 17], [2, 17], [14, 20], [15, 20]]) put(x, y, 'o');
    const HEAP = ['.rR.', 'oRrRo', 'ocrrco'];
    HEAP.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === '.') return;
      put(i - 1, 24 + j, ch);
      put(16 - i, 24 + j, ch);
    }));
  }

  // The lit way follows the hero: worked out again (A*) whenever he steps onto another tile.
  // Every point on it knows how far along it lies (d), for the light running toward the stairs.
  updateWay(dt) {
    const g = this.g, p = g.player, w = this.way, W = this.W;
    w.t += dt;
    const tx = Math.floor(p.x / T), ty = Math.floor(p.y / T), at = ty * W + tx;
    if (at !== w.at && this.tile(tx, ty) === FLOOR) {
      w.at = at;
      const goal = this.stairs || this.exit;
      const to = Math.floor(goal.y / T) * W + Math.floor(goal.x / T);
      const tiles = findPath(W, this.H, (x, y) => this.blocked(x, y), at, to);
      if (tiles) {
        let d = 0, last = null;
        w.path = tiles.map((i) => {
          const pt = { x: (i % W) * T + T / 2, y: Math.floor(i / W) * T + T / 2, d: 0 };
          if (last) d += Math.hypot(pt.x - last.x, pt.y - last.y);
          pt.d = d;
          return (last = pt);
        });
        // The lit route and the wall faces just above it pierce the fog.
        for (const i of tiles) {
          if (!this.seen[i]) this.fogDirty = true;
          this.seen[i] = 1;
          if (i >= W) this.seen[i - W] = 1;
        }
      }
    }
    // Only the crypt escape has drifting motes. Dungeon runs keep their
    // original particle count and random sequence as hordes still spawn.
    if (this.stairs) return;
    const path = w.path;
    if (path.length > 1 && dt > 0 && Math.random() < Math.min(1, path.length / 12) * 60 * dt) {
      const k = Math.floor(Math.random() * (path.length - 1)), a = path[k], b = path[k + 1];
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1, v = rand(22, 40);
      g.particles.emit(a.x + rand(-4, 4), a.y + rand(-3, 3), rand(1, 5), ((b.x - a.x) / l) * v, ((b.y - a.y) / l) * v, rand(4, 12), rand(0.9, 1.6), 1, pick([PC.c, PC.w, PC.G]), P.GLOW | P.FADE, 0);
    }
  }

  // How bright a point of the lit way is now: pulses of moonlight run from the hero to the stairs.
  wayGlow(pt) {
    const k = 0.5 + 0.5 * Math.cos(((pt.d - this.way.t * WAY_SPEED) / WAY_GAP) * TAU);
    return 0.3 + 0.7 * k * k * k;
  }

  // The world's own edge marker (Hud.drawIndicators): [x, y, arrow colour, icon id in hud.js
  // MARK_ART], or null. The stairs down, a crypt's lit way out, else a sleeping guardian or lord.
  marker() {
    if (this.stairs) return [this.stairs.x, this.stairs.y, '#63c74d', 'stairs'];
    if (this.way && this.exit) return [this.exit.x, this.exit.y, '#2ce8f5', 'stairs'];
    // A floor's guardian asleep, or the nearest of a crypt's lords still asleep.
    const p = this.g.player, far = (e) => (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
    let best = null;
    const nearer = (e) => {
      if (e && !e.dead && e.sleeping && (!best || far(e) < far(best))) best = e;
    };
    if (this.crypt) this.forEachLord(nearer);
    else nearer(this.guardian);
    return best ? [best.x, best.y, '#e43b44', 'boss'] : null;
  }

  // ------------------------------------------------------------ queries --

  solid(x, y) {
    const t = this.tile(Math.floor(x / T), Math.floor(y / T));
    return t === WALL;
  }

  // First solid tile crossed by a shot, as a fraction of this frame's path.
  // Work per tile rather than per pixel, including short diagonal corner clips.
  wallEntry(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 0;
    let col = Math.floor(x0 / T), row = Math.floor(y0 / T);
    if (this.isWall(col, row)) return 0;
    const endCol = Math.floor(x1 / T), endRow = Math.floor(y1 / T);
    const stepX = Math.sign(dx), stepY = Math.sign(dy);
    while (col !== endCol || row !== endRow) {
      const crossX = col === endCol ? Infinity : ((col + (dx > 0 ? 1 : 0)) * T - x0) / dx;
      const crossY = row === endRow ? Infinity : ((row + (dy > 0 ? 1 : 0)) * T - y0) / dy;
      if (crossX <= crossY) col += stepX;
      if (crossY <= crossX) row += stepY;
      if (this.isWall(col, row)) return Math.min(crossX, crossY);
    }
    return null;
  }

  blocked(tx, ty) {
    return this.tile(tx, ty) !== FLOOR;
  }

  // Whether a point is on open floor (what drops may land on).
  free(x, y) {
    return this.tile(Math.floor(x / T), Math.floor(y / T)) === FLOOR;
  }

  // Whether a body of radius r (at most 6, as collide takes it) could stand at (x, y): open floor
  // under all of it, no wall, pillar or lava. What a leap tests its way by (weapons.js LEAP).
  open(x, y, r = 5) {
    r = Math.min(r, 6);
    return this.free(x - r, y - r) && this.free(x + r, y - r) && this.free(x - r, y + r) && this.free(x + r, y + r);
  }

  collide(e) {
    const r = Math.min(e.r, 6);
    // A long step can put the centre inside a wall. Move to the nearest
    // open face (diagonal at an inside corner) before testing the circle.
    const col = Math.floor(e.x / T), row = Math.floor(e.y / T);
    if (this.blocked(col, row)) {
      const x = e.x, y = e.y;
      let nearest = Infinity;
      for (const [dx, dy] of STEPS) {
        if (this.blocked(col + dx, row + dy)) continue;
        const px = dx ? col * T + (dx < 0 ? -r : T + r) : x;
        const py = dy ? row * T + (dy < 0 ? -r : T + r) : y;
        const d2 = (px - x) ** 2 + (py - y) ** 2;
        if (d2 >= nearest) continue;
        nearest = d2;
        e.x = px;
        e.y = py;
      }
    }
    const x0 = Math.floor((e.x - r) / T), x1 = Math.floor((e.x + r) / T);
    const y0 = Math.floor((e.y - r) / T), y1 = Math.floor((e.y + r) / T);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (!this.blocked(tx, ty)) continue;
        const cx = clamp(e.x, tx * T, tx * T + T), cy = clamp(e.y, ty * T, ty * T + T);
        const dx = e.x - cx, dy = e.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r * r) continue;
        // Exactly on a right or bottom edge the centre counts as floor.
        if (d2 === 0) {
          if (e.x === (tx + 1) * T && !this.blocked(tx + 1, ty)) e.x += r;
          else if (e.y === (ty + 1) * T && !this.blocked(tx, ty + 1)) e.y += r;
          continue;
        }
        // A solid neighbour owns this part of the face. Resolving the
        // shared corner too would push a slide back at every tile seam.
        if ((dx && this.blocked(tx + Math.sign(dx), ty)) || (dy && this.blocked(tx, ty + Math.sign(dy)))) continue;
        const d = Math.sqrt(d2);
        e.x += (dx / d) * (r - d);
        e.y += (dy / d) * (r - d);
      }
    }
  }

  lineOfSight(x0, y0, x1, y1) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.solid(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
    }
    return true;
  }

  // Whether a shot from (x0, y0) to (x1, y1) gets there: the line walked in 2 px steps, and two more
  // CLEAR_SHOT px to either side of it, none through a wall. lineOfSight's 6 px steps can slip past a
  // wall's corner that a shot, a few px off the feet and stepping finer, dies on: a lord and a ranged
  // hero would each "see" the other across one and shoot at it for ever. For a
  // lord's shot and the hero's aim in a crypt only (Enemy.caster, Game.strikeAim), never a pack's
  // sight: it reads three times the tiles.
  clearShot(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, steps = Math.ceil(L / 2);
    const nx = (-dy / L) * CLEAR_SHOT, ny = (dx / L) * CLEAR_SHOT;
    for (let i = 1; i < steps; i++) {
      const t = i / steps, x = x0 + dx * t, y = y0 + dy * t;
      if (this.solid(x, y) || this.solid(x + nx, y + ny) || this.solid(x - nx, y - ny)) return false;
    }
    return true;
  }

  // Whether monster e sees the hero p: near enough, with no wall between them.
  sees(e, p) {
    return (p.x - e.x) ** 2 + (p.y - e.y) ** 2 <= SIGHT * SIGHT && this.lineOfSight(e.x, e.y, p.x, p.y);
  }

  // Where a monster that hasn't seen the hero strolls: to a spot of open floor it can see a few
  // tiles off, then, there or after a while, to another. Its heading, or [0, 0] to stand: the
  // pair steer() returns too, reused by the next call.
  wander(e, dt) {
    const w = e.data;
    w.wt = (w.wt ?? 0) - dt;
    if (w.wx === undefined || w.wt <= 0 || (w.wx - e.x) ** 2 + (w.wy - e.y) ** 2 < 16) {
      w.wt = rand(2, 4);
      w.wx = e.x;
      w.wy = e.y;
      for (let k = 0; k < 6; k++) {
        const a = rand(TAU), d = rand(2, 6) * T;
        const x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d;
        if (this.free(x, y) && this.lineOfSight(e.x, e.y, x, y)) {
          w.wx = x;
          w.wy = y;
          break;
        }
      }
    }
    const dx = w.wx - e.x, dy = w.wy - e.y, l = Math.hypot(dx, dy);
    return l < 1 ? heading(0, 0) : heading(dx / l, dy / l);
  }

  // Monster e's heading toward target, [dx, dy]: toward the hero in a crypt, down the flow field
  // round the walls; on a Dungeon Run floor straight at him, through them (throughWalls), as at
  // anything else. The returned pair is reused by the next call: read it at once, don't keep it.
  steer(e, target) {
    const dx = target.x - e.x, dy = target.y - e.y;
    const l = Math.hypot(dx, dy) || 1;
    const p = this.g.player;
    if (target !== p || this.throughWalls) return heading(dx / l, dy / l);
    const tx = Math.floor(e.x / T), ty = Math.floor(e.y / T);
    const W = this.W;
    const d0 = this.flow[ty * W + tx];
    if (d0 <= 2 && d0 >= 0) return heading(dx / l, dy / l);
    let best = -1, bd = d0 < 0 ? 32767 : d0;
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const nx = tx + ox, ny = ty + oy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= this.H) continue;
        const d = this.flow[ny * W + nx];
        if (d < 0 || d >= bd) continue;
        if (ox && oy && (this.blocked(tx + ox, ty) || this.blocked(tx, ty + oy))) continue;
        bd = d;
        best = ny * W + nx;
      }
    }
    if (best < 0) return heading(dx / l, dy / l);
    const bx = (best % W) * T + T / 2 - e.x, by = ((best / W) | 0) * T + T / 2 - e.y;
    const bl = Math.hypot(bx, by) || 1;
    return heading(bx / bl, by / bl);
  }

  // Whether the hero has seen the tile at world point (x, y) (the fog: reveal).
  seenAt(x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    return tx >= 0 && ty >= 0 && tx < this.W && ty < this.H && this.seen[ty * this.W + tx] > 0;
  }

  freeSpot(x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (this.tile(tx, ty) === FLOOR) return { x, y };
    for (let r = 1; r <= 4; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (this.tile(tx + dx, ty + dy) === FLOOR) return { x: (tx + dx) * T + T / 2, y: (ty + dy) * T + T / 2 };
        }
      }
    }
    return null;
  }

  // The open floor nearest world point (x, y), however far off: the point itself on open floor,
  // else the middle of the nearest floor tile, ring by ring out (freeSpot looks 4 tiles off at
  // most). On a Dungeon Run floor a foe can fall deep in a wall it was coming through
  // (throughWalls): its loot (Game.addPickup) and a guardian's stairs (Game.bossDefeated,
  // openStairs) land here, where the hero can walk to them.
  floorNear(x, y) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (this.tile(tx, ty) === FLOOR) return { x, y };
    for (let r = 1, R = Math.max(this.W, this.H); r <= R; r++) {
      let best = null, bd = Infinity;
      for (let dy = -r; dy <= r; dy++) {
        // The ring's edge only: all of its top and bottom rows, the two ends of the rest.
        for (let dx = -r; dx <= r; dx += dy === -r || dy === r ? 1 : 2 * r) {
          const d = dx * dx + dy * dy;
          if (d >= bd || this.tile(tx + dx, ty + dy) !== FLOOR) continue;
          bd = d;
          best = { x: (tx + dx) * T + T / 2, y: (ty + dy) * T + T / 2 };
        }
      }
      if (best) return best;
    }
    return { x, y };
  }

  spawnPoint(g) {
    const cam = g.cam;
    const list = this.spawnCands && this.spawnCands.length ? this.spawnCands : this.farCands;
    if (!list || !list.length) return null;
    for (let tries = 0; tries < 6; tries++) {
      const i = list[(Math.random() * list.length) | 0];
      const x = (i % this.W) * T + T / 2 + rand(-4, 4), y = ((i / this.W) | 0) * T + T / 2 + rand(-4, 4);
      const onScreen = x > cam.x - 10 && x < cam.x + cam.W + 10 && y > cam.y - 10 && y < cam.y + cam.H + 20;
      if (!onScreen || tries === 5) return { x, y };
    }
    return null;
  }

  // Whether foe e is left far behind (Game.relocate lets it go or brings it back in). On a Dungeon
  // Run floor, where the horde comes straight through the walls (throughWalls), more than TOO_FAR
  // tiles off as the crow flies, wherever it stands: one in a wall is only on its way through. Else
  // more than TOO_FAR tiles' walk, or, off the walk (the flow field reads -1 in a wall), a walker
  // 200 px off, which the walls hold.
  tooFar(e) {
    const p = this.g.player;
    if (this.throughWalls) return (e.x - p.x) ** 2 + (e.y - p.y) ** 2 > (TOO_FAR * T) ** 2;
    const i = Math.floor(e.y / T) * this.W + Math.floor(e.x / T);
    const d = this.flow[i];
    return d < 0 ? !e.def.fly && e.def.ai !== 'phaser' && Math.hypot(e.x - p.x, e.y - p.y) > 200 : d > TOO_FAR;
  }

  // ------------------------------------------------------------- render --

  ambient() {
    const a = this.theme.ambient;
    const d = this.g.dawn;
    return d > 0 ? a.map((v) => v + (220 - v) * d) : a;
  }

  drawGround(ctx, cam) {
    blitWorld(ctx, cam, this.canvas);
    if (this.traps.length) this.drawTraps(ctx, cam);
  }

  // The spike plates: an iron plate with its holes, glowing red as it is about to rise, its spikes up.
  // Every edge is a world pixel's, rounded to the screen alike (as drawLava's), so at a fractional
  // scale the holes and spikes stay crisp and keep their place on the floor.
  drawTraps(ctx, cam) {
    const S = cam.S;
    const box = (x0, y0, x1, y1) => {
      const X = Math.round((x0 - cam.x) * S), Y = Math.round((y0 - cam.y) * S);
      ctx.fillRect(X, Y, Math.round((x1 - cam.x) * S) - X, Math.round((y1 - cam.y) * S) - Y);
    };
    for (const t of this.traps) {
      if (t.x + T < cam.x || t.x > cam.x + cam.W || t.y + T < cam.y || t.y > cam.y + cam.H) continue;
      const x = t.x, y = t.y, st = this.trapState(t);
      ctx.fillStyle = '#262b44';
      box(x + 1, y + 1, x + T - 1, y + T - 1);
      ctx.fillStyle = st === 'warn' ? '#e43b44' : '#181425';
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(x + 3 + i * 4, y + 3 + j * 4, x + 5 + i * 4, y + 5 + j * 4);
      if (st !== 'up') continue;
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          ctx.fillStyle = '#c0cbdc';
          box(x + 3 + i * 4, y + j * 4, x + 5 + i * 4, y + j * 4 + 4);
          ctx.fillStyle = '#ffffff';
          box(x + 3 + i * 4, y + j * 4, x + 5 + i * 4, y + j * 4 + 1);
        }
      }
    }
  }

  drawGroundProps(ctx, cam, time) {
    if (this.lavaTiles.length) this.drawLava(ctx, cam, time);
    // The Undercroft's fountains, running: the spout in the wall, the basin at its foot.
    for (const f of this.fountains) {
      const x = f.tx * T, y = f.ty * T;
      if (x + T < cam.x || y + 2 * T < cam.y || x > cam.x + cam.W || y > cam.y + cam.H) continue;
      const fr = artCanvases(f.red ? 'ucFountainRed' : 'ucFountainBlue'), k = Math.floor(time * 6 + f.phase * 3) % 3;
      const X = Math.round((x - cam.x) * cam.S), Y = Math.round((y - cam.y) * cam.S), Z = T * cam.S;
      ctx.drawImage(fr[k], X, Y, Z, Z);
      ctx.drawImage(fr[3 + k], X, Y + Z, Z, Z);
    }
    const S = cam.S;
    for (const s of [this.stairs, this.entrance, this.refuge]) {
      if (!s) continue;
      const img = stairArt(this.look, s === this.stairs, time, this.g.settings.softFlash);
      ctx.drawImage(img, Math.round((s.x - cam.x - img.width / 2) * S), Math.round((s.y - cam.y - 10) * S), img.width * S, img.height * S);
    }
  }

  collectProps(cam, list) {
    for (const p of this.props) {
      if (p.x < cam.x - 30 || p.x > cam.x + cam.W + 30 || p.y < cam.y - 10 || p.y > cam.y + cam.H + 40) continue;
      if (this.vision && !this.seenAt(p.x, p.y)) continue;
      list.push(p);
    }
    for (const t of this.torches) {
      if (t.x < cam.x - 20 || t.x > cam.x + cam.W + 20 || t.y < cam.y - 20 || t.y > cam.y + cam.H + 30) continue;
      if (this.vision && !this.seenAt(t.x, t.y)) continue;
      list.push(t);
    }
  }

  // A prop or torch standing on its foot, as the forest's stand (forest.js drawFootProp); none fades.
  drawProp(ctx, cam, p, time) {
    // Read the current setting, including a change made from pause on this floor.
    drawFootProp(ctx, cam, p, this.g.settings.softFlash && p.light ? 0 : time);
  }

  drawPropEmissive(ctx, p) {
    drawFootPropEmissive(ctx, p);
  }

  addLights(g) {
    const t = g.clock, cam = g.cam;
    const vis = (x, y, m) => x > cam.x - m && x < cam.x + cam.W + m && y > cam.y - m && y < cam.y + cam.H + m &&
      (!this.vision || this.seenAt(x, y));
    const steady = this.g.settings.softFlash;
    for (const tr of this.torches) {
      if (!vis(tr.x, tr.y, 120)) continue;
      const f = steady ? 0.85 : 0.85 + 0.15 * Math.sin(t * 11 + tr.t) * Math.sin(t * 6.7 + tr.t * 3);
      g.light(tr.x, tr.y - 4, 95 * f, 'fire', 1);
    }
    for (const p of this.props) {
      if (!p.light || !vis(p.x, p.y, 120)) continue;
      const f = steady ? 0.85 : 0.85 + 0.15 * Math.sin(t * 13 + p.t);
      g.light(p.x, p.y - 10, p.light[1] * f, p.light[0], 1);
    }
    for (const l of this.lavaSpots) {
      if (!vis(l.x, l.y, 80)) continue;
      g.light(l.x, l.y, 48 + 6 * Math.sin(t * 2 + l.x), 'fire', 0.7);
    }
    // The Undercroft's fountains glow over their basins.
    for (const f of this.fountains) {
      const x = f.tx * T + T / 2, y = (f.ty + 1) * T + 2;
      if (vis(x, y, 80)) g.light(x, y, 44 + 4 * Math.sin(t * 3 + f.phase * 6), f.red ? 'fire' : 'cyan', 0.75);
    }
    if (this.stairs) g.light(this.stairs.x, this.stairs.y + 8, 90 + 10 * Math.sin(t * 3), 'green', 1);
    // Moonlight down the crypt's stairs, brighter once the way out is lit, and through the hole.
    if (this.entrance) g.light(this.entrance.x, this.entrance.y + 6, (this.way ? 100 : 70) + 6 * Math.sin(t * 2), 'cyan', this.way ? 1 : 0.9);
    if (this.refuge && vis(this.refuge.x, this.refuge.y, 90)) g.light(this.refuge.x, this.refuge.y + 4, 78 + 7 * Math.sin(t * 2), 'cyan', 1);
    if (this.exit && this.exit.hole) g.light(this.exit.x, this.exit.y - 6, 100 + 6 * Math.sin(t * 2), 'cyan', 1);
    // Match the stair glow on the way down and the moonlight on the way out.
    if (this.way) {
      for (const pt of this.way.path) {
        if (!vis(pt.x, pt.y, 40)) continue;
        const k = this.wayGlow(pt);
        g.light(pt.x, pt.y, 16 + 18 * k, this.stairs ? 'green' : 'moon', 0.35 + 0.55 * k);
      }
    }
  }

  drawOverlay(ctx, cam, time) {
    const S = cam.S;
    // Molten cracks and lava stay bright in the dark.
    // The lava's glow is added to what the light left of it, so whoever stands before it is lit
    // by it rather than lost behind it.
    if (this.lavaTiles.length) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.42 + 0.1 * Math.sin(time * 2.2);
      this.drawLava(ctx, cam, time, false);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (this.look === 'inferno') {
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 2.2);
      blitWorld(ctx, cam, this.emissive);
      ctx.globalAlpha = 1;
    }
    // The two lamps on the way up brighten together with the actual hold.
    // Releasing the direction leaves no independent timer or after-flash.
    for (const s of [this.entrance, this.refuge]) {
      if (!s?.push) continue;
      const k = Math.min(1, s.push / this.leaveNeed()), r = (7 + 7 * k) * S;
      const lamp = glow('#8fd3ff');
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.62 * k;
      for (const sign of [-1, 1]) {
        ctx.drawImage(lamp, (s.x - cam.x + sign * 14) * S - r, (s.y - cam.y - 3) * S - r, 2 * r, 2 * r);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    if (this.stairs) {
      ctx.globalCompositeOperation = 'lighter';
      const s = this.stairs;
      const sz = (60 + (this.g.settings.softFlash ? 0 : 8 * Math.sin(time * 3))) * S;
      ctx.globalAlpha = 0.5;
      ctx.drawImage(glow('#63c74d'), (s.x - cam.x) * S - sz / 2, (s.y + 8 - cam.y) * S - sz / 2, sz, sz);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    // The lit way out: a glowing trail on the floor, pulses running along it to the stairs,
    // where the moonlight gathers.
    if (this.way) {
      ctx.globalCompositeOperation = 'lighter';
      const trail = glow(this.stairs ? '#8be85c' : '#8fd3ff'), core = glow(this.stairs ? '#e5ffbd' : '#e8f6ff', 32);
      for (const pt of this.way.path) {
        const x = (pt.x - cam.x) * S, y = (pt.y - cam.y) * S;
        if (x < -40 || y < -40 || x > cam.pxW + 40 || y > cam.pxH + 40) continue;
        const k = this.wayGlow(pt), sz = (14 + 12 * k) * S;
        ctx.globalAlpha = 0.18 + 0.42 * k;
        ctx.drawImage(trail, x - sz / 2, y - sz / 2, sz, sz);
        if (k > 0.75) {
          const c = 6 * S;
          ctx.globalAlpha = (k - 0.75) * 2.4;
          ctx.drawImage(core, x - c / 2, y - c / 2, c, c);
        }
      }
      if (!this.stairs) {
        const e = this.exit, sz = (44 + 10 * Math.sin(time * 2.4)) * S;
        ctx.globalAlpha = 0.55;
        ctx.drawImage(trail, (e.x - cam.x) * S - sz / 2, (e.y + 4 - cam.y) * S - sz / 2, sz, sz);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    // On a Dungeon Run the horde approaches through walls. In crypts the fog
    // goes on later so even unlit eyes and stray torch sparks stay behind it.
    if (!this.vision) this.drawFog(ctx, cam);
  }

  drawFog(ctx, cam) {
    const S = cam.S;
    if (this.fogDirty) {
      const d = this.fogImg.data;
      for (let i = 0; i < this.seen.length; i++) d[i * 4 + 3] = this.seen[i] ? 0 : 255;
      this.fogCtx.putImageData(this.fogImg, 0, 0);
      this.fogDirty = false;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.fog, (-cam.x - T / 2) * S, (-cam.y - T / 2) * S, this.W * T * S, this.H * T * S);
    ctx.imageSmoothingEnabled = false;
  }

  // The whole map (M), framed as the HUD's panels are and opaque, so neither the banners nor the
  // game show through it. It stands between the lines at the top (room left for its title's plate)
  // and the weapons' and powers' plates (the HUD's belt), never over them. Its scale is the floor's,
  // fitted to the whole of it, so a tile never changes size as more is seen; and it holds only what
  // is seen and what it marks, 2 tiles about them, in the middle: early in a crypt a small map, not
  // a big dark box with the room in its corner.
  drawMap(ctx, W, H) {
    const p = this.g.player;
    const hud = this.g.hud, belt = hud ? hud.loadout(W, H) : null;
    const top = (hud ? hud.topLines() : 12) + 16 + MAP_PAD, bottom = (belt ? belt.y : H - 20) - 4 - MAP_PAD;
    const scale = Math.max(2, Math.floor(Math.min((W - 40) / this.W, (bottom - top) / this.H)));
    // What is seen, and every mark, in tiles.
    let bx0 = this.W, by0 = this.H, bx1 = -1, by1 = -1;
    const take = (tx, ty) => {
      tx = clamp(Math.floor(tx), 0, this.W - 1);
      ty = clamp(Math.floor(ty), 0, this.H - 1);
      if (tx < bx0) bx0 = tx;
      if (tx > bx1) bx1 = tx;
      if (ty < by0) by0 = ty;
      if (ty > by1) by1 = ty;
    };
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) if (this.seen[y * this.W + x]) take(x, y);
    this.mapMarks(scale, (wx, wy) => take(wx / T, wy / T));
    take(p.x / T, p.y / T);
    let x0 = Math.max(0, bx0 - 2), y0 = Math.max(0, by0 - 2), x1 = Math.min(this.W, bx1 + 3), y1 = Math.min(this.H, by1 + 3);
    // On a screen too small for the whole floor even at 2 px a tile, the part about the hero.
    const cw = Math.floor((W - 40) / scale), chh = Math.floor((bottom - top) / scale);
    if (x1 - x0 > cw) {
      x0 = clamp(Math.floor(p.x / T) - (cw >> 1), x0, x1 - cw);
      x1 = x0 + cw;
    }
    if (y1 - y0 > chh) {
      y0 = clamp(Math.floor(p.y / T) - (chh >> 1), y0, y1 - chh);
      y1 = y0 + chh;
    }
    const mw = (x1 - x0) * scale, mh = (y1 - y0) * scale;
    const ox = Math.round(W / 2 - mw / 2) - x0 * scale;
    const oy = Math.round((top + bottom) / 2 - mh / 2) - y0 * scale;
    // The panel: as wide as its title's plate needs, the map in its middle.
    const name = this.crypt ? this.info.name.toUpperCase() : `FLOOR ${this.floor} — ${this.info.name.toUpperCase()}`;
    const pw = Math.min(W - 8, Math.max(mw + 2 * MAP_PAD, textWidth(name, 'gothic') + 40)), ph = mh + 2 * MAP_PAD;
    panel(ctx, Math.round(ox + x0 * scale + mw / 2 - pw / 2), oy + y0 * scale - MAP_PAD, pw, ph, { fill: '#0d0b14', title: name });
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox + x0 * scale, oy + y0 * scale, mw, mh);
    ctx.clip();
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * this.W + x;
        if (!this.seen[i]) continue;
        const t = this.grid[i];
        if (t === WALL) {
          // Only draw wall edges next to floor.
          if (this.tile(x, y + 1) === WALL && this.tile(x, y - 1) === WALL && this.tile(x - 1, y) === WALL && this.tile(x + 1, y) === WALL) continue;
          ctx.fillStyle = '#8b9bb4';
        } else ctx.fillStyle = t === LAVA ? '#be4a2f' : '#3a4466';
        ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
      }
    }
    this.mapMarks(scale, (wx, wy, col, s, a) => {
      ctx.globalAlpha = a;
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(ox + (wx / T) * scale - s / 2), Math.round(oy + (wy / T) * scale - s / 2), s, s);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // What the map marks, each handed to fn(wx, wy, colour, size, alpha) in the order drawn, at the
  // map's scale (px a tile): the stairs down, the lit way out (its pulses running along it here too),
  // the stairs up, the refuge and the hole out, the guardian or each of a crypt's lords still
  // standing once seen (a Dungeon Run floor's guardian always once he hunts the hero, through walls
  // whose insides he has never seen), the shrines not used, and the hero, blinking.
  mapMarks(scale, fn) {
    const p = this.g.player;
    if (this.stairs) fn(this.stairs.x, this.stairs.y, '#63c74d', 5, 1);
    if (this.way) for (const pt of this.way.path) fn(pt.x, pt.y, this.stairs ? '#8be85c' : '#8fd3ff', Math.max(2, scale - 1), 0.35 + 0.6 * (this.wayGlow(pt) - 0.3));
    if (this.entrance) fn(this.entrance.x, this.entrance.y, '#2ce8f5', 5, 1);
    if (this.refuge) fn(this.refuge.x, this.refuge.y, '#2ce8f5', 5, 1);
    if (this.exit && this.exit.hole) fn(this.exit.x, this.exit.y - T, '#2ce8f5', 5, 1);
    const mark = (gd) => {
      if (gd && !gd.dead && (this.seen[Math.floor(gd.y / T) * this.W + Math.floor(gd.x / T)] || (this.throughWalls && !gd.sleeping))) fn(gd.x, gd.y, '#e43b44', 5, 1);
    };
    if (this.crypt) this.forEachLord(mark);
    else mark(this.guardian);
    for (const s of this.g.shrines) if (!s.used && this.seen[Math.floor(s.y / T) * this.W + Math.floor(s.x / T)]) fn(s.x, s.y, '#feae34', 4, 1);
    // The hoard keeper in gold once seen, while it stands as itself (KEEPER: keeperId).
    const k = this.keeper;
    if (k && k.id === this.keeperId && !k.dead && this.seen[Math.floor(k.y / T) * this.W + Math.floor(k.x / T)]) fn(k.x, k.y, '#feae34', 4, 1);
    fn(p.x, p.y, Math.floor(this.g.clock * 4) % 2 ? '#ffffff' : '#2ce8f5', 4, 1);
  }
}
