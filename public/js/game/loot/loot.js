// The run's loot (the loot layer of 27 November 2026; the owner's "give the game a bit of Diablo
// loot like feel atop of vampire survivor"): the pack of weapons put away, the belt of potions,
// and every rule of Nanni's shop. What may be equipped, reforged, swapped, sold or dropped, what
// each row, cell and sheet of the two screens says (ui/shop.js, ui/bag.js), and every move of gold
// are here, so the screens hold no rule: they draw what they are given and ask through act.
// Nothing of it outlives the run: it all lives on this object (Game.loot) and on the weapons
// themselves (their craft, Weapon.loot and Weapon.mods; a plain bought weapon's price, Weapon.paid).
// Nothing here draws, and nothing here rolls a die. A visit's stock is rolled once, from a stream
// of its own, as the shop opens (stock.js); buying, selling, gambling (a bundle's craft was rolled
// then too), equipping, tucking and drinking roll nothing. So a night without shopping, and every
// bot's, plays out as it always did: a bot's one trace is a potion tucked into a belt it never
// drinks from, where the heal that follows did nothing before either.
// Words: in hand = in player.weapons (it fires). The pack does not fire. A craft = an item's
// quality and affixes. Bound = a weapon that never leaves the hand (bound).

import { LOOT, ODDS, QUALITY } from '../../data/loot.js';
import { say } from '../../data/nanni.js';
import { setCraft, craftQ, listPrice, sellPrice, lootName, lootTitle, lootSub, lootLines, qualityOf } from './forge.js';
import { stallNo, rollVisit } from './stock.js';
import { WARES } from '../stall.js';
import { WEAPONS, MAX_WEAPON_LEVEL } from '../../data/weapons.js';
import { isCopper } from '../../data/copper.js';
import { sfx } from '../../engine/audio.js';
import { itemIcon, itemName, RARITIES } from '../../shared/items.js';

// A pane's inks: a plain line, a quiet one, a craft about to be lost, a service's name.
const TEXT = '#c0cbdc', DIM = '#8b9bb4', LOSS = '#f6757a', SERVICE = '#feae34';
// A sheet's title, the kind's word only: a weapon's by its quality, and the rest. Never an item's
// name or mark: the plate it is set on has a face without the marks (data/loot.js QUALITY).
const KIND = ['Weapon', 'Magic weapon', 'Rare weapon', 'Unique weapon'];
const TITLE = { bundle: 'Wrapped bundle', potion: 'Potion', pouch: 'Belt Pouch', service: 'Service' };
// The most cells IN HAND shows: his slots, then what his gear grants.
const HAND_MOST = 8;
// Why a thing cannot be done, where the words are not Nanni's own (data/nanni.js).
const WHY = {
  crypt: 'Not down here.',
  copper: 'Lost to copper.',
  closed: 'Not yours to wield.',
  banished: 'Banished for the night.',
  fused: 'Fused: its halves are sealed.',
  gear: 'Your gear already grants it.',
  slot: 'No free slot.',
  full: 'Full health',
  sold: 'Sold.',
  gone: 'The stall is gone.',
  idle: 'Nothing for it to work on.',
  hand: 'Not in hand.',
  pack: 'Not in your pack.',
};
// Why a bound weapon is neither sold nor swapped out, by what binds it (Loot.bound). At the stall
// the signature's and the copper's are Nanni's own lines (boundWhy).
const BOUND = {
  signature: 'Your signature. It stays with you.',
  evolved: 'Evolved. It stays with you.',
  fused: 'Fused. Its halves are sealed.',
  copper: 'Cursed copper. It stays with you.',
  gear: 'Your gear grants it.',
  ready: 'Ready to evolve. It stays in hand.',
  last: 'Your last weapon.',
};
const boundWhy = (reason, shop) =>
  (shop && reason === 'signature' ? say('bound') : shop && reason === 'copper' ? say('copper') : BOUND[reason]);
// A weapon as made, where a craft is asked for (forge.js lootSub).
const PLAIN = Object.freeze({ q: 0, affixes: [], power: null, name: null });

// What the run remembers of a visit beside the Visit itself, which is the screens' to read and has
// only a count of the services taken: which ones (each reads DONE), each one's row as it was
// taken (done, by its id: shown where the game deals that service no card any more), and how many
// times he has bought and sold, for the line Nanni says next. Kept apart, so a Visit stays the
// shape it is.
const NOTES = new WeakMap();
function notes(v) {
  let n = NOTES.get(v);
  if (!n) NOTES.set(v, (n = { jobs: [], done: {}, bought: 0, sold: 0 }));
  return n;
}

// The three shapes the screens draw, each with every field always there.
const pane = (o) => ({
  title: '', color: QUALITY[0].ink, sub: '', will: null, late: null, why: null, power: null, lines: [], hand: null, ...o,
});
const cell = (key, kind, o) => ({
  key, kind, ref: null, icon: null, q: 0, color: QUALITY[0].color, lvl: null, evolved: false, bound: null,
  extra: false, empty: true, price: null, pane: null, ...o,
});
const action = (id, label, o) => ({ id, label, disabled: false, confirm: false, choices: null, ...o });

export class Loot {
  // Fields only: it is made inside Game's constructor, before the hero and his weapons exist, so
  // it reads neither, and it rolls nothing.
  constructor(g) {
    this.g = g;
    this.pack = []; // the weapons put away, LOOT.pack at most: items (forge.js), in the order they came
    this.potions = 0; // on the belt
    this.potionCap = LOOT.potion.base; // the belt's places; the Belt Pouch's one more
    this.seen = false; // a potion has been on the belt: from then on the HUD shows it, empty too
    this.drinkAt = -Infinity; // when he last drank, on the game's clock (it runs in crypts)
    this.healed = 0; // and what that drink healed, for the HUD's +N
    this.visits = 0; // shops opened this run
    this.byStall = new Map(); // the stall's ordinal -> shops opened on it (the stream's k, stock.js)
    this.visit = null; // the shop open now (stock.js Visit)
    this.sampled = false; // the first shop's free potion was given
    // Gold paid at Nanni's and got back from him, bundles bought, potions drunk.
    this.stats = { spent: 0, sold: 0, bundles: 0, drunk: 0 };
    // The gold milestones the run may still reach (Game.locks), for goldWarning.
    this.goldMarks = (g.locks || []).filter((l) => l.need === 'gold').map((l) => ({ at: l.at, name: l.name }));
  }

