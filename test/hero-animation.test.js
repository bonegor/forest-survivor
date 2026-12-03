import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { SPR, idleFrame, walkFrame } from '../public/js/engine/sprites.js';
import { HEROES } from '../public/js/data/heroes.js';
import { input } from '../public/js/engine/input.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { heroAttackPose, strikeClip } from '../public/js/game/hero-animation.js';
import { BASE_SPEED } from '../public/js/game/player.js';

function run(id, fn) {
  const before = input.bot;
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: id, mode: 's15', meta: metaBonuses(defaultProfile()), settings: {}, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.player, g.mainWeapon(), SPR[id]);
  } finally { input.bot = before; }
}

test('gait follows ground covered at gentle, normal and boosted speeds, in every direction', () => {
  for (const speed of [.15, .5, 1, 2.5]) for (const [x, y] of [[1, 0], [-1, 0], [Math.SQRT1_2, -Math.SQRT1_2]]) {
    run('knight', (g, p, w, spr) => {
      g.world.collide = () => {};
      p.speedMul *= Math.max(1, speed);
      input.bot = { x: x * Math.min(1, speed), y: y * Math.min(1, speed) };
      const startX = p.x, startY = p.y;
      for (let i = 0; i < 120; i++) p.update(1 / 60);
      const traveled = Math.hypot(p.x - startX, p.y - startY);
      assert.ok(Math.abs(p.anim - 7 * traveled / BASE_SPEED) < 1e-9,
        `${speed}: each footfall covers the same distance without a speed floor or ceiling`);
      assert.equal(p.walking, true);
      assert.equal(p.idleAnim, 0, 'walking cannot advance the idle phase');
      g.placePlayer(g.cam);
      assert.ok(spr.walk.includes(spr.frames.indexOf(p._rect[4])));
    });
  }
});

test('a wall stops the visual gait and field weapon receipts cannot interrupt idle', () => run('knight', (g, p, w, spr) => {
  const startX = p.x, startY = p.y;
  const stepClock = p.stepT;
  g.world.collide = actor => { actor.x = startX; actor.y = startY; };
  input.bot = { x: -1, y: 0 };
  const resting = new Set();
  for (let i = 0; i < 120; i++) {
    p.update(1 / 60); g.placePlayer(g.cam);
    resting.add(spr.frames.indexOf(p._rect[4]));
  }
  assert.equal(p.moving, true, 'gameplay still knows the player is steering');
  assert.equal(p.face, -1);
  assert.equal(p.walking, false);
  assert.equal(p.anim, 0, 'no distance, no footsteps');
  assert.equal(p.stepT, stepClock, 'a blocked hero cannot emit walking dust or footstep sounds');
  assert.ok(resting.size > 1);
  assert.ok([...resting].every(i => spr.idle.includes(i)), 'the blocked hero breathes at rest');
  p.heroAttack = { at: g.clock, ang: Math.PI, weapon: w };
  g.placePlayer(g.cam);
  assert.equal(p._rect[4], idleFrame(spr, Math.floor(p.idleAnim * spr.idleRate)), 'field attack receipts cannot replace blocked idle');
  assert.equal(p._rect[5], true);
}));

