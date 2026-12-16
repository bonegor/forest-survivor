// Nanni's shop and the inventory on the game screen (ui/shop.js, ui/bag.js, ui/loot-ui.js), played
// as the browser plays them: frames of a GameScreen, keys pressed for one frame, clicks where a
// button stands. The shop opens for a stall's entry in its turn after the level-ups and the chests,
// and waits for the surface below ground; it opens on the BUY tab with nothing chosen and holds its
// input a moment; Space, E and Q do nothing; LEAVE takes two presses on every device; a first press
// on a row only chooses it and the second takes it; a purchase over a worn piece asks twice; a
// gamble's reveal and the sheet after it, where every act but KEEP IN INVENTORY asks twice; the
// inventory by I in play and from the pause menu, where BAG always is, a stash piece's and a find's
// sheets. Neither screen rolls a die.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GameScreen, PauseOverlay } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { BagPanel } from '../public/js/ui/bag.js';
import { ItemSheet, itemPane } from '../public/js/ui/loot-ui.js';
import { shopLayout } from '../public/js/ui/loot-layout.js';
import { STALL } from '../public/js/game/stall.js';
import { LOOT } from '../public/js/data/loot.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { textCanvas, wrapText } from '../public/js/engine/font.js';
import { mulberry32, fmtNum } from '../public/js/engine/util.js';
import { rollItem, itemName, itemPrice, SLOTS, RARITIES, SLOT_NAMES } from '../public/js/shared/items.js';
import { stallWare, gamblePrice } from '../public/js/shared/trade.js';
import { defaultProfile, metaBonuses, MAX_STASH } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

// Every key, button, finger and pointer let go, as between two tests.
function release() {
  input.endFrame();
  input.held.clear();
  input.device = 'kb';
  Object.assign(input.mouse, { x: -1, y: -1, down: false, clicked: false, moved: false, wheel: 0 });
  input.pad.buttons = [];
  input.pad.prev = [];
  input.pad.ps = false;
}

// A seeded run on the game screen, as test/moments.test.js plays one: an unkillable Knight standing
// still, no spawner, a few frames in. fn gets the game screen, the game and the UI kit. profile:
// the save the run starts from (its worn gear, its stash, its bank).
function run(fn, { W = 480, H = 270, seed = 3, profile = defaultProfile() } = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(seed);
  input.bot = { x: 0, y: 0 };
  Object.assign(view, { W, H });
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
    frame(gs, 5);
    return fn(gs, g, app.ui);
  } finally {
    gs.leave();
    Math.random = random;
    input.bot = bot;
    Object.assign(view, { W: 480, H: 270 });
    release();
  }
}
// A save whose Knight wears these pieces and whose stash holds those.
function save({ gear = {}, stash = [] } = {}) {
  const p = defaultProfile();
  p.gear.knight = gear;
  p.stash = stash;
  return p;
}
// A piece of gear for a slot, the same every time for a k.
const piece = (k, slot) => rollItem(mulberry32(k), { slot, hero: 'knight' });

const frame = (gs, n = 1) => {
  for (let i = 0; i < n; i++) {
    gs.frame(1 / 60);
    input.endFrame();
  }
};
// A key down for one frame (its code), or an action (input.virtual, as a touch button gives it).
const key = (gs, code) => {
  input.justDown.add(code);
  frame(gs);
};
const press = (gs, action) => {
  input.virtual.add(action);
  frame(gs);
};
const overlay = (gs) => gs.overlay?.constructor.name || null;
function itemOf(ui, id) {
  const it = ui.items.find((i) => i.id === id);
  assert.ok(it, `${id} is on the screen`);
  return it;
}
// A click (or, with input.device 'touch', a tap: a click where the finger lifts) on the middle of a
// widget as the last frame drew it, the pointer not moved.
function click(gs, ui, id) {
  const it = itemOf(ui, id);
  Object.assign(input.mouse, { x: it.x + it.w / 2, y: it.y + it.h / 2, clicked: true, moved: false });
  frame(gs);
}
// Frames until the kit's lock has run out, so a press in the next frame counts.
function unlock(gs, ui) {
  for (let i = 0; i < 90 && ui.lockT > 0; i++) frame(gs);
  assert.ok(ui.lockT <= 0, 'the lock ran out');
}
// The stall walked onto, and the frame that opens its shop.
function openShop(gs, g) {
  g.takeStall();
  frame(gs);
  assert.equal(overlay(gs), 'ShopOverlay');
  return gs.overlay;
}
// Frames until the shop's opening hold is over.
function pastHold(gs) {
  const o = gs.overlay;
  for (let i = 0; i < 90 && o.t < LOOT.hold + 0.02; i++) frame(gs);
  assert.ok(o.t >= LOOT.hold, 'the hold is over');
}
// The stall's piece of gear in cell c: its row (the BUY tab's rows c), the ware and the row's key.
function gearWare(g, c = 0) {
  const ware = g.loot.visit.gear[c], row = g.loot.rows('buy')[c];
  assert.equal(row.kind, 'ware', `row ${c} is a piece of gear`);
  return { i: c, ware, key: row.key };
}
// The Down presses that walk the focus from the BUY tab to row i.
function downTo(gs, ui, i) {
  for (let k = 0; k <= i; k++) key(gs, 'ArrowDown');
  assert.equal(ui.focusId, 'shop_row' + i);
}
// From the BUY tab to GAMBLE, and Down onto its first row.
function toGamble(gs, o) {
  key(gs, 'PageDown');
  key(gs, 'PageDown');
  assert.equal(o.tab, 2, 'GAMBLE');
  key(gs, 'ArrowDown');
  assert.equal(o.sel, 'k0', 'its first kind chosen');
}
// What he wears, slot by slot, as the very pieces.
const wornNow = (g) => SLOTS.map((s) => g.gear[s] || null);
// A 2D context that writes down every call, in order, and does nothing (test/hud.test.js).
function recorder() {
  const calls = [];
  const rec = new Proxy({}, {
    get: (t, k) => (...a) => calls.push([k, ...a]),
    set: (t, k, v) => (calls.push(['=' + String(k), v]), true),
  });
  return { ctx: rec, calls };
}

