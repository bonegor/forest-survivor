// A boss's warned blows are warned as much longer as the hero walks slower (boss-common.js
// warnSlow), so getting out of the red takes as many of his steps on every difficulty, Elite's
// warnings being the tuned ones; and his poses play across the warnings they go with.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { Telegraph } from '../public/js/game/effects.js';
import { MECH } from '../public/js/game/boss-mechanics.js';
import { warnSlow } from '../public/js/game/boss-common.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const DIFFS = ['easy', 'medium', 'hard'];
const DT = 1 / 60;

// A bare Knight standing still with no horde, and `id` `d0` px to his right, set up by `set`.
function arena(diff, id, set, d0 = 18) {
  const g = new Game({ hero: 'knight', mode: 's15', map: 'forest', diff, meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, headless: true });
  g.spawner.update = () => {};
  const p = g.player;
  for (let i = 0; i < 30; i++) {
    input.bot = { x: 0, y: 0 };
    g.update(DT);
  }
  for (const e of g.enemies) e.dead = true;
  p.weapons.length = 0;
  const boss = g.spawnBoss(id, p.x + d0, p.y);
  boss.spawnT = 0;
  set(boss);
  return { g, p, boss };
}

function seeded(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(1);
  try {
    return fn();
  } finally {
    Math.random = oldRandom;
    input.bot = oldBot;
  }
}

const CASES = {
  slam: ['butcher', (b) => { b.cdT = 99; b.cd2 = 0; }, 0.85, 0.95],
  nova: ['boneking', (b) => { b.cdT = 0; b.cd2 = 99; b.cd3 = 99; }, 1, 1.15],
  inferno: ['demonlord', (b) => { b.cdT = 99; b.cd2 = 99; b.cd3 = 99; b.data.cd4 = 0; }, 0.9, 1],
};
const circleOf = (g, boss) => g.effects.find((f) => f instanceof Telegraph && f.o.shape === 'circle' && f.o.follow === boss);

test('a boss’s warned blow lasts 1 / pace of Elite’s, his hold with it, and Elite’s is exactly as it was', () => seeded(() => {
  for (const [name, [id, set, warn, hold]] of Object.entries(CASES)) {
    const reach = [];
    for (const diff of DIFFS) {
      const { g, p, boss } = arena(diff, id, set);
      input.bot = { x: 0, y: 0 };
      g.update(DT);
      const tel = circleOf(g, boss);
      assert.ok(tel, `${name} ${diff}: the warning is up`);
      const k = 1 / (g.diff.pace ?? 1);
      assert.equal(warnSlow(g), k);
      assert.ok(Math.abs(tel.o.dur - warn * k) < 1e-12, `${name} ${diff}: warned ${tel.o.dur} s`);
      // He stands through it, and as long after it as on Elite.
      assert.equal(boss.state, 'cast');
      assert.ok(Math.abs(boss.stateT - (hold + (k - 1) * warn)) < 1e-9, `${name} ${diff}: holds ${boss.stateT} s`);
      if (diff === 'hard') assert.equal(tel.o.dur, warn, `${name}: Elite’s warning to the last bit`);
      reach.push(tel.o.dur * p.moveSpeed);
    }
    // As many of his steps on every difficulty.
    for (const r of reach) assert.ok(Math.abs(r / reach[2] - 1) < 0.01, `${name}: ${reach.map((x) => x.toFixed(1))} px walked`);
  }
}));

test('the map bosses’ own warnings and the Demon Lord’s meteors stretch alike, Elite’s untouched', () => seeded(() => {
  for (const diff of DIFFS) {
    const { g } = arena(diff, 'frostgiant', (b) => { b.cdT = 99; b.cd2 = 99; b.data.mechT = 0; }, 60);
    input.bot = { x: 0, y: 0 };
    g.update(DT);
    const tel = g.effects.find((f) => f instanceof Telegraph && f.o.color === '#2ce8f5');
    assert.ok(tel, `${diff}: Hrimgar stamps`);
    assert.equal(tel.o.dur, MECH.rime.wind * (1 / (g.diff.pace ?? 1)), `${diff}: the stamp warned ${tel.o.dur} s`);
    if (diff === 'hard') assert.equal(tel.o.dur, MECH.rime.wind);
  }
  for (const diff of DIFFS) {
    const { g, boss } = arena(diff, 'demonlord', (b) => { b.cdT = 99; b.cd2 = 0; b.cd3 = 99; b.data.cd4 = 99; }, 60);
    input.bot = { x: 0, y: 0 };
    g.update(DT);
    const falls = g.effects.filter((f) => f instanceof Telegraph && f.o.r === 24).map((f) => f.o.dur);
    assert.equal(falls.length, 6, `${diff}: six meteors`);
    const k = 1 / (g.diff.pace ?? 1);
    falls.forEach((d, i) => assert.equal(d, (1.05 + i * 0.07) * k, `${diff}: meteor ${i}`));
    assert.equal(boss.pose, 'meteor');
  }
}));

