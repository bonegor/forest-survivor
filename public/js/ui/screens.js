// Menu screens: title, hero select (hero-selection.js), trial select, armory, codex, records, options.

import { input, padKey } from '../engine/input.js';
import { sfx, playMusic, initAudio, setMusicTrack } from '../engine/audio.js';
import { SPR } from '../engine/sprites.js';
import { saveSettings, DEBUG, seenBox, NEWER, NEWER_SHORT, newerFix } from '../engine/storage.js';
import { presentBackdrop, view } from '../engine/view.js';
import { fullscreenState } from '../engine/fullscreen.js';
import { campTop } from './background.js';
import { GATE_ROUTES } from '../game/village-exits.js';
import { titleBadge } from './title-art.js';
import { itemMount } from './item-mount.js';
import { fmtTime, fmtNum, clamp } from '../engine/util.js';
import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { trialScene, SCENE, challengeShield, heroCrop } from './scenes.js';
import { MODES, NORMAL, VETERAN, ELITE, NIGHTMARE } from '../data/difficulty.js';
import { MAPS, MAP_LADDER, FIRST_MAP, mapFor } from '../data/maps.js';
import { UPGRADES, upgradeCost, upgradeOpen, totalWins, nextGoal, canPlay, rankTitle, modeUnlocked, wonElite, affordableRanks, mapOpen, mapWonOn, mapWins, FIRST_WIN, DIFF_GOLD, DIFFICULTIES } from '../shared/profile.js';
import { PASSIVES } from '../data/passives.js';
import { PROGRESS, needText } from '../shared/progress.js';
import { panel, button, stepper, checkbox, checkboxWidth, logo, dim, drawText, drawRich, wrapText, textWidth, textCanvas, newDot, padlock, fitText } from './ui.js';
import { goalText, lockReason, featStars, codexEntries, codexName, codexRecord, codexIcon, seenKey, isNewEntry, seenKeys } from './ladder.js';
import { buttonFace, flank } from './skin.js';
import { MenuDialog } from './menu-dialog.js';
import { codexSummary, codexDescription, codexReaction, evolutionRecipe, shortNeed, EFFORT_NOTE, evolutionEntries, evolutionName, evolutionSummary, evolutionDetail, relicEvolutions, controlLines, fusionRecipe } from './menu-copy.js';
import { metaBonuses, exclusionState, lastInPlay, longestRun } from '../shared/profile.js';
import { UPGRADE_GROUPS, armoryLayout, armoryStep } from './armory-layout.js';
import { elitePreparation, rankPreview, RANK_USE } from './armory-offer.js';
import { BUY_FX, buyPitch, shownGold, rowWash, rowStamp, iconScale, currentLine, rankPips, drawBuyFx } from './armory-fx.js';
import { journey, journeyRows } from '../shared/journey.js';
import { CombatMusicPicker } from './music-picker.js';
import { OathPicker } from './oath-picker.js';
import { validOaths, heatOf } from '../data/oaths.js';
import { dailyKey, dailyNight, dailyDate, dailyLine, dailyOaths, dailyOpen } from '../data/daily.js';
import { historyRow, loadHistory, saveHistory } from '../shared/history.js';
import { MusicMenu, MUSIC_HELP, titleMusicButton, titleMusicLayout } from './music-menu.js';
import { DEMO, PRODUCT_URL } from '../engine/build.js';
import { downloadSave, pickSaveFile } from './save-file.js';
import { DEMO_DETAILS, DEMO_HEROES, saveTransferNote } from '../shared/demo.js';

// A row's least height in the Records' tables before they go to two columns: a line of text (font.js).
const LINE_STEP = 10;

// What an erased save forgets beside the profile: the settings' last choices (tier, Nightmare,
// oaths, map), its teaching (hints shown, the first run begun, the village's welcome, Ranked's word
// that it is always Elite), the Daily's line and streak, the run history, and the hero and mode in
// hand, so a fresh save opens as a new player's does and never starts a night with a hero it doesn't
// own. Sound, display and looks stay.
function forgetSave(app) {
  const s = app.settings;
  for (const k of ['diff', 'nightmare', 'oaths', 'map', 'daily', 'firstRunStarted', 'prologueDone', 'hints', 'hintsDone', 'villageSeen', 'rankedNote']) delete s[k];
  delete app.choice.map;
  delete app.choice.daily;
  Object.assign(app.choice, { hero: 'knight', mode: 's15', diff: 'easy', nightmare: false, oaths: [] });
  saveHistory([]);
  saveSettings(s);
}

// Each Armory upgrade's icon (shared/profile.js UPGRADES; test/menu-review.test.js keeps the two in
// step).
export const UP_ICONS = {
  might: 'i_might', armor: 'i_armor', vitality: 'i_vitality', recovery: 'i_regen', haste: 'i_cooldown', reach: 'i_area',
  swiftness: 'i_movespeed', magnet: 'i_magnet', fortune: 'i_luck', wisdom: 'i_growth', greed: 'i_greed', reroll: 'i_reroll', revival: 'i_revival',
  banish: 'i_banish',
  endurance: 'i_duration', velocity: 'i_projspeed', echo: 'i_amount',
  // Dedicated icons for the weapon and relic slot upgrades.
  arsenal: 'i_arsenal', reliquary: 'i_reliquary',
  phoenix: 'i_phoenix',
};

export function goldTag(ctx, app, x, y, align = 'right', gold = app.store.profile.gold) {
  const g = fmtNum(gold);
  const w = textWidth(g) + 12;
  const left = align === 'right' ? x - w : x;
  ctx.drawImage(SPR.h_coin.frames[0].c, left, y);
  drawText(ctx, g, left + 10, y + 1, { color: ['#fff3a8', '#fee761', '#feae34'] });
}

// A screen's title: Jacquard 12 between Kenney's dividers. Mixed case.
export function header(ctx, W, title, y = 4, side = 0) {
  const c = textCanvas(title, ['#fff6c2', '#fee761', '#feae34', '#f77622'], '#181425', '#0d0b14', 'heading');
  const hw = c.width / 2;
  ctx.drawImage(c, Math.round(W / 2 - hw), y + 3);
  const len = Math.min(48, Math.floor(W / 2 - hw - 10 - side));
  if (len > 0) flank(ctx, W / 2 - hw - 4, W / 2 + hw + 4, y + 12, len);
}

// The keys a menu answers to, along its foot beside BACK: the arrows move, and in a row of choices
// pick one; Enter takes it; Escape goes back. Not on a touch screen, nor where it would reach BACK.
export function keysHint(ctx, W, H, text = 'ARROWS move · ENTER select · ESC back') {
  if (input.device === 'touch') return;
  if (input.device === 'pad') text = text.replace('ARROWS', 'D-PAD').replace('Q/E', `${padKey('LB')}/${padKey('RB')}`).replace('ENTER', padKey('A')).replace('ESC', padKey('B'));
  if (textWidth(text) > W - 2 * 76) return;
  drawText(ctx, text, W / 2, H - 16, { align: 'center', color: '#a3b2cc' });
}

// ------------------------------------------------------------------ title --

const TITLE_TIPS = {
  play: 'Choose a hero and visit the {village} to trade, equip gear and start a run.',
  armory: 'Spend gold on {permanent upgrades} shared by every hero. You can refund ranks here.',
  codex: 'Look up discoveries and the recipes you have unlocked.',
  records: 'See your Journey progress, each hero’s wins, the Daily Night and your last runs.',
  daily: 'See today’s challenge and its rules before you play.',
  options: 'View controls and adjust sound and effects. Turn {Menu tips} on or off here.',
};

export class TitleScreen {
  get firstRun() {
    const { store, settings } = this.app;
    // Older saves can have finished the intro without banking a run.
    return store.profile.runs === 0 && !settings.firstRunStarted && !settings.prologueDone;
  }

