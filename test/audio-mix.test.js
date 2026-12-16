// The effects mix (the 2026-11-22 pass), driven through sfx() on a stand-in AudioContext that keeps
// every node it makes: the fight's sounds on a bus of their own that dips under the cues that tell the
// player something, deaths by kind through the limiter, each Epic on a spoils page heard, a hidden
// page quiet, and the new cues' recipes (the taken card's at size 1 exactly the two notes it was).
import test from 'node:test';
import assert from 'node:assert/strict';

let now = 10;
const made = [];
class Param {
  constructor(value = 1) { this.value = value; this.events = []; }
  setValueAtTime(v, t) { this.value = v; this.events.push(['set', v, t]); }
  linearRampToValueAtTime(v, t) { this.events.push(['ramp', v, t]); }
  exponentialRampToValueAtTime(v, t) { this.events.push(['exp', v, t]); }
  setTargetAtTime(v, t, c) { this.value = v; this.events.push(['target', v, t, c]); }
  cancelScheduledValues(t) { this.events.push(['cancel', t]); }
}
const node = (kind, extra = {}) => {
  const n = { kind, connections: [], connect(to) { this.connections.push(to); return to; }, disconnect() {}, ...extra };
  made.push(n);
  return n;
};
const source = (kind, extra) => node(kind, { ...extra, start(t) { this.at = t; }, stop(t) { this.end = t; } });
class Context {
  constructor() { this.state = 'running'; this.sampleRate = 100; this.destination = node('out'); this.resumes = 0; this.suspends = 0; }
  get currentTime() { return now; }
  createGain() { return node('gain', { gain: new Param() }); }
  createOscillator() { return source('osc', { type: 'sine', frequency: new Param(440), detune: { value: 0 } }); }
  createBufferSource() { return source('noise', { buffer: null, loop: false, playbackRate: { value: 1 } }); }
  createBiquadFilter() { return node('filter', { type: 'lowpass', frequency: new Param(350), Q: { value: 1 } }); }
  createStereoPanner() { return node('panner', { pan: new Param(0) }); }
  createDynamicsCompressor() { return node('comp', Object.fromEntries(['threshold', 'knee', 'ratio', 'attack', 'release'].map((k) => [k, { value: 0 }]))); }
  createBuffer(channels, frames) { return { duration: frames / this.sampleRate, getChannelData: () => new Float32Array(frames) }; }
  resume() { this.resumes++; this.state = 'running'; return Promise.resolve(); }
  suspend() { this.suspends++; this.state = 'suspended'; return Promise.resolve(); }
}

// The rain bed uses a cleanup timer. Combat voices expire on the audio clock.
const timers = [];
const later = (secs) => {
  now += secs;
  if (secs >= 0.16) timers.splice(0).forEach((fn) => fn());
};
let onVisibility = null;
const doc = { hidden: false, addEventListener: (name, fn) => { if (name === 'visibilitychange') onVisibility = fn; } };
Object.assign(globalThis, { window: { AudioContext: Context }, document: doc });
globalThis.setTimeout = (fn) => timers.push(fn);
globalThis.fetch = () => Promise.reject(new Error('no files here'));

const audio = await import('../public/js/engine/audio.js?audio-mix-test');
audio.initAudio();
const [, sfxBus, , , duck, combatBus, crowd] = made.filter((n) => n.kind === 'gain');
const during = (fn) => { const from = made.length; fn(); return made.slice(from); };
const oscs = (nodes) => nodes.filter((n) => n.kind === 'osc');
// Where a sound's nodes lead: the buses they connect to.
const reaches = (nodes, bus) => nodes.some((n) => n.connections.includes(bus));

test('the combat bus comes after the others and feeds the effects bus, so the effects volume still applies', () => {
  assert.deepEqual(combatBus.connections, [crowd]);
  assert.deepEqual(crowd.connections, [sfxBus]);
  assert.equal(duck.connections[0].kind, 'comp');
});

