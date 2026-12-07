// The painter's kit art/procgen.js shares with the Survival maps' flora (flora-*.js), and
// art/baked.js's decoder of frames packed as palette indices, which the baked sprites and the hero
// sheets read. Pure data: no canvas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBuf } from '../public/js/engine/pixels.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { tone, toneIndex, paintBlobs, trunk } from '../public/js/art/procgen.js';
import { indexedBuffer, bakedBuffers } from '../public/js/art/baked.js';

const W = 20;
const at = (buf, x, y) => buf.d[y * buf.w + x];

test('a lightness picks its tone, clamped to the ramp', () => {
  assert.equal(toneIndex(-0.3, 4), 0);
  assert.equal(toneIndex(0.5, 4), 2);
  assert.equal(toneIndex(1.7, 4), 3);
  assert.equal(tone([1, 2, 3, 4], 0.99), 4);
  assert.equal(tone([1, 2, 3, 4], 0), 1);
});

test('a front layer of blobs counts on from the layer behind it and draws its seam over it', () => {
  const buf = makeBuf(W, W), rng = mulberry32(1);
  const blob = (x, y) => ({ x, y, rx: 5, ry: 5, lobes: 5, phase: 0 });
  const back = paintBlobs(buf, [blob(8, 10)], [10, 11, 12], rng);
  const owner = paintBlobs(buf, [blob(12, 10)], [20, 21, 22], rng, { owner: back, base: 1 });
  assert.equal(owner, back, 'the one owner array, carried on');
  assert.equal(owner[10 * W + 4], 0, 'the back blob keeps what the front one leaves');
  assert.equal(owner[10 * W + 12], 1, 'the front blob is numbered after the back layer');
  assert.equal(at(buf, 7, 10), 20, "the front blob's edge over the back one is its darkest tone");
  assert.ok([10, 11, 12].includes(at(buf, 4, 10)), 'the back blob in its own tones');
});

test('a blob with a flat top is cut off level there, its top face in its own tones', () => {
  const buf = makeBuf(16, 16);
  const rock = { x: 8, y: 9, rx: 6, ry: 6, lobes: 3, phase: 0, flat: 6, tones: [1, 2, 3], top: [7, 8, 9] };
  paintBlobs(buf, [rock], [0], mulberry32(1), { dither: 0 });
  for (let y = 0; y < 6; y++) for (let x = 0; x < 16; x++) assert.equal(at(buf, x, y), 0, `nothing above the cut (${x}, ${y})`);
  assert.ok([7, 8, 9].includes(at(buf, 8, 6)), 'the face row in the top tones');
  assert.ok([1, 2, 3].includes(at(buf, 8, 8)), "below it the blob's own tones");
});

test('a trunk is lit on its left and shaded on its right, its roots flaring', () => {
  const buf = makeBuf(12, 10);
  trunk(buf, 5, 0, 9, 4, [1, 2, 3], mulberry32(3));
  assert.ok(at(buf, 1, 9) && !at(buf, 1, 6), 'the foot wider than the bole');
  for (let y = 0; y <= 6; y++) {
    assert.ok([2, 3].includes(at(buf, 3, y)), `left edge lit, row ${y}`);
    assert.equal(at(buf, 6, y), 1, `right edge in shade, row ${y}`);
  }
});

const packed = (bytes) => btoa(String.fromCharCode(...bytes));

test('a full frame decodes one palette index a byte, or two little-endian past 256 colours', () => {
  const palette = Array.from({ length: 300 }, (_, i) => 1000 + i);
  const [one] = bakedBuffers({ w: 2, h: 2, palette, frames: [packed([0, 1, 2, 1])] });
  assert.deepEqual([one.w, one.h, ...one.d], [2, 2, 1000, 1001, 1002, 1001]);
  const [two] = bakedBuffers({ w: 2, h: 2, palette, indexBytes: 2, frames: [packed([0, 0, 1, 1, 43, 1, 1, 0])] });
  assert.deepEqual([...two.d], [1000, 1257, 1299, 1001]);
});

test('a trimmed frame is put back at its place in its box', () => {
  const data = { palette: [0, 5, 6] };
  const frame = [1, 1, 1, 2, packed([1, 2])]; // 1 x 2 at (1, 1)
  assert.deepEqual([...indexedBuffer(data, frame, { x: 0, y: 0, w: 3, h: 3 }).d], [0, 0, 0, 0, 5, 0, 0, 6, 0]);
  assert.deepEqual([...indexedBuffer(data, frame, { x: 1, y: 1, w: 2, h: 2 }).d], [5, 0, 6, 0]);
  const own = indexedBuffer(data, frame);
  assert.deepEqual([own.w, own.h, ...own.d], [1, 2, 5, 6]);
});
