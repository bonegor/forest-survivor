import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { HeroScreen } from '../public/js/ui/hero-selection.js';
import { MenuDialog } from '../public/js/ui/menu-dialog.js';
import { input } from '../public/js/engine/input.js';
import { UI } from '../public/js/ui/ui.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { SLOTS, LEGENDARY, WEAR_WHY, rollItem, itemPrice, sellLabel } from '../public/js/shared/items.js';
import { defaultProfile, FEAT, MAX_STASH, manageInventory } from '../public/js/shared/profile.js';
import { HeroShowcase } from '../public/js/ui/hero-showcase.js';

const ctx = document.createElement('canvas').getContext('2d');
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function camp({ worn = {}, stash = 0 } = {}) {
  const profile = defaultProfile();
  profile.heroes = ['knight', 'archer'];
  profile.gold = 200;
  profile.gear.knight = worn;
  for (let i = 0; i < stash; i++) profile.stash.push(rollItem(mulberry32(100 + i), { slot: SLOTS[i % SLOTS.length], hero: 'knight' }));
  const ui = new UI(), app = { ui, store: { profile }, settings: {}, choice: { hero: 'knight' }, scene: { draw() {} } };
  const screen = new HeroScreen();
  screen.enter(app);
  ui.focusId = 'h_knight';
  return { screen, ui, profile };
}
function frame(screen, W = 640, H = 360, key) {
  if (key) input.justDown.add(key);
  try { screen.draw(ctx, W, H, 0.3); } finally { input.endFrame(); }
}
const twoWorn = () => ({ helm: rollItem(mulberry32(1), { slot: 'helm' }), ring: rollItem(mulberry32(49), { slot: 'ring' }) });
// An identified legendary.
const legend = (k, slot, o = {}) => ({ ...rollItem(mulberry32(k), { slot, minRarity: LEGENDARY }), identified: true, ...o });
// The screen's store answering manageInventory as the save does, each decision kept.
function saving(screen) {
  const store = screen.app.store;
  store.calls = [];
  store.manageInventory = async function (decision) {
    this.calls.push(decision);
    const result = manageInventory(this.profile, decision);
    this.profile = result.profile;
    return result;
  };
  return store;
}

test('Equipment and Inventory lay their item cells and buttons out on screen, apart, from desktop to the smallest phone', () => {
  input.mouse.x = input.mouse.y = -1;
  for (const [W, H] of [[640, 360], [480, 270], [320, 240], [240, 210], [580, 180], [228, 172]]) {
    const { screen, ui } = camp({ worn: twoWorn(), stash: MAX_STASH });
    for (const open of [() => screen.equipment('knight'), () => screen.inventory('knight')]) {
      open();
      frame(screen, W, H);
      frame(screen, W, H);
      assert.ok(ui.items.length > 2);
      for (const [i, a] of ui.items.entries()) {
        assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= W && a.y + a.h <= H, `${W}x${H} ${screen.dialog.title}: ${a.id} on screen`);
        for (const b of ui.items.slice(i + 1)) assert.equal(overlap(a, b), false, `${W}x${H} ${screen.dialog.title}: ${a.id} and ${b.id} apart`);
      }
    }
  }
});

test('a full inventory shows all twelve items in one dialog, with no paging', () => {
  const { screen, ui } = camp({ stash: MAX_STASH });
  screen.inventory('knight');
  frame(screen);
  frame(screen);
  const ids = ui.items.map(item => item.id);
  assert.deepEqual(ids.filter(id => /^detail_\d+$/.test(id)), Array.from({ length: MAX_STASH }, (_, i) => `detail_${i}`));
  assert.ok(!ids.includes('detail_page'));
  assert.equal(ui.focusId, 'detail_0', 'opens on the first item, not BACK');
  // The focused cell's lines lead the text.
  ui.focusId = 'detail_3';
  frame(screen);
  assert.equal(screen.dialog.cell.id, '3');
});

