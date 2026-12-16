// Real browser inputs through progressive camp layouts, their trials and Back.
// node tools/village-flow-check.mjs [--dir=public] [--channel=chrome] [--demo]
// Only the local, disposable test profile and starting position are staged.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { createServer } from '../server.js';

const opt = (key, fallback) => process.argv.find(arg => arg.startsWith('--' + key + '='))?.split('=')[1] || fallback;
const engine = { chromium, firefox, webkit }[opt('engine', 'chromium')];
const demo = process.argv.includes('--demo');
const out = opt('out', 'tools/out/village-flow');
mkdirSync(out, { recursive: true });
const server = createServer({ secret: 'camp-qa', publicDir: resolve(opt('dir', 'public')) });
await new Promise(done => server.listen(0, '127.0.0.1', done));
const url = 'http://127.0.0.1:' + server.address().port;
const errors = [];
let browser;

async function profile(width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch && engine !== firefox,
    deviceScaleFactor: touch ? 2 : 1 });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  page.setDefaultTimeout(12000);
  const state = () => page.evaluate(() => {
    const { app: a, view: v } = window.__fs, s = a.screen;
    return { screen: a.screenName, mode: a.choice.mode, step: s.step, panel: s.panel?.who, focus: a.ui.focusId,
      gate: s.gate?.id, heading: s.dialog?.title || s.panel?.dialog?.title, walk: s.walkTo?.zone,
      view: [v.W, v.H], roads: s.village?.gates.map(g => g.id), items: a.ui.items.map(it => it.id) };
  });
  const shot = name => page.screenshot({ path: out + '/' + width + '-' + name + '.png' });
  const wait = async (item, screen) => page.waitForFunction(([id, screen]) => {
    const { app } = window.__fs;
    return app.screenName === screen && app.ui.lockT <= 0 && app.screen.t > .25 &&
      (!id || app.ui.items.some(it => it.id === id && !it.disabled));
  }, [item, screen]);
  const hit = async (id, screen) => {
    if (screen) await wait(id, screen);
    const { x, y } = await page.evaluate(id => {
      const { app, view } = window.__fs, s = app.screen;
      const it = app.ui.items.find(i => i.id === id);
      const rect = id === 'gates' ? s.routeButtons().at(-1).rect
        : id.startsWith('sign_') ? s.village.gates.find(g => 'sign_' + g.id === id).signRect
        : it && [it.x, it.y, it.w, it.h];
      if (!rect) throw new Error('No visible ' + id);
      const [x, y, w, h] = rect, box = view.canvas.getBoundingClientRect();
      return { x: box.left + (x + w / 2) * view.S * box.width / view.pxW,
        y: box.top + (y + h / 2) * view.S * box.height / view.pxH };
    }, id);
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  const enter = async (stage, hero = 'knight', mode = 's15', atGate = false) => {
    await page.evaluate(async ({ stage, hero, mode, atGate }) => {
      const { app } = window.__fs;
      const { defaultProfile, FEAT, HERO_ORDER, openEverything } = await import('/js/shared/profile.js');
      const p = defaultProfile();
      if (stage >= 2) {
        p.heroes = HERO_ORDER.slice(0, 5);
        p.feats.knight = FEAT.survivalHard;
        p.wins.s15[0] = 1;
      }
      if (stage === 3) {
        p.heroes = HERO_ORDER.slice();
        for (const id of HERO_ORDER.slice(0, 5)) p.feats[id] = FEAT.survivalHard | FEAT.dungeon;
        openEverything(p);
      }
      p.runs = stage;
      app.store.mode = 'local';
      app.store.profile = p;
      Object.assign(app.settings, { villageSeen: true, rankedNote: false });
      Object.assign(app.choice, { hero, mode, map: 'desert', diff: 'easy' });
      app.go('village', { atGate });
    }, { stage, hero, mode, atGate });
    await wait(null, 'village');
    assert.deepEqual((await state()).roads, ['east', 'north', 'west'].slice(0, demo ? 1 : stage));
  };
  const through = async (id, mode) => {
    const next = id === 'east' ? 'next' : id === 'west' ? 'detail_close' : 'begin';
    await wait(next, 'mode');
    const s = await state();
    assert.equal(s.gate, id);
    assert.equal(s.mode, mode);
    assert.equal(s.items.some(i => i.startsWith('m_')), false);
    await shot(id + '-entry');
    if (id === 'west') {
      assert.equal(s.heading, 'Always Elite');
      await hit('detail_close', 'mode');
    } else if (id === 'east') {
      assert.ok(s.items.includes('map_desert'));
      await hit('next', 'mode');
    }
    await wait('begin', 'mode');
    await shot(id + '-ready');
    assert.equal((await state()).step, 'difficulty');
    await hit('back', 'mode');
    if (id === 'east') {
      await wait('next', 'mode');
      await hit('back', 'mode');
    }
    await wait(null, 'village');
    await shot(id + '-return');
    assert.ok(await page.evaluate(id => {
      const s = window.__fs.app.screen, p = s.figure.player, g = s.village.gates.find(g => g.id === id);
      return Math.hypot(p.x - g.x, p.y - g.y) < (g.dy ? 86 : 52) && !s.departure && !s.panel;
    }, id), 'Back at ' + id);
  };

  try {
    await page.goto(url, { timeout: 60000 });
    await page.waitForFunction(() => window.__fs?.app.screenName === 'title', undefined, { timeout: 60000 });
    if (touch) await page.touchscreen.tap(width / 2, height / 2);
    else await page.keyboard.press('Enter');
    await enter(1);
    await shot('one');
    if (touch) await hit('gates');
    else await page.keyboard.press('5');
    await through('east', 's15');
    if (!demo) {
      await enter(2, 'archer');
      await shot('two');
      await hit('gates');
      await hit('road_north', 'village');
      await wait('detail_hero', 'village');
      await shot('hero-lock');
      assert.equal((await state()).mode, 's15');
      await hit('detail_hero', 'village');
      await page.waitForFunction(() => window.__fs.app.screenName === 'hero');
      await hit('journey', 'hero');
      await wait('detail_close', 'hero');
      await shot('journey');
      const release = await page.evaluate(async () => (await import('/js/engine/build.js')).RELEASE);
      assert.equal((await state()).items.includes('detail_guide'), !release);
      if (release) await hit('detail_close', 'hero');
      else {
        const tab = page.context().waitForEvent('page', { timeout: 8000 });
        await hit('detail_guide', 'hero');
        const guide = await tab;
        await guide.locator('#picker').waitFor();
        assert.equal(guide.url(), url + '/guide/#archer');
        assert.equal(await guide.locator('#role').textContent(), 'Ranger');
        await guide.close();
        await page.bringToFront();
      }
      await enter(2);
      await hit('gates');
      await hit('road_north', 'village');
      await through('north', 'dungeon');
      await enter(3);
      await shot('three');
      if (touch) await hit('gates');
      else await page.keyboard.press('5');
      await wait('road_west', 'village');
      await shot('roads');
      await hit('road_west', 'village');
      await through('west', 'ranked');
      if (!touch) {
        // Follow an actual sign, then push through each opening from a
        // returned hero's position. No direct screen changes on departure.
        await enter(3, 'knight', 'dungeon', true);
        await hit('sign_north');
        await wait('begin', 'mode');
        for (const [id, mode, key] of [['west', 'ranked', 'ArrowLeft'], ['east', 's15', 'ArrowRight'], ['north', 'dungeon', 'ArrowUp']]) {
          await enter(3, 'knight', mode, true);
          await page.keyboard.down(key);
          await page.waitForFunction(() => window.__fs.app.screenName === 'mode');
          await page.keyboard.up(key);
          assert.equal((await state()).gate, id);
        }
      }
    } else await enter(3);
    const s = await state();
    console.log(width + 'x' + height, s.view, touch ? 'touch' : 'keys and mouse', s.roads || s.gate, 'passed');
  } catch (e) {
    await shot('error');
    console.error(await state(), errors);
    throw e;
  } finally { await page.close(); }
}

try {
  assert.ok(engine, 'expected --engine=chromium, firefox or webkit');
  browser = await engine.launch(engine === chromium ? { channel: opt('channel', 'chrome') } : {});
  for (const [w, h, touch] of [[1440, 810, false], [390, 844, true], [844, 390, true], [1366, 768, false]]) {
    if (!opt('width') || Number(opt('width')) === w) await profile(w, h, touch);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
