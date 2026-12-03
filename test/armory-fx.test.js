// The Armory's purchase beat (CB-8 of the 22 November 2026 review, ui/armory-fx.js): a rank bought was
// a number swapped in a frame under the champion chest's sound. Now the gold counts down to the
// purse, each rank rings a step higher, and the beat (row, icon, Current line, pips, coins, MAXED)
// lives on the screen's own clock, gone after BUY_FX.life; a failed buy starts none, and nothing in
// it holds the next buy up.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { ArmoryScreen } from '../public/js/ui/screens.js';
import { BUY_FX, BUY_STEPS, buyPitch, shownGold, iconScale, currentLine } from '../public/js/ui/armory-fx.js';
import { defaultProfile, upgradeCost } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');
function app(profile, settings = {}) {
  return { ui: new UI(), scene: { draw() {} }, store: { profile }, settings, choice: { hero: 'knight', mode: 's15', diff: 'easy' }, go() {} };
}
const frame = (s, a, dt = 0.05, W = 480, H = 270) => {
  s.draw(ctx, W, H, dt);
  a.ui.lockT = 0;
  input.justDown.clear();input.mouse.clicked = false;input.mouse.moved = false;
};
const settle = () => new Promise((resolve) => setImmediate(resolve));
// A store whose buy takes the rank and its gold, as the server's does.
function buying(a) {
  a.store.buy = async (id) => {
    const p = a.store.profile, rank = p.up[id] || 0;
    a.store.profile = { ...p, gold: p.gold - upgradeCost(id, rank), up: { ...p.up, [id]: rank + 1 } };
    return true;
  };
}

test('the gold counts down to the purse, and each rank rings a step higher', () => {
  assert.equal(shownGold(null, 40), 40);
  assert.equal(shownGold({ t: 0, from: 115 }, 40), 115, 'it starts from what was shown');
  const mid = shownGold({ t: BUY_FX.count / 2, from: 115 }, 40);
  assert.ok(mid > 40 && mid < 115, `${mid}`);
  assert.equal(shownGold({ t: BUY_FX.count, from: 115 }, 40), 40, 'and lands on the purse exactly');
  for (let r = 2; r <= BUY_STEPS.length; r++) assert.ok(buyPitch(r) > buyPitch(r - 1), `rank ${r}`);
  assert.equal(buyPitch(10), buyPitch(BUY_STEPS.length), 'held at the top');
  assert.equal(buyPitch(1), 1);
  assert.equal(iconScale(null, 'might'), 3);
  assert.equal(iconScale({ id: 'might', t: 0 }, 'might'), 3.6, 'the icon pops');
  assert.equal(iconScale({ id: 'might', t: 0 }, 'armor'), 3, 'only the one bought');
  assert.deepEqual(currentLine({ id: 'might', t: 0.1, was: '+0%' }, 'might', '+5%'), ['Current: +0% → +5%', '#9ee562']);
  assert.deepEqual(currentLine({ id: 'might', t: 1, was: '+0%' }, 'might', '+5%'), ['Current: +5%', '#8b9bb4']);
});

test('a rank bought starts its beat; a failed buy starts none; the beat ends on its own', async () => {
  const a = app({ ...defaultProfile(), gold: 200 });buying(a);
  const s = new ArmoryScreen();s.enter(a);frame(s, a);
  assert.equal(s.selected, 'might');
  a.ui.focusId = 'u_might';input.justDown.add('Enter');frame(s, a);await settle();
  assert.deepEqual(s.bought, { id: 'might', t: 0, rank: 1, max: 8, cost: upgradeCost('might', 0), from: 200, was: '+0%' });
  assert.equal(a.store.profile.gold, 200 - upgradeCost('might', 0));
  frame(s, a, 0.1);
  assert.ok(s.bought.t > 0);
  // A second rank at once: no wait, its beat starts from the gold as shown.
  a.store.profile = { ...a.store.profile, gold: 1000 };
  a.ui.focusId = 'u_might';input.justDown.add('Enter');frame(s, a);await settle();
  assert.equal(s.bought.rank, 2, 'bought at once');
  for (let i = 0; i < 30; i++) frame(s, a, 0.05);
  assert.equal(s.bought, null, `gone after ${BUY_FX.life} s`);
  // A buy the store turns down leaves the screen as it was.
  a.store.buy = async () => false;
  a.ui.focusId = 'u_might';input.justDown.add('Enter');frame(s, a);await settle();
  assert.equal(s.bought, null);
  assert.equal(s.message, 'Purchase failed. Please try again.');
  // One that saves but takes no rank (a store's answer out of step) rings no beat either.
  a.store.buy = async () => true;
  a.ui.focusId = 'u_might';input.justDown.add('Enter');frame(s, a);await settle();
  assert.equal(s.bought, null);
});

test('the beat draws at every size, flashes full or soft, and stamps MAXED on a last rank', async () => {
  for (const [W, H] of [[480, 270], [270, 480], [293, 633], [427, 240]]) {
    for (const softFlash of [false, true]) {
      const a = app({ ...defaultProfile(), gold: 5000 }, { softFlash });buying(a);
      const s = new ArmoryScreen();s.enter(a);frame(s, a, 0.05, W, H);
      a.ui.focusId = 'u_echo';frame(s, a, 0.05, W, H);
      input.justDown.add('Enter');frame(s, a, 0.05, W, H);await settle();
      assert.equal(s.bought?.rank, 1, `${W}x${H}`);
      assert.equal(s.bought.max, 1, 'its last rank');
      for (let t = 0; t <= BUY_FX.life + 0.1; t += 0.05) frame(s, a, 0.05, W, H);
      assert.equal(s.bought, null);
    }
  }
});
