// Puffcap Spores' and Fairy Ring's mushrooms hold to the weapon's cap (effects.js plantMushroom):
// a forced volley at the cap retires as many of the oldest as it plants, never the same withering
// one again and again; an unforced plant at the cap is refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { plantMushroom, MUSHROOM } from '../public/js/game/effects.js';

function field() {
  return { effects: [], world: { freeSpot: (x, y) => ({ x, y }) }, grid: { query: () => [] } };
}
// Each effect a step older; those whose time is up go.
function age(g, dt) {
  g.effects = g.effects.filter((fx) => fx.update(dt));
}
const mine = (g, w) => g.effects.filter((fx) => fx.shroomOf === w);

test('a forced volley at the cap retires as many of the oldest as it plants; the cap holds', () => {
  const g = field(), w = { s: { cap: 16 } };
  for (let i = 0; i < 16; i++) {
    assert.ok(plantMushroom(g, w, i, 0, true));
    age(g, 1);
  }
  assert.equal(plantMushroom(g, w, 99, 0), false, 'unforced at the cap: refused');
  assert.equal(mine(g, w).length, 16);
  // Fairy Ring's volleys: five forced plants at once, a few seconds apart.
  for (let v = 0; v < 6; v++) {
    const oldest = mine(g, w).sort((a, b) => b.t - a.t).slice(0, 5);
    for (let i = 0; i < 5; i++) assert.ok(plantMushroom(g, w, 100 + v * 5 + i, 10, true));
    age(g, 0.5);
    const left = mine(g, w);
    assert.equal(left.length, 16, `volley ${v + 1}: the cap holds`);
    assert.ok(oldest.every((m) => !left.includes(m)), 'the five oldest gave way');
  }
});

test('a mushroom giving way is no longer counted, and none outlives its life', () => {
  const g = field(), w = { s: { cap: 2 } };
  plantMushroom(g, w, 0, 0, true);
  plantMushroom(g, w, 1, 0, true);
  plantMushroom(g, w, 2, 0, true);
  assert.equal(mine(g, w).filter((m) => m.t >= MUSHROOM.life).length, 1, 'one withering');
  assert.equal(plantMushroom(g, w, 3, 0), false, 'the two growing fill the cap');
  plantMushroom(g, w, 4, 0, true);
  assert.equal(mine(g, w).filter((m) => m.t >= MUSHROOM.life).length, 2, 'the next forced plant retires another');
  age(g, 0.01);
  assert.equal(mine(g, w).length, 2);
});
