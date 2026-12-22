// The hero's build, as Game methods (installed on its prototype by game.js): his weapons and
// relics, fusions and evolutions, and the cards a level-up offers, drawn, banished, rerolled and taken.

import { fusionOf, fusionWith, infuseOf } from '../data/fusions.js';
import { isStarter, weaponsFor } from '../data/heroes.js';
import { WEAPONS, MAX_WEAPON_LEVEL, MAX_WEAPONS, RANDOM_EVOLUTION } from '../data/weapons.js';
import { COPPER_IDS, WHIP_ID, isCopper, isCursedCopper } from '../data/copper.js';
import { PASSIVES, PASSIVE_IDS, FILLERS, FILLER_IDS, FILLER_ROOM, BLESSING, OVERCHARGE } from '../data/passives.js';
import { sfx } from '../engine/audio.js';
import { weighted } from '../engine/util.js';
import { COOLDOWN_FLOOR } from './player.js';
import { Weapon } from './weapons.js';
import { BASE_OF } from './chests.js';
import { PC, P } from './particles.js';
import { releaseProjectile } from './projectiles.js';
import { Ring, Beam } from './effects.js';
import { CARD_WEIGHT, MILESTONES, MOMENT, SIGNATURE_PITY } from './tuning.js';
import { goldMul } from '../shared/profile.js';
import { demoHeroAllowed } from '../shared/demo.js';

// Whether weapon w is the weapon id or grew from it: evolved in place (its baseId keeps the base it
// was made as) or made as id's evolution outright (gear, the developer panel: its baseId is its own
// id). The one rule for which weapon is the hero's signature: crypt strikes, the Overcharge rider,
// the Phoenix Heart's gating and the unlocks all ask it.
export const grewFrom = (w, id) => w.id === id || w.baseId === id || (w.baseId === w.id && BASE_OF[w.id] === id);
// A weapon a fusion may take (Game.fusable): evolved, his own (not worn), not fused, no copper.
const fusible = (w) => w.evolved && !w.fromGear && !w.parts && !w.def.copper;
// A weapon an Overcharge strengthens (Game.overTarget): one with damage or damage over time to raise.
const overcharges = (w) => w.s.dmg > 0 || w.s.dot > 0;
// Whether he holds a relic that evolves every weapon (evolvesAny: the Phoenix Heart).
function holdsEvolvesAny(p) {
  for (const id of p.passives.keys()) if (PASSIVES[id].evolvesAny) return true;
  return false;
}
// What Game.evolvable gives with no weapon ready: one list for every frame, never added to.
const NONE_READY = Object.freeze([]);
// Whether a card is one of the fillers a level-up falls back on once fewer upgrades are left than
// it offers (data/passives.js FILLERS). With nothing else left a level-up shows just these, and
// the player may tick ALWAYS on one: the run's level-ups then take it unseen (Game.autoPick).
export const isFiller = (c) => FILLER_IDS.includes(c.type);

