import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { HEROES } from '../public/js/data/heroes.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { FIELD_BANKS, FIELD_CUES } from '../public/js/engine/foley-map.js';
import { fieldKey, fieldReady, playField, prepareField, struckMaterial } from '../public/js/engine/foley.js';
import { decodeSample, stripLead } from '../public/js/engine/sample-strip.js';

test('a decoder failure rejects once when the browser reports it by callback and promise', async () => {
  const error = new Error('truncated');
  const ctx = { decodeAudioData(bytes, ok, fail) { fail(error); return Promise.reject(error); } };
  await assert.rejects(decodeSample(ctx, new ArrayBuffer(16)), error);
});

test('padded MP3 strips compensate the lead at either device rate and reject stale assets', () => {
  // Source and decoded lengths from a real Windows Firefox session.
  for (const [frames, actual] of [[2890031, 2890991], [1958863, 1960175], [3921433, 3923183], [5120479, 5121263]]) {
    for (const rate of [44100, 48000]) {
      const buffer = { duration: Math.round(actual * rate / 44100) / rate };
      assert.equal(stripLead(buffer, frames, true), 576 / 44100);
      assert.equal(stripLead(buffer, frames, false), null);
      assert.equal(stripLead({ duration: frames / 44100 }, frames, true), 0);
      assert.equal(stripLead({ duration: buffer.duration + .001 }, frames, true), null);
    }
  }
  assert.equal(stripLead({}, 2048, false), null);
});

test('every weapon, evolution and fusion has recorded alternates and every ultimate has a cue', () => {
  for (const [id, w] of Object.entries(WEAPONS)) {
    const key = w.fusion ? 'fusion-' + id : id;
    const [, hit, ...takes] = FIELD_CUES[key];
    assert.ok(takes.length >= (w.fusion ? 4 : 6), id);
    if (!w.fusion) assert.ok(FIELD_CUES['strike-' + hit], id);
  }
  for (const { ult } of Object.values(HEROES)) assert.ok(FIELD_CUES[fieldKey('ult', { kind: ult })], ult);
  for (const id of ['glaive', 'lodestar', 'copper_return']) {
    for (const cue of ['glaiveBack', 'glaiveCatch']) assert.ok(FIELD_CUES[fieldKey(cue, { formId: id })], id);
  }
});

test('both codecs match the deployed versions, and all cuts are isolated and inside the strip', () => {
  const end = {};
  for (const [id, [frames, ogg, mp3]] of Object.entries(FIELD_BANKS)) {
    for (const [ext, hash] of Object.entries({ ogg, mp3 })) {
      const file = new URL('../public/audio/sfx/field/' + id + '.' + ext, import.meta.url);
      assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 12), hash);
    }
    assert.ok(frames > 44100);
    end[id] = 0;
  }
  for (const [key, [id, , ...cuts]] of Object.entries(FIELD_CUES)) {
    assert.ok(cuts.length && !(cuts.length % 2), key);
    for (let n = 0; n < cuts.length; n += 2) {
      const [start, length] = cuts.slice(n);
      assert.ok(length > 0 && start >= end[id] + 441, key);
      end[id] = start + length;
      assert.ok(end[id] < FIELD_BANKS[id][0], key);
    }
  }
});

test('target selection prioritises real blocks, modifiers and armour over death effects', () => {
  const knight = { def: { sprite: 'thornknight', death: 'sap' } };
  assert.equal(struckMaterial(knight), 'plate');
  assert.equal(struckMaterial({ ...knight, mod: { id: 'stone' } }), 'stone');
  assert.equal(struckMaterial(knight, true), 'shield');
  for (const [death, key] of Object.entries({ bones: 'bone', goo: 'slime', ice: 'shell', sand: 'stone',
    sap: 'bark', ecto: 'ghost', blood: 'flesh' })) assert.equal(struckMaterial({ def: { death } }), key);
  assert.notEqual(fieldKey('hit', { formId: 'sword' }), fieldKey('hit', { formId: 'bow' }));
  assert.equal(fieldKey('hit', { formId: 'sanctuary' }), 'sanctuary');
  assert.equal(fieldKey('explode', { formId: 'hellfire' }), 'blast-fire');
  assert.ok(FIELD_CUES[fieldKey('enemyshot', { kind: 'arrow' })]);
  assert.equal(new Set([0, 1, 2, 3, 4].map(size => fieldKey('gear', { size }))).size, 5);
});

function setup(t, respond = () => 'ok') {
  const starts = [], requests = [];
  const previous = globalThis.fetch;
  globalThis.fetch = async url => {
    const [bank, ext] = url.pathname.split('/').pop().split('.');
    requests.push(bank + '.' + ext);
    const result = respond(bank, ext);
    return { ok: result !== 'failed', async arrayBuffer() { return { bank, result }; } };
  };
  t.after(() => { globalThis.fetch = previous; });
  const ctx = {
    decodeAudioData({ bank, result }, ok, fail) {
      if (result === 'bad') return fail();
      ok({ bank, numberOfChannels: 1, duration: result === 'short' ? 1 : FIELD_BANKS[bank][0] / 44100 });
    },
    createGain() { return { gain: {}, connect() {} }; },
    createBufferSource() {
      return { playbackRate: {}, connect() {}, start(time, offset, duration) {
        const [key] = Object.entries(FIELD_CUES).find(([, [bank, , ...cuts]]) => bank === this.buffer.bank &&
          cuts.some((s, i) => !(i % 2) && Math.abs(s / 44100 - offset) < 1e-8 && cuts[i + 1] / 44100 === duration));
        starts.push({ key, time, offset, rate: this.playbackRate.value });
      } };
    },
  };
  const play = (name, opts, time, activity) => playField(ctx, {}, name, opts, time, activity);
  return { ctx, starts, play, requests };
}

