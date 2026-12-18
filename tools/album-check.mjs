// Real playback on the album page, including its optional fight mixes.
// node tools/album-check.mjs [--engine=firefox|webkit] [--mp3] [--live]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright-core';
import { createServer } from '../server.js';
import { SCORE_VERSION } from '../public/js/engine/music-output.js';
import { SECOND_WIND } from '../public/js/engine/combat-music.js';

const opt = (key, fallback) => process.argv.find(arg => arg.startsWith('--' + key + '='))?.split('=')[1] || fallback;
const kind = opt('engine', 'chromium'), force = process.argv.includes('--mp3');
const engine = { chromium, firefox, webkit }[kind];
assert.ok(engine?.launch);
const live = process.argv.includes('--live');
const server = live ? null : createServer({ secret: 'local-album-check' });
if (server) await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = live ? 'https://gamevibe.si/soundtrack/' : 'http://127.0.0.1:' + server.address().port + '/soundtrack/';
const dir = 'output/album/' + (live ? 'live-' : '') + kind + (force ? '-mp3' : '');
mkdirSync(dir, { recursive: true });
let browser;
try {
  browser = await engine.launch(engine === chromium ? { channel: opt('channel', 'chrome') } : {});
  const page = await browser.newPage();
  const songs = [], parts = [], errors = [];
  page.setDefaultTimeout(live ? 30000 : 12500);
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => {
    if (r.url().includes('/audio/music/')) (r.url().includes('/parts/') ? parts : songs).push(r.url());
  });
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  await page.addInitScript(forceMp3 => {
    if (forceMp3) {
      const probe = HTMLMediaElement.prototype.canPlayType;
      HTMLMediaElement.prototype.canPlayType = function (mime) {
        return mime.includes('ogg') ? '' : probe.call(this, mime);
      };
    }
    window.started = 0;
    if (window.AudioBufferSourceNode) {
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        start.apply(this, args);
        window.started++;
      };
    }
  }, force);
  // A bookmark to an earlier mix must resolve to the current take
  // while keeping the requested song and any unrelated parameters.
  await page.goto(url + '?mix=second-wind-2&from=bookmark#iron-wings');
  const list = page.locator('#list button');
  const name = () => page.locator('#song').innerText();
  const started = () => page.evaluate(() => window.started);
  const wait = () => page.waitForFunction(() => {
    const song = document.querySelector('audio');
    return !song.paused && song.readyState >= 2 && song.currentTime > .15;
  });
  await page.waitForFunction(() => document.querySelector('audio').src.includes('iron-wings'));
  assert.equal(await list.count(), SECOND_WIND.length);
  assert.equal(await name(), 'Iron Wings');
  const landing = new URL(page.url());
  assert.equal(landing.searchParams.get('mix'), SCORE_VERSION);
  assert.equal(landing.searchParams.get('from'), 'bookmark');
  assert.equal(landing.hash, '#iron-wings');
  for (const [width, height] of [[1440,900], [1366,768], [720,640], [390,844], [320,580], [1200,820]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({path: dir + '/' + width + '.png', fullPage: true});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'width ' + width);
  }
  const adaptive = await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  const buttons = page.locator('#mix button');
  if (adaptive) await buttons.nth(1).click();
  assert.equal(await page.isVisible('#mix'), adaptive);
  assert.equal(songs.length + parts.length, 0, 'preselecting a mix should not download audio');
  await page.click('#play');
  await wait();
  if (await page.isVisible('#volume')) {
    const slider = page.locator('#volume');
    await slider.press('End');
    const peak = await page.locator('audio').evaluate(el => el.volume);
    assert.ok(peak >= .83 && peak <= .85, 'headroom at maximum volume');
    await slider.press('Home');
    assert.equal(await page.locator('audio').evaluate(el => el.volume), 0);
    await slider.press('End');
  }
  if (adaptive) {
    await page.waitForFunction(() => window.started > 0);
    await buttons.nth(2).click();
    const before = await started();
    await page.waitForFunction(n => window.started > n, before);
    assert.equal(parts.length, 1, 'same instruments across all intensities');
    await page.click('#play');
    const paused = await started();
    await page.waitForTimeout(1700);
    assert.equal(await started(), paused);
    await page.click('#play');
    await wait();
    await page.locator('#seek').press('ArrowRight');
    await page.waitForFunction(n => window.started > n, paused);
    await buttons.nth(0).click();
    const off = await started();
    await page.waitForTimeout(1800);
    assert.equal(await started(), off);
  }
  await page.click('#repeat');
  assert.equal(await page.locator('audio').evaluate(el => el.loop), true);
  await page.click('#repeat');
  await page.click('#next');
  await wait();
  assert.equal(await name(), 'Skybreaker');
  if (adaptive) {
    const previous = await started();
    await buttons.nth(2).click();
    await page.waitForFunction(n => window.started > n, previous);
    assert.equal(parts.length, 2);
    await buttons.nth(0).click();
  }
  for (const [i, t] of SECOND_WIND.entries()) {
    await list.nth(i).click();
    await wait();
    // Audio can start before the new landscape finishes downloading.
    await page.waitForFunction(() => document.getElementById('cover').complete);
    const s = await page.evaluate(() => ({
      src: document.querySelector('audio').src, dl: document.querySelector('#mp3').href,
      duration: document.querySelector('audio').duration, img: document.querySelector('#cover').naturalWidth,
    }));
    assert.equal(await name(), t.name);
    assert.ok(s.dl.endsWith('/' + t.id + '.mp3?mix=' + SCORE_VERSION), t.name);
    assert.ok(s.src.endsWith('?mix=' + SCORE_VERSION) && (!force || s.src === s.dl), t.name);
    assert.ok(s.img > 0, t.name + ' cover');
    assert.ok(Math.abs(t.seconds - s.duration) < .15, t.name + ' duration ' + s.duration);
    assert.equal(await page.isVisible('#mix'), adaptive && t.role !== 'menu');
    console.log(t.name, s.duration.toFixed(2), 'seconds');
  }
  assert.ok([...parts, ...songs].every(s => s.endsWith('?mix=' + SCORE_VERSION)));
  assert.equal(parts.length, adaptive ? 2 : 0);

  // The cue after the tracklist works in the current player or as a
  // bookmark. Another selection clears the cue without losing the mix.
  await page.click('#highlight');
  const atCue = () => page.waitForFunction(() => {
    const song = document.querySelector('audio');
    return !song.paused && !song.seeking && song.currentTime > 36 && song.currentTime < 40;
  });
  await atCue();
  assert.equal(await name(), 'Run with the Stag');
  const cue = new URL(page.url());
  assert.equal(cue.searchParams.get('t'), '36');
  assert.equal(cue.searchParams.get('from'), 'bookmark');
  assert.equal(cue.hash, '#run-with-the-stag');
  await page.click('#next');
  await wait();
  assert.equal(new URL(page.url()).searchParams.has('t'), false);
  assert.equal(await name(), 'Black Glass');
  assert.ok(await page.locator('audio').evaluate(el => el.currentTime < 5));

  const starts = await started();
  const downloads = songs.length;
  await page.goto(cue.href);
  await page.waitForFunction(() => document.getElementById('elapsed').textContent === '0:36');
  const seek = page.locator('#seek');
  await seek.press('ArrowRight');
  assert.ok(Number(await seek.inputValue()) > 36);
  assert.equal(songs.length, downloads, 'scrubbing before Play leaves playback unloaded');
  await page.click('#play');
  await atCue();

  // An aborted request during navigation can fire error before pagehide.
  // Simulate that event, then a late network error after an explicit pause.
  // Neither should select another file. Exercise real playback through the
  // alternate decoder if a playing Ogg actually fails midway through.
  const simulateError = code => page.evaluate(code => {
    const song = document.querySelector('audio'), src = song.src;
    const err = { code: MediaError[code] };
    Object.defineProperty(song, 'error', { configurable: true, get: () => song.src === src ? err : null });
    try { song.dispatchEvent(new Event('error')); }
    finally { delete song.error; }
    return { same: song.src === src, paused: song.paused, message: document.getElementById('message').textContent };
  }, code);
  assert.deepEqual(await simulateError('MEDIA_ERR_ABORTED'), { same: true, paused: false, message: '' });
  await page.click('#play');
  assert.deepEqual(await simulateError('MEDIA_ERR_NETWORK'), { same: true, paused: true, message: '' });
  const alternate = await page.locator('audio').evaluate(a => /\.ogg\?/.test(a.src) && !!a.canPlayType('audio/mpeg'));
  if (alternate) {
    await page.click('#play');
    await wait();
    const before = await page.locator('audio').evaluate(a => a.currentTime);
    assert.equal((await simulateError('MEDIA_ERR_DECODE')).same, false);
    await wait();
    const after = await page.locator('audio').evaluate(a => ({ file: a.currentSrc, time: a.currentTime }));
    assert.ok(after.file.endsWith('/run-with-the-stag.mp3?mix=' + SCORE_VERSION));
    assert.ok(after.time >= before - .1 && after.time < before + 3, 'format switch must keep the phrase');
    if (!live) {
      // Also fail before loadedmetadata with a real, undecodable response.
      await page.route(/\/run-with-the-stag\.ogg\?/, route =>
        route.fulfill({ contentType: 'audio/ogg', body: 'invalid audio' }));
      await page.reload();
      assert.equal(await page.locator('#elapsed').innerText(), '0:36');
      assert.ok(await page.locator('audio').evaluate(a => a.paused && a.src.includes('run-with-the-stag.ogg')));
      await page.click('#play');
      await atCue();
      assert.ok(await page.locator('audio').evaluate(a => a.currentSrc.includes('run-with-the-stag.mp3')));
    }
  }
  assert.deepEqual(errors, []);
  console.log('Album passed', { adaptive, parts: parts.length, starts, cue: await name() });
} finally {
  await browser?.close();
  server?.close();
}
