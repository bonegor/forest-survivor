// Gear at Nanni's stall in a run (SPEC2 4.5, 4.6, 6.5, 6.6 and 3.6): his three pieces and five
// gamble kinds come from shared/trade.js's rollers, seeded by the save's run count, so the server
// rolls them again; a piece is bought to wear or to the stash, a gamble lands in the stash, any
// piece he wears, keeps or found tonight sells to the bank, all through Loot.act; three throws a
// visit; a piece bought stays SOLD and the throws stay counted when the same stall is opened twice
// (the developer panel can); the sheet after a reveal offers WEAR, SELL and KEEP; and the night's
// report, settled by the save, keeps every deal it made.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { STALL } from '../public/js/game/stall.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import * as P from '../public/js/shared/profile.js';
import { say } from '../public/js/data/nanni.js';
import { rollItem, itemPrice, sanitizeGear } from '../public/js/shared/items.js';
import { makeRunId } from '../public/js/shared/spoils.js';
import { KINDS, stallShelf, stallGambleKinds, buyPrice, gamblePrice, STALL_GAMBLES } from '../public/js/shared/trade.js';

// The save's run count the nights here start from: the seed of every stall's stock.
const RUNS = 7;

function withDice(fn) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(73);
  input.bot = { x: 0, y: 0 };
  try {
    return fn();
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
// A night with no horde of its own, who cannot die, begun as the game screen begins one from a
// save (ui/gamescreen.js GameScreen.enter): its worn gear, its stash, its bank and its run count.
function night(profile, hero = 'knight') {
  const g = new Game({
    hero, mode: 's15', meta: P.metaBonuses(profile), settings: { numbers: false }, crypts: false, headless: true,
    gear: profile.gear[hero] || {}, sealedGear: true, stash: profile.stash, bank: profile.gold, runFrom: profile.runs,
  });
  g.spawner.update = () => {};
  g.player.devGod = true;
  return g;
}
// A save of RUNS runs with this much gold banked.
function save(gold = 5000) {
  const p = P.defaultProfile();
  p.runs = RUNS;
  p.gold = gold;
  return p;
}
// The night's n-th stall, any shop open before closed, at its own time (SPEC2 8's rule).
function at(g, n) {
  g.loot.closeShop();
  g.time = STALL.first + (n - 1) * STALL.every;
  return g.loot.openShop();
}
const piece = (k, slot) => rollItem(mulberry32(k), { slot, hero: 'knight' });

test("the stall's gear and gamble kinds are the shared roller's for the run count, the stall and the hero, at their prices", () => withDice(() => {
  for (const hero of ['knight', 'archer']) {
    const g = night(save(), hero);
    for (const n of [1, 2, 3]) {
      const v = at(g, n), what = `${hero}, stall ${n}`;
      assert.deepEqual(v.gear.map((w) => w.item), stallShelf(RUNS, n, hero), what);
      for (const w of v.gear) {
        assert.equal(w.price, buyPrice(w.item), what);
        assert.equal(w.sold, false, what);
        assert.equal(w.item.identified, true, `${what}: identified`);
      }
      assert.deepEqual(v.kinds.map((k) => k.k), stallGambleKinds(n, hero), what);
      assert.deepEqual(v.kinds.map((k) => k.price), stallGambleKinds(n, hero).map(gamblePrice), what);
      assert.equal(v.gambled, 0, what);
    }
  }
}));

test('buy to wear, buy to the stash, three throws and sales, all through act; refused with their reasons; SOLD and the throws kept when the stall is opened twice', () => withDice(() => {
  const g = night(save()), L = g.loot, kit = g.kit;
  const v = at(g, 1), first = v.gear[0].item, second = v.gear[1].item;
  assert.deepEqual(L.act({ ware: 0 }, 'wear'), { ok: true, said: say('buy', 0) });
  assert.equal(g.gear[first.slot], first, 'worn at once');
  assert.equal(v.gear[0].sold, true);
  assert.equal(L.rows('buy')[0].sold, true, 'its row reads SOLD');
  assert.equal(L.rows('buy')[0].primary, null, 'and offers nothing');
  assert.deepEqual(L.act({ ware: 0 }, 'stash'), { ok: false, why: 'Sold.', said: 'Sold.' });
  assert.equal(L.act({ ware: 1 }, 'stash').ok, true);
  assert.ok(kit.stash.includes(second), 'in the stash');
  // Three throws, each landing in the stash, never Common, of the kind's slot.
  const prizes = [];
  for (let j = 0; j < STALL_GAMBLES; j++) {
    const kind = v.kinds[j], won = L.act({ kind: j }, 'gamble');
    assert.equal(won.ok, true, `throw ${j + 1}`);
    assert.ok(kit.stash.includes(won.item) && won.item.rarity >= 2);
    assert.equal(won.item.slot, KINDS[kind.k].slot, `throw ${j + 1}: of the kind told`);
    prizes.push(won.item);
    assert.equal(v.gambled, j + 1);
  }
  const why = 'Three throws a visit.';
  assert.deepEqual(L.act({ kind: 3 }, 'gamble'), { ok: false, why, said: why });
  assert.ok(L.rows('gamble').every((r) => r.disabled && r.why === why), 'every gamble row says so');
  // Opened again on the same ordinal: a new visit, the same stock, its purchases SOLD, its throws made.
  L.closeShop();
  const again = L.openShop();
  assert.notEqual(again, v);
  assert.equal(again.n, 1);
  assert.deepEqual(again.gear.map((w) => w.sold), [true, true, false]);
  assert.equal(again.gambled, STALL_GAMBLES);
  assert.deepEqual(L.act({ ware: 1 }, 'wear'), { ok: false, why: 'Sold.', said: 'Sold.' });
  // Sales: a gambled piece from the stash and the piece he wears, into the bank.
  const bank = kit.bank, gold = g.gold;
  assert.equal(L.act({ stash: kit.stash.indexOf(prizes[0]) }, 'sell').ok, true);
  assert.equal(L.act({ worn: first.slot }, 'sell').ok, true);
  assert.equal(g.gear[first.slot], undefined, 'taken off');
  assert.equal(kit.bank, bank + itemPrice(prizes[0]) + itemPrice(first));
  assert.equal(g.gold, gold, "tonight's gold untouched");
  assert.deepEqual(kit.deals, [[1, 0], [1, 1], ...v.kinds.slice(0, STALL_GAMBLES).map((k, j) => [1, j, k.k])]);
  assert.deepEqual(kit.report().deals, kit.deals);
}));

test('the sheet after a reveal offers WEAR, SELL and KEEP; KEEP moves nothing; WEAR puts it on; elsewhere the sheet has fewer', () => withDice(() => {
  const g = night(save()), L = g.loot, kit = g.kit;
  at(g, 1);
  const won = L.act({ kind: 0 }, 'gamble'), ref = { stash: kit.stash.indexOf(won.item) };
  assert.deepEqual(L.sheet(ref, { shop: true, sure: true }).actions.map((a) => a.id), ['wearFrom', 'sell', 'keep']);
  assert.deepEqual(L.sheet(ref, { shop: true }).actions.map((a) => a.id), ['wearFrom', 'sell']);
  assert.deepEqual(L.sheet(ref).actions.map((a) => a.id), ['wearFrom'], 'the inventory never sells');
  const sheet = L.sheet(ref, { shop: true, sure: true });
  assert.equal(sheet.actions.find((a) => a.id === 'sell').label, 'SELL · ' + itemPrice(won.item));
  assert.equal(sheet.actions.find((a) => a.id === 'sell').confirm, true, 'never plain, so a sale asks');
  const stash = [...kit.stash], worn = { ...g.gear }, purse = g.purse();
  assert.deepEqual(L.act(ref, 'keep'), { ok: true });
  assert.deepEqual([kit.stash, { ...g.gear }, g.purse()], [stash, worn, purse], 'KEEP moves nothing');
  assert.equal(L.act(ref, 'wearFrom').ok, true);
  assert.equal(g.gear[won.item.slot], won.item, 'worn');
  assert.ok(!kit.stash.includes(won.item));
  // Gone from the stash, the ref names nothing now: its sheet has no action left.
  assert.deepEqual(L.sheet({ stash: kit.stash.length }, { shop: true, sure: true }).actions, []);
}));

test("a night's trades at two stalls, reported and settled by the save: every deal kept, the holdings as the run left them, the bank moved by the trades alone", () => withDice(() => {
  const profile = save(5000);
  const start = piece(61, 'shield'), worn = piece(62, 'boots');
  profile.stash = [start];
  profile.gear.knight = { boots: worn };
  const g = night(profile), L = g.loot, kit = g.kit;
  // Stall 1: a piece worn, one stashed, a gamble; the stash piece the save came with sold.
  let v = at(g, 1);
  assert.equal(L.act({ ware: 0 }, 'wear').ok, true);
  assert.equal(L.act({ ware: 1 }, 'stash').ok, true);
  assert.equal(L.act({ kind: 0 }, 'gamble').ok, true);
  assert.equal(L.act({ stash: 0 }, 'sell').ok, true, 'the shield the save came with');
  const k1 = v.kinds[0].k;
  // Stall 2: a piece to the stash.
  v = at(g, 2);
  assert.equal(L.act({ ware: 2 }, 'stash').ok, true);
  L.closeShop();
  assert.deepEqual(kit.deals, [[1, 0], [1, 1], [1, 0, k1], [2, 2]]);
  assert.equal(g.gold, 0, 'all of it from the bank');
  assert.equal(kit.sold, itemPrice(start));
  const report = {
    ...g.runReport(), runId: makeRunId(), runFrom: g.runFrom, gearRev: 0, gearStart: profile.gear.knight, selectSpoils: true,
  };
  assert.ok(report.time >= STALL.first + STALL.every, 'both stalls reached on the report\'s clock');
  assert.ok(report.trade && report.sealedGear);
  const r = P.applyRun(profile, report);
  assert.ok(r.ok, r.error);
  assert.ok(!r.reward.gearConflict, 'nothing moved under the run, nothing minted');
  assert.deepEqual(r.profile.stash, kit.stash, 'the stash as the run left it');
  assert.deepEqual(r.profile.gear.knight, sanitizeGear(g.gear), 'and his gear');
  assert.equal(r.profile.gearRev.knight, 1, 'his gear moved: a revision');
  assert.equal(r.profile.gold, 5000 + r.reward.total - kit.drawn + kit.sold, 'the trades at face value, the reward beside them');
  assert.deepEqual(r.reward.t, [kit.drawn, kit.sold, 4]);
  assert.equal(r.profile.runs, RUNS + 1);
}));
