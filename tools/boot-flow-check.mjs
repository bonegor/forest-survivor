// Refuse a real dependency while loading the game. Failures are local to
// this test server. No user profile, internet or artificial game state.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { createServer } from '../server.js';

const opt = (k, fallback) => process.argv.find(s => s.startsWith('--' + k + '='))?.split('=')[1] || fallback;
const engine = { chromium, firefox, webkit }[opt('engine', 'chromium')];
const out = opt('out', 'tools/out/boot');
mkdirSync(out, { recursive: true });
const publicDir = resolve(opt('dir', 'public'));
const main = readFileSync(join(publicDir, 'js/main.js'), 'utf8');
const dependency = main.match(/from\s*['"](\.\/engine\/part-[\w-]+\.js)['"]/)?.[1];
const target = dependency ? new URL(dependency, 'http://localhost/js/main.js').pathname : '/js/ui/village-gates.js';
const server = createServer({ secret: 'isolated-local-boot', publicDir });
const serve = server.listeners('request');
server.removeAllListeners('request');
let fault, failures, visits;
server.on('request', (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/') visits++;
  if (fault && path === target) {
    failures++;
    res.setHeader('Cache-Control', fault === 'version' ? 'public, max-age=600' : 'no-store');
    if (fault === 'version') {
      // A stale export in the cache can fire a window error followed by load.
      res.writeHead(200, { 'Content-Type': 'text/javascript' });
      res.end('export const oldName = 1;');
    } else {
      res.writeHead(503);
      res.end();
    }
    if (fault !== 'persistent') fault = null;
    return;
  }
  for (const listener of serve) listener.call(server, req, res);
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = 'http://127.0.0.1:' + server.address().port + '/?heroes=v2#arrival';
let browser;
try {
  browser = await engine.launch(engine === chromium ? { channel: opt('channel', 'chrome') } : {});
  for (const type of ['temporary', 'persistent', 'version']) {
    const phone = type === 'persistent';
    const page = await browser.newPage({ viewport: phone ? { width: 320, height: 568 } : { width: 1280, height: 720 },
      hasTouch: phone, isMobile: phone && engine !== firefox });
    page.setDefaultTimeout(20000);
    visits = failures = 0;
    fault = type;
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('journey')) {
        sessionStorage.setItem('journey', 'kept');
        localStorage.setItem('fs_settings', encodeURIComponent(JSON.stringify({ music: 0.27, sfx: 0.42 })));
      }
    });
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      if (phone) {
        const manual = page.getByRole('button', { name: 'TRY AGAIN' });
        await manual.waitFor();
        await page.waitForTimeout(1700);
        assert.equal(visits, 2, 'two attempts and no reload loop');
        assert.equal(failures, 2);
        await page.screenshot({ path: join(out, 'retry.png') });
        fault = null;
        await manual.tap();
      }
      const expected = phone ? 3 : 2;
      await page.waitForFunction(() => document.readyState === 'complete' &&
        !document.querySelector('#loading') && document.querySelector('#game'));
      assert.equal(page.url(), url);
      assert.equal(visits, expected);
      assert.equal(failures, expected - 1);
      const state = await page.evaluate(() => {
        const settings = JSON.parse(decodeURIComponent(localStorage.getItem('fs_settings')));
        return [settings.music, settings.sfx, sessionStorage.getItem('journey'), sessionStorage.getItem('fs_boot_retry:/')];
      });
      assert.deepEqual(state, [0.27, 0.42, 'kept', null]);
      if (type !== 'version') assert.deepEqual(errors, []);
      await page.keyboard.press('Enter');
      await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', {
        error: new SyntaxError('late'), filename: location.origin + '/js/mock.js',
      })));
      await page.waitForTimeout(1500);
      assert.equal(visits, expected, 'no late navigation');
      await page.screenshot({ path: join(out, type + '.png') });
      console.log(type, visits, 'page loads, settings retained', errors);
    } catch (e) {
      console.log(type, { visits, failures, errors }, await page.locator('body').innerText());
      await page.screenshot({ path: join(out, 'failure.png') });
      throw e;
    } finally { await page.close(); }
  }
} finally {
  await browser?.close();
  server.close();
}
