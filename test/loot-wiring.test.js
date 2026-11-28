// The loot layer's hooks in the hot files (27 November 2026; SPEC section 10, loot-wiring): a
// craft acts at the two places every weapon's strength already passes, Weapon.recompute for its
// shape and Game.hitEnemy for its blows, and nowhere else. A weapon without a craft has no mods,
// and neither hook is reached for it, so it computes, deals and rolls exactly what it always did
// (frame rules A3 and B1). The run's Loot is made with the game and rolls nothing, and the stall's
// own clock and its walk-up roll nothing either, a potion on the belt or not (A7).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { heroStats } from '../public/js/game/weapons.js';
import { exposed } from '../public/js/game/reactions.js';
import { Loot } from '../public/js/game/loot/loot.js';
import { modsOf } from '../public/js/game/loot/forge.js';
import { STALL } from '../public/js/game/stall.js';
import { AFFIXES, POWERS, itemisable, legalAffixes } from '../public/js/data/loot.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../public/js/data/weapons.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// A seeded Knight's night with no horde, who cannot fall (the pattern of test/signature-weapons.test.js).
function gameCase(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(41);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// A foe that stands still and cannot die of the blows dealt here.
function foe(g, dx, dy = 0) {
  const e = g.spawnEnemy('zombie', g.player.x + dx, g.player.y + dy, { instant: true, hpMul: 1e5 });
  e.spd = 0;
  e.dormant = false;
  return e;
}

// A craft's mods as the forge makes them (forge.js modsOf): one affix at a tier, or one power.
const affixMods = (a, t = 3) => modsOf({ q: 1, affixes: [{ a, t }], power: null });
const powerMods = (power) => modsOf({ q: 3, affixes: [], power });
// Every key of the mods, each 0: a craft that gives nothing.
const zeroMods = () => modsOf({ q: 1, affixes: [], power: null });

// The shape affixes, each by the key of the weapon's stats it changes (game/loot/mods.js applyMods).
const SHAPE = ['cd', 'area', 'speed', 'dur'];
const shaped = (s, a, v) => (a === 'cd' ? Math.max(0.08, s.cd * (1 - v)) : s[a] * (1 + v));

// A blow's damage, rounded by hitEnemy, against a figure worked out unrounded: within the two roundings.
function near(actual, expected, what) {
  assert.ok(Math.abs(actual - expected) <= 1.5, `${what}: ${actual} against ${expected}`);
}

test('the run\'s Loot is made without a die, and holds nothing yet', () => gameCase((g) => {
  assert.ok(g.loot instanceof Loot, 'every Game has its loot');
  const random = Math.random;
  Math.random = () => {
    throw new Error('new Loot(g) rolled a die');
  };
  let made;
  try {
    made = new Loot(g);
  } finally {
    Math.random = random;
  }
  assert.deepEqual([made.pack.length, made.potions, made.visits, made.visit, made.any], [0, 0, 0, null, false]);
  assert.deepEqual([g.loot.pack.length, g.loot.potions, g.loot.visits, g.loot.any], [0, 0, 0, false]);
}));

test('a weapon without a craft has no mods and its stats are heroStats, at levels 1, 4 and 8; all-zero mods change nothing', () => gameCase((g, p) => {
  const zero = zeroMods();
  assert.ok(Object.values(zero).length >= 10 && Object.values(zero).every((v) => v === 0), 'every key of the mods, each 0');
  for (const [id, def] of Object.entries(WEAPONS)) {
    for (const lv of [1, 4, MAX_WEAPON_LEVEL]) {
      p.weapons.length = 0;
      const w = g.addWeapon(id, lv);
      const at = `${id} at level ${lv}`;
      assert.equal(w.mods ?? null, null, `${at}: no mods as made`);
      assert.equal(w.loot ?? null, null, `${at}: no craft as made`);
      assert.deepEqual(w.s, heroStats(def, w.effectiveRank(), p), `${at}: as heroStats works it out`);
      w.mods = zeroMods();
      w.recompute();
      assert.deepEqual(w.s, heroStats(def, w.effectiveRank(), p), `${at}: all-zero mods change nothing`);
      w.mods = null;
      w.recompute();
      assert.deepEqual(w.s, heroStats(def, w.effectiveRank(), p), `${at}: and with them taken off again`);
    }
  }
}));

test('each legal shape affix changes its stat, at level 1 and on the evolution it rides through', () => gameCase((g, p) => {
  let checked = 0;
  for (const id of Object.keys(WEAPONS).filter(itemisable)) {
    for (const a of legalAffixes(id).filter((x) => SHAPE.includes(x))) {
      const v = AFFIXES[a].v[2], mods = affixMods(a);
      assert.equal(mods[a], v, `${id} ${a}: the tier III value in the mods`);
      p.weapons.length = 0;
      const plain = { ...g.addWeapon(id, 1).s };
      p.weapons.length = 0;
      const w = g.addWeapon(id, 1);
      w.mods = mods;
      w.recompute();
      assert.notEqual(w.s[a], plain[a], `${id} ${a}: changed at level 1`);
      assert.equal(w.s[a], shaped(plain, a, v), `${id} ${a}: by its value`);
      assert.deepEqual({ ...w.s, [a]: plain[a] }, plain, `${id} ${a}: nothing else at level 1`);
      w.level = MAX_WEAPON_LEVEL;
      assert.equal(w.evolve(), true, `${id} evolves`);
      assert.equal(w.mods, mods, `${id} ${a}: the craft rides through the evolution`);
      const evo = heroStats(w.def, w.effectiveRank(), p);
      assert.notEqual(w.s[a], evo[a], `${id} ${a}: changed on ${w.id}`);
      assert.equal(w.s[a], shaped(evo, a, v), `${id} ${a}: by its value on ${w.id}`);
      assert.deepEqual({ ...w.s, [a]: evo[a] }, evo, `${id} ${a}: nothing else on ${w.id}`);
      checked++;
    }
  }
  assert.ok(checked > 40, `every shape affix of every itemisable weapon (${checked})`);
}));

test('hitEnemy: a weapon without mods and one with all-zero mods deal the same blows and roll the same dice', () => gameCase((g, p) => {
  const w = p.weapons[0];
  assert.equal(w.mods ?? null, null);
  Math.random = () => 0.5;
  const a = foe(g, 60), b = foe(g, -60);
  assert.equal(a.maxHp, b.maxHp);
  // A fixed sequence that crits now and then (the Knight's 5%) and spreads the rest, counted.
  const SEQ = [0.02, 0.5, 0.97, 0.31, 0.04, 0.74, 0.11, 0.88, 0.45, 0.63, 0.01, 0.29];
  const blows = [{ kb: 0 }, { kb: 0, tick: true, noCrit: true }, { kb: 0, raw: true }, { kb: 0, crit: 0.1 }];
  const deal = (e) => {
    let n = 0;
    Math.random = () => SEQ[n++ % SEQ.length];
    const dealt = [];
    for (let round = 0; round < 4; round++) for (const o of blows) dealt.push(g.hitEnemy(e, 137, { ...o, w }));
    return { dealt, n, hp: e.hp };
  };
  const plain = deal(a);
  w.mods = zeroMods();
  const zero = deal(b);
  w.mods = null;
  assert.deepEqual(zero.dealt, plain.dealt, 'the same blows');
  assert.equal(zero.n, plain.n, 'the same count of dice');
  assert.equal(zero.hp, plain.hp);
  assert.ok(plain.n > 0 && plain.dealt.every((d) => d > 0));
}));

test('hitEnemy with every die at its middle: the damage affix, a DoT tick and a raw blow', () => gameCase((g, p) => {
  const w = p.weapons[0], D = 10000;
  Math.random = () => 0.5;
  const v = AFFIXES.dmg.v[1];
  const pair = (o) => {
    const a = foe(g, 60), b = foe(g, -60);
    w.mods = null;
    const plain = g.hitEnemy(a, D, { kb: 0, ...o, w });
    w.mods = affixMods('dmg', 2);
    const crafted = g.hitEnemy(b, D, { kb: 0, ...o, w });
    w.mods = null;
    return [plain, crafted];
  };
  assert.equal(affixMods('dmg', 2).dmg, v);
  const [plain, crafted] = pair({});
  near(crafted, plain * (1 + v), 'a blow, Mighty II');
  assert.ok(crafted > plain);
  const [tick, tickCrafted] = pair({ tick: true, noCrit: true });
  near(tickCrafted, tick * (1 + v), 'a tick of damage over time is the weapon\'s blow too');
  assert.ok(tickCrafted > tick);
  const [raw, rawCrafted] = pair({ raw: true });
  assert.equal(rawCrafted, raw, 'a blow reckoned in full is dealt as it is');
}));

test('hitEnemy: Lordsbane only on a champion, a lord and a boss', () => gameCase((g, p) => {
  const w = p.weapons[0], D = 10000, v = AFFIXES.bane.v[2];
  Math.random = () => 0.5;
  for (const flag of [null, 'elite', 'lord', 'boss']) {
    const a = foe(g, 60), b = foe(g, -60);
    if (flag) a[flag] = b[flag] = true;
    w.mods = null;
    const plain = g.hitEnemy(a, D, { kb: 0, w });
    w.mods = affixMods('bane', 3);
    const crafted = g.hitEnemy(b, D, { kb: 0, w });
    w.mods = null;
    if (flag) near(crafted, plain * (1 + v), `Lordsbane III on a foe with ${flag}`);
    else assert.equal(crafted, plain, 'nothing more on a common foe');
  }
}));

test('hitEnemy: Right of Rejection under 30% health, First Quality at full health', () => gameCase((g, p) => {
  const w = p.weapons[0], D = 10000;
  Math.random = () => 0.5;
  const pair = (mods, share) => {
    const a = foe(g, 60), b = foe(g, -60);
    for (const e of [a, b]) e.hp = share === 1 ? e.maxHp : Math.floor(e.maxHp * share);
    w.mods = null;
    const plain = g.hitEnemy(a, D, { kb: 0, w });
    w.mods = mods;
    const crafted = g.hitEnemy(b, D, { kb: 0, w });
    w.mods = null;
    return [plain, crafted];
  };
  const cull = POWERS.reject.mods.cull, first = POWERS.first.mods.first;
  assert.equal(powerMods('reject').cull, cull);
  assert.equal(powerMods('first').first, first);
  let [plain, crafted] = pair(powerMods('reject'), 0.2);
  near(crafted, plain * (1 + cull), 'Right of Rejection on a foe at 20%');
  [plain, crafted] = pair(powerMods('reject'), 0.5);
  assert.equal(crafted, plain, 'nothing on one at half its health');
  [plain, crafted] = pair(powerMods('first'), 1);
  near(crafted, plain * (1 + first), 'First Quality on a foe at full health');
  [plain, crafted] = pair(powerMods('first'), 0.999);
  assert.equal(crafted, plain, 'nothing once it is hurt');
  // A foe struck once is no longer at full health: First Quality's second blow is a plain one.
  const e = foe(g, 0, 60), f = foe(g, 0, -60);
  w.mods = powerMods('first');
  const opened = g.hitEnemy(e, D, { kb: 0, w }), again = g.hitEnemy(e, D, { kb: 0, w });
  w.mods = null;
  const plainBlow = g.hitEnemy(f, D, { kb: 0, w });
  assert.ok(opened > again);
  assert.equal(again, plainBlow);
}));

test('hitEnemy: with the die just above his crit chance only the Keen affix crits, on the one roll he makes', () => gameCase((g, p) => {
  const w = p.weapons[0], D = 10000;
  Math.random = () => 0.5;
  const a = foe(g, 60), b = foe(g, -60);
  const add = AFFIXES.crit.v[0];
  assert.equal(affixMods('crit', 1).crit, add);
  const r = p.crit + exposed(a) + add / 2;
  assert.ok(r > p.crit && r < 1);
  Math.random = () => r;
  w.mods = null;
  const plain = g.hitEnemy(a, D, { kb: 0, w });
  w.mods = affixMods('crit', 1);
  const crafted = g.hitEnemy(b, D, { kb: 0, w });
  w.mods = null;
  assert.ok(Math.abs(crafted / plain - p.critMult) < 0.01, `a crit with Keen I alone: ${crafted} against ${plain}`);
}));

test('the stall sets up and is walked up to without a die, a potion on the belt or not', () => gameCase((g, p) => {
  p.hp = p.maxHp;
  assert.equal(g.loot.tuck(), true, 'a potion walked over at full health is tucked');
  assert.equal(g.loot.potions, 1);
  g.time = STALL.first;
  let rolled = 0;
  const random = Math.random;
  Math.random = () => (rolled++, random());
  try {
    g.stallTick();
    g.takeStall();
  } finally {
    Math.random = random;
  }
  assert.equal(rolled, 0, 'no die rolled by stallTick or takeStall');
  assert.ok(g.stall, 'the stall stands');
  const entry = g.trophyQueue.at(-1);
  assert.equal(entry.title, 'MERCHANT');
  assert.deepEqual(entry.cards, g.stallCards(), "its cards are the stall's wares, as ever");
  assert.equal(g.loot.visit, null, 'and no stock is rolled before the shop opens');
  assert.equal(g.loot.potions, 1, 'the belt as it was');
}));
