// Climbing out of a cleared crypt is told in gold with what the dive brought: its lords slain, the
// gear and chests they left and the time spent below (Game.leaveCrypt); one left with its lords
// still below is only sealed, as ever.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function gameCase(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(4242);
  try {
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
    g.player.devGod = true;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
const step = (g, n) => { for (let i = 0; i < n; i++) g.update(1 / 60); };
const ctx = document.createElement('canvas').getContext('2d');
// As test/crypts.test.js goes down the first crypt.
function enterFirstCrypt(g, p) {
  step(g, 2);
  p.x = 2774; p.y = -200;
  g.world.syncShrines();
  const door = g.crypts.find((d) => d.key === '2,0');
  for (const e of g.enemies) e.dead = true;
  g.draw(ctx);
  p.x = door.x; p.y = door.y + 10;
  input.bot = { x: 0, y: -1 };
  for (let i = 0; i < 120 && !g.inCrypt; i++) step(g, 1);
  input.bot = { x: 0, y: 0 };
  step(g, 60);
}
// Up the stairs and out, the crossing played through.
function climbOut(g) {
  g.leaveCrypt();
  for (let i = 0; i < 300 && (g.inCrypt || g.state === 'travel'); i++) step(g, 1);
}

test('out of a cleared crypt: a gold line counts its lords, their gear and chests, and the time below', () => gameCase((g, p) => {
  enterFirstCrypt(g, p);
  const c = g.inCrypt, name = c.name;
  assert.ok(c, 'down the crypt');
  const lords = g.enemies.filter((e) => e.lord && !e.dead);
  for (const e of lords) g.hitEnemy(e, 1e9, {});
  step(g, 3);
  assert.equal(c.lords, lords.length, 'each lord counted');
  climbOut(g);
  assert.ok(!g.inCrypt);
  const b = g.banners.find((x) => x.title === `${name} cleared!`);
  assert.ok(b, 'told in gold by its name');
  assert.equal(b.color, '#fee761');
  const t = b.t;
  g.state = 'levelup'; // a screen the swept loot opened
  g.fadeReal(1);
  assert.equal(b.t, t, 'held under any screen the loot opens');
  g.state = g.playState;
  assert.match(b.sub, new RegExp(`^${lords.length} lords slain · `));
  assert.match(b.sub, / below$/);
  if (c.gear) assert.ok(b.sub.includes(`${c.gear} gear`));
  assert.ok(!g.banners.some((x) => x.title === 'The crypt is sealed'), 'not the words of a crypt left');
}));

test('out of a crypt with its lords still below: only sealed, as ever', () => gameCase((g, p) => {
  enterFirstCrypt(g, p);
  climbOut(g);
  assert.ok(g.banners.some((b) => b.title === 'The crypt is sealed' && b.sub === 'Its lords sleep on below'));
  assert.ok(!g.banners.some((b) => / cleared!$/.test(b.title)));
}));

test('a visit built by hand, with no name or time kept, still gets its line', () => gameCase((g) => {
  const c = { key: '9,9', lords: 1 }; // as lordDefeated counts: a plain tally on the visit
  g.inCrypt = c;
  g.cleared.add('9,9');
  g.forestState = { world: g.world, enemies: g.enemies, pickups: g.pickups, decals: g.decals, shrines: g.shrines, crypts: g.crypts, boss: null, objective: '', door: { x: 0, y: 0 }, warnings: [] };
  g.leaveCrypt();
  g.travelGo();
  const b = g.banners.find((x) => x.title === 'The crypt cleared!');
  assert.ok(b && b.sub === '1 lord slain');
}));
