// The run's share of the save's gear and gold (the owner's redesign of 28 November 2026: one shared
// STASH, one purse, gear worn mid-run working at once). Game.kit holds a copy of the stash and of
// the banked gold as the run begins, and every move made with them: a piece worn from the stash or
// from tonight's finds, a worn piece put away, a purchase or a gamble at Nanni's stall, a sale.
// Nothing here is written to the save while the run lasts (no mid-run saves, the owner's rule):
// the run's report carries the moves (report) and shared/profile.js settleTrades checks and
// settles them when the run ends, the server's way and the static build's alike. Nothing here
// rolls a die or plays a sound: the stall's dice are shared/trade.js's private stream, and the
// sounds are Loot's (game/loot/loot.js), so each act here is plain bookkeeping.

import { MAX_STASH } from '../../shared/profile.js';
import { TRADE_REPORT_VERSION } from '../../shared/trade.js';
import { sanitizeItem, canEquipItem, powerWorn, itemIdentified, SLOTS } from '../../shared/items.js';
import { packSpoils } from '../../shared/spoils.js';
import { LOOT } from '../../data/loot.js';

// Why an act was refused. The screens show these as they are.
const WHY = {
  fit: 'That weapon does not fit this hero',
  power: 'That legendary power is already worn',
  full: 'Your inventory is full.',
  crypt: 'Not down here.',
  none: 'Nothing there.',
};
const OK = Object.freeze({ ok: true });
const no = (why) => ({ ok: false, why });
// A deal's key as the report carries it: a purchase [stall, cell] or a gamble [stall, throw, kind].
const isDeal = (d) => Array.isArray(d) && (d.length === 2 || d.length === 3) && d.every(Number.isInteger);

export class Kit {
  // Made in Game's constructor, before the hero exists, so it reads no player. The stash is
  // copied through sanitizeItem (the live stash starts as the same objects as stash0), and the
  // bank is a whole number of gold, never below 0.
  constructor(g, { stash = [], bank = 0 } = {}) {
    this.g = g;
    this.stash0 = (Array.isArray(stash) ? stash : []).map((it) => sanitizeItem(it)).filter(Boolean).slice(0, MAX_STASH);
    this.stash = [...this.stash0];
    this.bank0 = Number.isFinite(bank) ? Math.max(0, Math.floor(bank)) : 0;
    this.bank = this.bank0; // always bank0 - drawn + sold
    this.drawn = 0; // gold taken from the bank, gross
    this.sold = 0; // gold paid into the bank for gear sold
    this.deals = []; // purchases [n, c] and gambles [n, j, k], in the order made
    this.decided = new Set(); // indices of g.collectedGear the player has acted on
    this.touched = false; // a gear act succeeded: only then does the report carry `trade` (with drawn)
    this.rise = null; // the Undying power's rise: { held, used } from the first change on (changed)
  }

  // Free stash cells.
  get room() {
    return MAX_STASH - this.stash.length;
  }

  // Everything the stall can spend: tonight's gold and the bank.
  purse() {
    return this.g.gold + this.bank;
  }

  // Pays n from the purse: the bank first by default (LOOT.purse 'bank'), tonight's gold first
  // with 'hand'. Refused, nothing moves. Gold found (g.stats.gold) never moves.
  pay(n) {
    const g = this.g;
    if (!(n >= 0) || this.purse() < n) return false;
    const d = LOOT.purse === 'hand' ? Math.max(0, n - g.gold) : Math.min(n, this.bank);
    this.bank -= d;
    this.drawn += d;
    g.gold -= n - d;
    return true;
  }

  // Gold for a sale: into the bank at face value, and counted for the results. Tonight's gold and
  // gold found do not move, so a sale never raises the night's reward or a milestone.
  credit(n) {
    const g = this.g;
    this.bank += n;
    this.sold += n;
    g.loot.stats.sold += n;
    g.stats.sold = (g.stats.sold || 0) + n;
  }

  // Whether the hero may put this piece on now: below ground only with LOOT.cryptGear, a weapon
  // of his class, and not a legendary power he already wears in another slot.
  canWear(it) {
    const g = this.g;
    if (!it) return no(WHY.none);
    if (g.inCrypt && !LOOT.cryptGear) return no(WHY.crypt);
    if (!canEquipItem(it, g.player.id)) return no(WHY.fit);
    if (itemIdentified(it) && powerWorn(g.gear, it.power, it.slot)) return no(WHY.power);
    return OK;
  }

  // Whether a piece from outside the stash (a purchase, a find) can go 'wear' or 'stash' now:
  // worn, the piece it displaces needs a free stash cell; stashed, it needs one itself.
  canPlace(it, to) {
    const g = this.g;
    if (!it) return no(WHY.none);
    if (to === 'wear') {
      const can = this.canWear(it);
      if (!can.ok) return can;
      return g.gear[it.slot] && this.room <= 0 ? no(WHY.full) : OK;
    }
    if (to !== 'stash') return no(WHY.none);
    if (g.inCrypt && !LOOT.cryptGear) return no(WHY.crypt);
    return this.room <= 0 ? no(WHY.full) : OK;
  }

  // Puts on a piece from the stash ({ stash: i }) or an undecided find ({ find: i }). The piece
  // worn in that slot goes to the stash: from the stash that is a swap and needs no room; from
  // the finds it needs a free cell. A displaced piece is never sold.
  wear(from = {}) {
    const g = this.g;
    if (Number.isInteger(from.stash)) {
      const it = this.stash[from.stash], can = this.canWear(it);
      if (!can.ok) return can;
      this.stash.splice(from.stash, 1);
      const old = g.gear[it.slot];
      if (old) this.stash.push(old);
      g.gear[it.slot] = it;
      g.endItemTrial(it);
    } else if (Number.isInteger(from.find)) {
      const it = this.findAt(from.find), can = this.canPlace(it, 'wear');
      if (!can.ok) return can;
      this.decided.add(from.find);
      const old = g.gear[it.slot];
      if (old) this.stash.push(old);
      g.gear[it.slot] = it;
      g.endItemTrial(it);
    } else return no(WHY.none);
    this.touched = true;
    this.changed();
    return OK;
  }

