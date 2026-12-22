// Real packaged executable, two launches, disposable Windows profile.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, mkdirSync, mkdtempSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { _electron } from 'playwright-core';
import { windowsPaths } from '../tools/build-windows.mjs';
import { SCORE_VERSION } from '../public/js/engine/music-output.js';
import { GAME, LAB } from './host.cjs';
import { SaveStore } from './save-store.cjs';

const demo = process.argv.includes('--demo');
const archive = process.argv.includes('--archive');
const demoSave = process.argv.find(arg => arg.startsWith('--demo-save='))?.slice('--demo-save='.length);
if (demo && demoSave) throw Error('Use --demo-save with the full edition to exercise the handoff.');
const { title, directory, zip } = windowsPaths(demo);
const test = mkdtempSync(join(tmpdir(), 'Forest Survivor – QA '));
const unpack = join(test, 'Extracted');
const root = archive ? unpack : directory;
const exe = join(root, title + '.exe');
const profile = join(test, title);
const progress = join(profile, 'Progress');
const settings = demo ? 'fs_demo_settings' : 'fs_settings';
const user = demo ? 'fs_demo_profile' : 'fs_lprofile';
const errors = [];

async function extract() {
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(zip)) digest.update(chunk);
  assert.equal(readFileSync(zip + '.sha256', 'utf8').trim(), digest.digest('hex') + '  ' + basename(zip));
  mkdirSync(unpack);
  const names = execFileSync('tar.exe', ['-tf', zip], { windowsHide: true, encoding: 'utf8' }).trim().split(/\r?\n/);
  assert.ok(names.includes('.itch.toml') && names.includes(title + '.exe') && names.includes('resources/app.asar'));
  assert.ok(names.every(name => name && !name.startsWith('/') && !name.includes('..') && !/[\\:]/.test(name)));
  assert.equal(new Set(names.map(n => n.toLowerCase())).size, names.length);
  execFileSync('tar.exe', ['-xf', zip, '-C', unpack], { windowsHide: true });
  console.log('Verified checksum and extracted', basename(zip));
}

async function open(run) {
  const instance = await _electron.launch({
    executablePath: exe, timeout: 50000, args: ['--user-data-dir=' + profile, '--no-startup-window', '--mute-audio'],
    env: { ...process.env, APPDATA: test, LOCALAPPDATA: test },
  });
  try {
    await instance.evaluate(({ dialog, app, BrowserWindow }) => {
      for (const w of BrowserWindow.getAllWindows()) w.webContents.setBackgroundThrottling(false);
      app.on('browser-window-created', (_e, w) => w.webContents.setBackgroundThrottling(false));
      // Intercept the close guard so cancel and quit can both be tested.
      globalThis.questions = [];
      dialog.showMessageBoxSync = (_owner, question) => {
        globalThis.questions.push(question.message);
        return globalThis.choice || 0;
      };
    });
    const main = await instance.evaluate(({ app }) => ({
      data: app.getPath('userData'), name: app.getName(), packaged: app.isPackaged,
    }));
    console.log('Launch', main.name);
    assert.deepEqual(main, { data: profile, name: title, packaged: true });
    const page = await instance.firstWindow({ timeout: 45000 });
    page.on('pageerror', e => { console.error(e); errors.push(String(e)); });
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('requestfailed', r => { if (r.failure()?.errorText !== 'net::ERR_ABORTED') errors.push(r.url()); });
    await page.waitForURL(GAME);
    await page.locator('#loading').waitFor({ state: 'detached', timeout: 60000 });
    await page.locator('canvas#game').waitFor();
    assert.deepEqual(await page.evaluate(async () => {
      const flags = await import('./js/engine/build.js');
      return { demo: flags.DEMO, release: flags.RELEASE, trusted: !!window.forestDesktop?.storage,
        restricted: !(window.require || window.process || window.__fs) };
    }), { demo, release: true, trusted: true, restricted: true });
    await page.evaluate(async () => { window.sound = await import('./js/engine/audio.js'); });
    await page.keyboard.press('Enter');
    const active = name => page.waitForFunction(key => {
      const track = window.sound.musicState().tracks.get(key);
      return track?.playing && !track.el.paused && track.el.currentTime > .5 && !track.el.error && track.gain.gain.value > 0;
    }, name, { timeout: 24000 });
    await active('music-through-the-gate');
    assert.ok(await page.evaluate(async () => {
      const { fieldReady } = await import('./js/engine/foley.js');
      const { tracks, piece } = window.sound.musicState();
      await window.sound.prepareWeaponAudio('current');
      return fieldReady(tracks.get(piece).gain.context);
    }), 'all four versioned sound banks decoded through the desktop host');
    console.log('Recorded weapon, impact and scene audio ready');
    await run(instance, page, active);
    assert.deepEqual(errors, []);
  } finally {
    await instance.evaluate(() => { globalThis.choice = 1; }).catch(() => {});
    await instance.close().catch(() => {});
  }
}

