// The camps of the two passes (topology/expedition.js, 6 December 2026): the Sunscorch's caravan and
// the Frostfell's expedition at the start, and a pennant at every wayside shrine. A pennant waves
// (anim 3) and a shelter fades while the hero walks behind it (fade), each carried on its place's
// prop through darkwood.js layoutChunk and biomes.js biomeProp into the Forest's chunk. layoutChunk
// once kept a prop's anim only when it was lit and never its fade, so neither showed in the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import * as D from '../public/js/game/darkwood.js';
import { BIOMES, biomeProp } from '../public/js/game/biomes.js';
import { MAPS } from '../public/js/data/maps.js';
import { SPR } from '../public/js/engine/sprites.js';
import { Game } from '../public/js/game/game.js';
import { makeTopology } from '../public/js/game/topology/index.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { metaBonuses, defaultProfile } from '../public/js/shared/profile.js';

// Each pass by its axis (the Sunscorch runs along x, the Frostfell along y), its pennant and its shelter.
const PASSES = [
  ['desert', 'x', 'caravan_pennant', 'caravan_canopy'],
  ['frozen', 'y', 'expedition_pennant', 'expedition_tent'],
];
const meta = metaBonuses(defaultProfile());
// A headless night on a map, its dice seeded.
function night(map, seed = 5) {
  const old = Math.random;
  Math.random = mulberry32(seed);
  try {
    return new Game({ hero: 'knight', mode: 's15', meta, settings: { numbers: false }, headless: true, map });
  } finally {
    Math.random = old;
  }
}
// What layoutChunk lays out for the place's prop p: in the chunk its foot stands in, where it stands.
const laid = (T, look, p) => {
  const lay = D.layoutChunk(Math.floor(p.x / D.CHUNK), Math.floor(p.y / D.CHUNK), null, look.density, T);
  return { q: lay.props.find((q) => q.n === p.n && q.x === p.x && q.y === p.y), lay };
};

test("the passes' camps lay out with their pennants waving and their shelters fading, as their looks dress them", () => {
  try {
    for (const [id, axis, pennant, shelter] of PASSES) {
      const look = BIOMES[id], T = makeTopology(look, MAPS[id].seed, 7);
      assert.equal(T.axis, axis, `${id}: its pass runs along ${axis}`);
      D.setWorld({ seed: MAPS[id].seed });
      const camp = T.startPlace().props, shrine = T.shrinePlace(1).props;
      const cases = [
        [camp.find((p) => p.n === pennant), 'anim', 3],
        [shrine.find((p) => p.n === pennant), 'anim', 3],
        [camp.find((p) => p.n === shelter), 'fade', true],
      ];
      for (const [p, key, want] of cases) {
        assert.ok(p, `${id}: a ${key === 'anim' ? pennant : shelter} in its camp`);
        const { q, lay } = laid(T, look, p);
        assert.ok(q, `${id}: its ${p.n} laid out at ${p.x},${p.y}`);
        assert.equal(q[key], want, `${id}: its ${p.n}'s ${key}, laid out`);
        assert.equal(biomeProp(look, q, lay)?.[key], want, `${id}: its ${p.n}'s ${key}, as its look dresses it`);
      }
      // The tent is lit as well, and keeps its light beside its fade.
      if (id === 'frozen') assert.deepEqual(laid(T, look, camp.find((p) => p.n === shelter)).q.light, ['warm', 36]);
    }
  } finally {
    D.setWorld({ seed: 1 });
  }
});

test('a look that puts something else in a fading slot fades it too', () => {
  const look = { props: { caravan_canopy: 'sand_rock1' } };
  const q = biomeProp(look, { n: 'caravan_canopy', x: 4, y: 9, fade: true, src: 'start' });
  assert.equal(q.n, 'sand_rock1');
  assert.equal(q.fade, true);
});

test("the Forest's chunks keep the camps' motion and fade", () => {
  try {
    for (const [id, , pennant, shelter] of PASSES) {
      const g = night(id), T = g.world.topo;
      for (const [n, key, want] of [[pennant, 'anim', 3], [shelter, 'fade', true]]) {
        const p = T.startPlace().props.find((r) => r.n === n);
        const c = g.world.chunk(Math.floor(p.x / D.CHUNK), Math.floor(p.y / D.CHUNK));
        const q = c.props.find((r) => r.spr === SPR[n] && r.x === p.x && r.y === p.y);
        assert.ok(q, `${id}: its ${n} stands in its chunk`);
        assert.equal(q[key], want, `${id}: its ${n}'s ${key}`);
      }
    }
  } finally {
    D.setWorld({ seed: 1 });
  }
});
