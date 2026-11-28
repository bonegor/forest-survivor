// Nanni's shop (the loot layer of 27 November 2026; game/loot/stock.js, game/loot/loot.js): what his
// stall holds at a visit, rolled once as the shop opens from a stream of its own, and every rule of
// buying, gambling, selling and his four old services. The screens draw what these give and ask
// through them, so the rules are tested here without a screen (SPEC section 10, loot-shop).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { STALL } from '../public/js/game/stall.js';
import { shopRng } from '../public/js/game/loot/stock.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses, openFor } from '../public/js/shared/profile.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { HEROES, SHARED_WEAPONS, weaponsFor } from '../public/js/data/heroes.js';
import { isCopper, WHIP_ID, GOOD_COPPER_ID } from '../public/js/data/copper.js';
import { LOOT, itemisable } from '../public/js/data/loot.js';
import { say } from '../public/js/data/nanni.js';
import { plainItem, setCraft, listPrice, bundlePrice, potionPrice, pouchPrice, sellPrice } from '../public/js/game/loot/forge.js';

// The run's seed, given, so that two nights made one after the other meet the same shelves.
const SEED = 4242;
// A Knight's night with no horde of its own, who cannot die (the pattern of test/stall.test.js).
// o: more of the Game's options (another hero, slots, a mode, a profile's locks).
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
// At the night's n-th stall (1 is STALL.first's, 5 the 14:30 one).
const at = (g, n) => shopAt(g, STALL.first + (n - 1) * STALL.every);
// Everything a visit holds of weapons: its wares' and its bundles' items.
const stock = (v) => [...v.wares, ...v.bundles].map((x) => x.item);
const kindsInHand = (p) => new Set(p.weapons.map((w) => w.baseId));
const inHand = (p, id) => p.weapons.find((w) => w.baseId === id);
// A Magic item made by hand (forge.js makes one so).
const magic = (id, lvl, affixes) => ({ ...plainItem(id, lvl), q: 1, affixes: affixes.map(([a, t]) => ({ a, t })) });
const RECRUIT = 'footman';
const HERO_IDS = ['knight', 'necromancer', RECRUIT, 'eanasir'];

test('slot A and the first bundle are the visit\'s signature, level 1 and Magic or better: the Knight, both of the Necromancer\'s by turns, a recruit', () => {
  for (const hero of ['knight', 'necromancer', RECRUIT]) {
    gameCase((g, p) => {
      const unique = HEROES[hero].unique;
      for (const n of [1, 2, 3]) {
        const v = at(g, n), a = v.wares[0], sig = unique[(n - 1) % unique.length];
        assert.equal(a.item.id, sig, `${hero} at stall ${n}`);
        assert.equal(a.sig, true);
        assert.equal(a.item.lvl, 1);
        assert.ok(a.item.q >= 1, 'Magic or better');
        assert.equal(a.price, listPrice(a.item, v.m, true));
        assert.equal(v.bundles[0].item.id, sig);
        assert.equal(v.bundles[0].price, bundlePrice(v.tier, v.m, true, 1));
      }
    }, { hero });
  }
});

test('for Ea-nasir neither the Whip nor Good Copper is sold: slot A is a new kind by slot C\'s rule and bundles 1 to 3 are absent', () => gameCase((g, p) => {
  const v = at(g, 1), held = kindsInHand(p);
  assert.ok(held.has(WHIP_ID) && held.has(GOOD_COPPER_ID));
  for (const item of stock(v)) {
    assert.notEqual(item.id, WHIP_ID);
    assert.notEqual(item.id, GOOD_COPPER_ID);
    assert.equal(held.has(item.id), false, `${item.id} is a new kind`);
  }
  assert.equal(v.wares.length, 4);
  for (const i of [0, 1, 2]) {
    assert.equal(v.wares[i].item.q, 0, `ware ${i} is plain at the first stall`);
    assert.equal(v.wares[i].item.lvl, 1);
  }
  assert.equal(v.bundles.length, LOOT.bundles - 3, 'only the two new-kind bundles');
  assert.equal(v.line, say('eanasir', 0), 'he is greeted by name');
}, { hero: 'eanasir' }));

