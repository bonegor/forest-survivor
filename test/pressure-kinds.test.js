// The horde's pressure kinds (G10 of the 21 November 2026 gameplay review; game/pressure.js): the
// Bloater's gas, the Shieldbearer's shield, the Shaman's rally and the Gem Eater's hunger, each in
// the later pockets.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { KINDS as WEAPON_KINDS } from '../public/js/game/weapons.js';
import { Gas, GAS, GLUTTON, GUARD_TIME, shieldTakes, shamanAI, gemEaterAI } from '../public/js/game/pressure.js';
import { Enemy, HOVER } from '../public/js/game/enemies.js';
import { Pickup } from '../public/js/game/pickups.js';
import { defaultGem, gemRank } from '../public/js/art/soul-gems.js';
import { applyGemFamily, gemArt } from '../public/field-studio/art/crystals.js';
import { spriteExtent } from '../public/js/game/hitbox.js';
import { SPR } from '../public/js/engine/sprites.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { ENEMIES } from '../public/js/data/enemies.js';
import { POCKETS, pocketAt, HORDE_CAP } from '../public/js/data/waves.js';
import { NORMAL } from '../public/js/data/difficulty.js';
import { Driver } from '../public/js/bots/driver.js';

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

test('a block holds its original side, allows flanking, then turns again without any timer extension', () => gameCase((g, p) => {
  for (const hz of [20, 60, 144]) {
    const e = foe(g, 'shieldbearer', 60);
    e.spd = 12;
    const front = { kx: 1, ky: 0, noCrit: true }, back = { kx: -1, ky: 0, noCrit: true };
    const blocked = g.hitEnemy(e, 40, front);
    assert.equal(e.face, -1);
    const until = e.data.guardUntil;
    assert.equal(until, e.life + GUARD_TIME);
    for (let i = 0; i < hz / 3; i++) e.update(1 / hz);
    g.hitEnemy(e, 40, front);
    assert.equal(e.data.guardUntil, until, 'repeated hits cannot keep it braced forever');
    const x = p.x;
    p.x = e.x + 55;
    e.update(1 / hz);
    assert.equal(e.face, -1);
    assert.equal(shieldTakes(e, back, p), 1);
    assert.ok(g.hitEnemy(e, 40, back) > 2 * blocked, 'flanking earns the full hit');
    while (e.life <= until) e.update(1 / hz);
    assert.equal(e.face, 1);
    assert.ok(shieldTakes(e, back, p) < 1);
    g.hitEnemy(e, 40, back);
    assert.ok(e.data.guardUntil > until);
    p.x = x;
    e.init(g, 'shieldbearer', p.x + 70, p.y, { instant: true });
    assert.equal(e.data.guardUntil, undefined, 'no borrowed guard from a recycled enemy');
  }
}));

