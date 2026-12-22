import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { villageShelf } from '../public/js/shared/trade.js';
import { VillageTrade } from '../public/js/ui/village-trade.js';
import { armoryLine, elitePreparation, rankPreview, recommendedArmoryRank } from '../public/js/ui/armory-offer.js';
import { woundLines } from '../public/js/ui/results.js';
import { buyUpgrade, refundUpgrades, openEverything, villageTrade, defaultProfile, UPGRADES, upgradeCost } from '../public/js/shared/profile.js';

function merchant(suggested, funds = 500) {
  const store = {
    profile: { ...defaultProfile(), gold: funds },
    calls: 0,
    buy(id, rank) {
      this.calls++;
      const r = buyUpgrade(this.profile, id, rank);
      if (r.ok) this.profile = r.profile;
      return r.ok;
    },
  };
  return { store, m: new VillageTrade({ store }, 'knight', suggested) };
}

test('a first purchase shows actual gains and the missing gold, even before filling any slot', () => {
  const { m } = merchant(null, 0);
  const wares = m.cells('nanni', 'buy')[0];
  const armor = wares[1], bow = wares[7];
  assert.equal(armor.pane.why, `Need ${armor.price} more gold.`);
  assert.ok(armor.pane.lines.some(l => /Armor 1 → [2-9]/.test(l.text) && l.color === '#9ee562'));
  assert.match(bow.pane.why, /does not fit.*more gold/);
  assert.ok(bow.pane.lines.every(l => !l.text.includes(' → ')));
});

test('preparing for a crowded opening uses actual revives and follows through to the debrief', () => {
  const { store, m } = merchant(null, 2200), p = store.profile;
  const start = elitePreparation(p, 'knight');
  assert.equal(start.revives, 0);
  assert.equal(start.armor, 1);
  assert.equal(start.name, 'Second Wind I');
  assert.equal(start.cost, upgradeCost('revival', 0));
  const fall = { hero: 'knight', mode: 'ranked', died: true, time: 12 };
  assert.equal(recommendedArmoryRank(p, fall).id, 'revival');
  assert.equal(recommendedArmoryRank(p, { ...fall, mode: 's15', diff: 'hard' }).id, 'revival');
  const withRank = buyUpgrade(p, 'revival').profile;
  assert.equal(elitePreparation(withRank, 'knight').revives, 1);
  assert.equal(recommendedArmoryRank(withRank, fall).id, 'armor');
  assert.equal(recommendedArmoryRank({ ...p, gold: 130 }, fall).id, 'armor', 'follows through on a rank the player can buy');
  assert.equal(recommendedArmoryRank(p, { ...fall, mode: 's15', diff: 'easy' }).id, 'arsenal');
  const armor = { ...m.shelf()[1].item, base: { armor: 2 }, stats: {} };
  const wearing = { ...p, gear: { knight: { armor } } };
  assert.equal(elitePreparation(wearing, 'knight').armor, 3);
  const undying = { ...armor, identified: true, power: 'undying' };
  const raised = { ...p, gear: { knight: { armor: undying } } };
  assert.equal(elitePreparation(raised, 'knight').revives, 1);
  assert.equal(recommendedArmoryRank(raised, fall).id, 'armor');
  assert.equal(rankPreview(raised, 'knight', 'revival'), 'Revives 1 → 2');
  const capped = { ...p, up: Object.fromEntries(UPGRADES.map(u => [u.id, u.max])) };
  assert.equal(elitePreparation(capped, 'knight').name, undefined);
  assert.equal(recommendedArmoryRank(capped, fall), null);
});

test('a protected hero prepares for Elite with Echo while cheaper ranks still matter on a budget', () => {
  const fall = { hero: 'mage', mode: 'ranked', died: true, time: 23 };
  const p = { ...defaultProfile(), gold: 1250, up: { armor: 4, revival: 1 } };
  assert.equal(elitePreparation(p, fall.hero).name, 'Echo I');
  assert.equal(recommendedArmoryRank(p, fall).id, 'echo');
  const tight = { ...p, gold: 90 };
  assert.equal(elitePreparation(tight, fall.hero).name, 'Vitality I');
  assert.equal(recommendedArmoryRank(tight, fall).id, 'vitality');
  const bought = buyUpgrade(p, 'echo');
  assert.ok(bought.ok);
  assert.ok(!elitePreparation(bought.profile, fall.hero).order.includes('echo'));
});