  // Whether the loot layer has shown itself this run: only then does the pause menu gain its BAG.
  get any() {
    return this.pack.length > 0 || this.seen || this.visits > 0;
  }

  // ------------------------------------------------------------ potions --

  // A potion walked over at full health (pickups.js): onto the belt while there is room, instead
  // of being wasted. Never under the Blood Pact, where a potion does nothing. True if it was kept.
  tuck() {
    if (this.g.player.potionMul <= 0 || this.potions >= this.potionCap) return false;
    this.potions++;
    this.seen = true;
    sfx('tuck');
    return true;
  }

  // Why he cannot drink now, or null: fallen, an empty belt, the Blood Pact, full health, or the
  // wait after the last drink.
  canDrink() {
    const g = this.g, p = g.player;
    if (p.dead) return 'dead';
    if (this.potions <= 0) return 'none';
    if (p.potionMul <= 0) return 'pact';
    if (p.hp >= p.maxHp) return 'full';
    return g.clock < this.drinkAt + LOOT.potion.wait ? 'wait' : null;
  }

  // One potion from the belt (Player.update, on the potion key): the ground potion's heal through
  // Player.heal, so the Lantern of Truth halves it, the Paladin's Devotion raises it and health
  // never passes its top. Quietly: the floating number would roll the game's dice, so the HUD
  // prints the figure itself (healed, drinkAt). Only in play; refused, the potion is kept.
  drink() {
    const g = this.g, p = g.player;
    if (g.state !== 'play') return false;
    const no = this.canDrink();
    if (no) {
      if (no === 'full' || no === 'pact') sfx('deny');
      return false;
    }
    this.potions--;
    this.healed = p.heal(Math.round(p.maxHp * LOOT.potion.heal * p.potionMul), true);
    this.drinkAt = g.clock;
    this.stats.drunk++;
    sfx('gulp');
    return true;
  }

  // ------------------------------------------------------------ weapons --

  // What keeps a weapon in the hand for good, the first that holds, or null: it is never sold and
  // never swapped out. His signature (both of the Necromancer's, both of Ea-nāṣir's); a fusion
  // (asked before the evolved, for every fusion counts as evolved too and would never be told as
  // what it is); an evolved weapon; copper; one his gear grants (the extra itself, or his own of
  // that kind: put away, the gear would grant a copy and the item could never come back); one
  // ready to evolve at the next chest (so an evolution cannot be put off: it costs that chest two
  // of its draws); his last. A bound weapon can still be reforged where an item of its kind exists.
  bound(w) {
    const g = this.g, p = g.player;
    if (p.hero.unique.includes(w.baseId)) return 'signature';
    if (w.parts) return 'fused';
    if (w.evolved) return 'evolved';
    if (isCopper(w)) return 'copper';
    if (w.fromGear || p.gearRanks.weapons.has(w.baseId)) return 'gear';
    if (g.evolvable().includes(w)) return 'ready';
    return p.weapons.length <= 1 ? 'last' : null;
  }

  // The weapon in hand an item of a kind would be reforged onto: his own of that kind, evolved or
  // not; never a fusion (its halves are sealed) and never gear's extra. Null if he holds none.
  holder(id) {
    return this.g.player.weapons.find((w) => !w.fromGear && !w.parts && w.baseId === id) || null;
  }

  // A weapon in hand as the item it would be in the pack: its level, its craft and what was paid
  // for it (a crafted one's worth, a plain bought one's price), and its own figures, which ride
  // with it and come back when it does.
  itemOf(w) {
    const c = w.loot;
    return {
      id: w.baseId, lvl: w.level, q: c ? c.q : 0, affixes: c ? c.affixes : [], power: c ? c.power : null,
      name: c ? c.name : null, worth: c ? c.worth : w.paid || 0,
      over: w.over, dealt: w.dmgDealt, kills: w.kills, since: w.since,
    };
  }

  // How an item could be put in hand as he stands now: { how, target?, replaces?, why? }. how is
  // 'reforge' (onto target, his weapon of that kind; replaces: it has a craft that would be lost),
  // 'slot' (a free one), 'swap' (for a weapon in hand that is not bound), or null with the reason.
  // A hero is never given what a level-up could not give him: the same guards, in their order.
  canEquip(item) {
    const g = this.g, p = g.player, id = item.id;
    if (g.inCrypt && !LOOT.cryptBag) return { how: null, why: WHY.crypt };
    if (!g.weaponOpen(id)) return { how: null, why: g.copperLostWeapons.has(id) ? WHY.copper : WHY.closed };
    if (g.banished.has('weapon:' + id)) return { how: null, why: WHY.banished };
    const target = this.holder(id);
    if (target) return { how: 'reforge', target, replaces: !!target.loot && item.q > 0 };
    if (g.ownsWeapon(id)) return { how: null, why: WHY.fused };
    if (p.gearRanks.weapons.has(id)) return { how: null, why: WHY.gear };
    if (p.weapons.length < g.maxWeapons) return { how: 'slot' };
    if (p.weapons.some((w) => this.bound(w) === null)) return { how: 'swap' };
    return { how: null, why: WHY.slot };
  }

  // Puts an item in hand, as canEquip says: reforged onto his weapon of its kind, into a free
  // slot, or in for swapOut, which goes to the pack in its place. True if done; the item is then
  // out of the pack. A weapon that comes out of the pack waits one full cooldown before its first
  // blow (arm). There is no bare unequip: the count of weapons in hand falls only by a sale.
  equip(item, swapOut = null) {
    const ok = arm(this, item, swapOut);
    sfx(ok ? 'forge' : 'deny');
    return ok;
  }

  // A pack item thrown away, for nothing: the inventory's way to make room, and the shop's where
  // Nanni is not buying. The Overcharges it carried are no longer shown among his powers.
  drop(item) {
    const g = this.g, at = this.pack.indexOf(item);
    if (at < 0 || (g.inCrypt && !LOOT.cryptBag)) {
      sfx('deny');
      return false;
    }
    this.pack.splice(at, 1);
    g.player.overcharges = Math.max(0, g.player.overcharges - (item.over || 0));
    return true;
  }

