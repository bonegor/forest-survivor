// The trophy's and the altar's screen open as a level-up does: their cards flip up by READY, as
// far apart as a level-up's (the same FLIP), and the card taken is given at once, held in its flash
// HOLD s (the keys locked, so nothing is taken twice), then the screen closes under a beam at the
// hero. TAKE NONE still closes at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GameScreen, FLIP as LEVEL_FLIP } from '../public/js/ui/gamescreen.js';
import { drawCardBack, drawRays, flipCard } from '../public/js/ui/card-fx.js';
import { TrophyOverlay, READY, HOLD, FLIP } from '../public/js/ui/trophy.js';
import { Beam, Ring } from '../public/js/game/effects.js';
import { BOONS } from '../public/js/data/boons.js';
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
  Math.random = mulberry32(9);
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
const count = (g, K) => g.effects.filter((e) => e instanceof K).length;

test('a trophy\'s boon is given at once, held in its flash HOLD s, then a beam rises at the hero', () => screen((g, gs, p) => {
  g.takeTrophy({ from: 'Ossarian', color: '#feae34' });
  const ov = open(gs), ids = ov.cards.map((c) => c.id);
  assert.equal(ov.title, 'TROPHY');
  assert.equal(ids.length, 3);
  press(gs, ['Enter']);
  assert.equal(p.boons.size, 0, 'nothing taken before READY');
  until(gs, ov, READY + 0.02);
  assert.equal(p.boons.size, 0, 'and the early press was not kept');
  assert.equal(gs.app.ui.focusId, 'boon0');
  const beams = count(g, Beam), rings = count(g, Ring);
  const third = gs.app.ui.items.find((it) => it.id === 'boon2');
  press(gs, ['Enter']);
  assert.ok(p.boons.has(ids[0]), 'given in the frame it is taken');
  assert.equal(gs.overlay, ov, 'the screen stays up in its flash');
  assert.equal(g.state, 'chest', 'the run still stands');
  const at = ov.out.t;
  press(gs, ['ArrowRight']);
  press(gs, ['Enter']);
  press(gs, ['Digit3']);
  // The mouse moved over another card, and clicked on it.
  Object.assign(input.mouse, { x: third.x + third.w / 2, y: third.y + third.h / 2, moved: true, clicked: true });
  gs.frame(1 / 60);
  input.endFrame();
  assert.equal(p.boons.size, 1, 'nothing more taken while it goes');
  assert.equal(gs.app.ui.focusId, 'boon0', 'nor the focus moved');
  while (gs.overlay === ov) gs.frame(1 / 60);
  assert.ok(ov.t - at >= HOLD - 1e-9 && ov.t - at < HOLD + 0.02, `closed ${ov.t - at} s after`);
  assert.equal(g.state, g.playState);
  assert.equal(count(g, Beam), beams + 1, 'a beam at the hero');
  assert.equal(count(g, Ring), rings + 1, 'and a ring');
  const b = g.banners.at(-1);
  assert.equal(b.sub, 'Yours for the rest of the night', 'its banner raised as it closes');
}));

test('TAKE NONE closes in the frame it is pressed, with nothing given', () => screen((g, gs, p) => {
  g.takeTrophy();
  const ov = open(gs);
  until(gs, ov, READY + 0.02);
  press(gs, ['ArrowDown']);
  assert.equal(gs.app.ui.focusId, 'boon_none');
  const beams = count(g, Beam);
  press(gs, ['Enter']);
  assert.equal(gs.overlay, null);
  assert.equal(g.state, g.playState);
  assert.equal(p.boons.size, 0);
  assert.equal(count(g, Beam), beams, 'no beam for nothing');
}));

