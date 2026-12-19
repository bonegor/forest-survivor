import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { SPR, heroSprite, heroPose, idleFrame, walkFrame } from '../public/js/engine/sprites.js';
import { input } from '../public/js/engine/input.js';
import { V2_HERO_ART } from '../public/js/art/heroes-v2/index.js';
import { heroAttackPose, strikeClip } from '../public/js/game/hero-animation.js';
import { placeHero, drawWildSpores } from '../public/js/game/hero-stage.js';
import { Pickup } from '../public/js/game/pickups.js';
import { POWER_UPS } from '../public/js/game/tuning.js';
import { Game } from '../public/js/game/game.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

function run(hero) {
  const g = new Game({
    hero,
    mode: 's15',
    diff: 'medium',
    meta: metaBonuses(defaultProfile()),
    settings: { numbers: false },
    crypts: false,
  });
  g.spawner.update = () => {};
  g.enemies.length = 0;
  return g;
}

function eat(g) {
  const p = g.player;
  const item = new Pickup(g, 'wildcap', p.x, p.y, 1, { pop: false });
  item.collect();
  assert.ok(item.dead);
}

const camera = { x: 0, y: 0, S: 2 };
test('eating a Wild Mushroom changes only the runner, for every hero and every kind of action', () => {
  for (const id of HERO_ORDER) {
    const g = run(id),
      p = g.player,
      { hero } = p;
    const source = SPR[id],
      portrait = SPR[hero.pose];
    const other = { hero, buff: () => false };
    const position = [p.x, p.y, p.r, p.hp, p.maxHp, p.face];
    const w = g.mainWeapon();
    assert.equal(heroSprite(p), source);
    assert.equal(heroPose(p), portrait);
    eat(g);
    const wild = heroSprite(p);
    assert.equal(heroSprite(other), source, id + ' leaves the camp alone');
    assert.equal(heroPose(other), portrait);
    assert.notEqual(wild, source);
    assert.equal(heroSprite(p), wild);
    assert.notEqual(heroPose(p), portrait);
    assert.ok(heroPose(p).frames[0].buf.d.some((c) => c));
    assert.deepEqual(idleFrame(wild, 0).buf.d, V2_HERO_ART[id].drawFrame(wild.idle[0]).d);
    assert.deepEqual(strikeClip(wild), strikeClip(source));
    assert.deepEqual([p.x, p.y, p.r, p.hp, p.maxHp, p.face], position);
    assert.equal(p.hero, hero);
    assert.equal(g.mainWeapon(), w);
    assert.equal(SPR[id], source);
    assert.equal(SPR[hero.pose], portrait);
    for (const face of [-1, 1]) {
      Object.assign(p, { face, moving: false, walking: false, idleAnim: 0 });
      placeHero(g, camera);
      assert.equal(p._rect[4], idleFrame(wild, 0));
      assert.equal(p._rect[5], face === -1);
      const step = 5;
      Object.assign(p, { moving: true, walking: true, anim: (step + 0.5) / (1.4 * wild.motionRate) });
      placeHero(g, camera);
      assert.equal(p._rect[4], walkFrame(wild, step));
      g.inCrypt = {};
      p.strikeAng = face === 1 ? 0 : Math.PI;
      p.strikeAt = g.clock - strikeClip(wild).delay;
      placeHero(g, camera);
      assert.equal(p._rect[4], heroAttackPose(g, wild, step).frame);
      assert.equal(p._rect[5], face === -1);
      g.inCrypt = null;
    }
    p.buffs.delete('wildcap');
    assert.equal(heroSprite(p), source);
    assert.equal(heroPose(p), portrait);
    placeHero(g, camera);
    assert.ok(source.frames.includes(p._rect[4]), id + ' can return in the middle of a stride');
  }
});