// The slowest reaction a hero walking straight away still escapes with, in the reviewer's measure
// (Normal before: 0.10 s for the slam and the nova from 18 px, none for the Demon Lord's nova).
function walksOut(diff, id, set, d0, react) {
  return seeded(() => {
    const { g, p } = arena(diff, id, set, d0);
    let seen = -1, t = 0, hit = 0, dur = 0;
    const hurt = p.hurt;
    p.hurt = (amount, src, ...r) => {
      const d = hurt.call(p, amount, src, ...r);
      if (!src) hit += d;
      return d;
    };
    for (let i = 0; i < 60 * 6; i++) {
      const tel = g.effects.find((f) => f instanceof Telegraph && f.o.shape === 'circle');
      if (tel && seen < 0) seen = t;
      if (tel) dur = Math.max(dur, tel.o.dur);
      input.bot = seen >= 0 && t - seen >= react ? { x: -1, y: 0 } : { x: 0, y: 0 };
      g.update(DT);
      t += DT;
      if (seen >= 0 && t - seen > dur + 0.3) break;
    }
    assert.ok(seen >= 0, `${id} ${diff}: it was warned`);
    return hit;
  });
}

test('from beside him, a hero who sets off 0.35 s after the ring walks out on every difficulty', () => {
  for (const diff of DIFFS) {
    assert.equal(walksOut(diff, ...CASES.slam.slice(0, 2), 18, 0.35), 0, `the Butcher’s slam on ${diff}`);
    assert.equal(walksOut(diff, ...CASES.nova.slice(0, 2), 18, 0.35), 0, `the Bone King’s nova on ${diff}`);
    // His nova is the widest: Elite leaves 0.3 s from 30 px.
    assert.equal(walksOut(diff, ...CASES.inferno.slice(0, 2), 30, 0.25), 0, `the Demon Lord’s nova on ${diff}`);
  }
  // Hrimgar's stamp lands centred on the hero (R 64): on Normal it could not be left at all.
  assert.equal(walksOut('easy', 'frostgiant', (b) => { b.cdT = 99; b.cd2 = 99; b.data.mechT = 0; }, 18, 0.35), 0, 'Hrimgar’s stamp on Normal');
});

test('the Butcher aims 1 / pace as long and his charge pose ends as he dashes', () => seeded(() => {
  for (const diff of DIFFS) {
    const { g, boss } = arena(diff, 'butcher', (b) => { b.cdT = 0; b.cd2 = 99; }, 120);
    input.bot = { x: 0, y: 0 };
    g.update(DT);
    assert.equal(boss.state, 'aim');
    const k = 1 / (g.diff.pace ?? 1), line = g.effects.find((f) => f instanceof Telegraph && f.o.shape === 'line');
    assert.ok(Math.abs(line.o.dur - 0.8 * k) < 1e-12, `${diff}: aimed ${line.o.dur} s`);
    const charge = boss.spr.poses.charge;
    assert.equal(boss.frameIndex(), charge[0], `${diff}: winding from the first charge frame`);
    boss.stateT = 0.01;
    assert.equal(boss.frameIndex(), charge[charge.length - 1], `${diff}: the last charge frame as he goes`);
  }
}));