test('loads once, falls through corrupt/incomplete audio, and failures stay local to the strip', async t => {
  const { ctx, requests, play } = setup(t, (bank, ext) => {
    if (bank === 'wild') return 'failed';
    return ext === 'mp3' ? (bank === 'steel' ? 'short' : 'bad') : 'ok';
  });
  const ready = prepareField(ctx, true);
  assert.equal(ready, prepareField(ctx));
  assert.equal(play('slash', {}, 0), false);
  await ready;
  assert.equal(fieldReady(ctx), false);
  assert.equal(requests.length, 2 * Object.keys(FIELD_BANKS).length);
  assert.equal(requests[0], 'steel.mp3');
  assert.equal(play('slash', {}, 1), true);
  assert.equal(play('zap', {}, 1), false);
});

test('misses have no body, real hits add material and critical detail, using no gameplay RNG', async t => {
  const { ctx, starts, play } = setup(t);
  await prepareField(ctx);
  assert.ok(fieldReady(ctx));
  const saved = Math.random;
  Math.random = () => assert.fail('audio must use its own random sequence');
  try {
    for (let i = 0; i < 6; i++) play('slash', { weaponId: 'sword' }, i);
    assert.deepEqual(starts.map(x => x.key), Array(6).fill('sword'));
    assert.equal(new Set(starts.map(x => x.offset)).size, 5);
    assert.equal(starts[0].offset, starts[5].offset);
    play('crit', { formId: 'sword', surface: 'plate' }, 5);
    assert.deepEqual(starts.slice(6).map(x => x.key), ['strike-cut', 'target-plate', 'strike-critical']);
    assert.ok(starts[6].time > starts[5].time);
    play('hit', { formId: 'bow', surface: 'flesh' }, 6);
    assert.deepEqual(starts.slice(-2).map(x => x.key), ['strike-shaft', 'target-flesh']);
  } finally { Math.random = saved; }
});

test('a point blank arrow and a long flight each keep their own impact time', async t => {
  const { ctx, starts, play } = setup(t);
  await prepareField(ctx);
  const shot = { weaponId: 'bow', formId: 'bow' };
  const hit = { formId: 'bow', surface: 'bone' };
  play('arrow', shot, 1);
  play('hit', hit, 1.01);
  play('arrow', shot, 2);
  play('hit', hit, 2.19);
  assert.deepEqual(starts.filter(s => s.key === 'strike-shaft').map(s => s.time), [1.048, 2.19]);
  // The target responds only after the shaft lands.
  assert.ok(starts[2].time > starts[1].time && starts[5].time > starts[4].time);
});

test('the first heartbeat shortens its answer as health falls, and stairs follow travel direction', async t => {
  const { ctx, starts, play } = setup(t);
  await prepareField(ctx);
  play('heartbeat', { size: 1 }, 0);
  play('heartbeat', { size: 2 }, 1);
  assert.deepEqual(starts.filter(s => s.key === 'heart-answer').map(s => s.time), [.18, 1.09]);
  for (const kind of ['enter', 'exit']) {
    for (const size of [1, 2]) play('stair', { kind, size }, starts.length);
  }
  assert.deepEqual(starts.slice(4).map(s => s.key), ['catch-high', 'catch-low', 'catch-low', 'catch-high']);
  const heralds = 'boneking butcher lich demonlord pharaoh frostgiant thornqueen pitlord'.split(' ');
  assert.ok(heralds.every(kind => fieldKey('boss', { kind }) === 'herald-' + kind));
  assert.equal(fieldKey('boss', { kind: 'new' }), 'herald-unknown');
  assert.equal(fieldKey('slash', { weaponSound: false }), 'hostile-blade');
  assert.equal(fieldKey('whoosh', { weaponSound: false }), 'gust');
});

test('warning calls match enemy and direction without crossing the player', async t => {
  const { ctx, starts, play } = setup(t);
  const pan = [];
  ctx.createStereoPanner = () => ({ connect() {}, pan: {
    setValueAtTime(p, t) { pan.push([p, t]); },
    linearRampToValueAtTime(p, t) { pan.push([p, t]); },
  } });
  await prepareField(ctx);
  play('warnpack', { kind: 'wolf', from: [-1, 0] }, 0);
  play('warnpack', { kind: 'hellhound', from: [1, 0] }, 1);
  play('warnpack', { kind: 'goblin', from: [0, -2] }, 2);
  play('warnswarm', { from: [0, 3] }, 3);
  assert.deepEqual(starts.map(s => s.key), ['wolfpack', 'hellhounds', 'warnpack', 'warnswarm']);
  assert.deepEqual(pan, [[-.68, 0], [-.68 * .45, .65], [.68, 1], [.68 * .45, 1.65]]);
  assert.ok(starts[2].rate > 1 && starts[3].rate < 1);
});

test('a barrage groups repeated notes while leaving room for blocks, damage and catches', async t => {
  const { ctx, starts, play } = setup(t);
  await prepareField(ctx);
  for (let i = 0; i < 120; i++) {
    play('hit', { formId: 'bow', surface: 'flesh' }, i / 120, 25);
    play('arrow', { formId: 'bow', followup: i !== 0 }, i / 120, 25);
    play('die', { kind: 'bones' }, i / 120, 25);
    if (i === 30) {
      play('hit', { formId: 'bow', surface: 'shield' }, i / 120, 25);
      play('hurt', {}, i / 120, 25);
      play('glaiveCatch', { formId: 'lodestar' }, i / 120, 25);
    }
  }
  for (const key of ['target-shield', 'hurt', 'lodestar-catch']) assert.equal(starts.filter(s => s.key === key).length, 1);
  assert.ok(starts.length < 30 && starts.length > 10, starts.length);
});