test('village ambience stays on the effects bus, fades with distance and ends without cleanup', () => {
  const fire = during(() => audio.villageBed(0, 0, 0));
  assert.ok(fire.some(n => n.kind === 'noise') && reaches(fire, sfxBus));
  assert.ok(fire.filter(n => n.kind === 'noise').every(n => n.end < now + 0.7));
  assert.equal(during(() => audio.villageBed(0.1, 0, 0)).length, 0, 'same beat');
  assert.equal(during(() => audio.villageBed(2, 180, 90)).length, 0, 'outside the fire');
  const calls = during(() => audio.villageBed(13 / 7, 180, 90));
  const quieter = during(() => audio.villageBed(66 / 7, 180, 90, true));
  assert.equal(oscs(calls).length, 2);
  assert.ok(reaches(calls, sfxBus));
  const level = nodes => nodes.find(n => n.kind === 'gain').gain.events.find(e => e[0] === 'ramp')[1];
  assert.equal(level(quieter), level(calls) / 4);
  audio.setVolumes(1, 0);
  try {
    assert.equal(during(() => audio.villageBed(4, 0, 0)).length, 0);
  } finally { audio.setVolumes(0.55, 0.75); }
});

test('village footsteps change surface and pitch on the stride, with a separate short gate chime', () => {
  const step = (kind, pitch) => during(() => audio.sfx('villageStep', { kind, pitch }));
  const stone = step('stone', 0.96);
  assert.equal(step('stone', 1.04).length, 0, 'a repeated frame never doubles a footfall');
  later(0.3);
  const other = step('stone', 1.04);
  assert.ok(oscs(stone)[0].frequency.value < oscs(other)[0].frequency.value);
  later(0.3);
  const grass = step('grass', 1.04);
  assert.equal(oscs(grass).length, 0, 'no hard heel on grass');
  assert.ok(grass.some(n => n.kind === 'noise'));
  const gates = during(() => audio.sfx('leaveTown'));
  assert.deepEqual(oscs(gates).map(n => n.frequency.value), [220, 440, 659, 880, 1766]);
  assert.ok(gates.some(n => n.kind === 'noise'));
  assert.equal(during(() => audio.sfx('leaveTown')).length, 0);
  for (const nodes of [stone, other, grass, gates]) {
    assert.ok(reaches(nodes, sfxBus) && !reaches(nodes, combatBus));
    const sources = nodes.filter(n => n.kind === 'noise' || n.kind === 'osc');
    assert.ok(sources.every(n => n.end - sources[0].at < (nodes === gates ? 0.9 : 0.22)));
  }
});

test('a crypt hold sounds each step just once on the effects bus with no note scheduled for a cancelled hold', () => {
  const fire = (a, b, d, kind) => during(() => audio.stairSound(a, b, d, kind));
  for (const [direction, seconds, hz] of [['enter', 0.5, 23], ['exit', 0.5, 60], ['exit', 1, 144]]) {
    const notes = [];
    for (let i = 0; i < seconds * hz; i++) {
      later(1 / hz);
      const made = fire(i / hz, (i + 1) / hz, seconds, direction);
      if (!made.length) continue;
      assert.ok(reaches(made, sfxBus) && !reaches(made, combatBus));
      const tones = oscs(made);
      assert.ok(tones.every(t => t.at < now + 0.04 && t.end < now + 0.28));
      notes.push(tones[1].frequency.events[0][1]);
    }
    assert.deepEqual(notes, direction === 'enter' ? [523.25, 392] : [392, 523.25]);
  }
  later(0.5);
  assert.equal(fire(0, 0.1, 0.5, 'enter').length, 0);
  assert.ok(fire(0.1, 0.17, 0.5, 'enter').length);
  assert.equal(fire(0.1, 0.17, 0.5, 'enter').length, 0, 'rapid resetting cannot stack voices');
  later(0.5);
  assert.equal(fire(0.17, 0, 0.5, 'enter').length, 0);
  assert.equal(fire(0, 0.6, 0.5, 'enter').length, 0, 'a completed door has its own sound');
});