test("a stall's entry opens the shop under 'chest' on the BUY tab, nothing chosen; a trophy and an altar still open their cards", () =>
  run((gs, g, ui) => {
    const o = openShop(gs, g);
    assert.equal(g.state, 'chest');
    assert.ok(g.loot.visit, 'its stock rolled as it opened');
    assert.equal(ui.focusId, 'shop_tab0', 'the focus on BUY');
    assert.equal(o.tab, 0);
    assert.equal(o.sel, null, 'nothing chosen');
    // A state changed from outside closes it, as whoever changed it left it.
    g.state = g.playState;
    frame(gs);
    assert.equal(overlay(gs), null);
    assert.equal(g.state, 'play');
    assert.equal(g.loot.visit, null, 'the visit is over');
    g.takeTrophy();
    frame(gs);
    assert.equal(overlay(gs), 'TrophyOverlay', "a boss's trophy");
    assert.equal(gs.overlay.title, 'TROPHY');
    g.state = g.playState;
    frame(gs);
    g.takeAltar();
    frame(gs);
    assert.equal(overlay(gs), 'TrophyOverlay', "a crypt's altar");
    assert.equal(gs.overlay.title, 'ALTAR');
  }));

test('level-ups come first, then the chests, then the shop; and nothing opens during a big beat', () => {
  run((gs, g) => {
    g.pendingLevels = 1;
    g.chestQueue.push('elite');
    g.takeStall();
    frame(gs);
    assert.equal(overlay(gs), 'LevelUpOverlay', 'the level-up first');
    while (overlay(gs) === 'LevelUpOverlay') {
      gs.overlay.choose(0);
      frame(gs, 2);
    }
    assert.equal(overlay(gs), 'ChestOverlay', 'then the chest');
    assert.deepEqual(g.trophyQueue.map((e) => e.title), ['MERCHANT'], 'the stall waits its turn');
    gs.overlay.t = 99;
    frame(gs, 2);
    input.virtual.add('back');
    frame(gs, 2);
    for (let i = 0; i < 8 && overlay(gs) !== 'ShopOverlay'; i++) {
      if (overlay(gs) === 'LevelUpOverlay') gs.overlay.choose(0);
      frame(gs);
    }
    assert.equal(overlay(gs), 'ShopOverlay', 'then the shop');
    assert.equal(g.trophyQueue.length, 0);
  });
  run((gs, g) => {
    g.moment('revive', 1);
    g.takeStall();
    frame(gs, 30);
    assert.equal(overlay(gs), null, 'nothing during the beat');
    assert.equal(g.state, 'play');
    frame(gs, 40);
    assert.equal(overlay(gs), 'ShopOverlay', 'the shop once it has played out');
  });
});

test("below ground a stall's entry waits, the run going on, while an altar's behind it opens; on the surface the shop opens", () =>
  run((gs, g) => {
    const p = g.player;
    g.travel = (go) => go();
    g.enterCrypt({ key: '1,0', depth: 1, x: p.x, y: p.y });
    assert.ok(g.inCrypt, 'down a crypt');
    frame(gs);
    g.takeStall();
    frame(gs, 3);
    assert.equal(overlay(gs), null, 'no shop down here');
    assert.equal(g.state, g.playState, 'and the run goes on');
    g.takeAltar();
    frame(gs);
    assert.equal(overlay(gs), 'TrophyOverlay', 'the altar behind it opens');
    assert.equal(gs.overlay.title, 'ALTAR');
    assert.deepEqual(g.trophyQueue.map((e) => e.title), ['MERCHANT'], 'the stall still waits');
    g.state = g.playState;
    frame(gs, 2);
    assert.equal(overlay(gs), null);
    // Nothing of the crypt's floor comes up with him (Game.sweepLoot), so no screen of its own
    // stands in the shop's way.
    g.pickups.length = 0;
    g.leaveCrypt();
    assert.equal(g.inCrypt, null, 'back on the surface');
    frame(gs);
    assert.equal(overlay(gs), 'ShopOverlay', 'and the shop opens');
    assert.equal(g.trophyQueue.length, 0);
  }));

test('in the first 0.6 s Enter, a click and a tap take nothing, choose nothing and are not kept', () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g), v = g.loot.visit;
    const gold = g.gold, stash = g.kit.stash.length, worn = wornNow(g);
    key(gs, 'ArrowDown');
    assert.equal(ui.focusId, 'shop_row0', 'the arrows still move the focus');
    for (let i = 0; i < 4; i++) key(gs, 'Enter');
    click(gs, ui, 'shop_row1');
    input.device = 'touch';
    frame(gs);
    click(gs, ui, 'shop_row2');
    input.device = 'kb';
    Object.assign(input.mouse, { x: -1, y: -1 });
    assert.ok(o.t < LOOT.hold, 'all of it inside the hold');
    const nothing = (when) => {
      assert.equal(o.sel, null, `${when}: nothing chosen`);
      assert.equal(o.sheet, null, `${when}: no sheet`);
      assert.equal(o.armed, null, `${when}: nothing asks`);
      assert.equal(g.gold, gold, `${when}: no gold moved`);
      assert.equal(g.kit.stash.length, stash, `${when}: nothing stashed`);
      assert.deepEqual(wornNow(g), worn, `${when}: nothing worn`);
      assert.ok(v.gear.every((w) => !w.sold), `${when}: nothing sold`);
    };
    nothing('in the hold');
    pastHold(gs);
    frame(gs, 5);
    nothing('after it');
    const at = ui.focusId;
    assert.ok(at.startsWith('shop_row'), 'the focus where the tap left it');
    key(gs, 'Enter');
    assert.equal(o.sel, g.loot.rows('buy')[Number(at.slice(8))].key, 'the first press after the hold only chooses');
    assert.equal(g.gold, gold);
  }));

