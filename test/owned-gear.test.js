// The rules every screen shares for gear the player owns (shared/items.js): why a hero cannot put a
// piece on, the faint icon of an empty slot, and the words of the identify and sell buttons; and the
// village's chest (ui/village-trade.js), which answers by them.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { mulberry32 } from '../public/js/engine/util.js';
import { LEGENDARY, WEAR_WHY, rollItem, itemPrice, slotIcon, wearRefusal, identifyLabel, sellLabel } from '../public/js/shared/items.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { VillageTrade } from '../public/js/ui/village-trade.js';

// An identified legendary.
const legend = (k, slot, o = {}) => ({ ...rollItem(mulberry32(k), { slot, minRarity: LEGENDARY }), identified: true, ...o });

test('a piece is refused for the other fighting style or for an identified power worn in another slot, and only then', () => {
  const amulet = legend(5, 'amulet'), ring = legend(6, 'ring', { power: amulet.power });
  const bow = rollItem(mulberry32(7), { slot: 'weapon', hero: 'archer' });
  assert.equal(bow.weaponType, 'ranged');
  assert.equal(wearRefusal({}, bow, 'knight'), WEAR_WHY.fit);
  assert.equal(wearRefusal({}, bow, 'archer'), null);
  assert.equal(wearRefusal({ amulet }, ring, 'knight'), WEAR_WHY.power);
  assert.equal(wearRefusal({ amulet }, { ...ring, identified: false }, 'knight'), null, 'a sealed power is not known yet');
  assert.equal(wearRefusal({ ring: legend(8, 'ring', { power: amulet.power }) }, ring, 'knight'), null, 'the piece it replaces does not count');
  assert.equal(wearRefusal(undefined, ring, 'knight'), null, 'a hero with nothing worn');
});

test('an empty slot shows what would go there, a bow in a ranged hero\'s weapon slot', () => {
  assert.equal(slotIcon('weapon', 'archer'), 'g_bow');
  assert.equal(slotIcon('weapon', 'knight'), 'g_weapon');
  assert.equal(slotIcon('helm', 'archer'), 'g_helm');
});

test('identify and sell read alike on every screen', () => {
  const ring = legend(6, 'ring');
  assert.equal(identifyLabel(30), 'IDENTIFY · 30');
  assert.equal(sellLabel(ring), 'SELL · ' + itemPrice(ring));
});

test('the village chest greys EQUIP NOW by the same rule and shows a ranged hero a bow in his empty weapon slot', () => {
  const p = defaultProfile();
  p.heroes = ['knight', 'archer'];
  const amulet = legend(5, 'amulet'), ring = legend(6, 'ring', { power: amulet.power });
  p.gear.knight = { amulet };
  p.stash = [ring];
  const app = { store: { profile: p } }, knight = new VillageTrade(app, 'knight');
  const equip = knight.sheet({ stash: 0 }).actions.find((a) => a.id === 'wearFrom');
  assert.deepEqual([equip.disabled, equip.why], [true, WEAR_WHY.power]);
  const ghost = (trade) => trade.cells('stash', 'stash')[0].find((c) => c.key === 'wweapon').icon;
  assert.equal(ghost(knight), 'g_weapon');
  assert.equal(ghost(new VillageTrade(app, 'archer')), 'g_bow');
});
