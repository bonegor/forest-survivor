// Veteran and Elite, and armor. The user: "Armor upgrade - make them somehow more effective ...
// It should never go to completely zero ideally", then "add both, but make it so that it has a
// much bigger effect than right now, especially against late game units. Maybe 10% + min 1
// damage (but just denote that as armor +1). There should be some decay as well to how far armor
// can go. Like it can only stop 95% damage?", and "let us have veteran + normal. Elite is the current setup and normal is that all the monsters have
// their damage cause reduced by 50% and the number of ranged monsters spawn + wolver + any other
// monsters that lunges is reduced to 1/3 ... And ALL current damage effects vs heroes are halved."
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { Spawner, runMore, isFew, WAVE, waveAt, PACK_LEAST } from '../public/js/game/spawner.js';
import { armored, BASE_SPEED } from '../public/js/game/player.js';
import { NORMAL, VETERAN, ELITE, GAME_SPEED, HARDER, FOE_SPEED, CHAMPION_RATE, DIFFS, moveFor } from '../public/js/data/difficulty.js';
import { steadyRate, minuteMore, CROWD, VETERAN_CROWD, ELITE_CROWD } from '../public/js/shared/population.js';
import { monsterHp, nightHpScale, hpScale } from '../public/js/data/waves.js';
import { ENEMIES, CRYPT_LORD } from '../public/js/data/enemies.js';
import { MAPS } from '../public/js/data/maps.js';
import { mulberry32, fmtTime } from '../public/js/engine/util.js';
import { wrapText } from '../public/js/engine/font.js';
import { defaultProfile, metaBonuses, runReward, DIFF_GOLD, HERO_UNLOCK_TIME } from '../public/js/shared/profile.js';

function game(o = {}, seed = 7) {
  const oldRandom = Math.random;
  Math.random = mulberry32(seed);
  try {
    const g = new Game({ hero: 'archer', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, ...o });
    g.update(1 / 60); // the first frame builds what a blow looks up (the grid)
    return g;
  } finally {
    Math.random = oldRandom;
  }
}

test('a run plays the rules chosen for it; Ranked and the bots Elite', () => {
  assert.equal(game({ diff: 'medium' }).diff, VETERAN);
  assert.equal(game({ diff: 'hard' }).diff, ELITE);
  assert.equal(game().diff, ELITE, 'no choice: the game as it was tuned');
  assert.equal(game({ mode: 'ranked', diff: 'medium' }).diff, ELITE);
  assert.equal(game({ diff: 'medium' }).diffId, 'medium', 'what the run reports');
});

test('Normal allows a longer recovery after ordinary contact while warned boss attacks still land', () => {
  for (const [diff, grace] of [['easy', 0.34], ['medium', 0.22], ['hard', 0.22]]) {
    const g = game({ diff, hero: 'knight' }), p = g.player;
    const rat = g.spawnEnemy('rat', p.x + 30, p.y, { instant: true });
    assert.ok(p.hurt(3, rat) > 0);
    assert.equal(p.invuln, grace);
    assert.ok(p.hurt(3, null, 'a slam', 'the Bone King', 'warned') > 0);
    assert.equal(p.invuln, 0.22);
    assert.equal(p.graceT, 0);
  }
});

test('on Veteran every blow the hero takes is half what Elite deals, armor and all', () => {
  for (const [armor, amount] of [[0, 10], [0, 3], [3, 7], [12, 40], [0, 0.2]]) {
    const taken = {};
    for (const diff of ['hard', 'medium']) {
      const g = game({ diff }), p = g.player;
      p.armor = armor;
      taken[diff] = p.hurt(amount);
    }
    const vet = armored(amount * ELITE.dmg, armor);
    assert.equal(taken.hard, Math.max(1, Math.round(vet)), `Elite, ${amount} against ${armor} armor`);
    assert.equal(taken.medium, Math.max(1, Math.round(vet / 2)), `Veteran, ${amount} against ${armor} armor`);
  }
  // What a monster, its shots and a boss's blasts do all goes through Player.hurt.
  const g = game({ diff: 'medium' }), p = g.player, foe = g.spawnEnemy('skeleton', p.x + 3, p.y, { instant: true });
  const before = p.hp;
  for (let i = 0; i < 20 && p.hp === before; i++) g.update(1 / 60);
  assert.equal(before - p.hp, Math.round((foe.dmg * g.dmgScale * ELITE.dmg) / 2), 'a skeleton\'s blow, halved');
});

