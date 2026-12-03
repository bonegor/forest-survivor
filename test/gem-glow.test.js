// The soul gems' glow budget (pickups.js GEM_GLOW_BUDGET): past that many gems on screen the blue
// and green ones share that many gems' worth of halo and light, so a pile no longer blooms to white
// over the monsters standing in it. At the budget or under it every gem glows as it always did; red
// and gold gems keep theirs. Draw code only: no die is thrown.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GEM_GLOW_BUDGET } from '../public/js/game/pickups.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { view } from '../public/js/engine/view.js';

Object.assign(view, { W: 480, H: 270, S: 4, zoom: 1, pxW: 1920, pxH: 1080 });

function game(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(31);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.syncCam();
    g.snapCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// A gem's halo alpha (its first picture in the glow pass) and its light, drawn with the last frame's
// count of gems at `last`.
function glowOf(g, pk, last) {
  const ctx = document.createElement('canvas').getContext('2d'), seen = [];
  ctx.globalAlpha = 1;
  ctx.drawImage = () => seen.push(ctx.globalAlpha);
  let light = null;
  const lit = g.light;
  g.light = (x, y, r, key, k) => { light = k; };
  g.gemGlowLast = last;
  pk.draw(ctx, g.cam);
  seen.length = 0;
  try {
    pk.drawGlow(ctx, g.cam);
  } finally {
    g.light = lit;
  }
  return { halo: seen[0], light };
}
const plain = (pk) => {
  const beat = Math.sin(pk.t * 7);
  return pk.rank === 1 ? 0.68 + 0.16 * beat : 0.42 + 0.2 * beat;
};

test('at the budget or under it every gem glows as it always did', () => game((g, p) => {
  for (const value of [1, 5, 30, 100]) {
    const pk = g.addPickup('gem', p.x + 10, p.y, value, { pop: false, t: 0.3 });
    for (const last of [0, GEM_GLOW_BUDGET]) {
      const { halo, light } = glowOf(g, pk, last);
      assert.equal(halo, plain(pk), `${value} XP at ${last}: its halo`);
      if (value === 5) assert.equal(light, 1, 'the green light whole');
    }
  }
}));

test('past it the blue and green share the budget; red and gold keep their glow', () => game((g, p) => {
  const last = GEM_GLOW_BUDGET * 2;
  for (const value of [1, 5]) {
    const pk = g.addPickup('gem', p.x + 10, p.y, value, { pop: false, t: 0.3 });
    const { halo, light } = glowOf(g, pk, last);
    assert.ok(Math.abs(halo - plain(pk) / 2) < 1e-9, `${value} XP: half its halo`);
    if (value === 5) assert.ok(Math.abs(light - 0.5) < 1e-9, 'and half its light');
  }
  for (const value of [30, 100]) {
    const pk = g.addPickup('gem', p.x + 10, p.y, value, { pop: false, t: 0.3 });
    const { halo, light } = glowOf(g, pk, last);
    assert.equal(halo, plain(pk), `${value} XP keeps its halo`);
    assert.equal(light, 0.8, 'and its light');
  }
}));

test('a frame counts the gems it draws, for the next', () => game((g, p) => {
  g.pickups.length = 0;
  for (let i = 0; i < 60; i++) g.addPickup('gem', p.x - 60 + i * 2, p.y + 20, 1, { pop: false, t: 0.1 });
  const ctx = document.createElement('canvas').getContext('2d');
  g.draw(ctx);
  assert.equal(g.gemGlowLast, 0, 'the first frame at full glow');
  g.draw(ctx);
  assert.equal(g.gemGlowLast, 60);
}));
