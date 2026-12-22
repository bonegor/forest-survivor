// The Survival maps on the trial screen (the owner's, 28 October 2026: "the first one where we
// start is the desert map. From there on, we progress to the frozen map. From there on, we progress
// to our current forest map. And from there on, we progress to the demonic map"): a row of tabs
// under the trials while Survival is the trial chosen, each map open once a night is won on the one
// before it (shared/profile.js mo, mw). Moving along the row picks an open map and remembers it with
// the settings, the pointer's hover never does, a shut one says what opens it, and BEGIN plays the
// map the screen shows. The menu's backdrop draws each map's land behind it, the run reports its
// map, and the ladder's words name the maps.
import test from 'node:test';
import assert from 'node:assert/strict';

// The browser, as far as the settings need one: an address (not the debug one) and a cookie jar.
globalThis.location = { protocol: 'http:', hostname: 'localhost', search: '' };
const jar = new Map();
await import('../tools/headless.mjs');
Object.defineProperty(document, 'cookie', {
  configurable: true,
  get: () => [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
  set: (line) => {
    const [pair, ...attrs] = line.split(';');
    const i = pair.indexOf('='), name = pair.slice(0, i).trim();
    if (attrs.some((a) => a.trim() === 'Max-Age=0')) jar.delete(name);
    else jar.set(name, pair.slice(i + 1));
  },
});
const { ModeScreen, shownMap } = await import('../public/js/ui/screens.js');
const { GameScreen } = await import('../public/js/ui/gamescreen.js');
const { UI } = await import('../public/js/ui/ui.js');
const { unlockText, lockReason } = await import('../public/js/ui/ladder.js');
const { view } = await import('../public/js/engine/view.js');
const { input } = await import('../public/js/engine/input.js');
const { mulberry32 } = await import('../public/js/engine/util.js');
const { loadSettings, unlockEverything } = await import('../public/js/engine/storage.js');
const { defaultProfile, sanitizeProfile, applyRun } = await import('../public/js/shared/profile.js');
const { MAP_LADDER } = await import('../public/js/data/maps.js');
const { MenuScene } = await import('../public/js/ui/background.js');

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

const frame = (s, W = view.W, H = view.H) => {
  s.draw(ctx, W, H, 1 / 60);
  input.endFrame();
};
const item = (app, id) => app.ui.items.find((i) => i.id === id);
const click = (s, it) => {
  Object.assign(input.mouse, { x: it.x + 3, y: it.y + 3, clicked: true });
  frame(s);
};
// A key: the focus moves at the end of a frame; the row reads it, and picks, on the next.
const press = (s, key) => {
  input.justDown.add(key);
  frame(s);
  frame(s);
};
// A save with a night won on these maps, each on Normal.
const winning = (maps, p = defaultProfile()) => maps.reduce((q, map) => applyRun(q, { mode: 's15', map, diff: 'easy', hero: 'knight', victory: true, time: 900, gold: 0 }).profile, p);

// The trial screen as the game shows it, past its lock; the menu's backdrop keeps what it was asked
// to draw (scene.drawn). settings: what the settings already hold.
function trialScreen(profile = defaultProfile(), choice = {}, settings = {}, params = {}) {
  jar.clear();
  const app = {
    ui: new UI(), store: { profile }, settings: { ...loadSettings(), ...settings },
    scene: {
      draw(c, W, H, dt, o) {
        this.drawn = o;
      },
    },
    choice: { hero: 'knight', mode: 's15', diff: 'medium', nightmare: false, ...choice },
    go(name, args) {
      this.went = name;
      this.params = args;
    },
    startRun() {
      this.started = { ...this.choice };
    },
  };
  const s = new ModeScreen();
  s.enter(app, params);
  if (!app.went) for (let i = 0; i < 20; i++) frame(s);
  return { s, app };
}

test('a new save shows the desert, the only map open, under Survival; BEGIN plays it, nothing saved for it', () => {
  const { s, app } = trialScreen();
  const tabs = MAP_LADDER.map((m) => item(app, 'map_' + m.id));
  assert.ok(tabs.every(Boolean), 'a tab for each map, in the ladder\'s order');
  assert.deepEqual(tabs.map((t) => t.disabled), [false, true, true, true, true], 'the desert alone open');
  const card = item(app, 'm_s15');
  assert.ok(tabs.every((t) => t.y >= card.y + card.h), 'maps below the trials');
  assert.equal(item(app, 'd_easy'), undefined, 'difficulty is a separate step');
  assert.ok(Math.abs((tabs[0].x + tabs[4].x + tabs[4].w) / 2 - view.W / 2) <= 1, 'centred');
  assert.equal(app.scene.drawn.biome, 'desert', "the menu's land behind it");
  assert.equal(s.desc, MAP_LADDER[0].desc, 'its own words under the trials');
  assert.equal(app.choice.map, undefined, 'nothing chosen for coming here');
  click(s, item(app, 'next'));
  for (let i = 0; i < 20; i++) frame(s);
  click(s, item(app, 'begin'));
  assert.deepEqual(app.started, { hero: 'knight', mode: 's15', diff: 'medium', nightmare: false, map: 'desert' });
  assert.equal(loadSettings().map, undefined, 'nor saved');
});

// The owner's (23 October 2026): menus that "respect left, right, up, down". The maps are a row of
// choices like the trials and the difficulties: moving along it picks what it lands on.
test('moving along the row picks an open map and remembers it; a shut one says what opens it; the hover picks nothing', () => {
  const p = winning(['desert']);
  const { s, app } = trialScreen(p);
  assert.equal(shownMap(p), 'frozen', 'the last open on the ladder, the Darkwood still shut');
  app.ui.focusId = 'm_s15';
  press(s, 'ArrowDown');
  assert.equal(app.ui.focusId, 'map_frozen', 'down onto the map shown');
  assert.equal(app.choice.map, undefined, 'landing on it is no new pick');
  press(s, 'ArrowLeft');
  assert.deepEqual([app.ui.focusId, app.choice.map, loadSettings().map], ['map_desert', 'desert', 'desert'], 'picked, and remembered');
  assert.equal(s.desc, MAP_LADDER[0].desc);
  press(s, 'ArrowRight');
  press(s, 'ArrowRight');
  assert.deepEqual([app.ui.focusId, app.choice.map, loadSettings().map], ['map_meadow', 'frozen', 'frozen'], 'a shut one is in focus, not picked');
  assert.equal(s.desc, 'To unlock: Survive the night in the Frostfell');
  input.justDown.add('Enter');
  frame(s);
  assert.equal(app.choice.map, 'frozen', 'nor taken with Enter');
  // The pointer's hover only shows a map.
  const desert = item(app, 'map_desert');
  Object.assign(input.mouse, { x: desert.x + 3, y: desert.y + 3, moved: true });
  frame(s);
  frame(s);
  assert.deepEqual([app.ui.focusId, app.choice.map], ['map_desert', 'frozen']);
  // Up comes back to the trial chosen; down, through the map chosen, to the difficulty chosen.
  press(s, 'ArrowUp');
  assert.equal(app.ui.focusId, 'm_s15');
  press(s, 'ArrowDown');
  assert.equal(app.ui.focusId, 'map_frozen');
  press(s, 'ArrowDown');
  assert.equal(app.ui.focusId, 'next');
  assert.equal(app.choice.map, 'frozen', 'passing by changes nothing');
  // Along the trials, left and right go where they always have, never down onto the row's end tabs
  // (further out than the end trials' middles): past the last round to the first, past the first to
  // BACK in its corner (ui.js fallback), as before the maps.
  app.ui.focusId = 'm_ranked';
  press(s, 'ArrowRight');
  assert.equal(app.ui.focusId, 'm_s15');
  press(s, 'ArrowLeft');
  assert.equal(app.ui.focusId, 'back');
  assert.equal(app.choice.map, 'frozen', 'and no map picked on the way');
});

// MX-3 of the 22 November 2026 review: title to a run took seven Enters, two of them on the trial
// screen only moving a cursor (trial to NEXT, NEXT to the difficulties, then to BEGIN). Enter on an
// open trial or map now goes on to the second step, which opens on BEGIN once a run has been played
// (the difficulty chosen lit above it) and on the difficulties for a new save; a click still only
// picks (the pointer's hover picks nothing), and a first Ranked still shows its note first.
test('Enter on a trial or a map goes on to the challenge; BEGIN first once a run is played; a click only picks', () => {
  const fresh = trialScreen();
  fresh.app.ui.focusId = 'm_s15';frame(fresh.s);
  input.justDown.add('Enter');frame(fresh.s);
  assert.equal(fresh.s.step, 'difficulty', 'a new save: on to the second step');
  for (let i = 0; i < 20; i++) frame(fresh.s);
  assert.equal(fresh.app.ui.focusId, 'd_medium', 'on the difficulties, the one chosen');
  assert.equal(fresh.app.started, undefined);
  const { s, app } = trialScreen(winning(['desert']));
  app.ui.focusId = 'm_s15';frame(s);
  input.justDown.add('Enter');frame(s);
  assert.equal(s.step, 'difficulty');
  for (let i = 0; i < 20; i++) frame(s);
  assert.equal(app.ui.focusId, 'begin', 'a run behind it: on BEGIN');
  input.justDown.add('Enter');frame(s);
  assert.deepEqual(app.started, { hero: 'knight', mode: 's15', diff: 'medium', nightmare: false, map: 'frozen' }, 'five Enters from the title');
  const clicked = trialScreen(winning(['desert']));
  click(clicked.s, item(clicked.app, 'm_s15'));
  for (let i = 0; i < 20; i++) frame(clicked.s);
  assert.deepEqual([clicked.s.step, clicked.app.ui.focusId], ['destination', 'next'], 'a click picks, NEXT goes on');
  const map = trialScreen(winning(['desert']));
  map.app.ui.focusId = 'map_desert';frame(map.s);
  input.justDown.add('Enter');frame(map.s);
  assert.equal(map.s.step, 'difficulty', 'from a map too');
  assert.equal(map.app.choice.map, 'desert', 'the map in focus is the one played');
  // A first Ranked taken with Enter: its note first, the step kept.
  const ranked = trialScreen(unlockEverything(defaultProfile()), {}, { rankedNote: false });
  const card = item(ranked.app, 'm_ranked');
  Object.assign(input.mouse, { x: card.x + 3, y: card.y + 3, moved: true });frame(ranked.s);
  input.justDown.add('Enter');frame(ranked.s);
  assert.equal(ranked.s.dialog?.title, 'Always Elite');
  assert.equal(ranked.s.step, 'destination');
  Object.assign(input.mouse, { x: -1, y: -1 });
});

// Off the difficulties' ends too (the review of 28 October 2026): left from NORMAL and right from
// ELITE go up to the trial over them, as before the maps, never onto the row's end tabs (further out
// than the end difficulties' middles), whose focus would pick the Sunscorch or the Abyss.
test('difficulty changes leave the destination intact, and Back returns to its selection', () => {
  const { s, app } = trialScreen(winning(['desert', 'frozen', 'meadow', 'forest']), { diff: 'easy', map: 'frozen' });
  click(s, item(app, 'next'));
  for (let i = 0; i < 20; i++) frame(s);
  assert.equal(s.step, 'difficulty');
  assert.ok(!app.ui.items.some(i => i.id.startsWith('map_')));
  app.ui.focusId = 'd_easy';
  press(s, 'ArrowRight');press(s, 'ArrowRight');
  assert.equal(app.choice.diff, 'hard');assert.equal(app.choice.map, 'frozen');
  press(s, 'Escape');
  assert.equal(s.step, 'destination');assert.equal(app.choice.map, 'frozen');
});

test('a map chosen that has shut since falls back to the one shown; the Dungeon and Ranked show no row', () => {
  // After a fresh start the Frostfell chosen before is shut: the desert in its place, nothing saved.
  const fresh = trialScreen(defaultProfile(), { map: 'frozen' });
  assert.equal(fresh.app.choice.map, 'desert');
  assert.equal(loadSettings().map, undefined);
  // A save from before the maps, nothing chosen: the Darkwood, where all its nights were spent; BEGIN
  // leaves the choice without one (a run without a map is the Darkwood's).
  const old = trialScreen(sanitizeProfile({ v: 4, runs: 5, heroes: ['knight'] }));
  assert.equal(old.app.scene.drawn.biome, 'forest');
  click(old.s, item(old.app, 'next'));
  for (let i = 0; i < 20; i++) frame(old.s);
  click(old.s, item(old.app, 'begin'));
  assert.equal(old.app.started.map, undefined);
  for (const mode of ['dungeon', 'ranked']) {
    const { app } = trialScreen(unlockEverything(defaultProfile()), { mode }, { rankedNote: true });
    assert.equal(app.choice.mode, mode);
    assert.ok(!app.ui.items.some((i) => i.id.startsWith('map_')), `${mode}: no map row`);
    assert.equal(app.scene.drawn.biome, undefined, `${mode}: the menu's own night`);
  }
});

// An 854 x 480 window is 427 x 240 (an itch.io embed), a 1366 x 768 laptop 456 x 256, a phone held
// upright about 293 x 633 (engine/view.js). Normal's notes are the longest.
test('both destination and challenge steps fit short and portrait windows', () => {
  for (const [W, H] of [[480, 270], [456, 256], [427, 240], [293, 633], [240, 492], [240, 210]]) {
    const { s, app } = trialScreen(winning(['desert']), { diff: 'easy' });
    for (const step of ['destination', 'difficulty']) {
      s.step = step;frame(s, W, H);
      for (const it of app.ui.items) assert.ok(it.x >= 0 && it.y >= 0 && it.x + it.w <= W && it.y + it.h <= H, `${W}x${H} ${step}: ${it.id}`);
      assert.equal(app.ui.items.some(i => i.id.startsWith('map_')), step === 'destination');
      assert.equal(!!item(app, 'd_easy'), step === 'difficulty');
      if (step === 'destination') {
        const tiles = app.ui.items.filter(it => it.id.startsWith('map_'));
        assert.ok(tiles.every(it => it.h >= 30 && it.y + it.h + 12 <= item(app, 'next').y), 'room to inspect each map and read its description');
      } else if (W < 300 && H > W) {
        const music = item(app, 'combat_music');
        assert.ok(music.w >= 200 && music.y + music.h < item(app, 'begin').y, 'music gets its own full row on a phone');
      }
    }
  }
});

// BEGIN keeps one place as the trial or the difficulty changes (the review of 28 October 2026: under
// the map row it hopped up and down on a 1366 x 768 laptop, and in an 854 x 480 window the keys' line
// under it came and went with it, as that line is drawn only where BEGIN leaves it room).
test('BEGIN keeps one place whatever trial and difficulty are chosen', () => {
  for (const [W, H] of [[480, 270], [456, 256], [427, 240]]) {
    const ys = [];
    for (const choice of [{ diff: 'easy' }, { diff: 'medium' }, { diff: 'hard' }, { diff: 'hard', nightmare: true }, { mode: 'dungeon', diff: 'easy' }, { mode: 'ranked' }]) {
      const { s, app } = trialScreen(unlockEverything(defaultProfile()), choice, { rankedNote: true });
      s.step = 'difficulty';frame(s, W, H);
      ys.push(item(app, 'begin').y);
    }
    assert.equal(new Set(ys).size, 1, `${W} x ${H}: ${ys}`);
  }
});

// The menu's backdrop itself (ui/background.js MenuScene; the screens above draw a stand-in): the
// title's Darkwood, its campfire and all, then each map's land as the row is moved along and back,
// at each of those sizes. Every rectangle and picture of it, painted once or drawn each frame, goes
// where numbers put it (one at NaN draws nothing and says nothing: on a narrow screen a strip or the
// sun would just be gone), each land is built once for its size and kept, and a land the scene
// doesn't know is the Darkwood's.
test("the menu's backdrop: each map's land at every size, drawn where numbers put it, built once", () => {
  const astray = [];
  const watched = (c) => {
    const g = c.getContext('2d');
    for (const [name, from] of [['fillRect', 0], ['drawImage', 1]]) {
      g[name] = (...a) => {
        if (!a.slice(from).every(Number.isFinite)) astray.push(`${name}(${a.slice(from).join(', ')})`);
      };
    }
    return c;
  };
  const make = document.createElement;
  document.createElement = (tag) => watched(make(tag));
  try {
    for (const [W, H] of [[480, 270], [456, 256], [427, 240], [293, 633]]) {
      const scene = new MenuScene(), screen = document.createElement('canvas').getContext('2d'), kept = new Map(), at = `${W} x ${H}`;
      for (let f = 0; f < 30; f++) scene.draw(screen, W, H, 1 / 60);
      assert.equal(scene.look, 'forest', `${at}: the title's Darkwood`);
      assert.deepEqual(astray.splice(0), [], `${at}: the title`);
      for (const m of [...MAP_LADDER, ...MAP_LADDER]) {
        for (let f = 0; f < 30; f++) scene.draw(screen, W, H, 1 / 60, { campfire: false, biome: m.id });
        const s = scene.s, o = s.orb, where = `${at}, ${m.id}`;
        assert.equal(scene.look, m.id, `${where}: its own land`);
        if (kept.has(m.id)) assert.equal(s, kept.get(m.id), `${where}: kept, not built again`);
        kept.set(m.id, s);
        for (const c of [s.sky, ...s.layers.map((L) => L.c)]) assert.ok(c.width === W && c.height === H, `${where}: a strip ${c.width} x ${c.height}`);
        for (const A of s.aurora ?? []) assert.equal(A.c.width, W, `${where}: the aurora`);
        assert.ok([o.x, o.y, o.r, o.R].every(Number.isFinite), `${where}: the sun or moon at ${o.x}, ${o.y}, r ${o.r}, its halo ${o.R}`);
        assert.ok(s.stars.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), `${where}: the stars`);
        assert.ok((s.motes ?? []).every((d) => Number.isFinite(d.x) && Number.isFinite(d.y)), `${where}: what drifts`);
        assert.deepEqual(astray.splice(0), [], `${where}: drawn where numbers put it`);
      }
      scene.draw(screen, W, H, 1 / 60, { campfire: false, biome: 'toString' });
      assert.equal(scene.look, 'forest', `${at}: the Darkwood for a land it doesn't know`);
    }
  } finally {
    document.createElement = make;
  }
});

