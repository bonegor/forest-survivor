import test from 'node:test';
import assert from 'node:assert/strict';
import { seededGame } from './helpers/game.js';
import { initInput, input } from '../public/js/engine/input.js';

// Two real key events, including a frame where only one finger is down.
const events = {};
const original = globalThis.window;
globalThis.window = { addEventListener(type, fn) { events[type] = fn; } };
initInput({ addEventListener() {} });
globalThis.window = original;
const press = code => events.keydown({ code, preventDefault() {} });
const release = (code, timeStamp) => events.keyup({ code, timeStamp });
function ranger(fn) {
  seededGame((g, p) => {
    input.bot = null;
    const frame = () => {
      p.update(1 / 60);
      input.endFrame();
    };
    try {
      fn(p, frame);
    } finally {
      input.held.clear();
      input.endFrame();
    }
  }, { seed: 319, hero: 'archer', headless: true });
}

test('a quick two-key release keeps the next Ranger volley diagonal in all quadrants', () => ranger((p, frame) => {
  for (const x of ['KeyA', 'ArrowRight']) for (const y of ['KeyW', 'ArrowDown']) for (const first of [x, y]) {
    press(x);
    press(y);
    frame();
    const angle = p.aim;
    release(first, 100);
    frame();
    assert.ok(p.moving);
    assert.notEqual(p.aim, angle, 'a one-key turn is immediate');
    release('Space', 130);
    release(first === x ? y : x, 180);
    frame();
    frame();
    assert.equal(p.moving, false);
    const bow = p.weapons[0];
    bow.cd = 0;
    bow.update(1 / 60);
    assert.equal(bow.baseAng, angle);
  }
}));

test('a longer turn, new key or stick takes priority over a release', () => ranger((p, frame) => {
  for (const mode of ['held', 'new', 'stick']) {
    press('KeyW');
    press('KeyD');
    frame();
    release('KeyW', 10);
    frame();
    release('KeyD', mode === 'held' ? 100 : 30);
    if (mode === 'new') press('KeyA');
    if (mode === 'stick') input.pad.ay = 1;
    frame();
    input.pad.ay = 0;
    release('KeyA', 50);
    frame();
    assert.equal(p.aim, mode === 'new' ? Math.PI : mode === 'stick' ? Math.PI / 2 : 0);
  }
}));
