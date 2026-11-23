// The horde's pressure kinds (G10 of the 21 November 2026 gameplay review; game/pressure.js): the
// Bloater's gas, the Shieldbearer's shield, the Shaman's rally and the Gem Eater's hunger, each in
// the later pockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { Gas, GAS, shieldTakes, shamanAI, gemEaterAI } from '../public/js/game/pressure.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { ENEMIES } from '../public/js/data/enemies.js';
import { POCKETS, pocketAt, HORDE_CAP } from '../public/js/data/waves.js';

const KINDS = ['bloater', 'shieldbearer', 'shaman', 'gemeater'];

function gameCase(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(19);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
const foe = (g, type, dx, dy = 0) => {
  const e = g.spawnEnemy(type, g.player.x + dx, g.player.y + dy, { instant: true, hpMul: 100 });
  e.spd = 0;
  return e;
};

test('none comes before minute 4; then each joins the later pockets, a few at a time', () => {
  for (const k of KINDS) assert.ok(ENEMIES[k], k);
  for (const p of POCKETS) {
    const w = Object.values(p.spawn).reduce((s, v) => s + v, 0);
    for (const k of KINDS) {
      if (p.minutes[1] <= 4) assert.equal(p.spawn[k], undefined, `${k} not before minute 4`);
      else if (p.spawn[k]) assert.ok(p.spawn[k] / w < 0.1, `${k} is a few of the ${p.minutes.join('-')} horde`);
    }
  }
  assert.ok(KINDS.every((k) => pocketAt(10).spawn[k]), 'all four by minute 10');
});

test("a Shieldbearer's shield takes a blow from the hero's side of it, not one from behind or without a push", () => gameCase((g, p) => {
  const e = foe(g, 'shieldbearer', 60);
  assert.ok(Math.abs(shieldTakes(e, { kx: 1, ky: 0 }, p) - (1 - ENEMIES.shieldbearer.shield)) < 1e-9, 'pushed away from him: blocked');
  assert.equal(shieldTakes(e, { kx: -1, ky: 0 }, p), 1, 'from behind it: whole');
  assert.equal(shieldTakes(e, { kx: 0, ky: 0 }, p), 1, 'no push: whole');
  assert.equal(shieldTakes(foe(g, 'zombie', 60), { kx: 1, ky: 0 }, p), 1, 'only it has a shield');
}));

test("a Bloater bursts into gas where it dies, and the gas bites the hero standing in it", () => gameCase((g, p) => {
  const e = foe(g, 'bloater', 50);
  g.killEnemy(e);
  const gas = g.effects.find((f) => f instanceof Gas);
  assert.ok(gas && gas.x === e.x, 'its gas where it fell');
  const hits = [];
  p.hurt = (amount, src, by) => hits.push(by);
  p.x = gas.x;
  p.y = gas.y;
  for (let i = 0; i < (GAS.arm + GAS.tick + 0.1) * 60; i++) gas.update(1 / 60);
  assert.ok(hits.length >= 2, 'bitten every half second');
  for (let i = 0; i < GAS.dur * 60; i++) gas.update(1 / 60);
  assert.equal(gas.update(1 / 60), false, 'gone in its time');
}));

// PD-10 of the 22 November 2026 pass: the first bite came 0.12-0.2 s after a kill in sword reach,
// before anyone could react; now the cloud swells, paler, for GAS.arm s first.
test("a Bloater's gas swells for half a second, paler, before its first bite; then bites every half second", () => gameCase((g, p) => {
  assert.equal(GAS.arm, 0.5);
  const gas = new Gas(g, p.x, p.y), at = [];
  p.hurt = () => at.push(gas.t);
  const alphas = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), k === 'globalAlpha' && v < 1 && alphas.push(v), true) });
  const cam = { x: p.x - 300, y: p.y - 170, S: 1 };
  gas.drawGround(ctx, cam);
  for (let i = 0; i < 100; i++) gas.update(1 / 60);
  gas.drawGround(ctx, cam);
  assert.ok(at.length === 3 && at[0] > 0.49 && at[0] < 0.52, `first bite at ${at[0]}`);
  assert.ok(Math.abs(at[1] - at[0] - GAS.tick) < 0.02 && Math.abs(at[2] - at[1] - GAS.tick) < 0.02, 'then every half second');
  assert.deepEqual(alphas, [0.19, 0.38], 'half as bright while it cannot bite');
}));