test('each point of armor takes a tenth off what is left of a blow, or 1 if that is more, never past 95%', () => {
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a}, not ${b}`);
  near(armored(100, 0), 100, 'no armor');
  near(armored(100, 1), 90, 'a point takes a tenth');
  near(armored(100, 5), 100 * 0.9 ** 5, 'five: a tenth of what is left, five times (41% in all)');
  near(armored(100, 10), 100 * 0.9 ** 10, 'ten: 65% in all, each point adding less');
  near(armored(8, 1), 7, 'a small blow loses 1 a point, more than its tenth');
  near(armored(13, 5), 13 * 0.9 ** 5, 'past the point where a tenth is more');
  near(armored(13, 10), 3, 'a small blow against much armor: a point each');
  near(armored(100, 40), 5, 'never more than 95% of a blow');
  near(armored(13, 20), 13 * 0.05, 'nor of a small one');
  // In play: what is left is rounded, never below 1, and halved again on Veteran.
  const g = game(), p = g.player;
  p.maxHp = p.hp = 500; // enough to take both blows
  p.armor = 5;
  assert.equal(p.hurt(30), Math.round(30 * ELITE.dmg * 0.9 ** 5), 'a late blow loses 41% to five points');
  p.invuln = 0;
  p.buffs.set('protection', { t: 9, max: 9 });
  p.ult = { type: 'whirlwind', t: 3 };
  p.armor = 1000;
  assert.equal(p.hurt(0.01), 1, 'a blow always lands');
});

test('an Armory rank of Armor shows as +1 armor, and is one point of it', () => {
  for (const rank of [0, 1, 5]) {
    const prof = { ...defaultProfile(), up: { armor: rank } };
    const g = new Game({ hero: 'archer', mode: 's15', meta: metaBonuses(prof), settings: { numbers: false } });
    assert.equal(g.player.armor, rank);
  }
});

test('on Veteran a third as many of the monsters that shoot or lunge come, in a horde half the size of Elite\'s', () => {
  assert.deepEqual(['cultist', 'wolf', 'orc', 'hellhound', 'skeleton', 'imp', 'spider', 'bat'].filter(isFew), ['cultist', 'wolf', 'orc', 'hellhound']);
  const share = (diff, phase) => {
    const g = game({ diff });
    const oldRandom = Math.random;
    Math.random = mulberry32(11);
    try {
      let n = 0;
      const N = 40000;
      for (let i = 0; i < N; i++) if (isFew(g.spawner.pickType(phase))) n++;
      return n / N;
    } finally {
      Math.random = oldRandom;
    }
  };
  // Minutes 4½, 9½, 12½ and 20 (the night's phase runs 1.4 to the minute until 15, then 0.9).
  for (const phase of [6.3, 13.3, 17.5, 25.5]) {
    const vet = share('hard', phase), normal = share('medium', phase);
    assert.ok(vet > 0.1, `phase ${phase}: some come on Elite (${vet})`);
    assert.ok(Math.abs(normal / vet - 1 / 3) < 0.03, `phase ${phase}: a third as many on Veteran (${normal} against ${vet})`);
  }
  // The packs of them too: the wolves at 9½ minutes, the hellhounds at 22½, a third of Veteran's
  // half-size pack. Swarms of others are just Veteran's half. (Fired at phase 10, both grown by the
  // same minute's 5%s, minuteMore.)
  for (const [ev, few] of [[{ type: 'pack', enemy: 'wolf', count: 8 }, true], [{ type: 'pack', enemy: 'hellhound', count: 10 }, true], [{ type: 'pack', enemy: 'goblin', count: 18 }, false]]) {
    const n = {};
    for (const diff of ['hard', 'medium']) {
      const g = game({ diff });
      let k = 0;
      g.spawnEnemy = () => (k++, null);
      g.spawner.fire(ev, 10);
      n[diff] = k;
    }
    assert.equal(n.hard, Math.round(ev.count * ELITE.horde * minuteMore(10)));
    assert.equal(n.medium, Math.round(ev.count * VETERAN.horde * (few ? 1 / 3 : 1) * minuteMore(10)),`${ev.enemy}: ${n.medium} against ${n.hard}`);
    assert.ok(Math.abs(VETERAN.horde / ELITE.horde - 1 / 2) < 1e-9, 'Veteran\'s swarms, rings and packs half Elite\'s');
  }
});

// Seconds on a run's clock after a real second of frames.
function clockSecond(g) {
  const t0 = g.time;
  for (let i = 0; i < 60; i++) g.update(1 / 60);
  return g.time - t0;
}

// What a spawn asks for, without spawning it.
function asks(g, fn) {
  const got = [];
  g.spawnEnemy = (type, x, y, o = {}) => (got.push({ type, ...o }), null);
  fn();
  return got;
}

// Every monster's health as a run on diff gives it, by the way it comes: the horde early and late,
// a pack, a champion (Stoneskin aside), the thief, a boss's summons, a boss, a crypt's lord and a
// Dungeon Run floor's guardian. less: the difficulty's health (hp and health) that many times
// smaller, as a round of tuning found it.
function healths(diff, less = 1) {
  const weaker = (g) => {
    if (less !== 1) g.diff = { ...g.diff, hp: g.diff.hp / less, health: g.diff.health / less };
    return g;
  };
  const g = weaker(game({ diff })), p = g.player, s = g.spawner;
  const elite = asks(g, () => s.spawnElite(10))[0];
  const hp = {
    horde: s.stats(10).hpMul,
    late: s.stats(25).hpMul,
    pack: asks(g, () => s.fire({ type: 'pack', enemy: 'goblin', count: 5 }, 10))[0].hpMul,
    champion: elite.hpMul / (elite.mod.id === 'stone' ? 1.4 : 1),
    thief: asks(g, () => s.spawnThief(10))[0].hpMul,
    summoned: asks(g, () => g.summonRing('skeleton', 1, 40))[0].hpMul,
  };
  delete g.spawnEnemy; // back to the game's own
  hp.boss = g.spawnBoss('boneking', p.x + 80, p.y, { sleeping: true }).maxHp;
  hp.lord = s.spawnLord(p.x - 80, p.y).maxHp;
  const d = weaker(game({ diff, mode: 'dungeon' }));
  hp.floor = d.spawnBoss(d.world.info.guardian, d.player.x + 80, d.player.y, { sleeping: true }).maxHp;
  return hp;
}

// The user (16 October 2026): "Veteran: monster health -70%".
test('on Veteran every monster has 70% less health than on Elite: the horde, champions, the thief, bosses and the crypts\' lords', () => {
  const tenth = (n, v, what) => assert.ok(Math.abs(n / v - 0.3) < 1e-9, `${what}: ${n} on Veteran, ${v} on Elite`);
  const hp = { hard: healths('hard'), medium: healths('medium') };
  for (const k of Object.keys(hp.hard)) tenth(hp.medium[k], hp.hard[k], k);
  assert.equal(hp.hard.floor, game({ mode: 'dungeon' }).world.guardian.maxHp, 'a floor\'s own guardian as counted');
  assert.equal(hp.hard.lord, 600 * HARDER * CRYPT_LORD.health, 'a lord on Elite includes the crypt-specific health multiplier');
  assert.ok(Math.abs(VETERAN.health / ELITE.health - 0.3) < 1e-12);
});

// The owner (20 October 2026): "difficulty is too easy. Increase monster health and damage by 20%."
test('the round of 20 October 2026: every monster on both difficulties has 20% more health and hits 20% harder', () => {
  const near = (a, b, what) => assert.ok(Math.abs(a / b - 1) < 1e-9, `${what}: ${a} against ${b}`);
  assert.equal(HARDER, 1.2);
  // On top of the rounds before it (difficulty.js TOUGHER, DEADLIER).
  near(ELITE.hp, 1.9 * 1.1 ** 3 * 1.2 * 1.1 ** 2 * 1.2, 'Elite\'s health');
  near(ELITE.dmg, 1.65 * 1.1 ** 2 * 1.2 * 1.1 * 1.2 * 1.1 ** 2 * 1.2, 'Elite\'s damage');
  near(VETERAN.hp, ELITE.hp * 0.3, 'Veteran\'s health: Elite\'s, 70% less');
  assert.equal(VETERAN.dmg, ELITE.dmg, 'Veteran\'s damage: Elite\'s (halved after armor: hurt)');
  // However a monster comes, its health takes it.
  for (const diff of ['hard', 'medium']) {
    const now = healths(diff), before = healths(diff, HARDER);
    for (const k of Object.keys(now)) near(now[k] / before[k], HARDER, `${diff}, ${k}`);
  }
  // Every blow the hero takes (a monster's, its shots', a boss's) goes through Player.hurt.
  for (const diff of ['hard', 'medium']) {
    const blow = (less) => {
      const g = game({ diff });
      if (less) g.diff = { ...g.diff, dmg: g.diff.dmg / HARDER };
      return g.player.hurt(1000);
    };
    assert.ok(Math.abs(blow(false) / blow(true) - HARDER) < 0.001, `${diff}: a blow 20% harder`);
  }
});

// A Holy Relic purges the horde on screen, but bosses, crypt lords and champions only take a
// heavy blow. On Veteran they have 70% less health, so the blow is 70% lighter too: a flat 200
// would take too large a share of a weakened crypt lord, there and in crypts with a relic among their boxes.
test('a Holy Relic leaves a crypt lord standing, the same share of it gone on Veteran as on Elite', () => {
  const share = {};
  for (const diff of ['medium', 'hard']) {
    const g = game({ diff }), p = g.player;
    for (const e of g.enemies) e.dead = true;
    const lord = g.spawner.spawnLord(p.x + 40, p.y);
    lord.spawnT = 0;
    const oldRandom = Math.random;
    Math.random = mulberry32(11);
    try {
      g.holyNova();
    } finally {
      Math.random = oldRandom;
    }
    assert.ok(!lord.dead && lord.hp > 0, `${diff}: the lord stands (${lord.hp} of ${lord.maxHp})`);
    share[diff] = 1 - lord.hp / lord.maxHp;
  }
  assert.ok(share.hard > 0.015 && share.hard < 0.025, `the same relic takes a smaller share of the tenfold stronger lord: ${share.hard}`);
  // (A blow lands as a whole number, so the shares differ by the rounding alone.)
  assert.ok(Math.abs(share.medium - share.hard) < 0.01, `the same share on Veteran: ${share.medium} against ${share.hard}`);
});

test('the gold a difficulty pays is the profile\'s alone, and its card says so', () => {
  for (const d of [NORMAL, VETERAN, ELITE]) {
    assert.equal(d.gold, undefined, `${d.name} keeps no gold of its own`);
    assert.ok(d.desc.endsWith(`Gold x${DIFF_GOLD[d.id]}.`), d.desc);
    const run = { mode: 's15', diff: d.id, victory: false, gold: 100 };
    assert.equal(runReward(run).collected, Math.round(100 * DIFF_GOLD[d.id]));
  }
});

// FH-9 of the 22 November 2026 review: the trial screen shows the line of the difficulty in focus
// under NORMAL, VETERAN, ELITE, and Veteran's, written against Elite ("70% less health, hit half as
// hard"), read as easier than Normal's. Each says how it differs from the one before it, in the
// three lines kept for it (ModeScreen.drawDifficulty: min(360, W - 28) - 8 wide), its gold last.
test("each difficulty's line tells it against the one before it, and fits its three lines", () => {
  assert.match(VETERAN.desc, /^Normal's monsters in a much bigger horde/);
  assert.match(ELITE.desc, /^The night at full strength/, 'the Ranked note quotes it');
  assert.match(ELITE.desc, /twice as hard/);
  assert.equal(ELITE.hurt / VETERAN.hurt, 2, 'blows twice as hard');
  assert.ok(ELITE.hp / VETERAN.hp > 3, 'over three times the health');
  assert.ok(VETERAN.pace > NORMAL.pace && VETERAN.horde > NORMAL.horde, 'Veteran: bigger and faster than Normal');
  assert.equal(VETERAN.hp, NORMAL.hp, "Normal's monsters");
  for (const W of [240, 320, 427, 480]) {
    for (const d of [NORMAL, VETERAN, ELITE]) assert.ok(wrapText(d.desc, Math.min(360, W - 28) - 8).length <= 3, `${W}: ${d.name}`);
  }
});

// The user (16 October 2026): the general game speed 20% up, on the 10% it was; then (20 October
// 2026) "let the game be 15% faster". Then (21 October 2026): "the clock was never to have been
// sped up. It was always about just hero / monsters being faster. 15 minutes should be 15 minutes".
test('the night is 15:00 of real time; the hero and the monsters walk about 52% faster than drawn', () => {
  assert.ok(Math.abs(GAME_SPEED - 1.518) < 1e-9);
  assert.ok(Math.abs(GAME_SPEED / (1.1 * 1.2) - 1.15) < 1e-9, '15% faster than the 1.32 it was');
  // A real second of frames moves a run's clock on one second, whoever plays it.
  const g = game(), ran = clockSecond(g);
  assert.ok(Math.abs(ran - 1) < 1e-9, `${ran} s on the clock`);
  assert.equal(g.duration, 15 * 60, 'the 15-minute night is 15 minutes');
  assert.equal(fmtTime(HERO_UNLOCK_TIME), '05:00', 'the next hero at 5:00 of real time');
  // Only walking is faster: the hero's speed is his base times GAME_SPEED on Elite.
  assert.equal(g.move, GAME_SPEED);
  const p = g.player;
  assert.ok(Math.abs(p.moveSpeed - BASE_SPEED * p.speedMul * GAME_SPEED) < 1e-9, `the hero walks ${p.moveSpeed.toFixed(1)} px/s`);
});

// The owner (21 October 2026): "reduce the speed on normal by 20%" ("just the normal"): how fast
// the hero and the monsters move, the clock as it is.
test('on Veteran the hero and the monsters walk 20% slower than on Elite; Elite and Ranked at the game\'s speed', () => {
  assert.equal(moveFor('s15', 'hard'), GAME_SPEED);
  assert.equal(moveFor('dungeon', 'hard'), GAME_SPEED);
  assert.ok(Math.abs(moveFor('s15', 'medium') - GAME_SPEED * 0.8) < 1e-12);
  assert.ok(Math.abs(moveFor('dungeon', 'medium') - GAME_SPEED * 0.8) < 1e-12);
  assert.equal(moveFor('ranked', 'medium'), GAME_SPEED, 'Ranked is always Elite');
  const n = game({ diff: 'medium' }), v = game({ diff: 'hard' });
  assert.ok(Math.abs(n.move - GAME_SPEED * 0.8) < 1e-12 && v.move === GAME_SPEED, 'a run walks at its difficulty\'s speed');
  assert.ok(Math.abs(n.player.moveSpeed / v.player.moveSpeed - 0.8) < 1e-9, 'the same hero 20% slower on Veteran');
  assert.ok(Math.abs(clockSecond(n) - 1) < 1e-9, 'a Veteran night keeps real time too');
  assert.equal(game({ mode: 'ranked', diff: 'medium' }).move, GAME_SPEED);
});

// The owner (20 October 2026): "the thing is even a bit too easy. Double the amount of monsters".
// Then again: "double the number of monsters on all difficulties". Then (21 October 2026): "Reduce
// the numbers of monsters on normal by 3 times what it is rn. Then veteran is double". Then, the
// same day: "Double the amount of monsters on all difficulties".
test('the horde is two thirds of those four times on Veteran and four thirds on Elite: the steady horde and the swarms, rings and packs', () => {
  assert.equal(CROWD, 4);
  assert.ok(Math.abs(VETERAN_CROWD - 2 / 3) < 1e-12 && Math.abs(ELITE_CROWD - 4 / 3) < 1e-12);
  const MORE = 1.1 * 1.1 * 1.2;
  for (const [d, share] of [[ELITE, 4 / 3], [VETERAN, 2 / 3]]) {
    assert.ok(Math.abs(d.spawn - 1.15 * MORE * 4 * share) < 1e-9, `${d.name}'s steady horde`);
    assert.ok(Math.abs(d.horde - MORE * 4 * share) < 1e-9, `${d.name}'s swarms, rings and packs`);
  }
});

