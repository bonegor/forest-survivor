// Start the public game from a fresh profile. Observe its own audio buses,
// then open a retired bookmark in a separate page without saving new settings.
// node tools/audio-smoke.mjs [--live] [--mp3] [--engine=webkit]
import assert from 'node:assert/strict';
import { chromium, webkit, firefox } from 'playwright-core';
import { createServer } from '../server.js';
import { FIELD_BANKS, FIELD_CUES } from '../public/js/engine/foley-map.js';
import { SCORE_VERSION } from '../public/js/engine/music-output.js';

const live = process.argv.includes('--live'), portable = process.argv.includes('--mp3');
const kind = process.argv.find(s => s.startsWith('--engine='))?.split('=')[1] || 'chromium';
const engine = { chromium, webkit, firefox }[kind];
let ext;
const server = !live && createServer({ secret: 'isolated-audio-test' });
if (server) await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const origin = live ? 'https://gamevibe.si' : 'http://127.0.0.1:' + server.address().port;
const errors = [], files = new Set();
let browser;

async function fresh() {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.setDefaultTimeout(45000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400) errors.push([r.status(), r.url()]);
    if (r.url().includes('/audio/')) files.add(r.url().slice(origin.length));
  });
  if (portable) await page.addInitScript(() => {
    const probe = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (mime) {
      return mime.includes('ogg') ? '' : probe.call(this, mime);
    };
  });
  return page;
}

async function game() {
  const page = await fresh();
  await page.goto(origin + '/');
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.locator('canvas#game').waitFor();
  await page.evaluate(async cues => {
    const { UI } = await import('./js/ui/ui.js');
    window.sound = await import('./js/engine/audio.js');
    window.foley = await import('./js/engine/foley.js');
    const begin = UI.prototype.begin;
    UI.prototype.begin = function (...args) {
      window.layout = this;
      return begin.apply(this, args);
    };
    const clips = new Map(), played = window.played = [];
    if (!window.AudioContext && !window.webkitAudioContext) {
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        this.addEventListener('playing', () => {
          if (!this.muted && this.duration > 0) {
            const path = new URL(this.src).pathname;
            if (this.volume > 0 && path.includes('/field/direct/')) played.push(path.split('/').pop().slice(0, -4));
            // Music can dispatch playing at zero volume during its fade in.
            // The active track check below waits for audible gain.
            else if (path.includes('/audio/music/')) played.push(path.split('/').pop());
          }
        }, { once: true });
        return play.apply(this, args);
      };
      return;
    }
    for (const [id, [, , ...cuts]] of Object.entries(cues)) {
      for (let i = 0; i < cuts.length; i += 2) clips.set(cuts[i] + '/' + cuts[i+1], id);
    }
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args);
      const offset = Math.round(args[1] * 44100), length = Math.round(args[2] * 44100);
      const id = clips.get(offset + '/' + length) || clips.get((offset - 576) + '/' + length);
      if (id) played.push(id);
      return result;
    };
  }, FIELD_CUES);
  const active = name => page.waitForFunction(key => {
    const m = window.sound.musicState();
    const track = m.tracks.get(key);
    return m.piece === key && track?.playing && !track.el.paused && track.el.currentTime > .5 &&
      !track.el.error && track.gain.gain.value > 0 && track.el.volume > 0 && !track.el.muted;
  }, name);
  try {
    const direct = await page.evaluate(() => !window.AudioContext && !window.webkitAudioContext);
    ext = await page.evaluate(() => new Audio().canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3');
    await page.keyboard.press('Enter');
    await active('music-through-the-gate');
    if (!direct) {
      await page.waitForFunction(() => {
        const { tracks, piece } = window.sound.musicState();
        return window.foley.fieldReady(tracks.get(piece).gain.context);
      });
      for (const [key, hashes] of Object.entries(FIELD_BANKS)) {
        assert.ok(files.has('/audio/sfx/field/' + key + '.' + ext + '?v=' + hashes[ext === 'mp3' ? 2 : 1]), key);
      }
    }
    await page.waitForFunction(() => window.layout?.lockT === 0 &&
      window.layout.items.some(i => i.id === 'play' && !i.disabled));
    const [x, y] = await page.evaluate(async () => {
      const { view } = await import('./js/engine/view.js');
      const it = window.layout.items.find(i => i.id === 'play');
      const box = view.canvas.getBoundingClientRect();
      return [box.left + (it.x + it.w / 2) * view.S / view.dpr, box.top + (it.y + it.h / 2) * view.S / view.dpr];
    });
    await page.mouse.click(x, y);
    await active('combat-saltwind');
    if (!direct) await page.waitForFunction(() => window.sound.musicState().battle?.status === 'ready');
    // At software-rendered frame rates it can take a minute for the first
    // enemy to reach the player. Wait for a real collision without skipping.
    await page.waitForFunction(() => ['sword','strike-cut'].every(key => window.played.includes(key)) &&
      window.played.some(id => id.startsWith('target-')), null, { timeout: 120000 });
    const online = await page.evaluate(() => ({
      piece: window.sound.musicState().piece, seconds: window.sound.musicState().tracks.get('combat-saltwind').el.currentTime,
      cues: [...new Set(window.played)],
    }));
    if (direct) {
      for (const f of ['through-the-gate', 'saltwind']) assert.ok(online.cues.includes(f + '.' + ext));
    } else {
      assert.ok(![...files].some(v => v.includes('/field/direct/')));
      for (const f of ['through-the-gate', 'saltwind', 'parts/saltwind']) {
        const file = '/audio/music/' + (ext === 'mp3' ? 'portable/' : '') + 'fang-and-feather/' + f + '.' + ext + '?mix=' + SCORE_VERSION;
        assert.ok(files.has(file), file);
      }
    }
    assert.ok(online.cues.some(v => v.startsWith('target-')));
    assert.ok(![...files].some(v => v.includes('/second-wind/')));
    console.log(origin, kind, ext, direct ? 'media elements' : 'four banks', 'fresh start, game music and contact', online);
  } catch (e) {
    console.error(errors, [...files].filter(s => /field|music/.test(s)), await page.evaluate(() => ({
      music: window.sound.musicState().piece, controls: window.layout?.items.map(i => i.id), cues: window.played.slice(-20),
    })));
    throw e;
  } finally { await page.context().close(); }
}

async function bookmark() {
  const page = await fresh();
  await page.goto(origin + '/soundtrack/?mix=second-wind-3&t=36#run-with-the-stag');
  await page.waitForFunction(() => document.getElementById('song').textContent.trim() === 'Outfox');
  const link = new URL(page.url());
  assert.equal(link.hash, '#outfox');
  assert.equal(link.searchParams.get('mix'), SCORE_VERSION);
  assert.equal(link.searchParams.get('t'), '36');
  assert.equal(await page.locator('#elapsed').innerText(), '0:36');
  assert.ok(await page.locator('audio').evaluate(el => el.paused));
  await page.click('#play');
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 36.2);
  const resumed = await page.locator('audio').evaluate(el => ({ second: el.currentTime, file: el.src }));
  assert.ok(resumed.second < 40 && resumed.file.endsWith('/outfox.' + ext + '?mix=' + SCORE_VERSION));
  console.log('Retired Darkwood bookmark', resumed);
  await page.context().close();
}

try {
  browser = await engine.launch(engine === chromium ? { channel: 'chrome' } : {});
  await game();
  await bookmark();
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (server) server.close();
}
