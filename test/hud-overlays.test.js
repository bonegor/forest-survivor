// The HUD under a screen over the run: the level-up's cards ('levelup'), or a chest's, a trophy's
// or Nanni's stall ('chest'). Its level and the ultimate's name (or a locked orb's countdown), which
// would peek out beside those screens' panels, are not drawn under them. On a screen under 300 px
// high (480x270, as 960x540 and 1920x1080 are; a phone on its side at 633x293) nor are the WEAPONS
// and POWERS plates, which the screens' foot lines and buttons run across there; the stall stands
// clear of them and keeps them. In play all of it shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { HERO_ORDER, heroLook } from '../public/js/data/heroes.js';
import { SPR } from '../public/js/engine/sprites.js';
import { textCanvas } from '../public/js/engine/font.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

view.pxW = 1920;
view.pxH = 1080;

// A seeded run of a Knight standing still, with no spawner.
function game() {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(7);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
    g.spawner.update = () => {};
    g.syncCam();
    return g;
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// What one frame of the HUD at W x H shows: its level, the WEAPONS plate's caption and the
// ultimate's name above the fury orb (a locked orb's countdown in its place).
function shown(g, W, H) {
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (...a) => calls.push([k, ...a]), set: () => true });
  g.hud.draw(ctx, W, H, 0);
  const drawn = new Set(calls.filter((c) => c[0] === 'drawImage').map((c) => c[1]));
  const ult = g.player.ultLocked ? g.hud.lockLabel(W) : g.hud.ultLabel();
  return {
    level: drawn.has(textCanvas(`LV ${g.player.level}`, ['#ffffff', '#fee761', '#feae34'])),
    plates: drawn.has(textCanvas('WEAPONS', '#f4dfb0', null)),
    ult: !!ult && ['#fee761', '#f6757a', '#8b9bb4'].some((color) => drawn.has(textCanvas(ult, color))),
  };
}

test('under the level-up and a chest the level and the ultimate are not drawn, nor the plates on a low screen', () => {
  const g = game(), p = g.player;
  p.ultLocked = false;
  p.fury = 100;
  for (const [W, H] of [[480, 270], [633, 293], [640, 360]]) {
    g.state = 'play';
    assert.deepEqual(shown(g, W, H), { level: true, plates: true, ult: true }, `${W}x${H} in play`);
    for (const state of ['levelup', 'chest']) {
      g.state = state;
      assert.deepEqual(shown(g, W, H), { level: false, plates: H >= 300, ult: false }, `${W}x${H} under ${state}`);
    }
  }
});

test("a locked orb's countdown is not drawn under them either", () => {
  const g = game(), p = g.player;
  p.ultLocked = true;
  g.ultAt = 600;
  g.state = 'play';
  assert.equal(shown(g, 480, 270).ult, true, 'in play');
  g.state = 'levelup';
  assert.equal(shown(g, 480, 270).ult, false, 'under the cards');
});

test("Nanni's stall keeps the plates under it, but not the level", () => {
  const g = game();
  g.state = 'chest';
  g.loot.openShop();
  assert.deepEqual(shown(g, 480, 270), { level: false, plates: true, ult: false });
  g.loot.closeShop();
  assert.equal(shown(g, 480, 270).plates, false, 'a chest or a trophy');
});

test('every ultimate places its finished hero image on the rule without reading the canvas', () => {
  const g = game();
  g.hud.ultT = () => .2;
  for (const id of HERO_ORDER) {
    const hero = g.player.hero = heroLook(id);
    const frame = (SPR[hero.pose] || SPR[hero.sprite]).frames[0], { d, w, h } = frame.buf;
    const prev = frame._c, image = Object.freeze({ width: w, height: h });
    const first = Math.floor(d.findIndex(px => px >>> 31) / w);
    const last = Math.floor(d.findLastIndex(px => px >>> 31) / w);
    assert.ok(first >= 0, id);
    try {
      frame._c = image;
      for (const [W, H] of [[480, 270], [238, 470]]) {
        const rects = [], images = [];
        const ctx = new Proxy({ fillRect: (...a) => rects.push(a), drawImage: (...a) => images.push(a) },
          { get: (o, k) => o[k] ?? (() => {}) });
        g.hud.drawUltBand(ctx, W, H);
        const [pose, , y, pw, ph] = images[0], scale = pw / w;
        assert.equal(pose, image, id);
        assert.equal(scale, ph / h);
        assert.ok(Number.isInteger(scale));
        assert.equal(y + (last + 1) * scale, rects[0][1], id);
        assert.ok(y + first * scale > rects[1][1], id);
      }
    } finally {
      frame._c = prev;
    }
  }
});