// The owner (21 October 2026): "for every minute passed, increase the monster generation by 5%".
test('the horde grows by 5% of its first size every minute of the night: the steady horde and the timed swarms alike', () => {
  const phaseAt = (secs) => (secs / 60) * 1.4; // the 15-minute night's clock
  assert.equal(minuteMore(0), 1);
  assert.ok(Math.abs(minuteMore(phaseAt(10 * 60)) - 1.5) < 1e-9, 'half again at 10:00');
  assert.ok(Math.abs(minuteMore(phaseAt(15 * 60)) - 1.75) < 1e-9, '1.75 times at 15:00');
  const g = game({ diff: 'hard' });
  const pack = (phase) => asks(g, () => g.spawner.fire({ type: 'pack', enemy: 'goblin', count: 18 }, phase)).length;
  assert.equal(pack(phaseAt(10 * 60)), Math.round(18 * ELITE.horde * 1.5), 'a pack at 10:00 half again as big');
});

// The owner (21 October 2026): "on normal, reduce the speed of monsters by 10%".
test('on Veteran every monster walks 10% slower than the same monster on a run at the monsters\' full pace; Elite unchanged', () => {
  assert.equal(VETERAN.foePace, 0.9);
  assert.ok(ELITE.foePace === undefined || ELITE.foePace === 1, 'Elite at full pace');
  for (const diff of ['medium', 'hard']) {
    for (const type of ['skeleton', 'bat', 'boneking']) {
      const step = (foePace) => {
        const g = game({ diff });
        if (foePace !== undefined) g.diff = { ...g.diff, foePace };
        g.enemies.length = 0;
        const p = g.player;
        // The same dice for both (a bat flutters at random).
        const oldRandom = Math.random;
        Math.random = mulberry32(5);
        try {
          const e = g.spawnEnemy(type, p.x + 200, p.y, { instant: true, aware: true });
          assert.ok(e, `${type} spawned`);
          const x0 = e.x, y0 = e.y;
          e.update(1 / 60);
          return Math.hypot(e.x - x0, e.y - y0);
        } finally {
          Math.random = oldRandom;
        }
      };
      const full = step(1), as = step();
      assert.ok(full > 0, `${type} walks`);
      const want = diff === 'medium' ? 0.9 : 1;
      assert.ok(Math.abs(as / full - want) < 1e-6, `${diff} ${type}: ${as} against ${full}`);
    }
  }
});

