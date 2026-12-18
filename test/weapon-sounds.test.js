import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/headless.mjs';
import { WEAPON_SOUND_KEY, WEAPON_CHOICES_KEY, WEAPON_SOUND_STYLES, WEAPON_SOUND_NAMES, applyWeaponSoundChoice, weaponSoundChoice, weaponSoundRecipe } from '../public/js/engine/weapon-sounds.js';
import { fieldKey } from '../public/js/engine/foley.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../public/js/data/weapons.js';
import { makeWeaponPreview, PREVIEW_WEAPONS, PREVIEW_SECONDS } from '../public/sound-lab/preview.js';
import { OptionsScreen } from '../public/js/ui/screens.js';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { defaultProfile } from '../public/js/shared/profile.js';

const knifeDraw = 'clip:weapons-melee/lugaru/knifedraw.ogg';
const katanaHit = 'clip:weapons-melee/teeworlds/wp-ninja-hit-01.ogg';

test('legacy axe recordings remain selectable without overriding either new axe', () => {
  const library = new URL('../public/audio/sfx/library/', import.meta.url);
  const catalog = JSON.parse(readFileSync(new URL('index.json', library), 'utf8'));
  for (const [choice, title, game] of [[knifeDraw, 'Knife Draw', 'Lugaru HD'], [katanaHit, 'Katana hit 1', 'Teeworlds']]) {
    const clip = catalog.find(entry => 'clip:' + entry.id === choice);
    assert.equal(clip?.title, title);
    assert.equal(clip.source.game, game);
    const bank = readFileSync(new URL(`bank-${clip.bank}.bin`, library));
    assert.deepEqual(readFileSync(new URL(clip.id, library)), bank.subarray(clip.offset, clip.offset + clip.bytes));
  }
  assert.equal(fieldKey('axe', { weaponId: 'axe' }), 'axe');
  assert.equal(fieldKey('axe', { weaponId: 'axe', formId: 'whirlwind' }), 'whirlwind');
});

test('manual styles and custom recordings take precedence over both axe defaults', () => {
  const choices = ['tempered', 'heavy', 'arcade', 'clip:weapons-melee/teeworlds/wp-ninja-hit-02.ogg'];
  for (const choice of choices) {
    applyWeaponSoundChoice('axe', choice);
    assert.equal(weaponSoundChoice('axe'), choice);
  }
  applyWeaponSoundChoice('axe', 'current');
});

test('real attack cues select axe defaults at level one, maximum and evolution and preserve dagger and fusion audio', () => {
  const stages = [
    // Weapon preference, preview stage, emitted cue, firing form, expected selection.
    ['axe', 1, 'axe', 'axe', 'axe'],
    ['axe', MAX_WEAPON_LEVEL, 'axe', 'axe', 'axe'],
    ['axe', 'whirlwind', 'axe', 'whirlwind', 'whirlwind'],
    ['daggers', 1, 'dagger', 'daggers', 'daggers'],
    ['daggers', 'shadowstrike', 'dagger', 'shadowstrike', 'shadowstrike'],
    ['glaive', 1, 'glaive', 'glaive', 'glaive'],
    ['stormglaive', 'stormglaive', 'glaive', 'lodestar', 'lodestar'],
  ];
  for (const [weapon, stage, cue, form, expected] of stages) {
    const { game } = makeWeaponPreview(weapon, stage, { headless: true });
    let attack;
    game.onWeaponCue = (owner, name, formId) => {
      if (name === cue) attack = [owner, formId, fieldKey(name, { weaponId: owner, formId })];
    };
    for (let i = 0; !attack && i < PREVIEW_SECONDS * 60; i++) game.update(1 / 60);
    assert.deepEqual(attack, [weapon, form, expected], `${weapon}/${stage} · ${cue}`);
  }
});

// A stand-in localStorage holding `preferences` for one test, and a fresh copy of weapon-sounds.js
// (the demo build's when `demo`) that reads it at load.
let copies = 0;
async function withStorage(t, preferences, { demo = false } = {}) {
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => preferences.get(key) ?? null,
      setItem: (key, value) => preferences.set(key, value),
      removeItem: key => preferences.delete(key),
    },
  });
  const build = 'data:text/javascript,' + encodeURIComponent(`export const DEMO = ${demo};`);
  const source = readFileSync(new URL('../public/js/engine/weapon-sounds.js', import.meta.url), 'utf8')
    .replace("'./build.js'", JSON.stringify(build));
  return import('data:text/javascript;base64,' + Buffer.from(`${source}\n// copy ${++copies}`).toString('base64'));
}

