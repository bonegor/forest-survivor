// Trading in the village between runs (shared/profile.js villageTrade, SPEC2 5.6 and 7.3): a ware of
// Nanni's shelf bought and worn or stashed, one of Kessa's gambles thrown. The goods are rolled from
// the save's own numbers, so the request only names what it looked at, and a stale look, a replay or
// a full stash is refused with nothing spent. The same rule answers on the game server (/api/village)
// and in the static build (engine/storage.js store.villageTrade).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../server.js';
import * as P from '../public/js/shared/profile.js';
import { SLOTS, rollItem, sameItem } from '../public/js/shared/items.js';
import { packSpoils } from '../public/js/shared/spoils.js';
import { KINDS, GX_MAX, GAMBLE_PRICE, gamblePrice, villageShelf, villageGambleItem } from '../public/js/shared/trade.js';
import { mulberry32 } from '../public/js/engine/util.js';

// The browser, as far as the static store needs one: a cookie jar and an address (not the debug one).
const jar = new Map();
globalThis.document = {
  get cookie() {
    return [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
  },
  set cookie(s) {
    const pair = s.split(';')[0], i = pair.indexOf('=');
    if (/Max-Age=0\b/.test(s)) jar.delete(pair.slice(0, i));
    else jar.set(pair.slice(0, i), pair.slice(i + 1));
  },
};
globalThis.location = { search: '', hostname: 'localhost', protocol: 'http:' };
const { store, saveBox } = await import('../public/js/engine/storage.js');

const SECRET = 'test-secret-'.padEnd(40, 'x');
const HERO = 'knight';
const piece = (k, slot, o = {}) => rollItem(mulberry32(k), { slot, minute: 9, maxRarity: 2, ...o });
// A save with gold to spend, the Knight and the Ranger recruited, and a nine-minute best night.
const profile = (o = {}) => P.sanitizeProfile({ ...P.defaultProfile(), runs: 3, gold: 5000, heroes: [HERO, 'archer'], best: { time: 540 }, ...o });
// A purchase as the village's panel asks it (ui/village-trade.js): the ware it showed, its price and
// the hero's gear revision as it saw them.
function buy(p, cell, to, o = {}) {
  const w = villageShelf(p)[cell], hero = o.hero || HERO;
  return { action: 'buy', hero, cell, to, expected: w.item, expectedCost: w.price, expectedGearRev: P.gearRevision(p, hero), ...o };
}
const gamble = (p, kind, o = {}) => ({ action: 'gamble', kind, expectedCost: gamblePrice(kind), expectedGx: p.gx, ...o });
// A refusal: its words, and the save exactly as it was.
function refused(p, d, error) {
  const r = P.villageTrade(p, d);
  assert.equal(r.ok, false, `${JSON.stringify({ ...d, expected: undefined })} was refused`);
  assert.equal(r.error, error);
  assert.deepEqual(r.profile, P.sanitizeProfile(p), 'nothing changed');
  return r;
}
function bought(p, d) {
  const r = P.villageTrade(p, d);
  assert.ok(r.ok, r.error);
  return r;
}
const fakeStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m };
};

test('a ware bought to wear goes on, and the piece worn there goes to the stash, never sold', () => {
  const H = piece(1, 'helm');
  const p = profile({ gear: { knight: { helm: H } } });
  const w = villageShelf(p)[0];
  assert.equal(KINDS[0].slot, 'helm');
  const r = bought(p, buy(p, 0, 'wear'));
  assert.equal(r.cost, w.price);
  assert.ok(sameItem(r.item, w.item));
  assert.ok(sameItem(r.profile.gear.knight.helm, w.item), 'worn');
  assert.equal(r.profile.stash.length, 1);
  assert.ok(sameItem(r.profile.stash[0], H), 'the old helm in the stash');
  assert.equal(r.profile.gearRev.knight, 1);
  assert.equal(r.profile.gold, 5000 - w.price);
  assert.equal(p.gold, 5000, 'the save passed in is not changed');
  // The shelf now reads SOLD for it, and the same request again is refused, not charged twice.
  assert.equal(villageShelf(r.profile)[0].sold, true);
  refused(r.profile, buy(p, 0, 'wear'), 'Sold.');
  // Into an empty slot nothing is displaced.
  const boots = bought(p, buy(p, 3, 'wear'));
  assert.ok(sameItem(boots.profile.gear.knight.boots, villageShelf(p)[3].item));
  assert.ok(sameItem(boots.profile.gear.knight.helm, H));
  assert.deepEqual(boots.profile.stash, []);
});

