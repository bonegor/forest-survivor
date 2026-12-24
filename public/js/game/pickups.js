// Things to pick up: soul gems (XP), gold, potions, scrolls, relics, chests, gear.

import { SPR } from '../engine/sprites.js';
import { defaultGem, gemRank } from '../art/soul-gems.js';
import { RARITIES, itemIcon } from '../shared/items.js';
import { sfx } from '../engine/audio.js';
import { rand } from '../engine/util.js';
import { shadowSprite, glow, glint, beamSprite } from './fxsprites.js';
import { tierOf, worldChest } from './chests.js';
import { PC, P } from './particles.js';
import { MISER_FURY } from '../data/boons.js';

// A soul gem's colours by its rank (art/soul-gems.js gemRank), blue to gold: [glow, light, palette
// key of its twinkles].
const GEM_TIERS = [
  ['#2ce8f5', 'cyan', 'c'],
  ['#9ee562', 'green', 'l'],
  ['#e43b44', 'red', 'r'],
  ['#feae34', 'gold', 'Y'],
];
// Soul gems are drawn half again their sprites' size; their shadow, glow and twinkles grow with them.
const GEM_SIZE = 1.5;
// Past this many soul gems on screen the blue and green ones share this many gems' worth of halo and
// light (drawBling): stacked, they would bloom to white over the monsters among them. Red and gold
// keep theirs, and every gem its beat and its glints. Infinity: every gem its own halo and light.
export const GEM_GLOW_BUDGET = 48;

const LOOK = {
  coin: { sprite: 'coin', glow: '#feae34', anim: 10 },
  goldpile: { sprite: 'goldpile', glow: '#feae34', anim: 3 },
  potion: { sprite: 'potion', glow: '#e43b44' },
  elixir: { sprite: 'elixir', glow: '#feae34', light: 'gold' },
  magnet: { sprite: 'magnet', glow: '#e43b44' },
  relic: { sprite: 'relic', glow: '#fee761', light: 'holy', anim: 2 },
  frostrune: { sprite: 'frostrune', glow: '#2ce8f5', light: 'cyan', anim: 2 },
  fury: { sprite: 'fury', glow: '#b55088', light: 'purple', anim: 3 },
  wildcap: { sprite: 'wildcap', glow: '#e43b44', light: 'red', anim: 2 },
  ward: { sprite: 'ward', glow: '#2ce8f5', light: 'cyan', anim: 2 },
  mirror: { sprite: 'mirror', glow: '#2ce8f5', light: 'cyan', anim: 3 },
  map: { sprite: 'map', glow: '#feae34', light: 'gold' },
  skull: { sprite: 'skull', glow: '#e43b44', light: 'red', anim: 2 },
  chest: { sprite: 'chest', glow: '#feae34', light: 'gold' },
  trophy: { sprite: 'i_trophy', glow: '#f6757a', light: 'red' }, // a boss's (Game.takeTrophy)
  altar: { sprite: 'i_altar', glow: '#b55088', light: 'purple' }, // a crypt's, its last lord's (Game.takeAltar)
  stall: { sprite: 'road_stall', glow: '#feae34', light: 'gold' }, // the night's merchant (Game.stallTick)
};

// The light a piece of gear casts, by rarity.
const GEAR_LIGHT = [null, null, 'cyan', 'purple', 'gold'];
// A Rare, an Epic or a Legendary piece stands in a pillar of its colour, this tall (world px; a
// Legendary's to the top of the screen, a glint running up it).
export const GEAR_PILLAR = [0, 0, 70, 120, Infinity];

// Items that fly to you inside the magnet radius.
export const MAGNETIC = new Set(['gem', 'coin', 'goldpile', 'potion', 'fury']);

// Whether a potion or an elixir stays where it lies, for the hero to come back for: under the Blood
// Pact (potionMul 0) it would do nothing, and at full health an elixir would be wasted, as would a
// potion the belt cannot take (loot: Game.loot, where a potion at full health goes, Loot.canTuck;
// without one, a potion at full health stays too).
export const leaveMedicine = (kind, player, loot) => (kind === 'potion' || kind === 'elixir') &&
  (player.potionMul <= 0 || (player.hp >= player.maxHp && !(kind === 'potion' && loot?.canTuck())));
