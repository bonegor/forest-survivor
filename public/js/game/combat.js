// The fight, as Game methods (installed on its prototype by game.js): a blow landing on a foe, its
// death and what it leaves, a box broken, a boss's and a crypt lord's fall, and the blows the hero's
// relics strike back (thorns, a holy nova, rime).

import { FUSION } from '../data/fusions.js';
import { Gas, shieldTakes, braceShield } from './pressure.js';
import { HEX_BURST } from '../data/weapons.js';
import { isCopper } from '../data/copper.js';
import { TORC } from '../data/passives.js';
import { CRYPT_LORD, LORD_COUNTER, openingTomb } from '../data/enemies.js';
import { FLOORS, monsterHp, minuteOf } from '../data/waves.js';
import { foeAt } from '../data/maps.js';
import { killCredit } from '../shared/population.js';
import { RARITIES, SLOT_NAMES, rollItem, lordDrop, itemName, cryptArmFor } from '../shared/items.js';
import { PALETTE_CSS } from '../engine/sprites.js';
import { sfx, weaponSfx, playMusic } from '../engine/audio.js';
import { struckMaterial } from '../engine/foley.js';
import { ARRIVAL } from './arrival.js';
import { ultBlow } from './ultimate.js';
import { rand, chance, TAU, clamp, weighted, mulberry32, hexToRgb, fmtTime } from '../engine/util.js';
import { FURY } from './player.js';
import { THIEF_LOOT, HOVER } from './enemies.js';
import { PC, P } from './particles.js';
import { LIGHT_COLORS } from './lighting.js';
import { explode, Ring, BossFall, BOSS_FALL, Beam, Meteor, FRENZY, stunFoe, rootFoe } from './effects.js';
import { REACT, exposed, isHeavy, scalds, combusts, react } from './reactions.js';
import { BOSS_LOOT, BOX_FIND, CHAMP_FALL, DEATH_PUSH, GUARDIAN_GEAR, KNOCKBACK, LORD_LOOT, MOMENT, PROP_DROP, PROP_HOLD, PROP_LOOT, RANKED_LORD_REST, TROPHY_GOLD } from './tuning.js';
import { LORDS_WORD } from './worlds.js';

// Scratch for the grid's queries (SpatialGrid query, foes), read through before the next one.
const tmp = [];
const CONTACT_SOUND_KINDS = new Set(['aura', 'miasma', 'lantern', 'starfall', 'copper_area', 'copper_orbit']);
const NO_BLOW = Object.freeze({}); // a death with no blow's way (deathFx)
// The ways a foe dies (data/enemies.js death), each with its own burst, decal and sound in deathFx;
// any other dies as 'die' does.
export const DEATH_KINDS = Object.freeze(['blood', 'bones', 'goo', 'ecto', 'ash', 'dark', 'sand', 'ice', 'sap', 'gold']);
const BOX_FIND_NAMES = { elixir: 'Elixir', relic: 'Holy Relic', map: 'Treasure Map', skull: 'Cursed Skull' };
// How a fallen boss's or crypt lord's death blast looks (Game.deathBlast), by the colour it burned
// in (Enemy.rimColor) and how it dies: col, the colour it is laid on in (deathTint; null, a fire's
// as it is: Azgaroth's and the Pit Lord's ash); light, its lights' key, the nearest of LIGHT_COLORS;
// splat, what it leaves where a fire leaves its scorch (DEATH_SPLAT; null, the scorch); parts, each
// particle colour (a palette index) to its shade in col.
const DEATH_SPLAT = { blood: 'blood', ecto: 'goo', ice: 'ice', sand: 'sand', sap: 'sap', dark: 'dark' };
const FIRE_LOOK = Object.freeze({ col: null, light: null, splat: null, parts: null });
const deathLooks = new Map();
function deathLook(e) {
  if (e.def.death === 'ash') return FIRE_LOOK;
  const col = e.rimColor(), splat = DEATH_SPLAT[e.def.death] || null, key = `${col}|${splat}`;
  let look = deathLooks.get(key);
  if (!look) deathLooks.set(key, (look = { col, light: nearestLight(col), splat, parts: shadesIn(col) }));
  return look;
}
// The key of LIGHT_COLORS nearest a colour.
function nearestLight(col) {
  const [r, g, b] = hexToRgb(col);
  let best = 'white', d = Infinity;
  for (const k in LIGHT_COLORS) {
    const [R, G, B] = LIGHT_COLORS[k], q = (R - r) ** 2 + (G - g) ** 2 + (B - b) ** 2;
    if (q < d) (d = q), (best = k);
  }
  return best;
}
// Each colour of the palette (a particle's: particles.js) to the palette's nearest to its shade in
// col: col's hue and saturation at its own lightness, as deathTint lays a blast on (the 'color'
// blend of the canvas, W3C compositing: SetLum and ClipColor).
function shadesIn(col) {
  const hue = hexToRgb(col), pal = PALETTE_CSS.map(hexToRgb), out = new Uint8Array(pal.length);
  const lum = (v) => 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2];
  for (let i = 0; i < pal.length; i++) {
    const d = lum(pal[i]) - lum(hue);
    let v = hue.map((x) => x + d);
    const l = lum(v), lo = Math.min(...v);
    if (lo < 0) v = v.map((x) => l + ((x - l) * l) / (l - lo));
    const hi = Math.max(...v);
    if (hi > 255) v = v.map((x) => l + ((x - l) * (255 - l)) / (hi - l));
    let best = i, dist = Infinity;
    for (let j = 0; j < pal.length; j++) {
      const q = (pal[j][0] - v[0]) ** 2 + (pal[j][1] - v[1]) ** 2 + (pal[j][2] - v[2]) ** 2;
      if (q < dist) (dist = q), (best = j);
    }
    out[i] = best;
  }
  return out;
}

