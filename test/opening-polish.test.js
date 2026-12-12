import test from 'node:test';
import assert from 'node:assert/strict';
import { seededGame } from './helpers/game.js';
import { Enemy } from '../public/js/game/enemies.js';
import { Gas } from '../public/js/game/pressure.js';
import { projectShadow, drawSunlight } from '../public/js/game/sunlight.js';
import { drawPotions, drawPotionButton } from '../public/js/game/loot/potion-hud.js';
import { textCanvas } from '../public/js/engine/font.js';
import { input } from '../public/js/engine/input.js';
import { SceneDraw } from '../public/js/game/scene-draw.js';

const opening = (fn, o) => seededGame(fn, { seed: 319, map: 'desert', diff: 'easy', ...o });
const step = 1 / 60;

function contact(g, p, opts) {
  const enemy = new Enemy().init(g, 'skeleton', p.x + 1, p.y, { instant: true, ...opts });
  enemy.ai = () => [0, 0, 0];
  return enemy;
}

test('a landed bite rests that foe alone, and a reused foe can bite again', () => opening((g, p) => {
  const a = contact(g, p, { elite: true }), b = contact(g, p);
  g.time = 10;
  a.update(step);
  assert.equal(a.biteAt, 11);
  const hp = p.hp;
  b.update(step);
  assert.equal(b.biteAt, 0, 'a hit refused by grace is still ready');
  g.time += 0.4;
  p.invuln = 0;
  a.update(step);
  assert.equal(p.hp, hp);
  b.update(step);
  assert.ok(p.hp < hp, 'the second can still deal damage');
  g.time = 11;
  p.invuln = 0;
  a.update(step);
  assert.equal(a.biteAt, 12);
  a.init(g, 'skeleton', p.x, p.y);
  assert.equal(a.biteAt, 0);
}));

test('bosses, lords and higher difficulties retain contact timing', () => {
  for (const diff of ['easy', 'medium', 'hard']) opening((g, p) => {
    const e = contact(g, p);
    if (diff === 'easy') e.boss = true;
    e.update(step);
    assert.ok(p.hp < p.maxHp);
    assert.equal(e.biteAt, 0);
    if (diff === 'easy') {
      e.boss = false;
      e.lord = true;
      p.invuln = 0;
      e.update(step);
      assert.equal(e.biteAt, 0);
    }
  }, { diff });
});

test('level healing counts every crossed milestone once, respects healing modifiers and ends at 25', () => opening((g, p) => {
  p.hp = 5;
  p.healMul = 0.5;
  while (p.level < 30) p.addXp(p.xpNext / p.gemXp(1) + 0.001);
  assert.deepEqual([...g.world.seals.heals.keys()], [5, 10, 15, 20, 25]);
  assert.equal(p.hp, 5 + p.maxHp * 0.5);
  p.level = 25;
  assert.equal(g.world.seals.rally(p), 0);
}));

test('level healing stays on the Sunscorch surface in ordinary Normal Survival', () => {
  for (const o of [{ map: 'forest' }, { diff: 'medium' }, { daily: '2026-12-12' }, { mode: 'ranked' }, {}]) {
    opening((g, p) => {
      if (!Object.keys(o).length) {
        g.travel = go => go();
        g.enterCrypt({ key: '1,0', depth: 1, x: p.x, y: p.y });
        assert.ok(g.inCrypt);
      }
      p.hp = 10;
      p.level = 5;
      g.queueLevelUp();
      assert.equal(p.hp, 10);
    }, o);
  }
});

test('guard feedback starts on a protected blow, never on a refused one', () => opening((g, p) => {
  p.addBuff('protection', 20);
  g.time = 5;
  const e = contact(g, p);
  e.update(step);
  assert.equal(p.guardSide, 1);
  assert.equal(p.guardAt, 5);
  g.time += step;
  contact(g, p).update(step);
  assert.equal(p.guardAt, 5);
}));

test('soft flashes keeps a long recovery and Shadow Dance at steady opacity', () => opening((g, p) => {
  g.settings.softFlash = true;
  p.invuln = 2;
  for (const ult of [null, { type: 'shadowdance' }]) {
    const opacity = new Set();
    p.ult = ult;
    for (let i = 0; i < 30; i++) {
      p.invuln -= step;
      g.time += step;
      g.placePlayer(g.cam);
      opacity.add(p._rect[7]);
    }
    assert.deepEqual([...opacity], [ult ? 0.45 : 0.75]);
  }
}));