  enter(app, params = {}) {
    this.app = app;
    this.t = 0;
    this.ready = app.audioUnlocked;
    this.marksFor = null; // the NEW marks taken anew (draw)
    if (this.ready) playMusic('title');
    // Back from a menu: on the button that opened it (params.focus), not on PLAY.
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
    const full = logo('Forest Survivor', undefined, undefined, 'title');
    const narrow = full.width > W - 12 && H >= 270;
    const L = narrow ? logo('Survivor', undefined, undefined, 'title') : full.width <= W - 12 ? full : logo('Forest Survivor', undefined, undefined, 'gothic');
    const scale = H >= 290 && L.width * 2 < W * 0.7 ? 2 : 1;
    const lw = L.width * scale, lh = L.height * scale;
    const lift = app.settings.softFlash ? 0 : Math.round(Math.sin(this.t * 1.5) * 1.5);
    let ly = (H < 230 ? 4 : Math.round(H * 0.07)) + lift;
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
    const motto = DEMO ? 'Free Demo · Three Heroes · The Sunscorch' : 'Survive the Night · Delve the Depths', my = ly + lh - 5 * scale, mw = textWidth(motto, 'gothic');
    drawText(ctx, motto, W / 2, my, { align: 'center', color: ['#ead4aa', '#ead4aa', '#c28569'], font: 'gothic' });
    flank(ctx, W / 2 - mw / 2 - 5, W / 2 + mw / 2 + 5, my + 6, Math.min(40, W / 2 - mw / 2 - 12), '#b86f50');

    if (!this.ready) {
      // A frame the page has not given the keys to (a portal's embed before its first click) hears
      // no key and no pad: only a click wakes it, and the prompt says so until the frame has them.
      const unfocused = globalThis.document?.hasFocus?.() === false;
      const prompt = input.device === 'touch' ? 'TAP TO BEGIN' : unfocused ? 'CLICK TO BEGIN' : input.device === 'pad' ? `PRESS ${padKey('A')} TO BEGIN` : 'CLICK OR PRESS ANY KEY';
      const box = Math.max(136, textWidth(prompt) + 32), py = Math.min(Math.round(H * 0.52), campTop(H) - 36);
      const pulse = !app.settings.softFlash && Math.sin(this.t * 3) > 0;
      buttonFace(ctx, Math.round((W - box) / 2), py, box, 21, pulse ? 'pulse' : 'focus');
      drawText(ctx, prompt, W / 2, py + 6, { align: 'center', color: ['#ffffff', '#fee761', '#feae34'], outline: null });
      const move = input.device === 'touch' ? 'Drag to move' : input.device === 'pad' ? 'Left stick to move' : 'Move with WASD or arrows';
      const hint = `${move} · Attacks are automatic`;
      if (textWidth(hint) < W - 12) drawText(ctx, hint, W / 2, py + 25, { align: 'center', color: '#ead4aa' });
      if (input.anyKey || input.mouse.clicked) {
        initAudio();
        app.audioUnlocked = true;
        this.ready = true;
        playMusic('title');
        sfx('select');
        ui.lock(0.25);
        // The press that woke the title is spent: the finger or mouse button still down lifts as no
        // click, however long it is held, so it never lands on the menu that now stands under it.
        input.releaseTouches();
        input.mouse.down = false;
        input.mouse.clicked = false;
      }
      return;
    }

    if (this.musicMenu) {
      if (this.musicMenu.draw(ctx, W, H, dt) === 'close') {
        this.musicMenu = null;
        ui.focus('title_music');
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
    if (this.dialog) {
      const action = this.dialog.draw(ctx, ui, W, H, dt);
      if (action === 'store' && DEMO && PRODUCT_URL) {
        window.open(PRODUCT_URL, '_blank', 'noopener,noreferrer');
        ui.focus('detail_close');
        ui.lock(0.2);
      } else if (action === 'quit') globalThis.forestDesktop?.window?.quit?.();
      else if (action === 'close') {
        this.dialog = null;
        ui.focus(this.dialogFrom || 'demo'); // back on the button that opened it
        ui.lock(0.2);
      }
      return;
    }

    // The NEW marks: the seen list's first fill, the save as it is now (once a browser); then a dot
    // on CODEX while anything has opened since the Codex last showed it, and a coin on UPGRADES while
    // the gold in hand buys a rank. Taken anew for each save in hand and each time the title is come
    // back to (enter), as the Codex adds to the list on leaving.
    if (this.marksFor !== app.store.profile) {
      const p = (this.marksFor = app.store.profile), keys = seenKeys(p), { entries, evos } = codexLists(p);
      // The evolutions made by then go into a first fill too.
      seenBox.start({ ...keys, codex: [...keys.codex, ...evos.filter((e) => e.open).map(seenKey)] });
      const seen = seenBox.read();
      this.marks = { codex: [...entries, ...evos].some((e) => isNewEntry(e, seen)), armory: !DEBUG && affordableRanks(p) > 0 };
      // The Daily Night's way in once a night has been won (a Veteran night under two oaths is no
      // place for a new save), and its NEW mark while today's is unplayed and its tab not yet looked
      // at this visit (dailyLooked); the save's Journey for RECORDS (shared/journey.js). Never in the
      // demo: the day's map is mostly one the demo has not, and its run would be lost (shared/demo.js).
      this.marks.dailyIn = !DEMO && totalWins(p) > 0;
      this.marks.daily = !DEBUG && !DEMO && this.marks.dailyIn && dailyOpen(app.settings) && dailyLooked !== dailyKey() ? dailyNight(dailyKey()) : null;
      this.marks.journey = journey(p).pct;
    }

    // A deferred receipt takes the existing first row, so returning to collected
    // gear is explicit without growing the menu or pretending a run can resume.
    ui.begin(dt);
    // PLAY, not START RUN: it leads to the hero menu and the village, where a run is set out on.
    const first = app.store.pendingReveal ? ['spoils', 'COLLECTED GEAR'] : app.store.pendingRun ? ['spoils', 'RECOVER RUN'] : ['play', this.firstRun ? 'BEGIN ADVENTURE' : 'PLAY'];
    const items = [first, ['armory', 'UPGRADES'], ['codex', 'CODEX'], DEMO ? ['demo', 'ABOUT THE DEMO'] : ['records', 'RECORDS'], ['options', 'OPTIONS']];
    // The buttons and the NEXT line under them stay above the campfire's ring (background.js
    // campTop), which stands on a share of the screen's height while they are centred on it: on a
    // short screen (a 1080p one full, 270 high) they would run across the heroes' heads. There the
    // stack rises, and if that is not enough closes up; where even then the line has no room, it is
    // said in the footer instead.
    const goal = nextGoal(app.store.profile), camp = campTop(H) - 2, below = goal ? 14 : 0;
    // The Daily Night, so it is not found only in RECORDS' DAILY tab: a button of its own under
    // UPGRADES where a seventh row still stands clear of the campfire; else RECORDS carries its mark
    // and opens on it.
    const top = my - lift + 21; // the logo may float, the buttons and their hit areas stay put
    if (this.marks.dailyIn && top + (items.length + 1) * 15 - 2 + below <= camp) items.splice(2, 0, ['daily', 'DAILY NIGHT']);
    this.dailyVia = items.some(([id]) => id === 'daily') ? 'daily' : this.marks.daily ? 'records' : null;
    const recruit = goal?.type === 'survive';
    const room = camp - top, meter = recruit && room >= items.length * 15 + 19;
    const reserve = meter ? 19 : below;
    const touch = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    const maxPitch = H > W ? (touch ? 40 : 30) : 23;
    const pitch = clamp(Math.floor((room - reserve) / items.length), 15, maxPitch);
    const bw = H > W ? 152 : 134, gap = pitch >= 21 ? 4 : pitch >= 18 ? 3 : 2, bh = pitch - gap;
    let y = Math.round(Math.max(top, Math.min(H * 0.5 - items.length * pitch / 2 + 6, camp - reserve - items.length * pitch)));
    const musicCard = titleMusicLayout(W, top, y, bw, lw, y + (items.length - 1) * pitch, bh);
    // A pool of shadow under the buttons, so the trees behind don't fight them.
    const mh = items.length * (bh + gap), cy = y + mh / 2;
    const well = ctx.createRadialGradient(W / 2, cy, 8, W / 2, cy, bw);
    well.addColorStop(0, 'rgba(13,11,20,0.55)');
    well.addColorStop(1, 'rgba(13,11,20,0)');
    ctx.fillStyle = well;
    ctx.fillRect(W / 2 - bw, cy - bw, bw * 2, bw * 2);
    for (const [id, label] of items) {
      const bx = Math.round(W / 2 - bw / 2);
      const markY = y + Math.floor((bh - 7) / 2);
      const help = id === 'spoils' ? app.store.pendingReveal
        ? 'Finish sorting the gear from your last run to unlock {Play}.'
        : 'Retry saving the last run before starting a new one.'
        : id === 'play' && this.firstRun ? 'Start your first run as the {Knight}. Move to dodge and collect gems to level up.' : TITLE_TIPS[id];
      const width = id === 'options' && musicCard.inline ? bw - musicCard.width - 4 : bw;
      if (button(ctx, ui, id, bx, y, width, bh, label, { on: id === first[0], help })) this.pick(id);
      ctx.drawImage(titleBadge(id), bx + 8, markY - 2);
      if (id === 'codex' && this.marks.codex) newDot(ctx, bx + bw - 17, markY);
      if (id === 'armory' && this.marks.armory) ctx.drawImage(SPR.h_coin.frames[0].c, bx + bw - 18, markY);
      // Today's Daily Night unplayed: a blue mark (the daily's colour) on the way in to it.
      if (id === this.dailyVia && this.marks.daily) newDot(ctx, bx + bw - 17, markY, '#8fb8ff');
      // The save's Journey on RECORDS, quiet, clear of its word (the daily's mark has the place first).
      if (id === 'records' && app.store.profile.runs > 0 && !DEBUG && this.dailyVia !== 'records') {
        const j = `${this.marks.journey}%`;
        if (bw / 2 + textWidth(label) / 2 + 4 <= bw - 10 - textWidth(j)) drawText(ctx, j, bx + bw - 10, y + Math.floor((bh - 8) / 2), { align: 'right', color: '#8b9bb4', outline: null });
      }
      y += bh + gap;
    }
    const floor = Math.min(H - 17, camp), under = goal && y + 13 < floor;
    const goalWidth = under ? Math.min(360, W - 24) : W - 112;
    let next = goal && `NEXT · ${goalText(goal)}`;
    if (recruit) {
      // Only one recruit joins per run. A time already met asks it of the next run,
      // just as on the hero screen, so a full bar never promises a missing hero.
      const name = HEROES[goal.unlocks].title, target = goal.minutes * 60, time = fmtTime(target);
      const best = goal.met ? 0 : longestRun(app.store.profile);
      const tail = goal.met ? 'next run' : best ? `· Best ${fmtTime(best)}` : 'with any hero';
      next = [`Recruit ${name} · Survive ${time} ${tail}`, `${name} · Survive ${time} ${tail}`]
        .find(line => textWidth(line) <= goalWidth) || `${name} · ${time}${goal.met ? ' next run' : ''}`;
      if (meter && under) {
        const w = Math.min(goalWidth - 8, 166), x = Math.round((W - w) / 2), fill = Math.floor(w * best / target);
        ctx.fillStyle = '#0d0b14';
        ctx.fillRect(x - 1, y + 13, w + 2, 5);
        ctx.fillStyle = '#52394a';
        ctx.fillRect(x, y + 14, w, 3);
        ctx.fillStyle = '#feae34';
        ctx.fillRect(x, y + 14, fill, 3);
        ctx.fillStyle = '#fff3a8';
        ctx.fillRect(x, y + 14, fill, 1);
      }
    }
    if (under) {
      const lines = y + 23 < floor ? wrapText(next, goalWidth).slice(0, 2) : [fitText(next, goalWidth)];
      lines.forEach((line, i) => drawText(ctx, line, W / 2, y + (meter ? 2 : 5) + i * 10, { align: 'center', color: '#fee761' }));
    }
    // Picking a destination above can already have replaced app.ui.
    // Never register the title's last button on the next screen.
    if (app.ui === ui && titleMusicButton(ctx, app, musicCard)) {
      this.musicMenu = new MusicMenu(app);
      this.musicMenu.setRole('menu');
    }
    // The Windows build's way out (desktop/preload.cjs), in the corner across from the music's card:
    // the window's X and Alt+F4 are no part of a game played on a pad or in fullscreen. Under the
    // logo's line where the logo reaches that corner. Asked once more, as a stray press would close
    // the game.
    if (app.ui === ui && globalThis.forestDesktop?.window?.quit) {
      const qw = textWidth('QUIT GAME') + 16, qy = (W - lw) / 2 > qw + 10 ? 7 : top;
      if (button(ctx, ui, 'quit_game', W - qw - 7, qy, qw, 13, 'QUIT GAME', { fallback: true, help: 'Close the game.' })) {
        this.dialogFrom = 'quit_game';
        // What the footer warns of is said here too: a save this PC could not keep goes with the window.
        const unsaved = saveWarning(app, 320);
        this.dialog = new MenuDialog('Quit the game?', [unsaved ? { text: unsaved, color: '#f6757a' } : 'Your progress is saved after each run.'], [{ id: 'quit', label: 'QUIT GAME' }], { closeLabel: 'KEEP PLAYING' });
        ui.focus('detail_close');
        ui.lock(0.2);
      }
    }
    ui.end();
    // Footer.
    const p = app.store.profile, warning = saveWarning(app, W - 112);
    goldTag(ctx, app, 6, H - 13, 'left');
    const wins = totalWins(p);
    ctx.drawImage(SPR.h_trophy.frames[0].c, W - 14 - textWidth(String(wins)), H - 13);
    drawText(ctx, String(wins), W - 5, H - 12, { align: 'right', color: '#fee761' });
    if (DEBUG) drawText(ctx, 'Debug: everything unlocked, saved apart from your own progress', W / 2, H - 12, { align: 'center', color: '#feae34' });
    else if (warning) drawText(ctx, warning, W / 2, H - 12, { align: 'center', color: '#f6757a' });
    else if (goal && !under) drawText(ctx, fitText(next, goalWidth), W / 2, H - 12, { align: 'center', color: '#fee761' });
    else if (this.marks.daily) drawText(ctx, fitText(`Today's Daily Night · ${MAPS[this.marks.daily.map].name} · heat ${heatOf(this.marks.daily.oaths)}${this.dailyVia === 'records' ? ' · in RECORDS' : ''}`, W - 112), W / 2, H - 12, { align: 'center', color: '#8fb8ff' });
    else drawText(ctx, W < 320 ? 'Saves after each run' : 'Progress saved automatically after each run', W / 2, H - 12, { align: 'center', color: '#8b9bb4', outline: null });
  }

  // A save exists but can't be read: say so and offer a clean start instead of
  // silently resetting. The unreadable save is only replaced once the player agrees.
  drawUnreadable(ctx, W, H, dt, top) {
    const app = this.app, ui = app.ui;
    const pw = Math.min(236, W - 16);
    // Only the game server keeps a key; a save kept in this browser has a save file to fall back on
    // where Options writes one (saveFiles), loaded there once a fresh start has replaced this one.
    const why = app.store.mode !== 'local' ? 'The save may be damaged, or the game server\'s key has changed. It cannot be recovered.'
      : saveFiles(app) ? 'The save may be damaged. It cannot be recovered. If you kept a save file, start anew, then load it with SAVE FILE in Options.'
        : 'The save may be damaged. It cannot be recovered.';
    const lines = ['Your saved progress could not be read.', why];
    const wrapped = [];
    for (const l of lines) wrapped.push(...wrapText(l, pw - 16), '');
    wrapped.pop();
    // Under the words, in red, why the last fresh start failed (a storage that refuses to erase).
    const failed = this.freshError ? wrapText(this.freshError, pw - 16) : [];
    const ph = 34 + (wrapped.length + (failed.length ? failed.length + 1 : 0)) * 9;
    const x = Math.round(W / 2 - pw / 2), y = Math.round(Math.min(Math.max(top + 8, H * 0.5 - ph / 2), H - ph - 18));
    panel(ctx, x, y, pw, ph, { title: 'SAVE UNREADABLE' });
    let ty = y + 11;
    for (const l of wrapped) {
      if (l) drawText(ctx, l, W / 2, ty, { align: 'center', color: ty === y + 11 ? '#fee761' : '#c0cbdc' });
      ty += 9;
    }
    if (failed.length) ty += 9;
    for (const l of failed) {
      drawText(ctx, l, W / 2, ty, { align: 'center', color: '#f6757a' });
      ty += 9;
    }
    ui.begin(dt);
    if (!this.freshFocus) {
      ui.focus('fresh');
      this.freshFocus = true;
    }
    // Wide enough that its words stand clear of its pointed ends (at 124 they would reach both points).
    const label = 'START A NEW ADVENTURE', bw = Math.max(124, textWidth(label) + 28);
    if (button(ctx, ui, 'fresh', Math.round(W / 2 - bw / 2), y + ph - 20, bw, 13, label)) {
      const erased = !!app.store.unreadable; // a fresh start over an unreadable save erases it
      this.freshError = null;
      app.store.startFresh().then(() => { if (erased) forgetSave(app); }, (e) => { this.freshError = e?.message || 'The saved adventure could not be erased. Try again.'; });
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
    // Under the words, in red, why the last try failed where it threw (a save it could not open).
    const failed = this.retryError ? wrapText(this.retryError, pw - 16) : [];
    const ph = 34 + (wrapped.length + (failed.length ? failed.length + 1 : 0)) * 9;
    const x = Math.round(W / 2 - pw / 2), y = Math.round(Math.min(Math.max(top + 8, H * 0.5 - ph / 2), H - ph - 18));
    panel(ctx, x, y, pw, ph, { title: 'SERVER UNREACHABLE' });
    let ty = y + 11;
    for (const l of wrapped) {
      drawText(ctx, l, W / 2, ty, { align: 'center', color: '#c0cbdc' });
      ty += 9;
    }
    if (failed.length) ty += 9;
    for (const l of failed) {
      drawText(ctx, l, W / 2, ty, { align: 'center', color: '#f6757a' });
      ty += 9;
    }
    ui.begin(dt);
    if (!this.retryFocus) {
      ui.focus('retry');
      this.retryFocus = true;
    }
    const bw = 124;
    if (button(ctx, ui, 'retry', Math.round(W / 2 - bw / 2), y + ph - 20, bw, 13, this.retrying ? 'TRYING…' : 'TRY AGAIN') && !this.retrying) {
      this.retrying = true;
      this.retryError = null;
      app.store.init().catch((e) => { this.retryError = e?.message || 'The save could not be opened. Try again.'; }).finally(() => {
        this.retrying = false;
        ui.focus('play');
        ui.lock(0.25);
      });
    }
    ui.end();
  }

  pick(id) {
    const app = this.app;
    if (id === 'demo' && DEMO) {
      const actions = PRODUCT_URL ? [{ id: 'store', label: 'FULL GAME STORE PAGE' }] : [];
      this.dialogFrom = 'demo';
      this.dialog = new MenuDialog('Free demo', DEMO_DETAILS, actions);
      app.ui.focus('detail_close'); app.ui.lock(0.2);
      return;
    }
    if (id === 'spoils') app.go('spoils');
    else if (id === 'play' && this.firstRun) {
      app.choice = { hero: 'knight', mode: 's15', map: FIRST_MAP, diff: 'easy', nightmare: false };
      app.startRun();
      if (app.screenName === 'game') {
        app.settings.firstRunStarted = true;
        app.settings.map = FIRST_MAP;
        saveSettings(app.settings);
      }
    } else if (id === 'play') app.go('hero');
    else if (id === 'armory') app.go('armory');
    else if (id === 'codex') app.go('codex');
    else if (id === 'records') app.go('records', this.dailyVia === 'records' ? { tab: 'daily' } : {}); // its mark leads to what is new
    else if (id === 'daily') app.go('records', { tab: 'daily', from: 'daily' });
    else if (id === 'options') app.go('options');
  }
}

// The title's footer while the save in hand is not the one kept, said before the next run is played
// on it: a save a newer build of the game wrote, with the way to that build (storage.js newerFix);
// else a browser that refused the last write (store.kept), with where to keep a copy. The longest
// form that fits w; null while the save is kept.
export function saveWarning(app, w) {
  const store = app.store;
  if (store.newerSave) {
    const fix = globalThis.forestDesktop ? 'Update the game' : newerFix(store.mode);
    const forms = [`${NEWER}. ${fix}.`, `${NEWER_SHORT} · ${fix}`, `Newer save · ${fix}`];
    return forms.find((line) => textWidth(line) <= w) || fitText(forms[2], w);
  }
  if (store.mode === 'local' && store.kept === false) {
    const where = globalThis.forestDesktop ? 'PC' : 'browser';
    const forms = saveFiles(app)
      ? [`This ${where} could not save · SAVE FILE in Options`, 'Session only · Options → Save File', 'Save in Options', 'No autosave']
      : [`This ${where} could not save your progress`, 'No autosave'];
    return forms.find(line => textWidth(line) <= w) || fitText(forms.at(-1), w);
  }
  return null;
}

// ------------------------------------------------------------------- hero --

export { HeroScreen } from './hero-selection.js';

// ------------------------------------------------------------------- mode --

// The Survival map the trial screen shows, and BEGIN plays (data/maps.js): the one chosen
// (app.choice.map) while it is open; else the Darkwood where it is open (a save from before the
// maps spent every night there), else the last map open on the ladder.
export function shownMap(profile, chosen) {
  if (Object.hasOwn(MAPS, chosen ?? '') && mapOpen(profile, chosen)) return chosen;
  if (mapOpen(profile, 'forest')) return 'forest';
  return [...MAP_LADDER].reverse().find((m) => mapOpen(profile, m.id))?.id || FIRST_MAP;
}
// A dark plate behind centred lines of words (9 px apart, the first's top at y + 2), as wide as the
// longest: the trial screen's land and sky behind them can be as pale as the words themselves.
function wordsPlate(ctx, W, y, lines) {
  if (!lines.length) return;
  const w = Math.max(...lines.map((line) => textWidth(line))) + 12;
  ctx.fillStyle = 'rgba(13,11,20,0.62)';
  ctx.fillRect(Math.round(W / 2 - w / 2), y, w, lines.length * 9 + 4);
}
// A map tab's pips, a night won on Normal, Veteran, Elite: the stars' colours.
const PIP_WON = ['#fee761', '#c28569', '#c0cbdc'];

// Window onto the actual Survival scene, at native pixel scale even on narrow screens.
function mapTile(ctx, M, x, y, w, h, prof, open, on, focus) {
  const trim = focus ? ['#fff6c2', '#feae34'] : on ? ['#feae34', '#733e39'] : ['#5a6988', '#3a4466'];
  panel(ctx, x, y, w, h, { trim, rivets: false, fill: on ? '#3e2731' : '#15131f' });
  const iw = w - 6, ih = h - 16, mid = Math.round(x + w / 2);
  ctx.drawImage(trialScene('s15', true, M.id), Math.floor((SCENE.w - iw) / 2), Math.floor((SCENE.h - ih) / 2), iw, ih, x + 3, y + 3, iw, ih);
  if (!open) {
    ctx.fillStyle = focus ? 'rgba(13,11,20,0.28)' : 'rgba(13,11,20,0.52)';
    ctx.fillRect(x + 3, y + 3, iw, ih);
    padlock(ctx, mid - 5, y + 3 + Math.floor((ih - 9) / 2), 1, focus ? '#feae34' : '#8b9bb4', focus ? '#fee761' : '#c0cbdc');
  }
  const label = textWidth(M.short) <= w - 6 ? M.short : M.short.slice(0, 3);
  drawText(ctx, label, mid, y + h - 12, { align: 'center', color: on ? '#fee761' : focus ? '#ffffff' : open ? M.color : '#a3b2cc', outline: null });
  if (open) for (let d = 0; d < 3; d++) {
    ctx.fillStyle = mapWonOn(prof, M.id, d) ? PIP_WON[d] : '#3a4466';
    ctx.fillRect(mid - 7 + d * 5, y + h, 4, 2);
  }
}

// Keep the trial controls together on a tall device, with space for
// fingers and the music picker. Short laptop views keep the tight rows.
const trialInset = (W, H) => H > W ? clamp(Math.round((H - 335) * .34), 0, 130) : 0;
// Keep Begin fixed across difficulty changes. Reserve enough space for the
// longest Elite description, even when the current challenge has less text.
function trialTap(W, H, ty, stack) {
  const safe = view.safe, tall = H > W && H >= 355;
  const beside = !tall && W - safe.left - safe.right >= 360;
  const available = H - 7 - ty - (tall ? 71 : 60) - (stack ? 10 : 0) - (beside ? 0 : 7);
  const count = 3 + Number(stack) + Number(!beside);
  const h = Math.min(40, Math.round(40 * view.dpr / view.S), Math.floor(available / count));
  return h >= (tall || stack ? 25 : 17) ? h : 0;
}
const trialBack = (ctx, ui, W, H, tap) => {
  const tall = H > W && H >= 355;
  const h = Math.max(tall ? 22 : 13, tap);
  return button(ctx, ui, 'back', 14 + view.safe.left, H - h - 7,
    tall ? 68 : 50, h, 'BACK', { fallback: true });
};

export class ModeScreen {
  enter(app, params = {}) {
    this.app = app;
    this.t = 0;
    this.touchLayout = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    this.musicPicker = new CombatMusicPicker();
    this.oathPicker = new OathPicker(); // Survival's oaths (data/oaths.js), beside the Nightmare box
    playMusic('title'); // as on the hero screen (HeroScreen.enter)
    app.ui.lock(0.2);
    // A gate is a mode choice. If an imported save or a hero change
    // invalidated it, stay in camp rather than start another mode.
    this.gate = GATE_ROUTES.find(g => g.id === params.gate);
    if (this.gate) {
      if (!canPlay(app.store.profile, this.gate.mode, app.choice.hero)) return app.go('village');
      app.choice.mode = this.gate.mode;
    }
    // A trial this hero can't enter (yet) falls back to Survival.
    const kept = canPlay(app.store.profile, app.choice.mode, app.choice.hero);
    if (!kept) app.choice.mode = 's15';
    // A map chosen that is shut now (a fresh start since it was) falls back to the one shown in its
    // place. None chosen stays none, the row showing its default; nothing is saved for coming here.
    if (app.choice.map !== undefined && !mapOpen(app.store.profile, app.choice.map)) app.choice.map = shownMap(app.store.profile);
    // Back from a run with the trial as it was (HeroScreen's again): the focus starts on BEGIN.
    const direct = this.gate && this.gate.mode !== 's15';
    this.step = direct || (params.again && kept) ? 'difficulty' : 'destination';
    app.ui.focusId = this.step === 'difficulty' ? 'begin' : this.destinationFocus();
    if (direct && app.choice.mode === 'ranked') this.explainRanked();
  }

  destinationFocus() {
    const { store, choice } = this.app;
    return this.gate ? 'map_' + shownMap(store.profile, choice.map) : 'm_' + choice.mode;
  }

  explainRanked() {
    const { settings, ui, store } = this.app;
    if (settings.rankedNote) return;
    settings.rankedNote = true;
    saveSettings(settings);
    this.dialog = new MenuDialog('Always Elite', [
      'Unlimited Survival is always played on Elite. Early gems give extra XP. The horde reaches full strength at 2:00. There is no dawn.',
      'Equip gear before you enter. At the Armory, Second Wind grants a revive and Echo strengthens your opening attacks.',
      wonElite(store.profile) ? 'Your best time with each hero is kept as a personal record.' : 'Try Elite in Survival first. Your Ranked time is a personal record.',
    ], [], { closeLabel: 'CONTINUE' });
    ui.focus('detail_close');
    ui.lock(.2);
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
    // Keep the landscape artwork edge to edge. Size the controls to the
    // narrower safe region while leaving them centered on that artwork.
    H -= view.safe.bottom;
    const usable = W - 2 * Math.max(view.safe.left, view.safe.right);
    const challenge = this.step === 'difficulty';
    const inset = trialInset(W, H);
    header(ctx, W, challenge ? 'Choose your Challenge' : this.gate ? 'Choose your Map' : 'Choose your Destination',
      4 + Math.floor(inset / 2));
    if (this.dialog) {
      if (this.dialog.draw(ctx, ui, W, H, dt)) {
        this.dialog = null;
        ui.focus(challenge ? 'begin' : this.destinationFocus());
        ui.lock(.2);
      }
      return;
    }
    if (challenge) { this.drawDifficulty(ctx, W, H, dt, map); return; }
    if (H >= 230) drawRich(ctx, this.gate ? '{1  MAP}    ·    2  CHALLENGE' : '{1  DESTINATION}    ·    2  CHALLENGE',
      W / 2, 25 + Math.floor(inset / 2), { align: 'center', color: '#8b9bb4', hi: '#fee761' });
    ui.begin(dt);
    const hero = app.choice.hero;
    const modes = this.gate ? [] : Object.keys(MODES);
    const cw = Math.min(110, Math.floor((usable - 24) / Object.keys(MODES).length) - 6);
    const total = modes.length * cw + (modes.length - 1) * 6;
    let x = Math.round(W / 2 - total / 2);
    const y = H < 230 ? 27 : 41 + inset + clamp(Math.floor((H - 290) / 6), 0, 35);
    const ch = this.gate ? clamp(H - y - 125, 28, 54) : 84;
    let focusMode = null;
    let goOn = false; // Enter on an open trial or map goes on to the second step, as NEXT does
    // The trials, a row of choices: moving along it picks the trial in focus, if this hero may
    // enter it; up or down into it comes back to the one picked (ui.js group). Enter goes on to the
    // second step; a click picks the trial and puts the focus on NEXT, as the pointer's hover picks
    // nothing.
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
      // the Dungeon's stairs, Ranked's blood moon; in shadow while locked. Crop the sides
      // on a phone so the picture never covers the frame.
      const scene = trialScene(m, open, m === 's15' ? map : undefined);
      const sw = Math.min(SCENE.w, cw - 8), sx0 = Math.round(x + (cw - sw) / 2), sy0 = y + 5;
      ctx.fillStyle = '#0d0b14';
      ctx.fillRect(sx0 - 1, sy0 - 1, sw + 2, SCENE.h + 2);
      ctx.drawImage(scene, Math.floor((SCENE.w - sw) / 2), 0, sw, SCENE.h, sx0, sy0, sw, SCENE.h);
      if (!open) padlock(ctx, sx0 + Math.floor((sw - 18) / 2), sy0 + 13, 2, '#8b9bb4', '#c0cbdc');
      if (sel) {
        ctx.fillStyle = '#feae34';
        ctx.fillRect(x + 3, y + ch - 12, cw - 6, 9);
        drawText(ctx, 'SELECTED', x + cw / 2, y + ch - 11, { align: 'center', color: '#3e2731', outline: null });
      }
      const title = M.name.toUpperCase();
      drawText(ctx, textWidth(title) > cw - 6 ? title.split(' ')[0] : title, x + cw / 2, y + 52, { align: 'center', color: !open ? '#8b9bb4' : f || sel ? '#fee761' : '#c0cbdc' });
      // Under Survival the map's name in its colour (every map's is the same 15-minute night); under
      // Ranked, after its 'Endless', this hero's best time there, in amber. Both off the picture:
      // printed over its top edge, the time would run across the blood moon's sky.
      const best = m === 'ranked' && open ? prof.ranked[hero] : 0;
      if (best) {
        const line = [`${M.sub} · {best ${fmtTime(best)}}`, `${M.sub} · {${fmtTime(best)}}`].find((s) => textWidth(s.replace(/[{}]/g, '')) <= cw - 6);
        drawRich(ctx, line || `{${fmtTime(best)}}`, x + cw / 2, y + 61, { align: 'center', color: '#8b9bb4', hi: '#feae34' });
      } else {
        const name = MAPS[map].name, place = textWidth(name) <= cw - 10 ? name : name.replace(/^The /, '');
        const sub = !open ? DEMO ? 'FULL GAME' : 'LOCKED' : m === 's15' ? place : M.sub;
        drawText(ctx, fitText(sub, cw - 6), x + cw / 2, y + 61, { align: 'center', color: open && m === 's15' ? MAPS[map].color : '#8b9bb4' });
      }
      // This hero's wins here, a star for each (any win, then Veteran, Elite, Nightmare), down the
      // margin left of the picture, each in its own place whether the ones before it are won or not;
      // in a row along the top, the third and fourth would stand on the picture.
      if (open && m !== 'ranked') {
        const stars = featStars(prof, hero).filter((s) => s[3] === m), sx = Math.max(x + 5, Math.round((x + 1 + sx0) / 2 - 2.5));
        stars.forEach(([, col, got], i) => { if (got) drawText(ctx, '★', sx, y + 6 + i * 8, { color: col }); });
      }
      x += cw + 6;
    }
    const mode = app.choice.mode;
    if (mode === 'ranked') this.explainRanked();
    // The Survival maps (data/maps.js) in the order they open, a row of tabs under the trials while
    // Survival is the trial chosen. As along the trials and the difficulties, moving along it picks
    // the map in focus where it is open, and the pointer's hover never does; up or down into it
    // comes back to the map shown; Enter goes on to the second step, a click picks it. A map picked
    // is remembered with the settings, never for only coming to the screen. A shut one wears a
    // padlock and, in focus, says what opens it (below). All under the row moves down by its height.
    let focusMap = null;
    const tileH = clamp(this.gate ? H - y - ch - 89 : H - 205, 30, SCENE.h + 16), row = mode === 's15' ? tileH + 8 : 0;
    if (row) {
      const n = MAP_LADDER.length, gap = usable < 270 ? 2 : 4, margin = usable < 270 ? 6 : 12;
      const bw = Math.min(65, Math.floor((usable - 2 * margin - gap * (n - 1)) / n));
      const mx0 = Math.round(W / 2 - (n * bw + gap * (n - 1)) / 2), my = y + ch + 4;
      MAP_LADDER.forEach((M, i) => {
        const id = 'map_' + M.id, open = mapOpen(prof, M.id), on = map === M.id, mx = mx0 + i * (bw + gap);
        const activated = ui.item(id, mx, my, bw, tileH, { disabled: !open, group: 'map', home: on,
          help: open ? M.name + ' · ' + M.desc : M.name + ' · ' + lockReason(prof, 's15', hero, M.id) });
        if (activated) { if (input.pressed('confirm')) goOn = true;else ui.focus('next'); }
        const f = ui.focused(id);
        mapTile(ctx, M, mx, my, bw, tileH, prof, open, on, f);
        if (f) focusMap = M.id;
        if ((activated || (f && ui.focusSource !== 'pointer')) && open && !on) {
          map = app.choice.map = app.settings.map = M.id;
          saveSettings(app.settings);
        }
      });
    }
    if (this.gate) this.survivalBriefing(ctx, W, y, ch, map);
    const tw = Math.min(usable - 20, 360);
    // The focused trial's description, or what it takes to unlock it; under Survival the map's own
    // (data/maps.js desc), the one in focus on the row or else the one shown, or what opens a shut
    // one. Two lines kept for it, so nothing under it moves as the focus does; one where the map
    // row leaves a short screen no room for two (an 854 x 480 window's 427 x 240), cut short.
    const lockedFocus = focusMode && !canPlay(prof, focusMode, hero);
    const shutMap = !!focusMap && !mapOpen(prof, focusMap);
    const desc = shutMap ? `${DEMO ? '' : 'To unlock: '}${lockReason(prof, 's15', hero, focusMap)}`
      : focusMap ? MAPS[focusMap].desc
      : lockedFocus ? `${DEMO ? '' : 'To unlock: '}${lockReason(prof, focusMode, hero)}`
      : (focusMode || mode) === 's15' ? MAPS[map].desc : MODES[focusMode || mode].desc;
    // (rowDescN: the lines kept under the map row, which BEGIN's place keeps room for, below.)
    const rowDescN = H < 250 ? 1 : 2, descN = H > 295 ? 3 : row ? rowDescN : 2, lines = wrapText(desc, tw);
    if (lines.length > descN) lines[descN - 1] = fitText(lines.slice(descN - 1).join(' '), tw);
    // On a dark plate: a day map's sky behind it (the Sunscorch's, the Frostfell's) is as pale as the words.
    wordsPlate(ctx, W, y + ch + 3 + row, lines.slice(0, descN));
    lines.slice(0, descN).forEach((line, i) => drawText(ctx, line, W / 2, y + ch + 5 + row + i * 9, { align: 'center', color: shutMap || lockedFocus ? '#feae34' : '#c0cbdc' }));
    this.desc = desc; // what the slot tells (test/trial-maps.test.js reads it)
    const nextY = Math.min(H - 45, y + ch + row + 48);
    // Once a run has been played the second step opens on BEGIN, the difficulty chosen lit above it (as
    // back from a run: enter's again); a new save's on the difficulties, to choose one first.
    const nextW = H > W ? Math.min(210, usable - 36) : 128;
    const nextX = Math.round((W - nextW) / 2);
    const beside = nextX >= 70 + view.safe.left;
    const space = H - nextY - 7;
    const fit = beside ? space : Math.floor((space - 7) / 2);
    const tap = this.touchLayout && fit >= 24 ? Math.min(fit, 40, Math.round(40 * view.dpr / view.S)) : 0;
    if (button(ctx, ui, 'next', nextX, nextY, nextW, Math.max(H > W ? 24 : 16, tap), 'NEXT · CHALLENGE', { color: '#fee761', on: true }) || (goOn && !this.dialog)) {
      this.step = 'difficulty';
      ui.focus(mode === 'ranked' || prof.runs > 0 ? 'begin' : 'd_' + app.choice.diff);
      ui.lock(0.2);
    }
    // Back to the village, standing just inside its gate, where the way to this screen is.
    if (trialBack(ctx, ui, W, H, tap)) app.go('village', { atGate: true });
    keysHint(ctx, W, H);
    // Keep horizontal movement within the mode or map row.
    const items = ui.items;
    if (row && !ui.focusId?.startsWith('map_') && (input.pressed('left') || input.pressed('right')) && !input.pressed('up') && !input.pressed('down')) ui.items = items.filter(i => !i.id.startsWith('map_'));
    ui.end();ui.items = items;
    if (input.pressed('back')) app.go('village', { atGate: true });
  }

  // The east gate already chose Survival. Use the space above the maps
  // to explain what a win earns here, even before a new player's first win.
  survivalBriefing(ctx, W, y, h, map) {
    const { store, choice } = this.app, p = store.profile, land = MAPS[map];
    const w = Math.min(340, W - 20 - 2 * Math.max(view.safe.left, view.safe.right)), x = Math.round((W - w) / 2);
    const next = MAP_LADDER[MAP_LADDER.indexOf(land) + 1];
    const reward = !DEMO && !modeUnlocked(p, 'dungeon') ? 'Win to open the north gate to Dungeon Run'
      : next && !DEMO && !mapOpen(p, next.id) ? 'Win here to open ' + next.name.replace(/^The /, 'the ')
      : 'Survive 15 minutes and defeat the final boss';
    const art = h >= 50 && w >= 295;
    const center = W / 2 + (art ? 34 : 0), room = w - (art ? 86 : 16);
    panel(ctx, x, y, w, h - 2, { rivets: false, fill: '#171423' });
    if (art) ctx.drawImage(trialScene('s15', true, map), x + 5, y + Math.floor((h - SCENE.h - 2) / 2));
    const top = y + Math.floor((h - (h >= 41 ? 32 : 20)) / 2);
    drawText(ctx, 'Survival · ' + land.name, center, top, { align: 'center', color: '#fff3a8' });
    if (h >= 41) drawText(ctx, fitText(HEROES[choice.hero].title + ' · 15 minutes', room), center, top + 11,
      { align: 'center', color: '#c0cbdc' });
    drawText(ctx, fitText(reward, room), center, top + (h >= 41 ? 23 : 10), { align: 'center', color: '#fee761' });
  }

  drawPreparation(ctx, W, width, y, ranked) {
    const hero = this.app.choice.hero, p = this.app.store.profile;
    const oaths = this.app.choice.mode === 's15' ? this.app.choice.oaths || [] : [];
    const iron = oaths.includes('iron');
    if (this.prep?.hero !== hero || this.prep.p !== p || this.prep.iron !== iron) {
      this.prep = { hero, p, iron, ...elitePreparation(p, hero, oaths) };
    }
    const { armor, revives, name, cost, gear } = this.prep;
    const start = `Start with ${armor} armor · ${revives} revive${revives === 1 ? '' : 's'}`;
    const price = !name ? '' : cost > p.gold ? `Need ${fmtNum(cost - p.gold)} more gold` : `${fmtNum(cost)} gold`;
    const line = name ? `Armory · ${name} · ${price}` : gear;
    const lines = ranked ? ['Bonus XP · Full horde at 2:00', start, ...(line ? [line] : [])] : [line || start];
    const shown = lines.map(t => fitText(t, width - 8));
    wordsPlate(ctx, W, y, shown);
    shown.forEach((text, i) => drawText(ctx, text, W / 2, y + 2 + i * 9, { align: 'center', color: line && i === shown.length - 1 ? '#fee761' : '#c0cbdc' }));
  }

  drawDifficulty(ctx, W, H, dt, map) {
    const app = this.app, ui = app.ui, prof = app.store.profile, mode = app.choice.mode;
    const path = !this.gate ? '1  DESTINATION    ·    {2  CHALLENGE}' : mode === 's15' ? '1  MAP    ·    {2  CHALLENGE}' : this.gate.label;
    const inset = trialInset(W, H), tall = H > W && H >= 355, compact = H < 205;
    if (H >= 230) drawRich(ctx, path, W / 2, 25 + Math.floor(inset / 2), { align: 'center', color: '#8b9bb4', hi: '#fee761' });
    ui.begin(dt);
    const musicWasOpen = this.musicPicker.open, musicLock = ui.lockT, musicFocus = ui.focusId, musicSource = ui.focusSource;
    if (musicWasOpen) ui.lockT = Infinity;
    // The oaths' list, open, holds the screen as the music's does (OathPicker).
    const oathWasOpen = this.oathPicker.open && mode === 's15';
    if (oathWasOpen) ui.lockT = Infinity;
    const usable = W - 2 * Math.max(view.safe.left, view.safe.right);
    const width = Math.min(360, usable - 28), x = Math.round((W - width) / 2);
    const extra = H < 230 ? -14 : clamp(Math.floor((H - 290) / 6), 0, 35);
    const summaryY = compact ? 25 : 44 + extra + inset;
    panel(ctx, x, summaryY, width, compact ? 25 : 36, { rivets: false, fill: '#15131f' });
    const hero = HEROES[app.choice.hero], label = `${MODES[mode].name} · ${hero.title}`;
    drawText(ctx, label, W / 2, summaryY + (compact ? 3 : 7), { align: 'center', color: '#ead4aa' });
    // Under Survival the map, and whether a night has been won on it on the difficulty chosen,
    // or what its first win there pays (FIRST_WIN), shortened, then left out, where it doesn't fit.
    let mapLine = mode === 's15' ? MAPS[map].name : MODES[mode].sub;
    if (mode === 's15') {
      const diff = app.choice.diff || 'easy', d = DIFFICULTIES.indexOf(diff), dn = [NORMAL, VETERAN, ELITE][d]?.name || '';
      const forms = mapWonOn(prof, map, d) ? [`${mapLine} · won on ${dn}`] : [`${mapLine} · {first win on ${dn}: +${FIRST_WIN[diff]} gold}`, `${mapLine} · {+${FIRST_WIN[diff]} first win}`];
      mapLine = forms.find((f) => textWidth(f.replace(/[{}]/g, '')) <= width - 8) || mapLine;
    }
    this.mapLine = mapLine; // what the line tells (test/trial-maps.test.js reads it)
    if (mode === 'dungeon') mapLine = '3 floors · Defeat each guardian';
    if (mode === 'ranked') mapLine = 'No dawn · Set a personal best';
    drawRich(ctx, mapLine, W / 2, summaryY + (compact ? 14 : 21), { align: 'center', color: mode === 's15' ? MAPS[map].color : '#8b9bb4', hi: '#fee761' });
    const sceneRoom = width - Math.max(textWidth(mapLine.replace(/[{}]/g, '')), textWidth(label));
    if (!compact && sceneRoom >= 104) {
      ctx.drawImage(trialScene(mode, true, map), 12, 8, 40, 28, x + 5, summaryY + 4, 40, 28);
      const spr = SPR[hero.sprite], crop = heroCrop(spr), density = spr.hires || 1;
      const cw = Math.min(42 * density, crop.w), ch = Math.min(28 * density, crop.h);
      const face = spr.portrait;
      const sx = face ? face.cx - (cw >> 1) : crop.x + ((crop.w - cw) >> 1);
      const sy = face ? Math.min(face.top, crop.y) : crop.y;
      ctx.drawImage(crop.list[0].c, sx, sy, cw, ch,
        x + width - 26 - Math.round(cw / density / 2), summaryY + 32 - Math.round(ch / density), Math.round(cw / density), Math.round(ch / density));
    }
    const diffs = [NORMAL, VETERAN, ELITE];
    const ty = compact ? clamp(H - 110, 61, 80) : 96 + extra + Math.max(0, extra) + inset;
    const stack = W < 334 && H >= 300;
    const tap = this.touchLayout ? trialTap(W, H, ty, stack) : 0;
    const diffH = Math.max(tall ? 25 : 17, tap), modifierH = Math.max(tall ? 22 : 13, tap);
    const modifierY = ty + diffH + (compact ? 3 : 7);
    const descriptionY = modifierY + modifierH + (compact ? 2 : 4);
    if (mode === 'ranked') {
      drawText(ctx, 'ELITE · ENDLESS', W / 2, ty + 5, { align: 'center', color: '#fee761' });
      const best = prof.ranked[app.choice.hero] || 0;
      drawText(ctx, best ? `Personal best ${fmtTime(best)} · ${rankTitle(best)}` : 'Survive as long as you can', W / 2, ty + 22, { align: 'center', color: '#8b9bb4' });
      this.drawPreparation(ctx, W, width, ty + 41, true);
    } else {
      const bw = Math.min(90, Math.floor((width - 12) / 3)), gap = 6, bx = Math.round((W - bw * 3 - gap * 2) / 2);
      diffs.forEach((d, i) => {
        const id = 'd_' + d.id, on = app.choice.diff === d.id;
        const activated = button(ctx, ui, id, bx + i * (bw + gap), ty, bw, diffH, d.name.toUpperCase(), { on, help: d.desc, color: on ? '#fee761' : '#b5c3da', group: 'diff', home: on, offset: bw < 76 ? 5 : 0 });
        challengeShield(ctx, bx + i * (bw + gap) + 5, ty + Math.floor((diffH - 11) / 2), i);
        // Until the save has won a night, where a new player starts.
        if (d === NORMAL && totalWins(prof) === 0) drawText(ctx, 'START HERE', bx + i * (bw + gap) + bw / 2, ty - 10, { align: 'center', color: '#9ee562' });
        if ((activated || (ui.focused(id) && ui.focusSource !== 'pointer')) && !on) {
          app.choice.diff = app.settings.diff = d.id;saveSettings(app.settings);
        }
        if (activated) ui.focus('begin');
      });
      const elite = app.choice.diff === ELITE.id, nightmare = elite && app.choice.nightmare === true;
      const label = elite || usable < 240 ? NIGHTMARE.name.toUpperCase() : `${NIGHTMARE.name.toUpperCase()} · ELITE ONLY`;
      const boxW = checkboxWidth(label), oathW = 76;
      const centred = Math.round((W - boxW) / 2);
      const boxX = mode === 's15' ? Math.min(centred, W - view.safe.right - 6 - oathW - 8 - boxW) : centred;
      if (checkbox(ctx, ui, 'nightmare', boxX, modifierY, label, nightmare, { color: '#f6757a',
        disabled: !elite, h: modifierH, help: 'Choose Elite to enable Nightmare. ' + NIGHTMARE.desc })) {
        app.choice.nightmare = app.settings.nightmare = !nightmare;saveSettings(app.settings);
      }
      if (mode === 's15') this.oathPicker.draw(ctx, ui, boxX + boxW + 8, modifierY, oathW, app.choice.oaths || [], modifierH);
      const d = diffs.find(d => d.id === app.choice.diff) || NORMAL;
      const detail = mode === 'dungeon' && elite && !nightmare
        ? `Floor 1 starts with bonus XP. Full horde at 2:00. Foes hit twice as hard. Gold ×${DIFF_GOLD.hard}.`
        : d.desc;
      const lines = wrapText(detail, width - 8);
      const n = compact && elite ? 2 : 3;
      if (lines.length > n) lines.splice(n - 1, Infinity, fitText(lines.slice(n - 1).join(' '), width - 8));
      wordsPlate(ctx, W, descriptionY, lines);
      lines.forEach((line, i) => drawText(ctx, line, W / 2, descriptionY + 2 + i * 9, { align: 'center', color: '#c0cbdc' }));
      const prepY = descriptionY + (compact ? 20 : 29);
      if (nightmare) {
        const line = fitText(NIGHTMARE.desc, width - 8);
        wordsPlate(ctx, W, prepY, [line]);
        drawText(ctx, line, W / 2, prepY + 2, { align: 'center', color: '#f6757a' });
      } else if (elite) this.drawPreparation(ctx, W, width, prepY, false);
    }
    const controlsY = Math.min(tap ? H : H - 38, ty + diffH + modifierH + (tall ? 71 : 60));
    const musicH = Math.max(stack ? 22 : 16, tap), beginH = Math.max(stack ? 24 : 16, tap);
    // When Back shares the last row, leave a gap even beside a phone notch.
    const beside = tap && !tall && W - view.safe.left - view.safe.right >= 360;
    const left = beside ? 70 + view.safe.left : 0;
    const room = beside ? W - view.safe.right - left - 118 : usable - (stack ? 36 : 140);
    const musicW = Math.min(210, room);
    const centered = Math.round((W - musicW - (stack ? 0 : 108)) / 2);
    const musicX = beside ? clamp(centered, left, left + room - musicW) : centered;
    const beginX = stack ? musicX : musicX + musicW + 8;
    const musicRole = mode === 'dungeon' ? 'crypt' : 'battle';
    const cue = mode === 'dungeon' ? 'dungeon-crypt' : mapFor(mode, map).music;
    this.musicPicker.draw(ctx, ui, { x: musicX, y: controlsY, w: musicW, h: musicH }, app.settings.musicTracks?.[musicRole], musicRole, cue);
    if (button(ctx, ui, 'begin', beginX, controlsY + (stack ? musicH + 10 : 0), stack ? musicW : 100, beginH, 'BEGIN', { color: '#fee761', on: true })) {
      if (mode === 's15' && (app.choice.map ?? 'forest') !== map) app.choice.map = map;
      app.startRun();
    }
    const back = () => {
      if (this.gate && mode !== 's15') return app.go('village', { atGate: true });
      this.step = 'destination';
      ui.focus(this.destinationFocus());
      ui.lock(.2);
    };
    if (trialBack(ctx, ui, W, H, tap)) back();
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
      this.musicPicker.drawMenu(ctx, ui, W, H, app.settings.musicTracks?.[musicRole], id => {
        app.settings.musicTracks ??= {};
        app.settings.musicTracks[musicRole] = setMusicTrack(musicRole, id);
        saveSettings(app.settings);
      });
      ui.end();return;
    }
    if (mode !== 'ranked' && ui.lockT <= 0) {
      const modifier = app.choice.diff === ELITE.id ? 'nightmare' : mode === 's15' ? 'oaths' : null;
      if (ui.focusId?.startsWith('d_') && input.pressed('down')) ui.focus(modifier || 'begin');
      else if (ui.focusId === 'nightmare' && input.pressed('down')) ui.focus('begin');
      else if (ui.focusId === 'nightmare' && input.pressed('up')) ui.focus('d_' + app.choice.diff);
      else if (ui.focusId === 'oaths' && input.pressed('down')) ui.focus('begin');
      else if (ui.focusId === 'oaths' && input.pressed('up')) ui.focus('d_' + app.choice.diff);
      else if (ui.focusId === 'begin' && input.pressed('up')) ui.focus(modifier || 'd_' + app.choice.diff);
      if (ui.focusId === 'nightmare' || ui.focusId === 'oaths') {
        const onBox = ui.focusId === 'nightmare';
        if (mode === 's15' && input.pressed(onBox ? 'right' : 'left')) ui.focus(onBox ? 'oaths' : 'nightmare');
        else ui.take('left', 'right');
      }
    }
    if (ui.lockT <= 0 && (ui.focusId === 'begin' || ui.focusId === 'combat_music') &&
        (input.pressed('left') || input.pressed('right')) && !input.pressed('up') && !input.pressed('down')) {
      ui.focus(ui.focusId === 'begin' ? 'combat_music' : 'begin');
    }
    ui.end();
    if (input.pressed('back')) back();
  }

}

// ----------------------------------------------------------------- armory --

// A change made, but not one this browser kept (store.kept: a full localStorage, as on itch.io,
// where every game shares one): said, as the hero screen's transfer says it, not a silent loss.
export const unkept = (app) => (app.store.kept === false ? 'Could not save this change.' : null);

export { UPGRADE_GROUPS };
const ALL_RANKS = UPGRADES.reduce((n, u) => n + u.max, 0);
// A row's price, so the gold's reach shows down the whole list: its next rank's, and whether the
// gold in hand buys it.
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
  // afterRun: opened from a run's results; from: 'village', opened by the lodge's door there
  // (again: the village's own flag, handed back to it; after a run, false where the run opened a
  // land or a trial, so the trial screen starts at its destinations). Either way BACK returns to
  // the village.
  enter(app, { focus, afterRun = false, from = null, again } = {}) {
    this.touchLayout = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    this.afterRun = afterRun;
    this.fromVillage = from === 'village';
    this.again = again === undefined ? afterRun : again === true;
    const group = UPGRADE_GROUPS.find(([, , ids]) => ids.includes(focus));
    this.app = app;this.selected = group ? focus : DEBUG || !app.store?.profile ? 'might' : armoryStartRow(app.store.profile);this.busy = false;this.scroll = 0;this.seen = null;this.drag = null;
    this.bought = null; // the rank just bought, for its beat (armory-fx.js)
    app.ui.lock(0.2);app.ui.focusId = 'u_' + this.selected;
    if (!this.fromVillage) playMusic('title'); // the lodge's door keeps the village's own music playing
  }
  // Back where it was opened from: the title, onto UPGRADES; the village, before the lodge's door;
  // or, after a run's results, the village gate.
  exit() {
    if (this.busy) return;
    if (this.fromVillage) this.app.go('village', { again: this.again, at: 'armory' });
    else if (this.afterRun) this.app.go('village', { again: this.again, atGate: true });
    else this.app.go('title', { focus: 'armory' });
  }
  buy(u) {
    this.selected = u.id;
    if (this.busy) return;
    // A press right behind a purchase buys nothing (BUY_FX.lock): the second click of a double-click
    // would take the next, dearer rank.
    if (this.bought && this.bought.t < BUY_FX.lock) return;
    const app = this.app, p = app.store.profile, rank = p.up[u.id] || 0;
    if (!DEBUG && (rank >= u.max || !upgradeOpen(p, u) || p.gold < upgradeCost(u.id, rank))) return;
    this.busy = true;this.message = null;
    const cost = upgradeCost(u.id, rank), was = upgradeEffect(p, u.id), from = shownGold(this.bought, p.gold);
    // One activation buys one rank. The current row and scroll position stay put while saving.
    // A rank bought has its beat (armory-fx.js): the gold count's thunk under the coin's chime, a
    // step higher each rank, and the milestone's fanfare for the last; nothing waits on it.
    Promise.resolve().then(() => DEBUG ? app.store.setUpgrades({ [u.id]: rank >= u.max ? 0 : rank + 1 }) : app.store.buy(u.id, rank))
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
  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui, p = app.store.profile;
    if (this.bought && (this.bought.t += dt) > BUY_FX.life) this.bought = null;
    const soft = app.settings?.softFlash === true;
    app.scene.draw(ctx, W, H, dt, { campfire: false });dim(ctx, W, H, 0.65);
    const purse = shownGold(this.bought, p.gold);
    header(ctx, W, 'The Armory', 4, textWidth(fmtNum(purse)) + 15);
    goldTag(ctx, app, W - 6, 9, 'right', purse);
    if (this.dialog) {
      const action = this.dialog.draw(ctx, ui, W, H, dt);
      if (action === 'refund' && !this.busy) { this.busy = true;this.bought = null;Promise.resolve(app.store.refund()).then(() => { sfx('sell');this.message = unkept(app); }).catch(() => { this.message = 'Refund failed. Please try again.'; }).finally(() => { this.busy = false; }); }
      if (action) { this.dialog = null;ui.focus(action === 'refund' ? 'u_' + this.selected : 'refund');ui.lock(0.2); }
      return;
    }
    ui.begin(dt);
    const grantAt = PROGRESS.exclusionAt[0];
    const owned = UPGRADES.reduce((n, u) => n + Math.min(p.up[u.id] || 0, u.max), 0);
    const subtitle = p.effort < grantAt ? `Armory grant · ${PROGRESS.armoryGrant} gold at ${grantAt} kills · ${Math.floor(p.effort)}/${grantAt}` : `Permanent · all heroes · ${owned}/${ALL_RANKS} ranks`;
    drawText(ctx, subtitle, W / 2, 26, { align: 'center', color: p.effort < grantAt ? '#fee761' : '#8b9bb4' });
    const tap = this.touchLayout ? Math.min(40, Math.round(40 * view.dpr / view.S)) : 0;
    const safe = this.touchLayout ? view.safe : {};
    const layout = armoryLayout(W, H, tap, safe);
    const { portrait, ids, rows, x, top, listW, height, step, detailX, detailY, detailW, detailH, footerH, footerY, buyH } = layout;
    if (this.width !== W || this.height !== H) {
      this.width = W;this.height = H;this.drag = null;this.seen = null;this.scroll = 0;
    }
    // The groups' headings are rows of the list too, never in focus: the arrows walk the upgrades.
    const most = Math.max(0, rows.length * step - height), m = input.mouse;
    const focused = ids.findIndex(id => ui.focusId === 'u_' + id);
    if (focused >= 0 && ui.focusId !== this.seen) {
      // The row in view, and the heading over a group's first with it where the window has room.
      const r = rows.findIndex(row => row.items?.includes(ids[focused]));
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
    const coin = SPR.h_coin.frames[0].c;
    const cellW = portrait ? Math.floor((listW - 4) / 2) : listW;
    const cellH = step - (portrait ? 3 : 2);
    rows.forEach((row, r) => {
      const cy = top + r * step - this.scroll;
      if (row.head) {
        const hw = textWidth(row.head), hy = cy + Math.floor(step / 2) - 2;
        drawText(ctx, row.head, x + 4, hy, { color: '#8b9bb4' });
        ctx.fillStyle = '#3a4466';ctx.fillRect(x + 8 + hw, hy + 4, listW - 12 - hw, 1);
        return;
      }
      row.items.forEach((id, col) => {
        const cx = x + col * (cellW + 4), edge = cx + cellW - 5;
        const u = UPGRADES.find(u => u.id === id), rank = p.up[id] || 0;
        const open = upgradeOpen(p, u), maxed = rank >= u.max;
        // A pointer inspects even locked or unaffordable ranks. Only BUY spends gold.
        const inspect = input.device === 'touch' || input.device === 'mouse';
        const disabled = this.busy || (!inspect && !DEBUG && (maxed || !open || p.gold < upgradeCost(id, rank)));
        const noMouse = dragged || m.y < top || m.y >= top + height;
        const hit = ui.item('u_' + id, cx, cy, cellW, cellH, { noMouse, disabled });
        const f = ui.focused('u_' + id);
        // The keys' focus is the rank chosen; a pointer only passing over a row lights it and
        // chooses nothing (BUY keeps the rank the panel shows), and its click or tap chooses.
        // Enter buys the rank already chosen: on a row the mouse merely rests on, it chooses first.
        const chosen = this.selected === id;
        if (f && (ui.focusSource !== 'pointer' || hit)) this.selected = id;
        if (hit && !inspect && chosen) this.buy(u);
        const selected = this.selected === id;
        panel(ctx, cx, cy, cellW, cellH, { rivets: false, fill: selected ? '#241b2c' : '#15131f', trim: selected ? ['#fee761', '#be4a2f'] : f ? ['#8b9bb4', '#3a4466'] : ['#3a4466', '#262b44'] });
        rowWash(ctx, this.bought, id, cx, cy, cellW, cellH, soft);
        const icon = cellH >= 37 && cellW >= 124 ? 32 : 16;
        ctx.drawImage(SPR[UP_ICONS[id]].frames[0].c, cx + 3, cy + Math.floor((cellH - icon) / 2), icon, icon);
        const price = armoryRowPrice(p, id), wide = cellW >= 157;
        const count = portrait || wide || (!price && open), n = `${rank}/${u.max}`;
        // Two lines on the phone keep price and rank visible together.
        const nameX = cx + icon + 6, nameY = cy + Math.floor((cellH - (portrait ? 19 : 8)) / 2);
        const statsY = nameY + (portrait ? 11 : 0);
        const right = portrait ? nameX + 10 + (price ? textWidth(String(price.cost)) : 0) : wide ? edge - 31 : edge;
        let left = count && !wide ? edge - textWidth(n) : right;
        if (price) {
          const s = String(price.cost);
          left = right - textWidth(s) - 10;
          ctx.globalAlpha = price.can ? 1 : 0.6;ctx.drawImage(coin, left, statsY - 1);ctx.globalAlpha = 1;
          drawText(ctx, s, right, statsY, { align: 'right', color: price.can ? ['#fff3a8', '#fee761', '#feae34'] : '#8b9bb4' });
        } else if (!open) {
          left = right - 9;
          padlock(ctx, left, statsY - 1);
        }
        drawText(ctx, fitText(u.name, (portrait ? edge : left - 4) - nameX), nameX, nameY, { color: !open ? '#8b9bb4' : selected ? '#fee761' : '#ead4aa' });
        if (count && !rowStamp(ctx, this.bought, id, n, edge, statsY - 6)) drawText(ctx, n, edge, statsY, { align: 'right', color: maxed ? '#9ee562' : '#8b9bb4' });
      });
    });
    ctx.restore();
    if (most) {
      const thumb = Math.max(12, height * height / (rows.length * step));
      ctx.fillStyle = '#262b44';ctx.fillRect(x + listW + 3, top, 2, height);
      ctx.fillStyle = '#8b9bb4';ctx.fillRect(x + listW + 3, top + (height - thumb) * this.scroll / most, 2, thumb);
    }
    const selected = UPGRADES.find(u => u.id === this.selected), rank = p.up[selected.id] || 0, open = upgradeOpen(p, selected), maxed = rank >= selected.max;
    const cost = upgradeCost(selected.id, rank);
    const buyY = detailY + detailH - buyH - 8;
    panel(ctx, detailX, detailY, detailW, detailH, { rivets: false, fill: '#15131f' });
    // As the Codex's panel tells of its entry: the upgrade's icon three times over at its left
    // where there is room, its name in the gold gothic of the Codex's plate, so the two sibling
    // panels share one look, then what it gives.
    const big = detailW >= 200, tx = detailX + (big ? 65 : 9), tw = detailW - (big ? 74 : 18);
    // The icon pops about its middle as a rank is bought (iconScale).
    const pop = iconScale(this.bought, selected.id);
    if (big) itemMount(ctx, detailX + 33, detailY + 34, 26, 54, open ? '#feae34' : '#8b9bb4');
    if (big) { ctx.save();ctx.translate(detailX + 33 - 8 * pop, detailY + 34 - 8 * pop);ctx.scale(pop, pop);ctx.drawImage(SPR[UP_ICONS[selected.id]].frames[0].c, 0, 0);ctx.restore(); }
    let dy = detailY + 10;
    drawText(ctx, selected.name, tx, dy - 2, { color: ['#fff6c2', '#fee761', '#feae34', '#d77643'], font: 'gothic' });
    dy += 17;
    for (const [text, color] of [[selected.desc, '#c0cbdc'], [`Rank ${rank}/${selected.max}`, '#ead4aa'], currentLine(this.bought, selected.id, upgradeEffect(p, selected.id)), [!open ? shortNeed(needText(PROGRESS.locks.find(l => l.id === selected.lock))) : maxed ? 'Fully upgraded' : `Next: ${upgradeEffect({ ...p, up: { ...p.up, [selected.id]: rank + 1 } }, selected.id)}`, maxed ? '#9ee562' : '#feae34']]) {
      for (const line of wrapText(text, tw)) { if (dy < buyY - 13) drawText(ctx, line, tx, dy, { color });dy += 9; }
      dy += portrait || (tap && detailH < 174) ? 4 : 7;
    }
    // Individual starting values can differ from a rank's nominal increase.
    // Rebuild only on selection or a store response, never per animation frame.
    const hero = app.choice?.hero;
    if (hero && open && !maxed) {
      if (this.preview?.profile !== p || this.preview.id !== selected.id || this.preview.hero !== hero || this.preview.rank !== rank) {
        this.preview = { profile: p, id: selected.id, hero, rank, line: rankPreview(p, hero, selected.id) };
      }
      if (this.preview.line) {
        const label = HEROES[hero].short + ' · ' + this.preview.line;
        const lines = wrapText(label, tw);
        if (dy + lines.length * 10 < buyY - 5) {
          for (const line of lines) {
            drawText(ctx, line, tx, dy, { color: '#9ee562' });
            dy += 10;
          }
          dy += 3;
        }
      }
    }
    // Its ranks as pips, the one just bought lit, where the panel has room under the lines.
    if (dy + 5 < buyY - 13) rankPips(ctx, tx, dy - 2, rank, selected.max, this.bought, selected.id, soft);
    if (open && RANK_USE[selected.id] && !maxed) {
      const advice = wrapText(RANK_USE[selected.id], detailW - 20);
      const y = buyY - advice.length * 9 - 5;
      if (y >= dy + 7) advice.forEach((line, i) => drawText(ctx, line, detailX + detailW / 2, y + i * 9, { align: 'center', color: '#c0cbdc' }));
    }
    const canBuy = !this.busy && (DEBUG || (!maxed && open && p.gold >= cost));
    const buyLabel = this.busy ? 'SAVING...' : DEBUG ? (maxed ? 'CLEAR RANKS' : 'ADD RANK - FREE') : maxed ? 'FULLY UPGRADED' : !open ? 'LOCKED' : cost > p.gold ? `NEED ${cost - p.gold} MORE GOLD` : `BUY RANK · ${cost}`;
    const buyHelp = DEBUG || this.busy ? null : maxed ? 'Every hero already has the highest rank.'
      : !open ? needText(PROGRESS.locks.find(l => l.id === selected.lock))
        : cost > p.gold ? `Earn {${cost - p.gold} more gold} in a run or sell spare gear in the village.`
          : `Spend {${cost} gold} for one rank of ${selected.name}. Every hero gets the bonus.`;
    if (button(ctx, ui, 'buy_upgrade', detailX + 8, buyY, detailW - 16, buyH, fitText(buyLabel, detailW - 23), { color: '#fee761', disabled: !canBuy, help: buyHelp })) this.buy(selected);
    if (!portrait && detailY + detailH + 20 < footerY - 14) {
      const hint = input.device === 'touch' || input.device === 'mouse' ? 'Choose a rank, then BUY' : input.device === 'pad' ? `${padKey('A')} buys one rank` : 'ENTER buys one rank';
      wrapText(hint, detailW - 16).forEach((line, i) => drawText(ctx, line, detailX + detailW / 2, detailY + detailH + 9 + i * 9, { align: 'center', color: '#8b9bb4' }));
    }
    if (this.bought) {
      const tagCoin = W - 6 - textWidth(fmtNum(shownGold(this.bought, p.gold))) - 9;
      drawBuyFx(ctx, this.bought, { tagX: W - 6, tagY: 9, fromX: tagCoin, fromY: 12, toX: big ? detailX + 33 : detailX + detailW / 2, toY: big ? detailY + 34 : detailY + 14, stampX: detailX + detailW / 2, stampY: Math.round((Math.min(dy + 6, buyY - 13) + buyY) / 2) });
    }

    this.seen = ui.focusId;
    const toVillage = this.afterRun || this.fromVillage;
    const backW = portrait ? Math.floor((listW - 6) * .54) : toVillage ? 102 : 50;
    if (button(ctx, ui, 'back', portrait ? x : 14 + (safe.left || 0), footerY, backW, footerH, toVillage ? 'RETURN TO VILLAGE' : 'BACK', { fallback: true, disabled: this.busy })) return this.exit();
    // The keys, between BACK and REFUND ALL where both leave them room (the debug build's MAX ALL stands there).
    if (!DEBUG && !portrait && W >= 400) keysHint(ctx, W, H, 'ARROWS move · ENTER buy · ESC back');
    if (this.message) drawText(ctx, this.message, W / 2, footerY - 10, { align: 'center', color: '#f6757a' });
    if (button(ctx, ui, DEBUG ? 'clearall' : 'refund', portrait ? x + backW + 6 : W - 98 - (safe.right || 0), footerY, portrait ? listW - backW - 6 : 90, footerH, DEBUG ? 'CLEAR ALL' : 'REFUND ALL', {
      disabled: this.busy || !Object.values(p.up).some(Boolean),
      help: DEBUG ? null : 'Review a refund of {all ranks}. Confirming returns your gold and removes the bonuses for every hero.',
    })) {
      if (DEBUG) app.store.setUpgrades(Object.fromEntries(UPGRADES.map(u => [u.id, 0])));
      else {
        // What comes back: each rank's own price, as the refund pays it (shared/profile.js refundUpgrades).
        const returns = UPGRADES.reduce((n, u) => { for (let k = 0; k < Math.min(p.up[u.id] || 0, u.max); k++) n += upgradeCost(u.id, k);return n; }, 0);
        this.dialog = new MenuDialog('Refund upgrades?', [`Return ${owned === 1 ? 'your purchased rank' : `all ${owned} purchased ranks`} for ${fmtNum(returns)} gold.`, 'This removes their bonuses from future runs. You can buy them again.'], [{ id: 'refund', label: 'REFUND ALL UPGRADES' }]);ui.focus('detail_close');ui.lock(0.2);
      }
    }
    if (DEBUG && button(ctx, ui, 'maxall', portrait ? x : Math.round(W / 2 - 40), portrait ? 5 : H - 20, portrait ? 47 : 80, 13, 'MAX ALL')) app.store.setUpgrades(Object.fromEntries(UPGRADES.map(u => [u.id, u.max])));
    if (ui.lockT <= 0) {
      const at = ids.findIndex(id => ui.focusId === 'u_' + id);
      if (at >= 0) {
        ui.take('up', 'down', 'left', 'right');
        const page = Number(input.pressed('pageDown')) - Number(input.pressed('pageUp'));
        const columns = portrait ? 2 : 1;
        const vertical = page * Math.floor(height / step) || ui.listStep(Math.floor(at / columns), Math.ceil(ids.length / columns));
        const horizontal = Number(input.pressed('right')) - Number(input.pressed('left'));
        if (horizontal || vertical) {
          const next = armoryStep(layout, at, horizontal, vertical);
          if (!next) ui.focus(portrait && canBuy ? 'buy_upgrade' : 'back');
          else if (!portrait && horizontal > 0 && canBuy) ui.focus('buy_upgrade');
          else ui.focus('u_' + next);
          ui.focusSource = 'keys';
        }
      } else if (ui.focusId === 'buy_upgrade') {
        ui.take('up', 'down', 'left', 'right');
        if (input.pressed(portrait ? 'up' : 'left')) ui.focus('u_' + this.selected);
        if (portrait && input.pressed('down')) ui.focus('back');
      } else if (input.pressed('up')) {
        ui.take('up');ui.focus('u_' + this.selected);
      }
    }
    ui.end();if (input.pressed('back')) this.exit();
  }
}

// ------------------------------------------------------------------ codex --

// The collection in four tabs, a row of up to four tiles and a short panel under them: WEAPONS,
// with the exclusion slots last, RELICS, owned heroes' ULTIMATES and EVOLUTIONS, each tab telling
// how many are open. All within reach of the keys: the arrows walk the grid and it scrolls to
// follow, up off its top row onto the tabs; Q and E (a pad's shoulders) the tab before or after
// from anywhere; Page Up and Page Down a screenful at a time; the tile in focus is told in full in
// the panel under the grid, no window to open; Enter on an open weapon is a switch, out of runs or
// back in; Escape goes back to the title, onto CODEX. The wheel and a touch drag scroll it too.
export const CODEX_TILE = { min: 112, max: 152, h: 44, gap: 6, top: 54, foot: 30, detail: 88 };
// Each tab's name, and a short one for a tab too narrow for it. EVOLUTIONS, the fourth: every
// evolution, '???' until a run has made it (menu-copy.js evolutionEntries).
export const CODEX_TABS = [['weapon', 'WEAPONS', 'ARMS'], ['relic', 'RELICS', 'RELIC'], ['ult', 'ULTIMATES', 'ULTS'], ['evo', 'EVOLUTIONS', 'EVOS']];
let codexLastTab = 'weapon'; // the tab the Codex opens on: the one last left

// A profile's Codex, built from one codexEntries (which sanitizes the profile: shared/profile.js
// progressList and exclusionEntry): every entry; the menu's, where one discovery card replaces a
// wall of identical mystery requirements; and the evolutions', the weapons the Codex keeps '???'
// kept unnamed on them too. The Codex screen builds it once for each profile the store holds
// (CodexScreen.lists), not every frame.
function codexLists(p) {
  const entries = codexEntries(p), hidden = entries.filter((e) => e.hidden);
  const visible = entries.filter((e) => !e.hidden || e === hidden[0]).map((e) => (e === hidden[0] ? { ...e, hiddenCount: hidden.length } : e));
  const menu = ['feature', 'weapon', 'relic', 'ult'].flatMap((type) => visible.filter((e) => e.type === type));
  const evos = evolutionEntries(p, new Set(hidden.filter((e) => e.type === 'weapon').map((e) => e.id)));
  return { entries, menu, evos };
}

export function menuEntries(profile) {
  return codexLists(profile).menu;
}

// One tab's tiles, in the menu's order: the weapons' with the exclusion slots after them.
function tabTiles({ menu, evos }, tab) {
  if (tab === 'evo') return evos;
  return [...menu.filter((e) => e.type === tab), ...(tab === 'weapon' ? menu.filter((e) => e.type === 'feature') : [])];
}
export function codexTab(profile, tab) {
  return tabTiles(codexLists(profile), tab);
}
const tabOf = (e) => (e.type === 'feature' ? 'weapon' : e.type);
const tileId = (e) => `cx_${e.type}_${e.id}`;

// One horizontal browsing row, with a fixed detail panel beneath it. The row holds whole tiles
// (cols of them, as wide as fill it), so that every place it scrolls to (a tile at a time, by the
// keys, the wheel or a drag let go) shows them whole: a tile cut at the row's edge would leave
// slivers of its frame and icon there. The panel is as wide as the row.
export function codexLayout(W, H, n) {
  const C = CODEX_TILE, room = Math.min(620, W - 32);
  let cols = Math.max(1, Math.ceil((room + C.gap) / (C.max + C.gap)));
  if (cols > 1 && Math.floor((room - (cols - 1) * C.gap) / cols) < C.min) cols--;
  const cw = Math.min(C.max, Math.floor((room - (cols - 1) * C.gap) / cols));
  const step = cw + C.gap, gw = cols * step - C.gap, most = Math.max(0, n * step - C.gap - gw);
  return { cols, rows: 1, total: n, cw, ch: C.h, step, view: gw, most, gw,
    detail: Math.max(60, Math.min(180, H - C.top - C.h - C.foot - 34)), x0: Math.round((W - gw) / 2), y0: C.top };
}

const tileName = (e) => e.type === 'evo' ? evolutionName(e) : e.hiddenCount ? `${e.hiddenCount} hidden weapons` : codexName(e);
// An entry's 16 x 16 icon; an evolution's its own once made, before that its weapon's under a
// padlock (none for a weapon still hidden).
function entryIcon(ctx, e, x, y) {
  if (e.type !== 'evo') codexIcon(ctx, e, x, y);
  else if (e.open || !e.hideFrom) codexIcon(ctx, { type: 'weapon', id: e.open ? e.id : e.from, open: e.open }, x, y);
}
const slotsText = (used, level) => `${used} of ${level} exclusion slot${level === 1 ? '' : 's'} in use`;

// Whether Enter (or a click) on an entry switches it: an open weapon, back into runs, or out of
// them while an exclusion slot is free and it is not the last a run would offer (lastInPlay).
export function codexSwitchable(e, prof) {
  return e.type === 'weapon' && e.open && (e.home || ((prof.home?.length || 0) < exclusionState(prof).level && !lastInPlay(prof, e.id)));
}

// What the panel under the grid tells of an entry: what it does; shut, what opens it and how far
// along; an open weapon, whether runs offer it and the exclusion slots.
export function codexDetail(e, prof) {
  if (e.type === 'evo') return evolutionDetail(e);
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
    const need = PROGRESS.locks.find((l) => l.type === e.type && l.id === e.id)?.need;
    if (need === 'kills') lines.push({ text: EFFORT_NOTE, color: '#8b9bb4' });
    // A run's bosses count its crypt lords too.
    if (need === 'bosses') lines.push({ text: 'Crypt lords count as bosses', color: '#8b9bb4' });
  }
  const recipe = evolutionRecipe(e, prof);
  if (recipe) lines.push({ text: recipe, color: '#fee761' });
  if (e.type === 'relic' && e.open) {
    lines.push(`${PASSIVES[e.id].max} ranks · bonuses apply during a run`);
    // The evolutions it is known to make, once a run has made them.
    const evos = relicEvolutions(e.id, prof);
    if (evos) lines.push({ text: evos, color: '#fee761' });
  }
  if (e.type === 'weapon' && e.open) {
    if (e.home) lines.push({ text: `Excluded: never offered in runs · ${slotsText(used, slots.level)}`, color: '#f6757a' });
    else if (lastInPlay(prof, e.id)) lines.push({ text: 'Offered in runs · the last weapon a run offers stays in', color: '#feae34' });
    else if (used < slots.level) lines.push({ text: `Offered in runs · ${slotsText(used, slots.level)}`, color: '#9ee562' });
    else {
      const more = slots.next ? ` · ${slots.level ? 'another' : 'one'} at ${fmtNum(slots.next)} kills counted as on Veteran` : '';
      lines.push({ text: `Offered in runs · ${slots.level ? 'every exclusion slot in use' : 'no exclusion slot yet'}${more}`, color: '#feae34' });
    }
  }
  // Its fusion, last: on a short panel it is the line cut.
  const fuses = fusionRecipe(e);
  if (fuses) lines.push({ text: fuses, color: '#fee761' });
  return lines;
}

