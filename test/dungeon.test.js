import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const mod = file => import(pathToFileURL(root + '/' + file).href);
await mod('tools/headless.mjs');
const {Game, GUARDIAN_HP} = await mod('public/js/game/game.js');
const {ENEMIES} = await mod('public/js/data/enemies.js');
const {Dungeon, findPath, HOLE_AWAY, SEAL_TELL} = await mod('public/js/game/dungeon.js');
const {input} = await mod('public/js/engine/input.js');
const {mulberry32} = await mod('public/js/engine/util.js');
const P = await mod('public/js/shared/profile.js');

const T = 16;
const step = (g, n) => { for (let i = 0; i < n; i++) g.update(1/60); };
function gameCase(fn, mode = 's15', seed = 4242) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(seed);
  try {
    return fn(new Game({hero:'knight', mode, meta:P.metaBonuses(P.defaultProfile()), settings:{numbers:false}}));
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
// Up the steps of the first crypt east of the start (as test/crypts.test.js does).
function enterCrypt(g) {
  const p = g.player;
  step(g, 2);
  p.x = 2774; p.y = -200;
  g.world.syncShrines();
  const door = g.crypts.find(d => d.key === '2,0');
  for (const e of g.enemies) e.dead = true;
  p.x = door.x; p.y = door.y + 10; p.invuln = 999;
  input.bot = {x:0, y:-1};
  for (let i = 0; i < 120 && !g.inCrypt; i++) step(g, 1);
  input.bot = {x:0, y:0};
  step(g, 60);
  for (const e of g.enemies) if (!e.lord && !e.prop) e.dead = true;
  return door;
}
// Fells every lord of the crypt but the one in its farthest room, and returns that one: the last.
function lastLord(g) {
  const last = g.world.guardian;
  for (const e of g.enemies.filter(e => e.lord && e !== last)) g.hitEnemy(e, 1e9, {});
  step(g, 2);
  return last;
}

// The cost of the shortest walk by Dijkstra over every tile, as a check on A*.
function dijkstra(W, H, blocked, from, to) {
  const cost = new Float64Array(W * H).fill(Infinity), done = new Uint8Array(W * H);
  cost[from] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < W * H; k++) if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0) return Infinity;
    if (i === to) return cost[i];
    done[i] = 1;
    const x = i % W, y = Math.floor(i / W);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= H || blocked(nx, ny)) continue;
      if (dx && dy && (blocked(x + dx, y) || blocked(x, y + dy))) continue;
      const c = cost[i] + (dx && dy ? Math.SQRT2 : 1);
      if (c < cost[ny * W + nx]) cost[ny * W + nx] = c;
    }
  }
}
const length = (W, path) => path.slice(1).reduce((s, i, k) => s + Math.hypot((i % W) - (path[k] % W), Math.floor(i / W) - Math.floor(path[k] / W)), 0);

test('A* finds a shortest walk, never through a wall or across its corner', () => {
  const rng = mulberry32(3);
  for (let n = 0; n < 60; n++) {
    const W = 6 + Math.floor(rng() * 14), H = 5 + Math.floor(rng() * 12);
    const wall = new Uint8Array(W * H).map(() => (rng() < 0.3 ? 1 : 0));
    const blocked = (x, y) => x < 0 || y < 0 || x >= W || y >= H || wall[y * W + x] === 1;
    const free = [...wall.keys()].filter(i => !wall[i]);
    if (free.length < 2) continue;
    const from = free[Math.floor(rng() * free.length)], to = free[Math.floor(rng() * free.length)];
    const path = findPath(W, H, blocked, from, to), best = dijkstra(W, H, blocked, from, to);
    if (best === Infinity) {
      assert.equal(path, null, 'no walk, no path');
      continue;
    }
    assert.equal(path[0], from);
    assert.equal(path.at(-1), to);
    assert.ok(Math.abs(length(W, path) - best) < 1e-9, `as short as can be (${length(W, path)} vs ${best})`);
    for (let k = 1; k < path.length; k++) {
      const x0 = path[k - 1] % W, y0 = Math.floor(path[k - 1] / W), x1 = path[k] % W, y1 = Math.floor(path[k] / W);
      assert.ok(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) === 1, 'one step at a time');
      assert.ok(!blocked(x1, y1), 'never on a wall');
      if (x1 !== x0 && y1 !== y0) assert.ok(!blocked(x1, y0) && !blocked(x0, y1), 'never across a corner');
    }
  }
});

