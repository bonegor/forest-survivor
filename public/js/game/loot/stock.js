// What Nanni's stall holds at a visit, and the dice it is rolled with (the loot layer of 27
// November 2026; every number is data/loot.js's, and one item is rolled by forge.js). A visit's
// stock is rolled once, as his shop opens (Loot.openShop), never as the stall sets up or is walked
// onto: a night without shopping, and every bot's, rolls exactly as it always did. Its dice are a
// stream of its own, seeded from the run's seed and the stall's place in the night, so the game's
// own dice are never read here, and a stall skipped or a thing bought changes no later shelf.
// A hero is only ever offered what a level-up card could give him (the weapons of weaponsFor that
// are open to him, not banished, not lost to copper, not granted by his gear), and a kind he does
// not hold only while he could ever wield it. This file imports nothing of loot.js: it reads the
// run's loot (g.loot: which weapons are bound, what lies in the pack) as it finds it on the game.

import { LOOT, itemisable } from '../../data/loot.js';
import { rollLoot, plainItem, listPrice, bundlePrice, potionPrice, pouchPrice } from './forge.js';
import { mulberry32, clamp } from '../../engine/util.js';
import { weaponsFor } from '../../data/heroes.js';
import { isCopper } from '../../data/copper.js';
import { STALL } from '../stall.js';

// The stall's ordinal by the night's clock: 1 for the one that sets up at STALL.first, one more
// every STALL.every seconds (a stall stands less long than that, so the one touched is this one).
export function stallNo(g) {
  return Math.max(1, 1 + Math.floor((g.time - STALL.first) / STALL.every + 1e-9));
}

// A visit's private stream: the run's seed (a Daily Night's is the day's, so everyone meets the
// same shelf at the same stall), the stall's ordinal n, and k, how many shops were opened on that
// ordinal before (none in play; the developer panel can open two, and the second is then not the
// first again). One a visit, drawn in rollVisit's order and thrown away.
export const shopRng = (seed, n, k = 0) =>
  mulberry32((seed ^ Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca6b) ^ 0x4e414e49) >>> 0);

// The weapons in hand an item could be reforged onto, in the order he holds them: his own in his
// slots (not a fusion, not gear's extra, not copper), of a kind that can be an item at all, open
// to him and not banished, under its own name or the one it evolved from.
export function heldKinds(g) {
  const out = (id) => g.banished.has('weapon:' + id);
  return g.player.weapons.filter((w) => !w.parts && !w.fromGear && !isCopper(w) && itemisable(w.baseId) &&
    g.weaponOpen(w.baseId) && !out(w.id) && !out(w.baseId));
}

// The kinds he does not hold that the stall may sell him: a level-up card's own guard for a new
// weapon, less those that lie in his pack already. None at all unless he could ever hold one: a
// slot is free, or some weapon in hand may be swapped out for it (it is not bound, Loot.bound).
// So a hero with full hands, every weapon his for good, is not sold a kind he can never wield.
export function freshKinds(g) {
  const p = g.player, loot = g.loot;
  if (p.weapons.length >= g.maxWeapons && !p.weapons.some((w) => loot.bound(w) === null)) return [];
  return weaponsFor(p.hero).filter((id) => itemisable(id) && g.weaponOpen(id) && !g.ownsWeapon(id) &&
    !p.gearRanks.weapons.has(id) && !g.banished.has('weapon:' + id) && !loot.pack.some((it) => it.id === id));
}

// The level a new kind is sold at, from the level the stall would stock (lvl). With a slot free,
// that. With the hands full it can only come in by a swap, so it is not sold under the weapon it
// would replace: at least the lowest level among the weapons he may swap out, and never above
// LOOT.stockTop. It draws nothing.
export function freshLevel(g, lvl) {
  const p = g.player;
  if (p.weapons.length < g.maxWeapons) return lvl;
  let low = Infinity;
  for (const w of p.weapons) if (g.loot.bound(w) === null) low = Math.min(low, w.level);
  return low === Infinity ? lvl : Math.min(LOOT.stockTop, Math.max(lvl, low));
}

