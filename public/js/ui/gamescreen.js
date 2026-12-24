// The in-game screen: runs a Game and layers the HUD and its overlays on top: the level-up
// (ui/levelup.js), a chest (ui/chest.js), the pause (ui/pause.js), the results (ui/results.js), a
// trophy's or an altar's (ui/trophy.js) and Nanni's shop (ui/shop.js).

import { input, padKey } from '../engine/input.js';
import { scoreFight, sfx } from '../engine/audio.js';
import { view } from '../engine/view.js';
import { saveSettings, seenBox } from '../engine/storage.js';
import { ease } from '../engine/util.js';
import { Game } from '../game/game.js';
import { CHEST_SETTLE } from '../game/pickups.js';
import { potionRegion, tradeButton, drawTradeButton } from '../game/loot/potion-hud.js';
import { blessingFor } from '../data/difficulty.js';
import { metaBonuses, openFor, nextHeroUnlock, runLocks } from '../shared/profile.js';
import { makeRunId } from '../shared/spoils.js';
import { knownFusions } from '../shared/history.js';
import { panel, button, drawText } from './ui.js';
import { codexName } from './ladder.js';
import { drawTaken } from './taken.js';
import { drawWorld } from './world-hold.js';
import { TrophyOverlay } from './trophy.js';
import { ShopOverlay } from './shop.js';
import { LevelUpOverlay } from './levelup.js';
import { ChestOverlay } from './chest.js';
import { PauseOverlay } from './pause.js';
import { ResultsOverlay, settlementReport, recordResults } from './results.js';

// The overlays' names, importable from here as from their own modules.
export { LevelUpOverlay, FLIP, cardsReadyAt, LEVELUP_DELAY, BANISH_GO, BANISH_HOLD, chainStamp, offerKey, firstFind } from './levelup.js';
export { UNTOLD, cardChange, cardSynergy, cardReactionLine, cardFusionLine, lastSlot } from './card-info.js';
export { ChestOverlay, CHEST_ITEMS, chestItemScale, chestLayout } from './chest.js';
export { PauseOverlay } from './pause.js';
export { TALLY, PAYOUT, WOUND_RANKS, WOUND_TIPS, recommendedArmoryRank, armoryLine, heroGoalBar, goldSteps, goldParts, chipRows, chipPages, chipView, worstWound, woundLines, weaponLines, shortLine, unsavedNotice } from './results.js';

// A run opens out of black over START_VEIL s (GameScreen.frame; drawn only).
const START_VEIL = 0.45;
// A card or a chest takes the steering thumb off the virtual stick. Give
// it a moment to return, ending immediately on any action. No invulnerability
// or free movement, and no way to trigger it by pausing and unpausing.
const TOUCH_RETURN = 0.24;
const inside = (r, x, y) => r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
// A strongbox by the camp on a save's first runs: the first champion's chest comes at 2:20
// (spawner.js CHAMPION) and a new hero often falls before it, so without it a new save would not
// see the chest screen.
// Give the longest forward staff, the lid and the lesson's pointer
// separate silhouettes on the first frame.
export const STRONGBOX = { runs: 3, dx: 48, dy: 0 };

