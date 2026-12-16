import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { input, initInput } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { textWidth, stripMarkup } from '../public/js/engine/font.js';
import { UI } from '../public/js/ui/ui.js';
import { drawMenuHelp, helpLayout } from '../public/js/ui/menu-help.js';

const handlers = {}, canvas = document.createElement('canvas');
canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 480, height: 270 });
canvas.addEventListener = (name, fn) => { handlers[name] = fn; };
Object.assign(view, { canvas, uctx: canvas.getContext('2d'), W: 480, H: 270, S: 1, pxW: 480, pxH: 270,
  safe: { left: 0, right: 0, bottom: 0 } });
globalThis.window = { addEventListener() {} };
initInput(canvas);
delete globalThis.window;

const hint = 'Open {Collected Gear} on the title screen to finish before your next run.';
let ui, hits;
beforeEach(() => {
  ui = new UI();
  hits = 0;
  input.releaseTouches();
  input.endFrame();
  input.device = 'mouse';
  Object.assign(input.mouse, { x: 220, y: 190, down: false, moved: true });
});

function frame(dt, { help = hint, disabled = false, enabled = true, held = false } = {}) {
  ui.begin(dt);
  ui.item('keep', 180, 144, 120, 16, { help: 'Keep everything.' });
  if (ui.item('leave', 190, 182, 100, 16, { help, disabled, held })) hits++;
  ui.end();
  const tip = drawMenuHelp(ui, view, enabled);
  input.endFrame();
  return tip;
}

test('hover help waits, paints outside the button, and never consumes the click', () => {
  assert.ok(!frame(0) && !frame(0.25));
  assert.ok(frame(0.2));
  assert.equal(hits, 0);
  assert.deepEqual(ui.items.map(it => it.id), ['keep', 'leave']);
  input.mouse.clicked = true;
  assert.ok(!frame(0.1));
  assert.equal(hits, 1);
  assert.ok(!frame(1), 'no automatic reopening under a stationary mouse');
});

test('hovering as a menu opens works without a second mouse movement', () => {
  ui.lock(0.55);
  assert.ok(!frame(0) && !frame(0.45));
  assert.ok(frame(0.11));
  assert.equal(hits, 0);
});

test('help leaves with the pointer or active screen, including frozen panels and changed items', () => {
  frame(0, { disabled: true });
  assert.ok(frame(1, { disabled: true }), 'an unavailable action can explain why');
  input.mouse.x = 2;
  assert.ok(!frame(0.01));
  Object.assign(input.mouse, { x: 220, moved: true });
  frame(0);
  assert.ok(frame(1));
  assert.ok(!frame(0.1, { help: 'New choice' }));
  assert.ok(!frame(1, { help: 'New choice' }));
  input.mouse.moved = true;
  frame(0);
  assert.ok(frame(1));
  assert.ok(!drawMenuHelp(ui, view, true), 'an underlying screen cannot keep showing a tip');
  input.mouse.moved = true;
  frame(0);
  assert.ok(!frame(1, { enabled: false }));
  input.mouse.moved = true;
  frame(0);
  assert.ok(!frame(1, { held: true }));
  assert.ok(!frame(1, { help: '' }));
});

for (const device of ['kb', 'pad']) test(device + ' only gets tips after deliberate navigation', () => {
  input.device = device;
  input.mouse.moved = false;
  frame(0);
  assert.ok(!frame(1));
  input.virtual.add('down');
  frame(0);
  assert.equal(ui.focusId, 'leave');
  assert.ok(frame(0.8));
  input.virtual.add('confirm');
  assert.ok(!frame(0.01));
  assert.equal(hits, 1);
});

function touch(type, x = 220, y = 190) {
  handlers['touch' + type]({ preventDefault() {}, changedTouches: [{ identifier: 7, clientX: x, clientY: y }] });
}

test('holding for help cancels exactly that release, normal taps still activate', () => {
  touch('start');
  frame(0);
  assert.ok(!frame(0.32));
  assert.ok(frame(0.24));
  touch('end');
  frame(0.01);
  assert.equal(hits, 0);
  touch('start');
  frame(0.12);
  touch('end');
  frame(0.01);
  assert.equal(hits, 1);
  touch('start');
  frame(0);
  assert.ok(!frame(1, { enabled: false }));
  touch('end');
  frame(0.01);
  assert.equal(hits, 2);
});

test('a drag or a cancelled hold never chooses an item', () => {
  touch('start');
  frame(0);
  touch('move', 250);
  assert.ok(!frame(1));
  touch('end', 250);
  frame(0.01);
  touch('start');
  frame(0);
  touch('cancel');
  frame(1);
  assert.equal(hits, 0);
});

test('menu hints wrap inside the safe area clear of their own button', () => {
  const safe = { left: 8, right: 14, bottom: 10 };
  for (const [W, H] of [[200, 200], [240, 369], [480, 270], [660, 240]]) {
    for (const x of [10, W / 2 - 50, W - 116]) for (const y of [8, H / 2, H - 31]) for (const phone of [false, true]) {
      const item = { x, y, w: 100, h: 16, help: hint };
      const box = helpLayout(item, [item], { W, H, safe }, phone);
      assert.ok(box);
      assert.ok(box.x >= safe.left && box.x + box.w <= W - safe.right && box.y >= 0 && box.y + box.h <= H - safe.bottom);
      assert.ok(box.x + box.w <= x || box.x >= x + item.w || box.y + box.h <= y || box.y >= y + item.h);
      assert.ok(box.lines.every(line => textWidth(stripMarkup(line)) <= box.w - 16));
    }
  }
});

test('Back to Title tips clear the page arrows, Keep All and Journey with or without a finger', () => {
  for (const [W, H] of [[784, 350], [480, 270], [427, 240], [293, 633], [240, 470]]) {
    for (const journey of [0, 70]) for (const touch of [false, true]) {
      const w = Math.min(480, W - 20), x = Math.round((W - w) / 2), foot = H - 48;
      const center = Math.round(W / 2), leaveW = Math.min(136, w - 112);
      const keepW = Math.min(174, w - 18 - journey), keepX = center - (keepW + journey) / 2;
      const item = { x: center - leaveW / 2, y: foot, w: leaveW, h: 15,
        help: 'Your finds are safe. Reopen {Collected Gear} before your next run.' };
      const buttons = [{ x: keepX, y: foot - 22, w: keepW, h: 17 },
        { x: x + 9, y: foot, w: 44, h: 15 }, { x: x + w - 53, y: foot, w: 44, h: 15 }, item];
      if (journey) buttons.push({ x: keepX + keepW + 6, y: foot - 22, w: 64, h: 17 });
      const box = helpLayout(item, buttons, { W, H, safe: view.safe }, touch);
      assert.ok(box);
      for (const b of buttons) assert.ok(box.y + box.h <= b.y || b.y + b.h <= box.y ||
        box.x + box.w <= b.x || b.x + b.w <= box.x, JSON.stringify({ W, H, journey, touch, box, b }));
    }
  }
});