// The walk from the hero to each tile (Dungeon.bfs), -1 where he can't walk.
const heroWalk = (w, p) => w.bfs(Math.floor(p.x / T), Math.floor(p.y / T));
// Every pickup on open floor that the hero can walk to.
function allReachable(g) {
  const w = g.world, walk = heroWalk(w, g.player);
  for (const pk of g.pickups) {
    if (pk.dead) continue;
    const tx = Math.floor(pk.x / T), ty = Math.floor(pk.y / T);
    assert.ok(w.free(pk.x, pk.y), `${pk.kind} at ${Math.round(pk.x)},${Math.round(pk.y)} is not in a wall`);
    assert.ok(walk[ty * w.W + tx] >= 0, `${pk.kind} can be walked to`);
  }
}
// The open tiles of a room that touch its wall: where a boss falling sends its drops at the wall.
function byTheWall(w, room) {
  const out = [];
  for (let y = room.y; y < room.y + room.h; y++) for (let x = room.x; x < room.x + room.w; x++) {
    if (w.blocked(x, y)) continue;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => w.isWall(x + dx, y + dy));
    if (dirs.length) out.push({x, y, dirs});
  }
  return out;
}

test('a crypt lord felled against a wall drops nothing into it', () => gameCase((g) => {
  enterCrypt(g);
  const w = g.world, p = g.player, room = w.guardRoom;
  // The hero waits by the stairs, far from the drops, so nothing is pulled to him.
  p.x = w.exit.x; p.y = w.exit.y - 20;
  const spots = byTheWall(w, room);
  assert.ok(spots.length > 8, 'a room has walls');
  // Its own lords first: each one set by the wall then falls as the last, and drops gear, a
  // chest or both (side by side).
  for (const e of g.enemies.filter(e => e.lord)) g.hitEnemy(e, 1e9, {});
  step(g, 2);
  const kinds = new Set();
  for (const s of spots.filter((_, i) => i % 3 === 0)) {
    for (const pk of g.pickups) pk.dead = true;
    const [dx, dy] = s.dirs[0];
    // As close to the wall as a lord can stand.
    const lord = g.spawner.spawnLord(s.x * T + T / 2 + dx * 6, s.y * T + T / 2 + dy * 6);
    g.hitEnemy(lord, 1e9, {});
    step(g, 150);
    const drops = g.pickups.filter(pk => !pk.dead && (pk.kind === 'item' || pk.kind === 'chest'));
    assert.ok(drops.length, 'gear or a chest dropped');
    for (const pk of drops) kinds.add(pk.kind);
    allReachable(g);
  }
  assert.deepEqual([...kinds].sort(), ['chest', 'item'], 'gear and chests alike');
}));

test('a Dungeon guardian felled against a wall drops nothing into it', () => gameCase((g) => {
  const w = g.world, p = g.player, gd = w.guardian;
  w.sealed = false;
  gd.sealed = false;
  p.x = w.start.x; p.y = w.start.y;
  const spots = byTheWall(w, w.guardRoom), s = spots[Math.floor(spots.length / 2)], [dx, dy] = s.dirs[0];
  gd.x = s.x * T + T / 2 + dx * 6;
  gd.y = s.y * T + T / 2 + dy * 6;
  g.hitEnemy(gd, 1e9, {});
  step(g, 150);
  assert.ok(g.pickups.some(pk => !pk.dead && pk.kind === 'chest'), 'its chest dropped');
  allReachable(g);
  assert.ok(w.stairs, 'the stairs down open');
}, 'dungeon'));