test('Space, E and Q never buy, sell, gamble, switch the tab or leave, in the hold or after it', () =>
  run((gs, g) => {
    g.gold = 5000;
    const o = openShop(gs, g), v = g.loot.visit;
    const gold = g.gold, stash = g.kit.stash.length, worn = wornNow(g);
    const mash = (n) => {
      for (let i = 0; i < n; i++) {
        for (const code of ['Space', 'KeyE', 'KeyQ']) input.justDown.add(code);
        frame(gs);
      }
    };
    mash(45);
    assert.ok(o.t > LOOT.hold);
    assert.equal(o.tab, 0, 'no tab switched');
    key(gs, 'ArrowDown');
    assert.equal(o.sel, g.loot.rows('buy')[0].key, 'a piece chosen');
    mash(30);
    toGamble(gs, o);
    mash(30);
    assert.equal(o.tab, 2);
    assert.equal(overlay(gs), 'ShopOverlay', 'still open');
    assert.equal(g.state, 'chest');
    assert.equal(o.armed, null, 'LEAVE not even asked');
    assert.equal(o.sheet, null);
    assert.equal(g.gold, gold, 'no gold moved');
    assert.equal(g.kit.stash.length, stash, 'nothing stashed');
    assert.deepEqual(wornNow(g), worn, 'nothing worn');
    assert.ok(v.gear.every((w) => !w.sold) && v.gambled === 0, 'nothing bought, nothing thrown');
  }));

test('crossing the merchant again keeps combat moving until an explicit return on every device', () => {
  for (const device of ['kb', 'mouse', 'pad', 'touch']) run((gs, g, ui) => {
    input.device = device;
    g.time = STALL.night[0];
    g.stallTick();
    const pk = g.stall.pk, p = g.player;
    pk.x = p.x;
    pk.y = p.y - 3;
    frame(gs);
    assert.equal(overlay(gs), 'ShopOverlay', 'first visit by walking up');
    const stock = g.loot.visit, first = g.loot.potions;
    pastHold(gs);
    press(gs, 'back');
    assert.ok(stock.said);
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(overlay(gs), null);
    assert.equal(stock.said, null, 'the farewell stays behind');
    assert.equal(gs.tradeRect, null, 'no instant return');
    pk.x = p.x + 56;
    frame(gs, 34);
    assert.equal(gs.tradeRect, null);
    key(gs, 'Enter');
    assert.equal(overlay(gs), null, 'out of reach');
    pk.x = p.x;
    frame(gs, 8);
    assert.equal(overlay(gs), null, 'crossing his path no longer blocks a dodge');
    assert.ok(gs.tradeRect);
    key(gs, 'Space');
    assert.equal(overlay(gs), null, 'ultimate is separate from Trade');
    const box = gs.tradeRect, x = box.x + box.w / 2, y = box.y + box.h / 2;
    if (device === 'touch') {
      assert.equal(gs.regions(x, y), 'trade');
      assert.equal(gs.regions(view.W / 2, y), 'pause');
      press(gs, 'trade');
    } else if (device === 'mouse') {
      Object.assign(input.mouse, { x, y, clicked: true });
      frame(gs);
    } else if (device === 'pad') {
      input.pad.buttons[0] = true;
      frame(gs);
    } else key(gs, 'Enter');
    assert.equal(overlay(gs), 'ShopOverlay', device);
    assert.equal(g.loot.visit, stock);
    assert.equal(g.loot.visits, 1);
    assert.equal(g.loot.potions, first);
    assert.equal(g.loot.visit.said, null);
  });
});

test('after the hold one Enter and one back leave the shop open, poor or rich; a second back after 0.35 s leaves', () => {
  for (const gold of [0, 500]) {
    run((gs, g, ui) => {
      g.gold = gold;
      const o = openShop(gs, g);
      pastHold(gs);
      key(gs, 'Enter');
      assert.equal(overlay(gs), 'ShopOverlay', `${gold} gold: Enter on the BUY tab`);
      assert.equal(g.gold, gold, `${gold} gold: nothing bought`);
      press(gs, 'back');
      assert.equal(overlay(gs), 'ShopOverlay', `${gold} gold: one back only asks`);
      assert.equal(ui.focusId, 'shop_leave', 'back puts the focus on LEAVE');
      assert.equal(o.armed, 'shop_leave', 'which reads LEAVE?');
      unlock(gs, ui);
      press(gs, 'back');
      assert.equal(overlay(gs), null, 'the second leaves');
      assert.equal(g.state, g.playState);
      assert.equal(g.state, 'play');
      assert.equal(g.loot.visit, null);
      assert.equal(g.gold, gold);
    });
  }
  // A night already won: the shop goes back to safe collection.
  run((gs, g, ui) => {
    g.levelComplete = true;
    g.state = 'cleared';
    openShop(gs, g);
    pastHold(gs);
    press(gs, 'back');
    assert.equal(overlay(gs), 'ShopOverlay');
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(overlay(gs), null);
    assert.equal(g.state, 'cleared');
    assert.equal(g.loot.visit, null);
  });
});

test('a click on LEAVE asks twice too, and the focus moved off it disarms it', () =>
  run((gs, g, ui) => {
    const o = openShop(gs, g);
    pastHold(gs);
    click(gs, ui, 'shop_leave');
    assert.equal(o.armed, 'shop_leave', 'the first click asks');
    assert.equal(overlay(gs), 'ShopOverlay');
    unlock(gs, ui);
    key(gs, 'ArrowUp');
    assert.notEqual(ui.focusId, 'shop_leave', 'the focus moved off');
    assert.equal(o.armed, null, 'disarmed');
    click(gs, ui, 'shop_leave');
    assert.equal(o.armed, 'shop_leave', 'so the next click asks again');
    assert.equal(overlay(gs), 'ShopOverlay');
    unlock(gs, ui);
    click(gs, ui, 'shop_leave');
    assert.equal(overlay(gs), null, 'and the one after leaves');
    assert.equal(g.state, 'play');
    assert.equal(g.loot.visit, null);
  }));

test("the tab changes by a pad's shoulders, PageUp and PageDown, and Left and Right on the tab row, never wrapping", () =>
  run((gs, g, ui) => {
    const o = openShop(gs, g);
    pastHold(gs);
    const pad = (b) => {
      input.pad.buttons = [];
      input.pad.buttons[b] = true;
      input.pad.prev = [];
      frame(gs);
      input.pad.buttons = [];
    };
    const on = (tab, how) => {
      assert.equal(o.tab, tab, how);
      assert.equal(ui.focusId, 'shop_tab' + tab, `${how}: the focus on its button`);
      assert.equal(o.sel, null, `${how}: nothing chosen`);
    };
    pad(5);
    on(1, 'RB');
    pad(4);
    on(0, 'LB');
    pad(4);
    on(0, 'LB on the first: no wrap');
    key(gs, 'PageDown');
    on(1, 'PageDown');
    key(gs, 'PageUp');
    on(0, 'PageUp');
    for (const t of [1, 2, 3, 3]) {
      key(gs, 'ArrowRight');
      on(t, 'Right on the tab row');
    }
    key(gs, 'ArrowLeft');
    on(2, 'Left on the tab row');
  }));

