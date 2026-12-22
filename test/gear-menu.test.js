import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { SpoilsReveal, SpoilsScreen } from '../public/js/ui/reward-reels.js';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { rollItem, itemPrice, LEGENDARY } from '../public/js/shared/items.js';
import { applyRun, defaultProfile, resolveSpoil, MAX_STASH, manageInventory } from '../public/js/shared/profile.js';
import { makeRunId, packSpoils, unpackSpoils } from '../public/js/shared/spoils.js';

const common = rollItem(mulberry32(1), { slot: 'boots' });
const magical = rollItem(mulberry32(49), { slot: 'ring' });
const ctx = document.createElement('canvas').getContext('2d');
function review(count = 12, W = 320, H = 240, first = magical) {
  const items = Array.from({ length: count }, (_, i) => ({ ...(i % 2 ? common : first), seed: i + 1 }));
  const saved = applyRun(defaultProfile(), { mode: 's15', hero: 'knight', time: 300, found: count,
    sealedGear: true, runId: makeRunId(), runFrom: 0, spoils: packSpoils(items.map(item => ({ item, state: 'sealed' }))) });
  assert.equal(saved.ok, true);
  const ui = new UI(), store = {
    profile: saved.profile, calls: [],
    get pendingReveal() { return this.profile.lastRun?.pending ? this.profile.lastRun : null; },
    async resolveSpoil(decision) {
      this.calls.push(decision);
      const result = resolveSpoil(this.profile, decision);
      this.profile = result.profile;
      return result;
    },
    async manageInventory(decision) {
      const result = manageInventory(this.profile, decision);
      this.profile = result.profile;
      return result;
    },
  };
  const reveal = new SpoilsReveal({ ui, store }, store.pendingReveal);
  const draw = () => reveal.draw(ctx, W, H, 1);
  const press = async id => {
    draw(); ui.focus(id); input.justDown.add('Enter');
    try { draw(); } finally { input.justDown.clear(); }
    await Promise.resolve();
  };
  return { items, ui, store, reveal, draw, press };
}

const sizes = [[580, 216], [480, 270], [320, 240], [293, 633], [240, 210], [580, 180], [228, 172]];
function separated(ui, W, H) {
  for (const [i, a] of ui.items.entries()) {
    assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H,
      `${W}x${H}: ${a.id} is inside the viewport`);
    for (const b of ui.items.slice(i + 1)) {
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      assert.equal(overlap, false, `${W}x${H}: ${a.id} and ${b.id} remain separate targets`);
    }
  }
}

test('touch loot keeps the last page stable and gives sell, review and keep separate finger targets', async () => {
  const { S, dpr } = view, previous = input.device;
  input.device = 'touch';
  try {
    for (const [W, H, scale, ratio] of [[320, 568, 2, 2], [293, 633, 4, 3], [240, 494, 3, 2], [633, 293, 4, 3], [568, 320, 2, 2]]) {
      view.S = scale;
      view.dpr = ratio;
      const r = review(11, W, H);
      r.reveal.onJourney = () => {};
      const check = () => {
        r.draw();
        separated(r.ui, W, H);
        for (const b of r.ui.items) {
          assert.ok(b.h * scale / ratio >= 38, `${W}×${H}: ${b.id} has a comfortable height`);
        }
      };
      check();
      const footer = () => r.ui.items.filter(b => b.id.startsWith('finds_')).map(b => [b.id, b.x, b.y, b.w, b.h]);
      const first = footer();
      for (let i = 0; i < 10 && !r.ui.items.some(b => b.id === 'find_10'); i++) {
        await r.press('finds_next');
        check();
        assert.deepEqual(footer(), first, 'the next tap still lands on the same button');
      }
      await r.press('find_10');
      check();
      assert.equal(r.reveal.claim, 10);
      await r.press('claim_back');
      check();
      assert.equal(r.ui.focusId, 'find_10');
      assert.equal(r.store.calls.length, 0);
    }
  } finally {
    view.S = S;
    view.dpr = dpr;
    input.device = previous;
  }
});

test('returning from comparison after a resize shows the page with the reviewed find', () => {
  const r = review(11, 580, 216);
  r.draw();
  r.reveal.openClaim(9);
  r.reveal.openOverview('find_9');
  r.reveal.draw(ctx, 293, 633, 1);
  assert.equal(r.ui.focusId, 'find_9');
  assert.ok(r.ui.items.some(b => b.id === 'find_9'));
  assert.ok(r.reveal.overviewPage > 0);
  assert.equal(r.store.calls.length, 0);
});

