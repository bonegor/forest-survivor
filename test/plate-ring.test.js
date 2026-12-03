// Armor that turns most of a blow rings and sparks (player.js PLATE, the review of 22 November
// 2026): when his armor itself takes PLATE.share of a blow or more, a silver spark on the side it
// came from, at most once in PLATE.rest s, no number and no change to what the blow takes, and
// not one roll of the dice more or less.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { PLATE, armored } from '../public/js/game/player.js';
import { VfxBurst } from '../public/js/game/fxart.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(11);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.weapons.length = 0;
    g.player.dodge = 0;
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

const sparks = (g) => g.effects.filter((e) => e instanceof VfxBurst).length;
// A blow of `raw` damage before his armor, whatever the difficulty and the map make of it.
function strike(g, p, raw, src = null) {
  p.invuln = 0;
  p.hp = p.maxHp;
  return p.hurt(raw / (g.diff.dmg * (g.map?.foe?.dmg ?? 1)), src);
}

test('a light blow his plate turns rings once, then rests; a heavy one and no armor do not', () =>
  game((g, p) => {
    p.armor = 2;
    assert.ok(armored(3, 2) <= 3 * (1 - PLATE.share), 'a bite of 3 is one his plate turns');
    assert.ok(armored(30, 2) > 30 * (1 - PLATE.share), 'a blow of 30 is not');
    strike(g, p, 3);
    assert.equal(sparks(g), 1, 'a spark');
    assert.equal(p.plateAt, g.clock);
    strike(g, p, 3);
    assert.equal(sparks(g), 1, 'none again inside PLATE.rest');
    g.time += PLATE.rest;
    strike(g, p, 3);
    assert.equal(sparks(g), 2, 'one after it');
    g.time += PLATE.rest;
    strike(g, p, 30);
    assert.equal(sparks(g), 2, 'a heavy blow it does not turn');
    p.armor = 0;
    g.time += PLATE.rest;
    strike(g, p, 3);
    assert.equal(sparks(g), 2, 'no armor, no ring');
  }));

test('the ring changes nothing the blow takes, nor the dice it rolls', () => {
  const run = (ring) => game((g, p) => {
    p.armor = 2;
    if (!ring) p.plateAt = g.clock;
    let rolls = 0;
    const r = Math.random;
    Math.random = () => (rolls++, r());
    try {
      const foe = g.spawnEnemy('rat', p.x + 10, p.y, { instant: true });
      const took = strike(g, p, 3, foe);
      return { took, rolls, sparks: sparks(g) };
    } finally {
      Math.random = r;
    }
  });
  const a = run(true), b = run(false);
  assert.equal(a.sparks, 1);
  assert.equal(b.sparks, 0);
  assert.equal(a.took, b.took, 'the same damage');
  assert.equal(a.rolls, b.rolls, 'the same rolls');
});
