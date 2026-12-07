// The Abyss's fault plates (game/topology/plates.js) are made on demand, cached, and forgotten by
// trim() far from the hero. Nothing they make may depend on what happens to be cached: no seam, lake or
// walkway listed twice when trim() has forgotten part of what a kept plate lists; the places the same
// however their lattice cells are asked for; the same ground made again after a trim. And the first
// chunk builds only the plates its places can reach, not a ring kilometres wide.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES } from '../public/js/game/biomes.js';
import { MAPS } from '../public/js/data/maps.js';
import { makeTopology } from '../public/js/game/topology/index.js';

const fresh = () => makeTopology(BIOMES.hell, MAPS.hell.seed, 7);
const CACHES = ['coarse', 'cells', 'masses', 'edges', 'verts', 'geoms', 'bridges', 'vp', 'nodes', 'room', 'picks', 'cache', 'tcs', 'warm'];
const textHash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
};
const twice = (list) => list.filter((k, i) => list.indexOf(k) !== i);

test('a walk out and back, trimmed as the Forest trims, never lists a seam, lake or walkway twice, nor lays its posts twice', () => {
  for (const axis of ['x', 'y']) {
    const T = fresh(), path = [];
    for (let s = 0; s <= 9000; s += 256) path.push(s);
    for (let s = 9000; s >= -3000; s -= 256) path.push(s);
    for (const s of path) {
      const x = axis === 'x' ? s : 0, y = axis === 'x' ? 0 : s;
      T.terrain(Math.floor(x / 256), Math.floor(y / 256));
      const f = T.features(x - 600, y - 600, x + 600, y + 600);
      T.trim(x, y);
      const { geoms, polys } = T.near(x - 400, y - 400, x + 400, y + 400, 160);
      const at = `${axis} walk at ${x},${y}`;
      assert.deepEqual(twice(geoms.map((g) => g.key)), [], `${at}: a seam listed twice`);
      assert.deepEqual(twice(polys.filter((p) => p.kind === 'lake').map((p) => p.key)), [], `${at}: a lake listed twice`);
      assert.deepEqual(twice(T.decksNear(x - 600, y - 600, x + 600, y + 600).map((B) => B.key)), [], `${at}: a walkway listed twice`);
      assert.deepEqual(twice(f.landmarks.map((L) => `${L.x},${L.y}`)), [], `${at}: a landmark or a walkway's posts laid twice`);
    }
  }
});

test("the first chunk builds only the plates its places can reach, and the places stand where they stand", () => {
  const T = fresh();
  T.terrain(0, 0);
  let far = 0;
  for (const g of T.geoms.values()) if (g) far = Math.max(far, Math.hypot(g.xs[0], g.ys[0]));
  // Its places ask the earlier kinds' cells that could have taken their plates, those theirs: about
  // 2.5 km out, some 1,200 seams.
  assert.ok(T.geoms.size < 2000, `${T.geoms.size} seams built for the first chunk`);
  assert.ok(far < 3500, `the farthest seam built ${far.toFixed(0)} px out`);
  // Every place within 4 km, as the places' rule makes them (each lattice cell's plate with the most
  // room, crypts first, then shrines, then landmarks, a plate serving one), hashed.
  const B = 4000, sig = (p) => `${p.kind}${p.u},${p.v}:${p.id}@${p.x.toFixed(2)},${p.y.toFixed(2)}`;
  const big = ['crypt', 'shrine', 'landmark'].map((kind) => T.of(kind, -B, -B, B, B).map(sig).sort());
  assert.deepEqual(big.map((l) => l.length), [16, 48, 32]);
  assert.equal(textHash(big.map((l) => l.join(' ')).join('|')), '428b0127');
  // The same places asked for chunk by chunk on a fresh topology: none lost at a box's edge.
  const U = fresh();
  for (const [k, kind] of ['crypt', 'shrine', 'landmark'].entries()) {
    const got = new Set();
    for (let y = -B; y < B; y += 800) for (let x = -B; x < B; x += 800) for (const p of U.of(kind, x, y, x + 800, y + 800)) got.add(sig(p));
    assert.deepEqual([...got].sort(), big[k], `the ${kind}s asked for 800 px at a time`);
  }
});

