// The night's trades settled (shared/profile.js applyRun and its settleTrades, SPEC2 3.6): what a
// sealed report's `trade` block may claim of Nanni's stall and the shared stash, and what the save
// believes of it. Every purchase is rolled again from its keys within the stalls the run's own clock
// reached; every piece held at the end must have come from somewhere; every piece gone was sold at
// its face value, worked out here and never multiplied; and the gold is proved before anything is
// delivered. Pure rules only: no game, no dice of the game's.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/shared/profile.js';
import { SLOTS, rollItem, sameItem, itemPrice, canEquipItem, wearRefusal } from '../public/js/shared/items.js';
import { MAX_CLAIMS, packSpoils, unpackSpoils, partitionRunSpoils, runSpoils } from '../public/js/shared/spoils.js';
import {
  KINDS, STALL_SHELF, STALL_GAMBLES, stallVisits, stallWare, stallGambleItem, stallGambleKinds, buyPrice, gamblePrice,
  villageShelf, tradeOf, TRADE_REPORT_VERSION,
} from '../public/js/shared/trade.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { OATH_IDS } from '../public/js/data/oaths.js';

const HERO = 'knight';
// A piece of gear from its own seed: Common or Enchanted, of the slot asked for.
const piece = (k, slot, o = {}) => rollItem(mulberry32(k), { slot, minute: 9, maxRarity: 2, ...o });
// A stash as a report packs it (game/loot/kit.js report).
const pack = (items) => packSpoils(items.map((item) => ({ item, state: 'found' })));
// A save to settle against: its run count seeds the stalls' stock.
const profile = (o = {}) => P.sanitizeProfile({ ...P.defaultProfile(), runs: 7, ...o });
// A fresh receipt id for every report, so no settlement is taken for a replay of another.
let ids = 0;
const nextId = () => (++ids).toString(16).padStart(24, '0');

// A sealed night of Survival as the results screen reports it after a trade (ui/gamescreen.js
// submit): the gear worn and the stash as it began (start, stash0) and as it ended (gear, stash),
// the stall's deals, the bank drawn and the finds with their fates. Ten minutes on Veteran, no
// gold held: the reward is the wage alone.
function report(p, { start = p.gear[HERO] || {}, gear = start, stash0 = p.stash, stash = stash0, deals = [], drawn = 0, finds = [], ...o } = {}) {
  return {
    mode: 's15', diff: 'medium', hero: HERO, victory: false, time: 600, realTime: 600, gold: 0, picked: 0, kills: 0, level: 1,
    runId: nextId(), runFrom: p.runs, sealedGear: true, selectSpoils: true, gearRev: P.gearRevision(p, HERO), gearStart: start, gear,
    spoils: packSpoils(finds), found: finds.length,
    trade: { v: TRADE_REPORT_VERSION, stash0: pack(stash0), stash: pack(stash), deals, drawn },
    ...o,
  };
}

function settle(p, rep) {
  const r = P.applyRun(p, rep);
  assert.ok(r.ok, r.error);
  return r;
}

// The same pieces in the same order, by the save's own comparison.
function sameList(actual, expected, what) {
  assert.ok(actual.length === expected.length && actual.every((it, i) => sameItem(it, expected[i])),
    `${what}: ${actual.length} pieces held, ${expected.length} expected`);
}
function sameGear(actual = {}, expected = {}, what = 'worn') {
  for (const s of SLOTS) {
    assert.ok(!actual[s] && !expected[s] || sameItem(actual[s], expected[s]), `${what}: the ${s}`);
  }
}
// Every piece a save holds: every hero's worn gear and the stash.
const holdings = (p) => [...Object.values(p.gear).flatMap((g) => SLOTS.map((s) => g[s]).filter(Boolean)), ...p.stash];

test('a night of trades settles to exactly the end it reports: worn, stash, one revision, and the gold', () => {
  const H = piece(1, 'helm'), Bt = piece(2, 'boots'), R = piece(3, 'ring'), A = piece(4, 'armor');
  const p = profile({ gold: 2000, gear: { knight: { helm: H, boots: Bt } }, stash: [R, A] });
  const k = stallGambleKinds(1, HERO)[1];
  const X = stallWare(7, 1, 0, HERO), G = stallGambleItem(7, 1, 0, k, HERO);
  const drawn = buyPrice(X) + gamblePrice(k);
  // He put on the ring from the stash, put his helm away, bought a piece and threw a gamble into the
  // stash, and sold the armor from it.
  const r = settle(p, report(p, {
    gear: { boots: p.gear.knight.boots, ring: p.stash[0] }, stash: [p.gear.knight.helm, X, G], deals: [[1, 0], [1, 0, k]], drawn,
  }));
  sameGear(r.profile.gear.knight, { boots: Bt, ring: R });
  sameList(r.profile.stash, [H, X, G], 'the stash');
  assert.equal(r.profile.gearRev.knight, 1, 'his gear moved: one revision');
  assert.equal(r.profile.gold, 2000 - drawn + itemPrice(A) + r.reward.total);
  assert.deepEqual(r.reward.t, [drawn, itemPrice(A), 2]);
  assert.deepEqual(tradeOf(r.reward), { drawn, sold: itemPrice(A), bought: 2 });
  assert.ok(!r.reward.gearConflict);
  assert.equal(r.profile.lastRun.pending, false, 'nothing left to reveal');
  assert.deepEqual([r.profile.runs, r.profile.gx], [8, 0]);
});

