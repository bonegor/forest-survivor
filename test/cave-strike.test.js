import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, strikeClip, HAND_HIT } from '../public/js/game/game.js';
import { SPR } from '../public/js/engine/sprites.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { cryptsNear, start } from '../public/js/game/darkwood.js';
import { Slash, Pillar, Burrow, Chop, slashLands } from '../public/js/game/effects.js';
import { SWORD_ARC, SWORD_R } from '../public/js/game/weapons.js';
import { faceAttack } from '../public/js/game/facing.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const context = { globalAlpha: 1, drawImage() {} };
const step = (g, n = 1) => { for (let i = 0; i < n; i++) g.update(1 / 60); };
const shown = (g) => { g.drawPlayer(context, g.cam); return SPR[g.player.hero.sprite].frames.indexOf(g.player._rect[4]); };
const slashes = (g) => g.effects.filter((e) => e instanceof Slash).length;
// One frame with a key pressed, as the browser's keydown and the frame's end leave it.
function press(g, code) {
  input.held.add(code);
  input.justDown.add(code);
  step(g);
  input.justDown.clear();
  input.held.delete(code);
}

function gameCase(fn, hero = 'knight', o = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(99);
  try {
    const g = new Game({ hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, ...o });
    g.player.devGod = true;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    input.held.clear();
    input.justDown.clear();
    Math.random = oldRandom;
  }
}

// Walk the hero up the steps of the crypt by the start.
function enterStartCrypt(g, p) {
  step(g, 2);
  g.world.syncShrines();
  const door = g.crypts.find((d) => d.key === '0,0');
  for (const e of g.enemies) e.dead = true;
  p.x = door.x;
  p.y = door.y + 10;
  input.bot = { x: 0, y: -1 };
  for (let i = 0; i < 120 && !g.inCrypt; i++) step(g);
  input.bot = { x: 0, y: 0 };
  step(g, 60);
  for (const e of g.enemies) e.dormant = true;
  return door;
}

for (const hero of ['archer', 'praetorian']) {
  test(`${hero}: a hidden foe cannot steal crypt aim from a visible foe`, () => gameCase((g, p) => {
    const hidden = g.spawnEnemy('zombie', p.x + 12, p.y, { instant: true, always: true });
    const visible = g.spawnEnemy('zombie', p.x + 20, p.y + 15, { instant: true, always: true });
    p.face = 1;
    p.moving = true;
    g.world.lineOfSight = (_x, _y, tx, ty) => tx !== hidden.x || ty !== hidden.y;
    g.grid.rebuild(g.enemies, p.x, p.y);
    const aim = g.strikeAim(g.mainWeapon());
    assert.equal(aim.target, visible);
    assert.equal(aim.angle, Math.atan2(15, 20));
  }, hero));
}

test('a crypt stands by the start, a few steps north of the hero', () => {
  const s = start(), d = cryptsNear(s.x, s.y, 200).find((c) => c.key === '0,0');
  assert.ok(d, 'the start has a crypt');
  assert.ok(d.y < s.y && Math.hypot(d.x - s.x, d.y - s.y) < 120, 'north of the hero, a few steps away');
  gameCase((g, p) => {
    enterStartCrypt(g, p);
    assert.equal(g.inCrypt?.key, '0,0', 'walking up its steps goes in');
    assert.equal(g.inCrypt.depth, 1, 'as deep as the first ring');
  });
});

test('in a crypt the knight has his sword alone, and it waits for the player', () => gameCase((g, p) => {
  g.addWeapon('bow');
  g.addWeapon('blades');
  g.addWeapon('aura');
  step(g, 120);
  assert.ok(g.effects.some((e) => e.persistent && e.w?.id === 'aura'), 'outside, the aura is out');
  enterStartCrypt(g, p);
  assert.ok(g.caveStrike);
  assert.ok(!g.effects.some((e) => e.persistent && !e.dead), 'the blades and the aura are left outside');
  g.spawnEnemy('skeleton', p.x + 16, p.y, { instant: true });
  for (let i = 0; i < 180; i++) {
    step(g);
    assert.equal(slashes(g), 0, 'no swing unless the player strikes');
    assert.equal(g.projectiles.length, 0, 'the bow stays quiet');
  }
  for (const code of ['KeyX', 'ShiftLeft', 'ShiftRight']) {
    input.held.add(code);
    assert.ok(input.down('strike'), code + ' strikes');
    input.held.delete(code);
  }
  input.held.add('ControlLeft');
  assert.ok(!input.down('strike'), 'not Ctrl, which closes the tab with W');
  input.held.delete('ControlLeft');
}));