// A Dungeon Run floor's guardian comes through the walls (Dungeon.throughWalls) and may fall deep in
// one, farther from open floor than freeSpot looks (4 tiles): its loot and its stairs still land
// on open floor the hero can walk to (Dungeon.floorNear).
test('a Dungeon guardian felled deep in a wall leaves its loot and its stairs on open floor', () => gameCase((g) => {
  const w = g.world, p = g.player, gd = w.guardian, W = w.W, H = w.H;
  w.sealed = false;
  gd.sealed = false;
  p.x = w.start.x; p.y = w.start.y;
  // Each tile's rings (as freeSpot counts them) out to the nearest open floor; the deepest wall tile.
  const depth = new Int16Array(W * H).fill(-1), q = [];
  for (let i = 0; i < W * H; i++) if (!w.blocked(i % W, Math.floor(i / W))) { depth[i] = 0; q.push(i); }
  for (let k = 0; k < q.length; k++) {
    const x = q[k] % W, y = Math.floor(q[k] / W);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || depth[ny * W + nx] >= 0) continue;
      depth[ny * W + nx] = depth[q[k]] + 1;
      q.push(ny * W + nx);
    }
  }
  const deep = depth.indexOf(Math.max(...depth));
  assert.ok(depth[deep] > 4, `deeper in the wall than freeSpot looks (${depth[deep]} tiles)`);
  gd.x = (deep % W) * T + T / 2;
  gd.y = Math.floor(deep / W) * T + T / 2;
  g.hitEnemy(gd, 1e9, {});
  step(g, 150);
  assert.ok(g.pickups.some(pk => !pk.dead && pk.kind === 'chest'), 'its chest dropped');
  allReachable(g);
  assert.ok(w.stairs, 'the stairs down open');
  const s = Math.floor(w.stairs.y / T) * W + Math.floor(w.stairs.x / T);
  assert.ok(w.free(w.stairs.x, w.stairs.y) && heroWalk(w, p)[s] >= 0, 'on open floor the hero can walk to');
}, 'dungeon'));

test('Dungeon Run lights a continuous route around walls to the next floor', () => {
  for (const seed of [231, 737, 4242]) gameCase(g => {
    const w = g.world, p = g.player, { cx, cy } = w.guardRoom;
    w.openStairs((cx + 0.5) * T, (cy + 0.5) * T);
    const stairs = w.stairs;
    assert.equal(w.exit, null, 'the crypt entrance remains independent');
    assert.ok(w.way.path.length > 3);
    assert.deepEqual(w.marker(), [stairs.x, stairs.y, '#63c74d', 'stairs']);
    for (const start of [w.start, w.way.path[2]]) {
      p.x = start.x;
      p.y = start.y;
      w.updateWay(1 / 60);
      const path = w.way.path;
      assert.ok(Math.hypot(path[0].x - p.x, path[0].y - p.y) < 12);
      assert.ok(Math.hypot(path.at(-1).x - stairs.x, path.at(-1).y - stairs.y) < 12);
      for (const [i, pt] of path.entries()) {
        assert.ok(w.free(pt.x, pt.y) && w.seenAt(pt.x, pt.y), 'every light is visible and on open floor');
        if (!i) continue;
        const prev = path[i - 1];
        assert.ok(pt.d > prev.d && pt.d - prev.d <= Math.SQRT2 * T + 1e-6);
        assert.ok(w.free(prev.x, pt.y) && w.free(pt.x, prev.y), 'no corner cuts through solid walls');
      }
    }
  }, 'dungeon', seed);
});

test('stairs that open under the hero explain how to arm them and wait for a return', () => gameCase(g => {
  const w = g.world, p = g.player, { cx, cy } = w.startRoom;
  let prompt;
  g.banner = (_, text) => { prompt = text; };
  p.x = (cx + 0.5) * T;
  p.y = (cy + 0.5) * T;
  w.openStairs(p.x, p.y);
  assert.match(prompt, /step off and back/i);
  let entries = 0;
  g.descend = () => entries++;
  w.update(1 / 60);
  assert.equal(entries, 0);
  assert.equal(w.stairs.armed, false);
  p.y += T;
  w.update(1 / 60);
  assert.equal(w.stairs.armed, true);
  p.y -= T;
  w.update(1 / 60);
  assert.equal(entries, 1);
}, 'dungeon'));

