// A ring past RING_SPRITE_R (fxsprites.js drawRing) is drawn as one path of row spans, the very
// pixels ringSprite would give, and makes no canvas: a ring growing across the screen (a Holy
// Relic's nova, a dawn, a boss's arrival, a telegraph filling in) never keeps a big sprite a frame.
// Up to RING_SPRITE_R it is ringSprite's picture, blitted where blitCentered would put it.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { ringSprite, drawRing, RING_SPRITE_R } from '../public/js/game/fxsprites.js';
import { Ring, Telegraph } from '../public/js/game/effects.js';

// Canvases that keep what is put on them (the headless ones keep nothing), each one made written down.
const made = [];
document.createElement = () => {
  const c = { width: 1, height: 1, px: null, stride: 0 };
  const g = new Proxy({
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData(img) {
      c.px = new Uint32Array(img.data.buffer).slice();
      c.stride = img.width;
    },
  }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  c.getContext = () => g;
  made.push(c);
  return c;
};

// A 2D context that writes down its rects, fills and pictures.
function recorder() {
  const rects = [], fills = [], images = [];
  const ctx = {
    globalAlpha: 1,
    fillStyle: null,
    beginPath() { rects.length = 0; },
    rect: (x, y, w, h) => rects.push([x, y, w, h]),
    fill() { fills.push({ color: this.fillStyle, rects: rects.slice() }); },
    drawImage: (...a) => images.push(a),
  };
  return { ctx, fills, images };
}

// The screen px a fill covers, as "x,y" keys.
function covered(rects) {
  const out = new Set();
  for (const [x, y, w, h] of rects) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.add(`${x + i},${y + j}`);
  return out;
}

test('past RING_SPRITE_R a ring is drawn as row spans, exactly the px of its sprite, at any scale', () => {
  for (const r of [RING_SPRITE_R + 1, 50, 120, 260]) {
    for (const thick of [1, 2, 3, r, 99]) {
      const img = ringSprite(r, '#a1b2c3', thick), s = r * 2 + 3;
      const want = new Set();
      for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) if (img.px[y * img.stride + x]) want.add(`${x},${y}`);
      const { ctx, fills, images } = recorder();
      drawRing(ctx, s / 2, s / 2, 1, r, '#a1b2c3', thick);
      assert.equal(images.length, 0, 'no picture');
      assert.equal(fills.length, 1, 'one fill');
      assert.equal(fills[0].color, '#a1b2c3');
      assert.ok(fills[0].rects.length <= 2 * s, 'a span or two a row');
      assert.deepEqual(covered(fills[0].rects), want, `r ${r}, thick ${thick}`);
      // Three screen px to an art px: each span three times as big, on the same px.
      const big = recorder();
      drawRing(big.ctx, (s * 3) / 2, (s * 3) / 2, 3, r, '#a1b2c3', thick);
      assert.deepEqual(big.fills[0].rects, fills[0].rects.map((q) => q.map((v) => v * 3)));
    }
  }
});

test('up to RING_SPRITE_R a ring is its sprite, blitted where blitCentered puts it', () => {
  const { ctx, fills, images } = recorder();
  drawRing(ctx, 100.4, 50.6, 3, 20.2, '#e43b44', 2);
  const img = ringSprite(20, '#e43b44', 2), w = img.width * 3;
  assert.equal(fills.length, 0);
  assert.deepEqual(images, [[img, Math.round(100.4 - w / 2), Math.round(50.6 - w / 2), Math.round(w), Math.round(w)]]);
});

test('a ring growing across the screen makes no canvas past RING_SPRITE_R, and none at all the second time', () => {
  const cam = { x: 0, y: 0, S: 3 };
  const widest = (from) => Math.max(0, ...made.slice(from).map((c) => c.width));
  const nova = () => {
    // A Holy Relic's nova (Game: 6 to 260 px in 0.8 s), in a colour of its own so nothing is cached yet.
    const ring = new Ring({}, 0, 0, 6, 260, 0.8, '#123456', false, 3);
    const { ctx } = recorder();
    do ring.drawGlow(ctx, cam);
    while (ring.update(1 / 60));
  };
  let from = made.length;
  nova();
  assert.ok(widest(from) <= RING_SPRITE_R * 2 + 3, `the widest canvas made: ${widest(from)} px`);
  from = made.length;
  nova();
  assert.equal(made.length, from, 'every small radius already kept');
  // A boss's circle telegraph filling in to 120 px: its steady ground is one sprite, the part
  // growing over it never a big one.
  from = made.length;
  const tele = new Telegraph({}, { shape: 'circle', x: 0, y: 0, r: 120, dur: 1, color: '#654321', fill: '#765432' });
  const { ctx } = recorder();
  do tele.drawGround(ctx, cam);
  while (tele.update(1 / 60));
  assert.deepEqual(made.slice(from).filter((c) => c.width > RING_SPRITE_R * 2 + 3).map((c) => c.width), [243]);
});