// A toss (opts.toss): thrown up at vz, it flies 2·vz/320 s, bounces once at 0.35 of that with 0.4 of
// its speed and stops; carry is how far that takes it per px/s of its speed.
const TOSS = { vz: 80, carry: (2 * 80) / 320 + 0.4 * ((2 * 80 * 0.35) / 320) };
// A dropped chest lies on the ground this long (game seconds) before it can be opened, even under
// the hero, so it is seen before its screen comes up.
export const CHEST_SETTLE = 0.82;
// A run of coins picked up climbs in pitch as soul gems do (Game.coinCombo): each within `window`
// s of the last a `step` up, at most `cap` steps, so a boss's fountain rings up the scale. Sound
// only.
export const COIN_COMBO = { window: 0.35, cap: 16, step: 0.04 };
// The soul gems' chime (Pickup.collect): each gem within `window` s of the last a `step` up, `cap`
// steps at most. Past that climb it never sits on its top note for the rest of the night: every
// `thin`-th gem sounds, a rung at a time up an octave of five-note scale (`roll`: semitones under
// the top) and round again. Sound only: gemCombo, which the twinkles count by, stays capped
// (Game.gemRoll counts past it). A red or gold gem rings one bell of its own over it (audio.js
// gemrich, by its rank), at a fixed pitch.
export const GEM_CHIME = { window: 0.35, cap: 24, step: 0.035, thin: 2, roll: [-12, -9, -7, -5, -2, 0] };
const GEM_ROLL = GEM_CHIME.roll.map((s) => (1 + GEM_CHIME.cap * GEM_CHIME.step) * 2 ** (s / 12)); // 0.92 ... 1.84
const GEM_BELL = [null, null, { size: 2 }, { size: 3 }]; // by rank; made once, so no gem makes one
// The chime's pitch for a gem `combo` steps up its climb and `roll` gems past it; 0: this one is silent.
export function gemPitch(combo, roll) {
  return !roll ? 1 + combo * GEM_CHIME.step : roll % GEM_CHIME.thin ? 0 : GEM_ROLL[(roll / GEM_CHIME.thin - 1) % GEM_ROLL.length];
}
// A walk-up offer dropped from the queue before the shop opened can be retried after this distance.
export const STALL_AWAY = 24;
// A champion's chest landing (the thief's too): a thud and a glint off its lid for `glint` seconds
// (drawGlow), as its only other cue is the fall all big monsters share.
export const CHEST_LAND = { glint: 0.45 };

// The shadows pickups cast: a chest's, a soul gem's and the rest's, made on first use.
let shadows = null;

export class Pickup {
  constructor(g, kind, x, y, value = 1, opts = {}) {
    this.g = g;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.value = value;
    this.z = opts.pop === false ? 0 : 1;
    this.vz = opts.pop === false ? 0 : rand(55, 95);
    this.vx = opts.pop === false ? 0 : rand(-30, 30);
    this.vy = opts.pop === false ? 0 : rand(-20, 20);
    // Tossed to land about (dx, dy) away (a broken box's: Game.propToss): one arc of TOSS.air s and
    // a small bounce carry it TOSS.carry times its speed.
    if (opts.toss) {
      this.vz = TOSS.vz;
      this.vx = opts.toss[0] / TOSS.carry;
      this.vy = opts.toss[1] / TOSS.carry;
    }
    this.t = opts.t ?? rand(3); // a stall stands without a roll (Game.stallTick: no dice on its clock)
    this.age = 0; // seconds since it dropped (CHEST_SETTLE)
    // Seconds it waits, unseen and untouched, before it pops out (a broken box's: Game.breakProp).
    this.hold = opts.hold || 0;
    this.pulled = false;
    this.speed = 0;
    this.dead = false;
    this.opts = opts;
    // Where it was last drawn, [X, Y, w, h, frame]: one array for its whole life, which _rect
    // points at while it is on screen (draw).
    this._r = [0, 0, 0, 0, 0];
    this._rect = null;
    // Its glow sprite and the colour it was made for (drawGlow, drawBling).
    this._glow = null;
    this._glowFor = null;
    this.setLook();
  }