test('the sales are worked out whatever the report says of them, and never multiplied by the night\'s rate', () => {
  const A = piece(11, 'armor'), Bt = piece(12, 'boots'), Rg = piece(13, 'ring');
  const p = profile({ gold: 100, gear: { knight: { boots: Bt } }, stash: [A, Rg] });
  // The armor sold from the stash and the boots off his feet; the report names no sale at all.
  const quiet = report(p, { gear: {}, stash: [p.stash[1]] });
  const loud = { ...quiet, trade: { ...quiet.trade, sold: 1e9, sales: 1e9 } };
  const sales = itemPrice(A) + itemPrice(Bt);
  const nights = [{ diff: 'easy' }, { diff: 'medium' }, { diff: 'hard' }, { diff: 'hard', nightmare: true, oaths: OATH_IDS }];
  for (const night of nights) {
    for (const rep of [quiet, loud]) {
      const r = settle(p, { ...rep, ...night, runId: nextId() });
      assert.equal(r.profile.gold - r.reward.total, 100 + sales, `${JSON.stringify(night)}: the sales at face value`);
      assert.deepEqual(r.reward.t, [0, sales, 0]);
      sameList(r.profile.stash, [Rg], 'the stash');
      assert.equal(r.profile.gear.knight, undefined, 'nothing worn');
    }
  }
  const elite = settle(p, { ...quiet, ...nights[3], runId: nextId() });
  assert.ok(elite.reward.multiplier > 5, `the Elite Nightmare at full heat pays ${elite.reward.multiplier} times its gold`);
});

test('deals the stall never made are dropped, and their pieces with them; the night\'s fourth stall is its last', () => {
  const p = profile({ gold: 1e5, runs: 3 });
  const [k1, k2, k3] = [1, 2, 3].map((n) => stallGambleKinds(n, HERO));
  assert.ok(!k2.includes(2), 'the gloves are not thrown at the second stall');
  const item = ([n, a, k]) => (k === undefined ? stallWare(3, n, a, HERO) : stallGambleItem(3, n, a, k, HERO));
  const price = ([n, a, k]) => (k === undefined ? buyPrice(stallWare(3, n, a, HERO)) : gamblePrice(k));
  // Ten minutes reach three stalls (stallVisits).
  const valid = [[1, 0], [1, 0, k1[0]], [1, 1, k1[1]], [1, 2, k1[2]], [2, 0, k2[1]]];
  const deals = [
    valid[0], [4, 0], [1, 0], // a fourth stall the clock never reached; the same piece twice
    valid[1], valid[2], valid[3], [1, 3, k1[3]], // a fourth throw at one stall
    [3, 1, k3[0]], // the second throw of a stall whose first was never thrown
    [2, 0, 2], valid[4], // a kind that stall does not offer, then one it does
  ];
  const drawn = valid.reduce((n, d) => n + price(d), 0);
  const r = settle(p, report(p, { stash: deals.map(item), deals, drawn }));
  sameList(r.profile.stash, valid.map(item), 'only the deals made');
  assert.ok(r.reward.gearConflict, 'the pieces that came from nowhere were dropped');
  assert.deepEqual(r.reward.t, [drawn, 0, valid.length]);
  assert.equal(r.profile.gold, 1e5 + r.reward.total - drawn);

  // A purchase the bank drawn cannot pay is dropped from the end.
  const X0 = stallWare(7, 1, 0, HERO), X1 = stallWare(7, 1, 1, HERO), q = profile({ gold: 1e4 });
  const short = settle(q, report(q, { stash: [X0, X1], deals: [[1, 0], [1, 1]], drawn: buyPrice(X0) }));
  sameList(short.profile.stash, [X0], 'the first purchase only');
  assert.ok(short.reward.gearConflict);
  assert.deepEqual(short.reward.t, [buyPrice(X0), 0, 1]);

  // A piece held at the end with no source, worn or stashed, is dropped.
  const M = piece(99, 'helm'), W = piece(98, 'gloves');
  const minted = settle(q, report(q, { gear: { gloves: W }, stash: [M] }));
  assert.deepEqual(minted.profile.stash, []);
  assert.equal(minted.profile.gear.knight, undefined);
  assert.ok(minted.reward.gearConflict);
  assert.equal(minted.reward.t, undefined, 'nothing drawn, sold or bought');

  // Survival's clock stops at 15:00 while the final boss's overtime goes on, and no stall sets up
  // after the fourth (12:10): a deal there stands at dawn however long the overtime ran, and a deal
  // at a fifth stall is dropped.
  const o = profile({ gold: 1e4, runs: 5 }), X4 = stallWare(5, 4, 2, HERO), X5 = stallWare(5, 5, 2, HERO);
  const overtime = settle(o, report(o, { time: 900, realTime: 1060, stash: [X4], deals: [[4, 2]], drawn: buyPrice(X4) }));
  sameList(overtime.profile.stash, [X4], 'the fourth stall\'s purchase');
  assert.ok(!overtime.reward.gearConflict);
  assert.deepEqual(overtime.reward.t, [buyPrice(X4), 0, 1]);
  const fifth = settle(o, report(o, { time: 900, realTime: 7200, stash: [X5], deals: [[5, 2]], drawn: buyPrice(X5) }));
  assert.deepEqual(fifth.profile.stash, [], 'the night has no fifth stall');
  assert.ok(fifth.reward.gearConflict);
  const early = settle(o, report(o, { time: 729, realTime: 729, stash: [X4], deals: [[4, 2]], drawn: buyPrice(X4) }));
  assert.deepEqual(early.profile.stash, [], 'before 12:10 the fourth stall had not set up');
  assert.ok(early.reward.gearConflict);

  const crypt = report(o, { time: 60, realTime: 1200, deals: [[1, 0]], stash: [stallWare(5, 1, 0, HERO)], drawn: 500 });
  assert.deepEqual(settle(o, crypt).profile.stash, [], 'time underground cannot open a surface stall early');
});

