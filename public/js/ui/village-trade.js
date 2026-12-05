// What the village's panels show and do (ui/village-shop.js), over the save as it stands
// (store.profile): the cells of each tab, the pane and the sheet of the thing chosen, and every act
// as one call of the store's, saved at once. Between runs nothing waits for a run's end: a purchase,
// a gamble, a sale, a piece worn or put away is written the moment it is made, by the same rules the
// server keeps (shared/profile.js villageTrade and manageInventory), which roll the goods themselves
// from the save's own numbers (shared/trade.js). Nothing here rolls a die or reads a clock.
//
// It answers the shapes the run's Loot answers (game/loot/loot.js: a Cell, a Pane, a Sheet with its
// Actions, act(ref, id)), so ui/loot-ui.js draws both and its ItemSheet takes either. The one
// difference: an act here waits on the store. act() answers { ok: false, pending: true } at once;
// `busy` holds while the call runs; the answer is handed over once by take().
//
// Refs: { shelf: k } a ware of Nanni's shelf; { kind: k } one of Kessa's wrapped kinds; { worn: slot }
// a piece the hero wears; { stash: i } a piece in the stash. A worn or stash ref carries `sell: true`
// on Nanni's SELL tab (else it is the chest's), and `prize: true` for the piece a gamble just won.

import { KINDS, villageShelf, gamblePrice, gambleMinute, GX_MAX } from '../shared/trade.js';
import { SLOTS, SLOT_NAMES, RARITIES, POWERS, itemName, itemLines, itemIcon, itemPrice, itemIdentified, canEquipItem, powerWorn, weaponClass, legendaryChance } from '../shared/items.js';
import { MAX_STASH, gearRevision, identificationCost } from '../shared/profile.js';
import { HEROES } from '../data/heroes.js';
import { say as nanni } from '../data/nanni.js';
import { say as kessa } from '../data/kessa.js';
import { gearPreview } from './gear-preview.js';
import { unkept } from './screens.js';

const PLAIN = '#c0cbdc', DIM = '#8b9bb4', GOLD = '#fee761', WRAPPED = '#5a6988';
const FULL = 'Your inventory is full.';
const FAILED = 'Could not save. Try again.';

// Each kind's name as a gamble tells it: a weapon by its fighting style, the rest by their slot.
const KIND_NAME = KINDS.map((k) => (k.id === 'melee' ? 'Melee Weapon' : k.id === 'ranged' ? 'Ranged Weapon' : SLOT_NAMES[k.slot]));

// The shapes, with every field always there (a Pane also carries the run's fields the loot widgets
// may still read, empty).
const pane = (o) => ({ title: '', color: PLAIN, sub: '', will: null, late: null, why: null, power: null, lines: [], hand: null, worn: null, ...o });
const action = (id, label, o = {}) => ({ id, label, disabled: false, why: null, confirm: false, ...o });
const blank = (key, kind, icon = null) => ({
  key, kind, ref: null, icon, q: 0, rarity: 0, color: null, empty: true, cover: false, unidentified: false, sold: false, price: null, poor: false, pane: null,
});
const refKey = (ref) => JSON.stringify(ref || {});

// A piece of gear as a pane: its name in its rarity's colour, a line under it, its lines (a
// legendary's power apart, for the pane shows it first), why it cannot be had, and the piece worn
// in its slot to compare.
function piecePane(it, o = {}) {
  const power = itemIdentified(it) && it.power ? POWERS[it.power].text : null;
  const lines = itemLines(it).filter((t) => t !== power).map((text) => ({ text, color: PLAIN }));
  return pane({ title: itemName(it), color: RARITIES[it.rarity].color, sub: `${RARITIES[it.rarity].name} ${SLOT_NAMES[it.slot]}`, lines, power: power && { text: power, color: GOLD }, ...o });
}

// The compare line: the piece worn where this one would go, or null where that slot is empty.
function wornLine(gear, it) {
  const w = gear[it.slot];
  if (!w) return null;
  const first = itemLines(w)[0];
  return `Worn: ${itemName(w)}${first ? ' · ' + first : ''}`;
}

export class VillageTrade {
  // hero: the hero walking the village, whose slots the panels show and fill.
  constructor(app, hero) {
    this.app = app;
    this.hero = hero;
    this.job = null; // the store call running, if any
    this.done = null; // its answer, kept until take()
    this.note = null; // the last refusal, { key: its ref's, text }: its sheet's pane says it
    this.shelfOf = null; // the profile the shelf below was rolled from
    this.wares = null;
    this.previewProfile = null;
    this.previews = new WeakMap();
  }

