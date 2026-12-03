import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const mod = file => import(pathToFileURL(root + '/' + file).href);
await mod('tools/headless.mjs');
const {Game} = await mod('public/js/game/game.js');
const {mulberry32} = await mod('public/js/engine/util.js');
const {musicState} = await mod('public/js/engine/audio.js');
const {SURVIVAL_BOSSES} = await mod('public/js/data/waves.js');
const {HEROES} = await mod('public/js/data/heroes.js');
const {input} = await mod('public/js/engine/input.js');
const {THIEF, heroPace} = await mod('public/js/game/enemies.js');
const {EnemyShot} = await mod('public/js/game/projectiles.js');
const P = await mod('public/js/shared/profile.js');

function gameCase(fn, mode = 's15', hero = 'knight') {
  const oldRandom = Math.random;
  Math.random = mulberry32(31);
  try {
    return fn(new Game({hero, mode, meta:P.metaBonuses(P.defaultProfile()), settings:{numbers:false}}));
  } finally {
    Math.random = oldRandom;
  }
}
const step = (g, n) => { for (let i = 0; i < n; i++) g.update(1/60); };

test('a boss arrives on time even when the horde is at its cap', () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  while (g.enemies.length <= 900) g.spawnEnemy('bat', p.x + 300, p.y + 300, {instant: true});
  const first = SURVIVAL_BOSSES.s15[0];
  g.time = first.at + 0.1;
  step(g, 1);
  assert.ok(g.enemies.some(e => e.type === first.id && !e.dead), 'the boss is in the forest');
  assert.equal(g.spawner.bossIdx, 1);
  assert.ok(g.spawnEnemy('bat', p.x + 300, p.y, {instant: true}) === null, 'the cap still holds for the horde');
}));

test('with two bosses up, felling one keeps the other on the bar and the boss music on', () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  const older = g.spawnBoss('boneking', p.x + 120, p.y);
  const newer = g.spawnBoss('butcher', p.x - 120, p.y);
  assert.ok(g.boss === newer, 'the newest boss is on the bar');
  assert.equal(musicState().piece, 'boss');
  g.hitEnemy(newer, 1e9, {});
  step(g, 2);
  // (Identity checks: a failing equal() on an enemy would print the whole game.)
  assert.ok(g.boss === older, 'the bar goes to the boss still fighting');
  assert.equal(musicState().piece, 'boss');
  g.hitEnemy(older, 1e9, {});
  step(g, 2);
  assert.ok(g.boss === null, 'no boss left');
  assert.equal(musicState().piece, 'forest', 'the forest music once the last has fallen');
}));

// The owner's (21 October 2026): it runs from the hero at 80% of his base pace, and once far
// enough wanders about, running again only when he comes too close.
test('a Gilded Thief runs from a near hero at 80% of his base pace, and strolls about once far from him', () => {
  for (const hero of Object.keys(HEROES)) gameCase((g) => {
    step(g, 2);
    const p = g.player;
    p.devGod = true;
    for (const w of p.weapons) w.update = () => {};
    g.spawner.update = () => {};
    const base = heroPace(g);
    assert.ok(Math.abs(base - 70 * (HEROES[hero].stats.speed || 1) * g.move) < 1e-9, `${hero}: his class's pace at the run's walking speed`);
    const t = g.spawnEnemy('thief', p.x + 60, p.y, { instant: true, sent: true });
    // Near: it runs, at 80% of his pace.
    let x = t.x, y = t.y;
    step(g, 30);
    const run = Math.hypot(t.x - x, t.y - y) * 2;
    assert.ok(t.fleeing && Math.abs(run / (THIEF.run * base) - 1) < 0.1, `${hero}: it runs at ${run.toFixed(1)} px/s against ${(THIEF.run * base).toFixed(1)}`);
    assert.ok(THIEF.run * base < p.moveSpeed, `${hero}: slower than him, so he can run it down`);
    // Far: it strolls, at a walk, this way and that.
    t.x = p.x + THIEF.safe + 80;
    t.y = p.y;
    step(g, 2);
    assert.equal(t.fleeing, false, `${hero}: far enough, it stops running`);
    const heads = new Set();
    for (let s = 0; s < 8; s++) {
      x = t.x;
      y = t.y;
      step(g, 30);
      const walk = Math.hypot(t.x - x, t.y - y) * 2;
      assert.ok(walk <= THIEF.walk * base * 1.1, `${hero}: a stroll, ${walk.toFixed(1)} px/s`);
      heads.add(Math.round(Math.atan2(t.y - y, t.x - x) * 2));
    }
    assert.ok(heads.size >= 2, `${hero}: this way and that (${heads.size} headings)`);
    // Near again: it runs again.
    t.x = p.x + 80;
    t.y = p.y;
    step(g, 2);
    assert.equal(t.fleeing, true, `${hero}: too close, it runs again`);
  }, 's15', hero);
});

