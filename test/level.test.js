// A level gives the hero nothing of its own: no damage, health or armor. Only the cards a level-up
// offers make him stronger.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { xpFor } from '../public/js/game/player.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(o = {}) {
  const oldRandom = Math.random;
  Math.random = mulberry32(3);
  try {
    const g = new Game({ hero: 'archer', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, ...o });
    g.update(1 / 60);
    return g;
  } finally {
    Math.random = oldRandom;
  }
}

test('his stats are the same at any level', () => {
  const p = game().player, first = p.derived();
  for (const level of [2, 10, 20, 80, 300]) {
    p.level = level;
    assert.deepEqual(p.derived(), first, `at level ${level}`);
  }
});

test('a level gained leaves the hero as strong as he was', () => {
  const g = game(), p = g.player;
  const base = { maxHp: p.maxHp, might: p.might, armor: p.armor };
  p.hp = p.maxHp - 10;
  let xp = 0;
  for (let l = 1; l < 21; l++) xp += xpFor(l);
  p.addXp(xp / p.growth / 1.1); // the night's own +10% on xp (Player.gemXp)
  assert.equal(p.level, 21);
  assert.deepEqual({ maxHp: p.maxHp, might: p.might, armor: p.armor }, base);
  assert.equal(p.hp, p.maxHp - 10, 'and his health as it was');
});

test('sixty levels gained at once bring no strength of their own', () => {
  const g = game(), fresh = game(), p = g.player;
  let xp = 0.5; // a little over, so rounding can't leave the last level short
  for (let l = 1; l < 60; l++) xp += xpFor(l);
  p.addXp(xp / p.growth / 1.1);
  assert.equal(p.level, 60);
  assert.equal(p.maxHp, fresh.player.maxHp);
  assert.equal(p.might, fresh.player.might);
  assert.equal(p.armor, fresh.player.armor);
});