test('gear dialogs open on the useful button, and never on a spend, a sale or just after a reveal', async () => {
  const empty = camp({ stash: 1 });
  empty.screen.equipment('knight');
  assert.equal(empty.ui.pending, 'detail_inventory', 'nothing worn: the inventory');
  const worn = camp({ worn: { ring: rollItem(mulberry32(49), { slot: 'ring' }), boots: rollItem(mulberry32(4), { slot: 'boots' }) }, stash: 3 });
  const { screen, ui, profile } = worn;
  screen.equipment('knight');
  assert.equal(ui.pending, 'detail_boots', 'the first worn slot');
  screen.inspectOwned('knight', 'stash', { item: profile.stash[0], index: 0 });
  assert.equal(ui.pending, 'detail_equip');
  screen.inspectOwned('knight', 'gear', { item: profile.gear.knight.ring, slot: 'ring' });
  assert.equal(ui.pending, 'detail_compare', 'a worn item: its stats, never MOVE TO INVENTORY');
  screen.equipment('knight');
  assert.equal(ui.pending, 'detail_ring', 'back in Equipment, on the slot last looked at');
  screen.inspectOwned('knight', 'stash', { item: profile.stash[0], index: 0 }, { revealed: true });
  assert.equal(ui.pending, 'detail_close', 'a fast second Enter after a reveal does nothing');
  screen.inspectOwned('knight', 'stash', { item: profile.stash[0], index: 0 }, { error: 'Inventory changed.' });
  assert.equal(ui.pending, 'detail_close');
  const bow = rollItem(mulberry32(7), { slot: 'weapon', hero: 'archer' });
  screen.inspectOwned('knight', 'stash', { item: bow, index: 0 });
  assert.equal(ui.pending, 'detail_close', 'a weapon of the other style offers no EQUIP');
  // Transfers: the choosing steps open on the first choice, the step that moves the item on BACK.
  profile.feats = { knight: 2 };
  screen.transferSlots('knight');
  assert.equal(ui.pending, 'detail_boots');
  screen.transferRecipients('knight', 'ring');
  assert.equal(ui.pending, 'detail_archer');
  screen.confirmTransfer('knight', 'archer', 'ring');
  assert.equal(screen.dialog.title, 'Confirm transfer');
  assert.equal(ui.pending, 'detail_close', 'a transfer is never confirmed by default');
});

test('a slot cell opens the item, and BACK from it returns to the slots', () => {
  input.mouse.x = input.mouse.y = -1;
  const { screen, ui } = camp({ worn: twoWorn() });
  screen.equipment('knight');
  frame(screen);
  assert.equal(screen.dialog.title, 'Equipment');
  assert.equal(ui.focusId, 'detail_helm');
  assert.equal(screen.dialog.cell.id, 'helm');
  frame(screen, 640, 360, 'Enter');
  assert.equal(screen.dialog.title, 'Inspect item');
  frame(screen, 640, 360, 'Escape');
  assert.equal(screen.dialog.title, 'Equipment');
  frame(screen);
  assert.equal(ui.focusId, 'detail_helm');
  // An empty slot with nothing stored for it does nothing.
  assert.ok(ui.items.find(item => item.id === 'detail_boots').disabled);
  frame(screen, 640, 360, 'Escape');
  assert.equal(screen.dialog, null);
  frame(screen);
  assert.equal(ui.focusId, 'equipment', 'back on the GEAR button');
});

// Inspect item is compact, as the village's item sheet is: at the 480x270 embed size a worn
// legendary is told whole, its power and its sale line with its stats, not scroll steps down.
test('Inspect item lays its lines out compact, so a legendary is told whole at the embed size', () => {
  input.mouse.x = input.mouse.y = -1;
  const helm = legend(1, 'helm');
  const { screen } = camp({ worn: { helm } });
  screen.inspectOwned('knight', 'gear', { item: helm, slot: 'helm' });
  assert.equal(screen.dialog.title, 'Inspect item');
  assert.equal(screen.dialog.compact, true);
  assert.ok(helm.power && screen.dialog.lines.length >= 8, 'a legendary of many lines');
  frame(screen, 480, 270);
  frame(screen, 480, 270, 'PageDown');
  assert.ok(screen.dialog.scroll < 10, `less than a row below the fold (${screen.dialog.scroll} px)`);
  screen.inspectOwned('knight', 'gear', { item: helm, slot: 'helm' }, { revealed: true });
  assert.equal(screen.dialog.title, 'Magic revealed');
  assert.equal(screen.dialog.compact, true, 'and as its magic is revealed');
});

