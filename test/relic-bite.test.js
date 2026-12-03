// WB-10 (22 November 2026): two relic cards that did nothing on the screen. Berserker's Torc holds a
// floor at full health (data/passives.js TORC), and Thornmail's spikes hit every foe close by when he
// is struck, the harder as the night's blows grow, then rest a moment (THORNMAIL, Game.thornBurst).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { PASSIVES, TORC, THORNMAIL } from '../public/js/data/passives.js';

function gameCase(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(31);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    for (const e of g.enemies) e.dead = true;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// A foe that will not fall to a few blows, standing (dx, dy) off the hero, in the grid.
function foe(g, dx, dy, o = {}) {
  const p = g.player, e = g.spawnEnemy('zombie', p.x + dx, p.y + dy, { instant: true, hpMul: 1000, ...o });
  e.x = p.x + dx;
  e.y = p.y + dy;
  return e;
}
const regrid = (g) => g.grid.rebuild(g.enemies, g.player.x, g.player.y);

// A blow of 1000 with the dice fixed (no crit, rand(0.9, 1.1) = 1): what it took.
function blow(g, e) {
  const roll = Math.random;
  Math.random = () => 0.5;
  try {
    const hp = e.hp;
    g.hitEnemy(e, 1000, { noCrit: true });
    return hp - e.hp;
  } finally {
    Math.random = roll;
  }
}

test("Berserker's Torc: a floor at full health, its old cap at none", () => gameCase((g, p) => {
  assert.equal(PASSIVES.torc.stat.torc, 0.1, 'its rank still +10% at most');
  const e = foe(g, 200, 0);
  const bare = blow(g, e);
  g.addPassive('torc');
  p.hp = p.maxHp;
  assert.equal(blow(g, e), Math.round(bare * (1 + 0.1 * TORC.full)), '+4% at full health');
  p.hp = p.maxHp / 2;
  assert.equal(blow(g, e), Math.round(bare * 1.07), '+7% at half');
  p.hp = 1e-9;
  assert.equal(blow(g, e), Math.round(bare * 1.1), '+10% at none');
}));

test('Thornmail: struck, its spikes hit every foe close by and none farther, then rest', () => gameCase((g, p) => {
  g.addPassive('thornmail');
  assert.equal(p.thorns, 8);
  const near = foe(g, 10, 0), near2 = foe(g, -12, 6), far = foe(g, 60, 0);
  const asleep = foe(g, 0, 12, { sleeping: true });
  const box = g.spawnProp('barrel', p.x + 4, p.y - 8);
  assert.ok(box && box.prop, 'a box beside him');
  box.x = p.x + 4;
  box.y = p.y - 8;
  regrid(g);
  const hp = (e) => e.hp;
  const before = [near, near2, far, asleep].map(hp), boxHp = box.hp;
  p.invuln = 0;
  p.hurt(1);
  assert.ok(near.hp < before[0] && near2.hp < before[1], 'both foes within reach are struck');
  assert.equal(far.hp, before[2], 'not one 60 px off');
  assert.equal(asleep.hp, before[3], 'nor one asleep');
  assert.ok(!box.dead && box.hp === boxHp, 'nor a box');
  assert.ok(g.effects.some((fx) => fx.r1 === THORNMAIL.r), 'a ring of spikes round him');
  // Struck again inside its rest: nothing.
  const after = near.hp;
  p.invuln = 0;
  p.hurt(1);
  assert.equal(near.hp, after, `rests ${THORNMAIL.rest} s`);
  p.update(THORNMAIL.rest + 0.01);
  regrid(g);
  p.invuln = 0;
  p.hurt(1);
  assert.ok(near.hp < after, 'and bites again after it');
}));

test("Thornmail's spikes grow as the night's blows do", () => gameCase((g, p) => {
  g.addPassive('thornmail');
  const e = foe(g, 8, 0);
  regrid(g);
  const bite = () => {
    const roll = Math.random;
    Math.random = () => 0.5;
    try {
      const hp = e.hp;
      g.thornBurst(p.x, p.y, THORNMAIL.r, p.thorns * g.dmgScale);
      return hp - e.hp;
    } finally {
      Math.random = roll;
    }
  };
  const dusk = bite();
  g.time = 600;
  assert.ok(g.dmgScale > 2);
  const late = bite();
  assert.ok(Math.abs(late - dusk * g.dmgScale) <= 1, `${dusk} at dusk, ${late} at 10:00`);
}));

test('without Thornmail a blow on him rolls no more dice with foes about him than without', () => gameCase((g, p) => {
  const count = () => {
    let n = 0;
    const roll = Math.random;
    Math.random = () => (n++, roll());
    try {
      p.invuln = 0;
      p.hurt(1);
    } finally {
      Math.random = roll;
    }
    return n;
  };
  const alone = count();
  foe(g, 10, 0);
  foe(g, -10, 0);
  regrid(g);
  assert.equal(count(), alone);
}));
