// The mouse over the game (engine/input.js initInput), on a stand-in canvas and window: its back and
// forward buttons (3 and 4) are cancelled wherever they would take the page, or the portal page
// around its frame, to another address, while the left button still clicks; and a press focuses the
// game without scrolling the page around it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { view } from '../public/js/engine/view.js';
import { input, initInput } from '../public/js/engine/input.js';

const onCanvas = {}, onWindow = {}, focused = [];
const hadWindow = 'window' in globalThis;
if (!hadWindow) globalThis.window = { addEventListener: (type, fn) => { onWindow[type] = fn; } };
Object.assign(view, { S: 1, pxW: 480, pxH: 270, canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 480, height: 270 }) } });
initInput({ addEventListener: (type, fn) => { onCanvas[type] = fn; }, focus: (o) => focused.push(o) });
if (!hadWindow) delete globalThis.window;

// One mouse event of `type` for `button` at (x, y), sent to the handler where the game listens for
// it; true if the game cancelled the browser's own action for it.
function send(on, type, button, x = 100, y = 80) {
  let cancelled = false;
  on[type]({ type, button, clientX: x, clientY: y, preventDefault: () => (cancelled = true) });
  return cancelled;
}

test('F11 belongs to the game only where it can toggle fullscreen', () => {
  const doc = globalThis.document;
  const key = () => {
    let cancelled = false;
    onWindow.keydown({ code: 'F11', preventDefault() { cancelled = true; } });
    const pressed = input.pressed('fullscreen');
    onWindow.keyup({ code: 'F11' });
    input.endFrame();
    return [cancelled, pressed];
  };
  try {
    globalThis.document = { fullscreenEnabled: false, documentElement: { requestFullscreen() {} } };
    assert.deepEqual(key(), [false, false]);
    globalThis.document.fullscreenEnabled = true;
    assert.deepEqual(key(), [true, true]);
  } finally {
    if (doc === undefined) delete globalThis.document;
    else globalThis.document = doc;
  }
});

test("the mouse's back and forward buttons never leave the page", () => {
  for (const button of [3, 4]) {
    assert.ok(send(onCanvas, 'mousedown', button), `${button}: mousedown cancelled`);
    assert.ok(send(onWindow, 'mouseup', button), `${button}: mouseup cancelled`);
    assert.ok(send(onCanvas, 'auxclick', button), `${button}: auxclick cancelled`);
    assert.equal(input.mouse.clicked, false, `${button}: no click`);
    assert.equal(input.mouse.down, false);
  }
  input.endFrame();
});

test('the left button still clicks, and the right one still right-clicks; neither is cancelled', () => {
  assert.equal(send(onCanvas, 'mousedown', 0, 120, 90), false);
  assert.equal(input.mouse.down, true);
  assert.deepEqual([input.mouse.x, input.mouse.y], [120, 90]);
  assert.equal(send(onWindow, 'mouseup', 0, 120, 90), false);
  assert.equal(input.mouse.clicked, true);
  input.endFrame();
  assert.equal(send(onCanvas, 'mousedown', 2), false);
  assert.equal(send(onWindow, 'mouseup', 2), false);
  assert.equal(input.mouse.rclicked, true);
  assert.equal(send(onCanvas, 'auxclick', 1), false, 'a middle click is left to the browser');
  input.endFrame();
});

test('a press focuses the game without scrolling the page around it', () => {
  focused.length = 0;
  send(onCanvas, 'mousedown', 0);
  send(onWindow, 'mouseup', 0);
  assert.deepEqual(focused, [{ preventScroll: true }]);
  input.endFrame();
});

test('a mouse move before the frame runs leaves the click at its release position', () => {
  const scale = view.S;
  try {
    view.S = 2;
    assert.equal(input.mouse.release, null);
    send(onCanvas, 'mousedown', 0, 100, 80);
    send(onWindow, 'mouseup', 0, 104, 84);
    send(onCanvas, 'mousemove', 0, 360, 240);
    assert.equal(input.mouse.clicked, true);
    assert.deepEqual(input.mouse.release, { x: 52, y: 42 });
    assert.deepEqual([input.mouse.x, input.mouse.y], [180, 120], 'hover follows the pointer');
    input.endFrame();
    assert.equal(input.mouse.release, null);
    send(onWindow, 'mouseup', 0);
    assert.equal(input.mouse.release, null, 'a release without a press is ignored');
  } finally {
    view.S = scale;
    input.endFrame();
  }
});
