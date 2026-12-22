// Real-time playthrough in a fresh local profile. No jumps, invulnerability,
// CPU profiling or screenshots during combat. Allow about 20 minutes.
// node tools/night-check.mjs [--channel=chrome] [--seed=3111] [--dir=public] [--out=tools/out/night]
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from '../server.js';

const opt = (k, fallback) => process.argv.find(arg => arg.startsWith('--' + k + '='))?.slice(k.length + 3) || fallback;
const out = resolve(opt('out', 'tools/out/night')), seed = Number(opt('seed', 3111));
mkdirSync(out, { recursive: true });
const root = resolve(opt('dir', 'public'));
const manifest = resolve(root, 'release-manifest.json');
const demo = existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).edition === 'demo';
const bundled = !existsSync(resolve(root, 'js/engine/glbatch.js'));
const server = createServer({ secret: 'private-night-test', publicDir: root });
await new Promise(done => server.listen(0, '127.0.0.1', done));

// Executed in the page. Steer through the same game screen and reward overlays as a player.
// The strategy sees one new position per frame. A seed fixes the rolls, not the frame rate.
async function play({ seed, demo, bundled }) {
  const { app, input } = window.__fs;
  const { Driver } = await import('/js/bots/driver.js');
  const { mulberry32 } = await import('/js/engine/util.js');
  const { musicState } = await import('/js/engine/audio.js');
  const gpuWhy = bundled ? () => 'bundled' : (await import('/js/engine/glbatch.js')).gpuWhy;
  const P = await import('/js/shared/profile.js');
  app.store.mode = 'local';
  const p = app.store.profile;
  P.openEverything(p);
  p.gold = 155;
  p.runs = 60;
  p.up = Object.fromEntries(P.UPGRADES.map(u => [u.id, u.max]));
  app.store.saveLocal();
  app.store.reload();
  const balance = () => ({ runs: app.store.profile.runs, gold: app.store.profile.gold });
  const initial = balance();
  app.choice = { hero: 'knight', map: demo ? 'desert' : 'forest', mode: 's15', diff: 'easy', nightmare: false, oaths: [] };
  Math.random = mulberry32(seed);
  app.startRun();
  const screen = app.screen, g = screen.game, frame = screen.frame.bind(screen), pl = g.player;
  if (pl.devGod) throw new Error('Hero is invulnerable');
  const driver = new Driver(g, { bot: 'tactician', pick: 'tactical', hz: 60 });
  const keys = ['one', 'two', 'three', 'four', 'five', 'six'];
  const events = [], frames = [], splits = [], stalls = new Set(), slow = [];
  const start = performance.now(), seconds = () => (performance.now() - start) / 1000;
  const event = (type, ...info) => events.push([type, +seconds().toFixed(2), +g.time.toFixed(2), ...info]);
  const intervals = a => {
    const b = [...a].sort((a, b) => a - b);
    return [.5, .95, .99, 1].map(f => +(b[Math.min(b.length - 1, Math.floor(f * b.length))] || 0).toFixed(1));
  };

  // Measure the song players after their fades. A running media clock alone
  // can't tell us if the music is audible.
  const meters = new Map(), samples = new Float32Array(512);
  let sampleAt = 0, quiet = 0, longestGap = 0, song;
  function listen(t) {
    if (t < sampleAt) return;
    sampleAt = t + .075;
    const m = musicState();
    let audible = false;
    for (const [id, track] of m.tracks) {
      const { el, gain } = track;
      if (!meters.has(id)) {
        const meter = gain.context.createAnalyser();
        meter.fftSize = samples.length;
        gain.connect(meter);
        meters.set(id, meter);
        el.addEventListener('error', () => event('error', id, el.error?.message));
      }
      if (el.paused) continue;
      if (m.piece === id && track.playing && !track.pendingStart && !el.seeking && id !== song) {
        song = id;
        event('song', id, +el.currentTime.toFixed(3));
      }
      meters.get(id).getFloatTimeDomainData(samples);
      let power = 0;
      for (const s of samples) power += s * s;
      if (power > samples.length * 1e-8) audible = true;
    }
    if (audible) quiet = 0;
    else {
      quiet ||= t;
      longestGap = Math.max(longestGap, t - quiet);
    }
  }

  let panel = '', opened = 0, pressAt = 0, potionAt = 0, last = 0, mark = 0, splitAt = 15, peak = 0;
  screen.frame = dt => {
    const now = performance.now(), t = (now - start) / 1000, overlay = screen.overlay;
    const name = overlay?.constructor.name || '';
    if (name !== panel) {
      panel = name;
      event('panel', panel);
      opened = t;
      pressAt = t + .81;
      if (name === 'ShopOverlay') {
        if (stalls.has(g.stall?.pk)) event('duplicate shop');
        stalls.add(g.stall?.pk);
      }
    }
    if (!overlay && g.state === 'play') {
      if (last) {
        frames.push(now - last);
        if (now - last > 90) slow.push([+g.time.toFixed(2), +(now - last).toFixed(1)]);
      }
      last = now;
      driver.ticks++;
      const a = driver.bot.tick(driver.view.refresh()) || {}, x = +a.x || 0, y = +a.y || 0;
      const length = Math.max(1, Math.hypot(x, y));
      input.bot = { x: x / length, y: y / length };
      if (a.ult) input.virtual.add('ult');
      if (pl.hp / pl.maxHp < .48 && t >= potionAt) {
        input.virtual.add('potion');
        potionAt = t + 2.8;
      }
    } else {
      last = 0;
      if (panel && t >= pressAt) {
        if (panel === 'LevelUpOverlay' && overlay.choices.length) input.virtual.add(keys[driver.choose(overlay.choices)]);
        if (['ChestOverlay', 'ShopOverlay', 'PauseOverlay'].includes(panel)) input.virtual.add('back');
        if (panel === 'TrophyOverlay') input.virtual.add(t - opened > 5 ? 'back' : 'one');
        pressAt = t + .36;
      }
    }
    frame(dt);
    input.bot = null;
    input.virtual.clear();
    listen(t);
    peak = Math.max(peak, g.hostileCount);
    if (g.time >= splitAt) {
      splits.push({ time: +g.time.toFixed(2), level: pl.level, kills: g.kills, enemies: g.hostileCount,
        music: song, native: g.crowdedFrames === 6, ms: intervals(frames.slice(mark)) });
      mark = frames.length;
      splitAt += 15;
    }
  };
  window.night = {
    status: () => ({ wall: +seconds().toFixed(1), clock: g.clock, time: g.time, panel, song, split: splits.at(-1),
      finish: !panel && g.state === 'cleared' && app.ui.items.some(i => i.id === 'finish-level'),
      // A late victory bonus lands after the wage. Wait for the whole tally before capturing it.
      done: panel === 'ResultsOverlay' && screen.overlay.landed && !screen.overlay.unlockReveal &&
        !screen.overlay.reveal && screen.overlay.t - (screen.overlay.landedAt ?? 0) > .6 &&
        app.ui.items.some(i => i.id === 'camp') }),
    report() {
      const reward = screen.overlay?.reward;
      const beforeReload = balance();
      if (reward) app.store.reload();
      return { seed, gpu: gpuWhy(), summary: driver.summary(), initial, beforeReload, reloaded: balance(),
        displayed: screen.overlay?.shown, stamps: screen.overlay?.plan?.stamps,
        kept: app.store.kept, reward: reward?.total, unsaved: reward?.unsaved, peak, stalls: stalls.size,
        longestGap: +longestGap.toFixed(2), activeFrames: frames.length, ms: intervals(frames), slow, splits, events };
    },
  };
}