test('a strike starts with the sword raised and lands as it sweeps', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const spr = SPR.knight, clip = strikeClip(spr), w = g.mainWeapon();
  assert.equal(clip.hit, spr.attackRelease, 'the new Sentinel clip lands at its authored release');
  assert.equal(clip.from, clip.hit - 1, 'the first swing pose has the sword already raised');
  const foe = g.spawnEnemy('skeleton', p.x - 18, p.y, { instant: true });
  foe.dormant = true;
  step(g);
  w.cd = 0;
  press(g, 'KeyX');
  const at = p.strikeAt;
  assert.notEqual(at, null, 'the key strikes');
  assert.equal(p.face, -1, 'standing, he turns to the foe');
  assert.equal(shown(g), spr.attack[clip.from], 'the sword is already raised on keydown');
  assert.equal(slashes(g), 0, 'contact follows the first swing pose');
  let landed = null;
  for (let i = 0; i < 3 && landed === null; i++) {
    step(g);
    if (slashes(g)) landed = g.clock - at;
    else assert.equal(shown(g), spr.attack[clip.from]);
  }
  assert.ok(landed !== null && landed < 0.06, 'the sword sweeps in under 60 ms');
  assert.equal(shown(g), spr.attack[clip.hit], 'as the sprite sweeps');
  assert.ok(Math.abs(Math.cos(g.effects.find((e) => e instanceof Slash).ang) + 1) < 0.2, 'at the foe');

  press(g, 'KeyX');
  assert.equal(p.strikeAt, at, 'not again before the sword is ready');
  input.held.add('KeyX');
  for (let i = 0; i < 120 && p.strikeAt === at; i++) step(g);
  input.held.delete('KeyX');
  assert.ok(Math.abs(p.strikeAt - at - w.s.cd) < 3 / 60, 'held, it strikes again as the sword readies');
  step(g, 60);
  assert.ok(!spr.attack.includes(shown(g)), 'and then he stands');
}));

// The crypt's aim asks the Slash's own test (effects.js slashLands): wherever a foe stands about the
// standing Knight, it lands by that test exactly when a real hand strike at it reaches the foe.
test('the sword\'s aim and its blow agree on where a sideways swing lands', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  for (const e of g.enemies) e.dead = true;
  g.world.lineOfSight = () => true;
  const w = g.mainWeapon(), x0 = p.x, y0 = p.y;
  const foe = g.spawnEnemy('skeleton', p.x + 20, p.y, { instant: true });
  foe.ai = () => [0, 0, 0];
  let checked = 0;
  for (let dx = -54; dx <= 54; dx += 9) {
    for (let dy = -54; dy <= 54; dy += 9) {
      if (Math.hypot(dx, dy) < 6) continue;
      p.x = x0;
      p.y = y0;
      p.face = dx < 0 ? -1 : 1;
      foe.x = p.x + dx;
      foe.y = p.y + dy;
      foe.hp = foe.maxHp = 1e9;
      foe.dormant = true;
      g.grid.rebuild(g.enemies, p.x, p.y);
      const side = faceAttack(p.face, false, dx, dy) < 0 ? Math.PI : 0;
      const lands = slashLands(p, foe, side, SWORD_R * w.s.area, SWORD_ARC);
      g.effects.length = 0;
      w.cd = 0;
      w.handAt = null;
      let hit = false;
      const hitEnemy = g.hitEnemy;
      g.hitEnemy = (e, ...a) => (e === foe && (hit = true), 0);
      p.strike(side, g.clock);
      w.strike(side, 0, foe);
      step(g, 30);
      g.hitEnemy = hitEnemy;
      assert.equal(hit, lands, `a foe at (${dx}, ${dy}): ${lands ? 'lands' : 'misses'}`);
      checked++;
    }
  }
  assert.ok(checked > 100);
}));

