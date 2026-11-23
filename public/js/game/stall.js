// The night's merchant (G6 of the 21 November 2026 gameplay review; the owner's "one by one, work
// them"): gold found in a night could only be banked for the Armory. Now a merchant's stall sets up
// ahead of the hero at the night's lulls in Survival (`night`, below) and at STALL.first s and every
// STALL.every s after in Ranked (never in a crypt, never on a Dungeon Run floor), and stays
// STALL.stay s. Walked up to, it sells one of its wares for the night's own gold (Game.stallCards):
// what is spent there is not banked, so the choice is to grow now or later. Its prices grow with the
// night (price). By the clock alone, no dice: a seeded night's rolls fall as ever. It sets up
// `ahead` px off, `aside` radians off the way he faces (left and right by turns), so it stands
// beside his way rather than on it; walked up to, it stays until a ware is bought or its time is
// up, and with nothing he can afford it opens nothing.
// Survival's night sets them up in its lulls instead, at `night` s (PD-7, 22 November 2026): at 2:30
// a new hero had nothing to spend, at 5:30 and 8:30 a boss walked in on the shopping, at 11:30 a ring,
// and at 14:30 what he bought was gold not banked for half a minute's use. Now 3:35 (a champion's
// gold in hand, before the first boss), 5:50 (after him), 8:10 (before the second) and 12:10 (after
// the Wraith ring, before the last), each gone STALL.stay s later, before the next boss stirs (8:55
// and 12:55 the closest, five seconds before he comes). Ranked keeps `first` and `every`.
export const STALL = { first: 150, every: 180, night: [215, 350, 490, 730], stay: 45, ahead: 150, aside: 0.26 };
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
