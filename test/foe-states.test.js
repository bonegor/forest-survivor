// A foe's attack under way when something takes it out of its own AI, and the edges of its update:
// fear and confusion drop a charger's or a caster's wind-up and a charge under way
// (Enemy.interrupt), a boss in a Dungeon Run floor's rock finishes an attack begun in the open and
// starts none there (bosses.js bossAI), and a foe killed by its own blown collision bites no one.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A standing, unkillable, unarmed hero with no spawner: only what a test puts there.
function gameCase(fn, mode = 's15') {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(23);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode, meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.player.weapons.length = 0;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
const foe = (g, type, dx, dy = 0, o = {}) => g.spawnEnemy(type, g.player.x + dx, g.player.y + dy, { instant: true, hpMul: 100, ...o });
// The cosine between a foe's locked line and the way to the hero.
const lockedAtHero = (e, p) => {
  const dx = p.x - e.x, dy = p.y - e.y, l = Math.hypot(dx, dy) || 1;
  return (e.lockX * dx + e.lockY * dy) / l;
};

test('fear drops a charger’s wind-up and shake; feared it winds up nothing, and after it aims afresh', () => gameCase((g, p) => {
  const wolf = foe(g, 'wolf', 50);
  // Winding up along a line that no longer points at the hero, its cooldown spent (as for any wind-up).
  wolf.cdT = 0;
  wolf.state = 'wind';
  wolf.stateT = 0.3;
  wolf.shake = 1;
  wolf.lockX = 0;
  wolf.lockY = 1;
  assert.ok(wolf.scare(0.5));
  assert.equal(wolf.state, 'move', 'the wind-up is dropped');
  assert.equal(wolf.shake, 0, 'and its shake');
  assert.equal(wolf.stateT, 0);
  let frames = 0;
  while (wolf.fearT > 0 && frames++ < 120) {
    g.update(1 / 60);
    assert.equal(wolf.state, 'move', 'afraid, it winds up nothing and charges nothing');
  }
  // Itself again: its next charge is wound up first, aimed where the hero is now.
  let wound = false;
  for (let i = 0; i < 300 && wolf.state !== 'dash'; i++) {
    g.update(1 / 60);
    if (wolf.state === 'wind' && !wound) {
      wound = true;
      assert.ok(lockedAtHero(wolf, p) > 0.99, 'aimed afresh at the hero');
    }
  }
  assert.equal(wolf.state, 'dash', 'it charges again');
  assert.ok(wound, 'after a wind-up');
}));

test('fear stops a charge under way; a running foe bites as a plain one', () => gameCase((g, p) => {
  const wolf = foe(g, 'wolf', 4);
  wolf.state = 'dash';
  wolf.stateT = 0.3;
  wolf.lockX = -1;
  wolf.lockY = 0;
  assert.ok(wolf.scare(1));
  assert.equal(wolf.state, 'move', 'the charge is dropped');
  // Touching him as it turns to run: the plain bite, not the charge's 1.4 times.
  const hits = [];
  p.hurt = (amount) => (hits.push(amount), 0);
  wolf.update(1 / 60);
  assert.equal(hits.length, 1);
  assert.equal(hits[0], wolf.dmg * g.dmgScale);
}));

test('confusion drops a caster’s wind-up: no stale shot when it clears', () => gameCase((g) => {
  const cultist = foe(g, 'cultist', 80);
  cultist.state = 'wind';
  cultist.stateT = 0.05;
  assert.ok(cultist.confuse(0.3, 0));
  assert.equal(cultist.state, 'move', 'the wind-up is dropped');
  for (let i = 0; i < 0.3 * 60 + 1; i++) g.update(1 / 60);
  assert.ok(cultist.confuseT <= 0);
  // A sixth of a second on: the old wind-up would have loosed its shot, a new one takes 0.55 s.
  for (let i = 0; i < 10; i++) g.update(1 / 60);
  assert.equal(g.eshots.length, 0, 'no shot loosed from the old wind-up');
}));

test('a skittering foe keeps its own re-aim clock; a boss or a champion shrugs fear off, attack and all', () => gameCase((g) => {
  const spider = foe(g, 'spider', 60);
  spider.state = 'move';
  spider.stateT = 0.4;
  assert.ok(spider.scare(1));
  assert.equal(spider.stateT, 0.4, "the skitter's clock runs on");
  const champ = foe(g, 'wolf', 60, 30, { elite: true });
  champ.state = 'wind';
  champ.stateT = 0.3;
  champ.shake = 1;
  assert.equal(champ.scare(1), false);
  assert.equal(champ.confuse(1, 0), false);
  assert.equal(champ.state, 'wind', "a champion's wind-up stands");
  assert.equal(champ.shake, 1);
  const boss = foe(g, 'butcher', -80, 0, { always: true });
  boss.state = 'aim';
  boss.stateT = 0.5;
  assert.equal(boss.scare(1), false);
  assert.equal(boss.confuse(1, 0), false);
  assert.equal(boss.state, 'aim', "a boss's aim stands");
}));

test('a foe killed by its own blown collision bites no one', () => gameCase((g, p) => {
  const blown = foe(g, 'zombie', 2), other = foe(g, 'zombie', 4);
  blown.spd = 0;
  blown.hp = 1;
  blown.blowT = 0.3;
  blown.blowId = 99;
  blown.blowDmg = 50;
  g.grid.rebuild(g.enemies, p.x, p.y);
  let bites = 0;
  p.hurt = () => (bites++, 0);
  blown.update(1 / 60);
  assert.ok(other.hp < other.maxHp, 'the one it flew into was struck');
  assert.ok(blown.dead, 'and so was it, to death');
  assert.equal(bites, 0, 'dead, it bit no one');
}));

test('on a Dungeon Run floor a Butcher whose charge runs into the rock finishes it there; between attacks in it he only walks', () => gameCase((g, p) => {
  const w = g.world, T = 16;
  assert.equal(w.throughWalls, true);
  let at = null;
  for (let ty = 1; ty < w.H - 1 && !at; ty++) {
    for (let tx = 1; tx < w.W - 1 && !at; tx++) if (w.solid(tx * T + T / 2, ty * T + T / 2)) at = { x: tx * T + T / 2, y: ty * T + T / 2 };
  }
  assert.ok(at, 'a wall tile');
  const e = g.spawnEnemy('butcher', at.x, at.y, { instant: true, always: true, hpMul: 100 });
  e.x = at.x;
  e.y = at.y;
  p.x = at.x + 100;
  p.y = at.y;
  assert.ok(w.solid(e.x, e.y), 'he stands in the rock');
  // Mid-charge, along a line away from the hero.
  e.state = 'dash';
  e.stateT = 0.5;
  e.lockX = 0;
  e.lockY = 1;
  const r = e.ai(e, 0.1);
  assert.ok(Math.abs(e.stateT - 0.4) < 1e-9, 'the charge runs on');
  assert.deepEqual([r[0], r[1]], [0, 1], 'along its line, not at the hero');
  assert.ok(r[2] > 1, 'at the charge’s pace');
  e.stateT = 0.05;
  e.ai(e, 0.1);
  assert.equal(e.state, 'recover', 'it ends in the rock as anywhere');
  e.stateT = 0.05;
  e.ai(e, 0.1);
  assert.equal(e.state, 'move');
  // Between attacks, in the rock, with the hero in charge range and every cooldown spent.
  e.cdT = e.cd2 = -1;
  const effects = g.effects.length;
  const m = e.ai(e, 0.1);
  assert.equal(e.state, 'move', 'no charge aimed from the rock');
  assert.equal(m[2], 1, 'he walks at his own pace');
  assert.ok(m[0] > 0.9, 'at the hero');
  assert.equal(g.effects.length, effects, 'no warning laid');
}, 'dungeon'));
