// Nanni's shop and the inventory on the game screen (the loot layer of 27 November 2026; ui/shop.js,
// ui/bag.js, ui/loot-ui.js), played as the browser plays them: frames of a GameScreen, keys pressed
// for one frame, clicks where a button stands. The shop opens for a stall's entry in its turn after
// the level-ups and the chests, and waits for the surface below ground; it opens on the BUY tab with
// nothing chosen and holds its input a moment; Space, E and Q do nothing; LEAVE takes two presses on
// every device; a first press on a row only chooses it and the second takes it; a bundle's reveal
// and the sheet after it, where every act asks twice; the inventory by I in play and from the pause
// menu, its sheets, DROP's two presses and a crypt's greyed actions. Neither screen rolls a die.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GameScreen, PauseOverlay } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { BagPanel } from '../public/js/ui/bag.js';
import { ItemSheet, itemPane } from '../public/js/ui/loot-ui.js';
import { shopLayout } from '../public/js/ui/loot-layout.js';
import { LOOT } from '../public/js/data/loot.js';
import { rollLoot, setCraft, plainItem, sellPrice } from '../public/js/game/loot/forge.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { textCanvas } from '../public/js/engine/font.js';
import { mulberry32, fmtNum } from '../public/js/engine/util.js';
import { rollItem } from '../public/js/shared/items.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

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
// still, no spawner, a few frames in. fn gets the game screen, the game and the UI kit.
function run(fn, { W = 480, H = 270, seed = 3 } = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(seed);
  input.bot = { x: 0, y: 0 };
  Object.assign(view, { W, H });
  const app = {
    ui: new UI(), settings: { numbers: false }, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
    store: { profile: defaultProfile(), submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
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
// The first plain ware on the shelf: at the first stall, with a slot free, a new weapon at level 1.
function plainWare(g) {
  const v = g.loot.visit, i = v.wares.findIndex((w) => w.item.q === 0);
  assert.ok(i > 0, 'a plain new weapon on the shelf');
  return { i, ware: v.wares[i], key: g.loot.rows('buy')[i].key };
}
// The Down presses that walk the focus from the BUY tab to row i.
function downTo(gs, ui, i) {
  for (let k = 0; k <= i; k++) key(gs, 'ArrowDown');
  assert.equal(ui.focusId, 'shop_row' + i);
}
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
    const gold = g.gold, pack = g.loot.pack.length;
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
      assert.equal(g.loot.pack.length, pack, `${when}: nothing packed`);
      assert.ok(v.wares.every((w) => !w.sold), `${when}: nothing sold`);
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
    const gold = g.gold, pack = g.loot.pack.length;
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
    assert.equal(o.sel, g.loot.rows('buy')[0].key, 'a ware chosen');
    mash(30);
    key(gs, 'PageDown');
    key(gs, 'PageDown');
    assert.equal(o.tab, 2, 'GAMBLE');
    key(gs, 'ArrowDown');
    assert.equal(o.sel, 'bundle0', 'a bundle chosen');
    mash(30);
    assert.equal(o.tab, 2);
    assert.equal(overlay(gs), 'ShopOverlay', 'still open');
    assert.equal(g.state, 'chest');
    assert.equal(o.armed, null, 'LEAVE not even asked');
    assert.equal(o.sheet, null);
    assert.equal(g.gold, gold, 'no gold moved');
    assert.equal(g.loot.pack.length, pack);
    assert.ok(v.wares.every((w) => !w.sold) && v.bundles.every((b) => !b.sold));
  }));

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

test('the mouse moved over the tabs changes no tab, over the rows chooses nothing; Up from a row onto the tabs changes none', () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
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
    for (let i = 0; i < 6; i++) {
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
    for (let i = 1; i < 6; i++) {
      hover('shop_row' + i);
      assert.equal(o.sel, chosen, `over row ${i}: the choice stays`);
    }
  }));

