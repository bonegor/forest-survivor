import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { loadSettings } from '../public/js/engine/storage.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { TitleScreen } from '../public/js/ui/screens.js';
import { UI } from '../public/js/ui/ui.js';
import { guardedScreen, guardedGo } from '../public/js/ui/flow.js';

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');
Object.assign(view, { ui: canvas, ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });
const saved = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: key => saved.delete(key),
} });

function titleApp(settings = {}, runs = 0) {
  return {
    ui: new UI(), audioUnlocked: true, scene: { draw() {} }, settings,
    choice: { hero: 'mage', mode: 'dungeon', diff: 'hard', nightmare: true, map: 'hell' },
    store: { profile: { ...defaultProfile(), runs } },
    visits: [],
    go(name) { this.screenName = name; this.visits.push(name); },
    startRun() {
      if (this.store.pendingRun) return this.go('spoils');
      this.go('game');
      this.battle = new GameScreen();
      this.battle.enter(this);
    },
  };
}

function pressPlay(app, focus = 'play') {
  const title = new TitleScreen();
  title.enter(app);
  title.draw(ctx, view.W, view.H, 0.4);
  assert.equal(app.ui.focusId, focus);
  assert.ok(!app.ui.items.some(item => item.id === 'prologue'), 'the title menu has no intro replay');
  input.justDown.add('Enter');
  try { title.draw(ctx, view.W, view.H, 1 / 60); }
  finally { input.endFrame(); }
}

test('Begin Adventure enters a fresh Normal Sunscorch battle and remembers starting it', () => {
  const app = titleApp();
  try {
    pressPlay(app);
    assert.deepEqual(app.visits, ['game']);
    const game = app.battle.game;
    assert.equal(game.player.id, 'knight');
    assert.equal(game.mode, 's15');
    assert.equal(game.map.id, 'desert');
    assert.equal(game.diffId, 'easy');
    assert.equal(game.nightmare, false);
    assert.equal(game.time, 0);
    assert.equal(game.player.level, 1);
    assert.equal(game.player.hp, game.player.maxHp);
    assert.equal(game.gold, 0);
    assert.equal(game.stats.gold, 0);
    assert.equal(app.store.profile.runs, 0);
    assert.equal(app.store.profile.gold, 0);
    assert.equal(app.settings.firstRunStarted, true);
    assert.equal(app.settings.map, 'desert');
    assert.ok(game.hints, 'the first battle has its normal gameplay hints');
    for (let frame = 0; frame < 180; frame++) game.update(1 / 60);
    assert.ok(game.enemies.some(e => e.type === 'scarab'), 'the Sunscorch horde is active');

    const reloaded = titleApp(loadSettings());
    assert.equal(reloaded.settings.firstRunStarted, true);
    assert.equal(reloaded.settings.map, 'desert');
    pressPlay(reloaded);
    assert.deepEqual(reloaded.visits, ['hero'], 'reloading before banking the first run opens hero selection');
  } finally {
    app.battle?.leave();
  }
});

test('pending spoils leave the first battle available after collection', () => {
  const app = titleApp();
  app.store.pendingRun = { id: 'pending' };
  pressPlay(app, 'spoils');
  assert.deepEqual(app.visits, ['spoils']);
  assert.ok(!app.settings.firstRunStarted);
  app.store.pendingRun = null;
  try {
    pressPlay(app);
    assert.deepEqual(app.visits, ['spoils', 'game']);
    assert.equal(app.settings.firstRunStarted, true);
  } finally {
    app.battle?.leave();
  }
});

