import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../public/js/engine/util.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { SLOTS, RARITIES, LEGENDARY, canEquipItem, gearBonuses, gearRanks, itemIcon, itemIdentified, itemLines,
  itemName, packGear, packItem, rarityOdds, rollItem, sameItem, sanitizeGear, sanitizeItem, weaponClass } from '../public/js/shared/items.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { gearPreview } from '../public/js/ui/gear-preview.js';

function findItem(slot, rarity, hero = 'knight') {
  for (let seed = 0; seed < 10000; seed++) {
    const item = rollItem(mulberry32(seed), { slot, hero, minute: 10, depth: 2 });
    if (item.rarity === rarity) return item;
  }
  throw new Error(`No ${rarity} ${slot} rolled`);
}

test('new crypt loot uses ordinary, blue enchanted or bright gold tiers and jewelry is always magical', () => {
  const counts = Array(RARITIES.length).fill(0), rng = mulberry32(728);
  for (let i = 0; i < 12000; i++) {
    const item = rollItem(rng, { minute: 8, depth: 2 });
    counts[item.rarity]++;
    assert.ok([0, 2, LEGENDARY].includes(item.rarity));
    assert.equal(item.identified, item.rarity === 0);
    assert.deepEqual(sanitizeItem(item), item);
    assert.deepEqual(sanitizeGear(packGear({ [item.slot]: item })), { [item.slot]: item });
    if (item.slot === 'amulet' || item.slot === 'ring') assert.notEqual(item.rarity, 0);
    if (item.rarity === LEGENDARY) assert.ok(item.grant, 'every gold item has a skill rank bonus');
    else assert.equal(item.grant, undefined, 'skill rank bonuses belong to gold loot');
  }
  const odds = rarityOdds(8, 2);
  counts.forEach((count, tier) => assert.ok(Math.abs(count / 12000 - odds[tier]) < 0.02));
  assert.equal(RARITIES[2].color, '#0099db');
  assert.equal(RARITIES[LEGENDARY].color, '#fff154');
});

test('unidentified armor and weapons apply their visible base bonus while all magic remains hidden and dormant', () => {
  for (const slot of SLOTS) {
    const item = findItem(slot, LEGENDARY);
    const worn = { [slot]: item }, hidden = gearBonuses(worn, 'knight');
    assert.equal(itemIdentified(item), false);
    assert.match(itemName(item), /^Unidentified /);
    assert.ok(itemLines(item).every(line => !line.includes('+1 rank')));
    for (const [stat, value] of Object.entries(hidden)) {
      const base = item.base[stat] || 0;
      assert.equal(value, stat === 'armor' ? base : base / 100, `${slot} ${stat}: only the base applies`);
    }
    assert.deepEqual(gearRanks(worn), { allWeapons: false, allPassives: false, weapons: new Set(), passives: new Set() });
    const known = { ...item, identified: true };
    assert.ok(!itemName(known).startsWith('Unidentified '));
    assert.ok(itemLines(known).some(line => line.startsWith('+1 rank')));
    const ranks = gearRanks({ [slot]: known });
    assert.ok(ranks.allWeapons || ranks.allPassives || ranks.weapons.size || ranks.passives.size);
    assert.notDeepEqual(gearBonuses({ [slot]: known }), hidden);
  }
  for (const slot of ['helm', 'armor', 'gloves', 'boots', 'shield']) {
    const common = findItem(slot, 0);
    assert.deepEqual(common.stats, {});
    assert.doesNotMatch(itemName(common), /^Unidentified /);
    assert.equal(gearBonuses({ [slot]: common }).armor, common.base.armor);
  }
  assert.ok(itemLines(findItem('weapon', 0, 'archer')).includes('Ranged classes'));
});

test('melee and ranged equipment remains class specific before and after identification', () => {
  const sword = findItem('weapon', 2, 'knight'), bow = findItem('weapon', 2, 'archer');
  assert.equal(sword.weaponType, 'melee');
  assert.equal(bow.weaponType, 'ranged');
  assert.equal(itemIcon(sword), 'g_weapon');
  assert.equal(itemIcon(bow), 'g_bow');
  assert.match(itemName(sword), /sword/i);
  assert.match(itemName(bow), /bow/i);
  for (const hero of ['knight', 'rogue', 'paladin', 'berserker', 'footman', 'templar', 'wraith', 'praetorian', 'seraph', 'swordbearer']) {
    assert.equal(weaponClass(hero), 'melee');
    assert.ok(canEquipItem(sword, hero));
    assert.equal(canEquipItem(bow, hero), false);
    assert.equal(gearBonuses({ weapon: bow }, hero).might, 0);
    assert.deepEqual(gearRanks({ weapon: { ...bow, identified: true } }, hero), gearRanks({}));
  }
  for (const hero of ['archer', 'witchhunter', 'mage', 'necromancer', 'druid', 'marksman', 'trailblazer', 'thornkeeper', 'gravebinder', 'arcanist', 'boltguard']) {
    assert.equal(weaponClass(hero), 'ranged');
    assert.ok(canEquipItem(bow, { id: hero }));
    assert.equal(canEquipItem(sword, hero), false);
  }
});

