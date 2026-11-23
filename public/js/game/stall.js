// The night's merchant (G6 of the 21 November 2026 gameplay review; the owner's "one by one, work
// them"): gold found in a night could only be banked for the Armory. Now a merchant's stall sets up
// ahead of the hero at STALL.first s and every STALL.every s after, in Survival and Ranked (never in
// a crypt, never on a Dungeon Run floor), and stays STALL.stay s. Walked up to, it sells one of its
// wares for the night's own gold (Game.stallCards): what is spent there is not banked, so the
// choice is to grow now or later. Its prices grow with the night (price). By the clock alone, no
// dice: a seeded night's rolls fall as ever. It sets up `ahead` px off, `aside` radians off the way
// he faces (left and right by turns), so it stands beside his way rather than on it; walked up to, it
// stays until a ware is bought or its time is up, and with nothing he can afford it opens nothing.
export const STALL = { first: 150, every: 180, stay: 45, ahead: 150, aside: 0.26 };
export const WARES = {
  heal: { name: 'Healing Draught', icon: 'potion', base: 40, desc: 'Heal {50%} of your health.' },
  whet: { name: 'Whetstone', base: 90 },
  polish: { name: 'Relic Polish', base: 70 },
  reroll: { name: 'Fortune Cards', icon: 'i_reroll', base: 50, desc: '{+1} reroll for the rest of the night.' },
  // The gamble: a champion's chest, opened on the spot as one picked up is (Game.takeCard), its luck
  // and its draws the chest's own. Dearer than a Whetstone, which is sure and aimed.
  casket: { name: 'Sealed Casket', icon: 'chest', base: 150, desc: "A champion's chest, still sealed. Luck decides what is inside." },
};
// What a ware costs at a phase of the night: its base at dusk, three times it by dawn.
export const price = (id, phase) => Math.round(WARES[id].base * (1 + phase / 10));
