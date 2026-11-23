// Menu screens: title, hero select, trial select, armory, records, options.

import { input, padKey } from '../engine/input.js';
import { sfx, playMusic, playAfterJingle, setVolumes, initAudio, setCombatMusic, stopCombatMusicPreview } from '../engine/audio.js';
import { SPR } from '../engine/sprites.js';
import { saveSettings, DEBUG, seenBox } from '../engine/storage.js';
import { presentBackdrop } from '../engine/view.js';
import { campTop } from './background.js';
import { fmtTime, fmtNum, clamp } from '../engine/util.js';
import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { trialScene, SCENE, heroCrop, PORTRAIT } from './scenes.js';
import { MODES, NORMAL, VETERAN, ELITE, NIGHTMARE } from '../data/difficulty.js';
import { MAPS, MAP_LADDER, FIRST_MAP } from '../data/maps.js';
import { UPGRADES, upgradeCost, upgradeOpen, totalWins, nextGoal, canPlay, rankTitle, modeUnlocked, wonElite, affordableRanks, mapOpen, mapWonOn, mapWins, FIRST_WIN, DIFFICULTIES } from '../shared/profile.js';
import { PASSIVES } from '../data/passives.js';
import { PROGRESS, needText } from '../shared/progress.js';
import { panel, button, stepper, checkbox, checkboxWidth, logo, dim, drawText, drawRich, wrapText, textWidth, textCanvas, newDot, padlock } from './ui.js';
import { goalText, lockReason, featStars, codexEntries, codexName, codexRecord, codexIcon, seenKey, isNewEntry, seenKeys } from './ladder.js';
import { flank, pointer } from './skin.js';
import { MenuDialog } from './menu-dialog.js';
import { codexSummary, codexDescription, codexReaction, evolutionRecipe, fusionRecipe, shortNeed, EFFORT_NOTE } from './menu-copy.js';
import { metaBonuses, exclusionState, lastInPlay } from '../shared/profile.js';
import { needsPrologue } from '../game/prologue.js';
import { BUY_FX, buyPitch, shownGold, rowWash, rowStamp, iconScale, currentLine, rankPips, drawBuyFx } from './armory-fx.js';
import { journey, journeyRows } from '../shared/journey.js';
import { normalizeCombatMusic, normalizeMusicTracks } from '../engine/combat-music.js';
import { CombatMusicPicker } from './music-picker.js';
import { OathPicker } from './oath-picker.js';
import { validOaths, heatOf } from '../data/oaths.js';
import { dailyKey, dailyNight, dailyDate, dailyLine, dailyOaths, dailyOpen } from '../data/daily.js';
import { historyRow, loadHistory } from '../shared/history.js';
import { MusicMenu } from './music-menu.js';

const UP_ICONS = {
  might: 'i_might', armor: 'i_armor', vitality: 'i_vitality', recovery: 'i_regen', haste: 'i_cooldown', reach: 'i_area',
  swiftness: 'i_movespeed', magnet: 'i_magnet', fortune: 'i_luck', wisdom: 'i_growth', greed: 'i_greed', reroll: 'i_reroll', revival: 'i_revival',
  banish: 'i_banish',
  endurance: 'i_duration', velocity: 'i_projspeed', echo: 'i_amount',
  // Dedicated icons for the weapon and relic slot upgrades.
  arsenal: 'i_arsenal', reliquary: 'i_reliquary',
  phoenix: 'i_phoenix',
};

function goldTag(ctx, app, x, y, align = 'right', gold = app.store.profile.gold) {
  const g = fmtNum(gold);
  const w = textWidth(g) + 12;
  const left = align === 'right' ? x - w : x;
  ctx.drawImage(SPR.h_coin.frames[0].c, left, y);
  drawText(ctx, g, left + 10, y + 1, { color: ['#fff3a8', '#fee761', '#feae34'] });
}

// A screen's title: Jacquard 12 between Kenney's dividers. Mixed case.
function header(ctx, W, title, y = 4) {
  const c = textCanvas(title, ['#fff6c2', '#fee761', '#feae34', '#f77622'], '#181425', '#0d0b14', 'heading');
  const hw = c.width / 2;
  ctx.drawImage(c, Math.round(W / 2 - hw), y + 3);
  flank(ctx, W / 2 - hw - 4, W / 2 + hw + 4, y + 12, Math.min(48, W / 2 - hw - 10));
}

// The keys a menu answers to, along its foot beside BACK (the owner's, 23 October 2026: the menus
// should "respect left, right, up, down" and Enter): the arrows move, and in a row of choices pick
// one; Enter takes it; Escape goes back. Not on a touch screen, nor where it would reach BACK.
function keysHint(ctx, W, H, text = 'ARROWS move · ENTER select · ESC back') {
  if (input.device === 'touch') return;
  if (input.device === 'pad') text = text.replace('ARROWS', 'D-PAD').replace('Q/E', `${padKey('LB')}/${padKey('RB')}`).replace('ENTER', padKey('A')).replace('ESC', padKey('B'));
  if (textWidth(text) > W - 2 * 76) return;
  drawText(ctx, text, W / 2, H - 16, { align: 'center', color: '#5a6988', outline: null });
}

// ------------------------------------------------------------------ title --

export class TitleScreen {
  enter(app, params = {}) {
    this.app = app;
    this.t = 0;
    this.ready = app.audioUnlocked;
    this.marksFor = null; // the NEW marks taken anew (draw)
    if (this.ready) playMusic('title');
    // Back from a menu: on the button that opened it (params.focus), not on START RUN.
    if (params.focus) app.ui.focusId = params.focus;
    app.ui.lock(0.3);
  }

  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui;
    this.t += dt;
    app.scene.draw(ctx, W, H, dt);
    // The campfire scene goes out first, behind the logo and menu.
    presentBackdrop();
    // The title in Jacquard 24, at twice its size only on a screen with room to spare; on narrow
    // (portrait) screens it stacks onto two lines.
    const narrow = logo('Forest Survivor', undefined, undefined, 'title').width > W - 12;
    const L = narrow ? logo('Survivor', undefined, undefined, 'title') : logo('Forest Survivor', undefined, undefined, 'title');
    const scale = L.width * 2 < W * 0.7 ? 2 : 1;
    const lw = L.width * scale, lh = L.height * scale;
    let ly = Math.round(H * 0.07 + Math.sin(this.t * 1.5) * 1.5);
    if (narrow) {
      const top = logo('Forest', undefined, undefined, 'title');
      ctx.drawImage(top, Math.round(W / 2 - (top.width * scale) / 2), ly, top.width * scale, top.height * scale);
      ly += top.height * scale - 8 * scale;
    }
    // Ember glow behind the logo.
    const gl = ctx.createRadialGradient(W / 2, ly + lh / 2, 4, W / 2, ly + lh / 2, lw * 0.6);
    gl.addColorStop(0, 'rgba(247,118,34,0.22)');
    gl.addColorStop(1, 'rgba(247,118,34,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(L, Math.round(W / 2 - lw / 2), ly, Math.round(lw), Math.round(lh));
    // The motto in the small gothic, between dividers. Jacquard's descenders leave room below
    // the logo's ink, so it tucks up into it.
    const motto = 'Survive the Night · Delve the Depths', my = ly + lh - 5 * scale, mw = textWidth(motto, 'gothic');
    drawText(ctx, motto, W / 2, my, { align: 'center', color: ['#ead4aa', '#ead4aa', '#c28569'], font: 'gothic' });
    flank(ctx, W / 2 - mw / 2 - 5, W / 2 + mw / 2 + 5, my + 6, Math.min(40, W / 2 - mw / 2 - 12), '#b86f50');

    if (!this.ready) {
      if (Math.floor(this.t * 2) % 2 === 0) drawText(ctx, input.device === 'touch' ? 'TAP TO BEGIN' : 'PRESS ANY KEY', W / 2, Math.round(H * 0.62), { align: 'center', color: ['#ffffff', '#fee761', '#feae34'] });
      if (input.anyKey || input.mouse.clicked) {
        initAudio();
        app.audioUnlocked = true;
        this.ready = true;
        playMusic('title');
        sfx('select');
        ui.lock(0.25);
      }
      return;
    }

    if (app.store.offline) {
      this.drawOffline(ctx, W, H, dt, ly + lh + 16);
      return;
    }
    if (app.store.unreadable) {
      this.drawUnreadable(ctx, W, H, dt, ly + lh + 16);
      return;
    }

    // The NEW marks (the review's C5, 28 October 2026): the seen list's first fill, the save as it is
    // now (once a browser); then a dot on CODEX while anything has opened since the Codex last showed
    // it, and a coin on UPGRADES while the gold in hand buys a rank. Taken anew for each save in hand
    // and each time the title is come back to (enter), as the Codex adds to the list on leaving.
    if (this.marksFor !== app.store.profile) {
      const p = (this.marksFor = app.store.profile);
      seenBox.start(seenKeys(p));
      const seen = seenBox.read();
      this.marks = { codex: codexEntries(p).some((e) => isNewEntry(e, seen)), armory: !DEBUG && affordableRanks(p) > 0 };
      // The Daily Night's way in once a night has been won (a Veteran night under two oaths is no
      // place for a new save), and its NEW mark while today's is unplayed and its tab not yet looked
      // at this visit (dailyLooked); the save's Journey for RECORDS (shared/journey.js).
      this.marks.dailyIn = totalWins(p) > 0;
      this.marks.daily = !DEBUG && this.marks.dailyIn && dailyOpen(app.settings) && dailyLooked !== dailyKey() ? dailyNight(dailyKey()) : null;
      this.marks.journey = journey(p).pct;
    }

    // No Continue: a run is never saved to come back to, only its results when it ends.
    ui.begin(dt);
    const firstJourney = needsPrologue(app.store.profile, app.settings);
    const items = [['play', firstJourney ? 'BEGIN ADVENTURE' : 'START RUN'], ['armory', 'UPGRADES'], ['codex', 'CODEX'], ['records', 'RECORDS'], ['options', 'OPTIONS']];
    if (!firstJourney) items.push(['prologue', 'REPLAY INTRO']);
    // The buttons and the NEXT line under them stay above the campfire's ring (background.js
    // campTop), which stands on a share of the screen's height while they are centred on it: on a
    // short screen (a 1080p one full, 270 high) they would run across the heroes' heads. There the
    // stack rises, and if that is not enough closes up; where even then the line has no room, it is
    // said in the footer instead.
    const goal = nextGoal(app.store.profile), camp = campTop(H) - 2, below = goal ? 14 : 0;
    // The Daily Night (MO-9 of the 22 November 2026 review: it was found only in RECORDS' fourth tab):
    // a button of its own under UPGRADES where a seventh row still stands clear of the campfire;
    // else RECORDS carries its mark and opens on it.
    if (this.marks.dailyIn && my + 20 + (items.length + 1) * 15 - 2 <= camp) items.splice(2, 0, ['daily', 'DAILY NIGHT']);
    this.dailyVia = items.some(([id]) => id === 'daily') ? 'daily' : this.marks.daily ? 'records' : null;
    const tight = my + 20 + items.length * 19 + below > camp;
    const bw = 104, bh = tight ? 13 : 15, gap = tight ? 2 : 4;
    let y = Math.round(Math.max(my + 20, Math.min(H * 0.5 - (items.length * (bh + gap)) / 2 + 6, camp - below - items.length * (bh + gap))));
    // A pool of shadow under the buttons, so the trees behind don't fight them.
    const mh = items.length * (bh + gap), cy = y + mh / 2;
    const well = ctx.createRadialGradient(W / 2, cy, 8, W / 2, cy, bw);
    well.addColorStop(0, 'rgba(13,11,20,0.55)');
    well.addColorStop(1, 'rgba(13,11,20,0)');
    ctx.fillStyle = well;
    ctx.fillRect(W / 2 - bw, cy - bw, bw * 2, bw * 2);
    for (const [id, label] of items) {
      const bx = Math.round(W / 2 - bw / 2);
      if (button(ctx, ui, id, bx, y, bw, bh, label)) this.pick(id);
      if (id === 'codex' && this.marks.codex) newDot(ctx, bx + bw - 14, y + 5);
      if (id === 'armory' && this.marks.armory) ctx.drawImage(SPR.h_coin.frames[0].c, bx + bw - 14, y + 5);
      // Today's Daily Night unplayed: a blue mark (the daily's colour) on the way in to it.
      if (id === this.dailyVia && this.marks.daily) newDot(ctx, bx + bw - 14, y + 5, '#8fb8ff');
      // The save's Journey on RECORDS, quiet, clear of its word (the daily's mark has the place first).
      if (id === 'records' && !DEBUG && this.dailyVia !== 'records') {
        const j = `${this.marks.journey}%`;
        if (bw / 2 + textWidth(label) / 2 + 4 <= bw - 10 - textWidth(j)) drawText(ctx, j, bx + bw - 10, y + Math.floor((bh - 8) / 2), { align: 'right', color: '#8b9bb4', outline: null });
      }
      y += bh + gap;
    }
    const floor = Math.min(H - 17, camp), under = goal && y + 13 < floor;
    if (under) {
      // One line has the screen's width: at 320 six of the goals lost their last word on a 1080p screen.
      const text = `NEXT · ${goalText(goal)}`;
      const lines = y + 23 < floor ? wrapText(text, Math.min(320, W - 24)).slice(0, 2) : [fitLine(text, W - 24)];
      lines.forEach((line, i) => drawText(ctx, line, W / 2, y + 5 + i * 10, { align: 'center', color: '#fee761' }));
    }
    ui.end();
    // Footer.
    const p = app.store.profile;
    goldTag(ctx, app, 6, H - 13, 'left');
    const wins = totalWins(p);
    ctx.drawImage(SPR.h_trophy.frames[0].c, W - 14 - textWidth(String(wins)), H - 13);
    drawText(ctx, String(wins), W - 5, H - 12, { align: 'right', color: '#fee761' });
    if (DEBUG) drawText(ctx, 'Debug: everything unlocked, saved apart from your own progress', W / 2, H - 12, { align: 'center', color: '#feae34' });
    else if (goal && !under) drawText(ctx, fitLine(`NEXT · ${goalText(goal)}`, W - 112), W / 2, H - 12, { align: 'center', color: '#fee761' });
    else if (this.marks.daily) drawText(ctx, fitLine(`Today's Daily Night · ${MAPS[this.marks.daily.map].name} · heat ${heatOf(this.marks.daily.oaths)}${this.dailyVia === 'records' ? ' · in RECORDS' : ''}`, W - 112), W / 2, H - 12, { align: 'center', color: '#8fb8ff' });
    else drawText(ctx, 'Progress saved automatically after each run', W / 2, H - 12, { align: 'center', color: '#8b9bb4', outline: null });
  }

