// The run's loot: the belt of potions and every rule of Nanni's shop at his stall. What may be
// bought, gambled, sold, worn or put away, what each row, cell and sheet of the two screens says
// (ui/shop.js, ui/bag.js), and every move of gold are here, so the screens hold no rule: they draw
// what they are given and ask through act. The shapes they draw (a Pane, a Cell, an Action) and the
// pane of a piece of gear are exported for the village's model too (ui/village-trade.js), so one
// piece reads the same at the stall and in the village.
// Gear moves through the run's kit (Game.kit, game/loot/kit.js): its copy of the shared stash, the
// worn gear and the bank. Nothing is saved while the run lasts: the run's report carries the
// moves and the save settles them when the run ends (shared/profile.js). The belt is never saved.
// Nothing here draws, and nothing here rolls a die. The stall's gear and its gambles come from
// shared/trade.js's private stream, which the server rolls again; buying, selling, gambling,
// wearing, tucking and drinking roll nothing. So a night without shopping, and every bot's, rolls
// the same dice as a night with no shop at all: a bot's one trace is a potion tucked into a belt it
// never drinks from, in place of a heal that would have done nothing at full health.

import { LOOT } from '../../data/loot.js';
import { say } from '../../data/nanni.js';
import { stallNo, rollVisit } from './stock.js';
import { WARES } from '../stall.js';
import { isCopper } from '../../data/copper.js';
import { sfx } from '../../engine/audio.js';
import { MAX_STASH } from '../../shared/profile.js';
import {
  RARITIES, LEGENDARY, SLOTS, SLOT_NAMES, POWERS, itemIcon, slotIcon, itemName, itemLines, itemPrice, itemIdentified,
  legendaryChance, sellLabel,
} from '../../shared/items.js';
import { KINDS, STALL_GAMBLES, stallGambleMinute, stallGambleItem } from '../../shared/trade.js';

// A pane's inks: a plain line, a quiet one, a service's name.
const TEXT = '#c0cbdc', DIM = '#8b9bb4', SERVICE = '#feae34';
// A sheet's title where the thing has no name of its own.
const TITLE = { potion: 'Potion', pouch: 'Belt Pouch', service: 'Service' };
// Why a thing cannot be done, where the words are neither Nanni's own (data/nanni.js) nor the
// kit's (game/loot/kit.js).
const WHY = {
  full: 'Full health',
  sold: 'Sold.',
  gone: 'The stall is gone.',
  idle: 'Nothing for it to work on.',
  none: 'Nothing there.',
  throws: 'Three throws a visit.',
};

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

// The three shapes the screens draw (ui/loot-ui.js), each with every field always there.
export const pane = (o) => ({ title: '', color: TEXT, sub: '', lines: [], why: null, power: null, worn: null, ...o });
export const cell = (key, kind, o) => ({
  key, kind, ref: null, icon: null, q: 0, color: RARITIES[0].color, empty: true, price: null, cover: false,
  unidentified: false, sold: false, pane: null, ...o,
});
export const action = (id, label, o) => ({ id, label, disabled: false, why: null, confirm: false, ...o });
// A row's button: why is the reason it cannot be pressed now, or null.
const button = (id, label, short, confirm, why = null) => ({ id, label, short, confirm, disabled: !!why, why });

export class Loot {
  // Fields only: it is made inside Game's constructor, before the hero exists, so it reads none
  // of him, and it rolls nothing.
  constructor(g) {
    this.g = g;
    this.potions = 0; // on the belt
    this.potionCap = LOOT.potion.base; // the belt's places; the Belt Pouch's one more
    this.seen = false; // a potion has been on the belt: from then on the HUD shows it, empty too
    this.drinkAt = -Infinity; // when he last drank, on the game's clock (it runs in crypts)
    this.healed = 0; // and what that drink healed, for the HUD's +N
    this.visits = 0; // shops opened this run
    this.visit = null; // the shop open now (stock.js rollVisit)
    this.lastShop = null; // the last stall's visit: reopened, its shop keeps its stock
  }

  // ------------------------------------------------------------ potions --

  // Whether a potion walked over at full health would go onto the belt: there is room on it, and
  // the Blood Pact, under which a potion does nothing, is not sworn.
  canTuck() {
    return this.g.player.potionMul > 0 && this.potions < this.potionCap;
  }

