// Nanni sets up just off the hero's path. Survival visits fall in the lulls
// between bosses. Ranked keeps its repeating calendar. The same visit number
// selects the stock and validates the sale when the run is banked. The stall
// can be revisited until it closes, even to sell or take a free sample.
import { STALL_CLOCK } from '../shared/trade.js';

export const STALL = { ...STALL_CLOCK, stay: 45, ahead: 150, aside: 0.26 };
// The share of his health a Healing Draught heals (Game.takeCard), and what its card says.
const DRAUGHT = 0.5;
export const WARES = {
  heal: { name: 'Healing Draught', icon: 'potion', base: 40, share: DRAUGHT, desc: `Heal {${Math.round(DRAUGHT * 100)}%} of your health.` },
  whet: { name: 'Whetstone', base: 90 },
  polish: { name: 'Relic Polish', base: 70 },
  reroll: { name: 'Fortune Cards', icon: 'i_reroll', base: 50, desc: '{+1} reroll for the rest of the night.' },
  // The gamble: a champion's chest, opened on the spot as one picked up is (Game.takeCard), its luck
  // and its draws the chest's own. Dearer than a Whetstone, which is sure and aimed.
  casket: { name: 'Sealed Casket', icon: 'chest', base: 150, desc: "A champion's chest, still sealed. Luck decides what is inside." },
};
// What the stall's prices are multiplied by at a phase of the night, 1 at dusk and 3 by dawn: the
// services' below, and a visit's potion and pouch (game/loot/stock.js rollVisit).
export const priceMul = (phase) => 1 + phase / 10;
// What a ware costs at a phase of the night.
export const price = (id, phase) => Math.round(WARES[id].base * priceMul(phase));