  // A save exists but can't be read: say so and offer a clean start instead of
  // silently resetting. The old cookie is only replaced once the player agrees.
  drawUnreadable(ctx, W, H, dt, top) {
    const app = this.app, ui = app.ui;
    const pw = Math.min(236, W - 16);
    const lines = ['Your saved progress could not be read.', 'The save may be damaged, or the game server\'s key has changed. It cannot be recovered.'];
    const wrapped = [];
    for (const l of lines) wrapped.push(...wrapText(l, pw - 16), '');
    wrapped.pop();
    const ph = 34 + wrapped.length * 9;
    const x = Math.round(W / 2 - pw / 2), y = Math.round(Math.min(Math.max(top + 8, H * 0.5 - ph / 2), H - ph - 18));
    panel(ctx, x, y, pw, ph, { title: 'SAVE UNREADABLE' });
    let ty = y + 11;
    for (const l of wrapped) {
      if (l) drawText(ctx, l, W / 2, ty, { align: 'center', color: ty === y + 11 ? '#fee761' : '#c0cbdc' });
      ty += 9;
    }
    ui.begin(dt);
    if (!this.freshFocus) {
      ui.focus('fresh');
      this.freshFocus = true;
    }
    // Wide enough that its words stand clear of its pointed ends (124 put them on both points).
    const label = 'START A NEW ADVENTURE', bw = Math.max(124, textWidth(label) + 28);
    if (button(ctx, ui, 'fresh', Math.round(W / 2 - bw / 2), y + ph - 20, bw, 13, label)) {
      sfx('select');
      app.store.startFresh().catch(() => {});
      ui.focus('play');
      ui.lock(0.25);
    }
    ui.end();
  }

  // The game's server didn't answer at startup: say so, rather than play on with a save
  // that would never reach it.
  drawOffline(ctx, W, H, dt, top) {
    const app = this.app, ui = app.ui;
    const pw = Math.min(236, W - 16);
    const wrapped = wrapText('The game server can\'t be reached, so your progress can\'t be loaded or saved. Check that it is running, then try again.', pw - 16);
    const ph = 34 + wrapped.length * 9;
    const x = Math.round(W / 2 - pw / 2), y = Math.round(Math.min(Math.max(top + 8, H * 0.5 - ph / 2), H - ph - 18));
    panel(ctx, x, y, pw, ph, { title: 'SERVER UNREACHABLE' });
    let ty = y + 11;
    for (const l of wrapped) {
      drawText(ctx, l, W / 2, ty, { align: 'center', color: '#c0cbdc' });
      ty += 9;
    }
    ui.begin(dt);
    if (!this.retryFocus) {
      ui.focus('retry');
      this.retryFocus = true;
    }
    const bw = 124;
    if (button(ctx, ui, 'retry', Math.round(W / 2 - bw / 2), y + ph - 20, bw, 13, this.retrying ? 'TRYING…' : 'TRY AGAIN') && !this.retrying) {
      sfx('select');
      this.retrying = true;
      app.store.init().finally(() => {
        this.retrying = false;
        ui.focus('play');
        ui.lock(0.25);
      });
    }
    ui.end();
  }

  pick(id) {
    const app = this.app;
    if (id === 'play') app.go(needsPrologue(app.store.profile, app.settings) ? 'prologue' : 'hero');
    else if (id === 'prologue') app.go('prologue', { replay: true });
    else if (id === 'armory') app.go('armory');
    else if (id === 'codex') app.go('codex');
    else if (id === 'records') app.go('records', this.dailyVia === 'records' ? { tab: 'daily' } : {}); // its mark leads to what is new
    else if (id === 'daily') app.go('records', { tab: 'daily', from: 'daily' });
    else if (id === 'options') app.go('options', { back: 'title' });
  }
}

// ------------------------------------------------------------------- hero --

// The hero screen's cards and portrait draw every hero at one whole-number scale, from the largest
// crop of any hero's idle frames (heroCrop), so they all stand alike.
function heroesCrop() {
  const crops = HERO_ORDER.map(id => {
    const spr = SPR[HEROES[id].sprite], crop = heroCrop(spr), density = spr.hires || 1;
    return { w: crop.w / density, h: crop.h / density };
  });
  return { w: Math.max(...crops.map((c) => c.w)), h: Math.max(...crops.map((c) => c.h)) };
}

// The cards' one scale for a card cw x ch: the hero with room at the sides and his name under him.
export const cardScale = (cw, ch) => {
  const c = heroesCrop();
  return Math.max(1, Math.min(3, Math.floor((cw - 8) / c.w), Math.floor((ch - 18) / c.h)));
};

// The portrait frame's scale for a frame fh tall and at most maxW wide, and where his feet stand
// in it (foot, from its top): over the floor, under the glow.
export function portraitFit(fh, maxW) {
  const c = heroesCrop();
  const floorH = Math.max(4, Math.round(fh * PORTRAIT.floor)), foot = fh - Math.round(floorH * 0.55);
  return { s: Math.max(1, Math.min(6, Math.floor((foot - 6) / c.h), Math.floor((maxW - 12) / c.w))), foot };
}

export { HeroScreen } from './hero-selection.js';

// ------------------------------------------------------------------- mode --

// The Survival map the trial screen shows, and BEGIN plays (data/maps.js; 28 October 2026): the one
// chosen (app.choice.map) while it is open; else the Darkwood where it is open (a save from before
// the maps spent every night there), else the last map open on the ladder.
export function shownMap(profile, chosen) {
  if (Object.hasOwn(MAPS, chosen ?? '') && mapOpen(profile, chosen)) return chosen;
  if (mapOpen(profile, 'forest')) return 'forest';
  return [...MAP_LADDER].reverse().find((m) => mapOpen(profile, m.id))?.id || FIRST_MAP;
}
// The map row's height and the gap under it: what the row moves the rest of the screen down by.
const MAP_ROW = 17;
// A map tab's pips (ME-6), a night won on Normal, Veteran, Elite: the stars' colours.
const PIP_WON = ['#fee761', '#c28569', '#c0cbdc'];

export class ModeScreen {
  leave() {
    stopCombatMusicPreview();
  }