test("the fight's sounds go through the combat bus, the cues over it straight to the effects bus", () => {
  later(1);
  const die = during(() => audio.sfx('die'));
  assert.ok(reaches(die, combatBus) && !reaches(die, sfxBus), 'a death is the fight');
  const panned = during(() => audio.sfx('bones', { pan: 0.5 }));
  assert.ok(panned.some((n) => n.kind === 'panner' && n.connections.includes(combatBus)), 'panned, still the fight');
  const gem = during(() => audio.sfx('gem'));
  assert.ok(reaches(gem, sfxBus) && !reaches(gem, combatBus), 'a gem is a pip the player counts');
  // A weapon's chosen alternative sound goes the same way.
  audio.setWeaponSoundAudition('tempered');
  const slash = during(() => audio.weaponSfx({ id: 'sword' }, 'slash'));
  audio.setWeaponSoundAudition(null);
  assert.ok(slash.length && reaches(slash, combatBus) && !reaches(slash, sfxBus), 'a launch is the fight');
});

test('a cue dips the fight by 6 dB for its time; a shorter one never cuts a longer dip short', () => {
  later(5);
  const low = Math.pow(10, audio.COMBAT_DUCK.db / 20), at = now, end = at + audio.CUTS.find;
  const before = combatBus.gain.events.length;
  audio.sfx('find');
  assert.deepEqual(combatBus.gain.events.slice(before), [
    ['cancel', at], ['set', 1, at], ['ramp', low, at + 0.03], ['set', low, end - 0.2], ['ramp', 1, end],
  ]);
  // Its limit swallows a second find in the same moment: no second dip.
  const n = combatBus.gain.events.length;
  audio.sfx('find');
  assert.equal(combatBus.gain.events.length, n);
  later(5);
  const stir = now + audio.CUTS.rumble;
  audio.sfx('rumble');
  later(0.1);
  audio.sfx('hurt');
  assert.deepEqual(combatBus.gain.events.at(-1), ['ramp', 1, stir], "the hurt's dip ends with the stir's");
  // db 0 is the switch that turns it off.
  const m = combatBus.gain.events.length;
  audio.duckCombat(1, 0);
  assert.equal(combatBus.gain.events.length, m);
});

test('gear dips the fight from Enchanted up and ducks the music from Epic up', () => {
  for (const [size, dips, ducked] of [[1, false, false], [2, true, false], [3, true, true], [4, true, true]]) {
    later(5);
    const c = combatBus.gain.events.length, d = duck.gain.events.length;
    audio.sfx('gear', { size });
    assert.equal(combatBus.gain.events.length > c, dips, `rarity ${size} dips the fight: ${dips}`);
    assert.equal(duck.gain.events.length > d, ducked, `rarity ${size} ducks the music: ${ducked}`);
  }
});

test('a screen cleared at once is one rattle and one squelch a frame', () => {
  later(5);
  assert.equal(oscs(during(() => { for (let i = 0; i < 40; i++) audio.sfx('bones', { pitch: 1 }); })).length, 3, "one skeleton's rattle, three clicks");
  assert.equal(oscs(during(() => { for (let i = 0; i < 40; i++) audio.sfx('goo', { pitch: 1 }); })).length, 1);
  assert.equal(oscs(during(() => { for (let i = 0; i < 40; i++) audio.sfx('die', { pitch: 1 }); })).length, 1);
  // The next frame's rattle (a Necromancer's raise, say) still sounds.
  later(1 / 60);
  assert.equal(oscs(during(() => audio.sfx('bones'))).length, 3);
});