test('the number and Enter share the same replace confirmation; the displaced piece survives', () => screen((g, gs) => {
  g.gold = 9999;
  g.takeStall();
  const shop = open(gs, ShopOverlay), ware = shop.visit.gear[0];
  const worn = { ...ware.item, seed: ware.item.seed + 1 };
  g.gear[worn.slot] = worn;
  until(gs, shop, LOOT.hold + 0.02);
  press(gs, ['Digit1']);
  assert.equal(g.gold, 9999);
  press(gs, ['Enter']);
  assert.equal(shop.armed, 'shop_primary', 'inspect, then ask before replacing');
  press(gs, ['Digit1']);
  assert.equal(g.gold, 9999, 'within the confirmation lock');
  until(gs, shop, shop.t + 0.4);
  press(gs, ['Digit1']);
  assert.equal(g.gold, 9999 - ware.price);
  assert.equal(g.gear[worn.slot], ware.item);
  assert.ok(g.kit.stash.includes(worn));
  assert.equal(g.kit.deals.length, 1);
}));

test('the Dark Bargain, which says nothing of itself, is still taken and held', () => screen((g, gs, p) => {
  g.takeAltar();
  const ov = open(gs), i = ov.cards.findIndex((c) => c.kind === 'curse');
  assert.ok(i >= 0, 'an altar offers the bargain');
  until(gs, ov, READY + 0.02);
  press(gs, [`Digit${i + 1}`]);
  assert.equal(g.skulls, 1);
  assert.equal(p.blessings, 3);
  assert.equal(gs.overlay, ov, 'held in its flash');
  while (gs.overlay === ov) gs.frame(1 / 60);
  assert.equal(g.state, g.playState);
}));

// What the trophy's screen draws as a level-up's does (ui/card-fx.js): the same flip timing, a card
// face down for the first half of its flip, and the alpha left as each piece found it.
test("the trophy's cards flip as a level-up's, and the shared drawing leaves the alpha as it was", () => {
  assert.equal(FLIP, LEVEL_FLIP, 'the one FLIP both screens time their flips by');
  assert.equal(flipCard(ctx, 0, 40, 0.4), false, 'face down before half its flip');
  assert.equal(flipCard(ctx, 0, 40, 0.5), true, 'face up from half of it');
  ctx.globalAlpha = 0.4;
  drawCardBack(ctx, 0, 0, 40, 60, ['#2a1a36', '#68386c', '#b55088'], document.createElement('canvas'));
  assert.equal(ctx.globalAlpha, 0.4, 'a back drawn fading keeps its fade');
  drawRays(ctx, 10, 10, 100, 0, '#b55088', 0.12);
  assert.equal(ctx.globalAlpha, 1, 'the rays leave the alpha whole');
});

test('every trophy card is face up by READY, each flip heard once', () => screen((g, gs) => {
  const ids = Object.keys(BOONS);
  for (const n of [1, 2, 3, 4, 5]) {
    const ov = new TrophyOverlay(gs, { title: 'TROPHY', cards: ids.slice(0, n).map((id) => ({ kind: 'boon', id })) });
    assert.equal(ov.cards.length, n);
    assert.ok(ov.flipAt(n - 1) + FLIP.dur <= READY + 1e-9, `${n} cards up by READY`);
    if (n > 1 && n <= 4) assert.ok(Math.abs(ov.flipAt(1) - ov.flipAt(0) - FLIP.gap) < 1e-9, 'a level-up\'s gap');
  }
  g.trophyQueue.push({ title: 'TROPHY', cards: ids.slice(0, 5).map(id => ({ kind: 'boon', id })) });
  const ov = open(gs);
  assert.equal(ov.cards.length, 5);
  until(gs, ov, READY);
  assert.equal(ov.heard, 5, 'each flip rung');
  until(gs, ov, READY + 0.3);
  assert.equal(ov.heard, 5, 'and only once');
}));

test('a screen whose run is changed under it (a bot\'s sim) still closes, the card already given', () => screen((g, gs, p) => {
  g.takeTrophy();
  const ov = open(gs), id = ov.cards[1].id;
  until(gs, ov, READY + 0.02);
  press(gs, ['Digit2']);
  assert.ok(p.boons.has(id));
  g.state = g.playState;
  gs.frame(1 / 60);
  assert.equal(gs.overlay, null);
  assert.ok(p.boons.has(id));
}));
