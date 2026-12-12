import test from 'node:test';
import assert from 'node:assert/strict';
import { store, saveBox, withProfileLock, onThisMachine, loadSettings } from '../public/js/engine/storage.js';
import { applyRun, defaultProfile, packProfile, encodeState, upgradeCost } from '../public/js/shared/profile.js';
import { buyPrice, stallWare, TRADE_REPORT_VERSION } from '../public/js/shared/trade.js';

test('the published static game has no developer mode; on this machine it has', async () => {
  for (const host of ['localhost', 'game.localhost', '127.0.0.1', '127.1.2.3', '[::1]']) assert.ok(onThisMachine(host), host);
  for (const host of ['bonegor.github.io', 'play.example.com', '192.168.1.20', 'localhost.example.com', '127.0.0.1.example.com', 'evil-localhost', '']) {
    assert.ok(!onThisMachine(host), host);
  }
  // Static hosting (no game server): the save is kept in the browser (localStorage, a cookie only where that is refused), and the panel opens only here.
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
    assert.equal((await store.manageInventory({})).ok, false);
    assert.equal((await store.villageTrade({})).ok, false);
    await assert.rejects(() => store.refund());
    await assert.rejects(() => store.reset());
    assert.equal(store.profile.gold, 740);
    assert.deepEqual(store.runOutbox, waiting);
  }
});

test('a roadside purchase waits for a compatible server, then banks the same receipt and item once', async (t) => {
  const { mode, profile, runOutbox, lastReward } = store;
  t.after(() => Object.assign(store, { mode, profile, runOutbox, lastReward }));
  const disk = new Map();
  t.mock.method(saveBox, 'write', (key, value) => disk.set(key, value));
  t.mock.method(saveBox, 'read', key => disk.get(key) ?? null);
  let saved = { ...defaultProfile(), gold: 1000 };
  Object.assign(store, { mode: 'server', profile: saved, runOutbox: null });
  const item = stallWare(0, 1, 0, 'knight'), price = buyPrice(item);
  const run = {
    runId: '0123456789abcdef01234567', runFrom: 0, hero: 'knight', mode: 's15', diff: 'easy',
    time: 215, realTime: 215, kills: 12, level: 2, gold: 0, picked: 0,
    sealedGear: true, found: 0, spoils: '', gearStart: {}, gearRev: 0, gear: { [item.slot]: item },
    trade: { v: TRADE_REPORT_VERSION, stash0: '', stash: '', deals: [[1, 0]], drawn: price },
  };
  let supportsTrade = false, restarted = false, bankRequests = 0;
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    if (path === '/api/state') {
      return Response.json({ profile: saved, server: true, ...(supportsTrade && { tradeReportVersion: TRADE_REPORT_VERSION }) });
    }
    assert.equal(path, '/api/run/trades');
    assert.ok(supportsTrade, 'never hand an old server a report it would bank without the gear');
    if (restarted) return Response.json({ error: 'Unknown endpoint' }, { status: 404 });
    bankRequests++;
    const r = applyRun(saved, JSON.parse(options.body));
    assert.ok(r.ok);
    saved = r.profile;
    return Response.json({ profile: saved, reward: r.reward });
  });
  const waiting = await store.submitRun(run);
  assert.ok(waiting.unsaved && waiting.down && waiting.tradeUpdate);
  assert.equal(bankRequests, 0);
  assert.equal(saved.runs, 0);
  store.runOutbox = null; // read back the durable copy, as on return to the game
  assert.deepEqual(store.pendingRun, run);
  supportsTrade = true;
  restarted = true;
  assert.ok((await store.resumeRun()).tradeUpdate, 'an older server handled the write after the capability check');
  assert.equal(bankRequests, 0);
  assert.deepEqual(store.pendingRun, run);
  restarted = false;
  const reward = await store.resumeRun();
  assert.deepEqual(reward.t, [price, 0, 1]);
  assert.equal(bankRequests, 1);
  assert.equal(saved.runs, 1);
  assert.equal(saved.gold, 1000 + reward.total - price);
  assert.deepEqual(saved.gear.knight[item.slot], item);
  assert.equal(store.waitingReport(), null);
  assert.equal(await store.resumeRun(), null);
  assert.equal(bankRequests, 1);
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

// The store's state, put back after a test that changes it.
function keepStore(t) {
  const keys = ['mode', 'profile', 'kept', 'unreadable', 'newerSave', 'offline', 'runOutbox', 'lastReward'];
  const was = Object.fromEntries(keys.map((k) => [k, store[k]]));
  t.after(() => Object.assign(store, was));
}

// A stand-in localStorage over a Map; with refuse set every write throws, as a full or blocked one's does.
function browserStorage(t, entries = []) {
  const state = { values: new Map(entries), refuse: false };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => state.values.get(key) ?? null,
    setItem(key, value) {
      if (state.refuse) throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      state.values.set(key, String(value));
    },
    removeItem: (key) => state.values.delete(key),
  } });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  });
  return state;
}

// A stand-in document whose cookies are kept in jar while accept holds; every line set is in lines.
function cookieJar(t) {
  const state = { jar: new Map(), lines: [], accept: true };
  globalThis.document = {
    get cookie() { return [...state.jar].map(([k, v]) => `${k}=${v}`).join('; '); },
    set cookie(line) {
      state.lines.push(line);
      if (!state.accept) return;
      const pair = line.split(';')[0], i = pair.indexOf('=');
      if (line.split('; ').includes('Max-Age=0')) state.jar.delete(pair.slice(0, i));
      else state.jar.set(pair.slice(0, i), pair.slice(i + 1));
    },
  };
  t.after(() => { delete globalThis.document; });
  return state;
}

