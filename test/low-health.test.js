// Near death (player.js LOW_HEALTH, the review of 22 November 2026): under 30% of his health the
// screen's edges redden, deeper the lower he is, coming in over a few points so health wavering at
// the line does not blink it, and beating with his heart, which quickens as he sinks (heartEvery);
// FLASHES: SOFT holds the red steady. A blow's flash still shows over it, never past the cap.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { LOW_HEALTH, lowHealthAlpha, heartEvery } from '../public/js/game/player.js';
import { vignette } from '../public/js/game/fxsprites.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

test('the red comes in under the line, deepens toward none, and beats with the heart', () => {
  assert.equal(lowHealthAlpha(0.3, 1, false), 0);
  assert.equal(lowHealthAlpha(0.5, 0, false), 0);
  assert.ok(lowHealthAlpha(0.29, 1, false) < lowHealthAlpha(0.27, 1, false), 'it comes in over a few points');
  assert.ok(lowHealthAlpha(0.2, 1, false) >= 0.25, 'plain at 20%');
  let last = 0;
  for (let low = 0.29; low >= 0; low -= 0.01) {
    const a = lowHealthAlpha(low, 1, false);
    assert.ok(a >= last - 1e-12, `rises as he sinks (${low.toFixed(2)})`);
    assert.ok(lowHealthAlpha(low, 0, false) <= 0.61, 'under the cap before a blow');
    last = a;
  }
  assert.ok(lowHealthAlpha(0.2, 0, false) > lowHealthAlpha(0.2, 1, false), 'brighter on the beat');
  assert.equal(lowHealthAlpha(0.2, 0, true), lowHealthAlpha(0.2, 1, true), 'FLASHES: SOFT holds it steady');
});

test('his heart quickens as he sinks, never past the sound\'s own limit', () => {
  assert.equal(heartEvery(LOW_HEALTH.at), LOW_HEALTH.slow);
  assert.equal(heartEvery(0), LOW_HEALTH.fast);
  for (let low = 0; low <= 0.3; low += 0.01) assert.ok(heartEvery(low) >= 0.3, 'over the 0.3 s limit');
  assert.ok(heartEvery(0.1) < heartEvery(0.25));
});

function game(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(5);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.weapons.length = 0;
    g.player.devGod = true;
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

test('a hero near death beats at once, quicker the lower; back over the line the beat waits for the next fall', () =>
  game((g, p) => {
    p.hp = p.maxHp * 0.1;
    p.update(1 / 60);
    assert.ok(p.heartT > 0, 'the first beat at once');
    assert.ok(p.heartEvery > LOW_HEALTH.fast && p.heartEvery < LOW_HEALTH.slow, `between (${p.heartEvery})`);
    for (let i = 0; i < 120; i++) p.update(1 / 60);
    assert.ok(p.heartEvery >= LOW_HEALTH.fast && p.heartEvery <= LOW_HEALTH.slow);
    p.hp = p.maxHp * 0.5;
    p.update(1 / 60);
    assert.equal(p.heartT, 0, 'ready to beat at once next time');
  }));

test('the screen\'s edges are drawn red near death, a blow over it, never past the cap', () =>
  game((g, p) => {
    const red = vignette(256, 144, '200,20,40', 0.9);
    const alphaOf = () => {
      const ctx = document.createElement('canvas').getContext('2d');
      let a = null;
      ctx.globalAlpha = 1;
      const draw = ctx.drawImage.bind(ctx);
      ctx.drawImage = (img, ...rest) => {
        if (img === red) a = ctx.globalAlpha;
        return draw(img, ...rest);
      };
      g.draw(ctx);
      return a;
    };
    g.hurtFlash = 0;
    assert.equal(alphaOf(), null, 'none at full health');
    p.hp = p.maxHp * 0.2;
    const low = alphaOf();
    assert.ok(low >= 0.25, `red at 20% (${low})`);
    g.hurtFlash = 1;
    const both = alphaOf();
    assert.ok(both > low && both <= LOW_HEALTH.cap + 1e-9, `a blow over it, capped (${both})`);
  }));
