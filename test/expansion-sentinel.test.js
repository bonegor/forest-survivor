import assert from 'node:assert/strict';
import test from 'node:test';
import '../tools/headless.mjs';
import { HEROES, weaponsFor } from '../public/js/data/heroes.js';
import { placeHero } from '../public/js/game/hero-stage.js';
import { SPR } from '../public/js/engine/sprites.js';
import { Game, strikeClip } from '../public/js/game/game.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

test('the Watchblade carries a cut through fallen foes and the earned bash reaches the next rank', () => {
  const g = new Game({ hero: 'sentinel', mode: 's15', meta: metaBonuses(defaultProfile()), crypts: false });
  const p = g.player, blade = g.mainWeapon();
  p.face = 1;
  g.world.lineOfSight = () => true;
  const foe = (x, y, tough) => g.spawnEnemy('zombie', p.x + x, p.y + y, { instant: true, always: true, hpMul: tough ? 1000 : 0.1 });
  const firstRank = [foe(14, -3), foe(20, 1), foe(25, 4), foe(30, 0)];
  const shield = foe(35, 0, true), second = foe(62, 0, true), rear = foe(-16, 0, true);
  const cut = () => { g.grid.rebuild(g.enemies, p.x, p.y); blade.cd = 0; blade.update(0); };
  cut();
  assert.ok(firstRank.every(e => e.dead), 'kills do not fill the target cap');
  assert.equal(blade.watchbladeCuts, 1, 'one cut connects, regardless of how many it hits');
  cut();
  assert.equal(second.hp, second.maxHp, 'the second rank is outside the sword reach');
  cut();
  assert.ok(second.hp < second.maxHp);
  assert.equal(second.stunT, blade.s.dur);
  assert.equal(blade.watchbladeCuts, 0);
  assert.equal(rear.hp, rear.maxHp, 'the bash only opens the lane she faced');
  assert.ok(shield.hp < shield.maxHp);
});

test('a ready Watchblade held over an empty lane fires on the first step facing the foe', () => {
  const g = new Game({ hero: 'sentinel', mode: 's15', meta: metaBonuses(defaultProfile()), crypts: false });
  const p = g.player, blade = g.mainWeapon();
  g.world.lineOfSight = () => true;
  const foe = g.spawnEnemy('zombie', p.x - 19, p.y, { instant: true, always: true, hpMul: 1000 });
  g.grid.rebuild(g.enemies, p.x, p.y);
  p.face = 1;
  blade.update(blade.cd);
  assert.equal(foe.hp, foe.maxHp);
  assert.equal(blade.attackCharge, 1);
  p.face = -1;
  blade.update(1 / 144);
  const hp = foe.hp;
  assert.ok(hp < foe.maxHp);
  assert.equal(blade.watchbladeCuts, 1);
  assert.equal(blade.attackCharge, 0);
  blade.update(blade.s.cd / 2);
  assert.equal(foe.hp, hp);
  assert.equal(blade.attackCharge, .5);
});

test('the Sentinel earns shield bashes from connected Watchblade cuts and keeps manual crypt timing', () => {
  const g = new Game({ hero: 'sentinel', mode: 's15', meta: metaBonuses(defaultProfile()), crypts: false });
  const p = g.player, blade = g.mainWeapon();
  assert.equal(blade.id, 'sentinel_watchblade');
  assert.ok(!weaponsFor(HEROES.knight).includes(blade.id));
  assert.equal(p.armor, 2);
  p.face = 1;
  let clear = false;
  g.world.lineOfSight = () => clear;
  const spawn = x => g.spawnEnemy('zombie', p.x + x, p.y, { instant: true, always: true, hpMul: 1000 });
  const front = spawn(20), side = spawn(-27);
  g.grid.rebuild(g.enemies, p.x, p.y);
  const cut = () => { blade.cd = 0; blade.update(0); };
  cut();
  assert.equal(front.hp, front.maxHp);
  clear = true;
  cut();
  assert.ok(front.hp < front.maxHp);
  assert.equal(front.stunT, 0);
  cut();
  assert.equal(front.stunT, 0, 'the strike through the wall earned no charge');
  cut();
  assert.equal(front.stunT, blade.s.dur);
  assert.equal(side.hp, side.maxHp);

  for (let i = 1; i < 8; i++) blade.levelUp();
  g.addPassive('armor');
  assert.ok(g.evolvable().includes(blade));
  blade.evolve();
  assert.equal(g.mainWeapon().id, 'sentinel_last_bastion');
  front.stunT = 0;
  cut();
  assert.equal(front.stunT, 0);
  g.inCrypt = {};
  const hp = front.hp;
  blade.cd = 0;
  assert.ok(g.strike());
  assert.equal(p.shieldBash, true, 'the charged attack keeps its bash drawing until recovery');
  const delay = strikeClip(SPR.sentinel).delay;
  assert.ok(delay > 0);
  blade.update(0, true);
  assert.equal(front.hp, hp);
  g.cryptTime += delay;
  blade.update(delay, true);
  assert.ok(front.hp < hp);
  assert.equal(front.stunT, blade.s.dur, 'the evolved shield is ready after one connected cut');
});

