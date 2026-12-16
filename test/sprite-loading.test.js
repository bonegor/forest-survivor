import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSprites, SPR } from '../public/js/engine/sprites.js';

test('unused sprites stay packed until first use and review tools can replace them', () => {
  buildSprites();
  const pending = name => !!Object.getOwnPropertyDescriptor(SPR, name)?.get;
  assert.ok(pending('seraph') && pending('knight'));
  const knight = SPR.knight;
  assert.ok(knight.frames.length > 1);
  assert.equal(SPR.knight, knight);
  assert.ok(!pending('knight') && pending('seraph'));
  SPR.seraph = knight;
  assert.equal(SPR.seraph, knight);
  assert.equal(SPR.i_arsenal.name, 'i_arsenal', 'authored art takes precedence over its old stand-in');
});

test('cached pixels need no live drawing context, with the same pixels if a browser refuses transfer', async t => {
  function replace(name, value) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
  }
  class Pixels {
    constructor(data, width, height) { Object.assign(this, { data, width, height }); }
  }
  class Surface {
    getContext() {
      return {
        createImageData: (w, h) => new Pixels(new Uint8ClampedArray(w * h * 4), w, h),
        putImageData: img => { this.pixels = img.data.slice(); },
      };
    }
  }
  let attempts = 0;
  replace('ImageData', Pixels);
  replace('OffscreenCanvas', class extends Surface {
    transferToImageBitmap() {
      if (++attempts > 1) throw new Error('transfer unavailable');
      return { pixels: this.pixels };
    }
  });
  replace('document', { createElement: () => new Surface() });
  const { pixelImage } = await import('../public/js/engine/util.js?pixel-test');
  const bytes = new Uint8ClampedArray([10, 78, 20, 198, 70, 30, 0, 0]);
  const frozen = pixelImage(2, 1, bytes);
  assert.equal(frozen.getContext, undefined);
  for (let i = 0; i < 2; i++) {
    const c = pixelImage(2, 1, bytes);
    assert.equal(c.width, 2);
    assert.equal(c.height, 1);
    assert.deepEqual(c.pixels, frozen.pixels);
  }
  assert.equal(attempts, 2, 'a failed transfer falls back for future tiles too');
  bytes.fill(0);
  assert.equal(frozen.pixels[3], 198);
});