// The Knight goes for the foe his swing can land on, beside him, before a nearer one over his head;
// with only one over his head he still turns to it, and the hint says STEP BESIDE IT.
test('the knight strikes at the foe beside him, not the one above, and is told to step beside a lone one above', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  for (const e of g.enemies) e.dead = true;
  g.world.lineOfSight = () => true;
  const w = g.mainWeapon();
  p.face = 1;
  const above = g.spawnEnemy('skeleton', p.x, p.y - 20, { instant: true });
  const beside = g.spawnEnemy('skeleton', p.x - 30, p.y, { instant: true });
  for (const e of [above, beside]) {
    e.dormant = true;
    e.ai = () => [0, 0, 0];
  }
  g.grid.rebuild(g.enemies, p.x, p.y);
  let aim = g.strikeAim(w);
  assert.equal(aim.target, beside, 'the one it lands on');
  assert.equal(aim.lands, true);
  beside.dead = true;
  g.grid.rebuild(g.enemies, p.x, p.y);
  aim = g.strikeAim(w);
  assert.equal(aim.target, above, 'a lone one above is still aimed at');
  assert.equal(aim.lands, false, 'but nothing would land');
  above.dead = true;
  g.grid.rebuild(g.enemies, p.x, p.y);
  aim = g.strikeAim(w);
  assert.equal(aim.target, null);
  assert.equal(aim.lands, true, 'no foe, no hint');
}));

test('back in the forest every weapon fights by itself again while the hero stays idle', () => gameCase((g, p) => {
  g.addWeapon('bow');
  g.addWeapon('aura');
  p.strikeAt = g.clock;
  p.strikeBuf = .2;
  enterStartCrypt(g, p);
  assert.equal(p.strikeAt, null, 'entering a crypt clears earlier strike poses');
  // Let go, he steps out what is left of his walk up the stairs (COAST_GAIT) and then stands:
  // only a hero who has come to a stand is the stationary hero this is about.
  for (let i = 0; i < 60 && p.walking; i++) step(g);
  assert.ok(!p.walking, 'he has stepped out his walk in and stands');
  g.mainWeapon().cd = 0;
  assert.equal(g.strike(), true);
  g.leaveCrypt(false);
  for (let i = 0; i < 120 && g.inCrypt; i++) step(g);
  assert.equal(g.inCrypt, null);
  assert.equal(p.strikeAt, null, 'leaving a crypt clears its last manual strike');
  assert.equal(p.strikeBuf, 0, 'a buffered press cannot travel between worlds');
  const target = g.spawnEnemy('skeleton', p.x + 24, p.y, { instant: true, always: true, hpMul: 1000 }); target.speed = 0;
  g.mainWeapon().cd = 0;
  let swung = false, shot = false;
  for (let i = 0; i < 150; i++) {
    step(g);
    swung ||= slashes(g) > 0;
    shot ||= g.projectiles.some((pr) => pr.kind === 'arrow');
    const frame = shown(g);
    assert.ok(SPR.knight.idle.includes(frame), 'the stationary hero stays idle through all automatic attacks');
  }
  assert.ok(swung, 'the sword swings by itself');
  assert.ok(shot, 'the bow is back');
  assert.ok(g.effects.some((e) => e.persistent && e.w?.id === 'aura'), 'and the aura');
}));

// The user: "in the dungeons, every hero should have available only its main weapon, make it so -
// knight has sword, ranger has the bow, etc", and "the other weapons dont fire in there, and the
// player uses left x or rhight shift.....but maybe also leftshift".
// The four of 20 October 2026 strike by hand too: a pillar of Smite, a root of Snaring Roots, the
// Twin Axes' leap (or, with no room to leap, a chop where he stands), a crossbow bolt.
const OWN = { archer: 'arrow', mage: 'fireball', rogue: 'dagger', necromancer: 'minion', paladin: 'pillar', druid: 'burrow', berserker: 'leap', witchhunter: 'bolt' };
const made = (g, what) => {
  if (what === 'minion') return g.minions.filter((m) => !m.dead).length;
  if (what === 'pillar') return g.effects.filter((e) => e instanceof Pillar).length;
  if (what === 'burrow') return g.effects.filter((e) => e instanceof Burrow).length;
  if (what === 'leap') return (g.player.leap ? 1 : 0) + g.effects.filter((e) => e instanceof Chop).length;
  return g.projectiles.filter((pr) => pr.kind === what).length;
};