test('a dialog without options lays its lines out as before, a blank row after each', () => {
  const lines = Array.from({ length: 8 }, (_, i) => `Line ${i + 1}`);
  const closeY = dialog => {
    const ui = new UI();
    dialog.draw(ctx, ui, 640, 360, 1);
    return ui.items.find(item => item.id === 'detail_close').y;
  };
  // 16 rows of 10, BACK's foot 33 and 22 more: 215 high, centred at 73, BACK at 73 + 215 - 33 + 3.
  assert.equal(closeY(new MenuDialog('Plain', lines)), 258);
  // Compact: 8 rows, 135 high, centred at 113.
  assert.equal(closeY(new MenuDialog('Compact', lines, [], { compact: true })), 218);
});

test('a transfer leaves the EQUIPPED STATS of the gear the hero still wears', async () => {
  input.mouse.x = input.mouse.y = -1;
  const ring = { ...rollItem(mulberry32(49), { slot: 'ring' }), identified: true };
  const { screen } = camp({ worn: { ring } });
  const store = saving(screen);
  store.profile.feats = { knight: FEAT.dungeon };
  const stats = player => { const { maxHp, armor, might, crit, luck, cooldown, regen } = player; return { maxHp, armor, might, crit, luck, cooldown, regen }; };
  frame(screen);
  const worn = stats(screen.preview.game.player);
  screen.confirmTransfer('knight', 'archer', 'ring');
  await screen.dialogAction('confirm');
  assert.equal(screen.dialog.title, 'Transfer complete');
  assert.deepEqual(store.profile.gear, { archer: { ring } });
  assert.deepEqual(store.profile.stash, []);
  screen.dialog = null;
  frame(screen);
  const bare = stats(new HeroShowcase('knight', store.profile, {}).game.player);
  assert.notDeepEqual(worn, bare, 'the ring counted while worn');
  assert.deepEqual(stats(screen.preview.game.player), bare, 'and no longer once handed over');
});

test('the Equipment dialog tells how gear moves between heroes, and the Quartermaster opens TRANSFER GEAR', () => {
  const { screen, profile } = camp({ worn: twoWorn() });
  screen.equipment('knight');
  assert.ok(screen.dialog.lines.some(l => typeof l === 'string' && l.startsWith('Move worn gear to the inventory to give it to another hero.')));
  assert.equal(screen.dialog.actions.find(a => a.id === 'transfer').disabled, true);
  profile.feats = { knight: FEAT.dungeon };
  screen.equipment('knight');
  assert.ok(screen.dialog.lines.some(l => typeof l === 'string' && l.startsWith('Quartermaster earned.')));
  assert.equal(screen.dialog.actions.find(a => a.id === 'transfer').disabled, false);
});

test("TRANSFER GEAR is the inventory's two steps, with its checks and words", async () => {
  const ring = legend(6, 'ring'), plain = rollItem(mulberry32(50), { slot: 'ring' });
  // The recipient's own ring goes to the inventory: MOVE TO INVENTORY, then EQUIP NOW on him.
  const swap = camp({ worn: { ring } });
  const store = saving(swap.screen);
  store.profile.gear.archer = { ring: plain };
  swap.screen.confirmTransfer('knight', 'archer', 'ring');
  assert.ok(swap.screen.dialog.lines.some(l => l.endsWith('goes to the inventory.')));
  await swap.screen.dialogAction('confirm');
  assert.equal(swap.screen.dialog.title, 'Transfer complete');
  assert.deepEqual(store.calls.map(c => [c.hero, c.source, c.action]), [['knight', 'gear', 'stash'], ['archer', 'stash', 'equip']]);
  assert.deepEqual(store.profile.gear, { archer: { ring } });
  assert.deepEqual(store.profile.stash, [plain]);

  // A recipient who already wears the power is refused in the inventory's words.
  const dup = camp({ worn: { ring } });
  dup.profile.gear.archer = { amulet: legend(5, 'amulet', { power: ring.power }) };
  dup.screen.transferRecipients('knight', 'ring');
  assert.equal(dup.screen.dialog.actions.find(a => a.id === 'archer').disabled, true);
  assert.ok(dup.screen.dialog.lines.some(l => l.endsWith(WEAR_WHY.power)));

  // The recipient's gear changed after the confirmation: the second step is refused, the piece kept.
  const stale = camp({ worn: { ring } });
  const staleStore = saving(stale.screen);
  stale.screen.confirmTransfer('knight', 'archer', 'ring');
  staleStore.profile.gearRev.archer = 3;
  await stale.screen.dialogAction('confirm');
  assert.equal(stale.screen.dialog.title, 'Transfer unavailable');
  assert.equal(stale.screen.dialog.lines[0], 'Inventory changed. Review the item again.');
  assert.ok(stale.screen.dialog.lines[1].endsWith('waits in the inventory.'));
  assert.deepEqual(staleStore.profile.stash, [ring]);
  assert.equal(staleStore.profile.gear.archer, undefined);

  // With no free cell to pass through, the button says room is needed and moves nothing.
  const full = camp({ worn: { ring }, stash: MAX_STASH });
  const fullStore = saving(full.screen);
  full.screen.transferSlots('knight');
  assert.equal(full.screen.dialog.title, 'Transfer gear');
  assert.deepEqual(full.screen.dialog.actions, []);
  assert.ok(full.screen.dialog.lines.some(l => l.includes('needs one free cell')));
  full.screen.dialogAction('close');
  assert.equal(full.screen.dialog.title, 'Equipment');
  assert.deepEqual(fullStore.calls, []);
});

