// The pause's screen (PauseOverlay): the build so far, DETAILS and BAG, then RESUME, MUSIC, OPTIONS
// and QUIT RUN. GameScreen opens it (ui/gamescreen.js); QUIT RUN ends the run on the results
// (ui/results.js).
import { input } from '../engine/input.js';
import { currentMusicTrack } from '../engine/audio.js';
import { SPR } from '../engine/sprites.js';
import { fmtTime, fmtNum } from '../engine/util.js';
import { POWER_UPS } from '../game/tuning.js';
import { clockCountsDown, clockShown, SHRINE_INFO } from '../game/hud.js';
import { loadoutItems } from '../game/loadout.js';
import { MAX_WEAPON_LEVEL } from '../data/weapons.js';
import { PASSIVES, FILLERS } from '../data/passives.js';
import { HEROES } from '../data/heroes.js';
import { MODES, NIGHTMARE } from '../data/difficulty.js';
import { OATH_OF } from '../data/oaths.js';
import { heroUnlockTime } from '../shared/profile.js';
import { rankGrantName, itemIdentified, canEquipItem, CRYPT_ARMS } from '../shared/items.js';
import { panel, button, dim, drawText, textWidth, fitText } from './ui.js';
import { OptionsScreen } from './screens.js';
import { MusicMenu, MUSIC_HELP } from './music-menu.js';
import { MenuDialog } from './menu-dialog.js';
import { buildPlan, buildTip } from './build-guide.js';
import { BagPanel } from './bag.js';
import { ResultsOverlay } from './results.js';
import { DIM_IN } from './overlay-fx.js';

// The pause column's rows that are words, not powers: the POWERS heading under the relics, and the
// relics' empty line when only powers follow (PauseOverlay.draw).
const POWERS_ROW = { text: 'POWERS', color: '#8b9bb4' }, NONE_ROW = { text: 'None yet', color: '#5a6988' };

export class PauseOverlay {
  constructor(gs) {
    this.gs = gs;
    this.g = gs.game;
    this.options = null;
    this.musicMenu = null;
    this.confirm = false;
    // Keep targets where the player saw them. Switching from Escape or a
    // pad to a finger must not move Details or Quit under the first touch.
    this.touchLayout = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    this.bag = null; // the inventory while it is up (ui/bag.js)
    this.t = 0; // seconds up, for its dim's ramp (DIM_IN)
    gs.app.ui.focusId = 'resume';
  }

  // The inventory, drawn in this panel's place until it closes. direct: opened by its key straight
  // from the fight (GameScreen.frame), so closing it resumes the run.
  openBag(direct = false) {
    this.bag = new BagPanel(this.gs, direct);
  }