test("the ladder's words: the results tell a map opened, the row what opens one still shut", () => {
  assert.equal(unlockText('map:frozen'), 'The Frostfell is open!');
  assert.equal(unlockText('map:hell'), 'The Abyss is open!');
  assert.equal(unlockText('map:nope'), '');
  const p = defaultProfile();
  assert.equal(lockReason(p, 's15', 'knight', 'frozen'), 'Survive the night in the Sunscorch');
  assert.equal(lockReason(p, 's15', 'knight', 'hell'), 'Survive the night in the Darkwood');
  assert.equal(lockReason(p, 's15', 'knight', 'desert'), '', 'the first is never shut');
  assert.equal(lockReason(p, 's15', 'knight'), '', 'nor Survival itself');
});

test('a run is played on the map chosen, and its report names it', async () => {
  const sent = [];
  const store = {
    profile: unlockEverything(defaultProfile()),
    async submitRun(run) {
      sent.push(run);
      const r = applyRun(this.profile, run);
      this.profile = r.profile;
      return r.reward;
    },
  };
  const app = { ui: new UI(), settings: { numbers: false }, devHold: false, store, choice: { hero: 'knight', mode: 's15', diff: 'medium', map: 'frozen' } };
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(3);
  input.bot = { x: 0, y: 0 };
  const gs = new GameScreen();
  try {
    gs.enter(app);
    assert.equal(gs.game.map.id, 'frozen');
    gs.game.finish(false); // Quit Run
    gs.frame(1 / 60);
    input.endFrame();
    await new Promise((r) => setImmediate(r));
  } finally {
    gs.leave();
    Math.random = random;
    input.bot = bot;
  }
  assert.equal(gs.overlay?.res?.map, 'frozen', 'the result');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].map, 'frozen', 'and the report');
  assert.ok(store.profile.runs === 1, 'taken');
});