for (const [hero, what] of Object.entries(OWN)) {
  test(`in a crypt the ${hero} has their own weapon alone, and it waits for the player`, () => gameCase((g, p) => {
    g.addWeapon('axe');
    g.addWeapon('aura');
    g.addWeapon('lightning');
    step(g, 120);
    assert.ok(g.effects.some((e) => e.persistent && e.w?.id === 'aura'), 'outside, the aura is out');
    enterStartCrypt(g, p);
    assert.ok(g.caveStrike);
    assert.ok(!g.effects.some((e) => e.persistent && !e.dead), 'the aura is left outside');
    const w = g.mainWeapon();
    assert.equal(w.id, p.hero.weapon);
    const foe = g.spawnEnemy('zombie', p.x - 40, p.y, { instant: true, hpMul: 1e6 });
    foe.spd = 0;
    for (const m of g.minions) m.dead = true;
    for (const pr of g.projectiles) pr.dead = true;
    step(g);
    const hits = new Set();
    const hit = g.hitEnemy.bind(g);
    g.hitEnemy = (e, d, o) => { if (o?.w) hits.add(o.w.id); return hit(e, d, o); };
    for (let i = 0; i < 180; i++) {
      step(g);
      assert.equal(made(g, what), 0, 'nothing until the player strikes');
      assert.equal(g.projectiles.length, 0, 'and the axe stays quiet');
    }
    assert.deepEqual([...hits].filter((id) => id !== w.id), [], 'nor does the lightning strike');
    w.cd = 0;
    press(g, 'ShiftLeft');
    assert.notEqual(p.strikeAt, null, 'left Shift strikes');
    assert.equal(p.face, -1, 'standing, the hero turns to the foe');
    const spr = SPR[p.hero.sprite], clip = strikeClip(spr);
    assert.ok(made(g, what), 'the weapon fires during the input update');
    assert.equal(shown(g), spr.attack[clip.hit], 'the sprite opens on the release pose');
    if (what === 'pillar' || what === 'burrow') {
      assert.equal(g.effects.find((e) => e instanceof (what === 'pillar' ? Pillar : Burrow)).target, foe, 'at the foe');
    } else if (what === 'leap') {
      assert.ok(p.leap ? p.leap.x1 < p.leap.x0 : g.effects.some((e) => e instanceof Chop), 'at the foe, or a chop where he stands');
    } else if (what !== 'minion') {
      const shot = g.projectiles.find((pr) => pr.kind === what);
      assert.ok(shot.vx < 0 && Math.abs(shot.vy) < Math.abs(shot.vx), 'at the foe');
    }
    step(g, 60);
    assert.ok(!g.projectiles.some((pr) => pr.kind === 'axe'), 'the axe still waits outside');
    assert.ok(![...hits].some((id) => id !== w.id), `only the ${w.def.name} has struck (${[...hits]})`);
  }, hero));
}