test('no stock is copper or a kind he may not have: outside weaponsFor, banished in hand or not, lost to copper, granted by gear, locked', () => {
  for (const hero of HERO_IDS) {
    gameCase((g, p) => {
      g.addWeapon('axe', 2);
      g.banished.add('weapon:axe');
      g.banished.add('weapon:blades');
      g.copperLostWeapons.add('glaive');
      p.gearRanks.weapons.add('thorns');
      const out = new Set(['axe', 'blades', 'glaive', 'thorns']);
      for (let n = 1; n <= 5; n++) {
        const v = at(g, n), held = kindsInHand(p), fresh = new Map();
        for (const item of stock(v)) {
          const id = item.id, what = `${hero} at stall ${n}: ${id}`;
          assert.equal(out.has(id), false, what);
          assert.equal(isCopper(id), false, what);
          assert.ok(weaponsFor(p.hero).includes(id), what);
          assert.ok(g.weaponOpen(id), what);
          assert.ok(itemisable(id), what);
          if (!held.has(id)) fresh.set(id, (fresh.get(id) || 0) + 1);
        }
        assert.ok(fresh.size > 0, `${hero} at stall ${n} is sold new kinds`);
        for (const [id, count] of fresh) assert.equal(count, 1, `${hero}: ${id} once a visit`);
      }
    }, { hero, maxWeapons: 4 });
    // A fresh profile's locks: only what the Codex has opened.
    gameCase((g) => {
      assert.ok(SHARED_WEAPONS.some((id) => itemisable(id) && !g.weaponOpen(id)), 'some shared weapon is locked');
      for (let n = 1; n <= 3; n++) for (const item of stock(at(g, n))) assert.ok(g.weaponOpen(item.id), `${hero}: ${item.id} is open`);
    }, { hero, open: openFor(defaultProfile(), hero) });
  }
  // Copper in hand: never on the shelf, nor the kind it took.
  gameCase((g, p) => {
    p.weapons[0].level = 3;
    g.addWeapon('axe', 1);
    g.inCrypt = { key: '2,0', depth: 1 };
    try {
      assert.equal(g.infestCopper(), true);
    } finally {
      g.inCrypt = null;
    }
    for (let n = 1; n <= 3; n++) {
      for (const item of stock(at(g, n))) {
        assert.equal(isCopper(item.id), false, item.id);
        assert.notEqual(item.id, 'axe');
      }
    }
  });
});

test('the same seed, stall and hero give the same stock; another stall another; stall 2 is the same whether stall 1 was visited or not', () => withDice(() => {
  for (const hero of ['knight', 'necromancer']) {
    const a = night({ hero }), b = night({ hero }), c = night({ hero });
    const va = at(a, 1), vb = at(b, 1);
    assert.deepEqual(va.wares, vb.wares, hero);
    assert.deepEqual(va.bundles, vb.bundles, hero);
    const twoA = at(a, 2), twoC = at(c, 2);
    assert.deepEqual(twoA.wares, twoC.wares, `${hero}: stall 1 visited or skipped`);
    assert.deepEqual(twoA.bundles, twoC.bundles);
    assert.notDeepEqual(stock(va), stock(twoA), `${hero}: another stall, another stock`);
  }
  assert.notEqual(shopRng(SEED, 1)(), shopRng(SEED, 2)(), 'each stall its own stream');
}));

test('the shop rolls none of the game\'s dice: opening, every row, cell and sheet, buying, gambling, equipping, selling, dropping', () => gameCase((g, p, L) => {
  g.time = STALL.first;
  g.gold = 100000;
  const random = Math.random;
  Math.random = () => {
    throw new Error('the shop rolled a die');
  };
  try {
    const v = L.openShop();
    assert.equal(v.wares.length, 4);
    L.rows('buy');
    L.rows('gamble');
    L.cells();
    L.sheet({ ware: 0 }, { shop: true });
    L.sheet({ bundle: 0 }, { shop: true });
    L.sheet({ sundry: 'potion' }, { shop: true });
    assert.equal(L.buy(0).ok, true, 'his signature reforged');
    assert.equal(L.buy(1, 'pack').ok, true);
    assert.equal(L.act({ ware: 2 }, 'pack').ok, true);
    assert.equal(L.buySundry('pouch').ok, true);
    assert.equal(L.buySundry('potion').ok, true);
    const won = L.gamble(0);
    assert.equal(won.ok, true);
    L.sheet({ item: won.item }, { shop: true });
    L.cells();
    const first = L.pack[0];
    assert.equal(L.act({ item: first }, 'equip').ok, true);
    assert.equal(L.equip(L.pack[0]), true);
    assert.equal(L.sell({ item: won.item }).ok, true);
    assert.equal(L.act({ w: inHand(p, first.id) }, 'sell').ok, true);
    assert.equal(L.buy(3, 'pack').ok, true);
    assert.equal(L.drop(L.pack.at(-1)), true);
    L.rows('buy');
    L.rows('gamble');
    L.cells();
  } finally {
    Math.random = random;
  }
}));