test('gear decisions remain separated and on screen from short-wide to narrow-portrait layouts', async () => {
  for (const [W, H] of sizes) {
    const r = review(12, W, H), visited = new Set(), before = JSON.stringify(r.store.profile);
    for (let page = 0; page < 12; page++) {
      r.draw();
      separated(r.ui, W, H);
      for (const control of r.ui.items) if (control.id.startsWith('find_')) visited.add(Number(control.id.slice(5)));
      const next = r.ui.items.find(item => item.id === 'finds_next');
      if (!next || next.disabled) break;
      await r.press('finds_next');
    }
    assert.deepEqual([...visited].sort((a, b) => a - b), Array.from({ length: 12 }, (_, i) => i));
    assert.equal(JSON.stringify(r.store.profile), before, 'browsing every page does not settle or sell loot');
  }
});

const ring = seed => ({ ...rollItem(mulberry32(seed), { slot: 'ring', hero: 'knight', minRarity: LEGENDARY }), identified: true });
test('comparison scroll buttons never cover each other or the decisions, even at minimum height', async () => {
  for (const [W, H] of sizes) {
    const r = review(1, W, H, ring(69));
    r.store.profile.gear.knight = { ring: ring(37) };
    r.store.profile.stash = Array(MAX_STASH).fill(common);
    await r.press('find_0');
    r.draw();
    separated(r.ui, W, H);
    for (const side of ['new', 'worn']) {
      const arrow = dir => r.ui.items.find(it => it.id === `claim_${side}_${dir}`);
      if (H < 200 && W < 240) assert.ok(arrow('down'), 'the narrow comparison scrolls');
      if (!arrow('down')) continue;
      await r.press(arrow('down').id);
      assert.ok(r.reveal.detailScroll[side] > 0);
      await r.press(arrow('up').id);
      assert.equal(r.reveal.detailScroll[side], 0);
    }
    await r.press('claim_stash');
    r.draw();
    assert.ok(r.ui.items.some(it => it.id === 'detail_page'));
    separated(r.ui, W, H);
    assert.equal(r.store.calls.length, 0, 'reading either card and opening storage never sells gear');
  }
});

test('selling valuable finds opens on Back and only an explicit confirmation settles the sale', async () => {
  const r = review(2, 228, 172, ring(69)), gold = r.store.profile.gold;
  await r.press('find_0');
  await r.press('claim_sell');
  r.draw();
  assert.equal(r.ui.focusId, 'detail_close');
  assert.match(r.reveal.claimDialog.actions[0].label, new RegExp(String(itemPrice(r.items[0]))));
  separated(r.ui, 228, 172);
  await r.press('detail_close');
  assert.equal(r.reveal.claimDialog, null);
  assert.equal(r.store.calls.length, 0);
  await r.press('claim_sell');
  await r.press('detail_sell');
  assert.equal(r.store.calls.length, 1);
  assert.equal(r.store.calls[0].action, 'sell');
  assert.equal(r.store.calls[0].index, 0);
  assert.equal(r.store.profile.gold, gold + itemPrice(r.items[0]));
});

test('review and quick sale on later pages act on the shown find and retain pending magic', async () => {
  const r = review();
  r.draw();
  while (!r.ui.items.some(item => item.id === 'find_4')) { await r.press('finds_next'); r.draw(); }
  const page = r.reveal.overviewPage;
  assert.ok(page > 0);
  assert.ok(r.ui.items.some(item => item.id === 'find_4'));
  assert.ok(!r.ui.items.some(item => item.id === 'quick_sell_4'), 'magical finds require review');
  await r.press('find_4');
  assert.equal(r.reveal.claim, 4);
  assert.equal(r.store.calls.length, 0, 'review itself does not commit a decision');
  await r.press('claim_back');
  assert.equal(r.reveal.overviewPage, page, 'return to the same page');
  r.draw();
  while (!r.ui.items.some(item => item.id === 'find_5')) { await r.press('finds_next'); r.draw(); }
  const gold = r.store.profile.gold;
  await r.press('quick_sell_5');
  assert.equal(r.store.calls.length, 1);
  assert.equal(r.store.calls[0].index, 5);
  assert.equal(r.store.profile.gold, gold + itemPrice(r.items[5]));
  assert.deepEqual(unpackSpoils(r.store.pendingReveal.claims).map(item => item.state),
    Array.from({ length: 12 }, (_, i) => i === 5 ? 'sold' : 'sealed'));
});

