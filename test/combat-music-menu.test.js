// Exercise the actual pre-run dropdown together with trial selection and saved settings.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { protocol: 'http:', hostname: 'localhost', search: '' };
const kept = new Map(), cookies = new Map(), writes = [];
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, value) => { writes.push(key); kept.set(key, String(value)); },
  removeItem: (key) => kept.delete(key),
} });
await import('../tools/headless.mjs');
Object.defineProperty(document, 'cookie', {
  configurable: true,
  get: () => [...cookies].map(([key, value]) => `${key}=${value}`).join('; '),
  set: (line) => {
    const [pair, ...attrs] = line.split(';'), equal = pair.indexOf('='), key = pair.slice(0, equal).trim();
    if (attrs.some((value) => value.trim() === 'Max-Age=0')) cookies.delete(key);
    else cookies.set(key, pair.slice(equal + 1));
  },
});
const { ModeScreen } = await import('../public/js/ui/screens.js');
const { UI } = await import('../public/js/ui/ui.js');
const { view } = await import('../public/js/engine/view.js');
const { input } = await import('../public/js/engine/input.js');
const { loadSettings, saveSettings } = await import('../public/js/engine/storage.js');
const { defaultProfile } = await import('../public/js/shared/profile.js');
const { LONG_COMBAT_TRACKS, DEFAULT_MUSIC, CLASSIC_MUSIC, WATCHFIRE_MUSIC, musicTracksForRole } = await import('../public/js/engine/combat-music.js');
const { musicState } = await import('../public/js/engine/audio.js');
const BATTLE = musicTracksForRole('battle'), DEFAULT_BATTLE = DEFAULT_MUSIC.battle;
const persisted = () => JSON.parse(decodeURIComponent(kept.get('fs_settings')));

const ctx = document.createElement('canvas').getContext('2d');
const frame = ({ screen, W, H }) => { screen.draw(ctx, W, H, 1 / 60); input.endFrame(); };
const idle = (harness, frames = 12) => { for (let i = 0; i < frames; i++) frame(harness); };
const item = ({ app }, id) => {
  const found = app.ui.items.find((entry) => entry.id === id);
  assert.ok(found, `the menu has ${id}`);
  return found;
};
const click = (harness, rect) => {
  Object.assign(input.mouse, { x: rect.x + 3, y: rect.y + 3, clicked: true, moved: false });
  frame(harness);
  frame(harness);
};
const press = (harness, key) => { input.justDown.add(key); frame(harness); frame(harness); };
const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function trial({ W = 480, H = 270, settings = {}, reset = true } = {}) {
  if (reset) { kept.clear(); cookies.clear(); }
  input.endFrame(); input.held.clear(); input.device = 'kb';
  Object.assign(input.mouse, { x: -1, y: -1, down: false, clicked: false, moved: false });
  Object.assign(input.pad, { buttons: [], prev: [], nav: null });
  Object.assign(view, { ctx, uctx: ctx, W, H, S: 1, pxW: W, pxH: H });
  const app = {
    ui: new UI(), store: { profile: defaultProfile() }, settings: { ...loadSettings(), ...settings },
    scene: { draw() {} }, choice: { hero: 'knight', mode: 's15', diff: 'easy', nightmare: false },
    started: 0, went: [],
    startRun() { this.started++; this.startedMusic = this.settings.musicTracks.battle; },
    go(name) { this.went.push(name); },
  };
  const screen = new ModeScreen(); screen.enter(app, { again: true });
  const harness = { screen, app, W, H };
  idle(harness, 20);
  return harness;
}

function openPicker(harness) {
  click(harness, item(harness, 'combat_music'));
  idle(harness);
  assert.equal(harness.screen.musicPicker.open, true);
  const picker = harness.screen.musicPicker, bounds = picker.menuBounds(harness.W, harness.H);
  const ids = BATTLE.slice(picker.page * bounds.rows, (picker.page + 1) * bounds.rows).map((track) => 'music_' + track.id);
  assert.deepEqual(harness.app.ui.items.filter((entry) => !['music_prev', 'music_next'].includes(entry.id)).map((entry) => entry.id), ids);
}

function trackItem(harness, id) {
  for (let attempts = 0; attempts < BATTLE.length; attempts++) {
    const row = harness.app.ui.items.find((entry) => entry.id === 'music_' + id);
    if (row) return row;
    press(harness, 'PageDown');
  }
  assert.fail('track not reachable: ' + id);
}

