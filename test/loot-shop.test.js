// Nanni's shop (game/loot/stock.js, game/loot/loot.js): what his stall holds at a visit, rolled as
// the shop opens from shared/trade.js's private stream, and every rule of buying, gambling, selling
// and his four services, paid from the one purse (tonight's gold and the bank, the bank first). The
// screens draw what these give and ask through them, so the rules are tested here without a screen
// (SPEC2 section 8.2, loot-shop).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { STALL } from '../public/js/game/stall.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, MAX_STASH } from '../public/js/shared/profile.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { LOOT } from '../public/js/data/loot.js';
import { say } from '../public/js/data/nanni.js';
import { potionPrice, pouchPrice } from '../public/js/game/loot/prices.js';
import { stallShelf, stallWare, buyPrice, gamblePrice, TRADE_PRICE, STALL_GAMBLES } from '../public/js/shared/trade.js';
import { rollItem, itemPrice, LEGENDARY } from '../public/js/shared/items.js';

// The run's seed, given, so that two nights made one after the other meet the same horde.
const SEED = 4242;
// A Knight's night with no horde of its own, who cannot die (the pattern of test/stall.test.js).
// o: more of the Game's options (another hero, a mode, the bank, the stash, worn gear, runFrom).
function night(o = {}) {
  const g = new Game({ hero: 'knight', mode: 's15', seed: SEED, meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
  g.spawner.update = () => {};
  g.player.devGod = true;
  return g;
}
function withDice(fn) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(61);
  input.bot = { x: 0, y: 0 };
  try {
    return fn();
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
const gameCase = (fn, o) => withDice(() => {
  const g = night(o);
  return fn(g, g.player, g.loot);
});
// His shop at a moment of the night, any shop open before closed (each close ends a visit).
function shopAt(g, t) {
  g.loot.closeShop();
  g.time = t;
  return g.loot.openShop();
}
// Open exactly at the n-th stall for this mode.
const at = (g, n) => shopAt(g, g.mode === 'ranked' ? STALL.first + (n - 1) * STALL.every : STALL.night[n - 1]);
// A visit's gear pieces.
const gearOf = (v) => v.gear.map((w) => w.item);
// A piece of gear for a slot, the same every time for a k.
const piece = (k, slot, o = {}) => rollItem(mulberry32(k), { slot, hero: 'knight', ...o });
// The purse, both of its sides, and what the run counts of the night's gold.
const purse = (g) => ({ gold: g.gold, bank: g.kit.bank, found: g.stats.gold, spent: g.stats.spent });

test('the same runFrom, stall and hero give the same gear stock; another stall or another run another; stall 2 is the same whether stall 1 was visited or not', () => withDice(() => {
  for (const hero of ['knight', 'necromancer']) {
    const a = night({ hero, runFrom: 7 }), b = night({ hero, runFrom: 7 }), c = night({ hero, runFrom: 7 });
    const va = at(a, 1), vb = at(b, 1);
    assert.deepEqual(gearOf(va), gearOf(vb), hero);
    assert.deepEqual(gearOf(va), stallShelf(7, 1, hero), `${hero}: the shared roller's shelf`);
    assert.deepEqual(va.kinds, vb.kinds, hero);
    const twoA = at(a, 2), twoC = at(c, 2);
    assert.deepEqual(gearOf(twoA), gearOf(twoC), `${hero}: stall 1 visited or skipped`);
    assert.deepEqual(gearOf(twoA), stallShelf(7, 2, hero));
    assert.notDeepEqual(gearOf(va), gearOf(twoA), `${hero}: another stall, another stock`);
    assert.notDeepEqual(gearOf(at(night({ hero, runFrom: 8 }), 1)), gearOf(va), `${hero}: another run, another stock`);
  }
}));

test("the shop rolls none of the game's dice: opening, every row, cell and sheet, buying to wear and to the stash, gambling, selling worn, stashed and found, wearing and putting away", () => gameCase((g, p, L) => {
  g.time = STALL.night[0];
  g.gold = 100000;
  g.queueItem(piece(31, 'gloves'));
  g.queueItem(piece(32, 'boots'));
  g.queueItem(piece(33, 'amulet'));
  const random = Math.random;
  Math.random = () => {
    throw new Error('the shop rolled a die');
  };
  try {
    const v = L.openShop();
    assert.equal(v.gear.length, 3);
    assert.equal(v.kinds.length, 5);
    for (const tab of ['buy', 'gamble', 'services']) L.rows(tab);
    L.cells();
    L.sheet({ ware: 0 }, { shop: true });
    L.sheet({ kind: 0 }, { shop: true });
    L.sheet({ sundry: 'potion' }, { shop: true });
    L.sheet({ stash: 0 }, { shop: true });
    L.sheet({ find: 0 }, { shop: true });
    L.sheet({ find: 0 });
    assert.equal(L.act({ ware: 0 }, 'wear').ok, true, 'bought and worn');
    L.sheet({ worn: v.gear[0].item.slot }, { shop: true });
    L.sheet({ worn: v.gear[0].item.slot });
    assert.equal(L.act({ ware: 1 }, 'stash').ok, true, 'bought to the stash');
    const won = L.act({ kind: 0 }, 'gamble');
    assert.equal(won.ok, true);
    L.sheet({ stash: g.kit.stash.indexOf(won.item) }, { shop: true, sure: true });
    assert.equal(L.act({ worn: v.gear[0].item.slot }, 'sell').ok, true, 'a worn piece sold');
    assert.equal(L.act({ stash: g.kit.stash.indexOf(won.item) }, 'sell').ok, true, 'a stash piece sold');
    assert.equal(L.act({ find: 0 }, 'sell').ok, true, 'a find sold');
    assert.equal(L.act({ stash: 0 }, 'wearFrom').ok, true, 'worn from the stash');
    assert.equal(L.act({ find: 1 }, 'wearFrom').ok, true, 'a find worn');
    assert.equal(L.act({ worn: 'boots' }, 'put').ok, true, 'put away');
    assert.equal(L.act({ find: 2 }, 'stashFind').ok, true, 'a find stashed');
    assert.equal(L.buySundry('pouch').ok, true);
    assert.equal(L.buySundry('potion').ok, true);
    for (const tab of ['buy', 'gamble', 'services']) L.rows(tab);
    L.cells();
    L.closeShop();
    L.cells();
  } finally {
    Math.random = random;
  }
}, { sealedGear: true, stash: [piece(21, 'helm'), piece(22, 'shield')] }));

test('a purchase costs exactly its price, the bank first, never moves the gold found and is counted as spent', () => {
  gameCase((g, p, L) => {
    g.gold = 300;
    const v = at(g, 2), found = g.stats.gold;
    let spent = 0;
    // Each one paid wholly from the bank, which holds enough: tonight's gold does not move.
    const pays = (price, act) => {
      const before = purse(g);
      assert.equal(act().ok, true);
      spent += price;
      assert.deepEqual(purse(g), { gold: before.gold, bank: before.bank - price, found, spent }, 'from the bank');
      assert.equal(g.kit.drawn, spent, 'drawn from the bank, gross');
    };
    const w = v.gear[0], k = v.kinds[0];
    assert.equal(w.price, buyPrice(w.item));
    assert.equal(w.price, TRADE_PRICE.buy * itemPrice(w.item));
    assert.equal(k.price, gamblePrice(k.k));
    assert.equal(v.potionPrice, potionPrice(v.m));
    assert.equal(v.pouchPrice, pouchPrice(v.m));
    pays(w.price, () => L.buy(0, 'stash'));
    pays(k.price, () => L.gamble(0));
    pays(v.pouchPrice, () => L.buySundry('pouch'));
    pays(v.potionPrice, () => L.buySundry('potion'));
    assert.equal(v.gambled, 1);
    assert.equal(g.kit.bank, 2000 - spent);
    assert.equal(g.gold, 300, "tonight's gold untouched");
  }, { bank: 2000 });
  // A bank short of the price: all of it, and the rest from tonight's gold.
  gameCase((g) => {
    g.gold = 1000;
    const v = at(g, 1), price = v.gear[0].price;
    assert.ok(price > 50);
    assert.equal(g.loot.buy(0, 'stash').ok, true);
    assert.deepEqual(purse(g), { gold: 1000 - (price - 50), bank: 0, found: 0, spent: price });
    assert.equal(g.kit.drawn, 50);
  }, { bank: 50 });
});

const ware0 = stallWare(0, 1, 0, 'knight'), price0 = buyPrice(ware0);

test('a purchase refused leaves the purse as it was: too poor, no place for it, sold already, the throws made, the belt full, the stall gone', () => {
  const poor = { ok: false, why: say('poor') };
  // Too poor: an empty purse buys nothing at all.
  gameCase((g, p, L) => {
    at(g, 1);
    g.gold = 0;
    assert.deepEqual(L.buy(0, 'wear'), poor);
    assert.deepEqual(L.buy(1, 'stash'), poor);
    assert.deepEqual(L.gamble(0), poor);
    assert.deepEqual(L.buySundry('potion'), poor);
    assert.deepEqual(L.buySundry('pouch'), poor);
    assert.deepEqual(L.serve('reroll'), poor);
    assert.deepEqual(purse(g), { gold: 0, bank: 0, found: 0, spent: undefined }, 'nothing spent');
    assert.equal(g.kit.report(), null, 'and nothing to report');
  });
  // The purse is both sides together: one short of the price is refused, the price itself buys.
  gameCase((g, p, L) => {
    const v = at(g, 1);
    assert.deepEqual(gearOf(v)[0], ware0);
    g.gold = 10;
    assert.equal(g.purse(), price0 - 1);
    assert.deepEqual(L.buy(0, 'wear'), poor);
    assert.deepEqual(L.buy(0, 'stash'), poor);
    assert.deepEqual(L.act({ ware: 0 }, 'wear'), { ...poor, said: say('poor') });
    assert.deepEqual(purse(g), { gold: 10, bank: price0 - 11, found: 0, spent: undefined });
    g.gold = 11;
    assert.equal(L.buy(0, 'stash').ok, true, 'the purse exactly the price');
    assert.deepEqual([g.gold, g.kit.bank], [0, 0]);
  }, { bank: price0 - 11 });

  // No place: the stash full, a piece worn in the ware's slot.
  const full = Array.from({ length: MAX_STASH }, (_, i) => piece(100 + i, 'helm'));
  gameCase((g, p, L) => {
    const v = at(g, 1), stashFull = { ok: false, why: say('stashFull') };
    assert.equal(say('stashFull'), 'Your inventory is full.');
    assert.equal(g.kit.room, 0);
    const before = purse(g);
    assert.deepEqual(L.buy(0, 'wear'), stashFull, 'the worn piece would have nowhere to go');
    assert.deepEqual(L.buy(0, 'stash'), stashFull);
    assert.deepEqual(L.gamble(0), stashFull);
    assert.deepEqual(purse(g), before);
    assert.equal(g.kit.deals.length, 0);
    // Worn into an empty slot it needs no room.
    const free = v.gear.findIndex((w) => !g.gear[w.item.slot]);
    if (free >= 0) {
      assert.equal(L.buy(free, 'wear').ok, true, 'into an empty slot');
      assert.equal(g.gear[v.gear[free].item.slot], v.gear[free].item);
      assert.equal(g.kit.stash.length, MAX_STASH);
    }
  }, { bank: 5000, stash: full, gear: { [ware0.slot]: piece(99, ware0.slot) } });

  // Sold already, three throws, the belt full, the stall gone.
  gameCase((g, p, L) => {
    const v = at(g, 1);
    assert.equal(L.buy(1, 'stash').ok, true);
    const before = purse(g);
    assert.deepEqual(L.buy(1, 'stash'), { ok: false, why: 'Sold.' });
    assert.deepEqual(L.buy(1, 'wear'), { ok: false, why: 'Sold.' });
    assert.equal(v.gear[1].sold, true);
    assert.deepEqual(purse(g), before);
    for (let j = 0; j < STALL_GAMBLES; j++) assert.equal(L.gamble(j % v.kinds.length).ok, true, `throw ${j + 1}`);
    const thrown = purse(g);
    assert.deepEqual(L.gamble(0), { ok: false, why: 'Three throws a visit.' });
    assert.equal(v.gambled, STALL_GAMBLES);
    L.potions = L.potionCap;
    assert.deepEqual(L.buySundry('potion'), { ok: false, why: say('beltFull') });
    assert.deepEqual(purse(g), thrown);
    L.closeShop();
    const gone = { ok: false, why: 'The stall is gone.' };
    assert.deepEqual(L.buy(0, 'wear'), gone);
    assert.deepEqual(L.gamble(1), gone);
    assert.deepEqual(L.buySundry('potion'), gone);
    assert.deepEqual(L.serve('reroll'), gone);
    assert.deepEqual(L.sell({ stash: 0 }), { ok: false, gold: 0, why: 'The stall is gone.' });
    assert.deepEqual(purse(g), thrown);
  }, { bank: 5000 });
});

test('one of the stall services a visit, by its id, through takeCard; the rows are the stall\'s wares in their order', () => gameCase((g, p, L) => {
  g.addPassive('might');
  g.gold = 5000;
  const v = at(g, 1), ids = ['heal', 'whet', 'polish', 'reroll', 'casket'];
  assert.deepEqual(g.stallCards().map((c) => c.id), ids);
  assert.deepEqual(L.rows('services').map((r) => r.id), ids);
  const taken = [];
  const take = g.takeCard;
  g.takeCard = function (c) {
    taken.push(c.id);
    return take.call(this, c);
  };
  try {
    const card = g.stallCards().find((c) => c.id === 'reroll'), gold = g.gold, rerolls = p.rerolls;
    assert.equal(L.serve('reroll').ok, true);
    assert.equal(p.rerolls, rerolls + 1);
    assert.equal(g.gold, gold - card.price);
    assert.equal(g.stats.spent, card.price);
    assert.deepEqual(taken, ['reroll']);
    assert.equal(v.served, LOOT.services);
    const after = g.gold;
    assert.deepEqual(L.serve('whet'), { ok: false, why: say('oneJob') });
    assert.equal(g.gold, after);
    assert.deepEqual(taken, ['reroll'], 'no second card taken');
    for (const row of L.rows('services')) {
      if (row.id === 'reroll') {
        assert.equal(row.tag, 'DONE');
        assert.equal(row.sold, true);
      } else {
        assert.equal(row.disabled, true, row.id);
        assert.equal(row.pane.why, say('oneJob'), row.id);
      }
    }
  } finally {
    delete g.takeCard;
  }
}));

test('act({ service: \'heal\' }, \'serve\') is serve(\'heal\'): a Healing Draught, never at full health; no row answers BUY', () => gameCase((g, p, L) => {
  g.gold = 5000;
  at(g, 1);
  p.hp = p.maxHp;
  assert.deepEqual(L.serve('heal'), { ok: false, why: 'Full health' });
  assert.equal(g.gold, 5000);
  const asked = [], serve = L.serve;
  L.serve = function (id) {
    asked.push(id);
    return serve.call(this, id);
  };
  try {
    p.hp = Math.round(p.maxHp / 4);
    const hp = p.hp, price = g.stallCards()[0].price;
    assert.deepEqual(L.act({ service: 'heal' }, 'buy'), { ok: false, why: 'The stall is gone.' }, 'BUY is no service\'s id');
    assert.deepEqual(L.act({ sundry: 'potion' }, 'buy'), { ok: false, why: 'The stall is gone.' }, 'nor a potion\'s');
    assert.deepEqual(asked, [], 'so nothing is served');
    assert.equal(L.act({ service: 'heal' }, 'serve').ok, true);
    assert.deepEqual(asked, ['heal']);
    assert.ok(p.hp > hp, 'healed');
    assert.equal(g.gold, 5000 - price);
  } finally {
    delete L.serve;
  }
}));

test('a service whose card is gone once taken keeps its DONE row: the Relic Polish on his last relic under its top', () => gameCase((g, p, L) => {
  const top = PASSIVES.might.max;
  g.addPassive('might', top - 1);
  g.gold = 5000;
  at(g, 1);
  const card = g.stallCards().find((c) => c.id === 'polish');
  assert.ok(card);
  assert.equal(L.serve('polish').ok, true);
  assert.equal(p.passives.get('might'), top);
  assert.equal(g.stallCards().some((c) => c.id === 'polish'), false, 'the game deals no polish now');
  const rows = L.rows('services');
  assert.deepEqual(rows.map((r) => r.id), ['heal', 'whet', 'polish', 'reroll', 'casket'], 'no row moves up');
  const row = rows.find((r) => r.id === 'polish');
  assert.equal(row.key, 'svc_polish');
  assert.equal(row.tag, 'DONE');
  assert.equal(row.sold, true);
  assert.equal(row.disabled, true);
  assert.equal(row.primary, null);
  assert.equal(row.price, card.price);
  assert.equal(row.icon, PASSIVES.might.icon);
  assert.equal(row.pane.sub, `${PASSIVES.might.name} rises to rank ${top}.`);
  assert.equal(row.pane.why, null);
  const sheet = L.sheet({ service: 'polish' }, { shop: true });
  assert.equal(sheet.title, 'Service');
  assert.deepEqual(sheet.actions, []);
}));

test('the belt is potionCap cells of potions, and a potion\'s sheet has no action', () => gameCase((g, p, L) => {
  let belt = L.cells().belt;
  assert.equal(belt.length, L.potionCap);
  assert.ok(belt.every((c) => c.kind === 'potion' && c.empty));
  L.potions = 1;
  belt = L.cells().belt;
  assert.equal(belt.length, LOOT.potion.base);
  assert.ok(belt.every((c) => c.kind === 'potion'));
  assert.deepEqual(belt[0].ref, { potion: 0 });
  assert.equal(belt[0].empty, false);
  assert.equal(belt[1].empty, true);
  assert.deepEqual(L.sheet({ potion: 0 }).actions, []);
  assert.deepEqual(L.sheet({ potion: 0 }, { shop: true }).actions, []);
}));

test('the free sample comes once a run, at the first shop', () => gameCase((g, p, L) => {
  const v = at(g, 1);
  assert.equal(L.potions, 1);
  assert.equal(L.seen, true);
  assert.equal(v.said, say('sample'));
  for (const n of [2, 3]) {
    at(g, n);
    assert.equal(L.potions, 1, `stall ${n}`);
  }
}));

// A gamble's price is above the best expected sale of what it gives (shared/trade.js: 0.829 x 120 +
// 0.171 x 750 = 228 at the highest legendary chance), so its piece sold back at once pays less,
// but for a legendary (750), which may pay more than one throw cost. Over three hundred throws the
// purse only falls.
test('a gamble sold back from its reveal pays less than it cost but for a legendary, and three hundred of them only lose gold', () => gameCase((g, p, L) => {
  const found = g.stats.gold;
  let rounds = 0, paid = 0, sold = 0;
  for (let n = 1; rounds < 300 && n <= 120; n++) {
    const v = at(g, n);
    for (let j = 0; j < STALL_GAMBLES; j++) {
      const kind = v.kinds[j], before = g.purse(), got = L.gamble(j);
      assert.equal(got.ok, true, `throw ${j} of stall ${n}`);
      assert.ok(got.item.rarity >= 2, 'never plain');
      const sale = L.sell({ stash: g.kit.stash.indexOf(got.item) });
      assert.equal(sale.ok, true);
      assert.equal(sale.gold, itemPrice(got.item));
      assert.equal(g.purse(), before - kind.price + sale.gold);
      if (got.item.rarity < LEGENDARY) assert.ok(sale.gold < kind.price, `a ${kind.price} gamble sold back for ${sale.gold}`);
      paid += kind.price;
      sold += sale.gold;
      rounds++;
    }
  }
  assert.equal(rounds, 300);
  assert.ok(sold < paid, `${rounds} throws cost ${paid} and sold back for ${sold}`);
  assert.equal(g.kit.bank, 1e6 - paid + sold);
  assert.deepEqual([g.gold, g.stats.gold], [0, found], 'gold found never moves');
  assert.equal(g.stats.sold, sold);
}, { bank: 1e6, mode: 'ranked' }));