// ME-6 (22 November 2026): the Challenge step's map line says what a first win on the difficulty
// chosen pays, or that it has been won on it; in what room the screen has.
test("the challenge's map line tells a first win's bounty, or the night won on that difficulty", () => {
  for (const [W, H] of [[480, 270], [293, 633]]) {
    const empty = trialScreen(defaultProfile(), { diff: 'medium' });
    empty.s.step = 'difficulty';
    frame(empty.s, W, H);
    assert.match(empty.s.mapLine, /^The Sunscorch · \{(first win on Veteran: \+500 gold|\+500 first win)\}$/, `${W}x${H}: ${empty.s.mapLine}`);
    const won = trialScreen(winning(['desert']), { diff: 'easy', map: 'desert' });
    won.s.step = 'difficulty';
    frame(won.s, W, H);
    assert.equal(won.s.mapLine, 'The Sunscorch · won on Normal', `${W}x${H}`);
  }
});

test('east chooses only a Survival map, then the challenge, then Back returns by way of the maps', () => {
  const { s, app } = trialScreen(winning(['desert']), { mode: 'dungeon', map: 'frozen' }, {}, { gate: 'east' });
  assert.equal(app.choice.mode, 's15');
  assert.equal(s.step, 'destination');
  assert.equal(app.ui.focusId, 'map_frozen');
  assert.ok(!app.ui.items.some(i => i.id.startsWith('m_')));
  press(s, 'Enter');
  assert.equal(s.step, 'difficulty');
  assert.equal(app.ui.focusId, 'begin');
  for (let i = 0; i < 20; i++) frame(s);
  press(s, 'Escape');
  assert.equal(s.step, 'destination');
  assert.equal(app.ui.focusId, 'map_frozen');
  for (let i = 0; i < 20; i++) frame(s);
  press(s, 'Escape');
  assert.equal(app.went, 'village');
  assert.deepEqual(app.params, { atGate: true });
  assert.equal(app.started, undefined);
});

