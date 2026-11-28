// The economy of Nanni's stall (SPEC 3.3 to 3.10), as SPEC section 10 asks of it: a wrapped
// bundle is worth about what it costs, never sells back for its price, the first stall always
// carries a thing a poor hero can buy, nothing is stocked above level 7, a visit holds what the
// supply rules allow, and no walk of purchases, sales and swaps makes gold out of nothing or
// moves the run's count of gold found. The walk is driven by a stream of its own; the game's dice
// only build the night.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32, clamp } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { STALL } from '../public/js/game/stall.js';
import { LOOT, ODDS, AFFIXES, FIT, itemisable, legalAffixes } from '../public/js/data/loot.js';
import { listPrice, bundlePrice, sellPrice } from '../public/js/game/loot/forge.js';
import { rollVisit, freshKinds } from '../public/js/game/loot/stock.js';

// A seeded night with no horde (the pattern of test/stall.test.js).
function gameCase(fn, hero = 'knight') {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(29);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
// The night's clock at the n-th stall.
const stallTime = (n) => STALL.first + (n - 1) * STALL.every;
// The shop of the n-th stall opened afresh.
function shopAt(g, n) {
  g.loot.closeShop();
  g.time = stallTime(n);
  return g.loot.openShop();
}

// Whether a weapon has both a legal prefix and a legal suffix, so that a Magic may carry two.
function bothSides(id) {
  const legal = legalAffixes(id);
  return legal.some((a) => AFFIXES[a].fix === 'pre') && legal.some((a) => AFFIXES[a].fix === 'suf');
}
// Every craft a bundle of weapon id may hold at a tier, with its chance, as forge.js rollLoot draws
// it: the quality on the gamble row (its index plus 1), a Magic's one or two affixes (two on an even
// coin where both sides are legal), a Rare's or a Unique's three, and each affix's tier on the tier
// row, a Unique's I raised to II. A price reads only the points and the power, so which affix and
// which power are left to one of each.
function outcomes(id, tier, lvl = 1) {
  const legal = legalAffixes(id), both = bothSides(id), tierRow = ODDS.tier[tier - 1];
  const tuples = (n, least) => {
    let list = [{ ts: [], p: 1 }];
    for (let k = 0; k < n; k++) {
      const next = [];
      for (const { ts, p } of list) {
        tierRow.forEach((share, i) => {
          if (share > 0) next.push({ ts: [...ts, Math.max(least, i + 1)], p: p * share / 100 });
        });
      }
      list = next;
    }
    return list;
  };
  const out = [];
  ODDS.gamble[tier - 1].forEach((share, j) => {
    if (share <= 0) return;
    const q = j + 1;
    const counts = q === 1 ? (both ? [[1, 0.5], [2, 0.5]] : [[1, 1]]) : [[3, 1]];
    for (const [n, pn] of counts) {
      for (const { ts, p } of tuples(n, q === 3 ? 2 : 1)) {
        const affixes = ts.map((t, k) => ({ a: legal[k], t }));
        out.push({ item: { id, lvl, q, affixes, power: q === 3 ? 'echo' : null, name: null }, p: (share / 100) * pn * p });
      }
    }
  });
  return out;
}

test('a bundle is worth about its price: 0.98 to 1.10 with a prefix and a suffix, at least 0.85 for suffixes only', () => {
  let banded = 0, suffixed = 0;
  for (const id of Object.keys(FIT)) {
    if (!itemisable(id)) continue;
    const both = bothSides(id);
    for (let tier = 1; tier <= 5; tier++) {
      const all = outcomes(id, tier);
      const total = all.reduce((s, o) => s + o.p, 0);
      assert.ok(Math.abs(total - 1) < 1e-9, `${id} tier ${tier}: the chances add up to one (${total})`);
      for (const sig of both ? [false, true] : [false]) {
        const value = all.reduce((s, o) => s + o.p * listPrice(o.item, 1, sig), 0);
        const ratio = value / bundlePrice(tier, 1, sig, 1);
        const at = `${id} tier ${tier}${sig ? ' (signature)' : ''}: ${ratio.toFixed(3)}`;
        if (both) {
          assert.ok(ratio >= 0.98 && ratio <= 1.1, at);
          banded++;
        } else {
          assert.ok(ratio >= 0.85, at);
          suffixed++;
        }
      }
    }
  }
  assert.ok(banded > 0 && suffixed > 0, 'both kinds of weapon were measured');
  assert.ok(!bothSides('hex') && bothSides('sword'));
});

test('no outcome of a bundle sells back for its price, at m 1.35 to 6, levels 1 to 7, shared and signature', () => {
  const ms = [];
  for (let k = 0; k <= 93; k++) ms.push(1.35 + k * 0.05);
  ms.push(6);
  for (let tier = 1; tier <= 5; tier++) {
    for (let lvl = 1; lvl <= 7; lvl++) {
      const all = outcomes('sword', tier, lvl);
      for (const sig of [false, true]) {
        for (const m of ms) {
          // What the result is worth once won: its list price at that stall (Loot.gamble).
          const worth = Math.max(...all.map((o) => listPrice(o.item, m, sig)));
          const sale = sellPrice({ lvl, worth }), price = bundlePrice(tier, m, sig, lvl);
          assert.ok(sale < price, `tier ${tier} lvl ${lvl} m ${m.toFixed(2)}${sig ? ' sig' : ''}: ${sale} against ${price}`);
        }
      }
    }
  }
  // No Unique in the first stall's bundles.
  assert.ok(outcomes('sword', 1).every((o) => o.item.q < 3));
});

test('a ware bought sells for no more than 5 gold a level or a quarter of its price', () => gameCase((g) => {
  const L = g.loot;
  g.gold = 100000;
  let checked = 0;
  for (let n = 1; n <= 4; n++) {
    const v = shopAt(g, n);
    v.wares.forEach((ware, i) => {
      const res = L.buy(i, 'pack');
      assert.ok(res.ok, `stall ${n} ware ${i}: ${res.why}`);
      const item = ware.item;
      assert.equal(item.worth, ware.price, 'what was paid is its worth');
      const sale = L.canSell({ item });
      assert.ok(sale.ok, `stall ${n} ware ${i}: ${sale.why}`);
      assert.ok(sale.gold <= Math.max(5 * item.lvl, ware.price / 4), `stall ${n} ware ${i}: ${sale.gold} for ${ware.price}`);
      assert.equal(sale.gold, sellPrice(item));
      assert.ok(sale.gold < ware.price, 'never its price back');
      checked++;
    });
    for (const item of [...L.pack]) L.drop(item);
  }
  assert.ok(checked >= 4);
}));

test('the first stall carries a plain level-1 weapon a poor hero can buy, and a potion', () => {
  for (const hero of ['knight', 'necromancer', 'footman']) {
    gameCase((g, p) => {
      const v = shopAt(g, 1);
      assert.ok(p.weapons.length < g.maxWeapons, `${hero} has a free slot`);
      assert.equal(v.n, 1);
      const c = v.wares[2];
      assert.ok(c, `${hero}: ware C is on the shelf`);
      assert.equal(c.item.q, 0, `${hero}: ware C is plain`);
      assert.equal(c.item.lvl, 1, `${hero}: ware C is level 1`);
      assert.ok(!p.weapons.some((w) => w.baseId === c.item.id), `${hero}: a kind he has not`);
      assert.ok(c.price <= 60, `${hero}: ${c.price}`);
      assert.equal(c.price, listPrice(c.item, v.m, c.sig));
      assert.ok(v.potionPrice <= 45, `${hero}: a potion at ${v.potionPrice}`);
      assert.equal(v.potions, LOOT.potion.visit);
      const row = g.loot.rows('buy').find((r) => r.kind === 'potion');
      assert.ok(row && row.price <= 45, hero);
    }, hero);
  }
});

test('over 200 seeds nothing is stocked above level 7, and no visit holds more than 4 wares, 5 bundles, 2 potions', () => gameCase((g, p) => {
  assert.equal(LOOT.stockTop, 7);
  const check = (hands) => {
    const inHand = new Set(p.weapons.map((w) => w.baseId));
    for (let seed = 1; seed <= 200; seed++) {
      g.seed = seed;
      for (const n of [1, 5, 6, 9]) {
        g.time = stallTime(n);
        const v = rollVisit(g, n);
        const at = `${hands} hands, seed ${seed}, stall ${n}`;
        assert.ok(v.wares.length <= 4, at);
        assert.ok(v.bundles.length <= LOOT.bundles && v.bundles.length <= 5, at);
        assert.ok(v.potions <= LOOT.potion.visit && v.potions <= 2, at);
        assert.equal(typeof v.pouch, 'boolean', at);
        const l = Math.min(n, 6);
        for (const { item } of [...v.wares, ...v.bundles]) {
          assert.ok(Number.isInteger(item.lvl) && item.lvl >= 1 && item.lvl <= LOOT.stockTop, `${at}: ${item.id} at ${item.lvl}`);
          if (inHand.has(item.id)) assert.equal(item.lvl, 1, `${at}: a kind in hand is level 1`);
          else if (hands === 'free') {
            assert.ok(item.lvl >= clamp(l - 1, 1, LOOT.stockTop) && item.lvl <= clamp(l + 1, 1, LOOT.stockTop), `${at}: ${item.lvl}`);
          } else assert.equal(item.lvl, LOOT.stockTop, `${at}: as high as the stall goes, the weapon it would replace being at 8`);
        }
      }
    }
  };
  check('free');
  // Hands full of weapons at level 8 that may be swapped out: a new kind would come in at 8, but
  // the stall never goes past 7.
  for (const id of freshKinds(g).slice(0, g.maxWeapons - p.weapons.length)) g.addWeapon(id, 8);
  assert.equal(p.weapons.length, g.maxWeapons);
  const extra = p.weapons.filter((w) => w.level === 8);
  assert.ok(extra.length >= 1 && extra.every((w) => g.loot.bound(w) === null), 'the level-8 weapons may be swapped out');
  check('full');
}));

test('a visit sells 2 potions and a run 1 Belt Pouch; a sold ware or one past the shelf is refused', () => gameCase((g) => {
  const L = g.loot;
  g.gold = 100000;
  const v = shopAt(g, 1);
  assert.equal(v.potions, 2);
  assert.equal(v.pouch, true);
  assert.ok(v.wares.length <= 4 && v.bundles.length <= 5);
  // The pouch, once.
  assert.ok(L.buySundry('pouch').ok);
  assert.equal(L.potionCap, LOOT.potion.most);
  let gold = g.gold;
  assert.equal(L.buySundry('pouch').ok, false, 'a second pouch');
  assert.equal(g.gold, gold);
  // Two potions; with the belt emptied by hand, a third is still refused: the visit has no more.
  L.potions = 0;
  assert.ok(L.buySundry('potion').ok);
  assert.ok(L.buySundry('potion').ok);
  assert.equal(v.potions, 0);
  L.potions = 0;
  gold = g.gold;
  assert.equal(L.buySundry('potion').ok, false, 'a third potion');
  assert.equal(g.gold, gold);
  // Every ware once; the same ware again, and one past the shelf, are refused for nothing.
  for (let i = 0; i < v.wares.length; i++) assert.ok(L.buy(i, 'pack').ok, `ware ${i}`);
  gold = g.gold;
  assert.equal(L.buy(0, 'pack').ok, false, 'sold already');
  assert.equal(L.buy(v.wares.length).ok, false, 'no such ware');
  assert.equal(L.gamble(v.bundles.length).ok, false, 'no such bundle');
  assert.equal(g.gold, gold);
  // The next stall has no pouch to sell.
  const next = shopAt(g, 2);
  assert.equal(next.pouch, false);
  assert.ok(!L.rows('buy').some((r) => r.kind === 'pouch'));
  assert.equal(L.buySundry('pouch').ok, false);
  assert.equal(g.gold, gold);
}));

test('a seeded walk of 500 actions never moves the gold found and never makes gold out of nothing', () => gameCase((g, p) => {
  const L = g.loot, walk = mulberry32(20261128);
  const start = 6000, found = g.stats.gold;
  g.gold = start;
  const pick = (list) => (list.length ? list[Math.floor(walk() * list.length)] : undefined);
  const ACTIONS = ['buy', 'pack', 'gamble', 'sell', 'equip', 'swap', 'drop', 'potion', 'pouch'];
  const done = Object.fromEntries(ACTIONS.map((a) => [a, 0]));
  // The gold of sales of things never bought: scrap for a learned weapon, all a sale may add.
  let scrap = 0;
  for (let n = 1; n <= 5; n++) {
    const v = shopAt(g, n);
    for (let step = 0; step < 100; step++) {
      const kind = pick(ACTIONS), before = g.gold;
      let res = null, worth = null;
      if (kind === 'buy' || kind === 'pack') {
        res = L.act({ ware: Math.floor(walk() * (v.wares.length + 1)) }, kind);
      } else if (kind === 'gamble') {
        res = L.act({ bundle: Math.floor(walk() * (v.bundles.length + 1)) }, 'gamble');
      } else if (kind === 'sell') {
        const ref = pick([...p.weapons.map((w) => ({ w })), ...L.pack.map((item) => ({ item }))]);
        worth = ref.w ? L.itemOf(ref.w).worth : ref.item.worth;
        res = L.act(ref, 'sell');
      } else if (kind === 'equip' || kind === 'drop') {
        const item = pick(L.pack);
        if (item) res = L.act({ item }, kind);
      } else if (kind === 'swap') {
        const item = pick(L.pack), w = pick(p.weapons);
        if (item) res = L.act({ item }, 'swap', w);
      } else {
        res = L.act({ sundry: kind }, 'buy');
      }
      if (res && res.ok) done[kind]++;
      if (kind === 'sell' && res.ok && worth === 0) scrap += g.gold - before;
      const at = `stall ${n}, step ${step}, ${kind}`;
      assert.equal(g.stats.gold, found, `${at}: gold found is untouched`);
      assert.ok(g.gold >= 0, `${at}: never in debt`);
      assert.ok(g.gold <= start + scrap, `${at}: ${g.gold} against ${start} and ${scrap} of scrap`);
      assert.equal(g.gold + (g.stats.spent || 0), start, `${at}: every coin paid or got back is counted`);
      assert.ok(L.pack.length <= LOOT.pack, at);
      assert.ok(p.weapons.length <= g.maxWeapons, at);
    }
  }
  assert.ok(done.buy + done.pack > 0, 'something was bought');
  assert.ok(done.gamble > 0, 'something was gambled');
  assert.ok(done.sell > 0, 'something was sold');
}));
