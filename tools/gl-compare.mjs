// The horde's GPU batch (public/js/engine/glbatch.js) against the 2D canvas, pixel for pixel, in
// Chrome: a run set to its moment as tools/perf-browser.mjs sets it, then each of `shots` frames
// drawn three times with the same dice: the 2D way, the GPU's, the 2D way again. The two 2D draws
// differ only where drawing itself moves something on (a Swift champion's trail, a boss's flash
// clock): that is the noise floor. Prints, for each frame, how many screen pixels the GPU's draw
// differs from the 2D one by more than `tol` in any channel, against that floor, and writes
// FILE-N-2d.png, FILE-N-gl.png and FILE-N-diff.png (magenta: where the GPU's differs and the two
// 2D draws agree, over the 2D frame darkened), and FILE-N-hero.png (round the hero, 2D | GPU, 2x). Needs the game served and Playwright with Chrome, as perf-browser. Not npm test.
//   node tools/gl-compare.mjs [--url=http://localhost:3000/] [--out=DIR/name] [--diff=hard]
//     [--nightmare] [--at=SECONDS] [--fill=SECONDS] [--map=forest] [--mode=s15|dungeon|ranked] [--crypt] [--shrine]
//     [--hero=knight] [--weapons=a,b]
//     [--shots=3] [--gap=2] [--tol=8] [--seed=3] [--crop=x,y,w,h (the -hero.png's place instead)]
//     [--art] start at the reduced compositing scale available in large swarms

import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const chrome = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const s = a.replace(/^--/, ''), i = s.indexOf('=');
  return i < 0 ? [s, true] : [s.slice(0, i), s.slice(i + 1)];
}));
const cfg = {
  diff: String(args.diff || 'medium'), nightmare: !!args.nightmare, at: Number(args.at ?? 300), fill: Number(args.fill ?? 20),
  map: String(args.map || 'forest'), mode: String(args.mode || 's15'), crypt: !!args.crypt, shrine: !!args.shrine, hero: String(args.hero || 'knight'), weapons: String(args.weapons ?? 'blades,aura,fireball').split(',').filter(Boolean),
  crop: args.crop ? String(args.crop).split(',').map(Number) : null,
  shots: Number(args.shots ?? 3), gap: Number(args.gap ?? 2), tol: Number(args.tol ?? 8), art: !!args.art,
};
const url = String(args.url || 'http://localhost:3000/');
const out = resolve(String(args.out || 'output/gl-compare/frame'));
const seed = Number(args.seed ?? 3);

const flags = ['--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-gpu', '--enable-gpu-rasterization'];
if (process.platform === 'win32') flags.push('--use-angle=d3d11');
const browser = await chromium.launch({ ...chrome, headless: !args.headed, args: flags });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
page.on('console', (m) => m.type() === 'error' && errors.push(`[console] ${m.text()}`));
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
const why = await page.evaluate(async () => (await import('/js/engine/glbatch.js')).gpuWhy());
console.log(`horde renderer: ${why}`);
await page.keyboard.press('Enter');
await page.waitForTimeout(300);

const setup = await page.evaluate(async (c) => {
  const { app } = window.__fs;
  app.choice = { ...app.choice, hero: c.hero, mode: c.mode, diff: c.diff, nightmare: c.nightmare, map: c.map };
  // Neither the title animation nor the monitor refresh rate should choose this horde.
  const { mulberry32 } = await import('/js/engine/util.js');
  Math.random = mulberry32(c.seed);
  app.startRun();
  const scr = app.screen, g = scr.game;
  scr.frame = () => {};
  g.player.devGod = true;
  g.cryptsOpen = false;
  g.world.syncShrines?.();
  for (const id of c.weapons) g.addWeapon(id, 8);
  if (c.mode !== 'dungeon') g.setTime(c.at);
  // Beside the nearest shrine (its fire, its glow, its particles in the frame).
  if (c.shrine && g.shrines.length) {
    const p = g.player, s = g.shrines.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b));
    p.x = s.x + 30;
    p.y = s.y + 20;
  }
  // Into the nearest crypt (Game.enterCrypt), its lords and halls drawn by the Dungeon's world.
  if (c.crypt && g.crypts.length) {
    const p = g.player;
    g.enterCrypt(g.crypts.reduce((a, b) => (Math.hypot(a.x - p.x, a.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? a : b)));
  }
  if (c.fill > 0) await window.__fs.sim(c.fill, { bot: 'autopilot', hz: 60 });
  return { time: g.time, monsters: g.hostileCount };
}, { ...cfg, seed });
console.log(`set at ${Math.floor(setup.time / 60)}:${String(Math.floor(setup.time % 60)).padStart(2, '0')}, ${setup.monsters} monsters, ${cfg.diff}${cfg.nightmare ? ' Nightmare' : ''}, ${cfg.mode} ${cfg.map}${cfg.crypt ? ' (in a crypt)' : ''}`);

