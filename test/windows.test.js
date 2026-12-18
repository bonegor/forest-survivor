import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { SaveStore, MAX_VALUE_BYTES } from '../desktop/save-store.cjs';
import { assetHandler, assetURL, ORIGIN, GAME, LAB } from '../desktop/host.cjs';
import { windowsPaths } from '../tools/build-windows.mjs';
import { releaseFiles } from '../tools/build-itch.mjs';
import { recordingUrl, SCORE_VERSION } from '../public/js/engine/music-output.js';
import * as P from '../public/js/shared/profile.js';

function directory(t) {
  const dir = mkdtempSync(join(tmpdir(), 'survivor-desktop-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('Windows uses the release files, with no route to game tools or data outside the package', () => {
  const paths = windowsPaths(), demo = windowsPaths(true);
  assert.notEqual(paths.directory, demo.directory);
  assert.notEqual(paths.zip, demo.zip);
  const shipped = new Set(releaseFiles());
  const root = fileURLToPath(new URL('../public/', import.meta.url));
  for (const name of shipped) {
    const file = assetURL(root, shipped, new URL(name, GAME).href);
    assert.ok(file, name);
    assert.equal(fileURLToPath(file), join(root, name));
  }
  for (const url of [LAB, GAME]) assert.ok(assetURL(root, shipped, url));
  for (const url of ['https://example.invalid/', 'survivor://other/index.html', ORIGIN + '../preload.cjs',
    ORIGIN + 'js/bots/driver.js', ORIGIN + 'js/dev/panel.js', ORIGIN + 'index.html?dev']) {
    assert.equal(assetURL(root, shipped, url), null);
  }
});

test('the installed player finds both versions of each song, preview and fight part under its web cache key', () => {
  const files = new Set(releaseFiles());
  const root = fileURLToPath(new URL('../public/', import.meta.url));
  let count = 0;
  for (const name of files) {
    if (!/^audio\/music\/(portable\/)?fang-and-feather\/.+\.(ogg|mp3)$/.test(name)) continue;
    const url = ORIGIN + 'audio/music/' + recordingUrl(name.slice('audio/music/'.length));
    assert.equal(assetURL(root, files, url), assetURL(root, files, ORIGIN + name), name);
    assert.equal(assetURL(root, files, url + '&extra=1'), null);
    count++;
  }
  assert.equal(count, 2 * (15 + 15 + 11));
  assert.equal(assetURL(root, files, GAME + '?mix=' + SCORE_VERSION), null);
});

test('the installed player finds both codecs of the field recordings under their exact version tags', async () => {
  const { FIELD_BANKS } = await import('../public/js/engine/foley-map.js');
  const files = new Set(releaseFiles());
  const root = fileURLToPath(new URL('../public/', import.meta.url));
  for (const [bank, [, ogg, mp3]] of Object.entries(FIELD_BANKS)) {
    for (const [ext, hash] of Object.entries({ ogg, mp3 })) {
      const file = 'audio/sfx/field/' + bank + '.' + ext;
      assert.ok(files.has(file), file);
      const url = ORIGIN + file + '?v=' + hash;
      assert.equal(assetURL(root, files, url), assetURL(root, files, ORIGIN + file));
      assert.equal(assetURL(root, files, url + '&extra=1'), null);
    }
  }
  assert.equal(assetURL(root, files, GAME + '?v=abcdef012345'), null);
});

test('native loader forwards byte ranges and restricts navigation for both pages', async () => {
  const name = 'music.ogg', files = new Set([name, 'index.html', 'sound-lab/index.html']);
  const calls = [];
  const load = assetHandler(tmpdir(), files, async (url, opts) => {
    calls.push(opts.headers);
    return new Response('body', { status: opts.headers.Range ? 206 : 200 });
  });
  assert.equal((await load(new Request(ORIGIN + name, { headers: { Range: 'bytes=120-399' } }))).status, 206);
  assert.deepEqual(calls, [{ Range: 'bytes=120-399' }]);
  for (const url of [GAME, LAB]) {
    const response = await load(new Request(url));
    assert.match(response.headers.get('Content-Security-Policy'), /default-src 'self'.*frame-ancestors 'none'/);
    assert.equal(await response.text(), 'body');
  }
  assert.equal((await load(new Request(ORIGIN + 'no-file'))).status, 404);
  assert.equal((await load(new Request(GAME, { method: 'POST' }))).status, 404);
  assert.equal(calls.length, 3);
});

test('desktop saves keep the previous state and refuse unexpected data', t => {
  const dir = directory(t);
  const s = new SaveStore(dir);
  assert.throws(() => s.write('fs_dprofile', 'a'), /Unknown/);
  assert.throws(() => s.write('fs_lprofile', 'a'.repeat(MAX_VALUE_BYTES + 1)), /256 KiB/);
  s.write('fs_lprofile', 'one');
  s.write('fs_lprofile', 'two');
  assert.equal(new SaveStore(dir).read('fs_lprofile'), 'two');
  writeFileSync(s.file, 'invalid');
  const recovered = new SaveStore(dir);
  assert.equal(recovered.recovered, true);
  assert.equal(recovered.read('fs_lprofile'), 'one');
  assert.equal(readFileSync(join(dir, 'saves.corrupt.json'), 'utf8'), 'invalid');
  writeFileSync(s.file, 'broken');
  writeFileSync(s.backup, 'also broken');
  assert.throws(() => new SaveStore(dir), /preserved/);
  assert.equal(readFileSync(s.file, 'utf8'), 'broken');
  assert.equal(readFileSync(s.backup, 'utf8'), 'also broken');
});

test('desktop keeps two unsettled rewards separate and reads browser save exports', async t => {
  const dir = directory(t);
  const storage = new SaveStore(dir);
  const original = globalThis.forestDesktop;
  globalThis.forestDesktop = { storage };
  t.after(() => {
    if (original === undefined) delete globalThis.forestDesktop;
    else globalThis.forestDesktop = original;
  });
  const { store, loadSettings, saveSettings } = await import('../public/js/engine/storage.js');
  await store.init();
  const file = P.encodeState(P.packProfile({ ...P.defaultProfile(), gold: 982, runs: 5 }));
  assert.ok(await store.importSave(store.readSaveFile(file)));
  assert.equal(store.profile.gold, 982);
  assert.equal(store.readSaveFile(store.exportSave()).runs, 5);
  saveSettings({ ...loadSettings(), music: .4 });
  const report = n => ({ runId: n.toString().padStart(24, 'a'), runFrom: n, mode: 's15', hero: 'knight',
    diff: 'easy', time: 240, realTime: 240, level: 8, floor: 1, kills: 12, bosses: 0, victory: false });
  store.stow(report(5));
  store.stow(report(6));
  const next = new SaveStore(dir);
  globalThis.forestDesktop = { storage: next };
  assert.equal(loadSettings().music, .4);
  assert.deepEqual(store.reports(), [report(5), report(6)]);
  store.clearReport(report(5).runId);
  assert.equal(store.pendingRun.runId, report(6).runId);
  for (const key of ['fs_demo_profile', 'fs_demo_spoils', 'fs_demo_parked', 'fs_demo_settings', 'fs_demo_seen']) {
    assert.equal(next.read(key), null);
  }
});
