// Each champion's affix shows on the champion itself (the review of 22 November 2026; no words,
// no new HUD): a Swift one leaves afterimages, a Brutal one's aura beats harder and its blows shake
// as a heavy one's, blows ring off a Stoneskin, and a Vampiric one draws a ring in as it feeds. None
// of it rolls a die or changes a number.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { Ring } from '../public/js/game/effects.js';
import { CHAMPION_MODS } from '../public/js/data/enemies.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const MOD = Object.fromEntries(CHAMPION_MODS.map((m) => [m.id, m]));

function game(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(23);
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

const champion = (g, mod, dx = 30) => g.spawnEnemy('skeleton', g.player.x + dx, g.player.y, { instant: true, elite: true, hpMul: 1000, mod: mod && MOD[mod] });
const rings = (g) => g.effects.filter((e) => e instanceof Ring).length;
function counted(fn) {
  const r = Math.random;
  let n = 0;
  Math.random = () => (n++, r());
  try {
    fn();
  } finally {
    Math.random = r;
  }
  return n;
}

test('blows ring off a Stoneskin champion, a few times a second at most', () =>
  game((g) => {
    const e = champion(g, 'stone');
    const n0 = rings(g);
    g.hitEnemy(e, 5);
    g.hitEnemy(e, 5);
    assert.equal(rings(g), n0 + 1, 'one ring for two blows at once');
    e.life += 0.3;
    g.hitEnemy(e, 5);
    assert.equal(rings(g), n0 + 2, 'another once it has rested');
  }));

test('the tells roll no dice: a Stoneskin\'s blow and a Vampiric\'s bite as many as a plain champion\'s', () =>
  game((g, p) => {
    const stone = champion(g, 'stone'), plain = champion(g, null, -30);
    assert.equal(counted(() => g.hitEnemy(stone, 5)), counted(() => g.hitEnemy(plain, 5)));
    const vamp = champion(g, 'vampiric', 20), other = champion(g, null, -20);
    const bite = (src) => counted(() => {
      p.invuln = 0;
      p.hp = p.maxHp;
      p.hurt(1, src);
    });
    assert.equal(bite(vamp), bite(other));
  }));

test('a Vampiric champion feeding draws a ring in and stamps its tell', () =>
  game((g, p) => {
    const e = champion(g, 'vampiric');
    const n0 = rings(g);
    p.invuln = 0;
    p.hurt(1, e);
    assert.equal(rings(g), n0 + 1);
    assert.equal(e.tellAt, e.life);
    const ring = g.effects.filter((x) => x instanceof Ring).at(-1);
    assert.ok(ring.r0 > ring.r1, 'closing in');
  }));

test('a Brutal champion\'s bite shakes as a heavy one', () =>
  game((g, p) => {
    const brutal = champion(g, 'brutal'), plain = champion(g, null, -30);
    g.trauma = 0;
    p.invuln = 0;
    p.hurt(1, plain);
    const small = g.trauma;
    g.trauma = 0;
    p.invuln = 0;
    p.hurt(1, brutal);
    assert.ok(Math.abs(small - 0.35) < 1e-9 && Math.abs(g.trauma - 0.5) < 1e-9, `${small} then ${g.trauma}`);
  }));

test('a Swift champion\'s afterimages are drawn under it and leave its picture and place as a twin\'s', () =>
  game((g) => {
    const swift = champion(g, 'swift'), twin = champion(g, null, 60);
    const draws = (e) => {
      let n = 0;
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.drawImage = () => n++;
      e.draw(ctx, g.cam);
      return n;
    };
    draws(swift);
    draws(twin);
    swift.x += 20;
    twin.x += 20;
    swift.life += 0.05;
    twin.life += 0.05;
    assert.equal(draws(swift), draws(twin) + 2, 'two afterimages');
    assert.deepEqual([...swift._rect.slice(1, 4)], [...twin._rect.slice(1, 4)], 'drawn at its own place, as its twin');
  }));
