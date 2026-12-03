import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { mulberry32 } from '../public/js/engine/util.js';
import { SLOTS, STATS, itemDeltas, itemLines, itemStats, rollItem } from '../public/js/shared/items.js';
import { claimMarks } from '../public/js/ui/reward-reels.js';

const helm = (base, stats = {}, extra = {}) => ({ slot: 'helm', rarity: 2, seed: 1, base: { armor: base }, stats, power: null, identified: true, ...extra });

test('item deltas give one entry for every line the card shows, in its order', () => {
  const rng = mulberry32(17);
  for (let i = 0; i < 300; i++) {
    const slot = SLOTS[i % SLOTS.length];
    const it = rollItem(rng, { slot, minute: 12, depth: 3 }), other = rollItem(rng, { slot, minute: 4 });
    for (const item of [it, { ...it, identified: true }]) {
      assert.equal(itemDeltas(item, null).length, itemLines(item).length, `${slot} against nothing`);
      assert.equal(itemDeltas(item, other).length, itemLines(item).length, `${slot} against a worn ${slot}`);
      const lines = itemLines(item);
      itemDeltas(item, other).forEach((row, k) => {
        if (row) assert.ok(lines[k].endsWith(STATS[row.id].name), `${lines[k]} is the ${row.id} line`);
        else assert.ok(!Object.values(STATS).some(s => new RegExp(`^[+-][\\d.]+%? ${s.name}$`).test(lines[k])), `${lines[k]} is no stat line`);
      });
    }
  }
});

test('a stat line counts the whole item against the whole worn item, bigger always better', () => {
  assert.deepEqual(itemDeltas(helm(2), helm(1))[0], { id: 'armor', delta: 1 });
  assert.deepEqual(itemDeltas(helm(2), null)[0], { id: 'armor', delta: 2 });
  // Cooldowns read as a minus on the card, but a bigger roll is the better one.
  assert.deepEqual(itemDeltas(helm(1, { cooldown: 4 }), helm(1, { cooldown: 2 }))[1], { id: 'cooldown', delta: 2 });
  // A base point of armor and an enchanted one are one stat: both lines carry the item's total.
  const both = helm(1, { armor: 1 });
  assert.deepEqual(itemStats(both), { armor: 2 });
  assert.deepEqual(itemDeltas(both, null), [{ id: 'armor', delta: 2 }, { id: 'armor', delta: 2 }]);
  // Dormant magic counts for nothing on either side.
  const hidden = helm(1, { maxHp: 9 }, { identified: false });
  assert.deepEqual(itemStats(hidden), { armor: 1 });
  assert.deepEqual(itemDeltas(hidden, null), [{ id: 'armor', delta: 1 }, null]);
  assert.deepEqual(itemDeltas(helm(1, { maxHp: 5 }), hidden), [{ id: 'armor', delta: 0 }, { id: 'maxHp', delta: 5 }]);
});

test('claim arrows mark what equipping the find would raise, lower or lose', () => {
  const worn = helm(1, { maxHp: 9, luck: 6 });
  // Identified: up on more, down on less, and the worn card loses what the find lacks.
  const find = helm(2, { maxHp: 5, growth: 4 });
  assert.deepEqual(claimMarks(find, worn, 'knight'), { fresh: [1, -1, 1], old: [0, 0, -1] });
  // Unidentified: only gains, and nothing marked as lost while its magic is hidden.
  const unknown = helm(0, { maxHp: 5 }, { identified: false, base: {} });
  const marks = claimMarks(unknown, worn, 'knight');
  assert.ok(!marks.fresh.includes(-1));
  assert.deepEqual(marks.old, []);
  // An empty slot: every stat line up, the weapon-class and dormant lines unmarked.
  const sword = { slot: 'weapon', rarity: 0, seed: 2, base: { might: 3 }, stats: {}, power: null, identified: true, weaponType: 'melee' };
  assert.deepEqual(claimMarks(sword, undefined, 'knight'), { fresh: [1, 0], old: [] });
  // A weapon of the other fighting style marks nothing: none of it would work.
  assert.deepEqual(claimMarks({ ...sword, weaponType: 'ranged' }, undefined, 'knight'), { fresh: [], old: [] });
  // A worn weapon that does not work on this hero counts as an empty slot.
  assert.deepEqual(claimMarks(sword, { ...sword, base: { might: 9 }, weaponType: 'ranged' }, 'knight').fresh, [1, 0]);
  // Power and rank lines carry no arrow.
  const gold = { ...helm(2, { maxHp: 20, luck: 8, growth: 6, regen: 3 }), rarity: 4, power: 'titan', grant: 'passives' };
  const legendary = claimMarks(gold, worn, 'knight');
  assert.equal(legendary.fresh.length, itemLines(gold).length);
  assert.deepEqual(legendary.fresh.slice(-2), [0, 0]);
});