export class CodexScreen {
  enter(app) {
    this.app = app;
    this.scroll = 0; // horizontal pixels, easing to want
    this.want = 0;
    this.drag = null; // a press in the grid: where it began, and whether it has become a drag
    this.seen = null; // the focus last frame: a new one by the keys is scrolled into view
    this.shown = null; // the tile the panel tells of: the last in focus, kept while BACK has it
    this.tab = codexLastTab;
    // The seen list as the Codex opened (no NEW marks without one), and the new tiles shown in full
    // since: seen, once the Codex is left (exit).
    this.fresh = seenBox.read();
    this.looked = new Set();
    app.ui.lock(0.2);
    app.ui.focusId = tileId(tabTiles(this.lists(app.store.profile), this.tab)[0]);
  }

  // The Codex of the profile in hand (codexLists), built again only when the store holds another:
  // every change to a save is a new profile object (engine/storage.js).
  lists(prof) {
    if (this.listsFor !== prof) {
      this.listsFor = prof;
      this.listsOf = codexLists(prof);
    }
    return this.listsOf;
  }

  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui, prof = app.store.profile;
    app.scene.draw(ctx, W, H, dt, { campfire: false });
    dim(ctx, W, H, 0.6);
    header(ctx, W, 'The Codex');
    if (this.detailDialog) {
      if (this.detailDialog.draw(ctx, ui, W, H, dt)) {
        this.detailDialog = null;
        ui.focus('read_entry');
        ui.lock(0.2);
      }
      return;
    }
    ui.begin(dt);
    // A tile of another tab put in focus from outside: its tab shown.
    const lists = this.lists(prof);
    const held = [...lists.menu, ...lists.evos].find((e) => ui.focusId === tileId(e));
    if (held) this.setTab(tabOf(held));
    this.tabKeys(lists);
    this.tabs(ctx, ui, W, lists);
    const list = tabTiles(lists, this.tab);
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
      const can = codexSwitchable(e, prof), pointer = input.device === 'touch' || input.device === 'mouse';
      // A tile with nothing to switch: a pointer's press on it is a plain look, not a refusal.
      const showOnly = pointer && !(e.type === 'weapon' && e.open);
      // A finger has no hover to look first: its first tap on a tile not in focus only shows it.
      const look = input.device === 'touch' && ui.focusId !== fid;
      if (ui.item(fid, x, y, L.cw, L.ch, { noMouse: out, disabled: !can && !showOnly, held: look }) && can) this.toggle(e);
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
    const clipped = shown && this.drawDetail(ctx, shown, L.x0, L.y0 + L.ch + 34, L.gw, L.detail);
    const shownIndex = Math.max(0, list.indexOf(shown));
    // A finger moves the strip by dragging it sideways (scrollGrid); a mouse also by its wheel.
    // Said only where the strip is longer than its window, in the words of the device in hand.
    const how = !L.most ? '' : input.device === 'touch' ? ' · DRAG THE TILES' : input.device === 'pad' ? ' · D-PAD TO BROWSE' : input.device === 'kb' ? ' · ARROWS TO BROWSE' : ' · SCROLL TO BROWSE';
    drawText(ctx, `${shownIndex + 1} / ${list.length}${how}`, W / 2, L.y0 + L.ch + 11, { align: 'center', color: '#8b9bb4' });
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true })) return this.exit();
    if (clipped && button(ctx, ui, 'read_entry', W - 82, H - 20, 68, 13, 'READ MORE')) {
      this.detailDialog = new MenuDialog(tileName(shown), codexDetail(shown, prof));
      ui.focus('detail_close');
      ui.lock(0.2);
    }
    // ENTER's word only on a weapon it would switch (codexSwitchable): on any other tile it does nothing.
    const weapon = at >= 0 && codexSwitchable(list[at], prof);
    keysHint(ctx, W, H, clipped ? 'Q/E tabs · ESC back' : `ARROWS move · Q/E tabs · ${weapon ? `ENTER ${list[at].home ? 'include' : 'exclude'} · ` : ''}ESC back`);
    if (at >= 0 && ui.lockT <= 0) {
      const dir = ui.listStep(at, list.length, true);
      if (dir) { ui.take('left', 'right');ui.focus(tileId(list[clamp(at + dir, 0, list.length - 1)])); }
      if (input.pressed('up')) { ui.take('up');ui.focus('ct_' + this.tab); }
      if (input.pressed('down')) { ui.take('down');ui.focus(clipped ? 'read_entry' : 'back'); }
    }
    if (ui.focused('read_entry') && ui.lockT <= 0 && input.pressed('up')) { ui.take('up');ui.focus(tileId(shown)); }
    ui.end();
    this.seen = ui.focusId;
    if (input.pressed('back')) this.exit();
  }

  exit() {
    seenBox.add('codex', this.looked || []);
    codexLastTab = this.tab;
    this.app.go('title', { focus: 'codex' });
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
  tabs(ctx, ui, W, lists) {
    const all = [...lists.entries, ...lists.evos], n = CODEX_TABS.length;
    const tw = Math.min(104, Math.floor((W - 32) / n)), tx = Math.round((W - n * tw - 4 * (n - 1)) / 2);
    CODEX_TABS.forEach(([id, label, short], i) => {
      const of = all.filter((e) => e.type === id), bid = `ct_${id}`, on = this.tab === id;
      const count = `${of.filter((e) => e.open).length}/${of.length}`;
      // Its name in full where the tab has room, else its short one, without the count at the last.
      const fresh = all.some((e) => tabOf(e) === id && isNewEntry(e, this.fresh) && !this.looked.has(seenKey(e)));
      const text = [`${label} ${count}`, `${short} ${count}`].find((t) => textWidth(t) <= tw - (fresh ? 20 : 10)) || short;
      if (button(ctx, ui, bid, tx + i * (tw + 4), 25, tw, 14, text, { on, group: 'codex_tabs', home: on })) this.setTab(id);
      if (ui.focused(bid) && ui.focusSource !== 'pointer') this.setTab(id);
      // A NEW mark while the tab holds a new entry not yet shown in full.
      if (fresh) newDot(ctx, tx + i * (tw + 4) + tw - 9, 30);
    });
  }

  // Q and E (a pad's shoulders): the tab before or after, round and round; the focus goes with it,
  // onto the new tab's button from the tabs, onto its first tile from the grid.
  tabKeys(lists) {
    const ui = this.app.ui, dir = input.pressed('tabNext') - input.pressed('tabPrev');
    if (!dir || ui.lockT > 0) return;
    const i = CODEX_TABS.findIndex(([id]) => id === this.tab);
    const to = CODEX_TABS[(i + dir + CODEX_TABS.length) % CODEX_TABS.length][0];
    const first = tabTiles(lists, to)[0];
    const onTabs = ui.focusId?.startsWith('ct_') || !first;
    this.setTab(to);
    ui.focusId = onTabs ? `ct_${to}` : tileId(first);
    ui.focusSource = 'keys';
    sfx('ui');
  }

  // Enter, Space or a click on an open weapon: out of runs, or back in (codexSwitchable; on any
  // other tile the UI denies the keys, and a pointer's press only shows it).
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
  // where the panel has room (the tile's 16 pixels alone would leave the panel a box of a line or
  // two), then all codexDetail tells of it, the lines past its room cut short; a failed save first,
  // in red. The hidden weapons' card has no icon to show.
  drawDetail(ctx, e, x, y, w, h) {
    panel(ctx, x, y, w, h, { title: tileName(e), fill: '#15131f', rivets: false });
    const big = w >= 300 && h >= 64 && !e.hidden, tx = x + (big ? 68 : 10), tw = w - (big ? 78 : 20);
    if (big) {
      itemMount(ctx, x + 34, y + 36, Math.min(26, h - 40), 54, e.open ? '#ce925d' : '#5a6988');
      ctx.save();ctx.translate(x + 10, y + 12);ctx.scale(3, 3);entryIcon(ctx, e, 0, 0);ctx.restore();
    }
    const lines = codexDetail(e, this.app.store.profile);
    if (this.message) lines.unshift({ text: this.message, color: '#f6757a' });
    const rows = lines.flatMap((l) => {
      const o = typeof l === 'string' ? { text: l } : l;
      return wrapText(o.text, tw).map((text) => ({ text, color: o.color || '#c0cbdc' }));
    });
    const room = Math.floor((h - 16) / 9);
    if (rows.length > room) rows[room - 1].text = fitText(rows[room - 1].text + '…', tw);
    rows.slice(0, room).forEach((r, i) => drawRich(ctx, r.text, tx, y + 11 + i * 9, { color: r.color, hi: '#fee761' }));
    return rows.length > room;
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
    // bracket at its foot.
    entryIcon(ctx, e, x + 4, y + Math.floor((h - 16) / 2));
    const tx = x + 23, room = w - 27, ty = y + 6;
    drawText(ctx, fitText(tileName(e), sw ? room - 17 : room), tx, ty, { color: !open ? (f ? '#c0cbdc' : '#8b9bb4') : f ? '#fee761' : '#ead4aa' });
    const lines = wrapText(e.home ? 'Excluded from runs' : e.type === 'evo' ? evolutionSummary(e) : codexSummary(e), room);
    if (lines.length > 2) lines[1] = fitText(lines.slice(1).join(' '), room);
    lines.slice(0, 2).forEach((line, i) => drawText(ctx, line, tx, ty + 9 + i * 9, { color: e.home ? '#f6757a' : open ? '#c0cbdc' : '#c28569' }));
    if ((!open && e.type !== 'evo') || (e.type === 'feature' && e.next)) codexBar(ctx, tx, y + h - 9, room - 3, e.progress, '#feae34');
    if (sw) codexSwitch(ctx, x + w - 18, ty + 1, !e.home);
    // New since this browser last looked: a green dot in its corner.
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
// NEXT bar too, ui/results.js heroGoalBar).
export function codexBar(ctx, x, y, w, k, col) {
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = '#262b44';
  ctx.fillRect(x + 1, y + 1, w - 2, 2);
  ctx.fillStyle = col;
  ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * clamp(k, 0, 1)), 2);
}