export class GameScreen {
  enter(app) {
    this.app = app;
    const { hero, mode } = app.choice;
    this.runId = makeRunId();
    this.runFrom = app.store.profile.runs;
    this.gearRev = app.store.profile.gearRev?.[hero] || 0;
    this.gearStart = app.store.profile.gear[hero] || {};
    // The Daily Night (data/daily.js), when the Records' DAILY started this run: its map, Veteran,
    // its oaths and its seed in place of the trial screen's, for this run alone.
    const daily = app.choice.daily || null;
    app.choice.daily = null;
    this.daily = daily;
    this.game = new Game({
      hero,
      mode,
      // Begin Adventure supplies the first Survival map; later runs use the trial screen's choice.
      map: daily ? daily.map : app.choice.map,
      diff: daily ? daily.diff : app.choice.diff || 'easy', // Normal, Veteran or Elite: Normal unless chosen, as the trial screen shows
      blessing: daily ? 0 : blessingFor(app.store.profile.runs, app.choice.diff || 'easy', mode), // a new save's first nights on Normal
      nightmare: !daily && app.choice.nightmare === true, // three times the monsters, if ticked there (Elite only, never on Ranked)
      oaths: daily ? daily.oaths : app.choice.oaths || [], // the oaths sworn on the trial screen (data/oaths.js; Survival only, Game)
      seed: daily?.seed, // a Daily Night's own (its weather, its crypts, an Abyss's lava or void)
      daily: daily?.key,
      rankedBest: mode === 'ranked' ? app.store.profile.ranked?.[hero] || 0 : 0,
      // The records a run can break as it goes (Game.checkRecords), as they stand now.
      records: { kills: app.store.profile.best.kills, level: app.store.profile.best.level, time: mode === 's15' ? app.store.profile.best.s15 : 0 },
      // The Codex's locks the run may open as it goes, named as the Codex names them, for the game to
      // tell each the moment it is reached (Game.checkLocks); the profile still opens them when the
      // run ends. None hidden is given (runLocks), so no name is '???'.
      locks: runLocks(app.store.profile, hero).map((l) => ({ ...l, name: codexName(l) })),
      meta: metaBonuses(app.store.profile),
      open: openFor(app.store.profile, hero), // the weapons, relics and ultimate opened so far
      fusions: knownFusions(), // the fusions this browser has seen made, whose recipes are told (Game.fuseState)
      gear: this.gearStart, // this hero's own
      // The shared stash and the bank as the run begins: the run's kit (game/loot/kit.js) works on
      // copies of them, and the report settles them when the run ends (shared/profile.js applyRun).
      stash: app.store.profile.stash,
      bank: app.store.profile.gold,
      runFrom: this.runFrom, // the save's run count, which seeds the stalls' stock (shared/trade.js)
      unlocks: nextHeroUnlock(app.store.profile), // a run with any hero brings the next in (applyRun)
      settings: app.settings,
      hints: true,
      feel: true, // a champion's fall and a blow by hand hold the world a blink (Game.impact, handLanded): the real screen's only
      saveSettings: () => saveSettings(app.settings),
    });
    // The first run with this hero (no time of his kept yet: profile bt): how his weapon aims (hints.js
    // 'aim'), in his own words (data/heroes.js targeting).
    const targeting = this.game.player.hero.targeting;
    if (this.game.hints && !app.store.profile.bt?.[hero] && targeting) this.game.hints.aim = [this.game.player.weapons[0].def.name, targeting];
    if (this.runFrom < STRONGBOX.runs && this.game.mode === 's15' && !daily) {
      const g = this.game, p = g.player;
      const at = g.world.freeSpot(p.x + STRONGBOX.dx, p.y + STRONGBOX.dy);
      // t: 0, lying still: the pickup draws no random number (Pickup), so seeded runs keep their dice.
      // Settled already (CHEST_SETTLE is for a chest that has just dropped): the hero setting off
      // past it at once opens it, rather than walking through it before it would open.
      const box = g.addPickup('chest', at.x, at.y, 0, { kind: 'elite', pop: false, t: 0 });
      box.age = CHEST_SETTLE;
      if (this.runFrom === 0) g.guideChest = box;
      // Told from the second run on: the first run's opening hints keep the banners' room (hints.js).
      if (this.runFrom > 0) g.banner("The caravan's strongbox", `${this.runFrom + 1} of ${STRONGBOX.runs} · walk over it`, '#feae34', 2);
    }
    // Nothing of the run is saved while it lasts: its results reach the save when it ends
    // (ResultsOverlay), by death, Quit Run or victory.
    // The seen list as the run began (engine/storage.js seenBox), for the level-up's FIRST FIND; the
    // marks it makes are written when the run ends, as nothing is while it lasts (the hints' rule).
    this.seen = seenBox.read();
    this.offeredNew = [];
    this.overlay = null;
    this.touchReturn = 0;
    this.parked = false;
    this.finishShown = false;
    this.finishRect = null;
    this.tradeRect = null;
    this.away = false; // the game was left; the run pauses once it is back in play (frame)
    this.veilT = 0; // real seconds on this screen, for the opening veil (frame)
    // The touch buttons in play: FINISH on a cleared level, pause, map underground, the flask and
    // the fury orb (touchFor).
    this.regions = (x, y) => {
      if (this.game.state === 'cleared' && inside(this.finishRect, x, y)) return 'finish-level';
      if (inside(this.tradeRect, x, y)) return 'trade';
      const W = view.W, H = view.H - view.safe.bottom;
      if (y >= H) return null;
      if (x > W / 2 - 18 && x < W / 2 + 18 && y > H - 25) return 'pause';
      if ((this.game.inCrypt || this.game.mode === 'dungeon') && x >= W / 2 + 19 && x < W / 2 + 51 && y >= H - 20) return 'map';
      if (potionRegion(this.game, x, y, W, H)) return 'potion'; // the flask button, there only while a potion is held
      if (x > W - view.safe.right - 56 && x < W - view.safe.right && y > H - 56) return 'ult';
      return null;
    };
    this.touchFor(null);
  }

