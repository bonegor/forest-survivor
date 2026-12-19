// Capture the real HUD, world and default outfits on an isolated, progressed
// save. The same bot supplies movement both before and during each clip.
// See release/README.md. Recheck every cut after changing balance or AI.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from '../server.js';

const option = (k, fallback) => process.argv.find(s => s.startsWith('--' + k + '='))?.split('=')[1] || fallback;
const out = option('out', 'output/trailer');
const runs = {
  forest: ['knight', 'forest', 's15', 3111],
  crypt: ['mage', 'forest', 'dungeon', 452],
  ice: ['archer', 'frozen', 's15', 1842],
  dune: ['mage', 'desert', 's15', 1347],
  meadow: ['seraph', 'meadow', 's15', 6591],
  hell: ['necromancer', 'hell', 's15', 745],
};
// Starting game time, then a count of presentation frames at 60 fps.
// A level-up or chest pauses the game clock but keeps the animation running.
const shots = {
  heroes: ['hero', 0, 251], cycle: ['village', 0, 250],
  skeletons: ['hell', 269.96, 257], sun: ['dune', 88.6, 192],
  summer: ['meadow', 167, 202], battle2: ['forest', 276.35, 211],
  dungeon: ['crypt', 103, 214], crypt: ['crypt', 251.4, 237],
  frost: ['ice', 229.6, 200], glacier: ['ice', 272.4, 200],
  bloom: ['meadow', 273.25, 340], desert: ['dune', 278.75, 235],
  dusk: ['hell', 284, 190], wave: ['forest', 581.8, 183],
};

const server = createServer({ secret: 'isolated-local-gameplay-capture' });
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => cb.name === 'loop' ? (window.renderNext = cb, 1) : real(cb);
  });
  await page.goto(origin);
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title' && !!window.renderNext, null, { timeout: 60000 });
  await page.evaluate(async () => {
    const { app, input, view } = window.__fs;
    const P = await import('/js/shared/profile.js');
    const { Driver } = await import('/js/bots/driver.js');
    const { mulberry32 } = await import('/js/engine/util.js');
    const { presentUI } = await import('/js/engine/view.js');
    const p = P.openEverything(P.defaultProfile());
    p.heroes = P.HERO_ORDER.slice();
    p.gold = 2614;
    p.runs = 68;
    for (const id of p.heroes) p.feats[id] = P.FEAT.survivalHard | P.FEAT.dungeon;
    p.up = Object.fromEntries(P.UPGRADES.map(u => [u.id, u.max]));
    app.store.mode = 'local';
    app.store.profile = p;
    Object.assign(app.settings, { villageSeen: true, firstRunStarted: true, shake: false, fps: false, crt: false, rankedNote: true });
    const output = document.createElement('canvas');
    output.width = 1920;
    output.height = 1080;
    const ctx = output.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const draw = () => {
      const s = app.screen;
      if (s.frame) s.frame(1 / 60);
      else s.draw(view.uctx, view.W, view.H, 1 / 60);
      presentUI();
      input.endFrame();
    };
    let driver, last, frames;
    window.begin = ({ name, run, at }) => {
      last = null;
      frames = 0;
      const [hero, map, mode, seed] = run || ['knight', 'forest', 's15', 2104];
      app.devHold = false;
      app.choice = { hero, map, mode, diff: 'easy', nightmare: false, oaths: [] };
      Math.random = mulberry32(seed);
      if (!run) {
        input.device = 'kb';
        app.go(name);
        for (let i = 0; i < 60; i++) draw();
        return;
      }
      app.startRun();
      const g = app.screen.game;
      if (!p.heroes.includes(hero) || !g || g.player.devGod) throw new Error('Invalid run for ' + hero);
      driver = new Driver(g, { bot: 'tactician', pick: 'tactical', hz: 60 });
      if (g.time < at) driver.run(at - g.time);
      app.devHold = true;
      draw();
      app.devHold = false;
      if (g.state !== 'play') throw new Error('Recheck the cut at ' + at + ' in ' + name);
    };
    window.capture = i => {
      if (app.screenName === 'hero' && [56, 109, 162, 210].includes(i)) input.virtual.add('down');
      if (app.screenName === 'village' && i === 92) input.virtual.add('five');
      if (app.screenName === 'village' && [140, 190].includes(i)) input.virtual.add('down');
      const current = app.screen.overlay;
      if (!current || current !== last) frames = 0;
      if (current) {
        last = current;
        frames++;
        if (frames === 98 && current.choices) input.virtual.add('right');
        if (frames === 154 || frames % 210 === 0) input.virtual.add(current.choices?.length ? 'two' : 'back');
      } else if (app.screen.game) {
        driver.ticks++;
        const a = driver.bot.tick(driver.view.refresh()) || {};
        const x = +a.x || 0, y = +a.y || 0, len = Math.max(1, Math.hypot(x, y));
        input.bot = { x: x / len, y: y / len };
        if (a.ult) input.virtual.add('ult');
      }
      draw();
      input.bot = null;
      input.virtual.clear();
      ctx.drawImage(view.canvas, 0, 0, output.width, output.height);
      const g = app.screen.game;
      return {
        png: output.toDataURL('image/png').split(',')[1],
        state: { time: g?.time.toFixed(2), boss: g?.boss?.type, enemies: g?.hostileCount,
          level: g?.player.level, state: g?.state, overlay: app.screen.overlay?.constructor.name,
          floor: g?.floor, screen: app.screenName },
      };
    };
  });

  for (const name of option('list', Object.keys(shots).join(',')).split(',')) {
    assert.ok(Object.hasOwn(shots, name), name);
    const [scene, at, count] = shots[name], dir = join(out, name);
    if (existsSync(join(dir, 'frames.json'))) continue;
    mkdirSync(dir, { recursive: true });
    await page.evaluate(cfg => window.begin(cfg), { name: scene, run: runs[scene], at });
    const states = [];
    for (let i = 0; i < count; i++) {
      const { state, png } = await page.evaluate(index => window.capture(index), i);
      if (state.overlay !== states.at(-1)?.[1].overlay) console.log(name, i, state.overlay || 'play');
      states.push([i, state]);
      writeFileSync(join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(png, 'base64'));
    }
    assert.deepEqual(errors, []);
    writeFileSync(join(dir, 'frames.json'), JSON.stringify(states));
    console.log(name, 'done', states.at(-1));
  }
} finally {
  await browser?.close();
  await new Promise(ready => server.close(ready));
}