test('the actual trial dropdown uses the battle default and persists the country track without starting a run', () => {
  const h = trial(), choice = { ...h.app.choice };
  assert.equal(h.app.settings.musicTracks.battle, DEFAULT_BATTLE);
  openPicker(h);
  assert.equal(h.app.ui.focusId, 'music_' + DEFAULT_BATTLE);
  click(h, trackItem(h, 'dusty-trail-stampede'));
  assert.equal(h.screen.musicPicker.open, false);
  assert.equal(h.app.settings.musicTracks.battle, 'dusty-trail-stampede');
  assert.equal(loadSettings().musicTracks.battle, 'dusty-trail-stampede');
  assert.equal(musicState().musicTracks.battle, 'dusty-trail-stampede', 'the choice reaches the music player');
  assert.equal(Object.hasOwn(persisted(), 'combatMusic'), false, 'the battle choice is saved in musicTracks alone');
  assert.equal(h.app.started, 0);
  assert.deepEqual(h.app.choice, choice);
  assert.deepEqual(h.app.went, []);
  const next = trial({ reset: false });
  assert.equal(next.app.settings.musicTracks.battle, 'dusty-trail-stampede', 're-entering the menu restores the saved choice');
  openPicker(next);
  assert.equal(next.app.ui.focusId, 'music_dusty-trail-stampede');
});

test('the picker is reachable left from BEGIN', () => {
  const h = trial();
  h.app.ui.focusId = 'begin'; h.app.ui.focusSource = 'keys';
  press(h, 'ArrowLeft');
  assert.equal(h.app.ui.focusId, 'combat_music');
  assert.equal(h.app.started, 0);
});

test('keyboard arrows browse music without changing settings, and Enter confirms before beginning a run', () => {
  const h = trial(), choice = { ...h.app.choice };
  h.app.ui.focusId = 'combat_music'; h.app.ui.focusSource = 'keys';
  press(h, 'Enter'); idle(h);
  assert.equal(h.screen.musicPicker.open, true);
  assert.equal(h.app.ui.focusId, 'music_' + DEFAULT_BATTLE);
  for (const track of BATTLE.slice(1, BATTLE.findIndex((track) => track.id === 'dusty-trail-stampede') + 1)) {
    press(h, 'ArrowDown');
    assert.equal(h.app.ui.focusId, 'music_' + track.id);
  }
  assert.equal(h.app.ui.focusId, 'music_dusty-trail-stampede');
  assert.equal(h.app.settings.musicTracks.battle, DEFAULT_BATTLE);
  assert.equal(loadSettings().musicTracks.battle, DEFAULT_BATTLE);
  assert.deepEqual(h.app.choice, choice, 'browsing music cannot change trial, map or difficulty');
  assert.equal(h.app.started, 0);
  press(h, 'Enter');
  assert.equal(h.app.settings.musicTracks.battle, 'dusty-trail-stampede');
  assert.equal(loadSettings().musicTracks.battle, 'dusty-trail-stampede');
  assert.equal(h.screen.musicPicker.open, false);
  assert.equal(h.app.started, 0);
  idle(h);
  press(h, 'ArrowRight');
  assert.equal(h.app.ui.focusId, 'begin');
  press(h, 'Enter');
  assert.equal(h.app.started, 1);
  assert.equal(h.app.startedMusic, 'dusty-trail-stampede');
});

test('Escape closes the music list without leaving the trial screen or changing its choice', () => {
  const h = trial(), choice = { ...h.app.choice };
  openPicker(h); press(h, 'ArrowDown');
  press(h, 'Escape');
  assert.equal(h.screen.musicPicker.open, false);
  assert.equal(h.app.ui.focusId, 'combat_music');
  assert.equal(h.app.settings.musicTracks.battle, DEFAULT_BATTLE);
  assert.deepEqual(h.app.choice, choice);
  assert.equal(h.app.started, 0);
  assert.deepEqual(h.app.went, []);
});

test('an outside click on BEGIN or BACK closes the list without clicking through it', () => {
  for (const target of ['begin', 'back']) {
    const h = trial(), rect = { ...item(h, target) }, choice = { ...h.app.choice };
    openPicker(h);
    const bounds = h.screen.musicPicker.menuBounds(h.W, h.H);
    const point = { x: rect.x + 3, y: rect.y + 3 };
    assert.ok(point.x < bounds.x || point.x >= bounds.x + bounds.w || point.y < bounds.y || point.y >= bounds.y + bounds.h);
    click(h, rect);
    assert.equal(h.screen.musicPicker.open, false, target);
    assert.equal(h.app.settings.musicTracks.battle, DEFAULT_BATTLE, target);
    assert.deepEqual(h.app.choice, choice, target);
    assert.equal(h.app.started, 0, target);
    assert.deepEqual(h.app.went, [], target);
  }
});

