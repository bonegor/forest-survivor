// How a run ends, as Game methods (installed on its prototype by game.js): the hero's fall, the
// records and milestones on the way, the dawn that wins the night, and the report the results show.

import { lastMoments } from '../shared/history.js';
import { HEROES } from '../data/heroes.js';
import { isCursedCopper } from '../data/copper.js';
import { RANKS, heroUnlockTime, countedKills } from '../shared/profile.js';
import { heroSprite } from '../engine/sprites.js';
import { sfx, playMusic, stopMusic } from '../engine/audio.js';
import { DAWN_BURN, dawnFront } from './dawn-fx.js';
import { RECORDS, RECORD_GRACE, LOCK_KIND, LOCK_GAP } from './events.js';
import { rand } from '../engine/util.js';
import { runSpoils } from '../shared/spoils.js';
import { PC, P } from './particles.js';
import { Ring, Beam } from './effects.js';
import { DEATH, ORIGINAL_DEATH } from './tuning.js';
import { onScreen } from './scene-draw.js';

export const RunEnd = {
  // The save and HUD count whole seconds. A tie is still a tie for the
  // fraction of a second before the next tick, even on a personal best.
  get recordTime() {
    return Math.floor(this.mode === 's15' ? Math.min(this.time, this.duration) : this.time);
  },

  // Ranked: announce each new rank, and the moment the personal best falls. A lock reached waits
  // LOCK_GAP after either (checkLocks).
  rankedMilestones() {
    const next = RANKS[this.rankIdx + 1];
    if (next && this.time >= next[0] * 60) {
      this.rankIdx++;
      this.banner(`Rank: ${next[1]}`, `${next[0]} minutes survived`, '#fee761', 2.6);
      sfx('levelup');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
    }
    if (!this.bestBeaten && this.rankedBest > 0 && this.recordTime > this.rankedBest) {
      this.bestBeaten = true;
      this.banner('New personal best!', 'Every second now is a record', '#63c74d', 3);
      sfx('record');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
    }
  },

  // The next hero comes in once the clock passes his unlock time (heroUnlockTime: five minutes, or a
  // recruit's own); the profile takes him in when the run ends.
  // A lock reached with him (Ram's Horn, also at 5:00) comes LOCK_GAP after, with its own sting
  // (checkLocks): in the same frame the unlock's limit would drop his.
  heroMilestone() {
    if (!this.unlocks || this.time < heroUnlockTime(this.unlocks)) return;
    const h = HEROES[this.unlocks];
    this.unlocks = null;
    this.banner(`${h.title} unlocked!`, `${h.name} can join your next run`, h.color, 3.5);
    sfx('unlock');
    this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
  },

  get deathTiming() {
    const fall = heroSprite(this.player)?.fall, soul = fall?.wisp;
    if (soul?.walkOff) {
      return { ...DEATH, end: Math.max(fall.remainsAt ?? DEATH.end, soul.release + this.soulDuration(soul)) + .18 };
    }
    return soul?.release === DEATH.name ? DEATH : ORIGINAL_DEATH;
  },

  soulDuration(soul) {
    if (!soul.walkOff) return soul.duration;
    const p = this.player, x = p.x - this.cam.x;
    const left = p._rect ? p._rect[5] : p.face < 0;
    const distance = Math.max(0, left ? x : this.cam.W - x);
    return soul.walkOff.rise + (distance + soul.walkOff.clearance) / soul.walkOff.speed;
  },

  onPlayerDeath() {
    this.state = 'dying';
    this.deathT = 0;
    this.timeScale = 0.3;
    const p = this.player;
    this.particles.burst(p.x, p.y - 8, 6, 60, [PC.r, PC.R, PC.x, PC.w], 120, 1.4, 1, P.GROUND | P.FADE, { vz: 120, grav: 250 });
    // Keep the glowing flecks clear of Aldric's bowed helmet during the kneel.
    if (!heroSprite(p)?.fall) this.particles.burst(p.x, p.y - 8, 6, 20, [PC.w, PC.G], 40, 2, 2, P.GLOW | P.FADE, { vz: 50, drag: 1 });
    this.shake(1);
    // Silence at the blow; the lament plays with the results (ResultsOverlay).
    stopMusic();
  },

  // The hero's fall plays out (onPlayerDeath): its sounds at their cues, then the results (finish).
  tickDying(rdt) {
    const p = this.player;
    const before = this.deathT;
    this.deathT += rdt;
    for (const cue of heroSprite(p)?.fall?.cues ?? []) {
      if (before < cue.time && this.deathT >= cue.time) sfx(cue.sound);
    }
    if (this.deathT > this.deathTiming.end) this.finish(false);
  },

  // A record of the profile's passed (kills, level, the night's time) for the first time this run:
  // one line and the record's sting, once each; never in the first minute.
  checkRecords() {
    if (this.time < RECORD_GRACE) return;
    // The night's time no further than its end: the saved best stops at 15:00, so a clock just past
    // it rings no false record at every dawn after the first win.
    const now = { kills: this.kills, level: this.player.level, time: this.mode === 's15' ? this.recordTime : 0 };
    for (const k of Object.keys(RECORDS)) {
      const rec = this.records[k] || 0;
      if (rec <= 0 || now[k] <= rec || this.recordsBroken.has(k)) continue;
      this.recordsBroken.add(k);
      this.banner(`NEW RECORD · ${RECORDS[k]}`, '', '#63c74d', 2.4);
      sfx('record');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP); // a lock reached with it waits (checkLocks)
    }
  },

  // Whether this run has reached a lock's deed (shared/profile.js runLocks), measured as the run will
  // report it (finish; sanitizeRun): the clock, his level, the gold picked up, the bosses and lords
  // slain, the kills counted as Veteran's on top of the profile's, an evolution made even if
  // fused or later replaced by copper (never before l.after on the clock).
  lockReached(l) {
    const p = this.player, t = Math.floor(this.time);
    if (t < l.after) return false;
    switch (l.need) {
      case 'time':
        return t >= l.at;
      case 'level':
        return p.level >= l.at;
      case 'gold':
        // What the run has found, not what is left of it after Nanni's stall (Loot.goldFound): the
        // same figure for a run that spends nothing.
        return this.loot.goldFound() >= l.at;
      case 'bosses':
        return this.stats.bosses >= l.at;
      case 'kills':
        // Held as the report will be (sanitizeRun), its map's more monsters too (the Abyss's).
        return l.from + countedKills(this.kills, t, this.diffId, this.nightmare, this.map.id, this.killEffort, this.mode) >= l.at;
      case 'evolution':
        if (this.copperLostEvos.has(l.of)) return true;
        for (const w of p.weapons) {
          if (w.evolved && w.id === l.of) return true;
          if (w.parts) for (const q of w.parts) if (q.id === l.of) return true;
        }
        return false;
      case 'evolve':
        return this.signatureEvolved();
      default:
        return false;
    }
  },

  // A lock of the Codex this run has reached, told as it is crossed: its name over what it is and
  // "yours when this run ends", one at a time (LOCK_GAP apart), each once, with the unlock's sting.
  // Display only: the profile opens it when the run ends, whether he wins, falls or quits (applyRun),
  // as with the next hero (heroMilestone). It waits out the first minute (RECORD_GRACE); a big beat
  // (a boss's or a lord's fall, a revive: moment); a boss's coming (his stir, his name card); the
  // ultimate's cut-in; a full banner place, where it would push one off (bannerRoom); a level-up or a
  // chest waiting to open (a level's lock is reached with the level's screen queued, Player.addXp,
  // and its sting would ring over the level-up's); and an event's warning and its sting (hintsHeld
  // waits on it too). It comes after the other banners of its frame and LOCK_GAP after any of them
  // (update: the next hero's, a rank, a record), so Ram's Horn at 5:00 follows the next hero's
  // "unlocked!" rather than ringing over it.
  checkLocks(rdt) {
    if (this.lockGapT > 0) this.lockGapT -= rdt;
    if (!this.locks.length || this.time < RECORD_GRACE || this.lockGapT > 0) return;
    if (this.momentRunning || this.card || (this.stir && !this.stir.done) || this.ultLaunch || !this.bannerRoom) return;
    if (this.pendingLevels > 0 || this.chestQueue.length || this.warnings.length) return;
    for (let i = 0; i < this.locks.length; i++) {
      const l = this.locks[i];
      if (!this.lockReached(l)) continue;
      this.locks.splice(i, 1);
      this.lockGapT = LOCK_GAP;
      // Held under a screen that opens while it is up, as every banner is, to be seen in full after
      // (fadeReal).
      this.banner(l.name, `${LOCK_KIND[l.type]} · ${l.buy ? 'for sale in the Armory when this run ends' : 'yours when this run ends'}`, '#fee761', 3);
      sfx('unlock');
      return;
    }
  },

  victory(kind) {
    if (this.levelComplete || this.state === 'over') return false;
    if (kind === 'survival' && (this.mode !== 's15' || this.time < this.duration || !this.finalBossDefeated)) return false;
    // An ultimate pressed but still in its launch's stop starts only in play (update), so it never
    // would: it is dropped and its fury given back, else its dim and cut-in hold through the dawn.
    if (this.ultLaunch && !this.ultLaunch.started) {
      this.ultLaunch = null;
      this.ultStop = 0;
      this.player.fury = 100;
    }
    this.levelComplete = true;
    this.state = 'dawn';
    this.dawnT = 0;
    this.calm = 1;
    this.victoryKind = kind;
    // A boss still standing burns in the sunrise (burnBoss), and the dawn says so. On a map spent in
    // the sun (its look's sun) the horde breaks instead, the boss fleeing the field. Its banner in
    // the big logo's letters (Hud.layoutBanners), its sub-line counting the horde the light burns as
    // it sweeps the field (update), the words before the count in dawnSay.
    const sun = kind === 'survival' && this.look.sun;
    const b = sun ? this.banner('The horde breaks!', 'The final boss is slain. You held out.', '#fee761', 4)
      : kind === 'survival' ? this.banner('Dawn breaks!', 'The final boss is slain. You survived the night.', '#fee761', 4)
      : this.banner('Victory!', 'The Lord of Cinders is no more', '#fee761', 4);
    b.logo = true;
    this.dawnBanner = b;
    this.dawnSay = sun ? 'You held out' : kind === 'survival' ? 'You survived the night' : 'The Lord of Cinders is no more';
    this.dawnBurned = 0;
    this.dawnLit = false;
    this.dawnFoes = 0;
    for (const e of this.enemies) if (!e.dead && !e.prop && !e.boss) this.dawnFoes++;
    // The win's own fanfare (engine/audio.js dawn). When the last blow is what won the night it
    // waits out the boss's fall (its moment), so the two are heard in turn; the victory march rises
    // under it with the sun.
    this.dawnSting = this.momentKind === 'boss' && this.momentT > 0 ? this.momentT : 0;
    if (!this.dawnSting) sfx('dawn');
    playMusic('victory', { fade: 2.5 });
    return true;
  },

  // The night won (victory): the dawn's light sweeps the horde away and burns its bosses, and then
  // the field stands cleared.
  tickDawn(rdt, dt) {
    const p = this.player;
    this.dawnT += rdt;
    if (this.dawnSting > 0 && this.dawnT >= this.dawnSting) {
      this.dawnSting = 0;
      sfx('dawn');
    }
    this.dawn = Math.min(1, this.dawnT / 2.5);
    // The light sweeps the screen from the east over DAWN_BURN.sweep real seconds, and each
    // foe burns as it reaches it, by where it stands, not by dice or frames (its sparks only where
    // it is seen); one off the screen to the east at once, one off it to the west at the end. A
    // boss burns slowly, in sight (burnBoss). The banner counts them as they go, a soft tick a step
    // higher every so many, and the sweep ends on a flash, a ring and a beam on the hero.
    const c = this.cam, B = DAWN_BURN, k = Math.min(1, this.dawnT / B.sweep), front = dawnFront(c, k), before = this.dawnBurned;
    for (const e of this.enemies) {
      if (e.dead || e.prop || e.boss || (k < 1 && e.x < front)) continue;
      e.dead = true;
      this.dawnBurned++;
      if (onScreen(c, e.x, e.y, 20)) this.particles.burst(e.x, e.y - 6, 4, 8, [PC.y, PC.o, PC.w], 50, 0.8, 1, P.GLOW | P.FADE, { vz: 50 });
    }
    if (this.dawnBurned !== before && this.dawnFoes >= 10) {
      // Burned away by a dawn; routed under a sun already up; swept away where no dawn reaches (the Dungeon).
      const gone = this.victoryKind !== 'survival' ? 'swept away' : this.look.sun ? 'routed' : 'burned away';
      if (this.dawnBanner) this.dawnBanner.sub = `${this.dawnSay} · ${this.dawnBurned} ${gone}`;
      const step = Math.max(1, Math.ceil(this.dawnFoes / B.tick));
      if (Math.floor(this.dawnBurned / step) > Math.floor(before / step)) sfx('tally', { pitch: 0.8 + k });
    }
    if (k >= 1 && !this.dawnLit) {
      this.dawnLit = true;
      this.whiteFlash = Math.max(this.whiteFlash, 0.25);
      this.effects.push(new Ring(this, p.x, p.y, 6, 200, 0.8, '#fee761', false, 3), new Beam(this, p.x, p.y, '#fee761', 0.9, 110));
    }
    for (const e of this.enemies) if (e.boss && !e.dead) this.burnBoss(e, rdt);
    p.update(dt);
    if (this.dawnT > 5) {
      for (const e of this.enemies) if (!e.prop) e.dead = true;
      this.state = 'cleared';
    }
  },

  finishLevel() {
    if (!this.levelComplete || this.state !== 'cleared' || this.pendingLevels || this.chestQueue.length) return false;
    this.finish(true);
    return true;
  },

  // A boss caught by the sunrise (the dawn's update): it fades and flickers over DAWN_BURN.boss s,
  // sparks pouring off it, then a last flare. Not a kill: no loot, no tally. The flicker is the
  // burn's tint (Enemy.draw burnT), steady with FLASHES: SOFT, which holds back a white frame every
  // tenth of a second over a boss 57 px tall.
  burnBoss(e, dt) {
    e.burnT += dt;
    const k = Math.min(1, e.burnT / DAWN_BURN.boss);
    e.alpha = (e.def.alpha || 1) * (1 - k);
    if (Math.random() < 30 * dt) this.particles.burst(e.x + rand(-e.hr, e.hr), e.y, rand(4, e.h), 4, [PC.y, PC.o, PC.w], 60, 0.9, 1, P.GLOW | P.FADE, { vz: 60 });
    if (k >= 1) {
      e.dead = true;
      this.particles.burst(e.x, e.y, e.h / 2, 48, [PC.y, PC.o, PC.w], 110, 1.2, 2, P.GLOW | P.FADE, { vz: 80 });
      this.shake(0.4);
      sfx('bigdie');
    }
  },

  finish(victory) {
    const died = this.state === 'dying'; // fallen, not quit (Game.update's death, DEATH.end)
    if (this.gearThenWin && !died) victory = true; // the last guardian is down: the run is won, its dawn only waited
    this.state = 'over';
    if (this.hints) this.hints.done();
    const p = this.player;
    // The Dungeon Run won: the last floor's guardian falls as dawn comes, its chest and gold still
    // lying where it fell, and they are his (sweepLoot). A won Survival run finished by FINISH RUN
    // the same: what he has not yet walked over is his, so a press of FINISH never leaves a boss's
    // chest or a piece of gear behind. (A page closed on the won field parks the run as it stands:
    // GameScreen.parkFinishedRun.) Then a chest still waiting for its screen, which never opens
    // now, pays its gold all the same (chestGold; its draws go unseen, so none is made: a chest
    // opened by hand before FINISH can still evolve a weapon). The finds stay in the results'
    // ledger (runReport spoils).
    if (victory && (this.mode === 'dungeon' || this.levelComplete)) this.sweepLoot(false);
    let paid = 0;
    for (const kind of this.chestQueue) paid += this.chestGold(kind);
    this.chestQueue.length = 0;
    this.findGold(paid);
    this.result = {
      ...this.runReport(victory, died),
      weapons: p.weapons.map((w) => ({ id: w.id, level: w.level, dmg: Math.round(w.dmgDealt), kills: w.kills, since: w.since })),
      stats: { ...this.stats },
      crypts: this.cleared.size,
    };
  },

  // The same progression report for the browser and headless tools. A capped simulation reports
  // its progress without claiming a win or death; an ended run keeps its actual outcome.
  runReport(victory = this.result?.victory === true, died = this.result?.died === true) {
    if (this.result) {
      const report = { ...this.result };
      for (const key of ['weapons', 'stats', 'crypts']) delete report[key];
      return report;
    }
    const p = this.player, trade = this.kit.report();
    // Keep discoveries when copper replaced a weapon. A fusion is learned
    // locally, and sanitizeRun validates its two parts as normal evolutions.
    const evos = [...this.copperLostEvos];
    for (const w of p.weapons) {
      if (w.evolved) evos.push(w.id);
      if (w.parts) for (const q of w.parts) evos.push(q.id);
    }
    return {
      victory,
      died, // for the Consecration's milestone (shared/progress.js deaths)
      mode: this.mode,
      map: this.mode === 's15' ? this.map.id : null, // the Survival map it was spent on (data/maps.js)
      diff: this.diffId,
      nightmare: this.nightmare,
      oaths: this.oath.ids, // the night's oaths (data/oaths.js), for its gold and its best heat won
      daily: this.daily, // a Daily Night's day (data/daily.js), for the Records' DAILY
      lastBlows: lastMoments(p.recent, this.clock), // the blows of its last moments, by who struck them (shared/history.js)
      hero: p.id,
      time: this.recordTime,
      gold: this.gold,
      picked: this.loot.goldFound(), // gold found, for the milestones; the gold above is what is banked
      kills: this.kills,
      effort: this.killEffort,
      level: p.level,
      bosses: this.stats.bosses, // bosses and crypt lords slain, for the milestones (shared/progress.js)
      evolved: this.signatureEvolved(), // and his signature evolved
      evos, // and every evolution he held
      copperWeapons: p.weapons.filter(isCursedCopper).map(w => w.id),
      floor: this.floor,
      gear: this.gear,
      // Each find sealed for the results, or the fate the player gave it mid-run (Kit.fates).
      spoils: runSpoils(this.collectedGear, trade ? this.kit.fates() : null),
      // Every run seals its finds till it ends; shared/profile.js and engine/storage.js key a
      // report's settlement on this mark, which reports from older clients may lack.
      sealedGear: true,
      realTime: Math.floor(this.clock),
      found: this.itemsFound,
      ...(trade && { trade }), // the stash, the stall's deals and the bank drawn, settled by shared/profile.js
    };
  },
};