test('a hero who sets off five seconds late still reaches a Gilded Thief; one who lets it be loses it', () => {
  // The slowest hero, standing `delay` seconds, then running straight at it; no blows, only the chase.
  const chase = (delay) => {
    const oldRandom = Math.random, oldBot = input.bot;
    Math.random = mulberry32(5);
    try {
      const g = new Game({hero:'mage', mode:'s15', meta:P.metaBonuses(P.defaultProfile()), settings:{numbers:false}, crypts:false});
      g.spawner.update = () => {};
      const p = g.player;
      p.devGod = true;
      for (const w of p.weapons) w.update = () => {};
      g.spawner.spawnThief(g.phase);
      const t = g.enemies.find(e => e.type === 'thief');
      for (let i = 0; i < 25 * 60 && !t.dead; i++) {
        const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy);
        if (d < 60) return {reached: i / 60};
        input.bot = i / 60 < delay ? {x:0, y:0} : {x: dx / d, y: dy / d};
        g.update(1/60);
      }
      return {escaped: t.dead, far: Math.round(Math.hypot(t.x - p.x, t.y - p.y))};
    } finally {
      Math.random = oldRandom;
      input.bot = oldBot;
    }
  };
  const late = chase(5);
  assert.ok(late.reached < 14, `within reach in time: ${JSON.stringify(late)}`);
  const never = chase(Infinity);
  // Left alone it soon strolls about nearby, and is gone when its 20 seconds are up.
  assert.ok(never.escaped, `left alone it gets away: ${JSON.stringify(never)}`);
});

test('the Bone King rings 11 bones round him (15 when wounded), fans five every 3.75 s', () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  p.devGod = true;
  for (const w of p.weapons) w.update = () => {};
  const king = g.spawnBoss('boneking', p.x + 100, p.y);
  let bones = 0;
  const push = g.eshots.push.bind(g.eshots);
  g.eshots.push = (...shots) => {
    for (const s of shots) if (s.kind === 'bone') bones++;
    return push(...shots);
  };
  const thrown = (setup, seconds) => { bones = 0; setup(); step(g, seconds * 60); return bones; };
  king.cd2 = 99; // no summoning
  king.cd3 = 99;
  assert.equal(thrown(() => { king.cdT = 0; }, 2.5), 11, 'the ring after a slam: a third more than 8');
  king.hp = king.maxHp * 0.4;
  assert.equal(thrown(() => { king.cdT = 0; }, 2.5), 15, 'below half health: a third more than 11');
  assert.equal(thrown(() => { king.cdT = 99; king.cd3 = 0; }, 15), 4 * 5, 'the aimed fan of five: four in 15 s, not five');
  // How big a bone is drawn: test/bone-shot.test.js.
}));