for (const [W, H] of [[480, 270], [427, 240], [293, 633]]) {
  test(`the pre-run picker, BEGIN and open choices fit ${W}x${H}`, () => {
    const h = trial({ W, H }), at = `${W}x${H}`;
    const music = item(h, 'combat_music'), begin = item(h, 'begin'), back = item(h, 'back');
    for (const control of [music, begin, back]) {
      assert.ok(control.x >= 0 && control.y >= 0 && control.x + control.w <= W && control.y + control.h <= H, `${at}: ${control.id} on screen`);
    }
    for (const control of h.app.ui.items.filter((entry) => entry.id !== 'combat_music')) {
      assert.equal(overlaps(music, control), false, `${at}: music ${JSON.stringify(music)} clear of ${JSON.stringify(control)}`);
    }
    assert.equal(overlaps(begin, back), false, `${at}: BEGIN clear of BACK`);
    openPicker(h);
    const bounds = h.screen.musicPicker.menuBounds(W, H);
    assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.w <= W && bounds.y + bounds.h <= H, `${at}: list on screen`);
    const rows = h.app.ui.items;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      assert.ok(row.x >= bounds.x && row.y >= bounds.y && row.x + row.w <= bounds.x + bounds.w && row.y + row.h <= bounds.y + bounds.h, `${at}: ${row.id} inside list`);
      for (const other of rows.slice(i + 1)) assert.equal(overlaps(row, other), false, `${at}: choice rows do not overlap`);
    }
  });
}

test('a saved battle track normalizes missing or stale settings and keeps each valid choice', () => {
  kept.clear(); cookies.clear();
  assert.equal(loadSettings().musicTracks.battle, DEFAULT_BATTLE);
  for (const combatMusic of [undefined, null, '', 'old-soundtrack', '__proto__', { id: 'spark-rush' }]) {
    saveSettings({ music: .3, sfx: .6, combatMusic });
    const loaded = loadSettings();
    assert.deepEqual(loaded.musicTracks, DEFAULT_MUSIC);
    assert.equal(loaded.music, .3);
    assert.equal(loaded.sfx, .6);
  }
  for (const battle of ['old-soundtrack', 'menu-harp', null]) {
    saveSettings({ musicTracks: { battle } });
    assert.equal(loadSettings().musicTracks.battle, DEFAULT_BATTLE, String(battle));
  }
  for (const track of BATTLE) {
    saveSettings({ musicTracks: { battle: track.id } });
    assert.equal(loadSettings().musicTracks.battle, track.id);
  }
});

// A save without musicTracks names only combatMusic, the battle track, which its build set to
// clockwork-charge for every player who never chose one.
test('a save with only combatMusic keeps its chosen battle track, upgraded once, with unrelated preferences as they were', () => {
  for (const track of LONG_COMBAT_TRACKS) {
    kept.clear(); cookies.clear();
    const old = { combatMusic: track.id, music: .3, sfx: .6, weather: false, diff: 'hard', skins: { knight: 'original' } };
    saveSettings(old);
    const before = writes.length;
    const upgraded = loadSettings();
    const want = track.id === 'clockwork-charge' ? DEFAULT_MUSIC : { ...DEFAULT_MUSIC, battle: track.id };
    assert.deepEqual(upgraded.musicTracks, want, track.id);
    assert.equal(Object.hasOwn(upgraded, 'combatMusic'), false);
    for (const [key, value] of Object.entries(old)) if (key !== 'combatMusic') assert.deepEqual(upgraded[key], value);
    assert.equal(writes.length, before + 1, 'the upgrade is saved once');
    assert.deepEqual(persisted().musicTracks, want);
    assert.equal(Object.hasOwn(persisted(), 'combatMusic'), false);
    assert.deepEqual(loadSettings(), upgraded);
    assert.equal(writes.length, before + 1, 'reloading an upgraded save does not write it again');
  }
});

test('a returning player gets Fang & Feather once, and can still choose the classic recordings permanently', () => {
  kept.clear(); cookies.clear();
  const old = { menu: 'menu-harp', battle: 'boss-battle-2', crypt: 'battle-theme-a', boss: 'epic-boss-battle' };
  assert.deepEqual(CLASSIC_MUSIC, old);
  const prefs = { music: 0, sfx: .4, shake: false, villageSeen: true, hints: { gear: true }, map: 'forest' };
  kept.set('fs_settings', encodeURIComponent(JSON.stringify({ musicTracks: old, ...prefs })));
  kept.set('fs_lprofile', 'existing progress');
  const before = writes.length, loaded = loadSettings();
  assert.deepEqual(loaded.musicTracks, DEFAULT_MUSIC);
  assert.deepEqual(persisted().musicTracks, DEFAULT_MUSIC);
  for (const [k, v] of Object.entries(prefs)) assert.deepEqual(loaded[k], v);
  assert.deepEqual(loadSettings(), loaded);
  assert.deepEqual(writes.slice(before), ['fs_settings']);
  assert.equal(kept.get('fs_lprofile'), 'existing progress');
  saveSettings({ ...loaded, musicTracks: old });
  assert.deepEqual(loadSettings().musicTracks, old);
  assert.deepEqual(writes.slice(before), ['fs_settings', 'fs_settings']);
});