  enter(app, params = {}) {
    this.app = app;
    this.t = 0;
    this.musicPicker = new CombatMusicPicker();
    this.oathPicker = new OathPicker(); // Survival's oaths (data/oaths.js), beside the Nightmare box
    app.settings.combatMusic = normalizeCombatMusic(app.settings.combatMusic);
    app.settings.musicTracks = normalizeMusicTracks(app.settings.musicTracks, app.settings.combatMusic);
    setCombatMusic(app.settings.combatMusic);
    playAfterJingle('title'); // as on the hero screen (HeroScreen.enter)
    app.ui.lock(0.2);
    // A trial this hero can't enter (yet) falls back to Survival.
    const kept = canPlay(app.store.profile, app.choice.mode, app.choice.hero);
    if (!kept) app.choice.mode = 's15';
    // A map chosen that is shut now (a fresh start since it was) falls back to the one shown in its
    // place. None chosen stays none, the row showing its default; nothing is saved for coming here.
    if (app.choice.map !== undefined && !mapOpen(app.store.profile, app.choice.map)) app.choice.map = shownMap(app.store.profile);
    // Back from a run with the trial as it was (HeroScreen's again): the focus starts on BEGIN.
    this.step = params.again && kept ? 'difficulty' : 'destination';
    app.ui.focusId = this.step === 'difficulty' ? 'begin' : 'm_' + app.choice.mode;
  }

  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui;
    this.t += dt;
    const prof = app.store.profile;
    // The map Survival will be spent on (shownMap), and behind the screen its land and sky while
    // Survival is the trial chosen (ui/background.js biome).
    let map = shownMap(prof, app.choice.map);
    app.scene.draw(ctx, W, H, dt, { campfire: false, ...(app.choice.mode === 's15' && { biome: map }) });
    dim(ctx, W, H, 0.45);
    header(ctx, W, this.step === 'difficulty' ? 'Choose your Challenge' : 'Choose your Destination');
    if (this.step === 'difficulty') { this.drawDifficulty(ctx, W, H, dt, map); return; }
    drawText(ctx, '1  DESTINATION    ·    2  CHALLENGE', W / 2, 25, { align: 'center', color: '#8b9bb4' });
    // The note closed (below), the focus goes back onto the trials, not on to BEGIN: moving along
    // them picks one (the owner's, 23 October 2026), so one browsing onto Ranked and closing its
    // note with Enter would have begun an Elite run with the next (27 October 2026).
    if (this.dialog) { if (this.dialog.draw(ctx, ui, W, H, dt)) { this.dialog = null;ui.focus('m_' + app.choice.mode);ui.lock(0.2); }return; }
    ui.begin(dt);
    const hero = app.choice.hero;
    const modes = Object.keys(MODES);
    const cw = Math.min(110, Math.floor((W - 24) / modes.length) - 6), ch = 84;
    const total = modes.length * cw + (modes.length - 1) * 6;
    let x = Math.round(W / 2 - total / 2);
    const y = 41;
    let focusMode = null;
    let goOn = false; // Enter on an open trial or map goes on to the second step, as NEXT does
    // The trials, a row of choices (the owner's, 23 October 2026: the menus should "respect left,
    // right, up, down"): moving along it picks the trial in focus, if this hero may enter it; up or
    // down into it comes back to the one picked (ui.js group). Enter goes on to the second step (MX-3
    // of the 22 November 2026 review: it only moved the focus onto NEXT); a click picks the trial
    // and puts the focus on NEXT, as the pointer's hover picks nothing.
    for (const m of modes) {
      const M = MODES[m];
      const fid = 'm_' + m;
      const open = canPlay(prof, m, hero);
      const activated = ui.item(fid, x, y, cw, ch, { disabled: !open, group: 'trial', home: app.choice.mode === m });
      if (activated) { app.choice.mode = m; if (input.pressed('confirm')) goOn = true;else ui.focus('next'); }
      const f = ui.focused(fid);
      if (f) focusMode = m;
      if (f && open && ui.focusSource !== 'pointer' && app.choice.mode !== m) app.choice.mode = m;
      const sel = app.choice.mode === m;
      panel(ctx, x, y, cw, ch, { trim: f ? ['#ffffff', '#feae34'] : sel ? ['#feae34', '#733e39'] : ['#5a6988', '#3a4466'], rivets: sel, fill: sel ? '#241b2c' : open ? null : '#120e18' });
      // Each trial its own scene (scenes.js): Survival's the map it will be spent on (data/maps.js),
      // the Dungeon's stairs, Ranked's blood moon; in shadow while locked. As large as the card's
      // picture area allows, a whole-number scale.
      const scene = trialScene(m, open, m === 's15' ? map : undefined);
      const k = Math.max(1, Math.floor(Math.min((cw - 8) / SCENE.w, (ch - 40) / SCENE.h)));
      const sx0 = Math.round(x + cw / 2 - (SCENE.w * k) / 2), sy0 = Math.round(y + 4 + (ch - 38 - SCENE.h * k) / 2);
      ctx.fillStyle = '#0d0b14';
      ctx.fillRect(sx0 - 1, sy0 - 1, SCENE.w * k + 2, SCENE.h * k + 2);
      ctx.drawImage(scene, sx0, sy0, SCENE.w * k, SCENE.h * k);
      if (sel) {
        ctx.fillStyle = '#feae34';
        ctx.fillRect(x + 3, y + ch - 12, cw - 6, 9);
        drawText(ctx, 'SELECTED', x + cw / 2, y + ch - 11, { align: 'center', color: '#3e2731', outline: null });
      }
      drawText(ctx, M.name.toUpperCase(), x + cw / 2, y + 52, { align: 'center', color: !open ? '#5a6988' : f || sel ? '#fee761' : '#c0cbdc' });
      // Under Survival the map's name in its colour (every map's is the same 15-minute night); under
      // Ranked, after its 'Endless', this hero's best time there, in amber. Both off the picture:
      // the time printed over its top edge ran across the blood moon's sky.
      const best = m === 'ranked' && open ? prof.ranked[hero] : 0;
      if (best) {
        const line = [`${M.sub} · {best ${fmtTime(best)}}`, `${M.sub} · {${fmtTime(best)}}`].find((s) => textWidth(s.replace(/[{}]/g, '')) <= cw - 6);
        drawRich(ctx, line || `{${fmtTime(best)}}`, x + cw / 2, y + 61, { align: 'center', color: '#8b9bb4', hi: '#feae34' });
      } else {
        const sub = !open ? 'LOCKED' : m === 's15' ? fitLine(MAPS[map].name, cw - 6) : M.sub;
        drawText(ctx, sub, x + cw / 2, y + 61, { align: 'center', color: !open ? '#5a6988' : m === 's15' ? MAPS[map].color : '#8b9bb4' });
      }
      // This hero's wins here, a star for each (any win, then Veteran, Elite, Nightmare), down the
      // margin left of the picture, each in its own place whether the ones before it are won or not;
      // in a row along the top, the third and fourth stood on the picture.
      if (open && m !== 'ranked') {
        const stars = featStars(prof, hero).filter((s) => s[3] === m), sx = Math.round((x + 1 + sx0) / 2 - 2.5);
        stars.forEach(([, col, got], i) => { if (got) drawText(ctx, '★', sx, y + 6 + i * 8, { color: col }); });
      }
      x += cw + 6;
    }
    const mode = app.choice.mode;
    // The first time Ranked is the trial chosen, a word that it is always Elite (the 27 October 2026
    // review, D10), said once and remembered with the settings (rankedNote).
    if (mode === 'ranked' && !app.settings.rankedNote) {
      app.settings.rankedNote = true;
      saveSettings(app.settings);
      this.dialog = new MenuDialog('Always Elite', ['Ranked is always played on Elite: the night at full strength, and no dawn ever comes.', wonElite(prof) ? 'Your best time with each hero is kept as a personal record.' : 'You have not won a night on Elite yet: Survival on Elite is the place to learn it first.']);
      ui.focus('detail_close');
      ui.lock(0.2);
    }
    // The Survival maps (data/maps.js; the owner's, 28 October 2026: the desert first, then the
    // frozen map, the forest and the demonic map, a flower meadow between), a row of tabs under the
    // trials while Survival is the trial chosen. As along the trials and the difficulties, moving
    // along it picks the map in focus where it is open, and the pointer's hover never does; up or
    // down into it comes back to the map shown; Enter goes on to the second step, a click picks it.
    // A map picked is remembered with the settings, never for only coming to the screen. A shut one
    // wears a padlock and, in focus, says what opens it (below). All under the row moves down by its
    // height.
    let focusMap = null;
    const row = mode === 's15' ? MAP_ROW : 0;
    if (row) {
      const n = MAP_LADDER.length, gap = 4, bw = Math.min(64, Math.floor((W - 24 - gap * (n - 1)) / n));
      const mx0 = Math.round(W / 2 - (n * bw + gap * (n - 1)) / 2), my = y + ch + 4;
      MAP_LADDER.forEach((M, i) => {
        const id = 'map_' + M.id, open = mapOpen(prof, M.id), on = map === M.id, mx = mx0 + i * (bw + gap);
        // Its short name, or its first three letters on a tab too narrow for it (a phone held upright).
        const label = textWidth(M.short) <= bw - 14 ? M.short : M.short.slice(0, 3);
        const activated = button(ctx, ui, id, mx, my, bw, 13, open ? label : '', { color: on ? '#fee761' : '#8b9bb4', on, disabled: !open, group: 'map', home: on });
        if (activated) { if (input.pressed('confirm')) goOn = true;else ui.focus('next'); }
        // ME-6: under an open map's tab, a pip for each difficulty, lit where a night has been won on
        // it (Normal gold, Veteran bronze, Elite silver, as the stars).
        if (open) for (let d = 0; d < 3; d++) {
          ctx.fillStyle = mapWonOn(prof, M.id, d) ? PIP_WON[d] : '#3a4466';
          ctx.fillRect(Math.round(mx + bw / 2 - 7) + d * 5, my + 14, 4, 2);
        }
        const f = ui.focused(id);
        if (f) focusMap = M.id;
        if ((activated || (f && ui.focusSource !== 'pointer')) && open && !on) {
          map = app.choice.map = app.settings.map = M.id;
          saveSettings(app.settings);
        }
        if (!open) {
          // The padlock, and the name beside it where both fit; in focus brighter, with the pointer at
          // it as at a button in focus (one that can't be pressed shows none of its own).
          const lw = textWidth(label), both = lw + 11 <= bw - 14, lx = Math.round(mx + bw / 2 - (both ? lw + 11 : 9) / 2);
          padlock(ctx, lx, my + 2, 1, f ? '#feae34' : '#5a6988', f ? '#fee761' : '#8b9bb4');
          if (both) drawText(ctx, label, lx + 11, my + 2, { color: f ? '#c0cbdc' : '#5d4a52' });
          if (f) pointer(ctx, mx - 2 + Math.round(Math.sin(ui.t * 8)), my + 6);
        }
      });
    }
    const tw = Math.min(W - 20, 360);
    // The focused trial's description, or what it takes to unlock it; under Survival the map's own
    // (data/maps.js desc), the one in focus on the row or else the one shown, or what opens a shut
    // one. Two lines kept for it, so nothing under it moves as the focus does; one where the map
    // row leaves a short screen no room for two (an 854 x 480 window's 427 x 240), cut short.
    const lockedFocus = focusMode && !canPlay(prof, focusMode, hero);
    const shutMap = !!focusMap && !mapOpen(prof, focusMap);
    const desc = shutMap ? `To unlock: ${lockReason(prof, 's15', hero, focusMap)}`
      : focusMap ? MAPS[focusMap].desc
      : lockedFocus ? `To unlock: ${lockReason(prof, focusMode, hero)}`
      : (focusMode || mode) === 's15' ? MAPS[map].desc : MODES[focusMode || mode].desc;
    // (rowDescN: the lines kept under the map row, which BEGIN's place keeps room for, below.)
    const rowDescN = H < 250 ? 1 : 2, descN = row ? rowDescN : 2, lines = wrapText(desc, tw);
    if (lines.length > descN) lines[descN - 1] = fitLine(lines.slice(descN - 1).join(' '), tw);
    lines.slice(0, descN).forEach((line, i) => drawText(ctx, line, W / 2, y + ch + 5 + row + i * 9, { align: 'center', color: shutMap || lockedFocus ? '#feae34' : '#c0cbdc' }));
    this.desc = desc; // what the slot tells (test/trial-maps.test.js reads it)
    const nextY = Math.min(H - 45, y + ch + row + 48);
    // Once a run has been played the second step opens on BEGIN, the difficulty chosen lit above it (as
    // back from a run: enter's again); a new save's on the difficulties, to choose one first.
    if (button(ctx, ui, 'next', Math.round(W / 2 - 64), nextY, 128, 16, 'NEXT · CHALLENGE', { color: '#fee761' }) || (goOn && !this.dialog)) {
      this.step = 'difficulty';
      ui.focus(mode === 'ranked' || prof.runs > 0 ? 'begin' : 'd_' + app.choice.diff);
      ui.lock(0.2);
    }
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true })) app.go('hero');
    keysHint(ctx, W, H);
    // Keep horizontal movement within the mode or map row.
    const items = ui.items;
    if (row && !ui.focusId?.startsWith('map_') && (input.pressed('left') || input.pressed('right')) && !input.pressed('up') && !input.pressed('down')) ui.items = items.filter(i => !i.id.startsWith('map_'));
    ui.end();ui.items = items;
    if (input.pressed('back')) app.go('hero');
  }

  drawDifficulty(ctx, W, H, dt, map) {
    const app = this.app, ui = app.ui, prof = app.store.profile, mode = app.choice.mode;
    drawText(ctx, '1  DESTINATION    ·    2  CHALLENGE', W / 2, 25, { align: 'center', color: '#fee761' });
    ui.begin(dt);
    const musicWasOpen = this.musicPicker.open, musicLock = ui.lockT, musicFocus = ui.focusId, musicSource = ui.focusSource;
    if (musicWasOpen) ui.lockT = Infinity;
    // The oaths' list, open, holds the screen as the music's does (OathPicker).
    const oathWasOpen = this.oathPicker.open && mode === 's15';
    if (oathWasOpen) ui.lockT = Infinity;
    const width = Math.min(360, W - 28), x = Math.round((W - width) / 2);
    panel(ctx, x, 44, width, 36, { rivets: false, fill: '#15131f' });
    drawText(ctx, `${MODES[mode].name} · ${HEROES[app.choice.hero].title}`, W / 2, 51, { align: 'center', color: '#ead4aa' });
    // Under Survival the map, and (ME-6) whether a night has been won on it on the difficulty chosen,
    // or what its first win there pays (FIRST_WIN), shortened, then left out, where it doesn't fit.
    let mapLine = mode === 's15' ? MAPS[map].name : MODES[mode].sub;
    if (mode === 's15') {
      const diff = app.choice.diff || 'easy', d = DIFFICULTIES.indexOf(diff), dn = [NORMAL, VETERAN, ELITE][d]?.name || '';
      const forms = mapWonOn(prof, map, d) ? [`${mapLine} · won on ${dn}`] : [`${mapLine} · {first win on ${dn}: +${FIRST_WIN[diff]} gold}`, `${mapLine} · {+${FIRST_WIN[diff]} first win}`];
      mapLine = forms.find((f) => textWidth(f.replace(/[{}]/g, '')) <= width - 8) || mapLine;
    }
    this.mapLine = mapLine; // what the line tells (test/trial-maps.test.js reads it)
    drawRich(ctx, mapLine, W / 2, 65, { align: 'center', color: mode === 's15' ? MAPS[map].color : '#8b9bb4', hi: '#fee761' });
    const diffs = [NORMAL, VETERAN, ELITE], ty = 96;
    if (mode === 'ranked') {
      drawText(ctx, 'ELITE · ENDLESS', W / 2, ty + 5, { align: 'center', color: '#fee761' });
      const best = prof.ranked[app.choice.hero] || 0;
      drawText(ctx, best ? `Personal best ${fmtTime(best)} · ${rankTitle(best)}` : 'Survive as long as you can', W / 2, ty + 22, { align: 'center', color: '#8b9bb4' });
    } else {
      const bw = Math.min(90, Math.floor((width - 12) / 3)), gap = 6, bx = Math.round((W - bw * 3 - gap * 2) / 2);
      diffs.forEach((d, i) => {
        const id = 'd_' + d.id, on = app.choice.diff === d.id;
        const activated = button(ctx, ui, id, bx + i * (bw + gap), ty, bw, 17, d.name.toUpperCase(), { on, color: on ? '#fee761' : '#8b9bb4', group: 'diff', home: on });
        // Until the save has won a night, where a new player starts (FH-9 of the 22 November 2026 review).
        if (d === NORMAL && totalWins(prof) === 0) drawText(ctx, 'START HERE', bx + i * (bw + gap) + bw / 2, ty - 10, { align: 'center', color: '#9ee562' });
        if ((activated || (ui.focused(id) && ui.focusSource !== 'pointer')) && !on) {
          app.choice.diff = app.settings.diff = d.id;saveSettings(app.settings);
        }
        if (activated) ui.focus('begin');
      });
      const elite = app.choice.diff === ELITE.id, nightmare = elite && app.choice.nightmare === true;
      const label = elite ? NIGHTMARE.name.toUpperCase() : `${NIGHTMARE.name.toUpperCase()} · ELITE ONLY`;
      const cw = checkboxWidth(label), boxX = Math.round(mode === 's15' && (W + cw) / 2 + 84 > W - 6 ? (W - cw - 84) / 2 : (W - cw) / 2);
      if (checkbox(ctx, ui, 'nightmare', boxX, ty + 24, label, nightmare, { color: '#f6757a', disabled: !elite })) {
        app.choice.nightmare = app.settings.nightmare = !nightmare;saveSettings(app.settings);
      }
      // In Survival the OATHS button stands to its right (G4, 21 November 2026), the box still centred
      // where both fit; on a narrow screen (a phone held upright) the pair is centred instead.
      if (mode === 's15') this.oathPicker.draw(ctx, ui, Math.min(W - 82, boxX + checkboxWidth(label) + 8), ty + 24, 76, app.choice.oaths || []);
      const d = diffs.find(d => d.id === app.choice.diff) || NORMAL;
      const lines = wrapText(d.desc, width - 8);
      lines.slice(0, 3).forEach((line, i) => drawText(ctx, line, W / 2, ty + 43 + i * 9, { align: 'center', color: '#8b9bb4' }));
      if (nightmare) drawText(ctx, fitLine(NIGHTMARE.desc, width - 8), W / 2, ty + 72, { align: 'center', color: '#f6757a' });
    }
    const controlsY = Math.min(H - 45, 186), musicW = Math.min(210, W - 140);
    const musicX = Math.round((W - musicW - 108) / 2), beginX = musicX + musicW + 8;
    this.musicPicker.draw(ctx, ui, { x: musicX, y: controlsY, w: musicW, h: 16 }, app.settings.combatMusic);
    if (button(ctx, ui, 'begin', beginX, controlsY, 100, 16, 'BEGIN', { color: '#fee761' })) {
      stopCombatMusicPreview();
      if (mode === 's15' && (app.choice.map ?? 'forest') !== map) app.choice.map = map;
      app.startRun();
    }
    const back = () => { this.step = 'destination';ui.focus('m_' + mode);ui.lock(0.2); };
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true })) back();
    keysHint(ctx, W, H);
    if (oathWasOpen) {
      ui.lockT = musicLock;ui.focusId = musicFocus;ui.focusSource = musicSource;
      ui.items.length = 0;
      this.oathPicker.drawMenu(ctx, ui, W, H, app.choice.oaths || [], prof.oh?.[app.choice.hero] || 0, (list) => {
        app.choice.oaths = app.settings.oaths = validOaths(list);
        saveSettings(app.settings);
      });
      ui.end();return;
    }
    if (this.musicPicker.open) {
      if (musicWasOpen) { ui.lockT = musicLock;ui.focusId = musicFocus;ui.focusSource = musicSource; }
      ui.items.length = 0;
      this.musicPicker.drawMenu(ctx, ui, W, H, app.settings.combatMusic, id => {
        app.settings.combatMusic = setCombatMusic(id);
        app.settings.musicTracks.battle = app.settings.combatMusic;
        saveSettings(app.settings);
      });
      ui.end();return;
    }
    if (mode !== 'ranked' && ui.lockT <= 0) {
      if (ui.focusId?.startsWith('d_') && input.pressed('down')) ui.focus('nightmare');
      else if (ui.focusId === 'nightmare' && input.pressed('down')) ui.focus('begin');
      else if (ui.focusId === 'nightmare' && input.pressed('up')) ui.focus('d_' + app.choice.diff);
      else if (ui.focusId === 'oaths' && input.pressed('down')) ui.focus('begin');
      else if (ui.focusId === 'oaths' && input.pressed('up')) ui.focus('d_' + app.choice.diff);
      else if (ui.focusId === 'begin' && input.pressed('up')) ui.focus('nightmare');
      // Sideways on the Nightmare line stays on it (Left from OATHS fell onto ELITE, and the
      // difficulty in focus is the one picked): the box to OATHS and back, else nowhere.
      if (ui.focusId === 'nightmare' || ui.focusId === 'oaths') {
        const onBox = ui.focusId === 'nightmare';
        if (mode === 's15' && input.pressed(onBox ? 'right' : 'left')) ui.focus(onBox ? 'oaths' : 'nightmare');
        else ui.take('left', 'right');
      }
    }
    if (ui.focusId === 'begin' && (input.pressed('left') || input.pressed('right')) && !input.pressed('up') && !input.pressed('down')) ui.focus('combat_music');
    ui.end();
    if (input.pressed('back')) back();
  }

}