test('a Lightning Strike from above bypasses a shield no matter which way it throws the foe', () => gameCase((g, p) => {
  const e = foe(g, 'shieldbearer', 35), w = g.addWeapon('lightning');
  g.enemiesOnScreen = () => [e];
  g.grid.rebuild(g.enemies, p.x, p.y);
  const hits = [];
  g.hitEnemy = (enemy, amount, options) => {
    if (enemy === e && options.w === w && amount === w.s.dmg) hits.push(options);
    return 0;
  };
  for (let i = 0; i < 32; i++) {
    w.struck = new Set();
    WEAPON_KINDS.lightning.shoot(w);
  }
  assert.equal(hits.length, 32);
  assert.ok(hits.some(o => o.kx > 0) && hits.some(o => o.kx < 0));
  assert.ok(hits.every(o => o.overhead && shieldTakes(e, o, p) === 1));
  assert.ok(hits.some(o => shieldTakes(e, { ...o, overhead: false }, p) < 1));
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

test('Normal gives a melee hero time to leave a forming cloud and exposes its footprint to hazard-aware play', () => gameCase((g, p) => {
  g.diff = NORMAL;
  const gas = new Gas(g, p.x, p.y);
  g.effects.push(gas);
  const driver = new Driver(g, { bot: 'idle' });
  const warning = driver.view.hazards(60)[0];
  assert.deepEqual([warning.shape, warning.r, warning.left], ['circle', GAS.r, NORMAL.gasWarning]);
  const hp = p.hp;
  for (let i = 0; i < 38; i++) gas.update(1 / 60);
  assert.equal(p.hp, hp);
  p.x += GAS.r + p.r + 1;
  gas.update(0.1);
  assert.equal(p.hp, hp, 'outside the marked pool is safe');
  p.x = gas.x;
  gas.update(1 / 60);
  assert.ok(p.hp < hp, 'an active pool still bites');
  driver.detach();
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

test('overlapping gas shares one bite clock on Normal only, and never shields from a separate hit', () => {
  for (const normal of [true, false]) gameCase((g, p) => {
    if (normal) g.diff = NORMAL;
    const a = new Gas(g, p.x, p.y), b = new Gas(g, p.x + 5, p.y);
    p.invuln = 0.1;
    a.update(0.7);
    b.update(0.7);
    assert.equal(p.hp, p.maxHp, 'blocked gas does not consume its turn');
    p.invuln = 0;
    a.update(0.01);
    const after = p.hp;
    assert.ok(after < p.maxHp);
    p.update(0.25);
    g.time += 0.25;
    const before = p.hp;
    b.update(0.25);
    assert.equal(p.hp === before, normal);
    if (!normal) return;
    assert.ok(p.hurt(4, null, 'a bolt') > 0);
    p.update(0.25);
    g.time += 0.25;
    b.update(0.25);
    assert.equal(p.lastBlow, "a Bloater's gas");
  });
});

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

// BW-7 of the 22 November 2026 pass: a Gem Eater swells as it eats and shows the gem it holds over
// its head, so the hunt for it reads. Its size went into Enemy.resize, which init calls.

// Enemy.init's sizes as they were worked out before resize (the code of 22 November 2026, line for
// line), for every foe but the Gem Eater, which now squashes as it gulps.
function sizesBefore(type, elite) {
  const def = ENEMIES[type], spr = SPR[def.sprite];
  const scale = (def.scale || 1) * (elite ? 1.35 : 1), drawScale = scale / (spr.hires || 1);
  const r = def.r * (elite ? 1.3 : 1);
  const ext = spriteExtent(spr), hover = def.fly ? HOVER.up + HOVER.bob : 0;
  const hr = Math.max(r, (spr.body ? spr.body[0] / 2 : ext.side) * drawScale + 1);
  const FLASH = [[1, 1], [1.12, 0.9]], HOP = [...FLASH, [1.25, 0.8], [1.4, 0.72]].flatMap(([x, y]) => [[x, y], [x * 0.92, y * 1.12]]);
  let reach = 0;
  for (const [sx, sy] of def.ai === 'hopper' ? HOP : FLASH) reach = Math.max(reach, Math.hypot(ext.side * drawScale * sx, ext.up * drawScale * sy + hover));
  return { scale, drawScale, r, hr, reach: reach + 2, h: (spr.body ? spr.body[1] : spr.h) * drawScale };
}
const sizesOf = (e) => ({ scale: e.scale, drawScale: e.drawScale, r: e.r, hr: e.hr, reach: e.reach, h: e.h });

test('every foe comes in its size to the last bit as before; the Gem Eater reaches at least as far, bounding its gulp too', () => gameCase((g, p) => {
  let n = 0;
  for (const type of Object.keys(ENEMIES)) {
    if (!SPR[ENEMIES[type].sprite]) continue;
    for (const elite of [false, true]) {
      const e = new Enemy().init(g, type, p.x + 400, p.y, { elite }), want = sizesBefore(type, elite);
      if (type === 'gemeater') {
        assert.deepEqual({ ...sizesOf(e), reach: 0 }, { ...want, reach: 0 }, 'all but its reach');
        assert.ok(e.reach >= want.reach, 'it reaches as far, squashed in a gulp');
      } else assert.deepEqual(sizesOf(e), want, `${type}${elite ? ' (champion)' : ''}`);
      n++;
    }
  }
  assert.ok(n > 150, `${n} foes`);
}));

test('a Gem Eater swells as it eats, its touch its own still: half again its size at most, and a gulp each bite', () => gameCase((g, p) => {
  const e = foe(g, 'gemeater', 100), base = sizesOf(e);
  g.pickups.length = 0;
  g.dropGem(e.x + 2, e.y, 100);
  const roll = Math.random;
  let rolls = 0;
  Math.random = () => (rolls++, roll());
  try {
    gemEaterAI(e, 1 / 60);
  } finally {
    Math.random = roll;
  }
  assert.equal(rolls, 0, 'no die thrown');
  assert.equal(e.ate, 100);
  const k = 1 + Math.min(GLUTTON.most, Math.sqrt(100) / GLUTTON.per);
  assert.ok(k > 1.15 && k < 1.2, `a hundred's worth: ${k}`);
  // Sized as one that came at that scale.
  assert.deepEqual(sizesOf(e), sizesOf(new Enemy().init(g, 'gemeater', e.x, e.y, { scale: base.scale * k })));
  assert.equal(e.r, base.r, 'its touch as it was');
  assert.ok(e.hr > base.hr && e.reach > base.reach && e.h > base.h, 'struck and drawn bigger');
  assert.equal(e.squash, 1, 'a gulp');
  // A feast: half again its size, no more.
  g.dropGem(e.x + 2, e.y, 1e6);
  gemEaterAI(e, 1 / 60);
  assert.ok(Math.abs(e.scale - base.scale * (1 + GLUTTON.most)) < 1e-12, 'half again at most');
  // Back from the pool, a new one is its kind's size again.
  e.init(g, 'gemeater', e.x, e.y, {});
  assert.deepEqual(sizesOf(e), base);
}));

test("a Gem Eater's body, gulping or struck, fresh or swollen, plain or champion, stays within its reach", () => gameCase((g, p) => {
  const ctx = document.createElement('canvas').getContext('2d'), S = g.cam.S;
  for (const elite of [false, true]) {
    for (const meal of [0, 900]) {
      const e = g.spawnEnemy('gemeater', p.x + 100, p.y, { instant: true, elite });
      const came = e.scale;
      if (meal) {
        g.pickups.length = 0;
        g.dropGem(e.x + 2, e.y, meal);
        gemEaterAI(e, 1 / 60);
        assert.ok(Math.abs(e.scale - came * (1 + GLUTTON.most)) < 1e-12, `swollen from the size it came at (${elite ? 'champion' : 'plain'})`);
      }
      e.shake = 0;
      for (const [flash, squash] of [[0, 0], [0.1, 0], [0, 0.5], [0, 1], [0.1, 1]]) {
        for (let i = 0; i < e.spr.frames.length; i++) {
          for (const face of [-1, 1]) {
            e.frameIndex = () => i;
            e.face = face;
            e.flash = flash;
            e.squash = squash;
            e.draw(ctx, g.cam);
            const f = e.spr.frames[i], b = f.box, [X, Y, w, h] = e._rect, sx = w / S / f.w, sy = h / S / f.h, body = e.body();
            const at = `${elite ? 'champion' : 'plain'} ate ${meal} frame ${i} face ${face} flash ${flash} squash ${squash}`;
            const x0 = X / S + g.cam.x + (face < 0 ? f.w - b[2] : b[0]) * sx, x1 = X / S + g.cam.x + (face < 0 ? f.w - b[0] : b[2]) * sx;
            const y0 = Y / S + g.cam.y + b[1] * sy, y1 = Y / S + g.cam.y + b[3] * sy;
            for (const x of [x0, x1]) for (const y of [y0, y1]) assert.ok(Math.hypot(x - e.x, y - e.y) <= e.reach + 1e-8, `${at}: drawn past its reach`);
            assert.ok(body[0] <= x0 + 1e-8 && body[1] <= y0 + 1e-8 && body[2] + 1e-8 >= x1 && body[3] + 1e-8 >= y1, `${at}: its body is as drawn`);
          }
        }
      }
      e.dead = true;
    }
  }
}));

// A 2D context that writes down every drawImage (its picture and where).
function drawn() {
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k === 'drawImage' ? (...a) => calls.push(a) : () => {}), set: () => true });
  return { ctx, calls };
}

test('what a Gem Eater ate shows over its head as the very gem it will give back, glinting on its own clock', () => gameCase((g, p) => {
  // The gem over it is the gem that falls: of the rank a dropped gem of that worth takes.
  for (const v of [1, 3, 4, 5, 6, 24, 25, 26, 99, 100, 101, 5000]) {
    const pk = new Pickup(g, 'gem', 0, 0, v);
    assert.equal(gemRank(v), pk.rank, `${v}'s worth`);
  }
  const e = foe(g, 'gemeater', 60);
  g.syncCam();
  const cam = g.cam, fresh = document.createElement('canvas').getContext('2d');
  e.draw(fresh, cam);
  const gems = new Set([0, 1, 2, 3].flatMap((rank) => defaultGem(rank).frames.map((f) => f.c)));
  let rec = drawn();
  e.drawEmissive(rec.ctx, cam);
  assert.ok(!rec.calls.some((c) => gems.has(c[0])), 'nothing eaten, nothing shown');
  e.ate = 30;
  const roll = Math.random;
  let rolls = 0;
  Math.random = () => (rolls++, roll());
  const seen = new Set();
  try {
    for (let i = 0; i < 90; i++) {
      e.life = i / 30;
      e.draw(fresh, cam);
      rec = drawn();
      e.drawEmissive(rec.ctx, cam);
      const shown = rec.calls.filter((c) => gems.has(c[0]));
      assert.equal(shown.length, 1, 'one gem over it');
      const [img, X, Y, w, h] = shown[0], r = e._rect;
      assert.ok(defaultGem(2).frames.some((f) => f.c === img), 'a red gem: 30 worth, as it drops');
      assert.ok(Y + h <= r[1] + e.spr.frames[e._fi].box[1] * (r[3] / e.spr.frames[e._fi].h), 'over its head');
      assert.ok(Math.abs(X + w / 2 - (r[0] + r[2] / 2)) <= cam.S, 'centred on it');
      assert.equal(w, img.width * cam.S, 'a pixel of its art to a pixel of the world');
      seen.add(img);
    }
  } finally {
    Math.random = roll;
  }
  assert.equal(rolls, 0, 'no die thrown in drawing it');
  assert.equal(seen.size, 2, 'it glints now and then: both of its frames');
  // A champion's head carries its health bar and name (hud.js), which hid the gem but for a speck: none
  // is drawn there, though it swells all the same.
  const champ = g.spawnEnemy('gemeater', p.x - 60, p.y, { instant: true, elite: true, hpMul: 100 });
  champ.ate = 30;
  champ.draw(fresh, cam);
  rec = drawn();
  champ.drawEmissive(rec.ctx, cam);
  assert.ok(!rec.calls.some((c) => gems.has(c[0])), "no gem over a champion's bar");
  // A Field Studio trial's cut (Game.gemArt) is the meal's too, as it is every dropped gem's.
  applyGemFamily(g, 'crown');
  e.draw(fresh, cam);
  rec = drawn();
  e.drawEmissive(rec.ctx, cam);
  const crown = new Set(gemArt('crown', 2).frames.map((f) => f.c));
  assert.equal(rec.calls.filter((c) => crown.has(c[0])).length, 1, "the trial's red gem over it");
}));
