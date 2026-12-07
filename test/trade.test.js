import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mulberry32 } from '../public/js/engine/util.js';
import { RARITIES, LEGENDARY, SLOTS, rollItem, sanitizeItem, sameItem, itemPrice, weaponClass, legendaryChance } from '../public/js/shared/items.js';
import {
  tradeRng, TRADE, KINDS, kindFor, TRADE_PRICE, GAMBLE_PRICE, buyPrice, gamblePrice, GX_MAX,
  STALL_SHELF, STALL_GAMBLES, STALL_KINDS, STALL_CLOCK, villageMinute, gambleMinute, stallMinute,
  stallGambleMinute, stallVisits, villageShelf, villageGambleItem, stallWare, stallShelf, stallGambleKinds,
  stallGambleItem, owned, tradeOf, TRADE_REPORT_VERSION, supportsTradeReport,
} from '../public/js/shared/trade.js';

// The option mixes the other tests already roll gear with (crypts, spoils, gear menu,
// identification, HUD, screens), plus the ones trading adds without a clamp.
const MIXES = [
  {}, { minute: 3 }, { minute: 5 }, { slot: 'ring' }, { slot: 'helm' }, { slot: 'boots' },
  { slot: 'weapon', hero: 'knight', minute: 100, depth: 4 }, { slot: 'armor', hero: 'archer', minute: 10, depth: 2 },
  { minute: 7, depth: 2, hero: 'archer' }, { minute: 15, depth: 1, slot: 'weapon', hero: 'mage' },
];
const HEROES = ['knight', 'archer', 'mage'];
// A piece is clean when the server's check returns it unchanged.
const clean = (it) => assert.deepEqual(sanitizeItem(it), it, `sanitizeItem keeps ${JSON.stringify(it)}`);
const profile = (o = {}) => ({ runs: 12, best: { time: 540 }, heroes: ['knight', 'archer'], stash: [], gear: {}, gx: 0, ...o });

test('the rarity clamps at their defaults leave every roll and the stream where they were', () => {
  for (let k = 0; k < 5000; k++) {
    for (const base of [...MIXES, { minute: k % 16, depth: 1 + (k % 3) }]) {
      const a = mulberry32(k), b = mulberry32(k);
      assert.deepEqual(rollItem(b, { ...base, minRarity: 0, maxRarity: LEGENDARY }), rollItem(a, base));
      assert.equal(b(), a(), `the stream moved for seed ${k} and ${JSON.stringify(base)}`);
    }
  }
});

test('a gamble is never Common, a shelf never Legendary, jewelry never Common, and the clamped pieces stay valid', () => {
  for (let k = 0; k < 5000; k++) {
    const o = { minute: k % 16, depth: 1 + (k % 3), ...(k % 2 && { hero: HEROES[k % 3] }) };
    const gamble = rollItem(mulberry32(k), { ...o, minRarity: 2 });
    const shelf = rollItem(mulberry32(k), { ...o, maxRarity: 2 });
    assert.ok(gamble.rarity === 2 || gamble.rarity === LEGENDARY, `gamble ${k}: ${gamble.rarity}`);
    assert.ok(shelf.rarity === 0 || shelf.rarity === 2, `shelf ${k}: ${shelf.rarity}`);
    assert.equal(shelf.power, null);
    assert.equal(shelf.grant, undefined);
    for (const slot of ['ring', 'amulet']) assert.equal(rollItem(mulberry32(k), { ...o, slot, maxRarity: 2 }).rarity, 2);
    assert.ok(sanitizeItem(gamble), `gamble ${k} is a valid piece`);
    assert.ok(sanitizeItem(shelf), `shelf ${k} is a valid piece`);
  }
  // The clamp moves no draw, so a never-Common roll is legendary just as often as an open one.
  for (const minute of [0, 5, 10, 15]) {
    const rng = mulberry32(900 + minute);
    let legends = 0;
    for (let i = 0; i < 20000; i++) if (rollItem(rng, { minute, depth: 1, minRarity: 2 }).rarity === LEGENDARY) legends++;
    assert.ok(Math.abs(legends / 20000 - legendaryChance(minute)) < 0.01, `minute ${minute}: ${legends / 20000} vs ${legendaryChance(minute)}`);
  }
  // The shares the gamble rows advertise (4.7% at minute 5, 8.1% at 10, 11.1% at 15).
  assert.ok(Math.abs(legendaryChance(5) - 0.047) < 0.001);
  assert.ok(Math.abs(legendaryChance(10) - 0.081) < 0.001);
  assert.ok(Math.abs(legendaryChance(15) - 0.111) < 0.001);
});