test('a save in progress disables review, sale and paging so a repeated input cannot sell twice', async () => {
  const r = review(12, 480, 270);
  let finish;
  r.store.resolveSpoil = decision => new Promise(resolve => {
    r.store.calls.push(decision);
    finish = () => { const result = resolveSpoil(r.store.profile, decision); r.store.profile = result.profile; resolve(result); };
  });
  await r.press('quick_sell_1');
  assert.equal(r.reveal.saving, true);
  r.draw();
  assert.ok(r.ui.items.every(item => item.disabled));
  await r.press('quick_sell_1');
  assert.equal(r.store.calls.length, 1);
  finish(); await Promise.resolve(); await Promise.resolve();
  assert.equal(r.reveal.saving, false);
  r.draw();
  assert.ok(r.ui.items.some(item => !item.disabled));
});

test('reviewing another class’s weapon focuses a usable keep action', () => {
  const r = review(1);
  Object.assign(r.reveal.claims[0].item, { slot: 'weapon', weaponType: 'bow' });
  r.reveal.openClaim(0);
  r.draw();
  assert.equal(r.ui.items.find(i => i.id === 'claim_equip').disabled, true);
  assert.equal(r.ui.focusId, 'claim_stash');
  assert.equal(r.store.calls.length, 0);
});

test('one press keeps every find from any page, preserves equipment and gold, and completes collection', async () => {
  const r = review(4), before = structuredClone(r.store.profile);
  r.draw();
  assert.equal(r.ui.focusId, 'finds_keep', 'safe default is keeping everything');
  while (r.ui.items.some(item => item.id === 'finds_next' && !item.disabled)) { await r.press('finds_next'); r.draw(); }
  await r.press('finds_keep');
  assert.deepEqual(r.store.calls, [{ id: before.lastRun.id, action: 'keep-all' }]);
  assert.deepEqual(r.store.profile.stash, r.items);
  assert.deepEqual(r.store.profile.gear, before.gear);
  assert.equal(r.store.profile.gold, before.gold);
  assert.equal(r.store.pendingReveal, null);
  assert.equal(r.reveal.collected, true);
  assert.equal(r.reveal.done, true);
});

test('single finds also open on keep-all, with optional review and a safe way back', async () => {
  const r = review(1);
  r.draw();
  assert.equal(r.ui.focusId, 'finds_keep');
  await r.press('find_0');
  assert.equal(r.reveal.overview, false);
  r.draw();
  assert.equal(r.ui.focusId, 'claim_stash');
  input.justDown.add('Escape');
  try { r.draw(); } finally { input.justDown.clear(); }
  assert.equal(r.reveal.overview, true);
  assert.equal(r.store.calls.length, 0);
});

test('leaving by button or Escape preserves all finds, and the same receipt reopens', async () => {
  for (const key of [false, true]) {
    const r = review(4), before = JSON.stringify(r.store.profile);
    r.draw();
    if (key) {
      input.justDown.add('Escape');
      try { r.draw(); } finally { input.justDown.clear(); }
    } else await r.press('finds_leave');
    assert.equal(r.reveal.deferred, true);
    assert.equal(r.reveal.done, undefined);
    assert.equal(JSON.stringify(r.store.profile), before);
    const reopened = new SpoilsReveal(r.reveal.app, r.store.pendingReveal);
    assert.equal(reopened.claims.filter(e => e.state === 'sealed').length, 4);
    assert.equal(r.store.calls.length, 0);
  }
});

// Every pending promise settled, the saves' awaits included.
const settle = () => new Promise(resolve => setImmediate(resolve));
// Keep every find one by one: the last decision drops the reveal to the RUN SPOILS reels, landed.
async function decideEvery(r) {
  for (let i = 0; i < r.items.length; i++) {
    await r.press(`find_${i}`);
    await r.press('claim_stash');
    await settle();
  }
  assert.equal(r.reveal.claim, -1);
  for (let frame = 0; frame < 3 && !r.ui.items.some(item => item.id === 'reveal_done'); frame++) r.draw();
  assert.ok(r.ui.items.some(item => item.id === 'reveal_done'));
}