test('purchases with no bank drawn are kept only as far as the night\'s own spent gold pays', () => {
  const p = profile({ gold: 1000 });
  const X0 = stallWare(7, 1, 0, HERO), X1 = stallWare(7, 1, 1, HERO);
  const spent = settle(p, report(p, { gold: 50, picked: 50 + buyPrice(X0), stash: [X0, X1], deals: [[1, 0], [1, 1]], drawn: 0 }));
  sameList(spent.profile.stash, [X0], 'the piece tonight\'s gold paid for');
  assert.ok(spent.reward.gearConflict);
  assert.deepEqual(spent.reward.t, [0, 0, 1]);
  assert.equal(spent.profile.gold, 1000 + spent.reward.total);
  const none = settle(p, report(p, { gold: 50, picked: 50, stash: [X0, X1], deals: [[1, 0], [1, 1]], drawn: 0 }));
  assert.deepEqual(none.profile.stash, [], 'no gold spent, nothing bought');
  assert.equal(none.reward.t, undefined);
});

test('payment comes before delivery: a forged bank draw is paid by no deal at all', () => {
  const p = profile({ gold: 100, runs: 9 });
  // 5:50 of the clock reaches two stalls; every piece and every throw of both, held at the end.
  const visits = stallVisits('s15', 350), deals = [];
  assert.equal(visits, 2);
  for (let n = 1; n <= visits; n++) {
    for (let c = 0; c < STALL_SHELF; c++) deals.push([n, c]);
    const kinds = stallGambleKinds(n, HERO);
    for (let j = 0; j < STALL_GAMBLES; j++) deals.push([n, j, kinds[j]]);
  }
  const items = deals.map(([n, a, k]) => (k === undefined ? stallWare(9, n, a, HERO) : stallGambleItem(9, n, a, k, HERO)));
  assert.equal(items.length, P.MAX_STASH);
  const r = settle(p, report(p, { time: 350, realTime: 350, stash: items, deals, drawn: 1e9 }));
  assert.deepEqual(r.profile.stash, [], 'no deal\'s piece delivered');
  assert.equal(r.profile.gear.knight, undefined);
  assert.equal(r.reward.short, r.reward.t[0] - 100 - (r.reward.total - P.unlockGold(r.reward)), 'the draw the save could not cover');
  assert.equal(r.profile.gold, 0, 'the stall emptied the bank, and the milestone bounties went toward the rest');
  assert.ok(r.reward.gearConflict);
  assert.equal(r.reward.t[2], 0, 'no purchase kept');
});