// Blue gear reads like loot (DF-7, 2026-11-22): two bases a tier, a suffix and a prefix from two of its
// three stats picked by its seed, so no one name covers most finds of a slot, and the name is the same
// before and after a save reads it back in pool order.
test('gear names vary within a tier, fit a one-line button and survive a save', () => {
  const rng = mulberry32(7), blue = new Map(), BOWS = ['Bow', 'Longbow', 'War Bow', 'Great Bow'];
  const BASES = { helm: ['Leather Cap', 'Iron Helm', 'Barbute', 'Great Helm'], armor: ['Padded Jerkin', 'Chain Shirt', 'Scale Mail', 'Plate Armor'],
    gloves: ['Wool Gloves', 'Leather Gloves', 'Chain Gloves', 'Gauntlets'], boots: ['Sandals', 'Leather Boots', 'Riding Boots', 'Greaves'],
    amulet: ['Charm', 'Pendant', 'Talisman', 'Amulet'], ring: ['Copper Ring', 'Silver Ring', 'Gold Ring', 'Signet'],
    weapon: ['Sword', 'Broadsword', 'Longsword', 'Greatsword'], shield: ['Wooden Shield', 'Round Shield', 'Kite Shield', 'Tower Shield'] };
  let blues = 0;
  for (let i = 0; i < 3000; i++) {
    const item = { ...rollItem(rng, { minute: 10 }), identified: true }, name = itemName(item);
    const back = sanitizeGear(packGear({ [item.slot]: item }))[item.slot];
    assert.equal(itemName(back), name, 'the same name read back from a save');
    assert.ok(name.length <= 34, `${name}: fits the one-line KEEP button`);
    const names = item.slot === 'weapon' && item.weaponType === 'ranged' ? BOWS : BASES[item.slot];
    if (item.rarity === 0) assert.ok(names.slice(0, 2).includes(name), `${name}: a common is one of its slot's first two bases`);
    if (item.rarity === 2) {
      blues++;
      blue.set(name, (blue.get(name) || 0) + 1);
      assert.ok(names.slice(2).some((b) => name.includes(b)), `${name}: a blue is one of its slot's last two bases`);
      assert.equal(itemName({ ...item, identified: false }), `Unidentified ${names.slice(2).find((b) => name.includes(b))}`, 'the same base unidentified');
    }
  }
  assert.ok(blue.size >= 150, `${blue.size} blue names`);
  assert.ok(Math.max(...blue.values()) / blues < 0.05, 'no blue name covers 5% of blues');
  // Legacy gear (no base field) keeps the name it had.
  assert.equal(itemName({ slot: 'helm', rarity: 2, seed: 5, stats: { regen: 2, maxHp: 9, armor: 1 }, power: null }), 'Barbute of Mending');
  assert.equal(itemName({ slot: 'boots', rarity: 0, stats: { speed: 3 }, power: null, seed: 7 }), 'Sandals');
});

test('modern full-slot gear preserves base bonuses, identification and weapon class through every save encoding', () => {
  const gear = Object.fromEntries(SLOTS.map(slot => [slot, findItem(slot, LEGENDARY)]));
  assert.deepEqual(sanitizeGear(packGear(gear)), gear);
  const arrays = Object.fromEntries(Object.entries(gear).map(([slot, item]) => [slot, packItem(item)]));
  assert.deepEqual(sanitizeGear(arrays), gear);
  for (const item of Object.values(gear)) {
    assert.ok(sameItem(item, sanitizeItem(item)));
    assert.equal(sameItem(item, { ...item, identified: true }), false);
    assert.equal(sameItem(item, { ...item, base: {} }), Object.keys(item.base).length === 0);
  }
  const legacy = { slot: 'boots', rarity: 0, stats: { speed: 3 }, power: null, seed: 7 };
  assert.equal(packGear({ boots: legacy }), '|||0.7.-1.0.3');
  assert.deepEqual(sanitizeGear('|||0.7.-1.0.3'), { boots: legacy });
  assert.ok(itemIdentified(legacy));
  assert.ok(sameItem(legacy, { ...legacy, identified: true }));
  assert.equal(gearBonuses({ boots: legacy }).speed, 0.03);
});

