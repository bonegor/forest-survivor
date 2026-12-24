// The hero's powers, as Game methods (installed on its prototype by game.js): the timed finds, the
// shrines, a revive, and the ultimate, from a full fury bar to its end.

import { PASSIVES } from '../data/passives.js';
import { sfx } from '../engine/audio.js';
import { ULT_LAUNCH, RECEIPT, compact } from './ultimate.js';
import { rand, pick, TAU } from '../engine/util.js';
import { ULT_DURATION } from './player.js';
import { CopperRecall } from './weapons-copper.js';
import { PC, P } from './particles.js';
import { SHRINE_COLORS, SHRINE_INFO } from './hud.js';
import { explode, Ring, Beam, Whirl, ArrowRain, ShadowDance, Meteor, Sanctum, Overgrowth, Frenzy, Purge, ultFlash, prewarmUlt } from './effects.js';
import { Minion } from './minions.js';
import { MAX_SKULLS, MOMENT, POWER_UPS } from './tuning.js';

export const Powers = {
  // The Wild Mushroom’s speed and damage use the same
  // refreshable gameplay clock. Menus and pauses stop it together.
  takePowerUp(kind) {
    const p = this.player;
    const [title, sub, col, t] = POWER_UPS[kind];
    p.addBuff(kind, t);
    if (kind === 'mirror') p.recompute();
    sfx(kind === 'ward' ? 'shrine' : 'pick');
    this.banner(title, sub, col, 1.8);
    this.effects.push(new Ring(this, p.x, p.y, 4, 50, 0.5, col, true));
    this.particles.burst(p.x, p.y - 8, 2, 16, [PC.w, PC.c, PC.Y], 70, 0.6, 1, P.GLOW | P.FADE, { vz: 60 });
  },

  // A Treasure Map: a champion's chest lies a screen or so away in the forest, and the edge
  // arrow (Hud.drawIndicators) leads to it. Underground there is no such place: gold instead.
  treasureMap() {
    const p = this.player;
    sfx('pick');
    if (this.mode === 'dungeon' || this.inCrypt) {
      this.banner('Treasure Map', 'A purse of gold', '#feae34', 1.8);
      this.addPickup('goldpile', p.x, p.y, Math.round(rand(25, 45)));
      return;
    }
    let x = p.x, y = p.y + 330;
    for (let i = 0; i < 24; i++) {
      const a = rand(0, TAU), r = rand(330, 480);
      x = p.x + Math.cos(a) * r;
      y = p.y + Math.sin(a) * r;
      if (this.world.free(x, y)) break;
    }
    this.addPickup('chest', x, y, 0, { kind: 'elite', pop: false });
    this.banner('Treasure Map', 'Find the chest it marks', '#feae34', 2);
  },

  // A Cursed Skull: from now on a quarter more monsters (spawner.js hordeMore) and half as much
  // gold again (Player.recompute), up to three skulls.
  cursedSkull() {
    const p = this.player;
    sfx('boss');
    this.shake(0.3);
    if (this.skulls >= MAX_SKULLS) {
      this.banner('Cursed Skull', 'The curse can grow no deeper', '#e43b44', 2);
      return;
    }
    this.skulls++;
    p.recompute();
    this.banner('Cursed Skull', `Monsters +${25 * this.skulls}%, gold +${50 * this.skulls}%`, '#e43b44', 2.4);
    this.effects.push(new Ring(this, p.x, p.y, 4, 80, 0.7, '#e43b44', true));
  },

  freezeAll(t) {
    sfx('freeze');
    this.banner('Frost Rune', 'Time itself freezes', '#2ce8f5', 2);
    this.whiteFlash = 0.3;
    // The strong (bosses, crypt lords, champions) are slowed rather than frozen (chill).
    for (const e of this.enemies) if (!e.prop && !e.dead) this.chill(e, t, true);
  },

  // The hero rises (Player.hurt): by a relic spent for it (the Phoenix Heart), or a Second Wind.
  revive(relic = null) {
    const p = this.player;
    this.moment('revive', MOMENT.revive);
    this.whiteFlash = 1;
    sfx('revive');
    if (relic) {
      this.banner(`${PASSIVES[relic].name}!`, 'You rise from the ashes', '#f77622', 2.5);
      this.numbers.text(p.x, p.y - 22, `${PASSIVES[relic].name} spent`, 'fire');
    } else this.banner('Second Wind!', 'You rise again', '#feae34', 2.5);
    this.effects.push(new Beam(this, p.x, p.y, '#feae34', 1.5, 160));
    explode(this, p.x, p.y, 90, 120, null, 'holy', { kb: 3 });
  },

  addShrine(x, y, type) {
    const spot = this.world.freeSpot(x, y);
    if (!spot) return;
    this.shrines.push({ x: spot.x, y: spot.y, type, used: false, t: rand(6), shrine: true });
  },

  useShrine(s) {
    s.used = true;
    const p = this.player, secs = 30 * p.shrineMul; // twice as long under the Lantern of Truth (data/boons.js)
    p.addBuff(s.type, secs);
    if (s.type === 'protection') p.heal(p.maxHp * 0.25);
    const [title, sub] = SHRINE_INFO[s.type];
    this.banner(title, sub.replace('30s', `${secs}s`), SHRINE_COLORS[s.type], 2.6); // the banner tells the time it really gave
    sfx('shrine');
    this.effects.push(new Beam(this, s.x, s.y, SHRINE_COLORS[s.type], 1.2, 140));
    this.effects.push(new Ring(this, p.x, p.y, 4, 50, 0.5, SHRINE_COLORS[s.type], true));
  },

  // The fury orb just filled (Player.addFury): its burst at the hero too, where the player is
  // looking, half the size of the release's (startUlt), so ready reads as launch's smaller sibling.
  furyFilled() {
    const p = this.player;
    this.effects.push(new Ring(this, p.x, p.y, 4, 46, 0.5, '#f6757a', true, 2), new Ring(this, p.x, p.y, 3, 30, 0.35, '#ffffff', true));
  },

  // The press: the world stops for ULT_LAUNCH.stop (the hero and the HUD go on) under the cut-in,
  // with the sound and a low hit; then the ultimate itself (startUlt, from update once the stop ends).
  launchUlt(type) {
    const p = this.player;
    this.ultLaunch = { type, t: 0, started: false };
    this.ultStop = ULT_LAUNCH.stop;
    // Through the whole cut-in, whose band hides his legs and the ground about them.
    p.invuln = Math.max(p.invuln, ULT_LAUNCH.dur);
    sfx('ult', { kind: type });
    prewarmUlt(this, type); // its baked art made ready under the stop (effects.js)
  },

  startUlt(type) {
    const p = this.player;
    const dur = ULT_DURATION[type];
    p.ult = { type, t: dur, max: dur, k: 0 };
    // Its own kills and damage, for the live count and the receipt; a shake, no white flash.
    this.ultRun = { type, name: p.hero.ultName, kills: 0, dmg: 0 };
    this.shake(0.4);
    this.effects.push(new Ring(this, p.x, p.y, 4, 90, 0.5, '#f6757a', true, 2));
    // And over it, the release of a charge (effects.js ultFlash).
    ultFlash(this, p);
    if (type === 'whirlwind') this.effects.push(new Whirl(this, dur));
    else if (type === 'arrowstorm') this.effects.push(new ArrowRain(this, dur));
    else if (type === 'liquidation') {
      for (let i = 0; i < 3; i++) this.effects.push(new CopperRecall(this, i * .75, 100 + i * 18));
    } else if (type === 'shadowdance') {
      this.effects.push(new ShadowDance(this, dur));
      p.invuln = dur;
    } else if (type === 'deadrise') {
      // Army of the Dead: a ring of empowered death knights.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const spot = this.world.freeSpot(p.x + Math.cos(a) * 34, p.y + Math.sin(a) * 26);
        if (spot) this.minions.push(new Minion(this, spot.x, spot.y, { dmg: 24, dur: 11 * p.duration * p.summonDur, speed: 1.3, knight: true, burst: true, ult: true }));
      }
      this.effects.push(new Ring(this, p.x, p.y, 6, 110, 0.7, '#9ee562', false, 3));
      this.pushback(p.x, p.y, 70, 260);
    } else if (type === 'sanctum') this.effects.push(new Sanctum(this, dur));
    else if (type === 'overgrowth') this.effects.push(new Overgrowth(this, dur));
    else if (type === 'frenzy') this.effects.push(new Frenzy(this, dur));
    else if (type === 'purge') {
      this.effects.push(new Purge(this, dur));
      // A volley at once: her crossbow is ready as the purge begins.
      const w = this.mainWeapon();
      if (w && w.def.kind === 'crossbow') w.cd = Math.min(w.cd, 0);
    }
  },

  // The ultimate over (and, for the Army of the Dead, its last knight gone; for Arrow Storm and
  // Cataclysm, their last arrow or meteor down): its receipt, once.
  ultReceipt() {
    const r = this.ultRun;
    if (!r || this.player.ult || this.minions.some((m) => m.ult) || this.effects.some((f) => f.ult)) return;
    this.ultRun = null;
    const best = this.stats.bestUlt, beats = !best || r.kills > best.kills || (r.kills === best.kills && r.dmg > best.dmg);
    if (beats) this.stats.bestUlt = { kills: r.kills, dmg: Math.round(r.dmg) };
    this.banner(`${r.name.toUpperCase()} · ${r.kills} slain · ${compact(r.dmg)} damage`, beats && best ? 'BEST' : '', '#f6757a', RECEIPT);
    sfx('tally', { pitch: 1.5 });
  },

  updateUlt(u, dt) {
    if (u.type !== 'cataclysm') return;
    u.k -= dt;
    while (u.k <= 0 && u.t > 0.3) {
      u.k += 0.12;
      const list = this.enemiesOnScreen();
      const e = list.length ? pick(list) : null;
      const p = this.player;
      const x = e ? e.x : p.x + rand(-150, 150), y = e ? e.y : p.y + rand(-90, 90);
      this.effects.push(new Meteor(this, null, x, y, 34, 55, 0, { fall: 0.45, ult: true }));
    }
  },
};