// A line cut to fit a width, with an ellipsis.
// ---------------------------------------------------------------- records --

// The day whose DAILY tab this visit has shown: the title's mark for that day's night then goes (in
// memory only, nothing saved; a page load brings it back while the night is unplayed).
let dailyLooked = '';

// Puts text on the clipboard; resolves true once it is there. The Clipboard API is refused in a
// frame of another site's that was not let use it (itch.io's) and is missing on plain http; the
// browser's copy command on a hidden text box still copies there while the press that asked for it
// is fresh. In a frame the copy command goes first, elsewhere the Clipboard API, each the other's
// fallback.
function copyText(text) {
  let framed = true;
  try { framed = globalThis.self !== globalThis.top; } catch {}
  const byApi = () => {
    try {
      const writing = globalThis.navigator?.clipboard?.writeText(text);
      return writing ? writing.then(() => true, () => false) : Promise.resolve(false);
    } catch {
      return Promise.resolve(false);
    }
  };
  if (framed) return copyByCommand(text) ? Promise.resolve(true) : byApi();
  return byApi().then((ok) => ok || copyByCommand(text));
}

// The copy command on a hidden, read-only text box holding text (no keyboard comes up for it, and
// at 12pt a phone does not zoom to it), the focus given back where it was; true once the browser
// says it copied.
function copyByCommand(text) {
  const doc = globalThis.document, was = doc?.activeElement;
  let box = null, copied = false;
  try {
    box = doc.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    Object.assign(box.style, { position: 'fixed', top: '0', left: '-9999px', fontSize: '12pt' });
    doc.body.appendChild(box);
    box.focus({ preventScroll: true });
    box.select();
    box.setSelectionRange(0, text.length);
    copied = doc.execCommand('copy') === true;
  } catch {}
  try {
    box?.remove();
    if (was && was !== doc.activeElement) was.focus({ preventScroll: true });
  } catch {}
  return copied;
}