  setLook() {
    if (this.kind === 'gem') {
      this.rank = gemRank(this.value); // 0 for the smallest gem, 3 for the gold one
      const tier = GEM_TIERS[this.rank];
      this.glowColor = tier[0];
      this.lightKey = tier[1];
      this.art = (this.g.gemArt || defaultGem)(this.rank);
      this.twinkle = PC[tier[2]];
    } else if (this.kind === 'item') {
      const it = this.opts.item;
      // A ranged hero's weapon lies as a bow, as its reward reels show it (itemIcon).
      this.sprite = this.art = SPR[itemIcon(it)] ?? SPR['g_' + it.slot];
      this.glowColor = RARITIES[it.rarity].color;
      this.lightKey = GEAR_LIGHT[it.rarity];
    } else if (this.kind === 'chest') {
      // Its tier's colours (chests.js): a champion's bronze, a lord's silver, a boss's gold.
      const T = tierOf(this.opts.kind);
      this.sprite = this.art = SPR.chest;
      this.glowColor = T.glow;
      this.lightKey = T.light;
      this.scale = T.scale;
    } else {
      const L = LOOK[this.kind];
      this.sprite = this.art = SPR[L.sprite];
      this.glowColor = L.glow;
      this.lightKey = L.light;
    }
  }

  update(dt) {
    if (this.dead) return false; // swept up already, e.g. on the way out of a crypt
    if (this.hold > 0) {
      this.hold -= dt;
      if (this.hold <= 0 && this.opts.find) this.g.boxFind(this); // a rare find rings out as it pops (Game.boxFind)
      if (this.hold <= 0 && this.opts.beam) this.g.lootOut(this); // a boss's chest or trophy, out of its beam
      return true;
    }
    const g = this.g, p = g.player;
    this.t += dt;
    this.age += dt;
    if (this.z > 0 || this.vz > 0) {
      this.vz -= 320 * dt;
      this.z += this.vz * dt;
      // It pops out over open floor only: a wall turns it back (a lord can fall right by one).
      const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
      if (g.world.free(nx, ny)) {
        this.x = nx;
        this.y = ny;
      } else {
        this.vx *= -0.4;
        this.vy *= -0.4;
      }
      if (this.z <= 0) {
        this.z = 0;
        // A piece of gear landing rings out by its rarity (sfx 'gear').
        if (this.kind === 'item' && !this.landed) {
          this.landed = true;
          sfx('gear', { size: this.opts.item.rarity, pan: Math.max(-1, Math.min(1, (this.x - p.x) / 200)) });
        }
        // A champion's chest landing, or the thief's: a thud and a glint off its lid (CHEST_LAND).
        // A boss's, held to come out of its beam after the fall's sting (Game BOSS_LOOT, opts.thud),
        // lands with them too. A crypt lord's lands inside its own beat, beside its gear, whose
        // landing rings out its rarity, and a boss's dropped without `thud` lands quiet: no thud
        // over those. A Treasure Map's, or a Dungeon Run floor's side-room chest, lies waiting (pop:
        // false) and never lands.
        if (this.kind === 'chest' && (this.opts.kind === 'elite' || this.opts.thud) && !this.landed) {
          this.landed = true;
          this.landedAt = this.age;
          sfx('chestland', { pan: Math.max(-1, Math.min(1, (this.x - p.x) / 200)) });
        }
        if (this.vz < -40) this.vz = -this.vz * 0.35;
        else this.vz = 0;
        this.vx *= 0.4;
        this.vy *= 0.4;
      }
    }
    // Revisit a shop with Trade. Running past it to dodge is safe.
    if (this.kind === 'stall' && this.tradeAt != null) return true;
    if (p.dead) return true; // the fallen pick nothing up (no XP or gold after the fall)
    // Medicine of no use now stays where it lies, checked every frame: if regeneration fills the
    // last heart during a pull, or the belt fills, the bottle settles where it is.
    if (leaveMedicine(this.kind, p, g.loot)) {
      this.pulled = false;
      return true;
    }
    const dx = p.x - this.x, dy = p.y - 3 - this.y;
    const d = Math.hypot(dx, dy);
    // A box's loot isn't pulled: it waits where it fell to be walked over (Game PROP_DROP).
    if (!this.pulled && !this.opts.box && MAGNETIC.has(this.kind)) {
      const range = this.kind === 'gem' ? p.magnet : p.magnet * 0.7;
      if (d < range || (this.kind === 'gem' && g.magnetAll > 0)) {
        this.pulled = true;
        // A little hop away first makes the pull feel springy.
        this.speed = -60;
      }
    }
    if (this.pulled) {
      this.speed = Math.min(480, this.speed + 900 * dt);
      if (d > 0) {
        // Negative speed (the initial hop) moves it away from the player.
        const k = Math.min(this.speed * dt, d) / d;
        this.x += dx * k;
        this.y += dy * k;
      }
      if (d < 7) this.collect();
    } else if (this.kind === 'stall' && this.away === false) {
      // Still waiting for the first visit. Once the shop closes,
      // tradeAt above takes over for the rest of this stall's stay.
      if (d > STALL_AWAY) this.away = true;
    } else if (d < 9 + p.r && (this.kind !== 'chest' || this.age >= CHEST_SETTLE)) {
      this.collect();
    }
    return !this.dead;
  }