test('trim forgets what lies far off, every cache of it, and makes it again the same', () => {
  const snap = (T) => {
    const out = [];
    for (let cy = -2; cy <= 1; cy++) {
      for (let cx = -2; cx <= 1; cx++) {
        const tc = T.terrain(cx, cy), f = (a) => (a ? textHash(Array.from(a).join(',')) : 'none');
        out.push(`${cx},${cy}:${f(tc.open)}/${f(tc.deck)}/${tc.bridges.map((b) => b.key).join(';')}/${tc.seams.length}/${JSON.stringify(tc.rounds)}`);
      }
    }
    const f = T.features(-600, -600, 600, 600);
    out.push(f.places.map((P) => P.key ?? 'start').join(';'), f.paths.length, f.landmarks.map((L) => `${L.kind}@${L.x},${L.y}:${L.props.length}`).join(';'));
    const { geoms, polys } = T.near(-600, -600, 600, 600, 32);
    out.push(geoms.map((g) => g.key).sort().join(';'), polys.length, JSON.stringify(T.cryptsNear(0, 0, 2500)), JSON.stringify(T.shrinesNear(0, 0, 2500)));
    return out;
  };
  const T = fresh(), want = snap(T);
  // A trim whose edge runs through what was just made (kept plates listing seams it forgets), from
  // either side, then one that forgets it all.
  for (const [x, y] of [[4200, 0], [-4100, 300], [200, 4150]]) {
    T.trim(x, y);
    assert.deepEqual(snap(T), want, `made again after a trim at ${x},${y}`);
  }
  T.trim(50000, 0);
  for (const k of CACHES) assert.equal(T[k].size, 0, `trim at 50 km: ${k} forgotten`);
  assert.deepEqual(snap(T), want, 'made again after all of it was forgotten');
});

// The plates keep the Abyss's terrain chunks (tcs) for canStand and the Forest; the Forest keeps no
// second copy (Forest.terrainOf, keepsTerrain), and trim lets go of those more than four chunks from
// the hero, as the Forest lets go of a topology's terrain.
test("the Abyss's terrain chunks are kept once, by the plates, and let go more than four chunks from the hero", async () => {
  const T = fresh();
  assert.equal(T.keepsTerrain, true);
  for (let cy = -6; cy <= 6; cy++) for (let cx = -6; cx <= 6; cx++) T.terrain(cx, cy);
  assert.equal(T.terrain(3, -2), T.terrain(3, -2), 'one chunk, the same object');
  T.trim(300, 300); // in chunk (1, 1)
  const kept = [...T.tcs.values()].map((t) => `${t.cx},${t.cy}`).sort();
  const want = [];
  for (let cy = -3; cy <= 5; cy++) for (let cx = -3; cx <= 5; cx++) want.push(`${cx},${cy}`);
  assert.deepEqual(kept, want.sort(), 'the chunks within four of the hero, and no others');
  // The Forest asks the plates for them and keeps none of its own.
  await import('../tools/headless.mjs');
  const { Game } = await import('../public/js/game/game.js');
  const { metaBonuses, defaultProfile } = await import('../public/js/shared/profile.js');
  const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, headless: true, map: 'hell' });
  const W = g.world;
  assert.equal(W.topo.kind, 'plates');
  for (let cy = -2; cy <= 2; cy++) for (let cx = -2; cx <= 2; cx++) assert.equal(W.terrainOf(cx, cy), W.topo.terrain(cx, cy), `chunk ${cx},${cy}: the plates' own`);
  assert.equal(W.terrain.size, 0, 'no second copy in the Forest');
});