  // What the results say of a crafted weapon beside its figures (Game.finish): its quality and its
  // craft's name. Null for a weapon as made, and for a fusion, which has no craft of its own.
  resultOf(w) {
    return w.loot ? { q: w.loot.q, name: lootName(w.loot, w.def) } : null;
  }

  // ---------------------------------------------------------- the stall --

  // Nanni's shop opened (ui/shop.js, for the stall's entry in Game.trophyQueue). The first call
  // for a stall rolls its stock, here and nowhere sooner, and counts the visit; while that shop
  // is open later calls give the same visit. The run's first shop puts one potion on the belt for
  // nothing, where there is room and a potion is of use.
  openShop() {
    const g = this.g, n = stallNo(g);
    if (this.visit && this.visit.n === n) return this.visit;
    const k = this.byStall.get(n) || 0;
    this.byStall.set(n, k + 1);
    this.visits++;
    const v = rollVisit(g, n, k);
    v.line = opening(this, v);
    this.visit = v;
    if (this.visits === 1 && LOOT.potion.sample && !dry(g) && this.potions < this.potionCap) {
      this.potions++;
      this.seen = true;
      this.sampled = true;
      tell(this, say('sample'));
    }
    return v;
  }

  // The visit is over: one a stall, as ever.
  closeShop() {
    this.visit = null;
  }

  // Whether Nanni buys: not once the night is won, and in Survival not in its last LOOT.sellShut
  // seconds (the stall at 14:30), so nobody sells everything before dawn to bank it. Ranked never
  // shuts.
  sellOpen() {
    const g = this.g;
    return !g.levelComplete && !(g.mode === 's15' && g.time >= g.duration - LOOT.sellShut);
  }

  // A tab's rows, made anew from the hero as he stands: 'buy' (the wares, the potions, the
  // pouch), 'gamble' (the bundles), 'services' (his four old wares, Game.stallCards). SELL has
  // cells instead (cells). None without a shop open.
  rows(tab) {
    const v = this.visit;
    if (!v) return [];
    if (tab === 'buy') {
      const rows = v.wares.map((ware, i) => wareRow(this, v, i));
      if (LOOT.potion.visit > 0 && !dry(this.g)) rows.push(sundryRow(this, v, 'potion'));
      if (v.pouch) rows.push(sundryRow(this, v, 'pouch'));
      return rows;
    }
    if (tab === 'gamble') return v.bundles.map((b, i) => bundleRow(this, v, i));
    return tab === 'services' ? serviceRows(this, v) : [];
  }

  // What he carries, as cells: IN HAND (his weapons, his free slots, then what his gear grants,
  // HAND_MOST at most), the PACK's LOOT.pack, the BELT's places, and every sealed find, which is
  // only shown. With a shop open a thing's cell carries what Nanni would pay for it, and a
  // weapon's pane why he will not; without one (the inventory), a weapon's pane tells its figures.
  cells() {
    const g = this.g, p = g.player, shop = !!this.visit;
    const slots = p.weapons.map((w) => [w, false]);
    while (slots.length < g.maxWeapons) slots.push(null);
    for (const w of p.gearWeapons) slots.push([w, true]);
    const hand = slots.slice(0, HAND_MOST).map((s, i) => (s ? handCell(this, 'h' + i, s[0], s[1], shop) : cell('h' + i, 'hand')));
    const pack = [], belt = [];
    for (let i = 0; i < LOOT.pack; i++) {
      const item = this.pack[i];
      pack.push(item ? packCell(this, 'p' + i, item, shop) : cell('p' + i, 'pack'));
    }
    for (let i = 0; i < this.potionCap; i++) {
      belt.push(i < this.potions
        ? cell('b' + i, 'potion', { ref: { potion: i }, icon: 'potion', empty: false, pane: beltPane(this) })
        : cell('b' + i, 'potion'));
    }
    const sealed = g.collectedGear.map((it, i) => cell('s' + i, 'sealed', {
      ref: { gear: it }, icon: itemIcon(it), color: RARITIES[it.rarity].color, empty: false, pane: sealedPane(it),
    }));
    return { hand, pack, belt, sealed };
  }

  // The sheet of a row's or a cell's thing (ui/loot-ui.js ItemSheet): its title, its pane and
  // what may be done with it now, asked anew on every draw. shop: asked from the shop, where a
  // pack item and an unbound weapon in hand can be sold (or a pack item dropped while Nanni is
  // not buying); else from the inventory, where a pack item can be dropped.
  sheet(ref, { shop = false } = {}) {
    const r = ref || {};
    if (r.item) return packSheet(this, r.item, shop);
    if (r.w) return handSheet(this, r.w, shop);
    if (r.gear) return { title: 'Sealed find', pane: sealedPane(r.gear), actions: [] };
    if (Number.isInteger(r.potion)) return { title: 'Potion', pane: beltPane(this), actions: [] };
    const row = rowOf(this, r);
    if (!row) return { title: KIND[0], pane: pane(), actions: [] };
    // A sheet's labels carry the price where a row's button has it beside it.
    const actions = [], disabled = row.disabled, priced = (short) => `${short} · ${row.price}`;
    if (row.primary) actions.push(action(row.primary.id, priced(row.primary.short), { disabled, confirm: row.primary.confirm }));
    if (row.secondary) actions.push(action(row.secondary.id, priced(row.secondary.short), { disabled, confirm: !!this.visit.late }));
    return { title: row.kind === 'ware' ? KIND[row.q] : TITLE[row.kind], pane: row.pane, actions };
  }

  // The one door the screens act through: an action's id (a sheet's, or a row's primary's or
  // secondary's) on a ref, and for 'swap' the weapon to put away. { ok, said?, why?, how?, item? }:
  // said is Nanni's line for it, why the reason it was refused, item a bundle's for its reveal.
  act(ref, id, arg) {
    const v = this.visit;
    if (v) v.said = null;
    const res = run(this, ref || {}, id, arg);
    return v && v.said ? { ...res, said: v.said } : res;
  }