test('a bank spent in another tab meanwhile is paid from the night\'s reward first, then the last purchases are undone', () => {
  const X0 = stallWare(4, 1, 0, HERO), X1 = stallWare(4, 1, 1, HERO), D = buyPrice(X0) + buyPrice(X1);
  const c = P.upgradeCost('arsenal', 0);
  const at = (gold) => profile({ gold, runs: 4 });
  // The run bought both at the first stall, the bank paying all of it.
  const rep = (p) => report(p, { time: 215, realTime: 215, stash: [X0, X1], deals: [[1, 0], [1, 1]], drawn: D });
  const T = P.runReward(P.sanitizeRun(rep(at(0)))).total;
  assert.ok(c > T, `the other tab spent ${c}, more than the night's ${T}`);

  // The other tab spent one gold more than the night's reward covers: the last purchase is undone.
  const shortTab = P.buyUpgrade(at(D + c - T - 1), 'arsenal');
  assert.ok(shortTab.ok);
  const short = settle(shortTab.profile, rep(shortTab.profile));
  sameList(short.profile.stash, [X0], 'the first purchase kept, the second never delivered');
  assert.equal(short.profile.gold, buyPrice(X1) - 1 + P.bountyOf(short.reward), 'refunded through the bank drawn');
  assert.ok(short.profile.gold >= 0);
  assert.ok(short.reward.gearConflict);
  assert.deepEqual(short.reward.t, [buyPrice(X0), 0, 1]);
  assert.equal(short.profile.up.arsenal, 1, 'the other tab\'s purchase stands');

  // The night's reward covers what the other tab spent: every purchase is delivered.
  const paidTab = P.buyUpgrade(at(D + c - Math.floor(T / 2)), 'arsenal');
  assert.ok(paidTab.ok);
  const paid = settle(paidTab.profile, rep(paidTab.profile));
  sameList(paid.profile.stash, [X0, X1], 'both purchases');
  assert.equal(paid.profile.gold, paidTab.profile.gold + paid.reward.total - D);
  assert.ok(!paid.reward.gearConflict);
});

test('when another tab moved the stash or his gear meanwhile, only the run\'s own net effect is applied', () => {
  const sell = (p, index) => P.manageInventory(p, { hero: HERO, source: 'stash', index, expected: p.stash[index], action: 'sell', expectedGearRev: P.gearRevision(p, HERO) });
  const count = (p) => holdings(p).length;

  // Both sold the same piece: the other tab's sale stands and the run's is not paid again.
  const A = piece(21, 'armor'), B = piece(22, 'helm'), C = piece(23, 'boots');
  const p0 = profile({ gold: 3000, runs: 2, stash: [A, B] }), X = stallWare(2, 1, 0, HERO);
  const both = report(p0, { stash: [p0.stash[1], X], deals: [[1, 0]], drawn: buyPrice(X) });
  const tab = sell(p0, 0);
  assert.ok(tab.ok);
  assert.equal(tab.profile.gold, 3000 + itemPrice(A));
  const r = settle(tab.profile, both);
  sameList(r.profile.stash, [B, X], 'the current stash and the purchase');
  assert.equal(r.profile.gold, tab.profile.gold + r.reward.total - buyPrice(X), 'the armor paid once');
  assert.ok(r.reward.gearConflict);
  assert.deepEqual(r.reward.t, [buyPrice(X), 0, 1]);
  assert.ok(count(r.profile) <= count(tab.profile) + 1, 'nothing minted');

  // The run sold one piece, the other tab another: each sale is paid once, each piece gone once.
  const p1 = profile({ gold: 3000, runs: 2, stash: [A, B, C] });
  const apart = report(p1, { stash: [p1.stash[1], p1.stash[2], X], deals: [[1, 0]], drawn: buyPrice(X) });
  const tab1 = sell(p1, 2);
  const r1 = settle(tab1.profile, apart);
  sameList(r1.profile.stash, [B, X], 'neither sold piece comes back');
  assert.equal(r1.profile.gold, tab1.profile.gold + r1.reward.total - buyPrice(X) + itemPrice(A));
  assert.deepEqual(r1.reward.t, [buyPrice(X), itemPrice(A), 1]);
  assert.ok(count(r1.profile) <= count(tab1.profile) + 1, 'nothing minted');

  // The other tab filled the stash with his helm: the run's purchase has no room, so it is sold.
  const S = Array.from({ length: P.MAX_STASH - 1 }, (_, i) => piece(30 + i, SLOTS[i % 6]));
  const H = piece(29, 'helm');
  const p2 = profile({ gold: 3000, runs: 2, gear: { knight: { helm: H } }, stash: S });
  const full = report(p2, { stash: [...p2.stash, X], deals: [[1, 0]], drawn: buyPrice(X) });
  const tab2 = P.manageInventory(p2, { hero: HERO, source: 'gear', slot: 'helm', expected: p2.gear.knight.helm, action: 'stash', expectedGearRev: 0 });
  assert.ok(tab2.ok);
  assert.equal(tab2.profile.stash.length, P.MAX_STASH);
  const r2 = settle(tab2.profile, full);
  sameList(r2.profile.stash, tab2.profile.stash, 'the current stash, untouched');
  assert.equal(r2.profile.gear.knight, undefined, 'his gear as the other tab left it');
  assert.equal(r2.profile.gearRev.knight, tab2.profile.gearRev.knight);
  assert.equal(r2.profile.gold, tab2.profile.gold + r2.reward.total - buyPrice(X) + itemPrice(X), 'the purchase sold on conflict');
  assert.deepEqual(r2.reward.t, [buyPrice(X), itemPrice(X), 1]);
  assert.ok(r2.reward.gearConflict);
  assert.ok(count(r2.profile) <= count(tab2.profile) + 1, 'nothing minted');
});