test('a Shaman rallies the horde about it: faster for a while, and mended', () => gameCase((g, p) => {
  const s = foe(g, 'shaman', 120), z = foe(g, 'zombie', 140);
  z.hp = z.maxHp / 2;
  g.grid.rebuild(g.enemies, p.x, p.y);
  s.data.rallyT = 0;
  shamanAI(s, 1 / 60);
  assert.ok(z.hasteT > 0 && z.hasteK > 1, 'rallied');
  assert.ok(z.hp > z.maxHp / 2, 'mended');
}));

test('a Shaman never rallies the Gilded Thief: it stays catchable, and no shove carries it off', () => gameCase((g, p) => {
  const s = foe(g, 'shaman', 120), t = g.spawnEnemy('thief', p.x + 140, p.y, { instant: true, always: true });
  t.hp = t.maxHp / 2;
  const hp = t.hp;
  g.grid.rebuild(g.enemies, p.x, p.y);
  s.data.rallyT = 0;
  shamanAI(s, 1 / 60);
  assert.equal(t.hasteT, 0, 'not hasted');
  assert.equal(t.hp, hp, 'not mended');
  t.x = p.x + 20;
  t.y = p.y;
  g.grid.rebuild(g.enemies, p.x, p.y);
  g.pushback(p.x, p.y, 50, 160);
  assert.ok(t.kx === 0 && t.ky === 0, "the hero's hurt-shove leaves it be");
}));

test('a Gem Eater runs for a soul gem, eats it, and gives back what it ate where it falls', () => gameCase((g, p) => {
  const e = foe(g, 'gemeater', 100);
  g.pickups.length = 0;
  g.dropGem(e.x + 2, e.y, 7);
  const gem = g.pickups.find((pk) => pk.kind === 'gem');
  assert.ok(gem);
  gemEaterAI(e, 1 / 60);
  assert.ok(gem.dead && e.ate === 7, 'eaten');
  g.pickups.length = 0;
  g.killEnemy(e);
  const back = g.pickups.filter((pk) => pk.kind === 'gem').reduce((s, pk) => s + pk.value, 0);
  assert.equal(back, 7 + ENEMIES.gemeater.xp * e.xpMul, 'its own gem and what it ate');
}));

// PF-8 of the 22 November 2026 pass: the Gem Eater passes over a gem already as far on one axis as
// the nearest so far before taking its distance, and neither AI makes an array a frame.
test('a Gem Eater picks the very gem a plain nearest-gem scan picks, ties and all, and eats it as before', () => gameCase((g, p) => {
  const e = foe(g, 'gemeater', 0), E = ENEMIES.gemeater.eats, rnd = mulberry32(7);
  const heading = (tx, ty) => {
    const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  };
  let near = 0, eaten = 0, none = 0;
  for (let trial = 0; trial < 400; trial++) {
    e.x = p.x + 300 + rnd() * 50;
    e.y = p.y + rnd() * 50;
    g.pickups.length = 0;
    const n = 1 + Math.floor(rnd() * rnd() * 300), spread = rnd() < 0.2 ? 3000 : 40 + rnd() * 600;
    for (let i = 0; i < n; i++) {
      // Some on a line through it or on one spot together, so the ties are tried too.
      const k = rnd(), dx = (rnd() - 0.5) * spread, dy = k < 0.15 ? 0 : (rnd() - 0.5) * spread;
      const pk = { kind: rnd() < 0.9 ? 'gem' : 'coin', dead: rnd() < 0.05, pulled: rnd() < 0.05, x: e.x + Math.round(dx), y: e.y + Math.round(dy), value: 1 + i };
      g.pickups.push(pk);
      if (k > 0.95) g.pickups.push({ ...pk, value: 1000 + i });
    }
    // The plain scan: every candidate's distance, the first of the nearest.
    let best = null, bd = E.r;
    for (const pk of g.pickups) {
      if (pk.dead || pk.kind !== 'gem' || pk.pulled) continue;
      const d = Math.hypot(pk.x - e.x, pk.y - e.y);
      if (d < bd) [best, bd] = [pk, d];
    }
    const want = best ? [...heading(best.x, best.y), E.pace] : [...heading(p.x, p.y), 1];
    const ate = e.ate, alive = g.pickups.filter((pk) => !pk.dead);
    const r = gemEaterAI(e, 1 / 60);
    assert.deepEqual([r[0], r[1], r[2]], want, `trial ${trial}`);
    const eats = !!best && bd < e.r + 4;
    assert.deepEqual(alive.filter((pk) => pk.dead), eats ? [best] : [], `trial ${trial}: ate the one it found, or none`);
    assert.equal(e.ate - ate, eats ? best.value : 0);
    if (eats) eaten++;
    else if (best) near++;
    else none++;
  }
  assert.ok(near > 50 && eaten > 5 && none > 5, `tried every case (${near} hunting, ${eaten} eating, ${none} at the hero)`);
}));

