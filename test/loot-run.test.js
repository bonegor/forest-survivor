// The loot layer in whole runs (27 November 2026, reworked on 28 November 2026 around persistent
// gear; SPEC2 section 8.2, loot-run). Rule A4 of its frame: a bot never opens the shop, never drinks
// and never opens the inventory, so a seeded bot night plays out bit for bit as it did before,
// whether a potion it walks over at full health is tucked into its belt or not. And a night played
// by hand through the game screen: Nanni's first gift, a potion, a piece bought and worn at once,
// one to the stash, a gamble, a stash piece sold and a service, all paid from the bank first; LEAVE
// in two presses; the level-up and the chest that waited behind the shop then open in their order,
// and a second stall opens on its own stock. Nothing is written to a cookie while the shop or the
// inventory is up; the run's report carries its trades, which the save settles whole; and a run
// that ends with a visit open, or with the stall still queued, ends cleanly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { playGame } from '../tools/headless.mjs';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { Loot } from '../public/js/game/loot/loot.js';
import { STALL } from '../public/js/game/stall.js';
import { LOOT } from '../public/js/data/loot.js';
import * as P from '../public/js/shared/profile.js';
import { gearBonuses, itemPrice } from '../public/js/shared/items.js';
import { packSpoils, unpackSpoils } from '../public/js/shared/spoils.js';

const ctx = document.createElement('canvas').getContext('2d');

// The game screen draws onto view's canvases at the HUD's 480 x 270, one pixel each (the set-up of
// test/moments.test.js and test/results.test.js), but only around a screen's test. The bots' runs
// keep view as the headless tool leaves it, as test/bots.test.js plays them: its scale sizes the
// camera (Game.syncCam: 600 x 338 art pixels there, 480 x 270 here), and with it where the horde
// comes in, so the kiting Knight's night is the one that file pins only under the same view.
async function onScreen(fn) {
  const was = { ctx: view.ctx, uctx: view.uctx, W: view.W, H: view.H, S: view.S, pxW: view.pxW, pxH: view.pxH };
  Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });
  try {
    return await fn();
  } finally {
    Object.assign(view, was);
  }
}

const strip = ({ ms, ...r }) => r; // wall time is all that may differ between replays (test/bots.test.js)

// A bot's run with the belt never taking a potion: what the night was before the loot layer.
function untucked(fn) {
  const tuck = Loot.prototype.tuck;
  Loot.prototype.tuck = () => false;
  try {
    return fn();
  } finally {
    Loot.prototype.tuck = tuck;
  }
}

test('a seeded kiting Knight replays exactly, and the same with the belt taking nothing (rule A4)', () => {
  // The run of test/bots.test.js: thirty times his health, so a bare Knight outlives the 45 s.
  const play = () => strip(playGame({ bot: 'kite', hero: 'knight', seed: 3, max: 45, buff: { life: 2900 } }));
  const a = play();
  assert.equal(a.time, 45);
  assert.deepEqual(play(), a, 'the same seed, the same night');
  assert.deepEqual(untucked(play), a, 'and the same where no potion is ever tucked');
});

test('a seeded autopilot Knight on Normal walks past the first stall and replays exactly, tucked or not (rule A4)', () => {
  // Normal, and a thousand times his health, so that nothing the horde or a boss deals in 200 s can
  // fell him: he lives the whole of it, so the 2:30 stall stood and was walked over or passed
  // (without diff playGame plays Elite, tools/headless.mjs). Thirty times, the kiting run's buff,
  // was never measured on this run, and a fall before 3:15 would leave the stall untested.
  const play = () => strip(playGame({ bot: 'autopilot', hero: 'knight', diff: 'easy', seed: 2, max: 200, buff: { life: 99900 } }));
  const a = play();
  assert.equal(a.time, 200);
  assert.ok(a.time > STALL.first + STALL.stay, 'past the first stall');
  assert.deepEqual(play(), a, 'the same seed, the same night');
  assert.deepEqual(untucked(play), a, 'and the same where no potion is ever tucked');
});

// Every cookie written while the spy is in place, by name (the jar of test/saves.test.js, reduced
// to what this file asks: whether any was written at all).
function cookieSpy() {
  const was = Object.getOwnPropertyDescriptor(document, 'cookie');
  const names = [];
  Object.defineProperty(document, 'cookie', {
    configurable: true,
    get: () => '',
    set: (line) => names.push(String(line).split('=')[0].trim()),
  });
  return {
    names,
    restore() {
      if (was) Object.defineProperty(document, 'cookie', was);
      else delete document.cookie;
    },
  };
}