export const Combat = {
  // Every frost on a foe, for t s. A boss or a crypt's lord is only ever slowed by it, as roots and
  // a stun only slow them (effects.js rootFoe, stunFoe). A champion is frozen by a blow's own frost
  // (the Frost-Bound Sigil, a fusion's freeze mark, a freezing shard) but only slowed by an area's
  // (area: a Frost Rune, Rimeheart, a Frostfell gust). Anything else freezes. A longer freeze or
  // slow, or a stronger slow, already on the foe holds.
  chill(e, t, area = false) {
    if (e.boss || e.lord || (area && e.elite)) {
      e.slowT = Math.max(e.slowT, t);
      e.slowF = Math.max(e.slowF, 0.6);
    } else e.freezeT = Math.max(e.freezeT, t);
  },

  // A fusion part's mark on a foe it struck (data/fusions.js FUSION): d, the blow as the weapon
  // struck it, before the hero's might: each tick of a burn or a bleed takes that in (hitEnemy), as
  // for Ember Heart, so it is not in the mark twice.
  infuse(e, mark, d, w) {
    const F = FUSION, strong = e.boss || e.lord;
    if (mark === 'freeze') {
      if (!e.boss && Math.random() < F.freeze) this.chill(e, F.freezeT);
    } else if (mark === 'burn') e.addDot('fire', d * F.burn, F.dot, w);
    else if (mark === 'bleed') e.addDot('bleed', d * F.bleed, F.dot, w);
    else if (mark === 'stun') stunFoe(e, F.stun);
    else if (mark === 'root') rootFoe(e, F.root);
    else if (mark === 'slow' && !strong) {
      e.slowT = Math.max(e.slowT, F.slowT);
      e.slowF = Math.max(e.slowF, F.slow);
    } else if (mark === 'fear') e.scare(F.fear);
  },

  hitEnemy(e, dmg, o = {}) {
    if (this.inCrypt && isCopper(o.w) && !this.world.lineOfSight(this.player.x, this.player.y, e.x, e.y)) return 0;
    // Once the hero has fallen nothing he left behind (a pool, a blade, a minion) fells anything more.
    if (e.dead || this.player.dead) return 0;
    // A sealed guardian (dungeon.js) neither wakes to a blow nor loses health to it: what the blow
    // would have dealt, worked out below as for any foe, thaws its seal instead (Dungeon.strikeSeal).
    const sealed = e.sealed;
    if (!sealed) {
      if (e.sleeping) this.bossIntro(e);
      if (e.dormant) this.wakePack(e);
      // Hit, it knows where the hero is, in a crypt too (Enemy.aware).
      e.aware = true;
    }
    const p = this.player;
    let d = dmg, crit = false, shatter = false, scald = false, blocked = false;
    // A blow already reckoned in full (o.raw: a Hex curse's payoff, Enemy.update, a share of blows
    // that each had the hero's strength, his crits and the foe's brand and stone in them) is dealt as
    // it is: put through all that again it would count twice.
    if (!o.raw) {
      d *= p.might;
      if (p.buff('fury')) d *= 1.6;
      if (p.buff('wildcap')) d *= 2;
      // No blow, the ultimate's included, grows with the hero's level: levels give no stats.
      // Smite's brand on the foe; the Witch Hunter's Inquisition on the strong, the Berserker's
      // Bloodrage, the Druid's Grove Warden.
      if (e.brandT > 0) d *= 1 + e.brandK;
      const hs = p.hero.stats;
      if (hs.bane && (e.boss || e.lord || e.elite)) d *= 1 + hs.bane;
      if (p.huntBane && (e.boss || e.lord || e.elite)) d *= 1 + p.huntBane; // Hunter's Mark
      // Berserker's Torc: TORC.full of it at full health, the whole of it at none.
      if (p.torc) d *= 1 + p.torc * (TORC.full + (1 - TORC.full) * (1 - clamp(p.hp / p.maxHp, 0, 1)));
      if (hs.rage) d *= 1 + hs.rage.might * p.rage;
      if (hs.grove && p.inGrove) d *= 1 + hs.grove;
      // A crypt's lord struck by hand with a crowd weapon (CRYPT_LORD.hand): keyed by his
      // signature, as evolving changes the weapon's id. In a crypt only it and the copper discs fight.
      if (this.inCrypt && e.lord && o.w && !o.ult && !isCopper(o.w)) d *= CRYPT_LORD.hand[p.hero.weapon] || 1;
      // A tick of damage over time (Enemy.addDot) never crits.
      if (!o.noCrit) {
        // A held or slowed foe is Exposed (reactions.js): crit the more easily.
        crit = Math.random() < p.crit + (o.crit || 0) + exposed(e);
        if (crit) d *= p.critMult + (o.critDmg || 0);
      }
      d *= rand(0.9, 1.1);
      if (e.mod && e.mod.id === 'stone') {
        d *= 0.65;
        // Blows ring off a Stoneskin champion: a small grey ring at its middle, a few a second at most.
        if (!sealed && e.life - e.tellAt >= 0.3) {
          e.tellAt = e.life;
          this.effects.push(new Ring(this, e.x, e.y - e.h * 0.5, 4, e.hr + 8, 0.18, '#c0cbdc', false, 1));
        }
      }
      // A Shieldbearer's shield (game/pressure.js): a blow from the hero's side of it, the less.
      // Its first block seen is told (hints.js).
      if (e.def.shield) {
        const kept = shieldTakes(e, o, p);
        d *= kept;
        if (kept < 1) {
          blocked = true;
          braceShield(e, p);
          this.hints?.met('shieldbearer', e.x, e.y);
        }
      }
      // Shatter (reactions.js): Frozen Heart's shards and every heavy blow
      // strike a frozen foe half again as hard, and a heavy one marks it to burst if it dies so.
      if (e.freezeT > 0 && (o.shatter || (!o.noReact && isHeavy(o.w)))) {
        d *= REACT.shatter.mul;
        shatter = true;
        if (!o.shatter && !e.boss) e.shatterOnDeath = true;
      }
      // Scald: fire on a frozen foe melts it, twice the blow and a splash (react, below).
      if (scalds(this, e, o)) {
        d *= REACT.scald.mul;
        scald = true;
      }
    }
    if (e.counterReady && e.counterUntil > this.clock && this.inCrypt && p.strikeAt != null &&
        p.strikeAt >= e.counterUntil - LORD_COUNTER.recovery - 1e-6 && o.w && !isCopper(o.w) &&
        o.w === this.mainWeapon() && !o.tick && !o.raw && !o.noReact && !o.ult) {
      e.counterReady = false;
      d += e.maxHp * (openingTomb(this) ? LORD_COUNTER.openingShare : LORD_COUNTER.share);
      this.numbers.text(e.x, e.y - e.h - 18, 'COUNTER', 'holy', true);
      sfx('crit', { pitch: 0.85 });
    }
    d = Math.max(1, Math.round(d));
    if (sealed) {
      this.world.strikeSeal(e, d);
      return 0;
    }
    // A blow on a boss, a lord or a champion charges the orb by the share of its health it takes
    // (FURY.hit); the ultimate's own blows don't (o.ult, or o.noFury for Shadow Dance's blades,
    // which keep their own strength).
    if (!o.ult && !o.noFury && (e.boss || e.lord || e.elite)) p.furyHit(e, Math.min(d, e.hp));
    e.hp -= d;
    if (!e.prop) e.flash = 0.09;
    else e.flash = 0.06;
    const kbRes = e.def.kbRes || 0;
    // Champions don't get pushed around: a blow stops them for a moment instead.
    if (e.elite) {
      if (o.kb) e.stagger();
    } else if (o.kb && kbRes < 1 && !e.prop) {
      const k = (o.kb * KNOCKBACK * (1 - kbRes) * (1 + p.knock)) / Math.sqrt(e.def.mass || 1); // Ram's Horn
      e.kx += (o.kx || 0) * k;
      e.ky += (o.ky || 0) * k;
    }
    if (o.slow) {
      e.slowT = Math.max(e.slowT, o.slowT || 1.5);
      e.slowF = Math.max(e.slowF, o.slow);
    }
    // A fusion's part (data/fusions.js): its blow carries its partner's mark.
    if (o.w?.infuse && !o.tick && !o.raw && !o.noReact && !e.prop && !e.dead) this.infuse(e, o.w.infuse, dmg, o.w);
    // The Frost-Bound Sigil (data/boons.js): any blow (not a burn's tick or a splash) may freeze.
    const frosted = p.frostHit > 0 && !o.tick && !o.raw && !o.noReact && !e.boss && !e.prop && Math.random() < p.frostHit;
    if (frosted && e.freezeT <= 0) this.chill(e, 1.6);
    // A freezing shard (Frost Nova's, Frozen Heart's): its ice bursts as it takes hold. A lord is only
    // slowed (chill), with no ice to burst or shatter.
    if (o.freeze && !e.boss && !e.prop && (o.freeze >= 1 || Math.random() < o.freeze)) {
      if (!e.lord && e.freezeT <= 0) this.particles.burst(e.x, e.y - 6, 4, 6, [PC.w, PC.c], 40, 0.4, 1, P.GLOW | P.FADE, {});
      this.chill(e, 1.6);
      if (!e.lord) e.shatterOnDeath = o.shatter;
    }
    if (this.numbers.enabled && !o.noNum) this.numbers.add(e.x, e.y - e.h * 0.85, d, crit ? 'crit' : o.numType || o.type || 'normal', e);
    // Dealt: the health it took, not the overkill.
    const took = Math.min(d, Math.max(0, e.hp + d));
    if (e.curseT > 0 && !o.hex) e.curseRec += took; // Hex Hourglass's curse (Enemy.curse); never a curse's own burst
    if (o.w) o.w.dmgDealt += took;
    if (o.w?.owner) o.w.owner.dmgDealt += took; // a fusion's part counts for the fusion too
    if (this.ultRun && ultBlow(o)) this.ultRun.dmg += took;
    this.stats.damage += took;
    if (p.fang > 0) p.fangHeal(took); // Vampire Fang
    // Ember Heart: a blow (not a burn's own tick) may set the foe alight for 3 s at a quarter of the blow
    // as the weapon struck it (dmg) a second: each tick puts the hero's strength in (hitEnemy), as for
    // every other burn, so the blow's own is not in it twice.
    const lit = p.ember > 0 && !o.noCrit && !e.prop && Math.random() < p.ember;
    if (lit) e.addDot('fire', dmg * 0.25, 3, o.w);
    const pan = clamp((e.x - p.x) / 200, -1, 1);
    // Keep the pitch draw in its original place for seeded runs. A field
    // voices its attack here. Other weapons have already played a release,
    // so pass the firing form without replaying the player's chosen clip.
    const contactWeapon = CONTACT_SOUND_KINDS.has(o.w?.def?.kind) ? o.w : null;
    const pitch = crit ? rand(0.9, 1.1) : rand(0.8, 1.2);
    if (!o.tick || contactWeapon) weaponSfx(contactWeapon, crit ? 'crit' : 'hit', {
      pitch, pan, formId: o.w?.id, surface: struckMaterial(e, blocked), tick: o.tick,
    });
    // A blow struck by hand in a crypt that lands: its weight (handLanded), once a press. feel first,
    // so the horde's blows elsewhere cost one test.
    const c = this.feel && this.inCrypt;
    if (c && c.strikes > 0 && c.landed !== c.strikes && o.w && !o.tick && !o.raw && !e.prop && !isCopper(o.w)) this.handLanded(crit || e.hp <= 0, pan);
    if (crit) this.particles.burst(e.x, e.y - e.h * 0.5, 4, 5, [PC.Y, PC.w], 90, 0.25, 1, P.GLOW | P.FADE, {});
    if (e.hp <= 0) {
      // The killing blow's share of its health and whether it was a crit, on the body (not on the
      // game or the caller's options): its pieces fly the harder for them (deathFx, DEATH_PUSH).
      e.killOver = d / e.maxHp;
      e.killCrit = crit;
      this.killEnemy(e, o);
    }
    // The reaction the blow set off, once it is dealt (reactions.js): Scald's splash, Combust's.
    if (scald) react(this, e, 'scald', d, o.w);
    else if (combusts(this, e, o, lit)) react(this, e, 'combust', d, o.w);
    else if (shatter) react(this, e, 'shatter', d, o.w);
    return d;
  },

  killEnemy(e, o = {}) {
    if (e.dead || this.player.dead) return; // no kill counts once the hero has fallen
    e.dead = true;
    const sprite = e.drawSprite;
    const fr = sprite.frames[e.frameIndex()];
    if (e.prop) {
      this.breakProp(e);
      return;
    }
    const p = this.player;
    this.kills++;
    this.killEffort += killCredit(this.phase, this.diffId, this.nightmare, this.mode, this.time);
    if (this.ultRun && ultBlow(o)) this.ultRun.kills++;
    p.furyKill(e);
    // Kills that heal: the Paladin's Devotion (a little, KILL_HEAL), Red Frenzy's (FRENZY.heal each).
    if (p.hero.stats.killHeal) p.leech(p.hero.stats.killHeal);
    if (p.boonLeech) p.leech(p.maxHp * p.boonLeech); // the Blood Pact (data/boons.js): a share of health a kill
    if (p.ult && p.ult.type === 'frenzy') p.heal(p.maxHp * FRENZY.heal, true);
    if (o.w) {
      o.w.kills++;
      if (o.w.owner) o.w.owner.kills++;
      if (o.w.onKill) o.w.onKill(e);
    }
    // Weapons that watch every foe fall, whoever struck it (Weapon.onFoeDeath): his own, then gear's,
    // as Player.combatWeapons lists them, walked in place so a kill makes no list.
    for (const w of p.weapons) w.onFoeDeath(e);
    for (const w of p.gearWeapons) w.onFoeDeath(e);
    this.deathFx(e, fr, sprite, o);
    // Loot.
    if (e.xp > 0) {
      let xp = e.xp;
      if (this.inCrypt && e.lord && e.type !== 'eanasir') {
        // Keep the stairs decision on screen after one upgrade. Price this
        // lord's gem when it dies; growth and shrines still apply at pickup.
        xp = Math.min(xp, Math.ceil(p.xpNext / p.gemXp(1)));
        if (openingTomb(this)) xp = Math.min(xp, 60);
      }
      this.dropGem(e.x, e.y, xp);
    }
    const luck = p.luck;
    if (e.type === 'thief') {
      // Its gold, and the chest it was given as it came (Enemy.init) if it carries one.
      const L = THIEF_LOOT;
      for (let i = 0; i < L.coins; i++) this.addPickup('coin', e.x, e.y, L.coin);
      this.addPickup('goldpile', e.x, e.y, L.pile);
      if (e.chest) this.addPickup('chest', e.x, e.y, 0, { kind: 'elite' });
      this.banner('Thief slain!', 'Its stolen gold is yours', '#feae34', 1.8);
    } else if (e.boss) {
      this.bossDefeated(e);
    } else if (e.lord) {
      this.lordDefeated(e);
    } else if (e.elite) {
      // A champion leaves its chest and gold. Potions, scrolls, relics and runes come only
      // from what the hero breaks (PROP_LOOT). A crypt's hoard keeper's (dungeon.js KEEPER) is a
      // lord's chest: in a crypt luck plays no part (rollChest).
      this.addPickup('chest', e.x, e.y, 0, { kind: this.inCrypt ? 'lord' : 'elite' });
      this.addPickup('goldpile', e.x + rand(-8, 8), e.y, Math.round(rand(10, 20)));
      this.effects.push(new Ring(this, e.x, e.y, 4, 34, 0.45, '#fee761', false, 2)); // a gold ring where it fell, its chest on the way
      // Its fall's own beat (CHAMP_FALL): a gold beam, a jolt, a bell, the world held a blink. No dice.
      this.effects.push(new Beam(this, e.x, e.y, '#fee761', CHAMP_FALL.beam, CHAMP_FALL.h, 'gold'));
      this.shake(CHAMP_FALL.shake);
      sfx('champslain', { pan: clamp((e.x - p.x) / 200, -1, 1) });
      this.impact(CHAMP_FALL.stop);
    } else {
      // The horde leaves its soul gems and, now and then, a coin or a fury orb: nothing else.
      const r = Math.random();
      if (r < 0.007 * luck) this.addPickup('coin', e.x, e.y, 1);
      else if (!p.ultLocked && r < (0.007 + 0.5 * FURY.hordeOrb * Math.max(p.killShare, FURY.orbFloor)) * luck) this.addPickup('fury', e.x, e.y);
      // The Oath of the Restless: what rose from the ground rises once more where it fell, and
      // pays nothing the second time (no soul gem: xpMul 0).
      if (this.oath.restless && e.def.rise && !e.risen) this.spawnEnemy(e.type, e.x, e.y, { hpMul: monsterHp(this.phase, this.mode) * this.diff.hp * foeAt(this, 'hp'), aware: true, xpMul: 0, risen: true });
    }
    if (e.def.split && !o.noSplit) {
      for (let i = 0; i < e.def.splitN; i++) {
        // Each slimelet pays at its parent's rate (Enemy xpMul): a horde slime's, its map's
        // (data/maps.js foe.xp); a champion's or a crypt's, theirs.
        const c = this.spawnEnemy(e.def.split, e.x + rand(-5, 5), e.y + rand(-5, 5), { hpMul: monsterHp(this.phase, this.mode) * this.diff.hp * foeAt(this, 'hp'), instant: true, aware: true, xpMul: e.xpMul });
        if (c) {
          c.kx = rand(-60, 60);
          c.ky = rand(-60, 60);
        }
      }
    }
    if (e.shatterOnDeath && e.freezeT > 0) {
      explode(this, e.x, e.y, 22, 16 * (1 + this.phase * 0.05), null, 'frost', { kb: 1 });
    }
    // The pressure kinds (game/pressure.js): a Bloater's gas where it burst; what a Gem Eater ate.
    if (e.def.burst) {
      this.effects.push(new Gas(this, e.x, e.y));
      if (this.hints) this.hints.met('bloater', e.x, e.y); // its first gas seen is told
    }
    if (e.ate > 0) this.dropGem(e.x, e.y, e.ate);
  },

  // A foe's death: its sprite shattered into its own pixels, its kind's burst and decal and sound.
  // The pieces and the burst fly along the killing blow (o.kx, o.ky), the harder the more it overkilled
  // and harder again for a crit (DEATH_PUSH; Enemy.killOver, killCrit), the decal thrown a little that
  // way; a death with no blow's way (a burn, a curse) crumbles where it stands. Not a roll more or
  // less either way. Its kinds are DEATH_KINDS.
  deathFx(e, fr, sprite = e.spr, o = NO_BLOW) {
    const ps = this.particles;
    const pix = fr.pixels;
    const S = e.scale / (sprite.hires || 1);
    const ox = e.x - (fr.w * S) / 2, oy = e.y - (fr.h - sprite.below) * S;
    const DP = DEATH_PUSH, kl = Math.hypot(o.kx || 0, o.ky || 0), way = kl > 0.001;
    const ux = way ? o.kx / kl : 0, uy = way ? o.ky / kl : 0;
    const push = way ? DP.base * clamp(DP.min + DP.over * (e.killOver || 0), DP.min, DP.max) * (e.killCrit ? DP.crit : 1) : 0;
    const pvx = ux * push, pvy = uy * push * DP.flat, ang = way ? Math.atan2(uy, ux) : undefined;
    const dx0 = e.x + ux * DP.decal, dy0 = e.y + uy * DP.decal * DP.flat;
    // The sprite shatters into its own pixels.
    const step = pix.length > 300 ? 3 : 1;
    const flip = e.face < 0;
    for (let i = 0, n = ps.off ? 0 : pix.length; i < n; i += 3 * step) {
      if (Math.random() > 0.45 * ps.budget) continue;
      const px = flip ? fr.w - 1 - pix[i] : pix[i];
      const x = ox + px * S, y = oy + pix[i + 1] * S;
      const dx = x - e.x, dy = y - (e.y - fr.h * S * 0.5);
      ps.emit(e.x + dx * 0.2, e.y, (e.y - y) + 1, dx * rand(3, 7) + rand(-20, 20) + pvx, dy * rand(1, 3) + rand(-10, 10) + pvy, rand(40, 110), rand(0.6, 1.3), S > 1.2 ? 2 : 1, pix[i + 2], P.GROUND | P.FADE, 1.5, 300);
    }
    const D = e.def.death;
    const pan = clamp((e.x - this.player.x) / 200, -1, 1);
    switch (D) {
      case 'blood':
        ps.burst(e.x, e.y, 6, 8, [PC.r, PC.R, PC.x], 70, 0.7, 1, P.GROUND | P.FADE, { vz: 70, grav: 280, angle: ang, spread: DP.spread });
        if (chance(0.6)) this.addDecal('blood', dx0, dy0, 3 + e.r * 0.6);
        sfx('die', { kind: D, pitch: rand(0.8, 1.1), pan });
        break;
      case 'bones':
        ps.burst(e.x, e.y, 8, 6, [PC.z, PC.Z, PC.T], 80, 1, 1, P.GROUND | P.FADE, { vz: 100, grav: 300, angle: ang, spread: DP.spread });
        if (chance(0.5)) this.addDecal('bones', dx0, dy0, 4);
        sfx('bones', { pitch: rand(0.9, 1.2), pan });
        break;
      case 'goo':
        ps.burst(e.x, e.y, 4, 10, [PC.L, PC.l, PC.e], 70, 0.7, 1, P.GROUND | P.FADE, { vz: 60, grav: 250, angle: ang, spread: DP.spread });
        this.addDecal('goo', dx0, dy0, 3 + e.r * 0.6);
        sfx('goo', { kind: D, pitch: rand(0.9, 1.3), pan });
        break;
      case 'ecto':
        ps.burst(e.x, e.y - 6, 4, 14, [PC.c, PC.G, PC.w], 40, 1, 2, P.GLOW | P.FADE | P.SHRINK, { vz: 40, drag: 2 });
        sfx('die', { kind: D, pitch: 1.5, pan });
        break;
      case 'ash':
        ps.burst(e.x, e.y - 4, 4, 12, [PC.o, PC.y, PC.O], 80, 0.8, 1, P.GLOW | P.FADE, { vz: 60 });
        ps.burst(e.x, e.y, 4, 6, [PC.a, PC.A], 40, 1.2, 2, P.FADE, { vz: 30 });
        this.addDecal('ash', e.x, e.y, 4);
        sfx('die', { kind: D, pitch: 0.7, pan });
        break;
      case 'dark':
        ps.burst(e.x, e.y - 4, 4, 10, [PC.P, PC.p, PC.q], 70, 0.7, 1, P.GLOW | P.FADE, { vz: 50 });
        if (chance(0.5)) this.addDecal('dark', e.x, e.y, 3 + e.r * 0.5);
        sfx('die', { kind: D, pitch: rand(1, 1.3), pan });
        break;
      // The Survival maps' (data/enemies.js): the desert's dead crumble to sand and dust, the
      // Frostfell's shatter in shards of ice, the Bloomvale's burst in sap and petals. Each with the
      // death's own sound, pitched: low and dry, high and glassy, the goo's lower and wetter.
      case 'sand':
        ps.burst(e.x, e.y, 6, 10, [PC.T, PC.C, PC.D], 60, 0.8, 1, P.GROUND | P.FADE, { vz: 60, grav: 260, angle: ang, spread: DP.spread });
        ps.burst(e.x, e.y - 4, 4, 6, [PC.t, PC.D, PC.H], 25, 1.2, 2, P.FADE, { vz: 20, drag: 1.5 });
        if (chance(0.5)) this.addDecal('sand', dx0, dy0, 3 + e.r * 0.6);
        sfx('die', { kind: D, pitch: rand(0.6, 0.75), pan });
        break;
      case 'ice':
        ps.burst(e.x, e.y - 4, 6, 12, [PC.w, PC.X, PC.c, PC.G], 80, 0.7, 1, P.GLOW | P.GROUND | P.FADE, { vz: 90, grav: 300, angle: ang, spread: DP.spread });
        if (chance(0.5)) this.addDecal('ice', dx0, dy0, 3 + e.r * 0.5);
        sfx('die', { kind: D, pitch: rand(1.4, 1.7), pan });
        break;
      case 'sap':
        ps.burst(e.x, e.y, 6, 8, [PC.L, PC.e, PC.y], 70, 0.7, 1, P.GROUND | P.FADE, { vz: 70, grav: 280, angle: ang, spread: DP.spread });
        ps.burst(e.x, e.y - 6, 6, 6, [PC.i, PC.P, PC.Y, PC.l], 30, 1.3, 1, P.FADE, { vz: 25, drag: 2.5 });
        if (chance(0.6)) this.addDecal('sap', dx0, dy0, 3 + e.r * 0.6);
        sfx('goo', { kind: D, pitch: rand(0.7, 0.9), pan });
        break;
      case 'gold':
        ps.burst(e.x, e.y - 4, 6, 24, [PC.Y, PC.y, PC.w], 120, 1, 1, P.GLOW | P.FADE, { vz: 90 });
        sfx('chest');
        break;
      default:
        sfx('die', { kind: D, pan });
    }
    if (e.elite || e.boss || e.def.mass >= 3) {
      sfx('bigdie', { pan });
      if (e.boss) this.shake(0.8);
    }
  },

  breakProp(e) {
    const ps = this.particles;
    const cols = e.type === 'urn' ? [PC.d, PC.O, PC.B] : e.type === 'lantern' ? [PC.b, PC.y, PC.N] : [PC.b, PC.B, PC.t, PC.m];
    ps.burst(e.x, e.y - 5, 6, 16, cols, 90, 1.1, 1, P.GROUND | P.FADE, { vz: 110, grav: 300 });
    sfx('wood', { pan: clamp((e.x - this.player.x) / 200, -1, 1), weaponSound: false });
    this.addDecal('wood', e.x, e.y, 3);
    if (chance(PROP_DROP.empty)) return;
    const p = this.player, luck = p.luck;
    const { kind, find } = weighted(PROP_LOOT, (d) => (d.lucky ? d.w * luck : d.w));
    // A locked ultimate cannot consume fury. Leave its roll empty instead of
    // replacing it with extra potions and undoing the lower drop rate.
    if (kind === 'fury' && p.ultLocked) return;
    // Nor is there a potion or an elixir under the Oath of Famine: its roll empty likewise.
    if ((kind === 'potion' || kind === 'elixir') && this.oath.famine) return;
    // What a box held pops out a moment after it breaks (PROP_HOLD),
    // not under the hero's feet the instant he walks into it, and to one side (PROP_DROP).
    const [tx, ty] = this.propToss(e);
    // A rare find tells itself as it pops out (find, boxFind); no more dice for it.
    const drop = (k, value, spread = 0) => this.addPickup(k, e.x, e.y, value, { hold: PROP_HOLD, box: true, find, toss: [tx + rand(-spread, spread), ty + rand(-spread, spread)] });
    if (kind === 'coins') {
      const n = Math.floor(rand(1, 4));
      for (let i = 0; i < n; i++) drop('coin', 1, 5);
    } else if (kind === 'goldpile') drop('goldpile', Math.round(rand(5, 12)));
    else if (kind) drop(kind, 1);
  },

  // A rare find out of a box, just popped out (Pickup.update, PROP_HOLD after the break): a beam of
  // its own light where the box stood and its sound; the rarest also its name over where it lands,
  // the Cursed Skull's in red and its sting lower. The odds are PROP_LOOT's alone.
  boxFind(pk) {
    const F = BOX_FIND[pk.opts.find];
    if (!F) return;
    this.effects.push(new Beam(this, pk.x, pk.y, pk.glowColor, F.beam, F.h, pk.lightKey || 'holy'));
    const skull = pk.kind === 'skull';
    sfx(F.sound, { pan: clamp((pk.x - this.player.x) / 200, -1, 1), pitch: skull ? 0.75 : 1 });
    const name = BOX_FIND_NAMES[pk.kind];
    if (F.tag && name) {
      const [dx, dy] = pk.opts.toss || [0, 0];
      this.numbers.text(pk.x + dx, pk.y + dy - 14, name, skull ? 'bleed' : 'holy');
    }
  },

  // Coin i of n in a boss's or a lord's fountain (BOSS_LOOT, LORD_LOOT): when it leaves and where it
  // is thrown. No dice.
  lootRing(L, i, n) {
    const a = (i / n) * TAU, r = L.r + (i % 3) * L.step;
    return { hold: L.first + i * L.gap, toss: [Math.cos(a) * r, Math.sin(a) * r * L.flat] };
  },

  // A boss's chest or trophy out of its hold (Pickup.update): a beam of its light where it comes out.
  lootOut(pk) {
    const [dur, h] = pk.opts.beam;
    this.effects.push(new Beam(this, pk.x, pk.y, pk.glowColor, dur, h, pk.lightKey || 'gold'));
  },

  // Where a broken box's loot lands, from the box: PROP_DROP.toss px across the way the hero walks,
  // to either side; standing, across the way from him to the box.
  propToss(e) {
    const p = this.player;
    let ax = p.vx, ay = p.vy;
    if (Math.hypot(ax, ay) < 5) {
      ax = e.x - p.x;
      ay = e.y - p.y;
    }
    let m = Math.hypot(ax, ay);
    if (m < 1e-3) {
      const a = rand(TAU);
      ax = Math.cos(a);
      ay = Math.sin(a);
      m = 1;
    }
    const side = chance(0.5) ? 1 : -1, d = (PROP_DROP.toss * side) / m;
    return [-ay * d, ax * d];
  },

  bossDefeated(e) {
    if (this.mode === 's15' && e.type === this.map.bosses.at(-1)?.id) this.finalBossDefeated = true;
    this.stats.bosses++;
    const log = this.stats.bossLog.find((b) => b.id === e.type && b.kill === undefined);
    if (log) log.kill = Math.round(this.time - log.t);
    // A boss whose time came before the last one fell is still fighting: the bar and music go to it.
    const next = this.enemies.find((o) => o !== e && o.boss && !o.dead && !o.sleeping);
    if (this.boss === e) this.boss = next || null;
    this.moment('boss', MOMENT.boss);
    // Ranked's next lord comes no sooner than RANKED_LORD_REST s after this one's fall (Spawner
    // lordRest): one overdue while this one stood gives the fall its beat and the field a breather;
    // one slain well inside its turn delays nothing.
    if (this.mode === 'ranked') this.spawner.lordRest = this.time + RANKED_LORD_REST;
    // His name card, if it is still up, goes first (CARD_END); his banner waits for it.
    if (this.card && this.card.end == null) this.card.end = this.card.t;
    this.timeScale = 0.35;
    this.slowT = 1.1;
    this.whiteFlash = 0.6;
    sfx('bossslain');
    // His body stands a moment in his blast and sinks into the ground (BossFall), before the blast,
    // so it is never dressed as the blast's.
    this.effects.push(new BossFall(this, this.fallOf(e), BOSS_FALL.boss));
    const fx = this.deathBlast(deathLook(e));
    explode(this, e.x, e.y - 8, 60, 0, null, 'fire');
    for (let i = 0; i < 6; i++) {
      this.effects.push(new Meteor(this, null, e.x + rand(-30, 30), e.y + rand(-24, 24), 20, 0, 0.1 + i * 0.12, { fall: 0.01 }));
    }
    this.dressDeath(fx);
    // A Dungeon Run floor's guardian is gone for good: its body goes back to the pool and walks
    // again as another foe, which its minimap dot and marker would follow (Dungeon.drawMap, marker).
    if (this.world.guardian === e) this.world.guardian = null;
    // Its loot and its stairs together on the open floor nearest where it fell: a Dungeon Run
    // floor's guardian comes through the walls (Dungeon.throughWalls) and may fall deep in one.
    const at = this.world.floorNear(e.x, e.y);
    // As a fountain (BOSS_LOOT): the coins ringing out one by one, then the pile, then the chest and
    // the trophy out of their beams. The elixir, a heal, at once.
    this.addPickup('chest', at.x, at.y, 0, { kind: 'boss', hold: BOSS_LOOT.chest, beam: BOSS_LOOT.beam, thud: true });
    for (let i = 0; i < 18; i++) this.addPickup('coin', at.x, at.y, 2, this.lootRing(BOSS_LOOT, i, 18));
    this.addPickup('goldpile', at.x, at.y, 60, { hold: BOSS_LOOT.pile });
    this.addPickup('elixir', at.x + rand(-10, 10), at.y + rand(-10, 10));
    // Its trophy beside its chest: walked over, a choice of boons the hero
    // hasn't (data/boons.js trophyChoices), while any is left.
    // On open floor, never in a wall (a Dungeon Run floor's, the Sunscorch's cliffs). The last boss of
    // a night already won (Survival's final boss in its overtime, the Dungeon Run's last guardian)
    // leaves no boon for a night that is over: its worth lies there as gold instead, a second pile
    // where the trophy would stand (TROPHY_GOLD; the same dice as the trophy's).
    if (this.boonChoices().length) {
      const tp = this.world.floorNear(at.x + 16, at.y + 4);
      const over = (this.mode === 's15' && this.finalBossDefeated && this.time >= this.duration) || (this.mode === 'dungeon' && this.floor === 3);
      if (over) this.addPickup('goldpile', tp.x, tp.y, TROPHY_GOLD, { hold: BOSS_LOOT.trophy });
      else this.addPickup('trophy', tp.x, tp.y, 0, { hold: BOSS_LOOT.trophy, beam: BOSS_LOOT.trophyBeam, from: e.def.name, color: e.def.color });
    }
    // A Dungeon Run guardian's gear is secured directly, without a pickup on the ground.
    let gear = null;
    if (this.mode === 'dungeon') {
      gear = rollItem(mulberry32((Math.random() * 2 ** 32) >>> 0), { ...GUARDIAN_GEAR[this.floor - 1], hero: this.player.id });
      this.itemsFound++;
      this.queueItem(gear);
    }
    const R = gear && RARITIES[gear.rarity];
    let sub = gear ? `${R.name} ${SLOT_NAMES[gear.slot].toLowerCase()} secured` : '';
    if (this.mode === 's15') {
      // What is left of the night: the final boss down, the time still to hold (none once it
      // is up: the dawn's own banner follows this frame); another, how many of the night's are down,
      // counted by their falls (bossLog: lords log as 'lord …', so they are not among them).
      const bosses = this.map.bosses;
      if (e.type === bosses.at(-1)?.id) {
        const left = this.duration - this.time;
        // Rounded up, as the clock above it reads (hud.js clockShown).
        if (left > 0) sub = `The final boss is down. ${this.look.sun ? 'Hold out' : 'Dawn in'} ${fmtTime(Math.ceil(left))}`;
      } else if (bosses.some((b) => b.id === e.type)) {
        const n = this.stats.bossLog.filter((b) => b.kill !== undefined && bosses.some((m) => m.id === b.id)).length;
        sub = `${n} of ${bosses.length} bosses slain`;
      }
    }
    this.banner(`${e.def.name} is slain!`, sub, gear ? R.color : '#fee761', 3.2);
    if (this.mode === 'dungeon') {
      if (this.floor < 3) {
        this.world.openStairs(at.x, at.y);
      } else {
        // Give the guardian's reward beat room, with grace from its remaining shots and touches.
        this.gearThenWin = true;
        this.player.invuln = Math.max(this.player.invuln, 0.2);
      }
    }
    if (next) return;
    if (this.mode !== 'dungeon' || this.floor < 3) {
      const cue = this.mode === 'dungeon' ? 'dungeon-' + FLOORS[this.floor - 1].theme : this.map.music;
      playMusic(cue, { fade: ARRIVAL.easeBack, resume: true });
    }
  },

  // A crypt's lord has fallen, and leaves its coins, its gold and, rolled lord by lord (LORD_DROPS
  // in shared/items.js), a piece of gear, a champion's chest or both. The last one's fall breaks
  // the wall open on a way out (Dungeon.lightWayOut). Luck plays no part in any of it: the drop,
  // the gear's rarity (the night's minute and the crypt's depth only) and the chest ('lord',
  // Game.rollChest) are plain chance.
  lordDefeated(e) {
    const c = this.inCrypt;
    const arm = c && !c.keeperFell && !this.world.eanasir && e === this.world.guardian ? cryptArmFor(this.map.id) : null;
    if (arm) c.keeperFell = true;
    const left = this.world.lordsStanding ? this.world.lordsStanding() : 0;
    // The last one down: cleared now, however the hero leaves, so no more lords (and no more gear)
    // from going back in.
    if (c && !left) this.cleared.add(c.key);
    this.stats.bosses++;
    const log = this.stats.bossLog.find((b) => b.id === 'lord ' + e.type && b.kill === undefined);
    if (log) log.kill = Math.round(this.clock - log.rt);
    // Another lord still fighting: the bar and the music go to it.
    const next = this.enemies.find((o) => o !== e && o.lord && !o.dead && !o.sleeping);
    if (this.boss === e) this.boss = next || null;
    this.moment('lord', MOMENT.lord);
    this.timeScale = 0.4;
    this.slowT = 0.8;
    this.whiteFlash = 0.4;
    sfx('lordslain');
    this.effects.push(new BossFall(this, this.fallOf(e), BOSS_FALL.lord)); // its body's fall, as a boss's
    const fx = this.deathBlast(deathLook(e));
    explode(this, e.x, e.y - 8, 40, 0, null, 'fire');
    this.dressDeath(fx);
    for (let i = 0; i < 10; i++) this.addPickup('coin', e.x, e.y, 2, this.lootRing(LORD_LOOT, i, 10));
    this.addPickup('goldpile', e.x, e.y, left ? 20 : 30, { hold: LORD_LOOT.pile });
    const drop = lordDrop(Math.random());
    // Counted for the visit, for the tally on the way out (leaveCrypt).
    if (c) {
      c.lords = (c.lords || 0) + 1;
      if (drop.item) c.gear = (c.gear || 0) + 1;
      if (drop.chest) c.chests = (c.chests || 0) + 1;
    }
    // Gear and a chest lie side by side, so neither hides the other, and neither in a wall.
    const [gearAt, chestAt] = drop.item && drop.chest ? this.dropSpots(e.x, e.y) : [e, e];
    let it = null;
    if (drop.item) {
      it = rollItem(mulberry32((Math.random() * 2 ** 32) >>> 0), {
        minute: c ? c.minute : minuteOf(this.phase), depth: c ? c.depth : 1, hero: this.player.id, arm: arm?.id,
      });
      this.itemsFound++;
      this.addPickup('item', gearAt.x, gearAt.y, 0, { item: it });
    }
    if (drop.chest) this.addPickup('chest', chestAt.x, chestAt.y, 0, { kind: 'lord' });
    const R = it && RARITIES[it.rarity];
    const gearName = it?.arm ? itemName(it) : it && `${R.name} ${SLOT_NAMES[it.slot].toLowerCase()}`;
    const what = it ? gearName + (drop.chest ? ' and a chest' : '') : 'A chest';
    const rest = left ? `. ${LORDS_WORD[left] || left} ${left === 1 ? 'lord remains' : 'lords remain'}` : '';
    this.banner(`${e.name} is slain!`, `${what} dropped${rest}`, it ? R.color : '#feae34', 3.2);
    if (left) this.world.revealRefuge?.(e.x, e.y);
    else if (this.world.lightWayOut) this.world.lightWayOut();
    // The last lord of a crypt leaves its altar: walked up to, a boon, a
    // weapon's rank or a bargain for this night (altarCards).
    if (c && !left) {
      const at = this.world.floorNear(e.x, e.y - 22);
      this.addPickup('altar', at.x, at.y, 0);
    }
    if (!next) playMusic('crypt', { resume: true });
  },

  // A boss's or a crypt lord's death blast (bossDefeated, lordDefeated) is the same blast and shower
  // with the same dice whoever falls; only its look is the fallen one's, and it is drawn over the
  // horde. deathBlast notes where what it throws begins (in the effects and the particles) and puts
  // its look on while it is thrown (fxLook: addDecal's splat); dressDeath dresses what was thrown:
  // its effects drawn over the horde in its colour (drawDeathFx), its sparks and smoke in that
  // colour's shades.
  deathBlast(look) {
    this.fxLook = look;
    return { look, n: this.effects.length, k: this.particles.n };
  },

  // What a slain boss's or lord's fall (effects.js BossFall) needs of its body, as it was drawn when
  // it fell: never the Enemy itself, which goes back to the pool. No dice.
  fallOf(e) {
    const spr = e.drawSprite;
    return { fr: spr.frames[e.frameIndex()], flip: e.face < 0, x: e.x, y: e.y, s: e.drawScale, below: spr.below, lift: e.def.fly ? HOVER.up : 0, h: e.h, col: e.rimColor(), seed: e.id | 0 };
  },

  dressDeath({ look, n, k }) {
    for (let i = n; i < this.effects.length; i++) this.effects[i].deathLook = look;
    const ps = this.particles;
    if (look.parts) for (let i = k; i < ps.n; i++) ps.col[i] = look.parts[ps.col[i]];
    this.fxLook = null;
  },

  // A Vampiric champion feeding on a blow it dealt (Player.hurt): a ring closing in on it in its
  // colour, and its bar flashes as it fills (Hud.drawNames, its tellAt).
  feed(e) {
    e.tellAt = e.life;
    this.effects.push(new Ring(this, e.x, e.y - e.h * 0.45, 26, 4, 0.35, '#b55088', false, 2));
  },

  // A Hex curse's payoff bursting on the foes about its foe, as the curse ends (Enemy.update) or the
  // foe falls (weapons.js hex.death): `pay` (its share of all it suffered) times the weapon's spill,
  // on up to HEX_BURST.most within HEX_BURST.R, dealt as it is (o.raw: no crit, no reaction) and never
  // recorded by another curse (o.hex), so bursts never feed bursts; at most HEX_BURST.cap a second,
  // the damage too, whatever Doom's spreading curses bring. No dice of its own.
  hexBurst(e, pay, w) {
    if (!w || !(w.s.spill > 0)) return;
    const dmg = pay * w.s.spill;
    if (dmg < 1) return;
    const b = this.hexBursts;
    if (this.clock - b.t > HEX_BURST.per) {
      b.t = this.clock;
      b.n = 0;
    }
    if (b.n >= HEX_BURST.cap) return;
    b.n++;
    // A fresh list: a burst may fell a cursed foe whose own burst runs inside this loop.
    const cands = this.grid.foes(e.x, e.y, HEX_BURST.R);
    for (let i = 0, n = 0; i < cands.length && n < HEX_BURST.most; i++) {
      const f = cands[i];
      if (f === e || f.dead || f.prop || f.sealed) continue;
      if (Math.hypot(f.x - e.x, f.y - e.y) > HEX_BURST.R + f.hr) continue;
      this.hitEnemy(f, dmg, { w, type: 'dark', kb: 0, noCrit: true, raw: true, noReact: true, hex: true });
      n++;
    }
    this.effects.push(new Ring(this, e.x, e.y, 6, HEX_BURST.R, 0.3, '#68386c', false, 3));
  },

  pushback(x, y, R, force) {
    const cands = this.grid.query(x, y, R + 10, tmp);
    for (const e of cands) {
      // Nor the Gilded Thief (its kbRes 1): no shove carries it out of the hero's reach.
      if (e.dead || e.prop || e.boss || e.elite || e.def.ai === 'flee') continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > R) continue;
      const k = (force * (1 - d / R)) / Math.sqrt(e.def.mass || 1);
      e.kx += (dx / d) * k;
      e.ky += (dy / d) * k;
    }
  },

  // Rimeheart: the foes within R of (x, y) freeze for t s; a boss, a lord or a champion is only
  // slowed (chill). A frozen foe stands, so it is those chasing him that are held. A Frostfell
  // gust's (hazards/gusts.js) takes the ring its tell drew on the snow, R out to the sides and ry up
  // and down (Rimeheart's: ry = R, the circle), and is heard only where it is seen (heard).
  rimeFreeze(x, y, R, t, ry = R, heard = true) {
    if (heard) sfx('freeze');
    this.particles.burst(x, y - 6, 10, 10, [PC.w, PC.c, PC.U], 70, 0.5, 1, P.GLOW | P.FADE, {});
    for (const e of this.grid.foes(x, y, R, tmp)) {
      if (e.dead || e.prop || e.sealed || e.sleeping || e.dormant) continue;
      if (ry === R ? Math.hypot(e.x - x, e.y - y) > R + e.hr : ((e.x - x) / (R + e.hr)) ** 2 + ((e.y - y) / (ry + e.hr)) ** 2 > 1) continue;
      this.chill(e, t, true);
    }
  },

  // Thornmail (data/passives.js THORNMAIL): struck, its spikes hit every foe within R of him
  // for dmg, as its one foe's blow back was (his might and the rest apply), a small grey ring round
  // him. Its own list of foes (as explode's): one felled here may split and ask the grid again.
  // Not through a crypt's walls.
  thornBurst(x, y, R, dmg) {
    this.effects.push(new Ring(this, x, y, 4, R, 0.25, '#c0cbdc', true, 2));
    for (const e of this.grid.foes(x, y, R)) {
      if (e.dead || e.prop || e.sleeping || e.dormant) continue;
      if (Math.hypot(e.x - x, e.y - y) > R + e.hr) continue;
      if (this.inCrypt && !this.world.lineOfSight(x, y, e.x, e.y)) continue;
      this.hitEnemy(e, dmg, { type: 'normal', kb: 0, noCrit: true });
    }
  },

  holyNova() {
    this.whiteFlash = 0.8;
    sfx('relic');
    this.shake(0.6);
    this.banner('Holy Relic', 'The wicked are purged', '#fee761', 2);
    const p = this.player;
    this.effects.push(new Ring(this, p.x, p.y, 6, 260, 0.8, '#fee761', false, 3));
    // Bosses, crypt lords and champions only take a heavy blow: a relic is no way past them. The
    // blow grows and shrinks with their health (data/difficulty.js health, and the map's:
    // data/maps.js foe hp), so it takes the same share of them on Normal as on Veteran, in the
    // Sunscorch as in the Abyss: a flat 200 would take too large a share of a weakened Normal
    // crypt lord.
    for (const e of this.enemiesOnScreen()) {
      if (e.boss || e.elite) this.hitEnemy(e, 200 * this.diff.health * (e.lord ? this.map.foe.hp : foeAt(this, 'hp')), { type: 'holy' });
      else this.killEnemy(e, { noSplit: true });
    }
  },
};