// BUY holds five rows on a fresh Knight's first stall: three pieces of gear, the potion and the
// Belt Pouch (game/loot/loot.js rows), so the walk below reads the count instead of the layout's six.
test('the mouse moved over the tabs changes no tab, over the rows chooses nothing; Up from a row onto the tabs changes none', () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g), n = g.loot.rows('buy').length;
    assert.equal(n, 5, 'three pieces, the potion and the pouch');
    pastHold(gs);
    const hover = (id) => {
      const it = itemOf(ui, id);
      Object.assign(input.mouse, { x: it.x + 2, y: it.y + 2, moved: true });
      frame(gs);
    };
    for (const i of [1, 2, 3, 0]) {
      hover('shop_tab' + i);
      assert.equal(ui.focusId, 'shop_tab' + i, 'the rim follows the mouse');
      assert.equal(o.tab, 0, 'the tab does not');
    }
    for (let i = 0; i < n; i++) {
      hover('shop_row' + i);
      assert.equal(o.sel, null, `over row ${i}: nothing chosen`);
    }
    Object.assign(input.mouse, { x: -1, y: -1 });
    for (let i = 0; i < 8 && !ui.focusId.startsWith('shop_tab'); i++) key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'shop_tab0', 'Up from the rows lands on the tab that is current');
    assert.equal(o.tab, 0, 'and changes none');
    key(gs, 'ArrowDown');
    const chosen = g.loot.rows('buy')[0].key;
    assert.equal(o.sel, chosen, 'the keys choose');
    for (let i = 1; i < n; i++) {
      hover('shop_row' + i);
      assert.equal(o.sel, chosen, `over row ${i}: the choice stays`);
    }
  }));

test('Down onto a piece chooses it; Right goes to INVENTORY with the piece still shown, Up comes back, and Enter there puts it in the stash, not on him', () => {
  for (const [W, H] of [[480, 270], [293, 633]]) {
    run((gs, g, ui) => {
      g.gold = 5000;
      const o = openShop(gs, g), { i, ware, key: k } = gearWare(g);
      assert.equal(g.loot.rows('buy')[i].secondary.id, 'stash', 'it has INVENTORY');
      pastHold(gs);
      downTo(gs, ui, i);
      assert.equal(o.sel, k, `${W}x${H}: Down onto it chooses it`);
      key(gs, 'ArrowRight');
      assert.equal(ui.focusId, 'shop_secondary', `${W}x${H}: Right reaches INVENTORY`);
      assert.equal(o.sel, k, 'the pane still shows the piece');
      key(gs, 'ArrowUp');
      assert.equal(ui.focusId, 'shop_row' + i, `${W}x${H}: Up from the action bar, back on the row`);
      key(gs, 'ArrowRight');
      assert.equal(ui.focusId, 'shop_secondary');
      const gold = g.gold;
      key(gs, 'Enter');
      assert.ok(ware.sold, `${W}x${H}: bought`);
      assert.ok(g.kit.stash.includes(ware.item), 'to the stash');
      assert.notEqual(g.gear[ware.item.slot], ware.item, 'not worn');
      assert.equal(g.gold, gold - ware.price, 'for its price');
    }, { W, H });
  }
});

test('a first click or tap on a row only chooses it; the second buys it and he wears it', () => {
  for (const [W, H, device] of [[480, 270, 'mouse'], [293, 633, 'touch']]) {
    run((gs, g, ui) => {
      input.device = device;
      g.gold = 5000;
      const o = openShop(gs, g), { i, ware, key: k } = gearWare(g);
      pastHold(gs);
      const gold = g.gold;
      click(gs, ui, 'shop_row' + i);
      assert.equal(o.sel, k, `${device}: the first chooses`);
      assert.equal(g.gold, gold, `${device}: and buys nothing`);
      assert.ok(!ware.sold);
      click(gs, ui, 'shop_row' + i);
      assert.ok(ware.sold, `${device}: the second buys`);
      assert.equal(g.gold, gold - ware.price);
      assert.equal(g.gear[ware.item.slot], ware.item, 'and he wears it');
    }, { W, H });
  }
});

test('at 240 x 210 the second press on a piece opens its sheet, and gold moves only on the sheet', () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g), { i, ware, key: k } = gearWare(g);
    pastHold(gs);
    downTo(gs, ui, i);
    assert.equal(o.sel, k);
    const gold = g.gold;
    key(gs, 'Enter');
    assert.ok(o.sheet instanceof ItemSheet, 'its sheet');
    assert.equal(g.gold, gold, 'nothing paid yet');
    assert.ok(!ware.sold);
    frame(gs);
    assert.equal(ui.focusId, 'detail_close', 'the sheet opens on BACK');
    unlock(gs, ui);
    click(gs, ui, 'detail_wear');
    assert.equal(o.sheet, null, 'done, the sheet is gone');
    assert.ok(ware.sold);
    assert.equal(g.gold, gold - ware.price, 'paid on the sheet');
    assert.equal(g.gear[ware.item.slot], ware.item, 'worn');
  }, { W: 240, H: 210 }));

// The stall's first piece for a Knight of a save that has run no night yet (shared/trade.js
// stallWare: runFrom 0, stall 1, cell 0), and a piece of his own worn in its slot.
const FIRST = stallWare(0, 1, 0, 'knight');
const OVER = piece(8, FIRST.slot);

