// AN-10 of the 22 November 2026 review: a run opens out of black (GameScreen.frame, over its first
// START_VEIL real seconds, or at once where the run's clock is already further on), drawn on the
// world's canvas only and with no dice; and a screen's dim comes up over a moment rather than on at
// once: the level-up's (never again on a reroll or the next level of a chain), a chest's, the pause's.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { GameScreen, LevelUpOverlay, ChestOverlay, PauseOverlay } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, sanitizeProfile } from '../public/js/shared/profile.js';

// A context that keeps every fillRect with the paint and alpha it was made with; all else is a no-op.
function recorder() {
  const rects = [];
  const t = { fillStyle: '#000', globalAlpha: 1, globalCompositeOperation: 'source-over', rects,
    createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), createPattern: () => null,
    measureText: () => ({ width: 0 }), createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, fill: this.fillStyle, alpha: this.globalAlpha }); } };
  return new Proxy(t, { get: (o, k) => (k in o ? o[k] : () => {}) });
}

const world = recorder(), hud = recorder();
Object.assign(view, { ctx: world, uctx: hud, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

function run(fn, o = {}) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(o.seed ?? 3);
  input.bot = { x: 0, y: 0 };
  try {
    const app = {
      ui: new UI(), settings: { numbers: false }, devHold: !!o.devHold, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
      store: { profile: { ...(o.profile || sanitizeProfile({ v: 3 })), runs: 5 }, submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
      go() {},
    };
    const gs = new GameScreen();
    gs.enter(app);
    gs.game.player.devGod = true;
    return fn(gs, gs.game, app);
  } finally {
    input.bot = bot;
    input.endFrame();
    Math.random = random;
  }
}
const frame = (gs, dt = 1 / 60) => {
  world.rects.length = 0;
  hud.rects.length = 0;
  gs.frame(dt);
  input.endFrame();
};
const veil = () => world.rects.find((r) => r.fill === '#000000' && r.x === 0 && r.y === 0 && r.w === view.pxW && r.h === view.pxH);
const dims = () => hud.rects.filter((r) => /^rgba\(8,6,16,/.test(r.fill) && r.w === view.W && r.h === view.H).map((r) => +r.fill.slice(12, -1));

test('a run opens out of black, gone within half a second', () =>
  run((gs) => {
    frame(gs);
    const first = veil();
    assert.ok(first && first.alpha > 0.8, `the first frame nearly black (${first?.alpha})`);
    let last = first.alpha;
    for (let i = 0; i < 12; i++) {
      frame(gs);
      const v = veil();
      if (!v) break;
      assert.ok(v.alpha < last, 'lifting');
      last = v.alpha;
    }
    for (let i = 0; i < 20; i++) frame(gs);
    assert.equal(veil(), undefined, 'gone after half a second');
    assert.equal(hud.rects.some((r) => r.fill === '#000000' && r.w === view.W), false, 'never over the HUD');
  }));

test('a run whose clock is already further on (a bot fast-forwarded it) has no veil', () =>
  run((gs, g) => {
    g.time = 1; // its clock (Game.clock: the time and the crypts')
    frame(gs);
    assert.equal(veil(), undefined);
  }));

test('the veil draws no dice', () => {
  const draws = (skip) => run((gs) => {
    if (skip) gs.veilT = 9;
    const random = Math.random;
    let n = 0;
    Math.random = () => (n++, random());
    frame(gs);
    Math.random = random;
    return n;
  }, { devHold: true });
  assert.equal(draws(false), draws(true));
});

test("a screen's dim comes up over a moment, the level-up's never again for a reroll or the next level", () =>
  run((gs, g) => {
    for (let i = 0; i < 40; i++) frame(gs); // past the veil
    g.pendingLevels = 2;
    frame(gs);
    assert.ok(gs.overlay instanceof LevelUpOverlay);
    const a = dims()[0];
    assert.ok(a > 0 && a < 0.2, `the first frame's dim is faint (${a})`);
    for (let i = 0; i < 12; i++) frame(gs);
    assert.ok(Math.abs(dims()[0] - 0.6) < 1e-9, 'then full');
    gs.overlay.roll(); // a reroll, or the next level of a chain: t starts over, the dim does not
    frame(gs);
    assert.ok(Math.abs(dims()[0] - 0.6) < 1e-9, 'still full');
    g.pendingLevels = 0;
    frame(gs);
    // A chest's.
    g.chestQueue.push('elite');
    frame(gs);
    assert.ok(gs.overlay instanceof ChestOverlay);
    assert.ok(dims()[0] < 0.2);
    for (let i = 0; i < 12; i++) frame(gs);
    assert.ok(Math.abs(dims()[0] - 0.7) < 1e-9);
    gs.overlay.skip();
    frame(gs);
    g.state = g.playState;
    g.hud.held = null;
    gs.overlay = null;
    frame(gs);
    // The pause's.
    assert.ok(gs.pause());
    frame(gs);
    assert.ok(gs.overlay instanceof PauseOverlay);
    assert.ok(dims()[0] < 0.2);
    for (let i = 0; i < 12; i++) frame(gs);
    assert.ok(Math.abs(dims()[0] - 0.6) < 1e-9);
  }));

test('a screen drawn without its frame time (a test, a tool) gets no NaN dim', () =>
  run((gs, g) => {
    const p = new PauseOverlay(gs);
    hud.rects.length = 0;
    p.draw(hud, 480, 270);
    assert.ok(dims().every((a) => Number.isFinite(a)));
  }, { profile: defaultProfile() }));
