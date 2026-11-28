// Nanni's forge (game/loot/forge.js), as SPEC section 10 asks of it: one item rolled from the
// stream it is handed and from nothing else, its quality, affixes, tiers, power and name inside the
// rules of data/loot.js at every tier of the night, and the stall's prices as the formulas of
// SPEC 3.2 give them. Every roll here uses its own seeded stream; the game's dice are never read.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { mulberry32 } from '../public/js/engine/util.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { SIGNATURES } from '../public/js/expansion/signatures.js';
import {
  LOOT, ODDS, AFFIX_IDS, AFFIXES, POWERS, NO_FIRST, FORGED, TIER_MARK, legalAffixes, legalPowers,
} from '../public/js/data/loot.js';
import {
  rollLoot, plainItem, modsOf, lootName, lootLines, listPrice, bundlePrice, potionPrice, pouchPrice, sellPrice,
  points, round5,
} from '../public/js/game/loot/forge.js';

// The six kinds SPEC section 10 names: two shared weapons with both sides, hex (suffixes only), two
// of the ticking weapons that may never roll First Quality, and one recruit's signature.
const KINDS = ['sword', 'bow', 'hex', 'aura', 'miasma', SIGNATURES.footman.id];
// How the stall rolls (stock.js): the shelf, the shelf with plain folded into Magic, a bundle; and
// the shelf with Rare and Unique forced, so that every tier sees enough of both.
const MODES = [
  { odds: 'shelf', minQ: 0 }, { odds: 'shelf', minQ: 1 }, { odds: 'gamble', minQ: 0 },
  { odds: 'shelf', minQ: 2 }, { odds: 'shelf', minQ: 3 },
];
// Rolls a kind, a tier and a mode: 6 x 5 x 5 x 14 = 2,100 in all.
const PER = 14;

// A stream whose first draw is x (the quality's) and the rest a seeded stream's.
function firstThen(x, seed) {
  const rest = mulberry32(seed);
  let first = true;
  return () => {
    if (!first) return rest();
    first = false;
    return x;
  };
}
// Runs fn with Math.random made to throw, and puts it back.
function noDice(fn) {
  const random = Math.random;
  Math.random = () => {
    throw new Error('the forge rolled one of the game\'s own dice');
  };
  try {
    return fn();
  } finally {
    Math.random = random;
  }
}
const side = (a) => AFFIXES[a].fix;

// Every rule an item rolled for (id, tier, mode) must keep.
function checkItem(item, id, tier, mode, lvl) {
  const at = `${id} tier ${tier} ${mode.odds}/${mode.minQ} q ${item.q}`;
  assert.equal(item.id, id, at);
  assert.equal(item.lvl, lvl, at);
  assert.equal(item.worth, 0, `${at}: worth 0 until bought`);
  assert.ok(Number.isInteger(item.q) && item.q >= 0 && item.q <= 3, at);
  assert.ok(item.q >= mode.minQ, `${at}: minQ holds`);
  const row = ODDS[mode.odds][tier - 1], offset = mode.odds === 'gamble' ? 1 : 0;
  if (item.q > mode.minQ) assert.ok(row[item.q - offset] > 0, `${at}: a quality its row can give`);
  if (mode.odds === 'gamble') {
    assert.ok(item.q >= 1, `${at}: a bundle is never plain`);
    if (tier === 1) assert.notEqual(item.q, 3, `${at}: no Unique in the first stall's bundles`);
  }
  if (mode.odds === 'shelf' && mode.minQ >= 1) assert.ok(item.q >= 1, `${at}: plain folded into Magic`);

  const legal = legalAffixes(id), ids = item.affixes.map((f) => f.a);
  assert.equal(new Set(ids).size, ids.length, `${at}: distinct affixes`);
  for (const a of ids) assert.ok(legal.includes(a), `${at}: ${a} is legal`);
  assert.deepEqual(ids, AFFIX_IDS.filter((a) => ids.includes(a)), `${at}: kept in AFFIX_IDS order`);
  for (const f of item.affixes) {
    assert.ok(Number.isInteger(f.t) && f.t >= 1 && f.t <= 3, at);
    if (tier <= 2) assert.ok(f.t <= 2, `${at}: no tier III at the first two stalls`);
    if (item.q === 3) {
      assert.ok(f.t >= 2, `${at}: a Unique's affixes are II or III`);
      if (f.t === 3) assert.ok(ODDS.tier[tier - 1][2] > 0, at);
    } else {
      assert.ok(ODDS.tier[tier - 1][f.t - 1] > 0, `${at}: a tier its row can give`);
    }
  }

  if (item.q === 0) {
    assert.deepEqual([item.affixes, item.power, item.name], [[], null, null], at);
  } else if (item.q === 1) {
    assert.ok(ids.length === 1 || ids.length === 2, `${at}: one or two affixes`);
    assert.ok(ids.filter((a) => side(a) === 'pre').length <= 1, `${at}: one prefix at most`);
    assert.ok(ids.filter((a) => side(a) === 'suf').length <= 1, `${at}: one suffix at most`);
    assert.deepEqual([item.power, item.name], [null, null], at);
  } else if (item.q === 2) {
    assert.equal(ids.length, 3, `${at}: a Rare has three`);
    assert.equal(item.power, null, at);
    const [first, second, more] = String(item.name).split(' ');
    assert.ok(FORGED.first.includes(first) && FORGED.second.includes(second) && more === undefined, `${at}: ${item.name}`);
  } else {
    assert.equal(ids.length, 3, `${at}: a Unique has three`);
    assert.ok(legalPowers(id).includes(item.power), `${at}: ${item.power} is legal`);
    const not = POWERS[item.power].not;
    if (not) assert.ok(!ids.includes(not), `${at}: no ${not} under ${item.power}`);
    if (item.power === 'delay') assert.ok(!ids.includes('cd'), `${at}: no cd affix under Without Delay`);
    if (item.power === 'complaint') assert.ok(!ids.includes('bane'), `${at}: no Lordsbane under Nanni's Complaint`);
    if (NO_FIRST.includes(id)) assert.notEqual(item.power, 'first', `${at}: never First Quality`);
    assert.equal(item.name, null, at);
  }

  const m = modsOf(item);
  if (item.q === 0) assert.equal(m, null, at);
  else {
    assert.ok(m.cd <= LOOT.cdMost, `${at}: cd ${m.cd}`);
    assert.ok(m.bane <= 0.4 + 1e-12, `${at}: bane ${m.bane}`);
  }
}