test('demo and full builds keep separate weapon sound preferences on the same origin', async t => {
  const fullKey = 'fs_weapon_sound_style_v1_weapons';
  assert.equal(WEAPON_CHOICES_KEY, fullKey);
  const preferences = new Map([[fullKey, JSON.stringify({ axe: 'heavy' })]]);
  const demo = await withStorage(t, preferences, { demo: true });
  assert.notEqual(demo.WEAPON_CHOICES_KEY, fullKey);
  assert.equal(demo.weaponSoundChoice('axe'), 'current');
  assert.equal(demo.applyWeaponSoundChoice('axe', 'arcade'), true);
  assert.deepEqual(JSON.parse(preferences.get(demo.WEAPON_CHOICES_KEY)), { axe: 'arcade' });
  assert.deepEqual(JSON.parse(preferences.get(fullKey)), { axe: 'heavy' });
});

test('a whole-game style left in storage changes no sound and is cleared', async t => {
  assert.equal(WEAPON_SOUND_KEY, 'fs_weapon_sound_style_v1');
  const preferences = new Map([[WEAPON_SOUND_KEY, 'arcade'], [WEAPON_CHOICES_KEY, JSON.stringify({ bow: 'heavy' })]]);
  const sounds = await withStorage(t, preferences);
  assert.equal(sounds.weaponSoundChoice('sword'), 'current');
  assert.equal(sounds.weaponSoundChoice('bow'), 'heavy', "a weapon's own pick still holds");
  assert.equal(preferences.has(WEAPON_SOUND_KEY), false);
  assert.equal('weaponSoundStyle' in sounds, false);
});

