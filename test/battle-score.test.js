import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { FANG_AND_FEATHER } from '../public/js/engine/combat-music.js';
import { BattleScore, battleParts, phrase, pressure } from '../public/js/engine/battle-score.js';
import { BATTLE_PARTS } from '../public/js/engine/battle-parts.js';
import { recordingUrl, SCORE_VERSION } from '../public/js/engine/music-output.js';

const root = new URL('../public/audio/music/', import.meta.url);
const assets = JSON.parse(readFileSync(new URL('fang-and-feather/parts/manifest.json', root)));
const theme = BATTLE_PARTS['saltwind'];
const barTime = 240 / theme.bpm;
const crowd = { player: { x: 90, y: 30 }, enemies: Array.from({ length: 10 }, () => ({ x: 50, y: 50 })) };

test('only the eleven fights have extra parts, with a matching beat grid and both codecs', () => {
  const songs = FANG_AND_FEATHER.filter(song => song.role !== 'menu');
  assert.equal(songs.length, 11);
  assert.deepEqual(Object.keys(assets), songs.map(song => song.id));
  assert.deepEqual(Object.keys(BATTLE_PARTS), Object.keys(assets));
  for (const { id, file, bpm, seconds } of songs) {
    const score = battleParts(file), record = assets[id];
    assert.equal(score.bpm, bpm);
    assert.deepEqual(score.grid, record.grid);
    assert.deepEqual(score.entries, record.entries);
    assert.equal(score.stride, record.stride);
    assert.equal(record.samples, (Math.max(...score.grid) + 1) * score.stride);
    assert.equal(record.rate, 44100);
    assert.ok(Math.abs(score.grid.length * 960 / bpm - seconds) < 1e-5, id);
    assert.ok(score.grid.includes(0), 'quiet passage in ' + id);
    assert.ok(score.grid.every(i => !i || Number.isInteger(i) && i >= 4));
    for (const b of score.entries) assert.ok(b % 8 === 0 && score.grid[b/4]);
    for (const fmt of ['ogg','mp3']) {
      const probe = { canPlayType: type => type.includes(fmt === 'ogg' ? 'ogg' : 'mpeg') ? 'probably' : '' };
      const path = recordingUrl('fang-and-feather/parts/' + id + '.ogg', probe);
      const url = new URL(path, root);
      assert.equal(url.searchParams.get('mix'), SCORE_VERSION);
      const data = readFileSync(url), info = record[fmt];
      assert.equal(data.length, info.bytes);
      assert.ok(info.bytes < 350000 && info.peak < -3.5);
      assert.equal(createHash('sha256').update(data).digest('hex'), info.sha256);
      assert.equal(info.lufs.length, record.samples / score.stride);
      assert.ok(info.lufs.every(value => value >= -28 && value <= -20));
    }
  }
  assert.equal(battleParts('watchfire/briarbound.ogg'), null);
  assert.equal(battleParts('fang-and-feather/fox-and-firkin.ogg'), null);
  assert.equal(battleParts('fang-and-feather/previews/saltwind-10s.ogg'), null);
});

test('nearby threats and low boss health drive pressure, distant and dead enemies stay silent', () => {
  const game = { player: crowd.player, enemies: [{ x: 51, y: 50, dead: true }, { x: 45, y: 950 }] };
  assert.equal(pressure(game), 0);
  assert.equal(pressure(crowd), 1);
  for (const flag of ['dormant','sealed','sleeping','prop']) game.enemies.push({ x: 90, y: 30, [flag]: true });
  game.enemies.push({ x: 90, y: 30, aware: false });
  game.boss = { hp: 100, maxHp: 100, sealed: true };
  assert.equal(pressure(game), 0);
  game.boss.sealed = false;
  game.enemies.push(game.boss);
  const low = pressure(game);
  assert.ok(low > .31 && low < .55);
  game.boss.hp = 5;
  assert.ok(pressure(game) > .9);
  game.boss.dead = true;
  assert.equal(pressure(game), 0);
});

test('the score varies on repeat and leaves room even in a full fight', () => {
  for (const score of Object.values(BATTLE_PARTS)) {
    assert.notDeepEqual(phrase(score, 0, .9, 0), phrase(score, 0, .9, 1));
    for (let b = 0; b < score.grid.length * 4; b++) {
      const answer = score.grid[b >> 2];
      const parts = phrase(score, b, 1, 0);
      assert.equal(phrase(score, b, .2, 0).length, 0);
      if (!answer) assert.equal(parts.length, 0);
      else if (b % 4 === 3) assert.equal(parts[1][0], answer);
      else assert.equal(parts.length, 1);
      assert.ok(parts.every(([, gain]) => gain > 0 && gain <= 1));
    }
  }
});

function rig() {
  const starts = [], stops = [], output = {};
  const ctx = {
    currentTime: 50,
    createGain: () => ({ gain: { setTargetAtTime() {} }, connect(bus) { assert.equal(bus, output); }, disconnect() {} }),
    createBufferSource: () => ({
      connect() {}, disconnect() {},
      start(time, offset, duration) { starts.push({ time, offset, duration }); },
      stop(time) { stops.push(time); },
    }),
  };
  const conductor = new BattleScore(ctx);
  const el = { readyState: 4, playbackRate: 1, currentTime: 0 };
  const track = { el, gain: output };
  const duration = theme.stride * (1 + Math.max(...theme.grid)) / 44100;
  ctx.decodeAudioData = async () => ({ duration });
  const tick = (time, game = crowd, wall = time) => {
    ctx.currentTime = 50 + wall;
    el.currentTime = time;
    conductor.tick(game);
  };
  return { conductor, ctx, track, tick, starts, stops };
}