test('the same stream gives the same item, and the forge never reads the game\'s dice', () => {
  noDice(() => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const id of KINDS) {
        for (const mode of MODES) {
          const o = { id, lvl: 3, tier: 1 + (seed % 5), ...mode, taken: ['Dusk Vow'] };
          const a = rollLoot(mulberry32(seed), o), b = rollLoot(mulberry32(seed), { ...o, taken: ['Dusk Vow'] });
          assert.deepEqual(a, b, `${id} seed ${seed}`);
          assert.deepEqual(o.taken, ['Dusk Vow'], 'taken is only read');
        }
      }
    }
  });
});

test('over 2,000 rolls at every tier the items keep the rules of qualities, affixes, tiers and powers', () => {
  const rng = mulberry32(20261127), seen = { q: [0, 0, 0, 0], powers: new Set() };
  noDice(() => {
    for (const id of KINDS) {
      for (let tier = 1; tier <= 5; tier++) {
        for (const mode of MODES) {
          for (let i = 0; i < PER; i++) {
            const lvl = 1 + (i % 7);
            const item = rollLoot(rng, { id, lvl, tier, ...mode });
            checkItem(item, id, tier, mode, lvl);
            seen.q[item.q]++;
            if (item.power) seen.powers.add(item.power);
          }
        }
      }
    }
  });
  // The walk met every quality, the forced Uniques above all.
  for (let q = 0; q < 4; q++) assert.ok(seen.q[q] > 0, `quality ${q} was rolled`);
  assert.ok(seen.q[3] >= KINDS.length * 5 * PER, 'every forced Unique is a Unique');
  assert.ok(seen.powers.size >= 3, 'several powers were drawn');
});

test('the quality is one draw on its row: a shelf row\'s index is q, a gamble row\'s index plus 1', () => {
  for (let tier = 1; tier <= 5; tier++) {
    for (const odds of ['shelf', 'gamble']) {
      let before = 0;
      ODDS[odds][tier - 1].forEach((share, j) => {
        if (share > 0) {
          const x = (before + share / 2) / 100;
          const want = odds === 'gamble' ? j + 1 : j;
          const item = rollLoot(firstThen(x, 11 + j), { id: 'sword', tier, odds });
          assert.equal(item.q, want, `${odds} tier ${tier}, share ${j}`);
          // Folded into Magic: a plain draw on the shelf with minQ 1 is a Magic.
          const folded = rollLoot(firstThen(x, 11 + j), { id: 'sword', tier, odds, minQ: 1 });
          assert.equal(folded.q, Math.max(1, want), `${odds} tier ${tier}, share ${j}, minQ 1`);
        }
        before += share;
      });
    }
  }
});

