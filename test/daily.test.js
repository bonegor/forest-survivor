// The Daily Night (G5 of the 21 November 2026 gameplay review; data/daily.js): one Survival night a
// day, the same for everyone (its map, Veteran, two oaths and its seed), the first try counted and
// kept with the days played in a row, and its result a line to paste.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { PROGRESS } from '../public/js/shared/progress.js';
import { OATH_IDS } from '../public/js/data/oaths.js';
import { dailyKey, dailyNight, dailyDate, dailyLine, recordDaily, dailyOpen } from '../public/js/data/daily.js';
import { TitleScreen, RecordsScreen } from '../public/js/ui/screens.js';
import { GameScreen, PauseOverlay } from '../public/js/ui/gamescreen.js';
import { textCanvas } from '../public/js/engine/font.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { applyRun } from '../public/js/shared/profile.js';
import { guardedGo } from '../public/js/ui/flow.js';

test("a day's night is the same for everyone that day, and the days differ", () => {
  assert.equal(dailyKey(Date.UTC(2026, 10, 21, 23, 59)), '2026-11-21', 'by the date in UTC');
  const a = dailyNight('2026-11-21'), b = dailyNight('2026-11-21');
  assert.deepEqual(a, b);
  assert.ok(PROGRESS.mapLadder.includes(a.map));
  assert.equal(a.diff, 'medium');
  assert.equal(a.oaths.length, 2);
  assert.ok(a.oaths.every((id) => OATH_IDS.includes(id)) && a.oaths[0] !== a.oaths[1]);
  assert.ok(Number.isInteger(a.seed) && a.seed >= 0);
  const maps = new Set(), seeds = new Set();
  for (let d = 1; d <= 30; d++) {
    const n = dailyNight(`2026-12-${String(d).padStart(2, '0')}`);
    maps.add(n.map);
    seeds.add(n.seed);
  }
  assert.ok(maps.size >= 3, 'the maps change from day to day');
  assert.equal(seeds.size, 30);
  assert.equal(dailyDate('2026-11-21'), '21 Nov 2026');
});

test('the first try a day counts, with the days played in a row; the rest are practice', () => {
  const settings = {};
  const run = (key, o = {}) => recordDaily(settings, { daily: key, hero: 'knight', map: 'frozen', oaths: ['iron', 'dark'], time: 400, bosses: 1, kills: 900, ...o });
  assert.equal(recordDaily(settings, { daily: null }), null, 'not a daily night');
  assert.deepEqual(run('2026-11-21'), { counted: true, streak: 1 });
  assert.deepEqual(run('2026-11-21', { victory: true, time: 900 }), { counted: false });
  assert.equal(settings.daily.time, 400, 'the first stands');
  assert.deepEqual(run('2026-11-22'), { counted: true, streak: 2 });
  assert.deepEqual(run('2026-11-24'), { counted: true, streak: 1 }, 'a day missed starts again');
  const line = dailyLine(settings.daily, 'The Frostfell', 'Sir Aldric');
  assert.equal(line, 'Forest Survivor · Daily 24 Nov 2026 · The Frostfell · Oaths 3 · Sir Aldric · fell at 6:40 · 1 boss · 900 kills');
});

test("a try quit is shared as left, one lost as fell and one won as DAWN; QUIT RUN says when the try counts", () => {
  const line = (o) => {
    const settings = {};
    recordDaily(settings, { daily: '2026-11-21', hero: 'knight', map: 'frozen', oaths: [], time: 4.6, bosses: 0, kills: 12, ...o });
    return dailyLine(settings.daily, 'The Frostfell', 'Knight');
  };
  assert.equal(line({ victory: false, died: false }), 'Forest Survivor · Daily 21 Nov 2026 · The Frostfell · Oaths 0 · Knight · left at 0:04 · 0 bosses · 12 kills');
  assert.match(line({ victory: false, died: true }), / · fell at 0:04 · /);
  assert.match(line({ victory: true, died: false, time: 900 }), / · DAWN · /);
  // The pause's word once QUIT RUN is armed: on the day's first try, that it is the one that counts.
  const note = (settings, daily) => {
    const old = Math.random;
    Math.random = mulberry32(5);
    try {
      const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, daily });
      const gs = new GameScreen();
      gs.app = { ui: new UI(), settings, devHold: false, store: {} };
      gs.game = g;
      g.state = 'paused';
      const pause = new PauseOverlay(gs);
      gs.app.ui.focusId = 'quit';
      pause.confirm = true;
      const calls = [];
      pause.draw(new Proxy({}, { get: (t, k) => (...a) => calls.push([k, ...a]), set: () => true }), 480, 270, 0.1);
      const help = gs.app.ui.items.find(it => it.id === 'quit').help;
      if (daily && settings.daily?.key !== daily) assert.match(help, /today's attempt/);
      else assert.match(help, /can't resume/);
      const said = ["Quitting ends today's Daily Night: this try counts.", 'Quitting ends the run. The gold you found is kept.'];
      return said.find((s) => calls.some((c) => c[0] === 'drawImage' && c[1] === textCanvas(s, '#c0cbdc')));
    } finally {
      Math.random = old;
    }
  };
  const c2d = document.createElement('canvas').getContext('2d');
  Object.assign(view, { ctx: c2d, uctx: c2d, W: 480, H: 270, S: 1 });
  assert.equal(note({}, '2026-11-21'), "Quitting ends today's Daily Night: this try counts.");
  assert.equal(note({ daily: { key: '2026-11-20' } }, '2026-11-21'), "Quitting ends today's Daily Night: this try counts.", "yesterday's try kept");
  assert.equal(note({ daily: { key: '2026-11-21' } }, '2026-11-21'), 'Quitting ends the run. The gold you found is kept.', 'practice');
  assert.equal(note({}, undefined), 'Quitting ends the run. The gold you found is kept.', 'not a daily night');
});