test('a settled night sent again changes nothing and answers with its own receipt', () => {
  const R = piece(41, 'ring'), A = piece(42, 'armor');
  const p = profile({ gold: 900, stash: [R, A] });
  const X = stallWare(7, 1, 2, HERO);
  const rep = report(p, { gear: { ring: p.stash[0] }, stash: [X], deals: [[1, 2]], drawn: buyPrice(X) });
  const first = settle(p, rep);
  const again = settle(first.profile, rep);
  assert.equal(again.repeated, true);
  assert.deepEqual(again.profile, P.sanitizeProfile(first.profile), 'the save unchanged');
  assert.deepEqual(again.reward.t, first.reward.t, 'and the trade line kept');
  assert.equal(again.reward.total, first.reward.total);
});

test('a report without a trade settles, while an unknown trade leaves the run unbanked', () => {
  const H = piece(51, 'helm'), A = piece(52, 'armor');
  const p = profile({ gold: 250, runs: 6, gear: { knight: { helm: H } }, stash: [A] });
  const finds = Array.from({ length: 14 }, (_, i) => piece(60 + i, SLOTS[i % 6]));
  const claimIndices = Array.from({ length: MAX_CLAIMS }, (_, i) => i + 2);
  const spoils = runSpoils(finds);
  const old = {
    mode: 's15', diff: 'medium', hero: HERO, time: 600, realTime: 600, gold: 120, picked: 120, kills: 50, level: 9,
    runId: nextId(), runFrom: 6, sealedGear: true, selectSpoils: true, gearRev: 0, gearStart: p.gear.knight, gear: p.gear.knight,
    spoils, found: finds.length, claimIndices,
  };
  const a = P.applyRun(p, old);
  const b = P.applyRun(p, { ...old, trade: { v: 99, stash: pack([piece(70, 'boots')]), deals: [[1, 0]], drawn: 1e9 } });
  assert.ok(a.ok, a.error);
  assert.equal(b.ok, false);
  assert.equal(b.tradeUpdate, true);
  assert.deepEqual(b.profile, p, 'the same run can still be submitted after an update');
  const claims = unpackSpoils(a.profile.lastRun.claims, MAX_CLAIMS);
  assert.equal(claims.length, unpackSpoils(partitionRunSpoils(spoils, finds.length, claimIndices, true).claims, MAX_CLAIMS).length);
  assert.equal(claims.length, MAX_CLAIMS);
  assert.equal(a.reward.spoilsGold, itemPrice(finds[0]) + itemPrice(finds[1]), 'the two left over sold');
  assert.equal(a.profile.gold, 250 + a.reward.total + (a.reward.spoilsGold || 0));
  assert.deepEqual(a.profile.gear.knight, p.gear.knight);
  assert.deepEqual(a.profile.stash, p.stash);
  assert.equal(a.reward.t, undefined);
  assert.equal(P.gearRevision(a.profile, HERO), 0);

  // A bot's or a tool's report (no receipt) never reads a trade, even one of this version.
  const bot = { mode: 's15', diff: 'medium', hero: HERO, time: 300, gold: 80, kills: 10, level: 5 };
  const trade = { v: TRADE_REPORT_VERSION, stash0: '', stash: pack([piece(71, 'boots')]), deals: [[1, 0]], drawn: 1e9 };
  assert.deepEqual(P.applyRun(p, { ...bot, trade }), P.applyRun(p, bot));
});