test('each Epic and Legendary on a spoils page rings, 0.22 s apart; one frame folds into one', () => {
  for (const name of ['epic', 'legendary']) {
    later(5);
    const one = oscs(during(() => audio.sfx(name))).length;
    assert.ok(one > 0);
    assert.equal(oscs(during(() => audio.sfx(name))).length, 0, 'the same frame');
    later(0.22);
    assert.equal(oscs(during(() => audio.sfx(name))).length, one, 'the next reel');
  }
});

test("a taken card's sound at size 1 is the two notes it always was; bigger cards add to it", () => {
  later(5);
  const trace = (nodes, t) => oscs(nodes).map((o) => ({
    type: o.type, f: o.frequency.events.map(([k, v, at]) => [k, v, +(at - t).toFixed(9)]),
    env: o.connections[0].gain.events.map(([k, v, at]) => [k, v, +(at - t).toFixed(9)]),
    stop: +(o.end - t).toFixed(9), to: o.connections[0].connections[0] === sfxBus,
  }));
  // The recipe as it stood before the pass: two square notes, 784 then 1175 Hz (at 0.09 since the
  // likeability pass of 22 November 2026 lifted it over a coin's level, AU-5).
  const old = [[0, 784, 0.06], [0.07, 1175, 0.15]].map(([d, f, dur]) => ({
    type: 'square', f: [['set', f, d]], env: [['set', 0.0001, d], ['ramp', 0.09, +(d + 0.002).toFixed(9)], ['exp', 0.0001, +(d + dur).toFixed(9)]],
    stop: +(d + dur + 0.05).toFixed(9), to: true,
  }));
  let t = now + 0.005;
  assert.deepEqual(trace(during(() => audio.sfx('pick')), t), old);
  later(1);
  t = now + 0.005;
  assert.deepEqual(trace(during(() => audio.sfx('pick', { size: 1 })), t), old);
  later(1);
  assert.equal(oscs(during(() => audio.sfx('pick', { size: 2 }))).length, 3, 'a NEW card: the octave rings on');
  later(1);
  const gold = during(() => audio.sfx('pick', { size: 3 }));
  assert.equal(oscs(gold).length, 5, 'a gold card: a thump under it, a bell over it');
  assert.equal(gold.filter((n) => n.kind === 'noise').length, 1, 'and a shimmer');
});

test("a card's flip grows with its back, and the lucky fourth has a run of its own", () => {
  const count = (size) => { later(1); return oscs(during(() => audio.sfx('flip', { size }))).length; };
  const [plain, fresh, gold] = [count(1), count(2), count(3)];
  assert.ok(plain >= 1 && fresh > plain && gold > fresh, `${plain} < ${fresh} < ${gold}`);
  later(1);
  assert.equal(oscs(during(() => audio.sfx('lucky'))).length, 4);
});

test("the cues that had borrowed the hero's sounds are tones only: no dice rolled", () => {
  const random = Math.random;
  let rolls = 0;
  Math.random = () => { rolls++; return random(); };
  try {
    for (const name of ['rally', 'gulp', 'champion', 'thief', 'boon']) {
      later(2);
      const nodes = during(() => audio.sfx(name, { pan: 0.3 }));
      assert.ok(oscs(nodes).length > 0, `${name} sounds`);
      assert.ok(!nodes.some((n) => n.kind === 'noise'), `${name} has no noise`);
    }
  } finally {
    Math.random = random;
  }
  assert.equal(rolls, 0);
  // None of them ducks the music.
  for (const name of ['rally', 'gulp', 'champion', 'thief', 'boon', 'flip', 'lucky']) assert.ok(!audio.ducks(name), name);
});

test('out of sight no sound is made, and back in sight they sound again', () => {
  later(5);
  doc.hidden = true;
  onVisibility();
  assert.equal(oscs(during(() => audio.sfx('find'))).length, 0, 'it would ring out on the way back');
  doc.hidden = false;
  onVisibility();
  later(1);
  assert.ok(oscs(during(() => audio.sfx('find'))).length > 0);
});