  // Ware i bought. to: 'auto', as its row's primary reads (reforged onto his weapon of the kind,
  // into a free slot, else to the pack), or 'pack'. The hero is read as he stands at the press,
  // not as the visit was rolled: a sale may have freed a slot since, a service bound a weapon.
  // The place and the gold are checked before any gold moves; what is paid is the item's worth
  // from then on. { ok, how?: 'reforge' | 'slot' | 'pack', why? }
  buy(i, to = 'auto') {
    const v = this.visit, ware = v && v.wares[i];
    if (!ware) return refuse(this, WHY.gone);
    const d = dealOf(this, ware, to), item = ware.item;
    if (d.why) return refuse(this, d.why);
    item.worth = ware.price;
    if (d.route === 'pack') this.pack.push(item);
    else if (!arm(this, item)) {
      item.worth = 0;
      return refuse(this, WHY.slot);
    }
    pay(this, ware.price);
    ware.sold = true;
    sfx('buy');
    tell(this, say('buy', notes(v).bought++));
    return { ok: true, how: d.route };
  }

  // A Healing Potion ('potion': onto the belt, while the visit has one and the belt a place) or
  // the Belt Pouch ('pouch': the belt's last place, once a run). { ok, why? }
  buySundry(id) {
    const v = this.visit;
    if (!v || (id !== 'potion' && id !== 'pouch')) return refuse(this, WHY.gone);
    const why = sundryBar(this, v, id);
    if (why) return refuse(this, why);
    if (id === 'potion') {
      pay(this, v.potionPrice);
      v.potions--;
      this.potions++;
    } else {
      pay(this, v.pouchPrice);
      this.potionCap = LOOT.potion.most;
    }
    this.seen = true;
    sfx('buy');
    tell(this, say('buy', notes(v).bought++));
    return { ok: true };
  }

  // Bundle i bought: paid, and its item, rolled as the shop opened, lands in the pack, worth what
  // it would have cost on the shelf (so no outcome sells for what the bundle cost). The screen
  // then reveals it. It always needs a free cell, and a hand that could ever hold its kind.
  // { ok, item?, why? }
  gamble(i) {
    const v = this.visit, b = v && v.bundles[i];
    if (!b) return refuse(this, WHY.gone);
    const why = bundleBar(this, b);
    if (why) return refuse(this, why);
    pay(this, b.price);
    b.sold = true;
    b.item.worth = listPrice(b.item, v.m, b.sig);
    this.pack.push(b.item);
    this.stats.bundles++;
    tell(this, say('bundle'));
    return { ok: true, item: b.item };
  }

  // One of Nanni's four old services, by its id: the card is made anew here (Game.stallCards) and
  // taken by Game.takeCard, which is paid as ever; the gold is only counted. No card is kept from
  // one press to the next: a Whetstone's card for a weapon sold since would give that weapon back.
  // LOOT.services a visit, and no Healing Draught at full health. What is kept of the job is its
  // row as it read at the press, only to be shown: the job may leave the game no card to deal for
  // it (a Relic Polish on his last relic under its top), and its DONE row must stand all the same.
  // { ok, said?, why? }
  serve(id) {
    const g = this.g, v = this.visit;
    if (!v) return refuse(this, WHY.gone);
    const c = g.stallCards().find((x) => x.id === id);
    if (!c) return refuse(this, WHY.idle);
    const why = notes(v).jobs.includes(id) ? say('oneJob') : serviceBar(this, v, c);
    if (why) return refuse(this, why);
    const info = g.cardInfo(c), told = g.takeCard(c);
    if (!told) return refuse(this, say('poor'));
    v.served++;
    notes(v).jobs.push(id);
    notes(v).done[id] = serviceRow(this, v, c, info, true);
    this.stats.spent += c.price;
    g.stats.spent = (g.stats.spent || 0) + c.price;
    return { ok: true, said: tell(this, `${told.name} · ${told.sub}`) };
  }

  // Whether Nanni would buy a thing, { w } in hand or { item } in the pack, and for how much: a
  // quarter of what was paid for it, or scrap by its level for what never was bought (forge.js
  // sellPrice). Not below ground, not while he is not buying (sellOpen), never a bound weapon.
  // { ok, gold, why? }
  canSell(ref) {
    const g = this.g, no = (why) => ({ ok: false, gold: 0, why });
    if (g.inCrypt && !LOOT.cryptBag) return no(WHY.crypt);
    if (!this.sellOpen()) return no(say(g.levelComplete ? 'won' : 'shut'));
    if (ref.w) {
      if (!g.player.weapons.includes(ref.w) && !ref.w.fromGear) return no(WHY.hand);
      const reason = this.bound(ref.w);
      return reason ? no(boundWhy(reason, true)) : { ok: true, gold: sellPrice(this.itemOf(ref.w)) };
    }
    return this.pack.includes(ref.item) ? { ok: true, gold: sellPrice(ref.item) } : no(WHY.pack);
  }

  // A thing sold. The gold is his to spend, but it is not gold found: the run's count of that
  // (Game.stats.gold, which the milestones and the results read) does not move.
  sell(ref) {
    const g = this.g, p = g.player, can = this.canSell(ref);
    if (!can.ok) {
      sfx('deny');
      tell(this, can.why);
      return can;
    }
    let item = ref.item;
    if (ref.w) {
      item = this.itemOf(ref.w);
      if (!unhand(this, ref.w)) {
        refuse(this, BOUND.last);
        return { ok: false, gold: 0, why: BOUND.last };
      }
    } else this.pack.splice(this.pack.indexOf(item), 1);
    p.overcharges = Math.max(0, p.overcharges - (item.over || 0));
    g.gold += can.gold;
    this.stats.sold += can.gold;
    g.stats.spent = (g.stats.spent || 0) - can.gold;
    sfx('sell');
    if (this.visit) tell(this, say('sold', notes(this.visit).sold++));
    return { ok: true, gold: can.gold };
  }

  // The gold the run has found, for the gold milestones (LOOT.grossGold): what was picked up, not
  // what is left of it after shopping. The same figure as the gold in hand for every run that
  // spends nothing, and for one whose gold is set by hand.
  goldFound() {
    const g = this.g;
    return LOOT.grossGold ? Math.max(g.gold, g.stats.gold) : g.gold;
  }

