import test from 'node:test';
import assert from 'node:assert/strict';
import { cryptPortal } from '../public/js/art/crypt-portals.js';
import { keepColors } from '../public/js/engine/pixels.js';
import { beginTrail, recordTrail, drawReturnTrail } from '../public/js/game/return-trail.js';
import { ART } from '../public/js/art/defs.js';
import { Frame, spriteBuffers } from '../public/js/engine/sprites.js';

test('five distinct crypt silhouettes, lit stairs at the foot, dark when sealed', () => {
  const silhouettes = new Set();
  for (const id of ['forest', 'desert', 'frozen', 'meadow', 'hell']) {
    const portal = cryptPortal(id);
    assert.equal(portal, cryptPortal(id), 'reuse one set per map');
    const [open, sealed, ...beats] = portal.frames;
    const mask = f => Array.from(f.buf.d, p => p >>> 24 ? '1' : '0').join('');
    silhouettes.add(mask(open));
    assert.equal(sealed.em, null);
    assert.notDeepEqual(open.buf.d, sealed.buf.d);
    for (const fr of [open, ...beats]) {
      assert.equal(mask(fr), mask(open), id + ' stone silhouette must remain still');
      const lit = keepColors(fr.buf, fr.emissive);
      assert.ok(lit.d.slice(-5 * fr.w).some(x => !!x), id + ' has a lit sill');
    }
    assert.equal(new Set([open, ...beats].map(fr => fr.buf.d.join())).size, 4);
    assert.equal(portal.apron.h, 16);
  }
  assert.equal(silhouettes.size, 5);
});

test('the opening creatures retain their frame dimensions and two strides', () => {
  for (const [id, w, h] of [['rat', 17, 8], ['lemming', 17, 8], ['cinderrat', 17, 8], ['scarab', 16, 9], ['rabbit', 16, 11]]) {
    const { frames, emissive } = spriteBuffers(ART[id]);
    assert.deepEqual(frames.map(f => [f.w, f.h]), [[w, h], [w, h]], id);
    assert.notDeepEqual(frames[0].d, frames[1].d);
    for (const f of frames) assert.ok(keepColors(f, emissive), id + ' eyes or embers visible at night');
    // Hitboxes use the drawn bounds. The debris burst gets a random roll
    // per non-ink pixel. A cosmetic redraw must not change either.
    const poses = frames.map(buf => new Frame(buf, emissive));
    const bounds = id === 'rabbit' ? [[1, 0, 16, 11], [0, 0, 16, 10]] : [[0, 0, w, h], [0, 0, w, h]];
    assert.deepEqual(poses.map(f => f.box), bounds, id);
    assert.deepEqual(poses.map(f => f.pixels.length / 3), id === 'rabbit' ? [68, 58] : id === 'scarab' ? [62, 62] : [46, 49], id);
  }
});

test('pooled disc history is bounded, follows the camera and clears on reuse', () => {
  const p = { x: 0, y: 30, z: 6, rot: 1.2, scale: 1, out: 0.65, g: { settings: {} } };
  beginTrail(p);
  for (let i = 0; i < 40; i++) {
    p.x = i * 4;
    p.t = i / 60;
    recordTrail(p);
  }
  assert.equal(p.pathCount, 8);
  const buffer = p.pathXY;
  function paint(x) {
    const draws = [];
    const ctx = { fillRect: (...args) => draws.push(args) };
    drawReturnTrail(p, ctx, { S: 2, x, y: 0 }, (p.x - x) * 2, 48);
    assert.equal(ctx.globalAlpha, 1);
    return draws;
  }
  const a = paint(0);
  assert.deepEqual(paint(20), a.map(([x, ...rest]) => [x - 40, ...rest]));
  p.g.settings.softFlash = true;
  assert.ok(paint(0).length < a.length, 'no turn sparkle');
  beginTrail(p);
  assert.equal(p.pathCount, 0);
  assert.equal(p.pathXY, buffer);
  assert.ok(paint(0).length < a.length - 2, 'no path left from the previous throw');
});