test('a purchase over a worn piece takes two presses, and the piece it replaces goes to the stash', () =>
  run((gs, g, ui) => {
    const old = g.gear[FIRST.slot];
    assert.deepEqual(old, OVER, 'his own piece worn there');
    g.gold = 50000;
    const o = openShop(gs, g), ware = g.loot.visit.gear[0], row = g.loot.rows('buy')[0];
    assert.deepEqual(ware.item, FIRST, "the stall's first piece");
    assert.equal(row.primary.short, 'REPLACE');
    assert.equal(row.primary.confirm, true, 'marked to ask');
    // Whether the pane shows it whole decides whether the row buys or opens its sheet (DETAILS).
    const lay = shopLayout(480, 270, false, view.safe, g.hud.loadout(480, 270));
    const whole = itemPane(ctx, lay.pane, row.pane);
    pastHold(gs);
    key(gs, 'ArrowDown');
    assert.equal(o.sel, row.key);
    const gold = g.gold;
    key(gs, 'Enter');
    assert.equal(g.gold, gold, 'the first press buys nothing');
    assert.ok(!ware.sold);
    assert.equal(g.gear[FIRST.slot], old, 'and takes nothing off');
    if (whole) {
      assert.equal(o.armed, 'shop_primary', 'it asks');
      unlock(gs, ui);
      key(gs, 'Enter');
    } else {
      assert.ok(o.sheet instanceof ItemSheet, 'its sheet, the pane being too short');
      frame(gs);
      unlock(gs, ui);
      click(gs, ui, 'detail_wear');
      assert.equal(o.sheet.armed, 'wear', 'there it asks');
      assert.ok(!ware.sold);
      unlock(gs, ui);
      click(gs, ui, 'detail_wear');
    }
    assert.ok(ware.sold, 'the second press buys');
    assert.equal(g.gold, gold - ware.price);
    assert.equal(g.gear[FIRST.slot], ware.item, 'the new piece worn');
    assert.ok(g.kit.stash.includes(old), 'the old one in the stash, never sold');
  }, { profile: save({ gear: { [FIRST.slot]: OVER } }) }));

test("a gamble: paid at the press, its piece in the stash, its reveal skipped only after 0.3 s, then its sheet on BACK, the shop's own items gone", () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
    pastHold(gs);
    toGamble(gs, o);
    const kind = g.loot.visit.kinds[0], gold = g.gold;
    key(gs, 'Enter');
    assert.equal(g.gold, gold - kind.price, 'paid at the press');
    assert.ok(o.prize && g.kit.stash.includes(o.prize), 'its piece already in the stash');
    assert.ok(o.prize.rarity >= 2, 'never plain');
    assert.ok(o.reveal, 'the reveal');
    key(gs, 'Enter');
    assert.ok(o.reveal && o.reveal.t < 0.3, 'a press in its first moments does nothing');
    assert.equal(o.sheet, null);
    for (let i = 0; i < 60 && o.reveal.t < 0.32; i++) frame(gs);
    assert.ok(o.reveal, 'still playing');
    key(gs, 'Enter');
    assert.equal(o.reveal, null, 'one after skips it');
    assert.ok(o.sheet instanceof ItemSheet, 'to the sheet');
    assert.equal(o.sheet.sure, true, 'a sheet where every act but KEEP IN INVENTORY asks twice');
    assert.deepEqual(o.sheet.ref, { stash: g.kit.stash.indexOf(o.prize) }, 'the piece as it lies in the stash');
    frame(gs);
    assert.equal(ui.focusId, 'detail_close', 'on BACK');
    assert.ok(ui.items.length && ui.items.every((it) => it.id.startsWith('detail_')), 'the shop registers nothing of its own under it');
    assert.deepEqual(g.loot.sheet(o.sheet.ref, { shop: true, sure: true }).actions.map((a) => a.id), ['wearFrom', 'sell', 'keep']);
    assert.ok(g.kit.stash.includes(o.prize));
  }));

test('on the sheet after a reveal SELL asks first and sells on the second press, into the bank; KEEP IN INVENTORY closes it at one', () => {
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
    pastHold(gs);
    toGamble(gs, o);
    key(gs, 'Enter');
    const prize = o.prize;
    for (let i = 0; i < 400 && !o.sheet; i++) frame(gs);
    assert.ok(o.sheet, 'the reveal played out to its sheet');
    unlock(gs, ui);
    const acts = g.loot.sheet(o.sheet.ref, { shop: true, sure: true }).actions;
    assert.deepEqual(acts.map((a) => a.id), ['wearFrom', 'sell', 'keep'], 'EQUIP NOW, SELL, then KEEP IN INVENTORY over BACK');
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'detail_keep');
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'detail_sell');
    const gold = g.gold, bank = g.kit.bank;
    key(gs, 'Enter');
    assert.equal(o.sheet.armed, 'sell', 'the first press only asks');
    assert.ok(g.kit.stash.includes(prize), 'still in the stash');
    assert.equal(g.kit.bank, bank);
    unlock(gs, ui);
    assert.ok(o.sheet.dialog.actions.find((a) => a.id === 'sell').label.startsWith('SURE? '), 'SURE? SELL');
    key(gs, 'Enter');
    assert.equal(o.sheet, null, 'done');
    assert.ok(!g.kit.stash.includes(prize), 'sold');
    assert.equal(g.kit.bank, bank + itemPrice(prize), 'into the bank');
    assert.equal(g.gold, gold, "never tonight's gold");
  });
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
    pastHold(gs);
    toGamble(gs, o);
    key(gs, 'Enter');
    const prize = o.prize, worn = wornNow(g);
    for (let i = 0; i < 400 && !o.sheet; i++) frame(gs);
    unlock(gs, ui);
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'detail_keep');
    key(gs, 'Enter');
    assert.equal(o.sheet, null, 'one press of KEEP IN INVENTORY closes it');
    assert.ok(g.kit.stash.includes(prize), 'the piece kept in the stash');
    assert.deepEqual(wornNow(g), worn, 'nothing worn');
  });
});

test('a click left where GAMBLE was pressed only asks on the sheet that follows', () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
    pastHold(gs);
    toGamble(gs, o);
    frame(gs);
    const at = { ...itemOf(ui, 'shop_primary') };
    click(gs, ui, 'shop_primary');
    const prize = o.prize;
    assert.ok(prize && g.kit.stash.includes(prize), 'GAMBLE pressed');
    for (let i = 0; i < 400 && !o.sheet; i++) frame(gs);
    assert.ok(o.sheet);
    unlock(gs, ui);
    const gold = g.gold, bank = g.kit.bank, worn = wornNow(g);
    Object.assign(input.mouse, { x: at.x + at.w / 2, y: at.y + at.h / 2, clicked: true, moved: false });
    frame(gs);
    assert.ok(g.kit.stash.includes(prize), 'the prize is still in the stash');
    assert.deepEqual([g.gold, g.kit.bank], [gold, bank], 'nothing sold');
    assert.deepEqual(wornNow(g), worn, 'nothing worn');
  }));