test('deferred gear and recoverable runs replace the play row and reopen safely from the title', () => {
  for (const runs of [0, 1]) {
    const normal = titleApp({}, runs), normalTitle = new TitleScreen();
    normalTitle.enter(normal);
    normalTitle.draw(ctx, view.W, view.H, 0.4);
    const normalRows = normal.ui.items.map(({ id, x, y, w, h }) => ({ id, x, y, w, h }));
    assert.equal(normalRows[0].id, 'play');

    for (const field of ['pendingReveal', 'pendingRun']) {
      const app = titleApp({}, runs), receipt = { id: 'unclaimed-run', claims: 'unchanged-sealed-finds' };
      app.store[field] = receipt;
      app.store.profile.gold = 123;
      const before = JSON.stringify({ profile: app.store.profile, receipt, choice: app.choice, settings: app.settings });
      const title = new TitleScreen();
      title.enter(app, { focus: 'spoils' });
      title.draw(ctx, view.W, view.H, 0.4);
      assert.equal(app.ui.focusId, 'spoils', 'returning from gear focuses its resume action');
      const rows = app.ui.items.map(({ id, x, y, w, h }) => ({ id, x, y, w, h }));
      assert.deepEqual(rows, normalRows.map((row, i) => i ? row : { ...row, id: 'spoils' }), 'same menu height, positions and other actions');
      input.justDown.add('Enter');
      try { title.draw(ctx, view.W, view.H, 1 / 60); }
      finally { input.endFrame(); }
      assert.deepEqual(app.visits, ['spoils']);
      assert.equal(app.battle, undefined);
      assert.equal(JSON.stringify({ profile: app.store.profile, receipt: app.store[field], choice: app.choice, settings: app.settings }), before, 'resuming does not spend gold, decide gear or change run choices');

      app.store[field] = null;
      title.enter(app);
      title.draw(ctx, view.W, view.H, 0.4);
      assert.ok(app.ui.items.some(item => item.id === 'play'));
      assert.ok(!app.ui.items.some(item => item.id === 'spoils'), 'ordinary play returns after the receipt is resolved');
    }
  }
});

// The app's guard (main.js go, by ui/flow.js): a run not yet settled or revealed is dealt with on
// the spoils screen before a new run starts or the village opens, since the village trades the
// stash and the gold that settlement is about to change. This file's fake go cannot see main.js,
// so the rule itself is pinned.
test('a run still to settle or reveal sends a new run and the village to the spoils screen first', () => {
  for (const pending of [{ pendingRun: { id: 'r' } }, { pendingReveal: { id: 'r' } }]) {
    for (const name of ['game', 'village']) assert.equal(guardedScreen(name, pending), 'spoils', `${name} with ${Object.keys(pending)[0]}`);
    for (const name of ['hero', 'mode', 'title', 'spoils']) assert.equal(guardedScreen(name, pending), name, `${name} passes`);
  }
  for (const name of ['game', 'village', 'hero', 'mode']) assert.equal(guardedScreen(name, {}), name, `${name} with nothing pending`);
  assert.equal(guardedScreen('village', { pendingRun: null, pendingReveal: null }), 'village');
});

// A run turned away takes its Daily Night with it (main.js go, by ui/flow.js guardedGo): RECORDS'
// PLAY puts the day's night in the choice, and left there past the spoils and the village it
// started the next ordinary run as that night. A run let through keeps it for GameScreen.
test('a run sent to the spoils screen first drops a Daily Night from the choice', () => {
  const night = { key: '2026-12-06', map: 'frozen' };
  for (const pending of [{ pendingRun: { id: 'r' } }, { pendingReveal: { id: 'r' } }]) {
    const which = Object.keys(pending)[0], choice = { hero: 'knight', daily: night };
    assert.equal(guardedGo('game', pending, choice), 'spoils', which);
    assert.ok(!('daily' in choice), `${which}: no daily waiting`);
    assert.equal(choice.hero, 'knight', `${which}: the rest stays`);
    const kept = { hero: 'knight', daily: night };
    for (const name of ['village', 'title', 'records', 'spoils']) assert.equal(guardedGo(name, pending, kept), guardedScreen(name, pending), name);
    assert.equal(kept.daily, night, `${which}: only a run turned away drops it`);
  }
  const choice = { hero: 'knight', daily: night };
  assert.equal(guardedGo('game', {}, choice), 'game');
  assert.equal(choice.daily, night, 'nothing pending: the run takes it');
});

test('Start Run opens hero selection for returning players and legacy saves', () => {
  for (const app of [titleApp({ map: 'frozen' }, 1), titleApp({ prologueDone: true, map: 'frozen' })]) {
    pressPlay(app);
    assert.deepEqual(app.visits, ['hero']);
    assert.equal(app.battle, undefined);
    assert.equal(app.settings.map, 'frozen');
    assert.equal(app.choice.hero, 'mage');
  }
});