test('compact gear preserves every skill grant and migrates the earlier unidentified metadata format', () => {
  const helm = findItem('helm', LEGENDARY);
  const grants = ['weapons', 'passives',
    ...Object.keys(WEAPONS).filter(id => !WEAPONS[id].evolved && !WEAPONS[id].special).map(id => 'weapon:' + id),
    ...Object.keys(PASSIVES).filter(id => !PASSIVES[id].stat.revivals).map(id => 'passive:' + id)];
  for (const grant of grants) {
    const item = { ...helm, grant };
    const packed = packGear({ helm: item });
    assert.match(packed, /^@[0-9a-z]+$/);
    assert.ok(packed.length <= 16, 'modern items fit a full roster in one encrypted cookie');
    assert.deepEqual(sanitizeGear(packed), { helm: item });
  }
  const sword = findItem('weapon', LEGENDARY);
  const oldNumbers = packItem(sword).filter(value => typeof value === 'number').map(value => value.toString(36)).join('.');
  const oldPacked = '||||||' + `${oldNumbers}~${sword.grant}~0.${sword.base.might.toString(36)}.m`;
  assert.deepEqual(sanitizeGear(oldPacked), { weapon: sword });
  assert.deepEqual(sanitizeGear(packGear(sanitizeGear(oldPacked))), { weapon: sword });
  for (const bad of ['@' + 'z'.repeat(20), '@' + 'z'.repeat(21), '@?', '@-1']) assert.deepEqual(sanitizeGear(bad), {});
});

test('item validation rejects forged base bonuses, common jewelry, classless weapons and non-gold skill bonuses', () => {
  const sword = findItem('weapon', LEGENDARY);
  assert.equal(sanitizeItem({ ...sword, base: { might: 1000 } }), null);
  assert.equal(sanitizeItem({ ...sword, base: { armor: 1 } }), null);
  assert.equal(sanitizeItem({ ...sword, weaponType: 'any' }), null);
  assert.equal(sanitizeItem({ ...sword, weaponType: undefined }), null);
  assert.equal(sanitizeItem({ ...sword, identified: 'yes' }), null);
  assert.equal(sanitizeItem({ ...sword, grant: undefined }), null);
  assert.equal(sanitizeItem({ ...sword, grant: 'weapon:pqc1' }), null, 'copper is a curse, not a gear drop');
  const blue = findItem('boots', 2);
  assert.equal(sanitizeItem({ ...blue, grant: 'weapon:sword' }), null);
  const common = findItem('boots', 0);
  assert.equal(sanitizeItem({ ...common, slot: 'ring', base: {} }), null);
});

test('next-run gear preview compares actual starting bonuses and hides dormant affixes', () => {
  const profile = defaultProfile();
  profile.up.vitality = 1;
  profile.gear.knight = { helm: findItem('helm', 0) };
  const item = { ...findItem('helm', LEGENDARY), stats: { armor: 2, growth: 10, cooldown: 5, regen: 3 }, power: 'titan', grant: 'weapon:sword' };
  const hidden = gearPreview(profile, 'knight', item).join('\n');
  assert.match(hidden, /Armor 2 → 3/);
  assert.match(hidden, /Hidden magic is dormant/);
  assert.doesNotMatch(hidden, /Health|Cooldown|Longsword/);
  const known = { ...item, identified: true };
  const preview = gearPreview(profile, 'knight', known).join('\n');
  assert.match(preview, /Health 94 → 112/);
  assert.match(preview, /Armor 2 → 7/);
  assert.match(preview, /Cooldown multiplier 100% → 95%/);
  assert.match(preview, /Longsword rank 1 → 2/);
  assert.match(preview, /up to 8.*stops after evolution/);

  profile.gear.knight.ring = { ...findItem('ring', LEGENDARY), identified: true, power: 'titan', grant: 'weapons' };
  assert.match(gearPreview(profile, 'knight', known).join('\n'), /already worn/);
  assert.match(gearPreview(profile, 'knight', { ...known, power: 'echo' }).join('\n'), /rank bonus is duplicated/);
  assert.match(gearPreview(profile, 'knight', { ...known, power: 'echo', grant: 'passives' }).join('\n'), /Dormant at the start.*individual caps/);
  assert.match(gearPreview(profile, 'knight', { ...known, power: 'echo', grant: 'passive:amount' }).join('\n'), /without a relic slot.*cap is 2/);
  assert.match(gearPreview(profile, 'knight', findItem('weapon', 0, 'archer')).join('\n'), /incompatible.*inactive/);
  const ring = { slot: 'ring', rarity: 2, base: {}, identified: true, stats: { luck: 8, greed: 12, magnet: 15 }, power: null, seed: 123 };
  const ringPreview = gearPreview(defaultProfile(), 'knight', ring).join('\n');
  assert.match(ringPreview, /Luck multiplier 100% → 108%/);
  assert.match(ringPreview, /Gold multiplier 100% → 112%/);
  assert.match(ringPreview, /Pickup range 42 → 48.3/);
});
