// Check the art and its neighbours together. Placement and light anchors
// are world pixels, while the outlined frames each have a pixel of padding.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Village, VILLAGE } from '../public/js/game/village.js';
import { resolveFrames } from '../public/js/art/defs.js';
import { VILLAGE_ART } from '../public/js/art/village.js';
import { byCreek, paintCreek } from '../public/js/game/village-creek.js';

test('the creek stays opaque across the whole north wood and clear of all tree roots', () => {
  const { mx, my } = VILLAGE, w = VILLAGE.w + 2 * mx, pixels = new Uint32Array(w * (VILLAGE.h + 2 * my));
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

test('all three mode gates frame clear roads and every lamp glows on a lit pixel', () => {
  const { gates } = new Village({ modes: ['s15', 'dungeon', 'ranked'] });
  assert.equal(gates.length, 3);
  for (const gate of gates) {
    const props = [gate.prop, ...gate.front];
    assert.equal(props.flatMap(p => p.glows || []).length, 2, gate.id);
    for (const p of props) {
      const frame = p.spr.frames[p.frame], { w, h, d } = frame.buf;
      if (gate.dy) {
        for (let y = h - 17; y < h; y++) {
          for (let x = w / 2 - 20; x < w / 2 + 20; x++) assert.equal(d[y * w + x], 0);
        }
      } else {
        assert.ok(p.y < gate.y - 14 || p.y - h >= gate.y + 12, 'watchpost clear of the road');
      }
      for (const [gx, gy] of p.glows || []) {
        const x = gx - p.x + w / 2, y = gy - p.y + h - 1;
        assert.ok(frame.emissive.has(d[y * w + x]), gate.id + ' glow centred on the lantern');
      }
    }
  }
});
