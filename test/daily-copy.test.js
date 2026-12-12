// RECORDS > DAILY's COPY puts the day's line on the clipboard. The Clipboard API is refused in a
// frame of another site's that was not let use it (itch.io's) and is missing on plain http; the
// browser's copy command on a hidden text box copies there. In a frame the copy command goes
// first, elsewhere the Clipboard API; COPIED once either has copied, FAILED only when both fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { RecordsScreen } from '../public/js/ui/screens.js';
import { dailyKey, recordDaily } from '../public/js/data/daily.js';
import { applyRun, defaultProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d'), uiCanvas = document.createElement('canvas');
Object.assign(uiCanvas, { width: 480, height: 270 });
Object.assign(view, { ctx, uctx: ctx, ui: uiCanvas, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

function draw(s, a) {
  s.draw(ctx, 480, 270, 0.3);
  a.ui.lockT = 0;
  input.justDown.clear();
}
// A save with a night won and today's Daily tried, on RECORDS' DAILY tab.
function dailyScreen() {
  const profile = applyRun(defaultProfile(), { mode: 's15', diff: 'easy', hero: 'knight', victory: true, time: 900, gold: 0 }).profile;
  const settings = {};
  recordDaily(settings, { daily: dailyKey(), hero: 'knight', map: 'frozen', oaths: ['iron', 'dark'], time: 400, bosses: 1, kills: 900 });
  const a = { ui: new UI(), scene: { draw() {} }, store: { profile }, settings, choice: { hero: 'knight', mode: 's15', diff: 'medium' }, go() {}, startRun() {} };
  const s = new RecordsScreen();
  s.enter(a, { tab: 'daily' });
  draw(s, a);
  assert.ok(a.ui.items.some((i) => i.id === 'daily_copy'), 'COPY beside the line');
  return { s, a };
}
// COPY pressed, and what it started let settle.
async function copy(s, a) {
  a.ui.focusId = 'daily_copy';
  input.justDown.add('Enter');
  draw(s, a);
  for (let i = 0; i < 3; i++) await new Promise((resolve) => setTimeout(resolve, 0));
}

// Runs fn in a browser as far as copying goes: the Clipboard API's writeText ('resolve', 'reject',
// or none), the copy command's answer, and whether the game plays in a frame. b.log holds what was
// tried, in order; the copy command's entry says what text it found selected in a read-only box on
// the page.
async function inBrowser({ writeText = null, command, framed = false }, fn) {
  const doc = globalThis.document, createElement = doc.createElement;
  const clipboard = Object.getOwnPropertyDescriptor(globalThis.navigator, 'clipboard');
  const log = [], shown = new Set(), canvas = { focus() { doc.activeElement = canvas; } };
  if (framed) globalThis.top = {};
  if (writeText) {
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      configurable: true,
      value: { writeText: (text) => { log.push(['writeText', text]); return writeText === 'resolve' ? Promise.resolve() : Promise.reject(new Error('NotAllowedError')); } },
    });
  }
  doc.body = { appendChild: (el) => { shown.add(el); } };
  doc.activeElement = canvas;
  doc.createElement = (tag) => tag !== 'textarea' ? createElement(tag) : {
    value: '', style: {}, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    focus() { doc.activeElement = this; },
    select() { this.selected = true; },
    setSelectionRange() {},
    remove() { shown.delete(this); },
  };
  const b = { log, shown, command, refocused: () => doc.activeElement === canvas };
  doc.execCommand = (name) => {
    const box = doc.activeElement;
    log.push(['command', name, box.selected && shown.has(box) && box.attrs?.readonly === '' ? box.value : null]);
    return b.command;
  };
  try {
    await fn(b);
  } finally {
    doc.createElement = createElement;
    for (const key of ['body', 'execCommand', 'activeElement']) delete doc[key];
    if (clipboard) Object.defineProperty(globalThis.navigator, 'clipboard', clipboard);
    else delete globalThis.navigator.clipboard;
    delete globalThis.top;
  }
}

test('at the top of the page: the Clipboard API first; refused or missing, the copy command, and COPIED', async () => {
  for (const writeText of ['reject', null]) {
    const { s, a } = dailyScreen();
    await inBrowser({ writeText, command: true }, async (b) => {
      await copy(s, a);
      const why = writeText ? 'refused' : 'no Clipboard API';
      assert.match(s.copied ?? '', /^Forest Survivor · Daily /, `${why}: COPIED`);
      assert.equal(s.copyFailed, null, why);
      assert.deepEqual(b.log, [...(writeText ? [['writeText', s.copied]] : []), ['command', 'copy', s.copied]], `${why}: the line, selected in a read-only box on the page`);
      assert.equal(b.shown.size, 0, `${why}: the box taken away`);
      assert.ok(b.refocused(), `${why}: the focus back where it was`);
    });
  }
});

test('at the top of the page the Clipboard API taking it is all: no copy command', async () => {
  const { s, a } = dailyScreen();
  await inBrowser({ writeText: 'resolve', command: true }, async (b) => {
    await copy(s, a);
    assert.match(s.copied ?? '', /^Forest Survivor · Daily /);
    assert.deepEqual(b.log.map(([what]) => what), ['writeText']);
  });
});

test("in a frame (itch.io's) the copy command goes first; refused, the Clipboard API", async () => {
  for (const [command, writeText, tried] of [[true, 'reject', ['command']], [false, 'resolve', ['command', 'writeText']]]) {
    const { s, a } = dailyScreen();
    await inBrowser({ writeText, command, framed: true }, async (b) => {
      await copy(s, a);
      assert.match(s.copied ?? '', /^Forest Survivor · Daily /, 'COPIED');
      assert.deepEqual(b.log.map(([what]) => what), tried);
      assert.equal(b.log[0][2], s.copied, 'the line, selected in a read-only box on the page');
    });
  }
});

test('FAILED only when both ways fail, in a frame or not; a press after tries again', async () => {
  for (const framed of [false, true]) {
    const { s, a } = dailyScreen();
    await inBrowser({ writeText: 'reject', command: false, framed }, async (b) => {
      await copy(s, a);
      assert.equal(s.copied, null, `framed ${framed}`);
      assert.match(s.copyFailed ?? '', /^Forest Survivor · Daily /, `framed ${framed}: FAILED`);
      assert.equal(b.log.length, 2, 'both tried');
      assert.equal(b.shown.size, 0);
      b.command = true;
      await copy(s, a);
      assert.ok(s.copied, 'COPIED on a press that works');
      assert.equal(s.copyFailed, null);
    });
  }
});
