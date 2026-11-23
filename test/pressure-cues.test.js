// The cues that had borrowed the hero's own sounds (BW-4 of the 22 November 2026 pass; the recipes
// are audio.js's): a Shaman's rally and a Gem Eater's gulp heard only from one on the screen (or
// nearly), panned to where it stands, a champion's horn and the Gilded Thief's coins as each comes.
// Played through sfx() on a stand-in AudioContext that notes every oscillator and panner it makes, so
// what a call made can be laid beside what the named recipe makes.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { shamanAI, gemEaterAI } from '../public/js/game/pressure.js';
import { initAudio, sfx } from '../public/js/engine/audio.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

let now = 10, made = null;
const param = (value) => ({ value, setValueAtTime(v) { this.f0 ??= v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
const node = (extra = {}) => ({ connect: (to) => to, disconnect() {}, start() {}, stop() {}, ...extra });
class Context {
  constructor() { this.state = 'running'; this.sampleRate = 100; this.destination = node(); }
  get currentTime() { return now; }
  createGain() { return node({ gain: param(1) }); }
  createOscillator() {
    const o = node({ type: 'sine', frequency: param(440), detune: { value: 0 } });
    made?.oscs.push(o);
    return o;
  }
  createBufferSource() { return node({ buffer: null, loop: false, playbackRate: { value: 1 } }); }
  createBiquadFilter() { return node({ type: 'lowpass', frequency: param(350), Q: { value: 1 } }); }
  createStereoPanner() {
    const p = node({ pan: { value: 0 } });
    made?.pans.push(p);
    return p;
  }
  createDynamicsCompressor() { return node(Object.fromEntries(['threshold', 'knee', 'ratio', 'attack', 'release'].map((k) => [k, { value: 0 }]))); }
  createBuffer(channels, frames) { return { duration: frames / this.sampleRate, getChannelData: () => new Float32Array(frames) }; }
  resume() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
}
const fetchWas = globalThis.fetch;
globalThis.window = { AudioContext: Context };
globalThis.fetch = () => Promise.reject(new Error('no files here'));
initAudio();
delete globalThis.window;
globalThis.fetch = fetchWas;

// A sound's voice is let go 160 ms after it (a timer): held here and let go as the test moves on.
const held = [], setTimeoutWas = globalThis.setTimeout;
// What fn played: each oscillator's wave and first pitch, and each panner's pan. Time moves on 2 s
// after, past every limit, so the next call is heard if it asks.
function heard(fn) {
  made = { oscs: [], pans: [] };
  globalThis.setTimeout = (f) => held.push(f);
  try {
    fn();
  } finally {
    globalThis.setTimeout = setTimeoutWas;
  }
  const out = { tones: made.oscs.map((o) => `${o.type} ${o.frequency.f0}`), pans: made.pans.map((p) => p.pan.value) };
  made = null;
  now += 2;
  held.splice(0).forEach((f) => f());
  return out;
}
const recipe = (name, pan) => heard(() => sfx(name, pan === undefined ? {} : { pan }));

function gameCase(fn) {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(23);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
const foe = (g, type, dx, dy = 0) => {
  const e = g.spawnEnemy(type, g.player.x + dx, g.player.y + dy, { instant: true, hpMul: 100 });
  e.spd = 0;
  return e;
};

test('the stand-in hears a sound by its recipe, and the four cues have recipes of their own', () => {
  for (const name of ['rally', 'gulp', 'champion', 'thief']) assert.ok(recipe(name).tones.length > 0, name);
  assert.notDeepEqual(recipe('rally').tones, recipe('heal').tones);
  assert.notDeepEqual(recipe('gulp', 0.5).tones, recipe('gem', 0.5).tones);
});

test("a Shaman's rally is its own grunts, panned to it, from one on the screen; none from one off it", () => gameCase((g, p) => {
  const on = foe(g, 'shaman', 120), off = foe(g, 'shaman', g.cam.W + 400);
  g.grid.rebuild(g.enemies, p.x, p.y);
  on.data.rallyT = 0;
  assert.deepEqual(heard(() => shamanAI(on, 1 / 60)), recipe('rally', 120 / 200));
  off.data.rallyT = 0;
  assert.deepEqual(heard(() => shamanAI(off, 1 / 60)), { tones: [], pans: [] }, 'not heard off the screen');
  assert.ok(off.data.rallyT > 0 && g.effects.length > 0, 'it rallies all the same');
  // Just past the camera's left edge, in the 40 px about it: heard, from the far left.
  const edge = foe(g, 'shaman', g.cam.x - 20 - p.x);
  g.grid.rebuild(g.enemies, p.x, p.y);
  edge.data.rallyT = 0;
  assert.deepEqual(heard(() => shamanAI(edge, 1 / 60)), recipe('rally', -1));
}));

test("a Gem Eater's gulp is its own, panned to it, from one on the screen; none from one off it", () => gameCase((g, p) => {
  for (const [dx, pan] of [[-80, -80 / 200], [g.cam.W + 400, null]]) {
    const e = foe(g, 'gemeater', dx);
    g.pickups.length = 0;
    g.dropGem(e.x + 2, e.y, 5);
    const got = heard(() => gemEaterAI(e, 1 / 60));
    assert.equal(e.ate, 5, 'eaten');
    assert.deepEqual(got, pan === null ? { tones: [], pans: [] } : recipe('gulp', pan));
  }
}));

test("a champion comes on its horn call, not a charger's dash; one in the night's last stand comes quietly", () => gameCase((g) => {
  const loud = heard(() => assert.ok(g.spawner.spawnElite(8)));
  assert.deepEqual(loud, recipe('champion'));
  assert.notDeepEqual(loud, recipe('charge'));
  assert.deepEqual(heard(() => assert.ok(g.spawner.spawnElite(8, null, true))).tones, [], 'the last stand: no sting');
}));

test('the Gilded Thief comes on a run of coins up to a bell, not the one coin of every pickup', () => gameCase((g) => {
  const got = heard(() => g.spawner.spawnThief(6));
  assert.ok(g.enemies.some((e) => e.type === 'thief'), 'it came');
  assert.deepEqual(got, recipe('thief'));
  assert.notDeepEqual(got, recipe('coin'));
}));