test('a purchase costs exactly its price, never moves the gold found and is counted as spent', () => gameCase((g, p, L) => {
  g.gold = 100000;
  const v = at(g, 2), found = g.stats.gold;
  let spent = 0;
  const pays = (price, act) => {
    const gold = g.gold;
    assert.equal(act().ok, true);
    assert.equal(g.gold, gold - price);
    spent += price;
    assert.equal(g.stats.spent, spent);
    assert.equal(L.stats.spent, spent);
    assert.equal(g.stats.gold, found, 'not gold found');
  };
  const w = v.wares[0], b = v.bundles[0];
  assert.equal(w.price, listPrice(w.item, v.m, w.sig));
  assert.equal(b.price, bundlePrice(v.tier, v.m, b.sig, b.item.lvl));
  assert.equal(v.potionPrice, potionPrice(v.m));
  assert.equal(v.pouchPrice, pouchPrice(v.m));
  pays(w.price, () => L.buy(0));
  pays(b.price, () => L.gamble(0));
  pays(v.pouchPrice, () => L.buySundry('pouch'));
  pays(v.potionPrice, () => L.buySundry('potion'));
  assert.equal(L.stats.bundles, 1);
}));

test('a purchase refused leaves the gold as it was: too poor, no place for it, sold already, the stall gone', () => gameCase((g, p, L) => {
  const v = at(g, 1);
  g.gold = 0;
  const poor = { ok: false, why: say('poor') };
  assert.deepEqual(L.buy(0), poor);
  assert.deepEqual(L.buy(1, 'pack'), poor);
  assert.deepEqual(L.gamble(0), poor);
  assert.deepEqual(L.buySundry('potion'), poor);
  assert.deepEqual(L.buySundry('pouch'), poor);
  assert.deepEqual(L.serve('reroll'), poor);
  assert.equal(g.gold, 0);
  assert.equal(g.stats.spent, undefined, 'nothing spent');

  g.gold = 100000;
  for (let i = 0; i < LOOT.pack; i++) L.pack.push(plainItem('glaive', 1));
  const full = { ok: false, why: say('packFull') };
  assert.deepEqual(L.buy(1, 'pack'), full);
  assert.deepEqual(L.gamble(0), full);
  L.potions = L.potionCap;
  assert.deepEqual(L.buySundry('potion'), { ok: false, why: say('beltFull') });
  assert.equal(g.gold, 100000);

  L.pack.length = 0;
  assert.equal(L.buy(1, 'pack').ok, true);
  assert.equal(L.gamble(0).ok, true);
  const gold = g.gold;
  assert.deepEqual(L.buy(1), { ok: false, why: 'Sold.' });
  assert.deepEqual(L.gamble(0), { ok: false, why: 'Sold.' });
  assert.equal(v.wares[1].sold, true);
  assert.equal(g.gold, gold);

  L.closeShop();
  const gone = { ok: false, why: 'The stall is gone.' };
  assert.deepEqual(L.buy(0), gone);
  assert.deepEqual(L.gamble(1), gone);
  assert.deepEqual(L.buySundry('potion'), gone);
  assert.deepEqual(L.serve('reroll'), gone);
  assert.equal(g.gold, gold);
}));

test('no sequence of purchases, gambles, equips, swaps and sales puts more weapons in hand than he has slots', () => gameCase((g, p, L) => {
  g.gold = 1e7;
  const rng = mulberry32(11), of = (list) => list[Math.floor(rng() * list.length)];
  for (const n of [1, 2, 3, 4, 1, 2, 3, 4]) {
    const v = at(g, n);
    for (let step = 0; step < 30; step++) {
      const r = rng(), free = p.weapons.filter((w) => L.bound(w) === null);
      if (r < 0.3) L.buy(Math.floor(rng() * v.wares.length), rng() < 0.5 ? 'auto' : 'pack');
      else if (r < 0.5) L.gamble(Math.floor(rng() * v.bundles.length));
      else if (r < 0.7 && L.pack.length) L.act({ item: of(L.pack) }, 'equip');
      else if (r < 0.85 && L.pack.length && free.length) L.act({ item: of(L.pack) }, 'swap', of(free));
      else if (free.length && rng() < 0.5) L.sell({ w: of(free) });
      else if (L.pack.length) L.sell({ item: of(L.pack) });
      assert.ok(p.weapons.length <= g.maxWeapons, `${p.weapons.length} weapons at stall ${n}, step ${step}`);
      assert.ok(L.pack.length <= LOOT.pack);
      assert.equal(new Set(p.weapons.map((w) => w.baseId)).size, p.weapons.length, 'no kind twice in hand');
    }
  }
}));

