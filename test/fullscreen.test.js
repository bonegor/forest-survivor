import test from 'node:test';
import assert from 'node:assert/strict';
import { fullscreenState, toggleFullscreen } from '../public/js/engine/fullscreen.js';

function frame() {
  const calls = [];
  const win = { top: {}, screen: { width: 1366, height: 768 }, innerWidth: 960, innerHeight: 540 };
  const doc = {
    fullscreenEnabled: true,
    documentElement: { requestFullscreen() { calls.push('enter'); doc.fullscreenElement = this; } },
    exitFullscreen() { calls.push('leave'); this.fullscreenElement = null; },
  };
  return { win, doc, calls, toggle: () => toggleFullscreen(reason => calls.push(reason), doc, win) };
}

test('a portal can expand and restore an iframe without ever setting its fullscreenElement', async () => {
  const { win, doc, calls, toggle } = frame();
  Object.assign(win, { innerWidth: 1365, innerHeight: 768 });
  assert.equal(fullscreenState(doc, win), 'host');
  await toggle();
  assert.deepEqual(calls, ['host'], 'no nested fullscreen request');
  Object.assign(win, { innerWidth: 960, innerHeight: 540 });
  await toggle();
  Object.assign(win, { innerWidth: 1366, innerHeight: 768 });
  assert.equal(fullscreenState(doc, win), 'game', 'the game can still exit its own fullscreen');
  await toggle();
  assert.deepEqual(calls, ['host', 'enter', 'leave']);
});

test('a top-level page or a full-width banner can enter fullscreen', async () => {
  const { win, doc, calls, toggle } = frame();
  win.innerWidth = 1366;
  assert.equal(fullscreenState(doc, win), 'available');
  win.top = win;
  win.innerHeight = 768;
  await toggle();
  assert.deepEqual(calls, ['enter']);
});

test('a portal can fill the browser window even when the frame sees a different screen size', async () => {
  const { win, doc, calls, toggle } = frame();
  win.screen = { width: 800, height: 600 };
  Object.assign(win, { outerWidth: 1366, outerHeight: 768 });
  assert.equal(fullscreenState(doc, win), 'available');
  Object.assign(win, { innerWidth: 1366, innerHeight: 768 });
  await toggle();
  win.innerHeight = 540;
  await toggle();
  assert.deepEqual(calls, ['host', 'enter']);
});

test('a blocked or unavailable fullscreen control explains the failure and stays usable', async () => {
  const { win, doc, calls, toggle } = frame();
  doc.fullscreenEnabled = false;
  await toggle();
  doc.fullscreenEnabled = true;
  const enter = doc.documentElement.requestFullscreen;
  delete doc.documentElement.requestFullscreen;
  await toggle();
  doc.documentElement.requestFullscreen = async () => { throw new Error('denied'); };
  await toggle();
  doc.documentElement.requestFullscreen = enter;
  await toggle();
  assert.deepEqual(calls, ['blocked', 'blocked', 'blocked', 'enter']);
  assert.equal(fullscreenState(doc, win), 'game');
});