  collect() {
    const g = this.g, p = g.player;
    this.dead = true;
    switch (this.kind) {
      case 'gem': {
        p.addXp(this.value);
        if (g.hints) g.hints.gemTaken = true; // the first gem's hint (hints.js)
        const C = GEM_CHIME;
        if (g.gemComboT <= 0) g.gemCombo = g.gemRoll = 0;
        else if (g.gemCombo < C.cap) g.gemCombo++;
        else g.gemRoll++;
        g.gemComboT = C.window;
        const pitch = gemPitch(g.gemCombo, g.gemRoll);
        if (pitch) sfx('gem', { pitch });
        if (GEM_BELL[this.rank]) sfx('gemrich', GEM_BELL[this.rank]); // a red or gold gem's bell
        // A little jackpot of twinkles: more for a richer gem, and more on a streak.
        g.particles.burst(p.x, p.y - 8, 2, 1 + this.rank + Math.floor(g.gemCombo / 8), [this.twinkle, PC.w, PC.Y], 55, 0.45, 1.5, P.GLOW | P.FADE | P.STAR, { vz: 45 });
        break;
      }
      case 'coin':
      case 'goldpile': {
        const v = p.coinGold(this.value);
        g.findGold(v);
        g.coinCombo = g.coinComboT > 0 ? Math.min(g.coinCombo + 1, COIN_COMBO.cap) : 0;
        g.coinComboT = COIN_COMBO.window;
        // A gold pile rings as a purse, a long one for a pile of 25 or more (a boss's, the thief's, a
        // lord's, the map's purse); a coin with its own clink.
        sfx(this.kind === 'goldpile' ? 'purse' : 'coin', { pitch: 1 + g.coinCombo * COIN_COMBO.step, size: this.kind === 'goldpile' && this.value >= 25 ? 2 : 1 });
        if (p.goldFury) p.addFury(this.kind === 'goldpile' ? MISER_FURY.pile : MISER_FURY.coin); // Miser's Ring
        if (this.kind === 'goldpile') g.numbers.add(p.x, p.y - 20, v, 'gold');
        g.particles.burst(p.x, p.y - 8, 2, 5, [PC.Y, PC.y], 40, 0.35, 1, P.GLOW | P.FADE, { vz: 40 });
        break;
      }
      case 'potion':
        if (g.loot && p.hp >= p.maxHp) g.loot.tuck(); // at full health it goes onto the belt (Loot.tuck); the heal below then does nothing
        // Halved by the Lantern of Truth, nothing under the Blood Pact (data/boons.js).
        if (p.potionMul > 0) p.heal(Math.round(p.maxHp * 0.3 * p.potionMul));
        g.particles.burst(p.x, p.y - 8, 2, 14, [PC.L, PC.l, PC.w], 50, 0.6, 1, P.GLOW | P.FADE, { vz: 60 });
        break;
      case 'elixir':
        if (p.potionMul > 0) p.heal(p.maxHp * p.potionMul);
        g.particles.burst(p.x, p.y - 8, 2, 24, [PC.Y, PC.l, PC.w], 70, 0.8, 1, P.GLOW | P.FADE, { vz: 70 });
        break;
      case 'magnet':
        g.magnetAll = 2.5;
        sfx('pick');
        g.banner('Scroll of Gathering', 'All soul gems fly to you', '#2ce8f5', 1.6);
        break;
      case 'relic':
        g.holyNova();
        break;
      case 'frostrune':
        g.freezeAll(6);
        break;
      case 'wildcap':
      case 'ward':
      case 'mirror':
        g.takePowerUp(this.kind);
        break;
      case 'map':
        g.treasureMap();
        break;
      case 'skull':
        g.cursedSkull();
        break;
      case 'fury': {
        // The fury is his at once; the look follows: a comet to the HUD orb (Hud.comet), only when
        // the orb gained something (none from a full orb, nor under Miser's Ring).
        const was = p.fury;
        if (!p.goldFury) p.addFury(40); // nothing under Miser's Ring (data/boons.js)
        if (p.fury > was) g.hud.comet(this.x, this.y, p.fury - was);
        sfx('pick');
        g.particles.burst(p.x, p.y - 8, 2, 16, [PC.P, PC.i, PC.w], 70, 0.6, 1, P.GLOW | P.FADE, { vz: 60 });
        break;
      }
      case 'chest':
        g.openChest(this.opts);
        break;
      case 'trophy':
        g.takeTrophy(this.opts);
        // Its screen rings as it opens (ui/trophy.js); touched while other screens wait their turn
        // before it, the touch rings now. Never both at once.
        if (g.momentRunning || g.pendingLevels > 0 || g.chestQueue.length || g.trophyQueue.length > 1) sfx('chestopen');
        break;
      case 'altar':
        g.takeAltar();
        sfx('shrine');
        break;
      case 'stall':
        // The first walk-up offers the shop. The same stock stays
        // available on request until the merchant packs up.
        this.dead = false;
        this.away = false;
        g.takeStall();
        break;
      case 'item':
        g.queueItem(this.opts.item);
        g.gearTaken(this); // rung in by its rarity
        break;
      default:
        break;
    }
  }

