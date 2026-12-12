// The sleeping title (TAP TO BEGIN, CLICK OR PRESS ANY KEY) wakes on the first press, and that press
// is spent there: a finger or mouse button held past the menu's lock and lifted over a button of the
// menu that has come up under it presses nothing. The next press is the menu's.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input, initInput } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { TitleScreen } from '../public/js/ui/screens.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { textCanvas } from '../public/js/engine/font.js';

const W = 480, H = 270;
const ctx = document.createElement('canvas').getContext('2d'), uiCanvas = document.createElement('canvas');
Object.assign(uiCanvas, { width: W, height: H });
// The canvas fills a 480×270 page at scale 1: a pointer's page position is its UI position.
Object.assign(view, { ctx, uctx: ctx, ui: uiCanvas, W, H, S: 1, pxW: W, pxH: H, canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) } });

// The input layer's own handlers, on a stand-in canvas and window (the mouse button lifts on the
// window). The window stays for the wake, whose audio start looks for an AudioContext on it.
const onCanvas = {}, onWindow = {};
const hadWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
globalThis.window = { addEventListener: (type, fn) => { onWindow[type] = fn; } };
initInput({ addEventListener: (type, fn) => { onCanvas[type] = fn; }, focus() {} });
test.after(() => { if (hadWindow) Object.defineProperty(globalThis, 'window', hadWindow); else delete globalThis.window; });

const touch = (type, x, y) => onCanvas[type]({ preventDefault() {}, changedTouches: [{ identifier: 1, clientX: x, clientY: y }], touches: [] });
const mouseDown = (x, y) => onCanvas.mousedown({ button: 0, clientX: x, clientY: y });
const mouseUp = () => onWindow.mouseup({ button: 0 });

// A fresh save's title, asleep until a press; where a screen was asked for, in `went`.
function titleApp(awake = false) {
  return {
    ui: new UI(), scene: { draw() {} }, settings: {}, audioUnlocked: awake, went: [],
    choice: { hero: 'knight', mode: 's15', diff: 'easy' }, store: { profile: defaultProfile() },
    go(name) { this.went.push(name); },
    startRun() { this.went.push('game'); },
  };
}
// A frame as the game's loop runs one: the screen drawn, then the frame's presses forgotten.
function frames(s, n = 1) {
  for (let i = 0; i < n; i++) {
    s.draw(ctx, W, H, 1 / 60);
    input.endFrame();
  }
}
// Where BEGIN ADVENTURE stands once the title is awake.
function beginAt() {
  const a = titleApp(true), s = new TitleScreen();
  s.enter(a);
  frames(s);
  const it = a.ui.items.find((i) => i.id === 'play');
  assert.ok(it, 'BEGIN ADVENTURE on the awake title');
  return [it.x + it.w / 2, it.y + it.h / 2];
}

test('the title shows the best run toward the next recruit, then asks for a fresh run once that time is met', () => {
  for (const [seconds, tail] of [[150, '· Best 02:30'], [730, 'next run']]) {
    const app = titleApp(true), s = new TitleScreen();
    Object.assign(app.store.profile, { runs: 2, heroes: ['knight', 'archer'], bt: { knight: 60, archer: seconds } });
    s.enter(app);
    const images = new Set(), bars = [];
    const watched = new Proxy(ctx, { get(t, k) {
      if (k === 'drawImage') return img => images.add(img);
      if (k === 'fillRect') return (x, y, w, h) => { if (h === 3) bars.push([t.fillStyle, w]); };
      return t[k];
    } });
    s.draw(watched, W, H, 0.1);
    assert.ok(images.has(textCanvas(`Recruit Sorcerer · Survive 05:00 ${tail}`, '#fee761')));
    const width = bars.find(([color]) => color === '#52394a')[1];
    assert.equal(bars.find(([color]) => color === '#feae34')[1], seconds < 300 ? width / 2 : 0);
    const rects = () => app.ui.items.map(({ x, y, w, h }) => [x, y, w, h]);
    const first = rects();
    s.draw(ctx, W, H, 1);
    assert.deepEqual(rects(), first, 'the floating logo leaves the menu hit areas steady');
  }
});

for (const [device, press, lift] of [['finger', (x, y) => touch('touchstart', x, y), (x, y) => touch('touchend', x, y)], ['mouse', mouseDown, mouseUp]]) {
  test(`a ${device} held on the sleeping title and lifted over BEGIN ADVENTURE only wakes it`, () => {
    const [x, y] = beginAt();
    const a = titleApp(), s = new TitleScreen();
    try {
      s.enter(a);
      frames(s, 3);
      assert.equal(s.ready, false, 'asleep until a press');
      press(x, y);
      frames(s);
      assert.equal(s.ready, true, 'the press woke it');
      assert.equal(a.audioUnlocked, true);
      frames(s, 30); // held for half a second, past the menu's lock
      assert.ok(a.ui.items.some((i) => i.id === 'play'), 'the menu stands under the press');
      lift(x, y);
      frames(s, 3);
      assert.deepEqual(a.went, [], 'the lift pressed nothing');
      // The next press on the same spot is the menu's.
      press(x, y);
      frames(s);
      lift(x, y);
      frames(s);
      assert.deepEqual(a.went, ['game'], 'a press of its own begins the adventure');
    } finally {
      input.releaseTouches();
      input.mouse.down = false;
      input.endFrame();
    }
  });
}