test('a ware bought to the stash lands there; a weapon of the wrong class may be stashed but not worn', () => {
  const p = profile();
  const w = villageShelf(p)[5];
  const r = bought(p, buy(p, 5, 'stash'));
  assert.ok(sameItem(r.profile.stash.at(-1), w.item));
  assert.equal(r.profile.gear.knight, undefined, 'nothing worn');
  assert.equal(P.gearRevision(r.profile, HERO), 0);
  assert.equal(r.profile.gold, 5000 - w.price);
  assert.equal(villageShelf(p)[7].item.weaponType, 'ranged');
  refused(p, buy(p, 7, 'wear'), 'That weapon does not fit this hero');
  assert.ok(sameItem(bought(p, buy(p, 7, 'stash')).profile.stash[0], villageShelf(p)[7].item));
  const ranger = bought(p, buy(p, 7, 'wear', { hero: 'archer' }));
  assert.ok(sameItem(ranger.profile.gear.archer.weapon, villageShelf(p)[7].item), 'the Ranger wears the bow');
  assert.equal(ranger.profile.gearRev.archer, 1);
});

test('a full stash refuses a purchase to it and one that would displace a piece; an empty slot still takes one', () => {
  const full = Array.from({ length: P.MAX_STASH }, (_, i) => piece(10 + i, SLOTS[i % 6]));
  const p = profile({ stash: full, gear: { knight: { helm: piece(9, 'helm') } } });
  refused(p, buy(p, 1, 'stash'), 'Your inventory is full.');
  refused(p, buy(p, 0, 'wear'), 'Your inventory is full.');
  const r = bought(p, buy(p, 1, 'wear'));
  assert.equal(r.profile.stash.length, P.MAX_STASH);
  assert.ok(sameItem(r.profile.gear.knight.armor, villageShelf(p)[1].item));
});

test('a stale look, an unknown hero, too little gold or a request that names nothing is refused', () => {
  const p = profile({ gear: { knight: { helm: piece(2, 'helm') } }, gearRev: { knight: 4 } });
  const shelf = villageShelf(p);
  refused(p, buy(p, 0, 'wear', { expected: shelf[1].item }), "Nanni's shelf changed. Look again.");
  refused(p, buy(p, 0, 'wear', { expected: undefined }), "Nanni's shelf changed. Look again.");
  refused(p, buy(p, 0, 'wear', { expectedCost: shelf[0].price + 1 }), 'The price changed. Look again.');
  refused(p, buy(p, 0, 'wear', { expectedGearRev: 3 }), 'Equipment changed. Review this slot again.');
  assert.equal(bought(p, buy(p, 0, 'wear')).profile.gearRev.knight, 5);
  refused(p, buy(p, 0, 'wear', { hero: 'mage' }), 'Choose a recruited hero');
  refused(profile({ gold: shelf[2].price - 1 }), buy(p, 2, 'stash'), 'Not enough gold');
  for (const cell of [-1, KINDS.length, 1.5, '0', undefined]) refused(p, { ...buy(p, 0, 'stash'), cell }, 'Choose a ware');
  refused(p, buy(p, 0, 'sell'), 'Choose where it goes');
  refused(p, { action: 'steal', kind: 0 }, 'Choose a trade');
  refused(p, {}, 'Choose a ware');
});

