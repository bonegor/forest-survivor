// A Hex curse pays out when its foe falls as well as when the curse runs out (the review of 22
// November 2026: in a horde its foes fell first and it paid nothing): a share of all the foe
// suffered bursts on those about it (Game.hexBurst, HEX_BURST), its weapon's spill of it (Doom's a
// little more than the Hourglass's, as every evolution's stat is), never recorded by another curse,
// at most HEX_BURST.cap a second.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { HEX_BURST } from '../public/js/data/weapons.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function game(fn, weapon = 'hex') {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(31);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.player.weapons.length = 0;
    const w = g.addWeapon(weapon);
    return fn(g, g.player, w);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

const foe = (g, dx, dy, hp = 1e6) => g.spawnEnemy('skeleton', g.player.x + 120 + dx, g.player.y + dy, { instant: true, hpMul: hp / 30 });

test('a cursed foe that falls bursts a share of all it suffered on those about it, not further', () =>
  game((g, p, w) => {
    const e = foe(g, 0, 0, 500), near = [foe(g, 12, 0), foe(g, -10, 8), foe(g, 0, -14)], far = foe(g, 80, 0);
    g.grid.rebuild(g.enemies, p.x, p.y);
    e.curse(w.s.dur, w.s.share, w);
    g.hitEnemy(e, 200, { w, raw: true, noCrit: true });
    const hp = near.map((f) => f.hp), farHp = far.hp, before = w.dmgDealt;
    g.hitEnemy(e, 1e6, { w, raw: true, noCrit: true });
    assert.ok(e.dead);
    const pay = e.maxHp * w.s.share * w.s.spill; // all its health was suffered under the curse
    near.forEach((f, i) => assert.ok(Math.abs(hp[i] - f.hp - Math.max(1, Math.round(pay))) <= 1, `a neighbour took ${hp[i] - f.hp} of ${pay}`));
    assert.equal(far.hp, farHp, 'none beyond its reach');
    assert.ok(w.dmgDealt > before + pay, 'counted for the Hourglass');
  }));

test('a burst feeds no other curse; one with nothing recorded bursts nothing', () =>
  game((g, p, w) => {
    const e = foe(g, 0, 0, 500), n = foe(g, 12, 0);
    g.grid.rebuild(g.enemies, p.x, p.y);
    n.curse(w.s.dur, w.s.share, w);
    e.curse(w.s.dur, w.s.share, w);
    g.hitEnemy(e, 1e6, { w, raw: true, noCrit: true });
    assert.equal(n.curseRec, 0, 'the neighbour\'s curse recorded none of the burst');
    const quiet = foe(g, 40, 40, 500), q2 = foe(g, 48, 40);
    g.grid.rebuild(g.enemies, p.x, p.y);
    quiet.curse(w.s.dur, w.s.share, w);
    quiet.curseRec = 0;
    const hp = q2.hp;
    g.hexBurst(quiet, 0, w);
    assert.equal(q2.hp, hp);
  }));

test('a curse that runs out on a living foe strikes it and bursts on its neighbours', () =>
  game((g, p, w) => {
    const e = foe(g, 0, 0), n = foe(g, 10, 0);
    g.grid.rebuild(g.enemies, p.x, p.y);
    e.curse(w.s.dur, w.s.share, w);
    g.hitEnemy(e, 300, { w, raw: true, noCrit: true });
    const eHp = e.hp, nHp = n.hp;
    e.curseT = 1 / 120; // its last moment
    e.update(1 / 60);
    assert.ok(e.hp < eHp, 'its own blow');
    assert.ok(n.hp < nHp, 'and its neighbour\'s');
  }));

test('at most HEX_BURST.most foes a burst, and HEX_BURST.cap bursts a second', () =>
  game((g, p, w) => {
    const e = foe(g, 0, 0), ring = [];
    for (let i = 0; i < HEX_BURST.most + 4; i++) ring.push(foe(g, Math.cos(i) * 16, Math.sin(i) * 12));
    g.grid.rebuild(g.enemies, p.x, p.y);
    const hp = ring.map((f) => f.hp);
    g.hexBurst(e, 100, w);
    assert.equal(ring.filter((f, i) => f.hp < hp[i]).length, HEX_BURST.most);
    for (let i = 1; i < HEX_BURST.cap; i++) g.hexBurst(e, 100, w);
    const after = ring.map((f) => f.hp);
    g.hexBurst(e, 100, w);
    assert.deepEqual(ring.map((f) => f.hp), after, 'the burst past the cap deals nothing');
    g.time += HEX_BURST.per + 0.01;
    g.hexBurst(e, 100, w);
    assert.ok(ring.some((f, i) => f.hp < after[i]), 'a second on, again');
  }));

test('Doom bursts at its spill, and its curse still leaps to two more', () =>
  game((g, p, w) => {
    assert.ok(w.s.spill > 0);
    const e = foe(g, 0, 0, 500), near = [foe(g, 12, 0), foe(g, -12, 0), foe(g, 0, 14)];
    g.grid.rebuild(g.enemies, p.x, p.y);
    e.curse(w.s.dur, w.s.share, w);
    const hp = near.map((f) => f.hp);
    g.hitEnemy(e, 1e6, { w, raw: true, noCrit: true });
    const pay = e.maxHp * w.s.share * w.s.spill;
    near.forEach((f, i) => assert.ok(Math.abs(hp[i] - f.hp - Math.round(pay)) <= 1, `its spill (${hp[i] - f.hp} of ${pay})`));
    assert.equal(near.filter((f) => f.curseT > 0).length, w.s.spread, 'the curse leaps');
  }, 'doom'));
