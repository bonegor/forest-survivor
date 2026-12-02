// Browser regression for the first run, banking a quit, and touch layouts.
// node tools/flow-check.mjs [--dir=dist/itch] [--out=tools/out/flow]
// Set CHROME_PATH to an installed Chromium browser when Playwright has none.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from '../server.js';

const option = (name, fallback) => process.argv.slice(2).find(arg => arg.startsWith('--' + name + '='))?.slice(name.length + 3) || fallback;
const out = resolve(option('out', 'tools/out/flow'));
mkdirSync(out, { recursive: true });
const windowsBrowser = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)
  .flatMap(root => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(file => join(root, file))).find(existsSync);
const executablePath = process.env.CHROME_PATH || (existsSync(chromium.executablePath()) ? undefined : windowsBrowser);
const browser = await chromium.launch({ executablePath });
const publicDir = resolve(option('dir', 'public'));
const release = existsSync(join(publicDir, 'release-manifest.json'));
const server = createServer({ secret: 'isolated-browser-playtest', publicDir });
const errors = [];

async function openPage(options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  if (release) page.on('request', r => {
    if (new URL(r.url()).pathname.startsWith('/api/')) errors.push('Release requested ' + r.url());
  });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + new URL(r.url()).pathname); });
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  return { context, page };
}

async function pressButton(page, id, touch = false) {
  await page.waitForFunction(id => {
    const ui = window.__fs.app.ui;
    return ui.lockT <= 0 && ui.items.some(it => it.id === id);
  }, id);
  const { x, y } = await page.evaluate(id => {
    const { app, view } = window.__fs, it = app.ui.items.find(it => it.id === id);
    const rect = view.canvas.getBoundingClientRect();
    return { x: rect.left + (it.x + it.w / 2) * view.S * rect.width / view.pxW,
      y: rect.top + (it.y + it.h / 2) * view.S * rect.height / view.pxH };
  }, id);
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function enterBattle(page, touch = false) {
  if (touch) await page.touchscreen.tap(150, 100);
  else await page.keyboard.press('Enter');
  await pressButton(page, 'play', touch);
  await page.waitForFunction(() => window.__fs.app.screen.game?.time > 0.3);
}

try {
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const { context, page } = await openPage({ viewport: { width: 1280, height: 720 } });
  await enterBattle(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__fs.app.screen.game.player.vx > 0);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Escape');
  await pressButton(page, 'quit');
  await page.waitForFunction(() => window.__fs.app.screen.overlay?.confirm);
  await pressButton(page, 'quit');
  await page.waitForFunction(() => window.__fs.app.screen.game?.state === 'over' && window.__fs.app.screen.overlay?.reward);
  assert.equal(await page.evaluate(() => window.__fs.app.store.profile.runs), 1);
  assert.equal(await page.evaluate(() => window.__fs.app.audioUnlocked), true);
  await page.screenshot({ path: join(out, 'quit-results.png') });
  await page.reload();
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  assert.equal(await page.evaluate(() => window.__fs.app.store.profile.runs), 1);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__fs.app.ui.items.some(it => it.id === 'play'));
  assert.ok(!await page.evaluate(() => window.__fs.app.ui.items.some(it => it.id === 'continue')));
  assert.ok(!(await context.cookies()).some(c => ['fs_run', 'fs_lrun', 'fs_drun'].includes(c.name)));
  await page.screenshot({ path: join(out, 'returning-title.png') });
  await context.close();

  for (const [name, width, height] of [['portrait', 390, 844], ['landscape', 844, 390]]) {
    const { context, page } = await openPage({ viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
    await enterBattle(page, true);
    await page.screenshot({ path: join(out, name + '-battle.png') });
    // Reach a real card screen without waiting for a random enemy to drop its XP.
    await page.evaluate(() => { const p = window.__fs.app.screen.game.player; p.addXp(p.xpNext); });
    await page.waitForFunction(() => window.__fs.app.screen.game.state === 'levelup' && window.__fs.app.screen.overlay?.t >= 1);
    await page.screenshot({ path: join(out, name + '-levelup.png') });
    await context.close();
  }
  assert.deepEqual(errors, [], 'Browser errors during play');
  console.log('Passed desktop entry, movement, quit, banking, reload, and both touch layouts. Captures in ' + out);
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