test('the trade stream is stable, follows its keys, and is the game\'s mulberry32', () => {
  const run = (keys, n = 10) => { const r = tradeRng(...keys); return Array.from({ length: n }, () => r()); };
  assert.deepEqual(run([TRADE.stall, 7, 1, 0]), run([TRADE.stall, 7, 1, 0]));
  const variants = [[3, 7, 1, 0], [3, 7, 1, 1], [3, 7, 2, 0], [3, 8, 1, 0], [4, 7, 1, 0], [3, 7, 1], [3, 7, 1, 0, 0], [1, 12, 0], [2, 12, 0]];
  const firsts = variants.map((keys) => run(keys, 1)[0]);
  assert.equal(new Set(firsts).size, variants.length, 'every key list starts its own stream');
  assert.deepEqual(Object.values(TRADE), [1, 2, 3, 4]);
  // The seed is the keys folded by this hash; the stream from it must be engine/util.js mulberry32.
  const mix = (h, k) => { h = Math.imul(h ^ (k >>> 0), 0x85ebca6b); h ^= h >>> 13; return Math.imul(h, 0xc2b2ae35) >>> 0; };
  for (const keys of variants) {
    const ours = tradeRng(...keys), engine = mulberry32(keys.reduce(mix, 0x4e414e49));
    for (let i = 0; i < 1000; i++) {
      if (i % 2) assert.equal(ours.int(0, 999), engine.int(0, 999));
      else assert.equal(ours(), engine());
    }
  }
});

test('the village shelf holds nine identified wares of its kinds, the same until the next run', () => {
  for (let runs = 0; runs < 300; runs++) {
    const p = profile({ runs, best: { time: (runs * 37) % 1200 } }), shelf = villageShelf(p);
    assert.equal(shelf.length, KINDS.length);
    shelf.forEach((ware, k) => {
      assert.equal(ware.kind, k);
      assert.equal(ware.item.slot, KINDS[k].slot);
      assert.ok(ware.item.rarity === 0 || ware.item.rarity === 2, `run ${runs} kind ${k}: ${ware.item.rarity}`);
      if (KINDS[k].slot === 'ring' || KINDS[k].slot === 'amulet') assert.equal(ware.item.rarity, 2);
      if (k === 6) assert.equal(ware.item.weaponType, 'melee');
      if (k === 7) assert.equal(ware.item.weaponType, 'ranged');
      assert.equal(ware.item.identified, true);
      assert.equal(ware.price, buyPrice(ware.item));
      assert.equal(ware.sold, false);
      clean(ware.item);
    });
    assert.deepEqual(villageShelf(p), shelf, 'twice in a row');
    assert.deepEqual(villageShelf({ ...p, heroes: ['knight', 'archer', 'mage'], gx: 4 }), shelf, 'whoever looks and whatever was gambled');
    assert.notDeepEqual(villageShelf({ ...p, runs: runs + 1 }).map((w) => w.item), shelf.map((w) => w.item), 'a run later');
  }
  assert.equal(villageMinute({}), 0);
  assert.equal(villageMinute(profile()), 9);
  assert.equal(villageMinute(profile({ best: { time: 5000 } })), 15);
});

test('a shelf ware is SOLD exactly while the save owns an equal piece', () => {
  const p = profile(), shelf = villageShelf(p);
  const stashed = { ...p, stash: [sanitizeItem(shelf[3].item)] };
  assert.deepEqual(villageShelf(stashed).map((w) => w.sold), shelf.map((_, k) => k === 3));
  assert.ok(owned(stashed, shelf[3].item));
  assert.ok(!owned(stashed, shelf[2].item));
  const worn = { ...p, gear: { archer: { [shelf[0].item.slot]: sanitizeItem(shelf[0].item) } } };
  assert.deepEqual(villageShelf(worn).map((w) => w.sold), shelf.map((_, k) => k === 0));
  assert.ok(!owned({}, shelf[0].item), 'a save with no stash or gear owns nothing');
});

