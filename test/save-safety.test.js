// The save kept safe: a save a newer build wrote is never read in nor written over; two tabs never
// lose a finished run nor mint gold; another page clearing the browser's storage, a write the
// browser refuses and a save too large for the cookie fallback lose nothing; an erase forgets the
// fusions seen. Each tab is its own copy of engine/storage.js over one shared localStorage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import * as P from '../public/js/shared/profile.js';
import { SLOTS, LEGENDARY, rollItem, sameItem } from '../public/js/shared/items.js';
import { packSpoils, unpackSpoils } from '../public/js/shared/spoils.js';
import { TRADE_REPORT_VERSION, stallWare, buyPrice } from '../public/js/shared/trade.js';
import { knownFusions, recordFusions, FUSIONS_KEY } from '../public/js/shared/history.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { createServer } from '../server.js';

const disk = new Map();
let refused = null; // a key the browser will not write
let stuck = null; // a key the browser will not remove
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (k) => disk.get(k) ?? null,
  setItem(k, v) {
    if (k === refused) throw new Error('quota');
    disk.set(k, String(v));
  },
  removeItem: (k) => { if (k !== stuck) disk.delete(k); },
} });
let heard = [];
globalThis.addEventListener = (type, fn) => { if (type === 'storage') heard.push(fn); };
const realFetch = globalThis.fetch;
globalThis.fetch = async () => new Response('{}', { status: 404 }); // static hosting: no game server
const hear = (key) => { for (const fn of heard) fn({ key }); };
const settled = () => new Promise((r) => setTimeout(r, 20));

let tabs = 0;
async function tab() {
  const { store } = await import(`../public/js/engine/storage.js?tab=${++tabs}`);
  return store.init();
}
function fresh(t, profile) {
  disk.clear();
  heard = [];
  refused = null;
  stuck = null;
  if (profile) disk.set('fs_lprofile', P.encodeState(P.packProfile(P.sanitizeProfile(profile))));
  t.after(() => { refused = null; stuck = null; });
}

let ids = 0;
const nextId = () => (++ids).toString(16).padStart(24, 'e');
// A run of five minutes with some gold, from a save at `runFrom` runs, sealed as the game reports it.
const run = (runFrom, o = {}) => ({ mode: 's15', diff: 'easy', hero: 'knight', victory: false, time: 300, realTime: 300, gold: 40, picked: 40, kills: 60, level: 6, bosses: 0, floor: 1, runId: nextId(), runFrom, sealedGear: true, ...o });
const ring = rollItem(mulberry32(7), { slot: 'ring', minute: 9, maxRarity: 2 });
// One whose find waits to be revealed (lastRun.pending).
const revealing = (runFrom) => run(runFrom, { found: 1, spoils: packSpoils([{ item: ring, state: 'sealed' }]) });
const newerSave = (profile = { ...P.defaultProfile(), gold: 777 }) => P.encodeState({ ...P.packProfile(profile), v: P.VERSION + 1 });

test('every save is written with the save version, and a higher one is a newer build\'s', () => {
  const p = P.defaultProfile();
  assert.equal(P.decodeState(P.encodeState(P.packProfile(p))).v, P.VERSION);
  assert.ok(P.VERSION >= 5, 'the crypt arms on packed weapons came with version 5');
  assert.equal(P.fromNewerBuild({ ...p, v: P.VERSION + 1 }), true);
  for (const raw of [p, { ...p, v: 4 }, { ...p, v: 'x' }, null, 'x']) assert.equal(P.fromNewerBuild(raw), false);
});

test('export preserves a newer save even if the other tab wrote it just before the click', async t => {
  fresh(t);
  const s = await tab();
  assert.ok(s.kept && !s.newerSave);
  const newer = newerSave();
  disk.set('fs_lprofile', newer);
  assert.equal(s.exportSave(), newer);
  assert.equal(s.newerSave, true);
});

