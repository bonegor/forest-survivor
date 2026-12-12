// An erased save opens as a new player's does: Options' RESET PROGRESS, and the title's fresh start
// over a save it could not read, forget the settings' teaching with the rest, the village's welcome
// (villageSeen) and Ranked's word that it is always Elite (rankedNote) among it, saved so. Sound and
// display stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { OptionsScreen, TitleScreen } from '../public/js/ui/screens.js';
import { loadSettings, saveSettings } from '../public/js/engine/storage.js';
import { defaultProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d'), uiCanvas = document.createElement('canvas');
Object.assign(uiCanvas, { width: 480, height: 270 });
Object.assign(view, { ctx, uctx: ctx, ui: uiCanvas, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

// The browser's storage, for the settings and the run history the erase writes.
function withStorage(t) {
  const kept = new Map(), had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) },
  });
  t.after(() => { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage; });
}
// Settings as a player's are after some nights: the teaching all shown, the village seen, Ranked's
// note said, the sound turned down; kept in storage as such.
function playedSettings() {
  const s = { ...loadSettings(), music: 0.3, villageSeen: true, rankedNote: true, firstRunStarted: true, prologueDone: true, hints: { crypt: true }, hintsDone: true };
  saveSettings(s);
  return s;
}
function draw(s, a) {
  s.draw(ctx, 480, 270, 0.3);
  a.ui.lockT = 0;
  input.justDown.clear();
}
async function press(s, a, id) {
  a.ui.focusId = id;
  input.justDown.add('Enter');
  draw(s, a);
  for (let i = 0; i < 3; i++) await new Promise((resolve) => setTimeout(resolve, 0));
}
function forgotten(settings, how) {
  for (const k of ['villageSeen', 'rankedNote', 'firstRunStarted', 'prologueDone', 'hints', 'hintsDone']) assert.ok(!(k in settings), `${how}: ${k} forgotten`);
  const saved = loadSettings();
  assert.equal(saved.villageSeen, undefined, `${how}: saved without the village's welcome`);
  assert.equal(saved.rankedNote, false, `${how}: saved with Ranked's note still to say`);
  assert.equal(saved.music, 0.3, `${how}: the sound stays`);
}

test('RESET PROGRESS forgets the village welcome and the Ranked note, and saves that', async (t) => {
  withStorage(t);
  let resets = 0;
  const a = {
    ui: new UI(), scene: { draw() {} }, settings: playedSettings(), choice: { hero: 'knight', mode: 's15', diff: 'easy' }, go() {}, applySettings() {},
    store: { profile: defaultProfile(), mode: 'local', exportSave: () => 'save', reset: () => { resets++; return Promise.resolve(); } },
  };
  const s = new OptionsScreen();
  s.enter(a);
  draw(s, a);
  await press(s, a, 'o_reset');
  assert.equal(s.dialog?.title, 'Erase progress?');
  draw(s, a);
  await press(s, a, 'detail_reset');
  assert.equal(resets, 1);
  forgotten(a.settings, 'RESET PROGRESS');
});

test('a fresh start over a save the title could not read forgets them too', async (t) => {
  withStorage(t);
  const a = {
    ui: new UI(), scene: { draw() {} }, settings: playedSettings(), audioUnlocked: true, choice: { hero: 'knight', mode: 's15', diff: 'easy' }, go() {},
    store: { profile: defaultProfile(), mode: 'local', exportSave: () => 'save', unreadable: { profile: true }, startFresh() { this.unreadable = null; return Promise.resolve(); } },
  };
  const s = new TitleScreen();
  s.enter(a);
  draw(s, a);
  draw(s, a);
  assert.equal(a.ui.focusId, 'fresh', 'SAVE UNREADABLE offers START A NEW ADVENTURE');
  await press(s, a, 'fresh');
  forgotten(a.settings, 'a fresh start');
});