test('the Shaman and Gem Eater hand back one reused triple, read at once: monsters move as they would with a fresh one', () => {
  const trace = (fresh) => gameCase((g, p) => {
    const foes = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const e = g.spawnEnemy(i % 2 ? 'shaman' : 'gemeater', p.x + Math.cos(a) * 110, p.y + Math.sin(a) * 90, { instant: true, hpMul: 1e6 });
      foes.push(e, g.spawnEnemy('zombie', e.x + 12, e.y, { instant: true, hpMul: 1e6 }));
      g.dropGem(e.x + 40 * Math.sin(a), e.y + 40 * Math.cos(a), 3);
      if (fresh) {
        const ai = e.ai;
        e.ai = (f, dt, sp) => ai(f, dt, sp).slice();
      }
    }
    const out = [];
    for (let i = 0; i < 180; i++) {
      input.bot = { x: Math.cos(i / 30) * 0.5, y: Math.sin(i / 30) * 0.5 };
      g.update(1 / 60);
      if (i % 30 === 29) for (const e of foes) out.push(e.type, e.x, e.y, e.ate ?? 0, e.hasteT);
    }
    return out;
  });
  const now = trace(false);
  assert.ok(now.length === 6 * 12 * 5);
  assert.deepEqual(now, trace(true));
  gameCase((g) => {
    const s = foe(g, 'shaman', 120), e = foe(g, 'gemeater', -120);
    assert.equal(shamanAI(s, 1 / 60), gemEaterAI(e, 1 / 60), 'the same array each call, no new one');
  });
});

test('a Gem Eater let go far off leaves what it ate where it stood, with no die thrown', () => gameCase((g, p) => {
  for (const let_go of ['relocate', 'recycleFar']) {
    const e = foe(g, 'gemeater', 3000);
    e.steady = true; // one of the steady horde, left behind
    e.ate = 40;
    g.pickups.length = 0;
    const roll = Math.random;
    let rolls = 0;
    Math.random = () => (rolls++, roll());
    const most = HORDE_CAP.most;
    try {
      if (let_go === 'relocate') g.relocate();
      else {
        HORDE_CAP.most = 0; // at the cap
        g.frame++;
        g.recycleFar(true);
      }
    } finally {
      Math.random = roll;
      HORDE_CAP.most = most;
    }
    assert.ok(e.dead, `${let_go}: let go`);
    const gems = g.pickups.filter((pk) => pk.kind === 'gem' && !pk.dead);
    assert.equal(gems.length, 1, `${let_go}: its meal lies there`);
    assert.ok(gems[0].value === 40 && gems[0].x === e.x && gems[0].y === e.y);
    assert.equal(rolls, 0, `${let_go}: no die thrown`);
  }
}));
