// The levers of Nanni's in-run shop and the numbers of the potion belt (the loot layer of 27
// November 2026, reworked on 28 November 2026 around persistent gear). Gear itself, its rarities
// and its sale prices are shared/items.js's, and what gear costs to buy or gamble is
// shared/trade.js's, because the server settles those prices too. Nothing here is saved, and
// nothing here rolls a die.

// The shop's levers. A price here is in dusk gold: what the thing costs before the night's own
// multiplier, 1 + phase / 10, the stall's (game/stall.js price).
export const LOOT = {
  scale: 1, // the potion's and the pouch's prices times this (not gear, not Nanni's four old services)
  hold: 0.6, // s the shop holds input after it opens by itself in the middle of a fight
  // The belt: its places at first and at most (the Belt Pouch's), the share of his health a potion
  // heals, the seconds between two drinks, a potion's dusk gold, how many Nanni sells a visit, and
  // whether the run's first visit gives one for nothing.
  potion: { base: 2, most: 3, heal: 0.3, wait: 3, price: 30, visit: 2, sample: true },
  pouch: 120, // dusk gold; one a run, the belt's third place
  services: 1, // of his four old wares (game/stall.js WARES), a visit
  grossGold: true, // the gold milestones read gold found, not gold held, so shopping costs no unlock
  purse: 'bank', // mid-run spending takes the bank first; 'hand' takes tonight's gold first (game/loot/kit.js pay)
  cryptGear: true, // the inventory's wear and stash moves work below ground too
};