test('full hands, every weapon bound: only kinds in hand are sold, and a slot that falls back to one is level 1 and Magic or better', () => gameCase((g, p) => {
  for (const id of ['axe', 'blades']) assert.equal(g.addWeapon(id, 8).evolve(), true);
  assert.equal(p.weapons.length, g.maxWeapons);
  assert.ok(p.weapons.every((w) => g.loot.bound(w) !== null));
  const held = new Set(['sword', 'axe', 'blades']);
  for (const n of [1, 2]) {
    const v = at(g, n);
    for (const item of stock(v)) assert.ok(held.has(item.id), `stall ${n}: ${item.id} is in hand`);
    for (const w of v.wares) {
      assert.equal(w.item.lvl, 1, `stall ${n}`);
      assert.ok(w.item.q >= 1, `stall ${n}: ${w.item.id} Magic or better`);
    }
  }
}));

test('full hands, one weapon free at level 6: new kinds come at 6 or 7 and say which weapon they would replace; once it is ready to evolve, none is sold', () => gameCase((g, p, L) => {
  g.gold = 100000;
  assert.equal(g.addWeapon('axe', 8).evolve(), true);
  const free = g.addWeapon('lightning', 6);
  assert.equal(p.weapons.length, g.maxWeapons);
  const v = at(g, 2), held = kindsInHand(p), name = WEAPONS.lightning.name;
  const rows = L.rows('buy').filter((r) => r.kind === 'ware'), bundles = L.rows('gamble');
  const freshWares = v.wares.map((w, i) => i).filter((i) => !held.has(v.wares[i].item.id));
  const freshBundles = v.bundles.map((b, i) => i).filter((i) => !held.has(v.bundles[i].item.id));
  assert.ok(freshWares.length > 0 && freshBundles.length > 0, 'new kinds are on sale');
  for (const i of freshWares) {
    const lvl = v.wares[i].item.lvl;
    assert.ok(lvl >= 6 && lvl <= 7, `ware ${i} at level ${lvl}`);
    assert.ok(rows[i].pane.will.text.includes(name), rows[i].pane.will.text);
  }
  for (const i of freshBundles) {
    const lvl = v.bundles[i].item.lvl;
    assert.ok(lvl >= 6 && lvl <= 7, `bundle ${i} at level ${lvl}`);
    assert.ok(bundles[i].pane.will.text.includes(name), bundles[i].pane.will.text);
  }

  free.level = 8;
  free.recompute();
  g.addPassive(WEAPONS.lightning.evo.with);
  assert.equal(L.bound(free), 'ready');
  const gold = g.gold, noHand = { ok: false, why: say('noHand') };
  for (const i of freshWares) {
    assert.deepEqual(L.buy(i), noHand);
    assert.deepEqual(L.buy(i, 'pack'), noHand);
  }
  for (const i of freshBundles) assert.deepEqual(L.gamble(i), noHand);
  assert.equal(g.gold, gold);
}));

test('the last Survival stall warns of dawn on every ware and bundle and asks twice; the stall before does not', () => gameCase((g, p, L) => {
  g.gold = 100000;
  const v = at(g, 5);
  assert.equal(g.time, g.duration - 30);
  assert.equal(v.late, 'Dawn in 0:30.');
  assert.equal(v.selling, false);
  assert.equal(v.line, say('shut'));
  const buy = L.rows('buy');
  for (const row of [...buy.filter((r) => r.kind === 'ware'), ...L.rows('gamble')]) {
    assert.equal(row.pane.late, 'Dawn in 0:30.', row.key);
    assert.equal(row.primary.confirm, true, row.key);
  }
  for (const kind of ['potion', 'pouch']) {
    const row = buy.find((r) => r.kind === kind);
    assert.ok(row, kind);
    assert.equal(row.primary.confirm, false, kind);
    assert.equal(row.pane.late, null, kind);
  }
  const toPack = L.sheet({ ware: 0 }, { shop: true }).actions.find((a) => a.id === 'pack');
  assert.ok(toPack, 'his signature can go to the pack');
  assert.equal(toPack.confirm, true);

  const before = at(g, 4);
  assert.equal(before.late, null);
  assert.equal(before.selling, true);
  for (const row of L.rows('buy').filter((r) => r.kind === 'ware')) assert.equal(row.pane.late, null);
}));

