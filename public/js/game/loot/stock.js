// What Nanni's stall holds at a visit (the loot layer of 27 November 2026, reworked on 28 November
// 2026 around persistent gear). A visit is made once, as his shop opens (Loot.openShop), never as
// the stall sets up or is walked onto. Its gear and its gamble kinds come from shared/trade.js's
// pure rollers, seeded by the run's start (Game.runFrom, the save's run count), the stall's
// ordinal and the cell: a stream of its own that never reads the game's dice, and that the server
// rolls again when it settles the run. Luck plays no part. So a night without shopping, and every
// bot's, rolls exactly as it always did. The potions, the pouch and the services draw nothing.

import { LOOT } from '../../data/loot.js';
import { potionPrice, pouchPrice } from './prices.js';
import { STALL } from '../stall.js';
import { stallShelf, stallGambleKinds, buyPrice, gamblePrice } from '../../shared/trade.js';

// The stall's ordinal by the night's clock: 1 for the one that sets up at STALL.first, one more
// every STALL.every seconds (a stall stands less long than that, so the one touched is this one).
export function stallNo(g) {
  return Math.max(1, 1 + Math.floor((g.time - STALL.first) / STALL.every + 1e-9));
}

// One visit's stock for the hero as he stands: stall n's three pieces of gear for him, each SOLD
// once the run's kit holds a purchase of its cell (so a shop opened twice on one ordinal, as the
// developer panel can, still reads SOLD), its five gamble kinds and how many of its throws were
// made, then the potions and the pouch at the night's prices. Nanni's opening line (line) is left
// empty here: it goes by the count of the run's visits, which is Loot's to keep.
export function rollVisit(g, n) {
  const p = g.player, loot = g.loot, m = 1 + g.phase / 10, dry = p.potionMul <= 0 || g.oath.famine;
  const bought = (c) => g.kit.deals.some((d) => d.length === 2 && d[0] === n && d[1] === c);
  return {
    n, tier: Math.min(5, n), m,
    gear: stallShelf(g.runFrom, n, p.id).map((item, c) => ({ item, price: buyPrice(item), sold: bought(c) })),
    kinds: stallGambleKinds(n, p.id).map((k) => ({ k, price: gamblePrice(k) })),
    gambled: g.kit.deals.filter((d) => d.length === 3 && d[0] === n).length,
    potions: dry ? 0 : LOOT.potion.visit, potionPrice: potionPrice(m),
    pouch: !dry && loot.potionCap < LOOT.potion.most, pouchPrice: pouchPrice(m),
    served: 0, line: '', said: null, saidAt: 0,
  };
}