// The page's choices reach the game that opened it by a message (weapon-sounds.js): on itch.io the
// game plays in another site's frame, whose storage the page's own tab does not share.
test('a sound applied on the weapon sound page reaches the game that opened it, from its own origin only', async t => {
  const listeners = {}, saved = ['location', 'addEventListener'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  t.after(() => {
    for (const [key, d] of saved) if (d) Object.defineProperty(globalThis, key, d); else delete globalThis[key];
  });
  const game = 'https://game.example';
  globalThis.location = { origin: game };
  globalThis.addEventListener = (type, fn) => { listeners[type] = fn; };
  const preferences = new Map();
  const sounds = await withStorage(t, preferences);
  const send = (origin, data) => listeners.message({ origin, data });
  const message = (id, sound) => ({ type: sounds.WEAPON_SOUND_MESSAGE, id, sound });
  send(game, message('axe', 'heavy'));
  assert.equal(sounds.weaponSoundChoice('axe'), 'heavy', 'applied in the game');
  assert.deepEqual(JSON.parse(preferences.get(sounds.WEAPON_CHOICES_KEY)), { axe: 'heavy' }, 'and kept in its own storage');
  for (const [why, origin, data] of [
    ['another origin', 'https://elsewhere.example', message('bow', 'arcade')],
    ['another kind of message', game, { type: 'something-else', id: 'bow', sound: 'arcade' }],
    ['no sound of the game', game, message('bow', 'loud')],
    ['no weapon id', game, message('Bow!', 'arcade')],
    ['an id that is not text', game, message(['bow'], 'arcade')],
    ['no data', game, null],
    ['plain text', game, sounds.WEAPON_SOUND_MESSAGE],
  ]) {
    send(origin, data);
    assert.equal(sounds.weaponSoundChoice('bow'), 'current', why);
  }
  assert.deepEqual(JSON.parse(preferences.get(sounds.WEAPON_CHOICES_KEY)), { axe: 'heavy' }, 'nothing else kept');
  globalThis.location = {}; // an address without an origin hears nothing
  send(undefined, message('bow', 'arcade'));
  assert.equal(sounds.weaponSoundChoice('bow'), 'current');
});

// A host without folder pages (itch.io) refuses 'sound-lab/': the page is opened by its file name,
// with the game as its opener (no 'noopener'), which the page's Apply and its way back use.
test("Options' WEAPON SOUNDS opens the page by its file name, the game its opener; its way back names the game's page", t => {
  const opened = [], hadWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  t.after(() => {
    if (hadWindow) Object.defineProperty(globalThis, 'window', hadWindow); else delete globalThis.window;
    delete document.baseURI;
  });
  globalThis.window = { open: (...args) => opened.push(args) };
  document.baseURI = 'https://html.example/html/12345/index.html';
  const a = { ui: new UI(), scene: { draw() {} }, store: { profile: defaultProfile() }, settings: {}, choice: { hero: 'knight', mode: 's15', diff: 'easy' }, go() {}, applySettings() {} };
  const s = new OptionsScreen(), ctx = document.createElement('canvas').getContext('2d');
  s.enter(a);
  s.draw(ctx, 480, 270, 0.3);
  a.ui.lockT = 0;
  a.ui.focusId = 'o_weapon_sounds';
  input.justDown.add('Enter');
  try {
    s.draw(ctx, 480, 270, 0.3);
  } finally {
    input.justDown.clear();
  }
  assert.deepEqual(opened, [['https://html.example/html/12345/sound-lab/index.html', '_blank']]);
  const page = readFileSync(new URL('../public/sound-lab/index.html', import.meta.url), 'utf8');
  assert.match(page, /<a id="game" href="index\.html">Forest Survivor<\/a>/, "the game's page by its file name");
  assert.doesNotMatch(page, /href="\.\/"/, 'no folder address');
});

test('sound choices preserve the original default and leave non-weapon audio untouched', () => {
  assert.equal(weaponSoundChoice('no_such_weapon'), 'current');
  assert.equal(applyWeaponSoundChoice('axe', 'bad value'), false);
  assert.equal(weaponSoundChoice('axe'), 'current');
  for (const style of WEAPON_SOUND_STYLES) {
    for (const name of ['hit', 'crit', 'explode', 'rain', 'evolve', 'bossslain']) assert.deepEqual(weaponSoundRecipe(name, style.id), []);
  }
  for (const name of WEAPON_SOUND_NAMES) assert.deepEqual(weaponSoundRecipe(name, 'current'), []);
});

test('all three alternatives have finite short envelopes and distinct axe voices', () => {
  const axes = new Set();
  for (const style of WEAPON_SOUND_STYLES.slice(1)) {
    axes.add(JSON.stringify(weaponSoundRecipe('axe', style.id)));
    for (const name of WEAPON_SOUND_NAMES) for (const pitch of [0.5, 1, 1.6, NaN]) {
      const layers = weaponSoundRecipe(name, style.id, { pitch });
      assert.ok(layers.length >= 2);
      for (const layer of layers) {
        for (const field of ['f0', 'f1', 'dur', 'attack', 'vol']) assert.ok(Number.isFinite(layer[field]), `${style.id}/${name}/${field}`);
        assert.ok(layer.dur < 0.25 && layer.dur > layer.attack);
        assert.ok(layer.f0 > 0 && layer.f1 > 0 && layer.vol > 0 && layer.vol < 0.2);
      }
    }
  }
  assert.equal(axes.size, 3);
});

test('the audition uses real axe volleys: one at level 1 and three at maximum', () => {
  const captures = [];
  for (const level of [1, MAX_WEAPON_LEVEL]) {
    const { game: g, weapon: w } = makeWeaponPreview('axe', level, { headless: true });
    const times = [], push = g.projectiles.push.bind(g.projectiles);
    g.projectiles.push = (...shots) => { for (const shot of shots) if (shot.w === w) times.push(g.clock); return push(...shots); };
    for (let i = 0; i < PREVIEW_SECONDS * 60; i++) g.update(1 / 60);
    assert.equal(g.state, 'play');
    assert.equal(g.kills, 0);
    assert.equal(w.level, level);
    assert.equal(g.player.weapons.length, 1);
    assert.equal(g.player.passives.size, 0);
    captures.push(times);
  }
  assert.ok(captures[0].length >= 5, 'several complete real attack cycles');
  assert.equal(captures[1].length, captures[0].length * 3);
  assert.ok(captures[1][1] - captures[1][0] >= 0.08 && captures[1][1] - captures[1][0] <= 0.12, 'the real 100ms volley spacing is retained');
  assert.ok(captures[0][1] - captures[0][0] >= 1.25, 'the real cooldown is retained');
});

test('every shipped weapon, evolution and fusion plays real attack cues in an isolated practice run', () => {
  const covered = new Set();
  for (const choice of PREVIEW_WEAPONS) for (const level of choice.group === 'Fusions' ? choice.forms : [1, MAX_WEAPON_LEVEL, ...choice.forms]) {
    const { game: g, weapon: w } = makeWeaponPreview(choice.id, level, { headless: true });
    covered.add(w.id);
    const cues = [];
    g.onWeaponCue = (id, name) => cues.push([id, name]);
    for (let i = 0; i < PREVIEW_SECONDS * 60; i++) g.update(1 / 60);
    assert.ok(cues.length, `${choice.id}/${level}: a playable weapon cue`);
    assert.ok(cues.every(([id]) => id === choice.id), `${choice.id}/${level}: isolated sound`);
    assert.equal(g.state, 'play', `${choice.id}/${level}`);
    assert.equal(w.level, typeof level === 'string' ? MAX_WEAPON_LEVEL : level);
    assert.equal(g.player.weapons.length, 1);
    assert.equal(g.player.hero.id, choice.hero);
  }
  assert.deepEqual(covered, new Set(Object.keys(WEAPONS)));
});
