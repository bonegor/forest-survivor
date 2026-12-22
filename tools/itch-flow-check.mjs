// Run against an extracted store ZIP. Exercise a nested, cross-site, sandboxed
// iframe with no game server, in a fresh profile. No publisher login needed.
// Add --pads to exercise two standard virtual gamepads instead of mouse or touch.
import assert from 'node:assert/strict';
import { createReadStream, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { decodeState } from '../public/js/shared/profile.js';

const opt = (key, fallback) => process.argv.find(s => s.startsWith('--' + key + '='))?.slice(key.length + 3) || fallback;
const root = resolve(opt('dir', 'dist/itch'));
const demo = JSON.parse(readFileSync(join(root, 'release-manifest.json'))).edition === 'demo';
const engine = { chromium, webkit, firefox }[opt('engine', 'chromium')];
const [width, height] = { desktop: [960, 540], small: [640, 360], phone: [390, 740] }[opt('layout', 'desktop')];
const touch = width < height;
const density = Number(opt('dpr', '1'));
const blocked = process.argv.includes('--block-storage');
const out = opt('out', 'tools/out/itch-flow');
const prefix = '/html/314159/game/';
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.png': 'image/png', '.wav': 'audio/wav' };
const requests = [], errors = [];
mkdirSync(out, { recursive: true });

const host = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (path === '/' && req.headers.host.startsWith('localhost:')) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    return res.end(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">
      <link rel="icon" href="data:,"><body style="margin:0;background:#14121b">
      <button>Creator page</button><div><iframe style="border:0" width="${width}" height="${height}"
        sandbox="allow-scripts allow-same-origin allow-modals allow-pointer-lock allow-downloads allow-popups"
        src="http://127.0.0.1:${host.address().port}${prefix}index.html?heroes=v2"
        allow="autoplay; gamepad; fullscreen" allowfullscreen></iframe></div>`);
  }
  requests.push(path);
  const local = resolve(root, decodeURIComponent(path.slice(prefix.length)));
  const stat = path.startsWith(prefix) && local.startsWith(root + sep) && statSync(local, { throwIfNoEntry: false });
  if (!stat || !stat.isFile()) {
    errors.push('Missing or outside game root: ' + path);
    return res.writeHead(404).end();
  }
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? Number(range[1]) : 0, end = Math.min(Number(range?.[2] || stat.size - 1), stat.size - 1);
  if (start > end) return res.writeHead(416).end();
  if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
  res.writeHead(range ? 206 : 200, { 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff',
    'Content-Type': types[extname(local)] || 'application/octet-stream', 'Content-Length': end - start + 1 });
  const stream = createReadStream(local, { start, end });
  stream.on('error', e => res.destroy(e)).pipe(res);
  res.on('close', () => stream.destroy());
});

await new Promise(ready => host.listen(0, '127.0.0.1', ready));
let browser, shot;
try {
  browser = await engine.launch(engine === chromium ? {
    // Match the native and emulated density. Chrome otherwise divides
    // cross-site child frames by the emulated factor a second time.
    channel: opt('channel', 'chrome'), args: ['--force-device-scale-factor=' + density],
  } : {});
  const page = await browser.newPage({ viewport: { width: width + 20, height: height + 46 },
    isMobile: touch && engine !== firefox, hasTouch: touch, deviceScaleFactor: density, acceptDownloads: true });
  page.on('pageerror', e => errors.push(e.message));
  page.on('crash', () => errors.push('Renderer crashed'));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 400));
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol) && !['127.0.0.1', 'localhost'].includes(url.hostname)) errors.push(url.href);
  });
  if (blocked) await page.addInitScript(() => {
    if (window === top) return;
    const deny = () => { throw new DOMException('Storage denied', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', { configurable: true, get: deny });
    Object.defineProperty(document, 'cookie', { configurable: true, get: deny, set: deny });
  });
  const child = page.waitForEvent('framenavigated', f => f.url().includes(prefix));
  await page.goto('http://localhost:' + host.address().port + '/', { waitUntil: 'commit' });
  const frame = await child, embed = page.locator('iframe');
  const boot = () => frame.waitForFunction(() => window.__fs?.app?.screenName === 'title', null, { timeout: 60000 });
  await boot();
  console.log('Title reached in', await frame.evaluate(() => Math.round(performance.now())), 'ms,', requests.length, 'requests');
  const state = () => frame.evaluate(() => {
    const { app } = window.__fs;
    return { kept: app.store.kept, runs: app.store.profile.runs, screen: app.screenName, focus: app.ui.focusId, ids: app.ui.items.map(it => it.id) };
  });
  const origin = await embed.boundingBox();
  assert.deepEqual(await frame.evaluate(() => [innerWidth, innerHeight]), [width, height]);
  const tap = (x, y) => touch ? page.touchscreen.tap(origin.x + x, origin.y + y) : page.mouse.click(origin.x + x, origin.y + y);
  const hit = async id => {
    await frame.waitForFunction(id => {
      const { ui } = window.__fs.app;
      return ui.lockT <= 0 && ui.items.some(it => it.id === id && !it.disabled);
    }, id, { timeout: 10000 });
    const pos = await frame.evaluate(id => {
      const { app, view } = window.__fs, it = app.ui.items.find(it => it.id === id), b = view.canvas.getBoundingClientRect();
      return [b.left + (it.x + it.w / 2) * view.S * b.width / view.pxW,
        b.top + (it.y + it.h / 2) * view.S * b.height / view.pxH];
    }, id);
    await tap(...pos);
  };
  shot = async name => {
    await page.waitForTimeout(300);
    // Use the same fixed rectangle as input. Element screenshots can
    // scroll a mobile host and re-adopt a cross-origin document handle.
    assert.equal(frame.isDetached(), false);
    await page.screenshot({ path: join(out, name + '.png'), clip: origin, scale: 'css' });
    assert.deepEqual(errors, [], 'no engine or resource errors');
  };
  const audible = async piece => {
    await frame.waitForFunction(async piece => {
      const music = (await import('./js/engine/audio.js')).musicState();
      const track = music.tracks.get(piece);
      return music.piece === piece && track?.playing && !track.el.paused && !track.el.error &&
        track.el.currentTime > .18 && track.gain.gain.value > 0;
    }, piece, { timeout: 13000 });
  };
  // A virtual pair drives the same standard Gamepad API as physical hardware.
  // Leave the real iframe, focus events, menus and save code in charge.
  async function padRun() {
    await frame.evaluate(() => {
      const pair = ['Xbox Wireless', 'DualSense 054c'].map((id, index) => ({
        index, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }));
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pair });
    });
    const check = (fn, arg) => frame.waitForFunction(fn, arg, { timeout: 8000 });
    const press = async (button, port = 0, hold = false) => {
      await check(() => {
        const { app } = window.__fs;
        return (!app.screen.ready && app.screenName === 'title') || app.screen.game?.state === 'play' || app.ui.lockT <= 0;
      });
      await frame.evaluate(async ([index, button, hold]) => {
        const key = navigator.getGamepads()[index].buttons[button];
        const frame = () => new Promise(ready => requestAnimationFrame(ready));
        key.pressed = true;
        await frame();
        await frame();
        if (!hold) {
          key.pressed = false;
          await frame();
          await frame();
        }
      }, [port, button, hold]);
    };
    const game = state => check(state => window.__fs.app.screen.game?.state === state, state);
    await press(0);
    assert.equal(await frame.evaluate(() => window.__fs.app.screen.ready), false);
    await tap(width / 2, height / 2);
    await check(() => document.hasFocus() && window.__fs.app.ui.focusId === 'play');
    await press(0);
    await game('play');
    const start = await frame.evaluate(() => {
      navigator.getGamepads()[0].axes[0] = -1;
      return window.__fs.app.screen.game.player.x;
    });
    await check(x => window.__fs.app.screen.game.player.x < x - 8, start);
    await frame.evaluate(() => { navigator.getGamepads()[0].axes[0] = 0; });
    await page.locator('button').click();
    await game('paused');
    await press(0, 0, true);
    assert.equal(await frame.evaluate(() => window.__fs.app.screen.game.state), 'paused');
    await tap(4, 4);
    await check(() => document.hasFocus());
    await shot('refocus');
    assert.equal(await frame.evaluate(() => window.__fs.app.screen.game.state), 'paused');
    await frame.evaluate(() => { navigator.getGamepads()[0].buttons[0].pressed = false; });
    await check(() => !window.__fs.input.down('confirm'));
    await press(1);
    await game('play');
    await frame.evaluate(() => { navigator.getGamepads()[0].connected = false; });
    await game('paused');
    await press(1, 1);
    await game('play');
    assert.ok(await frame.evaluate(() => window.__fs.input.pad.ps));
    await press(9, 1);
    await game('paused');
    for (let i = 0; i < 5 && (await state()).focus !== 'quit'; i++) await press(13, 1);
    assert.equal((await state()).focus, 'quit');
    await press(0, 1);
    await check(() => window.__fs.app.screen.overlay?.confirm);
    await press(1, 1);
    await check(() => window.__fs.app.screen.overlay?.confirm === false);
    assert.equal((await state()).runs, 0);
    await press(0, 1);
    await check(() => window.__fs.app.screen.overlay?.confirm);
    await press(0, 1);
    await check(() => window.__fs.app.store.profile.runs === 1 && window.__fs.app.screen.overlay?.landed);
    await shot('pad-bank');
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'Controller focus, movement, disconnect, handoff, quit cancellation and single payout passed');
  }

  async function pointerRun() {
    assert.equal((await state()).runs, 0);
    if (blocked) assert.equal((await state()).kept, false);
    await shot('splash');
    await tap(width / 2, height / 2);
    await audible('music-through-the-gate');
    await shot('title');
    if (demo) {
      await hit('demo');
      await frame.waitForFunction(() => window.__fs.app.screen.dialog?.title === 'Free demo');
      await shot('demo');
      const info = await frame.evaluate(() => window.__fs.app.screen.dialog.lines.join(' '));
      assert.match(info, /Frostfell and Dungeon Run/);
      assert.match(info, /Save File/);
      // A small embed may need to scroll to the transfer instructions.
      for (let i = 0; i < 10; ++i) {
        const y = await frame.evaluate(() => {
          const { ui, screen } = window.__fs.app;
          return ui.items.some(it => it.id === 'detail_down' && !it.disabled) ? screen.dialog.scroll : null;
        });
        if (y === null) break;
        await hit('detail_down');
        await frame.waitForFunction(y => window.__fs.app.screen.dialog.scroll > y, y, { timeout: 3000 });
      }
      await shot('demo-end');
      assert.ok(await frame.evaluate(() => !window.__fs.app.ui.items.some(it => it.id === 'detail_down' && !it.disabled)));
      await hit('detail_close');
    }
    await hit('title_music');
    await shot('music');
    assert.equal((await state()).ids.includes('music_score'), !demo);
    const done = () => frame.evaluate(() => {
      const { x, y } = window.__fs.app.ui.items.find(it => it.id === 'music_done');
      return [x, y];
    });
    const target = await done();
    await hit('soundtrack_fox-and-firkin');
    await frame.waitForFunction(() => window.__fs.app.settings.musicTracks.menu === 'fox-and-firkin');
    await frame.waitForFunction(() => window.__fs.app.ui.items.some(it => it.id === 'music_score'));
    assert.deepEqual(await done(), target, 'choosing a song leaves Done in place');
    await hit('music_done');
    await audible('music-fox-and-firkin');
    await hit('play');
    await frame.waitForFunction(() => window.__fs.app.screen.game?.time > .2);
    await audible('combat-saltwind');
    await shot('first');
    await page.locator('button').click();
    await frame.waitForFunction(() => window.__fs.app.screen.game?.state === 'paused', null, { timeout: 4000 });
    await shot('pause');
    await hit('quit');
    await frame.waitForFunction(() => window.__fs.app.screen.overlay?.confirm);
    await shot('confirm');
    await hit('quit');
    await frame.waitForFunction(() => window.__fs.app.store.profile.runs === 1);
    await frame.waitForFunction(() => window.__fs.app.screen.overlay?.landed);
    await shot('bank');
    const { kept } = await state();
    const download = async (id, runs) => {
      const transfer = page.waitForEvent('download', { timeout: 10000 });
      await hit(id);
      const file = await transfer;
      assert.equal(await file.failure(), null);
      const save = decodeState(readFileSync(await file.path(), 'utf8'));
      assert.equal(save.edition, demo ? 'demo' : 'full');
      assert.equal(file.suggestedFilename().includes('demo-save-'), demo);
      assert.equal(save.runs, runs, 'file includes the expected number of completed runs');
      return file;
    };
    assert.equal((await state()).ids.includes('save_result'), !kept);
    const backup = !kept && await download('save_result', 1);
    if (blocked) assert.equal(kept, false);
    if (engine === chromium && !blocked) assert.equal(kept, true);
    await Promise.all([frame.waitForNavigation(), frame.evaluate(() => location.reload())]);
    await boot();
    assert.equal((await state()).runs, kept ? 1 : 0, 'completed run persisted where supported');
    await tap(width / 2, height / 2);
    await shot('back');
    await hit('options');
    await hit('o_savefile');
    await shot('save');
    if (backup) {
      // A refused automatic save must be recoverable from the results download.
      const file = join(out, backup.suggestedFilename());
      await backup.saveAs(file);
      if (engine === firefox) {
        // Headless Firefox sends "cancel" before Playwright's "change",
        // even on a bare file input. Supply the real file directly to the
        // picker the game creates and let its normal change handler run.
        await frame.evaluate(() => {
          function picker(event) {
            if (event.target.type !== 'file') return;
            event.preventDefault();
            document.removeEventListener('click', picker, true);
          }
          document.addEventListener('click', picker, true);
        });
        await hit('detail_import');
        await frame.locator('input[type=file]').setInputFiles(file);
      } else {
        const picker = page.waitForEvent('filechooser', { timeout: 10000 }).then(chooser => chooser.setFiles(file));
        await hit('detail_import');
        await picker;
      }
      await hit('detail_load');
      await frame.waitForFunction(() => window.__fs.app.store.profile.runs === 1);
      await shot('loaded');
      await hit('detail_close');
      await hit('o_savefile');
    }
    const outgoing = await download('detail_export', 1);
    // Keep a real browser export for the Windows handoff test.
    await outgoing.saveAs(join(out, 'profile.txt'));
    assert.deepEqual(errors, []);
    console.log(demo ? 'Demo' : 'Full', engine.name(), width, height, kept ? 'persistent' : 'session only',
      '• music, combat, focus loss, quit, reload, file export passed');
  }

  try {
    if (process.argv.includes('--pads')) await padRun();
    else await pointerRun();
  } catch (e) {
    console.error(await state().catch(() => null), errors.slice(0, 5));
    throw e;
  }
} catch (e) {
  if (shot) await shot('failed').catch(() => {});
  throw e;
} finally {
  await browser?.close();
  host.closeAllConnections();
  host.close();
}
