// A champion's fall gets a beat of its own (the review of 22 November 2026, CF-4; CHAMP_FALL): a gold
// beam where its chest comes down, a jolt of the camera, its own bell, and on the game screen alone
// (Game feel) the world held for a blink while the hero walks on. Nothing rolls a die for it, nothing
// pushes the hero, and SCREEN SHAKE off takes the hold and the jolt away.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, CHAMP_FALL } from '../public/js/game/game.js';
import { Beam } from '../public/js/game/effects.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A seeded run: an unkillable Knight, his weapons put away, no horde of its own.
function game(fn, o = {}, seed = 9) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(seed);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.spawner.update = () => {};
    g.update(1 / 60);
    return fn(g, g.player);
  } finally {
    Math.random = oldRandom;
    input.bot = oldBot;
  }
}

const slay = (g, dx = 60) => {
  const e = g.spawnEnemy('skeleton', g.player.x + dx, g.player.y, { instant: true, elite: true });
  g.killEnemy(e);
  return e;
};
const goldBeams = (g) => g.effects.filter((fx) => fx instanceof Beam && fx.color === '#fee761' && fx.h === CHAMP_FALL.h);

test('a champion falls in a gold beam and a jolt; off the game screen the world never stops', () =>
  game((g) => {
    const e = slay(g);
    assert.equal(goldBeams(g).length, 1, 'a gold beam where it fell');
    assert.equal(goldBeams(g)[0].x, e.x);
    assert.ok(g.trauma > 0, 'the camera jolts');
    assert.equal(g.impactT, 0, 'no stop: tests, bots and tools replay frame for frame');
    const t = g.time;
    g.update(1 / 60);
    assert.ok(g.time > t);
  }));

test('on the game screen the world holds a blink while the hero walks on; another fall within the gap adds none', () =>
  game((g, p) => {
    assert.equal(g.feel, true);
    slay(g);
    assert.equal(g.impactT, CHAMP_FALL.stop);
    const t = g.time, x = p.x;
    input.bot = { x: 1, y: 0 };
    for (let i = 0; i < 4; i++) {
      g.update(1 / 60);
      assert.equal(g.time, t, `the night's clock holds, update ${i + 1}`);
    }
    assert.ok(p.x > x, 'the hero still walks');
    g.update(1 / 60);
    g.update(1 / 60);
    assert.ok(g.time > t, 'and the world goes on');
    slay(g, -60);
    assert.equal(g.impactT, 0, 'not again within CHAMP_FALL.gap');
    assert.equal(goldBeams(g).length, 2, 'its beam all the same');
  }, { feel: true }));

test('SCREEN SHAKE off: no hold, no jolt, the beam still there', () =>
  game((g) => {
    slay(g);
    assert.equal(g.impactT, 0);
    assert.equal(g.trauma, 0);
    assert.equal(goldBeams(g).length, 1);
  }, { feel: true, settings: { numbers: false, shake: false } }));

test("the beat rolls no die: the same seed falls the same with it and without", () => {
  const next = [];
  for (const feel of [false, true]) {
    game((g) => {
      slay(g);
      next.push(Math.random());
    }, { feel });
  }
  assert.equal(next[0], next[1]);
});
