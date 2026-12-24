// What the run gives the hero, as Game methods (installed on its prototype by game.js): chests and
// gold, trophies, the stall's and the altar's cards, gear walked over, and the pickups the world drops.

import { BOONS, trophyChoices } from '../data/boons.js';
import { STALL, WARES, price } from './stall.js';
import { WEAPONS } from '../data/weapons.js';
import { PASSIVES, FILLERS, BLESSING } from '../data/passives.js';
import { RARITIES, itemName, itemLines, itemBaseName, itemIdentified } from '../shared/items.js';
import { sfx } from '../engine/audio.js';
import { rand } from '../engine/util.js';
import { THIEF_LOOT } from './enemies.js';
import { Pickup } from './pickups.js';
import { PC, P } from './particles.js';
import { Ring, Beam } from './effects.js';
import { DROP_ON, DROP_SIDES, GEAR_TAKEN, MAX_SKULLS } from './tuning.js';
import { goldMul } from '../shared/profile.js';

export const Rewards = {
  // What a chest holds, given at once: an evolution if one is ready, then draws from the
  // level-up cards' own pool, and gold. A chest never gives anything new while something the hero
  // has can still grow: a draw is a level of a weapon or relic he has; only when none is left to
  // raise is it anything of the pool (a new weapon or relic, while a slot is free). With the pool
  // empty, it is the run's auto-pick if the player chose one, else a Blessing of Valor. The gold is
  // the hero's at once too. The chest screen only shows them.
  rollChest(kind = 'elite') {
    const p = this.player;
    const items = [];
    const ev = this.evolvable();
    if (ev.length) {
      const w = ev[0];
      const from = w.id;
      if (w.evolve()) items.push({ type: 'evolve', w, from, id: w.id });
    } else {
      // With no evolution due, a fusion (data/fusions.js): an evolve item marked fusion, which the
      // chest's screen tells as a fusion (ui/chest.js ChestOverlay.fusion).
      const fz = this.fusable();
      if (fz) {
        const [a, b, id] = fz, from = a.id;
        items.push({ type: 'evolve', w: this.fuse(a, b, id), from, id, fusion: true });
      }
    }
    let n = 1;
    // Luck makes a chest richer, but not a crypt lord's ('lord', drawn as a champion's at plain luck).
    const r = Math.random() / (kind === 'lord' ? 1 : p.luck);
    if (kind === 'boss') n = r < 0.35 ? 5 : 3;
    else n = r < 0.04 ? 5 : r < 0.2 ? 3 : 1;
    if (items.length) n = Math.max(0, n - 2);
    for (let i = 0; i < n; i++) {
      // The plain pool by weight: a Phoenix Heart due for certain is due on a level-up's cards
      // (levelChoices), not in a chest; nothing banished.
      const pool = this.upgradePool({ chest: true }), held = pool.filter((c) => !c.isNew);
      const pick = this.drawUpgrades(1, held.length ? held : pool)[0] || this.filler(this.autoPick || 'bless');
      // Apply as we go so later draws see the new levels and restored HP.
      const u = this.applyChoice(pick, true);
      items.push(u);
      if (u.type === 'weapon') u.level = p.weapons.find((w) => w.id === u.id).level;
      else if (u.type === 'passive') u.level = p.passives.get(u.id);
      else if (FILLERS[u.type]?.count) u.level = p[FILLERS[u.type].count];
    }
    const gold = this.chestGold(kind);
    this.findGold(gold);
    return { items, gold };
  },

  // Gold found in the night (a coin, a pile, a chest, a Purse of Gold): into tonight's gold, which
  // the run banks, and into the gold found (stats.gold, Loot.goldFound), which the milestones count.
  // A sale's gold is not found: Kit.credit puts it in the bank.
  findGold(v) {
    this.gold += v;
    this.stats.gold += v;
  },

  // Gold grows with the night and the hero's Greed. Boss chests pay triple.
  chestGold(kind) {
    return Math.round(rand(15, 40) * goldMul(this.phase) * this.player.greed * (kind === 'boss' ? 3 : 1));
  },

  openChest(opts = {}) {
    this.chestQueue.push(opts.kind || 'elite');
    this.stats.chests++;
  },

  // A sealed ultimate and the Oath of Silence both disable all fury
  // gains. Leave the ring out of every reward in those runs.
  boonChoices() {
    const p = this.player;
    return trophyChoices(p.ultLocked ? new Set(p.boons).add('misersring') : p.boons);
  },

  // A boss's trophy taken (pickups.js): its boons drawn now, to choose from once the screens before
  // it have had their turn (ui/trophy.js), with the name and colour of the boss it came from (its
  // opts); none if the hero already has every boon.
  takeTrophy(opts = {}) {
    const ids = this.boonChoices();
    if (ids.length) this.trophyQueue.push({ title: 'TROPHY', from: opts.from || null, color: opts.color || null, cards: ids.map((id) => ({ kind: 'boon', id })) });
  },

  // The merchant's stall (game/stall.js): set up ahead of the hero on its clock, in Survival and
  // Ranked out in the open; packed up after STALL.stay seconds whether visited or not.
  stallTick() {
    if (this.inCrypt || (this.mode !== 's15' && this.mode !== 'ranked')) return;
    const s = this.stall;
    if (s && (s.pk.dead || this.time > s.until)) {
      if (!s.pk.dead) {
        s.pk.dead = true;
        this.banner('Nanni moves on', 'His stall is gone', '#8b9bb4', 1.8);
      }
      this.stall = null;
    }
    if (this.time < this.stallAt) return;
    // Beside his way, not on it (STALL.aside radians off it, to the left and the right by turns), so
    // he walks up to it when he chooses rather than into it mid-fight.
    const n = this.stallN++;
    this.stallAt = this.mode === 's15' ? STALL.night[n + 1] ?? Infinity : this.stallAt + STALL.every;
    const p = this.player, w = this.world, a = p.aim + (n % 2 ? -STALL.aside : STALL.aside);
    let x = p.x + Math.cos(a) * STALL.ahead, y = p.y + Math.sin(a) * STALL.ahead;
    if (!w.free(x, y)) {
      x = p.x - Math.cos(a) * STALL.ahead;
      y = p.y - Math.sin(a) * STALL.ahead;
      if (!w.free(x, y)) [x, y] = [p.x, p.y + 30];
    }
    if (this.stall) this.stall.pk.dead = true;
    const pk = this.addPickup('stall', x, y, 0, { pop: false, t: 0 });
    this.stall = pk ? { pk, until: this.time + STALL.stay } : null;
    this.banner('Nanni sets up his stall', 'Gold banked or found, all of it spends', '#feae34', 2.4);
    sfx('shopbell'); // his bell, so the stall is heard coming by a player whose eyes are on the horde
  },

  // Nanni's stall walked up to (pickups.js): his shop opens once the screens before it have had their
  // turn (ui/shop.js, GameScreen.frame), above ground only. One visit waits in the queue at a time;
  // later visits use the Trade prompt until the stall moves on. The entry carries the stall's
  // wares as priced now; the shop deals its services afresh at every press (Loot.serve).
  takeStall() {
    if (this.trophyQueue.some(q => q.title === 'MERCHANT')) return;
    this.trophyQueue.push({ title: 'MERCHANT', cards: this.stallCards() });
    sfx('coin');
  },

  // The stall's wares, priced for this moment of the night: a draught, a Whetstone for his weakest
  // weapon not at its top (an Overcharge for his best once all are), a polish for his lowest relic
  // not at its top, worn gear's rank counted (while he has one), a reroll, and a Sealed Casket (a
  // champion's chest).
  stallCards() {
    const p = this.player, ph = this.phase, out = [{ kind: 'buy', id: 'heal', price: price('heal', ph) }];
    let low = null;
    for (const w of p.weapons) if (!w.maxed && !w.fromGear && (!low || w.level < low.level)) low = w;
    const top = low || this.overTarget();
    if (top) out.push({ kind: 'buy', id: 'whet', price: price('whet', ph), target: top.id, over: !low });
    let relic = null;
    for (const [id, rank] of p.passives) if (p.effectivePassiveRank(id, rank) < this.relicLimit(id) && (!relic || rank < p.passives.get(relic))) relic = id;
    if (relic) out.push({ kind: 'buy', id: 'polish', price: price('polish', ph), target: relic });
    // Fortune Cards only while a level-up can be rerolled: with only fillers left it has no REROLL.
    if (!this.fillersOnly()) out.push({ kind: 'buy', id: 'reroll', price: price('reroll', ph) });
    out.push({ kind: 'buy', id: 'casket', price: price('casket', ph) });
    return out;
  },

  // A crypt's altar taken (pickups.js): its three cards, to choose from as a trophy's are.
  takeAltar() {
    this.trophyQueue.push({ title: 'ALTAR', cards: this.altarCards() });
  },

  // An altar's cards: a boon he hasn't (while any is left); a rank for his weakest weapon not at its
  // top, else an Overcharge for his best; and a bargain, a Cursed Skull (while the curse can grow)
  // with three Blessings of Valor, or else the Blessings for a fifth of his health. Made again as its
  // screen opens (freshCards), the boon it drew is given (null: none), so no die is thrown again.
  altarCards(boon = this.boonChoices()[0]) {
    const p = this.player, out = [];
    if (boon) out.push({ kind: 'boon', id: boon });
    let low = null;
    for (const w of p.weapons) if (!w.maxed && !w.fromGear && (!low || w.level < low.level)) low = w;
    const top = this.overTarget();
    if (low) out.push({ kind: 'rank', id: low.id });
    else if (top) out.push({ kind: 'over', id: top.id });
    out.push({ kind: this.skulls < MAX_SKULLS ? 'curse' : 'tithe' });
    return out;
  },

  // What a trophy's, an altar's or a stall's card shows (ui/trophy.js, ui/shop.js): its name, icon,
  // text and colour, and whether it can be taken (a ware he can't afford can't).
  cardInfo(c) {
    const p = this.player;
    if (c.kind === 'buy') {
      const W = WARES[c.id], cost = ` {${c.price}} gold.`, disabled = this.purse() < c.price;
      if (c.id === 'whet') {
        const def = WEAPONS[c.target], w = p.weapons.find((x) => x.id === c.target);
        const desc = c.over ? `{${def.name}} takes an Overcharge.` : `{${def.name}} rises to rank {${(w?.level || 1) + 1}}.`;
        return { name: W.name, icon: def.icon, desc: desc + cost, color: '#feae34', disabled };
      }
      if (c.id === 'polish') {
        const d = PASSIVES[c.target];
        return { name: W.name, icon: d.icon, desc: `{${d.name}} rises to rank {${(p.passives.get(c.target) || 0) + 1}}.` + cost, color: '#feae34', disabled };
      }
      if (c.id === 'casket') {
        // An evolution that is ready comes for sure, as from any chest (EVOLVE READY).
        const ev = this.evolvable()[0];
        return { name: W.name, icon: W.icon, desc: (ev ? `It will evolve {${ev.def.name}}.` : W.desc) + cost, color: '#feae34', disabled };
      }
      return { name: W.name, icon: W.icon, desc: W.desc + cost, color: '#feae34', disabled };
    }
    if (c.kind === 'boon') {
      const b = BOONS[c.id];
      return { name: b.name, icon: b.icon, desc: b.desc, color: '#f6757a' };
    }
    if (c.kind === 'rank' || c.kind === 'over') {
      const w = p.weapons.find((x) => x.id === c.id), def = WEAPONS[c.id];
      const desc = c.kind === 'rank' ? `{${def.name}} rises to rank {${(w?.level || 1) + 1}}.` : `{${def.name}} takes an Overcharge.`;
      return { name: c.kind === 'rank' ? 'Whetstone' : 'Overcharge', icon: def.icon, desc, color: '#fee761' };
    }
    const blessed = `three Blessings of Valor (might {+${Math.round(BLESSING.might * 300)}%}, health {+${Math.round(BLESSING.maxHp * 300)}%})`;
    return c.kind === 'curse'
      ? { name: 'Dark Bargain', icon: 'i_skull', desc: `A Cursed Skull (monsters {+25%}, gold {+50%}) for ${blessed}.`, color: '#e43b44' }
      : { name: 'Blood Tithe', icon: 'i_skull', desc: `A fifth of your health for ${blessed}.`, color: '#e43b44' };
  },

  // A trophy's or an altar's cards are made when it is touched, but a level-up or a chest queued
  // before it may open first and change what they would give (a weapon risen to its top, a boon
  // taken): made afresh as its own screen opens (ui/trophy.js), with no die thrown. The altar keeps
  // the boon it drew (if he still hasn't it), and a trophy only drops a boon he has since taken.
  freshCards(entry) {
    const p = this.player;
    if (entry.title === 'ALTAR') {
      const b = entry.cards.find((c) => c.kind === 'boon');
      return this.altarCards(b && !p.boons.has(b.id) ? b.id : null); // null, not undefined: no new roll
    }
    return entry.cards.filter((c) => c.kind !== 'boon' || !p.boons.has(c.id));
  },

  // A trophy's, an altar's or a stall's card taken. What the banner says of it, or null for none.
  // A card that would give nothing now (its weapon at its top, its relic at its last rank) is never
  // taken, and its gold never spent.
  takeCard(c) {
    const p = this.player;
    if (c.kind === 'buy') {
      if (c.id === 'heal' && (this.oath.famine || p.potionMul <= 0 || p.hp >= p.maxHp)) return null;
      if (c.id === 'whet' && !(c.over ? this.overTarget() : p.weapons.some((w) => w.id === c.target && !w.maxed))) return null;
      if (c.id === 'polish') {
        const r = p.passives.get(c.target) || 0;
        if (!r || p.effectivePassiveRank(c.target, r) >= this.relicLimit(c.target)) return null;
      }
      if (!this.kit.pay(c.price)) return null;
      if (c.id === 'heal') p.heal(p.maxHp * WARES.heal.share);
      else if (c.id === 'whet') this.applyChoice(c.over ? { type: 'over', id: c.target } : { type: 'weapon', id: c.target }, true);
      else if (c.id === 'polish') this.applyChoice({ type: 'passive', id: c.target }, true);
      else if (c.id === 'casket') this.openChest({ kind: 'elite' }); // rolled as its screen opens
      else p.rerolls++;
      sfx('coin');
      return { name: WARES[c.id].name, sub: `-${c.price} gold` };
    }
    if (c.kind === 'boon') {
      p.boons.add(c.id);
      p.recompute();
      return { name: BOONS[c.id].name, sub: 'Yours for the rest of the run' };
    }
    if (c.kind === 'rank') {
      if (!p.weapons.some((w) => w.id === c.id && !w.maxed)) return null;
      this.applyChoice({ type: 'weapon', id: c.id }, true);
      return { name: WEAPONS[c.id].name, sub: 'Sharpened at the altar' };
    }
    if (c.kind === 'over') {
      if (!this.overTarget()) return null;
      this.applyChoice({ type: 'over', id: c.id }, true);
      return { name: WEAPONS[c.id].name, sub: 'Overcharged at the altar' };
    }
    if (c.kind === 'curse') this.cursedSkull();
    else p.hp = Math.max(1, p.hp - p.maxHp * 0.2);
    p.blessings += 3;
    p.recompute();
    return c.kind === 'curse' ? null : { name: 'Blood Tithe', sub: 'Three Blessings of Valor' };
  },

  // A piece of gear taken: into the run's finds (collectedGear), sealed until the player wears,
  // stashes or sells it from the inventory (Kit) or claims it at the results. Its notice leads with
  // its rarity while its magic is hidden ("Legendary Gauntlets!"), a Common or a piece already known
  // by its name. No effect of its own: walked over, the pickup rings it in too (gearTaken); swept
  // up or secured off a guardian, the notice alone.
  queueItem(it) {
    this.collectedGear.push(it);
    const base = itemLines(it).find(line => line.startsWith('+') || line.startsWith('-'));
    const R = RARITIES[it.rarity], sealed = !itemIdentified(it);
    const title = sealed ? `${R.name} ${itemBaseName(it)}!` : `${itemName(it)} collected`;
    this.banner(title, `${base ? base + ' · ' : ''}Equip or keep in Inventory · ${sealed ? 'Identify in the village · ' : ''}${this.collectedGear.length} found`, R.color, 3.2);
  },

  // A piece of gear walked over (pickups.js), by its rarity (GEAR_TAKEN): a ring of its colour about
  // the hero, a beam where it lay for the rarer, a Legendary's flash and shake, and its sound. No dice.
  gearTaken(pk) {
    const T = GEAR_TAKEN[pk.opts.item.rarity] || GEAR_TAKEN[0], p = this.player, color = pk.glowColor;
    sfx(T.sound, { pitch: T.pitch ?? 1 });
    this.effects.push(new Ring(this, p.x, p.y, 4, T.ring, T.ringT, color, true, T.thick));
    if (T.beam) this.effects.push(new Beam(this, pk.x, pk.y, color, T.beam, T.h, pk.lightKey || 'holy'));
    if (T.flash) {
      this.whiteFlash = Math.max(this.whiteFlash, T.flash);
      this.shake(T.shake);
    }
  },

  // Everything the stall can spend: tonight's gold and the bank (game/loot/kit.js).
  purse() {
    return this.kit.purse();
  },

  // A thief gone at its time's end (Enemy.update). What got away is told in its own numbers: its
  // gold as he would have had it (thiefGold), and its chest if it carried one; the default 2.4 s,
  // not 1.6, so the line can be read.
  escape(e) {
    e.dead = true;
    this.particles.burst(e.x, e.y - 6, 4, 20, [PC.Y, PC.y, PC.w], 60, 0.8, 1, P.GLOW | P.FADE, { vz: 60 });
    this.banner('The thief escaped...', `${this.thiefGold()} gold${e.chest ? ' and a chest' : ''} got away`, '#8b9bb4', 2.4);
    sfx('teleport');
  },

  // The gold a thief's coins and pile come to as the hero would pick them up now (Pickup.collect:
  // his greed, before a Shrine of Fortune's passing double).
  thiefGold() {
    const p = this.player, L = THIEF_LOOT;
    return L.coins * p.coinGold(L.coin, false) + p.coinGold(L.pile, false);
  },

  // Two spots side by side for two things dropped at (x, y), both on open floor: DROP_GAP px to
  // either side of it, else above and below it (against a wall), else the open floor nearest it
  // and a spot a tile on from there (in a corner). Anywhere does in the forest, which has no walls.
  dropSpots(x, y) {
    const w = this.world;
    for (const [dx, dy] of DROP_SIDES) {
      if (w.free(x + dx, y + dy) && w.free(x - dx, y - dy)) return [{ x: x + dx, y: y + dy }, { x: x - dx, y: y - dy }];
    }
    const a = w.freeSpot(x, y) || { x, y }; // Dungeon.freeSpot looks 4 tiles off at most
    for (const [dx, dy] of DROP_ON) if (w.free(a.x + dx, a.y + dy)) return [a, { x: a.x + dx, y: a.y + dy }];
    return [a, a];
  },

  addPickup(kind, x, y, value = 1, opts = {}) {
    // Never inside a wall: whatever falls there starts from the nearest open floor, however deep in
    // it (Dungeon.floorNear: on a Dungeon Run floor a foe falls in the walls it comes through).
    const w = this.world;
    if (!w.free(x, y)) ({ x, y } = w.floorNear(x, y));
    const pk = new Pickup(this, kind, x, y, value, opts);
    this.pickups.push(pk);
    return pk;
  },

  // At most 380 gems lie about. Past that, the one lying farthest from the hero (in the forest,
  // where gems never fade, often where he fought minutes ago) gives its XP to this new one, which
  // falls where he fights now, so no XP piles up in a gem he left far behind.
  dropGem(x, y, value) {
    const p = this.player;
    let gems = 0, far = null, farD = -1;
    for (const pk of this.pickups) {
      if (pk.kind !== 'gem' || pk.dead) continue;
      gems++;
      if (pk.pulled) continue; // on its way to him already
      const d = (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2;
      if (d > farD) {
        far = pk;
        farD = d;
      }
    }
    if (gems >= 380 && far) {
      far.dead = true;
      value += far.value;
    }
    this.addPickup('gem', x, y, value);
  },

  // A Gem Eater let go far off (relocate, recycleFar) leaves what it ate where it stood, as one gem
  // that lies there with no die thrown (pop false, t given): the gems are the hero's, eaten or not.
  spillMeal(e) {
    if (e.ate > 0) this.addPickup('gem', e.x, e.y, e.ate, { pop: false, t: 0 });
  },
};