test('the Butcher’s charge and recovery poses play on when his phase turns mid-state', () => seeded(() => {
  for (const diff of DIFFS) {
    for (const state of ['aim', 'recover']) {
      const { g, boss } = arena(diff, 'butcher', (b) => { b.cdT = 0; b.cd2 = 99; }, 120);
      input.bot = { x: 0, y: 0 };
      g.update(DT);
      assert.equal(boss.state, 'aim');
      // Each state run out at once, on to the one wanted: his aim, or the recovery after his dash.
      while (boss.state !== state) {
        boss.stateT = 1e-6;
        g.update(DT);
      }
      const seq = boss.spr.poses[state === 'aim' ? 'charge' : 'recover'];
      assert.equal(boss.phase, 0);
      boss.stateT = boss.stateMax / 2;
      const before = seq.indexOf(boss.frameIndex());
      assert.equal(before, seq.length / 2, `${diff} ${state}: half through, the middle frame`);
      // Struck below his turn (PHASE_AT 0.3): his second phase, mid-state.
      boss.hp = boss.maxHp * 0.2;
      g.update(DT);
      assert.equal(boss.phase, 1);
      assert.equal(boss.state, state);
      assert.ok(seq.indexOf(boss.frameIndex()) >= before, `${diff} ${state}: no frame back for the turn`);
    }
  }
}));

test('on Normal the wind-up poses meet the later release and recover in real time', () => {
  const g = new Game({ hero: 'knight', mode: 's15', diff: 'easy', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
  g.spawner.update = () => {};
  g.enemies = [];
  g.player.weapons = [];
  g.player.devGod = true;
  const k = 1 / g.diff.pace, p = g.player;
  // The detailed bosses (boss-animation.js): release frames 17-19 of the pose as the blast lands.
  for (const [id, pose, release] of [['butcher', 'slam', 0.85], ['frostgiant', 'slam', 0.85], ['pharaoh', 'nova', 1], ['pitlord', 'nova', 1]]) {
    const e = g.spawnEnemy(id, p.x + 30, p.y, { instant: true, always: true });
    e.spawnT = 0;
    e.aware = true;
    e.cdT = pose === 'nova' ? 0 : 100;
    e.cd2 = pose === 'slam' ? 0 : 100;
    e.cd3 = 100;
    e.data.mechT = 100;
    e.ai(e, 0);
    assert.equal(e.pose, pose);
    assert.equal(e.poseK, k);
    const seq = e.spr.poses[pose];
    e.life = e.poseAt + release * k * 0.5;
    assert.ok(seq.indexOf(e.frameIndex()) < 17, `${id}: still winding up halfway through the warning`);
    e.life = e.poseAt + release * k;
    const at = seq.indexOf(e.frameIndex());
    assert.ok(at >= 17 && at <= 19, `${id}: release frame ${at} as the blast lands`);
    e.life = e.poseAt + release * k + 0.24;
    assert.notEqual(e.frameIndex(), seq[18], `${id}: recovers from the impact in real time`);
  }
  // The Bone King and the Demon Lord (Enemy.frameIndex, poses at poseFps): the nova's release
  // frame (the Bone King's index 20, the Demon Lord's 18) as the blast lands, not before.
  for (const [id, set, release, index] of [['boneking', (b) => { b.cdT = 0; b.cd2 = b.cd3 = 100; }, 1, 20], ['demonlord', (b) => { b.cdT = b.cd2 = b.cd3 = 100; b.data.cd4 = 0; }, 0.9, 18]]) {
    const e = g.spawnEnemy(id, p.x + 30, p.y, { instant: true, always: true });
    e.spawnT = 0;
    e.aware = true;
    set(e);
    e.ai(e, 0);
    assert.equal(e.pose, 'nova');
    const seq = e.spr.poses.nova;
    e.life = e.poseAt + release * k - 0.02;
    assert.ok(seq.indexOf(e.frameIndex()) < index, `${id}: not released before the blast`);
    e.life = e.poseAt + release * k + 0.001;
    assert.equal(e.frameIndex(), seq[index], `${id}: the release as the blast lands`);
  }
});

test('a body back from the pool brings no stretched pose clock', () => seeded(() => {
  const { g, p, boss } = arena('easy', ...CASES.nova.slice(0, 2));
  input.bot = { x: 0, y: 0 };
  g.update(DT);
  assert.ok(boss.poseK > 1, 'the Bone King’s nova winds up slower on Normal');
  g.killEnemy(boss);
  g.update(DT);
  const fresh = g.spawnEnemy('skeleton', p.x + 300, p.y, { instant: true });
  assert.ok(fresh === boss, 'the pool handed his body on');
  assert.equal(fresh.poseK, 1);
  assert.equal(fresh.poseWarn, 0);
}));