test('the spoils reels offer a way out once confirming fails, keeping the receipt for the title', async () => {
  for (const key of [false, true]) {
    const r = review(2);
    await decideEvery(r);
    assert.ok(!r.ui.items.some(item => item.id === 'reveal_leave'), 'a page that saves fine keeps its one CONTINUE');
    const before = JSON.stringify(r.store.profile), id = r.store.pendingReveal.id;
    r.store.acknowledgeReveal = async () => false;
    await r.press('reveal_done');
    await settle();
    assert.equal(r.reveal.error, true);
    assert.equal(r.reveal.done, false);
    r.draw();
    assert.ok(r.ui.items.some(item => item.id === 'reveal_leave'));
    if (key) {
      input.justDown.add('Escape');
      try { r.draw(); } finally { input.justDown.clear(); }
    } else await r.press('reveal_leave');
    assert.equal(r.reveal.deferred, true);
    assert.equal(r.reveal.done, false);
    assert.equal(JSON.stringify(r.store.profile), before);
    assert.equal(r.store.pendingReveal.id, id);
  }
});

test('a confirmation still saving keeps the reels open whatever is pressed', async () => {
  const r = review(2);
  await decideEvery(r);
  const id = r.store.pendingReveal.id;
  r.store.acknowledgeReveal = async () => false;
  await r.press('reveal_done');
  await settle();
  let finish;
  r.store.acknowledgeReveal = () => new Promise(resolve => { finish = resolve; });
  await r.press('reveal_done');
  assert.equal(r.reveal.saving, true);
  r.draw();
  assert.ok(r.ui.items.every(item => item.disabled));
  await r.press('reveal_leave');
  input.justDown.add('Escape');
  try { r.draw(); } finally { input.justDown.clear(); }
  assert.equal(r.reveal.deferred, undefined);
  finish(false);
  await settle();
  assert.equal(r.reveal.saving, false);
  assert.equal(r.reveal.error, true);
  assert.equal(r.store.pendingReveal.id, id);
  await r.press('reveal_leave');
  assert.equal(r.reveal.deferred, true);
});

test('the failed reels’ buttons stay on screen and apart from wide to narrow layouts', async () => {
  for (const [W, H] of [[580, 216], [480, 270], [320, 240], [293, 633], [240, 210], [200, 200]]) {
    // A run whose finds were all settled in it: no claims, its reels on two pages, NEXT REEL to the
    // last, so the page arrows stand beside the two buttons.
    const items = Array.from({ length: 6 }, (_, i) => ({ ...(i % 2 ? common : magical), seed: i + 1 }));
    const ui = new UI(), store = { profile: defaultProfile(), acknowledgeReveal: async () => false };
    const reveal = new SpoilsReveal({ ui, store }, { id: makeRunId(), hero: 'knight', pending: true, reward: {},
      spoils: packSpoils(items.map(item => ({ item, state: 'stashed' }))) });
    const draw = () => reveal.draw(ctx, W, H, 1), ids = () => ui.items.map(item => item.id);
    const press = id => {
      draw(); ui.focus(id); input.justDown.add('Enter');
      try { draw(); } finally { input.justDown.clear(); }
    };
    // NEXT REEL once the first page lands, CONTINUE once the second does.
    for (let page = 0; page < 2; page++) {
      let frames = 0;
      do draw(); while (!ids().includes('reveal_done') && ++frames < 3);
      press('reveal_done');
    }
    await settle();
    assert.equal(reveal.error, true, `${W}x${H}: the confirmation failed`);
    draw();
    for (const id of ['reveal_prev', 'reveal_done', 'reveal_leave', 'reveal_next']) assert.ok(ids().includes(id), `${W}x${H}: ${id} is drawn`);
    for (const control of ui.items) {
      assert.ok(control.x >= 0 && control.y >= 0 && control.x + control.w <= W && control.y + control.h <= H,
        `${W}x${H}: ${control.id} is inside the viewport`);
    }
    for (const [i, a] of ui.items.entries()) for (const b of ui.items.slice(i + 1)) {
      const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
      assert.equal(overlap, false, `${W}x${H}: ${a.id} and ${b.id} remain separate targets`);
    }
    press('reveal_leave');
    assert.equal(reveal.deferred, true);
  }
});