test('names: a Magic composes its words round the def\'s name, a Rare\'s two words dodge `taken`, a Unique is its power', () => {
  // A Magic, by hand: prefix, the weapon, suffix; with the evolution's def, the evolution's name.
  const axe = { ...plainItem('axe', 2), q: 1, affixes: [{ a: 'dmg', t: 2 }, { a: 'cd', t: 1 }] };
  assert.equal(lootName(axe), `${AFFIXES.dmg.word} ${WEAPONS.axe.name} ${AFFIXES.cd.word}`);
  assert.equal(lootName(axe), `Mighty ${WEAPONS.axe.name} of Tempo`);
  const evo = WEAPONS[WEAPONS.axe.evo.into];
  assert.equal(lootName(axe, evo), `Mighty ${evo.name} of Tempo`);
  assert.equal(lootName({ ...axe, affixes: [{ a: 'area', t: 1 }] }), `${WEAPONS.axe.name} of Reach`);
  assert.equal(lootName({ ...axe, affixes: [{ a: 'crit', t: 1 }] }), `Keen ${WEAPONS.axe.name}`);
  assert.equal(lootName(plainItem('axe', 1)), WEAPONS.axe.name);

  // Rolled Magics and Uniques of a recruit, a shared weapon and hex.
  const rng = mulberry32(404);
  for (const id of ['sword', 'hex', SIGNATURES.footman.id]) {
    const def = WEAPONS[id], into = WEAPONS[def.evo.into];
    for (let i = 0; i < 40; i++) {
      const magic = rollLoot(rng, { id, tier: 3, odds: 'gamble' });
      if (magic.q !== 1) continue;
      const word = (fix) => magic.affixes.filter((f) => side(f.a) === fix).map((f) => AFFIXES[f.a].word);
      assert.equal(lootName(magic), [...word('pre'), def.name, ...word('suf')].join(' '), id);
      assert.equal(lootName(magic, into), [...word('pre'), into.name, ...word('suf')].join(' '), `${id} evolved`);
    }
    const unique = rollLoot(rng, { id, tier: 5, minQ: 3 });
    assert.equal(unique.q, 3);
    assert.equal(lootName(unique), POWERS[unique.power].name, id);
  }

  // A Rare (its quality draw on the plain share, raised to Rare by minQ): its two words from the
  // lists; rolled again on the same stream with that name taken, the same draws come up to the
  // name, which is then drawn anew.
  for (let seed = 1; seed <= 12; seed++) {
    const o = { id: 'bow', tier: 4, minQ: 2 };
    const rare = rollLoot(firstThen(0, seed), o);
    assert.equal(rare.q, 2);
    const [first, second] = rare.name.split(' ');
    assert.ok(FORGED.first.includes(first) && FORGED.second.includes(second), rare.name);
    const taken = [rare.name];
    const again = rollLoot(firstThen(0, seed), { ...o, taken });
    assert.deepEqual(again.affixes, rare.affixes, 'the same draws before the name');
    assert.notEqual(again.name, rare.name, 'a taken name is drawn again');
    assert.deepEqual(taken, [rare.name], 'taken is not added to');
  }
});

test('lootLines lists the affixes in AFFIX_IDS order with their numerals, then the power, flagged', () => {
  const affixes = [{ a: 'dur', t: 3 }, { a: 'dmg', t: 2 }, { a: 'cd', t: 2 }];
  const item = { ...plainItem('flask', 4), q: 3, affixes: [...affixes], power: 'debt' };
  const lines = lootLines(item);
  assert.deepEqual(lines.map((l) => l.text), [
    AFFIXES.dmg.text(AFFIXES.dmg.v[1]), AFFIXES.cd.text(AFFIXES.cd.v[1]), AFFIXES.dur.text(AFFIXES.dur.v[2]), POWERS.debt.text,
  ]);
  assert.equal(lines[0].text, '+12% damage');
  assert.deepEqual(lines.map((l) => l.tier), [TIER_MARK[1], TIER_MARK[1], TIER_MARK[2], null]);
  assert.deepEqual(lines.map((l) => !!l.power), [false, false, false, true]);
  assert.deepEqual(item.affixes, affixes, 'the item\'s own list is left in its order');
  // A Magic has no power line; a plain item no lines at all.
  const magic = lootLines({ ...plainItem('sword', 1), q: 1, affixes: [{ a: 'area', t: 1 }] });
  assert.deepEqual(magic.map((l) => [l.text, l.tier, !!l.power]), [[AFFIXES.area.text(AFFIXES.area.v[0]), 'I', false]]);
  assert.deepEqual(lootLines(plainItem('sword', 1)), []);
});