test('Iron keeps Armor out of preparation, injury tips and post-run spending advice', () => {
  const fall = { hero: 'knight', mode: 's15', diff: 'hard', died: true, time: 9, oaths: ['iron'],
    stats: { damageTaken: 100, wounds: { Rat: 100 }, fromMobs: 100, fromShots: 0, fromBoss: 0 } };
  const p = { ...defaultProfile(), gold: 500, up: { revival: 1 } };
  const prep = elitePreparation(p, fall.hero, fall.oaths);
  assert.equal(prep.armor, 0);
  assert.ok(!prep.order.includes('armor'));
  assert.equal(prep.name, 'Vitality I');
  for (const time of [9, 180]) {
    const pick = recommendedArmoryRank(p, { ...fall, time });
    assert.equal(pick.id, 'vitality');
    assert.ok(buyUpgrade(p, pick.id).ok);
  }
  assert.match(woundLines(fall)[1][0], /Vitality/);
  assert.doesNotMatch(woundLines(fall)[1][0], /Armor/);
  assert.equal(recommendedArmoryRank(p, { ...fall, oaths: [] }).id, 'armor');
  const nearly = { ...p, up: Object.fromEntries(UPGRADES.filter(u => u.id !== 'armor' && !u.lock).map(u => [u.id, u.max])) };
  const pick = recommendedArmoryRank(nearly, fall);
  assert.equal(pick, null, 'only a blocked rank and locked relic remain');
  assert.match(armoryLine(nearly, pick), /Iron/);
});