test('a gamble costs its kind\'s price, lands in the stash identified, and moves the throw on', () => {
  const p = profile();
  const want = villageGambleItem(p, 4);
  const r = bought(p, gamble(p, 4));
  assert.equal(r.cost, 600);
  assert.ok(sameItem(r.item, want));
  assert.equal(r.item.identified, true);
  assert.ok(r.item.rarity >= 2, 'never plain');
  assert.ok(sameItem(r.profile.stash.at(-1), want));
  assert.equal(r.profile.gx, 1);
  assert.equal(r.profile.gold, 5000 - 600);
  // A replay of the same throw finds the bones moved: refused, not charged again.
  refused(r.profile, gamble(p, 4), 'The bones were thrown elsewhere. Look again.');
  const next = bought(r.profile, gamble(r.profile, 4));
  assert.ok(sameItem(next.item, villageGambleItem(r.profile, 4)));
  assert.ok(!sameItem(next.item, want), 'the next throw is another piece');
  assert.equal(next.profile.gx, 2);
  // Every kind at its own price, each of its slot.
  let q = profile({ gold: 1e5 });
  KINDS.forEach((K, k) => {
    const g = bought(q, gamble(q, k));
    assert.equal(g.cost, GAMBLE_PRICE[k]);
    assert.equal(g.item.slot, K.slot);
    if (K.slot === 'weapon') assert.equal(g.item.weaponType, K.id);
    q = g.profile;
  });
  assert.equal(q.gold, 1e5 - GAMBLE_PRICE.reduce((a, b) => a + b, 0));
  assert.equal(q.gx, KINDS.length);
});

test('a gamble is refused at a stale price or throw, past the night\'s limit, with a full stash or too little gold', () => {
  const p = profile();
  refused(p, gamble(p, 0, { expectedCost: 399 }), 'The price changed. Look again.');
  refused(p, gamble(p, 0, { expectedGx: 1 }), 'The bones were thrown elsewhere. Look again.');
  const most = profile({ gx: GX_MAX });
  assert.equal(most.gx, GX_MAX);
  refused(most, gamble(most, 0), 'Enough for one night. Come back after the next.');
  const full = profile({ stash: Array.from({ length: P.MAX_STASH }, (_, i) => piece(30 + i, SLOTS[i % 6])) });
  refused(full, gamble(full, 0), 'Your inventory is full.');
  const poor = profile({ gold: gamblePrice(0) - 1 });
  refused(poor, gamble(poor, 0), 'Not enough gold');
  refused(p, gamble(p, KINDS.length), 'Choose a ware');
});

test('no trade while a run\'s spoils wait to be revealed', () => {
  const p = profile({
    lastRun: { id: 'c'.repeat(24), from: 2, hero: HERO, pending: true, reward: { total: 10 }, spoils: '', claims: packSpoils([{ item: piece(40, 'boots'), state: 'sealed' }]) },
  });
  assert.equal(p.lastRun?.pending, true);
  refused(p, buy(p, 0, 'stash'), 'Reveal the previous run spoils first');
  refused(p, gamble(p, 0), 'Reveal the previous run spoils first');
});

test('the throw count is a small save field: clamped, packed only when set, and reset by every run', () => {
  assert.equal(profile({ gx: 5000 }).gx, GX_MAX);
  assert.equal(profile({ gx: -3 }).gx, 0);
  assert.equal(profile({ gx: 'x' }).gx, 0);
  assert.equal('gx' in P.packProfile(profile()), false, 'no throws, no field');
  const five = profile({ gx: 5 });
  assert.equal(P.packProfile(five).gx, 5);
  assert.equal(P.sanitizeProfile(JSON.parse(JSON.stringify(P.packProfile(five)))).gx, 5);
  const r = P.applyRun(five, { mode: 's15', hero: HERO, time: 60, gold: 0, kills: 0, level: 1 });
  assert.ok(r.ok);
  assert.equal(r.profile.gx, 0);
  assert.equal(r.profile.runs, 4);
});

// A minimal cookie jar, so requests behave as a browser's do (test/server.test.js).
function client(base) {
  const cookies = {};
  const keep = (res) => {
    for (const c of res.headers.getSetCookie()) {
      const [pair, ...attrs] = c.split(';');
      const [k, v] = pair.split('=');
      if (attrs.some((a) => a.trim() === 'Max-Age=0')) delete cookies[k];
      else cookies[k] = v;
    }
  };
  const cookie = () => Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
  return {
    async get(path) {
      const res = await fetch(base + path, { headers: { cookie: cookie() } });
      keep(res);
      return res;
    },
    async post(path, body) {
      const res = await fetch(base + path, { method: 'POST', headers: { cookie: cookie(), 'content-type': 'application/json' }, body: JSON.stringify(body) });
      keep(res);
      return res;
    },
  };
}