  // With the milestones reading gold in hand instead (LOOT.grossGold off): the first of them he
  // meets now that paying this price would take him back under, for the shop to warn of; else null.
  goldWarning(price) {
    if (LOOT.grossGold) return null;
    const gold = this.g.gold;
    return this.goldMarks.find((mark) => gold >= mark.at && mark.at > gold - price) || null;
  }
}

// ------------------------------------------------------------ the rules --

// No potion is sold, given or of use: under the Blood Pact, and under the Oath of Famine.
const dry = (g) => g.player.potionMul <= 0 || g.oath.famine;
// The share of his health a potion heals, in percent, as Loot.drink gives it: what his boons leave
// of it (the Lantern of Truth's half), times what every heal of his does (the Paladin's Devotion,
// Player.heal).
const healShare = (p) => Math.round(LOOT.potion.heal * p.potionMul * p.healMul * 100);
// A Healing Potion's line, on Nanni's shelf and on the belt alike. It names no key: the one that
// drinks differs by keyboard, pad and touch, the HUD's own row shows it (potion-hud.js), and
// nothing here reads the input.
const potionWords = (p) => `Heals ${healShare(p)}% of your health. Drink it from your belt.`;
// The weapons in hand that may be swapped out.
const unbound = (L) => L.g.player.weapons.filter((w) => L.bound(w) === null);
// A plain item has only levels to teach, and Overcharges if it carries any: with neither to give
// the weapon in hand, taking it would use it up for nothing.
const idle = (item, w) => item.q === 0 && w.level >= Math.min(MAX_WEAPON_LEVEL, item.lvl) && !(item.over > 0);

// What Nanni says, kept on the open visit for his line in the shop's header (the screen times how
// long it shows: no clock of the game's runs while his shop is open). The words back.
function tell(L, text) {
  const v = L.visit;
  if (v && text) {
    v.said = text;
    v.saidAt = 0;
  }
  return text;
}
// An act refused at the press: the sound, the reason as Nanni's line, and the answer.
function refuse(L, why) {
  sfx('deny');
  tell(L, why);
  return { ok: false, why };
}
// Gold paid to Nanni: out of the hand, into what the run has spent at his stall.
function pay(L, n) {
  const g = L.g;
  g.gold -= n;
  L.stats.spent += n;
  g.stats.spent = (g.stats.spent || 0) + n;
}

// Nanni's line as his shop opens, by what he sees: Ea-nāṣir himself; copper on anyone else; a
// night already won, or one he buys nothing more in (Survival's last minute, and for as long as
// the night runs on past its clock: by the visit's selling, not its late line, which is gone
// once no second is left); an oath or a pact that leaves him no draughts to sell; else his
// greetings in turn.
function opening(L, v) {
  const g = L.g, p = g.player, n = L.visits - 1;
  if (p.id === 'eanasir') return say('eanasir', n);
  if (p.weapons.some(isCopper)) return say('copper');
  if (g.levelComplete) return say('won');
  if (!v.selling) return say('shut');
  if (g.oath.famine) return say('famine');
  if (p.potionMul <= 0) return say('pact');
  return say('greet', n);
}

// A weapon taken out of the hand, by a swap or a sale: Game.removeWeapon (its hit channel freed,
// its shots and its raised dead fading), then what that leaves behind, as a weapon lost to copper
// leaves nothing. removeWeapon alone ends only what is `persistent` and shortens what has a `dur`:
// a Grave Hollow's pit has neither and would cave in after the sale, and Puffcap's mushrooms are
// kept by `shroomOf`. False if the game will not take it (his last).
function unhand(L, w) {
  const g = L.g;
  if (!g.removeWeapon(w.id)) return false;
  g.effects = g.effects.filter((fx) => fx.w !== w && fx.shroomOf !== w);
  for (const e of [...g.enemies, ...(g.forestState?.enemies || [])]) e.hitT[w.src] = 0;
  return true;
}

// The work of Loot.equip, without its sound (a ware bought straight into the hand has the
// purchase's).
// Reforge: the weapon keeps the higher level and takes the item's craft, its old one gone; a
// plain item only teaches levels and leaves the craft in hand alone, and where it raised a weapon
// without one, that weapon remembers what the item cost. The item's own figures are added.
// Slot: a level-up card's guard again (Game.addWeapon checks nothing), then the weapon at the
// item's level with its craft, its price and its figures.
// Swap: swapOut, in hand and not bound, becomes an item in the pack cell the item leaves (or in
// a free one), and the slot case follows. Asked for while a slot is free, it is done all the same.
// A weapon that comes out of the pack then waits one full cooldown: each weapon put in hand is a
// new one, ready in a third of a second, and the inventory opens at any moment, so without the
// wait a swap out and back would fire a long cooldown again at once (a Banshee Bell's fear, made
// permanent). A ware straight off the shelf keeps the new weapon's start, as a level-up's does.
function arm(L, item, swapOut = null) {
  const g = L.g, p = g.player, id = item.id, can = L.canEquip(item), at = L.pack.indexOf(item);
  const lvl = Math.min(MAX_WEAPON_LEVEL, item.lvl);
  if (can.how === 'reforge') {
    const w = can.target, was = w.level;
    if (idle(item, w)) return false;
    w.level = Math.max(w.level, lvl);
    if (item.q > 0) setCraft(w, item);
    else if (!w.loot && w.level > was && item.worth > 0) w.paid = Math.max(w.paid || 0, item.worth);
    w.over += item.over || 0;
    w.dmgDealt += item.dealt || 0;
    w.kills += item.kills || 0;
    w.recompute();
    if (at >= 0) L.pack.splice(at, 1);
    return true;
  }
  const swap = !!swapOut && (can.how === 'swap' || can.how === 'slot');
  if (can.how !== 'slot' && !swap) return false;
  if (swap && (!p.weapons.includes(swapOut) || L.bound(swapOut) !== null || (at < 0 && L.pack.length >= LOOT.pack))) return false;
  const held = p.weapons.length - (swap ? 1 : 0); // in hand once swapOut has gone
  if (g.ownsWeapon(id) || p.gearRanks.weapons.has(id) || !g.weaponOpen(id) || held >= g.maxWeapons) return false;
  const out = swap ? L.itemOf(swapOut) : null;
  if (swap && !unhand(L, swapOut)) return false;
  const w = g.addWeapon(id, lvl);
  if (item.q > 0) setCraft(w, item);
  else if (item.worth > 0) w.paid = item.worth;
  w.over = item.over || 0;
  w.dmgDealt = item.dealt || 0;
  w.kills = item.kills || 0;
  w.since = item.since ?? g.time;
  w.recompute();
  if (at >= 0) w.cd = Math.max(w.cd, w.s.cd || 0);
  if (out && at >= 0) L.pack[at] = out;
  else if (out) L.pack.push(out);
  else if (at >= 0) L.pack.splice(at, 1);
  return true;
}

