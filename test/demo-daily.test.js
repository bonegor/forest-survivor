// The free demo plays no Daily Night. The day's night is drawn from the full game's five-map
// ladder (data/daily.js), so on most days it falls on a map the demo has not, and at a run's end
// applyRun (shared/profile.js) refuses a demo run there as outside the demo, with all its gold,
// kills and finds. DEMO is fixed when a demo is built (tools/build-itch.mjs writes it into the
// copy's engine/build.js), so the demo's answer is asked of shared/demo.js demoChoiceFor with the
// flag handed in, and the title and RECORDS are drawn from a demo's copy of the modules (below)
// beside the full game's own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import '../tools/headless.mjs';
import { DEMO_MAPS, demoChoice, demoChoiceFor } from '../public/js/shared/demo.js';
import { dailyNight, dailyKey } from '../public/js/data/daily.js';
import { applyRun, defaultProfile } from '../public/js/shared/profile.js';

// A demo's copy of the game's modules in this process: a module asked for with DEMO_COPY at the
// end of its address asks for every module it imports the same way, and engine/build.js so asked
// for is the game's own with DEMO true, as a demo build's is. The full game's modules, asked for
// as ever, stay as they are.
const DEMO_COPY = '?demo';
const BUILD = new URL('../public/js/engine/build.js', import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    const r = next(specifier, context);
    const demo = context.parentURL?.endsWith(DEMO_COPY) && r.url.startsWith('file:') && !r.url.includes('?');
    return demo ? { ...r, url: r.url + DEMO_COPY } : r;
  },
  load(url, context, next) {
    if (url !== BUILD + DEMO_COPY) return next(url, context);
    return { format: 'module', shortCircuit: true, source: `export * from ${JSON.stringify(BUILD + '?game')};\nexport const DEMO = true;\n` };
  },
});

// The first day of December 2026 whose night is (or is not) on the demo's map.
const nightWhere = (onDemoMap) => {
  for (let d = 1; d <= 31; d++) {
    const n = dailyNight(`2026-12-${String(d).padStart(2, '0')}`);
    if (DEMO_MAPS.includes(n.map) === onDemoMap) return n;
  }
  return null;
};

test('a demo run drops a Daily Night left in the choice; the full game keeps it', () => {
  const night = nightWhere(false);
  assert.ok(night, 'a night on a map the demo has not');
  const choice = { hero: 'druid', mode: 'dungeon', map: 'hell', diff: 'medium', daily: night };
  const demo = demoChoiceFor(choice, true);
  assert.ok(!('daily' in demo), 'no daily in the demo');
  assert.deepEqual(demo, { hero: 'knight', mode: 's15', map: 'desert', diff: 'medium' }, 'and the rest as ever');
  assert.equal(choice.daily, night, 'the choice handed in is left as it was');
  // Not even a day on the demo's own map: the demo offers no Daily Night at all.
  const home = nightWhere(true);
  assert.ok(home, "a night on the demo's map");
  assert.ok(!('daily' in demoChoiceFor({ hero: 'archer', daily: home }, true)));
  assert.equal(demoChoiceFor({ hero: 'archer', daily: home }, true).hero, 'archer');
  // The full game keeps the choice as it is, and this checkout is the full game.
  assert.equal(demoChoiceFor(choice, false), choice);
  assert.equal(demoChoice(choice), choice);
});