  // A reload between the fatal hit or the win and the results screen must
  // not throw away the run. Park only what has already been collected.
  // Leave the field, its queues and dice untouched. No network request or
  // asynchronous lock can be relied on during pagehide. A Dungeon Run whose last guardian is down
  // is won already (Game.gearThenWin): its dawn only waits for his fall and the reward screens.
  parkFinishedRun() {
    const g = this.game, dying = g.state === 'dying', won = g.levelComplete || (g.gearThenWin && !dying);
    if (this.parked || g.result || !(won || dying)) return;
    const res = g.runReport(won, dying);
    this.app.store.stow(settlementReport(this, res));
    this.parked = true;
    recordResults(this, { ...res, stats: g.stats });
  }

  leave() {
    scoreFight(null, true);
    input.joystickEnabled = false;
    input.touchRegions = null;
    input.stick.active = false;
    input.stick.lost = -1;
  }

  open(overlay) {
    this.away = this.pauseAsked = false; // a screen up holds the run still: no pause waits behind it
    this.overlay = overlay;
    this.app.ui.lock(overlay.lockTime ?? 0.35);
    this.app.ui.noSpace = !!overlay.noSpace;
    this.touchFor(overlay);
  }

  // The run stands still under the PAUSED panel: by Esc, P, Start or the pause button, and quietly
  // when the game is left behind (input.away): on itch.io a click on the page around its frame
  // would leave the horde hitting a hero who can't move, and quitting ends the run (no saved runs).
  // Only in play: a screen already up holds the run still.
  pause(quiet = false) {
    if (this.overlay || this.game.state !== this.game.playState) return false;
    this.game.state = 'paused';
    this.open(new PauseOverlay(this));
    if (!quiet) sfx('back');
    return true;
  }

  // What a touch does. In play a finger steers, a second one strikes, and the pause button and the
  // fury orb are buttons; with an overlay up a touch is only a tap on it: no stick, no strike, and
  // no pause or ultimate under its buttons (REROLL, COLLECT, RETURN TO VILLAGE). Fingers already down as
  // it opens let go, so a steering finger's lift is no click on it.
  touchFor(overlay) {
    if (overlay && input.joystickEnabled) input.releaseTouches();
    input.joystickEnabled = !overlay;
    input.touchRegions = overlay ? null : this.regions || null;
  }