test('Down onto a ware chooses it; Right goes to TO PACK with the ware still shown, Up comes back, and Enter there packs it', () => {
  for (const [W, H] of [[480, 270], [293, 633]]) {
    run((gs, g, ui) => {
      g.gold = 5000;
      const o = openShop(gs, g), { i, ware, key: k } = plainWare(g);
      assert.equal(g.loot.rows('buy')[i].secondary.id, 'pack', 'it has TO PACK');
      pastHold(gs);
      downTo(gs, ui, i);
      assert.equal(o.sel, k, `${W}x${H}: Down onto it chooses it`);
      key(gs, 'ArrowRight');
      assert.equal(ui.focusId, 'shop_secondary', `${W}x${H}: Right reaches TO PACK`);
      assert.equal(o.sel, k, 'the pane still shows the ware');
      key(gs, 'ArrowUp');
      assert.equal(ui.focusId, 'shop_row' + i, `${W}x${H}: Up from the action bar, back on the row`);
      key(gs, 'ArrowRight');
      assert.equal(ui.focusId, 'shop_secondary');
      const gold = g.gold, hand = g.player.weapons.length;
      key(gs, 'Enter');
      assert.ok(ware.sold, `${W}x${H}: bought`);
      assert.ok(g.loot.pack.includes(ware.item), 'to the pack');
      assert.equal(g.player.weapons.length, hand, 'not into the hand');
      assert.equal(g.gold, gold - ware.price, 'for its price');
    }, { W, H });
  }
});

test('a first click or tap on a row only chooses it; the second buys it', () => {
  for (const [W, H, device] of [[480, 270, 'mouse'], [293, 633, 'touch']]) {
    run((gs, g, ui) => {
      input.device = device;
      g.gold = 5000;
      const o = openShop(gs, g), { i, ware, key: k } = plainWare(g);
      pastHold(gs);
      const gold = g.gold;
      click(gs, ui, 'shop_row' + i);
      assert.equal(o.sel, k, `${device}: the first chooses`);
      assert.equal(g.gold, gold, `${device}: and buys nothing`);
      assert.ok(!ware.sold);
      click(gs, ui, 'shop_row' + i);
      assert.ok(ware.sold, `${device}: the second buys`);
      assert.equal(g.gold, gold - ware.price);
      assert.ok(g.player.weapons.some((w) => w.baseId === ware.item.id), 'into the free slot');
    }, { W, H });
  }
});

test('at 240 x 210 the second press on a ware opens its sheet, and gold moves only on the sheet', () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g), { i, ware, key: k } = plainWare(g);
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
    click(gs, ui, 'detail_buy');
    assert.equal(o.sheet, null, 'done, the sheet is gone');
    assert.ok(ware.sold);
    assert.equal(g.gold, gold - ware.price, 'paid on the sheet');
  }, { W: 240, H: 210 }));

test('a purchase that would replace the craft in hand takes two presses', () =>
  run((gs, g, ui) => {
    const sword = g.player.weapons[0];
    setCraft(sword, rollLoot(mulberry32(8), { id: 'sword', lvl: 1, tier: 3, odds: 'gamble', minQ: 1 }));
    const craft = sword.loot;
    assert.ok(craft && craft.q >= 1, 'a crafted sword in hand');
    g.gold = 50000;
    const o = openShop(gs, g), ware = g.loot.visit.wares[0], row = g.loot.rows('buy')[0];
    assert.equal(ware.item.id, 'sword', "the stall's signature ware");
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
    assert.equal(sword.loot, craft, 'and loses nothing');
    if (whole) {
      assert.equal(o.armed, 'shop_primary', 'it asks');
      unlock(gs, ui);
      key(gs, 'Enter');
    } else {
      assert.ok(o.sheet instanceof ItemSheet, 'its sheet, the pane being too short');
      frame(gs);
      unlock(gs, ui);
      click(gs, ui, 'detail_buy');
      assert.equal(o.sheet.armed, 'buy', 'there it asks');
      assert.ok(!ware.sold);
      unlock(gs, ui);
      click(gs, ui, 'detail_buy');
    }
    assert.ok(ware.sold, 'the second press buys');
    assert.equal(g.gold, gold - ware.price);
    assert.equal(sword.loot.affixes, ware.item.affixes, 'the craft replaced');
  }));

test("a bundle: paid at the press, its reveal skipped only after 0.3 s, then its sheet on BACK, the shop's own items gone", () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
    pastHold(gs);
    key(gs, 'PageDown');
    key(gs, 'PageDown');
    assert.equal(o.tab, 2, 'GAMBLE');
    key(gs, 'ArrowDown');
    assert.equal(o.sel, 'bundle0');
    const b = g.loot.visit.bundles[0], gold = g.gold;
    key(gs, 'Enter');
    assert.equal(g.gold, gold - b.price, 'paid at the press');
    assert.ok(g.loot.pack.includes(b.item), 'its weapon already in the pack');
    assert.ok(o.reveal, 'the reveal');
    key(gs, 'Enter');
    assert.ok(o.reveal && o.reveal.t < 0.3, 'a press in its first moments does nothing');
    assert.equal(o.sheet, null);
    for (let i = 0; i < 60 && o.reveal.t < 0.32; i++) frame(gs);
    assert.ok(o.reveal, 'still playing');
    key(gs, 'Enter');
    assert.equal(o.reveal, null, 'one after skips it');
    assert.ok(o.sheet instanceof ItemSheet, 'to the sheet');
    assert.equal(o.sheet.sure, true, 'a sheet where every act asks twice');
    frame(gs);
    assert.equal(ui.focusId, 'detail_close', 'on BACK');
    assert.ok(ui.items.length && ui.items.every((it) => it.id.startsWith('detail_')), 'the shop registers nothing of its own under it');
    assert.ok(g.loot.pack.includes(b.item));
  }));