test('the dawn line counts whole seconds and is gone once none is left, overtime too; Nanni still buys nothing there', () => gameCase((g, p, L) => {
  g.gold = 100000;
  // A craft on his sword: ware A would replace it, the one purchase that asks twice without dawn.
  setCraft(p.weapons[0], magic('sword', 1, [['dmg', 1]]));
  assert.equal(shopAt(g, g.duration - 1).late, 'Dawn in 0:01.');
  for (const t of [g.duration - 0.5, g.duration, g.duration + 5, g.duration + 150]) {
    const v = shopAt(g, t);
    assert.equal(v.late, null, `at ${t}`);
    assert.equal(v.selling, false, `at ${t}`);
    assert.equal(L.sellOpen(), false);
    assert.equal(v.line, say('shut'), `at ${t}: his line is still the shut one`);
    for (const row of L.rows('buy').filter((r) => r.kind === 'ware')) {
      assert.equal(row.pane.late, null, row.key);
      assert.equal(row.primary.confirm, row.primary.short === 'REPLACE', `${row.key} at ${t}`);
    }
    assert.equal(L.rows('buy')[0].primary.short, 'REPLACE');
    for (const row of L.rows('gamble')) {
      assert.equal(row.pane.late, null);
      assert.equal(row.primary.confirm, false, row.key);
    }
    const toPack = L.sheet({ ware: 0 }, { shop: true }).actions.find((a) => a.id === 'pack');
    assert.equal(toPack.confirm, false);
    const item = { ...plainItem('glaive', 2), worth: 100 };
    L.pack.push(item);
    assert.equal(L.canSell({ item }).why, say('shut'));
    const ids = L.sheet({ item }, { shop: true }).actions.map((a) => a.id);
    assert.ok(ids.includes('drop') && !ids.includes('sell'), `at ${t}`);
    L.pack.length = 0;
  }
}));