test('a boss walks FOE_SPEED times his own speed and the champions\' timer runs at CHAMPION_RATE on every difficulty', () => {
  for (const diff of Object.keys(DIFFS)) {
    const g = game({ diff }), p = g.player, s = g.spawner;
    g.enemies.length = 0;
    const king = g.spawnEnemy('boneking', p.x + 200, p.y, { instant: true, aware: true });
    const x0 = king.x, y0 = king.y;
    king.update(1 / 60);
    const want = ENEMIES.boneking.spd * FOE_SPEED * g.move * (g.diff.foePace ?? 1) / 60;
    assert.ok(Math.abs(Math.hypot(king.x - x0, king.y - y0) - want) < 1e-9, `${diff}: the Bone King's step`);
    g.calm = 0;
    s.eliteT = 100;
    s.update(0.5);
    assert.ok(Math.abs(s.eliteT - (100 - 0.5 * CHAMPION_RATE)) < 1e-9, `${diff}: the champions' timer`);
  }
});

test("the Butcher's red line runs as far as his charge carries him, and his touch past it, on every difficulty", async () => {
  const { Telegraph } = await import('../public/js/game/effects.js');
  for (const diff of Object.keys(DIFFS)) {
    const g = game({ diff }), p = g.player;
    g.enemies.length = 0;
    const b = g.spawnEnemy('butcher', p.x + 150, p.y, { instant: true, aware: true });
    b.cdT = 0;
    b.cd2 = 99;
    b.update(1 / 60);
    assert.equal(b.state, 'aim', `${diff}: he aims`);
    const line = g.effects.find((f) => f instanceof Telegraph && f.o.shape === 'line');
    assert.ok(Number.isFinite(line.o.len), `${diff}: a red line of ${line.o.len} px`);
    for (let i = 0; i < 600 && b.state === 'aim'; i++) b.update(1 / 60);
    // How far the charge carries him, to within one frame's stride of it.
    const x0 = b.x, y0 = b.y;
    let stride = 0;
    for (let i = 0; i < 600 && b.state === 'dash'; i++) {
      const x = b.x, y = b.y;
      b.update(1 / 60);
      stride = Math.max(stride, Math.hypot(b.x - x, b.y - y));
    }
    const ran = Math.hypot(b.x - x0, b.y - y0), want = line.o.len - b.r - p.r;
    assert.ok(stride > 0 && Math.abs(ran - want) <= stride + 1e-9, `${diff}: charged ${ran.toFixed(1)} px of a ${want.toFixed(1)} px line`);
  }
});

