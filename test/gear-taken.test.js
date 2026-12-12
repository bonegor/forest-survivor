// A piece of gear walked over is a moment by its rarity (Game.gearTaken, GEAR_TAKEN): a ring of its
// colour about the hero, a beam where it lay for the rarer, a Legendary's flash; and its notice leads
// with its rarity while its magic is hidden. Swept up (sweepLoot) or secured off a guardian, the
// notice alone. No die is thrown for any of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, GEAR_TAKEN } from '../public/js/game/game.js';
import { Ring, Beam } from '../public/js/game/effects.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { rollItem, itemBaseName, itemIdentified } from '../public/js/shared/items.js';
import { textWidth } from '../public/js/engine/font.js';

function game(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(23);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.effects.length = 0;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
// The first of the seeds' finds of this rarity.
function find(rarity) {
  for (let s = 1; s < 5000; s++) {
    const it = rollItem(mulberry32(s), { minute: 15, depth: 3, hero: 'knight' });
    if (it.rarity === rarity) return it;
  }
  throw new Error(`no find of rarity ${rarity}`);
}
// Walked over, counting the dice thrown.
function take(g, p, it) {
  const pk = g.addPickup('item', p.x, p.y, 0, { item: it, pop: false });
  let rolls = 0;
  const roll = Math.random;
  Math.random = () => (rolls++, roll());
  try {
    pk.collect();
  } finally {
    Math.random = roll;
  }
  return rolls;
}

test('a Legendary taken: a ring, a beam and a flash, and its notice names it Legendary', () => game((g, p) => {
  const it = find(4);
  assert.ok(!itemIdentified(it), 'its magic hidden');
  const flash = g.whiteFlash;
  assert.equal(take(g, p, it), 0, 'no die thrown');
  assert.equal(g.effects.filter((e) => e instanceof Ring).length, 1);
  assert.equal(g.effects.filter((e) => e instanceof Beam).length, 1);
  assert.ok(g.whiteFlash >= Math.max(flash, GEAR_TAKEN[4].flash));
  const b = g.banners.at(-1);
  assert.equal(b.title, `Legendary ${itemBaseName(it)}!`);
  assert.match(b.sub, /Identify in the village · 1 found$/);
  assert.ok(textWidth(b.sub) <= 480 - 8, 'the notice whole at 480 wide');
  assert.ok(!/match/.test(b.sub), 'no word of a match');
}));

test('a Common taken: a small ring only, and its notice as ever', () => game((g, p) => {
  const it = find(0);
  const flash = g.whiteFlash;
  assert.equal(take(g, p, it), 0);
  assert.equal(g.effects.filter((e) => e instanceof Ring).length, 1);
  assert.equal(g.effects.filter((e) => e instanceof Beam).length, 0);
  assert.equal(g.whiteFlash, flash);
  assert.match(g.banners.at(-1).title, / collected$/);
}));

test('gear swept up or secured gives the notice alone', () => game((g) => {
  g.queueItem(find(4));
  assert.equal(g.effects.length, 0);
  assert.ok(g.banners.at(-1).title.startsWith('Legendary '));
}));