  draw(ctx, cam) {
    const S = cam.S;
    const sx = (this.x - cam.x) * S, sy = (this.y - cam.y) * S;
    this._rect = null;
    if (this.hold > 0) return;
    const pad = this.kind === 'stall' ? Math.max(40, (this.art.h + this.z + 1) * S) : 40;
    if (sx < -pad || sy < -pad || sx > cam.pxW + pad || sy > cam.pxH + pad) return;
    const big = this.kind === 'chest';
    shadows ||= [shadowSprite(14), shadowSprite(5 * GEM_SIZE), shadowSprite(6)];
    const sh = shadows[big || this.kind === 'stall' ? 0 : this.kind === 'gem' ? 1 : 2];
    ctx.globalAlpha = 0.45;
    ctx.drawImage(sh, Math.round(sx - (sh.width * S) / 2), Math.round(sy - (sh.height * S) / 2), sh.width * S, sh.height * S);
    ctx.globalAlpha = 1;
    const look = LOOK[this.kind];
    const frames = this.art.frames;
    let fi = 0;
    if (this.kind === 'gem') fi = Math.floor(this.t * 2.5) % 5 === 0 ? 1 : 0;
    else if (look && look.anim) fi = Math.floor(this.t * look.anim) % frames.length;
    fi = Math.min(fi, frames.length - 1);
    // A px to an art px, a boss's big chest and the gems too (worldChest, defaultGem).
    const img = big ? worldChest(this.opts.kind) : frames[fi].c;
    const bob = big || this.pulled || this.kind === 'stall' ? 0 : Math.sin(this.t * 4) * 1.2;
    const w = img.width * S, h = img.height * S;
    const X = Math.round(sx - w / 2), Y = Math.round(sy - h - (this.z + bob + 1) * S);
    ctx.drawImage(img, X, Y, w, h);
    if (this.kind === 'skull') {
      // A warning over it: a red "!" that beats, for a pick-up that makes the night harder.
      const k = Math.max(1, Math.round(S)), a = 0.6 + 0.4 * Math.sin(this.t * 8), bx = Math.round(sx - k), by = Y - 7 * k;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#181425';
      ctx.fillRect(bx - k, by - k, 3 * k, 6 * k);
      ctx.fillStyle = '#e43b44';
      ctx.fillRect(bx, by, k, 3 * k);
      ctx.fillRect(bx, by + 4 * k, k, k);
      ctx.globalAlpha = 1;
    }
    const r = this._r;
    r[0] = X;
    r[1] = Y;
    r[2] = w;
    r[3] = h;
    r[4] = fi;
    this._rect = r;
  }

