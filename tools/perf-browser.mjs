// Real frames in Chrome at 1920x1080: how long a frame's update, world drawing, HUD and whole frame
// take in the browser, and how far apart the frames really come (requestAnimationFrame's interval:
// the GPU's work and any stall in it, which tools/perf.mjs's dummy canvas can't show). Math.random
// is seeded before the page loads, so a scene replays the same; each run is a fresh browser profile,
// so a first use (a new blend, gradient or picture the GPU must build a shader for) stalls as it
// would for a new player. Scenes (the hero can't die unless --mortal):
//   normal   Normal, no Armory, from 4:22: the Bone King comes at 4:30; level-up screens, chests
//            and the like open as in play and are taken after `take` frames (50, past the cards'
//            0.75 s), as a quick player would (the default scene)
//   cap      Elite Nightmare at 12:00, five more weapons at level 8, filled for 30 s: the horde cap
//   effects  Normal at 12:00 with a late six-weapon build. The Knight carries Excalibur,
//            Beacon and the same relics as in the Watchfire playtest.
//   natural  Elite Nightmare with the full Armory, the tactician bot played to 7:30 (slow to set
//            up: several minutes)
// In cap, effects and natural the bot takes its level-ups and chests itself and no screen opens
// (--overlays=1 to let them open and be taken). Prints update, draw, HUD, frame and rAF interval
// percentiles, the monsters standing and drawn, the frame interval under a screen and in play, and
// the slow frames with what happened then; --trace adds the GPU's shader compiles and long flushes
// from the moment the measuring began. Needs the game served (node server.js) and Playwright, as
// tools/play.mjs: PLAYWRIGHT (playwright-core) and CHROME_PATH (a Chrome). Not part of npm test.
//   node tools/perf-browser.mjs [--scene=normal|cap|effects|natural] [--url=http://localhost:3000/] [--seed=3]
//     [--frames=N] [--at=SECONDS] [--fill=SECONDS] [--hero=knight] [--map=forest] [--weapons=a,b]
//     [--overlays=0|1] [--take=50] [--mortal] [--trace] [--profile[=N]] [--headed] [--shot=FILE.png] [--json=FILE]
//     [--fixedHz=60] Reseed at run start and advance the same amount of game time every frame.
//     Frame intervals are still measured in real time. Useful for comparing the same crowd twice.

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const chrome = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};

const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const s = a.replace(/^--/, ''), i = s.indexOf('='); // split at the first '=' only: a --url may carry ?dev=1
  return i < 0 ? [s, true] : [s.slice(0, i), s.slice(i + 1)];
}));
const SCENES = {
  normal: { diff: 'easy', nightmare: false, armory: false, at: 262, fill: 0, frames: 1500, bot: 'autopilot', pick: 'build', overlays: true, weapons: '' },
  cap: { diff: 'hard', nightmare: true, armory: false, at: 720, fill: 30, frames: 600, bot: 'autopilot', pick: 'build', overlays: false, weapons: 'blades,aura,lightning,fireball,frost' },
  effects: { diff: 'easy', nightmare: false, armory: true, at: 720, fill: 22, frames: 680, bot: 'autopilot', pick: 'build',
    overlays: false, weapons: 'whirlwind,briarheart,prismatic,beacon,hollow', lateBuild: true },
  natural: { diff: 'hard', nightmare: true, armory: true, at: 450, fill: 0, frames: 600, bot: 'tactician', pick: 'tactical', overlays: false, weapons: '', play: true },
};
const scene = String(args.scene || 'normal');
if (!SCENES[scene]) throw new Error(`--scene must be ${Object.keys(SCENES).join(', ')}`);
const S = SCENES[scene];
const cfg = {
  ...S,
  at: Number(args.at ?? S.at), fill: Number(args.fill ?? S.fill), frames: Number(args.frames ?? S.frames),
  overlays: args.overlays === undefined ? S.overlays : args.overlays !== '0', take: Number(args.take ?? 50),
  weapons: String(args.weapons ?? S.weapons).split(',').filter(Boolean), hero: String(args.hero || 'knight'), map: String(args.map || 'forest'),
  mortal: !!args.mortal,
};
const url = String(args.url || 'http://localhost:3000/');
const seed = Number(args.seed ?? 3);
if (args.fixedHz !== undefined) {
  const hz = Number(args.fixedHz);
  if (!Number.isFinite(hz) || hz < 1 || hz > 1000) throw new Error('--fixedHz must be between 1 and 1000');
  cfg.fixedHz = hz;
  cfg.seed = seed;
}