// What act does for each action's id, and its answer in act's own keys.
function run(L, ref, id, arg) {
  if ((id === 'equip' || id === 'swap') && ref.item) {
    // Only what lies in the pack is put in hand through this door, as only that is sold or dropped
    // through it: an item is one thing, and one already equipped, sold or dropped is spent, though
    // a sheet may hold its ref a frame longer.
    if (!L.pack.includes(ref.item)) return refuse(L, WHY.pack);
    const swapOut = id === 'swap' ? arg : null, can = L.canEquip(ref.item);
    if (id === 'swap' && !swapOut) return refuse(L, WHY.hand);
    if (L.equip(ref.item, swapOut)) return { ok: true, how: can.how === 'reforge' || !swapOut ? can.how : 'swap' };
    const reason = swapOut ? L.bound(swapOut) : null;
    return { ok: false, why: equipBar(ref.item, can) || (reason ? boundWhy(reason, !!L.visit) : WHY.slot) };
  }
  if (id === 'sell') {
    const sale = L.sell(ref);
    return sale.ok ? { ok: true } : { ok: false, why: sale.why };
  }
  if (id === 'drop' && ref.item) {
    const below = L.g.inCrypt && !LOOT.cryptBag;
    return L.drop(ref.item) ? { ok: true } : { ok: false, why: below ? WHY.crypt : WHY.pack };
  }
  if (id === 'buy' && Number.isInteger(ref.ware)) return L.buy(ref.ware, 'auto');
  if (id === 'buy' && ref.sundry) return L.buySundry(ref.sundry);
  if (id === 'buy' && ref.service) return L.serve(ref.service);
  if (id === 'pack' && Number.isInteger(ref.ware)) return L.buy(ref.ware, 'pack');
  if (id === 'gamble' && Number.isInteger(ref.bundle)) return L.gamble(ref.bundle);
  return { ok: false, why: WHY.gone };
}

// How a ware would be taken as he stands now, and what stands in the way: can (Loot.canEquip of
// its item), route (how the purchase would go: 'reforge' or 'slot' straight into the hand, else
// 'pack') and why (null when it can be bought so). A kind he could put in no hand at all, his
// weapons all bound and his slots full, is not sold him even for the pack.
function dealOf(L, ware, to = 'auto') {
  const item = ware.item, can = L.canEquip(item);
  const direct = can.how === 'slot' || (can.how === 'reforge' && !idle(item, can.target));
  const route = to === 'auto' && direct ? can.how : 'pack';
  const why = ware.sold ? WHY.sold
    : !can.how ? (can.why === WHY.slot ? say('noHand') : can.why)
    : route === 'pack' && L.pack.length >= LOOT.pack ? say('packFull')
    : L.g.gold < ware.price ? say('poor') : null;
  return { can, route, why };
}
// What stands in the way of putting a pack item in hand, or null: canEquip's reason, or a plain
// item with nothing to teach the weapon of its kind.
function equipBar(item, can) {
  if (!can.how) return can.why;
  const w = can.target;
  return can.how === 'reforge' && idle(item, w) ? `Your ${w.def.name} is level ${w.level} already.` : null;
}
// What stands in the way of a bundle, or null: its result lands in the pack, so it needs a cell,
// and as a ware a hand that could ever hold its kind.
function bundleBar(L, b) {
  const can = L.canEquip(b.item);
  if (b.sold) return WHY.sold;
  if (!can.how) return can.why === WHY.slot ? say('noHand') : can.why;
  if (L.pack.length >= LOOT.pack) return say('packFull');
  return L.g.gold < b.price ? say('poor') : null;
}
// Of a potion or the pouch.
function sundryBar(L, v, id) {
  const g = L.g;
  if (dry(g)) return say(g.oath.famine ? 'famine' : 'pact');
  if (id === 'potion') {
    if (v.potions <= 0) return WHY.sold;
    if (L.potions >= L.potionCap) return say('beltFull');
    return g.gold < v.potionPrice ? say('poor') : null;
  }
  if (!v.pouch || L.potionCap >= LOOT.potion.most) return WHY.sold;
  return g.gold < v.pouchPrice ? say('poor') : null;
}
// Of a service's card: the visit's jobs are used up, a draught at full health (gold for nothing),
// too little gold.
function serviceBar(L, v, c) {
  const g = L.g, p = g.player;
  if (v.served >= LOOT.services) return say('oneJob');
  if (c.id === 'heal' && p.hp >= p.maxHp) return WHY.full;
  return g.gold < c.price ? say('poor') : null;
}

// ----------------------------------------------- rows, cells and sheets --

// An item's or a craft's lines as a pane holds them: the affix lines, and a Unique's power apart.
function craftLines(x) {
  const all = x && x.q > 0 ? lootLines(x) : [], power = all.find((l) => l.power);
  return {
    power: power ? { text: power.text, color: power.color } : null,
    lines: all.filter((l) => !l.power).map((l) => ({ text: l.text, tier: l.tier, color: l.color })),
  };
}
// The craft now on a weapon in hand, for the pane to set beside the item's; null if it has none.
const handOf = (w) =>
  (w && w.loot ? { title: lootTitle(w.loot, w.def), color: qualityOf(w.loot).ink, ...craftLines(w.loot) } : null);

