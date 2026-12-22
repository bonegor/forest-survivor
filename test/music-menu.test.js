import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { MusicMenu, trackHelp, trackLength } from '../public/js/ui/music-menu.js';
import { OptionsScreen, TitleScreen } from '../public/js/ui/screens.js';
import { PauseOverlay } from '../public/js/ui/gamescreen.js';
import { Game } from '../public/js/game/game.js';
import { MUSIC_ROLES, FANG_AND_FEATHER, CLASSIC_MUSIC, WATCHFIRE_MUSIC, DEFAULT_MUSIC, musicTracksForRole, recordingFor } from '../public/js/engine/combat-music.js';
import { SCORE_VERSION } from '../public/js/engine/music-output.js';
import { loadSettings } from '../public/js/engine/storage.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { UI, wrapText } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';

const kept = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key) => kept.get(key) ?? null,
  setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key),
} });
const ctx = document.createElement('canvas').getContext('2d');
const BATTLE = musicTracksForRole('battle');
function reset(W = 480, H = 270) {
  kept.clear(); input.endFrame(); input.held.clear();
  Object.assign(input.mouse, { x: -1, y: -1, down: false, moved: false, clicked: false });
  Object.assign(input.pad, { buttons: [], prev: [], nav: null });
  const ui = Object.assign(document.createElement('canvas'), { width: W, height: H });
  Object.assign(view, { ctx, uctx: ctx, ui, W, H, S: 1, pxW: W, pxH: H });
}
function app() {
  return { ui: new UI(), settings: loadSettings(), scene: { draw() {} }, visits: [],
    choice: { hero: 'knight', mode: 's15', diff: 'easy' },
    store: { profile: defaultProfile() }, applySettings() {}, toggleFullscreen() {},
    go(name) { this.visits.push(name); } };
}
function audio() {
  const events = []; let playing = null;
  return { events, preview(id) { events.push(['preview', id]); playing = { id, playing: true }; },
    stop() { events.push(['stop']); playing = null; }, state: () => playing,
    choose(role, id) { events.push(['choose', role, id]); return id; } };
}
function harness(draw, W = 480, H = 270) {
  let result;
  const frame = (dt = .2) => { result = draw(ctx, W, H, dt); input.endFrame(); return result; };
  return { frame, result: () => result,
    press(key) { input.justDown.add(key); return frame(); },
    click(rect) { Object.assign(input.mouse, { x: rect.x + 2, y: rect.y + 2, clicked: true, moved: false }); return frame(); } };
}
const item = (a, id) => {
  const row = a.ui.items.find((entry) => entry.id === id);
  assert.ok(row, id); return row;
};
const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function showTrack(a, h, id, tracks = BATTLE) {
  for (let count = 0; count < tracks.length; count++) {
    const found = a.ui.items.find((entry) => entry.id === 'soundtrack_' + id);
    if (found) return found;
    const first = a.ui.items.find((entry) => entry.id.startsWith('soundtrack_'));
    const firstIndex = tracks.findIndex((track) => first?.id === 'soundtrack_' + track.id);
    h.press(tracks.findIndex((track) => track.id === id) < firstIndex ? 'PageUp' : 'PageDown'); h.frame();
  }
  assert.fail('track was not reachable: ' + id);
}