test('gas has a distinct warning sign and an expanding ring before it can hurt', () => opening((g, p) => {
  const gas = new Gas(g, p.x, p.y);
  const drawn = t => {
    const a = [];
    gas.t = t;
    gas.drawThreat({ drawImage: img => a.push(img) }, g.cam);
    return a;
  };
  const early = drawn(0.1), late = drawn(0.5), poison = drawn(gas.o.dur);
  assert.ok(early[2].width < late[2].width);
  assert.equal(early.at(-1), late.at(-1));
  assert.notEqual(early.at(-1), poison.at(-1));
  assert.equal(early.length, poison.length + 1);
}));

test('the heal prompt changes device and hides during cooldown or a Blood Pact', () => opening((g, p) => {
  const device = input.device;
  try {
    p.hp = 10;
    Object.assign(g.loot, { seen: true, potions: 2 });
    const drawn = [], ctx = { drawImage: img => drawn.push(img), fillRect() {} };
    input.device = 'kb';
    const key = textCanvas('C HEAL', '#9ee562');
    const prompt = () => {
      drawn.length = 0;
      drawPotions(ctx, g.hud, 480, 270, g.clock);
      return drawn.includes(key);
    };
    assert.ok(prompt());
    input.device = 'touch';
    assert.ok(!prompt());
    drawPotionButton(ctx, g, 480, 270);
    assert.equal(ctx.globalAlpha, 1);
    input.device = 'kb';
    p.potionMul = 0;
    assert.ok(!prompt());
    p.potionMul = 1;
    g.loot.drinkAt = g.clock;
    assert.ok(!prompt());
  } finally { input.device = device; }
}));

test('a cast starts on ink, ignores transparent padding and projects southeast', () => {
  const d = new Uint32Array(2 * 10);
  d[0] = d[14] = 0xff000000;
  const cast = projectShadow({ w: 2, h: 10, d });
  assert.equal(cast.lift, 2);
  assert.ok(cast.d[0] && cast.d[2 * cast.w + 4]);
  assert.equal(cast.d[1], 0);
});

test('slow dense fights preserve the field of view, HUD scale and crisp edges, even at odd screen sizes', () => {
  const cam = { x: 10, y: 30, S: 3, W: 641, H: 361, pxW: 1921, pxH: 1081 };
  const before = { ...cam };
  const g = {
    cam, syncCam() {}, enemies: { length: 720 }, crowdedFrames: 6,
    drawField() {
      assert.deepEqual(cam, { ...before, S: 1, pxW: 641, pxH: 361 });
      cam.x += 3;
    },
  };
  const calls = [], ctx = { drawImage: (img, ...args) => calls.push(args) };
  SceneDraw.draw.call(g, ctx);
  assert.deepEqual(cam, before);
  assert.equal(ctx.imageSmoothingEnabled, false);
  assert.deepEqual(calls, [[0, 0, 1923, 1083]]);
  g.drawField = () => { throw new Error('test interrupted draw'); };
  assert.throws(() => SceneDraw.draw.call(g, ctx), /interrupted draw/);
  assert.deepEqual(cam, before);
  g.enemies.length = 395;
  g.drawField = dest => assert.equal(dest, ctx);
  SceneDraw.draw.call(g, ctx);
  assert.equal(g.crowdedFrames, 0);
});

test('a flight glides across the road without dice and disappears in bad weather or with weather off', () => opening(g => {
  const calls = [], ctx = { drawImage: (...a) => calls.push(a) };
  const world = { g, start: { x: 200, y: 120 }, forEachVisible() {} };
  const cam = { x: 0, y: 0, W: 480, H: 270, S: 2 };
  g.time = 3;
  g.weather = { shown: true, now: { haze: 0 } };
  Math.random = () => assert.fail('visuals changed combat rolls');
  drawSunlight(ctx, cam, world, 96);
  assert.equal(calls.length, 2);
  g.weather.now.haze = 1;
  drawSunlight(ctx, cam, world, 96);
  g.weather.now.haze = 0;
  g.settings.weather = false;
  drawSunlight(ctx, cam, world, 96);
  assert.equal(calls.length, 2);
  assert.equal(ctx.globalAlpha, 1);
}));