test('the stall shelves three pieces of the hero\'s class and rotates its gamble kinds', () => {
  for (let runFrom = 0; runFrom < 60; runFrom++) for (let n = 1; n <= 7; n++) for (const hero of HEROES) {
    const shelf = stallShelf(runFrom, n, hero);
    assert.equal(shelf.length, STALL_SHELF);
    shelf.forEach((it, c) => {
      assert.deepEqual(it, stallWare(runFrom, n, c, hero));
      assert.ok(it.rarity === 0 || it.rarity === 2, `stall ${runFrom}/${n}/${c}: ${it.rarity}`);
      assert.equal(it.identified, true);
      if (it.slot === 'weapon') assert.equal(it.weaponType, weaponClass(hero));
      clean(it);
    });
  }
  assert.notDeepEqual(stallShelf(7, 1, 'knight'), stallShelf(7, 2, 'knight'));
  assert.notDeepEqual(stallShelf(7, 1, 'knight'), stallShelf(8, 1, 'knight'));
  const others = [0, 1, 2, 3, 4, 5, 8];
  for (const hero of HEROES) {
    const seen = new Set();
    for (let n = 1; n <= 14; n++) {
      const kinds = stallGambleKinds(n, hero);
      assert.equal(kinds.length, 1 + STALL_KINDS);
      assert.equal(kinds[0], kindFor(hero), 'his weapon first');
      assert.equal(new Set(kinds).size, kinds.length, 'no kind twice');
      assert.ok(kinds.slice(1).every((k) => others.includes(k)), 'the rest are not weapons');
      assert.deepEqual(stallGambleKinds(n + others.length, hero), kinds, 'the rotation repeats every seven stalls');
      kinds.slice(1).forEach((k) => seen.add(k));
    }
    assert.equal(seen.size, others.length, 'every other kind comes round');
  }
  assert.deepEqual(stallGambleKinds(1, 'knight'), [6, 0, 1, 2, 3]);
  assert.deepEqual(stallGambleKinds(2, 'archer'), [7, 4, 5, 8, 0]);
  assert.notDeepEqual(stallGambleKinds(1, 'knight'), stallGambleKinds(2, 'knight'));
});

test('stall and village gambles are never Common, and the kind chosen never changes the rarity', () => {
  for (let runFrom = 0; runFrom < 40; runFrom++) for (let n = 1; n <= 6; n++) for (let j = 0; j < STALL_GAMBLES; j++) {
    const hero = HEROES[(runFrom + n + j) % HEROES.length];
    const rolls = KINDS.map((_, k) => stallGambleItem(runFrom, n, j, k, hero));
    rolls.forEach((it, k) => {
      assert.notEqual(it.rarity, 0, 'never Common');
      assert.equal(it.identified, true);
      assert.equal(it.slot, KINDS[k].slot);
      if (it.slot === 'weapon') assert.equal(it.weaponType, weaponClass(hero));
      clean(it);
    });
    assert.equal(new Set(rolls.map((it) => it.rarity)).size, 1, `stall ${runFrom}/${n}/${j}: one rarity whatever the kind`);
  }
  let legends = 0;
  for (let gx = 0; gx < 2000; gx++) {
    const p = profile({ runs: 5, best: { time: 600 }, gx });
    const rolls = KINDS.map((_, k) => villageGambleItem(p, k));
    rolls.forEach((it, k) => {
      assert.notEqual(it.rarity, 0, 'never Common');
      assert.equal(it.identified, true);
      assert.equal(it.slot, KINDS[k].slot);
      if (k === 6) assert.equal(it.weaponType, 'melee');
      if (k === 7) assert.equal(it.weaponType, 'ranged');
      clean(it);
    });
    assert.equal(new Set(rolls.map((it) => it.rarity)).size, 1, `gamble ${gx}: one rarity whatever the kind`);
    if (rolls[0].rarity === LEGENDARY) legends++;
  }
  assert.ok(Math.abs(legends / 2000 - legendaryChance(gambleMinute(profile({ best: { time: 600 } })))) < 0.03, `village legendaries ${legends} of 2000`);
  const p = profile();
  assert.deepEqual(villageGambleItem({ ...p, gx: undefined }, 2), villageGambleItem(p, 2), 'no counter is gamble 0');
  assert.notDeepEqual(KINDS.map((_, k) => villageGambleItem({ ...p, gx: 1 }, k)), KINDS.map((_, k) => villageGambleItem(p, k)), 'the counter moves the throw');
  assert.notDeepEqual(KINDS.map((_, k) => villageGambleItem({ ...p, runs: 13 }, k)), KINDS.map((_, k) => villageGambleItem(p, k)), 'a run moves the throw');
});

test('the stall clock counts the visits a run could reach', () => {
  assert.deepEqual(STALL_CLOCK.night, [215, 350, 490, 730], 'the night\'s four stalls');
  assert.equal(stallVisits('s15', 900), 4);
  assert.equal(stallVisits('s15', 1050), 4, 'the final boss\'s overtime');
  assert.equal(stallVisits('s15', 149), 0);
  assert.equal(stallVisits('s15', 150), 0);
  assert.equal(stallVisits('s15', 329), 1);
  assert.equal(stallVisits('s15', 349), 1);
  assert.equal(stallVisits('s15', 350), 2);
  assert.equal(stallVisits('ranked', 149), 0);
  assert.equal(stallVisits('ranked', 1500), 8);
  assert.equal(stallVisits('dungeon', 900), 0);
  assert.equal(stallVisits('dungeon', 5000), 0);
  assert.deepEqual([1, 2, 3].map(stallMinute), [2.5, 5.5, 8.5]);
  assert.deepEqual([1, 2, 5, 6].map(stallGambleMinute), [5, 5.5, 14.5, 15]);
  assert.equal(gambleMinute({}), 5);
  assert.equal(gambleMinute(profile()), 9);
  assert.equal(gambleMinute(profile({ best: { time: 1000 } })), 10);
});

