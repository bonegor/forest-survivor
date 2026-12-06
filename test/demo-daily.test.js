// The free demo plays no Daily Night. The day's night is drawn from the full game's five-map
// ladder (data/daily.js), so on most days a demo run started on it was on a map the demo has not,
// and at its end applyRun (shared/profile.js) refused it as outside the demo, with all its gold,
// kills and finds. DEMO is fixed when a demo is built (tools/build-itch.mjs), so the demo's answer
// is asked of shared/demo.js demoChoiceFor with the flag handed in, and the screens' gates on DEMO
// are pinned in their source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEMO_MAPS, demoChoice, demoChoiceFor } from '../public/js/shared/demo.js';
import { dailyNight } from '../public/js/data/daily.js';

// The first day of December 2026 whose night is (or is not) on the demo's map.
const nightWhere = (onDemoMap) => {
  for (let d = 1; d <= 31; d++) {
    const n = dailyNight(`2026-12-${String(d).padStart(2, '0')}`);
    if (DEMO_MAPS.includes(n.map) === onDemoMap) return n;
  }
  return null;
};

test('a demo run drops a Daily Night left in the choice; the full game keeps it', () => {
  const night = nightWhere(false);
  assert.ok(night, 'a night on a map the demo has not');
  const choice = { hero: 'druid', mode: 'dungeon', map: 'hell', diff: 'medium', daily: night };
  const demo = demoChoiceFor(choice, true);
  assert.ok(!('daily' in demo), 'no daily in the demo');
  assert.deepEqual(demo, { hero: 'knight', mode: 's15', map: 'desert', diff: 'medium' }, 'and the rest as ever');
  assert.equal(choice.daily, night, 'the choice handed in is left as it was');
  // Not even a day on the demo's own map: the demo offers no Daily Night at all.
  const home = nightWhere(true);
  assert.ok(home, "a night on the demo's map");
  assert.ok(!('daily' in demoChoiceFor({ hero: 'archer', daily: home }, true)));
  assert.equal(demoChoiceFor({ hero: 'archer', daily: home }, true).hero, 'archer');
  // The full game keeps the choice as it is, and this checkout is the full game.
  assert.equal(demoChoiceFor(choice, false), choice);
  assert.equal(demoChoice(choice), choice);
});

test("a demo build's title and RECORDS offer no Daily Night", () => {
  const src = readFileSync(new URL('../public/js/ui/screens.js', import.meta.url), 'utf8');
  assert.match(src, /this\.marks\.dailyIn = !DEMO && totalWins\(p\) > 0;/, 'no DAILY NIGHT button');
  assert.match(src, /this\.marks\.daily = !DEBUG && !DEMO && /, "no mark or footer line for today's night");
  const from = src.indexOf('  drawDaily(ctx, W, H) {'), daily = src.slice(from, src.indexOf("'daily_play'", from));
  assert.ok(from >= 0 && daily.length > 0, 'drawDaily and its PLAY found');
  assert.match(daily, /if \(DEMO\) \{[^\n]*return; \}/, 'RECORDS shows the night with no PLAY');
});
