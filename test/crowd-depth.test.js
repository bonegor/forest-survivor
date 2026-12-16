import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { mulberry32 } from '../public/js/engine/util.js';
import { sortRanks, frontRanks } from '../public/js/game/crowd-depth.js';
import { crowdRim, drawCrowdRim } from '../public/js/game/hero-stage.js';
import { Numbers } from '../public/js/game/numbers.js';
import { Game } from '../public/js/game/game.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { SPR } from '../public/js/engine/sprites.js';
import { HEROES } from '../public/js/data/heroes.js';
import { GLBatch, useBatch, MASK_SKIP, MASK_SHOW } from '../public/js/engine/glbatch.js';
import { fakeGL } from './helpers/fake-gl.js';
import { view } from '../public/js/engine/view.js';

const cam = { x: -40.5, y: -64.6, W: 460, H: 290 };

test('band sorting exactly preserves subpixel depth and ties, including offscreen shrines', () => {
  const rand = mulberry32(998);
  for (const n of [10, 400, 2400, 0, 70, 1900]) {
    const list = Array.from({ length: n }, (_, id) => ({ id, y: id % 4 === 1 ? 17 : id % 4 === 2 ? rand() / 4 : rand() * 1100 - 480 }));
    const expected = list.slice().sort((a, b) => a.y - b.y);
    sortRanks(list, cam);
    assert.deepEqual(list, expected);
  }
});

const foe = (props) => ({ def: {}, spr: { w: 18 }, x: 10, y: 25, h: 18, state: 'move', alpha: 1, drawScale: 1, spawnT: 0, ...props });
test('only a buried walker folds into a crowd, at the same place across pans and zooms', () => {
  const protectedFoes = [
    { state: 'wind' }, { state: 'dash' }, { elite: true }, { lord: true }, { boss: true },
    { minion: true }, { prop: true }, { shake: 1 }, { ate: 2 }, { def: { ai: 'flee' } },
    { speech: 'Hey' }, { brandT: 1 }, { curseT: 1 }, { confuseT: 1 }, { spawnT: 0.1 },
  ].map(foe);
  const a = foe({ _rect: [1, 2, 3, 4] }), b = foe({ x: 21 }), front = foe();
  const expected = [b, ...protectedFoes, front];
  for (const dx of [0, 1, 5.3, -23.8]) {
    const list = [a, ...expected];
    frontRanks(list, { ...cam, x: cam.x + dx, y: cam.y - dx, S: 2 + dx / 20 });
    assert.deepEqual(list, expected);
    assert.equal(a._rect, null);
  }
  for (const o of [foe({ alpha: 0.4 }), foe({ spawnT: 0.05 }), foe({ x: 22 })]) {
    const list = [a, o];
    frontRanks(list, cam);
    assert.deepEqual(list, [a, o], 'a spirit, arrival or partial overlap cannot screen a body');
  }
});

test('the outer margin only skips ordinary walkers whose entire picture is off screen', () => {
  for (const S of [0.75, 1, 1.5, 2, 3]) {
    const camera = { ...cam, S };
    const seen = (x, y, state = {}) => {
      const o = foe({ x, y, reach: 30, spr: { w: 17, below: 0 }, _rect: [1, 2, 3, 4], ...state });
      const list = [o];
      frontRanks(list, camera);
      if (!list.length) assert.equal(o._rect, null, 'no stale rectangle for an invisible walker');
      return list.length > 0;
    };
    for (const [x, y] of [[cam.x - 55, 0], [cam.x + cam.W + 55, 0], [0, cam.y - 55], [0, cam.y + cam.H + 55]]) {
      assert.equal(seen(x, y), false);
      for (const special of [{ shake: 1 }, { state: 'wind' }, { state: 'charge' }, { elite: true }, { brandT: 1 },
        { spawnT: 1 }, { ate: 1 }, { speech: 'Look' }, { def: { ai: 'flee' } }, { reach: 58 }]) {
        assert.ok(seen(x, y, special), 'keep warnings, arrivals, champions, large bodies and draw-time dice');
      }
    }
    assert.ok(seen(0, cam.y + cam.H + 32, { def: { fly: true } }), 'a flying head and night rim inside the bottom edge');
    assert.ok(seen(cam.x - 33, 0), 'the rim still reaches in from the left');
    assert.ok(seen(cam.x + cam.W + 36, 0, { spr: { w: 82, below: 0 } }), 'a wide shadow');
  }
});