test('the horde walks in four speed classes with a faster pace for bats and their map variants', async () => {
  const { hordePace, PACE_OF, NIGHTMARE_PACE } = await import('../public/js/game/enemies.js');
  const { ENEMIES, CRYPT_LORD_TYPES } = await import('../public/js/data/enemies.js');
  const { HEROES } = await import('../public/js/data/heroes.js');
  const knight = 70 * HEROES.knight.stats.speed;
  // A crypt's lords come only as lords (Spawner.spawnLord), which walk at their own pace (Enemy.update).
  const lords = [...CRYPT_LORD_TYPES, 'eanasir'];
  for (const [runner, flyer] of [['rat', 'bat'], ['scarab', 'vulture'], ['lemming', 'snowowl'], ['rabbit', 'bee'], ['cinderrat', 'flameskull']]) {
    assert.equal(hordePace(runner), knight);
    assert.equal(hordePace(flyer), hordePace(runner) * 1.18);
  }
  assert.ok(Math.abs(hordePace('rat') * NIGHTMARE_PACE - knight * 1.15 * 1.05) < 1e-9, 'a Nightmare’s 5% past three ranks of Swiftness');
  const order = ['rat', 'wolf', 'skeleton', 'zombie'].map((id) => hordePace(id));
  for (let i = 1; i < order.length; i++) assert.ok(order[i] < order[i - 1], 'each class slower than the last');
  assert.ok(Math.abs(hordePace('cultist') - hordePace('zombie') * 0.9) < 1e-9, 'the Cultist a tenth slower than its class');
  for (const [id, d] of Object.entries(ENEMIES)) {
    if (!(lords.includes(id) || d.boss || d.prop || d.ai === 'flee' || d.ai === 'static' || !d.spd)) assert.ok(PACE_OF[id], `${id} has a class`);
  }
  for (const id of lords) assert.equal(PACE_OF[id], undefined, `${id} is in no horde class`);
  for (const id of ['boneking', 'lich', 'thief']) assert.equal(hordePace(id), ENEMIES[id].spd);
  assert.equal(hordePace('skeletonarcher', { lord: true }), ENEMIES.skeletonarcher.spd);
  assert.ok(hordePace('thief') * FOE_SPEED <= 0.8 * 70 + 1e-9, 'the thief a fifth slower than the slowest hero');
});