// ----------------------------------------------------------------- armory --

// A change made, but not one this browser kept (store.kept: a full localStorage, as on itch.io,
// where every game shares one): said, as the hero screen's transfer says it, not a silent loss.
const unkept = (app) => (app.store.kept === false ? 'This browser could not save the change.' : null);

const UPGRADE_GROUPS = [
  ['power', 'POWER', ['might', 'haste', 'reach', 'endurance', 'velocity', 'echo']],
  ['survival', 'SURVIVAL', ['armor', 'vitality', 'recovery', 'swiftness', 'revival', 'phoenix']],
  ['preparation', 'PREPARATION', ['arsenal', 'reliquary', 'magnet', 'fortune', 'wisdom', 'greed', 'reroll', 'banish']],
];
// The list's rows: each group's heading (a row of its own, never in focus) over its upgrades.
const UPGRADE_ROWS = UPGRADE_GROUPS.flatMap(([, label, ids]) => [{ head: label }, ...ids]);
const ALL_RANKS = UPGRADES.reduce((n, u) => n + u.max, 0);
// A row's price (MX-9, ME-3 and FH-6 of the 22 November 2026 review: the list showed none, so the
// gold's reach was learned a row at a time): its next rank's, and whether the gold in hand buys it.
// None maxed, shut, or in the debug build (its ranks are free). The BUY button's own sum.
export function armoryRowPrice(p, id) {
  const u = UPGRADES.find((x) => x.id === id), rank = p.up?.[id] || 0;
  if (DEBUG || rank >= u.max || !upgradeOpen(p, u)) return null;
  const cost = upgradeCost(id, rank);
  return { cost, can: (p.gold || 0) >= cost };
}
// The row the Armory opens on when nothing asks for one: Might while the gold buys it or buys
// nothing; else the cheapest rank it buys (ties in the list's order), not a greyed BUY.
export function armoryStartRow(p) {
  let best = null;
  for (const id of UPGRADE_GROUPS.flatMap((g) => g[2])) {
    const price = armoryRowPrice(p, id);
    if (!price?.can) continue;
    if (id === 'might') return id;
    if (!best || price.cost < best.cost) best = { id, cost: price.cost };
  }
  return best?.id || 'might';
}
export function upgradeEffect(p, id) {
  if (id === 'phoenix') return p.up.phoenix ? 'Relic available' : 'Relic unavailable';
  const key = { vitality: 'maxHp', recovery: 'regen', haste: 'cooldown', reach: 'area', swiftness: 'speed', fortune: 'luck', wisdom: 'growth', arsenal: 'weaponSlots', reliquary: 'relicSlots', endurance: 'duration', velocity: 'projSpeed', echo: 'amount' }[id] || id;
  const n = metaBonuses(p)[key];
  if (['armor', 'recovery', 'arsenal', 'reliquary', 'reroll', 'banish', 'echo', 'revival'].includes(id)) return String(Math.round(n * 10) / 10);
  const pct = Math.round((n - 1) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}
export class ArmoryScreen {
  enter(app, { focus, back } = {}) {
    const group = UPGRADE_GROUPS.find(([, , ids]) => ids.includes(focus));
    this.app = app;this.selected = group ? focus : DEBUG || !app.store?.profile ? 'might' : armoryStartRow(app.store.profile);this.busy = false;this.scroll = 0;this.seen = null;this.drag = null;this.back = back === 'hero' ? 'hero' : 'title';
    this.bought = null; // the rank just bought, for its beat (armory-fx.js)
    app.ui.lock(0.2);app.ui.focusId = 'u_' + this.selected;playMusic('title');
  }
  buy(u) {
    this.selected = u.id;
    if (this.busy) return;
    const app = this.app, p = app.store.profile, rank = p.up[u.id] || 0;
    if (!DEBUG && (rank >= u.max || !upgradeOpen(p, u) || p.gold < upgradeCost(u.id, rank))) return;
    this.busy = true;this.message = null;
    const cost = upgradeCost(u.id, rank), was = upgradeEffect(p, u.id), from = shownGold(this.bought, p.gold);
    // One activation buys one rank. The current row and scroll position stay put while saving.
    // A rank bought has its beat (armory-fx.js): the gold count's thunk under the coin's chime, a
    // step higher each rank, and the milestone's fanfare for the last; nothing waits on it.
    Promise.resolve().then(() => DEBUG ? app.store.setUpgrades({ [u.id]: rank >= u.max ? 0 : rank + 1 }) : app.store.buy(u.id))
      .then(ok => {
        if (!ok) { this.message = 'Purchase failed. Please try again.';return; }
        const now = app.store.profile.up?.[u.id] || 0;
        if (now > rank) {
          this.bought = { id: u.id, t: 0, rank: now, max: u.max, cost: DEBUG ? 0 : cost, from, was };
          sfx('thunk');sfx('coin', { pitch: buyPitch(now) });
          if (now >= u.max) sfx('milestone');
        } else sfx('select');
        this.message = unkept(app);
      })
      .catch(() => { this.message = 'Purchase failed. Please try again.'; })
      .finally(() => { this.busy = false; });
  }
  // Back where it was opened from: the title, onto UPGRADES; or, from a run's results, the hero screen with PLAY in focus.
  exit() { this.app.go(this.back, this.back === 'hero' ? { again: true } : { focus: 'armory' }); }
  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui, p = app.store.profile;
    if (this.bought && (this.bought.t += dt) > BUY_FX.life) this.bought = null;
    const soft = app.settings?.softFlash === true;
    app.scene.draw(ctx, W, H, dt, { campfire: false });dim(ctx, W, H, 0.65);
    header(ctx, W, 'The Armory');goldTag(ctx, app, W - 6, 9, 'right', shownGold(this.bought, p.gold));
    if (this.dialog) {
      const action = this.dialog.draw(ctx, ui, W, H, dt);
      if (action === 'refund' && !this.busy) { this.busy = true;this.bought = null;Promise.resolve(app.store.refund()).then(() => { this.message = unkept(app); }).catch(() => { this.message = 'Refund failed. Please try again.'; }).finally(() => { this.busy = false; }); }
      if (action) { this.dialog = null;ui.focus('u_' + this.selected);ui.lock(0.2); }
      return;
    }
    ui.begin(dt);
    // With the ranks owned of all there are (98): how far the Armory has come.
    const owned = UPGRADES.reduce((n, u) => n + Math.min(p.up[u.id] || 0, u.max), 0);
    drawText(ctx, fitLine(`Permanent upgrades · all heroes · ${owned}/${ALL_RANKS} ranks`, W - 12), W / 2, 26, { align: 'center', color: '#8b9bb4' });
    const ids = UPGRADE_GROUPS.flatMap(g => g[2]), rows = UPGRADE_ROWS;
    // The list's rows 20 high, so the small frame's inner lines (ui.js panel) clear every 16-pixel
    // icon (19 high, the icons crossed them); its window a whole number of rows, and every place
    // it scrolls to a row's edge, so no row shows cut through its middle.
    const step = 22, width = Math.min(W - 24, 540), x = Math.round((W - width) / 2), top = 43, height = Math.floor((H - top - 34) / step) * step;
    const listW = Math.min(190, Math.floor(width * 0.46)), gap = 10, detailX = x + listW + gap, detailW = width - listW - gap;
    const detailH = Math.min(height, detailW < 150 ? 200 : 170);
    // The groups' headings are rows of the list too, never in focus: the arrows walk the upgrades.
    const most = Math.max(0, rows.length * step - height), m = input.mouse;
    const focused = ids.findIndex(id => ui.focusId === 'u_' + id);
    if (focused >= 0 && ui.focusId !== this.seen) {
      // The row in view, and the heading over a group's first with it where the window has room.
      const r = rows.indexOf(ids[focused]);
      this.scroll = clamp(this.scroll, r * step + step - height, (rows[r - 1].head ? r - 1 : r) * step);
      this.selected = ids[focused];
    }
    if (m.wheel) this.scroll += Math.sign(m.wheel) * step * 2;
    if (m.down && !this.drag && m.x >= x && m.x < x + listW && m.y >= top && m.y < top + height) this.drag = { y: m.y, from: this.scroll, moved: false };
    let dragged = false;
    if (this.drag) {
      if (Math.abs(m.y - this.drag.y) > 4) this.drag.moved = true;
      if (this.drag.moved) { this.scroll = this.drag.from - (m.y - this.drag.y);dragged = true; }
      if (!m.down) { if (this.drag.moved) { m.clicked = false;this.scroll = Math.round(this.scroll / step) * step; }this.drag = null; }
    }
    this.scroll = clamp(this.scroll, 0, most);
    ctx.save();ctx.beginPath();ctx.rect(x - 3, top, listW + 6, height);ctx.clip();
    // Each row: its price at the right, gold where the gold in hand buys it, a padlock while shut;
    // right of the price its rank count, but on a list too narrow for both (a phone held upright) the
    // price alone, the count only where no price stands (the panel says the rank). Names never cut
    // for it: the longest is 60 wide, the name's room at least 62.
    const wide = listW >= 157, edge = x + listW - 5, coin = SPR.h_coin.frames[0].c;
    rows.forEach((id, r) => {
      const cy = top + r * step - this.scroll;
      if (id.head) {
        const hw = textWidth(id.head);
        drawText(ctx, id.head, x + 4, cy + 9, { color: '#8b9bb4' });
        ctx.fillStyle = '#3a4466';ctx.fillRect(x + 8 + hw, cy + 13, listW - 12 - hw, 1);
        return;
      }
      const u = UPGRADES.find(u => u.id === id), rank = p.up[id] || 0, open = upgradeOpen(p, u), maxed = rank >= u.max, f = ui.focused('u_' + id);
      // On a touch screen a tap shows a row and BUY buys it: there is no hover to look first.
      if (ui.item('u_' + id, x, cy, listW, step - 2, { noMouse: dragged || m.y < top || m.y >= top + height, disabled: this.busy || (!DEBUG && (maxed || !open || p.gold < upgradeCost(id, rank))) })) { if (input.device === 'touch') this.selected = id;else this.buy(u); }
      if (ui.focused('u_' + id)) this.selected = id;
      panel(ctx, x, cy, listW, step - 2, { rivets: false, fill: f ? '#241b2c' : '#15131f', trim: f ? ['#fee761', '#be4a2f'] : ['#3a4466', '#262b44'] });
      rowWash(ctx, this.bought, id, x, cy, listW, step - 2, soft);
      ctx.drawImage(SPR[UP_ICONS[id]].frames[0].c, x + 3, cy + 2);
      const price = armoryRowPrice(p, id), count = wide || (!price && open), n = `${rank}/${u.max}`;
      const right = wide ? edge - 31 : edge;
      let left = count && !wide ? edge - textWidth(n) : right;
      if (price) {
        const s = String(price.cost);
        left = right - textWidth(s) - 10;
        ctx.globalAlpha = price.can ? 1 : 0.45;ctx.drawImage(coin, left, cy + 5);ctx.globalAlpha = 1;
        drawText(ctx, s, right, cy + 6, { align: 'right', color: price.can ? ['#fff3a8', '#fee761', '#feae34'] : '#5a6988' });
      } else if (!open) {
        left = right - 9;
        padlock(ctx, left, cy + 5);
      }
      drawText(ctx, fitLine(u.name, left - 4 - (x + 22)), x + 22, cy + 6, { color: !open ? '#5a6988' : f ? '#fee761' : '#ead4aa' });
      if (count && !rowStamp(ctx, this.bought, id, n, edge, cy)) drawText(ctx, n, edge, cy + 6, { align: 'right', color: maxed ? '#9ee562' : '#8b9bb4' });
    });
    ctx.restore();
    if (most) {
      const thumb = Math.max(12, height * height / (rows.length * step));
      ctx.fillStyle = '#262b44';ctx.fillRect(x + listW + 3, top, 2, height);
      ctx.fillStyle = '#8b9bb4';ctx.fillRect(x + listW + 3, top + (height - thumb) * this.scroll / most, 2, thumb);
    }
    const selected = UPGRADES.find(u => u.id === this.selected), rank = p.up[selected.id] || 0, open = upgradeOpen(p, selected), maxed = rank >= selected.max;
    const cost = upgradeCost(selected.id, rank);
    panel(ctx, detailX, top, detailW, detailH, { rivets: false, fill: '#15131f' });
    // As the Codex's panel tells of its entry: the upgrade's icon three times over at its left
    // where there is room, its name in the gold gothic of the Codex's plate (the plain yellow line
    // made the two sibling panels look like two skins), then what it gives.
    const big = detailW >= 200, tx = detailX + (big ? 65 : 9), tw = detailW - (big ? 74 : 18);
    // The icon pops about its middle as a rank is bought (iconScale).
    const pop = iconScale(this.bought, selected.id);
    if (big) { ctx.save();ctx.translate(detailX + 33 - 8 * pop, top + 34 - 8 * pop);ctx.scale(pop, pop);ctx.drawImage(SPR[UP_ICONS[selected.id]].frames[0].c, 0, 0);ctx.restore(); }
    let dy = top + 10;
    drawText(ctx, selected.name, tx, dy - 2, { color: ['#fff6c2', '#fee761', '#feae34', '#d77643'], font: 'gothic' });
    dy += 17;
    for (const [text, color] of [[selected.desc, '#c0cbdc'], [`Rank ${rank}/${selected.max}`, '#ead4aa'], currentLine(this.bought, selected.id, upgradeEffect(p, selected.id)), [!open ? shortNeed(needText(PROGRESS.locks.find(l => l.id === selected.lock))) : maxed ? 'Fully upgraded' : `Next: ${upgradeEffect({ ...p, up: { ...p.up, [selected.id]: rank + 1 } }, selected.id)}`, maxed ? '#9ee562' : '#feae34']]) {
      for (const line of wrapText(text, tw)) { if (dy < top + detailH - 37) drawText(ctx, line, tx, dy, { color });dy += 9; }
      dy += 7;
    }
    // Its ranks as pips, the one just bought lit, where the panel has room under the lines.
    if (dy + 5 < top + detailH - 37) rankPips(ctx, tx, dy - 2, rank, selected.max, this.bought, selected.id, soft);
    const canBuy = !this.busy && (DEBUG || (!maxed && open && p.gold >= cost));
    const buyLabel = this.busy ? 'SAVING...' : DEBUG ? (maxed ? 'CLEAR RANKS' : 'ADD RANK - FREE') : maxed ? 'FULLY UPGRADED' : !open ? 'LOCKED' : `BUY - ${cost} G`;
    if (button(ctx, ui, 'buy_upgrade', detailX + 8, top + detailH - 24, detailW - 16, 16, buyLabel, { color: '#fee761', disabled: !canBuy })) this.buy(selected);
    if (top + detailH + 20 < H - 34) {
      const hint = input.device === 'touch' ? 'Tap an upgrade, then BUY' : input.device === 'pad' ? `${padKey('A')} buys one rank` : 'ENTER or click buys one rank';
      wrapText(hint, detailW - 16).forEach((line, i) => drawText(ctx, line, detailX + detailW / 2, top + detailH + 9 + i * 9, { align: 'center', color: '#8b9bb4' }));
    }
    if (this.bought) {
      const tagCoin = W - 6 - textWidth(fmtNum(shownGold(this.bought, p.gold))) - 9;
      drawBuyFx(ctx, this.bought, { tagX: W - 6, tagY: 9, fromX: tagCoin, fromY: 12, toX: big ? detailX + 33 : detailX + detailW / 2, toY: big ? top + 34 : top + 14, stampX: detailX + detailW / 2, stampY: Math.round((Math.min(dy + 6, top + detailH - 37) + top + detailH - 24) / 2) });
    }

    this.seen = ui.focusId;
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true })) this.exit();
    // The keys, between BACK and REFUND ALL where both leave them room (the debug build's MAX ALL stands there).
    if (!DEBUG && W >= 400) keysHint(ctx, W, H, 'ARROWS move · ENTER buy · ESC back');
    if (this.message) drawText(ctx, this.message, W / 2, H - 34, { align: 'center', color: '#f6757a' });
    if (button(ctx, ui, DEBUG ? 'clearall' : 'refund', W - 98, H - 20, 90, 13, DEBUG ? 'CLEAR ALL' : 'REFUND ALL', { disabled: this.busy || !Object.values(p.up).some(Boolean) })) {
      if (DEBUG) app.store.setUpgrades(Object.fromEntries(UPGRADES.map(u => [u.id, 0])));
      else { this.dialog = new MenuDialog('Refund upgrades?', ['Return all purchased ranks to gold.', 'This removes their bonuses from future runs. You can buy them again.'], [{ id: 'refund', label: 'REFUND ALL UPGRADES' }]);ui.focus('detail_close');ui.lock(0.2); }
    }
    if (DEBUG && button(ctx, ui, 'maxall', Math.round(W / 2 - 40), H - 20, 80, 13, 'MAX ALL')) app.store.setUpgrades(Object.fromEntries(UPGRADES.map(u => [u.id, u.max])));
    if (ui.lockT <= 0) {
      const at = ids.findIndex(id => ui.focusId === 'u_' + id);
      if (at >= 0) {
        ui.take('up', 'down', 'left', 'right');
        const dir = input.pressed('down') - input.pressed('up');
        if (dir) { ui.focus(at === ids.length - 1 && dir > 0 ? 'back' : 'u_' + ids[clamp(at + dir, 0, ids.length - 1)]);ui.focusSource = 'keys'; }
        if (input.pressed('right') && canBuy) ui.focus('buy_upgrade');
      } else if (ui.focusId === 'buy_upgrade') {
        ui.take('up', 'down', 'left', 'right');
        if (input.pressed('left')) ui.focus('u_' + this.selected);
      } else if (input.pressed('up')) {
        ui.take('up');ui.focus('u_' + this.selected);
      }
    }
    ui.end();if (input.pressed('back')) this.exit();
  }
}