// A seeded run on the game screen, as the browser plays it: an unkillable Knight standing still,
// no spawner (the pattern of test/moments.test.js). profile: the save the run starts from.
function run(fn, seed = 7, profile = P.defaultProfile()) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(seed);
  input.bot = { x: 0, y: 0 };
  const app = {
    ui: new UI(), settings: { numbers: false }, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
    store: { profile, submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
    go() {},
  };
  const gs = new GameScreen();
  try {
    gs.enter(app);
    const g = gs.game;
    g.player.devGod = true;
    g.spawner.update = () => {};
    return fn(gs, g, app);
  } finally {
    gs.leave();
    input.virtual.clear();
    input.endFrame();
    Math.random = random;
    input.bot = bot;
  }
}

const frame = (gs, n = 1) => {
  for (let i = 0; i < n; i++) {
    gs.frame(1 / 60);
    input.endFrame();
  }
};
const overlay = (gs) => gs.overlay?.constructor.name || null;
// One press of an action for one frame, as a touch button gives it (input.virtual).
const press = (gs, action) => {
  input.virtual.add(action);
  frame(gs);
};

// The bank the night of the next test starts with: every price there is paid from it, so tonight's
// gold stays as it was found.
const BANK = 3000;

test("a night at Nanni's stall played through the game screen, its report, and the save that settles it", () => onScreen(() => {
  const spy = cookieSpy(), start = P.defaultProfile();
  start.gold = BANK;
  try {
    run((gs, g, app) => {
      const p = g.player, L = g.loot, kit = g.kit;
      frame(gs, 10);
      assert.equal(overlay(gs), null);
      assert.deepEqual([kit.bank, kit.stash.length, g.runFrom], [BANK, 0, 0], 'the bank and the stash as the run began');
      g.gold = 1000;
      g.stats.gold = 1000; // found, as every pickup counts it
      let cookies = spy.names.length;
      // At the stall's own time (SPEC2 8's rule), so that the save finds the stall reached.
      g.time = STALL.first;
      g.takeStall();
      frame(gs);
      assert.equal(overlay(gs), 'ShopOverlay', 'the stall\'s entry opens the shop');
      assert.equal(g.state, 'chest');
      const v = L.visit;
      assert.ok(v && v.n === 1 && v.tier === 1 && L.visits === 1, 'the first stall\'s visit');

      // Nanni's first gift: a potion on the belt for nothing.
      assert.equal(L.sampled, true);
      assert.equal(L.potions, 1);
      let paid = 0, sold = 0;
      const deals = [];
      // Every price comes out of the bank, which holds enough: tonight's gold does not move.
      const pays = (price, act) => {
        const bank = kit.bank;
        const res = act();
        assert.equal(res.ok, true);
        assert.equal(kit.bank, bank - price, 'paid from the bank');
        assert.equal(g.gold, 1000, "tonight's gold as it was");
        paid += price;
        return res;
      };

      // A potion.
      const potion = L.rows('buy').find((r) => r.kind === 'potion');
      assert.ok(potion && !potion.disabled && potion.primary);
      pays(potion.price, () => L.act(potion.ref, potion.primary.id));
      assert.equal(L.potions, 2);
      frame(gs, 3);

      // A piece bought and worn: it works at once.
      const wares = L.rows('buy').filter((r) => r.kind === 'ware');
      assert.equal(wares.length, 3);
      const wear = wares[0], worn = v.gear[wear.ref.ware].item;
      assert.equal(wear.primary.id, 'wear');
      assert.equal(wear.primary.short, 'WEAR', 'nothing worn there');
      assert.equal(wear.primary.confirm, false);
      pays(wear.price, () => L.act(wear.ref, wear.primary.id));
      deals.push([1, wear.ref.ware]);
      assert.equal(g.gear[worn.slot], worn, 'worn');
      assert.deepEqual(p.gearB, gearBonuses(g.gear, p.id), 'its stats on him now');
      assert.notDeepEqual(p.gearB, gearBonuses({}, p.id));
      frame(gs, 3);

      // One to the stash.
      const keep = wares[1], kept = v.gear[keep.ref.ware].item;
      assert.equal(keep.secondary.id, 'stash');
      pays(keep.price, () => L.act(keep.ref, keep.secondary.id));
      deals.push([1, keep.ref.ware]);
      assert.deepEqual(kit.stash, [kept]);
      frame(gs, 3);

      // A gamble: paid, and its piece in the stash.
      const bundle = L.rows('gamble').find((r) => !r.disabled && r.primary);
      assert.ok(bundle, 'a gamble he can pay');
      const won = pays(bundle.price, () => L.act(bundle.ref, bundle.primary.id));
      deals.push([1, 0, v.kinds[bundle.ref.kind].k]);
      assert.ok(kit.stash.includes(won.item) && won.item.rarity >= 2, 'never plain, in the stash');
      assert.equal(L.stats.gambles, 1);
      frame(gs, 3);

      // A sale: the gamble's piece, its price into the bank.
      const ref = { stash: kit.stash.indexOf(won.item) }, offer = L.canSell(ref);
      assert.deepEqual(offer, { ok: true, gold: itemPrice(won.item) });
      const bank = kit.bank;
      assert.equal(L.act(ref, 'sell').ok, true);
      sold += offer.gold;
      assert.equal(kit.bank, bank + offer.gold, 'into the bank');
      assert.equal(g.gold, 1000, "never tonight's gold");
      assert.deepEqual(kit.stash, [kept]);
      frame(gs, 3);

      // A service: Fortune Cards, one job a visit, taken through the game's own card.
      const reroll = L.rows('services').find((r) => r.id === 'reroll');
      assert.ok(reroll && !reroll.disabled && reroll.primary);
      const rerolls = p.rerolls;
      pays(reroll.price, () => L.act(reroll.ref, reroll.primary.id));
      assert.equal(p.rerolls, rerolls + 1);
      assert.equal(L.rows('services').find((r) => r.id === 'reroll').tag, 'DONE');
      frame(gs, 3);

      assert.equal(L.stats.spent, paid);
      assert.equal(L.stats.sold, sold);
      assert.equal(g.stats.spent, paid, 'what was paid, gross');
      assert.equal(g.stats.sold, sold, 'and what Nanni paid');
      assert.deepEqual([kit.bank, kit.drawn, kit.sold], [BANK - paid + sold, paid, sold]);
      assert.equal(g.stats.gold, 1000, 'nothing bought or sold is gold found');
      assert.equal(L.goldFound(), 1000);
      assert.equal(g.purse(), 1000 + BANK - paid + sold);

      // A level and a chest come in while the shop is up: neither opens over it.
      g.pendingLevels = 1;
      g.chestQueue.push('elite');
      frame(gs, 3);
      assert.equal(overlay(gs), 'ShopOverlay');

      // LEAVE takes two presses of back, a moment apart, once the hold is over.
      frame(gs, Math.ceil(LOOT.hold * 60) + 6);
      press(gs, 'back');
      assert.equal(overlay(gs), 'ShopOverlay', 'the first press only arms LEAVE');
      assert.equal(gs.overlay.armed, 'shop_leave');
      assert.equal(app.ui.focusId, 'shop_leave');
      frame(gs, 25);
      press(gs, 'back');
      assert.equal(overlay(gs), null, 'the second leaves');
      assert.equal(g.state, g.playState);
      assert.equal(L.visit, null, 'the visit is over');
      assert.equal(spy.names.length, cookies, 'no cookie written while the shop was up');

      // Then the level-up, then the chest, in their order.
      frame(gs);
      assert.equal(overlay(gs), 'LevelUpOverlay', 'the level-up first');
      while (overlay(gs) === 'LevelUpOverlay') {
        gs.overlay.choose(0);
        frame(gs, 2);
      }
      assert.equal(overlay(gs), 'ChestOverlay', 'then the chest');
      gs.overlay.t = 99; // seen to the end
      frame(gs, 2);
      press(gs, 'back');
      frame(gs);
      assert.equal(overlay(gs), null);
      assert.equal(g.state, g.playState);

      // The inventory, by its key in play, and closed by back: no cookie meanwhile either.
      cookies = spy.names.length;
      press(gs, 'bag');
      assert.equal(overlay(gs), 'PauseOverlay');
      assert.ok(gs.overlay.bag, 'the inventory is up');
      assert.equal(g.state, 'paused');
      frame(gs, 30);
      assert.ok(gs.overlay?.bag, 'still up');
      press(gs, 'back');
      assert.equal(overlay(gs), null, 'closed back to play');
      assert.equal(g.state, g.playState);
      assert.equal(spy.names.length, cookies, 'no cookie written while the inventory was up');

      // A second stall, later in the night: its own visit, and no second gift.
      const potions = L.potions;
      g.time = STALL.first + STALL.every + 1;
      cookies = spy.names.length;
      g.takeStall();
      frame(gs);
      assert.equal(overlay(gs), 'ShopOverlay');
      assert.ok(L.visit && L.visit.n === 2 && L.visit.tier === 2, 'the second stall\'s visit');
      assert.equal(L.visits, 2);
      assert.equal(L.potions, potions, 'the gift is the first visit\'s alone');
      frame(gs, 20);
      assert.equal(overlay(gs), 'ShopOverlay');
      assert.equal(spy.names.length, cookies, 'no cookie written while the second shop was up');

      // The run ends with the visit open: nothing throws, and the shop closes on the next frame.
      // (The run's end may save what it marks, the hints' rule, so no cookie is counted from here.)
      assert.doesNotThrow(() => g.finish(false));
      assert.equal(g.state, 'over');
      assert.deepEqual(g.result.weapons.map((r) => r.id), p.weapons.map((w) => w.id));
      frame(gs);
      assert.equal(overlay(gs), null, 'the shop closed as the run ended');
      assert.equal(L.visit, null);

      // The report the run ends with: its gold the gold in hand, the gold found beside it, and the
      // night's trades: the deals in their order, the bank drawn, the stash at both ends.
      const report = g.runReport(), safe = P.sanitizeRun(report);
      assert.equal(report.gold, g.gold);
      assert.equal(report.picked, L.goldFound());
      assert.ok(safe, 'a report the save takes');
      for (const key of ['mode', 'hero', 'diff', 'time', 'gold', 'picked', 'kills', 'level']) {
        assert.equal(safe[key], report[key], `${key} kept as reported`);
      }
      assert.ok(safe.picked >= safe.gold);
      assert.ok(report.time >= STALL.first, 'the stall reached on the report\'s clock');
      const { trade } = report;
      assert.ok(trade, 'the kit was used');
      assert.equal(trade.v, 1);
      assert.deepEqual(trade.deals, deals);
      assert.equal(trade.drawn, paid);
      assert.equal(trade.stash0, packSpoils([]));
      assert.deepEqual(unpackSpoils(trade.stash).map((e) => e.item), [kept]);
      assert.deepEqual(report.gear[worn.slot], worn);

      // The save settles it as the results would send it: every deal kept, the worn piece his, the
      // stash's piece in the stash, and the bank moved by what was paid and sold only.
      const sent = { ...report, runId: gs.runId, runFrom: gs.runFrom, gearRev: gs.gearRev, gearStart: gs.gearStart, selectSpoils: true };
      const r = P.applyRun(start, sent);
      assert.ok(r.ok, r.error);
      assert.ok(!r.reward.gearConflict, 'nothing moved under the run');
      assert.deepEqual(r.profile.gear.knight[worn.slot], worn);
      assert.deepEqual(r.profile.stash, [kept]);
      assert.equal(r.profile.gold, BANK + r.reward.total - paid + sold);
      assert.deepEqual(r.reward.t, [paid, sold, 3], 'the bank drawn, the sales, three deals');
    }, 7, start);
  } finally {
    spy.restore();
  }
}));