  returningToStick(dt) {
    if (!(this.touchReturn > 0)) return false;
    const axis = input.axis();
    if (input.device !== 'touch' || this.game.state !== 'play' || axis.x || axis.y ||
        input.pressed('potion') || input.pressed('ult') || input.down('strike') || input.pressed('strike')) {
      this.touchReturn = 0;
      return false;
    }
    this.touchReturn = Math.max(0, this.touchReturn - dt);
    return this.touchReturn > 0;
  }

  frame(dt) {
    const app = this.app, g = this.game;
    scoreFight(this.overlay ? null : g);
    this.touchFor(this.overlay); // however the overlay came or went
    if (!this.overlay) {
      // Left behind on a stairway, at a crypt door or in a faint: paused once the run is back in play.
      this.away ||= input.away;
      // A pause asked for during the dawn's sweep, at a crypt door, on the Dungeon's stairs or in a
      // faint (no pause there) is kept like the one above, and opens as the run comes back into
      // play: the press is not lost.
      if (input.pressed('pause')) this.pauseAsked = !this.pause() && ['dawn', 'travel', 'descend', 'faint'].includes(g.state);
      else if (this.pauseAsked && this.pause()) this.pauseAsked = false;
      else if (this.away) this.pause(true);
      else if (input.pressed('bag') && this.pause(true)) this.overlay.openBag(true); // the inventory by its key (ui/bag.js): a quiet pause, and it is up at once
      if (input.pressed('map') && (g.mode === 'dungeon' || g.inCrypt)) {
        g.showMap = !g.showMap;
        if (g.inCrypt && g.showMap) g.inCrypt.mapHintSeen = true;
      }
      // Only a displayed prompt can invite a second visit. Enter or
      // gamepad A is distinct from the ultimate, including on Space.
      const m = input.mouse;
      if (this.tradeRect && !this.overlay && (input.pressed('select') || input.pressed('trade') ||
          (m.clicked && inside(this.tradeRect, m.x, m.y))) && tradeButton(g, view.W, view.H)) {
        m.clicked = false;
        g.takeStall();
      }
      if (input.pressed('fps')) app.settings.fps = !app.settings.fps;
      // A fall can be cut short once it has played a second: Enter, a pad's A, a click or a finger put
      // down go to the results (on a touch screen the first finger down is the stick, never a click;
      // one still held from the fight skips nothing). Never Space, the ultimate's key. Unpressed it
      // plays in full.
      if (g.state === 'dying' && g.deathT >= 1 && (input.pressed('select') || input.mouse.clicked || (input.device === 'touch' && input.anyKey))) g.finish(false);
      if (!app.devHold) {
        if (this.returningToStick(dt)) g.fadeReal(dt);
        else g.update(dt);
      }
      // Nothing opens during a big beat. Afterwards, level-ups come before chests.
      // A find waits in the inventory; nothing opens by itself.
      const ready = g.state === g.playState && !g.momentRunning;
      if (ready && g.pendingLevels > 0) g.resolveAutoLevels();
      if (ready && g.pendingLevels > 0) {
        g.state = 'levelup';
        this.open(new LevelUpOverlay(this));
      } else if (ready && g.chestQueue.length) {
        g.state = 'chest';
        this.open(new ChestOverlay(this, g.chestQueue.shift()));
      } else if (ready && g.trophyQueue.length) {
        // A boss's trophy after the chests: its boons, held still as a chest is. A stall's entry
        // opens Nanni's shop (ui/shop.js) in its place. The state is set only when an entry opens:
        // with a stall's alone in the queue below ground the run goes on.
        const i = g.trophyQueue.findIndex((e) => e.title !== 'MERCHANT' || !g.inCrypt); // a stall's entry waits for the surface
        if (i >= 0) {
          const entry = g.trophyQueue.splice(i, 1)[0];
          g.state = 'chest';
          this.open(entry.title === 'MERCHANT' ? new ShopOverlay(this, entry) : new TrophyOverlay(this, entry));
        }
      }
      if (g.state === 'over') this.open(new ResultsOverlay(this));
    } else if (!app.devHold) {
      // Under the cards the run stands still, but its flashes, shake and slow motion run out.
      g.fadeReal(dt);
    }
    // World: kept, not drawn anew, while a screen holds the run still (ui/world-hold.js).
    drawWorld(this, g, view);
    if (this.veilT < START_VEIL) {
      this.veilT += dt;
      // By the screen's own seconds or the run's clock, whichever is further: a bot's __fs.sim jumps the clock.
      const k = Math.max(this.veilT, g.clock) / START_VEIL;
      if (k < 1) {
        const c = view.ctx;
        c.globalAlpha = 1 - ease.outCubic(k);
        c.fillStyle = '#000000';
        c.fillRect(0, 0, view.pxW, view.pxH);
        c.globalAlpha = 1;
      }
    }
    // HUD + overlay on the UI canvas.
    const ctx = view.uctx, W = view.W, H = view.H;
    ctx.clearRect(0, 0, W, H);
    // The HUD under every overlay but the results, and the Options opened from the pause: a full
    // screen of its own, whose BACK and key line at the foot would fall on the HP orb and the plates.
    if ((g.state !== 'over' || !this.overlay) && !this.overlay?.options) g.hud.draw(ctx, W, H, g.clock, dt); // the clock that keeps going in crypts
    this.tradeRect = this.overlay ? null : tradeButton(g, W, H);
    if (this.tradeRect) drawTradeButton(ctx, this.tradeRect);
    if (!this.overlay && g.state === 'cleared') this.drawFinish(ctx, W, H, dt);
    if (this.overlay) {
      const r = this.overlay.draw(ctx, W, H, dt);
      if (r === 'close') {
        const reward = this.overlay instanceof LevelUpOverlay || this.overlay instanceof ChestOverlay ||
          this.overlay instanceof TrophyOverlay || this.overlay instanceof ShopOverlay;
        this.touchReturn = reward && input.device === 'touch' && g.state === 'play' ? TOUCH_RETURN : 0;
        this.overlay = null;
        app.ui.noSpace = false;
        this.touchFor(null);
      }
    }
    // A level-up card taken flying to its cell (ui/taken.js): over the next cards of a chain and the
    // run resumed; a chest, a trophy, the pause or the results opening drops it.
    if (this.took && ((this.overlay && !(this.overlay instanceof LevelUpOverlay)) || !drawTaken(ctx, W, H, dt, this.took, ChestOverlay.prototype.litCell))) this.took = null;
  }