// A Dungeon Run floor's horde comes straight through the walls (steer and tooFar read no flow field
// there): no flow field is laid, only the ring of tiles it comes in by.
test('a Dungeon Run floor lays no flow field, only its spawn ring', () => gameCase((g) => {
  const w = g.world, p = g.player;
  assert.ok(w.throughWalls);
  p.x = w.start.x; p.y = w.start.y;
  w.updateFlow(true);
  assert.ok(w.flow.every(d => d === -1), 'no walk laid');
  assert.ok(w.spawnCands.length > 0, 'its spawn tiles found');
}, 'dungeon'));

// The owner's (27 October 2026) "the heroes if they damage the sprite of the bad guy in the crypt,
// let the percentage drop quicker": a blow on a floor's sealed guardian thaws its seal by what it
// would have dealt (Dungeon.strikeSeal), on every floor, and takes none of its health.
test("blows on a sealed guardian raise the seal's percentage and leave its health untouched", () => gameCase((g) => {
  const pct = () => g.world.sealPct;
  for (const floor of [1, 2, 3]) {
    if (floor > 1) g.enterFloor(floor);
    const w = g.world, p = g.player, gd = w.guardian;
    p.invuln = 999;
    step(g, 2);
    assert.equal(w.sealAsk, 'slay foes, strike it', `floor ${floor}: what breaks it`);
    assert.deepEqual(w.marker(), [gd.x, gd.y, '#e43b44', 'boss'], `floor ${floor}: the HUD points to him, a skull on its arrow`);
    const before = pct();
    // Five blows of a tenth of its health each after might: at least 0.9 of that, more on a crit.
    for (let i = 0; i < 5; i++) assert.equal(g.hitEnemy(gd, (gd.maxHp * 0.1) / p.might, {}), 0, 'a blow deals it nothing');
    step(g, 1);
    assert.ok(pct() >= before + 20, `floor ${floor}: the seal broke further, ${before}% to ${pct()}%`);
    assert.equal(gd.hp, gd.maxHp, `floor ${floor}: its health untouched`);
    assert.ok(gd.sealed && w.sealed && gd.sleeping && g.boss !== gd, `floor ${floor}: still sealed and asleep`);
    assert.equal(gd.thaw, pct() / 100, `floor ${floor}: its ice thaws as the seal breaks`);
  }
}, 'dungeon'));

// MO-11 (22 November 2026): at 1.3 and 4 times their health the later guardians fell in seconds,
// before their second telegraph. Each floor's is GUARDIAN_HP times his own health, the difficulty's
// and the map's: the Butcher twice his old, the Lord of Cinders half again his (at ten times it no
// Elite bot hero lived through his fight), the Crypt's Bone King, the gentler first, as he was.
test("each floor's guardian has GUARDIAN_HP times his health, rising floor by floor", () => gameCase((g) => {
  assert.deepEqual(GUARDIAN_HP, [0.65, 2.6, 6]);
  for (const floor of [1, 2, 3]) {
    if (floor > 1) g.enterFloor(floor);
    const gd = g.world.guardian;
    assert.ok(Math.abs(gd.maxHp - ENEMIES[gd.type].hp * g.diff.hp * GUARDIAN_HP[floor - 1] * g.map.foe.hp) < 1e-6, `floor ${floor}: ${gd.type} at ${gd.maxHp}`);
  }
  assert.equal(g.bossPower, 1);
}, 'dungeon'));