// An item's pane: its name behind its mark in its quality's ink, the line under it, its lines,
// and the craft in hand it would stand against. o: what will happen, the dawn line, the reason.
function itemPane(L, item, o) {
  const def = WEAPONS[item.id];
  return pane({
    title: lootTitle(item, def), color: qualityOf(item).ink, sub: lootSub(item, def, item.lvl),
    ...craftLines(item), hand: handOf(L.holder(item.id)), ...o,
  });
}

// "Swap it for Throwing Axe." where one weapon in hand may go, "... one of 3 weapons." for more.
function swapWords(L) {
  const free = unbound(L);
  return `Swap it for ${free.length === 1 ? free[0].def.name : `one of ${free.length} weapons`}.`;
}
// What taking an item would do, as its pane tells it before anything is paid or lost; null where
// nothing would happen. packed: the item lies in the pack already (else it is on the shelf).
function willOf(L, item, can, packed) {
  const lvl = Math.min(MAX_WEAPON_LEVEL, item.lvl);
  if (can.how === 'reforge') {
    const w = can.target, name = w.def.name;
    if (can.replaces) return { text: `Replaces: ${lootTitle(w.loot, w.def)}.`, color: LOSS };
    if (idle(item, w)) return packed ? null : { text: 'Goes to your pack.', color: TEXT };
    if (item.q === 0) {
      return { text: lvl > w.level ? `Teaches your ${name} level ${lvl}.` : `Gives your ${name} its Overcharges.`, color: TEXT };
    }
    const level = lvl > w.level ? `Its level rises to ${lvl}.` : `Its level (${w.level}) stays.`;
    return { text: `Reforges your ${name}. ${level}`, color: TEXT };
  }
  if (can.how === 'slot') return { text: `New weapon, level ${lvl}. Goes to a free slot.`, color: TEXT };
  if (can.how !== 'swap') return null;
  const full = packed ? 'Hands full.' : 'Hands full: goes to your pack.';
  return { text: `New weapon, level ${lvl}. ${full} ${swapWords(L)}`, color: TEXT };
}

// A ware's row on BUY. Its primary reads how it would be taken now (two presses where that would
// lose a craft in hand, and for everything at the night's last stall); its secondary sends it to
// the pack instead, where the primary does not already and a cell is free.
function wareRow(L, v, i) {
  const ware = v.wares[i], item = ware.item, d = dealOf(L, ware);
  const replaces = d.route === 'reforge' && d.can.replaces;
  const [label, short] = replaces ? ['BUY · REPLACE', 'REPLACE'] : d.route === 'reforge' ? ['BUY · REFORGE', 'REFORGE']
    : d.route === 'slot' ? ['BUY · EQUIP', 'EQUIP'] : ['BUY · TO PACK', 'PACK'];
  const toPack = !ware.sold && d.route !== 'pack' && L.pack.length < LOOT.pack;
  return {
    key: 'ware' + i, kind: 'ware', i, id: null, ref: { ware: i }, icon: WEAPONS[item.id].icon, cover: false, q: item.q,
    tag: L.holder(item.id) ? '' : 'LV ' + item.lvl, price: ware.price, poor: L.g.gold < ware.price, sold: ware.sold,
    disabled: !!d.why,
    pane: itemPane(L, item, { will: ware.sold ? null : willOf(L, item, d.can, false), late: v.late, why: d.why }),
    primary: ware.sold ? null : { id: 'buy', label, short, confirm: replaces || !!v.late },
    secondary: toPack ? { id: 'pack', label: 'TO PACK', short: 'TO PACK' } : null,
  };
}

// A bundle's row on GAMBLE: the weapon is told, its quality is not (its row, its pane and its
// sheet show nothing of the item), only the visit's own odds.
function bundleRow(L, v, i) {
  const b = v.bundles[i], item = b.item, def = WEAPONS[item.id], can = L.canEquip(item), why = bundleBar(L, b);
  const odds = ODDS.gamble[v.tier - 1].map((share, q) => `${QUALITY[q + 1].name} ${share}%`).join(' · ');
  const text = `Quality unknown until bought. ${odds}. Lands in your pack.${can.how === 'swap' ? ' ' + swapWords(L) : ''}`;
  const held = L.holder(item.id);
  return {
    key: 'bundle' + i, kind: 'bundle', i, id: null, ref: { bundle: i }, icon: def.icon, cover: true, q: 0,
    tag: held ? '' : 'LV ' + item.lvl, price: b.price, poor: L.g.gold < b.price, sold: b.sold, disabled: !!why,
    pane: pane({
      title: 'Unknown ' + def.name, sub: 'LV ' + item.lvl, will: b.sold ? null : { text, color: TEXT }, late: v.late, why,
      hand: handOf(held),
    }),
    primary: b.sold ? null : { id: 'gamble', label: 'GAMBLE', short: 'GAMBLE', confirm: !!v.late },
    secondary: null,
  };
}

// The Healing Potion's row and the Belt Pouch's on BUY.
function sundryRow(L, v, id) {
  const g = L.g, potion = id === 'potion', price = potion ? v.potionPrice : v.pouchPrice;
  const sold = potion ? v.potions <= 0 : L.potionCap >= LOOT.potion.most, why = sundryBar(L, v, id);
  const told = potion
    ? { title: 'Healing Potion', sub: potionWords(g.player) }
    : { title: 'Belt Pouch', sub: 'One more place on your belt, for the rest of the night.' };
  return {
    key: id, kind: id, i: null, id, ref: { sundry: id }, icon: potion ? 'potion' : 'i_pouch', cover: false, q: 0,
    tag: potion && !sold ? '×' + v.potions : '', price, poor: g.gold < price, sold, disabled: !!why,
    pane: pane({ ...told, why }),
    primary: sold ? null : { id: 'buy', label: 'BUY', short: 'BUY', confirm: false },
    secondary: null,
  };
}