test('music browsing previews focus without saving, confirmation saves before staying open, and Escape stops', () => {
  reset(); const a = app(), sound = audio();
  a.settings.musicTracks.battle = 'neon-motor'; a.ui.noSpace = true;
  const menu = new MusicMenu(a, sound), h = harness(menu.draw.bind(menu));
  h.frame();
  assert.equal(a.ui.focusId, 'soundtrack_neon-motor');
  assert.deepEqual(sound.events, [['preview', 'neon-motor']]);
  h.press('ArrowDown');
  assert.equal(a.ui.focusId, 'soundtrack_breakbeat-circuit');
  assert.equal(a.settings.musicTracks.battle, 'neon-motor');
  assert.equal(loadSettings().musicTracks.battle, DEFAULT_MUSIC.battle, 'a preview does not save settings');
  h.press('Enter');
  assert.equal(h.result(), null, 'confirmation keeps the music browser open');
  assert.equal(a.settings.musicTracks.battle, 'breakbeat-circuit');
  assert.equal(loadSettings().musicTracks.battle, 'breakbeat-circuit');
  assert.deepEqual(sound.events.slice(-2), [['preview', 'breakbeat-circuit'], ['choose', 'battle', 'breakbeat-circuit']],
    'the excerpt begins before the full track choice changes');
  assert.equal(a.ui.noSpace, false);
  h.press('Escape');
  assert.equal(h.result(), 'close');
  assert.deepEqual(sound.events.at(-1), ['stop']);
  assert.equal(a.ui.noSpace, true, 'the screen under it gets its input rule back');
});

test('gamepad browsing and touch-style selection work for the last soundtrack; DONE consumes the tap', () => {
  reset(); const a = app(), sound = audio(), menu = new MusicMenu(a, sound), h = harness(menu.draw.bind(menu));
  h.frame();
  input.pad.nav = 'down'; h.frame(); input.pad.nav = null;
  assert.equal(a.ui.focusId, 'soundtrack_' + BATTLE[1].id);
  input.pad.buttons = [true]; input.pad.prev = [false]; h.frame();
  input.pad.buttons = []; input.pad.prev = [];
  assert.equal(a.settings.musicTracks.battle, BATTLE[1].id);
  h.click(showTrack(a, h, 'breakbeat-circuit'));
  assert.equal(a.settings.musicTracks.battle, 'breakbeat-circuit');
  assert.equal(h.result(), null);
  h.click(item(a, 'music_done'));
  assert.equal(h.result(), 'close');
  assert.equal(input.mouse.clicked, false);
  assert.equal(a.ui.fired, true);
});

test('menu, battle, boss and crypt choices save independently and each tab returns to its own choice', () => {
  reset(); const a = app(), sound = audio(), menu = new MusicMenu(a, sound), h = harness(menu.draw.bind(menu));
  h.frame();
  const selections = { menu: 'menu-guitar', battle: 'boss-battle-6', boss: 'fairy-battles', crypt: 'boss-battle-2' };
  for (const [role, id] of Object.entries(selections)) {
    h.click(item(a, 'music_role_' + role)); h.frame();
    assert.equal(menu.role, role);
    assert.deepEqual(a.ui.items.filter((entry) => entry.id.startsWith('soundtrack_')).map((entry) => entry.id),
      musicTracksForRole(role).slice(0, menu.capacity).map((track) => 'soundtrack_' + track.id));
    h.click(showTrack(a, h, id, musicTracksForRole(role)));
    assert.equal(a.settings.musicTracks[role], id);
    assert.equal(loadSettings().musicTracks[role], id);
    assert.deepEqual(sound.events.at(-1), ['choose', role, id]);
  }
  assert.deepEqual(a.settings.musicTracks, selections);
  assert.equal(Object.hasOwn(a.settings, 'combatMusic'), false, 'the battle choice lives in musicTracks alone');
  for (const [role, id] of Object.entries(selections)) {
    h.click(item(a, 'music_role_' + role)); h.frame();
    assert.equal(a.ui.focusId, 'soundtrack_' + id);
  }
});