export class RecordsScreen {
  enter(app, params = {}) { this.app = app;this.tab = params.tab === 'daily' ? 'daily' : 'overview';this.from = params.from === 'daily' ? 'daily' : 'records';if (this.tab === 'daily') app.ui.focusId = 'daily_play';this.page = 0;app.ui.lock(0.2); }

  // Keep the text at least a line apart. Wide screens use both columns.
  // Compact windows can turn a page using the footer, keys or wheel.
  table(ctx, W, H, count, room, headings = 0) {
    const ui = this.app.ui;
    const capacity = Math.max(1, Math.floor(room / LINE_STEP) - headings);
    const cols = W >= 440 && count > capacity ? 2 : 1;
    const perPage = capacity * cols, pages = Math.ceil(count / perPage);
    if (this.pageTab !== this.tab) this.page = 0;
    this.pageTab = this.tab;
    this.page = clamp(this.page, 0, pages - 1);
    this.paged = pages > 1;
    if (this.paged) {
      const before = this.page;
      const direction = Number(input.pressed('pageDown')) - Number(input.pressed('pageUp')) || Math.sign(input.mouse.wheel);
      if (direction && ui.lockT <= 0) this.page = clamp(this.page + direction, 0, pages - 1);
      const x = W - 116, y = H - 20;
      if (button(ctx, ui, 'records_prev', x, y, 26, 13, '<', { disabled: this.page === 0 })) this.page--;
      if (button(ctx, ui, 'records_next', W - 40, y, 26, 13, '>', { disabled: this.page === pages - 1 })) this.page++;
      if (before !== this.page && this.tab === 'ranked') {
        const index = HERO_ORDER.findIndex(hero => 'record_' + hero === ui.focusId);
        const row = index < 0 ? 0 : index % perPage;
        ui.focus('record_' + HERO_ORDER[Math.min(count - 1, this.page * perPage + row)]);
      }
      drawText(ctx, `${this.page + 1} / ${pages}`, x + 51, y + 3, { align: 'center', color: '#c0cbdc' });
    }
    const offset = this.page * perPage, length = Math.min(count - offset, perPage);
    return { cols, offset, length, per: Math.ceil(length / cols) };
  }
  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui, p = app.store.profile;
    app.scene.draw(ctx, W, H, dt, { campfire: false });dim(ctx, W, H, 0.65);header(ctx, W, 'Records');
    if (this.dialog) { if (this.dialog.draw(ctx, ui, W, H, dt)) { this.dialog = null;ui.focus(this.recordFocus);ui.lock(0.2); }return; }
    ui.begin(dt);
    this.paged = false;
    // The shoulders and Q/E change sections from anywhere, as in the Codex.
    const tabs = ['overview', 'heroes', 'ranked', 'daily', 'history'], tw = Math.min(100, Math.floor((W - 24 - 8 * (tabs.length - 1)) / tabs.length));
    const isTab = id => tabs.some(tab => id === 'records_' + tab);
    const onTabs = isTab(ui.focusId);
    if (onTabs && this.lastFocus && !isTab(this.lastFocus) && ui.focusSource !== 'pointer') ui.focusId = 'records_' + this.tab;
    const arrow = onTabs && Number(input.pressed('right')) - Number(input.pressed('left'));
    const changeTab = Number(input.pressed('tabNext')) - Number(input.pressed('tabPrev')) || arrow;
    if (changeTab && ui.lockT <= 0) {
      const current = arrow ? ui.focusId.slice('records_'.length) : this.tab;
      this.tab = tabs[(tabs.indexOf(current) + changeTab + tabs.length) % tabs.length];
      ui.focusId = 'records_' + this.tab;
      ui.focusSource = 'keys';
      ui.take('left', 'right');
      sfx('ui');
    }
    const tx = Math.round(W / 2 - (tabs.length * tw + 8 * (tabs.length - 1)) / 2);
    for (const [i, id] of tabs.entries()) {
      const fid = 'records_' + id, on = this.tab === id;
      const label = id === 'overview' && textWidth('OVERVIEW') > tw - 6 ? 'TOTALS' : id.toUpperCase();
      if (button(ctx, ui, fid, tx + i * (tw + 8), 28, tw, 15, label, { on, group: 'records_tabs', home: on })) this.tab = id;
    }
    if (this.tab === 'heroes') this.drawHeroes(ctx, W, H, p);
    if (this.tab === 'daily') this.drawDaily(ctx, W, H);
    if (this.tab === 'history') this.drawHistory(ctx, W, H);
    // OVERVIEW opens with the save's Journey (shared/journey.js), its bar and its seven parts two to
    // a row, then the counts. Worked out once a visit.
    const j = this.tab === 'overview' ? (this.journey ??= journey(p)) : null;
    const rows = this.tab === 'heroes' || this.tab === 'daily' || this.tab === 'history' ? [] : this.tab === 'overview' ? [
      ['Journey', `${j.pct}%`], ...journeyRows(j),
      ['Nights won', String(p.wins.s15.reduce((a,b) => a+b, 0))],
      ['First wins', `${mapWins(p)}/${3 * MAP_LADDER.length}`], // each map won on each difficulty
      ['Dungeons cleared', String(p.wins.dungeon.reduce((a,b) => a+b, 0))],
      ['Runs played', fmtNum(p.runs)], ['Monsters slain', fmtNum(p.kills)],
      ['Most kills / run', fmtNum(p.best.kills)], ['Highest level', String(p.best.level)],
      // The heroes recruited and the evolutions found are told among the Journey's parts above.
      ['Longest night', fmtTime(p.best.s15)], ['Deepest floor', p.best.dungeon >= 4 ? 'Conquered' : String(p.best.dungeon || '—')],
    ] : HERO_ORDER.map(h => [HEROES[h].title, p.ranked[h] ? `${fmtTime(p.ranked[h])} · ${rankTitle(p.ranked[h])}` : 'No record']);
    // RANKED's heroes in two columns where one would squeeze them under a line's height and the
    // screen is wide enough (8 px rows at 270 high, each stripe wiping the name above). Every stripe
    // goes down before any text.
    const ranked = this.tab === 'ranked';
    const { cols, per, offset, length } = ranked ? this.table(ctx, W, H, rows.length, H - 86)
      : { cols: 1, per: rows.length, offset: 0, length: rows.length };
    const visible = rows.slice(offset, offset + length);
    const w = cols > 1 ? Math.min(600, W - 24) : Math.min(380, W - 24), x = Math.round((W - w) / 2), step = Math.min(22, Math.floor((H - 86) / Math.max(1, per)));
    const colW = Math.floor((w - 6) / cols), at = (i) => [x + 3 + Math.floor(i / per) * colW, 61 + (i % per) * step];
    if (rows.length) panel(ctx, x, 54, w, per * step + 12, { rivets: false, fill: '#15131f' });
    ctx.fillStyle = '#1d1b2a';
    visible.forEach((_, i) => { if ((i % per) % 2 === 0) { const [cx, y] = at(i); ctx.fillRect(cx, y - 2, colW - (cols > 1 ? 2 : 0), step); } });
    visible.forEach(([label, value, secondLabel, secondValue], i) => {
      const [cx, y] = at(i);
      const hero = HERO_ORDER[offset + i], fid = 'record_' + hero;
      if (ranked && ui.item(fid, cx + 3, y - 2, colW - 6, step)) {
        const best = p.ranked[hero] || 0;
        this.recordFocus = fid;
        this.dialog = new MenuDialog(HEROES[hero].title, [best ? `Personal best: ${fmtTime(best)} · ${rankTitle(best)}` : 'No Ranked run recorded for this hero yet.', modeUnlocked(p, 'ranked') ? 'Unlimited Survival uses Elite rules. Ranked records your best time with each hero.' : 'Beat the Dungeon with the Necromancer to open the west gate for Unlimited Survival (Ranked).']);ui.focus('detail_close');ui.lock(0.2);
      }
      const paired = secondLabel !== undefined, width = paired ? Math.floor(colW / 2) : colW;
      drawText(ctx, fitText(label, width - textWidth(value) - 18), cx + 7, y, { color: ranked && ui.focused(fid) ? '#fee761' : '#c0cbdc' });
      if (j && i === 0) {
        const barX = cx + textWidth(label) + 18;
        codexBar(ctx, barX, y + 2, cx + colW - 15 - textWidth('100%') - barX, j.pct / 100, '#feae34');
      }
      const ink = v => /^(\d+)\/\1$/.test(v) ? '#9ee562' : '#fee761';
      drawText(ctx, value, cx + width - 7, y, { align: 'right', color: value === 'No record' ? '#5a6988' : ink(value) });
      if (secondLabel) {
        drawText(ctx, fitText(secondLabel, width - textWidth(secondValue) - 18), cx + width + 7, y, { color: '#c0cbdc' });
        drawText(ctx, secondValue, cx + colW - 7, y, { align: 'right', color: ink(secondValue) });
      }
    });
    if (!this.paged) keysHint(ctx, W, H, 'Q/E tabs · ESC back');
    if (button(ctx, ui, 'back', 14, H - 20, 50, 13, 'BACK', { fallback: true }) || input.pressed('back')) return app.go('title', { focus: this.from });
    this.lastFocus = ui.focusId;
    ui.end();
  }

  // HISTORY (shared/history.js): the last runs, the latest first, each its day, hero, map or trial
  // and time on the clock, and how it ended.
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
      drawText(ctx, fitText(what, w - (step >= 18 ? 20 : 54)), x + 10, y, { color: '#c0cbdc' });
      if (step >= 18) drawText(ctx, fitText(how, w - 20), x + 10, y + 9, { color: e.v ? '#9ee562' : e.x ? '#f6757a' : '#8b9bb4' });
      else drawText(ctx, e.v ? 'WON' : e.x ? 'FELL' : 'LEFT', x + w - 10, y, { align: 'right', color: e.v ? '#9ee562' : '#f6757a' });
    });
  }

  // DAILY (data/daily.js): today's night, the same for everyone, with a hero chosen here (the last
  // one chosen first; after a page load, the hero of the latest run); the first try today, as a
  // line to paste anywhere (COPY), and how many days in a row have been played.
  drawDaily(ctx, W, H) {
    const app = this.app, ui = app.ui, key = dailyKey(), night = dailyNight(key), done = app.settings.daily;
    dailyLooked = key; // the title's mark for it goes, for this visit
    const w = Math.min(380, W - 24), x = Math.round((W - w) / 2), cx = W / 2;
    panel(ctx, x, 54, w, Math.min(H - 80, 150), { rivets: false, fill: '#15131f' });
    drawText(ctx, `TODAY'S NIGHT · ${dailyDate(key)}`, cx, 62, { align: 'center', color: '#fee761' });
    drawText(ctx, MAPS[night.map].name, cx, 74, { align: 'center', color: MAPS[night.map].color });
    drawText(ctx, fitText(`Veteran · ${dailyOaths(night)} · heat ${heatOf(night.oaths)}`, w - 12), cx, 86, { align: 'center', color: '#f6757a' });
    // No PLAY in the demo: the day's map is drawn from the full game's ladder, and a demo run there
    // is refused at its end with everything it found (shared/demo.js demoChoiceFor).
    if (DEMO) { drawText(ctx, 'FULL GAME', cx, 110, { align: 'center', color: '#8b9bb4' });return; }
    const owned = HERO_ORDER.filter((id) => app.store.profile.heroes.includes(id));
    if (!owned.includes(app.choice.hero)) app.choice.hero = owned[0] || 'knight';
    const hero = HEROES[app.choice.hero] || HEROES.knight;
    if (owned.length > 1) {
      const sw = Math.min(220, w - 16), d = stepper(ctx, ui, 'daily_hero', Math.round(cx - sw / 2), 98, sw, 'HERO', hero.title);
      if (d) { app.choice.hero = owned[(owned.indexOf(app.choice.hero) + d + owned.length) % owned.length];sfx('select'); }
    } else drawText(ctx, hero.title, cx, 101, { align: 'center', color: '#8b9bb4' });
    if (button(ctx, ui, 'daily_play', Math.round(cx - 50), 115, 100, 15, 'PLAY', { color: '#fee761' })) {
      // With a receipt still pending, app.go's guardedGo (ui/flow.js) sends this to the spoils
      // screen and takes the day's night out of the choice.
      app.choice.mode = 's15';
      app.choice.daily = night;
      app.startRun();
      return;
    }
    const today = done && done.key === key;
    drawText(ctx, today ? 'Played today: more tries are practice' : 'The first try each day counts', cx, 134, { align: 'center', color: '#8b9bb4' });
    if (!done) {
      if (!totalWins(app.store.profile)) drawText(ctx, fitText('A Veteran night under oaths: hard for a new save', w - 12), cx, 146, { align: 'center', color: '#8b9bb4' });
      return;
    }
    const line = dailyLine(done, MAPS[done.map]?.name || 'The Darkwood', HEROES[done.hero]?.title || '');
    const lines = wrapText(line, w - 70).slice(0, 2);
    lines.forEach((ln, i) => drawText(ctx, ln, x + 8, 144 + i * 9, { color: today ? '#ead4aa' : '#8b9bb4' }));
    // COPIED only once the copy is made (copyText answers later), FAILED when no way copied it.
    const copyLabel = this.copied === line ? 'COPIED' : this.copyFailed === line ? 'FAILED' : 'COPY';
    if (button(ctx, ui, 'daily_copy', x + w - 58, 144, 50, 13, copyLabel, { color: this.copyFailed === line ? '#f6757a' : '#9ee562' })) {
      this.copied = this.copyFailed = null;
      copyText(line).then((ok) => { if (ok) this.copied = line; else this.copyFailed = line; });
    }
    // The days in a row only while they still run on: played today, or yesterday with today's to come.
    const n = done.streak || 1, alive = today || done.key === dailyKey(Date.now() - 864e5);
    drawText(ctx, `${today ? 'Today' : 'Last ' + dailyDate(done.key)}${alive ? ` · ${n} day${n === 1 ? '' : 's'} in a row` : ''}`, cx, 170, { align: 'center', color: '#8fb8ff' });
  }

  // HEROES: what each hero has won, by mode and difficulty. A column for a night won, then one
  // each for a night won on Veteran, on Elite and in a Nightmare, and the same four for the Dungeon
  // (ladder.js featStars), each star in its colour, and what the colours are under them.
  drawHeroes(ctx, W, H, p) {
    // Two columns where one would give rows under a line's height and the screen is wide enough
    // (6 px rows at 270 high), narrower star cells to fit; stripes before any text.
    const { cols, per, offset, length } = this.table(ctx, W, H, HERO_ORDER.length, H - 112, 1);
    const visible = HERO_ORDER.slice(offset, offset + length);
    const w = cols > 1 ? Math.min(560, W - 24) : Math.min(380, W - 24), x = Math.round((W - w) / 2);
    const step = Math.min(18, Math.floor((H - 112) / (per + 1))), cell = cols > 1 ? 12 : 14, colW = Math.floor((w - 6) / cols);
    // The centre of column j in column c: the Dungeon's four at the right, a cell's gap, the night's before them.
    const cx = (c, j) => Math.round(x + 3 + (c + 1) * colW - 7 - cell / 2 - (7 - j) * cell - (j < 4 ? cell : 0));
    panel(ctx, x, 54, w, (per + 1) * step + 12, { rivets: false, fill: '#15131f' });
    for (let c = 0; c < cols; c++) {
      drawText(ctx, 'NIGHT', Math.round((cx(c, 0) + cx(c, 3)) / 2), 61, { align: 'center', color: '#8b9bb4' });
      drawText(ctx, 'DUNGEON', Math.round((cx(c, 4) + cx(c, 7)) / 2), 61, { align: 'center', color: '#8b9bb4' });
    }
    const at = (i) => [Math.floor(i / per), 61 + ((i % per) + 1) * step];
    ctx.fillStyle = '#1d1b2a';
    visible.forEach((h, i) => { if ((i % per) % 2 === 0) { const [c, y] = at(i); ctx.fillRect(x + 3 + c * colW, y - 2, colW - (cols > 1 ? 2 : 0), step); } });
    visible.forEach((h, i) => {
      const [c, y] = at(i);
      const left = x + 10 + c * colW;
      drawText(ctx, fitText(HEROES[h].title, cx(c, 0) - left - 5), left, y, { color: p.heroes.includes(h) ? '#c0cbdc' : '#5a6988' });
      featStars(p, h).forEach(([, col, got], j) => drawText(ctx, got ? '★' : '·', cx(c, j), y, { align: 'center', color: got ? col : '#3a4466' }));
    });
    // The key: a win's star (gold for a night, green for the Dungeon), then the three marks.
    const key = [[['#fee761', '#9ee562'], 'won'], [['#c28569'], 'Veteran'], [['#c0cbdc'], 'Elite'], [['#e43b44'], 'Nightmare']];
    const star = textWidth('★') + 1, gap = 10, words = key.map(([cols, t]) => cols.length * star + textWidth(' ' + t));
    let kx = Math.round(W / 2 - (words.reduce((s, v) => s + v, 0) + gap * (key.length - 1)) / 2);
    const ky = 54 + (per + 1) * step + 18;
    key.forEach(([cols, t], k) => {
      cols.forEach((col, c) => drawText(ctx, '★', kx + c * star, ky, { color: col }));
      drawText(ctx, ' ' + t, kx + cols.length * star, ky, { color: '#8b9bb4' });
      kx += words[k] + gap;
    });
  }
}

