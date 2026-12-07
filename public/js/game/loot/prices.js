// What Nanni asks for the belt's wares at the in-run stall: a potion and the pouch that holds one
// more. m is the visit's price multiplier (game/loot/stock.js rollVisit: game/stall.js priceMul at
// the run's phase), and every number is data/loot.js's. Gear is priced elsewhere, by
// shared/trade.js and shared/items.js, the same on the server. Nothing here is saved and nothing
// rolls a die.

import { LOOT } from '../../data/loot.js';

// Every new price is a whole five.
export const round5 = (x) => Math.round(x / 5) * 5;

export function potionPrice(m) {
  return round5(m * LOOT.scale * LOOT.potion.price);
}
export function pouchPrice(m) {
  return round5(m * LOOT.scale * LOOT.pouch);
}
