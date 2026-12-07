// engine/font.js's fit helpers: a line cut to a width ends in the font's ellipsis, and a line with
// {highlight} marks (drawn by drawRich) is measured without them, as the loot screens' heads are.
import test from 'node:test';
import assert from 'node:assert/strict';
import { textWidth, fitText, fitRich, stripMarkup } from '../public/js/engine/font.js';

test('fitText keeps a line that fits and cuts one that does not to the width, with an ellipsis', () => {
  const line = 'Gauntlets of Might';
  assert.equal(fitText(line, textWidth(line)), line);
  const cut = fitText(line, 40);
  assert.ok(cut.endsWith('…') && textWidth(cut) <= 40, cut);
  assert.ok(line.startsWith(cut.slice(0, -1)), cut);
});

test('fitRich measures a line without its {highlight} marks', () => {
  const rich = 'Damage {+10%} to the lords';
  assert.equal(stripMarkup(rich), 'Damage +10% to the lords');
  const w = textWidth(stripMarkup(rich));
  assert.equal(fitRich(rich, w), rich, 'whole where the drawn text fits');
  assert.notEqual(fitText(rich, w), rich, 'measured with its marks, the line would be cut');
  const cut = fitRich(rich, w - 10);
  assert.ok(cut.endsWith('…') && textWidth(stripMarkup(cut)) <= w - 10, cut);
});