test("on the sheet after a reveal SELL asks first, and sells on the second press", () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
    pastHold(gs);
    key(gs, 'PageDown');
    key(gs, 'PageDown');
    key(gs, 'ArrowDown');
    const prize = g.loot.visit.bundles[0].item;
    key(gs, 'Enter');
    for (let i = 0; i < 400 && !o.sheet; i++) frame(gs);
    assert.ok(o.sheet, 'the reveal played out to its sheet');
    unlock(gs, ui);
    const acts = g.loot.sheet({ item: prize }, { shop: true }).actions;
    assert.equal(acts.at(-1).id, 'sell', 'SELL last, over BACK');
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'detail_sell');
    const gold = g.gold;
    key(gs, 'Enter');
    assert.equal(o.sheet.armed, 'sell', 'the first press only asks');
    assert.ok(g.loot.pack.includes(prize), 'still in the pack');
    assert.equal(g.gold, gold);
    unlock(gs, ui);
    assert.ok(o.sheet.dialog.actions.find((a) => a.id === 'sell').label.startsWith('SURE? '), 'SURE? SELL');
    key(gs, 'Enter');
    assert.equal(o.sheet, null, 'done');
    assert.ok(!g.loot.pack.includes(prize), 'sold');
    assert.equal(g.gold, gold + sellPrice(prize));
  }));

test('a click left where GAMBLE was pressed only asks on the sheet that follows', () =>
  run((gs, g, ui) => {
    g.gold = 5000;
    const o = openShop(gs, g);
    pastHold(gs);
    key(gs, 'PageDown');
    key(gs, 'PageDown');
    key(gs, 'ArrowDown');
    frame(gs);
    const at = { ...itemOf(ui, 'shop_primary') };
    const prize = g.loot.visit.bundles[0].item;
    click(gs, ui, 'shop_primary');
    assert.ok(g.loot.pack.includes(prize), 'GAMBLE pressed');
    for (let i = 0; i < 400 && !o.sheet; i++) frame(gs);
    assert.ok(o.sheet);
    unlock(gs, ui);
    const gold = g.gold, hand = [...g.player.weapons];
    Object.assign(input.mouse, { x: at.x + at.w / 2, y: at.y + at.h / 2, clicked: true, moved: false });
    frame(gs);
    assert.ok(g.loot.pack.includes(prize), 'the prize is still in the pack');
    assert.equal(g.gold, gold, 'nothing sold');
    assert.deepEqual(g.player.weapons, hand, 'nothing equipped');
  }));

test('Enter mashed every 0.1 s from GAMBLE to two seconds after the sheet leaves the prize in the pack and the hand as it was', () =>
  run((gs, g) => {
    g.gold = 5000;
    const p = g.player, sword = p.weapons[0], craft = sword.loot, level = sword.level, hand = [...p.weapons];
    const o = openShop(gs, g);
    pastHold(gs);
    key(gs, 'PageDown');
    key(gs, 'PageDown');
    key(gs, 'ArrowDown');
    const b = g.loot.visit.bundles[0], gold = g.gold;
    let opened = null;
    for (let f = 0; f < 900; f++) {
      if (f % 6 === 0) input.justDown.add('Enter');
      frame(gs);
      if (opened === null && o.sheet) opened = f;
      if (opened !== null && f - opened >= 120) break;
    }
    assert.ok(opened !== null, 'the sheet came');
    assert.ok(g.loot.pack.includes(b.item), 'the prize is in the pack');
    assert.equal(g.gold, gold - b.price, 'paid once, nothing sold');
    assert.deepEqual(p.weapons, hand, 'the same weapons in hand');
    assert.equal(sword.loot, craft, 'the craft in hand as it was');
    assert.equal(sword.level, level);
    assert.equal(overlay(gs), 'ShopOverlay', 'and the shop still open');
  }));

