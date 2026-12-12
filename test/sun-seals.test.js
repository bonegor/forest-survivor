import test from 'node:test';
import assert from 'node:assert/strict';
import { seededGame } from './helpers/game.js';
import { input } from '../public/js/engine/input.js';
import { SUN_SEALS, sealSites } from '../public/js/game/sun-seals.js';

const game = (fn, o) => seededGame(fn, { seed: 319, map: 'desert', diff: 'easy', headless: true, ...o });
const step = 1 / 60;

test('only Normal Sunscorch Survival offers the three seals', () => {
  for (const o of [{ map: 'forest' }, { map: 'frozen' }, { diff: 'medium' }, { diff: 'hard' }, { mode: 'ranked' }, { daily: '2026-12-12' }]) {
    game(g => assert.equal(g.world.seals, null), o);
  }
});

test('all three detours can be walked, in either direction, without a new action', () => game((g, p) => {
  const s = g.world.seals;
  g.spawner.update = () => {};
  for (const [round, at] of SUN_SEALS.at.entries()) {
    g.setTime(at - 0.01);
    g.update(step);
    assert.equal(s.sites.length, 3);
    assert.equal(s.next, round + 1);
    assert.equal(s.count, 0);
    p.hp = 10;
    p.buffs.clear();
    const route = s.sites.slice();
    if (round === 1) route.reverse();
    for (const [i, site] of route.entries()) {
      assert.ok(g.world.open(site.x, site.y, p.r));
      assert.ok(g.world.patchDepth(site.x, site.y) <= -8);
      for (let j = 0; j < 220 && !site.lit; j++) {
        const x = site.x - p.x, y = site.y - p.y, d = Math.hypot(x, y);
        input.bot = { x: x / d, y: y / d };
        g.update(step);
      }
      assert.equal(s.count, i + 1);
      assert.ok(site.lit);
      input.bot = { x: 0, y: 0 };
      g.update(step);
      assert.equal(s.count, i + 1, 'no repeat credit');
      if (i < 2) assert.ok(p.hp < 13 && !p.buff('protection'));
    }
    assert.ok(p.hp >= 10 + p.maxHp * SUN_SEALS.heal);
    assert.equal(p.buffs.get('protection').max, SUN_SEALS.protection);
    assert.equal(s.nearest(p), null);
    assert.equal(g.effects.filter(e => e.r1 === SUN_SEALS.wave).length, 1);
    for (let i = 0; i < 160; i++) g.update(step);
    assert.equal(s.sites, null);
  }
}));

test('a warning delays the start, a menu freezes it, and an expired seal pays nothing', () => game((g, p) => {
  const s = g.world.seals;
  g.setTime(SUN_SEALS.at[0] - 0.01);
  g.card = { t: 0, dur: 2 };
  g.update(step);
  assert.equal(s.sites, null);
  g.card = null;
  g.update(step);
  const end = s.end;
  g.state = 'levelup';
  for (let i = 0; i < 1000; i++) g.update(step);
  assert.equal(s.end - g.time, SUN_SEALS.seconds);
  g.state = 'play';
  g.time = end;
  p.hp = 1;
  for (const site of s.sites) {
    p.x = site.x;
    p.y = site.y;
    s.update(g);
  }
  assert.equal(s.sites, null);
  assert.equal(p.hp, 1);
  assert.equal(s.missed, true);
  assert.ok(!p.buff('protection'));
}));

test('a crypt leaves the surface seals and their remaining time behind', () => game((g, p) => {
  g.setTime(SUN_SEALS.at[0] - 0.01);
  g.update(step);
  const s = g.world.seals, now = g.time;
  const first = s.sites[0];
  p.x = first.x;
  p.y = first.y;
  s.update(g);
  g.travel = go => go();
  g.enterCrypt({ key: '1,0', depth: 1, x: p.x, y: p.y - 12 });
  assert.ok(g.inCrypt);
  assert.ok(!g.hud.showSeals());
  for (let i = 0; i < 50; i++) g.update(step);
  g.leaveCrypt();
  assert.equal(g.world.seals, s);
  assert.equal(g.time, now);
  assert.equal(s.count, 1);
  assert.ok(g.hud.showSeals());
}));

test('a link around an obstacle bends even if each end is reachable from the hero', () => {
  // The straight walk to either rear site misses this tree. The link between
  // the two would run across it.
  const open = (x, y, r) => Math.hypot(x + 29, y) >= r + 7;
  const sites = sealSites({ open, patchDepth: () => -20 }, { x: 0, y: 0, aim: 0, r: 5 }, 0);
  for (const [i, a] of sites.entries()) {
    const b = sites[(i + 1) % sites.length];
    for (let f = 0; f <= 1; f += 0.01) assert.ok(open(a.x + f * (b.x - a.x), a.y + f * (b.y - a.y), 5));
  }
});

test('a blocked or sunken site is retried, and a longer blessing survives completion', () => game((g, p) => {
  const s = g.world.seals;
  const blocked = { open: () => false };
  assert.equal(sealSites(blocked, p, 0), null);
  assert.equal(sealSites({ open: () => true, patchDepth: () => 1 }, p, 0), null);
  const old = g.world, roll = Math.random;
  try {
    Math.random = () => assert.fail('seals should not change seeded rolls');
    g.time = SUN_SEALS.at[0];
    g.world = blocked;
    s.update(g);
    g.world = old;
    assert.equal(s.next, 0);
    g.time += 0.6;
    s.update(g);
    p.addBuff('protection', 40);
    for (const site of s.sites) {
      p.x = site.x;
      p.y = site.y;
      s.update(g);
    }
    assert.equal(s.count, 3);
    assert.equal(s.healed, 0);
    assert.equal(p.buffs.get('protection').t, 40);
  } finally {
    Math.random = roll;
    g.world = old;
  }
}));