const flags = ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-gpu', '--enable-gpu-rasterization', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
if (process.platform === 'win32') flags.push('--use-angle=d3d11'); // the GPU, not SwiftShader, in headless Chrome
const browser = await chromium.launch({ ...chrome, headless: !args.headed, args: flags });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`[console] ${m.text()}`));
// The game's own PRNG (engine/util.js mulberry32), in place before any of its code runs.
await page.addInitScript((s) => {
  let a = s >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}, seed);
await page.goto(url);
await page.waitForFunction(() => window.__fs && window.__fs.app.screen, null, { timeout: 20000 });
const gpu = await page.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl');
  const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl ? 'unknown' : 'no WebGL';
});
// The horde's renderer (engine/glbatch.js): the GPU's batch, or the 2D canvas and why (?gl=0 in --url to compare).
const batch = await page.evaluate(async () => (await import('/js/engine/glbatch.js')).gpuWhy()).catch((e) => 'unknown: ' + e.message);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);

// The scene: a run started as the menu would, then set or played to its moment.
const setup = await page.evaluate(async (c) => {
  const { app, view } = window.__fs;
  app.choice = { ...app.choice, hero: c.hero, mode: 's15', diff: c.diff, nightmare: c.nightmare, map: c.map };
  if (c.armory) {
    const P = await import('./js/shared/profile.js');
    if (c.lateBuild) {
      app.store.mode = 'local';
      P.openEverything(app.store.profile);
      app.store.profile.runs = 60;
    }
    app.store.profile.up = Object.fromEntries(P.UPGRADES.map((u) => [u.id, u.max]));
  }
  if (c.fixedHz) {
    const { mulberry32 } = await import('./js/engine/util.js');
    Math.random = mulberry32(c.seed);
  }
  app.startRun();
  // Keep the main loop from taking a variable number of steps before the bot attaches.
  if (c.fixedHz) app.screen.frame = () => {};
  else await new Promise((r) => setTimeout(r, 600));
  const g = app.screen.game;
  if (!c.mortal) g.player.devGod = true;
  g.cryptsOpen = false; // a crypt stops the night's clock and takes the scene away (as for the bots)
  if (c.play) await window.__fs.sim(c.at, { bot: c.bot, pick: c.pick, hz: 60 });
  else {
    // A six-weapon Knight from a real-time playtest. Large areas and
    // extra projectiles used to wash out most of the centre of the field.
    if (c.lateBuild && c.hero === 'knight') {
      const sword = g.player.weapons[0];
      sword.level = 8;
      sword.recompute();
      sword.evolve();
    }
    for (const id of c.weapons) g.addWeapon(id, 8);
    if (c.lateBuild) {
      const relics = { vitality: 5, armor: 5, amount: 2, cooldown: 5, might: 5, area: 5 };
      for (const [id, level] of Object.entries(relics)) g.addPassive(id, level);
      g.player.hp = g.player.maxHp;
      g.player.level = 75;
    }
    g.setTime(c.at);
    if (c.fill > 0) await window.__fs.sim(c.fill, { bot: 'autopilot', hz: 60 });
  }
  return { view: `${view.pxW}x${view.pxH}, HUD ${view.S} and world ${+(view.S * view.zoom).toFixed(2)} screen px an art px`, time: g.time, monsters: g.hostileCount, level: g.player.level, weapons: g.player.weapons.map((w) => `${w.id}:${w.level}`).join(' ') };
}, cfg);