// ------------------------------------------------------------------ codex --

// The collection in three tabs, four tiles to a row and a short panel under them (the owner's, 27
// October 2026: the screen filled, easy to find one's way about): WEAPONS, with the exclusion slots
// last, RELICS and owned heroes' ULTIMATES, each tab telling how many are open. All within reach of
// the keys: the arrows walk the grid and it scrolls to follow, up off its top row onto the tabs; Q
// and E (a pad's shoulders) the tab before or after from anywhere; Page Up and Page Down a
// screenful at a time; the tile in focus is told in full in the panel under the grid, no window to
// open; Enter on an open weapon is a switch, out of runs or back in; Escape goes back to the title,
// onto CODEX. The wheel and a touch drag scroll it too.
export const CODEX_TILE = { min: 112, max: 152, h: 44, gap: 6, top: 54, foot: 30, detail: 88 };
export const CODEX_TABS = [['weapon', 'WEAPONS'], ['relic', 'RELICS'], ['ult', 'ULTIMATES']];
let codexLastTab = 'weapon'; // the tab the Codex opens on: the one last left

export function menuEntries(profile) {
  const entries = codexEntries(profile), hidden = entries.filter(e => e.hidden);
  // One discovery card replaces a wall of identical mystery requirements.
  const visible = entries.filter(e => !e.hidden || e === hidden[0]).map(e => e === hidden[0] ? { ...e, hiddenCount: hidden.length } : e);
  return ['feature', 'weapon', 'relic', 'ult'].flatMap(type => visible.filter(e => e.type === type));
}

// One tab's tiles, in menuEntries' order: the weapons' with the exclusion slots after them.
export function codexTab(profile, tab) {
  const all = menuEntries(profile);
  return [...all.filter((e) => e.type === tab), ...(tab === 'weapon' ? all.filter((e) => e.type === 'feature') : [])];
}
const tabOf = (e) => (e.type === 'feature' ? 'weapon' : e.type);
const tileId = (e) => `cx_${e.type}_${e.id}`;

// One horizontal browsing row, with a fixed detail panel beneath it. The row holds whole tiles
// (cols of them, as wide as fill it), so that every place it scrolls to (a tile at a time, by the
// keys, the wheel or a drag let go) shows them whole: a tile cut at the row's edge left slivers of
// its frame and icon there. The panel is as wide as the row.
export function codexLayout(W, H, n) {
  const C = CODEX_TILE, room = Math.min(620, W - 32);
  let cols = Math.max(1, Math.ceil((room + C.gap) / (C.max + C.gap)));
  if (cols > 1 && Math.floor((room - (cols - 1) * C.gap) / cols) < C.min) cols--;
  const cw = Math.min(C.max, Math.floor((room - (cols - 1) * C.gap) / cols));
  const step = cw + C.gap, gw = cols * step - C.gap, most = Math.max(0, n * step - C.gap - gw);
  return { cols, rows: 1, total: n, cw, ch: C.h, step, view: gw, most, gw,
    detail: Math.max(60, Math.min(180, H - C.top - C.h - C.foot - 34)), x0: Math.round((W - gw) / 2), y0: C.top };
}

const tileName = (e) => e.hiddenCount ? `${e.hiddenCount} hidden weapons` : codexName(e);
const slotsText = (used, level) => `${used} of ${level} exclusion slot${level === 1 ? '' : 's'} in use`;

// Whether Enter (or a click) on an entry switches it: an open weapon, back into runs, or out of
// them while an exclusion slot is free and it is not the last a run would offer (lastInPlay).
export function codexSwitchable(e, prof) {
  return e.type === 'weapon' && e.open && (e.home || ((prof.home?.length || 0) < exclusionState(prof).level && !lastInPlay(prof, e.id)));
}

// What the panel under the grid tells of an entry: what it does; shut, what opens it and how far
// along; an open weapon, whether runs offer it and the exclusion slots.
export function codexDetail(e, prof) {
  const lines = [codexDescription(e)];
  const reacts = codexReaction(e);
  if (reacts) lines.push({ text: reacts, color: '#2ce8f5' });
  const slots = exclusionState(prof), used = prof.home?.length || 0;
  if (e.type === 'feature') {
    const next = e.next ? ` · next slot at ${fmtNum(e.next)}` : '';
    lines.push({ text: `${slotsText(used, slots.level)} · ${fmtNum(prof.effort || 0)} kills counted${next}`, color: '#fee761' });
    lines.push({ text: EFFORT_NOTE, color: '#8b9bb4' });
  } else if (!e.open && !e.hidden) {
    lines.push({ text: [shortNeed(e.need), codexRecord(e)].filter(Boolean).join(' · '), color: '#feae34' });
    if (PROGRESS.locks.find((l) => l.type === e.type && l.id === e.id)?.need === 'kills') lines.push({ text: EFFORT_NOTE, color: '#8b9bb4' });
  }
  const recipe = evolutionRecipe(e, prof);
  if (recipe) lines.push({ text: recipe, color: '#fee761' });
  if (e.type === 'relic' && e.open) lines.push(`${PASSIVES[e.id].max} ranks · bonuses apply during a run`);
  if (e.type === 'weapon' && e.open) {
    if (e.home) lines.push({ text: `Excluded: never offered in runs · ${slotsText(used, slots.level)}`, color: '#f6757a' });
    else if (lastInPlay(prof, e.id)) lines.push({ text: 'Offered in runs · the last weapon a run offers stays in', color: '#feae34' });
    else if (used < slots.level) lines.push({ text: `Offered in runs · ${slotsText(used, slots.level)}`, color: '#9ee562' });
    else {
      const more = slots.next ? ` · ${slots.level ? 'another' : 'one'} at ${fmtNum(slots.next)} kills counted as on Veteran` : '';
      lines.push({ text: `Offered in runs · ${slots.level ? 'every exclusion slot in use' : 'no exclusion slot yet'}${more}`, color: '#feae34' });
    }
  }
  // Its fusion (WB-8), last: on a short panel it is the line cut.
  const fuses = fusionRecipe(e);
  if (fuses) lines.push({ text: fuses, color: '#fee761' });
  return lines;
}