test('keyboard and gamepad browse every track across pages, and shoulder buttons change roles without saving', () => {
  reset(320, 180); const a = app(), sound = audio(), menu = new MusicMenu(a, sound), h = harness(menu.draw.bind(menu), 320, 180);
  h.frame();
  for (const track of BATTLE) {
    assert.equal(a.ui.focusId, 'soundtrack_' + track.id);
    assert.ok(a.ui.items.some((entry) => entry.id === a.ui.focusId));
    input.pad.nav = 'down'; h.frame(); input.pad.nav = null; h.frame();
  }
  assert.deepEqual(a.settings.musicTracks, DEFAULT_MUSIC, 'moving focus never saves');
  input.pad.buttons[4] = true; input.pad.prev[4] = false; h.frame();
  input.pad.buttons = []; input.pad.prev = []; h.frame();
  assert.equal(menu.role, 'menu');
  assert.equal(a.ui.focusId, 'soundtrack_' + DEFAULT_MUSIC.menu);
  h.press('KeyE'); h.frame();
  assert.equal(menu.role, 'battle');
  assert.equal(a.ui.focusId, 'soundtrack_' + DEFAULT_MUSIC.battle);
});

test('resizing an open music menu keeps the focused track on the visible page', () => {
  reset(293, 633); const a = app(), menu = new MusicMenu(a, audio());
  a.settings.musicTracks.battle = 'breakbeat-circuit';
  a.ui.focusId = 'soundtrack_breakbeat-circuit'; a.ui.focus(a.ui.focusId);
  const tall = harness(menu.draw.bind(menu), 293, 633), short = harness(menu.draw.bind(menu), 320, 180);
  tall.frame();
  assert.equal(menu.page, Math.floor((BATTLE.length - 1) / menu.capacity));
  short.frame();
  assert.equal(a.ui.focusId, 'soundtrack_breakbeat-circuit');
  assert.ok(a.ui.items.some((entry) => entry.id === a.ui.focusId));
});

for (const [W, H] of [[480, 270], [427, 240], [293, 633], [320, 180], [180, 320]]) {
  test(`every page, role tab and DONE fit ${W}x${H}`, () => {
    reset(W, H); const a = app(), menu = new MusicMenu(a, audio()), h = harness(menu.draw.bind(menu), W, H);
    h.frame();
    const seen = new Set();
    for (let page = 0; page < BATTLE.length; page++) {
      const rows = a.ui.items;
      assert.equal(rows.filter((row) => row.id.startsWith('music_role_')).length, MUSIC_ROLES.length);
      for (const row of rows.filter((row) => row.id.startsWith('soundtrack_'))) seen.add(row.id);
      for (const [i, row] of rows.entries()) {
        assert.ok(row.x >= 0 && row.y >= 0 && row.x + row.w <= W && row.y + row.h <= H, row.id);
        for (const other of rows.slice(i + 1)) assert.equal(overlaps(row, other), false, row.id + '/' + other.id);
      }
      const next = rows.find((entry) => entry.id === 'music_next' && !entry.disabled);
      if (!next) break;
      h.click(next); h.frame();
    }
    assert.deepEqual([...seen], BATTLE.map((track) => 'soundtrack_' + track.id));
    menu.close();
  });
}

test('Options exposes music and the Bone King style, with separate controls in compact windows', () => {
  for (const [W, H] of [[480, 270], [427, 240], [406, 228], [293, 633]]) {
    for (const embedded of [false, true]) {
      reset(W, H); const a = app(), options = new OptionsScreen(); options.enter(a);
      const h = harness((c, w, height, dt) => options.draw(c, w, height, dt, embedded), W, H);
      h.frame(.3);
      for (const [i, control] of a.ui.items.entries()) {
        assert.ok(control.y >= 0 && control.y + control.h <= H, control.id);
        for (const other of a.ui.items.slice(i + 1)) assert.equal(overlaps(control, other), false, `${W}x${H} ${control.id}/${other.id}`);
      }
      h.press('ArrowDown'); assert.equal(a.ui.focusId, 'o_tracks');
      h.press('ArrowRight'); assert.equal(a.ui.focusId, 'o_weapon_sounds', 'weapon auditions are reachable beside music');
      h.press('ArrowLeft'); assert.equal(a.ui.focusId, 'o_tracks');
      h.press('Enter'); assert.ok(options.musicMenu);
      options.musicMenu.audio = audio(); h.frame();
      h.press('Escape'); assert.equal(options.musicMenu, null);
      assert.deepEqual(a.visits, [], 'Escape closes just the music browser');
      h.frame(); assert.equal(a.ui.focusId, 'o_tracks');
      assert.equal(loadSettings().boneKingLegs, false);
      h.click(item(a, 'o_bone_king'));
      h.frame();
      assert.equal(a.settings.boneKingLegs, true);
      assert.equal(loadSettings().boneKingLegs, true);
      h.press('ArrowLeft');
      assert.equal(loadSettings().boneKingLegs, false);
    }
  }
});