for (const action of ['import', 'reset', 'write']) {
  test(`a new-version save arriving before the ${action} is confirmed cannot be replaced`, async t => {
    fresh(t);
    const s = await tab(), before = s.profile, newer = newerSave();
    assert.ok(s.kept && !s.newerSave);
    disk.set('fs_lprofile', newer); // the other tab's storage event has not arrived
    const saved = new Map(disk);
    if (action === 'reset') await assert.rejects(() => s.reset(), /newer version/);
    else if (action === 'write') s.saveLocal();
    else assert.equal(await s.importSave({ ...P.defaultProfile(), gold: 123 }), false);
    assert.deepEqual(disk, saved);
    assert.equal(s.profile, before);
    assert.ok(s.newerSave && !s.kept);
    assert.equal(s.exportSave(), newer);
  });
}

test('a save a newer build wrote is never read in nor written over, and a run waits for the reload', async (t) => {
  fresh(t);
  const newer = newerSave();
  disk.set('fs_lprofile', newer);
  const s = await tab();
  assert.equal(s.newerSave, true);
  assert.equal(s.unreadable, null, 'never offered a fresh start over it');
  assert.equal(s.profile.gold, 0, 'nothing of it read in');
  assert.equal(s.kept, false, 'the title says this browser is not saving');
  assert.equal(await s.buy('might'), false);
  await assert.rejects(() => s.refund(), /newer version/);
  await assert.rejects(() => s.reset(), /newer version/);
  assert.equal(await s.importSave(P.defaultProfile()), false);
  assert.equal((await s.villageTrade({})).ok, false);
  assert.equal(s.readSaveFile(newer), null, 'a newer build\'s file is not loaded either');
  assert.equal(s.exportSave(), newer, 'SAVE TO FILE gives the save as it is');
  const report = run(0);
  const r = await s.submitRun(report);
  assert.ok(r.unsaved && r.down && r.retry && r.tradeUpdate, 'kept to save again, its words said as they are');
  assert.match(r.error, /newer version.*Reload the page/);
  assert.deepEqual(P.decodeState(disk.get('fs_spoils')), report, 'the report waits for the newer build');
  s.clearReport(report.runId);
  assert.ok(disk.has('fs_spoils'), 'and is never dropped here');
  hear('fs_lprofile');
  hear(null);
  await settled();
  assert.equal(disk.get('fs_lprofile'), newer, 'the save byte for byte as the newer build left it');
  assert.equal(s.newerSave, true);
});

test('a tab open when a newer build saves keeps its profile in hand and writes nothing more', async (t) => {
  fresh(t, { ...P.defaultProfile(), gold: 500 });
  const s = await tab();
  assert.equal(s.profile.gold, 500);
  const newer = newerSave({ ...P.defaultProfile(), gold: 900 });
  disk.set('fs_lprofile', newer);
  hear('fs_lprofile');
  assert.equal(s.newerSave, true);
  assert.equal(s.profile.gold, 500);
  assert.equal(await s.buy('magnet'), false);
  assert.equal(s.profile.gold, 500);
  assert.equal(disk.get('fs_lprofile'), newer);
});

test('a newer build\'s save is told by its version alone, whatever shape its gold and heroes took', async (t) => {
  fresh(t);
  const reshaped = P.encodeState({ ...P.packProfile(P.defaultProfile()), v: P.VERSION + 1, heroes: 'x', gold: 'y' });
  disk.set('fs_lprofile', reshaped);
  const s = await tab();
  assert.equal(s.newerSave, true);
  assert.equal(s.unreadable, null, 'never offered a fresh start over it');
  hear('fs_lprofile');
  assert.equal(await s.buy('might'), false);
  await s.startFresh();
  await assert.rejects(() => s.reset(), /newer version/);
  assert.equal(disk.get('fs_lprofile'), reshaped, 'byte for byte as the newer build left it');
  // A tab already open when it arrives: never read in, nothing written over it.
  fresh(t, { ...P.defaultProfile(), gold: 1000 });
  const open = await tab();
  disk.set('fs_lprofile', reshaped);
  hear('fs_lprofile');
  assert.equal(open.newerSave, true);
  assert.equal(open.profile.gold, 1000);
  assert.equal(await open.buy('magnet'), false);
  assert.ok((await open.submitRun(run(0))).unsaved);
  assert.equal(disk.get('fs_lprofile'), reshaped);
});

test('in server mode a newer save\'s run waits for the game server to be updated', async (t) => {
  fresh(t);
  const s = await tab();
  s.mode = 'server';
  s.newerSave = true;
  t.after(() => { s.mode = 'local'; s.newerSave = false; });
  const r = await s.submitRun(run(0));
  assert.ok(r.unsaved && r.retry && r.tradeUpdate);
  assert.match(r.error, /newer version.*Update the game server/);
});