  draw(ctx, W, H, dt) {
    const ui = this.gs.app.ui, g = this.g, app = this.gs.app;
    if (this.bag) {
      if (this.bag.draw(ctx, ui, W, H, dt)) {
        const direct = this.bag.direct;
        this.bag = null;
        if (direct) {
          g.state = g.playState;
          return 'close';
        }
        // Back on BAG, which the pause menu always has.
        ui.focus('pause_bag');
      }
      return null;
    }
    if (this.powerDetails) {
      if (this.powerDetails.draw(ctx, ui, W, H, dt)) {
        this.powerDetails = null;
        ui.focus('pause_powers');
      }
      return null;
    }
    if (this.rankGear) {
      if (this.rankGear.draw(ctx, ui, W, H, dt)) {
        this.rankGear = null;
        ui.focus('rank_gear');
      }
      return null;
    }
    if (this.musicMenu) {
      if (this.musicMenu.draw(ctx, W, H, dt) === 'close') {
        this.musicMenu = null;
        ui.focus('music');
      }
      return null;
    }
    if (this.options) {
      const r = this.options.draw(ctx, W, H, dt, true);
      if (r === 'close') {
        this.options = null;
        ui.focus('opts');
      }
      return null;
    }
    this.t += dt || 0;
    dim(ctx, W, H, 0.6 * Math.min(1, this.t / DIM_IN));
    const p = g.player, auto = FILLERS[g.autoPick]?.short;
    const powers = loadoutItems(g).powers.map(item => {
      const name = item.name || (SHRINE_INFO[item.buff] || POWER_UPS[item.buff])[0];
      const tag = item.seconds != null ? `${item.seconds}s` : item.blessing ? `×${item.rank}` : String(item.rank);
      return [item.icon, name, tag, item.seconds != null ? '#97dcde' : item.blessing ? '#d7b7ed' : '#c0cbdc'];
    });
    // As tall as the build it shows (its longer column), the buttons and, if any, the ALWAYS line.
    // It stands clear of the HUD's WEAPONS and POWERS plates at the foot, the powers it lists cut
    // to the room above them (DETAILS has them all); where the weapons alone don't fit there (a
    // full build on a low screen), it covers the plates whole, the same build, rather than half.
    // The right column heads its relics with the slots they fill, "RELICS 2/3", and lists the
    // blessings, boons and buffs under POWERS below them. A relic gear gives (loadoutItems, after the
    // chosen) takes no slot.
    const gearRelics = [...p.gearRanks.passives].filter((id) => !p.passives.has(id)).length;
    const relicRows = powers.slice(0, p.passives.size + gearRelics), otherRows = powers.slice(relicRows.length);
    const rightRows = otherRows.length ? [...(relicRows.length ? relicRows : [NONE_ROW]), POWERS_ROW, ...otherRows] : relicRows;
    const belt = g.hud.loadout(W, H, this.touchLayout), above = belt.y - 6 - 14;
    // On a tall phone, use the spare height for fingers. On a short
    // screen keep room to read the build above the action buttons.
    const pad = this.touchLayout ? Math.max(0, Math.min(14, 2 * Math.floor((H - 340) / 38))) : 0;
    const buttonH = this.touchLayout ? 17 + pad : 13, pitch = this.touchLayout ? 24 + pad : 18;
    const tall = buttonH - 13 + 3 * (pitch - 18) + pad + (auto ? pad : 0);
    const rowsIn = (room) => Math.floor((room - 122 - tall - (auto ? 18 : 0)) / 15);
    const clear = Math.max(1, p.weapons.length) <= rowsIn(above);
    const visiblePowers = Math.max(1, Math.min(6, rowsIn(clear ? above : H - 22)));
    const shownRows = rightRows.slice(0, visiblePowers);
    if (shownRows[shownRows.length - 1] === POWERS_ROW) shownRows.pop(); // a heading with nothing under it
    const listed = Math.max(1, p.weapons.length, shownRows.length);
    const pw = Math.min(W - 16, 320), ph = Math.min(H - 20, 26 + 12 + listed * 15 + 8 + 76 + tall + (auto ? 18 : 0));
    const centred = Math.round(H / 2 - ph / 2) + 4;
    const x = Math.round(W / 2 - pw / 2), y = Math.max(14, clear ? Math.min(centred, belt.y - 6 - ph) : belt.y + belt.h - ph);
    panel(ctx, x, y, pw, ph, { title: 'PAUSED' });
    // The run so far along the top (the clock as the HUD showed it: in a timed run, the time left),
    // or, once QUIT RUN is pressed, what quitting means; on a Daily Night with no try kept for its
    // day yet, that the try it ends is the one that counts (data/daily.js recordDaily). While the
    // game is without the focus (a click on the store page around its frame paused it, and took the
    // keyboard and the pad with it: engine/input.js), the line says how to get them back instead.
    const stats = `${clockCountsDown(g) ? 'TIME LEFT' : 'TIME'} ${fmtTime(clockShown(g))} · LV ${p.level} · KILLS ${fmtNum(g.kills)} · GOLD ${fmtNum(g.gold)}`;
    if (this.confirm && ui.focusId !== 'quit') this.confirm = false;
    const dailyTry = !!g.daily && app.settings?.daily?.key !== g.daily;
    const unfocused = !this.confirm && input.device !== 'touch' && globalThis.document?.hasFocus?.() === false;
    const note = unfocused ? ['Click the game to use the keyboard or gamepad', 'Click the game to continue'].find((s) => textWidth(s) <= pw - 12) || 'Click the game'
      : !this.confirm ? stats : dailyTry ? "Quitting ends today's Daily Night: this try counts." : 'Quitting ends the run. The gold you found is kept.';
    drawText(ctx, fitText(note, pw - 12), W / 2, y + 11, { align: 'center', color: this.confirm ? '#c0cbdc' : '#feae34' }); // a phone held upright is narrower than the line
    // The build in two columns, a rule between: weapons and their levels, relics and their ranks.
    // After each weapon not yet evolved, its partner relic (Game.evoState): its icon full if owned,
    // dimmed if it may still come, dimmed under a red × if blocked this run; a ? while its evolution
    // isn't known yet; and "n/8". After an evolved one that can fuse, its partner
    // (Game.fuseState), or a ? while that fusion is unknown.
    const mid = x + Math.round(pw / 2), top = y + 26;
    const column = (cx, right, title, rows) => {
      drawText(ctx, title, cx, top + pad / 2, { color: '#8b9bb4' });
      let ry = top + 12 + pad;
      if (!rows.length) drawText(ctx, 'None yet', cx, ry + 1, { color: '#5a6988' });
      for (const row of rows) {
        // A heading part way down (POWERS_ROW), or a heading's empty line (NONE_ROW).
        if (!Array.isArray(row)) {
          drawText(ctx, row.text, cx, ry + 1, { color: row.color });
          ry += 15;
          continue;
        }
        const [icon, name, tag, color, mark] = row;
        const mx = right - textWidth(tag) - 20;
        ctx.drawImage(SPR[icon].frames[0].c, cx, ry - 3);
        drawText(ctx, fitText(name, (mark ? mx - 4 : right - textWidth(tag) - 4) - (cx + 18)), cx + 18, ry + 1, { color });
        drawText(ctx, tag, right, ry + 1, { align: 'right', color: '#8b9bb4' });
        if (mark?.state === 'unknown') drawText(ctx, '?', mx + 6, ry + 1, { color: '#8b9bb4' });
        else if (mark) {
          ctx.globalAlpha = mark.state === 'owned' ? 1 : 0.35;
          ctx.drawImage(SPR[mark.icon || PASSIVES[mark.relic].icon].frames[0].c, mx, ry - 3); // a fusion's partner's own icon (fuseState)
          ctx.globalAlpha = 1;
          if (mark.state === 'locked' || mark.state === 'banished' || mark.state === 'full') drawText(ctx, '×', mx + 6, ry + 1, { color: '#e43b44' });
        }
        ry += 15;
      }
      return ry;
    };
    const wy = column(x + 10, mid - 8, 'WEAPONS', p.weapons.map((w) => [w.def.icon, w.def.name, w.evolved ? 'MAX' : `${w.level}/${MAX_WEAPON_LEVEL}`, w.evolved ? '#f77622' : '#c0cbdc', w.evolved ? g.fuseState(w.id) : g.evoState(w.id)]));
    // Its heading clear of DETAILS: on the narrowest screens the count alone.
    const slots = `${p.passives.size}/${g.maxRelics}`, relicsTitle = mid + 8 + textWidth(`RELICS ${slots}`) <= x + pw - 65 ? `RELICS ${slots}` : slots;
    const ry = column(mid + 8, x + pw - 10, relicsTitle, shownRows);
    ctx.fillStyle = '#3a4466';
    ctx.fillRect(mid, top, 1, Math.max(wy, ry) - top - 4);
    ui.begin(dt);
    if (button(ctx, ui, 'pause_powers', x + pw - 61, top - 4, 51, 12 + pad, 'DETAILS', { pointer: false, help: buildTip(g) })) {
      const lines = [
        { text: `${p.hero.name} · ${MODES[g.mode].name} · ${g.nightmare ? NIGHTMARE.name : g.diff.name}`, color: '#fee761' },
        { text: `Health ${Math.ceil(p.hp)}/${p.maxHp} · Armor ${Number(p.armor.toFixed(1))} · Revives ${p.revives}` },
        { text: `Might ${Math.round(p.might * 100)}% · Crit chance ${Math.round(p.crit * 100)}% · Pickup range ${Math.round(p.magnet)}` },
      ];
      lines.push(...buildPlan(g));
      if (g.ultAt > 0) {
        const left = Math.max(0, g.ultAt - Math.floor(g.time));
        lines.push({ text: left ? `${p.hero.ultName} · Survive ${fmtTime(left)} more to use it next run` : `${p.hero.ultName} · Unlocked for your next run`, color: '#feae34' });
      }
      const arm = CRYPT_ARMS[g.activeCryptArm()];
      if (arm) {
        const source = g.fieldArm && g.gear.weapon?.arm !== arm.id ? 'For this run' : 'Equipped';
        lines.push({ text: `${arm.name} · ${source}. ${arm.text}`, color: '#fee761' });
      }
      if (g.unlocks) {
        const left = Math.max(0, heroUnlockTime(g.unlocks) - Math.floor(g.time));
        lines.push({ text: left ? `Next recruit · ${fmtTime(left)} more this run for the ${HEROES[g.unlocks].title}` : `The ${HEROES[g.unlocks].title} joins after this run`, color: '#feae34' });
      }
      lines.push(...g.oath.ids.map(id => ({ text: `${OATH_OF[id].name} · ${OATH_OF[id].desc}`, color: '#f6757a' })));
      lines.push(...powers.map(([, name, tag, color]) => ({ text:`${name} · ${tag}`, color })));
      this.powerDetails = new MenuDialog('Build details', lines);
      ui.focus('detail_close');
      ui.lock(0.2);
    }
    // BAG, the twin of DETAILS at the end of the WEAPONS column's header, or I: the inventory, there
    // from the first pause, for the stash every hero shares is always open. No row moves for it; the
    // key answers from the first moment, as it does in play (GameScreen.frame).
    const bag = button(ctx, ui, 'pause_bag', mid - 44, top - 4, 36, 12 + pad, 'BAG', {
      pointer: false, help: 'Equip or store your finds. Worn gear takes effect {right away}.',
    });
    if (bag || (input.pressed('bag') && ui.lockT <= 0)) this.openBag();
    // RESUME, MUSIC, OPTIONS and QUIT RUN one under another at the foot, so up and down move
    // through them as on every menu, the way out last.
    const bw = Math.min(110 + pad * 3, pw - 86), bx = Math.round(W / 2 - bw / 2);
    const row = k => y + ph - 7 - buttonH - (3 - k) * pitch;
    // The filler every level-up takes once the player ticked ALWAYS on it, and the way back to
    // being asked (Game.autoPick).
    if (auto) {
      const label = g.autoPick === 'heal' ? 'Heal or Valor at full HP' : `Level-ups: always ${auto}`, aw = 64, lw = textWidth(label);
      const lx = Math.round(W / 2 - (lw + 6 + aw) / 2), ay = row(0) - 18 - pad;
      drawText(ctx, label, lx, ay + 3 + pad / 2, { color: '#fee761' });
      if (button(ctx, ui, 'ask', lx + lw + 6, ay, aw, 12 + pad, 'ASK AGAIN', {
        color: '#2ce8f5', pointer: false, help: 'Turn off {Always} and choose a card at your next level.',
      })) {
        g.autoPick = null;
        ui.focusId = 'resume';
      }
    }
    // Start, Esc or P, or a pad's B (back), as every other screen goes back.
    const back = (input.pressed('pause') || input.pressed('back')) && ui.lockT <= 0;
    if (this.confirm && back) {
      this.confirm = false;
      ui.focus('quit');
      return null;
    }
    if (button(ctx, ui, 'resume', bx, row(0), bw, buttonH, 'RESUME') || back) {
      g.state = g.playState;
      return 'close';
    }
    const track = currentMusicTrack();
    const music = track ? fitText('MUSIC · ' + track.name, bw - 9) : 'MUSIC';
    if (button(ctx, ui, 'music', bx, row(1), bw, buttonH, music, { help: MUSIC_HELP })) {
      this.musicMenu = new MusicMenu(app);
      if (g.boss) this.musicMenu.setRole('boss');
      else if (g.mode === 'dungeon' || g.inCrypt) this.musicMenu.setRole('crypt');
    }
    const grants = [...new Set(Object.values(g.gear || {}).filter(it => itemIdentified(it) && canEquipItem(it, g.player.id)).map(it => it.grant).filter(Boolean))];
    const gearX = x + pw - 71, optsX = grants.length ? Math.min(bx, gearX - bw - 5) : bx;
    if (button(ctx, ui, 'opts', optsX, row(2), bw, buttonH, 'OPTIONS')) {
      this.options = new OptionsScreen();
      this.options.enter(app);
    }
    if (grants.length && button(ctx, ui, 'rank_gear', gearX, row(2), 62, 13 + pad, 'GEAR RANKS', { color: '#cdb3ee' })) {
      const lines = grants.map(grant => `+1 rank · ${rankGrantName(grant)}`);
      lines.push('Gear ranks respect rank caps. A specific grant works without a learned slot. Evolve at learned rank 8. A matching relic granted by gear counts.');
      this.rankGear = new MenuDialog('Worn rank grants', lines);
      ui.focus('detail_close');
      ui.lock(0.2);
    }
    // One way out of a run: it ends, with its results and gold. (A run is never saved to pick
    // up again.)
    const quitHelp = g.levelComplete ? 'Pick up any drops you want before you leave for {Results}.'
      : dailyTry ? "Ending now counts as {today's attempt}. Further runs are for practice."
      : "Go to {Results} and bank your rewards. You can't resume this run.";
    if (button(ctx, ui, 'quit', bx, row(3), bw, buttonH, g.levelComplete ? 'FINISH RUN' : this.confirm ? 'SURE? QUIT RUN' : 'QUIT RUN', {
      color: g.levelComplete ? '#fee761' : '#e43b44', help: quitHelp,
    })) {
      if (g.levelComplete) {
        g.state = g.playState;
        if (!g.finishLevel()) return 'close';
        this.gs.open(new ResultsOverlay(this.gs));
        return null;
      }
      if (this.confirm) {
        g.finish(false);
        this.gs.open(new ResultsOverlay(this.gs));
        return null;
      }
      // Armed, then a moment with no input, so a double click or a key pressed twice can't end the run.
      this.confirm = true;
      ui.lock(0.5);
    }
    ui.end();
    if (ui.focusId !== 'quit' || this.options || this.musicMenu || this.powerDetails || this.rankGear) this.confirm = false;
    return null;
  }
}
