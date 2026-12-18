// Check the public Sound Lab in a fresh browser, including real decoder fallback.
// node tools/field-check.mjs [--live] [--dir=dist/itch] [--engine=firefox]
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { createServer } from '../server.js';
import { FIELD_BANKS, FIELD_CUES } from '../public/js/engine/foley-map.js';

const opt = (k, fallback) => process.argv.find(s => s.startsWith('--' + k + '='))?.split('=')[1] || fallback;
const kind = opt('engine', 'chromium'), engine = { chromium, firefox, webkit }[kind];
const live = process.argv.includes('--live');
const server = !live && createServer({ secret: 'weapon-performance', publicDir: resolve(opt('dir', 'public')) });
if (server) await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = live ? 'https://gamevibe.si' : 'http://127.0.0.1:' + server.address().port;
const localKey = 'fs_weapon_sound_style_v1_weapons';
const saved = JSON.stringify({ sword: 'heavy' });
let browser;

async function audition(mode) {
  const page = await browser.newPage({ viewport: { width: 1240, height: 900 },
    storageState: { cookies: [], origins: [{ origin, localStorage: [{ name: localKey, value: saved }] }] } });
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (r.url().includes('/audio/sfx/field/')) requests.push(r.url().split('/').pop());
  });
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  if (mode === 'corrupt') {
    // Serve invalid data at a successful URL. Only this bank should retry.
    await page.route(/\/field\/steel\.ogg\?/, r => r.fulfill({ contentType: 'audio/ogg', body: 'truncated' }));
  }
  await page.addInitScript(({ mode, cues }) => {
    const original = HTMLMediaElement.prototype.canPlayType;
    if (mode === 'portable') HTMLMediaElement.prototype.canPlayType = function (mime) {
      return mime.includes('ogg') ? '' : original.call(this, mime);
    };
    const clips = new Map(), notes = window.notes = [];
    for (const [key, [, , ...cuts]] of Object.entries(cues)) {
      for (let i = 0; i < cuts.length; i += 2) clips.set(cuts[i] + '/' + cuts[i+1], key);
    }
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args);
      const offset = Math.round(args[1] * 44100), length = Math.round(args[2] * 44100);
      const key = clips.get(offset + '/' + length) || clips.get((offset - 576) + '/' + length);
      notes.push(key || 'other');
      return result;
    };
    // Measure real PCM at the master output, after the game's compressor.
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      if (node === this.context.destination && !window.meter) {
        const meter = window.meter = this.context.createAnalyser();
        meter.fftSize = 8192;
        connect.call(this, meter);
        const pcm = new Float32Array(meter.fftSize);
        window.peak = 0;
        setInterval(() => {
          meter.getFloatTimeDomainData(pcm);
          for (const value of pcm) window.peak = Math.max(window.peak, Math.abs(value));
        }, 42);
      }
      return connect.call(this, node, ...args);
    };
  }, { mode, cues: FIELD_CUES });
  try {
    await page.goto(origin + '/sound-lab/?weapon=sword&listen=field');
    await page.locator('#levels button').first().waitFor();
    assert.equal(await page.inputValue('#weapon'), 'sword');
    assert.equal(await page.inputValue('#recording'), 'current');
    assert.match(await page.innerText('#saved'), /Heavy/);
    const portable = await page.evaluate(() => new Audio().canPlayType('audio/ogg; codecs="vorbis"') === '');
    await page.locator('#levels button').first().click();
    await page.waitForFunction(() => window.notes.includes('sword') && window.notes.includes('strike-cut') && window.peak > .01,
      null, { timeout: live ? 30000 : 13000 });
    const data = await page.evaluate(async () => {
      const { fieldReady } = await import('./js/engine/foley.js');
      return { peak: window.peak, ready: fieldReady(window.meter.context), sampleRate: window.meter.context.sampleRate,
        notes: window.notes.slice(0, 10) };
    });
    assert.ok(data.ready && data.peak < 1, JSON.stringify(data));
    const expected = Object.entries(FIELD_BANKS).map(([id, [, ogg, mp3]]) => id + (portable ? '.mp3?v=' + mp3 : '.ogg?v=' + ogg));
    if (mode === 'corrupt' && !portable) expected.push('steel.mp3?v=' + FIELD_BANKS.steel[2]);
    assert.deepEqual(requests.sort(), expected.sort());
    await page.click('#stop');
    assert.equal(await page.evaluate(k => localStorage.getItem(k), localKey), saved);
    assert.deepEqual(errors, []);
    console.log(kind, mode, requests.length, 'files', data);
  } catch (e) {
    console.error(requests, errors, await page.evaluate(() => ({
      notes: window.notes?.slice(0, 10), peak: window.peak, status: document.getElementById('timer')?.innerText,
      saved: document.getElementById('saved')?.innerText,
    })));
    throw e;
  } finally { await page.context().close(); }
}

try {
  browser = await engine.launch(engine === chromium ? { channel: opt('channel', 'chrome') } : {});
  await audition('default');
  await audition('portable');
  if (!live) await audition('corrupt');
} finally {
  await browser?.close();
  if (server) server.close();
}