test("a daily night plays on its own seed and says which day it is; any other on a seed rolled", () => {
  const make = (o) => {
    const old = Math.random, bot = input.bot;
    Math.random = mulberry32(5);
    try {
      input.bot = { x: 0, y: 0 };
      return new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false, ...o });
    } finally {
      input.bot = bot;
      Math.random = old;
    }
  };
  const night = dailyNight('2026-11-21');
  const plain = make({ map: night.map }), daily = make({ seed: night.seed, daily: night.key, map: night.map, oaths: night.oaths, diff: night.diff });
  assert.equal(daily.seed, night.seed);
  assert.notEqual(plain.seed, night.seed);
  assert.equal(daily.daily, '2026-11-21');
  assert.equal(plain.daily, null);
  assert.deepEqual(daily.oath.ids, night.oaths);
});

test("today's night is open until its first try is kept", () => {
  const now = Date.UTC(2026, 10, 23, 12);
  assert.equal(dailyOpen({}, now), true);
  assert.equal(dailyOpen(undefined, now), true);
  assert.equal(dailyOpen({ daily: 'x' }, now), true, 'a stray value is no try');
  assert.equal(dailyOpen({ daily: { key: '2026-11-22' } }, now), true, "yesterday's");
  assert.equal(dailyOpen({ daily: { key: '2026-11-23' } }, now), false);
});

// The title's way in (MX-5, ME-7 and MO-9 of the 22 November 2026 review): the Daily Night was found
// only in RECORDS' fourth tab. Once a night has been won, the title has a DAILY NIGHT button under
// UPGRADES where a seventh row stands clear of the campfire, else RECORDS carries its mark and opens
// on it; the mark (blue, NEW) stays while today's is unplayed and its tab not yet looked at.
const ctx = document.createElement('canvas').getContext('2d'), uiCanvas = document.createElement('canvas');
const won = () => applyRun(defaultProfile(), { mode: 's15', diff: 'easy', hero: 'knight', victory: true, time: 900, gold: 0 }).profile;
// go and startRun as main.js app has them: every screen asked for through guardedGo (ui/flow.js), and
// a run started only where that lets it open.
function menuApp(profile, settings = {}) {
  return {
    ui: new UI(), scene: { draw() {} }, store: { profile }, settings, audioUnlocked: true, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
    went: [], go(name, params) { this.went.push([guardedGo(name, this.store, this.choice), params]); },
    startRun() {
      this.go('game', {});
      if (this.went.at(-1)[0] === 'game') this.started = { ...this.choice };
    },
  };
}
function frame(s, a, W, H) {
  Object.assign(uiCanvas, { width: W, height: H });
  Object.assign(view, { ctx, uctx: ctx, ui: uiCanvas, W, H, S: 1, pxW: W, pxH: H });
  s.draw(ctx, W, H, 0.3);
  a.ui.lockT = 0;
  input.justDown.clear();
}
const ids = (a) => a.ui.items.map((i) => i.id);
const { campTop } = await import('../public/js/ui/background.js');

