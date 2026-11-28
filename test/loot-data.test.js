// The loot layer's tables (data/loot.js) and the two places a craft acts (game/loot/mods.js), as
// SPEC section 10 asks of them: which weapons can be items and what each may roll, the powers'
// terms, the odds, the forged words, and the arithmetic of applyMods, hitMul and modsOf. A new
// weapon without a FIT row fails here on purpose, so that someone reads its kind and decides.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { WEAPONS, statsAt } from '../public/js/data/weapons.js';
import { SIGNATURES } from '../public/js/expansion/signatures.js';
import {
  LOOT, ODDS, AFFIX_IDS, AFFIXES, POWER_IDS, POWERS, NO_FIRST, FIT, FORGED,
  fitOf, itemisable, legalAffixes, legalPowers,
} from '../public/js/data/loot.js';
import { applyMods, hitMul } from '../public/js/game/loot/mods.js';
import { modsOf, plainItem } from '../public/js/game/loot/forge.js';

// The recruits' signature weapons, by their weapon ids (SIGNATURES is keyed by the hero's id).
const RECRUIT_WEAPONS = Object.values(SIGNATURES).map((s) => s.id);
// The flags that name a stat Weapon.recompute changes.
const SHAPE = ['cd', 'area', 'speed', 'dur'];
// A craft's figures with every key at 0, and one or more keys set: what modsOf hands the hooks.
const ZERO = { dmg: 0, bane: 0, crit: 0, cull: 0, first: 0, area: 0, cd: 0, speed: 0, dur: 0, amount: 0 };
const mods = (o = {}) => ({ ...ZERO, ...o });

test('every base weapon that is not special has a FIT row, nothing else has, and every row is a weapon id', () => {
  for (const [id, def] of Object.entries(WEAPONS)) {
    if (!def.evolved && !def.special) {
      assert.equal(typeof FIT[id], 'string', `${id} needs a FIT row`);
      assert.ok(itemisable(id), `${id} can be an item`);
    } else {
      assert.ok(!(id in FIT), `${id} is evolved or special and has no row`);
      assert.ok(!itemisable(id), `${id} is never an item`);
    }
  }
  for (const id of Object.keys(FIT)) assert.ok(id in WEAPONS, `${id} is a key of WEAPONS`);
  // The recruits' rows are their weapons' ids, never their heroes'.
  assert.equal(RECRUIT_WEAPONS.length, 13);
  for (const s of Object.values(SIGNATURES)) assert.equal(typeof FIT[s.id], 'string', s.id);
  for (const hero of Object.keys(SIGNATURES)) assert.ok(!(hero in FIT), `${hero} is a hero, not a weapon`);
  assert.equal(typeof FIT.footman_linebreaker, 'string');
});

test('each row names only known flags, has three legal affixes or more and at least one legal power', () => {
  const flags = new Set([...AFFIX_IDS.map((a) => AFFIXES[a].flag), 'echo']);
  for (const id of Object.keys(FIT)) {
    for (const f of fitOf(id)) assert.ok(flags.has(f), `${id}: unknown flag ${f}`);
    assert.ok(legalAffixes(id).length >= 3, `${id}: three legal affixes`);
    assert.ok(legalPowers(id).length >= 1, `${id}: a legal power`);
    // The affixes come in AFFIX_IDS' order, each one's flag in the row.
    const legal = legalAffixes(id);
    assert.deepEqual(legal, AFFIX_IDS.filter((a) => legal.includes(a)), `${id}: in AFFIX_IDS order`);
    for (const a of legal) assert.ok(fitOf(id).has(AFFIXES[a].flag), `${id}: ${a}`);
  }
  // Lordsbane rides on the damage flag.
  assert.equal(AFFIXES.bane.flag, 'dmg');
});

test('every cd, area, speed and dur flag is a stat of the weapon and of its evolution', () => {
  for (const id of Object.keys(FIT)) {
    const def = WEAPONS[id];
    assert.ok(def.evo && WEAPONS[def.evo.into], `${id} evolves into a weapon`);
    const evo = WEAPONS[def.evo.into];
    for (const f of SHAPE) {
      if (!fitOf(id).has(f)) continue;
      assert.ok(f in def.base, `${id}: ${f} is in its base`);
      assert.ok(f in evo.base, `${id}: ${f} is in ${def.evo.into}'s base`);
    }
  }
});

test('the read-site exclusions stand by name', () => {
  const lacks = (id, ...flags) => {
    for (const f of flags) assert.ok(!fitOf(id).has(f), `${id} has no ${f}`);
  };
  lacks('fireball', 'speed');
  lacks('frost', 'area');
  lacks('hollow', 'dur');
  lacks('scythe', 'speed');
  lacks('blades', 'cd', 'dur');
  lacks('roots', 'speed', 'dur');
  for (const id of RECRUIT_WEAPONS) lacks(id, 'area');
  lacks('hex', 'dmg', 'crit');
  for (const id of ['miasma', 'hook', 'leech', 'spores']) lacks(id, 'crit');
  // Without the damage flag hex rolls neither prefix that changes a blow, nor Lordsbane.
  assert.deepEqual(legalAffixes('hex'), ['cd', 'area', 'dur']);
});