// The screens of one copy of the modules (the full game's, or the demo's), on a stand-in app as
// test/daily.test.js has it, and one frame of a screen drawn.
async function menus(suffix) {
  const mod = (path) => import(new URL(`../public/js/${path}${suffix}`, import.meta.url).href);
  const [{ TitleScreen, RecordsScreen }, { UI }, { view }, { input }, { guardedGo }, { DEMO }, { buildSprites }] = await Promise.all(
    ['ui/screens.js', 'ui/ui.js', 'engine/view.js', 'engine/input.js', 'ui/flow.js', 'engine/build.js', 'engine/sprites.js'].map(mod));
  if (suffix) buildSprites(); // the full game's are built by tools/headless.mjs
  const ctx = document.createElement('canvas').getContext('2d'), uiCanvas = document.createElement('canvas');
  const app = (profile) => ({
    ui: new UI(), scene: { draw() {} }, store: { profile }, settings: {}, audioUnlocked: true, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
    went: [], go(name, params) { this.went.push([guardedGo(name, this.store, this.choice), params]); },
    startRun() {
      this.go('game', {});
      if (this.went.at(-1)[0] === 'game') this.started = { ...this.choice };
    },
  });
  const frame = (s, a, W = 640, H = 360) => {
    Object.assign(uiCanvas, { width: W, height: H });
    Object.assign(view, { ctx, uctx: ctx, ui: uiCanvas, W, H, S: 1, pxW: W, pxH: H });
    s.draw(ctx, W, H, 0.3);
    a.ui.lockT = 0;
    input.justDown.clear();
  };
  return { DEMO, TitleScreen, RecordsScreen, app, frame, input, ids: (a) => a.ui.items.map((i) => i.id) };
}
const full = await menus(''), demo = await menus(DEMO_COPY);

test('both editions take six cursed discs, but only the full game promises and grants Ea-nāṣir', async () => {
  for (const suffix of ['', DEMO_COPY]) {
    const { Game } = await import(`../public/js/game/game.js${suffix}`);
    const profile = await import(`../public/js/shared/profile.js${suffix}`);
    const p = profile.defaultProfile();
    const g = new Game({ hero: 'knight', mode: 's15', map: 'desert', diff: 'easy', meta: profile.metaBonuses(p), settings: {}, headless: true });
    g.inCrypt = {};
    for (let i = 0; i < 6; i++) assert.ok(g.infestCopper());
    assert.ok(g.banners.some(b => b.title === 'Poor Quality Copper · 6/6'));
    const contract = g.banners.find(b => b.title === 'The copper contract is complete');
    assert.equal(contract?.sub, suffix ? undefined : 'Win this run with all six to recruit Ea-nāṣir');
    g.inCrypt = null;
    g.time = 900;
    const won = profile.applyRun(p, g.runReport(true, false));
    assert.ok(won.ok);
    assert.equal(won.profile.heroes.includes('eanasir'), !suffix);
  }
});

// A save with a night won: the full game's title offers the Daily Night to it.
const won = () => applyRun(defaultProfile(), { mode: 's15', diff: 'easy', hero: 'knight', victory: true, time: 900, gold: 0 }).profile;

test("a demo build's title offers no Daily Night: no button, no mark, no line for today's night", () => {
  assert.equal(full.DEMO, false);
  assert.equal(demo.DEMO, true, "the demo's copy is built as a demo");
  for (const m of [full, demo]) {
    const a = m.app(won()), t = new m.TitleScreen();
    t.enter(a);m.frame(t, a);
    const offered = !m.DEMO;
    assert.equal(m.ids(a).includes('daily'), offered, `${m.DEMO ? 'demo' : 'full game'}: DAILY NIGHT button`);
    assert.equal(t.marks.daily?.key ?? null, offered ? dailyKey() : null, "today's night as news");
    assert.equal(t.dailyVia, offered ? 'daily' : null);
  }
});

test("a demo build's RECORDS shows the day's night with no PLAY", () => {
  for (const m of [full, demo]) {
    const a = m.app(won()), s = new m.RecordsScreen();
    s.enter(a, { tab: 'daily', from: 'daily' });m.frame(s, a);
    assert.equal(s.tab, 'daily');
    assert.equal(m.ids(a).includes('daily_play'), !m.DEMO, `${m.DEMO ? 'demo' : 'full game'}: PLAY`);
    a.ui.focusId = 'daily_play';m.input.justDown.add('Enter');m.frame(s, a);
    assert.equal(a.started?.daily?.key, m.DEMO ? undefined : dailyKey(), 'Enter starts the night only in the full game');
  }
});