// Enter mashed through a gamble lands, after the sheet's BACK, on the GAMBLE row again, which may
// throw again (three a visit): each throw is paid once and lands in the stash; none is ever worn or
// sold by the mashing.
test('Enter mashed every 0.1 s from GAMBLE to two seconds after the sheet leaves every prize in the stash and his gear as it was', () =>
  run((gs, g) => {
    g.gold = 5000;
    const p = g.player, worn = wornNow(g), hand = [...p.weapons];
    const o = openShop(gs, g);
    pastHold(gs);
    toGamble(gs, o);
    const v = g.loot.visit, gold = g.gold;
    let opened = null;
    for (let f = 0; f < 900; f++) {
      if (f % 6 === 0) input.justDown.add('Enter');
      frame(gs);
      if (opened === null && o.sheet) opened = f;
      if (opened !== null && f - opened >= 120) break;
    }
    assert.ok(opened !== null, 'the sheet came');
    const thrown = g.kit.deals.filter((d) => d.length === 3);
    assert.ok(thrown.length >= 1 && thrown.length === v.gambled && v.gambled <= 3, `${thrown.length} thrown`);
    assert.equal(g.kit.stash.length, thrown.length, 'every prize in the stash');
    assert.equal(g.gold, gold - thrown.reduce((n, d) => n + gamblePrice(d[2]), 0), 'each paid once, nothing sold');
    assert.equal(g.stats.sold, undefined, 'nothing sold');
    assert.deepEqual(wornNow(g), worn, 'nothing worn');
    assert.deepEqual(p.weapons, hand, 'the same weapons in hand');
    assert.equal(overlay(gs), 'ShopOverlay', 'and the shop still open');
  }));

test('on SELL, Down from the tab row goes to the first WORN cell; the back that closes its sheet does not ask to leave', () =>
  run((gs, g, ui) => {
    const o = openShop(gs, g);
    pastHold(gs);
    key(gs, 'PageDown');
    assert.equal(o.tab, 1, 'SELL');
    key(gs, 'ArrowDown');
    assert.equal(ui.focusId, 'shop_whelm', 'the first worn slot, the helm');
    assert.equal(o.sel, 'whelm', 'chosen in the same frame');
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'shop_tab1', 'Up goes back to the SELL tab');
    assert.equal(o.tab, 1);
    key(gs, 'ArrowDown');
    key(gs, 'Enter');
    assert.ok(o.sheet instanceof ItemSheet, "the helm's sheet");
    assert.deepEqual(o.sheet.ref, { worn: 'helm' });
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(o.sheet, null, 'back closes the sheet');
    assert.equal(o.armed, null, 'and does not ask to leave');
    assert.equal(overlay(gs), 'ShopOverlay');
    frame(gs);
    assert.equal(ui.focusId, 'shop_whelm', 'the focus back on the cell it came from');
  }, { profile: save({ gear: { helm: piece(12, 'helm') } }) }));

test('I in play opens the inventory, still open ten frames on; I or back then closes it back to play', () =>
  run((gs, g, ui) => {
    for (const close of ['KeyI', 'back']) {
      key(gs, 'KeyI');
      assert.equal(overlay(gs), 'PauseOverlay');
      assert.ok(gs.overlay.bag instanceof BagPanel, 'the inventory');
      assert.equal(g.state, 'paused');
      assert.equal(ui.noSpace, true, 'Space does nothing in it');
      frame(gs, 10);
      key(gs, close === 'KeyI' ? 'KeyI' : 'Escape');
      assert.ok(gs.overlay?.bag instanceof BagPanel, `still open: ${close} in its first 0.25 s does nothing`);
      unlock(gs, ui);
      if (close === 'KeyI') key(gs, 'KeyI');
      else press(gs, 'back');
      assert.equal(overlay(gs), null, `${close} closes it`);
      assert.equal(g.state, 'play', 'back to the fight');
      assert.equal(ui.noSpace, false);
      frame(gs, 2);
      assert.equal(overlay(gs), null, 'and it stays closed');
    }
  }));

test('a controller can reach and equip a later find with a full inventory and no earlier decisions', () =>
  run((gs, g, ui) => {
    input.device = 'pad';
    for (let i = 0; i < 5; i++) g.queueItem(piece(20 + i, 'gloves'));
    for (let i = 0; i < MAX_STASH; i++) g.kit.stash.push(piece(70 + i, 'helm'));
    press(gs, 'bag');
    unlock(gs, ui);
    const bag = gs.overlay.bag;
    for (let n = 0; n < 3; n++) press(gs, 'down');
    for (let n = 0; n < 5; n++) press(gs, 'right');
    assert.equal(ui.focusId, 'bag_next_finds');
    assert.match(itemOf(ui, ui.focusId).help, /5 to review/);
    press(gs, 'select');
    frame(gs);
    assert.equal(bag.sel, null);
    assert.equal(bag.sheet, null);
    assert.equal(g.kit.finds().length, 5);
    assert.deepEqual(ui.items.filter(it => /^bag_f\d/.test(it.id)).map(it => it.id), ['bag_f3', 'bag_f4']);
    press(gs, 'left');
    assert.equal(ui.focusId, 'bag_f4');
    assert.equal(bag.sel, 'f4');
    const gift = g.collectedGear[4], rarity = RARITIES[gift.rarity].name;
    assert.equal(g.loot.cells().finds.at(-1).pane.sub, `${rarity} ${SLOT_NAMES[gift.slot]}`, 'rarity is visible without relying on colour');
    press(gs, 'select');
    unlock(gs, ui);
    assert.deepEqual(bag.sheet.ref, { find: 4 });
    click(gs, ui, 'detail_wearFrom');
    unlock(gs, ui);
    assert.equal(g.gear.gloves, g.collectedGear[4]);
    assert.deepEqual(g.kit.finds().map(it => it.i), [0, 1, 2, 3]);
    assert.equal(bag.findPage, 0, 'four remaining finds fit without paging');
    assert.ok(!ui.items.some(it => it.id === 'bag_next_finds'));
  }));