test('no run of trades, honest or forged, ends with more gold than it began with, its rewards and what was sold', () => {
  const NIGHTS = [
    { diff: 'easy' }, { diff: 'medium' }, { diff: 'hard' }, { diff: 'hard', nightmare: true },
    { diff: 'hard', nightmare: true, oaths: OATH_IDS }, { diff: 'easy', oaths: OATH_IDS },
  ];
  // A village visit's act: a purchase from Nanni's shelf, one of Kessa's throws, or a sale.
  function village(p, rng, came) {
    const a = rng.int(0, 3);
    if (a === 0) {
      const k = rng.int(0, KINDS.length - 1), w = villageShelf(p)[k];
      const r = P.villageTrade(p, { action: 'buy', hero: HERO, cell: k, to: rng() < 0.5 ? 'wear' : 'stash', expected: w.item, expectedCost: w.price, expectedGearRev: P.gearRevision(p, HERO) });
      if (r.ok) came.push(r.item);
      return r.profile;
    }
    if (a === 1) {
      const k = rng.int(0, KINDS.length - 1);
      const r = P.villageTrade(p, { action: 'gamble', kind: k, expectedCost: gamblePrice(k), expectedGx: p.gx });
      if (r.ok) came.push(r.item);
      return r.profile;
    }
    if (a === 2 && p.stash.length) {
      const index = rng.int(0, p.stash.length - 1);
      return P.manageInventory(p, { hero: HERO, source: 'stash', index, expected: p.stash[index], action: 'sell', expectedGearRev: P.gearRevision(p, HERO) }).profile;
    }
    return p;
  }
  // A night as the kit would report it (game/loot/kit.js), then, now and then, forged: the bank
  // drawn under- or over-told, the night's gold said spent, a piece from nowhere, a deal never made.
  // `came` gets every piece that may honestly have come in; the forged ones stay out of it.
  function night(p, rng, s, came) {
    const runFrom = p.runs, time = rng.int(60, 900), realTime = time + rng.int(0, 400), visits = stallVisits('s15', time);
    const worn = { ...(p.gear[HERO] || {}) }, stash = [...p.stash], deals = [], finds = [], thrown = new Map();
    const room = () => stash.length < P.MAX_STASH;
    let bank = p.gold, drawn = 0;
    for (let i = rng.int(0, 2); i > 0; i--) {
      const it = rollItem(rng, { minute: 9, hero: HERO }), fate = rng.int(0, 2);
      came.push(it);
      if (fate === 0 && canEquipItem(it, HERO) && (!worn[it.slot] || room())) {
        if (worn[it.slot]) stash.push(worn[it.slot]);
        worn[it.slot] = it;
        finds.push({ item: it, state: 'worn' });
      } else if (fate === 1 && room()) {
        stash.push(it);
        finds.push({ item: it, state: 'stashed' });
      } else {
        bank += itemPrice(it);
        finds.push({ item: it, state: 'sold' });
      }
    }
    for (let i = rng.int(0, 8); i > 0; i--) {
      const a = rng.int(0, 5);
      if (a === 0 && visits && room()) {
        const n = rng.int(1, visits), c = rng.int(0, STALL_SHELF - 1), it = stallWare(runFrom, n, c, HERO);
        if (deals.some((d) => d.length === 2 && d[0] === n && d[1] === c) || bank < buyPrice(it)) continue;
        bank -= buyPrice(it);
        drawn += buyPrice(it);
        deals.push([n, c]);
        stash.push(it);
        came.push(it);
      } else if (a === 1 && visits && room()) {
        const n = rng.int(1, visits), j = thrown.get(n) || 0, k = stallGambleKinds(n, HERO)[rng.int(0, 4)];
        if (j >= STALL_GAMBLES || bank < gamblePrice(k)) continue;
        const it = stallGambleItem(runFrom, n, j, k, HERO);
        thrown.set(n, j + 1);
        bank -= gamblePrice(k);
        drawn += gamblePrice(k);
        deals.push([n, j, k]);
        stash.push(it);
        came.push(it);
      } else if (a === 2 && stash.length) {
        bank += itemPrice(stash.splice(rng.int(0, stash.length - 1), 1)[0]);
      } else if (a === 3 && stash.length) {
        const i = rng.int(0, stash.length - 1), it = stash[i];
        if (wearRefusal(worn, it, HERO)) continue;
        stash.splice(i, 1);
        if (worn[it.slot]) stash.push(worn[it.slot]);
        worn[it.slot] = it;
      } else if (a >= 4) {
        const slots = SLOTS.filter((x) => worn[x]);
        if (!slots.length || (a === 4 && !room())) continue;
        const slot = slots[rng.int(0, slots.length - 1)];
        if (a === 4) stash.push(worn[slot]);
        else bank += itemPrice(worn[slot]);
        delete worn[slot];
      }
    }
    const gold = rng.int(0, 400);
    let picked = gold;
    const f = rng();
    if (f < 0.1) drawn = 0;
    else if (f < 0.2) drawn = Math.floor(drawn / 2);
    else if (f < 0.25) drawn = 1e9;
    else if (f < 0.3) picked = gold + rng.int(0, 2000);
    if (rng() < 0.2 && room()) stash.push(rollItem(rng, { minute: 15 }));
    if (rng() < 0.2 && room()) {
      deals.push([visits + 1, 0]);
      stash.push(stallWare(runFrom, visits + 1, 0, HERO));
    }
    return {
      mode: 's15', hero: HERO, time, realTime, gold, picked, kills: 0, level: 1, ...NIGHTS[s % NIGHTS.length],
      runId: nextId(), runFrom, sealedGear: true, selectSpoils: true, gearRev: P.gearRevision(p, HERO), gearStart: p.gear[HERO] || {},
      gear: worn, spoils: packSpoils(finds), found: finds.length,
      trade: { v: TRADE_REPORT_VERSION, stash0: pack(p.stash), stash: pack(stash), deals, drawn },
    };
  }

  for (let s = 0; s < 2000; s++) {
    const rng = mulberry32(5000 + s);
    const gear = Object.fromEntries(SLOTS.filter(() => rng() < 0.4).map((slot) => [slot, rollItem(rng, { slot, minute: rng.int(0, 15), hero: HERO })]));
    const stash = Array.from({ length: rng.int(0, P.MAX_STASH) }, () => rollItem(rng, { minute: rng.int(0, 15) }));
    let p = profile({ runs: s % 50, gold: rng.int(0, 3000), best: { time: rng.int(0, 900) }, heroes: [HERO, 'archer'], gear: { knight: gear }, stash });
    const start = p.gold, held = holdings(p), came = [];
    let earned = 0;
    p = village(village(p, rng, came), rng, came);
    const rep = night(p, rng, s, came);
    // Now and then a second tab sells a piece of the stash while the night lasts.
    if (rng() < 0.15 && p.stash.length) {
      const index = rng.int(0, p.stash.length - 1);
      p = P.manageInventory(p, { hero: HERO, source: 'stash', index, expected: p.stash[index], action: 'sell', expectedGearRev: P.gearRevision(p, HERO) }).profile;
    }
    const r = settle(p, rep);
    earned += r.reward.total + (r.reward.spoilsGold || 0);
    p = village(r.profile, rng, came);
    // What the save held or took in, against what it holds now: nothing new, and the rest sold.
    const left = [...held, ...came], extra = [];
    for (const it of holdings(p)) {
      const i = left.findIndex((x) => sameItem(x, it));
      if (i >= 0) left.splice(i, 1);
      else extra.push(it);
    }
    assert.deepEqual(extra, [], `sequence ${s}: a piece from nowhere`);
    const sold = left.reduce((n, it) => n + itemPrice(it), 0);
    assert.ok(p.gold <= start + earned + sold, `sequence ${s}: ${p.gold} gold from ${start}, ${earned} earned and ${sold} sold`);
  }
});