test('a bone that is drawn crossing the hero hurts; one drawn clear of him does not', () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  // A bone flying sideways past the hero, its ground track `dy` from his feet, standing still.
  const pass = (dy, spinAt) => {
    p.hp = p.maxHp;
    p.invuln = 0;
    const b = new EnemyShot(g, p.x - 120, p.y + dy, 0, 100, 10, 'bone');
    b.rot = spinAt;
    b.look = {...b.look, spin: 1e-9}; // barely turning: it stays at the turn the test gives it
    for (let i = 0; i < 160 && b.update(1/60); i++);
    return p.hp < p.maxHp;
  };
  // Drawn 8 px up and 19 px long, a bone on a track 14 px behind his feet sweeps his chest;
  // under the old rule (3 px from the feet) it flew through him.
  assert.ok(pass(-14, 0), 'flat, across the chest');
  assert.ok(pass(-14, Math.PI / 2), 'upright, across the chest');
  assert.ok(pass(0, 0), 'through his legs');
  assert.ok(!pass(-44, 0), 'well above his head');
  assert.ok(!pass(22, 0), 'well below his feet');
}));

test("a boss's blow costs the hero health but never shoves him", () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  p.invuln = 0;
  const king = g.spawnEnemy('boneking', p.x + 8, p.y, {instant: true});
  const x = p.x, y = p.y, hp = p.hp;
  king.update(1/60);
  assert.ok(p.hp < hp, 'the blow lands');
  for (let i = 0; i < 60; i++) p.update(1/60);
  assert.deepEqual([p.x, p.y], [x, y], 'the hero stays where he stood');
}));

// The owner (20 October 2026): "Make the lich king bigger by 50%"; then (27 October 2026) "make it
// as big as bone king": the King's 57 px as drawn, from the Lich's 25.
test('the Lich is drawn as big as the Bone King, his shots and words where his body is', () => gameCase((g) => {
  step(g, 2);
  const p = g.player, S = g.cam.S, k = 57 / 25;
  const lich = g.spawnBoss('lich', p.x + 80, p.y, {sleeping: true}), fr = lich.spr.frames[0];
  assert.equal(lich.scale, k);
  assert.equal(lich.r, 15, 'his touch: the 10 it was, half again, as before');
  assert.equal(lich.h, 57, 'the detailed model preserves the 57-world-pixel body height');
  const ctx = document.createElement('canvas').getContext('2d');
  lich.draw(ctx, g.cam);
  const [, Y, w, h] = lich._rect;
  const pixelScale = k / lich.spr.hires;
  assert.ok(Math.abs(w - fr.w * pixelScale * S) < 1e-9 && Math.abs(h - fr.h * pixelScale * S) < 1e-9, 'source detail is rendered at its authored pixel density');
  // Over his head (his name, his words) is at the top of him as drawn, his flight and bob within 3 px.
  const top = Y / S + g.cam.y + fr.box[1] * pixelScale, over = lich.y - lich.h - 6;
  assert.ok(over <= top + 1 && top - over <= 8, `over his visible head at ${over.toFixed(1)}, his top at ${top.toFixed(1)}`);
  // A ring of his skulls leaves his chest, as much higher as he is bigger: 10 px up times his size.
  const before = g.eshots.length, chest = lich.y - 10 * k;
  lich.state = 'move';
  lich.cdT = 0;
  lich.ai(lich, 1/60);
  const shots = g.eshots.slice(before);
  assert.ok(shots.length >= 12, `${shots.length} skulls`);
  assert.ok(shots.every((s) => Math.abs(s.y - chest) < 1e-9 && Math.abs(s.x - lich.x) < 1e-9), 'from his chest');
  assert.ok(chest > top && chest < lich.y, 'his chest within his drawn body');
}));