test('Sell pages through the remaining finds by original ID after one is stored, without selling on focus', () =>
  run((gs, g, ui) => {
    for (let i = 0; i < 13; i++) g.queueItem(piece(70 + i, 'ring'));
    assert.ok(g.loot.act({ find: 1 }, 'stashFind').ok);
    const shop = openShop(gs, g);
    pastHold(gs);
    key(gs, 'PageDown');
    assert.equal(shop.tab, 1);
    click(gs, ui, 'shop_f10');
    key(gs, 'ArrowRight');
    assert.equal(ui.focusId, 'shop_next_finds');
    key(gs, 'Enter');
    frame(gs);
    assert.equal(shop.sel, null);
    assert.equal(g.kit.finds().length, 12);
    key(gs, 'ArrowLeft');
    assert.equal(shop.sel, 'f12');
    key(gs, 'Enter');
    unlock(gs, ui);
    assert.deepEqual(shop.sheet.ref, { find: 12 });
    const before = g.kit.bank;
    click(gs, ui, 'detail_sell');
    if (shop.sheet) {
      unlock(gs, ui);
      click(gs, ui, 'detail_sell');
    }
    unlock(gs, ui);
    assert.equal(g.kit.bank, before + itemPrice(g.collectedGear[12]));
    assert.equal(g.kit.stash[0], g.collectedGear[1]);
    assert.deepEqual([...g.kit.decided], [1, 12]);
    assert.equal(shop.findPage, 0);
    assert.equal(shop.tab, 1);
    assert.equal(shop.sheet, null);
  }));

test('touch and mouse can see every find, cycle back and inspect without the buttons moving on handoff', () => {
  for (const [device, W, H] of [['touch', 293, 633], ['mouse', 480, 270], ['touch', 240, 210]]) {
    for (const which of ['bag', 'shop']) run((gs, g, ui) => {
      input.device = device;
      const count = 19;
      for (let i = 0; i < count; i++) g.queueItem(piece(60 + i, 'ring'));
      if (which === 'shop') {
        openShop(gs, g);
        pastHold(gs);
        click(gs, ui, 'shop_tab1');
      } else {
        press(gs, 'bag');
        unlock(gs, ui);
      }
      frame(gs);
      const overlay = gs.overlay.bag || gs.overlay, pager = which + '_next_finds';
      const rect = () => ui.items.map(({ id, x, y, w, h }) => [id, x, y, w, h]);
      const before = rect();
      input.device = device === 'touch' ? 'pad' : 'touch';
      frame(gs);
      assert.deepEqual(rect(), before);
      input.device = device;
      const ids = [];
      do {
        for (const item of ui.items) if (item.id.startsWith(which + '_f')) ids.push(item.id);
        click(gs, ui, pager);
        frame(gs);
        assert.ok(ids.length <= count);
      } while (overlay.findPage);
      assert.deepEqual(ids, Array.from({ length: count }, (_, i) => which + '_f' + i));
      assert.equal(overlay.sheet, null);
      assert.equal(overlay.sel, null);
      assert.equal(g.kit.finds().length, count);
      click(gs, ui, ids[0]);
      assert.equal(overlay.sheet, null);
      click(gs, ui, ids[0]);
      assert.deepEqual(overlay.sheet.ref, { find: 0 });
    }, { W, H });
  }
});

test('switching from keys or pad to touch keeps pause targets under the finger', () => {
  for (const [first, next] of [['kb', 'touch'], ['touch', 'pad'], ['pad', 'touch']]) run((gs, g, ui) => {
    input.device = first;
    press(gs, 'pause');
    unlock(gs, ui);
    const targets = () => ui.items.map(({ id, x, y, w, h }) => [id, x, y, w, h]);
    const before = targets();
    assert.match(itemOf(ui, 'pause_powers').help, /Gauntlets of Might/);
    input.device = next;
    frame(gs);
    assert.deepEqual(targets(), before);
    click(gs, ui, 'pause_powers');
    assert.ok(gs.overlay.powerDetails);
    assert.equal(gs.overlay.confirm, false);
  }, { W: 390, H: 824 });
});

test('BAG is in the pause menu from the first pause; I opens the inventory there all the same', () =>
  run((gs, g, ui) => {
    key(gs, 'KeyP');
    assert.equal(overlay(gs), 'PauseOverlay');
    frame(gs);
    const bag = itemOf(ui, 'pause_bag');
    assert.deepEqual([bag.w, bag.h], [36, 12], 'BAG, the twin of DETAILS');
    frame(gs, 5);
    key(gs, 'KeyI');
    assert.equal(gs.overlay.bag, null, 'not while the pause menu has just opened');
    unlock(gs, ui);
    key(gs, 'KeyI');
    assert.ok(gs.overlay.bag instanceof BagPanel, 'I opens it from the pause menu');
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(gs.overlay.bag, null, 'closed');
    assert.equal(overlay(gs), 'PauseOverlay', 'back to the pause menu');
    frame(gs);
    assert.equal(ui.focusId, 'pause_bag', 'on BAG');
    unlock(gs, ui);
    click(gs, ui, 'pause_bag');
    assert.ok(gs.overlay.bag instanceof BagPanel, 'BAG opens it');
    assert.equal(ui.noSpace, true);
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(gs.overlay.bag, null);
    assert.equal(ui.noSpace, false);
    frame(gs);
    assert.equal(ui.focusId, 'pause_bag', 'closing returns the focus to BAG');
    assert.equal(g.state, 'paused');
  }));

test('in the inventory a first click chooses, the second opens a stash piece\'s sheet; back closes the sheet and not the inventory; EQUIP NOW puts it on', () => {
  const helm = piece(14, 'helm');
  run((gs, g, ui) => {
    assert.deepEqual(g.kit.stash, [helm], 'the stash as the run began');
    const item = g.kit.stash[0];
    key(gs, 'KeyI');
    const bag = gs.overlay.bag;
    unlock(gs, ui);
    click(gs, ui, 'bag_s0');
    assert.equal(bag.sel, 's0', 'chosen');
    assert.equal(bag.sheet, null, 'not opened');
    click(gs, ui, 'bag_s0');
    assert.ok(bag.sheet instanceof ItemSheet, 'opened');
    frame(gs);
    assert.equal(ui.focusId, 'detail_close');
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(bag.sheet, null, 'back closes the sheet');
    assert.equal(gs.overlay?.bag, bag, 'and not the inventory');
    unlock(gs, ui);
    click(gs, ui, 'bag_s0');
    assert.ok(bag.sheet, 'the chosen cell opens again');
    frame(gs);
    unlock(gs, ui);
    const acts = g.loot.sheet({ stash: 0 }).actions;
    assert.deepEqual(acts.map((a) => a.id), ['wearFrom'], 'EQUIP NOW alone: selling is the stall\'s');
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'detail_wearFrom');
    key(gs, 'Enter');
    assert.equal(bag.sheet, null, 'done at one press');
    assert.equal(g.gear.helm, item, 'worn at once');
    assert.equal(g.kit.stash.length, 0, 'out of the stash');
    assert.equal(gs.overlay?.bag, bag, 'the inventory still up');
  }, { profile: save({ stash: [helm] }) });
});

