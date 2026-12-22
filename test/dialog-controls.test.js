import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { UI } from '../public/js/ui/ui.js';
import { OptionsScreen } from '../public/js/ui/screens.js';
import { MenuDialog } from '../public/js/ui/menu-dialog.js';

const ctx = document.createElement('canvas').getContext('2d');

function frame(draw, button, key) {
  input.pad.buttons = [];
  if (button != null) input.pad.buttons[button] = true;
  if (key) input.justDown.add(key);
  try { return draw(); } finally {
    input.pad.prev = input.pad.buttons;
    input.endFrame();
  }
}

test.afterEach(() => {
  input.device = 'kb';
  input.pad.ps = false;
  input.pad.buttons = input.pad.prev = [];
});

test('shoulders page a long item description without moving focus or pressing an action', () => {
  input.device = 'pad';
  const ui = new UI(), lines = Array.from({ length: 60 }, (_, i) => 'Detail ' + i);
  const dialog = new MenuDialog('Items', lines, [{ id: 'sell', label: 'SELL' }], {
    cells: [{ id: 'first' }, { id: 'second' }],
  });
  ui.focus('detail_second');
  ui.lock(0.2);
  const draw = () => dialog.draw(ctx, ui, 320, 240, 0.1);
  assert.equal(frame(draw, 5), null);
  assert.equal(dialog.scroll, 0, 'opening lock');
  frame(draw);
  assert.equal(frame(draw, 5), null);
  const page = dialog.scroll;
  assert.ok(page > 0);
  assert.equal(page % 10, 0, 'new page starts on a whole row');
  frame(draw, 5);
  assert.equal(dialog.scroll, page, 'holding a shoulder does not skip more pages');
  frame(draw, 4);
  assert.equal(dialog.scroll, 0);
  frame(draw, null, 'PageDown');
  assert.equal(dialog.scroll, page, 'keyboard and controller advance equally');
  for (let i = 0; i < 20; i++) {
    frame(draw);
    assert.equal(frame(draw, 5), null);
    assert.equal(ui.focusId, 'detail_second');
    assert.equal(dialog.cell.id, 'second');
  }
  const end = dialog.scroll;
  assert.ok(end > page && ui.items.find(it => it.id === 'detail_down').disabled);
  assert.equal(end % 10, 0);
  frame(draw, null, 'PageUp');
  assert.equal(dialog.scroll, end - page);
  assert.equal(frame(draw, 1), 'close');
});

test('Controls follows the device while open, keeping a shared keyboard and mouse scroll position', () => {
  const screen = new OptionsScreen(), ui = new UI();
  screen.enter({ ui, settings: {} });
  ui.focusId = 'controls';
  const draw = () => screen.draw(ctx, 320, 240, 0.3, true);
  frame(draw, null, 'Enter');
  frame(draw, null, 'PageDown');
  const dialog = screen.dialog;
  assert.match(dialog.lines[0], /WASD/);
  const scroll = dialog.scroll;
  assert.ok(scroll > 0);
  input.device = 'mouse';
  frame(draw);
  assert.equal(dialog.scroll, scroll);
  input.device = 'pad';
  frame(draw);
  assert.equal(dialog.scroll, 0);
  assert.match(dialog.lines.join(' '), /LB \/ RB change tabs or scroll dialogs/);
  input.pad.ps = true;
  frame(draw, 5);
  assert.match(dialog.lines.join(' '), /L1 \/ R1 change tabs or scroll dialogs/);
  assert.ok(dialog.scroll > 0);
  input.device = 'touch';
  frame(draw);
  assert.match(dialog.lines[0], /finger/);
  assert.equal(dialog.scroll, 0);
  assert.equal(ui.focusId, 'detail_close');
  input.device = 'kb';
  frame(draw, null, 'Escape');
  frame(draw);
  assert.equal(screen.dialog, null);
  assert.equal(ui.focusId, 'controls');
});

test('short confirmations have room for two distinct finger targets after rotating the phone', () => {
  const { S, dpr } = view;
  input.device = 'touch';
  try {
    const ui = new UI();
    const dialog = new MenuDialog('Load this save?', [
      '316 gold · 3/23 heroes · 26 runs', '18 of your 21 heroes are missing from this file.',
      'Loading replaces your progress and clears recent run history. Save a copy first to keep your current adventure.',
    ], [{ id: 'load', label: 'LOAD THIS SAVE' }]);
    ui.focus('detail_close');
    for (const [w, h, scale, ratio] of [[320, 568, 2, 2], [568, 320, 2, 2], [480, 240, 3, 2], [630, 292, 4, 3]]) {
      Object.assign(view, { S: scale, dpr: ratio });
      dialog.draw(ctx, ui, w, h, 0.1);
      const [load, back] = ['detail_load', 'detail_close'].map(id => ui.items.find(it => it.id === id));
      assert.equal(ui.focusId, 'detail_close');
      assert.ok(load.h * scale / ratio >= 38 && back.h === load.h, `${w}x${h}`);
      assert.ok(back.y + back.h <= h && load.y + load.h < back.y);
      assert.ok(!ui.items.some(it => it.id === 'detail_down'));
    }
  } finally { Object.assign(view, { S, dpr }); }
});

test('a trailing paragraph gap alone cannot make a confirmation scroll', () => {
  const ui = new UI();
  const lines = Array.from({ length: 9 }, (_, i) => 'Detail ' + i);
  const dialog = new MenuDialog('Details', lines);
  dialog.draw(ctx, ui, 480, 270, 1);
  // 171 pixels for 17 text and spacing rows, plus a trailing blank.
  assert.ok(!ui.items.some(it => it.id === 'detail_down'));
  lines.push('Another detail');
  dialog.draw(ctx, ui, 480, 270, 1);
  assert.ok(ui.items.some(it => it.id === 'detail_down' && !it.disabled));
});
