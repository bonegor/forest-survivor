// The same mask keeps projectiles and glows behind the visible horde. A tree in
// front of a monster cuts the monster out of the mask. The hero stands over all
// of it. Both renderers use maskRole to decide which shapes count.

import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { maskHorde, maskBosses, maskRole } from '../public/js/game/horde-over.js';
import { MASK_SHOW, MASK_CUT, MASK_SKIP } from '../public/js/engine/glbatch.js';
import { SPR } from '../public/js/engine/sprites.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

// An unkillable Knight standing still, unarmed, with no spawner, in the middle of the night.
function game(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(7);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    g.player.weapons.length = 0;
    g.setTime(420);
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// A skeleton standing still to the hero's right, on the screen.
function skeleton(g, p) {
  const foe = g.spawnEnemy('skeleton', p.x + 30, p.y, { instant: true, aware: true });
  foe.ai = () => [0, 0, 0];
  return foe;
}

// A 2D context that writes down every call and every setting, in order.
function recorder() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (t, k) => (...a) => calls.push([k, ...a]),
    set: (t, k, v) => (calls.push(['=' + String(k), v]), true),
  });
  return { ctx, calls };
}

// One frame with a weapon's effect about: every picture drawn ({ img, a }), and 'shot' and 'glow'
// where the effect draws its body and its glow.
function frame(g) {
  const ctx = document.createElement('canvas').getContext('2d'), drawn = [];
  ctx.drawImage = (img, ...a) => drawn.push({ img, a });
  const fx = { update: () => true, draw: () => drawn.push('shot'), drawGlow: () => drawn.push('glow') };
  g.effects.push(fx);
  g.draw(ctx);
  g.effects.splice(g.effects.indexOf(fx), 1);
  return drawn;
}

// First the masked shots, then the figures kept above the additive glows. Both use a shared canvas.
const isPut = (d) => typeof d === 'object' && typeof d.img === 'object' && d.a.length === 2 && d.a[0] === 0 && d.a[1] === 0;

test('a weapon\'s shots and glows go under the monsters; with no monster about nothing is kept', () => {
  game((g, p) => {
    for (const e of g.enemies) if (!e.prop) e.dead = true;
    assert.ok(!frame(g).some(isPut), 'no monster: nothing kept or put back');
    skeleton(g, p);
    const drawn = frame(g), shot = drawn.indexOf('shot'), glow = drawn.indexOf('glow');
    const puts = drawn.map((d, i) => (isPut(d) ? i : -1)).filter((i) => i >= 0);
    assert.equal(puts.length, 2, 'one composite after each pass');
    assert.ok(shot >= 0 && shot < puts[0] && puts[0] < glow && glow < puts[1], 'the masked shots, then the figures restored over the glows');
    assert.equal(drawn[puts[0]].img, drawn[puts[1]].img, 'reuse the same canvas for both operations');
  });
});

test('ordinary shots composited under a crowd never have to read back the field', () => {
  game((g, p) => {
    skeleton(g, p);
    const field = document.createElement('canvas').getContext('2d');
    let shotLayer = null, glowLayer = null;
    g.effects.push({
      draw(ctx) { shotLayer = ctx; },
      drawGlow(ctx) { glowLayer = ctx; },
    });
    g.draw(field);
    assert.ok(shotLayer && shotLayer !== field);
    assert.equal(glowLayer, field);
  });
});

test('the mask: each monster as drawn, cut by what stands in front of it; the hero and what stands behind cut nothing', () => {
  game((g, p) => {
    const foe = skeleton(g, p);
    g.draw(document.createElement('canvas').getContext('2d'));
    const fr = SPR.shrine_fury.frames[0];
    const behind = { x: foe.x, y: foe.y - 5, _rect: [5, 6, 7, 8, fr] }, tree = { x: foe.x, y: foe.y + 5, _rect: [1, 2, 3, 4, fr] };
    const { ctx, calls } = recorder();
    assert.ok(maskHorde(g.cam, [behind, foe, p, tree], p, ctx), 'a monster shows');
    const r = foe._rect.slice(0, 4).map((v) => Math.round(v));
    assert.deepEqual(calls.filter((c) => c[0] === 'drawImage'), [['drawImage', foe._img, ...r], ['drawImage', fr.c, 1, 2, 3, 4]], 'the foe, then the tree in front of it; nothing of what stands behind it, nor of the hero');
    const ops = calls.filter((c) => c[0] === '=globalCompositeOperation').map((c) => c[1]);
    assert.ok(ops.lastIndexOf('destination-out') > ops.indexOf('source-over'), 'the tree cuts its shape out');
    const none = recorder();
    assert.equal(maskBosses(g.cam, [], false, none.ctx), false, 'no boss: still none');
    assert.equal(none.calls.length, 0, 'and nothing drawn');
  });
});

test('each figure\'s part in the mask: monsters and raised dead show, those still rising are left out, the rest cut', () => {
  assert.equal(maskRole({ minion: true, rise: 0 }), MASK_SHOW, 'a raised dead');
  assert.equal(maskRole({ minion: true, rise: 0.3 }), MASK_SKIP, 'one still rising');
  assert.equal(maskRole({ def: {}, spawnT: 0 }), MASK_SHOW, 'a monster');
  assert.equal(maskRole({ def: { rise: true }, spawnT: 0.2 }), MASK_SKIP, 'one climbing out of the ground');
  assert.equal(maskRole({ def: {}, spawnT: 0.2 }), MASK_SHOW, 'one fading in, not rising');
  assert.equal(maskRole({ def: {}, prop: true }), MASK_CUT, 'a box');
  for (const o of [{ shrine: true }, { crypt: true }, { n: 'tree' }]) assert.equal(maskRole(o), MASK_CUT, JSON.stringify(o));
  // The 2D way keeps to it: a rising monster or raised dead draws nothing, and nothing shows.
  const { ctx, calls } = recorder();
  const rising = { def: { rise: true }, spawnT: 0.2, spawnMax: 0.5, _rect: [1, 2, 3, 4], _img: {} };
  const raising = { minion: true, rise: 0.3, rect: () => { throw new Error('a rising minion drawn'); } };
  assert.equal(maskHorde({ pxW: 8, pxH: 8 }, [rising, raising], null, ctx), false);
  assert.equal(calls.filter((c) => c[0] === 'drawImage').length, 0);
  assert.equal(maskBosses({ pxW: 8, pxH: 8 }, [rising], false, ctx), false, 'a boss still rising is left out too');
});