test('a browser that keeps no save is known when the game loads, and an Armory rank is bought in hand', async (t) => {
  keepStore(t);
  store.newerSave = false;
  t.mock.method(globalThis, 'fetch', async () => new Response('Not found', { status: 404 })); // static hosting
  const saved = encodeState(packProfile({ ...defaultProfile(), gold: 1000 }));
  const storage = browserStorage(t, [['fs_lprofile', saved]]);
  // Room in localStorage: kept, the throwaway key gone again.
  await store.init();
  assert.equal(store.mode, 'local');
  assert.equal(store.kept, true);
  assert.deepEqual([...storage.values.keys()], ['fs_lprofile']);
  // Full, with no cookie to fall back on: not kept from the start, so the title says so
  // (ui/screens.js saveWarning), and a rank bought is kept in hand for the session.
  storage.refuse = true;
  await store.init();
  assert.equal(store.profile.gold, 1000);
  assert.equal(store.kept, false);
  assert.equal(await store.buy('might'), true);
  assert.equal(store.profile.up.might, 1);
  assert.equal(store.profile.gold, 1000 - upgradeCost('might', 0));
  assert.equal(storage.values.get('fs_lprofile'), saved, "the browser's save as it was");
  // A cookie to fall back on: kept, the throwaway cookie gone again.
  const cookies = cookieJar(t);
  await store.init();
  assert.equal(store.kept, true);
  assert.equal(cookies.jar.size, 0);
  // Checked again after an erase.
  cookies.accept = false;
  await store.reset();
  assert.equal(store.kept, false);
});

test("in another site's frame on https the fallback cookie is a partitioned third party's; elsewhere SameSite=Lax", (t) => {
  const cookies = cookieJar(t);
  globalThis.location = { protocol: 'https:', hostname: 'html-classic.itch.zone', origin: 'https://html-classic.itch.zone', search: '' };
  globalThis.self = globalThis;
  t.after(() => { delete globalThis.location; delete globalThis.self; delete globalThis.top; });
  // The SameSite, Secure and Partitioned attributes of a save written, then cleared, in a page whose top is top.
  const attributes = (top) => {
    globalThis.top = top;
    cookies.lines.length = 0;
    saveBox.write('fs_lprofile', 'abc');
    saveBox.write('fs_lprofile', null);
    assert.equal(cookies.jar.size, 0, 'written, then cleared');
    return cookies.lines.map((line) => line.split('; ').filter((a) => /^(SameSite=|Secure$|Partitioned$)/.test(a)).join('; '));
  };
  const itch = { get location() { throw new DOMException('Blocked a frame from accessing a cross-origin frame.', 'SecurityError'); } };
  assert.deepEqual(attributes(itch), Array(2).fill('SameSite=None; Secure; Partitioned'));
  assert.deepEqual(attributes(globalThis), Array(2).fill('SameSite=Lax; Secure'), 'the page itself');
  assert.deepEqual(attributes({ location: { origin: 'https://html-classic.itch.zone' } }), Array(2).fill('SameSite=Lax; Secure'), 'a frame of its own origin');
  globalThis.location = { ...globalThis.location, protocol: 'http:', origin: 'http://html-classic.itch.zone' };
  assert.deepEqual(attributes(itch), Array(2).fill('SameSite=Lax'), 'no Secure cookie on plain http');
});

test('a save file is played in hand where the browser keeps none, unless a run of the old save waits there', async (t) => {
  keepStore(t);
  const old = encodeState(packProfile({ ...defaultProfile(), gold: 865 }));
  const storage = browserStorage(t, [['fs_lprofile', old]]);
  storage.refuse = true; // and no cookie to fall back on
  Object.assign(store, { mode: 'local', profile: defaultProfile(), kept: true, newerSave: false, unreadable: null, runOutbox: null });
  const file = { ...defaultProfile(), gold: 4321, runs: 7 };
  assert.equal(await store.importSave(file), true);
  assert.equal(store.profile.gold, 4321);
  assert.equal(store.profile.runs, 7);
  assert.equal(store.kept, false, 'the title says this browser could not save');
  assert.equal(storage.values.get('fs_lprofile'), old, "the browser's save left as it was");
  assert.equal(store.readSaveFile(store.exportSave()).gold, 4321, 'SAVE TO FILE gives the one in hand');
  // A run of the old save waiting in the browser would be offered to the file's save: refused.
  storage.values.set('fs_spoils', encodeState({ runId: '00000000000000000000000a', runFrom: 0 }));
  assert.equal(await store.importSave({ ...file, gold: 1 }), false);
  assert.equal(store.profile.gold, 4321);
});

test('settings of the wrong kind load empty: a Daily without a day, hints not an object, oaths not a list', (t) => {
  const storage = browserStorage(t);
  const load = (settings) => {
    storage.values.set('fs_settings', encodeURIComponent(JSON.stringify(settings)));
    return loadSettings();
  };
  const s = load({ daily: 5, hints: [], oaths: 'x' });
  assert.ok(!('daily' in s));
  assert.deepEqual(s.hints, {});
  assert.ok(!('oaths' in s), 'none sworn, as in fresh settings');
  for (const daily of [{ key: 5 }, { key: 'today' }, { key: '2026-12-01', oaths: 5 }, ['2026-12-01'], null]) {
    assert.ok(!('daily' in load({ daily })), JSON.stringify(daily));
  }
  const daily = { key: '2026-12-01', hero: 'knight', map: 'desert', oaths: ['iron'], victory: false, time: 300, bosses: 1, kills: 90, streak: 2 };
  assert.deepEqual(load({ daily, hints: { bloater: 1 }, oaths: ['iron', 'glass'] }), { ...load({}), daily, hints: { bloater: 1 }, oaths: ['iron', 'glass'] }, 'well-formed ones kept');
});