test('an erase the browser only half carries out puts the save and every report back', async (t) => {
  fresh(t, { ...P.defaultProfile(), gold: 320 });
  const saved = disk.get('fs_lprofile'), outbox = P.encodeState(run(0)), parked = P.encodeState(run(0));
  disk.set('fs_spoils', outbox);
  disk.set('fs_parked', parked);
  const s = await tab();
  stuck = 'fs_parked';
  await assert.rejects(() => s.reset(), /could not be erased/);
  assert.equal(disk.get('fs_lprofile'), saved);
  assert.equal(disk.get('fs_spoils'), outbox, 'the outbox\'s report is not lost with the erase');
  assert.equal(disk.get('fs_parked'), parked);
  assert.equal(await s.importSave(P.defaultProfile()), false);
  assert.equal(disk.get('fs_spoils'), outbox);
  assert.equal(disk.get('fs_lprofile'), saved);
  stuck = null;
  await s.reset();
  assert.ok(!disk.has('fs_lprofile') && !disk.has('fs_spoils') && !disk.has('fs_parked'));
});

test('two tabs whose runs overlap both bank, each once', async (t) => {
  fresh(t, { ...P.defaultProfile(), gold: 100 });
  const a = await tab(), b = await tab();
  const ra = run(a.profile.runs), rb = run(b.profile.runs, { gold: 60, picked: 60 });
  const paidB = await b.submitRun(rb);
  assert.ok(!paidB.unsaved, paidB.error);
  const paidA = await a.submitRun(ra);
  assert.ok(!paidA.unsaved, paidA.error);
  assert.equal(a.profile.runs, 2);
  assert.equal(a.profile.gold, 100 + paidA.total + paidB.total);
  assert.equal(a.waitingReport(), null);
  const replay = await a.submitRun(rb);
  assert.match(replay.error, /already saved this run/);
  assert.equal(a.profile.gold, 100 + paidA.total + paidB.total, 'a replay pays nothing');
  assert.deepEqual((await a.submitRun(ra)).total, paidA.total, 'the last receipt answers a retry');
  assert.equal(a.profile.runs, 2);
});