test('the charged shield light follows the drawn hand over the figure and clears on a bash', () => {
  const g = new Game({ hero: 'sentinel', mode: 's15', meta: metaBonuses(defaultProfile()), crypts: false });
  const p = g.player, blade = g.mainWeapon(), spr = SPR.sentinel;
  const cam = { x: p.x - 100, y: p.y - 100, S: 2.67 };
  const ctx = document.createElement('canvas').getContext('2d');
  const paint = [];
  ctx.drawImage = () => paint.push('body');
  ctx.fillRect = (...box) => paint.push(box);
  // Every moving strike (including a manual one) has a pin in the shield.
  for (const { buf } of spr.frames) {
    const [x, y] = buf.bashLight;
    assert.ok(buf.d[y * buf.w + x], 'the light sits on a visible pixel of the rim');
  }
  for (const face of [-1, 1]) for (let step = 0; step < 16; step++) {
    p.face = face;
    p.walking = true;
    p.anim = (step + .1) / (1.4 * spr.motionRate);
    p.sink = step % 3;
    placeHero(g, cam);
    const [x, y, w, h, frame] = p._rect;
    const [sx, sy] = frame.buf.bashLight;
    const center = [x + w * (face < 0 ? 1 - (sx + .5) / frame.w : (sx + .5) / frame.w),
      y + h * (sy + .5) / frame.h];
    blade.watchbladeCuts = 2;
    paint.length = 0;
    g.drawHero(ctx, cam);
    const [u, v, width, height] = paint.at(-1);
    assert.ok(paint.includes('body'));
    assert.ok(Math.abs(u + width / 2 - center[0]) <= 1);
    assert.ok(Math.abs(v + height / 2 - center[1]) <= 1);
    blade.watchbladeCuts = 0;
    paint.length = 0;
    g.drawHero(ctx, cam);
    assert.equal(paint.at(-1), 'body');
  }
});

test('the first Watchblade swing can hit both edges of its painted arc without hitting behind', () => {
  for (const face of [-1, 1]) {
    const g = new Game({ hero: 'sentinel', mode: 's15', meta: metaBonuses(defaultProfile()), crypts: false });
    const p = g.player, blade = g.mainWeapon();
    p.face = face;
    g.world.lineOfSight = () => true;
    const target = (x, y) => {
      const e = g.spawnEnemy('zombie', p.x + face * x, p.y - 7 + y, { instant: true, always: true, hpMul: 1000 });
      // Isolate coverage at the tip from the width of a particular monster.
      e.body = () => [e.x - 1, e.y - 1, e.x + 1, e.y + 1];
      e.hr = 1;
      return e;
    };
    const [above, below, rear, beyond] = [target(34, -15), target(34, 15), target(-10, 0), target(28, -24)];
    g.grid.rebuild(g.enemies, p.x, p.y);
    blade.cd = 0;
    blade.update(0);
    assert.ok(above.hp < above.maxHp && below.hp < below.maxHp);
    assert.equal(rear.hp, rear.maxHp);
    assert.equal(beyond.hp, beyond.maxHp);
    assert.equal(blade.watchbladeCuts, 1);
  }
});
