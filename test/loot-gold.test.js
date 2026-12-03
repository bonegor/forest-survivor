// Gold found and gold held (the loot layer of 27 November 2026, its package G1). With Nanni's shop
// there is far more to spend a night's gold on, and "Pick up 500 gold in a run" must not be lost
// by shopping: the gold milestones and the gold record read the gold the run FOUND (Loot.goldFound,
// the report's `picked`), while what the run banks stays the gold it HOLDS at its end (`gold`). The
// two are one figure for every run that spends nothing. The results say both, and what was spent.
// The lever that undoes it is data/loot.js LOOT.grossGold.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import * as P from '../public/js/shared/profile.js';
import { LOOT } from '../public/js/data/loot.js';
import { STALL } from '../public/js/game/stall.js';
import { stallShelf } from '../public/js/shared/trade.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

const SPENT = "Spent at Nanni's";
const SOLD = 'Sold to Nanni';
// Two of the Codex's gold milestones (shared/progress.js), as the game screen hands a run its locks.
const CLOVER = { type: 'relic', id: 'luck', need: 'gold', at: 500, from: 0, after: 0, name: 'Lucky Clover' };
const RIME = { type: 'relic', id: 'rime', need: 'gold', at: 800, from: 0, after: 0, name: 'Rimeheart' };

