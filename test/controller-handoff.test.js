import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { input, padKey } from '../public/js/engine/input.js';
import { UI } from '../public/js/ui/ui.js';

let pads = [];
const original = Object.getOwnPropertyDescriptor(navigator, 'getGamepads');
Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => {
  if (!pads) throw new Error('Permissions policy');
  return pads;
} });
test.afterEach(() => {
  pads = [];
  input.held.clear();
  input.update();
  input.endFrame();
  input.device = 'kb';
});
test.after(() => {
  if (original) Object.defineProperty(navigator, 'getGamepads', original);
  else delete navigator.getGamepads;
});
function pad(index, id = 'Xbox') {
  return { index, id, connected: true, axes: [0, 0],
    buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })) };
}
function poll() {
  input.endFrame();
  input.update();
}

test('background buttons cannot resume a run, including controls held across a focus change', (t) => {
  let focused = true;
  const previous = document.hasFocus;
  document.hasFocus = () => focused;
  t.after(() => {
    if (previous) document.hasFocus = previous;
    else delete document.hasFocus;
  });
  const a = pad(0), b = pad(1, 'DualSense');
  pads = [a, b];
  poll();
  focused = false;
  a.buttons[0].pressed = true;
  a.axes[0] = 1;
  poll();
  assert.equal(input.anyKey, false);
  assert.equal(input.down('confirm'), false);
  assert.equal(input.axis().x, 0);
  assert.equal(input.device, 'kb');
  // A second pad presses Start while the browser suspends the frame loop.
  b.buttons[9].pressed = true;
  focused = true;
  poll();
  poll();
  assert.equal(input.pressed('confirm'), false);
  assert.equal(input.down('pause'), false);
  assert.equal(input.axis().x, 0);
  a.buttons[1].pressed = true;
  poll();
  assert.ok(input.pressed('back'), 'a held button does not block the rest of the pad');
  assert.equal(input.down('confirm'), false);
  a.buttons[0].pressed = b.buttons[9].pressed = false;
  a.axes[0] = 0;
  poll();
  a.buttons[0].pressed = true;
  a.axes[0] = 1;
  poll();
  assert.ok(input.pressed('confirm'));
  assert.equal(input.axis().x, 1);
  b.buttons[9].pressed = true;
  poll();
  assert.ok(input.pressed('pause'));
  assert.equal(input.pad.index, 1);
});

test('the last deliberate input wins across controllers, including a spare in a lower slot', () => {
  const xbox = pad(0), ps = pad(2, 'DualSense');
  pads = [xbox, null, ps];
  poll();
  assert.equal(input.device, 'kb');
  ps.axes[0] = 0.9;
  poll();
  assert.equal(input.pad.index, 2);
  assert.equal(input.device, 'pad');
  assert.equal(padKey('A'), '×');
  assert.equal(input.axis().x, 1);
  assert.ok(input.pressed('right'));
  poll();
  assert.equal(input.pressed('right'), false);
  xbox.buttons[0].pressed = true;
  poll();
  assert.equal(input.pad.index, 0);
  assert.ok(input.pressed('confirm'));
  assert.ok(input.anyKey);
  assert.equal(padKey('A'), 'A');
  poll();
  assert.equal(input.pad.index, 0, 'a held stick must not keep stealing control');
  assert.equal(input.anyKey, false);
  ps.buttons[0].pressed = true;
  poll();
  assert.equal(input.pad.index, 2);
  assert.ok(input.pressed('confirm'), 'same button on a different pad is a new press');
  assert.equal(input.pressed('right'), false, 'previously held stick stays held');
  xbox.buttons[7].value = 0.8;
  poll();
  assert.ok(input.pressed('ult'));
  assert.ok(!input.pressed('confirm'), 'no phantom press from the button held on the other pad');
  assert.equal(input.away, false);
});

test('unplugging the active pad during a run asks for a pause even with a spare held', () => {
  const spare = pad(0), active = pad(1);
  pads = [spare, active];
  active.buttons[5].pressed = true;
  poll();
  assert.equal(input.pad.index, 1);
  spare.buttons[0].pressed = true;
  active.connected = false;
  poll();
  assert.ok(input.away);
  assert.equal(input.pad.index, 0);
  assert.ok(!input.pressed('confirm') && !input.anyKey);
  poll();
  assert.ok(!input.away && !input.pressed('confirm'));
  spare.buttons[0].pressed = false;
  poll();
  spare.buttons[0].pressed = true;
  poll();
  assert.ok(input.pressed('confirm'));
  pads = null;
  poll();
  assert.ok(input.away);
  assert.equal(input.pad.index, -1);
  assert.deepEqual(input.axis(), { x: 0, y: 0 });
  assert.equal(input.pad.navHeld, '');
  poll();
  assert.ok(!input.away);
});

test('no interruption on unplugging an idle controller or one set aside to use the keyboard', () => {
  pads = [pad(0), pad(1)];
  pads[0].axes[1] = -1;
  poll();
  pads.pop();
  poll();
  assert.ok(!input.away);
  input.device = 'kb';
  pads = [];
  poll();
  assert.ok(!input.away);
});

test('a stick hovering around the menu threshold does not double-step', () => {
  const p = pad(0);
  pads = [p];
  let edges = 0;
  for (const y of [0.17, 0.59, 0.61, 0.55, 0.63, 0.44, 0.62, 0.25, 0.88]) {
    p.axes[1] = y;
    poll();
    if (input.pressed('down')) edges++;
    assert.equal(input.pad.navHeld, edges && y > 0.42 ? 'down' : '');
  }
  assert.equal(edges, 2);
  p.axes[1] = -0.75;
  poll();
  assert.ok(input.pressed('up'));
});

test('list repeat needs a new gesture and stops on a boundary, a release, a lock or losing focus', () => {
  const ui = new UI();
  const step = (dt, at = 1) => {
    ui.begin(dt);
    const dir = ui.lockT ? 0 : ui.listStep(at, 6);
    ui.end();
    input.endFrame();
    return dir;
  };
  input.held.add('ArrowDown');
  assert.equal(step(1), 0);
  input.justDown.add('ArrowDown');
  assert.equal(step(0.01), 1);
  assert.equal(step(0.36), 0);
  assert.equal(step(0.03), 1);
  assert.equal(step(0.12), 1);
  assert.equal(step(0.12, 5), 0);
  assert.equal(step(0.2), 0);
  for (const stop of ['lock', 'release', 'blur', 'pointer']) {
    input.held.add('ArrowDown');
    input.justDown.add('ArrowDown');
    assert.equal(step(0.01), 1);
    if (stop === 'lock') ui.lock();
    if (stop === 'release') input.held.clear();
    if (stop === 'blur') input.away = true;
    if (stop === 'pointer') input.mouse.moved = true;
    assert.equal(step(0.5), 0, stop);
    assert.equal(step(0.5), 0, stop);
  }
});

test('the analog stick scrolls the Codex without ever synthesizing a selection', () => {
  const p = pad(0), ui = new UI();
  pads = [p];
  p.axes[0] = 0.88;
  p.buttons[0].pressed = true;
  let at = 0, selects = 0;
  for (let frame = 0; frame < 135; frame++) {
    poll();
    ui.begin(1 / 60);
    at += ui.listStep(at, 10, true);
    if (input.pressed('confirm')) selects++;
    ui.end();
  }
  assert.equal(at, 9);
  assert.equal(selects, 1);
});
