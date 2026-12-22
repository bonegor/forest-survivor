// Browser checks for the public handbook. No access to game saves.
// node tools/guide-flow-check.mjs [--live] [--engine=firefox] [--out=...]
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium, webkit, firefox } from 'playwright-core';
import { createServer } from '../server.js';
import { guideRoster } from './guide-roster.mjs';

const opt = (k, fallback) => process.argv.find(s => s.startsWith('--' + k + '='))?.split('=')[1] || fallback;
const out = opt('out', 'tools/out/guide');
mkdirSync(out, { recursive: true });
const live = process.argv.includes('--live');
const engine = { chromium, webkit, firefox }[opt('engine', 'chromium')];
const server = !live && createServer({ secret: 'isolated-browser-guide' });
// The Windows WebKit port uses a native player, so its successful video
// requests can bypass the page's network events. Check the server too.
const served = [];
if (server) {
  server.prependListener('request', (req, res) => {
    if (req.url === '/guide/forest-survivor.mp4') res.once('finish', () => served.push(res.statusCode));
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
}
const origin = live ? 'https://gamevibe.si' : 'http://127.0.0.1:' + server.address().port;
const url = origin + '/guide/';
const heroes = guideRoster();
const errors = [];
let browser;
try {
  browser = await engine.launch(engine === chromium ? { channel: opt('channel', 'chrome') } : {});
  for (const [width, height] of [[1440, 900], [390, 844], [768, 1024], [320, 568], [844, 390]]) {
    const phone = width <= 390;
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone && engine !== firefox });
    const media = [];
    served.length = 0;
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400) errors.push([r.status(), r.url()]);
      if (r.url().endsWith('.mp4')) media.push(r.status());
    });
    const cards = page.locator('#picker option');
    await page.goto(url + (phone ? '#necromancer' : ''), { waitUntil: 'domcontentloaded' });
    await page.locator('#picker').waitFor();
    assert.equal(await cards.count(), heroes.length);
    assert.equal(await page.locator('#role').innerText(), phone ? 'NECROMANCER' : 'KNIGHT');
    assert.equal(await page.evaluate(() => document.querySelector('video').paused), true);
    assert.deepEqual([...media, ...served], [], 'video waits for user input');
    await page.evaluate(() => Promise.all(Array.from(document.images, img => { img.loading = 'eager'; return img.decode(); })));
    const shot = name => page.screenshot({ path: join(out, width + '-' + name + '.png'), fullPage: true });
    await shot('opening');
    const description = page.locator('#transcript summary');
    await description.click();
    assert.ok(await page.locator('#transcript p').first().isVisible());
    assert.deepEqual([...media, ...served], [], 'reading the description does not load the video');
    await description.click();
    if (!phone) {
      await page.locator('#roster button').first().focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#role').textContent(), 'Ranger');
    }
    for (const h of heroes) {
      await page.selectOption('#picker', h.id);
      assert.equal(await page.locator('#name').textContent(), h.name);
      assert.equal(await page.locator('#role').textContent(), h.title);
      assert.ok((await page.locator('#tip').textContent()).length > 32);
      assert.equal(await page.locator('#recipes .recipe').count(), h.recipes.length);
      assert.equal(await page.locator('details[open]').count(), 0);
      assert.equal(await page.locator('#roster [aria-pressed=true]').getAttribute('aria-label'), h.title);
      assert.equal(page.url(), url + '#' + h.id);
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth), h.id);
    }
    await page.selectOption('#picker', 'eanasir');
    assert.equal(await page.locator('#recipes .condition').last().textContent(), 'Evolve Whip this run.');
    await page.locator('summary').last().click();
    assert.equal(await page.locator('details[open] strong').textContent(), heroes.at(-1).recipes.at(-1).evolution);
    await shot('merchant');
    await page.reload();
    await page.locator('#picker').waitFor();
    assert.equal(await page.locator('#role').textContent(), 'Copper Merchant');
    if (width === 1440 || width === 390) {
      if (await page.locator('#watch').isVisible()) {
        if (phone) await page.tap('#watch');
        else await page.click('#watch');
        const video = page.locator('video');
        await page.waitForFunction(() => document.querySelector('video').currentTime > .5);
        const shape = await video.evaluate(v => [v.videoWidth, v.videoHeight, v.duration, v.currentSrc]);
        console.log('Playing', ...shape);
        await video.screenshot({ path: join(out, width + '-playing.png') });
        assert.ok(Math.abs(shape[0] / shape[1] - 16 / 9) < .01);
        assert.equal(shape[3], url + 'forest-survivor.mp4');
        assert.ok(Math.abs(shape[2] - 46) < .1);
        await video.evaluate(v => { v.textTracks[0].mode = 'hidden'; });
        await page.waitForFunction(() => document.querySelector('video').textTracks[0]?.cues?.length === 14);
        const timed = await video.evaluate(v => Array.from(v.textTracks[0].cues, c => [c.startTime, c.endTime]));
        assert.equal(timed[0][0], 0);
        assert.equal(timed.at(-1)[1], 46);
        assert.ok(timed.every(([a, b], i) => a < b && (!i || a === timed[i - 1][1])));
        await video.evaluate(v => { v.currentTime = 43; });
        await page.waitForFunction(() => document.querySelector('video').currentTime > 43.5);
        await page.waitForFunction(() => document.querySelector('video').ended);
        assert.ok([...media, ...served].some(status => status === 206 || status === 200) || (live && engine === webkit));
        const first = await page.request.get(shape[3], { headers: { Range: 'bytes=0-31' } });
        assert.equal(first.status(), 206);
        assert.equal(first.headers()['content-type'], 'video/mp4');
        assert.equal((await first.body()).subarray(4, 8).toString(), 'ftyp');
      } else {
        assert.equal(await page.locator('#download').isVisible(), true);
        assert.notEqual(engine, chromium);
      }
    }
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    console.log(width, 'all heroes, links, overflow, spoilers and reload passed', media, served);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (server) server.close();
}
