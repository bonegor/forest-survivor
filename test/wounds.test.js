// The hero's wounds are told without a number (the owner's, 28 October 2026): the red flash, the
// shake, the sound and his bar, each as hard as the share of his health a blow took (player.js
// WOUND). A crowd's nibbles shake and flash as every blow always did; a heavy blow more. The bar
// under him shows what the last blows took in an amber span that lies on a moment and drains away
// (hud.js HP_TRAIL), the health orb rings white for a heavy blow, and near death (LOW_HEALTH) its
// number goes light red and its rim beats red with his heart (the review of 22 November 2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { WOUND, LOW_HEALTH } from '../public/js/game/player.js';
import { HP_TRAIL } from '../public/js/game/hud.js';
import { ringSprite } from '../public/js/game/fxsprites.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

view.pxW = 1920;
view.pxH = 1080;
const ORB_R = 21;

// A seeded Knight standing still, unarmed, no spawner, armor off so a blow's share is plain.
function game(fn, settings = {}) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(5);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false, ...settings }, crypts: false });
    g.spawner.update = () => {};
    g.player.weapons.length = 0;
    g.player.armor = 0;
    g.player.dodge = 0;
    g.syncCam();
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// A blow of about `share` of his health; returns what it took.
function blow(g, p, share) {
  p.invuln = 0;
  g.trauma = 0;
  return p.hurt((share * p.maxHp) / (g.diff.dmg * g.diff.hurt * (g.map?.foe?.dmg ?? 1) * p.hurtMul));
}

function recorder() {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (t, k) => (...a) => calls.push([k, ...a]),
    set: (t, k, v) => (calls.push(['=' + String(k), v]), true),
  });
  return { ctx, calls };
}

test('a nibble shakes and flashes as every blow did; a heavy blow far more, and its flash outlasts the next nibble', () =>
  game((g, p) => {
    const small = blow(g, p, 0.02);
    assert.ok(small / p.maxHp <= WOUND.from, `a nibble (${small})`);
    assert.equal(g.trauma, 0.35);
    assert.equal(g.hurtFlash, 0.35);
    g.hurtFlash = 0;
    const big = blow(g, p, 0.3);
    assert.ok(big / p.maxHp >= WOUND.full, `a heavy blow (${big} of ${p.maxHp})`);
    assert.ok(Math.abs(g.trauma - (0.35 + WOUND.shake)) < 1e-9, `shaken ${g.trauma}`);
    assert.ok(g.trauma <= 0.65 + 1e-9, 'capped so a crowd of heavy blows cannot pin it at full');
    assert.ok(Math.abs(g.hurtFlash - (0.35 + WOUND.flash)) < 1e-9, `flashed ${g.hurtFlash}`);
    blow(g, p, 0.02);
    assert.ok(g.hurtFlash > 0.9, 'a nibble after it does not cut the heavy flash short');
    // Between the two, as the share.
    g.hurtFlash = 0;
    blow(g, p, 0.15);
    assert.ok(g.hurtFlash > 0.35 && g.hurtFlash < 1 && g.trauma > 0.35 && g.trauma < 0.65, 'a middling blow, a middling tell');
  }));

test('FLASHES: SOFT keeps every flash a nibble\'s; SHAKE: OFF shakes nothing', () => {
  game((g, p) => {
    blow(g, p, 0.3);
    assert.equal(g.hurtFlash, 0.35);
  }, { softFlash: true });
  game((g, p) => {
    blow(g, p, 0.3);
    assert.equal(g.trauma, 0);
  }, { shake: false });
});

test('the bar under him shows what a blow took, held a moment then drained; a heal or more health shows none', () =>
  game((g, p) => {
    const W = 480, H = 270, bar = (calls) => {
      const amber = calls.findIndex((c, i) => c[0] === 'fillRect' && calls[i - 1]?.[1] === HP_TRAIL.color && c[4] === 2);
      const red = calls.findLastIndex((c, i) => c[0] === 'fillRect' && ['#e43b44', '#ff0044'].includes(calls[i - 1]?.[1]) && c[4] === 2);
      return { amber: amber >= 0 ? calls[amber][3] : 0, red: red >= 0 ? calls[red][3] : 0 };
    };
    const draw = (dt = 1 / 60) => {
      const { ctx, calls } = recorder();
      g.hud.trackHp(p, dt);
      g.hud.drawNames(ctx, W, H);
      return bar(calls);
    };
    assert.equal(draw().amber, 0, 'none before a blow');
    blow(g, p, 0.3);
    const after = draw();
    assert.ok(after.amber > after.red, `the loss lies on behind his health (${after.amber} > ${after.red})`);
    for (let i = 0; i < Math.ceil(HP_TRAIL.hold * 60) - 2; i++) draw();
    assert.equal(draw().amber, after.amber, 'held');
    for (let i = 0; i < 120; i++) draw();
    assert.equal(draw().amber, 0, 'then drained');
    blow(g, p, 0.2);
    draw();
    p.heal(p.maxHp);
    assert.equal(draw().amber, 0, 'a heal takes it up at once');
    p.maxHp += 50;
    assert.equal(draw().amber, 0, 'more health to have is no loss');
  }));

test('the health orb rings white for a heavy blow, and near death its rim beats red with his heart', () =>
  game((g, p) => {
    const W = 480, H = 270;
    const orb = (t = 0.1) => {
      const { ctx, calls } = recorder();
      g.hud.drawOrbs(ctx, W, H, p, t);
      return calls;
    };
    const ringAt = (calls, img) => calls.findIndex((c) => c[0] === 'drawImage' && c[1] === img);
    const red = ringSprite(ORB_R + 3, '#ff0044'), white = ringSprite(ORB_R + 2, '#ffffff');
    assert.ok(ringAt(orb(), red) < 0, 'no red rim at full health');
    g.hurtFlash = 0.35;
    const nib = orb(), ni = ringAt(nib, white);
    assert.ok(ni < 0 || nib[ni - 1][1] <= 0.15, 'a nibble all but unseen on it');
    g.hurtFlash = 1;
    assert.ok(ringAt(orb(), white) >= 0, 'a heavy blow rings it');
    g.hurtFlash = 0;
    assert.ok(ringAt(orb(), white) < 0, 'nothing once the flash is out');
    p.hp = p.maxHp * 0.2;
    p.heartEvery = 0.8;
    const alphaOf = (calls) => calls[ringAt(calls, red) - 1]?.[1];
    p.heartT = p.heartEvery; // a beat just now
    const beat = orb();
    assert.ok(ringAt(beat, red) >= 0, 'a red rim near death');
    p.heartT = 0.1;
    assert.ok(alphaOf(orb()) < alphaOf(beat), 'brightest on the beat');
    p.hp = p.maxHp * (LOW_HEALTH.at + 0.01);
    assert.ok(ringAt(orb(), red) < 0, 'none over the line');
  }));

test('FLASHES: SOFT holds the orb\'s red rim steady', () =>
  game((g, p) => {
    const red = ringSprite(ORB_R + 3, '#ff0044');
    p.hp = p.maxHp * 0.2;
    const alpha = (heartT) => {
      p.heartT = heartT;
      const { ctx, calls } = recorder();
      g.hud.drawOrbs(ctx, 480, 270, p, 0.1);
      return calls[calls.findIndex((c) => c[0] === 'drawImage' && c[1] === red) - 1][1];
    };
    assert.equal(alpha(p.heartEvery), alpha(0.1));
  }, { softFlash: true }));