test("a find's sheet bears its name and offers EQUIP NOW and KEEP IN INVENTORY, KEEP IN INVENTORY greyed with the inventory full; below ground they stand", () =>
  run((gs, g, ui) => {
    const p = g.player, find = piece(4, 'gloves');
    g.queueItem(find);
    const cell = g.loot.cells().finds[0];
    assert.deepEqual(cell.ref, { find: 0 });
    let sheet = g.loot.sheet(cell.ref);
    assert.equal(sheet.title, itemName(find));
    assert.deepEqual(sheet.actions.map((a) => [a.id, a.disabled]), [['wearFrom', false], ['stashFind', false]]);
    // The inventory full: KEEP IN INVENTORY greyed with its reason; EQUIP NOW into the empty slot needs no room.
    const kept = [...g.kit.stash];
    for (let i = 0; i < MAX_STASH; i++) g.kit.stash.push(piece(200 + i, 'helm'));
    sheet = g.loot.sheet(cell.ref);
    assert.deepEqual(sheet.actions.map((a) => [a.id, a.disabled, a.why]), [['wearFrom', false, null], ['stashFind', true, 'Your inventory is full.']]);
    g.kit.stash.length = 0;
    g.kit.stash.push(...kept);
    // Below ground the inventory opens, and its moves work there.
    g.travel = (go) => go();
    g.enterCrypt({ key: '1,0', depth: 1, x: p.x, y: p.y });
    frame(gs);
    key(gs, 'KeyI');
    const bag = gs.overlay.bag;
    assert.ok(bag instanceof BagPanel, 'the inventory opens below ground');
    unlock(gs, ui);
    click(gs, ui, 'bag_f0');
    click(gs, ui, 'bag_f0');
    assert.ok(bag.sheet instanceof ItemSheet);
    frame(gs);
    const acts = bag.sheet.dialog.actions;
    assert.deepEqual(acts.map((a) => a.id), ['wearFrom', 'stashFind'], 'its actions are shown');
    assert.ok(acts.every((a) => !a.disabled), 'and none greyed');
  }));

// With nothing chosen the pane tells a keyboard which number keys reach a row: one a row the tab
// lists, so a tab of four rows says 1–4. SELL's grid answers to none, and a mouse is told to click.
test("with nothing chosen the pane names the number keys the tab's rows answer to", () =>
  run((gs, g, ui) => {
    input.device = 'kb';
    const o = openShop(gs, g);
    pastHold(gs);
    const [, , w] = shopLayout(480, 270, false, view.safe, g.hud.loadout(480, 270), g.kit.finds().length).pane;
    // The pane's first line in the centred prompt under the pouch.
    const says = (text) => {
      const drawn = [], draw = ctx.drawImage;
      ctx.drawImage = function (img, ...rest) {
        drawn.push(img);
        return draw.call(this, img, ...rest);
      };
      try {
        frame(gs);
      } finally {
        ctx.drawImage = draw;
      }
      return drawn.includes(textCanvas(wrapText(text, w - 8)[0], '#c0cbdc'));
    };
    const keys = (n) => `${n > 1 ? '1–' + n : '1'} or arrows to inspect. Enter or the same number to trade.`;
    const counts = {};
    for (const [tab, list] of [[0, 'buy'], [2, 'gamble'], [3, 'services']]) {
      o.setTab(ui, tab);
      const n = (counts[list] = Math.min(g.loot.rows(list).length, 6));
      assert.ok(n > 0, `${list} lists rows`);
      assert.equal(o.sel, null, 'nothing chosen');
      assert.ok(says(keys(n)), `${list}: 1–${n}`);
    }
    assert.equal(counts.services, 4, 'a Knight with no relic: no Relic Polish, four services');
    assert.ok(!says(keys(5)), 'no key named for a fifth row it lacks');
    o.setTab(ui, 1);
    assert.ok(says('Arrows to inspect. Enter to trade.'), 'SELL: no number keys');
    input.device = 'mouse';
    o.setTab(ui, 3);
    assert.ok(says('Click once to inspect. Click again to trade.'), 'a mouse clicks');
  }));

test('the shop and the inventory, drawn with nothing pressed, roll no die', () =>
  run((gs, g, ui) => {
    const o = openShop(gs, g);
    pastHold(gs);
    const none = () => { throw new Error('a screen must not roll the run\'s dice'); };
    let random = Math.random;
    Math.random = none;
    try {
      assert.equal(o.draw(ctx, 480, 270, 1 / 60), null);
    } finally {
      Math.random = random;
    }
    g.state = g.playState;
    frame(gs);
    key(gs, 'KeyI');
    unlock(gs, ui);
    random = Math.random;
    Math.random = none;
    try {
      assert.equal(gs.overlay.bag.draw(ctx, ui, 480, 270, 1 / 60), false);
    } finally {
      Math.random = random;
    }
  }));

test("the pause panel's line over the build is the pinned one with BAG shown", () => {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(7);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
    const p = g.player;
    g.time = 7 * 60 + 42;
    g.loot.seen = true;
    const gs = new GameScreen();
    gs.app = { ui: new UI(), settings: {}, devHold: false, store: {} };
    gs.game = g;
    g.state = 'paused';
    const pause = new PauseOverlay(gs), rec = recorder();
    pause.draw(rec.ctx, 480, 270, 0.1);
    const stats = textCanvas(`TIME LEFT 07:18 · LV ${p.level} · KILLS ${fmtNum(g.kills)} · GOLD ${fmtNum(g.gold)}`, '#feae34');
    assert.ok(rec.calls.some((c) => c[0] === 'drawImage' && c[1] === stats), 'the line as it was');
    assert.ok(gs.app.ui.items.some((it) => it.id === 'pause_bag'), 'with BAG');
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
    release();
  }
});