test('each unlocked gate keeps its own mode and the first west visit needs separate acknowledgement', () => {
  for (const [gate, mode] of [['north', 'dungeon'], ['west', 'ranked']]) {
    const { s, app } = trialScreen(unlockEverything(defaultProfile()), {}, { rankedNote: false }, { gate });
    assert.equal(s.step, 'difficulty');
    assert.equal(app.choice.mode, mode);
    if (gate === 'west') {
      assert.equal(s.dialog?.title, 'Always Elite');
      assert.equal(s.dialog.closeLabel, 'CONTINUE');
      assert.equal(app.ui.focusId, 'detail_close');
      press(s, 'Enter');
      for (let i = 0; i < 20; i++) frame(s);
      assert.equal(app.started, undefined);
      assert.ok(!item(app, 'd_easy') && !item(app, 'nightmare'));
    }
    assert.ok(!app.ui.items.some(i => i.id.startsWith('m_') || i.id.startsWith('map_')));
    assert.equal(app.ui.focusId, 'begin');
    press(s, 'Escape');
    assert.equal(app.went, 'village');
    assert.deepEqual(app.params, { atGate: true });
    const retry = trialScreen(app.store.profile, { mode: 's15' }, app.settings, { gate, again: true });
    assert.equal(retry.s.dialog, undefined);
    press(retry.s, 'Enter');
    assert.equal(retry.app.started.mode, mode);
  }
  for (const gate of ['north', 'west']) {
    const { app } = trialScreen(defaultProfile(), {}, {}, { gate });
    assert.equal(app.went, 'village', 'a stale gate after changing saves cannot start a different trial');
    assert.equal(app.started, undefined);
  }
});