// ---------------------------------------------------------------- options --

// Use the same portable file on the desktop and in the browser so players can
// take an existing profile with them. A server keeps its own authoritative save.
const saveFiles = (app) => app.store.mode === 'local' && typeof app.store.exportSave === 'function';

// A pad's button is no gesture to the browser, which then opens no new tab and no file picker and
// says nothing: true where the browser tells so and the press was a pad's. Elsewhere (a key, a
// click, a browser without userActivation) the old way runs unchanged.
const noGesture = () => input.device === 'pad' && globalThis.navigator?.userActivation?.isActive === false;

// A mouse and keyboard share a page. PlayStation shows its own button names.
const controlsDevice = () => input.device === 'mouse' ? 'kb' : input.device === 'pad' && input.pad.ps ? 'ps' : input.device;

// A phone on its side has space for two banks of seven rows. Keep the
// drawing and hit areas together, including the footer and paused Options.
function optionsLayout(W, H, embedded) {
  const touch = input.device === 'touch';
  const left = touch ? view.safe.left : 0, right = touch ? view.safe.right : 0;
  const width = W - left - right, height = H - (touch ? view.safe.bottom : 0);
  const wide = touch && width >= 406 && width > height && height >= 176;
  const tall = touch && !wide && height >= 350;
  const w = wide ? Math.min(256, Math.floor((width - 22) / 2)) : Math.min(tall ? 274 : 220, width - 30);
  const x = left + Math.round((width - (wide ? 2 * w + 8 : w)) / 2);
  const half = Math.floor((w - 4) / 2);
  if (wide || tall) {
    const count = wide ? 7 : embedded ? 13 : 14;
    const step = Math.min(40, Math.floor((height - (wide ? 38 : 52)) / count));
    const h = step - (step >= 30 ? 5 : 3);
    const start = wide ? 32 : 36;
    const line = i => start + i * step;
    const at = i => [x, line(i) + (wide ? 0 : i >= 11 ? 12 : i >= 10 ? 6 : i >= 3 ? 3 : 0)];
    const help = at(count - 2), back = at(count - 1);
    return { x, w, h, half, step, y: start, gap: wide ? 0 : 6,
      effects: wide ? [x + w + 8, start] : at(3), screen: at(wide ? 3 : 10),
      back: [...back, w, h], controls: [...help, half, h], credits: [x + half + 4, help[1], w - half - 4, h] };
  }
  // A short embed or a phone with bottom insets may lose a few more rows.
  // Keep the footer together so the last settings can never cover Back.
  if (height < 228) {
    const n = embedded ? 11 : 12, step = Math.floor((height - 30) / (n + 1));
    const h = Math.min(13, step), y = 25, third = Math.floor((w - 8) / 3), foot = height - h - 2;
    return { x, w, h, half, y, step, gap: 1, compact: true,
      effects: [x, y + 3 * step], screen: [x, y + 10 * step],
      back: [x, foot, third, h], controls: [x + third + 4, foot, w - 2 * third - 8, h],
      credits: [x + w - third, foot, third, h] };
  }
  const foot = height - 46, rows = 11;
  const y = clamp(foot - (rows + (embedded ? 0 : 1)) * 13 - (embedded ? 0 : 2), 24, 36);
  const step = clamp(Math.floor((foot - y - 13 - (embedded ? 0 : 8)) / (embedded ? rows - 1 : rows)), 13, 17);
  return { x, w, h: 13, half, step, y, gap: clamp(foot - y - 13 - rows * step, 2, 8),
    effects: [x, y + 3 * step], screen: [x, y + 10 * step],
    back: [left + 14, height - 20, 50, 13], controls: [x, height - 44, half, 15], credits: [x + half + 4, height - 44, w - half - 4, 15] };
}