test('one of the four old services a visit, by its id, through takeCard; the rows are the stall\'s wares in their order', () => gameCase((g, p, L) => {
  g.addPassive('might');
  g.gold = 5000;
  const v = at(g, 1), ids = ['heal', 'whet', 'polish', 'reroll'];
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

test('act({ service: \'heal\' }, \'buy\') is serve(\'heal\'): a Healing Draught, never at full health', () => gameCase((g, p, L) => {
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
    assert.equal(L.act({ service: 'heal' }, 'buy').ok, true);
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
  assert.deepEqual(rows.map((r) => r.id), ['heal', 'whet', 'polish', 'reroll'], 'no row moves up');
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

test('a stale Whetstone: its weapon sold, the Whetstone works on another and never gives the sold one back', () => gameCase((g, p, L) => {
  const sword = p.weapons[0];
  sword.level = 3;
  sword.recompute();
  const axe = g.addWeapon('axe', 1);
  g.gold = 5000;
  at(g, 1);
  assert.equal(g.stallCards().find((c) => c.id === 'whet').target, 'axe', 'the lowest weapon first');
  assert.equal(L.sell({ w: axe }).ok, true);
  assert.equal(L.serve('whet').ok, true);
  assert.equal(p.weapons.some((w) => w.baseId === 'axe'), false, 'the axe is not back');
  assert.equal(g.ownsWeapon('axe'), false);
  assert.equal(sword.level, 4, 'the Whetstone went to what he holds');
}));

test('Nanni buys until the last Survival minute and the night won; Ranked never shuts; DROP stands where SELL is shut', () => {
  gameCase((g, p, L) => {
    const item = { ...plainItem('glaive', 2), worth: 100 };
    L.pack.push(item);
    const ids = () => L.sheet({ item }, { shop: true }).actions.map((a) => a.id);
    g.time = g.duration - LOOT.sellShut - 0.5;
    assert.equal(L.sellOpen(), true);
    assert.ok(ids().includes('sell') && !ids().includes('drop'));
    assert.equal(L.sheet({ item }, { shop: true }).actions.find((a) => a.id === 'sell').label, 'SELL ' + sellPrice(item));
    assert.deepEqual(L.canSell({ item }), { ok: true, gold: sellPrice(item) });
    g.time = g.duration - LOOT.sellShut;
    assert.equal(L.sellOpen(), false);
    assert.deepEqual(L.canSell({ item }), { ok: false, gold: 0, why: say('shut') });
    assert.ok(ids().includes('drop') && !ids().includes('sell'));
    g.time = 100;
    assert.equal(L.sellOpen(), true);
    g.levelComplete = true;
    assert.equal(L.sellOpen(), false);
    assert.deepEqual(L.canSell({ item }), { ok: false, gold: 0, why: say('won') });
    assert.ok(ids().includes('drop') && !ids().includes('sell'));
    assert.equal(L.sell({ item }).ok, false);
    assert.ok(L.pack.includes(item));
    // The inventory never sells.
    const home = L.sheet({ item }).actions.map((a) => a.id);
    assert.ok(home.includes('drop') && !home.includes('sell'));
  });
  gameCase((g, p, L) => {
    const item = { ...plainItem('glaive', 2), worth: 100 };
    L.pack.push(item);
    for (const t of [STALL.first, 900, 5000]) {
      g.time = t;
      assert.equal(L.sellOpen(), true, `Ranked at ${t}`);
      const ids = L.sheet({ item }, { shop: true }).actions.map((a) => a.id);
      assert.ok(ids.includes('sell') && !ids.includes('drop'), `Ranked at ${t}`);
    }
  }, { mode: 'ranked' });
});

test('a pack item\'s SWAP FOR... offers each weapon in hand that may go, none that is bound', () => gameCase((g, p, L) => {
  const axe = g.addWeapon('axe', 2), blades = g.addWeapon('blades', 3);
  const item = plainItem('glaive', 2);
  L.pack.push(item);
  const swap = () => L.sheet({ item }).actions.find((a) => a.id === 'swap');
  assert.deepEqual(swap().choices.map((c) => c.arg), [axe, blades]);
  assert.deepEqual(swap().choices.map((c) => c.label), [`${WEAPONS.axe.name} LV 2`, `${WEAPONS.blades.name} LV 3`]);
  blades.level = 8;
  assert.equal(blades.evolve(), true);
  assert.deepEqual(swap().choices.map((c) => c.arg), [axe], 'an evolution stays');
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

test('a bought level 7 with its relic held is not ready to evolve; one level learned later it is', () => gameCase((g, p, L) => {
  g.addPassive(WEAPONS.axe.evo.with);
  g.gold = 100000;
  const v = at(g, 1), item = plainItem('axe', LOOT.stockTop);
  assert.equal(LOOT.stockTop, 7);
  v.wares.push({ item, price: listPrice(item, v.m, false), sig: false, sold: false });
  assert.deepEqual(L.buy(v.wares.length - 1), { ok: true, how: 'slot' });
  const w = inHand(p, 'axe');
  assert.equal(w.level, 7);
  assert.equal(g.evolvable().includes(w), false);
  w.levelUp();
  assert.equal(g.evolvable().includes(w), true);
}));

test('the free sample comes once a run, at the first shop', () => gameCase((g, p, L) => {
  const v = at(g, 1);
  assert.equal(L.potions, 1);
  assert.equal(L.sampled, true);
  assert.equal(L.seen, true);
  assert.equal(v.said, say('sample'));
  for (const n of [2, 3]) {
    at(g, n);
    assert.equal(L.potions, 1, `stall ${n}`);
  }
}));

test('a bundle sold back from its reveal always pays less than it cost: three hundred rounds, the gold only falls', () => gameCase((g, p, L) => {
  g.gold = 1e7;
  const found = g.stats.gold;
  let rounds = 0;
  for (let r = 0; rounds < 300 && r < 400; r++) {
    const v = at(g, 1 + (r % 4));
    for (let i = 0; i < v.bundles.length; i++) {
      const before = g.gold, got = L.gamble(i);
      assert.equal(got.ok, true, `bundle ${i} of visit ${r}`);
      assert.equal(L.sell({ item: got.item }).ok, true);
      assert.ok(g.gold < before, `bundle of ${v.bundles[i].price} sold back for ${g.gold - before + v.bundles[i].price}`);
      rounds++;
    }
  }
  assert.ok(rounds >= 300);
  assert.equal(g.stats.gold, found);
}));