let browser;
try {
  const args = process.platform === 'win32' ? ['--enable-gpu', '--use-angle=d3d11'] : [];
  browser = await chromium.launch({ channel: opt('channel', 'chrome'), args });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  // The distributor omits the test driver. Supply only those modules in this browser,
  // leaving the packaged game, its loader and its saves untouched on disk.
  if (bundled) {
    // Serve a test-only controller to this tab. The scoring logic needs the
    // real tile size and potion rule, but none of the renderer or hero sheets.
    const { build } = await import('esbuild');
    const { TILE } = await import('../public/js/game/dungeon.js');
    const { leaveMedicine } = await import('../public/js/game/pickups.js');
    const parts = {
      '../engine/input.js': 'export const input = window.__fs.input;',
      '../game/dungeon.js': 'export const TILE = ' + TILE,
      '../game/pickups.js': 'export const leaveMedicine = ' + leaveMedicine,
    };
    const driver = await build({
      entryPoints: ['public/js/bots/driver.js'], write: false, format: 'esm', bundle: true,
      plugins: [{ name: 'night', setup(api) {
        api.onResolve({ filter: /./ }, ({ path }) => Object.hasOwn(parts, path) ? { path, namespace: 'night' } : undefined);
        api.onLoad({ filter: /./, namespace: 'night' }, ({ path }) => ({ contents: parts[path] }));
      } }],
    });
    await page.route('**/js/bots/driver.js', route => route.fulfill({ contentType: 'text/javascript', body: driver.outputFiles[0].text }));
  } else if (!existsSync(resolve(root, 'js/bots/driver.js'))) {
    await page.route(/\/js\/bots\/[\w-]+\.js$/, route => {
      const file = new URL(route.request().url()).pathname.split('/').pop();
      return route.fulfill({ path: resolve('public/js/bots', file), contentType: 'text/javascript' });
    });
  }
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push([r.status(), r.url()]); });
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.waitForFunction(() => window.__fs?.app.screenName === 'title');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.evaluate(play, { seed, bundled, demo });
  let last = 0, active = 0, split = 0, state;
  do {
    // Poll sparsely during play, then catch the settled results between
    // the coin ring and the automatic first recruitment or gear card.
    await page.waitForTimeout(state?.time >= 899 || state?.panel === 'ResultsOverlay' ? 100 : 3500);
    state = await page.evaluate(() => window.night.status());
    if (state.finish) await page.keyboard.press('Enter');
    if (state.clock !== last) active = state.wall;
    last = state.clock;
    if (state.split && split !== state.split.time) {
      split = state.split.time;
      console.log(JSON.stringify(state.split));
    }
  } while (!state.done && !errors.length && state.wall - active < 110 && state.wall < 1800);
  await page.screenshot({ path: out + '/end.png' });
  const r = await page.evaluate(() => window.night.report());
  writeFileSync(out + '/report.json', JSON.stringify({ ...r, state, errors }, null, 2));
  assert.deepEqual(errors, []);
  assert.ok(state.done, JSON.stringify(state));
  assert.ok(r.kept && !r.unsaved);
  assert.equal(r.displayed, r.reward, 'the completed tally must show the credited reward');
  assert.deepEqual(r.beforeReload, { gold: r.initial.gold + r.reward, runs: r.initial.runs + 1 });
  assert.deepEqual(r.reloaded, r.beforeReload);
  assert.ok(!r.events.some(([type]) => type === 'error' || type === 'duplicate shop'));
  assert.ok(r.longestGap < 1, 'music was silent for ' + r.longestGap + ' s');
  assert.equal(r.summary.outcome, 'win');
  assert.equal(r.summary.bosses, 3);
  const changes = r.events.filter(([type]) => type === 'song').map(e => e[3]);
  const bosses = ['combat-bull-rush', 'combat-wingclap', 'combat-sky-hunt'];
  assert.deepEqual(changes.filter(id => bosses.includes(id)), bosses);
  assert.ok(changes.includes(demo ? 'combat-saltwind' : 'combat-outfox'));
  console.log('Songs in order', changes, 'longest gap (s)', r.longestGap);
  assert.ok(r.events.some(([type, , , id]) => type === 'song' && id === 'victory'));
  console.log('Victory verified after reload', r.reloaded, 'active frame ms (p50, p95, p99, max)', r.ms);
} finally {
  await browser?.close();
  server.close();
}