mkdirSync(dirname(out), { recursive: true });
for (let k = 0; k < cfg.shots; k++) {
  if (k) await page.evaluate((s) => window.__fs.sim(s, { bot: 'autopilot', hz: 60 }), cfg.gap);
  const r = await page.evaluate(async ([tol, area, art]) => {
    const { view, app } = window.__fs;
    const { holdGpu } = await import('/js/engine/glbatch.js');
    const g = app.screen.game, ctx = view.ctx, W = view.pxW, H = view.pxH;
    const game = Math.random;
    // Drawing spends the previous frame's light queue and advances the slow-frame
    // counter. The three draws must share both inputs, even after a long sim gap.
    const crowded = art ? 6 : 0;
    const l = g.lighting;
    const lights = Array.from({ length: l.n }, (_, i) => [l.lx[i], l.ly[i], l.lr[i], l.lk[i], l.li[i]]);
    const once = (gpu) => {
      g.crowdedFrames = crowded;
      l.n = 0;
      for (const light of lights) l.add(...light);
      let a = 12345;
      Math.random = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      holdGpu(!gpu);
      g.draw(ctx);
      holdGpu(false);
      Math.random = game;
      return ctx.getImageData(0, 0, W, H).data;
    };
    const a = once(false), b = once(true), c = once(false);
    const count = (x, y) => {
      let n = 0;
      for (let i = 0; i < x.length; i += 4) {
        if (Math.abs(x[i] - y[i]) > tol || Math.abs(x[i + 1] - y[i + 1]) > tol || Math.abs(x[i + 2] - y[i + 2]) > tol) n++;
      }
      return n;
    };
    const png = (data) => {
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), W, H), 0, 0);
      return cv.toDataURL('image/png').split(',')[1];
    };
    const d = new Uint8ClampedArray(c.length);
    const apart = (x, y, i) => Math.abs(x[i] - y[i]) > tol || Math.abs(x[i + 1] - y[i + 1]) > tol || Math.abs(x[i + 2] - y[i + 2]) > tol;
    let real = 0;
    for (let i = 0; i < c.length; i += 4) {
      // Off: the GPU's apart from the 2D frame where the two 2D draws agree (what didn't move on).
      const off = apart(b, c, i) && !apart(a, c, i);
      if (off) real++;
      if (off) {
        d[i] = 255;
        d[i + 1] = 0;
        d[i + 2] = 255;
      } else {
        d[i] = c[i] * 0.35;
        d[i + 1] = c[i + 1] * 0.35;
        d[i + 2] = c[i + 2] * 0.35;
      }
      d[i + 3] = 255;
    }
    // The hero's surroundings, 2D | GPU side by side at twice the size.
    const S = g.cam.S, hx = Math.round((g.player.x - g.cam.x) * S), hy = Math.round((g.player.y - g.cam.y) * S);
    const CW = area ? area[2] : 420, CH = area ? area[3] : 300;
    const x0 = area ? area[0] : Math.max(0, Math.min(W - CW, hx - CW / 2)), y0 = area ? area[1] : Math.max(0, Math.min(H - CH, hy - CH / 2));
    const side = document.createElement('canvas');
    side.width = CW * 4 + 20;
    side.height = CH * 2;
    const sx = side.getContext('2d');
    sx.imageSmoothingEnabled = false;
    for (const [j, data] of [[0, c], [1, b]]) {
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), W, H), 0, 0);
      sx.drawImage(cv, x0, y0, CW, CH, j * (CW * 2 + 20), 0, CW * 2, CH * 2);
    }
    const crop = side.toDataURL('image/png').split(',')[1];
    return { W, H, gl: count(b, c), floor: count(a, c), real, crop, drawn: g.drawList.length + g.topList.length, png2d: png(c), pngGl: png(b), pngDiff: png(d) };
  }, [cfg.tol, cfg.crop, cfg.art]);
  const n = r.W * r.H, pct = (v) => ((100 * v) / n).toFixed(3) + '%';
  console.log(`frame ${k + 1}: ${r.drawn} figures; GPU vs 2D ${r.gl} px (${pct(r.gl)}), 2D vs 2D ${r.floor} px (${pct(r.floor)}); GPU apart where the 2D draws agree: ${r.real} px (${pct(r.real)}, magenta in -diff)`);
  writeFileSync(`${out}-${k + 1}-2d.png`, Buffer.from(r.png2d, 'base64'));
  writeFileSync(`${out}-${k + 1}-gl.png`, Buffer.from(r.pngGl, 'base64'));
  writeFileSync(`${out}-${k + 1}-diff.png`, Buffer.from(r.pngDiff, 'base64'));
  writeFileSync(`${out}-${k + 1}-hero.png`, Buffer.from(r.crop, 'base64'));
}
if (errors.length) console.log(errors.slice(0, 10).join('\n'));
await browser.close();