test('the prices are SPEC 3.2\'s formulas at m 1, 1.35 and 3.03', () => {
  const r5 = (x) => Math.round(x / 5) * 5;
  const body = (lvl) => LOOT.body + LOOT.level * (lvl - 1);
  const craft = (pts, power, sig) => (LOOT.point * pts + (power ? LOOT.power : 0)) * (sig ? LOOT.sig : 1);
  const crafts = [
    [0, []], [1, [1]], [1, [3]], [1, [1, 2]], [1, [2, 3]], [2, [1, 2, 3]], [2, [3, 3, 3]], [3, [2, 2, 2]], [3, [3, 3, 3]],
  ];
  for (const m of [1, 1.35, 3.03]) {
    for (const sig of [false, true]) {
      for (let lvl = 1; lvl <= 7; lvl++) {
        for (const [q, tiers] of crafts) {
          const item = {
            ...plainItem('sword', lvl), q, affixes: tiers.map((t, i) => ({ a: ['dmg', 'cd', 'area'][i], t })),
            power: q === 3 ? 'echo' : null,
          };
          const pts = tiers.reduce((s, t) => s + t, 0);
          assert.equal(points(item), pts);
          assert.equal(listPrice(item, m, sig), r5(m * LOOT.scale * (body(lvl) + craft(pts, q === 3, sig))), `m ${m} lvl ${lvl} ${tiers}`);
        }
        for (let tier = 1; tier <= 5; tier++) {
          const want = r5(m * LOOT.scale * (body(lvl) + LOOT.gamble[tier - 1] * (sig ? LOOT.sig : 1)));
          assert.equal(bundlePrice(tier, m, sig, lvl), want, `bundle m ${m} tier ${tier} lvl ${lvl}`);
        }
      }
    }
    assert.equal(bundlePrice(2, m, false), bundlePrice(2, m, false, 1), 'a bundle is level 1 unless told');
    assert.equal(potionPrice(m), r5(m * LOOT.scale * LOOT.potion.price));
    assert.equal(pouchPrice(m), r5(m * LOOT.scale * LOOT.pouch));
  }
  // Every price is a whole five.
  for (const x of [0, 2.4, 2.5, 7.49, 153.3, 1075.65]) assert.equal(round5(x) % 5, 0);
  // The worked rows of SPEC 3.3, with LOOT as it ships.
  const magic1 = { ...plainItem('sword', 1), q: 1, affixes: [{ a: 'dmg', t: 1 }] };
  assert.equal(listPrice(magic1, 2.19, false), 155);
  const rare5 = { ...plainItem('sword', 1), q: 2, affixes: [{ a: 'dmg', t: 2 }, { a: 'cd', t: 2 }, { a: 'area', t: 1 }] };
  assert.equal(listPrice(rare5, 2.19, false), 415);
  const rare7 = { ...plainItem('sword', 1), q: 2, affixes: [{ a: 'dmg', t: 3 }, { a: 'cd', t: 2 }, { a: 'area', t: 2 }] };
  assert.equal(listPrice(rare7, 3.03, true), 1075);
  const unique9 = { ...plainItem('sword', 1), q: 3, affixes: [{ a: 'dmg', t: 3 }, { a: 'cd', t: 3 }, { a: 'area', t: 3 }], power: 'echo' };
  assert.equal(listPrice(unique9, 2.61, true), 1750);
  assert.equal(bundlePrice(3, 2.19, false), 305);
  assert.equal(potionPrice(1.35), 40);
  assert.equal(pouchPrice(1.35), 160);
});

test('sellPrice is the larger of 5 gold a level and a quarter of what was paid, rounded down', () => {
  for (let lvl = 1; lvl <= 8; lvl++) {
    for (const worth of [0, 3, 19, 20, 55, 101, 305, 1075]) {
      assert.equal(sellPrice({ lvl, worth }), Math.max(5 * lvl, Math.floor(worth / 4)), `lvl ${lvl} worth ${worth}`);
      assert.equal(sellPrice({ lvl, worth }), Math.max(LOOT.scrap * lvl, Math.floor(worth * LOOT.sell)));
    }
  }
  assert.equal(sellPrice({ lvl: 3, worth: 305 }), 76, 'a plain level-3 ware bought for 305');
  assert.equal(sellPrice({ lvl: 2 }), 10, 'never bought: scrap');
  assert.equal(sellPrice(plainItem('axe', 4)), 20);
});