test('a stored legendary whose power the hero already wears offers no EQUIP and says why, and fits no empty slot', () => {
  const amulet = legend(5, 'amulet'), ring = legend(6, 'ring', { power: amulet.power });
  const { screen, ui, profile } = camp({ worn: { amulet } });
  profile.stash.push(ring);
  screen.inspectOwned('knight', 'stash', { item: ring, index: 0 });
  assert.equal(screen.dialog.actions.find(a => a.id === 'equip').disabled, true);
  assert.ok(screen.dialog.lines.includes(WEAR_WHY.power));
  assert.equal(ui.pending, 'detail_close', 'the focus does not start on a greyed EQUIP');
  screen.inventory('knight');
  assert.equal(screen.dialog.cells[0].dim, true);
  assert.ok(screen.dialog.cells[0].lines.includes(WEAR_WHY.power));
  screen.equipment('knight');
  assert.equal(screen.dialog.cells.find(c => c.id === 'ring').disabled, true, 'the empty ring slot counts no stored item that fits it');
});

test('a weapon of the other fighting style is refused in the same words as the village', () => {
  const bow = rollItem(mulberry32(7), { slot: 'weapon', hero: 'archer' });
  const { screen } = camp({ worn: { weapon: bow } });
  screen.equipment('knight');
  assert.ok(screen.dialog.cells.find(c => c.id === 'weapon').lines.some(l => l.text === WEAR_WHY.fit));
  screen.inspectOwned('knight', 'gear', { item: bow, slot: 'weapon' });
  assert.ok(screen.dialog.lines.includes(WEAR_WHY.fit));
});

test('an empty weapon slot shows a ranged hero a bow and a melee hero a sword', () => {
  const { screen } = camp();
  screen.equipment('archer');
  assert.equal(screen.dialog.cells.find(c => c.id === 'weapon').icon, 'g_bow');
  screen.equipment('knight');
  assert.equal(screen.dialog.cells.find(c => c.id === 'weapon').icon, 'g_weapon');
});

test('SELL asks twice: the first press arms it, a focus moved off disarms it, the second press sells', async () => {
  input.mouse.x = input.mouse.y = -1;
  const { screen, ui } = camp({ stash: 2 });
  const store = saving(screen), item = store.profile.stash[0], gold = store.profile.gold;
  const sell = () => screen.dialog.actions.find(a => a.id === 'sell');
  screen.inspectOwned('knight', 'stash', { item, index: 0 });
  assert.equal(sell().label, sellLabel(item));
  await screen.dialogAction('sell');
  assert.equal(store.calls.length, 0, 'the first press sells nothing');
  assert.equal(sell().label, 'SURE? ' + sellLabel(item));
  assert.equal(ui.pending, 'detail_sell', 'armed, SELL holds the focus for the press that confirms it');
  frame(screen);
  ui.focusId = 'detail_compare';
  frame(screen);
  assert.equal(sell().label, sellLabel(item), 'disarmed once the focus leaves it');
  await screen.dialogAction('sell');
  assert.equal(store.calls.length, 0, 'disarmed, a press only arms it again');
  await screen.dialogAction('sell');
  assert.equal(store.calls.length, 1);
  assert.equal(store.calls[0].action, 'sell');
  assert.equal(store.calls[0].expectedStashSize, 2, 'a stored piece is sold by the stash the screen saw');
  assert.equal(store.profile.stash.length, 1);
  assert.equal(store.profile.gold, gold + itemPrice(item));
  assert.match(screen.dialog.title, /^Inventory/);
});