test('the rain bed stops once held at nothing a while, and the next rain starts a fresh one', () => {
  later(1);
  const loop = (nodes) => nodes.find((n) => n.kind === 'noise' && n.loop);
  const first = loop(during(() => audio.weatherBed(0.6)));
  assert.ok(first, 'the rain loops');
  for (let i = 0; i < 8; i++) { later(1); audio.weatherBed(0.6); }
  assert.ok(!Object.hasOwn(first, 'end'), 'held while it rains');
  // The rain passes (held at nothing), then the bed is called no more (the menus).
  for (let i = 0; i < 3; i++) { later(1); audio.weatherBed(0); }
  assert.ok(!Object.hasOwn(first, 'end'), 'still fading');
  later(2);
  assert.ok(Object.hasOwn(first, 'end'), 'stopped');
  const next = loop(during(() => audio.weatherBed(0.6)));
  assert.ok(next && next !== first, 'a fresh bed for the next rain');
});

test('swarm and pack cues approach from their warned side, with a higher call from the north', () => {
  for (const name of ['warnswarm', 'warnpack']) {
    const sound = from => {
      later(2);
      return during(() => audio.sfx(name, { from }));
    };
    for (const side of [-1, 1]) {
      const nodes = sound([side * 300, 0]);
      const pans = nodes.filter(n => n.kind === 'panner');
      assert.equal(pans.length, 1, 'one moving source for the whole call');
      const [start, end] = pans[0].pan.events;
      assert.ok(start[1] * side > end[1] * side && end[1] * side > 0);
      assert.ok(end[2] > start[2] && Math.abs(start[1]) < 1);
      assert.ok(pans[0].connections.includes(sfxBus));
    }
    const pitch = from => oscs(sound(from))[0].frequency.events[0][1];
    assert.ok(pitch([0, -200]) > pitch(null) && pitch(null) > pitch([0, 100]));
    assert.equal(pitch([3, 4]), pitch([300, 400]), 'distance does not change direction');
    assert.ok(!during(() => audio.sfx('gem')).some(n => n.kind === 'panner'), 'no pan on the next cue');
  }
});

test('the three seal strikes climb to the octave and resolve over combat, without borrowing a chest cue', () => {
  later(2);
  const strike = (name, size) => {
    later(0.35);
    const nodes = during(() => audio.sfx(name, { size }));
    assert.ok(reaches(nodes, sfxBus) && !reaches(nodes, combatBus));
    assert.ok(audio.CUTS[name] && audio.limited(name));
    return oscs(nodes);
  };
  const call = strike('sunrise'), one = strike('sunseal', 1), two = strike('sunseal', 2), third = strike('suncrown');
  const pitch = notes => notes[0].frequency.events[0][1];
  assert.ok(pitch(call) < pitch(one) && pitch(one) < pitch(two) && pitch(two) < pitch(third));
  assert.ok(Math.abs(pitch(third) / pitch(one) - 2) < 0.01);
  assert.ok(third.length > two.length);
});

test('saved mute starts silent, and dense combat uses neither gameplay random rolls nor one timer per voice', async () => {
  const fresh = await import('../public/js/engine/audio.js?audio-start-clock');
  const before = now, random = Math.random, pending = timers.length;
  try {
    now = 0;
    Math.random = () => assert.fail('audio used a gameplay roll');
    fresh.setVolumes(0, 0);
    const gains = during(() => fresh.initAudio()).filter(n => n.kind === 'gain');
    assert.equal(gains[1].gain.value, 0);
    assert.equal(gains[2].gain.value, 0);
    assert.equal(during(() => { fresh.sfx('bones'); fresh.weatherBed(1); }).length, 0);
    fresh.setVolumes(0, 0.5);
    const rattle = () => oscs(during(() => fresh.sfx('bones'))).length;
    assert.equal(rattle(), 3, 'a cue is audible from time zero');
    assert.equal(rattle(), 0, 'same-frame repeats are folded together');
    for (let i = 1; i < 6; i++) {
      now += 0.02;
      assert.equal(rattle(), 3);
    }
    now = 0.14;
    assert.equal(rattle(), 0, 'six voices in use');
    now = 0.16;
    assert.equal(rattle(), 3, 'one voice free without a timer callback');
    assert.ok(during(() => fresh.sfx('warnswarm')).some(n => n.kind === 'noise' && n.at > 0));
    assert.equal(timers.length, pending);
  } finally {
    now = before;
    Math.random = random;
  }
});