export const Deck = {
  addWeapon(id, level = 1) {
    const src = this.freeSrc.shift() ?? 13;
    const w = new Weapon(this, id, src);
    w.level = WEAPONS[id].evolved ? MAX_WEAPON_LEVEL : level;
    w.recompute();
    this.player.weapons.push(w);
    if (this.player.gearWeapons.some(extra => extra.id === id)) this.syncGearWeapons();
    return w;
  },

  // Each landed bad-copper disc claims one slot. Lower ranks go first, then the
  // lower nominal damage per second, a fusion's being both its parts'. Copper
  // (including its evolutions) is never consumed twice. Missing slots fill after
  // ordinary weapons have been replaced. A fusion replaced takes its parts with it:
  // neither is offered or granted again, and their hit channels are freed.
  infestCopper() {
    if (!this.inCrypt || this.player.id === 'eanasir') return false;
    const p = this.player;
    const id = COPPER_IDS.find(id => !p.weapons.some(w => w.baseId === id || w.def.copperSlot === WEAPONS[id].copperSlot));
    if (!id || p.weapons.filter(isCopper).length >= MAX_WEAPONS) return false;
    const power = w => w.parts ? w.parts.reduce((t, q) => t + power(q), 0) : (w.s.dmg || 0) * (w.s.amount || 1) / Math.max(0.08, w.s.cd);
    const old = p.weapons.filter(w => !isCopper(w)).sort((a, b) =>
      a.level - b.level || power(a) - power(b))[0];
    if (old) {
      const at = p.weapons.indexOf(old), gone = [old, ...(old.parts || [])];
      const foes = [...this.enemies, ...(this.forestState?.enemies || [])];
      for (const w of gone) {
        this.copperLostWeapons.add(w.baseId);
        if (w.evolved) this.copperLostEvos.add(w.id);
        if (w.fx) w.fx.dead = true;
        this.effects = this.effects.filter(fx => fx.w !== w);
        this.minions = this.minions.filter(m => m.w !== w);
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          if (this.projectiles[i].w !== w) continue;
          releaseProjectile(this.projectiles[i]);
          this.projectiles.splice(i, 1);
        }
        for (const e of foes) e.hitT[w.src] = 0;
        if (w !== old && !this.freeSrc.includes(w.src)) this.freeSrc.push(w.src);
      }
      const copper = new Weapon(this, id, old.src);
      copper.level = old.level;
      copper.recompute();
      p.weapons[at] = copper;
    } else {
      if (p.weapons.length >= MAX_WEAPONS) return false;
      this.addWeapon(id);
    }
    // The curse can claim all six slots even before the Armory has opened them.
    this.maxWeapons = Math.max(this.maxWeapons, p.weapons.length);
    this.syncGearWeapons();
    const count = p.weapons.filter(isCopper).length;
    this.banner(`Poor Quality Copper · ${count}/6`, old ? `${old.def.name} replaced. No refunds.` : 'Another slot claimed. No refunds.', '#c28569', 3);
    if (count === MAX_WEAPONS && demoHeroAllowed('eanasir')) this.banner('The copper contract is complete', 'Win this run with all six to recruit Ea-nāṣir', '#fee761', 5);
    return true;
  },

  syncGearWeapons() {
    const p = this.player, grants = p.gearRanks.weapons;
    for (let i = p.gearWeapons.length - 1; i >= 0; i--) {
      const w = p.gearWeapons[i];
      if (grants.has(w.id) && !this.ownsWeapon(w.id) && !this.copperLostWeapons.has(w.id)) continue;
      p.gearWeapons.splice(i, 1);
      this.freeSrc.push(w.src);
      this.effects = this.effects.filter(effect => effect.w !== w);
      this.minions = this.minions.filter(minion => minion.w !== w);
      for (let j = this.projectiles.length - 1; j >= 0; j--) {
        const shot = this.projectiles[j];
        if (shot.w !== w) continue;
        this.projectiles.splice(j, 1);
        releaseProjectile(shot);
      }
      for (const enemy of this.enemies) enemy.hitT[w.src] = 0;
    }
    for (const id of grants) {
      if (!this.copperLostWeapons.has(id) && !this.ownsWeapon(id) && !p.gearWeapons.some(w => w.id === id) && this.freeSrc.length) {
        p.gearWeapons.push(new Weapon(this, id, this.freeSrc.shift(), true));
      }
    }
  },

  // The developer panel's (dev/panel.js): a weapon taken away (by its id, or the id it evolved
  // from), his own as freely as any other, but never his last (false: he keeps it). Its hit
  // channel is free for the next weapon; its blades or aura go out, and what else of it is about
  // (pools, shots, the raised dead) fades out at once. A fusion goes with both its parts.
  removeWeapon(id) {
    const p = this.player, w = p.weapons.find((x) => grewFrom(x, id));
    if (!w || p.weapons.length <= 1) return false;
    p.weapons.splice(p.weapons.indexOf(w), 1);
    for (const x of [w, ...(w.parts || [])]) {
      if (!p.weapons.some((y) => y.src === x.src) && !this.freeSrc.includes(x.src)) this.freeSrc.push(x.src);
      x.fx = null;
      for (const fx of this.effects) {
        if (fx.w !== x) continue;
        if (fx.persistent) fx.dead = true; // an orbit of blades, an aura
        else if (fx.dur > fx.t + 0.4) fx.dur = fx.t + 0.4; // a pool, as one that runs out
      }
      for (const s of this.projectiles) {
        if (s.w !== x) continue;
        s.onLand = null; // a flask in the air breaks on nothing
        s.life = Math.min(s.life, 0.15);
      }
      for (const m of this.minions) if (m.w === x) m.life = Math.min(m.life, 0.6);
    }
    this.syncGearWeapons();
    return true;
  },

  // A relic set straight to a rank, no card and no slot check: the tests' and tools' way to build a
  // hero. Play takes relics through applyChoice.
  addPassive(id, rank = 1) {
    this.player.passives.set(id, rank);
    this.player.recompute();
  },

  ownsWeapon(id) {
    const has = (w) => grewFrom(w, id);
    // Both of a fusion's are his still (data/fusions.js): never offered again.
    return this.player.weapons.some((w) => has(w) || (w.parts && w.parts.some(has)));
  },

  // Two evolved weapons he holds that a fusion makes (data/fusions.js), [a, b, fusion id]; null if
  // none (or under the Hollow Crown, where nothing evolves).
  // Taken every frame (update: fuseReady), so it makes no list to walk.
  fusable() {
    const p = this.player;
    if (p.noEvolve) return null;
    const ws = p.weapons;
    for (let i = 0; i < ws.length; i++) {
      if (!fusible(ws[i])) continue;
      for (let j = i + 1; j < ws.length; j++) {
        if (!fusible(ws[j])) continue;
        const id = fusionOf(ws[i].id, ws[j].id);
        if (id) return [ws[i], ws[j], id];
      }
    }
    return null;
  },

  // Whether the player knows a fusion's recipe: once a run in
  // this browser has made it (fusions, shared/history.js), as an evolution's relic is told once made
  // (evoKnown). With no list (the tests, the bots) every one is.
  fusionKnown(id) {
    return !this.fusions || this.fusions.includes(id);
  },

  // What a weapon (or its evolution) may fuse with, as its card and the pause screen tell it, or null
  // for one in no recipe (a fused weapon too, and under the Hollow Crown): { state: 'unknown' }
  // until the recipe is known, never naming the partner, held or not; else { id, name, icon, held,
  // state }: the partner as he holds it (its base weapon or its evolution), or the base weapon he
  // must find; 'owned' once the partner's evolution is held, else 'open'.
  fuseState(id) {
    const def = WEAPONS[id], into = !def || def.fusion ? null : def.evolved ? id : def.evo?.into;
    const f = into ? fusionWith(into) : null;
    if (!f || this.player.noEvolve) return null;
    if (!this.fusionKnown(f.id)) return { state: 'unknown' };
    const ws = this.player.weapons, base = BASE_OF[f.partner];
    const w = ws.find((x) => x.id === f.partner) || ws.find((x) => x.id === base);
    const d = WEAPONS[w ? w.id : base];
    return { id: f.id, name: d.name, icon: d.icon, held: !!w, state: w && w.id === f.partner ? 'owned' : 'open' };
  },

  // a and b become the fusion id (a chest's: rollChest), in a's place, b's slot freed: both go on
  // as its parts, each carrying the other's mark, what they had dealt and slain counted as its.
  fuse(a, b, id) {
    const p = this.player;
    const f = new Weapon(this, id, this.freeSrc.shift() ?? 13);
    f.level = MAX_WEAPON_LEVEL;
    f.parts = [a, b];
    a.owner = b.owner = f;
    a.infuse = infuseOf(b.id);
    b.infuse = infuseOf(a.id);
    f.over = Math.max(a.over, b.over);
    f.dmgDealt = a.dmgDealt + b.dmgDealt;
    f.kills = a.kills + b.kills;
    p.weapons[p.weapons.indexOf(a)] = f;
    p.weapons.splice(p.weapons.indexOf(b), 1);
    f.recompute();
    return f;
  },

  // Every weapon that fights for him: those he holds or wears, and both parts of a fusion
  // (Weapon.parts), which are in no list of their own. Only on a change of world (enterCrypt,
  // clearTransient), never each frame.
  eachWeapon(fn) {
    for (const w of this.player.combatWeapons) {
      fn(w);
      if (w.parts) for (const q of w.parts) fn(q);
    }
  },

  // Under the Oath of Iron, Plate Armor can complete a recipe but extra
  // ranks give nothing. Paid services and free upgrades use the same cap.
  relicLimit(id) {
    return this.oath.iron && id === 'armor' ? 1 : PASSIVES[id].max;
  },

  // Everything a level-up card or a chest can still give, each with its weight (CARD_WEIGHT): a
  // weapon he holds grows (3); a new weapon while a slot is free (1: the hero's own signature and
  // those shared by all, never another class's, weaponsFor); the hero's own signatures, held or
  // new, 6; a relic he holds grows (twice its weight); a new relic while a slot is free (about
  // half its weight, two and a half times that for the partner of a weapon he holds that hasn't
  // evolved, silent: no card says so; the Phoenix Heart only when relicOffered says so). Empty
  // once the whole build is maxed, and it stays so: an evolution adds nothing to choose. (Only a
  // Phoenix Heart spent frees a slot again.) Nothing banished comes back (the level-up's BANISH),
  // at a level-up or in a chest.
  upgradePool({ chest = false } = {}) {
    const p = this.player;
    const pool = [];
    const out = (type, id) => this.banished.has(type + ':' + id);
    const sig = (id) => p.hero.unique.includes(id);
    for (const w of p.weapons) {
      if (!w.maxed && !out('weapon', w.id)) pool.push({ type: 'weapon', id: w.id, level: w.level + 1, weight: sig(w.id) ? CARD_WEIGHT.signature : CARD_WEIGHT.held });
    }
    if (p.weapons.length < this.maxWeapons) {
      for (const id of weaponsFor(p.hero)) if (this.weaponOpen(id) && !this.ownsWeapon(id) && !p.gearRanks.weapons.has(id) && !out('weapon', id)) pool.push({ type: 'weapon', id, level: 1, isNew: true, weight: sig(id) ? CARD_WEIGHT.signature : CARD_WEIGHT.fresh });
    }
    // A held relic's rank counts the one worn gear adds (Player.effectivePassiveRank): one gear has
    // already lifted to its top has no rank left to give.
    for (const [id, rank] of p.passives) {
      if (p.effectivePassiveRank(id, rank) < this.relicLimit(id) && !out('passive', id)) pool.push({ type: 'passive', id, level: rank + 1, weight: (PASSIVES[id].weight || 1) * CARD_WEIGHT.relic });
    }
    if (p.passives.size < this.maxRelics) {
      const partner = (id) => p.weapons.some((w) => !w.evolved && w.def.evo?.with === id);
      for (const id of PASSIVE_IDS) {
        if (!p.passives.has(id) && !p.gearRanks.passives.has(id) && this.relicOpen(id) && this.relicOffered(id) && !out('passive', id)) {
          if (this.oath.iron && id === 'armor') {
            // Only the player can commit a slot to a recipe. A matching
            // weapon can be in hand already or still available to draw.
            if (chest || p.noEvolve) continue;
            const held = p.weapons.some(w => w.def.evo?.with === id && (w.maxed || !out('weapon', w.id)));
            if (!held && !pool.some(c => c.type === 'weapon' && c.isNew && WEAPONS[c.id].evo?.with === id)) continue;
          }
          pool.push({ type: 'passive', id, level: 1, isNew: true, weight: (PASSIVES[id].weight || 1) * CARD_WEIGHT.freshRelic * (partner(id) ? CARD_WEIGHT.partner : 1) });
        }
      }
    }
    return pool;
  },

  // Whether the profile has opened a weapon (the hero's own signatures always are) or a relic
  // (open, shared/profile.js openFor): nothing locked is ever offered, at a level-up or in a chest.
  weaponOpen(id) {
    if (this.copperLostWeapons.has(id)) return false;
    return !this.open || this.player.hero.unique.includes(id) || this.open.weapons.includes(id);
  },

  relicOpen(id) {
    if (id === 'phoenix' && this.player.id === 'eanasir') return this.merchantWhipEvolved();
    if (id === 'phoenix' && this.player.weapons.some(isCursedCopper)) return true;
    return !this.open || this.open.relics.includes(id);
  },

  // Whether the player has discovered the evolved weapon. The starter's
  // recipe is public even before that first successful evolution.
  // With no profile's open (the tests, the bots) every evolution is known.
  evoKnown(id) {
    const evo = WEAPONS[id]?.evo;
    return !!evo && (!this.open?.evos || (evo.random || [evo.into]).some(into => this.open.evos.includes(into)));
  },

  partnerVisible(id) {
    return isStarter(this.player.hero, id) || this.evoKnown(id);
  },

  // What a weapon's evolution waits on, as the cards and the pause screen tell it, or null for
  // one with none: { state: 'unknown' } for hidden pairs, else { relic, state }: 'owned'
  // (held; a Phoenix Heart held, which evolves any, is owned for all), 'open' (it may still
  // come), or blocked this run: 'locked' (the profile hasn't opened it), 'banished', or 'full'
  // (no relic slot free). Null too under the Hollow Crown, where nothing evolves.
  evoState(id) {
    const evo = WEAPONS[id]?.evo, p = this.player;
    if (!evo || p.noEvolve) return null;
    const any = [...p.passives.keys()].find((r) => PASSIVES[r].evolvesAny);
    if (any && !evo.onlyPartner && !p.hasRelic(evo.with)) return { relic: any, state: 'owned' };
    if (!this.partnerVisible(id)) return { state: 'unknown' };
    const r = evo.with;
    const state = p.hasRelic(r) ? 'owned' : !this.relicOpen(r) ? 'locked' : this.banished.has('passive:' + r) ? 'banished' : p.passives.size >= this.maxRelics ? 'full' : 'open';
    return { relic: r, state };
  },

  // Levels left after a revival consumes a relic. The pause panel and
  // level cards count down from the same clock as the offer itself.
  relicDelay(id) {
    if (this.phoenixLostAt == null || !PASSIVES[id].again) return 0;
    return Math.max(0, this.phoenixLostAt + PASSIVES[id].again - this.player.level);
  },

  // Whether a relic he doesn't hold may be offered. The Phoenix Heart (afterSignature) only once
  // one of the hero's own signature weapons has evolved, and, if one was spent this run, not
  // until `again` levels after.
  relicOffered(id) {
    const r = PASSIVES[id], p = this.player;
    // A relic of fury alone (War Drum) while the ultimate is locked does nothing at all.
    if (p.ultLocked && Object.keys(r.stat).every((k) => k === 'battleFury')) return false;
    if (!r.afterSignature) return true;
    const ready = p.id === 'eanasir' ? this.merchantWhipEvolved() : this.signatureEvolved() || p.weapons.some(isCursedCopper);
    return ready && !this.relicDelay(id);
  },

  // Whether Ea-nasir's whip has evolved: his Phoenix Heart waits on it alone, not on the copper
  // weapon his signature list also holds (relicOffered).
  merchantWhipEvolved() {
    return this.player.weapons.some((w) => w.evolved && grewFrom(w, WHIP_ID));
  },

  // Whether one of the hero's own signature weapons has evolved this run (the Knight's opens the
  // Phoenix Heart in the Armory, shared/progress.js).
  signatureEvolved() {
    const p = this.player;
    for (const id of this.copperLostEvos) if (p.hero.unique.includes(BASE_OF[id])) return true;
    return p.weapons.some((w) => w.evolved && p.hero.unique.some((u) => grewFrom(w, u)));
  },

  // A relic used up (the Phoenix Heart, by the revive it gave): gone, its slot free again, and
  // remembered so it is not offered again too soon (relicOffered). Once it may be offered again,
  // its showings for certain start over (sureRelic).
  spendRelic(id) {
    const p = this.player;
    p.passives.delete(id);
    p.recompute();
    this.phoenixLostAt = p.level;
    this.sureShown.delete(id);
  },

  // Up to n different upgrades, drawn by weight from the pool (upgradePool, or one given).
  drawUpgrades(n, pool = this.upgradePool()) {
    const out = [];
    pool = [...pool];
    while (out.length < n && pool.length) {
      const c = weighted(pool, (x) => x.weight);
      out.push(c);
      pool.splice(pool.indexOf(c), 1);
    }
    return out;
  },

  // A level-up's cards: n drawn from the pool, the fillers after them while there is room (the
  // first of them: Valor, an Overcharge once a weapon is at its top, the heal, the gold:
  // FILLER_ROOM). With nothing left to draw, every filler, each with
  // its ALWAYS, whatever n (the Blessing comes in three kinds). A
  // relic due for certain (sureRelic: the Phoenix Heart) and a signature due for certain
  // (sureSignature) are among the n, each in a place of chance. (A chest draws from the plain
  // pool by weight: the showings for certain are the cards'.) A Blessing that would give nothing
  // more (blessingCapped) is not among them.
  levelChoices(n, previous = []) {
    const pool = this.upgradePool();
    if (!pool.length) return FILLER_IDS.filter((type) => !this.blessingCapped(type)).map((type) => this.filler(type));
    const sure = [this.sureRelic(pool), this.sureSignature(pool)].filter(Boolean);
    // Reaching the final learned rank earns one opportunity to finish that recipe.
    // Leave room for a weighted choice, and let a paid reroll discard this offer.
    if (!previous.length && sure.length < n - 1) {
      const partner = this.recipeOffer(pool);
      if (partner && !sure.includes(partner)) sure.push(partner);
    }
    const remaining = pool.filter((c) => !sure.includes(c));
    const shown = (c) => previous.some((old) => old.type === c.type && old.id === c.id);
    const fresh = previous.length ? remaining.filter((c) => !shown(c)) : remaining;
    const out = this.drawUpgrades(n - sure.length, fresh);
    if (out.length + sure.length < n && previous.length) {
      out.push(...this.drawUpgrades(n - sure.length - out.length, remaining.filter(shown)));
    }
    for (const c of sure) out.splice(Math.floor(Math.random() * (out.length + 1)), 0, c);
    this.signatureSeen(pool, out);
    for (const type of FILLER_ROOM) if (out.length < n && !this.blessingCapped(type)) out.push(this.filler(type));
    return out;
  },

  recipeOffer(pool) {
    const p = this.player;
    if (p.noEvolve) return null;
    for (const w of p.weapons) {
      const recipe = w.def.evo;
      if (!recipe || w.evolved || w.level < MAX_WEAPON_LEVEL || this.partnerOffers.has(w.id)) continue;
      // The Phoenix Heart follows its own two guaranteed appearances, including for copper.
      if (PASSIVES[recipe.with].sure || (!recipe.onlyPartner && p.hasRelic('phoenix'))) continue;
      const card = pool.find((c) => c.type === 'passive' && c.isNew && c.id === recipe.with);
      if (card) {
        this.partnerOffers.add(w.id);
        return card;
      }
    }
    return null;
  },

  hasRerollAlternative(shown) {
    return this.upgradePool().some((c) => !shown.some((old) => old.type === c.type && old.id === c.id));
  },

  // The Phoenix Heart is offered on the very next level-up at which it is legal, then on the one
  // after that, and then only if drawn by chance. A relic with `sure` (PASSIVES) is on the first
  // `sure` level-up screens at which it can be offered (in the pool: legal, a slot free, not
  // banished), then only by its weight; spent, it starts over (spendRelic). The screen is told by
  // its level, so a reroll of the same level keeps it among the new cards and spends no showing.
  // Its card from `pool`, or null.
  sureRelic(pool) {
    const lvl = this.player.level - this.pendingLevels + 1;
    for (const c of pool) {
      const sure = c.type === 'passive' && c.isNew && PASSIVES[c.id].sure;
      if (!sure) continue;
      const s = this.sureShown.get(c.id) || { n: 0, lvl: null };
      if (s.lvl === lvl) return c;
      if (s.n >= sure) continue;
      this.sureShown.set(c.id, { n: s.n + 1, lvl });
      return c;
    }
    return null;
  },

  // A signature card due for certain (SIGNATURE_PITY screens in a row without one): drawn by
  // weight among the hero's own in the pool, or null. The screen is told by its level, as
  // sureRelic's: a reroll of it is the same screen. A maxed or banished signature isn't in the
  // pool, so it is never forced.
  sureSignature(pool) {
    const lvl = this.player.level - this.pendingLevels + 1, s = this.sigMiss;
    if (s.lvl !== lvl) {
      s.lvl = lvl;
      s.before = s.n;
    }
    const mine = pool.filter((c) => c.type === 'weapon' && this.player.hero.unique.includes(c.id));
    return s.before >= SIGNATURE_PITY && mine.length ? weighted(mine, (x) => x.weight) : null;
  },

  // After a screen is drawn: its run of screens without a signature card ends, or grows (with
  // none left to offer, none was missed).
  signatureSeen(pool, out) {
    const s = this.sigMiss, mine = (c) => c.type === 'weapon' && this.player.hero.unique.includes(c.id);
    s.n = !pool.some(mine) || out.some(mine) ? 0 : s.before + 1;
  },

  // BANISH: a weapon or relic out of the run for good, never offered again, at a level-up or in a
  // chest (upgradePool). A filler can't be banished. False when it wasn't.
  banish(c) {
    if (!c || (c.type !== 'weapon' && c.type !== 'passive')) return false;
    this.banished.add(c.type + ':' + c.id);
    return true;
  },

  // A card in the place of one banished: drawn by weight from the pool, less the cards still on
  // the screen (shown); else a filler not there yet (and not a Blessing capped); else none.
  redrawCard(shown) {
    const on = (c) => shown.some((s) => s.type === c.type && s.id === c.id);
    const pool = this.upgradePool().filter((c) => !on(c));
    if (pool.length) return weighted(pool, (x) => x.weight);
    for (const type of FILLER_ROOM) if (!shown.some((s) => s.type === type) && !this.blessingCapped(type)) return this.filler(type);
    return null;
  },

  // A filler card: a heal of 35%; gold that grows with the night and with the hero's greed, as
  // every coin he picks up does; else a Blessing, of Valor, Haste or Reach (data/passives.js
  // BLESSING), Valor for any other and for one that would give nothing more (blessingCapped).
  filler(type) {
    if (type === 'heal') return { type, value: 0.35 };
    if (type === 'over') {
      const w = this.overTarget();
      return w ? { type, id: w.id } : { type: 'bless' };
    }
    if (type === 'gold') return { type, value: Math.max(1, Math.round(30 * goldMul(this.phase) * this.player.greed)) };
    return { type: FILLERS[type]?.count && !this.blessingCapped(type) ? type : 'bless' };
  },

  // Whether a Blessing would give nothing more: Haste once his cooldowns are at
  // the floor every cooldown has (COOLDOWN_FLOOR), Reach once taken BLESSING.reachMost times.
  // Valor, and any other card, never is. A capped one leaves the level-up's fillers and a
  // chest's, and an ALWAYS on it turns to Valor (resolveAutoLevels), so no level is spent on it.
  blessingCapped(type) {
    const p = this.player;
    if (type === 'over') return !this.overTarget(); // no weapon at its top yet
    if (type === 'haste') return p.cooldown <= COOLDOWN_FLOOR + 1e-9;
    if (type === 'reach') return p.reaches >= BLESSING.reachMost;
    return false;
  },

  // The weapon an Overcharge goes to: of his own at their top (not gear's extras), the one that has
  // dealt the most this run; null while none is at its top. Only a weapon an Overcharge strengthens
  // (its damage or damage over time), so the Hex and Doom, which have neither, never take one. A
  // fusion has neither of its own but strikes through its parts, which share its Overcharge
  // (Weapon.recompute), so it counts by them.
  overTarget() {
    let best = null;
    for (const w of this.player.weapons) {
      if (w.maxed && !w.fromGear && (overcharges(w) || w.parts?.some(overcharges)) && (!best || w.dmgDealt > best.dmgDealt)) best = w;
    }
    return best;
  },

  // The hero's own signature that rides along with an Overcharge on w
  // (every OVERCHARGE.also-th taken): one of his own at its top (evolved or not, or a fusion holding
  // it), not w itself, the least charged first (the Necromancer's two by turns, and when w is one of
  // them, the other); null when none but w is (a one-signature hero's own the target: it grows already).
  overRider(w) {
    const p = this.player, u = p.hero.unique;
    const own = (x) => u.some((id) => grewFrom(x, id));
    let best = null;
    for (const x of p.weapons) {
      if (x === w || !x.maxed || x.fromGear || !(own(x) || (x.parts && x.parts.some(own)))) continue;
      if (!best || x.over < best.over) best = x;
    }
    return best;
  },

  // What an Overcharge card on w says of its rider (overRider), in the hero's colour: that this one
  // charges it too, or that the next one will.
  overRiderLine(w) {
    const o = w && this.overRider(w);
    return o ? { text: (this.player.overcharges + 1) % OVERCHARGE.also === 0 ? `Also: ${o.def.name}` : `Next also: ${o.def.name}`, color: this.player.hero.color } : null;
  },

  choiceCount() {
    return Math.random() < 0.06 + (this.player.luck - 1) * 0.6 ? 4 : 3;
  },

  // Gives what a card (or a chest's draw) holds. quiet: no sound or number of its own, for
  // whatever shows it instead (the chest screen, a burst of auto-picked levels).
  // Return the reward actually granted. A full-health Chicken earns Valor
  // for this pick without turning off automatic healing for the next wound.
  applyChoice(c, quiet = false) {
    const p = this.player;
    if (c.type === 'heal' && Math.ceil(p.hp) >= p.maxHp) c = { type: 'bless' };
    if (c.type === 'weapon') {
      const w = p.weapons.find((x) => x.id === c.id);
      if (w) w.levelUp();
      else if (!this.ownsWeapon(c.id) && !p.gearRanks.weapons.has(c.id) && p.weapons.length < this.maxWeapons && this.weaponOpen(c.id)) this.addWeapon(c.id);
    } else if (c.type === 'passive') {
      const rank = p.passives.get(c.id) || 0, def = PASSIVES[c.id];
      if (!def || p.effectivePassiveRank(c.id, rank) >= this.relicLimit(c.id) || (!rank && (p.gearRanks.passives.has(c.id) || !this.relicOpen(c.id) || p.passives.size >= this.maxRelics))) return c;
      p.passives.set(c.id, rank + 1);
      p.recompute();
    } else if (c.type === 'gold') {
      this.findGold(c.value);
      if (!quiet) sfx('coin');
    } else if (c.type === 'heal') {
      const before = Math.ceil(p.hp);
      p.heal(p.maxHp * c.value, quiet);
      return { ...c, healed: Math.ceil(p.hp) - before }; // the change on the health orb
    } else if (c.type === 'over') {
      // Its weapon, or the one at its top that has dealt the most if that one is gone.
      const w = p.weapons.find((x) => x.id === c.id && x.maxed && !x.fromGear) || this.overTarget();
      if (w) {
        w.over++;
        p.overcharges++;
        w.recompute();
        // Every OVERCHARGE.also-th one taken also charges his own signature (overRider); the count
        // stays the cards taken.
        const own = p.overcharges % OVERCHARGE.also === 0 && this.overRider(w);
        if (own) {
          own.over++;
          own.recompute();
        }
      }
    } else if (FILLERS[c.type]?.count) {
      p[FILLERS[c.type].count]++; // a Blessing, of Valor, Haste or Reach
      p.recompute();
    }
    return c;
  },

  // Level-ups that need no screen: once nothing but the fillers is left and the player ticked
  // ALWAYS on one (autoPick), every waiting level takes it at once, with no pause. Every place
  // that would open the level-up screen asks here first (the game screen, the screen itself for
  // the next waiting level, the bots, the developer panel). The levels' own sound and beam
  // played as they came (queueLevelUp); one line over the hero says what the lot gave
  // ("Blessing ×17", "Haste ×4", "+35 HP", "+41 gold"). True when no level-up is left waiting.
  resolveAutoLevels() {
    const n = this.pendingLevels;
    if (n <= 0) return true;
    if (!this.autoReady()) return false;
    const p = this.player;
    let gold = 0, heal = 0, valor = 0;
    for (let i = 0; i < n; i++) {
      // ALWAYS on a Blessing that gives nothing more is ALWAYS on Valor from then on, as the
      // pause menu then names it (blessingCapped).
      if (this.blessingCapped(this.autoPick)) this.autoPick = 'bless';
      const c = this.applyChoice(this.filler(this.autoPick), true);
      if (c.type === 'gold') gold += c.value;
      else if (c.type === 'heal') heal += c.healed;
      else if (c.type === 'bless') valor++;
    }
    this.pendingLevels = 0;
    const [text, style, sound] =
      this.autoPick === 'gold' ? [`+${gold} gold`, 'gold', 'coin']
      : this.autoPick === 'heal' && valor ? [`${heal ? '+' + heal + ' HP · ' : ''}+${valor} Valor`, 'holy', 'pick']
      : this.autoPick === 'heal' ? [`+${heal} HP`, 'heal', 'heal']
      : [`${FILLERS[this.autoPick].tally} ×${p[FILLERS[this.autoPick].count]}`, 'holy', 'pick'];
    this.numbers.text(p.x, p.y - 22, text, style);
    sfx(sound);
    // A milestone among the levels taken unseen: its banner and stinger (else the screen has them).
    for (let lvl = p.level - n + 1; lvl <= p.level; lvl++) if (this.milestoneDue(lvl)) this.banner('MILESTONE', `LEVEL ${lvl}`, '#fee761');
    return true;
  },

  // Whether a level is a milestone whose stinger has not played yet this run; plays it if so.
  milestoneDue(lvl) {
    if (!MILESTONES.includes(lvl) || this.milestones.has(lvl)) return false;
    this.milestones.add(lvl);
    sfx('milestone');
    return true;
  },

  // Whether nothing is left to offer but the fillers: the whole build maxed, as it stays unless a
  // Phoenix Heart is spent (its slot free again). A level-up then shows every filler alone,
  // each with its ALWAYS (LevelUpOverlay).
  fillersOnly() {
    return !this.upgradePool().length;
  },

  // Whether a level-up waiting is taken unseen now (resolveAutoLevels, the developer panel): the
  // player ticked ALWAYS on a filler (autoPick), nothing else is left to offer, and the level-up
  // screen isn't open (its cards come first).
  autoReady() {
    return this.state !== 'levelup' && FILLER_IDS.includes(this.autoPick) && this.fillersOnly();
  },

  queueLevelUp() {
    this.pendingLevels++;
    // The beam plays out before the cards: a short lead-in (MOMENT.levelup).
    // (A level the auto-pick takes unseen needs none.)
    if (!this.autoReady()) this.moment('levelup', MOMENT.levelup);
    sfx('levelup');
    const p = this.player;
    const heal = this.world.seals?.rally(p);
    const color = heal ? '#9ee562' : '#2ce8f5';
    this.effects.push(new Beam(this, p.x, p.y, color, 0.8, 120));
    this.effects.push(new Ring(this, p.x, p.y, 4, 60, 0.5, color, true, 2));
    this.particles.burst(p.x, p.y - 8, 4, 30, [PC.c, PC.w, PC.U], 100, 0.8, 1, P.GLOW | P.FADE, { vz: 80 });
    this.pushback(p.x, p.y, 50, 160);
  },

  // The last card of a level-up taken on its screen (LevelUpOverlay.choose, as it closes): a short
  // beam and a ring round the hero in the card's colour (7-digit hex, as beamSprite needs) as play
  // resumes, while the card's icon flies to its cell (ui/taken.js). No dice, no sound, no push; bots
  // and applyChoice never call it.
  cardTaken(color) {
    const p = this.player;
    this.effects.push(new Beam(this, p.x, p.y, color, 0.5, 80), new Ring(this, p.x, p.y, 4, 44, 0.4, color, true, 2));
  },

  // The weapon a card completes an evolution of (its id, or null): a level that brings a weapon to
  // the top while its relic is held (or the Phoenix Heart), or a new relic that pairs with a weapon
  // already at the top (the Phoenix Heart with any). The next chest then evolves it (evolvable).
  completesEvolution(c) {
    const p = this.player;
    if (p.noEvolve) return null; // under the Hollow Crown nothing evolves, so no card says it will
    const anyRelic = holdsEvolvesAny(p);
    if (c.type === 'weapon' && !c.isNew && c.level >= MAX_WEAPON_LEVEL) {
      const w = p.weapons.find((x) => x.id === c.id);
      if (w && !w.evolved && w.def.evo && ((anyRelic && !w.def.evo.onlyPartner) || p.hasRelic(w.def.evo.with))) return w.def.evo.random ? RANDOM_EVOLUTION : w.def.evo.into;
    }
    if (c.type === 'passive' && c.isNew) {
      for (const w of p.weapons) {
        if (w.evolved || !w.def.evo || w.level < MAX_WEAPON_LEVEL) continue;
        if (w.def.evo.with === c.id || (!w.def.evo.onlyPartner && PASSIVES[c.id].evolvesAny)) return w.def.evo.random ? RANDOM_EVOLUTION : w.def.evo.into;
      }
    }
    return null;
  },

  // Weapons a chest may evolve: at their top level, with their relic held, or with any relic that
  // evolves them all (the Phoenix Heart, which evolving doesn't use up). Taken every frame (update:
  // evoReady), so with none ready it makes no list: it gives the one shared empty NONE_READY.
  evolvable() {
    const p = this.player;
    if (p.noEvolve) return NONE_READY; // the Hollow Crown (data/boons.js)
    const any = holdsEvolvesAny(p);
    let ready = NONE_READY;
    for (const w of p.weapons) {
      if (w.evolved || w.level < MAX_WEAPON_LEVEL || !w.def.evo) continue;
      if (!(w.def.evo.onlyPartner ? p.hasRelic(w.def.evo.with) : any || p.hasRelic(w.def.evo.with))) continue;
      if (ready === NONE_READY) ready = [];
      ready.push(w);
    }
    return ready;
  },
};