// The 22 November 2026 review (MO-1): the seal was shown nowhere (the top of the screen is the
// clock's alone), so a first floor's kills were done inside two minutes and then minutes went by at
// an ice statue with nothing said. It is taught by banner, and its percentage stands over the
// guardian (Hud.drawSeal), read from the floor (sealPct, sealAsk).
test('the seal is taught: what breaks it on floor 1, and on every floor to strike it once the kills are done', () => gameCase((g) => {
  const p = g.player, told = (title) => g.banners.some(b => b.title === title);
  p.invuln = 999;
  step(g, Math.floor(SEAL_TELL.first * 60) - 6);
  assert.ok(!told('The guardian sleeps in ice'), 'not before the "Floor 1" banner has gone');
  step(g, 12);
  assert.ok(told('The guardian sleeps in ice'), 'floor 1: what breaks the seal');
  assert.ok(!told('The seal weakens'), 'the kills not done yet');
  for (const floor of [1, 2]) {
    if (floor > 1) {
      g.enterFloor(floor);
      p.invuln = 999;
      step(g, Math.floor(SEAL_TELL.first * 60) + 12);
      assert.ok(!told('The guardian sleeps in ice'), `floor ${floor}: taught on floor 1 alone`);
    }
    const w = g.world;
    assert.equal(w.guardian.thaw, w.sealPct / 100, `floor ${floor}: its ice thaws as the seal breaks`);
    assert.equal(w.sealAsk, 'slay foes, strike it');
    g.kills = w.sealStart + w.sealGoal;
    step(g, 1);
    assert.ok(told('The seal weakens'), `floor ${floor}: the kills done, to strike it`);
    assert.equal(w.sealAsk, 'strike it');
    assert.equal(w.guardian.thaw, w.sealPct / 100);
    g.banners.length = 0;
    step(g, 1);
    assert.ok(!told('The seal weakens'), 'once a floor');
  }
}, 'dungeon'));

// How many tiles' walk from (x, y) to (x2, y2) in a crypt.
const walk = (w, x, y, x2, y2) => w.bfs(Math.floor(x / T), Math.floor(y / T), new Int16Array(w.W * w.H))[Math.floor(y2 / T) * w.W + Math.floor(x2 / T)];

// The user's call, 15 October 2026: "once they are finished, the boss is killed, the exit should not
// be back at the entrance ... make a hole in the wall someplace at least 5 tiles away from the hero
// and that is the exit ... still keep the path indicator to it".
test('the last lord falls, and the wall breaks open on a way out a short walk from the hero', () => gameCase((g) => {
  enterCrypt(g);
  const w = g.world, p = g.player, lord = lastLord(g);
  p.x = lord.x - 30; p.y = lord.y;
  assert.equal(w.exit, w.entrance, 'until then the way out is the stairs he came down');
  g.hitEnemy(lord, 1e9, {});
  step(g, 5);
  const hole = w.exit, tx = Math.floor(hole.x / T), ty = Math.floor(hole.y / T);
  assert.ok(hole.hole && hole !== w.entrance, 'a new way out');
  assert.ok(w.isWall(tx, ty - 1) && w.isWall(tx, ty - 2) && w.isWall(tx - 1, ty - 1) && w.isWall(tx + 1, ty - 1), 'broken into a solid wall');
  assert.ok(w.free(hole.x, hole.y), 'open floor before it');
  const near = walk(w, p.x, p.y, hole.x, hole.y), back = walk(w, p.x, p.y, w.entrance.x, w.entrance.y);
  assert.ok(near >= HOLE_AWAY, `at least ${HOLE_AWAY} tiles' walk away: ${near}`);
  assert.ok(near < back / 2, `far shorter than the walk back to the stairs: ${near} against ${back}`);
  assert.ok(g.banners.some(b => b.title === 'The wall breaks open'), 'and he is told');
  assert.ok(w.entrance && !w.entrance.hole, 'the stairs he came down are still there too');
  // Walking up to the hole leaves the crypt, sealed for good.
  p.x = hole.x; p.y = hole.y + 8;
  for (let i = 0; i < 240 && g.inCrypt; i++) step(g, 1);
  assert.equal(g.inCrypt, null, 'up through the hole, back in the forest');
  assert.ok(g.cleared.has('2,0'));
}));

test('wherever the last lord falls in a crypt, the wall breaks at least HOLE_AWAY tiles from the hero', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) gameCase((g) => {
    enterCrypt(g);
    const w = g.world, p = g.player, lord = lastLord(g);
    // The hero somewhere in each room in turn when the lord falls.
    const room = w.rooms[seed % w.rooms.length];
    p.x = room.cx * T + T / 2; p.y = room.cy * T + T / 2;
    if (!w.free(p.x, p.y)) return;
    g.hitEnemy(lord, 1e9, {});
    step(g, 3);
    assert.ok(w.exit.hole, `seed ${seed}: a hole`);
    const d = walk(w, p.x, p.y, w.exit.x, w.exit.y);
    assert.ok(d >= HOLE_AWAY && d < 40, `seed ${seed}: ${d} tiles' walk`);
    const path = w.way.path;
    assert.ok(Math.hypot(path.at(-1).x - w.exit.x, path.at(-1).y - w.exit.y) < 12, `seed ${seed}: the light runs to it`);
  }, 's15', seed);
});