// The game as the browser runs it, its store paying as the static build's does (the helpers of
// test/results.test.js).
function makeApp(choice) {
  const store = {
    profile: P.defaultProfile(),
    async submitRun(r) {
      const done = P.applyRun(this.profile, r);
      if (!done.ok) return { collected: 0, bonus: 0, total: 0, multiplier: 1 };
      this.profile = done.profile;
      return done.reward;
    },
  };
  return {
    ui: new UI(), settings: { numbers: false }, devHold: false, store, choice: { ...choice }, screen: null,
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

test('a fall with the stall still queued ends the run cleanly: the shop never opens', () => onScreen(async () => {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(5);
  input.bot = { x: 0, y: 0 };
  const app = makeApp({ hero: 'knight', mode: 's15', diff: 'medium' });
  try {
    app.startRun();
    const gs = app.screen, g = gs.game;
    for (let f = 0; f < 130; f++) frame(gs);
    g.takeStall();
    // The breath of grace after a foe's last touch (Player.hurt) would let the blow pass him by.
    g.player.invuln = 0;
    g.player.hurt(1e9);
    assert.equal(g.state, 'dying');
    let shop = false;
    for (let f = 0; f < 900 && !(g.state === 'over' && gs.overlay?.res); f++) {
      frame(gs);
      shop ||= overlay(gs) === 'ShopOverlay';
    }
    assert.equal(g.state, 'over');
    assert.ok(gs.overlay?.res, 'the results are up');
    assert.equal(shop, false, 'no shop over the fall');
    assert.equal(g.loot.visits, 0);
    assert.equal(g.loot.visit, null);
    await new Promise((r) => setImmediate(r));
  } finally {
    app.screen?.leave();
    input.virtual.clear();
    input.endFrame();
    Math.random = random;
    input.bot = bot;
  }
}));
