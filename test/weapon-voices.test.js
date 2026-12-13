import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { playWeaponVoice, weaponBuffer } from '../public/js/engine/weapon-voices.js';
import { WEAPON_SOUND_STYLES } from '../public/js/engine/weapon-sounds.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { makeWeaponPreview, PREVIEW_WEAPONS } from '../public/sound-lab/preview.js';

const ctx = {
  createBuffer(channels, n, rate) {
    assert.equal(channels, 1);
    const data = new Float32Array(n);
    return { getChannelData: () => data, sampleRate: rate, duration: n / rate };
  },
};

function rms(buffer, a = 0, b = buffer.duration) {
  const data = buffer.getChannelData(0).subarray(a * buffer.sampleRate, b * buffer.sampleRate);
  let sum = 0;
  for (const x of data) sum += x * x;
  return Math.sqrt(sum / data.length);
}

test('every weapon, evolution and fusion component renders a bounded, reusable voice in every style', () => {
  const found = new Set();
  for (const { id, forms } of PREVIEW_WEAPONS) {
    const members = WEAPONS[id].of || [id, ...forms];
    found.add(id);
    for (const member of members) {
      found.add(member);
      const current = weaponBuffer(ctx, id, member, 'release');
      for (const { id: style } of WEAPON_SOUND_STYLES) {
        const label = [id, member, style].join('/');
        const take = weaponBuffer(ctx, id, member, 'release', style);
        assert.ok(take, label);
        assert.equal(take, weaponBuffer(ctx, id, member, 'release', style), label);
        assert.ok(take.duration > 0.06 && take.duration < 1, label);
        const data = take.getChannelData(0);
        assert.ok(data.every(s => Math.abs(s) <= 0.459), label);
        assert.ok(rms(take) > 0.008, label);
        assert.equal(data[0], 0);
        assert.ok(Math.abs(data.at(-1)) < 0.0001, label);
        if (style !== 'current') assert.notDeepEqual(data, current.getChannelData(0), label);
      }
    }
  }
  assert.deepEqual(found, new Set(Object.keys(WEAPONS)));
});

test('variations are repeatable in another context and never consume game randomness', t => {
  t.mock.method(Math, 'random', () => { throw new Error('random draw'); });
  const take = (ctx, n) => weaponBuffer(ctx, 'sword', 'excalibur', 'slash', 'current', n).getChannelData(0);
  assert.notDeepEqual(take(ctx, 0), take(ctx, 1));
  assert.deepEqual(take(ctx, 1), take({ ...ctx }, 1));
  assert.equal(weaponBuffer(ctx, 'unknown', 'unknown', 'slash'), null);
});

test('the spinning pulse recedes on the way out and grows on the return', () => {
  const launch = weaponBuffer(ctx, 'glaive', 'glaive', 'glaive');
  const back = weaponBuffer(ctx, 'glaive', 'glaive', 'glaiveBack');
  const caught = weaponBuffer(ctx, 'glaive', 'glaive', 'glaiveCatch');
  assert.ok(rms(launch, 0, 0.15) > 2 * rms(launch, 0.52, 0.67));
  assert.ok(rms(back, 0.41, 0.56) > 2 * rms(back, 0, 0.15));
  assert.ok(caught.duration < 0.19);
});

test('a moving voice pans in the direction of travel, then back to the listener', () => {
  const graph = [];
  const node = fields => {
    const item = { connect(to) { this.to = to; }, disconnect() { this.to = null; }, ...fields };
    graph.push(item);
    return item;
  };
  const param = () => ({
    setValueAtTime(value, t) { this.start = [value, t]; },
    linearRampToValueAtTime(value, t) { this.end = [value, t]; },
  });
  const context = {
    ...ctx,
    createBufferSource: () => node({ playbackRate: {}, start(t) { this.at = t; }, stop(t) { assert.ok(t > this.at); this.end = t; } }),
    createGain: () => node({ gain: param() }),
    createStereoPanner: () => node({ pan: param() }),
  };
  const bus = {}, opts = { weaponId: 'glaive', pan: -0.5 };
  playWeaponVoice(context, bus, 'glaive', 'current', opts, 2);
  playWeaponVoice(context, bus, 'glaive', 'current', { ...opts, salvo: true }, 2.12);
  playWeaponVoice(context, bus, 'glaiveBack', 'current', { ...opts, flightTime: 0.4 }, 2.65);
  const [lead, , away, second, fade, , back, , approach] = graph;
  assert.deepEqual(away.pan.start, [0, 2]);
  assert.deepEqual(away.pan.end, [-0.5, 2.52]);
  assert.equal(away.to, bus);
  assert.equal(fade.gain.end[0], 0);
  assert.ok(second.end - second.at < 0.2);
  assert.deepEqual(approach.pan.start, [-0.5, 2.65]);
  assert.deepEqual(approach.pan.end, [0, 3.05]);
  assert.ok(back.playbackRate.value > 1);
  lead.onended();
  assert.equal(away.to, null);
});

test('the live volley owns one turn and one catch, including Lodestar, Stormglaive and Returning Copper', () => {
  for (const [id, stage, form] of [
    ['glaive', 1, 'glaive'], ['glaive', 8, 'glaive'], ['glaive', 'lodestar', 'lodestar'],
    ['stormglaive', 'stormglaive', 'lodestar'], ['pqc3', 'copper_return', 'copper_return'],
  ]) {
    const { game } = makeWeaponPreview(id, stage, { headless: true });
    const cues = [];
    game.onWeaponCue = (owner, cue, member, opts) => {
      if (!cue.startsWith('glaive') || opts?.salvo) return;
      assert.equal(owner, id);
      assert.equal(member, form);
      cues.push({ cue, time: game.clock, ...opts });
    };
    for (let i = 0; i < 96; i++) game.update(1 / 60);
    const [launch] = cues, returns = cues.filter(e => e.cue !== 'glaive');
    assert.deepEqual(returns.map(e => e.cue), ['glaiveBack', 'glaiveCatch']);
    const [turn, caught] = returns;
    assert.equal(launch.cue, 'glaive');
    assert.ok(Math.abs(turn.time - launch.time - 0.65) < 0.03);
    assert.ok(Math.abs(caught.time - turn.time - turn.flightTime) < 0.045);
    assert.ok(launch.pan * turn.pan > 0);
  }
});

test('a disc lost before its turn never fakes a return or a catch', () => {
  const { game } = makeWeaponPreview('glaive', 1, { headless: true });
  const cues = [];
  game.onWeaponCue = (id, cue) => cues.push(cue);
  for (let i = 0; i < 96; i++) {
    game.update(1 / 60);
    for (const p of game.projectiles) if (p.kind === 'glaive') p.life = 0;
  }
  assert.deepEqual(cues, ['glaive']);
});