// A seeded Knight's night with no horde (the pattern of test/stall.test.js).
function gameCase(fn, o = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(29);
  input.bot = { x: 0, y: 0 };
  try {
    const g = new Game({ hero: 'knight', mode: 's15', meta: P.metaBonuses(P.defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    g.spawner.update = () => {};
    return fn(g, g.player);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
// Gold picked up, as every pickup counts it (game/pickups.js): into the hand and into the count.
const pickUp = (g, n) => {
  g.gold += n;
  g.stats.gold += n;
};
// Gold paid at the stall, as Loot pays it (game/loot/loot.js): out of the hand, into what was spent.
const spend = (g, n) => {
  g.gold -= n;
  g.stats.spent = (g.stats.spent || 0) + n;
};
// The milestones reading gold in hand again (the owner's lever), for one check; then as shipped.
function heldOnly(fn) {
  const was = LOOT.grossGold;
  LOOT.grossGold = false;
  try {
    return fn();
  } finally {
    LOOT.grossGold = was;
  }
}

test('a run report carries the gold found beside the gold held; a run that spends nothing reports them equal', () => gameCase((g) => {
  assert.equal(LOOT.grossGold, true, 'the lever is on as shipped (data/loot.js)');
  const fresh = g.runReport(), keys = Object.keys(fresh);
  assert.deepEqual([fresh.gold, fresh.picked], [0, 0]);
  assert.equal(keys.indexOf('picked'), keys.indexOf('gold') + 1, 'right after the gold');
  pickUp(g, 340);
  assert.deepEqual([g.runReport().gold, g.runReport().picked], [340, 340], 'nothing spent: one figure');
  spend(g, 300);
  assert.deepEqual([g.runReport().gold, g.runReport().picked], [40, 340], 'the gold left, and the gold found');
  pickUp(g, 25);
  assert.deepEqual([g.runReport().gold, g.runReport().picked], [65, 365], 'gold found after shopping counts on top');
  // The run ended: its result keeps both, and what was spent; the report made of it is the same.
  g.time = 300; // long enough for 365 gold to stand (shared/profile.js goldCap)
  g.finish(false);
  assert.deepEqual([g.result.gold, g.result.picked, g.result.stats.spent], [65, 365, 300]);
  const report = g.runReport();
  assert.deepEqual([report.gold, report.picked], [65, 365]);
  g.gold += 50;
  assert.equal(g.runReport().picked, 365, 'a finished run keeps its snapshot');
  // And the save takes it as it is: the record from what was found, the pay from what is held.
  const run = P.sanitizeRun(report);
  assert.deepEqual([run.gold, run.picked], [65, 365]);
  const saved = P.applyRun(P.defaultProfile(), report);
  assert.ok(saved.ok);
  assert.equal(saved.profile.best.gold, 365);
  assert.equal(saved.reward.gold, 65);
  assert.equal(saved.reward.collected, Math.round(65 * saved.reward.multiplier));
}));

test('gold set by hand is gold found, and the gold milestones are not lost by spending', () => gameCase((g) => {
  const at = (n) => ({ need: 'gold', at: n, after: 0 });
  g.gold = 120;
  assert.equal(g.loot.goldFound(), 120, 'the gold in hand, where the count was never fed');
  assert.equal(g.lockReached(at(120)), true);
  assert.equal(g.lockReached(at(121)), false);
  g.gold = 0;
  pickUp(g, 600);
  assert.equal(g.loot.goldFound(), 600);
  assert.equal(g.lockReached(at(500)), true);
  // With all 600 in hand: nothing to warn of while the milestones read gold found; with the lever
  // off the shop names the milestone a price would take him back under, and only then.
  assert.equal(g.loot.goldWarning(500), null);
  heldOnly(() => {
    assert.deepEqual(g.loot.goldWarning(500), { at: 500, name: 'Lucky Clover' }, 'the first he meets and would lose');
    assert.equal(g.loot.goldWarning(100), null, '500 left in hand still meets it');
    assert.deepEqual(g.loot.goldWarning(101), { at: 500, name: 'Lucky Clover' });
  });
  spend(g, 500);
  assert.deepEqual([g.gold, g.stats.gold, g.stats.spent], [100, 600, 500]);
  assert.equal(g.loot.goldFound(), 600, '600 found, 500 spent');
  assert.equal(g.lockReached(at(500)), true, 'the Lucky Clover is still his');
  assert.equal(g.lockReached(at(601)), false, 'and no more than he found');
  assert.equal(g.lockReached({ ...RIME }), false);
  heldOnly(() => {
    assert.equal(g.loot.goldFound(), 100, 'the lever off: the gold in hand, as before the shop');
    assert.equal(g.lockReached(at(500)), false);
    assert.equal(g.lockReached(at(100)), true);
    assert.equal(g.loot.goldWarning(50), null, 'none met now, none to lose');
  });
  assert.equal(LOOT.grossGold, true, 'the lever is back');
  assert.equal(g.lockReached(at(500)), true);
}, { locks: [CLOVER, RIME] }));

// The one real purchase here, the simplest the shop has (the rest of it is test/loot-shop.test.js's):
// what Loot itself pays leaves the hand, grows what was spent and takes nothing off what was found.
test("gold paid at Nanni's stall is still gold found", () => gameCase((g) => {
  pickUp(g, 600);
  const v = g.loot.openShop(), price = v.potionPrice;
  assert.ok(price > 0 && price < 600, `a potion at ${price}`);
  assert.equal(g.loot.buySundry('potion').ok, true);
  assert.deepEqual([g.gold, g.stats.gold, g.stats.spent], [600 - price, 600, price]);
  assert.equal(g.loot.goldFound(), 600);
  const report = g.runReport();
  assert.deepEqual([report.gold, report.picked], [600 - price, 600]);
  assert.equal(g.lockReached({ need: 'gold', at: 600, after: 0 }), true);
}));

// A ten-minute Veteran night: long enough for whatever it reports here to stand.
const RUN = { mode: 's15', diff: 'medium', hero: 'knight', victory: false, time: 600, realTime: 600, gold: 100, kills: 10, level: 2 };

test('sanitizeRun holds the gold found between the gold held and what the run could have picked up', () => {
  const cap = P.goldCap({ mode: 's15', time: 600, realTime: 600, found: 0 });
  assert.ok(cap > 600, `ten minutes could pick up ${cap}`);
  const both = (o, greed) => {
    const run = P.sanitizeRun({ ...RUN, ...o }, greed);
    return [run.gold, run.picked];
  };
  assert.deepEqual(both({ picked: 600 }), [100, 600], 'kept: more was found than is held');
  assert.deepEqual(both({}), [100, 100], 'a report without it found what it holds');
  assert.deepEqual(both({ picked: 40 }), [100, 100], 'never less than the gold held');
  assert.deepEqual(both({ picked: 600.9 }), [100, 600], 'a whole number');
  assert.deepEqual(both({ picked: 1e12 }), [100, cap], 'never more than the run could pick up');
  assert.deepEqual(both({ gold: 1e12 }), [cap, cap], 'the gold held to the same cap, and found with it');
  assert.deepEqual(both({ gold: 1e12, picked: 1e12 }), [cap, cap]);
  for (const junk of [undefined, null, 'x', NaN, -5, {}, [], true]) assert.deepEqual(both({ picked: junk }), [100, 100], `picked: ${String(junk)}`);
  // At a save's own Armory Greed, as applyRun asks it.
  assert.deepEqual(both({ picked: 1e12 }, 1), [100, P.goldCap({ mode: 's15', time: 600, realTime: 600, found: 0 }, 1)]);
});

test('applyRun: the gold record and its milestones take the gold found; what is banked is the gold held', () => {
  const opened = (r, id) => r.reward.unlocked.some((u) => u.id === id);
  const shopped = P.applyRun(P.defaultProfile(), { ...RUN, picked: 600 });
  const thrifty = P.applyRun(P.defaultProfile(), RUN);
  assert.ok(shopped.ok && thrifty.ok);
  assert.deepEqual([shopped.run.gold, shopped.run.picked], [100, 600]);
  assert.equal(shopped.profile.best.gold, 600, 'the record: what was found');
  assert.equal(thrifty.profile.best.gold, 100, 'a report without it: the gold held, as ever');
  assert.deepEqual([shopped.reward.gold, shopped.reward.collected], [100, 100], 'paid for the gold held');
  assert.equal(shopped.reward.total, thrifty.reward.total + P.PROGRESS.bounty.relic, 'only the newly unlocked Lucky Clover pays extra');
  assert.equal(shopped.profile.gold, shopped.reward.total);
  assert.equal(shopped.profile.gold - P.bountyOf(shopped.reward), thrifty.profile.gold - P.bountyOf(thrifty.reward));
  assert.ok(opened(shopped, 'luck'), 'the Lucky Clover (500 gold in a run) opens for 600 found and 100 kept');
  assert.ok(!opened(thrifty, 'luck'), 'and not for 100 found');
  assert.ok(!opened(shopped, 'rime'), 'nor the 800 for 600');
  assert.ok(!opened(P.applyRun(P.defaultProfile(), { ...RUN, picked: 499 }), 'luck'), 'one short');
  assert.ok(opened(P.applyRun(P.defaultProfile(), { ...RUN, gold: 0, picked: 500 }), 'luck'), 'all of it spent');
  // A record already higher stays; a forged figure is held to the run's length, and pays nothing more.
  const rich = P.defaultProfile();
  rich.best.gold = 900;
  assert.equal(P.applyRun(rich, { ...RUN, picked: 600 }).profile.best.gold, 900);
  const forged = P.applyRun(P.defaultProfile(), { ...RUN, time: 10, realTime: 10, picked: 1e12 });
  assert.equal(forged.profile.best.gold, P.goldCap({ mode: 's15', time: 10, realTime: 10, found: 0 }, 1));
  assert.equal(forged.reward.gold, 100);
});

// ------------------------------------------------------------ the results --

// The game as the browser runs it, its store paying as the static build's does (the helpers of
// test/results.test.js): every report sent is kept.
function makeApp(choice) {
  const sent = [];
  const store = {
    profile: P.defaultProfile(),
    async submitRun(run) {
      sent.push(run);
      const r = P.applyRun(this.profile, run);
      if (!r.ok) return { collected: 0, bonus: 0, total: 0, multiplier: 1 };
      this.profile = r.profile;
      return r.reward;
    },
  };
  return {
    ui: new UI(), settings: { numbers: false }, devHold: false, store, sent, choice: { ...choice }, screen: null,
    go(name) {
      this.screen?.leave();
      this.went = name;
    },
    startRun() {
      this.screen?.leave();
      this.screen = new GameScreen();
      this.screen.enter(this);
    },
  };
}
const frame = (gs) => {
  gs.frame(1 / 60);
  input.endFrame();
};
// A seeded run: two seconds standing still, then the gold is set (`gold` in hand, and whatever
// `prepare` says of the run), the hero falls, and frames on until the results are up and the store
// has answered.
async function playToResults(app, { gold = 120, seed = 5, prepare } = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(seed);
  input.bot = { x: 0, y: 0 };
  try {
    app.startRun();
    const gs = app.screen, g = gs.game;
    for (let f = 0; f < 130; f++) frame(gs);
    g.gold = gold;
    prepare?.(g);
    g.player.hurt(1e9);
    for (let f = 0; f < 900 && !(g.state === 'over' && gs.overlay?.res); f++) frame(gs);
    assert.equal(g.state, 'over');
    assert.ok(gs.overlay?.res, 'the results are up');
    await new Promise((r) => setImmediate(r));
    return gs;
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
// 600 found and 500 of it spent at the stall: 100 in hand.
const shopped = (g) => {
  g.stats.gold = 600;
  g.stats.spent = 500;
};

test("the results' Gold found row and its NEW BEST read the gold found; Spent at Nanni's only for a run that shopped", async () => {
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  app.store.profile.best.gold = 300; // a record between what this run holds and what it found
  const gs = await playToResults(app, { gold: 100, prepare: shopped });
  const o = gs.overlay, res = o.res;
  const labels = (rows) => rows.map(([k]) => k), row = (rows, k) => rows.find(([label]) => label === k);
  assert.deepEqual([res.gold, res.picked, res.stats.spent], [100, 600, 500]);
  assert.deepEqual(labels(o.rows), ['Time', 'Level', 'Kills', 'Bosses slain', 'Gold found', SPENT, 'Damage dealt']);
  assert.deepEqual(row(o.rows, 'Gold found'), ['Gold found', '600', true], 'the larger figure, and it beats the 300 on record');
  assert.deepEqual(row(o.rows, SPENT), [SPENT, '500', false], 'never a record');
  // The report the store was sent has both, and it was paid for the gold held.
  assert.equal(app.sent.length, 1);
  assert.deepEqual([app.sent[0].gold, app.sent[0].picked], [100, 600]);
  assert.equal(o.reward.collected, 100);
  assert.ok(!o.reward.unsaved);
  // The rows of other results, by the same tally: it reads only the result and the records before.
  const tally = (r, before = {}) => o.tally.call({ res: r, before });
  assert.deepEqual(row(tally(res, { gold: 599 }), 'Gold found'), ['Gold found', '600', true]);
  assert.deepEqual(row(tally(res, { gold: 600 }), 'Gold found'), ['Gold found', '600', false], 'a record equalled is not beaten');
  assert.deepEqual(row(tally({ ...res, picked: 40 }), 'Gold found'), ['Gold found', '100', true], 'never less than the gold held');
  const { picked, ...old } = res;
  assert.equal(picked, 600);
  assert.deepEqual(row(tally(old, { gold: 99 }), 'Gold found'), ['Gold found', '100', true], 'a result without it: the gold held');
  assert.deepEqual(row(tally(old, { gold: 100 }), 'Gold found'), ['Gold found', '100', false]);
  const spentRows = (n) => tally({ ...res, stats: { ...res.stats, spent: n } }).filter(([k]) => k === SPENT);
  assert.deepEqual(spentRows(1), [[SPENT, '1', false]]);
  for (const n of [undefined, 0, -40]) assert.deepEqual(spentRows(n), [], `spent ${n}: no row (nothing bought, or more sold than bought)`);
  assert.deepEqual(labels(tally({ ...res, stats: { ...res.stats, spent: undefined } })), ['Time', 'Level', 'Kills', 'Bosses slain', 'Gold found', 'Damage dealt'], 'a run that never shopped: the rows as they were');
  assert.deepEqual(labels(tally({ ...res, mode: 'ranked' })), ['Survived', 'Rank', 'Level', 'Kills', 'Bosses slain', 'Gold found', SPENT, 'Damage dealt'], 'Ranked has a stall too');
  gs.leave();
});

// The results give way on a low screen (test/results.test.js: Damage dealt goes first). The row a
// shopped run adds goes with it, right after it, so a screen too low for it is laid out as before.
test("on a low screen Spent at Nanni's gives way after Damage dealt, and the rest stay", async () => {
  const gs = await playToResults(makeApp({ hero: 'knight', mode: 's15', diff: 'medium' }), { gold: 100, prepare: shopped });
  const o = gs.overlay, has = (k) => o.rows.some(([label]) => label === k);
  o.reward = { ...o.reward, unlocked: [{ type: 'weapon', id: 'axe', need: 'Survive 1:00 in one run' }] };
  o.skip();
  o.draw(ctx, 480, 600, 0);
  assert.ok(has(SPENT) && has('Damage dealt'), 'both kept where there is room');
  assert.equal(o.rows.at(-1)[0], 'Damage dealt', 'Damage dealt last: the first to go');
  o.draw(ctx, 480, 270, 0);
  assert.ok(has(SPENT) && has('Damage dealt'), 'and on the usual screen');
  o.draw(ctx, 427, 200, 0);
  o.draw(ctx, 427, 200, 0);
  assert.ok(!has('Damage dealt') && !has(SPENT), 'both left out where there is none');
  assert.ok(has('Gold found') && has('Bosses slain') && has('Kills'), 'the rest stay');
  assert.equal(o.rows.length, 5);
  assert.equal(o.ticked, o.rows.length);
  gs.leave();
});

// ------------------------------------------------------------- the bank --

// The first run count whose first stall shelves an Enchanted piece for the Knight (shared/trade.js:
// its stock is rolled from the save's run count), so that a save of that count can buy one for 480.
const RICH_RUNS = Array.from({ length: 50 }, (_, r) => r).find((r) => stallShelf(r, 1, 'knight').some((it) => it.rarity === 2));

test("a piece bought at the stall from the bank is drawn from it, moves neither the gold held nor the gold found, and the save takes it from the bank alone", async () => {
  assert.ok(Number.isInteger(RICH_RUNS), 'an Enchanted piece on some first stall');
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  app.store.profile.gold = 500;
  app.store.profile.runs = RICH_RUNS;
  let bought = null;
  const gs = await playToResults(app, {
    gold: 120,
    prepare: (g) => {
      assert.deepEqual([g.kit.bank, g.runFrom], [500, RICH_RUNS], 'the bank and the run count as the run began');
      g.stats.gold = 120; // found, as every pickup counts it
      // At the stall's own time (SPEC2 8's rule), so that the save finds the stall reached.
      g.time = STALL.night[0];
      const v = g.loot.openShop(), c = v.gear.findIndex((w) => w.item.rarity === 2);
      assert.equal(v.gear[c].price, 480, 'an Enchanted piece at four times its sale');
      assert.equal(g.loot.act({ ware: c }, 'stash').ok, true);
      bought = v.gear[c].item;
      g.loot.closeShop();
      assert.deepEqual([g.gold, g.stats.gold, g.kit.bank, g.kit.drawn], [120, 120, 20, 480], 'the bank first, all of it from there');
    },
  });
  const o = gs.overlay, res = o.res, labels = o.rows.map(([k]) => k);
  assert.ok(res.time >= STALL.night[0]);
  assert.deepEqual([res.gold, res.picked], [120, 120], 'the gold held and the gold found as they were');
  assert.equal(res.trade.drawn, 480);
  assert.deepEqual(res.trade.deals.map((d) => d.length), [2], 'one shelf purchase');
  assert.equal(app.sent.length, 1);
  assert.equal(app.sent[0].trade.drawn, 480, 'the report the store was sent carries it');
  assert.deepEqual([app.sent[0].gold, app.sent[0].picked], [120, 120]);
  // Settled: the deal kept, the piece in the stash, the bank lowered by its price only.
  assert.ok(!o.reward.unsaved && !o.reward.gearConflict, 'kept whole');
  assert.deepEqual(app.store.profile.stash, [bought]);
  assert.equal(o.reward.gold, 120);
  assert.equal(o.reward.collected, Math.round(120 * o.reward.multiplier), 'the night paid for the gold held');
  assert.equal(app.store.profile.gold, 500 - 480 + o.reward.total, 'the 480 against the reward, never through a multiplier');
  assert.deepEqual(o.reward.t, [480, 0, 1]);
  // The results: what was spent, and no sale where nothing was sold.
  assert.ok(labels.includes(SPENT) && !labels.includes(SOLD), 'Spent, and no Sold');
  assert.deepEqual(o.rows.find(([k]) => k === SPENT), [SPENT, '480', false]);
  const sold = o.tally.call({ res: { ...res, stats: { ...res.stats, sold: 120 } }, before: {} });
  assert.deepEqual(sold.find(([k]) => k === SOLD), [SOLD, '120', false], 'a sale has its row, never a record');
  assert.deepEqual(sold.map(([k]) => k).slice(-3), [SPENT, SOLD, 'Damage dealt'], 'after the spending, before Damage dealt');
  gs.leave();
});