// The fans that flew unwarned (the 22 November 2026 review): Azgaroth's and, in their second phase,
// Neferkhet's and Belzakor's. Each bolt's lane shows red first (bosses.js warnFan), aimed where the
// hero stood and held there however he moves, and the bolts fly down them as the warning ends.
const lanesOf = (g, boss) => g.effects.filter((f) => f.o?.shape === 'line' && f.o.follow === boss);
const firebolts = (g) => g.eshots.filter((s) => s.kind === 'firebolt');
// Step until his bolts fly; how long that took.
function untilBolts(g, most = 2) {
  for (let i = 0; i < most * 60; i++) {
    if (firebolts(g).length) return i / 60;
    step(g, 1);
  }
  return Infinity;
}

test('Azgaroth’s fan is warned in a lane a bolt, then flies down the lanes at the aim he took', () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  p.devGod = true;
  for (const w of p.weapons) w.update = () => {};
  g.spawner.update = () => {};
  for (const [hp, n] of [[1, 5], [0.5, 7], [0.2, 9]]) {
    g.eshots.length = 0;
    for (const e of g.enemies) e.dead = true;
    step(g, 1);
    const lord = g.spawnBoss('demonlord', p.x + 90, p.y);
    Object.assign(lord, { spawnT: 0, cdT: 0, cd2: 99, cd3: 99 });
    lord.hp = lord.maxHp * hp;
    lord.data.cd4 = 99;
    step(g, 1);
    const lanes = lanesOf(g, lord);
    assert.equal(lanes.length, n, `${n} lanes at ${hp * 100}% health`);
    assert.equal(firebolts(g).length, 0, 'nothing flies while they warn');
    assert.equal(lord.pose, 'fanWind');
    const aim = lanes[(n - 1) / 2].o.ang;
    // The lanes leave his chest, where the bolts will.
    assert.ok(Math.abs(lanes[0].o.y - (lord.y - 10 * lord.scale)) < 1e-9, 'from his chest');
    p.y += 40; // he steps aside: the aim holds
    const took = untilBolts(g);
    assert.ok(took > 0.4 && took < 0.5, `the bolts fly as the warning ends (${took.toFixed(2)} s)`);
    const bolts = firebolts(g);
    assert.equal(bolts.length, n);
    assert.ok(Math.abs(bolts[(n - 1) / 2].ang - aim) < 1e-9, 'the middle bolt down the middle lane');
    assert.equal(lord.pose, 'volley');
    p.y -= 40;
  }
}));

test('a Demon Lord killed mid-warning looses nothing, even from the monster that reuses his body', () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  p.devGod = true;
  for (const w of p.weapons) w.update = () => {};
  g.spawner.update = () => {};
  const lord = g.spawnBoss('demonlord', p.x + 90, p.y);
  Object.assign(lord, { spawnT: 0, cdT: 0, cd2: 99, cd3: 99 });
  lord.data.cd4 = 99;
  step(g, 1);
  assert.equal(lanesOf(g, lord).length, 5);
  const id = lord.id;
  g.killEnemy(lord);
  step(g, 1);
  const fresh = g.spawnEnemy('skeleton', p.x + 400, p.y + 300, {instant: true});
  assert.ok(fresh === lord && fresh.id !== id, 'the pool handed his body on');
  g.eshots.length = 0;
  step(g, 120);
  assert.equal(firebolts(g).length, 0, 'no firebolts');
  assert.equal(g.effects.filter((f) => f.o?.shape === 'line').length, 0, 'the lanes went with him');
}));