// A hole broken in a crypt's wall (holeSpot: the way out, the refuge) is painted into the baked
// ground, under all that is drawn each frame: never in a face a torch, an Undercroft fountain, an
// Inferno lava lamp or flag, a suit of armour or the refuge's stairs would hide.
test('the wall never breaks open behind a fountain, a torch, a lamp, a flag or the refuge', () => gameCase((g) => {
  step(g, 2);
  // A stretch of wall face a hole could break in: wall above it and to both sides, floor below it
  // and to both sides of that.
  const holeShaped = (w, tx, ty) => w.isWall(tx, ty) && w.isWall(tx, ty - 1) && w.isWall(tx - 1, ty) && w.isWall(tx + 1, ty)
    && [-1, 0, 1].every(dx => !w.blocked(tx + dx, ty + 1));
  let covered = 0, refuges = 0;
  for (let seed = 1; seed <= 6; seed++) {
    for (const crypt of [{name:'Undercroft of Tests', theme:'crypt', lords:2, look:'undercroft'}, {name:'Pit of Tests', theme:'inferno', lords:2}]) {
      g.enemies = [];
      const w = new Dungeon(g, 1, seed * 7919, crypt);
      // Each fountain's face and each torch's; a prop's, hung on it (a lamp) or at its foot.
      const faces = [
        ...w.fountains.map(f => [f.tx, f.ty]),
        ...w.torches.map(t => [Math.floor(t.x / T), Math.floor((t.y + 4) / T) - 1]),
        ...w.props.map(o => {
          const tx = Math.floor(o.x / T), ty = Math.floor(o.y / T);
          return [tx, w.isWall(tx, ty) ? ty : ty - 1];
        }),
      ];
      // Asked from a face's foot with no walk to keep (away 0), the nearest stretch of wall is that
      // face itself, unless something covers it.
      for (const [tx, ty] of faces) {
        if (!holeShaped(w, tx, ty)) continue;
        covered++;
        const s = w.holeSpot(tx * T + T / 2, (ty + 1) * T + T / 2, 0);
        assert.ok(s && (s.tx !== tx || s.ty !== ty), `seed ${seed}: ${crypt.name}: not behind what is at ${tx},${ty}`);
      }
      // The refuge's stairs, once up, cover their face too.
      w.revealRefuge(w.guardian.x, w.guardian.y);
      if (!w.refuge) continue;
      refuges++;
      const s = w.holeSpot(w.refuge.x, w.refuge.y, 0);
      assert.ok(s && (s.tx * T + T / 2 !== w.refuge.x || (s.ty + 1) * T + 2 !== w.refuge.y), `seed ${seed}: ${crypt.name}: not behind the refuge`);
    }
  }
  assert.ok(covered > 20 && refuges > 6, `${covered} covered faces a hole could break in, ${refuges} refuges`);
}));

test('the lit way out follows the hero to the hole', () => gameCase((g) => {
  enterCrypt(g);
  const w = g.world, p = g.player, lord = lastLord(g);
  p.x = lord.x - 30; p.y = lord.y;
  g.hitEnemy(lord, 1e9, {});
  step(g, 5);
  assert.equal(w.stairs, null);
  const first = w.way.path;
  assert.ok(first.length > 2 && first.every((pt, k) => k === 0 || pt.d > first[k - 1].d), 'from the hero to the hole, distances rising');
  // Somewhere else in the crypt: the light starts from there now.
  const room = w.rooms.find(r => r !== w.guardRoom && r !== w.startRoom);
  p.x = room.cx * T + T / 2; p.y = room.cy * T + T / 2;
  step(g, 2);
  const path = w.way.path;
  assert.ok(Math.hypot(path[0].x - p.x, path[0].y - p.y) < 12, 'it starts where he is');
  assert.ok(Math.hypot(path.at(-1).x - w.exit.x, path.at(-1).y - w.exit.y) < 12, 'and ends before the hole');
  assert.deepEqual(w.marker(), [w.exit.x, w.exit.y, '#2ce8f5', 'stairs'], 'the HUD points to it, a stairs icon on its arrow');
  for (const pt of path) assert.ok(w.free(pt.x, pt.y) && w.seen[Math.floor(pt.y / T) * w.W + Math.floor(pt.x / T)], 'on open floor, and shown through the dark');
  const k = path.map(pt => w.wayGlow(pt));
  assert.ok(Math.max(...k) > 0.9 && Math.min(...k) < 0.5, 'pulses of light run along it');
}));