test('undecided finds still become claims and decided ones never do; the trade line survives the save', () => {
  const p = profile({ gold: 2000, runs: 3 });
  const sealed = Array.from({ length: 14 }, (_, i) => piece(80 + i, SLOTS[i % 6]));
  const D1 = piece(95, 'boots'), D2 = piece(96, 'gloves'), X = stallWare(3, 1, 0, HERO);
  const finds = [
    ...sealed.slice(0, 5).map((item) => ({ item, state: 'sealed' })), { item: D1, state: 'stashed' },
    ...sealed.slice(5, 9).map((item) => ({ item, state: 'sealed' })), { item: D2, state: 'sold' },
    ...sealed.slice(9).map((item) => ({ item, state: 'sealed' })),
  ];
  const claimIndices = Array.from({ length: MAX_CLAIMS }, (_, i) => i);
  const rep = report(p, { finds, claimIndices, stash: [D1, X], deals: [[1, 0]], drawn: buyPrice(X) });
  const r = settle(p, rep);
  const claims = unpackSpoils(r.profile.lastRun.claims, MAX_CLAIMS);
  assert.equal(claims.length, MAX_CLAIMS);
  assert.ok(claims.every((e) => e.state === 'sealed'));
  sameList(claims.map((e) => e.item), sealed.slice(0, MAX_CLAIMS), 'the claims are the undecided finds');
  assert.ok(!claims.some((e) => sameItem(e.item, D1) || sameItem(e.item, D2)), 'no decided find among them');
  assert.equal(r.profile.lastRun.pending, true);
  sameList(r.profile.stash, [D1, X], 'the find he stashed and the purchase');
  const overflow = itemPrice(sealed[12]) + itemPrice(sealed[13]);
  assert.equal(r.reward.spoilsGold, overflow);
  assert.equal(r.profile.gold, 2000 + r.reward.total + overflow - buyPrice(X) + itemPrice(D2), 'the overflow sale paid once');
  assert.deepEqual(r.reward.t, [buyPrice(X), itemPrice(D2), 1]);

  // Kept on the pending receipt, through the cookie's packing, and on a settled one.
  const through = (q) => P.sanitizeProfile(JSON.parse(JSON.stringify(P.packProfile(q))));
  assert.deepEqual(through(r.profile).lastRun.reward.t, r.reward.t);
  const q = profile({ gold: 900 }), Y = stallWare(7, 1, 1, HERO);
  const settled = settle(q, report(q, { stash: [Y], deals: [[1, 1]], drawn: buyPrice(Y) }));
  assert.equal(settled.profile.lastRun.pending, false);
  assert.deepEqual(through(settled.profile).lastRun.reward.t, [buyPrice(Y), 0, 1]);
  // Dropped when it is no trade line, kept within its bounds when it is one.
  const receipt = (t) => P.sanitizeProfile({ ...settled.profile, lastRun: { ...settled.profile.lastRun, reward: { ...settled.profile.lastRun.reward, t } } }).lastRun.reward.t;
  for (const bad of ['x', [0, 0, 0], { 0: 5 }, null]) assert.equal(receipt(bad), undefined, JSON.stringify(bad));
  assert.deepEqual(receipt([-1, 2e9, 5000]), [0, 1e9, 999]);
  // And a settlement sent again answers with it.
  const again = settle(r.profile, rep);
  assert.equal(again.repeated, true);
  assert.deepEqual(again.reward.t, r.reward.t);
});