test('on SELL, Down from the tab row goes to the first weapon in hand; the back that closes its sheet does not ask to leave', () =>
  run((gs, g, ui) => {
    const o = openShop(gs, g);
    pastHold(gs);
    key(gs, 'PageDown');
    assert.equal(o.tab, 1, 'SELL');
    key(gs, 'ArrowDown');
    assert.equal(ui.focusId, 'shop_h0', 'the first weapon in hand');
    assert.equal(o.sel, 'h0', 'chosen in the same frame');
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'shop_tab1', 'Up goes back to the SELL tab');
    assert.equal(o.tab, 1);
    key(gs, 'ArrowDown');
    key(gs, 'Enter');
    assert.ok(o.sheet instanceof ItemSheet, "the weapon's sheet");
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(o.sheet, null, 'back closes the sheet');
    assert.equal(o.armed, null, 'and does not ask to leave');
    assert.equal(overlay(gs), 'ShopOverlay');
    frame(gs);
    assert.equal(ui.focusId, 'shop_h0', 'the focus back on the cell it came from');
  }));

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

test("BAG is in the pause menu only once the loot layer has shown itself; I opens the inventory there all the same", () =>
  run((gs, g, ui) => {
    assert.equal(g.loot.any, false);
    key(gs, 'KeyP');
    assert.equal(overlay(gs), 'PauseOverlay');
    assert.ok(!ui.items.some((it) => it.id === 'pause_bag'), 'no BAG yet');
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
    assert.equal(ui.focusId, 'resume', 'on RESUME, BAG not being there');
    g.loot.seen = true;
    frame(gs);
    const bag = itemOf(ui, 'pause_bag');
    assert.deepEqual([bag.w, bag.h], [36, 12], 'BAG, the twin of DETAILS');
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

test("in the inventory a first click chooses, the second opens the sheet; back closes the sheet and not the inventory; DROP asks twice", () =>
  run((gs, g, ui) => {
    const item = plainItem('axe', 1);
    g.loot.pack.push(item);
    key(gs, 'KeyI');
    const bag = gs.overlay.bag;
    unlock(gs, ui);
    click(gs, ui, 'bag_p0');
    assert.equal(bag.sel, 'p0', 'chosen');
    assert.equal(bag.sheet, null, 'not opened');
    click(gs, ui, 'bag_p0');
    assert.ok(bag.sheet instanceof ItemSheet, 'opened');
    frame(gs);
    assert.equal(ui.focusId, 'detail_close');
    unlock(gs, ui);
    press(gs, 'back');
    assert.equal(bag.sheet, null, 'back closes the sheet');
    assert.equal(gs.overlay?.bag, bag, 'and not the inventory');
    unlock(gs, ui);
    click(gs, ui, 'bag_p0');
    assert.ok(bag.sheet, 'the chosen cell opens again');
    frame(gs);
    unlock(gs, ui);
    const acts = g.loot.sheet({ item }).actions;
    assert.equal(acts.at(-1).id, 'drop', 'DROP last, over BACK');
    key(gs, 'ArrowUp');
    assert.equal(ui.focusId, 'detail_drop');
    key(gs, 'Enter');
    assert.equal(bag.sheet.armed, 'drop', 'the first press only asks');
    assert.ok(g.loot.pack.includes(item));
    unlock(gs, ui);
    key(gs, 'Enter');
    assert.equal(bag.sheet, null);
    assert.ok(!g.loot.pack.includes(item), 'dropped on the second');
  }));

test('a sealed find has no action, and in a crypt every action of the inventory is greyed', () =>
  run((gs, g, ui) => {
    const p = g.player, item = plainItem('axe', 1);
    g.loot.pack.push(item);
    g.collectedGear.push(rollItem(mulberry32(4), { minute: 5 }));
    const sealed = g.loot.cells().sealed[0];
    assert.equal(g.loot.sheet(sealed.ref).title, 'Sealed find');
    assert.deepEqual(g.loot.sheet(sealed.ref).actions, [], 'a sealed find: nothing to do');
    g.travel = (go) => go();
    g.enterCrypt({ key: '1,0', depth: 1, x: p.x, y: p.y });
    frame(gs);
    key(gs, 'KeyI');
    const bag = gs.overlay.bag;
    assert.ok(bag instanceof BagPanel, 'the inventory opens below ground');
    unlock(gs, ui);
    click(gs, ui, 'bag_p0');
    click(gs, ui, 'bag_p0');
    assert.ok(bag.sheet instanceof ItemSheet);
    frame(gs);
    const acts = bag.sheet.dialog.actions;
    assert.ok(acts.length > 0, 'its actions are shown');
    assert.ok(acts.every((a) => a.disabled), 'and every one greyed');
    assert.deepEqual(g.loot.sheet({ w: p.weapons[0] }).actions, [], 'a weapon in hand has none anywhere but at the stall');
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
