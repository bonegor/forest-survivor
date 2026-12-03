// The foes' shots and a boss's warning outlines are drawn over the damage numbers, so none can slide
// unseen under a crit's jackpot number in the last half second before it lands (Game.draw); the
// hero is still drawn over all of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { EnemyShot } from '../public/js/game/projectiles.js';
import { Telegraph } from '../public/js/game/effects.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

test("a foe's shot and a warning outline are drawn over the damage numbers, the hero over them all", () => {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(7);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: true }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.syncCam();
    const p = g.player, order = [];
    const shot = new EnemyShot(g, p.x + 20, p.y, 0, 0, 1, 'darkbolt');
    g.eshots.push(shot);
    const tele = new Telegraph(g, { shape: 'circle', x: p.x, y: p.y, r: 20, dur: 1 });
    g.effects.push(tele);
    g.numbers.add(p.x + 20, p.y - 8, 150, 'crit');
    const spy = (o, k, name) => {
      const f = o[k].bind(o);
      o[k] = (...a) => (order.push(name), f(...a));
    };
    spy(g.numbers, 'draw', 'numbers');
    spy(tele, 'drawThreat', 'threat');
    spy(shot, 'draw', 'shot');
    spy(g, 'drawHero', 'hero');
    g.draw(document.createElement('canvas').getContext('2d'));
    assert.deepEqual(order, ['numbers', 'threat', 'shot', 'hero']);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
});
