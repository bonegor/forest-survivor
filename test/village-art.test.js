// Check the art and its neighbours together. Placement and light anchors
// are world pixels, while the outlined frames each have a pixel of padding.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Village } from '../public/js/game/village.js';
import { resolveFrames } from '../public/js/art/defs.js';
import { VILLAGE_ART } from '../public/js/art/village.js';
import { byCreek, paintCreek } from '../public/js/game/village-creek.js';

test('the creek stays opaque across the whole north wood and clear of all tree roots', () => {
  const w = 736, mx = 160, my = 240, pixels = new Uint32Array(w * 752);
  paintCreek(pixels, w, mx, my);
  for (let x = 0; x < w; x++) {
    let depth = 0;
    for (let y = my - 100; y < my; y++) {
      const c = pixels[y * w + x];
      if (!c) continue;
      assert.equal(c >>> 24, 255);
      depth++;
    }
    assert.ok(depth > 15);
  }
  for (const p of new Village().props) {
    if (p.y < my) assert.equal(byCreek(p.x - mx, p.y - my), false);
  }
});

test('both casts of the dice land entirely on Kessa’s felt, clear of the coins and cup', () => {
  const village = new Village(), stand = village.props.find(p => p.spr.name === 'v_table');
  const [table] = resolveFrames(VILLAGE_ART.v_table);
  const cam = { x: stand.x - table[0].length / 2, y: stand.y - table.length, S: 1 };
  // Let one throw finish in each direction and check the whole face and shadow.
  for (const t of [2, 6]) {
    let dice = 0;
    village.drawDice({ fillRect(x, y, w, h) {
      if (w !== 5) return;
      dice++;
      for (let i = y; i < y + h; i++) {
        const row = table[i].slice(x, x + w);
        assert.equal(row.length, w);
        assert.match(row, /^[123]+$/, 'only the three green shades of the felt');
      }
    } }, cam, t);
    assert.equal(dice, 2);
  }
});

test('the east gate frames a clear road and both hanging lamps meet their glows', () => {
  const { gate } = new Village(), [frame] = gate.spr.frames, { w, h, d } = frame.buf;
  for (let y = h - 24; y < h; y++) {
    for (let x = w / 2 - 5; x < w / 2 + 5; x++) assert.equal(d[y * w + x], 0);
  }
  assert.equal(gate.glows.length, 2);
  for (const [gx, gy] of gate.glows) {
    const x = gx - gate.x + w / 2, y = gy - gate.y + h - 1;
    assert.ok(frame.emissive.has(d[y * w + x]), 'the glow is centred on a lit pixel');
  }
});