test('stopping steps out the coast, then settles into idle without advancing the next walking phase', () => run('footman', (g, p) => {
  g.world.collide = () => {};
  input.bot = { x: 1, y: 0 };
  for (let i = 0; i < 60; i++) p.update(1 / 60);
  const stepClock = p.stepT, random = Math.random;
  input.bot = { x: 0, y: 0 };
  const released = p.x, gait = p.anim;
  let rolls = 0;
  try {
    Math.random = () => { rolls++; return random(); };
    p.update(1 / 60);
    assert.equal(p.moving, false);
    assert.equal(p.walking, true, 'let go, he steps out his coast instead of gliding in the standing pose');
    assert.ok(Math.abs(p.anim - gait - 7 * (p.x - released) / BASE_SPEED) < 1e-9, 'the coast steps by ground covered');
    for (let i = 0; i < 12 && p.walking; i++) p.update(1 / 60);
  } finally { Math.random = random; }
  assert.equal(p.walking, false, 'he stands within a fifth of a second');
  assert.equal(p.stepT, stepClock, 'the coast throws no dust and plays no step');
  assert.equal(rolls, 0, 'the coast rolls no dice, so seeded runs fall as before');
  const stood = p.x;
  for (let i = 0; i < 60; i++) p.update(1 / 60);
  assert.ok(p.x - stood < 1, 'once he stands, under a pixel of the coast is left');
  assert.equal(p.walking, false);
  const phase = p.anim, idle = p.idleAnim;
  for (let i = 0; i < 120; i++) p.update(1 / 60);
  assert.equal(p.anim, phase, 'rest cannot move the gait to an arbitrary pose');
  assert.ok(p.idleAnim > idle);
  input.bot = { x: 1, y: 0 };
  const x = p.x;
  p.update(1 / 60);
  assert.ok(Math.abs(p.anim - phase - 7 * (p.x - x) / BASE_SPEED) < 1e-9);
}));

test('a crypt strike struck while he steps out a stop plays the standing clip', () => {
  for (const id of Object.keys(HEROES)) run(id, (g, p, w, spr) => {
    const clip = strikeClip(spr);
    if (!clip) return;
    g.inCrypt = {};
    p.face = 1; p.moving = false; p.walking = true;
    p.strikeAng = 0;
    for (let k = clip.from; k < spr.attack.length; k++) {
      p.strikeAt = g.clock - (k - clip.from + .1) / spr.attackFps;
      assert.equal(heroAttackPose(g, spr, 3)?.frame, spr.frames[spr.attack[k]], `${id}/${k}: planted, not striding`);
    }
  });
});

test('ice sliding and airborne leaps do not spin a ground walk', () => {
  for (const travel of ['slide', 'leap']) run('knight', (g, p) => {
    g.world.collide = () => {};
    input.bot = { x: 1, y: 0 };
    const x = p.x;
    if (travel === 'slide') p.slide = { x: 1, y: 0 };
    else p.leapTo(p.x + 80, p.y, () => {}, 1);
    for (let i = 0; i < 20; i++) p.update(1 / 60);
    assert.ok(p.x > x, `${travel}: forced travel really occurs`);
    assert.equal(p.walking, false);
    assert.equal(p.anim, 0);
  });
});

test('crypt attacks open on release, with the Knight and Sentinel raising their swords first', () => {
  for (const [id, hero] of Object.entries(HEROES)) {
    const spr = SPR[hero.sprite], clip = strikeClip(spr);
    assert.equal(clip.hit, spr.attackRelease, `${id}: contact uses the authored release pose`);
    // Maera's selected double-rate cut keeps the same elapsed lead-in as her original sheet.
    const windup = id === 'sentinel' ? 2 : id === 'knight' ? 1 : 0;
    assert.equal(clip.from, clip.hit - windup);
    assert.equal(clip.delay, windup / spr.attackFps);
    if (id === 'sentinel') assert.equal(clip.delay, 1 / 24);
  }
});

for (const id of Object.keys(HEROES)) test(`${id}: an empty clearing plays quiet idle and walk loops`, () => run(id, (g, p, w, spr) => {
  for (const moving of [false, true]) {
    input.bot = { x: moving ? 1 : 0, y: 0 };
    const seen = new Set();
    for (let i = 0; i < 180; i++) {
      g.update(1/60); g.placePlayer(g.cam);
      const index = spr.frames.indexOf(p._rect[4]);
      assert.ok((moving ? spr.walk : spr.idle).includes(index), 'automatic effects cannot replace quiet locomotion with a combat pose');
      seen.add(index);
    }
    assert.ok(seen.size >= 3, `${moving ? 'walk' : 'idle'} really animates`);
  }
}));