export class OptionsScreen {
  enter(app) {
    this.app = app;
    this.confirmReset = false;
    this.musicMenu = null;
    this.dialog = null;
    this.incoming = null; // a save read from a file, waiting on LOAD THIS SAVE
    this.visit = (this.visit || 0) + 1; // a file read late, after Options was left, opens nothing
    app.ui.lock(0.2);
    app.ui.focusId = 'o_music';
  }

  // A dialog in place of the one shown, its first choice (or BACK) in focus; `from` takes the focus
  // when it closes.
  say(title, lines, actions = [], from = 'o_savefile', focus = actions[0]?.id || 'close') {
    this.dialog = new MenuDialog(title, lines, actions);
    this.dialogFrom = from;
    this.app.ui.focus('detail_' + focus);
    this.app.ui.lock(0.2);
  }

  // SAVE TO FILE: the save as a text file in the downloads.
  exportSave() {
    const name = downloadSave(this.app.store);
    if (name) this.say('Save file', [
      globalThis.forestDesktop ? 'Choose where to save your copy.' : `Your save is downloading as ${name}.`,
      'Use LOAD FROM FILE in Options to bring it back or move to another device.',
    ]);
    else this.say('Save file', ['Could not export the save.']);
  }

  // LOAD FROM FILE: a file picked, then offered (offerSave). A pad's press opens no picker
  // (noGesture): said, with the button again for a key or a click.
  importSave() {
    if (noGesture()) return this.say('Load from file', ['A gamepad button cannot open the file picker. Press Enter or click LOAD FROM FILE.'], [{ id: 'import', label: 'LOAD FROM FILE' }]);
    const visit = this.visit;
    pickSaveFile().then((text) => {
      if (text !== null && visit === this.visit) this.offerSave(text);
    });
  }