test('keep-all locks every action while saving and a failed save can be retried', async () => {
  const r = review(4), before = JSON.stringify(r.store.profile);
  let finish;
  const save = r.store.resolveSpoil.bind(r.store);
  r.store.resolveSpoil = () => new Promise(resolve => { finish = resolve; });
  await r.press('finds_keep');
  assert.equal(r.reveal.saving, true);
  r.draw();
  assert.ok(r.ui.items.every(item => item.disabled));
  await r.press('finds_leave');
  input.justDown.add('Escape');
  try { r.draw(); } finally { input.justDown.clear(); }
  assert.equal(r.reveal.deferred, undefined);
  finish({ ok: false, error: 'Could not save. Try again.' });
  await Promise.resolve(); await Promise.resolve();
  assert.equal(JSON.stringify(r.store.profile), before);
  assert.equal(r.reveal.done, undefined);
  assert.match(r.reveal.claimError, /Could not save/);
  r.store.resolveSpoil = save;
  await r.press('finds_keep');
  assert.equal(r.reveal.done, true);
});

test('not enough inventory space opens management and never sells a new find automatically', async () => {
  const r = review(4), before = JSON.stringify(r.store.profile.lastRun);
  r.store.profile.stash = Array.from({ length: MAX_STASH - 2 }, (_, seed) => ({ ...common, seed: seed + 100 }));
  await r.press('finds_keep');
  assert.equal(r.reveal.claimDialog.title, `Inventory ${MAX_STASH - 2}/${MAX_STASH}`);
  assert.match(r.reveal.claimDialog.lines[0], /Free 2 inventory slots/);
  assert.equal(JSON.stringify(r.store.profile.lastRun), before);
  assert.equal(r.store.calls.length, 0);
  await r.press('detail_0');
  await r.press('detail_sell');
  assert.match(r.reveal.claimDialog.lines[0], /Free 1 inventory slot/);
  await r.press('detail_0');
  await r.press('detail_sell');
  assert.equal(r.reveal.claimDialog, null);
  await r.press('finds_keep');
  assert.equal(r.reveal.collected, true);
  assert.equal(r.store.profile.stash.length, MAX_STASH);
  assert.deepEqual(r.store.profile.stash.slice(-4), r.items);
});

test('a failed inventory sale explains the failure even when there is room for some finds', async () => {
  const r = review(4);
  r.store.profile.stash = Array.from({ length: MAX_STASH - 2 }, (_, seed) => ({ ...common, seed: seed + 100 }));
  r.store.manageInventory = async () => ({ ok: false, error: 'Could not save. Try again.' });
  await r.press('finds_keep');
  await r.press('detail_0');
  await r.press('detail_sell');
  assert.match(r.reveal.claimDialog.lines[0], /Could not save/);
  assert.equal(r.store.profile.stash.length, MAX_STASH - 2);
  assert.equal(r.store.calls.length, 0);
});

test('a newer receipt from another tab leaves stale collection without touching its gear', async () => {
  const r = review(4), newer = review(2).store.profile;
  r.store.resolveSpoil = async () => {
    r.store.profile = newer;
    return { ok: false, error: 'That run receipt is unavailable' };
  };
  await r.press('finds_keep');
  assert.equal(r.reveal.deferred, true);
  assert.equal(r.reveal.collected, undefined);
  assert.equal(r.store.profile, newer);
  assert.equal(unpackSpoils(r.store.pendingReveal.claims).length, 2);
});

test('recovered spoils return to the village after collection or to the title when deferred', async () => {
  for (const collect of [true, false]) {
    const r = review(4), app = r.reveal.app;
    app.choice = { hero: 'ranger' };
    app.scene = { draw() {} };
    app.go = (name, params) => { app.went = { name, params }; };
    const screen = new SpoilsScreen();
    screen.enter(app);
    await Promise.resolve();
    assert.ok(screen.reveal);
    if (collect) await screen.reveal.keepAll();
    else screen.reveal.defer();
    screen.draw(ctx, 480, 270, 1);
    assert.equal(app.went.name, collect ? 'village' : 'title');
    assert.deepEqual(app.went.params, collect ? { again: true, atGate: true } : { focus: 'spoils' });
    if (collect) assert.equal(app.choice.hero, 'knight');
  }
});