  // A potion walked over at full health (pickups.js): onto the belt while it can be (canTuck),
  // instead of being wasted. True if it was kept.
  tuck() {
    if (!this.canTuck()) return false;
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
    sfx('drinkPotion');
    return true;
  }

  // ---------------------------------------------------------- the stall --

  // Nanni's shop opened (ui/shop.js, for the stall's entry in Game.trophyQueue). The first call
  // for a stall makes its visit, here and nowhere sooner, and counts it; while that shop is open
  // later calls give the same visit. The run's first shop puts one potion on the belt for
  // nothing, where there is room and a potion is of use.
  openShop() {
    const g = this.g, n = stallNo(g);
    if (this.lastShop?.n === n) {
      this.visit = this.lastShop;
      return this.visit;
    }
    this.visits++;
    const v = rollVisit(g, n);
    v.line = opening(this);
    this.visit = this.lastShop = v;
    if (this.visits === 1 && LOOT.potion.sample && !dry(g) && this.potions < this.potionCap) {
      this.potions++;
      this.seen = true;
      tell(this, say('sample'));
    }
    return v;
  }

  // Leave the overlay. Reopening this stall keeps stock, jobs and gambles already taken.
  closeShop() {
    if (this.visit) {
      // Keep the stock, not the farewell. After leaving, circling through
      // the same stall must not pull the player out of the fight again.
      this.visit.said = null;
      this.visit.saidAt = 0;
      if (this.g.stall?.pk) this.g.stall.pk.tradeAt = this.g.clock + 0.25;
    }
    this.visit = null;
  }

  // A tab's rows, made anew from the hero as he stands: 'buy' (the stall's gear, the potions, the
  // pouch), 'gamble' (the wrapped kinds), 'services' (Game.stallCards). SELL
  // has cells instead (cells). None without a shop open.
  rows(tab) {
    const v = this.visit;
    if (!v) return [];
    if (tab === 'buy') {
      const rows = v.gear.map((ware, c) => wareRow(this, v, c));
      if (LOOT.potion.visit > 0 && !dry(this.g)) rows.push(sundryRow(this, v, 'potion'));
      if (v.pouch) rows.push(sundryRow(this, v, 'pouch'));
      return rows;
    }
    if (tab === 'gamble') return v.kinds.map((kind, j) => bundleRow(this, v, j));
    return tab === 'services' ? serviceRows(this, v) : [];
  }

  // What he carries, as cells: WORN (his eight slots in SLOTS order), the STASH's twelve, the
  // BELT's places and the FINDS still undecided. With a shop open a piece's cell carries what
  // Nanni pays for it. An empty worn slot carries its faint outline icon (shared/items.js slotIcon:
  // a bow for a ranged hero's weapon), so each of the eight reads as its slot.
  cells() {
    const g = this.g, kit = g.kit, shop = !!this.visit;
    const worn = SLOTS.map((slot) => {
      const it = g.gear[slot];
      return it ? gearCell(this, 'w' + slot, 'worn', { worn: slot }, it, shop, gearPane(this, it, { compare: false }), { slot })
        : cell('w' + slot, 'worn', { slot, icon: slotIcon(slot, g.player.id) });
    });
    const stash = [], belt = [];
    for (let i = 0; i < MAX_STASH; i++) {
      const it = kit.stash[i];
      stash.push(it ? gearCell(this, 's' + i, 'stash', { stash: i }, it, shop, gearPane(this, it, { why: kit.canWear(it).why || null }))
        : cell('s' + i, 'stash'));
    }
    for (let i = 0; i < this.potionCap; i++) {
      belt.push(i < this.potions
        ? cell('b' + i, 'potion', { ref: { potion: i }, icon: 'potion', empty: false, pane: beltPane(this) })
        : cell('b' + i, 'potion'));
    }
    const finds = kit.finds().map(({ item, i }) => gearCell(this, 'f' + i, 'find', { find: i }, item, shop, findPane(this, item)));
    return { worn, stash, belt, finds };
  }

