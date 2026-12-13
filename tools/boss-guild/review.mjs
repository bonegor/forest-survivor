// Review the actual sprites and Game draws on a disposable local origin.
// node tools/boss-guild/review.mjs output/boss-guild/final [--motion]
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { strictEqual } from 'node:assert';
import { chromium } from 'playwright-core';
import { createServer } from '../../server.js';
import { BOSS_IDS } from '../hero-round2-review/boss-scene.js';

const out = process.argv[2] || 'output/boss-guild/preview';
mkdirSync(out, { recursive: true });
const windows = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean)
  .flatMap(root => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map(file => join(root, file))).find(existsSync);
const executablePath = process.env.CHROME_PATH || windows || undefined;
const server = createServer({ secret: 'boss-guild-local-preview' });
const browser = await chromium.launch({ executablePath });
const save = (name, data) => writeFileSync(join(out, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
try {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  if (process.argv.includes('--before')) await page.route('**/assets/art/bosses-*/*.js', route => {
    const file = 'public' + new URL(route.request().url()).pathname;
    return route.fulfill({ contentType: 'text/javascript', body: execFileSync('git', ['show', '5b317c1:' + file]) });
  });
  else if (process.argv.includes('--candidates')) await page.route('**/assets/art/bosses-*/*.js', route => {
    const file = join('output/boss-guild/candidates', route.request().url().split('/').pop());
    return existsSync(file) ? route.fulfill({ contentType: 'text/javascript', body: readFileSync(file) }) : route.continue();
  });
  page.on('pageerror', e => { throw e; });
  await page.route('**/preview.html', r => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }));
  await page.route('**/boss-scene.js', r => r.fulfill({
    contentType: 'text/javascript', body: readFileSync(new URL('../hero-round2-review/boss-scene.js', import.meta.url)),
  }));
  await page.goto('http://127.0.0.1:' + server.address().port + '/preview.html');
  await page.evaluate(async () => {
    const [{ buildSprites, SPR }, { Game }, { defaultProfile, metaBonuses }, { input }, { view }, { mulberry32 }, { makeBossScene }] =
      await Promise.all(['engine/sprites', 'game/game', 'shared/profile', 'engine/input', 'engine/view', 'engine/util']
        .map(n => import('/js/' + n + '.js')).concat(import('/boss-scene.js')));
    buildSprites();
    const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d'), ui = document.createElement('canvas');
    const maps = { pharaoh: 'desert', frostgiant: 'frozen', thornqueen: 'meadow', pitlord: 'hell', demonlord: 'hell' };
    const prepare = (id, scale = 2) => {
      Math.random = mulberry32(7127);
      canvas.width = ui.width = 360 * scale;
      canvas.height = ui.height = 192 * scale;
      Object.assign(view, { canvas, ctx, ui, uctx: ui.getContext('2d'), S: scale, W: 360, H: 192, pxW: canvas.width, pxH: canvas.height, zoom: 1 });
      ctx.imageSmoothingEnabled = false;
      const lord = ['eanasir', 'skeletonmage', 'skeletonarcher'].includes(id);
      const scene = makeBossScene({ Game, defaultProfile, metaBonuses, input }, lord ? 'lich' : id === 'legged' ? 'boneking' : id, { map: maps[id] || 'forest' });
      const { g, e } = scene;
      g.settings.boneKingLegs = id === 'legged';
      if (lord) scene.lord = id;
      return scene;
    };
    const draw = scene => {
      const { g, e } = scene, c = g.cam;
      const gap = Math.max(-118, Math.min(118, g.player.x - e.x));
      c.x = Math.round(e.x + gap / 2 - c.W / 2);
      c.y = Math.round(e.y - c.H * 0.68);
      scene.draw(ctx);
      return canvas;
    };
    const sheet = (w, h) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const gc = c.getContext('2d');
      gc.imageSmoothingEnabled = false;
      return gc;
    };
    Object.assign(window, { prepare, draw, sheet, SPR });
  });
  const ids = [...BOSS_IDS, 'legged', 'skeletonarcher', 'skeletonmage', 'eanasir'];
  for (const scale of [1, 2]) {
    const result = await page.evaluate(({ ids, scale }) => {
      const gc = sheet(3 * 190 * scale, 4 * 112 * scale), full = {};
      for (const [i, id] of ids.entries()) {
        const s = prepare(id, scale);
        s.setAction('idle');
        for (let k = 0; k < 15; k++) s.tick(1 / 60);
        if (s.lord) {
          s.g.enemies = [];
          s.e = s.g.spawner.spawnLord(s.e.x, s.e.y, s.lord);
          s.e.spawnT = 0;
        }
        const c = draw(s);
        if (scale === 2) full[id] = c.toDataURL();
        gc.drawImage(c, 85 * scale, 48 * scale, 190 * scale, 112 * scale,
          i % 3 * 190 * scale, Math.floor(i / 3) * 112 * scale, 190 * scale, 112 * scale);
      }
      return { gallery: gc.canvas.toDataURL(), full };
    }, { ids, scale });
    save('gallery-' + scale, result.gallery);
    for (const [id, data] of Object.entries(result.full)) save(id, data);
  }
  const native = await page.evaluate(ids => {
    const paint = sheet(3 * 420, 4 * 266);
    for (const [i, id] of ids.entries()) {
      const sprite = SPR[id === 'legged' ? 'boneking_legs' : id === 'boneking' ? 'boneking_floating' : id];
      const frame = sprite.frames[0], s = sprite.hires > 3 ? 2 : 4;
      const x = i % 3 * 420, y = Math.floor(i / 3) * 266;
      paint.fillStyle = i % 2 ? '#373352' : '#2c2d42';
      paint.fillRect(x, y, 420, 266);
      paint.drawImage(frame.c, x + Math.round(210 - frame.w * s / 2),
        y + 250 - (frame.h - sprite.below) * s, frame.w * s, frame.h * s);
    }
    return paint.canvas.toDataURL();
  }, ids);
  save('detail', native);
  if (process.argv.includes('--motion')) {
    const records = {};
    for (const [j, id] of [...BOSS_IDS, 'legged'].entries()) {
      const { samples, actions, count } = await page.evaluate(({ id, j }) => {
        const scene = prepare(id, 1), { e, sequence } = scene;
        const sw = 202, sh = 116;
        const panel = sheet(sw * 7, sh * sequence.length * 2);
        window.reel ??= Array.from({ length: 60 }, () => sheet(sw * 3, sh * 3));
        const actions = [];
        for (const face of [1, -1]) for (const [i, action] of sequence.entries()) {
          scene.setAction(action);
          scene.setFace(face);
          const poses = new Set(), states = new Set();
          const feature = action === (id === 'demonlord' ? 'meteor' : sequence[2]);
          let column = 0;
          for (let tick = 0; tick < 180; tick++) {
            scene.tick(1 / 60);
            poses.add(e.frameIndex());
            states.add(e.state);
            const sample = [0, 15, 30, 45, 59, 75, 110].includes(tick);
            const animated = feature && tick < 150 && tick % 5 === 0;
            if (!animated && !sample) continue;
            const c = draw(scene);
            if (sample) {
              const row = i + (face < 0 ? sequence.length : 0);
              panel.drawImage(c, 79, 45, sw, sh, column++ * sw, row * sh, sw, sh);
            }
            if (animated) {
              const frame = tick / 5 + (face < 0 ? 30 : 0);
              window.reel[frame].drawImage(c, 79, 45, sw, sh, j % 3 * sw, Math.floor(j / 3) * sh, sw, sh);
            }
          }
          actions.push({ action, face, states: [...states], poses: [...poses] });
        }
        return { samples: panel.canvas.toDataURL(), actions, count: e.spr.frames.length };
      }, { id, j });
      for (const f of [-1, 1]) {
        const seen = new Set(actions.filter(a => a.face === f).flatMap(a => a.poses));
        strictEqual(seen.size, count, id + ' pose coverage for facing ' + f);
      }
      records[id] = actions;
      save(id + '-motion', samples);
    }
    writeFileSync(join(out, 'motion.json'), JSON.stringify(records, null, 2));
    for (let i = 0; i < 60; i++) {
      save('frame-' + i, await page.evaluate(i => window.reel[i].canvas.toDataURL(), i));
    }
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '12',
      '-i', join(out, 'frame-%d.png'), '-frames:v', '60', '-filter_complex',
      'split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none', '-loop', '0', join(out, 'tour.gif')]);
  }
  console.log('Captured', ids, out);
} finally {
  await browser.close();
  server.close();
}