  get busy() {
    return !!this.job;
  }

  get profile() {
    return this.app.store.profile;
  }

  // Nanni's nine wares for the save as it is (shared/trade.js villageShelf), rolled again only when
  // the store holds a new profile: every trade answers one, and the shelf's SOLD marks follow it.
  shelf() {
    const p = this.profile;
    if (this.shelfOf !== p) {
      this.wares = villageShelf(p);
      this.shelfOf = p;
    }
    return this.wares;
  }

  // What Kessa can actually point a returning traveller toward from her gate-side table.
  returnTip() {
    const p = this.profile, gear = p.gear[this.hero] || {};
    const sealed = [...p.stash, ...Object.values(gear)].find(it => it && !itemIdentified(it));
    if (sealed) {
      const cost = identificationCost(p), slot = SLOT_NAMES[sealed.slot].toLowerCase(), i = p.stash.indexOf(sealed);
      const text = p.gold >= cost ? `Identify your ${slot} in Inventory. It'll cost ${cost} gold.` : `Save ${cost - p.gold} more gold to identify your ${slot} in Inventory.`;
      return { id: 'stash', key: i >= 0 ? 's' + i : 'w' + sealed.slot, text };
    }
    const wares = this.shelf().filter(w => !w.sold && w.price <= p.gold && !this.wearWhy(w.item) && (!gear[w.item.slot] || p.stash.length < MAX_STASH));
    const ware = wares.find(w => w.item.slot === 'weapon' && !gear.weapon) || wares.find(w => !gear[w.item.slot]) || wares[0];
    if (ware) return { id: 'nanni', key: 'v' + this.shelf().indexOf(ware), text: `See Nanni. He'll take ${ware.price} gold for the ${itemName(ware.item)}.` };
    return null;
  }

  // A tab's cells, row by row, as ui/village-layout.js lays them: Nanni's BUY (his nine wares) and
  // SELL (the hero's eight slots, then the stash in two rows of six), Kessa's GAMBLE (nine wrapped
  // kinds), the chest's STASH (the slots and the stash again). who: 'nanni' | 'kessa' | 'stash';
  // tab: 'buy' | 'sell' | 'gamble' | 'stash'.
  cells(who, tab) {
    const p = this.profile, gold = p.gold;
    if (tab === 'buy') {
      return [this.shelf().map((w, k) => ({ ...this.pieceCell('v' + k, 'shelf', { shelf: k }, w.item), price: w.price, sold: w.sold, poor: gold < w.price }))];
    }
    if (tab === 'gamble') {
      return [KINDS.map((kind, k) => {
        const ref = { kind: k }, price = gamblePrice(k);
        return { ...blank('k' + k, 'kind'), ref, icon: kind.id === 'ranged' ? 'g_bow' : 'g_' + kind.slot, color: WRAPPED, empty: false, cover: true,
          price, poor: gold < price, pane: this.sheet(ref).pane };
      })];
    }
    const sell = who === 'nanni', gear = p.gear[this.hero] || {};
    const mark = (ref) => (sell ? { ...ref, sell: true } : ref);
    const priced = (c, it) => (sell && it ? { ...c, price: itemPrice(it) } : c);
    const worn = SLOTS.map((slot) => {
      const it = gear[slot], ghost = slot === 'weapon' && weaponClass(this.hero) === 'ranged' ? 'g_bow' : 'g_' + slot;
      return it ? priced(this.pieceCell('w' + slot, 'worn', mark({ worn: slot }), it), it) : blank('w' + slot, 'worn', ghost);
    });
    const stash = Array.from({ length: MAX_STASH }, (_, i) => {
      const it = p.stash[i];
      return it ? priced(this.pieceCell('s' + i, 'stash', mark({ stash: i }), it), it) : blank('s' + i, 'stash');
    });
    return [worn, stash.slice(0, 6), stash.slice(6)];
  }

  pieceCell(key, kind, ref, it) {
    return {
      ...blank(key, kind), ref, icon: itemIcon(it), q: it.rarity, rarity: it.rarity, color: RARITIES[it.rarity].color, empty: false,
      unidentified: !itemIdentified(it), pane: this.sheet(ref).pane,
    };
  }

  // Why the hero cannot wear a piece, or null: a weapon of the other fighting style, or a legendary
  // power he already wears in another slot.
  wearWhy(it) {
    const gear = this.profile.gear[this.hero] || {};
    if (!canEquipItem(it, this.hero)) return 'That weapon does not fit this hero';
    if (itemIdentified(it) && powerWorn(gear, it.power, it.slot)) return 'That legendary power is already equipped';
    return null;
  }

