// Visual gameplay review of the two mountain passes, in a disposable browser.
// Requires a local server; node tools/map-polish-check.mjs [http://127.0.0.1:3017]
import assert from 'node:assert/strict';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const out = args.find(arg => arg.startsWith('--out='))?.slice(6) || 'tools/out/map-polish/gameplay';
mkdirSync(out, { recursive: true });
const executablePath = process.env.CHROME_PATH || [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)
  .flatMap(root => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(file => join(root, file))).find(existsSync);
const browser = await chromium.launch({ executablePath });
const errors = [], report = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(args.find(arg => !arg.startsWith('--')) || 'http://127.0.0.1:3017');
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  for (const map of ['desert', 'frozen']) {
    await page.evaluate(map => {
      const { app } = window.__fs;
      // Isolated browser profile, no account/save writes or run settlement.
      app.store.profile.runs = 4;
      app.choice = { hero: 'knight', mode: 's15', diff: 'easy', map };
      app.startRun();
      app.screen.game.hints = null;
      app.screen.game.banners.length = 0;
    }, map);
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `${out}/${map}-camp.png` });
    const key = map === 'desert' ? 'd' : 's';
    await page.keyboard.down(key);
    await page.waitForTimeout(2400);
    await page.keyboard.up(key);
    const movement = await page.evaluate(() => {
      const g = window.__fs.app.screen.game;
      return { map: g.map.id, marks: g.world.passage.marks.length, surface: g.world.surfaceAt(g.player.x, g.player.y), state: g.state };
    });
    assert.ok(movement.marks > 3, `${map}: walking leaves footprints`);
    assert.equal(movement.state, 'play');
    report.push(movement);
    await page.screenshot({ path: `${out}/${map}-walking.png` });
    const frames = await page.evaluate(async () => {
      const stamps = [];
      await new Promise(resolve => {
        const tick = t => { stamps.push(t); stamps.length >= 100 ? resolve() : requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
      const ms = stamps.slice(1).map((t, i) => t - stamps[i]).sort((a, b) => a - b);
      return { medianFrameMs: ms[49], p95FrameMs: ms[94] };
    });
    report.push({ map, ...frames });
    // Review a hazard, both cliff sides, and the distant crypt using the actual
    // game renderer and deterministic terrain, with the run held for inspection.
    for (const scene of ['hazard', 'cliff', 'cliff-right', 'cliff-far', 'crypt']) {
      const spot = await page.evaluate(scene => {
        const { app } = window.__fs, g = app.screen.game, w = g.world, t = w.topo;
        let x, y;
        if (scene === 'crypt') ({ x, y } = t.cryptPlace(1));
        else if (scene.startsWith('cliff')) {
          const u = scene === 'cliff-far' ? -8500 : 500;
          const edge = scene === 'cliff-right' ? t.hi(u) - 60 : t.lo(u) + 60;
          x = t.X(u, edge); y = t.Y(u, edge);
        } else {
          const patches = [];
          t.forPatches(-2400, 2400, p => patches.push(p));
          patches.sort((a, b) => b.r - a.r);
          ({ x, y } = patches[0]);
        }
        g.player.x = x; g.player.y = y + (scene === 'crypt' ? 45 : 0);
        g.cam.x = g.player.x - g.cam.W / 2; g.cam.y = g.player.y - g.cam.H / 2;
        g.world.passage.last = null;
        g.enemies.length = 0;
        // Pause only the simulation, retaining the normal world/HUD render.
        g.state = 'review';
        return { scene, x, y };
      }, scene);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${out}/${map}-${scene}.png` });
      report.push({ map, ...spot });
    }
    await page.evaluate(map => {
      const { app } = window.__fs, g = app.screen.game, start = g.world.start;
      g.player.x = start.x; g.player.y = start.y;
      g.cam.x = start.x - g.cam.W / 2; g.cam.y = start.y - g.cam.H / 2;
      g.state = 'play';
      g.player.hp = g.player.maxHp;
      g.weather.force(map === 'desert' ? 'duststorm' : 'blizzard');
    }, map);
    await page.waitForTimeout(3800);
    await page.screenshot({ path: `${out}/${map}-weather.png` });
    const weather = await page.evaluate(() => {
      const g = window.__fs.app.screen.game;
      return { kind: g.weather.kind, wind: g.weather.now.wind, shown: g.weather.shown };
    });
    assert.equal(weather.kind, map === 'desert' ? 'duststorm' : 'blizzard');
    assert.ok(weather.wind > 0.8);
    report.push({ map, weather });
    await page.evaluate(() => { window.__fs.app.settings.weather = false; });
    assert.equal(await page.evaluate(() => window.__fs.app.screen.game.weather.shown), false);
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${out}/${map}-weather-off.png` });
    await page.evaluate(() => { window.__fs.app.settings.weather = true; window.__fs.app.screen.game.state = 'review'; });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${out}/${map}-narrow.png` });
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  assert.deepEqual(errors, [], 'no browser runtime errors');
  writeFileSync(`${out}/report.json`, JSON.stringify({ report, errors }, null, 2));
  console.log(JSON.stringify({ screenshots: out, report, errors }, null, 2));
} finally {
  await browser.close();
}