  // Unlit, over the night's darkness: what glows in a pickup (a gem's facets, a coin's shine)
  // stays as bright as neon.
  drawEmissive(ctx) {
    const r = this._rect;
    if (!r) return;
    const X = r[0], Y = r[1], w = r[2], h = r[3];
    const em = this.art.frames[r[4]].em;
    if (em) ctx.drawImage(em, X, Y, w, h);
  }

  drawGlow(ctx, cam) {
    if (this.hold > 0) return;
    const S = cam.S;
    const sx = (this.x - cam.x) * S, sy = (this.y - this.z - 3 - cam.y) * S;
    const pad = this.kind === 'stall' ? Math.max(60, 22 * S) : 60;
    if (sx < -pad || sy < -pad || sx > cam.pxW + pad || sy > cam.pxH + pad) return;
    if (this.kind === 'gem') return this.drawBling(ctx, S, sx, sy);
    if (this.kind === 'stall') {
      // The lantern throws the light. Leave his face and wares legible.
      ctx.globalAlpha = 0.41 + 0.07 * Math.sin(this.t * 4);
      ctx.drawImage(this.glowSprite(), sx + 2 * S, sy - 18 * S, 18 * S, 18 * S);
      ctx.globalAlpha = 1;
      this.g.light(this.x, this.y - 11, 64, 'gold', 0.8);
      return;
    }
    const big = this.kind === 'chest' || this.kind === 'relic' || this.kind === 'elixir' || this.kind === 'item' || this.kind === 'trophy' || this.kind === 'altar';
    const s = (big ? 40 * (this.scale || 1) : this.kind === 'gem' ? 12 : 14) * S;
    if (this.kind === 'item') this.drawPillar(ctx, cam, sx, sy);
    // EVOLVE READY: while a weapon waits on a chest to evolve, or two to fuse, every chest lying
    // about glows orange.
    const ready = this.kind === 'chest' && (this.g.evoReady.length > 0 || !!this.g.fuseReady);
    ctx.globalAlpha = big ? (ready ? 0.7 + 0.3 * Math.sin(this.t * 8) : 0.55 + 0.15 * Math.sin(this.t * 5)) : 0.45;
    ctx.drawImage(ready ? glow('#f77622') : this.glowSprite(), sx - s / 2, sy - s / 2, s, s);
    ctx.globalAlpha = 1;
    if (this.lightKey) this.g.light(this.x, this.y, big ? 70 : 26, ready ? 'fire' : this.lightKey, 0.8);
    // A chest just landed: a glint off its lid (as drawn this frame: draw runs first).
    if (this.kind === 'chest' && this.landed && this._rect) {
      const u = (this.age - this.landedAt) / CHEST_LAND.glint;
      if (u < 1) {
        const r = this._rect, a = Math.sin(u * Math.PI);
        ctx.globalAlpha = a;
        glint(ctx, r[0] + r[2] * 0.75, r[1] + r[3] * 0.25, S * (1 + 3 * a), Math.max(1, Math.round(S)), '#fff3a8');
        ctx.globalAlpha = 1;
      }
    }
  }