// A blow by hand that finds no foe in reach (Smite, Snaring Roots: they wait for one) is ready again
// once its swing has played, not after the weapon's whole cooldown; one that lands costs the whole of it.
const pillarsOrRoots = (g, kind) => g.effects.filter((e) => e instanceof kind && !e.dead);
for (const [hero, kind] of [['paladin', Pillar], ['druid', Burrow]]) {
  test(`${hero}: a strike with no foe in reach is ready again almost at once`, () => gameCase((g, p) => {
    enterStartCrypt(g, p);
    for (const e of g.enemies) e.dead = true;
    step(g);
    const w = g.mainWeapon(), spr = SPR[p.hero.sprite], clip = strikeClip(spr);
    assert.ok(w.s.cd > 1, 'a cooldown worth refunding');
    w.cd = 0;
    press(g, 'KeyX');
    for (let i = 0; i < 30 && w.handAt != null; i++) step(g);
    assert.equal(pillarsOrRoots(g, kind).length, 0, 'nothing to strike, nothing made');
    assert.ok(w.cd <= 0.45, `ready again once the swing has played (${w.cd.toFixed(2)} s left)`);
    // Held, the next blow waits for this one's pose to end, so it is never cut off mid-swing.
    assert.ok(g.clock - p.strikeAt + w.cd >= (spr.attack.length - clip.from) / spr.attackFps, 'the whole swing plays');
    const foe = g.spawnEnemy('zombie', p.x - 40, p.y, { instant: true, hpMul: 1e6 });
    foe.spd = 0;
    for (let i = 0; i < 60 && w.cd > 0; i++) step(g);
    press(g, 'KeyX');
    for (let i = 0; i < 30 && w.handAt != null; i++) step(g);
    assert.equal(pillarsOrRoots(g, kind)[0]?.target, foe, 'a foe in reach is struck');
    assert.ok(w.cd > w.s.cd - 0.5, `and the blow costs the whole cooldown (${w.cd.toFixed(2)} of ${w.s.cd})`);
  }, hero));
}

// In a crypt Smite drops no pillar on a foe the hero cannot see (one behind a wall), as no other
// weapon struck by hand does; the Druid's roots tunnel to none either.
for (const [hero, kind] of [['paladin', Pillar], ['druid', Burrow]]) {
  test(`${hero}: in a crypt a foe behind a wall is not struck`, () => gameCase((g, p) => {
    enterStartCrypt(g, p);
    for (const e of g.enemies) e.dead = true;
    step(g);
    const w = g.mainWeapon();
    const foe = g.spawnEnemy('zombie', p.x - 40, p.y, { instant: true, hpMul: 1e6 });
    foe.spd = 0;
    foe.dormant = true;
    g.world.lineOfSight = (_x, _y, tx, ty) => tx !== foe.x || ty !== foe.y;
    step(g);
    const hp = foe.hp;
    w.cd = 0;
    press(g, 'KeyX');
    for (let i = 0; i < 30; i++) step(g);
    assert.equal(pillarsOrRoots(g, kind).length, 0, 'nothing is sent at a foe out of sight');
    assert.equal(foe.hp, hp, 'and it is not hurt');
    delete g.world.lineOfSight;
    w.cd = 0;
    press(g, 'KeyX');
    for (let i = 0; i < 30 && w.handAt != null; i++) step(g);
    assert.equal(pillarsOrRoots(g, kind)[0]?.target, foe, 'in sight, it is struck');
  }, hero));
}

test('the ranger shoots a foe 200 px off, one behind her too, and on the move shows only a shot ahead', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const w = g.mainWeapon(), spr = SPR.archer, clip = strikeClip(spr);
  assert.equal(clip.hit, spr.attackRelease, 'the arrow leaves on the release');
  const foe = g.spawnEnemy('zombie', p.x + 200, p.y, { instant: true, hpMul: 1e6 });
  foe.spd = 0;
  step(g);
  w.cd = 0;
  press(g, 'KeyX');
  step(g, 12);
  const arrow = g.projectiles.find((pr) => pr.kind === 'arrow');
  assert.ok(arrow && arrow.vx > 0 && Math.abs(arrow.vy) < arrow.vx * 0.2, 'straight at the foe 200 px off');
  // Walking right with the foe behind her: the arrow flies back at it, and she walks on.
  for (const pr of g.projectiles) pr.dead = true;
  foe.x = p.x - 60;
  foe.y = p.y;
  input.bot = { x: 1, y: 0 };
  step(g, 3);
  w.cd = 0;
  press(g, 'KeyX');
  let back = null;
  for (let i = 0; i < 20; i++) {
    step(g);
    assert.equal(p.face, 1, 'she keeps facing the way she walks');
    const fr = shown(g);
    assert.ok(spr.walk.includes(fr), 'the imported planted shot does not interrupt the walk');
    back ||= g.projectiles.find((pr) => pr.kind === 'arrow');
  }
  input.bot = { x: 0, y: 0 };
  assert.ok(back && back.vx < 0, 'the arrow flies behind her');
}, 'archer'));

