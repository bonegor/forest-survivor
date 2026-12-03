import test from 'node:test';
import assert from 'node:assert/strict';
import { store, saveBox, withProfileLock, onThisMachine } from '../public/js/engine/storage.js';
import { defaultProfile, packProfile, encodeState } from '../public/js/shared/profile.js';

test('the published static game has no developer mode; on this machine it has', async () => {
  for (const host of ['localhost', 'game.localhost', '127.0.0.1', '127.1.2.3', '[::1]']) assert.ok(onThisMachine(host), host);
  for (const host of ['bonegor.github.io', 'play.example.com', '192.168.1.20', 'localhost.example.com', '127.0.0.1.example.com', 'evil-localhost', '']) {
    assert.ok(!onThisMachine(host), host);
  }
  // Static hosting (no game server): the save is a client cookie, and the panel opens only here.
  store.mode = 'local';
  try {
    globalThis.location = { hostname: 'bonegor.github.io' };
    assert.deepEqual(await store.devStatus(), { enabled: false, open: false, authed: false, local: true });
    globalThis.location = { hostname: 'localhost' };
    assert.deepEqual(await store.devStatus(), { enabled: true, open: true, authed: true, local: true });
  } finally {
    delete globalThis.location;
  }
});

test('away from the debug address the Armory is only bought, never set', () => {
  const before = JSON.stringify(store.profile);
  assert.equal(store.setUpgrades({ might: 8 }), false);
  assert.equal(JSON.stringify(store.profile), before);
});

test('a full browser store can recover to a cookie and return to normal storage', (t) => {
  const values = new Map([['fs_lprofile', 'old']]), cookies = new Map();
  let quota = true, allowCookie = false;
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem(key, value) { if (quota) throw Error('quota'); values.set(key, value); },
    removeItem: key => values.delete(key),
  } });
  globalThis.document = {
    get cookie() { return [...cookies].map(([k, v]) => k + '=' + v).join('; '); },
    set cookie(line) {
      if (!allowCookie) return;
      const [pair, ...attrs] = line.split(';'), [key, value] = pair.split('=');
      if (attrs.includes(' Max-Age=0')) cookies.delete(key);
      else cookies.set(key, value);
    },
  };
  t.after(() => {
    delete globalThis.document;
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  const newSave = 'x'.repeat(5000);
  saveBox.write('fs_lprofile', newSave);
  assert.equal(saveBox.read('fs_lprofile'), 'old', 'a refused fallback keeps the old save');
  allowCookie = true;
  saveBox.write('fs_lprofile', newSave);
  assert.equal(saveBox.read('fs_lprofile'), newSave, 'a successful multipart fallback survives reload');
  assert.equal(values.has('fs_lprofile'), false);
  values.set('fs_lprofile', 'old'); // another renderer has not received the removal event yet
  assert.equal(saveBox.read('fs_lprofile'), newSave);
  quota = false;
  assert.equal(saveBox.read('fs_lprofile'), newSave);
  assert.equal(values.get('fs_lprofile'), newSave);
  assert.equal(cookies.size, 0);
});

test('incomplete server responses preserve the adventure and report failed mutations', async (t) => {
  const { mode, profile, runOutbox } = store;
  const previous = { mode, profile, runOutbox };
  t.after(() => Object.assign(store, previous));
  store.mode = 'server';
  store.profile = { ...defaultProfile(), gold: 740 };
  const waiting = store.runOutbox = { runId: '0123456789abcdef01234567', runFrom: 0 };
  let status = 200;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ profile: {} }, { status }));
  for (status of [200, 400]) {
    assert.equal(await store.buy('might'), false);
    assert.equal(await store.setHome('bow', true), false);
    assert.equal((await store.transfer({})).ok, false);
    assert.equal((await store.manageInventory({})).ok, false);
    assert.equal((await store.villageTrade({})).ok, false);
    await assert.rejects(() => store.refund());
    await assert.rejects(() => store.reset());
    assert.equal(store.profile.gold, 740);
    assert.deepEqual(store.runOutbox, waiting);
  }
});

test('an unsuccessful import or reset preserves the profile, recovery report and NEW marks', async (t) => {
  const previous = { mode: store.mode, profile: store.profile, runOutbox: store.runOutbox, unreadable: store.unreadable };
  const profile = { ...defaultProfile(), gold: 865 };
  const report = { runId: '000000000000000000000007', runFrom: 0 };
  const disk = new Map([
    ['fs_lprofile', encodeState(packProfile(profile))],
    ['fs_spoils', encodeState(report)],
    ['fs_seen', JSON.stringify({ codex: ['w:axe'], offered: [] })],
  ]);
  let refuse;
  globalThis.forestDesktop = { storage: {
    read: key => disk.get(key) ?? null,
    write(key, value) {
      if (key === refuse) return false;
      if (value === null) disk.delete(key);
      else disk.set(key, value);
      return true;
    },
  } };
  t.after(() => { delete globalThis.forestDesktop; Object.assign(store, previous); });
  const before = new Map(disk);
  Object.assign(store, { mode: 'local', profile, runOutbox: report, unreadable: { profile: true } });
  for (refuse of ['fs_lprofile', 'fs_spoils']) {
    assert.equal(await store.importSave(defaultProfile()), false);
    await assert.rejects(() => store.startFresh());
    assert.deepEqual(disk, before);
    assert.equal(store.profile.gold, 865);
    assert.deepEqual(store.pendingRun, report);
    assert.deepEqual(store.unreadable, { profile: true });
  }
});

test('a concurrent run cannot overwrite the recovery ledger of an uncollected reward', async (t) => {
  const previous = { mode: store.mode, profile: store.profile, runOutbox: store.runOutbox };
  t.after(() => Object.assign(store, previous));
  const waiting = { runId: '000000000000000000000008', runFrom: 0 };
  const profile = { ...defaultProfile(), runs: 1, lastRun: { id: waiting.runId, from: 0, pending: true } };
  Object.assign(store, { mode: 'server', runOutbox: waiting, profile });
  t.mock.method(globalThis, 'fetch', () => assert.fail('keep the unresolved receipt ahead of a new request'));
  const result = await store.submitRun({ runId: '000000000000000000000009', runFrom: 0 });
  assert.equal(result.unsaved, true);
  assert.equal(store.runOutbox, waiting);
});

test('a browser denying Web Locks still serializes saves and never retries a failed write twice', async (t) => {
  const nav = globalThis.navigator, old = Object.getOwnPropertyDescriptor(nav, 'locks');
  t.after(() => { if (old) Object.defineProperty(nav, 'locks', old); else delete nav.locks; });
  const locks = { async request() { throw new DOMException('Denied', 'SecurityError'); } };
  Object.defineProperty(nav, 'locks', { configurable: true, value: locks });
  const order = [];
  await Promise.all([1, 2].map(n => withProfileLock(async () => {
    order.push(n);
    await new Promise(resolve => setImmediate(resolve));
    order.push(-n);
  })));
  assert.deepEqual(order, [1, -1, 2, -2]);
  locks.request = (_name, run) => run();
  let writes = 0;
  await assert.rejects(() => withProfileLock(() => { writes++; throw Error('write failed'); }));
  assert.equal(writes, 1);
});
