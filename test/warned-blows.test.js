// A boss's warned blow (a slam's, a sweep's, a stamp's circle, a hedge or a fault) lands through the
// grace a bite opened: the owner's, 29 November 2026, on the gameplay review's L1-01. Every other
// grace still holds it off, and two warned blows never land in the same grace.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game() {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(7);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.dodge = 0;
    return g;
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

test("a bite's grace stops the next bite but not a boss's warned slam", () => {
  const p = game().player;
  assert.ok(p.hurt(5, null, 'a bite') > 0);
  assert.equal(p.hurt(5, null, 'another bite'), 0, 'the grace holds off a second bite');
  assert.ok(p.hurt(20, null, "the Bone King's nova", 'Bone King', 'warned') > 0, 'the warned slam lands');
  assert.equal(p.hurt(20, null, 'a second slam', 'Bone King', 'warned'), 0, 'but not a second one in its grace');
});

test('any other grace still holds a warned blow off', () => {
  const p = game().player;
  p.invuln = 0.3; // a dodge's, a revival's, a launch's
  assert.equal(p.hurt(20, null, 'a slam', 'Bone King', 'warned'), 0);
  p.invuln = 0;
  p.leap = { t: 0, dur: 0.4 };
  assert.equal(p.hurt(20, null, 'a slam', 'Bone King', 'warned'), 0, 'nor while he leaps');
});