  // The sheet of a row's or a cell's thing (ui/loot-ui.js ItemSheet): its title, its pane and
  // what may be done with it now, asked anew on every draw. shop: asked from the shop, where any
  // piece can be sold; else from the inventory. sure: the sheet that follows a gamble's reveal,
  // which also offers KEEP. A piece no longer there (the sheet is asked once more as it closes)
  // has no action left.
  sheet(ref, { shop = false, sure = false } = {}) {
    const r = ref || {}, g = this.g, kit = g.kit, selling = shop && !!this.visit;
    const sale = (it) => {
      const can = this.canSell(r);
      return action('sell', sellLabel(it), { disabled: !can.ok, why: can.why || null, confirm: it.rarity >= 2 });
    };
    const named = (it, p, actions) => ({ title: itemName(it), color: RARITIES[it.rarity].color, pane: p, actions });
    if (SLOTS.includes(r.worn)) {
      const it = g.gear[r.worn];
      if (!it) return empty();
      const put = kit.canPlace(it, 'stash');
      const actions = selling ? [sale(it)] : [action('put', 'MOVE TO INVENTORY', { disabled: !put.ok, why: put.why || null })];
      return named(it, gearPane(this, it, { compare: false }), actions);
    }
    if (Number.isInteger(r.stash)) {
      const it = kit.stash[r.stash];
      if (!it) return empty();
      const wear = kit.canWear(it), actions = [action('wearFrom', 'EQUIP NOW', { disabled: !wear.ok, why: wear.why || null })];
      if (selling) actions.push(sale(it));
      if (sure) actions.push(action('keep', 'KEEP IN INVENTORY'));
      return named(it, gearPane(this, it, { why: wear.why || null }), actions);
    }
    if (Number.isInteger(r.find)) {
      const it = kit.findAt(r.find);
      if (!it) return empty();
      const wear = kit.canPlace(it, 'wear'), put = kit.canPlace(it, 'stash');
      const actions = [
        action('wearFrom', 'EQUIP NOW', { disabled: !wear.ok, why: wear.why || null }),
        action('stashFind', 'KEEP IN INVENTORY', { disabled: !put.ok, why: put.why || null }),
      ];
      if (selling) actions.push(sale(it));
      return named(it, findPane(this, it), actions);
    }
    if (Number.isInteger(r.potion)) return { title: TITLE.potion, color: TEXT, pane: beltPane(this), actions: [] };
    const row = rowOf(this, r);
    if (!row) return empty();
    // A sheet's labels carry the price where a row's button has it beside it.
    const actions = [], priced = (short) => `${short} · ${row.price}`;
    for (const b of [row.primary, row.secondary]) {
      if (b) actions.push(action(b.id, priced(b.short), { disabled: b.disabled, why: b.why, confirm: b.confirm }));
    }
    const title = row.kind === 'ware' || row.kind === 'bundle' ? row.title : TITLE[row.kind];
    return { title, color: row.kind === 'ware' ? row.color : TEXT, pane: row.pane, actions };
  }

  // The one door the screens act through: an action's id (a sheet's, or a row's primary's or
  // secondary's) on a ref. { ok, said?, why?, item? }: said is Nanni's line for it, why the reason
  // it was refused, item a gamble's for its reveal.
  act(ref, id) {
    const v = this.visit;
    if (v) v.said = null;
    const res = run(this, ref || {}, id);
    return v && v.said ? { ...res, said: v.said } : res;
  }

  // Stall piece c bought, to: 'wear' (put on at once, the piece worn there to the stash) or
  // 'stash'. Where it goes and the purse are checked before any gold moves; the kit places it and
  // keeps the deal's key for the report. { ok, why? }
  buy(c, to) {
    const v = this.visit, ware = v && v.gear[c];
    if (!ware) return refuse(this, WHY.gone);
    const d = [v.n, c], why = buyBar(this, ware, d, to);
    if (why) return refuse(this, why);
    if (!pay(this, ware.price)) return refuse(this, say('poor'));
    this.g.kit.deal(d, ware.item, to);
    ware.sold = true;
    sfx('buy');
    tell(this, say('buy', notes(v).bought++));
    return { ok: true };
  }