test('The Second Messenger only where the weapon holds three or more at level 8', () => {
  for (const id of Object.keys(FIT)) {
    if (!fitOf(id).has('echo')) continue;
    assert.ok((statsAt(WEAPONS[id], 8).amount || 0) >= 3, `${id}: echo needs amount 3 at level 8`);
  }
  for (const id of Object.keys(FIT)) {
    if (legalPowers(id).includes('echo')) assert.ok(fitOf(id).has('echo'), id);
  }
});

test('First Quality is shut out of the ticking weapons, which keep a power; Puffcap Spores may roll it', () => {
  assert.deepEqual([...NO_FIRST].sort(), ['aura', 'caltrops', 'flask', 'lantern', 'leech', 'miasma']);
  for (const id of NO_FIRST) {
    assert.ok(id in FIT, id);
    assert.ok(!legalPowers(id).includes('first'), `${id}: no First Quality`);
    assert.ok(legalPowers(id).length >= 1, `${id}: still a power`);
  }
  assert.ok(legalPowers('spores').includes('first'));
});

test('a power that shuts an affix out is legal only where three legal affixes are left without it', () => {
  assert.equal(POWERS.delay.not, 'cd');
  assert.equal(POWERS.complaint.not, 'bane');
  assert.deepEqual(POWER_IDS, Object.keys(POWERS));
  for (const pid of POWER_IDS) {
    const not = POWERS[pid].not;
    if (!not) continue;
    for (const id of Object.keys(FIT)) {
      if (!legalPowers(id).includes(pid)) continue;
      assert.ok(legalAffixes(id).filter((a) => a !== not).length >= 3, `${pid} on ${id}`);
    }
  }
  assert.ok(!legalPowers('hex').includes('delay'), 'hex has only two affixes besides cd');
  // Every power a weapon may carry is one its row's flag allows.
  for (const id of Object.keys(FIT)) {
    for (const pid of legalPowers(id)) assert.ok(fitOf(id).has(POWERS[pid].flag), `${pid} on ${id}`);
  }
});

test('each affix has three rising tiers, each power one key of the mods', () => {
  assert.deepEqual(Object.keys(AFFIXES).sort(), [...AFFIX_IDS].sort());
  for (const a of AFFIX_IDS) {
    const v = AFFIXES[a].v;
    assert.equal(v.length, 3, a);
    assert.ok(v[0] > 0 && v[0] < v[1] && v[1] < v[2], `${a}: ${v.join(' < ')}`);
    assert.ok(AFFIXES[a].fix === 'pre' || AFFIXES[a].fix === 'suf', a);
    assert.ok(a in ZERO, `${a} is a key of the mods`);
  }
  for (const pid of POWER_IDS) {
    const keys = Object.keys(POWERS[pid].mods);
    assert.equal(keys.length, 1, pid);
    assert.ok(keys[0] in ZERO, `${pid} writes a key of the mods`);
  }
});

test('every odds row adds up to 100: four shares on the shelf, three in a bundle and for a tier', () => {
  for (const [kind, width] of [['shelf', 4], ['gamble', 3], ['tier', 3]]) {
    assert.equal(ODDS[kind].length, 5, `${kind}: a row for each of the five tiers`);
    for (const row of ODDS[kind]) {
      assert.equal(row.length, width, `${kind}: ${row}`);
      assert.equal(row.reduce((s, x) => s + x, 0), 100, `${kind}: ${row}`);
      for (const x of row) assert.ok(Number.isInteger(x) && x >= 0, `${kind}: ${row}`);
    }
  }
  // No tier III at the first two stalls, no Unique in the first stall's bundles.
  assert.equal(ODDS.tier[0][2], 0);
  assert.equal(ODDS.tier[1][2], 0);
  assert.equal(ODDS.gamble[0][2], 0);
});

test('the forged names come from two lists of 16 distinct words', () => {
  for (const list of [FORGED.first, FORGED.second]) {
    assert.equal(list.length, 16);
    assert.equal(new Set(list).size, 16);
    for (const word of list) assert.match(word, /^[A-Z][a-z]+$/, word);
  }
});