test('the title: DAILY NIGHT once a night is won, where it fits; else RECORDS carries its mark and leads to it', () => {
  const fresh = menuApp(defaultProfile()), t0 = new TitleScreen();
  t0.enter(fresh);frame(t0, fresh, 640, 360);
  assert.ok(!ids(fresh).includes('daily'), 'not for a save without a win');
  assert.equal(t0.dailyVia, null);
  t0.pick('records');assert.deepEqual(fresh.went.at(-1), ['records', {}]);
  for (const [W, H, button] of [[640, 360, true], [480, 270, true], [456, 256, false], [427, 240, false]]) {
    const a = menuApp(won()), t = new TitleScreen();
    t.enter(a);frame(t, a, W, H);
    assert.equal(ids(a).includes('daily'), button, `${W}x${H}`);
    for (const it of a.ui.items) assert.ok(!button || it.y + it.h <= campTop(H) - 2, `${W}x${H}: ${it.id} clear of the campfire`);
    assert.equal(t.marks.daily?.key, dailyKey(), "today's night is news");
    assert.equal(t.dailyVia, button ? 'daily' : 'records');
    if (button) {
      assert.deepEqual(ids(a).slice(0, 3), ['play', 'armory', 'daily'], 'under UPGRADES');
      t.pick('daily');assert.deepEqual(a.went.at(-1), ['records', { tab: 'daily', from: 'daily' }]);
      t.pick('records');assert.deepEqual(a.went.at(-1), ['records', {}]);
    } else {
      t.pick('records');assert.deepEqual(a.went.at(-1), ['records', { tab: 'daily' }], 'the mark leads to what is new');
    }
  }
  // Played today: the button stays, the mark goes, and RECORDS opens as ever.
  const played = menuApp(won(), { daily: { key: dailyKey() } }), t = new TitleScreen();
  t.enter(played);frame(t, played, 456, 256);
  assert.equal(t.marks.daily, null);
  assert.equal(t.dailyVia, null);
  t.pick('records');assert.deepEqual(played.went.at(-1), ['records', {}]);
});

test("RECORDS on DAILY: PLAY in focus, a hero of the save's own, and the title's mark put out once seen", () => {
  const p = won();p.heroes = ['knight', 'archer'];
  const a = menuApp(p), s = new RecordsScreen();
  a.choice.hero = 'mage'; // not this save's
  s.enter(a, { tab: 'daily', from: 'daily' });frame(s, a, 480, 270);
  assert.equal(s.tab, 'daily');
  assert.equal(a.ui.focusId, 'daily_play', 'past the lock, the press that came here starts nothing');
  assert.equal(a.choice.hero, 'knight', 'one of its own heroes');
  a.ui.focusId = 'daily_hero';frame(s, a, 480, 270);
  input.justDown.add('ArrowRight');frame(s, a, 480, 270);assert.equal(a.choice.hero, 'archer');
  input.justDown.add('ArrowRight');frame(s, a, 480, 270);assert.equal(a.choice.hero, 'knight', 'round again');
  a.ui.focusId = 'daily_play';input.justDown.add('Enter');frame(s, a, 480, 270);
  assert.deepEqual([a.started?.mode, a.started?.daily?.key, a.started?.hero], ['s15', dailyKey(), 'knight']);
  input.justDown.add('Escape');frame(s, a, 480, 270);
  assert.deepEqual(a.went.at(-1), ['title', { focus: 'daily' }], 'back onto the button it came from');
  // With one hero there is nothing to choose; opened bare, or asked for a tab it has not, OVERVIEW.
  const one = menuApp({ ...won(), heroes: ['knight'] }), r = new RecordsScreen();
  r.enter(one, { tab: 'daily' });frame(r, one, 480, 270);
  assert.ok(!ids(one).includes('daily_hero'));
  for (const params of [undefined, { tab: 'nonsense' }]) {
    const q = new RecordsScreen();q.enter(one, params);assert.equal(q.tab, 'overview');
  }
  // The tab looked at, the title's mark is out for this visit; the button stays.
  const b = menuApp(won()), t = new TitleScreen();
  t.enter(b);frame(t, b, 480, 270);
  assert.equal(t.marks.daily, null);
  assert.ok(ids(b).includes('daily'));
});

// PLAY with a run still to settle or reveal: the spoils screen first, and the day's night is not
// left in the choice, where after the spoils and the village it started the next ordinary run as
// that night (Veteran on its map, oaths and seed) and was counted as the day's try.
test("RECORDS on DAILY: PLAY with a receipt pending goes to the spoils and leaves no daily in the choice", () => {
  for (const field of ['pendingRun', 'pendingReveal']) {
    const a = menuApp(won()), s = new RecordsScreen();
    a.store[field] = { id: 'r' };
    s.enter(a, { tab: 'daily', from: 'daily' });frame(s, a, 480, 270);
    a.ui.focusId = 'daily_play';input.justDown.add('Enter');frame(s, a, 480, 270);
    assert.ok(!('daily' in a.choice), `${field}: no daily waiting`);
    assert.equal(a.started, undefined, `${field}: no run`);
    assert.equal(a.went.at(-1)?.[0], 'spoils', field);
  }
  // Nothing pending, PLAY starts the day's night as ever.
  const a = menuApp(won()), s = new RecordsScreen();
  s.enter(a, { tab: 'daily' });frame(s, a, 480, 270);
  a.ui.focusId = 'daily_play';input.justDown.add('Enter');frame(s, a, 480, 270);
  assert.equal(a.started?.daily?.key, dailyKey());
  assert.ok(!a.went.some(([name]) => name === 'spoils'));
});
