import test from 'node:test';
import assert from 'node:assert/strict';
import { hexPack } from '../public/js/engine/pixels.js';
import { refineCostumeColours } from '../public/field-studio/art/refined-colour.js';

test('selected costume dyes preserve partial opacity, clear pixels and untouched materials', () => {
  const swatch = (rgb, alpha) => hexPack('#'+rgb,alpha);
  const frames = [
    ['mage','49698c','2b70c3'], ['paladin','963f49','b92f44'],
    ['witchhunter','803e4b','9b304b'], ['templar','ccb47a','ecbb52'],
    ['swordbearer','365573','26578e'], ['sentinel','586950','37734f'],
    ['seraph','46718e','296f9d'],
  ];
  for (const [id, source, target] of frames) {
    for (const opacity of [1, 128, 213, 255]) {
      const frame = {w: 3, h: 1, d: Uint32Array.of(swatch(source,opacity), 0, swatch('fffaf6',255))};
      const painted = refineCostumeColours(id,frame);
      assert.deepEqual([...painted.d], [swatch(target,opacity), 0, swatch('fffaf6',255)], id);
      assert.equal(frame.d[0], swatch(source,opacity), 'comparison source keeps its own paint');
      assert.equal(refineCostumeColours('footman',frame), frame);
    }
  }
});
