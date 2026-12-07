// One m:ss clock for a time in a line of text (engine/util.js fmtClock): the Records' history rows,
// the Daily line and an unlock's need all print a time alike, in whole seconds, the minutes
// unpadded; the HUD's own clock (fmtTime) pads them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtClock, fmtTime, MONTHS } from '../public/js/engine/util.js';
import { dailyLine, dailyDate } from '../public/js/data/daily.js';
import { historyRow } from '../public/js/shared/history.js';
import { needText } from '../public/js/shared/progress.js';

test('a time in a line of text is m:ss in whole seconds, the minutes unpadded', () => {
  const cases = [[0, '0:00'], [7, '0:07'], [59.9, '0:59'], [60, '1:00'], [187.25, '3:07'], [900, '15:00'], [3725, '62:05']];
  for (const [t, line] of cases) assert.equal(fmtClock(t), line, `${t} s`);
  assert.equal(fmtTime(187.25), '03:07', "the HUD's clock pads its minutes");
});

test('the Daily line, a history row and an unlock all tell a time and a date the same way', () => {
  assert.deepEqual(MONTHS.slice(0, 3), ['Jan', 'Feb', 'Mar']);
  assert.equal(MONTHS.length, 12);
  assert.equal(dailyDate('2026-11-21'), '21 Nov 2026');
  const daily = dailyLine({ key: '2026-11-21', time: 187.6, oaths: [], bosses: 0, kills: 3 }, 'The Frostfell', 'Sir Aldric');
  assert.ok(daily.includes(' fell at 3:07 '), daily);
  assert.equal(historyRow({ d: '2026-02-03', t: 187, v: 1, l: 5, k: 9 }, 'Kael', 'Ranked')[0], '3 Feb · Kael · Ranked · 3:07');
  assert.equal(needText({ need: 'time', at: 187 }), 'Survive 3:07 in one run');
});
