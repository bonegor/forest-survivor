// Check the offline publishing sheet, including every local link and the
// copy buttons, without touching the system clipboard or an itch.io account.
// node tools/launch-kit-check.mjs [--dir=dist/itch-launch] [--out=...]
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const opt = (k, fallback) => process.argv.find(s => s.startsWith('--' + k + '='))?.split('=')[1] || fallback;
const root = resolve(opt('dir', 'dist/itch-launch'));
const url = pathToFileURL(join(root, 'index.html')).href;
const out = opt('out', 'tools/out/launch');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  for (const [width, height] of [[1440, 980], [390, 844], [320, 570]]) {
    const page = await browser.newPage({ viewport: { width, height }, offline: true });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('request', r => { if (/^https?:/i.test(r.url())) errors.push(r.url()); });
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: async text => { if (window.innerWidth < 400) throw Error('Read only'); window.copied = text; },
      } });
    });
    await page.goto(url);
    const copied = async () => page.evaluate(() => window.innerWidth < 400 ? document.querySelector('#manual').value : window.copied);
    const links = await page.evaluate(() => Array.from(document.querySelectorAll('a[href], [src], [poster]'),
      el => el.href || el.src || el.poster));
    assert.equal(links.filter(s => s.endsWith('.zip')).length, 5);
    for (const link of links) {
      if (/^(https:|data:)/.test(link)) continue;
      const path = fileURLToPath(link);
      assert.ok(path.startsWith(root + sep) && statSync(path).isFile(), path);
    }
    await page.locator('img').evaluateAll(imgs => Promise.all(imgs.map(img => { img.loading = 'eager'; return img.decode(); })));
    assert.equal(await page.locator('figure').count(), 10);
    await page.screenshot({ path: join(out, 'launch-' + width + '.png') });
    const copyPath = async (container, selector) => {
      const file = await container.locator(selector).evaluate(el => el.href);
      await container.locator('button.path').click();
      assert.equal(await copied(), fileURLToPath(file));
    };
    await copyPath(page.locator('.intro'), '.cover');
    for (const mode of ['windows', 'browser', 'demo']) {
      const button = page.locator('[data-mode="' + mode + '"]');
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('[data-pane]:visible').count(), 2);
      assert.equal(await page.locator('.files a.download:visible').count(), mode === 'windows' ? 2 : 1);
      for (const line of await page.locator('.fileline:visible').all()) await copyPath(line, 'a');
      await page.locator('[data-copy=game]').click();
      assert.equal(await copied(), 'Forest Survivor');
      const html = readFileSync(join(root, 'Store/listing-' + mode + '.html'), 'utf8').trim();
      const contents = await page.locator('.preview:visible').innerText();
      assert.equal(contents.includes('Windows download'), mode === 'windows');
      assert.equal(contents.includes('Play the free demo'), mode === 'demo');
      assert.equal(contents.includes('Playing in your browser'), mode !== 'windows');
      assert.ok(!contents.includes('@@') && !contents.includes('**'));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width);
      await page.locator('#builds').scrollIntoViewIfNeeded();
      if (mode === 'windows') {
        await page.locator('#builds').screenshot({ path: join(out, 'files-' + width + '.png') });
      }
      await page.locator('[data-copy=html]').click();
      assert.equal(await copied(), html);
      await page.locator('[data-copy=text]').click();
      assert.equal(await copied(), contents.trim());
      await page.locator('[data-copy=statement]').click();
      assert.match(await copied(), /^Generative AI assisted/);
    }
    for (const figure of await page.locator('figure').all()) {
      await copyPath(figure, 'a');
      await figure.locator('[data-alt]').click();
      assert.equal(await copied(), await figure.locator('img').getAttribute('alt'));
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'gallery overflow');
    if (width === 1440) {
      await page.locator('video').evaluate(async video => {
        video.muted = true;
        video.textTracks[0].mode = 'showing';
        await video.play();
      });
      await page.waitForFunction(() => {
        const video = document.querySelector('video');
        return video.currentTime > .1 && (video.textTracks[0].cues?.length || document.querySelector('track').readyState === 3);
      }, null, { timeout: 10000 });
      const clip = await page.locator('video').evaluate(video => {
        video.pause();
        return [video.videoWidth, video.videoHeight, Math.round(video.duration), video.textTracks[0].cues?.length];
      });
      assert.deepEqual(clip, [1920, 1080, 46, 14], errors.join('\n'));
    }
    await page.close();
    console.log('Verified local listing, downloads, copy, manual fallback and images at', width);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