test('the warned fans come as often as before: Azgaroth’s every 4 s, the Pit Lord’s four in 15 s', () => gameCase((g) => {
  step(g, 2);
  const p = g.player;
  p.devGod = true;
  for (const w of p.weapons) w.update = () => {};
  g.spawner.update = () => {};
  const lord = g.spawnBoss('demonlord', p.x + 90, p.y);
  Object.assign(lord, { spawnT: 0, cdT: 0, cd2: 99, cd3: 99 });
  lord.data.cd4 = 99;
  const starts = [];
  for (let i = 0; i < 12 * 60; i++) {
    const was = lord.pose;
    step(g, 1);
    if (lord.pose === 'fanWind' && was !== 'fanWind') starts.push(lord.poseAt);
  }
  assert.equal(starts.length, 3, `three volleys in 12 s (${starts.map((t) => t.toFixed(2))})`);
  assert.ok(Math.abs(starts[1] - starts[0] - 4) < 2 / 60 && Math.abs(starts[2] - starts[1] - 4) < 2 / 60, 'one every 4 s, as before');
  lord.dead = true;
  step(g, 1);

  const pit = g.spawnBoss('pitlord', p.x + 90, p.y);
  Object.assign(pit, { spawnT: 0, cdT: 99, cd2: 99, cd3: 0 });
  pit.hp = pit.maxHp * 0.4;
  pit.data.mechT = 99;
  g.eshots.length = 0;
  step(g, 1);
  assert.equal(lanesOf(g, pit).length, 5, 'five lanes');
  assert.equal(firebolts(g).length, 0);
  let fans = 0, lanes = 0;
  const push = g.eshots.push.bind(g.eshots);
  g.eshots.push = (...shots) => {
    fans += shots.filter((s) => s.kind === 'firebolt').length;
    return push(...shots);
  };
  for (let i = 0; i < 15 * 60; i++) {
    const before = lanesOf(g, pit).length;
    step(g, 1);
    if (!before && lanesOf(g, pit).length) lanes++;
  }
  assert.equal(fans, 4 * 5, `four fans of five in 15 s (${fans} bolts)`);
  assert.ok(lanes >= 3, 'each warned');
}));

// Every boss tells his change of phase (the review of 22 November 2026; five of the eight turned in
// silence): his line, the horn, a shake and a ring in his colour, once, rolling no die; just over
// his kit's line he is still in his first phase (bosses.js PHASE_AT).
test('every boss tells his change of phase once, with a ring in his colour and no dice', async () => {
  const {PHASE_AT} = await mod('public/js/game/bosses.js');
  const {Ring} = await mod('public/js/game/effects.js');
  const {ENEMIES} = await mod('public/js/data/enemies.js');
  const said = { boneking: 'THE CROWN DOES NOT FALL!', lich: 'DEATH HAS MORE TO SHOW YOU.', butcher: 'NOW I AM ANGRY!' };
  for (const type of ['boneking', 'pharaoh', 'pitlord', 'lich', 'thornqueen', 'butcher', 'frostgiant']) gameCase((g) => {
    step(g, 2);
    const p = g.player, def = ENEMIES[type], kit = def.kit ?? type;
    const e = g.spawnBoss(type, p.x + 150, p.y);
    const hold = () => { e.cdT = e.cd2 = e.cd3 = 99; e.state = 'move'; };
    hold();
    e.hp = e.maxHp * (PHASE_AT[kit][0] + 0.01);
    e.ai(e, 1/60);
    assert.equal(e.phase, 0, `${type}: over the line, the first phase`);
    const rings = () => g.effects.filter((x) => x instanceof Ring && x.color === def.color).length;
    const count = (fn) => { const r = Math.random; let n = 0; Math.random = () => (n++, r()); try { fn(); } finally { Math.random = r; } return n; };
    hold();
    e.hp = e.maxHp * (PHASE_AT[kit][0] - 0.01);
    const before = rings(), trauma = g.trauma;
    const turning = count(() => e.ai(e, 1/60));
    assert.equal(e.phase, 1, `${type}: under it, the second`);
    assert.ok(e.data.enraged, type);
    assert.equal(rings(), before + 1, `${type}: one ring in his colour`);
    assert.equal(e.speech?.text, def.lines?.enrage ?? said[kit], `${type}: his line`);
    assert.ok(g.trauma > trauma, `${type}: a shake`);
    hold();
    const next = count(() => e.ai(e, 1/60));
    assert.equal(rings(), before + 1, `${type}: once`);
    assert.equal(turning, next, `${type}: the turn rolls no die of its own`);
  });
});