test('a run ended while another run\'s spoils wait is parked, kept, and banked after the reveal', async (t) => {
  fresh(t, P.defaultProfile());
  const a = await tab(), b = await tab();
  const ra = run(0), rb = revealing(0);
  assert.ok(!(await b.submitRun(rb)).unsaved);
  assert.equal(b.profile.lastRun.pending, true);
  const waiting = await a.submitRun(ra);
  assert.ok(waiting.unsaved && waiting.down && waiting.retry, 'SAVE AGAIN is offered');
  assert.match(waiting.error, /other run's spoils first/);
  assert.equal(P.decodeState(disk.get('fs_parked')).runId, ra.runId, 'kept in the browser, not only on screen');
  assert.equal(P.decodeState(disk.get('fs_spoils')).runId, rb.runId, 'beside the other run\'s report, which stays');
  assert.equal(a.pendingRun?.runId, ra.runId);
  assert.equal(await b.acknowledgeReveal(rb.runId), false, 'not while its find is undecided');
  assert.ok((await b.resolveSpoil({ id: rb.runId, index: 0, action: 'stash' })).ok);
  assert.ok(await b.acknowledgeReveal(rb.runId));
  const paid = await a.submitRun(ra);
  assert.ok(!paid.unsaved, paid.error);
  assert.equal(a.profile.runs, 2);
  assert.ok(!disk.has('fs_parked') && !disk.has('fs_spoils'));
  assert.equal(a.pendingRun, null);
});

test('a report refused while another run\'s spoils wait stays in the outbox to save after them', () => {
  const pending = P.applyRun(P.defaultProfile(), revealing(0)).profile;
  const r = P.applyRun(pending, run(0));
  assert.equal(r.ok, false);
  assert.equal(r.wait, true);
});

test('a stale run start banks once, within the runs banked since, and its stall stock is its own', () => {
  const start = { ...P.defaultProfile(), gold: 1000 };
  const ra = run(0), rb = run(0);
  const b = P.applyRun(start, rb);
  assert.ok(b.ok);
  assert.equal(b.profile.rr.length, 1);
  const item = stallWare(0, 1, 0, 'knight'), price = buyPrice(item);
  const trading = { ...ra, time: 215, realTime: 215, gold: 0, picked: 0, sealedGear: true, found: 0, spoils: '', gearStart: {}, gearRev: 0,
    gear: { [item.slot]: item }, trade: { v: TRADE_REPORT_VERSION, stash0: '', stash: '', deals: [[1, 0]], drawn: price } };
  const a = P.applyRun(b.profile, trading);
  assert.ok(a.ok, a.error);
  assert.ok(sameItem(a.profile.gear.knight[item.slot], item), 'the stall stock of the run\'s own start');
  assert.equal(a.profile.gold, b.profile.gold + a.reward.total - price);
  // Packed and read back, the save still knows both runs: neither pays again.
  const saved = P.sanitizeProfile(P.decodeState(P.encodeState(P.packProfile(a.profile))));
  assert.deepEqual(saved.rr, a.profile.rr);
  assert.equal(P.applyRun(saved, rb).ok, false);
  assert.ok(P.applyRun(saved, trading).repeated);
  // A save with no list of the runs banked last pays only a run from its own count; and no run from
  // further back than the list reaches.
  assert.equal(P.applyRun({ ...P.defaultProfile(), runs: 3 }, run(2)).ok, false);
  let p = P.defaultProfile();
  const old = run(0);
  for (let i = 0; i < 5; i++) p = P.applyRun(p, run(p.runs)).profile;
  assert.equal(p.rr.length, 4);
  assert.match(P.applyRun(p, old).error, /Progress changed/);
  assert.ok(P.applyRun(p, run(1)).ok, 'four runs banked since: all on the list');
});

test('a bank another tab spent meanwhile is paid from the unlock bounty, never minted', () => {
  const start = P.sanitizeProfile({ ...P.defaultProfile(), gold: 1000, runs: 3 });
  const report = run(3, { map: 'desert', time: 400, realTime: 400, gold: 50, picked: 50, kills: 100, level: 8, found: 0, spoils: '', sealedGear: true, selectSpoils: true,
    gearRev: 0, gearStart: {}, trade: { v: TRADE_REPORT_VERSION, stash0: '', stash: '', deals: [], drawn: 1000 } });
  const one = P.applyRun(start, report);
  assert.equal(one.reward.short, undefined, 'one tab: the bank was there');
  assert.equal(one.profile.gold, 1000 + one.reward.total - 1000);
  let other = start;
  for (const id of ['might', 'armor', 'vitality', 'recovery', 'magnet', 'wisdom', 'greed', 'velocity', 'endurance']) other = P.buyUpgrade(other, id).profile;
  const two = P.applyRun(other, report);
  const bounty = P.bountyOf(two.reward), earned = two.reward.total - bounty;
  assert.equal(two.reward.short, 1000 - other.gold - earned);
  assert.ok(two.reward.short > 0);
  assert.equal(two.profile.gold, Math.max(0, bounty - two.reward.short));
  assert.equal(P.sanitizeProfile(P.packProfile(two.profile)).lastRun.reward.short, two.reward.short, 'the receipt keeps it');
});

test('another page clearing the browser\'s storage has the save written back; an erase in another tab starts afresh', async (t) => {
  fresh(t, { ...P.defaultProfile(), gold: 640 });
  const s = await tab();
  disk.clear();
  hear(null);
  await settled();
  assert.equal(s.profile.gold, 640);
  assert.equal(P.sanitizeProfile(P.decodeState(disk.get('fs_lprofile'))).gold, 640);
  disk.delete('fs_lprofile');
  hear('fs_lprofile');
  assert.equal(s.profile.gold, 0);
});

test('a purchase or a refund the browser would not keep is undone in hand too', async (t) => {
  fresh(t, { ...P.defaultProfile(), gold: 1000, up: { might: 2 } });
  const s = await tab();
  refused = 'fs_lprofile';
  assert.equal(await s.buy('magnet'), false);
  assert.equal(s.profile.gold, 1000);
  assert.equal(s.profile.up.magnet, undefined);
  await assert.rejects(() => s.refund());
  assert.equal(s.profile.up.might, 2);
  assert.equal(s.kept, true, 'the save is still the one in hand');
  refused = null;
  assert.equal(await s.buy('magnet'), true);
  assert.equal(P.sanitizeProfile(P.decodeState(disk.get('fs_lprofile'))).up.magnet, 1);
});

test('an erase or a save loaded from a file forgets the fusions seen with the old save', async (t) => {
  fresh(t, P.defaultProfile());
  const s = await tab();
  recordFusions(['steamvent']);
  assert.ok(knownFusions().includes('steamvent'));
  await s.reset();
  assert.deepEqual(knownFusions(), []);
  assert.ok(!disk.has(FUSIONS_KEY));
  recordFusions(['steamvent']);
  assert.ok(await s.importSave(P.defaultProfile()));
  assert.deepEqual(knownFusions(), []);
});

test('a save past the cookie fallback keeps the tail of its pending spoils, the claims whole', async (t) => {
  fresh(t);
  const jar = new Map();
  globalThis.document = {
    get cookie() { return [...jar].map(([k, v]) => `${k}=${v}`).join('; '); },
    set cookie(line) {
      const [pair, ...attrs] = line.split(';'), i = pair.indexOf('=');
      if (attrs.includes(' Max-Age=0')) jar.delete(pair.slice(0, i));
      else jar.set(pair.slice(0, i), pair.slice(i + 1));
    },
  };
  t.after(() => { delete globalThis.document; });
  const s = await tab();
  refused = 'fs_lprofile'; // a full localStorage: the save goes to cookies
  const legend = (k) => rollItem(mulberry32(k), { slot: SLOTS[k % SLOTS.length], minute: 14, maxRarity: LEGENDARY });
  const spoils = packSpoils(Array.from({ length: 800 }, (_, k) => ({ item: legend(k + 1), state: 'sold' })));
  const claims = packSpoils([{ item: legend(900), state: 'sealed' }]);
  s.profile = P.sanitizeProfile({ ...P.defaultProfile(), runs: 1, lastRun: {
    id: 'ab'.repeat(12), from: 0, hero: 'knight', pending: true, spoils, claims,
    reward: { gold: 1, collected: 1, wage: 1, bonus: 0, total: 2, multiplier: 1 },
  } });
  assert.ok(P.encodeState(P.packProfile(s.profile)).length > 3 * 3700, 'whole, past the three cookies');
  s.saveLocal();
  assert.equal(s.kept, true);
  const back = P.sanitizeProfile(P.decodeState(s.exportSave()));
  assert.equal(back.lastRun.truncated, true);
  assert.equal(unpackSpoils(back.lastRun.spoils).length, 6);
  assert.equal(back.lastRun.claims, claims);
});

// The server keeps the same rules for its cookie.
const SECRET = 'test-secret-'.padEnd(40, 'x');
const legacyCookie = (obj) => {
  const body = P.encodeState(obj);
  return `${body}.${createHmac('sha256', SECRET).update(body).digest('base64url')}`;
};

test('the server never reads in nor writes over a newer build\'s save, and keeps a run that waits on spoils', async () => {
  const server = createServer({ secret: SECRET, devKey: '' });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (path, cookie, body) => realFetch(base + path, body === undefined ? { headers: { cookie } }
    : { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    const newer = `fs_profile=${legacyCookie({ ...P.packProfile({ ...P.defaultProfile(), gold: 777 }), v: P.VERSION + 1 })}`;
    const state = await call('/api/state', newer);
    const data = await state.json();
    assert.equal(data.newerSave, true);
    assert.equal(data.profile.gold, 0);
    assert.deepEqual(state.headers.getSetCookie(), [], 'not re-issued');
    for (const [path, body] of [['/api/buy', { id: 'might' }], ['/api/run', run(0)], ['/api/reset', {}]]) {
      const res = await call(path, newer, body);
      assert.equal(res.status, 409, path);
      assert.equal((await res.json()).newerSave, true);
      assert.deepEqual(res.headers.getSetCookie(), [], `${path} writes nothing`);
    }
    const first = await call('/api/run', '', revealing(0));
    assert.equal(first.status, 200);
    const cookie = first.headers.getSetCookie()[0].split(';')[0];
    const second = await call('/api/run', cookie, run(0));
    assert.equal(second.status, 409);
    assert.equal((await second.json()).wait, true);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