if (args.trace) {
  await browser.startTracing(page, { categories: ['toplevel', 'blink.user_timing', 'gpu', 'viz', 'cc', 'skia', 'skia.gpu', 'skia.shaders', 'gpu.dawn', 'gpu.graphite', 'disabled-by-default-skia.gpu', 'disabled-by-default-skia.shaders', 'disabled-by-default-gpu.dawn', 'disabled-by-default-gpu.graphite.dawn'] });
}
// Instruments the game screen's frame and plays on with the bot, measuring `frames` frames.
await page.evaluate(async (c) => {
  const { app, input } = window.__fs;
  const { Driver } = await import('./js/bots/driver.js');
  const scr = app.screen, g = scr.game;
  if (c.fixedHz) delete scr.frame;
  const d = new Driver(g, { bot: c.bot, pick: c.pick, hz: 60 });
  const close = () => {
    scr.overlay = null;
    app.ui.noSpace = false;
    if (g.state !== 'over') g.state = g.playState;
  };
  if (scr.overlay) close();
  const N = c.frames, F = () => new Float64Array(N);
  const M = (window.__perf = { n: 0, N, upd: F(), draw: F(), hud: F(), frame: F(), raf: F(), monsters: F(), drawn: F(), under: new Uint8Array(N), slow: [], opened: {}, t0: 0, done: false });
  const upd = g.update.bind(g), draw = g.draw.bind(g), hud = g.hud.draw.bind(g.hud), frame = scr.frame.bind(scr);
  let tu = 0, td = 0, th = 0;
  g.update = (dt) => {
    if (!c.overlays) {
      d.settle();
      g.trophyQueue.length = 0; // a boss's trophy, the merchant, an altar: their screens stay shut
    }
    const a = d.bot.tick(d.view.refresh()) || {};
    let x = Number(a.x) || 0, y = Number(a.y) || 0;
    const l = Math.hypot(x, y);
    if (l > 1) (x /= l), (y /= l);
    input.bot = { x, y };
    if (a.ult) input.virtual.add('ult');
    const t = performance.now();
    upd(dt);
    tu = performance.now() - t;
    input.virtual.clear();
    input.bot = null;
    if (!c.overlays) d.settle();
  };
  g.draw = (ctx) => {
    const t = performance.now();
    draw(ctx);
    td = performance.now() - t;
  };
  g.hud.draw = (...a) => {
    const t = performance.now();
    hud(...a);
    th = performance.now() - t;
  };
  let last = 0, warm = 5, held = 0, prevOv = '', prevBoss = g.boss, prevState = g.state;
  scr.frame = (dt) => {
    if (c.fixedHz && M.done) return;
    const now = performance.now();
    tu = td = th = 0;
    frame(c.fixedHz ? 1 / c.fixedHz : dt);
    const tf = performance.now() - now;
    const ov = scr.overlay ? scr.overlay.constructor.name : '';
    const ev = [];
    if (ov !== prevOv) ev.push(ov ? `open ${ov}` : `close ${prevOv}`);
    if (g.boss !== prevBoss) ev.push(g.boss ? `boss ${g.boss.type}` : 'boss gone');
    if (g.state !== prevState) ev.push(`state ${g.state}`);
    if (ov && ov !== prevOv) M.opened[ov] = (M.opened[ov] || 0) + 1;
    prevOv = ov;
    prevBoss = g.boss;
    prevState = g.state;
    if (warm > 0) warm--;
    else if (M.n < N && !M.done) {
      const i = M.n++;
      if (!M.t0) {
        M.t0 = now;
        performance.mark('perf-browser:start'); // the trace's zero
      }
      M.upd[i] = tu;
      M.draw[i] = td;
      M.hud[i] = th;
      M.frame[i] = tf;
      M.raf[i] = last ? now - last : 0;
      M.monsters[i] = g.hostileCount;
      M.drawn[i] = g.drawList.length + g.topList.length;
      M.under[i] = ov ? 1 : 0;
      if (M.raf[i] > 50 || ev.length) M.slow.push([Math.round(now - M.t0), +M.raf[i].toFixed(1), +tf.toFixed(1), +tu.toFixed(1), +td.toFixed(1), +th.toFixed(1), g.hostileCount, +g.time.toFixed(1), ev.join(', ')]);
      if (M.n === N || g.state === 'over') M.done = true;
    }
    last = now;
    // A screen up: shut at once (overlays off), or taken after `take` frames of it, the first card.
    if (scr.overlay && ov !== 'ResultsOverlay') {
      if (!c.overlays) close();
      else if (++held >= c.take) {
        held = 0;
        if (ov === 'LevelUpOverlay') {
          if (scr.overlay.choose(0) === 'close') close();
        } else close();
      }
    } else held = 0;
  };
}, cfg);