// MX-10 of the 22 November 2026 review: the arrows walked past FULLSCREEN and EFFECTS PRESETS (the
// Bone King's row went on to RESET), and Right from FULLSCREEN left the pair. Now down from the
// Bone King lands on the pair, Left and Right keep to it, up goes back, and down goes on to RESET
// on the title, to CONTROLS or CREDITS under it in the pause.
test('Options walks onto FULLSCREEN and EFFECTS PRESETS, and keeps to the pair sideways', () => {
  for (const [W, H] of [[480, 270], [427, 240], [406, 228], [293, 633]]) {
    for (const embedded of [false, true]) {
      reset(W, H); const a = app(), options = new OptionsScreen(); options.enter(a);
      const h = harness((c, w, height, dt) => options.draw(c, w, height, dt, embedded), W, H);
      h.frame(.3);
      a.ui.focusId = 'o_bone_king'; h.frame();
      const at = (key, want, why) => { h.press(key); assert.equal(a.ui.focusId, want, `${W}x${H}${embedded ? ' pause' : ''}: ${key} ${why || ''}`); };
      at('ArrowDown', 'o_full');
      at('ArrowRight', 'o_effects');
      at('ArrowRight', 'o_effects', 'stays');
      at('ArrowLeft', 'o_full');
      at('ArrowLeft', 'o_full', 'stays');
      at('ArrowUp', 'o_bone_king');
      at('ArrowDown', 'o_full');
      at('ArrowRight', 'o_effects');
      if (!embedded) {
        at('ArrowDown', 'o_reset');
        at('ArrowUp', 'o_full');
        at('ArrowDown', 'o_reset');
      } else {
        at('ArrowDown', 'credits');
        a.ui.focusId = 'o_full'; h.frame();
        at('ArrowDown', 'controls');
      }
      a.ui.focusId = 'o_effects'; h.frame();
      h.press('Enter'); assert.ok(options.dialog, 'EFFECTS PRESETS opens its choice');
    }
  }
});

for (const completed of [false, true]) test(`Pause MUSIC keeps ${completed ? 'loot collection' : 'the run'} paused through selection and back, and only RESUME continues it`, () => {
  reset(); const a = app(); a.settings.musicTracks.battle = 'neon-motor';
  const g = new Game({ hero: 'knight', mode: 's15', diff: 'easy', meta: metaBonuses(a.store.profile), settings: a.settings, headless: true });
  Object.assign(g, { state: 'paused', time: 120, kills: 5, gold: 3, levelComplete: completed });
  const pause = new PauseOverlay({ app: a, game: g });
  const h = harness(pause.draw.bind(pause)); h.frame();
  h.click(item(a, 'music')); assert.ok(pause.musicMenu);
  pause.musicMenu.audio = audio(); h.frame();
  assert.equal(a.ui.focusId, 'soundtrack_neon-motor');
  h.click(showTrack(a, h, 'steel-tread'));
  assert.equal(g.state, 'paused');
  assert.equal(a.settings.musicTracks.battle, 'steel-tread');
  assert.equal(loadSettings().musicTracks.battle, 'steel-tread');
  h.press('Escape');
  assert.equal(pause.musicMenu, null);
  assert.equal(g.state, 'paused');
  assert.equal(h.result(), null);
  h.frame(); assert.equal(a.ui.focusId, 'music');
  h.press('Escape');
  assert.equal(h.result(), 'close');
  assert.equal(g.state, completed ? 'cleared' : 'play');
});