  drawFinish(ctx, W, H, dt) {
    const ui = this.app.ui;
    // Enter / gamepad A are deliberate completion actions; a held ultimate never dismisses loot.
    ui.noSpace = true;
    if (!this.finishShown) {
      this.finishShown = true;
      ui.focusId = 'finish-level';
      ui.lock(0.35);
    }
    const bh = input.device === 'touch' ? 32 : 18;
    const pw = Math.min(260, W - 20), x = Math.round((W - pw) / 2);
    const y = Math.min(H - bh - 70, this.game.hud.loadout(W, H).y - bh - 47);
    // VICTORY and FINISH RUN, not "level": a level is the hero's, and QUIT RUN is this button's other face.
    panel(ctx, x, y, pw, bh + 44, { title: 'VICTORY' });
    drawText(ctx, 'Collect loot, then finish to bank rewards', W / 2, y + 15, { align: 'center', color: '#c0cbdc' });
    ui.begin(dt);
    const label = input.device === 'touch' ? 'FINISH RUN' : `FINISH · ${input.device === 'pad' ? padKey('A') : 'ENTER'}`;
    this.finishRect = { x: Math.round(W / 2 - 70), y: y + 38, w: 140, h: bh };
    const r = this.finishRect;
    const finish = button(ctx, ui, 'finish-level', r.x, r.y, r.w, r.h, label) || (ui.lockT <= 0 && input.pressed('finish-level'));
    if (finish && this.game.finishLevel()) {
      this.open(new ResultsOverlay(this));
    }
    ui.end();
  }
}