test('an active gate never creates an offscreen control or overlapping hit targets', () => {
  const p = unlockEverything(defaultProfile());
  for (const gate of ['east', 'north', 'west']) {
    const { s, app } = trialScreen(p, {}, { rankedNote: true }, { gate });
    for (const [W, H] of [[228, 172], [240, 210], [260, 563], [320, 420], [427, 240], [456, 256], [480, 270], [854, 480]]) {
      for (const step of gate === 'east' ? ['destination', 'difficulty'] : ['difficulty']) {
        s.step = step;
        frame(s, W, H);
        const items = app.ui.items;
        for (const [i, a] of items.entries()) {
          const note = W + ' x ' + H + ' ' + gate + ' ' + step + ' ' + a.id;
          assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H, note);
          for (const b of items.slice(i + 1)) {
            assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
              note + ' clear of ' + b.id);
          }
        }
      }
    }
  }
});

test('switching Oath of Iron refreshes the upgrade suggestion before starting and never affects Unlimited Survival', () => {
  const p = unlockEverything(defaultProfile());
  p.up.armor = 4;
  const { s, app } = trialScreen(p, { diff: 'hard', oaths: [] }, {}, { gate: 'east', again: true });
  const armor = s.prep.armor;
  assert.ok(armor >= 4);
  app.choice.oaths.push('iron');
  frame(s);
  assert.equal(s.prep.armor, 0);
  assert.ok(!s.prep.order.includes('armor'));
  app.choice.oaths.length = 0;
  frame(s);
  assert.equal(s.prep.armor, armor);
  const west = trialScreen(p, { oaths: ['iron'] }, { rankedNote: true }, { gate: 'west' });
  assert.equal(west.s.prep.armor, armor);
});

