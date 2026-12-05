import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../server.js';
import { store, saveBox } from '../public/js/engine/storage.js';
import * as P from '../public/js/shared/profile.js';
import { rollItem } from '../public/js/shared/items.js';
import { packSpoils, unpackSpoils } from '../public/js/shared/spoils.js';
import { mulberry32 } from '../public/js/engine/util.js';

const ID = '000000000000000000000071', NEXT = '000000000000000000000072';
const finds = [
  rollItem(mulberry32(49), { slot: 'ring' }),
  rollItem(mulberry32(21), { slot: 'helm' }),
  rollItem(mulberry32(37), { slot: 'weapon', hero: 'knight', arm: 'sunward' }),
  rollItem(mulberry32(17), { slot: 'boots' }),
];
const report = (items = finds, id = ID, from = 0) => ({
  runId: id, runFrom: from, hero: 'knight', mode: 's15', time: 280, gold: 25,
  found: items.length, sealedGear: true, spoils: packSpoils(items.map(item => ({ item, state: 'sealed' }))),
});
const pending = (base = P.defaultProfile(), items = finds) => {
  const saved = P.applyRun(base, report(items));
  assert.equal(saved.ok, true);
  return saved.profile;
};
const keep = { id: ID, action: 'keep-all' };

test('keep-all stores only undecided gear, preserves every item and banked reward, and closes once', () => {
  let profile = pending({ ...P.defaultProfile(), gold: 800, stash: [finds[0]] });
  profile = P.resolveSpoil(profile, { id: ID, index: 0, action: 'sell' }).profile;
  profile = P.resolveSpoil(profile, { id: ID, index: 1, action: 'equip', expectedGearRev: 0 }).profile;
  const before = structuredClone(profile), remaining = unpackSpoils(profile.lastRun.claims).filter(e => e.state === 'sealed').map(e => e.item);
  const result = P.resolveSpoil(profile, keep);
  assert.equal(result.ok, true);
  assert.deepEqual(profile, before, 'the input profile is immutable');
  assert.deepEqual(result.profile.stash, [...before.stash, ...remaining], 'including the unidentified crypt weapon exactly as found');
  assert.deepEqual(result.profile.gear, before.gear);
  assert.deepEqual(result.profile.gearRev, before.gearRev);
  assert.equal(result.profile.gold, before.gold);
  assert.equal(result.profile.identifications, before.identifications);
  assert.deepEqual(result.profile.lastRun.reward, before.lastRun.reward);
  assert.equal(result.profile.lastRun.pending, false);
  assert.equal(result.profile.lastRun.claims, undefined);
  assert.equal(result.profile.lastRun.spoils, '');
  const retry = P.resolveSpoil(P.sanitizeProfile(P.packProfile(result.profile)), keep);
  assert.equal(retry.ok, true);
  assert.equal(retry.repeated, true);
  assert.deepEqual(retry.profile, result.profile, 'retrying after reload cannot duplicate finds');
});

test('keep-all rejects insufficient space atomically and names exactly how much room is missing', () => {
  for (const free of [0, 3]) {
    const profile = pending({ ...P.defaultProfile(), stash: Array.from({ length: P.MAX_STASH - free }, () => finds[0]) });
    const before = structuredClone(profile), result = P.resolveSpoil(profile, keep);
    assert.equal(result.ok, false);
    const needed = finds.length - free;
    assert.equal(result.error, `Inventory needs ${needed} more free ${needed === 1 ? 'slot' : 'slots'} to keep all 4 finds.`);
    assert.deepEqual(result.profile, before);
    assert.deepEqual(profile, before);
  }
  const profile = pending({ ...P.defaultProfile(), stash: Array.from({ length: P.MAX_STASH - finds.length }, () => finds[0]) });
  const exact = P.resolveSpoil(profile, keep);
  assert.equal(exact.ok, true);
  assert.equal(exact.profile.stash.length, P.MAX_STASH, 'exact capacity succeeds without selling duplicates');
});

test('keep-all tolerates an already-decided receipt and cannot touch a newer run', () => {
  let profile = pending(undefined, [finds[0]]);
  profile = P.resolveSpoil(profile, { id: ID, index: 0, action: 'stash' }).profile;
  const completed = P.resolveSpoil(profile, keep);
  assert.equal(completed.ok, true);
  assert.deepEqual(completed.profile.stash, profile.stash);
  const next = P.applyRun(completed.profile, report([finds[1]], NEXT, 1));
  assert.equal(next.ok, true);
  for (const id of [ID, 'broken-id']) {
    const rejected = P.resolveSpoil(next.profile, { id, action: 'keep-all' });
    assert.equal(rejected.ok, false);
    assert.equal(rejected.error, 'That run receipt is unavailable');
    assert.deepEqual(rejected.profile, next.profile);
  }
});