export class CodexScreen {
  enter(app, params = {}) {
    this.app = app;
    this.back = params.back || 'title';
    this.scroll = 0; // horizontal pixels, easing to want
    this.want = 0;
    this.drag = null; // a press in the grid: where it began, and whether it has become a drag
    this.seen = null; // the focus last frame: a new one by the keys is scrolled into view
    this.shown = null; // the tile the panel tells of: the last in focus, kept while BACK has it
    this.tab = codexLastTab;
    // The seen list as the Codex opened (no NEW marks without one), and the new tiles shown in full
    // since: seen, once the Codex is left (exit; the review's C5, 28 October 2026).
    this.fresh = seenBox.read();
    this.looked = new Set();
    app.ui.lock(0.2);
    app.ui.focusId = tileId(codexTab(app.store.profile, this.tab)[0]);
  }

  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui, prof = app.store.profile;
    app.scene.draw(ctx, W, H, dt, { campfire: false });
    dim(ctx, W, H, 0.6);
    header(ctx, W, 'The Codex');
    ui.begin(dt);
    // A tile of another tab put in focus from outside: its tab shown.
    const held = menuEntries(prof).find((e) => ui.focusId === tileId(e));
    if (held) this.setTab(tabOf(held));
    this.tabKeys(prof);
    this.tabs(ctx, ui, W, prof);
    const list = codexTab(prof, this.tab);
    const L = codexLayout(W, H, list.length);
    this.page(list, L);
    this.scrollGrid(L, dt);
    // The focus moved onto a tile by the keys or a pad: brought into view.
    const at = list.findIndex((e) => ui.focusId === tileId(e));
    if (ui.focusId !== this.seen) this.message = null;
    if (at >= 0 && ui.focusId !== this.seen) {
      const left = at * L.step;
      if (left < this.want) this.want = left;
      else if (left + L.cw > this.want + L.view) this.want = left + L.cw - L.view;
      this.want = clamp(this.want, 0, L.most);
    }
    const m = input.mouse, out = m.x < L.x0 || m.x >= L.x0 + L.view || m.y < L.y0 || m.y >= L.y0 + L.ch || !!this.drag?.moved;
    ctx.save();ctx.beginPath();ctx.rect(L.x0, L.y0, L.view, L.ch);ctx.clip();
    list.forEach((e, i) => {
      const x = Math.round(L.x0 + i * L.step - this.scroll), y = L.y0, fid = tileId(e);
      if (ui.item(fid, x, y, L.cw, L.ch, { noMouse: out, disabled: !codexSwitchable(e, prof) })) this.toggle(e);
      const f = ui.focused(fid);
      if (f) this.shown = fid;
      if (x + L.cw >= L.x0 && x <= L.x0 + L.view) this.tile(ctx, e, x, y, L.cw, L.ch, f);
      if (x >= L.x0 && x + L.cw <= L.x0 + L.view && isNewEntry(e, this.fresh)) this.looked.add(seenKey(e));
    });
    ctx.restore();
    if (L.most > 0) {
      const whole = L.view + L.most, bw = Math.max(16, Math.round(L.view * L.view / whole));
      ctx.fillStyle = '#262b44';ctx.fillRect(L.x0, L.y0 + L.ch + 5, L.view, 2);
      ctx.fillStyle = '#8b9bb4';ctx.fillRect(L.x0 + Math.round((L.view - bw) * this.scroll / L.most), L.y0 + L.ch + 5, bw, 2);
    }
    const shown = list.find(e => tileId(e) === this.shown) || list[0];
    if (shown) this.drawDetail(ctx, shown, L.x0, L.y0 + L.ch + 34, L.gw, L.detail);
    const shownIndex = Math.max(0, list.indexOf(shown));
    drawText(ctx, `${shownIndex + 1} / ${list.length} · SCROLL TO BROWSE`, W / 2, L.y0 + L.ch + 11, { align: 'center', color: '#8b9bb4' });
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true })) this.exit();
    const weapon = at >= 0 && list[at].type === 'weapon' && list[at].open;
    keysHint(ctx, W, H, `ARROWS move · Q/E tabs · ${weapon ? `ENTER ${list[at].home ? 'include' : 'exclude'} · ` : ''}ESC back`);
    if (at >= 0 && ui.lockT <= 0) {
      const dir = input.pressed('right') - input.pressed('left');
      if (dir) { ui.take('left', 'right');ui.focus(tileId(list[clamp(at + dir, 0, list.length - 1)])); }
      if (input.pressed('up')) { ui.take('up');ui.focus('ct_' + this.tab); }
      if (input.pressed('down')) { ui.take('down');ui.focus('back'); }
    }
    ui.end();
    this.seen = ui.focusId;
    if (input.pressed('back')) this.exit();
  }

  exit() {
    seenBox.add('codex', this.looked || []);
    codexLastTab = this.tab;
    this.app.go(this.back, this.back === 'title' ? { focus: 'codex' } : {});
  }

  // Another tab: its grid from the top, its panel on its first tile.
  setTab(tab) {
    if (tab === this.tab) return;
    this.tab = tab;
    this.scroll = this.want = 0;
    this.shown = null;
  }

  // The tabs over the grid, each with how many of its kind are open (the hidden weapons among the
  // shut). A click picks one; so does the focus brought onto one by the keys, and up or down into
  // the row lands on the one shown.
  tabs(ctx, ui, W, prof) {
    const all = codexEntries(prof);
    const tw = Math.min(104, Math.floor((W - 32) / 3)), tx = Math.round((W - 3 * tw - 8) / 2);
    CODEX_TABS.forEach(([id, label], i) => {
      const of = all.filter((e) => e.type === id), bid = `ct_${id}`, on = this.tab === id;
      const text = `${label} ${of.filter((e) => e.open).length}/${of.length}`;
      if (button(ctx, ui, bid, tx + i * (tw + 4), 25, tw, 14, text, { on, group: 'codex_tabs', home: on })) this.setTab(id);
      if (ui.focused(bid) && ui.focusSource !== 'pointer') this.setTab(id);
      // A NEW mark while the tab holds a new entry not yet shown in full.
      if (all.some((e) => tabOf(e) === id && isNewEntry(e, this.fresh) && !this.looked.has(seenKey(e)))) newDot(ctx, tx + i * (tw + 4) + tw - 9, 30);
    });
  }

  // Q and E (a pad's shoulders): the tab before or after, round and round; the focus goes with it,
  // onto the new tab's button from the tabs, onto its first tile from the grid.
  tabKeys(prof) {
    const ui = this.app.ui, dir = input.pressed('tabNext') - input.pressed('tabPrev');
    if (!dir || ui.lockT > 0) return;
    const i = CODEX_TABS.findIndex(([id]) => id === this.tab);
    const to = CODEX_TABS[(i + dir + CODEX_TABS.length) % CODEX_TABS.length][0];
    const first = codexTab(prof, to)[0];
    const onTabs = ui.focusId?.startsWith('ct_') || !first;
    this.setTab(to);
    ui.focusId = onTabs ? `ct_${to}` : tileId(first);
    ui.focusSource = 'keys';
    sfx('ui');
  }

  // Enter, Space or a click on an open weapon: out of runs, or back in (codexSwitchable; on any
  // other tile the UI denies it).
  toggle(e) {
    if (this.busy) return;
    this.busy = true;
    const failed = () => { this.message = 'Could not save weapon choice. Try again.'; };
    this.app.store.setHome(e.id, !e.home).then((ok) => { if (!ok) failed();else this.message = unkept(this.app); }).catch(failed).finally(() => { this.busy = false; });
  }

  // Page Up and Page Down: the focus a screenful of rows up or down the grid (the grid follows it).
  page(list, L) {
    const ui = this.app.ui, dir = input.pressed('pageDown') - input.pressed('pageUp');
    if (!dir || ui.lockT > 0) return;
    const at = list.findIndex((e) => ui.focusId === tileId(e));
    const to = clamp(at < 0 ? 0 : at + dir * L.rows * L.cols, 0, list.length - 1);
    if (to === at || !list.length) return;
    ui.focusId = tileId(list[to]);
    ui.focusSource = 'keys';
    sfx('ui');
  }

  // The panel under the grid: the entry's name on its plate, its icon three times over at its left
  // where the panel has room (the tile's 16 pixels alone left the panel a box of a line or two),
  // then all codexDetail tells of it, the lines past its room cut short; a failed save first, in
  // red. The hidden weapons' card has no icon to show.
  drawDetail(ctx, e, x, y, w, h) {
    panel(ctx, x, y, w, h, { title: tileName(e), fill: '#15131f', rivets: false });
    const big = w >= 300 && h >= 64 && !e.hidden, tx = x + (big ? 68 : 10), tw = w - (big ? 78 : 20);
    if (big) { ctx.save();ctx.translate(x + 10, y + 12);ctx.scale(3, 3);codexIcon(ctx, e, 0, 0);ctx.restore(); }
    const lines = codexDetail(e, this.app.store.profile);
    if (this.message) lines.unshift({ text: this.message, color: '#f6757a' });
    const rows = lines.flatMap((l) => {
      const o = typeof l === 'string' ? { text: l } : l;
      return wrapText(o.text, tw).map((text) => ({ text, color: o.color || '#c0cbdc' }));
    });
    const room = Math.floor((h - 16) / 9);
    if (rows.length > room) rows[room - 1].text = fitLine(rows[room - 1].text + '…', tw);
    rows.slice(0, room).forEach((r, i) => drawRich(ctx, r.text, tx, y + 11 + i * 9, { color: r.color, hi: '#fee761' }));
  }

  // The wheel moves one card; dragging the row scrolls without activating a weapon.
  scrollGrid(L, dt) {
    const m = input.mouse;
    if (m.wheel) this.want += Math.sign(m.wheel) * L.step;
    if (m.down && !this.drag && m.x >= L.x0 && m.x < L.x0 + L.view && m.y >= L.y0 && m.y < L.y0 + L.ch) this.drag = { x: m.x, from: this.want, moved: false };
    if (this.drag) {
      if (Math.abs(m.x - this.drag.x) > 4) this.drag.moved = true;
      if (this.drag.moved) this.want = this.scroll = clamp(this.drag.from - (m.x - this.drag.x), 0, L.most);
      if (!m.down) {
        // Let go, it eases on to the nearest tile's edge: whole tiles in the row (codexLayout).
        if (this.drag.moved) { m.clicked = false;this.want = Math.round(this.want / L.step) * L.step; }
        this.drag = null;
      }
    }
    this.want = clamp(this.want, 0, L.most);
    this.scroll += (this.want - this.scroll) * Math.min(1, dt * 14);
    if (Math.abs(this.want - this.scroll) < 0.5) this.scroll = this.want;
  }

  // One entry's tile: its icon and name; under them, in up to two lines, shut, what opens it over a
  // bar of how far the records have come; open, what it does. An open weapon has its switch in the
  // top corner: on while runs offer it.
  tile(ctx, e, x, y, w, h, f) {
    const open = e.open, sw = e.type === 'weapon' && open;
    panel(ctx, x, y, w, h, { trim: f ? ['#fee761', '#be4a2f'] : open ? ['#5a6988', '#3a4466'] : ['#3a4466', '#262b44'], rivets: false, fill: open ? '#15131f' : '#120e18' });
    // The name, two lines and the bar laid inside the frame's lines (its trim two rows in, its
    // brackets' arms a row further), the name's outline a row under the trim, the bar clear of the
    // bracket at its foot: the name drawn at y + 3 had its outline on the trim, and the bar at the
    // foot lay on the frame's bottom lines.
    codexIcon(ctx, e, x + 4, y + Math.floor((h - 16) / 2));
    const tx = x + 23, room = w - 27, ty = y + 6;
    drawText(ctx, fitLine(tileName(e), sw ? room - 17 : room), tx, ty, { color: !open ? (f ? '#c0cbdc' : '#8b9bb4') : f ? '#fee761' : '#ead4aa' });
    const lines = wrapText(e.home ? 'Excluded from runs' : codexSummary(e), room);
    if (lines.length > 2) lines[1] = fitLine(lines.slice(1).join(' '), room);
    lines.slice(0, 2).forEach((line, i) => drawText(ctx, line, tx, ty + 9 + i * 9, { color: e.home ? '#f6757a' : open ? '#c0cbdc' : '#c28569' }));
    if (!open || (e.type === 'feature' && e.next)) codexBar(ctx, tx, y + h - 9, room - 3, e.progress, '#feae34');
    if (sw) codexSwitch(ctx, x + w - 18, ty + 1, !e.home);
    // New since this browser last looked (the review's C5): a green dot in its corner.
    if (isNewEntry(e, this.fresh)) newDot(ctx, x + 2, y + 2);
  }
}