  // The hero screen and the stall compare the same level-one build. Keep the results for this
  // profile while the shelf is drawn; a completed buy, sale or identification replaces the profile.
  compare(it) {
    const p = this.profile;
    if (!p.gear[this.hero]?.[it.slot] || !canEquipItem(it, this.hero)) return [];
    if (p !== this.previewProfile) {
      this.previewProfile = p;
      this.previews = new WeakMap();
    }
    if (!this.previews.has(it)) {
      const differences = gearPreview(p, this.hero, it).filter(line => line.includes(' → ') || line.startsWith('Lose '));
      this.previews.set(it, differences.map(text => ({ text, color: text.startsWith('Lose ') ? '#f6757a' : '#f6d69d' })));
    }
    return this.previews.get(it);
  }

  // The sheet of a ref's thing (ui/loot-ui.js ItemSheet): { title, pane, actions }, asked anew on
  // every draw, so a price he can no longer pay greys at once. shop: asked from Nanni's SELL tab;
  // sure: the sheet after a gamble's reveal (the ref's own marks say the same and are what is read
  // first, so the direct buttons of the panel ask it alike).
  sheet(ref, { shop = false, sure = false } = {}) {
    const r = ref || {}, s = this.sheetOf(r, shop, sure);
    const compared = Number.isInteger(r.shelf) ? this.shelf()[r.shelf]?.item : Number.isInteger(r.stash) && !r.sell && !shop ? this.owned(r) : null;
    if (compared) s.pane.lines = [...this.compare(compared), ...s.pane.lines];
    if (this.note && this.note.key === refKey(r)) s.pane.why = this.note.text;
    return s;
  }

  sheetOf(r, shop, sure) {
    const p = this.profile, gear = p.gear[this.hero] || {}, full = p.stash.length >= MAX_STASH;
    if (Number.isInteger(r.shelf)) {
      const w = this.shelf()[r.shelf];
      if (!w) return { title: 'For sale', pane: pane({ title: 'Nothing there.' }), actions: [] };
      const it = w.item, worn = gear[it.slot];
      const common = w.sold ? 'Sold.' : p.gold < w.price ? nanni('poor') : null;
      const wearNo = common || this.wearWhy(it) || (worn && full ? FULL : null), stashNo = common || (full ? FULL : null);
      return {
        title: 'For sale',
        pane: piecePane(it, { sub: `${RARITIES[it.rarity].name} ${SLOT_NAMES[it.slot]} · ${w.price} gold`, why: common || wearNo || stashNo, worn: wornLine(gear, it) }),
        actions: [
          action('wear', `BUY · EQUIP · ${w.price}`, { disabled: !!wearNo, why: wearNo, confirm: !!worn }),
          action('stash', `INVENTORY · ${w.price}`, { disabled: !!stashNo, why: stashNo }),
        ],
      };
    }
    if (Number.isInteger(r.kind)) {
      const k = r.kind, kind = KINDS[k];
      if (!kind) return { title: 'Wrapped', pane: pane({ title: 'Nothing there.' }), actions: [] };
      const price = gamblePrice(k), chance = (legendaryChance(gambleMinute(p)) * 100).toFixed(1);
      const no = p.gx >= GX_MAX ? kessa('spent') : full ? kessa('full') : p.gold < price ? kessa('poor') : null;
      const lines = [{ text: `${price} gold, paid before the cloth comes off.`, color: DIM }];
      if (kind.hero && weaponClass(kind.hero) !== weaponClass(this.hero)) {
        lines.push({ text: `Not a weapon for the ${HEROES[this.hero]?.title || 'hero'}: it stays in your inventory.`, color: DIM });
      }
      return {
        title: 'Wrapped',
        pane: pane({ title: `A wrapped ${KIND_NAME[k]}`, sub: `Never plain. Legendary ${chance}%.`, lines, why: no }),
        actions: [action('gamble', `GAMBLE · ${price}`, { disabled: !!no, why: no })],
      };
    }
    const it = Object.hasOwn(r, 'worn') ? gear[r.worn] : Number.isInteger(r.stash) ? p.stash[r.stash] : null;
    if (!it) return { title: 'Empty', pane: pane({ title: 'Nothing there.', color: DIM }), actions: [] };
    const fromStash = !Object.hasOwn(r, 'worn'), price = itemPrice(it), wearNo = this.wearWhy(it);
    const compare = fromStash ? wornLine(gear, it) : null;
    if (r.prize || sure) {
      return {
        title: 'Won',
        pane: piecePane(it, { why: wearNo, worn: compare }),
        actions: [action('wearFrom', 'EQUIP NOW', { disabled: !!wearNo, why: wearNo }), action('sell', `SELL · ${price}`), action('keep', 'KEEP IN INVENTORY')],
      };
    }
    if (r.sell || shop) {
      return { title: 'Sell', pane: piecePane(it, { sub: `Nanni pays ${price} gold.`, worn: compare }), actions: [action('sell', `SELL · ${price}`, { confirm: true })] };
    }
    const actions = [];
    let why = null;
    if (fromStash) {
      actions.push(action('wearFrom', 'EQUIP NOW', { disabled: !!wearNo, why: wearNo }));
      why = wearNo;
    } else {
      actions.push(action('put', 'MOVE TO INVENTORY', { disabled: full, why: full ? FULL : null }));
      why = full ? FULL : null;
    }
    if (!itemIdentified(it)) {
      const cost = identificationCost(p), poor = p.gold < cost ? `Identification costs ${cost} gold` : null;
      actions.push(action('identify', `IDENTIFY · ${cost}`, { disabled: !!poor, why: poor }));
      why ||= poor;
    }
    return { title: fromStash ? 'In inventory' : 'Equipped', pane: piecePane(it, { why, worn: compare }), actions };
  }