// The owner (23 October 2026): Veteran becomes Elite, Normal becomes Veteran, "and there's a new,
// easier mode called normal ... half as many monsters as we do right now ... running 30% slower".
// Then: "reduce the number of monsters by half and slow down the monsters slightly more, by 10%".
test('Normal keeps small timed hordes and slower movement, with a sustained steady-rate boost', () => {
  assert.equal(game({ diff: 'easy' }).diff, NORMAL);
  assert.ok(Math.abs(NORMAL.spawn / VETERAN.spawn - 0.125) < 1e-12, 'the base before the sustained rate boost');
  assert.ok(Math.abs(NORMAL.horde / VETERAN.horde - 0.125) < 1e-12, 'an eighth of the swarms, rings and packs');
  assert.ok(Math.abs(NORMAL.foePace / VETERAN.foePace - 0.9) < 1e-12, 'the monsters 10% slower again');
  for (const k of ['hp', 'dmg', 'hurt', 'few', 'health', 'late', 'speed']) assert.equal(NORMAL[k], VETERAN[k], k);
  assert.ok(Math.abs(moveFor('s15', 'easy') - moveFor('s15', 'medium') * 0.85) < 1e-12, '15% slower than Veteran');
  const n = game({ diff: 'easy' }), v = game({ diff: 'medium' });
  assert.ok(Math.abs(n.player.moveSpeed / v.player.moveSpeed - 0.85) < 1e-9, 'the same hero 15% slower');
  assert.ok(Math.abs(clockSecond(n) - 1) < 1e-9, 'the clock in real time');
  assert.equal(moveFor('ranked', 'easy'), GAME_SPEED, 'Ranked is always Elite');
  assert.deepEqual([NORMAL.name, VETERAN.name, ELITE.name], ['Normal', 'Veteran', 'Elite']);
});

test('Nightmare doubles steady spawns and timed groups at 1:00 in Survival and Dungeon Run', () => {
  const swarm = { type: 'swarm', enemy: 'bat', count: 16 };
  for (const mode of ['s15', 'dungeon']) {
    const night = game({ mode, diff: 'hard', nightmare: true });
    const elite = game({ mode, diff: 'hard' });
    const normal = game({ mode, diff: 'easy', nightmare: true });
    const plain = game({ mode, diff: 'easy' });
    for (const [time, doubling] of [[59.99, 1], [60, 2]]) {
      for (const g of [night, elite, normal, plain]) g.time = time;
      const label = `${mode} at ${time}s`;
      // Nightmare multiplies the full Elite budget, even in the first two
      // minutes that get a gradual start on the ordinary Elite dungeon.
      const rate = steadyRate(night.phase, ELITE, mode) * runMore(elite) * waveAt(elite.spawner.waveClock) * 3 * doubling;
      const s = night.spawner;
      assert.ok(Math.abs(s.waveRate(night.phase) - rate) < 1e-10, label);
      assert.equal(normal.spawner.waveRate(normal.phase), plain.spawner.waveRate(plain.phase), label);

      // Use the live budget loop with fixed placement and single-monster spawns.
      let steady = 0;
      night.calm = s.acc = s.owed = 0;
      s.eliteT = s.thiefT = s.propT = s.shrineT = s.joltT = Infinity;
      s._events = [];
      s.pickType = () => 'rat';
      night.world.spawnPoint = () => ({ x: night.player.x + 300, y: night.player.y });
      night.spawnEnemy = () => { steady++; return {}; };
      for (let i = 0; i < 60; i++) s.update(1 / 60);
      assert.equal(steady, Math.floor(rate), label);

      const beforeDoubling = Math.round(swarm.count * ELITE.horde * (minuteMore(night.phase) * 3));
      assert.equal(asks(night, () => s.fire(swarm, night.phase)).length, beforeDoubling * doubling, label);
      assert.equal(
        asks(normal, () => normal.spawner.fire(swarm, normal.phase)).length,
        asks(plain, () => plain.spawner.fire(swarm, plain.phase)).length,
        label,
      );
    }
  }
});