// Each Dungeon Run guardian leaves a piece of gear, always, rolled by its floor's depth alone
// (Game GUARDIAN_GEAR): no luck, as with a crypt's lords. It goes straight to the finds, and the last
// floor's dawn waits out its fall's beat and any screen queued before it.
test("a Dungeon guardian's fall gives one piece of gear by the floor alone, and the last one's dawn waits for its beat", () => {
  const fell = (luck) => gameCase((g) => {
    if (luck) g.player.luck = luck;
    g.bossDefeated(g.world.guardian);
    assert.equal(g.collectedGear.length, 1, 'a piece, to the finds');
    assert.equal(g.itemsFound, 1, 'and counted as found');
    return g.collectedGear[0];
  }, 'dungeon');
  assert.deepEqual(fell(5), fell(0), 'luck plays no part');
  gameCase((g) => {
    g.player.invuln = 999;
    g.enterFloor(3);
    g.bossDefeated(g.world.guardian);
    step(g, 1);
    assert.equal(g.state, 'play', 'no dawn while its fall plays');
    assert.ok(g.gearThenWin && g.momentRunning);
    g.momentT = 0; // the beat is over
    g.chestQueue.push('boss'); // and a chest waits for its screen
    step(g, 1);
    assert.equal(g.state, 'play', 'no dawn while a chest waits');
    g.chestQueue.length = 0; // its screen has closed
    step(g, 1);
    assert.equal(g.state, 'dawn');
  }, 'dungeon');
});

// A reward on the stairs may hold the game between entering the new floor
// and its first ordinary enemy update. A knockback can already query the grid.
function assertArrival(g) {
  const { grid, enemies, player: p } = g;
  assert.ok(grid.items === enemies, 'the index belongs to the active world');
  const radius = grid.cell * Math.max(grid.rows, grid.cols);
  const hits = grid.query(p.x, p.y, radius);
  assert.equal(hits.length, enemies.length, 'all and only the active enemies');
  assert.equal(new Set(hits).size, enemies.length);
  assert.ok(hits.every(e => e && enemies.includes(e)));
  for (const e of enemies) {
    // Enemies beyond the grid's window occupy its nearest border cell.
    const index = grid.index(e.x, e.y);
    const x = (grid.ox + index % grid.cols) * grid.cell;
    const y = (grid.oy + Math.floor(index / grid.cols)) * grid.cell;
    assert.ok(grid.query(x, y, 0).includes(e));
  }
}

test('each dungeon floor replaces the previous enemy index before a queued chest can hold play', () => gameCase(g => {
  step(g, 2);
  g.openChest({ kind: 'elite' });
  for (const floor of [2, 3]) {
    g.enterFloor(floor);
    assert.ok(g.chestQueue.length);
    assertArrival(g);
  }
  g.world.sealed = g.world.guardian.sealed = false;
  g.bossIntro(g.world.guardian);
  assert.ok(g.boss === g.world.guardian);
}, 'dungeon'));

test('a crypt and its surface each have the right foes before the first update after travel', () => gameCase(g => {
  step(g, 2);
  g.player.x = 2774;
  g.player.y = -200;
  g.world.syncShrines();
  const door = g.crypts.find(d => d.key === '2,0');
  assert.ok(door);
  const surface = g.enemies;
  g.enterCrypt(door);
  g.tickTravel(.61);
  assert.ok(g.enemies !== surface);
  assertArrival(g);
  g.backToForest();
  assert.ok(g.enemies === surface);
  assertArrival(g);
}));