  // The one door the panels act through: an action's id on a ref. KEEP is answered at once (nothing
  // moves); a refused action at once with its reason; anything else starts its store call and is
  // pending until the answer, which take() hands over.
  act(ref, id) {
    if (this.job) return { ok: false, pending: true };
    if (id === 'keep') return { ok: true };
    const r = ref || {}, a = this.sheet(r).actions.find((x) => x.id === id);
    if (!a) return { ok: false, why: 'Nothing there.' };
    if (a.disabled) return { ok: false, why: a.why };
    const call = this.call(r, id);
    if (!call) return { ok: false, why: 'Nothing there.' };
    const key = refKey(r);
    this.note = null;
    // Through a promise even where the store answers at once (or throws), so every answer comes the
    // same way, a frame later at the soonest.
    this.job = Promise.resolve()
      .then(call)
      .catch(() => ({ ok: false, error: FAILED }))
      .then((res) => {
        this.job = null;
        const why = res?.ok ? null : [res?.error || FAILED, unkept(this.app)].filter(Boolean).join(' ');
        if (why) this.note = { key, text: why };
        this.done = { did: id, ref: r, ok: !why, why, item: res?.item || (id === 'identify' && !why ? this.owned(r) : null) };
      });
    return { ok: false, pending: true };
  }

  // The answer of the last act, once; null while none has come.
  take() {
    const d = this.done;
    this.done = null;
    return d;
  }

  // The piece a worn or stash ref holds in the save as it is now.
  owned(r) {
    const p = this.profile;
    return Object.hasOwn(r, 'worn') ? p.gear[this.hero]?.[r.worn] || null : p.stash[r.stash] || null;
  }

  // The store call an action makes (5.6's table), or null for one it does not know. Every decision
  // carries what the panel saw (the ware, the price, the gear's revision, the stash's size, the
  // throw's count), so a save changed meanwhile in another tab is refused, not traded blind.
  call(r, id) {
    const store = this.app.store, p = this.profile, hero = this.hero, rev = gearRevision(p, hero);
    if (Number.isInteger(r.shelf)) {
      const w = this.shelf()[r.shelf];
      if (id !== 'wear' && id !== 'stash') return null;
      return () => store.villageTrade({ action: 'buy', hero, cell: r.shelf, to: id, expected: w.item, expectedCost: w.price, expectedGearRev: rev });
    }
    if (Number.isInteger(r.kind)) {
      if (id !== 'gamble') return null;
      return () => store.villageTrade({ action: 'gamble', kind: r.kind, expectedCost: gamblePrice(r.kind), expectedGx: p.gx || 0 });
    }
    const it = this.owned(r);
    if (!it) return null;
    const own = Object.hasOwn(r, 'worn')
      ? { source: 'gear', slot: r.worn }
      : { source: 'stash', index: r.stash, expectedStashSize: p.stash.length };
    const base = { hero, ...own, expected: it, expectedGearRev: rev };
    const verb = { sell: 'sell', wearFrom: 'equip', put: 'stash', identify: 'identify' }[id];
    if (!verb) return null;
    const decision = { ...base, action: verb, ...(id === 'identify' && { expectedCost: identificationCost(p) }) };
    return () => store.manageInventory(decision);
  }
}