// An open weapon's switch, 14 x 7 at (x, y): green with the knob right while runs offer the
// weapon, iron with the knob left while it is excluded.
function codexSwitch(ctx, x, y, on) {
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x, y, 14, 7);
  ctx.fillStyle = on ? '#3e8948' : '#3a4466';
  ctx.fillRect(x + 1, y + 1, 12, 5);
  ctx.fillStyle = on ? '#9ee562' : '#8b9bb4';
  ctx.fillRect(on ? x + 8 : x + 1, y + 1, 5, 5);
}

// A tile's bar, w wide at (x, y): k of it filled in col over an empty iron groove (the results'
// NEXT bar too, ui/gamescreen.js heroGoalBar).
export function codexBar(ctx, x, y, w, k, col) {
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = '#262b44';
  ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = col;
  ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * clamp(k, 0, 1)), 2);
}

// A line cut to fit a width, with an ellipsis.
function fitLine(s, w) {
  if (textWidth(s) <= w) return s;
  while (s.length > 1 && textWidth(s + '…') > w) s = s.slice(0, -1);
  return s + '…';
}

// ---------------------------------------------------------------- records --

// The day whose DAILY tab this visit has shown: the title's mark for that day's night then goes (in
// memory only, nothing saved; a page load brings it back while the night is unplayed).
let dailyLooked = '';

export class RecordsScreen {
  // params.tab 'daily': opened on today's Daily Night (the title's DAILY NIGHT, or RECORDS with its
  // mark), on its PLAY, past the lock, so the press that came here starts nothing; params.from: the
  // title's button BACK returns to.
  enter(app, params = {}) {
    this.app = app;this.tab = params.tab === 'daily' ? 'daily' : 'overview';this.from = params.from === 'daily' ? 'daily' : 'records';this.seen = null;app.ui.lock(0.2);
    if (this.tab === 'daily') app.ui.focusId = 'daily_play';
  }
  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui, p = app.store.profile;
    app.scene.draw(ctx, W, H, dt, { campfire: false });dim(ctx, W, H, 0.65);header(ctx, W, 'Records');
    if (this.dialog) { if (this.dialog.draw(ctx, ui, W, H, dt)) { this.dialog = null;ui.focus(this.dialogFrom || 'records_ranked');ui.lock(0.2); }return; }
    ui.begin(dt);
    // Five tabs side by side, narrower on a narrow screen: a row of choices, as the Codex's (MX-11 of
    // the 22 November 2026 review): moving along it by the keys shows the tab it lands on, Q and E (a
    // pad's shoulders) step round them, and up or down into the row lands on the tab shown.
    const tabs = ['overview', 'heroes', 'ranked', 'daily', 'history'], tw = Math.min(100, Math.floor((W - 24 - 8 * (tabs.length - 1)) / tabs.length));
    const tx = Math.round(W / 2 - (tabs.length * tw + 8 * (tabs.length - 1)) / 2);
    const dir = input.pressed('tabNext') - input.pressed('tabPrev');
    if (dir && ui.lockT <= 0) { this.tab = tabs[(tabs.indexOf(this.tab) + dir + tabs.length) % tabs.length];ui.focusId = 'records_' + this.tab;ui.focusSource = 'keys';sfx('ui'); }
    // The tab follows the focus only as it moves from one tab to the next; brought into the row from
    // under it (Left or Right off a record or PLAY) it lands on the tab shown, and a hover changes none.
    const tabIn = (f) => (typeof f === 'string' && f.startsWith('records_') && tabs.includes(f.slice(8)) ? f.slice(8) : null);
    const on = tabIn(ui.focusId);
    if (on && ui.focusId !== this.seen && ui.focusSource !== 'pointer') { if (tabIn(this.seen)) this.tab = on;else if (this.seen) ui.focusId = 'records_' + this.tab; }
    for (const [i, id] of tabs.entries()) if (button(ctx, ui, 'records_' + id, tx + i * (tw + 8), 28, tw, 15, id.toUpperCase(), { on: this.tab === id, group: 'records_tabs', home: this.tab === id })) this.tab = id;
    if (this.tab === 'heroes') this.drawHeroes(ctx, W, H, p);
    if (this.tab === 'daily') this.drawDaily(ctx, W, H);
    if (this.tab === 'history') this.drawHistory(ctx, W, H);
    // OVERVIEW opens with the save's Journey (shared/journey.js: ME-12 of the 22 November 2026 review),
    // its bar and its seven parts two to a row, then the counts. Worked out once a visit.
    const j = this.tab === 'overview' ? (this.journey ??= journey(p)) : null;
    const rows = this.tab === 'heroes' || this.tab === 'daily' || this.tab === 'history' ? [] : this.tab === 'overview' ? [
      ['Journey', `${j.pct}%`], ...journeyRows(j),
      ['Nights won', String(p.wins.s15.reduce((a,b) => a+b, 0))],
      ['First wins', `${mapWins(p)}/${3 * MAP_LADDER.length}`], // ME-6: each map won on each difficulty
      ['Dungeons cleared', String(p.wins.dungeon.reduce((a,b) => a+b, 0))],
      ['Runs played', fmtNum(p.runs)], ['Monsters slain', fmtNum(p.kills)],
      ['Most kills / run', fmtNum(p.best.kills)], ['Highest level', String(p.best.level)],
      ['Longest night', fmtTime(p.best.s15)], ['Deepest floor', p.best.dungeon >= 4 ? 'Conquered' : String(p.best.dungeon || '—')],
    ] : HERO_ORDER.map(h => [HEROES[h].title, p.ranked[h] ? `${fmtTime(p.ranked[h])} · ${rankTitle(p.ranked[h])}` : 'No record']);
    const w = Math.min(380, W - 24), x = Math.round((W - w) / 2), step = Math.min(22, Math.floor((H - 86) / Math.max(1, rows.length)));
    if (rows.length) panel(ctx, x, 54, w, rows.length * step + 12, { rivets: false, fill: '#15131f' });
    const half = x + Math.floor(w / 2), done = (v) => /^(\d+)\/\1$/.test(v);
    rows.forEach(([label, value, label2, value2], i) => {
      const y = 61 + i * step;
      if (this.tab === 'ranked' && ui.item('record_' + HERO_ORDER[i], x + 6, y - 2, w - 12, step)) {
        const best = p.ranked[HERO_ORDER[i]] || 0;this.dialogFrom = 'record_' + HERO_ORDER[i]; // closed, back on its row
        this.dialog = new MenuDialog(HEROES[HERO_ORDER[i]].title, [`Personal best: ${fmtTime(best)}`, `Title: ${rankTitle(best)}`, modeUnlocked(p, 'ranked') ? 'Endless runs on Elite. Your records are personal, not a shared leaderboard.' : 'Beat the Dungeon with the Necromancer to unlock Ranked.']);ui.focus('detail_close');ui.lock(0.2);
      }
      if (i % 2 === 0) { ctx.fillStyle = '#1d1b2a';ctx.fillRect(x + 3, y - 2, w - 6, step); }
      drawText(ctx, label, x + 10, y, { color: ui.focused('record_' + HERO_ORDER[i]) ? '#fee761' : '#c0cbdc' });
      if (label2 !== undefined) {
        // A row of two parts: each count at the end of its half, green once that part is whole.
        drawText(ctx, value, half - 8, y, { align: 'right', color: done(value) ? '#9ee562' : '#fee761' });
        if (label2) drawText(ctx, label2, half + 8, y, { color: '#c0cbdc' });
        if (value2) drawText(ctx, value2, x + w - 10, y, { align: 'right', color: done(value2) ? '#9ee562' : '#fee761' });
        return;
      }
      if (j && i === 0) { const bx = x + 18 + textWidth(label);codexBar(ctx, bx, y + 2, x + w - 16 - textWidth('100%') - bx, j.pct / 100, '#feae34'); }
      // A hero without a Ranked time in a quiet ink, so the records stand out (MX-11).
      drawText(ctx, value, x + w - 10, y, { align: 'right', color: value === 'No record' ? '#5a6988' : '#fee761' });
    });
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true })) app.go('title', { focus: this.from });
    keysHint(ctx, W, H, 'ARROWS move · Q/E tabs · ESC back');
    this.seen = ui.focusId; // before the keys move it (ui.end): the tab follows a move the next frame
    ui.end();if (input.pressed('back')) app.go('title', { focus: this.from });
  }

  // HISTORY (G12 of the 21 November 2026 review, shared/history.js): the last runs, the latest first,
  // each its day, hero, map or trial and time on the clock, and how it ended.
  drawHistory(ctx, W, H) {
    const list = (this.history ??= loadHistory()); // read once a visit
    const w = Math.min(380, W - 24), x = Math.round((W - w) / 2), step = Math.min(22, Math.floor((H - 86) / Math.max(1, list.length)));
    if (!list.length) {
      drawText(ctx, 'No run kept yet', W / 2, 70, { align: 'center', color: '#8b9bb4' });
      return;
    }
    panel(ctx, x, 54, w, list.length * step + 12, { rivets: false, fill: '#15131f' });
    list.forEach((e, i) => {
      const y = 61 + i * step;
      if (i % 2 === 0) { ctx.fillStyle = '#1d1b2a';ctx.fillRect(x + 3, y - 2, w - 6, step); }
      const place = MAPS[e.m]?.name || MODES[e.m]?.name || '';
      const [what, how] = historyRow(e, HEROES[e.h]?.title || '', place);
      drawText(ctx, fitLine(what, w - 20), x + 10, y, { color: '#c0cbdc' });
      if (step >= 18) drawText(ctx, fitLine(how, w - 20), x + 10, y + 9, { color: e.v ? '#9ee562' : e.x ? '#f6757a' : '#8b9bb4' });
      else drawText(ctx, e.v ? 'WON' : e.x ? 'FELL' : 'LEFT', x + w - 10, y, { align: 'right', color: e.v ? '#9ee562' : '#f6757a' });
    });
  }

  // DAILY (G5 of the 21 November 2026 review, data/daily.js): today's night, the same for everyone,
  // with a hero chosen here (the last one chosen first: MX-5 of the 22 November 2026 review, after a
  // page load that was always the Knight); the first try today, as a line to paste anywhere (COPY),
  // and how many days in a row have been played.
  drawDaily(ctx, W, H) {
    const app = this.app, ui = app.ui, key = dailyKey(), night = dailyNight(key), done = app.settings.daily;
    dailyLooked = key; // the title's mark for it goes, for this visit
    const w = Math.min(380, W - 24), x = Math.round((W - w) / 2), cx = W / 2;
    panel(ctx, x, 54, w, Math.min(H - 80, 150), { rivets: false, fill: '#15131f' });
    drawText(ctx, `TODAY'S NIGHT · ${dailyDate(key)}`, cx, 62, { align: 'center', color: '#fee761' });
    drawText(ctx, MAPS[night.map].name, cx, 74, { align: 'center', color: MAPS[night.map].color });
    drawText(ctx, fitLine(`Veteran · ${dailyOaths(night)} · heat ${heatOf(night.oaths)}`, w - 12), cx, 86, { align: 'center', color: '#f6757a' });
    const owned = HERO_ORDER.filter((id) => app.store.profile.heroes.includes(id));
    if (!owned.includes(app.choice.hero)) app.choice.hero = owned[0] || 'knight';
    const hero = HEROES[app.choice.hero] || HEROES.knight;
    if (owned.length > 1) {
      const sw = Math.min(220, w - 16), d = stepper(ctx, ui, 'daily_hero', Math.round(cx - sw / 2), 98, sw, 'HERO', hero.title);
      if (d) { app.choice.hero = owned[(owned.indexOf(app.choice.hero) + d + owned.length) % owned.length];sfx('select'); }
    } else drawText(ctx, hero.title, cx, 101, { align: 'center', color: '#8b9bb4' });
    if (button(ctx, ui, 'daily_play', Math.round(cx - 50), 115, 100, 15, 'PLAY', { color: '#fee761' })) {
      app.choice.mode = 's15';
      app.choice.daily = night;
      app.startRun();
      return;
    }
    const today = done && done.key === key;
    drawText(ctx, today ? 'Played today: more tries are practice' : 'The first try each day counts', cx, 134, { align: 'center', color: '#8b9bb4' });
    if (!done) {
      if (!totalWins(app.store.profile)) drawText(ctx, fitLine('A Veteran night under oaths: hard for a new save', w - 12), cx, 146, { align: 'center', color: '#8b9bb4' });
      return;
    }
    const line = dailyLine(done, MAPS[done.map]?.name || 'The Darkwood', HEROES[done.hero]?.title || '');
    const lines = wrapText(line, w - 70).slice(0, 2);
    lines.forEach((ln, i) => drawText(ctx, ln, x + 8, 148 + i * 9, { color: today ? '#ead4aa' : '#8b9bb4' }));
    if (button(ctx, ui, 'daily_copy', x + w - 58, 148, 50, 13, this.copied === line ? 'COPIED' : 'COPY', { color: '#9ee562' })) {
      try { navigator.clipboard?.writeText(line); this.copied = line; } catch { this.copied = null; }
    }
    drawText(ctx, `${today ? 'Today' : 'Last ' + dailyDate(done.key)} · ${done.streak || 1} day${(done.streak || 1) === 1 ? '' : 's'} in a row`, cx, 170, { align: 'center', color: '#8fb8ff' });
  }

  // HEROES: what each hero has won, by mode and difficulty (the review of 27 October 2026: the cards
  // drew a win's marks as coloured stars and nothing said what they were, and the Records added
  // every difficulty's wins together). A column for a night won, then one each for a night won on
  // Veteran, on Elite and in a Nightmare, and the same four for the Dungeon (ladder.js featStars),
  // each star in its colour, and what the colours are under them. The six-step mastery row the
  // review asked for on the hero screen is not made yet.
  drawHeroes(ctx, W, H, p) {
    const n = HERO_ORDER.length, w = Math.min(380, W - 24), x = Math.round((W - w) / 2);
    const step = Math.min(18, Math.floor((H - 112) / (n + 1))), cell = 14, right = x + w - 10;
    // The centre of column j: the Dungeon's four at the right, two cells' gap, the night's before them.
    const cx = (j) => Math.round(right - cell / 2 - (7 - j) * cell - (j < 4 ? cell : 0));
    panel(ctx, x, 54, w, (n + 1) * step + 12, { rivets: false, fill: '#15131f' });
    drawText(ctx, 'NIGHT', Math.round((cx(0) + cx(3)) / 2), 61, { align: 'center', color: '#8b9bb4' });
    drawText(ctx, 'DUNGEON', Math.round((cx(4) + cx(7)) / 2), 61, { align: 'center', color: '#8b9bb4' });
    HERO_ORDER.forEach((h, i) => {
      const y = 61 + (i + 1) * step;
      if (i % 2 === 0) { ctx.fillStyle = '#1d1b2a';ctx.fillRect(x + 3, y - 2, w - 6, step); }
      drawText(ctx, HEROES[h].title, x + 10, y, { color: p.heroes.includes(h) ? '#c0cbdc' : '#5a6988' });
      featStars(p, h).forEach(([, col, got], j) => drawText(ctx, got ? '★' : '·', cx(j), y, { align: 'center', color: got ? col : '#3a4466' }));
    });
    // The key: a win's star (gold for a night, green for the Dungeon), then the three marks.
    const key = [[['#fee761', '#9ee562'], 'won'], [['#c28569'], 'Veteran'], [['#c0cbdc'], 'Elite'], [['#e43b44'], 'Nightmare']];
    const star = textWidth('★') + 1, gap = 10, words = key.map(([cols, t]) => cols.length * star + textWidth(' ' + t));
    let kx = Math.round(W / 2 - (words.reduce((s, v) => s + v, 0) + gap * (key.length - 1)) / 2);
    const ky = 54 + (n + 1) * step + 18;
    key.forEach(([cols, t], k) => {
      cols.forEach((col, c) => drawText(ctx, '★', kx + c * star, ky, { color: col }));
      drawText(ctx, ' ' + t, kx + cols.length * star, ky, { color: '#8b9bb4' });
      kx += words[k] + gap;
    });
  }
}