test('the server rolls and saves a village trade: the profile and the item, or a 400 with the profile', async () => {
  const server = createServer({ secret: SECRET, devOpen: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const c = client(base);
    const p = profile({ gold: 1000 });
    assert.equal((await c.post('/api/dev/profile', { profile: p })).status, 200);
    const w = villageShelf(p)[2];
    const res = await c.post('/api/village', buy(p, 2, 'stash'));
    assert.equal(res.status, 200);
    assert.ok(res.headers.getSetCookie().some((s) => s.startsWith('fs_profile=')), 'the save written');
    const data = await res.json();
    assert.deepEqual(Object.keys(data).sort(), ['item', 'profile']);
    assert.ok(sameItem(data.item, w.item));
    assert.equal(data.profile.gold, 1000 - w.price);
    assert.ok(sameItem(data.profile.stash.at(-1), w.item));
    assert.equal((await (await c.get('/api/state')).json()).profile.gold, 1000 - w.price, 'and kept');

    const again = await c.post('/api/village', buy(p, 2, 'stash'));
    assert.equal(again.status, 400);
    const no = await again.json();
    assert.equal(no.error, 'Sold.');
    assert.equal(no.profile.gold, 1000 - w.price, 'the save as it is, nothing spent');

    const throwRes = await c.post('/api/village', gamble(p, 0));
    assert.equal(throwRes.status, 200);
    const thrown = await throwRes.json();
    assert.ok(sameItem(thrown.item, villageGambleItem(p, 0)), 'the server rolls the throw the save names');
    assert.equal(thrown.profile.gx, 1);
    assert.equal(thrown.profile.gold, 1000 - w.price - gamblePrice(0));

    for (const body of [null, 42, [], 'buy']) assert.equal((await c.post('/api/village', body)).status, 400, JSON.stringify(body));
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('the static build trades by the same rule and keeps no trade the browser did not keep', async (t) => {
  jar.clear();
  const ls = (globalThis.localStorage = fakeStorage());
  try {
    store.mode = 'local';
    store.kept = true;
    store.profile = profile({ gold: 1000, stash: [piece(50, 'gloves')] });
    store.saveLocal();
    assert.ok(store.kept, 'the save written and read back');
    const before = store.profile, d = buy(before, 2, 'stash'), want = P.villageTrade(before, d);
    assert.ok(want.ok);
    const r = await store.villageTrade(d);
    assert.deepEqual(r, { ok: true, item: want.item });
    assert.equal(store.profile.gold, want.profile.gold);
    assert.equal(store.profile.stash.length, 2);
    assert.ok(sameItem(store.profile.stash[1], want.item));
    const saved = P.sanitizeProfile(P.decodeState(saveBox.read('fs_lprofile')));
    assert.equal(saved.gold, want.profile.gold, 'and saved');
    assert.ok(sameItem(saved.stash[1], want.item));
    // The same rule refuses the same request again.
    assert.deepEqual(await store.villageTrade(d), { ok: false, error: P.villageTrade(store.profile, d).error });
    assert.equal(store.profile.gold, want.profile.gold);

    // At localStorage quota the fallback cookie can still pay for and keep a throw.
    const set = ls.setItem;
    ls.setItem = (k, v) => {
      if (k !== 'fs_lprofile') set(k, v);
    };
    const beforeGamble = store.profile;
    const fallback = await store.villageTrade(gamble(beforeGamble, 0));
    assert.ok(fallback.ok);
    store.reload();
    assert.equal(store.profile.gold, beforeGamble.gold - gamblePrice(0));
    assert.ok(sameItem(store.profile.stash.at(-1), fallback.item));
    // If both stores now refuse a write, retain that last successfully saved trade.
    t.mock.setter(document, 'cookie', () => {});
    const held = store.profile;
    const lost = await store.villageTrade(gamble(held, 0));
    assert.deepEqual(lost, { ok: false, error: 'Could not save. Try again.' });
    assert.equal(store.profile.gold, held.gold);
    assert.equal(store.profile.gx, held.gx);
    assert.equal(store.profile.stash.length, held.stash.length);
    assert.equal(store.kept, true, 'the older save is still the one in hand');
  } finally {
    store.mode = 'local';
    store.kept = true;
    delete globalThis.localStorage;
  }
});