test('the hero remains idle while the sword kills the final nearby foe', () => run('knight', (g, p, w, spr) => {
  const e = g.spawnEnemy('skeleton', p.x + 24, p.y, { instant: true, always: true });
  e.hp = 1; g.grid.rebuild(g.enemies, p.x, p.y);
  w.cd = 0; w.update(0); g.placePlayer(g.cam);
  assert.ok(e.dead);
  assert.ok(spr.idle.includes(spr.frames.indexOf(p._rect[4])));
}));

for (const id of Object.keys(HEROES)) test(`${id}: field combat stays idle/walking with a full upgraded loadout`, () => {
  for (const face of [-1, 1]) for (const moving of [false, true]) run(id, (g, p, w, spr) => {
    p.face = face; p.aim = face < 0 ? Math.PI : 0;
    input.bot = { x: moving ? face : 0, y: 0 };
    g.world.collide = () => {};
    for (const weapon of ['axe', 'blades', 'aura', 'lightning', 'glaive']) {
      // Six weapons, including the signature, reproduce the reported late-run case.
      if (p.weapons.length < 6) g.addWeapon(weapon);
    }
    for (const weapon of p.weapons) {
      while (weapon.level < 8) weapon.levelUp();
      weapon.cd = 0;
    }
    p.cooldown = .35;
    const e = g.spawnEnemy('skeleton', p.x + face * 24, p.y, { instant: true, always: true, hpMul: 10000 });
    e.speed = 0;
    let fired = false;
    const seen = new Set();
    for (let i = 0; i < 180; i++) {
      if (i === 90 && w.def.evo) { w.evolve(); w.cd = 0; }
      e.x = p.x + face * 24; e.y = p.y;
      g.update(1 / 60); g.placePlayer(g.cam);
      const step = Math.floor(p.anim * (spr.walk ? 1.4 : 1) * spr.motionRate);
      const expected = p.walking ? walkFrame(spr, step) : idleFrame(spr, Math.floor(p.idleAnim * spr.idleRate));
      assert.equal(heroAttackPose(g, spr, step), null, 'no field attack can select a hero pose');
      assert.equal(p._rect[4], expected, `${id}: all field weapons leave locomotion intact`);
      assert.equal(p._rect[5], face < 0);
      seen.add(spr.frames.indexOf(p._rect[4]));
      fired ||= !!p.heroAttack;
    }
    assert.ok(fired, 'the signature really fired during combat');
    assert.ok(seen.size >= 3, 'idle/walk remains animated through combat');
  });
});

test('every grounded hero keeps its gait through all attack phases', () => {
  for (const id of Object.keys(HEROES)) run(id, (g, p, w, spr) => {
    if (spr.floating) return;
    assert.ok(spr.attackWalk, `${id}: moving attack clip`);
    assert.equal(spr.attackWalk.length, spr.attack.length);
    p.moving = p.walking = true; p.face = 1;
    g.inCrypt = {};
    p.strikeAng = 0;
    const clip = strikeClip(spr);
    for (let k = clip.from; k < spr.attack.length; k++) {
      assert.equal(spr.attackWalk[k].length, spr.walk.length);
      const poses = new Set();
      for (let j = 0; j < spr.walk.length; j++) {
        const frame = spr.frames[spr.attackWalk[k][j]], b = frame.buf;
        assert.ok(b.d.some(c => c >>> 24), `${id}/${k}/${j}: nonempty pose`);
        poses.add([...b.d].join(','));
        p.strikeAt = g.clock - (k - clip.from + .1) / spr.attackFps;
        assert.equal(heroAttackPose(g, spr, j).frame, frame);
      }
      assert.ok(poses.size >= 4, `${id}/${k}: the moving attack keeps distinct gait phases`);
    }
  });
});