test('a mixed legacy score upgrades each inherited role and respects a song moved to another role', () => {
  kept.clear(); cookies.clear();
  const custom = { menu: 'menu-guitar', battle: 'epic-boss-battle', boss: 'boss-battle-2', crypt: 'steel-tread' };
  const roles = Object.keys(custom);
  for (let mask = 0; mask < 16; mask++) {
    const mix = base => Object.fromEntries(roles.map((role, i) => [role, mask & (1 << i) ? custom[role] : base[role]]));
    kept.set('fs_settings', encodeURIComponent(JSON.stringify({ musicTracks: mix(CLASSIC_MUSIC) })));
    const before = writes.length;
    assert.deepEqual(loadSettings().musicTracks, mix(DEFAULT_MUSIC));
    assert.deepEqual(loadSettings().musicTracks, mix(DEFAULT_MUSIC));
    assert.equal(writes.length - before, mask === 15 ? 0 : 1);
  }
});

test('musicTracks rules over a stale combatMusic beside it, which loading drops', () => {
  kept.clear(); cookies.clear();
  for (const track of LONG_COMBAT_TRACKS) {
    const musicTracks = { menu: 'menu-guitar', battle: track.id, boss: 'spark-rush', crypt: 'neon-motor' };
    saveSettings({ music: .3, musicTracks, combatMusic: 'fairy-battles' });
    const before = writes.length;
    const reloaded = loadSettings();
    assert.deepEqual(reloaded.musicTracks, musicTracks);
    assert.equal(Object.hasOwn(reloaded, 'combatMusic'), false);
    assert.equal(reloaded.music, .3);
    assert.equal(writes.length, before, 'a save with musicTracks is not upgraded again');
    saveSettings(reloaded);
    assert.equal(Object.hasOwn(persisted(), 'combatMusic'), false, 'the next save sheds it');
  }
});

test('fresh settings use the new defaults without an unnecessary migration write', () => {
  kept.clear(); cookies.clear();
  const before = writes.length;
  assert.deepEqual(loadSettings().musicTracks, DEFAULT_MUSIC);
  assert.equal(writes.length, before);
});

test('Watchfire profiles move to Fang & Feather once, leaving pins, volume and progress untouched', () => {
  for (const pinned of [{}, { battle: 'bramble-jam' }, { menu: 'menu-harp', boss: 'steel-tread' }, CLASSIC_MUSIC]) {
    kept.clear(); cookies.clear();
    const settings = { music: 0, sfx: .28, prologueDone: true, musicDefaults: 'watchfire',
      musicTracks: { ...WATCHFIRE_MUSIC, ...pinned } };
    kept.set('fs_settings', encodeURIComponent(JSON.stringify(settings)));
    const before = writes.length;
    const loaded = loadSettings();
    assert.deepEqual(loaded.musicTracks, { ...DEFAULT_MUSIC, ...pinned });
    assert.equal(loaded.music, 0);
    assert.equal(loaded.sfx, .28);
    assert.equal(loaded.prologueDone, true);
    assert.deepEqual(loadSettings(), loaded);
    assert.deepEqual(writes.slice(before), pinned === CLASSIC_MUSIC ? [] : ['fs_settings']);
    saveSettings({ ...loaded, musicTracks: WATCHFIRE_MUSIC });
    assert.equal(persisted().musicDefaults, 'fang-and-feather');
    assert.deepEqual(loadSettings().musicTracks, WATCHFIRE_MUSIC);
  }
});

test('retired pins follow their old destinations once, preserving other choices and volumes', () => {
  kept.clear(); cookies.clear();
  const settings = { music: .28, sfx: .67, prologueDone: true, musicDefaults: 'second-wind',
    musicTracks: { menu: 'last-orders', battle: 'run-with-the-stag', boss: 'iron-wings', crypt: 'understone' } };
  kept.set('fs_settings', encodeURIComponent(JSON.stringify(settings)));
  const before = writes.length;
  const loaded = loadSettings();
  assert.deepEqual(loaded.musicTracks, { menu: 'fox-and-firkin', battle: 'outfox', boss: 'wingclap', crypt: 'understone' });
  assert.equal(loaded.music, settings.music);
  assert.equal(loaded.sfx, settings.sfx);
  assert.equal(loaded.prologueDone, true);
  assert.equal(persisted().musicDefaults, 'fang-and-feather');
  assert.deepEqual(persisted().musicTracks, loaded.musicTracks);
  assert.deepEqual(loadSettings(), loaded);
  assert.deepEqual(writes.slice(before), ['fs_settings']);
});
