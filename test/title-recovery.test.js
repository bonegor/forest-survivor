// The title's two recovery panels (ui/screens.js TitleScreen): SAVE UNREADABLE's START A NEW
// ADVENTURE and SERVER UNREACHABLE's TRY AGAIN. A failure under either is said on the panel, in red,
// and the button stays there to press again, rather than a rejection nobody hears.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { TitleScreen } from '../public/js/ui/screens.js';
import { defaultProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d'), uiCanvas = document.createElement('canvas');
Object.assign(uiCanvas, { width: 480, height: 270 });
Object.assign(view, { ctx, uctx: ctx, ui: uiCanvas, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

function titleApp(store) {
  return {
    ui: new UI(), scene: { draw() {} }, settings: {}, audioUnlocked: true, go() {},
    choice: { hero: 'knight', mode: 's15', diff: 'easy' }, store: { profile: defaultProfile(), ...store },
  };
}
function draw(s, a) {
  s.draw(ctx, 480, 270, 0.3);
  a.ui.lockT = 0;
  input.justDown.clear();input.mouse.clicked = false;
}
// Enter on the panel's button, then the promise it started let settle.
async function press(s, a, id) {
  a.ui.focusId = id;input.justDown.add('Enter');draw(s, a);
  await new Promise((resolve) => setTimeout(resolve, 0));
}
const buttonY = (a, id) => a.ui.items.find((i) => i.id === id)?.y;

test('SAVE UNREADABLE: a fresh start the storage refuses is said on the panel, and the button stays to try again', async () => {
  let calls = 0, refusal = new Error('could not erase');
  const a = titleApp({ unreadable: { profile: true }, startFresh: () => { calls++;return Promise.reject(refusal); } });
  const s = new TitleScreen();s.enter(a, {});
  draw(s, a);draw(s, a);
  assert.equal(a.ui.focusId, 'fresh');
  const before = buttonY(a, 'fresh');
  await press(s, a, 'fresh');
  assert.equal(calls, 1);
  assert.equal(s.freshError, 'could not erase');
  draw(s, a);
  assert.ok(buttonY(a, 'fresh') > before, 'the panel grows to say it, its button under the words');
  assert.equal(a.ui.focusId, 'fresh', 'back on the one button there is');
  refusal = {};
  await press(s, a, 'fresh');
  assert.equal(calls, 2, 'pressed again, tried again');
  assert.equal(s.freshError, 'The saved adventure could not be erased. Try again.', 'a refusal without words gets some');
});

test('SERVER UNREACHABLE: a retry that throws is said on the panel, never left unhandled, and TRY AGAIN works again', async () => {
  let calls = 0;
  const a = titleApp({ offline: true, init: () => { calls++;return Promise.reject(new Error('cannot open')); } });
  const s = new TitleScreen();s.enter(a, {});
  draw(s, a);draw(s, a);
  assert.equal(a.ui.focusId, 'retry');
  const before = buttonY(a, 'retry');
  await press(s, a, 'retry');
  assert.equal(calls, 1);
  assert.equal(s.retryError, 'cannot open');
  assert.equal(s.retrying, false);
  draw(s, a);
  assert.ok(buttonY(a, 'retry') > before, 'the panel grows to say it, its button under the words');
  assert.equal(a.ui.focusId, 'retry');
  await press(s, a, 'retry');
  assert.equal(calls, 2, 'pressed again, tried again');
  assert.equal(s.retrying, false);
});