  // A Healing Potion ('potion': onto the belt, while the visit has one and the belt a place) or
  // the Belt Pouch ('pouch': the belt's last place, once a run). { ok, why? }
  buySundry(id) {
    const v = this.visit;
    if (!v || (id !== 'potion' && id !== 'pouch')) return refuse(this, WHY.gone);
    const why = sundryBar(this, v, id);
    if (why) return refuse(this, why);
    if (!pay(this, id === 'potion' ? v.potionPrice : v.pouchPrice)) return refuse(this, say('poor'));
    if (id === 'potion') {
      v.potions--;
      this.potions++;
    } else this.potionCap = LOOT.potion.most;
    this.seen = true;
    sfx('buy');
    tell(this, say('buy', notes(v).bought++));
    return { ok: true };
  }

  // Gamble row j thrown: the visit's next throw of its kind, rolled now from the stall's own stream
  // (shared/trade.js stallGambleItem: its seed is the run, the stall and the throw, never the kind),
  // paid, and landed in the stash, identified. The screen then reveals it. Three a visit, and each
  // needs a free stash cell. { ok, item?, why? }
  gamble(j) {
    const g = this.g, v = this.visit, kind = v && v.kinds[j];
    if (!kind) return refuse(this, WHY.gone);
    const why = gambleBar(this, v, kind);
    if (why) return refuse(this, why);
    const d = [v.n, v.gambled, kind.k], item = stallGambleItem(g.runFrom, v.n, v.gambled, kind.k, g.player.id);
    const can = g.kit.canDeal(d, item, 'stash');
    if (!can.ok) return refuse(this, can.why);
    if (!pay(this, kind.price)) return refuse(this, say('poor'));
    g.kit.deal(d, item, 'stash');
    v.gambled++;
    tell(this, say('bundle'));
    return { ok: true, item };
  }

