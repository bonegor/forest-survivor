// PF-1 of the 22 November 2026 review: under a screen (the cards, a chest, the pause) the run stands
// still, so its world is drawn once and kept (ui/world-hold.js), not drawn anew every frame for a
// horde that doesn't move; while a shake, a flash or a fade still runs out by real time it is drawn
// anew, and in play, or without a display canvas (the tests, the bots), it always is.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { drawWorld } from '../public/js/ui/world-hold.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { sanitizeProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');

function run(fn, canvas = true) {
  const random = Math.random, bot = input.bot, was = { ...view };
  Math.random = mulberry32(2);
  input.bot = { x: 0, y: 0 };
  Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270, canvas: canvas ? document.createElement('canvas') : null });
  try {
    const app = {
      ui: new UI(), settings: { numbers: false }, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
      store: { profile: { ...sanitizeProfile({ v: 3 }), runs: 5 }, submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
      go() {},
    };
    const gs = new GameScreen();
    gs.enter(app);
    const g = gs.game;
    g.player.devGod = true;
    const draw = g.draw.bind(g);
    let n = 0;
    g.draw = (c) => (n++, draw(c));
    const frames = (k) => {
      const at = n;
      for (let i = 0; i < k; i++) {
        gs.frame(1 / 60);
        input.endFrame();
      }
      return n - at;
    };
    return fn(gs, g, frames);
  } finally {
    Object.assign(view, was);
    input.bot = bot;
    input.endFrame();
    Math.random = random;
  }
}

test('in play the world is drawn every frame', () =>
  run((gs, g, frames) => {
    assert.equal(frames(10), 10);
  }));

test('under a screen the world is drawn twice, then kept; a new screen draws it anew', () =>
  run((gs, g, frames) => {
    frames(5);
    g.trauma = g.hurtFlash = g.whiteFlash = 0;
    g.pendingLevels = 1;
    assert.equal(frames(10), 2, 'two frames drawn (the lights a frame late), then the picture kept');
    const cards = gs.overlay;
    gs.open(new cards.constructor(gs)); // another screen
    assert.equal(frames(10), 2);
    gs.overlay = null; // closed
    g.pendingLevels = 0;
    g.state = g.playState;
    assert.equal(frames(3), 3, 'back in play: every frame');
  }));

test('a shake, a flash or a fade still running out under the screen has the world drawn anew', () =>
  run((gs, g, frames) => {
    frames(5);
    g.pendingLevels = 1;
    frames(1);
    g.trauma = 0.5;
    assert.equal(frames(3), 3, 'shaking');
    g.trauma = 0;
    g.whiteFlash = 0.4;
    assert.equal(frames(3), 3, 'a white flash fading');
    g.whiteFlash = 0;
    g.fade = 0.5;
    assert.equal(frames(3), 3, 'a fade');
    g.fade = 0;
    assert.equal(frames(10), 2, 'all run out: kept again');
  }));

test("the pause's Options closed (the weather or the numbers may have changed) draws the world anew", () =>
  run((gs, g, frames) => {
    frames(5);
    assert.ok(gs.pause(true));
    assert.equal(frames(10), 2);
    gs.overlay.options = { draw: () => null }; // the Options open over it
    assert.equal(frames(10), 2);
    gs.overlay.options = null; // and closed again
    assert.equal(frames(10), 2);
  }));

test('a resized screen draws the world anew', () =>
  run((gs, g, frames) => {
    frames(5);
    g.pendingLevels = 1;
    frames(4);
    Object.assign(view, { pxW: 640, pxH: 360 });
    assert.equal(frames(1), 1);
  }));

test('without a display canvas (the tests, the bots) the world is simply drawn', () => {
  run((gs, g, frames) => {
    frames(2);
    g.pendingLevels = 1;
    assert.equal(frames(6), 6);
  }, false);
  // And the module alone: a screen with no overlay draws.
  let n = 0;
  drawWorld({ overlay: null }, { draw: () => n++, trauma: 0, hurtFlash: 0, whiteFlash: 0, fade: 0, state: 'play' }, { canvas: null, ctx });
  assert.equal(n, 1);
});