test('the readable edge leaves each hero intact, follows the flip and skips sinking or vanished heroes', () => {
  for (const hero of Object.values(HEROES)) {
    const frame = SPR[hero.sprite].frames[0], src = frame.buf, original = src.d.slice();
    const rim = crowdRim(src);
    assert.equal(rim.w, src.w + 4);
    assert.equal(rim.h, src.h + 4);
    assert.ok(rim.d.some(Boolean));
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      if (original[y * src.w + x] >>> 24) assert.equal(rim.d[(y + 2) * rim.w + x + 2], 0);
    }
    const calls = [], ctx = { drawImage(...args) { calls.push(args); } };
    const p = { _rect: [10, 20, src.w * 2, src.h * 2, frame, true, null, 0.75, 0] };
    drawCrowdRim(ctx, p, 1);
    assert.equal(calls[0][0], frame.variant('crowd-rim', crowdRim, true));
    assert.deepEqual(calls[0].slice(1), [6, 16, rim.w * 2, rim.h * 2]);
    assert.deepEqual(src.d, original);
    assert.equal(ctx.globalAlpha, 1);
    p._rect[8] = 3;
    drawCrowdRim(ctx, p, 1);
    p._rect[8] = 0;
    p.ult = { type: 'shadowdance' };
    drawCrowdRim(ctx, p, 1);
    assert.equal(calls.length, 1);
  }
});

test('a barrage protects crits, heals, words and held totals without changing the rolls or pool', () => {
  const numbers = new Numbers();
  for (let i = 0; i < 15; i++) numbers.add(40, 50, 5);
  numbers.add(40, 50, 42, 'crit');
  numbers.add(90, 50, 3, 'heal');
  numbers.text(155, 44, 'COMBUST', 'fire', true);
  numbers.add(202, 97, 88, 'normal', { id: 2, boss: true, x: 202, y: 110, h: 10 });
  const emitted = [];
  numbers.drawOne = (ctx, cam, n) => emitted.push(n.str);
  numbers.draw({}, { S: 2 });
  assert.deepEqual(emitted, ['42', '+3', '88', 'COMBUST']);
  assert.equal(numbers.list.length, 19);
  numbers.update(2);
  assert.equal(numbers.list.length, 0);
  for (let i = 0; i < 19; i++) numbers.add(100 * i, 50, 5);
  assert.ok(numbers.list.every(n => !n.folded), 'reused labels start visible');
});

test('the crowded GPU path keeps the shadow out of the attack mask and preserves the whole encounter', () => {
  const old = Math.random;
  Math.random = mulberry32(36);
  const batch = new GLBatch({ width: 1, height: 1, addEventListener() {} }, fakeGL().gl);
  const roles = [], base = batch.quad.bind(batch);
  let passes = 0;
  const begin = batch.begin.bind(batch);
  batch.begin = (...args) => { passes++; return begin(...args); };
  batch.quad = (...args) => { if (passes === 1) roles.push(batch.mask); base(...args); };
  useBatch(batch);
  try {
    view.pxW = 1280;
    view.pxH = 720;
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: {}, crypts: false });
    g.syncCam();
    const p = g.player;
    g.cam.x = p.x - g.cam.W / 2;
    g.cam.y = p.y - g.cam.H / 2;
    for (let i = 0; i < 420; i++) g.spawnEnemy('skeleton', p.x + 12, p.y + 2, { instant: true });
    const sequence = g.enemies.slice();
    g.draw(document.createElement('canvas').getContext('2d'));
    assert.equal(passes, 5);
    assert.equal(roles[0], MASK_SKIP);
    assert.ok(roles.includes(MASK_SHOW));
    assert.deepEqual([...batch.unsupported], []);
    assert.deepEqual(g.enemies, sequence);
    assert.equal(g.drawList.filter(e => e.type === 'skeleton').length, 1);
    g.hostileCount = 420;
    g.banners.length = 0;
    g.banner('First', 'Read me');
    const y = g.hud.layoutBanners(480, 270)[0].y;
    assert.equal(g.bannerRoom, false);
    g.cam.x += g.cam.W * 2;
    assert.equal(g.bannerRoom, true, 'enemies off camera leave the opening hints their space');
    g.cam.x -= g.cam.W * 2;
    g.hostileCount = 0;
    assert.equal(g.bannerRoom, true);
    assert.equal(g.hud.layoutBanners(480, 270)[0].y, y);
    g.banner('Warning');
    assert.equal(g.banners.length, 2);
  } finally {
    useBatch(null);
    Math.random = old;
  }
});