  // One of Nanni's services, by its id: the card is made anew here (Game.stallCards) and
  // taken by Game.takeCard, which pays it from the purse; the gold is only counted here. No card
  // is kept from one press to the next: a Whetstone's card for a weapon changed since would be
  // stale. LOOT.services a visit, and no Healing Draught at full health. What is kept of the job
  // is its row as it read at the press, only to be shown: the job may leave the game no card to
  // deal for it (a Relic Polish on his last relic under its top), and its DONE row must stand all
  // the same. { ok, said?, why? }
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
    g.stats.spent = (g.stats.spent || 0) + c.price;
    return { ok: true, said: tell(this, `${told.name} · ${told.sub}`) };
  }

  // Whether Nanni would buy a piece, { worn: slot }, { stash: i } or an undecided { find: i }, and
  // for how much: its sale price (shared/items.js itemPrice), the one every place pays. Only with
  // his shop open. { ok, gold, why? }
  canSell(ref = {}) {
    const no = (why) => ({ ok: false, gold: 0, why });
    if (!this.visit) return no(WHY.gone);
    const it = pieceAt(this, ref);
    return it ? { ok: true, gold: itemPrice(it) } : no(WHY.none);
  }

  // A piece sold. The gold goes to the bank side of the purse (Kit.credit): it is not tonight's
  // gold and not gold found, so neither the night's reward nor a milestone moves. A worn piece's
  // stats leave at once. { ok, gold, why? }
  sell(ref = {}) {
    const g = this.g, can = this.canSell(ref);
    if (!can.ok) {
      refuse(this, can.why);
      return can;
    }
    g.kit.take(ref);
    g.kit.credit(can.gold);
    sfx('sell');
    tell(this, say('sold', notes(this.visit).sold++));
    return { ok: true, gold: can.gold };
  }

  // The gold the run has found, for the gold milestones and the report's `picked`: what was picked
  // up, not what is left of it after shopping, so shopping costs no milestone. The same figure as
  // the gold in hand for every run that spends nothing, and for one whose gold is set by hand; the
  // bank never enters it. Less the gold held, it is what tonight's gold paid at the stall, which
  // shared/profile.js settleTrades counts to prove the purchases.
  goldFound() {
    const g = this.g;
    return Math.max(g.gold, g.stats.gold);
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
// Gold paid to Nanni from the purse (Kit.pay: the bank first), and counted as spent at his stall
// (g.stats.spent), from whichever side it came. False, with nothing moved, if the purse is short.
function pay(L, n) {
  const g = L.g;
  if (!g.kit.pay(n)) return false;
  g.stats.spent = (g.stats.spent || 0) + n;
  return true;
}
// A move of the kit's (wear, put away) answered as act answers: its sound, or its refusal.
function moved(L, res, sound) {
  if (!res.ok) return refuse(L, res.why);
  sfx(sound, { size: 1 });
  return { ok: true };
}

// Nanni's line as his shop opens, by what he sees: Ea-nāṣir himself; copper on anyone else; a
// night (on a map spent by day, a day) already won; an oath or a pact that leaves him no draughts
// to sell; else his greetings in turn.
function opening(L) {
  const g = L.g, p = g.player, n = L.visits - 1;
  if (p.id === 'eanasir') return say('eanasir', n);
  if (p.weapons.some(isCopper)) return say('copper');
  if (g.levelComplete) return say(g.look?.sun ? 'wonDay' : 'won');
  if (g.oath.famine) return say('famine');
  if (p.potionMul <= 0) return say('pact');
  return say('greet', n);
}

// The piece a ref names, as it is now: worn, in the stash, or an undecided find; else null.
function pieceAt(L, ref) {
  const g = L.g;
  if (SLOTS.includes(ref.worn)) return g.gear[ref.worn] || null;
  if (Number.isInteger(ref.stash)) return g.kit.stash[ref.stash] || null;
  return Number.isInteger(ref.find) ? g.kit.findAt(ref.find) : null;
}

// What act does for each action's id, and its answer in act's own keys.
function run(L, ref, id) {
  const kit = L.g.kit;
  if ((id === 'wear' || id === 'stash') && Number.isInteger(ref.ware)) return L.buy(ref.ware, id);
  if (id === 'gamble' && Number.isInteger(ref.kind)) return L.gamble(ref.kind);
  if (id === 'sundry' && ref.sundry) return L.buySundry(ref.sundry);
  if (id === 'serve' && ref.service) return L.serve(ref.service);
  if (id === 'sell') {
    const sale = L.sell(ref);
    return sale.ok ? { ok: true } : { ok: false, why: sale.why };
  }
  if (id === 'put' && SLOTS.includes(ref.worn)) return moved(L, kit.unwear(ref.worn), 'gear');
  if (id === 'stashFind' && Number.isInteger(ref.find)) return moved(L, kit.stashFind(ref.find), 'gear');
  if (id === 'wearFrom' && (Number.isInteger(ref.stash) || Number.isInteger(ref.find))) {
    return moved(L, kit.wear(Number.isInteger(ref.stash) ? { stash: ref.stash } : { find: ref.find }), 'forge');
  }
  if (id === 'keep') return { ok: true };
  return { ok: false, why: WHY.gone };
}

// What stands in the way of buying a stall piece to 'wear' or 'stash', or null: sold already,
// no place for it (the kit's guards: his class, a power worn, a full stash), too little in the
// purse.
function buyBar(L, ware, d, to) {
  if (ware.sold) return WHY.sold;
  const can = L.g.kit.canDeal(d, ware.item, to);
  if (!can.ok) return can.why;
  return L.g.purse() < ware.price ? say('poor') : null;
}
// Of a gamble: the visit's three throws made, no free stash cell, too little in the purse.
function gambleBar(L, v, kind) {
  if (v.gambled >= STALL_GAMBLES) return WHY.throws;
  if (L.g.kit.room <= 0) return say('stashFull');
  return L.g.purse() < kind.price ? say('poor') : null;
}
// Of a potion or the pouch.
function sundryBar(L, v, id) {
  const g = L.g;
  if (dry(g)) return say(g.oath.famine ? 'famine' : 'pact');
  if (id === 'potion') {
    if (v.potions <= 0) return WHY.sold;
    if (L.potions >= L.potionCap) return say('beltFull');
    return g.purse() < v.potionPrice ? say('poor') : null;
  }
  if (!v.pouch || L.potionCap >= LOOT.potion.most) return WHY.sold;
  return g.purse() < v.pouchPrice ? say('poor') : null;
}
// Of a service's card: the visit's jobs are used up, a draught at full health (gold for nothing),
// too little in the purse.
function serviceBar(L, v, c) {
  const g = L.g, p = g.player;
  if (v.served >= LOOT.services) return say('oneJob');
  if (c.id === 'heal' && dry(g)) return say(g.oath.famine ? 'famine' : 'pact');
  if (c.id === 'heal' && p.hp >= p.maxHp) return WHY.full;
  return g.purse() < c.price ? say('poor') : null;
}

// ----------------------------------------------- rows, cells and sheets --

// A piece's rarity and slot, as the line under its name: 'Epic Helm'.
export const raritySlot = (it) => `${RARITIES[it.rarity].name} ${SLOT_NAMES[it.slot]}`;
// What a piece is called before its rarity is known, as a gamble tells it: a weapon by its
// fighting style where it has one, the rest by their slot. type: a piece's weaponType, or a gamble
// kind's id (shared/trade.js KINDS), which is 'melee' or 'ranged' for a weapon's kinds.
export const kindName = (slot, type) => (slot === 'weapon' && type === 'ranged' ? 'Ranged Weapon'
  : slot === 'weapon' && type === 'melee' ? 'Melee Weapon' : SLOT_NAMES[slot]);

// The compare line of a pane: the piece worn where this one would go and its first line, or null
// where that slot is empty.
export function wornLine(w) {
  if (!w) return null;
  const first = itemLines(w)[0];
  return `Worn: ${itemName(w)}${first ? ' · ' + first : ''}`;
}

// A piece of gear as a pane, the same at the stall and in the village: its name in its rarity's
// colour, its rarity and slot, its lines, and a legendary's power apart, for the pane shows it
// first. o: why it cannot be had, the compare line (worn), or any field in place of these.
export function piecePane(it, o = {}) {
  const power = itemIdentified(it) && it.power ? POWERS[it.power].text : null;
  return pane({
    title: itemName(it), color: RARITIES[it.rarity].color, sub: raritySlot(it),
    lines: itemLines(it).filter((text) => text !== power).map((text) => ({ text, color: TEXT })),
    power: power ? { text: power, color: RARITIES[LEGENDARY].color } : null,
    ...o,
  });
}

// A piece as the run's pane: the piece worn in its slot to compare (o.compare false: none, as for
// a worn piece itself). o: the reason it cannot be worn, or another sub-line.
function gearPane(L, it, { compare = true, ...o } = {}) {
  const worn = L.g.gear[it.slot];
  return piecePane(it, { worn: compare && worn !== it ? wornLine(worn) : null, ...o });
}
// Keep the rarity and slot in text for finds too. The actions are on the item's sheet.
const findPane = (L, it) => gearPane(L, it, { why: L.g.kit.canWear(it).why || null });
// A potion on the belt.
function beltPane(L) {
  const p = L.g.player, why = p.potionMul <= 0 ? say('pact') : null;
  return pane({ title: 'Healing Potion', sub: potionWords(p), why });
}
// A piece's cell: shop, a shop is open, where the cell carries what Nanni pays for it.
function gearCell(L, key, kind, ref, it, shop, p, o = {}) {
  return cell(key, kind, {
    ref, icon: itemIcon(it), q: it.rarity, color: RARITIES[it.rarity].color, empty: false,
    unidentified: !itemIdentified(it), price: shop && L.canSell(ref).ok ? itemPrice(it) : null, pane: p, ...o,
  });
}
// A sheet with nothing on it, for a ref that names nothing (any more).
const empty = () => ({ title: '', color: TEXT, pane: pane(), actions: [] });

// A stall piece's row on BUY. Its primary puts it on at once (two presses where a piece is worn in
// that slot, which then goes to the stash); its secondary sends it to the stash. Each button has
// its own reason; the row is greyed only when neither can be pressed.
function wareRow(L, v, c) {
  const g = L.g, ware = v.gear[c], it = ware.item, worn = g.gear[it.slot], d = [v.n, c];
  const wear = buyBar(L, ware, d, 'wear'), stash = buyBar(L, ware, d, 'stash'), disabled = !!(wear && stash);
  return {
    key: 'g' + c, kind: 'ware', ref: { ware: c }, icon: itemIcon(it), cover: false, q: it.rarity, color: RARITIES[it.rarity].color,
    title: itemName(it), line: itemLines(it)[0] || '', tag: '', price: ware.price, poor: g.purse() < ware.price, sold: ware.sold,
    disabled, why: disabled ? wear : null,
    pane: gearPane(L, it, { why: wear }),
    primary: ware.sold ? null : button('wear', worn ? 'BUY · REPLACE' : 'BUY · EQUIP', worn ? 'REPLACE' : 'EQUIP', !!worn, wear),
    secondary: ware.sold ? null : button('stash', 'BUY · INVENTORY', 'INVENTORY', false, stash),
  };
}

// A gamble's row on GAMBLE: the kind is told, under its cloth; the rarity and the enchantments are
// not, only the chance of a legendary at this stall's minute (a gamble is never Common).
function bundleRow(L, v, j) {
  const g = L.g, kind = v.kinds[j], K = KINDS[kind.k], why = gambleBar(L, v, kind);
  const line = `Never plain · Legendary ${(legendaryChance(stallGambleMinute(v.n)) * 100).toFixed(1)}%`;
  const title = 'Wrapped ' + kindName(K.slot, K.id);
  return {
    key: 'k' + j, kind: 'bundle', ref: { kind: j }, icon: itemIcon({ slot: K.slot, weaponType: K.slot === 'weapon' ? K.id : undefined }),
    cover: true, q: 0, color: TEXT, title, line, tag: '', price: kind.price, poor: g.purse() < kind.price, sold: false,
    disabled: !!why, why,
    pane: pane({
      title, sub: 'Its rarity and enchantments show once bought. It goes to your inventory, identified.',
      lines: [{ text: line, color: DIM }], why, worn: wornLine(g.gear[K.slot]),
    }),
    primary: button('gamble', 'GAMBLE', 'GAMBLE', false, why),
    secondary: null,
  };
}

// The Healing Potion's row and the Belt Pouch's on BUY.
function sundryRow(L, v, id) {
  const g = L.g, potion = id === 'potion', price = potion ? v.potionPrice : v.pouchPrice;
  const sold = potion ? v.potions <= 0 : L.potionCap >= LOOT.potion.most, why = sundryBar(L, v, id);
  const told = potion
    ? { title: 'Healing Potion', sub: potionWords(g.player) }
    : { title: 'Belt Pouch', sub: 'One more place on your belt, for the rest of the run.' };
  return {
    key: id, kind: id, id, ref: { sundry: id }, icon: potion ? 'potion' : 'i_pouch', cover: false, q: 0, color: TEXT,
    title: told.title, line: told.sub, tag: potion && !sold ? '×' + v.potions : '', price, poor: g.purse() < price, sold,
    disabled: !!why, why,
    pane: pane({ ...told, why }),
    primary: sold ? null : button('sundry', 'BUY', 'BUY', false, why),
    secondary: null,
  };
}

// One of Nanni's services as a row, from its card and what the game says of it (Game.cardInfo):
// the price is cut from the card's text, where it stands last, as the card's own screen cuts it
// (ui/trophy.js), and the text's braces, which mark its figures there, are dropped. done: it was
// taken at this visit.
function serviceRow(L, v, c, info, done) {
  const g = L.g, tail = ` {${c.price}} gold.`;
  const text = (info.desc.endsWith(tail) ? info.desc.slice(0, -tail.length) : info.desc).replace(/[{}]/g, '');
  const why = done ? null : serviceBar(L, v, c);
  return {
    key: 'svc_' + c.id, kind: 'service', id: c.id, ref: { service: c.id }, icon: info.icon, cover: false, q: 0, color: SERVICE,
    title: info.name, line: text, tag: done ? 'DONE' : '', price: c.price, poor: g.purse() < c.price, sold: done,
    disabled: done || !!why, why,
    pane: pane({ title: info.name, color: SERVICE, sub: text, why }),
    primary: done ? null : button('serve', 'BUY', 'BUY', false, why),
    secondary: null,
  };
}
// Nanni's services as rows, in his wares' order (game/stall.js WARES, the order the game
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
  if (Number.isInteger(ref.ware)) return v.gear[ref.ware] ? wareRow(L, v, ref.ware) : null;
  if (Number.isInteger(ref.kind)) return v.kinds[ref.kind] ? bundleRow(L, v, ref.kind) : null;
  if (ref.sundry === 'potion' || ref.sundry === 'pouch') return sundryRow(L, v, ref.sundry);
  return serviceRows(L, v).find((row) => row.id === ref.service) || null;
}