const response = () => ({ ok: true, arrayBuffer() { return new ArrayBuffer(16); } });

test('padded MP3 parts strike at the same time and offset into the sound as Vorbis', async t => {
  t.mock.method(globalThis, 'fetch', async () => response());
  const { conductor, ctx, track, starts } = rig();
  const frames = theme.stride * (1 + Math.max(...theme.grid));
  ctx.decodeAudioData = async () => ({ duration: (frames + 623) / 44100 });
  await conductor.load(track, theme, 'song.mp3?mix=test');
  conductor.play(2, 1, 52);
  ctx.decodeAudioData = async () => ({ duration: frames / 44100 });
  await conductor.load(track, theme, 'song.ogg?mix=test');
  conductor.play(2, 1, 52);
  assert.equal(starts.length, 2);
  assert.equal(starts[0].time, starts[1].time);
  assert.equal(starts[0].duration, starts[1].duration);
  assert.ok(Math.abs(starts[0].offset - starts[1].offset - 576 / 44100) < 1e-8);
});

test('a packet clock lagging by 40 ms still strikes the same downbeat', async t => {
  t.mock.method(globalThis, 'fetch', async () => response());
  const { conductor, tick, starts, track } = rig();
  await conductor.load(track, theme, 'song');
  for (let i = 0; i < 30; i++) {
    const time = i * .05;
    tick(time - (i % 4) * .013, crowd, time);
  }
  assert.equal(starts.length, 1);
  assert.ok(Math.abs(starts[0].time + 15/theme.bpm - (50 + barTime)) < .001);
  tick(34, crowd, 1.5);
  assert.equal(conductor.offsetCount, 0, 'a seek clears any estimate from the old timeline');
});

test('a late frame trims the pickup only, each bar is scheduled once through the track bus', async t => {
  t.mock.method(globalThis, 'fetch', async () => response());
  const { conductor, tick, starts, stops, track } = rig();
  await conductor.load(track, theme, 'song');
  assert.equal(conductor.status, 'ready');
  // Miss most of the pickup before the first full bar ends.
  for (let i = 0; i <= 12; i++) tick(i / 10);
  tick(barTime - .02);
  tick(barTime - .01);
  tick(barTime);
  assert.equal(starts.length, 1);
  const first = starts[0], stride = theme.stride / 44100;
  assert.ok(Math.abs(first.time + 15/theme.bpm - first.offset % stride - (50 + barTime)) < 1e-6);
  assert.ok(first.duration < stride);
  tick(barTime + .01, crowd, barTime + .2);
  assert.equal(stops.length, 1, 'a stalled player stops pending notes');
  assert.equal(conductor.intensity, 0);
  conductor.stop(true);
  assert.equal(conductor.buffer, null);
});

test('the album does not play an opening pickup over the end of a one-shot track', async t => {
  t.mock.method(globalThis, 'fetch', async () => response());
  for (const loop of [false, true]) {
    const { conductor, tick, starts, track } = rig();
    track.el.loop = loop;
    await conductor.load(track, theme, 'song');
    const end = theme.grid.length * 960 / theme.bpm;
    for (let i = -26; i < 0; i++) tick(end + i * .05, crowd, i * .05);
    assert.equal(starts.length, Number(loop));
  }
});

test('a seamless media wrap preserves the downbeat, seeks cancel, an ultimate triggers only once', async t => {
  t.mock.method(globalThis, 'fetch', async () => response());
  const { conductor, tick, starts, stops, track } = rig();
  await conductor.load(track, theme, 'song');
  const end = theme.grid.length * 960 / theme.bpm;
  for (let i = -26; i <= 3; i++) tick((end + i*.05) % end, crowd, i*.05);
  assert.equal(starts.length, 1);
  assert.equal(conductor.pass, 1);
  const game = { ...crowd, ultLaunch: { started: true } };
  tick(.25, game); tick(.35, game);
  assert.equal(starts.length, 2);
  assert.equal(starts[1].offset, 3 * (theme.stride / 44100));
  assert.ok(Math.abs(starts[1].time + 15/theme.bpm - (50 + barTime / 4)) < 1e-6);
  tick(22, game, .45);
  assert.equal(stops.length, 2);
  assert.equal(conductor.voices.size, 0);
});

test('superseded downloads, lost media and decode failures leave the full song alone', async t => {
  let finish;
  t.mock.method(globalThis, 'fetch', url => url === 'late' ? new Promise(done => { finish = done; })
    : Promise.resolve(url === 'absent' ? { ok: false } : response()));
  const { conductor, track, tick, starts, ctx } = rig();
  const late = conductor.load(track, theme, 'late');
  await conductor.load(track, theme, 'absent');
  finish(response());
  await late;
  assert.equal(conductor.status, 'unavailable');
  ctx.decodeAudioData = async () => ({ duration: 5 });
  await conductor.load(track, theme, 'short');
  assert.equal(conductor.status, 'unavailable');
  tick(1.48);
  assert.equal(conductor.buffer, null);
  assert.equal(starts.length, 0);
});