// The time left of the night as the stall's last warning tells it: 'M:SS'.
function untilDawn(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// One visit's stock for the hero as he stands, every draw from shopRng(g.seed, n, k) and in this
// order, which never changes:
// 1. the four wares, A to D. A: the visit's signature (his own weapon in hand; the Necromancer's
//    two by turns), else one of the kinds in hand. B: another kind in hand. C and D: a kind he has
//    not, else one in hand not yet on the shelf. A and B with no kind in hand left go by C's rule.
//    A kind in hand is always level 1 and never plain: a reforge keeps his level, so levels would
//    be gold for nothing, and a plain level 1 would teach him nothing. A slot with no candidate is
//    absent;
// 2. the bundles: the signature (else a kind in hand), two more kinds in hand, then two he has
//    not (else ones in hand), none twice. A kind in hand may be on the shelf and in a bundle; a
//    kind he has not appears once in the whole visit.
// Within a slot: the kind (no draw for the signature, nor from an empty list), then for a kind he
// has not the stall's level (one draw: its ordinal, at times one under or over, 6 at most before
// that, never above LOOT.stockTop), then the item (forge.js rollLoot). C's rule at the first stall
// is a plain weapon at freshLevel(1), its level and quality not drawn: the stall always carries one
// thing a poor hero can buy. The potions and the pouch draw nothing. Luck plays no part.
// Nanni's opening line (line) is left empty here: it goes by the count of the run's visits, which
// is Loot's to keep (Loot.openShop).
export function rollVisit(g, n, k = 0) {
  const p = g.player, loot = g.loot, rng = shopRng(g.seed, n, k);
  const tier = Math.min(5, n), m = 1 + g.phase / 10;
  const held = heldKinds(g), fresh = freshKinds(g);
  const own = p.hero.unique.map((id) => held.find((w) => w.baseId === id)).filter(Boolean);
  const star = own.length ? own[(n - 1) % own.length] : undefined;
  const isSig = (id) => p.hero.unique.includes(id);
  // One of a list, evenly: an empty list draws nothing and gives nothing.
  const oneOf = (list) => (list.length ? list[Math.floor(rng() * list.length)] : undefined);
  // A Rare's forged name is told from those already on the stall, in the pack and in hand.
  const taken = [];
  for (const it of loot.pack) if (it.name) taken.push(it.name);
  for (const w of p.weapons) for (const x of w.parts || [w]) if (x.loot && x.loot.name) taken.push(x.loot.name);
  const forge = (id, lvl, odds, minQ) => {
    const item = rollLoot(rng, { id, lvl, tier, odds, minQ, taken });
    if (item.name) taken.push(item.name);
    return item;
  };
  const level = () => freshLevel(g, clamp(Math.min(n, 6) + [-1, 0, 0, 1][Math.floor(rng() * 4)], 1, LOOT.stockTop));

  const wares = [], shelved = new Set();
  const shelve = (item) => {
    const sig = isSig(item.id);
    shelved.add(item.id);
    wares.push({ item, price: listPrice(item, m, sig), sig, sold: false });
  };
  const ofHand = (w) => shelve(forge(w.baseId, 1, 'shelf', 1));
  // C's rule. first: the slot whose ware is the first stall's plain weapon (all but D).
  const slot = (first) => {
    const id = oneOf(fresh.filter((x) => !shelved.has(x)));
    if (id) {
      shelve(first && tier === 1 ? plainItem(id, freshLevel(g, 1)) : forge(id, level(), 'shelf', 0));
      return;
    }
    const w = oneOf(held.filter((x) => !shelved.has(x.baseId)));
    if (w) ofHand(w);
  };
  const a = star || oneOf(held);
  if (a) ofHand(a);
  else slot(true);
  const b = oneOf(held.filter((w) => !shelved.has(w.baseId)));
  if (b) ofHand(b);
  else slot(true);
  slot(true);
  slot(false);

  const bundles = [], wrapped = new Set();
  const wrap = (id, lvl) => {
    const sig = isSig(id), item = forge(id, lvl, 'gamble', 1);
    wrapped.add(id);
    bundles.push({ item, price: bundlePrice(tier, m, sig, lvl), sig, sold: false });
  };
  for (let j = 0; j < LOOT.bundles; j++) {
    const id = j < 3 ? undefined : oneOf(fresh.filter((x) => !shelved.has(x) && !wrapped.has(x)));
    if (id) {
      wrap(id, level());
      continue;
    }
    const w = (j === 0 && star) || oneOf(held.filter((x) => !wrapped.has(x.baseId)));
    if (w) wrap(w.baseId, 1);
  }

  // No potion and no pouch under the Blood Pact (a potion does nothing) or the Oath of Famine.
  const dry = p.potionMul <= 0 || g.oath.famine;
  // The night's last Survival stall: what is bought there fights for half a minute, and says so,
  // in whole seconds as the HUD's clock counts them down. With no second left it says nothing and
  // asks no second press: the night runs on past its clock while the last boss stands
  // (Game.update), so no dawn comes at "0:00", and what is bought then fights until he falls.
  // Nanni still buys nothing there (Loot.sellOpen).
  const left = g.duration - g.time;
  const last = g.mode === 's15' && !g.levelComplete && g.time >= g.duration - LOOT.sellShut && left >= 1;
  return {
    n, k, tier, m, wares, bundles,
    potions: dry ? 0 : LOOT.potion.visit, potionPrice: potionPrice(m),
    pouch: !dry && loot.potionCap < LOOT.potion.most, pouchPrice: pouchPrice(m),
    served: 0, selling: loot.sellOpen(),
    late: last ? `Dawn in ${untilDawn(left)}.` : null,
    line: '', said: null, saidAt: 0,
  };
}