test('phone challenge controls use spare space without moving Begin between difficulties or covering Back', () => {
  const { S, dpr, safe } = view, device = input.device;
  input.device = 'touch';
  try {
    const p = unlockEverything(defaultProfile());
    for (const [w, h, scale, ratio, notch, bar] of [[568, 320, 2, 2, 0, 0], [633, 293, 4, 3, 32, 16],
      [293, 633, 4, 3, 0, 26], [320, 568, 2, 2, 0, 0], [240, 494, 3, 2, 0, 20], [480, 240, 3, 2, 20, 0],
      [383, 240, 2, 1.5, 33, 15], [240, 327, 2, 1.5, 0, 26], [319, 225, 2, 1.25, 28, 13]]) {
      Object.assign(view, { S: scale, dpr: ratio, safe: { left: notch, right: notch, bottom: bar } });
      for (const gate of ['east', 'north', 'west']) {
        const { s, app } = trialScreen(p, {}, { rankedNote: true }, { gate });
        let begin;
        for (const step of gate === 'east' ? ['destination', 'difficulty'] : ['difficulty']) {
          s.step = step;
          for (const diff of ['easy', 'medium', 'hard']) {
            app.choice.diff = diff;
            frame(s, w, h);
            const items = app.ui.items;
            for (const [i, a] of items.entries()) {
              const note = `${w} x ${h} ${gate} ${step} ${diff} ${a.id}`;
              assert.ok(a.x >= notch && a.y >= 0 && a.x + a.w <= w - notch && a.y + a.h <= h - bar, note);
              if (w >= 420 || h >= 480) {
                assert.ok(a.h * scale / ratio >= (h <= 240 ? 36 : 38), note + ' height ' + a.h);
              }
              for (const b of items.slice(i + 1)) {
                assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y,
                  note + ' clear of ' + b.id);
              }
            }
            if (step === 'difficulty') {
              const b = item(app, 'begin'), rect = [b.x, b.y, b.w, b.h];
              begin ??= rect;
              assert.deepEqual(rect, begin);
            }
          }
        }
      }
    }
  } finally { Object.assign(view, { S, dpr, safe }); input.device = device; }
});