test('the two music pickers show the same rounded lengths as the score book and explain boss entrances', () => {
  reset();
  assert.equal(trackLength(recordingFor('rime-runner')), '2:21');
  assert.equal(trackLength(recordingFor('foxglove')), '2:37');
  assert.equal(trackLength({ seconds: 119.9 }), '2:00');
  assert.equal(trackLength(BATTLE[0]), 'AUTO');
  const a = app(), menu = new MusicMenu(a, audio()), h = harness(menu.draw.bind(menu));
  menu.setRole('boss');
  h.frame();
  assert.match(showTrack(a, h, 'crown-of-cinders', musicTracksForRole('boss')).help, /guitar solo/);
  menu.setRole('battle');
  h.frame();
  assert.ok(!showTrack(a, h, 'crown-of-cinders').help, 'a fixed field choice always starts at the intro');
});

test('each new song has a two-line tip with its place, style, tempo and actual running time', () => {
  for (const track of FANG_AND_FEATHER) {
    const lines = wrapText(trackHelp(track), 196);
    assert.deepEqual(lines, [`{Fang & Feather} · ${track.place}`, `${track.genre} · ${track.bpm} BPM · ${trackLength(track)}`]);
  }
  const a = app(), menu = new MusicMenu(a, audio()), h = harness(menu.draw.bind(menu));
  menu.setRole('boss');
  h.frame();
  const tip = showTrack(a, h, 'sky-hunt', musicTracksForRole('boss')).help;
  assert.equal(tip, '{Fang & Feather} · Final boss\nSpeed rock · 180 BPM · 2:19');
});

test('automatic previews follow the paused map or floor even while the boss music is playing', () => {
  reset();
  const a = app(), sound = audio(), previews = [];
  sound.preview = (id, cue = 'boss') => previews.push(recordingFor(id, cue).id);
  const menu = new MusicMenu(a, sound);
  const game = { mode: 's15', map: { music: 'forest' }, boss: {}, world: {} };
  a.screen = { game };
  a.choice.map = 'frozen';
  menu.preview('map-themes');
  // Side crypts always use the first theme, regardless of the scenery.
  game.world.info = { theme: 'inferno' };
  menu.setRole('crypt');
  menu.preview('floor-themes');
  game.mode = 'dungeon';
  menu.preview('floor-themes');
  game.world.info.theme = 'catacombs';
  menu.preview('floor-themes');
  a.screen = {};
  menu.setRole('battle');
  menu.preview('map-themes');
  assert.deepEqual(previews, ['briarbound', 'hollow-bells', 'ashen-ascent', 'understone', 'rime-runner']);
  assert.deepEqual(a.settings.musicTracks, DEFAULT_MUSIC);
});

test('switching to the new score preserves a way back to all four saved choices', () => {
  reset();
  const a = app(), sound = audio();
  const saved = { menu: 'menu-harp', battle: 'boss-battle-2', boss: 'epic-boss-battle', crypt: 'battle-theme-a' };
  a.settings.musicTracks = { ...saved };
  const menu = new MusicMenu(a, sound), h = harness(menu.draw.bind(menu));
  h.frame();
  h.click(item(a, 'music_score')); h.frame();
  assert.deepEqual(loadSettings().musicTracks, DEFAULT_MUSIC);
  assert.equal(a.ui.focusId, 'soundtrack_' + DEFAULT_MUSIC.battle);
  h.click(item(a, 'music_score')); h.frame();
  assert.deepEqual(loadSettings().musicTracks, saved);
  assert.equal(a.ui.focusId, 'soundtrack_boss-battle-2');
});