// In a crypt a shot is aimed only at a foe its way is clear to, past a wall's corner too
// (Dungeon.clearShot, the review of 22 November 2026): sight alone let the hero and a lord shoot
// each other across a corner for ever. A blade's reach is sight alone.
test('archer: in a crypt no shot is aimed at a foe whose way a wall\'s corner cuts', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  for (const e of g.enemies) e.dead = true;
  const foe = g.spawnEnemy('zombie', p.x + 40, p.y, { instant: true, hpMul: 1e6 });
  foe.dormant = true;
  g.world.lineOfSight = () => true;
  g.grid.rebuild(g.enemies, p.x, p.y);
  g.world.clearShot = () => false;
  assert.equal(g.strikeAim(g.mainWeapon()).target, null, 'a corner in the way');
  g.world.clearShot = () => true;
  assert.equal(g.strikeAim(g.mainWeapon()).target, foe, 'clear');
}, 'archer'));

// CF-7 (22 November 2026): a blow struck by hand that lands has weight on the game screen alone (Game
// feel): the world, the hero too, holds a blink (HAND_HIT) with a knock and a camera kick, once a
// press however many foes it strikes; never off the game screen, at empty air, or with shake off.
function handBlow(g, p, foes = 2) {
  enterStartCrypt(g, p);
  for (const e of g.enemies) e.dead = true;
  step(g);
  const w = g.mainWeapon();
  p.crit = 0;
  for (let i = 0; i < foes; i++) {
    const foe = g.spawnEnemy('skeleton', p.x - 16 - i * 4, p.y + i * 3, { instant: true, hpMul: 1e5 });
    foe.dormant = true;
  }
  step(g);
  w.cd = 0;
  const trauma = g.trauma;
  press(g, 'KeyX');
  let stops = 0, landed = false;
  for (let i = 0; i < 4 && !landed; i++) {
    step(g);
    landed = slashes(g) > 0;
    if (g.handStop > 0) stops++;
  }
  return { trauma, landed, stops };
}

test('a hand blow that lands holds the world a blink on the game screen, once a press', () => gameCase((g, p) => {
  const { landed } = handBlow(g, p);
  assert.ok(landed, 'the sword landed on the two foes');
  assert.equal(g.handStop, HAND_HIT.stop, 'held, once, however many it struck');
  assert.equal(g.inCrypt.landed, g.inCrypt.strikes, 'this press has had its weight');
  const clock = g.clock;
  step(g);
  assert.equal(g.clock, clock, 'the world held, the hero with it');
  step(g, 3);
  assert.ok(g.clock > clock, 'and then goes on');
}, 'knight', { feel: true }));

test('off the game screen, or with shake off, a hand blow holds nothing', () => {
  gameCase((g, p) => {
    const { landed, trauma } = handBlow(g, p);
    assert.ok(landed);
    assert.equal(g.handStop, 0, 'tests, bots and tools replay frame for frame');
    assert.equal(g.trauma, trauma);
  });
  gameCase((g, p) => {
    const { landed } = handBlow(g, p);
    assert.ok(landed);
    assert.equal(g.handStop, 0, 'SCREEN SHAKE off');
  }, 'knight', { feel: true, settings: { numbers: false, shake: false } });
});

test('a hand blow at empty air holds nothing, and its weight rolls no die', () => {
  gameCase((g, p) => {
    const { stops } = handBlow(g, p, 0);
    assert.equal(stops, 0);
    assert.equal(g.handStop, 0);
  }, 'knight', { feel: true });
  const rolls = [];
  for (const feel of [false, true]) {
    gameCase((g, p) => {
      enterStartCrypt(g, p);
      const foe = g.spawnEnemy('skeleton', p.x - 16, p.y, { instant: true, hpMul: 1e5 });
      g.inCrypt.strikes = 1;
      const seeded = Math.random;
      let n = 0;
      Math.random = () => (n++, seeded());
      try {
        g.hitEnemy(foe, 10, { w: g.mainWeapon(), kb: 0 });
      } finally {
        Math.random = seeded;
      }
      rolls.push(n);
    }, 'knight', { feel });
  }
  assert.equal(rolls[0], rolls[1]);
});
