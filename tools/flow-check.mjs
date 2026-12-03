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

async function buyAtFirstStall(page) {
  // Stage a funded arrival. Opening the stall, choosing a piece, paying, and
  // settling it use the same pickup, buttons and server as a played run.
  await page.evaluate(() => {
    const g = window.__fs.app.screen.game;
    g.time = g.stallAt;
    g.gold = g.stats.gold = 500;
    g.stallTick();
    g.player.x = g.stall.pk.x;
    g.player.y = g.stall.pk.y;
  });
  await page.waitForFunction(() => window.__fs.app.screen.overlay?.visit && window.__fs.app.screen.overlay.t >= 0.65);
  const offer = await page.evaluate(() => {
    const stock = window.__fs.app.screen.overlay.visit.gear;
    const index = stock.findIndex(w => w.item.rarity === 0);
    const { item, price } = stock[index];
    return { index, slot: item.slot, price, count: stock.length };
  });
  assert.equal(offer.count, 3);
  await pressButton(page, 'shop_row' + offer.index);
  await pressButton(page, 'shop_primary');
  if (await page.evaluate(() => !!window.__fs.app.screen.overlay.sheet)) await pressButton(page, 'detail_wear');
  await page.waitForFunction(slot => !!window.__fs.app.screen.game.gear[slot], offer.slot);
  assert.equal(await page.evaluate(() => window.__fs.app.screen.game.gold), 500 - offer.price);
  await pressButton(page, 'shop_leave');
  await page.waitForFunction(() => window.__fs.app.screen.overlay.armed === 'shop_leave');
  await pressButton(page, 'shop_leave');
  await page.waitForFunction(() => window.__fs.app.screen.game.state === 'play');
  return offer.slot;
}

async function sellInVillage(page, slot) {
  await page.waitForFunction(() => window.__fs.app.screen.overlay?.landed);
  await pressButton(page, 'camp');
  await page.waitForFunction(() => window.__fs.app.screenName === 'village');
  await page.waitForFunction(() => window.__fs.app.ui.lockT <= 0);
  await page.screenshot({ path: join(out, 'village-square.png') });
  await page.keyboard.press('1');
  await page.waitForFunction(() => window.__fs.app.screen.panel?.who === 'nanni' && window.__fs.app.screen.panel.t >= 0.65);
  await page.screenshot({ path: join(out, 'village-merchant.png') });
  await pressButton(page, 'vp_tab1');
  await page.waitForFunction(() => window.__fs.app.screen.panel.tabName === 'sell');
  await pressButton(page, 'vp_w' + slot);
  await page.waitForFunction(slot => window.__fs.app.screen.panel.sel === 'w' + slot, slot);
  await pressButton(page, 'vp_w' + slot);
  const gold = await page.evaluate(() => window.__fs.app.store.profile.gold);
  await pressButton(page, 'detail_sell');
  await page.waitForFunction(() => window.__fs.app.screen.panel.sheet?.armed === 'sell');
  await pressButton(page, 'detail_sell');
  await page.waitForFunction(slot => !window.__fs.app.store.profile.gear.knight?.[slot], slot);
  assert.ok(await page.evaluate(() => window.__fs.app.store.profile.gold) > gold);
}

try {
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  const { context, page } = await openPage({ viewport: { width: 1280, height: 720 } });
  await enterBattle(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__fs.app.screen.game.player.vx > 0);
  await page.keyboard.up('ArrowRight');
  const boughtSlot = await buyAtFirstStall(page);
  await page.keyboard.press('Escape');
  await pressButton(page, 'quit');
  await page.waitForFunction(() => window.__fs.app.screen.overlay?.confirm);
  await pressButton(page, 'quit');
  await page.waitForFunction(() => window.__fs.app.screen.game?.state === 'over' && window.__fs.app.screen.overlay?.reward);
  assert.equal(await page.evaluate(() => window.__fs.app.store.profile.runs), 1);
  assert.equal(await page.evaluate(() => window.__fs.app.audioUnlocked), true);
  await page.screenshot({ path: join(out, 'quit-results.png') });
  assert.ok(await page.evaluate(slot => !!window.__fs.app.store.profile.gear.knight[slot], boughtSlot));
  await sellInVillage(page, boughtSlot);
  const bankAfterSale = await page.evaluate(() => window.__fs.app.store.profile.gold);
  await page.reload();
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  assert.equal(await page.evaluate(() => window.__fs.app.store.profile.runs), 1);
  assert.equal(await page.evaluate(() => window.__fs.app.store.profile.gold), bankAfterSale);
  assert.ok(!await page.evaluate(slot => window.__fs.app.store.profile.gear.knight?.[slot], boughtSlot));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__fs.app.ui.items.some(it => it.id === 'play'));
  assert.ok(!await page.evaluate(() => window.__fs.app.ui.items.some(it => it.id === 'continue')));
  assert.ok(!(await context.cookies()).some(c => ['fs_run', 'fs_lrun', 'fs_drun'].includes(c.name)));
  await page.screenshot({ path: join(out, 'returning-title.png') });
  await pressButton(page, 'play');
  await pressButton(page, 'hero_continue');
  await page.waitForFunction(() => window.__fs.app.screenName === 'village' && window.__fs.app.ui.lockT <= 0);
  await page.keyboard.press('4');
  await page.waitForFunction(() => window.__fs.app.screenName === 'mode');
  assert.equal(await page.evaluate(() => window.__fs.app.choice.hero), 'knight');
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
  console.log('Passed desktop entry, movement, field purchase, quit, banking, village sale, reload, departure through the east gate, and both touch layouts. Captures in ' + out);
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
