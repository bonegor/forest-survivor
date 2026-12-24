// The Armory under a mouse: a pointer passing over the rows lights them and chooses none, so BUY
// buys the rank the panel shows; a click chooses a row, and Enter on a row the mouse merely rests on
// chooses it first and buys on the next press.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { ArmoryScreen } from '../public/js/ui/screens.js';
import { defaultProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');
function app(profile = defaultProfile()) {
  return { ui: new UI(), scene: { draw() {} }, store: { profile }, settings: {}, choice: { hero: 'knight', mode: 's15', diff: 'easy' }, go() {} };
}
function draw(screen, a, W = 480, H = 270) {
  screen.draw(ctx, W, H, 0.3);
  a.ui.lockT = 0;
  input.justDown.clear();input.mouse.clicked = false;input.mouse.moved = false;input.mouse.wheel = 0;
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('a mouse passing over Armory rows chooses none: BUY buys the rank shown, a click chooses, Enter chooses first', async () => {
  const a = app({ ...defaultProfile(), gold: 5000 }), calls = [];
  a.store.buy = async (id, rank) => { calls.push([id, rank]);return true; };
  const s = new ArmoryScreen();s.enter(a);draw(s, a);
  const device = input.device, mouse = { ...input.mouse };
  const over = (id, clicked = false) => {
    const it = a.ui.items.find((i) => i.id === id);
    Object.assign(input.mouse, { x: it.x + 10, y: it.y + 5, moved: true, clicked });
    draw(s, a);
  };
  try {
    input.device = 'mouse';
    assert.equal(s.selected, 'might');
    over('u_haste');
    assert.equal(a.ui.focusId, 'u_haste', 'the row under the pointer is lit');
    assert.equal(s.selected, 'might', 'and chosen by nothing but a press');
    over('u_reach');over('buy_upgrade', true);await settle();
    assert.deepEqual(calls, [['might', 0]], 'BUY buys the rank the panel shows, not the last row crossed');
    over('u_haste', true);await settle();
    assert.equal(s.selected, 'haste', 'a click chooses');
    assert.equal(calls.length, 1, 'and buys nothing');
    over('u_reach');
    input.device = 'kb';
    input.justDown.add('Enter');draw(s, a);await settle();
    assert.equal(s.selected, 'reach', 'Enter on a row the mouse rests on chooses it');
    assert.equal(calls.length, 1, 'and buys nothing yet');
    input.justDown.add('Enter');draw(s, a);await settle();
    assert.deepEqual(calls.at(-1), ['reach', 0], 'the next Enter buys it');
  } finally { input.device = device;Object.assign(input.mouse, mouse); }
});