test('Normal triples its former steady rate for the whole run, including waves and every map', () => {
  for (const map of Object.values(MAPS)) for (const mode of ['s15', 'dungeon']) {
    const g = { diff: NORMAL, mode, map, time: 0, skulls: 0, nightmare: false };
    const s = new Spawner(g);
    for (const minute of [0, 0.875, 3, 5, 8.99, 9, 10, 13, 14.9]) {
      g.time = minute * 60;
      const boosted = s.waveRate(minute * 1.4);
      g.diff = { ...NORMAL, steadyMore: 1 };
      const before = s.waveRate(minute * 1.4);
      g.diff = NORMAL;
      assert.ok(Math.abs(boosted / before - 3) < 1e-12, `${map.id}/${mode}/${minute}: boost stays threefold`);
    }
  }
  assert.equal(VETERAN.steadyMore, undefined, 'Veteran does not get the boost');
  assert.equal(ELITE.steadyMore, undefined, 'Elite and Ranked do not get the boost');
});

test('Normal starts with no burst and accumulates its boosted steady spawns; other difficulties keep their head start', () => {
  const g = game({ diff: 'easy', map: 'forest' }), s = g.spawner;
  let came = 0;
  g.calm = 0;
  g.time = 0;
  g.spawnEnemy = () => { came++; return {}; };
  g.world.spawnPoint = () => ({ x: g.player.x + 300, y: g.player.y });
  s.pickType = () => 'rat'; // one monster per budget unit
  s._events = [];
  s.acc = 0;
  s.owed = null;
  s.eliteT = s.thiefT = s.propT = s.shrineT = s.joltT = Infinity;
  s.update(1 / 60);
  assert.equal(came, 0, 'no opening pack on the first spawning frame');
  for (let i = 1; i < 600; i++) s.update(1 / 60);
  assert.equal(came, Math.floor(s.rate(0) * 10), 'ten seconds deliver only the rate budget, with no prepaid burst');
  assert.ok(came >= 12, 'the increased starting rate is active immediately');

  g.time = 5 * 60;
  s.resetForFloor(g.phase);
  s.bossIdx = g.map.bosses.length; // this fixture measures steady spawns, not the overdue boss
  s.acc = 0;
  const before = came;
  s.update(1 / 60);
  assert.equal(came, before, 'a later floor also begins without a prepaid burst on Normal');

  for (const diff of ['medium', 'hard']) {
    const other = game({ diff });
    let sent = 0;
    other.calm = 0;
    other.spawnEnemy = () => { sent++; return {}; };
    other.world.spawnPoint = () => ({ x: other.player.x + 300, y: other.player.y });
    other.spawner.acc = 0;
    other.spawner.pickType = () => 'rat';
    other.spawner.update(1 / 60);
    assert.ok(sent > 1, `${diff}: its opening burst is preserved`);
  }
});

// The horde pays its map's experience (data/maps.js foe xp) on every difficulty, through every
// spawn path, so Normal's opening rats and bats drop blue gems too. Packs have a minimum size.
test('the horde pays its map\'s experience on every difficulty; champions, crypts and bosses as ever; a pack is at least PACK_LEAST', () => {
  for (const diff of ['easy', 'medium']) {
    const g = game({ diff }), p = g.player, s = g.spawner, k = g.map.foe.xp;
    assert.equal(asks(g, () => s.fire({ type: 'swarm', enemy: 'bat', count: 4 }, 5))[0].xpMul, k, `${diff}: a swarm's`);
    const steady = asks(g, () => {
      s.acc = 0;
      s.owed = 3;
      s.update(1 / 60);
    }).find((o) => o.steady);
    assert.equal(steady.xpMul, k, `${diff}: the steady horde's`);
    assert.equal(asks(g, () => s.spawnElite(10))[0].xpMul, undefined, `${diff}: a champion's as ever`);
    assert.deepEqual(Object.keys(s.stats(5)), ['hpMul'], `${diff}: a crypt's packs take their health alone (stats), so their base experience`);
    delete g.spawnEnemy; // back to the game's own
    assert.equal(g.spawnEnemy('skeleton', p.x + 60, p.y, { instant: true, xpMul: k }).xp, 2 * k, `${diff}: a skeleton's 2, times ${k}`);
    assert.equal(g.spawnBoss('boneking', p.x + 80, p.y, { sleeping: true }).xp, ENEMIES.boneking.xp, `${diff}: a boss's as ever`);
    // A horde slime's slimelets pay as it does.
    const slime = g.spawnEnemy('slime', p.x + 60, p.y, { instant: true, xpMul: k });
    assert.deepEqual(asks(g, () => g.killEnemy(slime)).map((o) => [o.type, o.xpMul]), [['slimelet', k], ['slimelet', k]], `${diff}: its slimelets times ${k}`);
  }
  // Fired at 9½ minutes: Normal's wolves, an eighth of Veteran's third, were round(2.47) = 2.
  const n = game({ diff: 'easy' });
  assert.equal(asks(n, () => n.spawner.fire({ type: 'pack', enemy: 'wolf', count: 8 }, 13.3)).length, PACK_LEAST);
});

