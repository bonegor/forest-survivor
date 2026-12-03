// Trophy and altar cards take number keys after READY. At Nanni's shop the first number
// inspects a row and a second deliberate press trades. Space remains the ultimate key.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { TrophyOverlay, READY, wayOut } from '../public/js/ui/trophy.js';
import { ShopOverlay } from '../public/js/ui/shop.js';
import { LOOT } from '../public/js/data/loot.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import * as P from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

function screen(fn) {
  const oldRandom = Math.random, oldBot = input.bot, oldDevice = input.device;
  Math.random = mulberry32(11);
  try {
    input.bot = { x: 0, y: 0 };
    input.device = 'kb';
    const g = new Game({ hero: 'knight', mode: 's15', meta: P.metaBonuses(P.defaultProfile()), settings: { numbers: false } });
    g.player.devGod = true;
    g.spawner.update = () => {}; // a quiet night: nothing levels him up under the screen
    const gs = new GameScreen();
    gs.app = { ui: new UI(), settings: {}, devHold: false, store: {} };
    gs.game = g;
    gs.overlay = null;
    gs.frame(1 / 60);
    return fn(g, gs, g.player);
  } finally {
    input.bot = oldBot;
    input.device = oldDevice;
    input.endFrame();
    input.held.clear();
    Object.assign(input.mouse, { down: false, clicked: false, moved: false, x: -1, y: -1 });
    Math.random = oldRandom;
  }
}
// The screen of what is queued, once its turn has come.
function open(gs, Type = TrophyOverlay) {
  for (let f = 0; f < 30 && !(gs.overlay instanceof Type); f++) gs.frame(1 / 60);
  assert.ok(gs.overlay instanceof Type);
  return gs.overlay;
}
const until = (gs, ov, t) => {
  while (gs.overlay === ov && ov.t < t) gs.frame(1 / 60);
};
// One frame with these keys pressed.
function press(gs, codes) {
  for (const c of codes) input.justDown.add(c);
  gs.frame(1 / 60);
  input.endFrame();
}

test('the merchant is left by LEAVE, a trophy and an altar by TAKE NONE', () => {
  assert.equal(wayOut('MERCHANT'), 'LEAVE');
  assert.equal(wayOut('TROPHY'), 'TAKE NONE');
  assert.equal(wayOut('ALTAR'), 'TAKE NONE');
});

test('an empty purse can browse and receive the sample; two deliberate Back presses leave', () => screen((g, gs) => {
  g.takeStall();
  const shop = open(gs, ShopOverlay);
  assert.equal(gs.app.ui.focusId, 'shop_tab0');
  assert.equal(g.loot.potions, 1);
  press(gs, ['Escape']);
  until(gs, shop, LOOT.hold + 0.02);
  assert.equal(shop.armed, null, 'the early Escape was dropped');
  press(gs, ['Escape']);
  assert.equal(shop.armed, 'shop_leave');
  until(gs, shop, shop.t + 0.4);
  press(gs, ['Escape']);
  assert.equal(gs.overlay, null);
  assert.equal(g.gold, 0);
  assert.equal(g.state, g.playState);
}));

test('number chooses a row, another deliberate press buys, and a held number never spends', () => screen((g, gs) => {
  g.gold = 9999;
  g.takeStall();
  const shop = open(gs, ShopOverlay), price = shop.visit.gear[1].price;
  press(gs, ['Digit2']);
  assert.equal(gs.app.ui.focusId, 'shop_row1');
  assert.equal(shop.sel, null, 'the opening hold only moved focus');
  until(gs, shop, LOOT.hold + 0.02);
  press(gs, ['Numpad2']);
  assert.equal(shop.sel, g.loot.rows('buy')[1].key);
  input.held.add('Numpad2');
  until(gs, shop, shop.t + 0.5);
  assert.equal(g.gold, 9999);
  press(gs, ['Numpad2']);
  assert.equal(g.gold, 9999 - price);
  until(gs, shop, shop.t + 0.5);
  press(gs, ['Digit2']);
  assert.equal(g.gold, 9999 - price);
  assert.equal(g.kit.deals.length, 1);
}));

test('the shortcut to an unaffordable purchase gives the same refusal as Enter', () => screen((g, gs) => {
  g.gold = 1;
  g.takeStall();
  const shop = open(gs, ShopOverlay);
  until(gs, shop, LOOT.hold + 0.02);
  press(gs, ['Digit1']);
  press(gs, ['Digit1']);
  const refusal = shop.visit.said;
  assert.ok(refusal && refusal !== shop.visit.line);
  assert.equal(g.gold, 1);
  assert.equal(gs.app.ui.focusId, 'shop_row0');
  press(gs, ['Enter']);
  assert.equal(shop.visit.said, refusal);
  assert.equal(gs.overlay, shop);
  assert.equal(g.kit.deals.length, 0);
}));

test('a trophy opens on its first boon and its third number takes the third', () => screen((g, gs, p) => {
  g.takeTrophy();
  const ov = open(gs);
  assert.equal(gs.app.ui.focusId, 'boon0');
  until(gs, ov, READY + 0.02);
  press(gs, ['Digit3']);
  assert.ok(p.boons.has(ov.cards[2].id));
  assert.equal(p.boons.size, 1);
}));

test('Space never takes a card: it is the ultimate', () => screen((g, gs, p) => {
  g.takeTrophy();
  const ov = open(gs);
  until(gs, ov, READY + 0.02);
  press(gs, ['Space']);
  assert.equal(p.boons.size, 0);
  assert.equal(gs.overlay, ov);
  press(gs, ['Numpad1']);
  assert.ok(p.boons.has(ov.cards[0].id), 'the number pad\'s keys too');
}));