  // A Rare, Epic or Legendary piece's pillar of light, in its colour (GEAR_PILLAR), breathing; a
  // Legendary's reaches the top of the screen with a glint running up it.
  drawPillar(ctx, cam, sx, sy) {
    const it = this.opts.item, tall = GEAR_PILLAR[it.rarity];
    if (!tall) return;
    const S = cam.S, top = tall === Infinity ? 0 : sy - tall * S, h = Math.max(1, sy - top);
    const w = (it.rarity === 4 ? 14 : it.rarity === 3 ? 11 : 9) * S;
    const color = RARITIES[it.rarity].color;
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(this.t * 4);
    ctx.drawImage(beamSprite(color), Math.round(sx - w / 2), Math.round(top), Math.round(w), Math.round(h));
    if (it.rarity === 4) {
      const gy = sy - ((this.t * 0.6) % 1) * h;
      ctx.globalAlpha = 0.9;
      glint(ctx, sx, gy, 3 * S, Math.max(1, Math.round(S)), '#fff3a8');
    }
    ctx.globalAlpha = 1;
  }

  // Soul gems, casino style: a glow that beats like marquee lights, a glint that twinkles across
  // the facets (the richer the gem, the more often), and twinkles circling the richer gems.
  drawBling(ctx, S, sx, sy) {
    const r = this.rank, t = this.t, G = S * GEM_SIZE, rect = this._rect;
    // Around the gem as drawn, bob and all.
    if (rect) sy = rect[1] + rect[3] / 2;
    const beat = Math.sin(t * 7), green = r === 1;
    // The glow budget (GEM_GLOW_BUDGET), by the gems drawn last frame (Game.draw).
    const g = this.g;
    g.gemGlowN++;
    const dim = r < 2 && g.gemGlowLast > GEM_GLOW_BUDGET ? GEM_GLOW_BUDGET / g.gemGlowLast : 1;
    // Green needs a brighter, wider halo and a pale sparkle to stand apart from grass.
    const s = (12 + r * 3 + (green ? 3 : 0)) * G * (1 + 0.12 * beat);
    ctx.globalAlpha = (green ? 0.68 + 0.16 * beat : 0.42 + 0.2 * beat) * dim;
    ctx.drawImage(this.glowSprite(), sx - s / 2, sy - s / 2, s, s);
    const k = Math.max(1, Math.round(S));
    if (rect) {
      const X = rect[0], Y = rect[1], w = rect[2], h = rect[3];
      const ph = (t % (1.8 - r * 0.3)) / 0.32;
      if (ph < 1) {
        const a = Math.sin(ph * Math.PI);
        ctx.globalAlpha = a;
        glint(ctx, X + w * 0.38, Y + h * 0.3, G * (1 + 2.5 * a), k);
      }
    }
    for (let i = 0; i < (green ? 1 : r - 1); i++) {
      const ang = t * 2.4 + i * Math.PI, tw = Math.abs(Math.sin(t * 9 + i * 1.7));
      ctx.globalAlpha = 0.45 + 0.55 * tw;
      glint(ctx, sx + Math.cos(ang) * 6 * G, sy + Math.sin(ang) * 3.5 * G, G * (0.5 + tw), k, green ? '#e4ffbf' : i ? '#ffffff' : '#fee761');
    }
    ctx.globalAlpha = 1;
    if (this.value >= 5) g.light(this.x, this.y, green ? 34 : 26, this.lightKey, (green ? 1 : 0.8) * dim);
  }

  // Its glow (fxsprites.js glow), looked up again only when its colour changes (setLook).
  glowSprite() {
    if (!this._glow || this._glowFor !== this.glowColor) {
      this._glowFor = this.glowColor;
      this._glow = glow(this.glowColor);
    }
    return this._glow;
  }
}