test('only the first Elite dungeon floor opens gradually and pays extra XP for its steady stream', () => {
  for (const [diff, nightmare, floor, gradual] of [
    ['easy', false, 1, false], ['medium', false, 1, false], ['hard', true, 1, false],
    ['hard', false, 1, true], ['hard', false, 2, false], ['hard', false, 3, false],
  ]) {
    const g = game({ mode: 'dungeon', diff, nightmare });
    if (floor > 1) g.enterFloor(floor);
    const sp = g.spawner;
    sp.acc = 0;
    sp.pickType = () => 'rat';
    g.world.spawnPoint = () => ({ x: 0, y: 0 });
    assert.equal(sp.initialOwed(g.phase) === 0, gradual || diff === 'easy');
    for (const t of [0, 60, 120, 150]) {
      g.time = t;
      const share = gradual ? 0.125 + 0.875 * Math.min(1, t / 120) ** 3 : 1;
      const full = steadyRate(g.phase, g.diff, 'dungeon') * runMore(g);
      assert.ok(Math.abs(sp.rate(g.phase) - full * share) < 1e-10);
      sp.owed = 1;
      const rat = asks(g, () => sp.update(1 / 60)).find(spawn => spawn.steady);
      assert.equal(rat.xpMul, g.map.foe.xp * Math.min(3, 1 / share));
    }
  }
});

test('Unlimited Survival builds to the full Elite stream over two minutes without an opening backlog', () => {
  const endless = game({ mode: 'ranked', diff: 'easy' });
  const elite = game({ mode: 's15', map: 'forest', diff: 'hard' });
  const sp = endless.spawner;
  assert.equal(endless.diff, ELITE);
  assert.equal(sp.initialOwed(0), 0);
  assert.ok(elite.spawner.initialOwed(0) > 0);
  sp.acc = 0;
  sp.pickType = () => 'rat';
  endless.world.spawnPoint = () => ({ x: 0, y: 0 });
  for (const t of [0, 15, 60, 90, 119.99, 120, 600]) {
    endless.time = elite.time = t;
    const phase = endless.phase, share = 0.125 + 0.875 * Math.min(1, t / 120) ** 3;
    const full = elite.spawner.rate(phase);
    assert.ok(Math.abs(sp.rate(phase) - full * share) < 1e-10);
    assert.equal(sp.stats(phase).hpMul, elite.spawner.stats(phase).hpMul);
    sp.owed = 1;
    const rat = asks(endless, () => sp.update(1 / 60)).find(spawn => spawn.steady);
    assert.equal(rat.xpMul, endless.map.foe.xp * Math.min(3, 1 / share));
    assert.ok(sp.rate(phase) * rat.xpMul <= full * endless.map.foe.xp + 1e-9);
  }
});

test('Ranked\'s monsters follow the night\'s health to dawn, then grow on from there', () => {
  for (const ph of [0, 6.3, 12.6, 21]) assert.equal(monsterHp(ph, 'ranked'), nightHpScale(ph), `phase ${ph}`);
  assert.ok(Math.abs(monsterHp(30, 'ranked') / monsterHp(21, 'ranked') - hpScale(30) / hpScale(21)) < 1e-9, 'past dawn at hpScale\'s rate');
  assert.ok(monsterHp(21.5, 'ranked') > monsterHp(21, 'ranked'), 'and still growing');
  assert.equal(monsterHp(10, 'dungeon'), hpScale(10), 'the Dungeon keeps hpScale');
  assert.equal(monsterHp(10, 's15'), nightHpScale(10));
  const r = game({ mode: 'ranked' });
  assert.ok(Math.abs(r.spawner.stats(25).hpMul / (monsterHp(25, 'ranked') * ELITE.hp) - 1) < 1e-12, 'its horde takes it');
  r.time = 900;
  assert.equal(r.dmgScale, 3);
  r.time += 0.01;
  assert.ok(r.dmgScale > 3 && r.dmgScale < 3.001, 'its damage keeps climbing from the dawn value');
});

test('Survival and Ranked add a fixed amount to horde health and damage each minute through dawn', () => {
  for (const mode of ['s15', 'ranked']) {
    const g = game({ mode });
    for (const minute of [0, 0.5, 1, 2, 5, 9.99, 10, 10.01, 12, 15]) {
      g.time = minute * 60;
      const e = g.spawnEnemy('skeleton', 0, 0, { ...g.spawner.stats(g.phase), instant: true });
      const wantHp = ENEMIES.skeleton.hp * g.diff.hp * g.map.foe.hp * (1 + 0.8 * minute);
      assert.ok(Math.abs(e.maxHp - wantHp) < 1e-9, `${mode} at ${minute}: expected ${wantHp} HP`);
      assert.ok(Math.abs(g.dmgScale - (1 + 2 * minute / 15)) < 1e-9, `${mode} at ${minute}: damage`);
    }
  }
});