test('only the current trade report is settled, and only by a server that settles it', () => {
  assert.equal(supportsTradeReport(TRADE_REPORT_VERSION), true);
  for (const v of [undefined, null, 0, 1, TRADE_REPORT_VERSION + 1, '2', 2.5]) assert.equal(supportsTradeReport(v), false, `version ${v}`);
  assert.equal(supportsTradeReport(TRADE_REPORT_VERSION, TRADE_REPORT_VERSION), true);
  assert.equal(supportsTradeReport(TRADE_REPORT_VERSION, TRADE_REPORT_VERSION - 1), false, 'an older server');
  assert.equal(supportsTradeReport(TRADE_REPORT_VERSION, 0), false, 'a server that settles no trade');
});

test('trading never pays: buying costs more than selling and a gamble more than its best expected sale', () => {
  assert.deepEqual(KINDS.map((k) => k.id), ['helm', 'armor', 'gloves', 'boots', 'amulet', 'ring', 'melee', 'ranged', 'shield']);
  assert.ok(KINDS.every((k) => SLOTS.includes(k.slot)));
  assert.equal(kindFor('knight'), 6);
  assert.equal(kindFor('archer'), 7);
  assert.equal(kindFor('mage'), 7);
  assert.equal(TRADE_PRICE.buy, 4);
  assert.equal(GX_MAX, 999);
  for (const [o, price] of [[{ slot: 'helm', maxRarity: 0 }, 80], [{ slot: 'ring', maxRarity: 2 }, 480], [{ slot: 'ring', minRarity: 4 }, 3000]]) {
    const it = rollItem(mulberry32(3), o);
    assert.equal(buyPrice(it), price);
    assert.ok(buyPrice(it) > itemPrice(it));
  }
  const ceiling = 0.829 * RARITIES[2].price + 0.171 * RARITIES[LEGENDARY].price;
  const expected = (m) => (1 - legendaryChance(m)) * RARITIES[2].price + legendaryChance(m) * RARITIES[LEGENDARY].price;
  assert.equal(GAMBLE_PRICE.length, KINDS.length);
  KINDS.forEach((_, k) => {
    assert.equal(gamblePrice(k), GAMBLE_PRICE[k]);
    assert.ok(gamblePrice(k) > ceiling, `kind ${k} costs ${gamblePrice(k)}`);
    assert.ok(gamblePrice(k) > expected(stallGambleMinute(99)), 'beyond the dearest stall\'s odds');
  });
});

test('shared/trade.js is pure: it imports items.js and the engine\'s math, and no shared dice, clock or page', () => {
  const src = readFileSync(new URL('../public/js/shared/trade.js', import.meta.url), 'utf8');
  const imports = [...src.matchAll(/^\s*import\s[\s\S]*?from\s*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ['./items.js', '../engine/util.js']);
  assert.ok(/import\s*\{\s*mulberry32,\s*clamp\s*\}\s*from\s*'\.\.\/engine\/util\.js'/.test(src), 'only the seeded stream and the clamp from the engine');
  assert.ok(!/^\s*export\s[^\n]*\sfrom\s*['"]/m.test(src), 'no re-export from another module');
  assert.ok(!/\bimport\s*\(/.test(src), 'no dynamic import');
  for (const banned of [/Math\.random/, /\bDate\b/, /\bdocument\b/, /\bwindow\b/, /\bcrypto\b/, /performance\.now/]) {
    assert.ok(!banned.test(src), `trade.js mentions ${banned}`);
  }
  // And none of the rollers reaches for the shared dice when called.
  const old = Math.random;
  Math.random = () => { throw new Error('Math.random called'); };
  try {
    const p = profile();
    villageShelf(p);
    KINDS.forEach((_, k) => villageGambleItem(p, k));
    stallShelf(7, 2, 'archer');
    stallGambleKinds(2, 'archer').forEach((k, j) => stallGambleItem(7, 2, j, k, 'archer'));
  } finally {
    Math.random = old;
  }
  assert.deepEqual(tradeOf({ t: [1, 2, 3] }), { drawn: 1, sold: 2, bought: 3 });
  assert.equal(tradeOf({}), null);
  assert.equal(tradeOf(null), null);
  assert.equal(tradeOf(undefined), null);
});

test('bought and gambled pieces compare equal to themselves after the server\'s check', () => {
  const it = stallGambleItem(7, 1, 0, 6, 'knight');
  assert.ok(sameItem(sanitizeItem(it), it));
  assert.ok(sameItem(sanitizeItem(JSON.parse(JSON.stringify(it))), it), 'a JSON round trip keeps it');
});