test('applyMods changes each stat it names, keeps the 0.08 s floor, and touches nothing else', () => {
  const base = () => ({ dmg: 20, cd: 1.2, amount: 2, area: 1.1, speed: 1.3, dur: 2.5, pierce: 3, kb: 0.8, tick: 0.5 });
  const cases = {
    area: [0.2, (s) => s.area * (1 + 0.2)],
    cd: [0.1, (s) => Math.max(0.08, s.cd * (1 - 0.1))],
    speed: [0.25, (s) => s.speed * (1 + 0.25)],
    dur: [0.4, (s) => s.dur * (1 + 0.4)],
    amount: [1, (s) => s.amount + 1],
  };
  for (const [key, [v, want]] of Object.entries(cases)) {
    const s = base(), before = base();
    applyMods(s, mods({ [key]: v }));
    assert.equal(s[key], want(before), key);
    assert.deepEqual({ ...s, [key]: before[key] }, before, `${key}: nothing else moved`);
  }
  // The prefixes and the conditional powers belong to the blow, not to the shape.
  const s = base();
  applyMods(s, mods({ dmg: 0.16, bane: 0.4, crit: 0.1, cull: 0.5, first: 0.4 }));
  assert.deepEqual(s, base());
  // All zero: exactly as it was.
  const z = base();
  applyMods(z, mods());
  assert.deepEqual(z, base());
  // The floor: a cooldown already near it goes no lower than 0.08 s.
  const fast = { ...base(), cd: 0.09 };
  applyMods(fast, mods({ cd: LOOT.cdMost }));
  assert.equal(fast.cd, 0.08);
});

test('hitMul: damage on every foe, bane on a champion, a lord and a boss, cull under 30%, first at full health', () => {
  const m = mods({ dmg: 0.12, bane: 0.2, cull: 0.5, first: 0.4 });
  const foe = (o = {}) => ({ hp: 50, maxHp: 100, boss: false, lord: false, elite: false, ...o });
  // The same products in the same order as the function forms them.
  const dmg = 1 + m.dmg, bane = dmg * (1 + m.bane);
  assert.equal(hitMul(m, foe()), dmg, 'a plain foe at half health');
  assert.equal(hitMul(m, foe({ elite: true })), bane, 'a champion');
  assert.equal(hitMul(m, foe({ lord: true })), bane, 'a crypt lord');
  assert.equal(hitMul(m, foe({ boss: true })), bane, 'a boss');
  assert.equal(hitMul(m, foe({ hp: 29 })), dmg * (1 + m.cull), 'under 30%');
  assert.equal(hitMul(m, foe({ hp: 31 })), dmg, 'over 30%');
  assert.equal(hitMul(m, foe({ hp: 100 })), dmg * (1 + m.first), 'at full health');
  assert.equal(hitMul(m, foe({ hp: 99.9 })), dmg, 'a scratch under full');
  assert.equal(hitMul(m, foe({ hp: 100, boss: true })), bane * (1 + m.first), 'a fresh boss');
  assert.equal(hitMul(m, foe({ hp: 10, elite: true })), bane * (1 + m.cull), 'a champion near death');
  // All zero: one, on every foe.
  for (const o of [{}, { elite: true }, { boss: true, hp: 100 }, { hp: 1 }]) assert.equal(hitMul(mods(), foe(o)), 1);
  // Without the condition's mod nothing is added for the condition.
  assert.equal(hitMul(mods({ dmg: 0.08 }), foe({ boss: true, hp: 100 })), 1 + 0.08);
});

test('modsOf: null without a craft and for a plain one; the sums; cooldown never above LOOT.cdMost', () => {
  assert.equal(modsOf(undefined), null);
  assert.equal(modsOf(null), null);
  assert.equal(modsOf(plainItem('sword', 3)), null);
  assert.equal(modsOf({ q: 0, affixes: [{ a: 'dmg', t: 3 }], power: null }), null, 'q 0 is plain whatever it lists');
  const magic = modsOf({ q: 1, affixes: [{ a: 'dmg', t: 2 }, { a: 'area', t: 1 }], power: null });
  assert.deepEqual(magic, mods({ dmg: AFFIXES.dmg.v[1], area: AFFIXES.area.v[0] }));
  const unique = modsOf({ q: 3, affixes: [{ a: 'dmg', t: 3 }, { a: 'crit', t: 2 }, { a: 'area', t: 2 }], power: 'echo' });
  assert.deepEqual(unique, mods({ dmg: AFFIXES.dmg.v[2], crit: AFFIXES.crit.v[1], area: AFFIXES.area.v[1], amount: 1 }));
  for (const k of Object.keys(ZERO)) assert.equal(typeof unique[k], 'number', k);
  assert.equal(LOOT.cdMost, 0.15);
  // An affix and the power together on cooldown (no roll gives this; the cap holds all the same).
  const both = modsOf({ q: 3, affixes: [{ a: 'cd', t: 3 }], power: 'delay' });
  assert.equal(both.cd, LOOT.cdMost);
  for (let t = 1; t <= 3; t++) {
    assert.ok(modsOf({ q: 1, affixes: [{ a: 'cd', t }], power: null }).cd <= LOOT.cdMost, `cd tier ${t}`);
  }
  assert.equal(modsOf({ q: 3, affixes: [{ a: 'dmg', t: 1 }], power: 'delay' }).cd, POWERS.delay.mods.cd);
});