test('the last locked rank still gives its unlock condition after all available purchases', () => {
  const p = defaultProfile();
  p.up = Object.fromEntries(UPGRADES.filter(u => !u.lock).map(u => [u.id, u.max]));
  assert.equal(recommendedArmoryRank(p), null);
  assert.match(armoryLine(p, null, 'knight'), /Phoenix Heart.*Evolve Knight's Longsword/);
  openEverything(p);
  delete p.up.phoenix;
  assert.equal(recommendedArmoryRank(p).id, 'phoenix');
  assert.match(armoryLine(p), /gold for Phoenix Heart/);
});

test('with ranks bought, Elite and results point to a wearable empty slot at the real price', () => {
  const p = openEverything(defaultProfile());
  p.up = Object.fromEntries(UPGRADES.map(u => [u.id, u.max]));
  p.heroes.push('archer');
  p.runs = 24;
  p.best.time = 900;
  p.gold = 500;
  const shelf = villageShelf(p);
  const gloves = shelf.find(w => w.item.slot === 'gloves');
  const offer = armoryLine(p, null, 'knight');
  assert.equal(offer, `Gear 0/8 · Gloves at Trade · ${gloves.price} gold`);
  assert.equal(elitePreparation(p, 'knight').gear, offer);
  assert.equal(elitePreparation(p, 'knight', ['iron']).gear, null);
  const r = villageTrade(p, { action: 'buy', hero: 'knight', cell: gloves.kind,
    expected: gloves.item, expectedCost: gloves.price, expectedGearRev: 0, to: 'wear' });
  assert.ok(r.ok);
  const owned = r.profile;
  const next = armoryLine(owned, null, 'knight');
  assert.match(next, /^Gear 1\/8/);
  assert.equal(villageShelf(owned).find(w => w.kind === gloves.kind).sold, true);
  assert.doesNotMatch(armoryLine(owned, null, 'archer'), /Gloves/, 'the Knight owns that pair');
  assert.doesNotMatch(next, /Gloves/);
  // A bow won't fit this hero. A usable piece in the stash saves a purchase.
  const bow = shelf.find(w => w.item.weaponType === 'ranged').item;
  const boots = shelf.find(w => w.item.slot === 'boots').item;
  owned.stash.push(bow);
  assert.equal(armoryLine(owned, null, 'knight'), next);
  owned.stash.push(boots);
  assert.equal(armoryLine(owned, null, 'knight'), 'Gear 1/8 · Boots ready in Inventory');
  assert.equal(armoryLine(owned, null, 'archer'), 'Gear 0/8 · Weapon ready in Inventory');
  owned.stash = [];
  for (const { item } of shelf) if (item !== bow) owned.gear.knight[item.slot] = item;
  assert.equal(armoryLine(owned, null, 'knight'), 'The Armory is complete');
});

test('the market flags lost stats and treats a shorter cooldown as an improvement', () => {
  const { store, m } = merchant();
  const item = { ...m.shelf()[1].item, base: { armor: 1 }, stats: { cooldown: 4 } };
  const worn = { ...item, base: { armor: 2 }, stats: {} };
  const inspect = () => m.compare(item);
  assert.ok(inspect().some(l => l.text === 'Armor 1 → 2'));
  store.profile = { ...store.profile, gear: { knight: { armor: worn } } };
  assert.ok(inspect().some(l => l.text === 'Armor 3 → 2' && l.color === '#f6757a'));
  assert.ok(inspect().some(l => l.text.includes('Cooldown multiplier') && l.color === '#9ee562'));
  assert.deepEqual(m.compare(worn), []);
});

test('the debrief, market and forge agree on a lasting upgrade for a dangerous wave', async () => {
  const reason = { died: true, stats: { damageTaken: 100, wounds: { Rat: 100 }, fromMobs: 100, fromShots: 0, fromBoss: 0 } };
  const id = recommendedArmoryRank({ ...defaultProfile(), gold: 500 }, reason).id;
  assert.equal(id, 'armor');
  const { store, m } = merchant(id);
  const items = () => m.cells('nanni', 'upgrades')[0];
  const order = items().map(row => row.key);
  assert.equal(new Set(order).size, 9);
  const offer = items()[0];
  assert.equal(offer.price, upgradeCost(id, 0));
  assert.equal(m.returnTip().key, offer.ref.upgrade);
  assert.match(offer.pane.lines[1].text, /Knight · Armor 1 → 2/);
  assert.ok(m.act(offer.ref, 'upgrade').pending);
  assert.ok(m.act(offer.ref, 'upgrade').pending);
  await m.job;
  assert.ok(m.take().ok);
  assert.equal(m.take(), null);
  assert.equal(store.calls, 1);
  assert.equal(store.profile.gold, 500 - offer.price);
  assert.equal(store.profile.up.armor, 1);
  assert.deepEqual(items().map(row => row.key), order, 'same rows after the purchase');
  assert.equal(items()[0].price, upgradeCost(id, 1));
  assert.match(items()[0].pane.lines[1].text, /Armor 2 → 3/);
  assert.equal(m.act(offer.ref, 'upgrade').ok, false);
  assert.equal(m.busy, false, 'a stale rank never reaches the store');
  assert.equal(buyUpgrade(store.profile, 'armor', 0).ok, false, 'the store checks too');
  const refund = refundUpgrades(store.profile);
  assert.equal(refund.profile.gold, 500);
  assert.ok(!refund.profile.up.armor);
});

test('the rank shelf handles a full inventory, low funds, max ranks, failed saves and locked relics', async () => {
  const { store, m } = merchant('might', 75);
  store.profile.stash = Array(12).fill(null);
  const items = () => m.cells('nanni', 'upgrades')[0];
  assert.ok(!items().some(r => r.ref.upgrade === 'phoenix'));
  const armor = items().find(row => row.ref.upgrade === 'armor');
  assert.match(m.act(armor.ref, 'upgrade').why, /50 more gold/);
  store.buy = async () => { throw Error('offline'); };
  const ref = items()[0].ref;
  assert.ok(m.act(ref, 'upgrade').pending);
  await m.job;
  assert.match(m.take().why, /save/);
  assert.equal(store.profile.gold, 75);
  assert.equal(store.profile.up.might || 0, 0);
  store.profile = { ...defaultProfile(), up: { might: 8 } };
  assert.ok(items()[0].sold);
  assert.equal(items()[0].price, null);
  assert.deepEqual(m.sheet(items()[0].ref).actions, []);
});

test('rank effects preview the real class, rounding and level-one slots for the full roster', () => {
  const p = defaultProfile();
  for (const id of HERO_ORDER) {
    for (const u of UPGRADES.filter(u => !u.lock)) {
      const line = rankPreview(p, id, u.id);
      assert.match(line, /→|at cap/);
      assert.doesNotMatch(line, /NaN|undefined|Infinity/);
    }
  }
  assert.equal(rankPreview(p, 'knight', 'vitality'), 'Health 85 → 94');
  assert.equal(rankPreview(p, 'knight', 'recovery'), 'HP/sec 0.3 → 0.45');
  assert.equal(rankPreview(p, 'archer', 'might'), 'Damage 120% → 126%');
  assert.equal(rankPreview(p, 'mage', 'arsenal'), 'Weapon slots 3 → 4');
  assert.equal(rankPreview(p, 'knight', 'echo'), 'Slashes 1 → 2');
  assert.equal(rankPreview(p, 'archer', 'echo'), 'Arrows 2 → 3');
  assert.equal(rankPreview(p, 'marksman', 'echo'), 'Splinters 2 → 4');
  assert.equal(rankPreview(p, 'templar', 'echo'), 'Ward charges 5 → 6');
  assert.equal(rankPreview(p, 'boltguard', 'echo'), 'Bolt impacts 3 → 4');
  assert.equal(rankPreview(p, 'eanasir', 'echo'), 'Copper discs 1 → 2');
  assert.deepEqual(p, defaultProfile());
});