test('a player can keep Classic across a restart and change back to Fang & Feather', () => {
  reset();
  for (const [from, to] of [[DEFAULT_MUSIC, CLASSIC_MUSIC], [CLASSIC_MUSIC, DEFAULT_MUSIC]]) {
    const a = app(), sound = audio();
    assert.deepEqual(a.settings.musicTracks, from);
    const menu = new MusicMenu(a, sound), h = harness(menu.draw.bind(menu));
    h.frame();
    h.click(item(a, 'music_score')); h.frame();
    assert.deepEqual(a.settings.musicTracks, to);
    assert.deepEqual(sound.events.filter(([op]) => op === 'choose'),
      MUSIC_ROLES.map(({ id }) => ['choose', id, to[id]]));
    h.click(item(a, 'music_done'));
    assert.equal(h.result(), 'close');
    assert.deepEqual(loadSettings().musicTracks, to);
  }
});

test('choosing a song never moves Done underneath a different button', () => {
  for (const [w, h] of [[480, 270], [180, 320], [260, 554]]) {
    reset(w, h);
    const a = app(), menu = new MusicMenu(a, audio()), view = harness(menu.draw.bind(menu), w, h);
    menu.setRole('menu');
    view.frame();
    const done = { ...item(a, 'music_done') };
    view.click(showTrack(a, view, 'fox-and-firkin', musicTracksForRole('menu')));
    view.frame();
    const after = item(a, 'music_done');
    assert.deepEqual([after.x, after.y], [done.x, done.y]);
    assert.ok(!overlaps(done, item(a, 'music_score')));
    assert.equal(view.click(done), 'close');
    assert.equal(loadSettings().musicTracks.menu, 'fox-and-firkin');
  }
});

test('the earlier Watchfire preset can still be selected and undone', () => {
  reset();
  const a = app(), sound = audio(), menu = new MusicMenu(a, sound), h = harness(menu.draw.bind(menu));
  h.frame();
  h.click(item(a, 'music_watchfire')); h.frame();
  assert.deepEqual(loadSettings().musicTracks, WATCHFIRE_MUSIC);
  h.click(item(a, 'music_score')); h.frame();
  assert.deepEqual(loadSettings().musicTracks, DEFAULT_MUSIC);
});

test('the title shows a separate music control without taking Play focus or overlapping the menu', () => {
  for (const [W, H] of [[640, 360], [480, 270], [427, 240], [320, 180], [256, 554], [293, 633], [180, 320]]) {
    reset(W, H);
    const a = app(), title = new TitleScreen();
    a.audioUnlocked = true;
    title.enter(a);
    const h = harness(title.draw.bind(title), W, H);
    h.frame(.5);
    assert.equal(a.ui.focusId, 'play');
    const card = item(a, 'title_music');
    assert.ok(card.x >= 0 && card.y >= 0 && card.x + card.w <= W && card.y + card.h <= H);
    for (const other of a.ui.items) {
      if (other !== card) assert.ok(!overlaps(card, other), W + ' x ' + H + ' ' + other.id);
    }
    h.click(card); h.frame(.5);
    assert.equal(title.musicMenu.role, 'menu');
    assert.equal(a.ui.focusId, 'soundtrack_by-place');
    h.press('Escape'); h.frame(.5);
    assert.equal(a.ui.focusId, 'title_music');
    assert.deepEqual(a.visits, []);
  }
});

test('Full album opens the previewed song without changing settings', () => {
  reset();
  const a = app(), menu = new MusicMenu(a, audio()), h = harness(menu.draw.bind(menu));
  h.frame();
  const opened = [], prior = globalThis.window;
  try {
    globalThis.window = { open: (...args) => opened.push(args) };
    menu.preview('wingclap');
    h.click(item(a, 'music_album'));
    assert.deepEqual(opened, [['soundtrack/?mix=' + SCORE_VERSION + '#wingclap', '_blank', 'noopener,noreferrer']]);
    assert.deepEqual(loadSettings().musicTracks, DEFAULT_MUSIC);
  } finally {
    if (prior === undefined) delete globalThis.window;
    else globalThis.window = prior;
  }
});
