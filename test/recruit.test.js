// A new hero, land or trial opened by a run gets a card of its own on the results (CB-9 of the 22
// November 2026 review; ui/recruit.js): which unlock keys have one, and every card drawn whole on
// a 1080p screen (480 x 270) and a low window (427 x 200), its CONTINUE on the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { unlockCards, UnlockReveal, RECRUIT } from '../public/js/ui/recruit.js';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { MAP_LADDER } from '../public/js/data/maps.js';

// A context that keeps where each picture was drawn (its y and height on the screen).
function recorder() {
  const drawn = [];
  const ctx = new Proxy({}, {
    get: (t, k) => (k === 'drawImage' ? (...a) => drawn.push(a.length === 9 ? [a[6], a[8]] : [a[2], a[4] ?? a[0].height]) : k in t ? t[k] : () => {}),
    set: (t, k, v) => ((t[k] = v), true),
  });
  return { ctx, drawn };
}

test('a hero, a land and a trial have a card; a hero let into the Dungeon, an achievement or an unknown id has none', () => {
  assert.deepEqual(unlockCards(['hero:archer', 'map:frozen', 'mode:ranked', 'dungeon:archer', 'achievement:quartermaster', 'hero:nope', 'map:nope', 'mode:nope']), [
    { kind: 'hero', id: 'archer' }, { kind: 'map', id: 'frozen' }, { kind: 'mode', id: 'ranked' },
  ]);
  assert.deepEqual(unlockCards(['mode:dungeon']), [{ kind: 'mode', id: 'dungeon' }]);
  assert.deepEqual(unlockCards(undefined), []);
  assert.deepEqual(unlockCards('hero:archer'), []);
});

test('every card is drawn whole, its CONTINUE on the screen, one press each and done after the last', () => {
  const cards = [...HERO_ORDER.map((id) => ({ kind: 'hero', id })), ...MAP_LADDER.slice(1).map((m) => ({ kind: 'map', id: m.id })), { kind: 'mode', id: 'dungeon' }, { kind: 'mode', id: 'ranked' }];
  for (const [W, H] of [[480, 270], [427, 200], [640, 360]]) {
    const app = { ui: new UI() }, r = new UnlockReveal(app, cards);
    for (let i = 0; i < cards.length; i++) {
      assert.equal(r.i, i);
      const { ctx, drawn } = recorder();
      r.draw(ctx, W, H, RECRUIT.lock + 0.1);
      r.draw(ctx, W, H, 0.01);
      const next = app.ui.items.find((it) => it.id === 'unlock_next');
      assert.ok(next && next.y >= 0 && next.y + next.h <= H, `${cards[i].id} at ${W}x${H}: CONTINUE on the screen`);
      for (const [, y, h] of drawn.map((d) => [0, ...d])) assert.ok(y >= -2 && y + h <= H + 2, `${cards[i].id} at ${W}x${H}: drawn inside the screen (${y}+${h})`);
      assert.equal(app.ui.focusId, 'unlock_next');
      input.justDown.add('Enter');
      r.draw(ctx, W, H, 0.01);
      input.endFrame();
    }
    assert.equal(r.done, true, `${W}x${H}: done after the last card`);
  }
});

test('a press in the first moments of a card does not pass it', () => {
  const app = { ui: new UI() }, r = new UnlockReveal(app, [{ kind: 'hero', id: 'archer' }, { kind: 'map', id: 'frozen' }]);
  const { ctx } = recorder();
  input.justDown.add('Enter');
  r.draw(ctx, 480, 270, 0.1);
  input.endFrame();
  assert.equal(r.i, 0, 'held by its lock');
  r.draw(ctx, 480, 270, RECRUIT.lock);
  input.justDown.add('Escape');
  r.draw(ctx, 480, 270, 0.01);
  input.endFrame();
  assert.equal(r.i, 1, 'Escape passes it too');
});
