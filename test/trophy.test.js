// The trophy's, the altar's and the merchant's cards answer the number keys as a level-up's do (the
// 22 November 2026 likeability pass, MX-13), once READY: before it a number only moves the focus,
// and is not kept. The screen opens on the first card that can be taken (a merchant's ware he can't
// afford can't), else on its way out, which for the merchant is LEAVE. Space never takes a card.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { TrophyOverlay, READY, wayOut } from '../public/js/ui/trophy.js';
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
function open(gs, g, entry) {
  if (entry) g.trophyQueue.push(entry);
  for (let f = 0; f < 30 && !(gs.overlay instanceof TrophyOverlay); f++) gs.frame(1 / 60);
  assert.ok(gs.overlay instanceof TrophyOverlay);
  return gs.overlay;
}
const until = (gs, ov, t) => {
  while (gs.overlay === ov && ov.t < t) gs.frame(1 / 60);
};
const closed = (gs, ov) => {
  for (let f = 0; f < 60 && gs.overlay === ov; f++) gs.frame(1 / 60);
  return gs.overlay !== ov;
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

test('a merchant with nothing he can afford opens on LEAVE, and Enter leaves with the gold kept', () => screen((g, gs) => {
  g.gold = 0;
  const ov = open(gs, g, { title: 'MERCHANT', cards: g.stallCards() });
  assert.equal(gs.app.ui.focusId, 'boon_none');
  press(gs, ['Enter']);
  assert.equal(gs.overlay, ov, 'not before READY');
  until(gs, ov, READY + 0.02);
  press(gs, ['Enter']);
  assert.equal(gs.overlay, null);
  assert.equal(g.gold, 0);
  assert.equal(g.state, g.playState);
}));

test('a number before READY only moves the focus; after it, it buys that ware', () => screen((g, gs) => {
  g.gold = 9999;
  g.takeStall();
  const ov = open(gs, g);
  assert.equal(gs.app.ui.focusId, 'boon0');
  press(gs, ['Digit2']);
  assert.equal(gs.app.ui.focusId, 'boon1', 'the focus is moved there');
  assert.equal(g.gold, 9999, 'and nothing is bought');
  until(gs, ov, READY + 0.02);
  assert.equal(g.gold, 9999, 'nor kept for later');
  const price = ov.cards[1].price;
  press(gs, ['Digit2']);
  assert.equal(g.gold, 9999 - price);
  assert.ok(closed(gs, ov));
  assert.equal(g.gold, 9999 - price, 'once');
}));

test('the number of a ware he can\'t afford says no: the screen stays and the gold too', () => screen((g, gs) => {
  const ware = g.stallCards(), dear = ware.find((c) => c.id === 'casket'), cheap = ware.find((c) => c.id === 'heal');
  g.gold = cheap.price + 10;
  // The dear one first: the screen opens on the first he can afford.
  g.stallCards = () => [dear, cheap];
  const ov = open(gs, g, { title: 'MERCHANT', cards: [] });
  assert.equal(gs.app.ui.focusId, 'boon1');
  until(gs, ov, READY + 0.02);
  press(gs, ['Digit1']);
  assert.equal(gs.overlay, ov);
  assert.equal(g.gold, cheap.price + 10);
  assert.equal(gs.app.ui.focusId, 'boon0', 'the focus on the ware that said no');
  press(gs, ['Enter']);
  assert.equal(gs.overlay, ov, 'Enter on it says no too');
  assert.equal(g.gold, cheap.price + 10);
  press(gs, ['Digit2']);
  assert.equal(g.gold, 10, 'the one he can afford is bought');
}));

test('a trophy opens on its first boon and its third number takes the third', () => screen((g, gs, p) => {
  g.takeTrophy();
  const ov = open(gs, g);
  assert.equal(gs.app.ui.focusId, 'boon0');
  until(gs, ov, READY + 0.02);
  press(gs, ['Digit3']);
  assert.ok(p.boons.has(ov.cards[2].id));
  assert.equal(p.boons.size, 1);
}));

test('Space never takes a card: it is the ultimate', () => screen((g, gs, p) => {
  g.takeTrophy();
  const ov = open(gs, g);
  until(gs, ov, READY + 0.02);
  press(gs, ['Space']);
  assert.equal(p.boons.size, 0);
  assert.equal(gs.overlay, ov);
  press(gs, ['Numpad1']);
  assert.ok(p.boons.has(ov.cards[0].id), 'the number pad\'s keys too');
}));