// The shipped app has no developer API. Observe its immediate-mode layout
// in the disposable test page and use real input at the registered centres.
async function controls(page) {
  await page.evaluate(async () => {
    const { UI } = await import('./js/ui/ui.js');
    const begin = UI.prototype.begin;
    UI.prototype.begin = function (...args) { window.layout = this; return begin.apply(this, args); };
  });
  return async id => {
    await page.waitForFunction(id => window.layout?.lockT === 0 &&
      window.layout.items.some(i => i.id === id && !i.disabled), id, { timeout: 24000 });
    const [x, y] = await page.evaluate(async id => {
      const { view } = await import('./js/engine/view.js');
      const it = window.layout.items.find(i => i.id === id);
      return [(it.x + it.w / 2) * view.S / view.dpr, (it.y + it.h / 2) * view.S / view.dpr];
    }, id);
    await page.mouse.click(x, y);
    await page.evaluate(() => new Promise(requestAnimationFrame));
  };
}

try {
  if (archive) await extract();
  assert.ok(existsSync(exe), 'Build with npm run windows first.');
  assert.equal(readFileSync(join(root, '.itch.toml'), 'utf8').trim(),
    '[[actions]]\nname = "play"\npath = "' + basename(exe) + '"', 'itch app launches this edition');
  new SaveStore(progress).write(settings, encodeURIComponent(JSON.stringify({
    musicDefaults: 'watchfire', musicTracks: { menu: 'hearthward', battle: 'map-themes', boss: 'crown-of-cinders', crypt: 'floor-themes' },
    music: .37, sfx: .35,
  })));
  await open(async (instance, page, active) => {
    const click = await controls(page);
    await page.evaluate(async () => { window.store = (await import('./js/engine/storage.js')).store; });
    const range = await page.evaluate(async () => {
      const response = await fetch('audio/music/fang-and-feather/through-the-gate.ogg', { headers: { Range: 'bytes=400-527' } });
      return [response.status, response.headers.get('content-type'), (await response.arrayBuffer()).byteLength];
    });
    assert.deepEqual(range, [206, 'audio/ogg', 128]);
    console.log('Title and song seeking OK');
    await click('options');
    const labPromise = instance.waitForEvent('window', { timeout: 12000 });
    await click('o_weapon_sounds');
    const lab = await labPromise;
    await lab.waitForURL(LAB);
    await lab.waitForFunction(() => document.getElementById('recording').length > 4);
    assert.ok(await lab.evaluate(() => !window.forestDesktop && !window.require));
    await lab.selectOption('#category', 'styles');
    await lab.selectOption('#recording', 'heavy');
    await lab.click('#apply');
    await page.evaluate(async () => { window.weapon = await import('./js/engine/weapon-sounds.js'); });
    await page.waitForFunction(() => window.weapon.weaponSoundChoice('axe') === 'heavy');
    await Promise.all([lab.waitForEvent('close', { timeout: 5000 }), lab.locator('#game').click()]);
    assert.ok(lab.isClosed());
    console.log('Sound library and return OK');
    await click('back');
    await click('play');
    await active('combat-saltwind');
    // Resolve the extra recording through the installed app protocol.
    // The title can play even if a portable build lost its fight parts.
    await page.waitForFunction(() => window.sound.musicState().battle?.status === 'ready', null, { timeout: 12000 });
    const copied = await page.evaluate(() => {
      const current = window.sound.musicState().tracks.get('combat-saltwind');
      return { file: current.parts, version: new URL(current.el.src).searchParams.get('mix') };
    });
    assert.equal(copied.file, 'fang-and-feather/parts/saltwind.ogg');
    assert.equal(copied.version, SCORE_VERSION);
    console.log('Live Sunscorch music and fight parts OK');
    await instance.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
    await page.waitForTimeout(1800);
    assert.ok(!page.isClosed());
    assert.match(await instance.evaluate(() => globalThis.questions[0]), /without its rewards/);
    console.log('Window-close cancellation OK');
    if (!await page.evaluate(() => window.layout?.items.some(i => i.id === 'quit'))) await page.keyboard.press('Escape');
    await click('quit');
    await click('quit');
    await page.waitForFunction(() => window.store.profile.runs === 1 && window.store.kept, null, { timeout: 24000 });
    await active('music-through-the-gate');
    console.log('Finished one run and banked its rewards');
  });
  const held = JSON.parse(decodeURIComponent(new SaveStore(progress).read(settings)));
  assert.equal(held.musicDefaults, 'fang-and-feather');
  assert.equal(held.music, .37);
  assert.equal(held.firstRunStarted, true);
  assert.ok(new SaveStore(progress).read(user));
  await open(async (instance, page) => {
    const click = await controls(page);
    const before = await page.evaluate(async () => {
      window.store = (await import('./js/engine/storage.js')).store;
      return window.store.profile.runs;
    });
    assert.equal(before, 1);
    console.log('Relaunch kept the run');
    await click('options');
    await click('o_savefile');
    const copy = join(test, 'export.txt');
    await instance.evaluate(({ session }, filename) => {
      session.defaultSession.once('will-download', (event, item) => {
        if (event.defaultPrevented) return;
        item.setSavePath(filename);
        item.once('done', (_e, state) => { globalThis.saved = state; });
      });
    }, copy);
    await click('detail_export');
    for (let i = 0; i < 50 && !await instance.evaluate(() => globalThis.saved); i++) await page.waitForTimeout(100);
    assert.equal(await instance.evaluate(() => globalThis.saved), 'completed');
    const exported = readFileSync(copy, 'utf8');
    assert.equal(exported, await page.evaluate(() => window.store.exportSave()));
    await click('detail_close');
    await click('o_savefile');
    // Simulate an updated save from another machine, in the browser edition's format.
    const updated = await page.evaluate(async () => {
      const P = await import('./js/shared/profile.js');
      return P.encodeState(P.packProfile({ ...window.store.profile, gold: 777 }));
    });
    writeFileSync(copy, updated);
    const chooser = page.waitForEvent('filechooser', { timeout: 10000 });
    await click('detail_import');
    await (await chooser).setFiles(copy);
    await click('detail_load');
    await page.waitForFunction(() => window.store.profile.gold === 777 && window.store.kept, null, { timeout: 12000 });
    const saved = new SaveStore(progress);
    assert.equal(saved.read(user), updated);
    assert.equal(saved.read(demo ? 'fs_lprofile' : 'fs_demo_profile'), null);
    console.log('Portable save exported, imported and written to disk');
    if (demoSave) {
      // The untouched browser export from tools/itch-flow-check.mjs. Use
      // the actual file picker and verify both disk snapshots after import.
      const source = resolve(demoSave), text = readFileSync(source, 'utf8');
      const incoming = await page.evaluate(async file => {
        if (window.store.saveFileEdition(file) !== 'demo') throw Error('Expected a demo save');
        const P = await import('./js/shared/profile.js');
        return P.encodeState(P.packProfile(window.store.readSaveFile(file)));
      }, text);
      await click('detail_close');
      await click('o_savefile');
      const select = page.waitForEvent('filechooser', { timeout: 10000 });
      await click('detail_import');
      await (await select).setFiles(source);
      await click('detail_load');
      await page.waitForFunction(() => window.store.profile.heroes.includes('archer') && window.store.kept);
      assert.deepEqual(await page.evaluate(() => window.store.profile.heroes), ['knight', 'archer', 'mage']);
      const restored = new SaveStore(progress);
      assert.equal(restored.read(user), incoming);
      assert.equal(JSON.parse(readFileSync(restored.backup, 'utf8')).values[user], updated);
      assert.equal(readFileSync(source, 'utf8'), text);
      console.log('Browser demo save imported with all three heroes and original file intact');
    }
  });
} finally {
  // Windows may keep the freshly launched Electron executable mapped
  // briefly after the final window closes. Allow the renderer to exit
  // between retries. Report a persistent lock instead of ignoring it.
  await rm(test, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
}
