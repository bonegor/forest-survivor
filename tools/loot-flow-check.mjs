// Real browser collection flow against a running server, using disposable cookies.
// node tools/loot-flow-check.mjs [http://localhost:3000 | --dir=dist/itch] [--out=...]
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from '../server.js';
import { chromium } from 'playwright-core';

const opt = k => process.argv.find(s => s.startsWith('--' + k + '='))?.slice(k.length + 3);
const out = opt('out') || 'tools/out/loot-flow';
mkdirSync(out, { recursive: true });
const executablePath = process.env.CHROME_PATH || [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)
  .flatMap(root => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(file => join(root, file))).find(existsSync);
const browser = await chromium.launch({ executablePath });
const errors = [];
const server = opt('dir') && createServer({ secret: 'local-loot-test', publicDir: resolve(opt('dir')) });
try {
  if (server) await new Promise(ready => server.listen(0, '127.0.0.1', ready));
  const page = await browser.newPage({ viewport: { width: 1568, height: 699 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(server ? 'http://127.0.0.1:' + server.address().port :
    process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'http://localhost:3000');
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  await page.locator('#game').click();
  const settle = () => page.waitForFunction(() => window.__fs.app.ui.lockT === 0);
  const pointFor = async id => {
    // A keyup can arrive between animation frames. Wait for the new sheet to
    // register its controls as well as for the input lock to clear.
    await page.waitForFunction(id => {
      const ui = window.__fs.app.ui;
      return ui.lockT === 0 && ui.items.some(i => i.id === id && !i.disabled);
    }, id, { timeout: 5000 });
    return page.evaluate(id => {
      const { app, view } = window.__fs, item = app.ui.items.find(i => i.id === id && !i.disabled);
      if (!item) throw new Error(`Missing enabled control ${id}`);
      const box = view.canvas.getBoundingClientRect();
      return { x: box.left + (item.x + item.w / 2) * view.S * box.width / view.canvas.width,
        y: box.top + (item.y + item.h / 2) * view.S * box.height / view.canvas.height };
    }, id);
  };
  const click = async id => {
    const point = await pointFor(id);
    await page.mouse.click(point.x, point.y);
    await page.waitForTimeout(70);
  };
  const inspect = async (id, suffix = '') => {
    const point = await pointFor(id);
    await page.mouse.move(point.x, point.y);
    await page.waitForFunction(id => {
      const t = window.__fs.app.ui.tip;
      return t?.id === id && t.box;
    }, id);
    await page.screenshot({ path: `${out}/tip-${id}${suffix}.png` });
    await page.mouse.move(1, 1);
    await page.waitForFunction(() => !window.__fs.app.ui.tip);
  };
  const collectRun = async count => {
    await page.evaluate(async count => {
      const { app } = window.__fs;
      const { rollItem } = await import('/js/shared/items.js');
      const { mulberry32 } = await import('/js/engine/util.js');
      const { packSpoils, makeRunId } = await import('/js/shared/spoils.js');
      const items = Array.from({ length: count }, (_, i) => rollItem(mulberry32(i % 2 ? 1 : 49), { slot: ['ring', 'boots', 'helm', 'armor'][i % 4] }));
      const reward = await app.store.submitRun({ mode: 's15', hero: 'knight', diff: 'easy', time: 300, gold: 120,
        found: count, sealedGear: true, runId: makeRunId(), runFrom: app.store.profile.runs,
        spoils: packSpoils(items.map(item => ({ item, state: 'sealed' }))) });
      if (reward.unsaved || !app.store.pendingReveal) throw new Error(JSON.stringify(reward));
      app.go('spoils');
    }, count);
    await page.waitForFunction(() => window.__fs.app.ui.items.some(i => i.id === 'finds_keep'));
    await settle();
  };
  const profile = () => page.evaluate(() => JSON.stringify(window.__fs.app.store.profile));
  await collectRun(4);
  const original = await profile();
  await page.screenshot({ path: `${out}/collected-gear.png` });
  await inspect('finds_keep');
  await inspect('finds_leave');
  assert.equal(await profile(), original, 'hovering never changes the receipt');
  while (await page.evaluate(() => window.__fs.app.ui.items.some(i => i.id === 'finds_next' && !i.disabled))) await click('finds_next');
  await page.screenshot({ path: `${out}/last-page.png` });
  await click('finds_leave');
  await page.waitForFunction(() => window.__fs.app.screenName === 'title');
  assert.equal(await profile(), original, 'leaving does not alter rewards');
  await inspect('spoils');
  await click('spoils');
  await click('find_0');
  await settle();
  await page.screenshot({ path: `${out}/optional-review.png` });
  await inspect('claim_sell');
  assert.equal(await profile(), original, 'reading the sale tip never sells gear');
  await page.keyboard.press('Escape');
  await click('finds_keep');
  await page.waitForFunction(() => window.__fs.app.screenName === 'village');
  const kept = JSON.parse(await profile()), before = JSON.parse(original);
  assert.equal(kept.stash.length, 4);
  assert.equal(kept.gold, before.gold);
  assert.deepEqual(kept.gear, before.gear);
  assert.equal(kept.lastRun.pending, false);
  await page.screenshot({ path: `${out}/returned-to-village.png` });
  await page.reload();
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  assert.equal(await page.evaluate(() => window.__fs.app.store.profile.stash.length), 4, 'inventory survives reload');
  await page.locator('#game').click();
  await collectRun(12);
  const crowded = await profile();
  await page.screenshot({ path: `${out}/inventory-space.png` });
  await click('finds_keep');
  assert.equal(await profile(), crowded, 'opening management never sells gear');
  await page.screenshot({ path: `${out}/make-room.png` });
  await click('detail_close');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${out}/narrow.png` });
  await inspect('finds_leave', '-narrow');
  const bounds = await page.evaluate(() => {
    const { app, view } = window.__fs;
    return app.ui.items.every(i => i.x >= 0 && i.y >= 0 && i.x + i.w <= view.W && i.y + i.h <= view.H);
  });
  assert.ok(bounds, 'all narrow-screen controls remain visible');
  await click('finds_leave');
  assert.equal(await profile(), crowded);
  assert.deepEqual(errors, []);
  console.log('Browser loot flow passed for hover help, keep all, optional review, leave/resume, durable reload, inventory capacity, narrow layout; no page errors.');
  console.log(`Screenshots: ${out}`);
} finally {
  await browser.close();
  server?.close();
}