// --profile: the measured frames' JavaScript sampled (Chrome's CPU profiler), its heaviest functions by self time.
let cdp = null;
if (args.profile) {
  cdp = await page.context().newCDPSession(page);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  await cdp.send('Profiler.start');
}
const tStart = Date.now();
for (;;) {
  const done = await page.evaluate(() => window.__perf.done);
  if (done || Date.now() - tStart > Math.max(120000, cfg.frames * 400)) break;
  await page.waitForTimeout(500);
}
let trace = null;
if (args.trace) {
  const tr = JSON.parse((await browser.stopTracing()).toString('utf8'));
  const all = tr.traceEvents || tr, X = all.filter((e) => e.ph === 'X' && e.ts > 0).sort((a, b) => a.ts - b.ts);
  // Zero at the first measured frame (its performance.mark), so the times match the frames' own.
  const mark = all.find((e) => e.name === 'perf-browser:start');
  const t0 = mark ? mark.ts : X.reduce((m, e) => Math.min(m, e.ts), Infinity);
  const at = (e) => Math.round((e.ts - t0) / 1000);
  // Outermost only: a compile or a flush inside another on the same thread is the same wait.
  const outer = (list) => {
    const end = new Map();
    return list.filter((e) => {
      const k = `${e.pid}:${e.tid}`;
      if (e.ts < (end.get(k) ?? -1)) return false;
      end.set(k, e.ts + e.dur);
      return true;
    });
  };
  const compiles = outer(X.filter((e) => /compile/i.test(e.name) && /shader|fxc|pipeline/i.test(e.name + JSON.stringify(e.args || {}))));
  const gpuPid = new Set(all.filter((e) => e.name === 'process_name' && /GPU/i.test(e.args?.name)).map((e) => e.pid));
  const flushes = outer(X.filter((e) => /Flush/.test(e.name) && e.dur > 30000 && (!gpuPid.size || gpuPid.has(e.pid))));
  trace = {
    compiles: compiles.map((e) => [at(e), +(e.dur / 1000).toFixed(1), e.name, JSON.stringify(e.args || {}).slice(0, 100)]),
    flushes: flushes.map((e) => [at(e), +(e.dur / 1000).toFixed(1), e.name]),
  };
}
if (args.shot) {
  mkdirSync(dirname(resolve(String(args.shot))), { recursive: true });
  await page.screenshot({ path: String(args.shot) });
}

const res = await page.evaluate(() => {
  const M = window.__perf, n = M.n, g = window.__fs.app.screen.game;
  const st = (a, keep = () => true) => {
    const s = [...a.subarray(0, n)].filter((_, i) => keep(i)).sort((x, y) => x - y), k = s.length;
    const q = (p) => +(s[Math.min(k - 1, Math.floor(k * p))] || 0).toFixed(1);
    return { n: k, mean: +(s.reduce((p, v) => p + v, 0) / (k || 1)).toFixed(1), p50: q(0.5), p95: q(0.95), p99: q(0.99), max: +(s[k - 1] || 0).toFixed(1) };
  };
  const play = (i) => !M.under[i], under = (i) => !!M.under[i];
  return {
    n, time: g.time, state: g.state, kills: g.kills, opened: M.opened, slow: M.slow,
    update: st(M.upd), draw: st(M.draw), hud: st(M.hud), frame: st(M.frame), raf: st(M.raf), monsters: st(M.monsters), drawn: st(M.drawn),
    rafPlay: st(M.raf, play), rafUnder: st(M.raf, under), drawUnder: st(M.draw, under),
  };
});
let profile = null;
if (cdp) {
  const { profile: pr } = await cdp.send('Profiler.stop');
  const self = new Map(), total = pr.samples.length;
  const byId = new Map(pr.nodes.map((n) => [n.id, n]));
  for (const id of pr.samples) {
    const f = byId.get(id).callFrame, k = `${f.functionName || '(anon)'} ${f.url.replace(/^.*\/js\//, '')}:${f.lineNumber + 1}`;
    self.set(k, (self.get(k) || 0) + 1);
  }
  profile = [...self].sort((a, b) => b[1] - a[1]).slice(0, Number(args.profile) > 1 ? Number(args.profile) : 25).map(([k, n]) => [k, +((100 * n) / total).toFixed(1)]);
}
// The GPU batch's own counts (engine/glbatch.js): pictures copied in, pages, room, what it couldn't draw.
const batchStats = await page.evaluate(async () => {
  const b = (await import('/js/engine/glbatch.js')).gpuBatch();
  return b ? { uploads: b.uploads, pages: b.pages.length, cap: b.cap, unsupported: [...b.unsupported] } : null;
});
await browser.close();