function saveStore(t) {
  const previous = Object.fromEntries(['mode', 'profile', 'runOutbox', 'kept', 'unreadable', 'lastReward'].map(key => [key, store[key]]));
  t.after(() => Object.assign(store, previous));
}

test('local keep-all uses one durable profile write, preserves recovery on failure, and serializes retries', async t => {
  saveStore(t);
  const profile = pending(), run = report(), disk = new Map([
    ['fs_lprofile', P.encodeState(P.packProfile(profile))], ['fs_spoils', P.encodeState(run)],
  ]);
  let refuse = true, writes = 0;
  t.mock.method(saveBox, 'read', key => disk.get(key) ?? null);
  t.mock.method(saveBox, 'write', (key, value) => {
    if (key === 'fs_lprofile') { writes++; if (refuse) return false; }
    if (value === null) disk.delete(key); else disk.set(key, value);
    return true;
  });
  Object.assign(store, { mode: 'local', profile, runOutbox: run, kept: true });
  const before = new Map(disk);
  const failed = await store.resolveSpoil(keep);
  assert.deepEqual(failed, { ok: false, error: 'Could not save. Try again.' });
  assert.deepEqual(store.profile, profile);
  assert.deepEqual(disk, before);
  assert.deepEqual(store.waitingReport(), run);
  refuse = false; writes = 0;
  assert.equal((await store.resolveSpoil(keep)).ok, true);
  assert.equal(writes, 1, 'stashing and finishing never require separate commits');
  assert.equal(store.pendingReveal, null);
  assert.equal(store.waitingReport(), null);
  assert.ok(!disk.has('fs_spoils'));
  assert.deepEqual(P.sanitizeProfile(P.decodeState(disk.get('fs_lprofile'))), store.profile);
  const saved = structuredClone(store.profile);
  assert.ok((await Promise.all([store.resolveSpoil(keep), store.resolveSpoil(keep)])).every(r => r.ok));
  assert.deepEqual(store.profile, saved, 'queued duplicate clicks use the committed receipt');
});

test('server keep-all recovers a lost reply once, rejects stale receipts, and preserves full-inventory finds', async t => {
  saveStore(t);
  const server = createServer({ secret: 'keep-all-integration-test', devOpen: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`, fetchReal = globalThis.fetch;
  const jar = new Map(), disk = new Map();
  let dropReply = false;
  t.mock.method(saveBox, 'read', key => disk.get(key) ?? null);
  t.mock.method(saveBox, 'write', (key, value) => { if (value === null) disk.delete(key); else disk.set(key, value); return true; });
  t.mock.method(globalThis, 'fetch', async (path, options = {}) => {
    const cookie = [...jar].map(([key, value]) => `${key}=${value}`).join('; ');
    const response = await fetchReal(base + path, { ...options, headers: { ...options.headers, cookie } });
    for (const header of response.headers.getSetCookie()) {
      const [pair] = header.split(';'), split = pair.indexOf('=');
      jar.set(pair.slice(0, split), pair.slice(split + 1));
    }
    if (path === '/api/spoils' && dropReply) {
      dropReply = false;
      await response.text();
      return Response.json({ profile: {} });
    }
    return response;
  });
  const install = async profile => {
    const response = await fetch('/api/dev/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profile }) });
    assert.equal(response.status, 200);
    store.profile = (await response.json()).profile;
  };
  Object.assign(store, { mode: 'server', runOutbox: report() });
  disk.set('fs_spoils', P.encodeState(report()));
  await install(pending());
  const before = structuredClone(store.profile);
  dropReply = true;
  assert.equal((await store.resolveSpoil(keep)).ok, false);
  assert.deepEqual(store.profile, before, 'an interrupted response is never installed');
  assert.ok(store.waitingReport(), 'the recovery ledger remains until confirmation');
  assert.equal((await store.resolveSpoil(keep)).ok, true);
  assert.deepEqual(store.profile.stash, unpackSpoils(before.lastRun.claims).map(e => e.item));
  assert.equal(store.profile.gold, before.gold);
  assert.equal(store.pendingReveal, null);
  assert.equal(store.waitingReport(), null);
  assert.equal(disk.has('fs_spoils'), false);
  const state = (await (await fetch('/api/state')).json()).profile;
  assert.deepEqual(state, store.profile, 'the cookie reload contains each retained item exactly once');

  const next = P.applyRun(state, report([finds[0]], NEXT, 1)).profile;
  await install(next);
  assert.equal((await store.resolveSpoil(keep)).ok, false);
  assert.deepEqual(store.profile, next);
  const full = pending({ ...P.defaultProfile(), stash: Array.from({ length: P.MAX_STASH }, () => finds[1]) });
  await install(full);
  const rejected = await store.resolveSpoil(keep);
  assert.equal(rejected.ok, false);
  assert.equal(rejected.error, 'Inventory needs 4 more free slots to keep all 4 finds.');
  assert.deepEqual(store.profile, full);
  assert.deepEqual((await (await fetch('/api/state')).json()).profile, full);
});