// ---------------------------------------------------------------- options --

export class OptionsScreen {
  enter(app, params = {}) {
    this.app = app;
    this.back = params.back || 'title';
    this.confirmReset = false;
    this.musicMenu = null;
    app.ui.lock(0.2);
    app.ui.focusId = 'o_music';
  }

  draw(ctx, W, H, dt, embedded = false) {
    const app = this.app, ui = app.ui, s = app.settings;
    const changed = () => {
      saveSettings(s);
      setVolumes(s.music, s.sfx);
      app.applySettings();
    };
    if (!embedded) {
      app.scene.draw(ctx, W, H, dt, { campfire: false });
      dim(ctx, W, H, 0.55);
    } else dim(ctx, W, H, 0.7);
    if (this.musicMenu) {
      if (this.musicMenu.draw(ctx, W, H, dt) === 'close') {
        this.musicMenu = null;
        ui.focus('o_tracks');
      }
      return null;
    }
    header(ctx, W, 'Options');
    if (this.dialog) {
      const action = this.dialog.draw(ctx, ui, W, H, dt);
      if (action === 'reset') app.store.reset();
      if (action === 'low' || action === 'standard') {
        const low = action === 'low';
        Object.assign(s, { softFlash: low, shake: !low, numbers: !low, weather: !low });
        changed();
      }
      if (action) { this.dialog = null;ui.focus('o_music');ui.lock(0.2); }
      return null;
    }
    ui.begin(dt);
    const w = Math.min(220, W - 30), x = Math.round(W / 2 - w / 2);
    // Pack the rows and the reset button above the footer in a 240px-high embed.
    const foot = H - 46, rows = 11;
    let y = clamp(foot - (rows + (embedded ? 0 : 1)) * 13 - (embedded ? 0 : 2), 24, 36);
    const step = clamp(Math.floor((foot - y - 13 - (embedded ? 0 : 8)) / (embedded ? rows - 1 : rows)), 13, 17);
    const gap = clamp(foot - y - 13 - rows * step, 2, 8);
    let d = stepper(ctx, ui, 'o_music', x, y, w, 'MUSIC VOLUME', `${Math.round(s.music * 100)}%`);
    if (d) {
      s.music = clamp(Math.round(s.music * 10 + d) / 10, 0, 1);
      changed();
    }
    y += step;
    const audioHalf = Math.floor((w - 4) / 2);
    if (button(ctx, ui, 'o_tracks', x, y, audioHalf, 13, 'CHOOSE MUSIC')) this.musicMenu = new MusicMenu(app);
    if (button(ctx, ui, 'o_weapon_sounds', x + audioHalf + 4, y, w - audioHalf - 4, 13, 'WEAPON SOUNDS')) {
      window.open(new URL('sound-lab/', document.baseURI).href, '_blank', 'noopener');
    }
    y += step;
    d = stepper(ctx, ui, 'o_sfx', x, y, w, 'SOUND EFFECTS', `${Math.round(s.sfx * 100)}%`);
    if (d) {
      s.sfx = clamp(Math.round(s.sfx * 10 + d) / 10, 0, 1);
      changed();
      sfx('hit');
    }
    y += step;
    // FLASHES: FULL, or SOFT for eyes that want less (27 October 2026): white flashes held to
    // FLASH_SOFT, crits in steady gold, no white pulse on a boss's bar.
    if (stepper(ctx, ui, 'o_flash', x, y, w, 'FLASHES', s.softFlash ? 'SOFT' : 'FULL')) {
      s.softFlash = !s.softFlash;
      changed();
    }
    y += step;
    for (const [key, label] of [['shake', 'SCREEN SHAKE'], ['numbers', 'DAMAGE NUMBERS'], ['weather', 'WEATHER'], ['crt', 'CRT SCANLINES'], ['fps', 'SHOW FPS']]) {
      if (stepper(ctx, ui, 'o_' + key, x, y, w, label, s[key] ? 'ON' : 'OFF')) {
        s[key] = !s[key];
        changed();
      }
      y += step;
    }
    if (stepper(ctx, ui, 'o_bone_king', x, y, w, 'BONE KING', s.boneKingLegs === true ? 'LEGGED' : 'FLOATING')) {
      s.boneKingLegs = s.boneKingLegs !== true;
      changed();
    }
    y += step;
    const half = Math.floor((w - 4) / 2);
    if (button(ctx, ui, 'o_full', x, y, half, 13, document.fullscreenElement ? 'EXIT FULLSCREEN' : 'FULLSCREEN')) app.toggleFullscreen();
    if (button(ctx, ui, 'o_effects', x + half + 4, y, w - half - 4, 13, 'EFFECTS PRESETS')) {
      this.dialog = new MenuDialog('Effects presets', [
        'Low effects softens flashes and turns off shake, damage numbers, and ambient weather.',
        'Enemy warnings and reward information stay visible. Each setting can be adjusted afterward.',
      ], [{ id: 'low', label: 'LOW EFFECTS' }, { id: 'standard', label: 'STANDARD EFFECTS' }]);
      ui.focus('detail_close');
      ui.lock(0.2);
    }
    y += step;
    // Erasing everything stands apart from the rest, so a press too many down the list can't land on it.
    y += gap;
    if (!embedded) {
      if (button(ctx, ui, 'o_reset', x, y, w, 13, 'RESET PROGRESS', { color: '#f6757a' })) {
        this.dialog = new MenuDialog('Erase progress?', ['This deletes your gold, heroes, equipment, upgrades and records.', 'This cannot be undone.'], [{ id: 'reset', label: 'ERASE ALL PROGRESS', color: '#f6757a' }]);ui.focus('detail_close');ui.lock(0.2);
      }
      y += step;
    }
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true }) || input.pressed('back')) {
      if (embedded) return 'close';
      app.go(this.back, this.back === 'title' ? { focus: 'options' } : {});
    }
    if (button(ctx, ui, 'controls', W / 2 - 104, H - 44, 100, 15, 'CONTROLS')) {
      this.dialog = new MenuDialog('Controls', ['Move: WASD / arrows · gamepad stick / D-pad · drag on touch', `Ultimate: Space / E / Q · gamepad ${padKey('X')} / triggers · tap fury orb`, 'Crypt strike: X / Shift · shoulder buttons · second finger', 'Pause: Esc / P · Start · pause button', 'Map: Tab / M · gamepad Back', 'Fullscreen: F11 · F outside a fight', 'Menus: arrows to browse, Enter to choose, Escape to go back.', 'Level-up: 1–5 choose · R reroll · B banish']);ui.focus('detail_close');ui.lock(0.2);
    }
    if (button(ctx, ui, 'credits', W / 2 + 4, H - 44, 100, 15, 'CREDITS')) {
      this.dialog = new MenuDialog('Credits', [
        'Choose regular battle music before BEGIN. Options and Pause offer separate MENU, BATTLE, BOSS and CRYPT tracks, with ten-second previews. Music credits: audio/music/CREDITS.md',
        'Sound effects: 0 A.D. by Wildfire Games, Flare, UFO: Alien Invasion, MegaGlest, Ardentryst, HyperRogue (CC BY-SA); OpenClonk by K-Pone (CC BY); artisticdude, Ogrebane, Jan Schupke, Stendhal, Endless Sky, M.A.R.S. (CC0 / public domain)',
        'UI: Foozle Lucifer RPG UI and Kenney Fantasy UI Borders (CC0).',
        'Fonts: Pixtura12 by eishiya; Jacquard by Sarah Cadigan-Fried (SIL OFL).',
        'Full credits and licences for every track and sound are included with the game.',
      ]);ui.focus('detail_close');ui.lock(0.2);
    }
    keysHint(ctx, W, H, 'ARROWS adjust · ENTER select · ESC back');
    // Enter the two audio choices from either full-width volume row. Geometric
    // navigation otherwise skips the pair for the next centred control. The same goes for
    // FULLSCREEN and EFFECTS PRESETS under the Bone King's row (MX-10 of the 22 November 2026
    // review: the arrows passed them by, and Right from FULLSCREEN left the row).
    if (ui.lockT <= 0) {
      const inAudioRow = ui.focusId === 'o_tracks' || ui.focusId === 'o_weapon_sounds';
      const inScreenRow = ui.focusId === 'o_full' || ui.focusId === 'o_effects';
      let target = null;
      if (ui.focusId === 'o_music' && input.pressed('down') || ui.focusId === 'o_sfx' && input.pressed('up')) target = 'o_tracks';
      else if (ui.focusId === 'o_bone_king' && input.pressed('down') || ui.focusId === 'o_reset' && input.pressed('up')) target = 'o_full';
      else if (inAudioRow) {
        if (input.pressed('left')) target = 'o_tracks';
        else if (input.pressed('right')) target = 'o_weapon_sounds';
        else if (input.pressed('up')) target = 'o_music';
        else if (input.pressed('down')) target = 'o_sfx';
      } else if (inScreenRow) {
        if (input.pressed('left')) target = 'o_full';
        else if (input.pressed('right')) target = 'o_effects';
        else if (input.pressed('up')) target = 'o_bone_king';
        else if (input.pressed('down')) target = !embedded ? 'o_reset' : ui.focusId === 'o_full' ? 'controls' : 'credits';
      }
      if (target) { ui.take('up', 'down', 'left', 'right');ui.focusId = target;ui.focusSource = 'keys'; }
    }
    ui.end();
    return null;
  }

  leave() {
    this.musicMenu?.close();
  }
}