  // Takes off the piece worn in a slot and puts it in the stash, which needs a free cell.
  unwear(slot) {
    const g = this.g, it = SLOTS.includes(slot) ? g.gear[slot] : null;
    if (!it) return no(WHY.none);
    if (g.inCrypt && !LOOT.cryptGear) return no(WHY.crypt);
    if (this.room <= 0) return no(WHY.full);
    delete g.gear[slot];
    this.stash.push(it);
    this.touched = true;
    this.changed();
    return OK;
  }

  // Sends an undecided find to the stash, which needs a free cell.
  stashFind(i) {
    const it = this.findAt(i), can = this.canPlace(it, 'stash');
    if (!can.ok) return can;
    this.stash.push(it);
    this.decided.add(i);
    this.touched = true;
    return OK;
  }

  // Takes a piece out for a sale: { stash: i }, { worn: slot } or an undecided { find: i }. The
  // piece back, or null when there is none there. A worn one's stats leave at once.
  take(ref = {}) {
    const g = this.g;
    let it = null;
    if (Number.isInteger(ref.stash) && this.stash[ref.stash]) {
      it = this.stash.splice(ref.stash, 1)[0];
    } else if (SLOTS.includes(ref.worn) && g.gear[ref.worn]) {
      it = g.gear[ref.worn];
      delete g.gear[ref.worn];
      this.changed();
    } else if (Number.isInteger(ref.find) && this.findAt(ref.find)) {
      it = this.findAt(ref.find);
      this.decided.add(ref.find);
    }
    if (it) {
      this.touched = true;
      g.endItemTrial(it);
    }
    return it;
  }

  // Puts a purchase where it was bought for: 'wear' (the piece it displaces to the stash) or
  // 'stash'. Used by deal, which first checks the same guards (canPlace).
  place(it, to) {
    const g = this.g, can = this.canPlace(it, to);
    if (!can.ok) return can;
    if (to === 'wear') {
      const old = g.gear[it.slot];
      if (old) this.stash.push(old);
      g.gear[it.slot] = it;
      this.changed();
    } else this.stash.push(it);
    return OK;
  }

  // deal's guards, with nothing moved: a purchase [n, c] goes 'wear' or 'stash' as canPlace
  // allows; a gamble [n, j, k] always lands in the stash, which needs a free cell.
  canDeal(d, it, to) {
    if (!isDeal(d)) return no(WHY.none);
    if (d.length === 3 && to !== 'stash') return no(WHY.none);
    return this.canPlace(it, to);
  }

  // A purchase or a gamble paid for (Loot.buy, Loot.gamble): the piece placed, and its key kept
  // for the report, in the order made. The server rolls the piece again from that key.
  deal(d, it, to) {
    const can = this.canDeal(d, it, to);
    if (!can.ok) return can;
    this.place(it, to);
    this.deals.push([...d]);
    this.touched = true;
    return OK;
  }

  // The find at index i of g.collectedGear while it is undecided, else null.
  findAt(i) {
    return Number.isInteger(i) && !this.decided.has(i) ? this.g.collectedGear[i] || null : null;
  }

  // The undecided finds, in the order they were collected, each with its index.
  finds() {
    const out = [];
    this.g.collectedGear.forEach((item, i) => {
      if (!this.decided.has(i)) out.push({ item, i });
    });
    return out;
  }

  // Each find's fate by its index (shared/spoils.js runSpoils): undefined while undecided, else
  // where it is now, by identity: worn, in the stash, or else sold.
  fates() {
    const g = this.g;
    return g.collectedGear.map((it, i) => {
      if (!this.decided.has(i)) return undefined;
      if (g.gear[it.slot] === it) return 'worn';
      return this.stash.includes(it) ? 'stashed' : 'sold';
    });
  }

  // Worn gear changed: its stats and its granted weapons and relics now, never a heal, and the
  // Undying power's rise at most once a run. The rise is first taken as the player's constructor
  // counted it (a worn-at-start Undying), and is spent once the revives fall below it (the gear's
  // rise is the last spent). So wearing, rising, taking off and wearing again gives no second rise.
  changed() {
    const g = this.g, p = g.player, hp = p.hp;
    this.rise ??= { held: p.gearB.revival > 0 ? 1 : 0, used: false };
    if (p.revivals < this.rise.held) {
      this.rise.held = 0;
      this.rise.used = true;
    }
    p.recompute();
    p.hp = Math.min(hp, p.maxHp);
    g.syncGearWeapons();
    const want = p.gearB.revival > 0 ? 1 : 0;
    if (want && !this.rise.held && !this.rise.used) {
      p.revivals++;
      this.rise.held = 1;
    } else if (!want && this.rise.held) {
      p.revivals = Math.max(0, p.revivals - 1);
      this.rise.held = 0;
    }
  }

  // The report's `trade` block (shared/profile.js settleTrades), or null while no gear act was made
  // and the bank was not drawn on: then the report is exactly what it was before trading existed.
  report() {
    if (!this.touched && !this.drawn) return null;
    const pack = (items) => packSpoils(items.map((item) => ({ item, state: 'found' })));
    return { v: TRADE_REPORT_VERSION, stash0: pack(this.stash0), stash: pack(this.stash), deals: this.deals.map((d) => [...d]), drawn: this.drawn };
  }
}