test('one twenty-second gameplay timer controls the look, speed and damage and refreshes without stacking', (t) => {
  const random = Math.random,
    previous = input.bot;
  t.after(() => {
    Math.random = random;
    input.bot = previous;
  });
  input.bot = { x: 0, y: 0 };
  const g = run('knight'),
    p = g.player,
    base = heroSprite(p),
    speed = p.moveSpeed;
  const foe = g.spawnEnemy('skeleton', p.x + 85, p.y, { instant: true, always: true, hpMul: 1000 });
  function hit() {
    Math.random = () => 0.5;
    try {
      return g.hitEnemy(foe, 10, { noCrit: true });
    } finally {
      Math.random = random;
    }
  }
  const ordinary = hit();
  assert.ok(ordinary > 0);
  assert.equal(POWER_UPS.wildcap[3], 20);
  assert.match(POWER_UPS.wildcap[1], /20s/);
  eat(g);
  assert.deepEqual(p.buffs.get('wildcap'), { t: 20, max: 20 });
  const alternate = heroSprite(p);
  assert.notEqual(alternate, base);
  assert.equal(p.moveSpeed, speed * 1.3);
  assert.equal(hit(), ordinary * 2);
  for (const state of ['paused', 'chest', 'levelup']) {
    g.state = state;
    for (let i = 0; i < 30; i++) g.update(1 / 30);
    assert.equal(p.buffs.get('wildcap').t, 20);
    assert.equal(heroSprite(p), alternate);
  }
  g.state = 'play';
  const tick = () => p.update(1 / 32);
  for (let i = 0; i < 11 * 32; i++) tick();
  assert.equal(p.buffs.get('wildcap').t, 9, 'still active past the previous duration');
  assert.equal(heroSprite(p), alternate);
  eat(g);
  assert.deepEqual(p.buffs.get('wildcap'), { t: 20, max: 20 });
  assert.equal(heroSprite(p), alternate);
  assert.equal(hit(), ordinary * 2);
  assert.equal(p.moveSpeed, speed * 1.3);
  for (let i = 0; i < 20 * 32 - 1; i++) tick();
  assert.equal(heroSprite(p), alternate);
  tick();
  assert.ok(!p.buffs.has('wildcap'));
  assert.equal(heroSprite(p), base);
  assert.equal(p.moveSpeed, speed);
  assert.equal(hit(), ordinary);
});

test('a fall uses the costume at defeat and a fresh run starts in its regular clothes', () => {
  for (const id of ['knight', 'mage', 'rogue', 'eanasir']) {
    const g = run(id),
      p = g.player;
    p.addBuff('ward', 5);
    assert.equal(heroSprite(p), SPR[id]);
    p.buffs.delete('ward');
    eat(g);
    p.face = -1;
    g.placePlayer(g.cam);
    const alternate = heroSprite(p);
    p.hurt(99999, null, 'Ghoul');
    assert.equal(g.state, 'dying');
    const ctx = document.createElement('canvas').getContext('2d');
    let image;
    ctx.drawImage = (canvas) => {
      image = canvas;
    };
    g.deathT = 0.6;
    g.drawFallen(ctx, g.cam);
    assert.equal(image, alternate.fall.frames[alternate.fall.frameAt(0.6)].get(true), id);
    assert.equal(heroSprite(run(id).player), SPR[id]);
  }
});

test('mushroom spores frame the hero on pickup and expiry, with a gentler reduced-flash effect', () => {
  const g = run('archer'),
    p = g.player;
  eat(g);
  placeHero(g, camera);
  const mid = p._rect[0] + p._rect[2] / 2;
  const draw = (t, soft) => {
    const dots = [];
    const ctx = {
      globalAlpha: 0.8,
      fillStyle: '#321123',
      fillRect(x, y, w, h) {
        assert.ok([x, y, w, h].every(Number.isInteger));
        assert.ok(Math.abs(x + w / 2 - mid) > 10 * camera.S, 'keep face clear');
        dots.push({ x, y, alpha: this.globalAlpha });
      },
    };
    drawWildSpores(ctx, p, { t, max: 20 }, soft);
    assert.equal(ctx.globalAlpha, 0.8);
    assert.equal(ctx.fillStyle, '#321123');
    return dots;
  };
  assert.equal(draw(10, false).length, 0);
  for (const t of [19.7, 0.4]) {
    const normal = draw(t, false),
      soft = draw(t, true);
    assert.ok(soft.length > 0 && soft.length < normal.length);
    assert.ok(Math.max(...soft.map((p) => p.alpha)) < Math.max(...normal.map((p) => p.alpha)));
    assert.ok(normal.some((q) => q.x < mid) && normal.some((q) => q.x > mid));
    assert.deepEqual(normal, draw(t, false), 'stationary on pause');
  }
});
