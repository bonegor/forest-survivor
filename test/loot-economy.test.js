// The economy of Nanni's stall (SPEC2 4.3 to 4.6, 2.1 and 2.2), as SPEC2 section 8.2 asks of it:
// the first stall always carries gear the hero can wear and a potion a poor hero can buy, a visit
// holds what the supply rules allow (three pieces, Common or Enchanted, five gamble kinds with his
// weapon's first, two potions), and no walk of purchases, gambles, sales and moves makes gold out
// of nothing, moves the run's count of gold found, overfills the stash or puts one piece in two
// places. The walk is driven by a stream of its own; the game's dice only build the night.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, MAX_STASH } from '../public/js/shared/profile.js';
import { STALL } from '../public/js/game/stall.js';
import { LOOT } from '../public/js/data/loot.js';
import { rollVisit } from '../public/js/game/loot/stock.js';
import { kindFor, STALL_SHELF } from '../public/js/shared/trade.js';
import { SLOTS, rollItem, sanitizeItem, canEquipItem, weaponClass } from '../public/js/shared/items.js';

// A seeded night with no horde (the pattern of test/stall.test.js). o: more of the Game's options.
function gameCase(fn, hero = 'knight', o = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(29);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    g.spawner.update = () => {};
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
// The night's clock at the n-th stall.
const stallTime = (g, n) => g.mode === 'ranked' ? STALL.first + (n - 1) * STALL.every : STALL.night[n - 1];
// The shop of the n-th stall opened afresh.
function shopAt(g, n) {
  g.loot.closeShop();
  g.time = stallTime(g, n);
  return g.loot.openShop();
}
// A piece of gear for a slot, the same every time for a k.
const piece = (k, slot) => rollItem(mulberry32(k), { slot, hero: 'knight' });

test('the first stall carries gear every hero can wear, clean and identified, and a potion a poor hero can buy', () => {
  for (const hero of ['knight', 'necromancer', 'footman']) {
    gameCase((g) => {
      const v = shopAt(g, 1);
      assert.equal(v.n, 1);
      assert.equal(v.gear.length, STALL_SHELF, hero);
      for (const { item } of v.gear) {
        assert.ok(canEquipItem(item, hero), `${hero}: a ${item.slot} he can wear`);
        if (item.slot === 'weapon') assert.equal(item.weaponType, weaponClass(hero), `${hero}: a weapon of his class`);
        assert.deepEqual(sanitizeItem(item), item, `${hero}: a piece the save accepts as it is`);
        assert.equal(item.identified, true, `${hero}: bought gear comes identified`);
      }
      assert.ok(v.potionPrice <= 45, `${hero}: a potion at ${v.potionPrice}`);
      assert.equal(v.potions, LOOT.potion.visit);
      const row = g.loot.rows('buy').find((r) => r.kind === 'potion');
      assert.ok(row && row.price <= 45, hero);
    }, hero);
  }
});

test('over 200 runs every visit holds 3 pieces, Common or Enchanted, 5 gamble kinds with his weapon first, at most 2 potions', () => {
  for (const hero of ['knight', 'necromancer']) {
    gameCase((g) => {
      for (let runFrom = 0; runFrom < 200; runFrom++) {
        g.runFrom = runFrom;
        for (const n of [1, 2, 3, 4]) {
          g.time = stallTime(g, n);
          const v = rollVisit(g, n), at = `${hero}, run ${runFrom}, stall ${n}`;
          assert.equal(v.gear.length, 3, at);
          for (const { item, sold } of v.gear) {
            assert.ok(item.rarity === 0 || item.rarity === 2, `${at}: rarity ${item.rarity}`);
            assert.equal(sold, false, at);
          }
          const kinds = v.kinds.map((x) => x.k);
          assert.equal(kinds.length, 5, at);
          assert.equal(kinds[0], kindFor(hero), `${at}: his weapon's kind first`);
          assert.equal(new Set(kinds).size, 5, `${at}: no kind twice`);
          assert.equal(v.gambled, 0, at);
          assert.ok(v.potions <= LOOT.potion.visit && v.potions <= 2, at);
          assert.equal(typeof v.pouch, 'boolean', at);
        }
      }
    }, hero);
  }
});

test('a visit sells 2 potions and a run 1 Belt Pouch; a piece bought is refused the second time, one past the shelf always', () => gameCase((g) => {
  const L = g.loot;
  g.gold = 100000;
  const v = shopAt(g, 1);
  assert.equal(v.potions, 2);
  assert.equal(v.pouch, true);
  assert.equal(v.gear.length, 3);
  assert.equal(v.kinds.length, 5);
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
  // Every piece once; the same piece again, and one past the shelf, are refused for nothing.
  for (let i = 0; i < v.gear.length; i++) assert.ok(L.buy(i, 'stash').ok, `piece ${i}`);
  gold = g.gold;
  assert.deepEqual(L.buy(0, 'stash'), { ok: false, why: 'Sold.' });
  assert.deepEqual(L.buy(0, 'wear'), { ok: false, why: 'Sold.' });
  assert.equal(L.buy(v.gear.length, 'stash').ok, false, 'no such piece');
  assert.equal(L.gamble(v.kinds.length).ok, false, 'no such kind');
  assert.equal(g.gold, gold);
  assert.equal(g.kit.deals.length, 3, 'three deals, each once');
  // The next stall has no pouch to sell.
  const next = shopAt(g, 2);
  assert.equal(next.pouch, false);
  assert.ok(!L.rows('buy').some((r) => r.kind === 'pouch'));
  assert.equal(L.buySundry('pouch').ok, false);
  assert.equal(g.gold, gold);
}));

test('a seeded walk of 500 acts never moves the gold found, never makes gold out of nothing, never overfills the stash or puts a piece in two places', () => gameCase((g) => {
  const L = g.loot, kit = g.kit, walk = mulberry32(20261128);
  for (const [k, slot] of [[41, 'gloves'], [42, 'boots'], [43, 'ring'], [44, 'amulet'], [45, 'shield']]) g.queueItem(piece(k, slot));
  g.gold = 6000;
  const start = g.purse(), found = g.stats.gold, bank0 = kit.bank;
  assert.equal(start, 8000, '6,000 tonight and 2,000 banked');
  const pick = (list) => (list.length ? list[Math.floor(walk() * list.length)] : undefined);
  const worn = () => SLOTS.filter((s) => g.gear[s]);
  const ACTIONS = ['wear', 'stash', 'gamble', 'sell', 'wearFrom', 'put', 'stashFind', 'potion', 'pouch', 'serve'];
  const done = Object.fromEntries(ACTIONS.map((a) => [a, 0]));
  for (let n = 1; n <= 5; n++) {
    const v = shopAt(g, n);
    for (let step = 0; step < 100; step++) {
      const kind = pick(ACTIONS), finds = kit.finds().map((f) => ({ find: f.i }));
      const stash = kit.stash.map((_, i) => ({ stash: i }));
      let res = null;
      if (kind === 'wear' || kind === 'stash') res = L.act({ ware: Math.floor(walk() * (v.gear.length + 1)) }, kind);
      else if (kind === 'gamble') res = L.act({ kind: Math.floor(walk() * (v.kinds.length + 1)) }, 'gamble');
      else if (kind === 'sell') {
        const ref = pick([...worn().map((slot) => ({ worn: slot })), ...stash, ...finds]);
        if (ref) res = L.act(ref, 'sell');
      } else if (kind === 'wearFrom') {
        const ref = pick([...stash, ...finds]);
        if (ref) res = L.act(ref, 'wearFrom');
      } else if (kind === 'put') {
        const slot = pick(worn());
        if (slot) res = L.act({ worn: slot }, 'put');
      } else if (kind === 'stashFind') {
        const ref = pick(finds);
        if (ref) res = L.act(ref, 'stashFind');
      } else if (kind === 'serve') res = L.act({ service: pick(['heal', 'reroll']) }, 'serve');
      else res = L.act({ sundry: kind }, 'sundry');
      if (res && res.ok) done[kind]++;
      const at = `stall ${n}, step ${step}, ${kind}`;
      assert.equal(g.stats.gold, found, `${at}: gold found is untouched`);
      assert.ok(g.gold >= 0 && kit.bank >= 0, `${at}: never in debt`);
      assert.equal(g.purse() + (g.stats.spent || 0) - (g.stats.sold || 0), start, `${at}: every coin paid or got is counted`);
      assert.equal(kit.bank, bank0 - kit.drawn + (g.stats.sold || 0), `${at}: the bank's own account`);
      assert.ok(kit.stash.length <= MAX_STASH, `${at}: the stash holds at most ${MAX_STASH}`);
      const held = [...worn().map((s) => g.gear[s]), ...kit.stash, ...kit.finds().map((f) => f.item)];
      assert.equal(new Set(held).size, held.length, `${at}: no piece in two places`);
      for (const it of [...worn().map((s) => g.gear[s]), ...kit.stash]) assert.deepEqual(sanitizeItem(it), it, `${at}: a clean ${it.slot}`);
      for (const s of worn()) assert.equal(g.gear[s].slot, s, `${at}: the ${s} worn where it goes`);
    }
  }
  for (const kind of ['wear', 'stash', 'gamble', 'sell', 'wearFrom']) assert.ok(done[kind] > 0, `some ${kind} was done`);
}, 'knight', { mode: 'ranked', bank: 2000, sealedGear: true, stash: [piece(51, 'helm'), piece(52, 'armor')], gear: { boots: piece(53, 'boots') } }));