const diffName = { easy: 'Normal', medium: 'Veteran', hard: 'Elite' }[cfg.diff] + (cfg.nightmare ? ' Nightmare' : '');
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
console.log(`GPU: ${gpu}`);
console.log(`horde renderer: ${batch.startsWith('on') ? 'GPU batch, ' + batch : '2D canvas, ' + batch}`);
console.log(`scene ${scene} · ${diffName}${cfg.armory ? ', full Armory' : ''} · ${cfg.hero}${cfg.mortal ? '' : ' (can\'t die)'} · seed ${seed} · ${setup.view}`);
console.log(`set at ${clock(setup.time)}: ${setup.monsters} monsters, level ${setup.level}, ${setup.weapons}`);
console.log(`measured ${res.n} frames, to ${clock(res.time)} (${res.state}), ${res.kills} kills`);
const row = (name, s) => `${name.padEnd(22)} ${[s.mean, s.p50, s.p95, s.p99, s.max].map((v) => String(v).padStart(8)).join('')}`;
console.log(`${''.padEnd(22)}     mean     p50     p95     p99     max`);
for (const [name, k] of [['update ms', 'update'], ['world draw ms', 'draw'], ['HUD ms', 'hud'], ['frame ms (all its JS)', 'frame'], ['rAF interval ms', 'raf'], ['monsters standing', 'monsters'], ['drawn (y-sorted list)', 'drawn']]) console.log(row(name, res[k]));
const opened = Object.entries(res.opened).map(([k, v]) => `${k} x${v}`).join(', ') || 'none';
console.log(`rAF interval in play: n ${res.rafPlay.n}, p50 ${res.rafPlay.p50} ms, p95 ${res.rafPlay.p95} ms; under a screen: n ${res.rafUnder.n}, p50 ${res.rafUnder.p50} ms, p95 ${res.rafUnder.p95} ms, world draw p50 ${res.drawUnder.p50} ms (screens: ${opened})`);
// Slow against the scene itself: at the cap every frame is over 50 ms, and a hitch is twice the usual.
const cut = Math.max(50, 2 * res.raf.p50), slow = res.slow.filter((r) => r[1] > cut || r[8]);
console.log(`slow frames (rAF over ${Math.round(cut)} ms) and events: [ms since start, rAF, frame, update, draw, HUD, monsters, game time, events]`);
for (const r of slow.slice(0, 60)) console.log(JSON.stringify(r));
if (slow.length > 60) console.log(`... ${slow.length - 60} more`);
if (trace) {
  // Times in ms since the first measured frame, as the slow frames' (a few before it: the warm-up).
  const after = trace.compiles.filter((c) => c[0] >= 0), ms = (l) => l.reduce((s, c) => s + c[1], 0).toFixed(0);
  console.log(`shader compiles after the measuring began: ${after.length}, ${ms(after)} ms in all (${trace.compiles.length - after.length} before it); the longest, [ms since start, ms, name]:`);
  for (const c of [...after].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${JSON.stringify(c.slice(0, 3))}${c[3] !== '{}' ? ' ' + c[3] : ''}`);
  console.log(`GPU flushes over 30 ms (a frame waiting on the GPU): ${trace.flushes.length}`);
  for (const f of trace.flushes.slice(0, 20)) console.log(`  ${JSON.stringify(f)}`);
}
if (batchStats) console.log(`GPU batch: ${batchStats.uploads} pictures copied in, ${batchStats.pages} atlas pages, room for ${batchStats.cap} quads${batchStats.unsupported.length ? `; couldn't draw: ${batchStats.unsupported.join(', ')}` : ''}`);
if (profile) {
  console.log('heaviest JavaScript by self time (% of samples):');
  for (const [k, v] of profile) console.log(`  ${String(v).padStart(5)}  ${k}`);
}
if (errors.length) console.log(`page errors:\n${errors.slice(0, 8).join('\n')}`);
if (args.json) {
  mkdirSync(dirname(resolve(String(args.json))), { recursive: true });
  writeFileSync(String(args.json), JSON.stringify({ scene, cfg, seed, gpu, setup, res, trace }, null, 1));
}