  // A file's text read as a save: a confirmation naming what it holds, or why it can't be loaded (a
  // save a newer build of the game wrote loads once the page is reloaded into that build).
  offerSave(text) {
    const store = this.app.store, prof = store.readSaveFile(text);
    if (!prof) {
      const next = globalThis.forestDesktop ? 'Update the game and try again.' : 'Reload the page, then load it.';
      const why = store.newerSaveFile(text) ? `${NEWER}. ${next}` : 'That file is not a Forest Survivor save. Nothing was changed.';
      return this.say('Load from file', [why]);
    }
    this.incoming = prof;
    this.incomingFusions = store.saveFileFusions?.(text) || []; // the fusion recipes the file's save had learned
    const source = store.saveFileEdition?.(text);
    const warning = saveTransferNote(source, store.profile.heroes, prof.heroes);
    const total = DEMO ? DEMO_HEROES.length : HERO_ORDER.length;
    this.say('Load this save?', [
      { text: `${fmtNum(prof.gold)} gold · ${prof.heroes.length}/${total} heroes · ${fmtNum(prof.runs)} run${prof.runs === 1 ? '' : 's'}`, color: '#fee761' },
      ...(warning ? [{ text: warning, color: '#ffb56e' }] : []),
      'Loading replaces your progress and clears recent run history. Save a copy first to keep your current adventure.',
    ], [{ id: 'load', label: 'LOAD THIS SAVE', color: '#f6757a' }], 'o_savefile', 'close');
  }

  // LOAD THIS SAVE: in place of this browser's, and the settings' memory of the old one forgotten
  // as on an erase (forgetSave).
  loadSave() {
    const visit = this.visit, app = this.app, prof = this.incoming, fusions = this.incomingFusions || [];
    this.incoming = this.incomingFusions = null;
    app.store.importSave(prof, fusions).then((kept) => {
      if (kept) forgetSave(app);
      if (visit !== this.visit) return;
      // Held for this visit only where the browser keeps no save (store.kept false): the file is
      // what carries it to the next visit.
      if (kept && app.store.kept === false) this.say('Loaded for this visit', [globalThis.forestDesktop
        ? 'The save could not be written to disk. Keep the file and load it again next time.'
        : 'This browser could not keep the save, so it lasts until this tab closes. Keep the file, and load it again next time.']);
      else if (kept) this.say('Save loaded', ['Your adventure is ready.']);
      else this.say('Load from file', [app.store.newerSave ? app.store.unsavedChange : 'Storage could not keep the imported save. Your previous adventure is still available.']);
    }, () => { if (visit === this.visit) this.say('Load from file', ['The save could not be loaded.']); });
  }

  draw(ctx, W, H, dt, embedded = false) {
    const app = this.app, ui = app.ui, s = app.settings;
    // app.applySettings is the one place a change reaches the sound and a run under way.
    const changed = () => {
      saveSettings(s);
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
      if (this.dialogFrom === 'controls' && this.controlsDevice !== controlsDevice()) {
        this.controlsDevice = controlsDevice();
        this.dialog.lines = controlLines();
        this.dialog.scroll = 0;
        this.dialog.drag = null;
      }
      const shown = this.dialog, action = shown.draw(ctx, ui, W, H, dt);
      if (action === 'reset') {
        const visit = this.visit;
        // Said once it is done: the Options under the dialog show nothing of an erase.
        app.store.reset().then(() => {
          forgetSave(app);
          if (visit === this.visit) this.say('Progress erased', ['Your adventure starts over. Sound and display settings were kept.'], [], 'back');
        }, () => {
          if (visit === this.visit) this.say('Erase save', [app.store.newerSave ? app.store.unsavedChange : 'Your adventure could not be erased. Please try again.'], [], 'o_reset');
        });
      }
      if (action === 'export') this.exportSave();
      if (action === 'import') this.importSave();
      if (action === 'load') this.loadSave();
      // Another dialog in its place (say): it stays.
      if (action && this.dialog !== shown) return null;
      if (action === 'close') this.incoming = null;
      if (action === 'low' || action === 'standard') {
        const low = action === 'low';
        Object.assign(s, { softFlash: low, shake: !low, numbers: !low, weather: !low });
        changed();
      }
      if (action) { this.dialog = null;ui.focus(this.dialogFrom || 'o_music');this.dialogFrom = null;ui.lock(0.2); }
      return null;
    }
    ui.begin(dt);
    const layout = optionsLayout(W, H, embedded), { w, h, half, step, gap } = layout;
    let { x, y } = layout;
    let d = stepper(ctx, ui, 'o_music', x, y, w, 'MUSIC VOLUME', `${Math.round(s.music * 100)}%`, { h, level: s.music });
    if (d) {
      s.music = clamp(Math.round(s.music * 10 + d) / 10, 0, 1);
      changed();
    }
    y += step;
    if (button(ctx, ui, 'o_tracks', x, y, half, h, 'CHOOSE MUSIC', { help: MUSIC_HELP })) this.musicMenu = new MusicMenu(app);
    if (button(ctx, ui, 'o_weapon_sounds', x + half + 4, y, w - half - 4, h, 'WEAPON SOUNDS')) {
      // The page by its file name: a host without folder pages (itch.io) refuses 'sound-lab/'. This
      // game stays its opener, which hears each sound applied there (weapon-sounds.js) even where the
      // page's storage is not this frame's, and which its way back returns to. A pad's press opens
      // no tab in a browser (noGesture): said instead of nothing.
      if (noGesture() && !globalThis.forestDesktop) this.say('Weapon sounds', ['A gamepad button cannot open the sound page in a new tab. Press Enter or click WEAPON SOUNDS.'], [], 'o_weapon_sounds');
      else window.open(new URL('sound-lab/index.html', document.baseURI).href, '_blank');
    }
    y += step;
    d = stepper(ctx, ui, 'o_sfx', x, y, w, 'SOUND EFFECTS', `${Math.round(s.sfx * 100)}%`, { h, level: s.sfx });
    if (d) {
      s.sfx = clamp(Math.round(s.sfx * 10 + d) / 10, 0, 1);
      changed();
      sfx('hit');
    }
    [x, y] = layout.effects;
    // FLASHES: FULL, or SOFT for eyes that want less: white flashes held to FLASH_SOFT, crits in
    // steady gold, no white pulse on a boss's bar.
    if (stepper(ctx, ui, 'o_flash', x, y, w, 'FLASHES', s.softFlash ? 'SOFT' : 'FULL', { h })) {
      s.softFlash = !s.softFlash;
      changed();
    }
    y += step;
    for (const [key, label] of [['shake', 'SCREEN SHAKE'], ['numbers', 'DAMAGE NUMBERS'], ['weather', 'WEATHER'], ['crt', 'CRT SCANLINES']]) {
      if (stepper(ctx, ui, 'o_' + key, x, y, w, label, s[key] ? 'ON' : 'OFF', { h })) {
        s[key] = !s[key];
        changed();
      }
      y += step;
    }
    // Share an existing row so both toggles fit even in paused phone layouts.
    if (button(ctx, ui, 'o_fps', x, y, half, h, `SHOW FPS ${s.fps ? 'ON' : 'OFF'}`, {
      group: 'display', home: true, help: 'Show the game’s frame rate in the bottom left corner.',
    })) {
      s.fps = !s.fps;
      changed();
    }
    const showTips = s.menuHelp !== false;
    if (button(ctx, ui, 'o_help', x + half + 4, y, w - half - 4, h, `MENU TIPS ${showTips ? 'ON' : 'OFF'}`, {
      group: 'display', help: 'Hover, hold a touch or pause on a menu choice to see a tip. Turn off to hide these tips.',
    })) {
      s.menuHelp = !showTips;
      changed();
    }
    y += step;
    if (stepper(ctx, ui, 'o_bone_king', x, y, w, 'BONE KING', s.boneKingLegs === true ? 'LEGGED' : 'FLOATING', { h })) {
      s.boneKingLegs = s.boneKingLegs !== true;
      changed();
    }
    [x, y] = layout.screen;
    const full = fullscreenState();
    const fullLabel = full === 'game' ? 'EXIT FULLSCREEN' : full === 'host' ? 'HOST FULLSCREEN' : 'FULLSCREEN';
    if (button(ctx, ui, 'o_full', x, y, half, h, fullLabel)) {
      const visit = this.visit;
      app.toggleFullscreen(reason => {
        if (this.visit !== visit || this.dialog || this.musicMenu) return;
        const host = reason === 'host';
        // Fullscreen is there and the request was still turned down: the press was no gesture to
        // the browser (a pad's button), so a key or a click is what it needs.
        const refused = !host && input.device !== 'touch' && fullscreenState() === 'available';
        const exit = input.device === 'touch' ? 'Use the hosting page or browser to leave fullscreen.' : 'Press Esc or use the hosting page to leave fullscreen.';
        const lines = host ? ['The game already fills this screen.', exit]
          : refused ? ['Fullscreen needs a key press or a click.', 'Press F11, or click FULLSCREEN with the mouse.']
            : ['Fullscreen is unavailable here.', 'Try the fullscreen control on the hosting page or in the browser menu.'];
        this.say(host ? 'Host fullscreen' : refused ? 'Fullscreen' : 'Fullscreen unavailable', lines, [], 'o_full');
      });
    }
    if (button(ctx, ui, 'o_effects', x + half + 4, y, w - half - 4, h, 'EFFECTS PRESETS')) {
      this.dialogFrom = 'o_effects';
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
      // SAVE FILE beside it where the save is this browser's alone (saveFiles): its dialog writes
      // the save to a file or reads one back.
      const files = saveFiles(app), rw = files ? w - half - 4 : w;
      if (files && button(ctx, ui, 'o_savefile', x, y, half, h, 'SAVE FILE')) {
        const location = globalThis.forestDesktop ? 'PC' : 'browser';
        const note = app.store.newerSave
          ? 'A newer version wrote this save. You can export the original file. Update the game to continue.'
          : app.store.kept === false
          ? `This ${location} could not save your progress. Save to a file before you leave or reload. Load that file next time to continue.`
          : `This ${location} saves your progress automatically. Save a copy to a file to back it up or play on another device.`;
        this.say('Save file', [note],
          [{ id: 'export', label: 'SAVE TO FILE' }, { id: 'import', label: 'LOAD FROM FILE' }]);
      }
      if (button(ctx, ui, 'o_reset', x + w - rw, y, rw, h, 'RESET PROGRESS', { color: '#f6757a' })) {
        this.dialogFrom = 'o_reset';
        this.dialog = new MenuDialog('Erase progress?', ['This deletes your gold, heroes, equipment, upgrades and records.', 'This cannot be undone.'], [{ id: 'reset', label: 'ERASE ALL PROGRESS', color: '#f6757a' }]);ui.focus('detail_close');ui.lock(0.2);
      }
      y += step;
    }
    if (button(ctx, ui, 'back', ...layout.back, 'BACK', { fallback: true }) || input.pressed('back')) {
      if (embedded) return 'close';
      return app.go('title', { focus: 'options' });
    }
    if (button(ctx, ui, 'controls', ...layout.controls, 'CONTROLS')) {
      this.controlsDevice = controlsDevice();
      this.say('Controls', controlLines(), [], 'controls');
    }
    if (button(ctx, ui, 'credits', ...layout.credits, 'CREDITS')) {
      this.dialogFrom = 'credits';
      this.dialog = new MenuDialog('Credits', [
        ...(DEMO ? ['Fang & Feather was written for Forest Survivor. It uses CC0 recordings by Versilian Studios and contributors.'] : [
          'Fang & Feather and Watchfire were written for Forest Survivor. Fang & Feather uses CC0 recordings by Versilian Studios and contributors.',
          'Additional CC0 music by nene, Juhani Junkala, cynicmusic, MintoDog, Umplix and Cal McEachern.',
        ]),
        'Field recordings by Joseph Sardin and Nicholas A. Judy (CC0).',
        'Sound effects: 0 A.D. by Wildfire Games, Flare, UFO: Alien Invasion, MegaGlest, Ardentryst, HyperRogue, Lugaru HD by Wolfire Games, Teeworlds by Magnus Auvinen and contributors (CC BY-SA); OpenClonk by K-Pone (CC BY); artisticdude, Ogrebane, Jan Schupke, Stendhal, Endless Sky, M.A.R.S. (CC0 / public domain)',
        'Art: drawn for the game, with CC0 packs by Foozle, Luis Zuno (ansimuz), 0x72, Pixel-Boy and AAA, ETTiNGRiNDER and the Dungeon Crawl Stone Soup artists; the Knight by Mattz Art; weapon effects from Sprite Fusion\'s pixel-art VFX by Hugo Duprez (MIT).',
        'UI: Foozle Lucifer RPG UI and Kenney Fantasy UI Borders (CC0).',
        'Fonts: Pixtura12 by eishiya; Jacquard by Sarah Cadigan-Fried (SIL OFL).',
        'Full credits and licenses for the music, sounds and art are included with the game.',
      ]);ui.focus('detail_close');ui.lock(0.2);
    }
    if (!layout.compact) keysHint(ctx, W, H, 'ARROWS adjust · ENTER select · ESC back');
    // Enter the two audio choices from either full-width volume row. Geometric
    // navigation otherwise skips the pair for the next centred control. The same goes for
    // FULLSCREEN and EFFECTS PRESETS under the Bone King's row, and Left and Right keep to that row.
    // Where SAVE FILE shares RESET PROGRESS's row, each of the two is under one of that pair: Down
    // from FULLSCREEN is SAVE FILE, and Up from RESET PROGRESS is EFFECTS PRESETS.
    if (ui.lockT <= 0) {
      const inAudioRow = ui.focusId === 'o_tracks' || ui.focusId === 'o_weapon_sounds';
      const inScreenRow = ui.focusId === 'o_full' || ui.focusId === 'o_effects';
      const saves = !embedded && saveFiles(app);
      let target = null;
      if (ui.focusId === 'o_music' && input.pressed('down') || ui.focusId === 'o_sfx' && input.pressed('up')) target = 'o_tracks';
      else if (ui.focusId === 'o_bone_king' && input.pressed('down')) target = 'o_full';
      else if (ui.focusId === 'o_reset' && input.pressed('up')) target = saves ? 'o_effects' : 'o_full';
      else if (inAudioRow) {
        if (input.pressed('left')) target = 'o_tracks';
        else if (input.pressed('right')) target = 'o_weapon_sounds';
        else if (input.pressed('up')) target = 'o_music';
        else if (input.pressed('down')) target = 'o_sfx';
      } else if (inScreenRow) {
        if (input.pressed('left')) target = 'o_full';
        else if (input.pressed('right')) target = 'o_effects';
        else if (input.pressed('up')) target = 'o_bone_king';
        else if (input.pressed('down')) target = !embedded ? (saves && ui.focusId === 'o_full' ? 'o_savefile' : 'o_reset') : ui.focusId === 'o_full' ? 'controls' : 'credits';
      }
      if (target) { ui.take('up', 'down', 'left', 'right');ui.focusId = target;ui.focusSource = 'keys'; }
    }
    ui.end();
    return null;
  }

  leave() {
    this.visit++;
    this.musicMenu?.close();
  }
}