// One of Nanni's old services as a row, from its card and what the game says of it (Game.cardInfo):
// the price is cut from the card's text, where it stands last, as the card's own screen cuts it
// (ui/trophy.js), and the text's braces, which mark its figures there, are dropped. done: it was
// taken at this visit.
function serviceRow(L, v, c, info, done) {
  const g = L.g, tail = ` {${c.price}} gold.`;
  const text = (info.desc.endsWith(tail) ? info.desc.slice(0, -tail.length) : info.desc).replace(/[{}]/g, '');
  const why = done ? null : serviceBar(L, v, c);
  return {
    key: 'svc_' + c.id, kind: 'service', i: null, id: c.id, ref: { service: c.id }, icon: info.icon, cover: false, q: 0,
    tag: done ? 'DONE' : '', price: c.price, poor: g.gold < c.price, sold: done, disabled: done || !!why,
    pane: pane({ title: info.name, color: SERVICE, sub: text, why }),
    primary: done ? null : { id: 'buy', label: 'BUY', short: 'BUY', confirm: false },
    secondary: null,
  };
}
// Nanni's four old services as rows, in his wares' order (game/stall.js WARES, the order the game
// deals them in): each from the card the game would deal now (Game.stallCards). A job taken at
// this visit that the game deals no card for any more keeps the row it was taken from (Loot.serve),
// so its DONE stays in its place and no other row moves up under the focus.
function serviceRows(L, v) {
  const g = L.g, { jobs, done } = notes(v), dealt = g.stallCards();
  return Object.keys(WARES).map((id) => {
    const c = dealt.find((x) => x.id === id);
    return c ? serviceRow(L, v, c, g.cardInfo(c), jobs.includes(id)) : done[id] || null;
  }).filter(Boolean);
}

// The row a ref names, as it stands now; null without a shop, or for a ref that names none.
function rowOf(L, ref) {
  const v = L.visit;
  if (!v) return null;
  if (Number.isInteger(ref.ware)) return v.wares[ref.ware] ? wareRow(L, v, ref.ware) : null;
  if (Number.isInteger(ref.bundle)) return v.bundles[ref.bundle] ? bundleRow(L, v, ref.bundle) : null;
  if (ref.sundry === 'potion' || ref.sundry === 'pouch') return sundryRow(L, v, ref.sundry);
  return serviceRows(L, v).find((row) => row.id === ref.service) || null;
}

// A weapon in hand as a pane. sale: Loot.canSell of it, asked at the stall, where the pane says
// what Nanni pays or why he will not; null in the inventory, where it tells what the weapon has
// done this run and what binds it.
function weaponPane(L, w, sale) {
  const reason = L.bound(w);
  const will = !sale ? { text: `Dealt ${Math.round(w.dmgDealt)} damage · ${w.kills} slain.`, color: DIM }
    : sale.ok ? { text: `Nanni pays ${sale.gold} gold.`, color: TEXT } : null;
  return pane({
    title: w.loot ? lootTitle(w.loot, w.def) : w.def.name, color: qualityOf(w.loot).ink,
    sub: lootSub(w.loot || PLAIN, w.def, w.level), will,
    why: sale ? sale.why || null : reason ? boundWhy(reason, false) : null,
    ...craftLines(w.loot),
  });
}
// A pack item as a pane: what equipping it would do, or why it cannot be.
function packPane(L, item) {
  const can = L.canEquip(item), why = equipBar(item, can);
  return itemPane(L, item, { will: why ? null : willOf(L, item, can, true), why });
}
// A potion on the belt, and a piece of gear found tonight (it stays sealed: the pane only names it).
function beltPane(L) {
  const p = L.g.player, why = p.potionMul <= 0 ? say('pact') : null;
  return pane({ title: 'Healing Potion', sub: potionWords(p), why });
}
const sealedPane = (it) => pane({ title: itemName(it), color: RARITIES[it.rarity].color, sub: 'Sealed. Opened after the night.' });

function handCell(L, key, w, extra, shop) {
  const q = craftQ(w), sale = shop ? L.canSell({ w }) : null;
  return cell(key, 'hand', {
    ref: { w }, icon: w.def.icon, q, color: QUALITY[q].color, lvl: w.level, evolved: w.evolved, bound: L.bound(w),
    extra, empty: false, price: sale && sale.ok ? sale.gold : null, pane: weaponPane(L, w, sale),
  });
}
function packCell(L, key, item, shop) {
  const sale = shop ? L.canSell({ item }) : null;
  return cell(key, 'pack', {
    ref: { item }, icon: WEAPONS[item.id].icon, q: item.q, color: QUALITY[item.q].color, lvl: item.lvl, empty: false,
    price: sale && sale.ok ? sale.gold : null, pane: packPane(L, item),
  });
}

// A pack item's sheet: the way it can be put in hand now (one of EQUIP, REFORGE, REPLACE, TAKE
// ITS LEVELS, SWAP FOR... with a choice for each weapon that may go), then SELL at the stall
// while Nanni buys, else DROP, so a full pack can always be emptied. An item no longer in the
// pack (the sheet is asked once more as it closes) has no action left.
function packSheet(L, item, shop) {
  const g = L.g, can = L.canEquip(item), actions = [];
  if (L.pack.includes(item)) {
    if (can.how === 'slot') actions.push(action('equip', 'EQUIP'));
    else if (can.how === 'reforge' && item.q === 0) {
      actions.push(action('equip', 'TAKE ITS LEVELS', { disabled: idle(item, can.target) }));
    } else if (can.how === 'reforge') {
      actions.push(action('equip', can.replaces ? 'REPLACE' : 'REFORGE', { confirm: can.replaces }));
    } else if (can.how === 'swap') {
      const choices = unbound(L).map((w) => ({ label: `${w.def.name} LV ${w.level}`, arg: w }));
      actions.push(action('swap', 'SWAP FOR...', { choices }));
    }
    if (shop && L.sellOpen()) {
      actions.push(action('sell', 'SELL ' + sellPrice(item), { disabled: !L.canSell({ item }).ok, confirm: item.q >= 2 }));
    } else actions.push(action('drop', 'DROP', { disabled: !!g.inCrypt && !LOOT.cryptBag, confirm: true }));
  }
  return { title: KIND[item.q], pane: packPane(L, item), actions };
}
// A weapon in hand's sheet: SELL at the stall for one Nanni would buy, and nothing else anywhere
// (there is no unequip).
function handSheet(L, w, shop) {
  const sale = shop ? L.canSell({ w }) : null;
  const actions = sale && sale.ok ? [action('sell', 'SELL ' + sale.gold, { confirm: true })] : [];
  return { title: KIND[w.loot ? w.loot.q : 0], pane: weaponPane(L, w, sale), actions };
}