test('a Survival trade first settles at 3:35, and a trade of another version is left for an update', () => {
  const p = profile({ runs: 1, gold: 500 }), item = stallWare(p.runs, 1, 0, HERO);
  const at = (time) => report(p, { time, realTime: time, drawn: buyPrice(item), stash: [item], deals: [[1, 0]] });
  const early = settle(p, at(214));
  assert.deepEqual(early.profile.stash, []);
  assert.ok(early.reward.gearConflict);
  sameList(settle(p, at(215)).profile.stash, [item], 'the first stall\'s purchase');
  for (const v of [1, TRADE_REPORT_VERSION + 1, undefined]) {
    const rep = at(215);
    rep.trade.v = v;
    const r = P.applyRun(p, rep);
    assert.equal(r.ok, false, `version ${v}`);
    assert.equal(r.tradeUpdate, true);
    assert.deepEqual(r.profile, p, 'the save unchanged, the run kept to send again');
  }
});

test('gear moved to another hero while the run lasted is neither restored nor paid for, and the run\'s finds are kept', () => {
  const moved = piece(141, 'ring'), R = piece(142, 'ring'), Bt = piece(143, 'boots');
  const p = profile({ gold: 2000, heroes: [HERO, 'archer'], gear: { knight: { ring: moved } } });
  // He wore both finds in the run, the new ring over the one another tab gave the archer meanwhile,
  // through the inventory (the hero screen's TRANSFER GEAR: stash from him, equip on the archer).
  const rep = report(p, { gear: { ring: R, boots: Bt }, finds: [{ item: R, state: 'worn' }, { item: Bt, state: 'worn' }] });
  const s = P.manageInventory(p, { hero: HERO, source: 'gear', slot: 'ring', expected: moved, expectedGearRev: 0, action: 'stash' });
  assert.ok(s.ok, s.error);
  const t = P.manageInventory(s.profile, { hero: 'archer', source: 'stash', index: 0, expected: moved, expectedGearRev: 0, expectedStashSize: 1, action: 'equip' });
  assert.ok(t.ok, t.error);
  sameGear(t.profile.gear.archer, { ring: moved }, "the archer's, before the run is saved");
  const r = settle(t.profile, rep);
  sameGear(r.profile.gear.archer, { ring: moved }, 'the archer\'s');
  assert.equal(r.profile.gear.knight, undefined, 'his gear as the transfer left it');
  sameList(r.profile.stash, [Bt, R], 'both finds, to the stash, in the order of the slots');
  assert.equal(r.profile.gold, t.profile.gold + r.reward.total, 'the moved ring sold by no one');
  assert.ok(r.reward.gearConflict);
  assert.equal(P.applyRun(r.profile, rep).repeated, true, 'and a retry changes nothing');
});