test('all eight arrival stings have the same warning but a distinct answer', () => {
  const answers = new Set();
  for (const kind of ['boneking', 'butcher', 'lich', 'demonlord', 'pharaoh', 'frostgiant', 'thornqueen', 'pitlord']) {
    later(2);
    const nodes = during(() => audio.sfx('boss', { kind }));
    assert.ok(reaches(nodes, sfxBus) && !reaches(nodes, combatBus));
    const pitches = oscs(nodes).map(n => n.frequency.events[0][1]);
    assert.equal(pitches[0], 110);
    assert.ok(pitches.length >= 4);
    answers.add(pitches.slice(3).join());
    for (const n of nodes.filter(n => n.kind === 'osc' || n.kind === 'noise'))
      assert.ok(n.at >= now && n.end > n.at && n.end < now + 2, kind);
  }
  assert.equal(answers.size, 8);
});

test('landscape calls leave room for warnings and never queue a backlog', () => {
  const game = { settings: {}, world: {}, look: { id: 'forest' }, clock: 4 };
  const call = () => during(() => audio.landscapeSound(game));
  assert.ok(reaches(call(), combatBus));
  assert.equal(call().length, 0);
  game.clock += 100;
  assert.equal(call().length, 0, 'clock jump within one audio frame');
  for (const id of ['forest', 'desert', 'frozen', 'meadow', 'hell']) {
    game.look.id = id;
    game.clock += 15;
    later(15);
    const visit = call();
    assert.ok(reaches(visit, combatBus), id);
    assert.equal(call().length, 0);
  }
  for (const key of ['boss', 'card', 'weather']) {
    game[key] = { now: { rain: 1 } };
    game.clock += 20;
    later(20);
    assert.equal(call().length, 0, key);
    delete game[key];
  }
  game.settings.weather = false;
  game.clock += 20;
  later(20);
  assert.equal(call().length, 0);
});

test('crowded combat eases down and recovers without lowering the warnings, gems or isolated hits', () => {
  now += 5;
  const pos = crowd.gain.events.length;
  audio.sfx('slash');
  audio.sfx('warnring');
  audio.sfx('gem');
  assert.equal(crowd.gain.events.length, pos, 'a lone swing and player feedback stay at their chosen levels');
  for (let i = 0; i < 10; i++) {
    now += .045;
    for (const id of ['hit', 'crit', 'slash', 'axe', 'aura', 'shard', 'bigdie']) audio.sfx(id);
  }
  const targets = crowd.gain.events.slice(pos).filter(event => event[0] === 'target');
  assert.ok(targets.some(ev => ev[1] < .6), 'the fight has built up');
  assert.ok(targets.every(ev => ev[1] >= .16 && ev[1] <= 1));
  assert.ok(targets.some(ev => ev[1] < .3), 'very dense waves leave space for the tune');
  assert.equal(targets.at(-1)[1], 1, 'recovery does not need another hit or a timer');
  assert.ok(targets.at(-1)[2] > now);
  const marker = crowd.gain.events.length;
  for (const id of ['hurt', 'warnswarm', 'furyready', 'levelup', 'boss']) { now += .1; audio.sfx(id); }
  assert.equal(crowd.gain.events.length, marker, 'warning sequences do not count as extra impacts');
});
