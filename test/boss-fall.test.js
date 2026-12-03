// A slain boss or crypt lord doesn't vanish on the blow (effects.js BossFall, the review of 22
// November 2026): its body stands a moment in its own blast, flashing, then sinks into the ground,
// gone with a ring in its colour. It holds nothing of the Enemy (its body goes back to the pool),
// rolls no dice, runs on the real clock under the kill's slow motion, and goes with the rest of what
// is passing at a crypt's door.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { BossFall, BOSS_FALL, Ring } from '../public/js/game/effects.js';
import { Enemy } from '../public/js/game/enemies.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(17);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

const falls = (g) => g.effects.filter((e) => e instanceof BossFall);

test('a slain boss leaves one fall, holding nothing of his body and dressed as no blast; a lord its own shorter one', () =>
  game((g, p) => {
    const king = g.spawnBoss('boneking', p.x + 80, p.y);
    g.killEnemy(king);
    const [f] = falls(g);
    assert.equal(falls(g).length, 1);
    assert.equal(f.deathLook, undefined, 'not the blast\'s');
    assert.ok(!Object.values(f).some((v) => v instanceof Enemy), 'never the Enemy itself');
    assert.equal(f.hold, BOSS_FALL.boss.hold);
    assert.equal(f.sink, BOSS_FALL.boss.sink);
    assert.equal(f.col, king.def.color);
    const lord = g.spawner.spawnLord(p.x - 80, p.y);
    g.killEnemy(lord);
    const last = falls(g).at(-1);
    assert.notEqual(last, f);
    assert.equal(last.hold, BOSS_FALL.lord.hold);
    assert.equal(last.sink, BOSS_FALL.lord.sink);
  }));

test('the fall rolls no dice', () =>
  game((g, p) => {
    const king = g.spawnBoss('lich', p.x + 80, p.y);
    const o = g.fallOf(king), r = Math.random;
    let rolls = 0;
    Math.random = () => (rolls++, r());
    try {
      const f = new BossFall(g, o, BOSS_FALL.boss);
      const ctx = document.createElement('canvas').getContext('2d');
      for (let i = 0; i < 70; i++) {
        f.update(1 / 60);
        f.drawTop(ctx, g.cam);
      }
    } finally {
      Math.random = r;
    }
    assert.equal(rolls, 0);
  }));

test('it plays on the real clock under the slow motion, then leaves a ring in his colour', () =>
  game((g, p) => {
    const king = g.spawnBoss('butcher', p.x + 80, p.y);
    g.killEnemy(king);
    const f = falls(g)[0];
    assert.equal(g.timeScale, 0.35, 'the kill\'s slow motion');
    const n = 30;
    for (let i = 0; i < n; i++) g.update(1 / 60);
    assert.ok(Math.abs(f.t - n / 60) < 0.02, `real seconds (${f.t})`);
    let rang = null;
    const update = f.update.bind(f);
    f.update = (dt) => {
      const n0 = g.effects.length, keep = update(dt);
      if (!keep) rang = g.effects.slice(n0);
      return keep;
    };
    for (let i = 0; i < 90; i++) g.update(1 / 60);
    assert.equal(falls(g).length, 0, 'gone');
    assert.ok(rang && rang.some((e) => e instanceof Ring && e.color === king.def.color), 'with a ring in his colour');
  }));

test('a crypt door or the stairs sweep a fall away with what else is passing', () =>
  game((g, p) => {
    g.killEnemy(g.spawnBoss('boneking', p.x + 80, p.y));
    assert.equal(falls(g).length, 1);
    g.clearTransient();
    assert.equal(falls(g).length, 0);
  }));