test('rear shots and failed casts never invent a forward attack or turn the hero', () => {
  for (const id of ['mage', 'paladin', 'druid', 'witchhunter']) run(id, (g, p, w, spr) => {
    g.inCrypt = {};
    p.moving = p.walking = true; p.face = 1;
    p.strikeAt = g.clock; p.strikeAng = Math.PI;
    assert.equal(heroAttackPose(g, spr, 0), null);
    assert.equal(p.face, 1);
  });
  for (const id of ['paladin', 'druid', 'witchhunter']) run(id, (g, p, w, spr) => {
    w.cd = .1;
    assert.equal(heroAttackPose(g, spr, 0), null, 'no target: no false wind-up');
    g.update(.15);
    assert.equal(p.heroAttack, null, 'a failed attempt is not a release');
  });
  for (const id of Object.keys(HEROES)) run(id, (g, p, w, spr) => {
    p.face = 1; p.heroAttack = { at: g.clock, ang: Math.PI, weapon: w };
    assert.equal(heroAttackPose(g, spr, 0), null, 'a rear release does not fake a forward attack');
    p.heroAttack = { at: g.clock + 1, ang: 0, weapon: w };
    assert.equal(heroAttackPose(g, spr, 0), null, 'a future receipt cannot play early');
    assert.equal(p.face, 1);
  });
});

test('secondary and evolved signature weapons cannot trigger field attack poses', () => run('mage', (g, p, w, spr) => {
  g.spawnEnemy('skeleton', p.x + 100, p.y, { instant: true, always: true, hpMul: 1000 });
  g.grid.rebuild(g.enemies, p.x, p.y);
  g.addWeapon('sword');
  const sword = p.weapons.find(w => w.id === 'sword');
  w.cd = 100; sword.cd = 0; sword.update(.01);
  assert.equal(p.heroAttack, null);
  w.evolve(); w.cd = 0; w.update(.01);
  assert.equal(p.heroAttack.weapon, w);
  assert.equal(heroAttackPose(g, spr, 0), null, 'an evolved signature still leaves idle/walk intact');
}));

for (const id of Object.keys(HEROES)) test(`${id}: crypt strikes animate only after a manual attack, then return to idle`, () => {
  for (const face of [-1, 1]) run(id, (g, p, w) => {
    const spr = SPR[p.hero.sprite], clip = strikeClip(spr);
    g.inCrypt = {};
    p.face = face; p.aim = face < 0 ? Math.PI : 0;
    w.cd = 0;
    assert.equal(heroAttackPose(g, spr, 0), null, 'waiting ready does not predict a strike');
    const resting = new Set();
    for (let i = 0; i < 150; i++) {
      p.update(1 / 60); g.cryptTime += 1 / 60; g.placePlayer(g.cam);
      const frame = spr.frames.indexOf(p._rect[4]);
      assert.ok(spr.idle.includes(frame), 'waiting in a crypt always plays idle');
      resting.add(frame);
    }
    assert.ok(resting.size >= 3, 'crypt idle visibly advances before any manual strike');
    assert.equal(g.strike(), true);
    if (clip) {
      for (let k = clip.from; k < spr.attack.length; k++) {
        g.cryptTime = p.strikeAt + (k - clip.from + .1) / spr.attackFps - g.time;
        g.placePlayer(g.cam);
        assert.equal(p._rect[4], spr.frames[spr.attack[k]], `crypt attack frame ${k}`);
        assert.equal(p._rect[5], face < 0);
      }
      g.cryptTime += 2 / spr.attackFps;
      g.placePlayer(g.cam);
      assert.equal(p._rect[4], idleFrame(spr, Math.floor(p.idleAnim * spr.idleRate)));
    }
    g.inCrypt = null;
    g.cryptTime = p.strikeAt - g.time;
    g.placePlayer(g.cam);
    assert.equal(p._rect[4], idleFrame(spr, Math.floor(p.idleAnim * spr.idleRate)), 'leaving the crypt cannot carry an attack pose outside');
  });
});
