// A champion's affix and name (spawner.js rollChampion): three draws of the dice it is given, in
// the order the seeded runs replay (affix, prefix, suffix), and a lord's affix never Stoneskin or Swift.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { rollChampion } from '../public/js/game/spawner.js';
import { CHAMPION_MODS, CHAMPION_PREFIX, CHAMPION_SUFFIX } from '../public/js/data/enemies.js';

// Dice that throw `rolls` in turn and count the throws.
function dice(rolls) {
  const d = () => rolls[d.n++];
  d.n = 0;
  return d;
}

test('a champion takes its affix, then its prefix, then its suffix, three throws in all', () => {
  const d = dice([0.3, 0.5, 0.99]);
  const { mod, name } = rollChampion(d);
  assert.equal(d.n, 3);
  assert.equal(mod, CHAMPION_MODS[Math.floor(0.3 * CHAMPION_MODS.length)]);
  assert.equal(name, CHAMPION_PREFIX[Math.floor(0.5 * CHAMPION_PREFIX.length)] + CHAMPION_SUFFIX[Math.floor(0.99 * CHAMPION_SUFFIX.length)]);
});

test('a lord is never Stoneskin or Swift, and takes as many throws as any champion', () => {
  const seen = new Set();
  for (let i = 0; i < 100; i++) {
    const d = dice([i / 100, 0, 0]);
    const { mod } = rollChampion(d, true);
    assert.equal(d.n, 3);
    assert.ok(mod.id !== 'stone' && mod.id !== 'swift', `${mod.id} at ${i / 100}`);
    seen.add(mod.id);
  }
  assert.deepEqual([...seen].sort(), CHAMPION_MODS.map((m) => m.id).filter((id) => id !== 'stone' && id !== 'swift').sort());
});

test('left to itself it throws Math.random', () => {
  const old = Math.random, d = dice([0, 0, 0]);
  Math.random = d;
  try {
    rollChampion();
  } finally {
    Math.random = old;
  }
  assert.equal(d.n, 3);
});
