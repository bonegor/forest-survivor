// Compare the same weapon in open air and on different surfaces, then test
// arrow flight times through the same game mixer. No real profile is loaded.
// node tools/impact-check.mjs
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from '../server.js';

const out = 'output/weapon-audio', rate = 44100;
const surfaces = ['flesh', 'bone', 'slime', 'plate', 'shield', 'stone', 'bark', 'ghost', 'shell'];
// Release time, weapon, action, material, flight time, pan, critical.
const attacks = [
  [.25, 'sword', 'slash'], [1.05, 'sword', 'slash'],
  ...surfaces.map((kind, i) => [2.05 + i * .88, 'sword', 'slash', kind]),
  [10.3, 'bow', 'arrow'], [11.25, 'bow', 'arrow', 'bark', 0, .1],
  [12.25, 'bow', 'arrow', 'bark', .48, .67], [13.45, 'bow', 'arrow', 'plate', .35, -.53],
  [14.55, 'twinaxes', 'axe', 'bark', .01, .12], [15.55, 'twinaxes', 'axe', 'stone', .02, -.1],
  [16.55, 'sword', 'slash', 'bone', 0, .05, true],
];

async function render({ attacks, rate }) {
  const ctx = new OfflineAudioContext(2, 18 * rate, rate);
  let time = 0;
  // Advance the scheduling clock while retaining native Chrome DSP.
  window.AudioContext = class {
    constructor() {
      return new Proxy(ctx, {
        get(target, key) {
          if (key === 'currentTime') return time;
          const value = target[key];
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    }
  };
  const { FIELD_CUES } = await import('./js/engine/foley-map.js');
  const ids = new Map(), starts = [];
  for (const [id, [, , ...cuts]] of Object.entries(FIELD_CUES))
    for (let i = 0; i < cuts.length; i += 2) ids.set(cuts[i] + '/' + cuts[i + 1], id);
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...args) {
    const key = Math.round(args[1] * rate) + '/' + Math.round(args[2] * rate);
    starts.push([args[0], ids.get(key)]);
    return start.apply(this, args);
  };
  const audio = await import('./js/engine/audio.js');
  await audio.prepareWeaponAudio('current');
  audio.setVolumes(0, .75);
  audio.setWeaponSoundAudition('current');
  for (const [at, id, action, surface, delay = 0, pan = 0, critical] of attacks) {
    time = at;
    audio.sfx(action, { weaponId: id, formId: id, pan: pan * .44 });
    if (surface) {
      time += delay;
      audio.sfx(critical ? 'crit' : 'hit', { formId: id, surface, pan });
    }
  }
  const buffer = await ctx.startRendering();
  const pcm = new Int16Array(buffer.length * 2);
  let peak = 0;
  for (let c = 0; c < 2; c++) {
    const samples = buffer.getChannelData(c);
    for (let i = 0; i < samples.length; i++) {
      peak = Math.max(peak, Math.abs(samples[i]));
      pcm[2 * i + c] = Math.round(samples[i] * 32767);
    }
  }
  const bytes = new Uint8Array(pcm.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 16384) text += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return { peak, starts, pcm: btoa(text) };
}

function inspect({ peak, starts, pcm }) {
  assert.ok(peak > .1 && peak < 1);
  assert.ok(starts.every(([, id]) => id), 'unexpected fallback or unmapped sample');
  const bytes = Buffer.from(pcm, 'base64');
  // RMS over the first 120 ms of each event. No normalisation between hits.
  const level = start => {
    const n = Math.round(.12 * rate) * 2;
    let power = 0;
    for (let i = 4 * Math.round(start * rate), end = i + n * 2; i < end; i += 2)
      power += (bytes.readInt16LE(i) / 32768) ** 2;
    return 10 * Math.log10(power / n);
  };
  const rows = attacks.map(([at, id, action, surface, flight = 0, pan, critical]) => {
    const notes = starts.filter(([t]) => t >= at && t < at + .8);
    assert.equal(notes[0][1], id);
    if (!surface) assert.equal(notes.length, 1, 'a miss cannot play a collision');
    else {
      const touch = notes.find(([t, key]) => key === 'target-' + surface);
      assert.ok(touch, surface);
      const delay = id === 'bow' ? Math.max(flight, .048) : flight + .026;
      assert.ok(Math.abs(touch[0] - notes[0][0] - delay - .003) < .001, surface + ' timing');
      assert.equal(notes.some(([, key]) => key === 'strike-critical'), !!critical);
    }
    return { at, id, action, surface, pan, flight, level: level(at), tail: level(at + .1), notes };
  });
  const misses = rows.slice(0, 2), hits = rows.slice(2, 2 + surfaces.length);
  const gap = Math.min(...hits.map(r => r.level)) - Math.max(...misses.map(r => r.level));
  assert.ok(gap > 1.5, 'the loudest empty swing masks the impact, difference ' + gap + ' dB');
  assert.ok(hits.find(r => r.surface === 'shield').tail > Math.max(...misses.map(r => r.tail)) + 4,
    'an empty swing rings like a block');
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + bytes.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 4, 28); h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(bytes.length, 40);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'contacts.wav'), Buffer.concat([h, bytes]));
  writeFileSync(join(out, 'contacts.json'), JSON.stringify({ peak, gap, rows }, null, 2));
  console.log('Attacks', rows.length, 'layers', starts.length, 'peak', peak, 'miss to hit (dB)', gap.toFixed(2));
}

const server = createServer({ secret: 'isolated-contact-test' });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/audio/music/tracks.json', r => r.fulfill({ json: {} }));
  await page.route('**/materials', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Material test</title>' }));
  await page.goto('http://127.0.0.1:' + server.address().port + '/materials');
  inspect(await page.evaluate(render, { rate, attacks }));
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.close();
}
