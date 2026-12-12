// The display scale (engine/view.js pickScale): about 270-330 art pixels on the short side, and on
// a touch screen where that would leave an art pixel about one CSS pixel wide (text 7 CSS pixels
// tall), one step more while the short side keeps 240 art pixels. Desktops and tablets keep theirs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pickScale, worldZoom } from '../public/js/engine/view.js';

// A screen in CSS pixels at its device pixel ratio, as resize() measures it (none of these is cut
// down by the canvas limits).
const scale = (cssW, cssH, dpr, coarse) => pickScale(Math.round(cssW * dpr), Math.round(cssH * dpr), dpr, coarse);

test('phones that came out at one CSS pixel per art pixel get a step more', () => {
  assert.equal(pickScale(720, 1280, 2, true), 3, '360 x 640 at 2');
  assert.equal(scale(360, 800, 2, true), 3, '360 x 800 at 2');
  assert.equal(pickScale(2532, 1020, 3, true), 4, '844 x 340 at 3: a phone on its side under the bars');
  assert.equal(scale(640, 360, 2, true), 3, '640 x 360 at 2, on its side');
  for (const [w, h, dpr] of [[360, 640, 2], [360, 800, 2], [844, 340, 3], [640, 360, 2], [915, 380, 2.625]]) {
    const S = scale(w, h, dpr, true), short = Math.min(w, h) * dpr;
    assert.ok(S / dpr >= 1.25, `${w} x ${h} at ${dpr}: ${S / dpr} CSS pixels per art pixel`);
    assert.ok(short / S >= 240, `${w} x ${h} at ${dpr}: ${short / S} art pixels on the short side`);
  }
});

test('the same screens with a mouse, and phones already large enough, keep their scale', () => {
  assert.equal(pickScale(720, 1280, 2, false), 2, 'a narrow window on a desktop at 2');
  assert.equal(pickScale(1170, 2532, 3, true), 4, '390 x 844 at 3');
  assert.equal(pickScale(1920, 1080, 1, false), 4, 'a 1080p desktop');
  assert.equal(pickScale(1280, 720, 1, false), 2, 'a 720p desktop');
  assert.equal(scale(375, 667, 2, true), 3, '375 x 667 at 2: 1.5 CSS pixels already');
  assert.equal(scale(412, 915, 2.625, true), 4, '412 x 915 at 2.625');
  assert.equal(scale(1024, 1366, 1, true), 3, 'a tablet, its canvas at one pixel per CSS pixel');
});

test('a step more never leaves the short side under 240 art pixels', () => {
  assert.equal(pickScale(1600, 620, 2, true), 2, '800 x 310 at 2: 3 would leave 206');
  assert.equal(scale(320, 568, 2, true), 2, '320 x 568 at 2: 3 would leave 213');
  for (let short = 200; short <= 2400; short += 7) {
    for (const dpr of [1, 1.5, 2, 2.625, 3]) {
      const S = pickScale(short * 2, short, dpr, true), plain = pickScale(short * 2, short, dpr, false);
      assert.ok(S === plain || (S === plain + 1 && short / S >= 240), `${short} at ${dpr}`);
    }
  }
});

test('a touch step grows the menus and HUD, never the world: a phone sees the same field', () => {
  for (const [pxW, pxH, dpr] of [[720, 1280, 2], [2532, 1020, 3], [1280, 720, 2], [720, 1600, 2], [1920, 1080, 1]]) {
    const plain = pickScale(pxW, pxH, dpr, false), touch = pickScale(pxW, pxH, dpr, true);
    const field = S => pxW / (S * worldZoom(pxW, pxH, S));
    assert.equal(field(touch), field(plain), `${pxW} x ${pxH}: world pixels across`);
    assert.ok(Number.isInteger(touch * worldZoom(pxW, pxH, touch)), `${pxW} x ${pxH}: whole canvas pixels per art pixel`);
  }
  assert.equal(2532 / (4 * worldZoom(2532, 1020, 4)), 1266, '844 x 340 at 3 keeps 1266 world pixels across');
});
