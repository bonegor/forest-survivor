// A crypt lord's gear on the floor shows what dropped (DF-9 of the 22 November 2026 pass): a ranged
// hero's weapon lay there as a sword and turned into a bow on the reward reels. The ground's sprite
// is now the reels' icon (shared/items.js itemIcon) for every slot and both kinds of weapon.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { SPR } from '../public/js/engine/sprites.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { rollItem, itemIcon, SLOTS, RARITIES } from '../public/js/shared/items.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const game = (hero) => new Game({ hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: {}, headless: true });
const drop = (g, item) => g.addPickup('item', g.player.x + 40, g.player.y, 0, { item, pop: false });

test("a ranged hero's weapon lies on the floor as a bow, a melee hero's as a sword", () => {
  const archer = game('archer'), knight = game('knight');
  const bow = rollItem(mulberry32(5), { slot: 'weapon', hero: 'archer' }), sword = rollItem(mulberry32(5), { slot: 'weapon', hero: 'knight' });
  assert.equal(bow.weaponType, 'ranged');
  assert.equal(sword.weaponType, 'melee');
  const a = drop(archer, bow), k = drop(knight, sword);
  assert.equal(a.sprite.name, 'g_bow');
  assert.equal(a.art, SPR.g_bow);
  assert.equal(k.sprite.name, 'g_weapon');
  // Its glow and light still come from its rarity alone, as a sword's of that rarity, and its box is
  // the sword's size (the same rectangle, shadow and glow).
  const same = drop(knight, { ...sword, rarity: bow.rarity });
  assert.equal(a.glowColor, RARITIES[bow.rarity].color);
  assert.deepEqual([a.glowColor, a.lightKey], [same.glowColor, same.lightKey]);
  assert.deepEqual([SPR.g_bow.width, SPR.g_bow.height], [SPR.g_weapon.width, SPR.g_weapon.height]);
});

test('every piece on the floor wears the icon its reward reel shows, and an old weapon with no kind a sword', () => {
  const g = game('archer');
  let seed = 1;
  for (const hero of ['archer', 'mage', 'knight', 'berserker']) {
    for (const slot of SLOTS) {
      const it = rollItem(mulberry32(seed++), { slot, hero });
      assert.equal(drop(g, it).sprite.name, itemIcon(it), `${hero} ${slot}`);
    }
  }
  const legacy = { slot: 'weapon', rarity: 1, stats: { might: 3 }, power: null, seed: 4 };
  assert.equal(drop(g, legacy).sprite.name, 'g_weapon');
});
