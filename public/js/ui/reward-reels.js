import { input } from '../engine/input.js';
import { view } from '../engine/view.js';
import { sfx } from '../engine/audio.js';
import { SPR } from '../engine/sprites.js';
import { clamp, ease } from '../engine/util.js';
import { HEROES } from '../data/heroes.js';
import { RARITIES, SLOTS, SLOT_NAMES, CRYPT_ARMS, WEAR_WHY, itemName, itemLines, itemBaseLines, itemPrice, itemIdentified, canEquipItem, wearRefusal, itemIcon, itemDeltas, itemStats } from '../shared/items.js';
import { glow, glint } from '../game/fxsprites.js';
import { gearRevision, identificationCost, IDENTIFICATION_STEP, MAX_STASH } from '../shared/profile.js';
import { MAX_CLAIMS, unpackSpoils } from '../shared/spoils.js';
import { MenuDialog } from './menu-dialog.js';
import { IDENTIFICATION_RULE } from './menu-copy.js';
import { gearPreview } from './gear-preview.js';
import { button, dim, drawRich, drawText, fitText, logo, panel, textWidth, wrapText } from './ui.js';
import { stepPitch } from './card-fx.js';
import { itemMount } from './item-mount.js';

const CHEST_SYMBOLS = ['i_sword', 'i_bow', 'i_area', 'i_might', 'i_luck', 'i_greed'];
const GEAR_SYMBOLS = SLOTS.map(slot => 'g_' + slot);
const NEUTRAL = '#c28569';
const TITLE_HELP = 'Your finds are safe. Reopen {Collected Gear} before your next run.';
const ROOM_HELP = 'Choose a stored item to sell for space. Your new finds stay here until you decide.';
const needsSaleConfirmation = item => item.rarity >= 2 || !!item.arm;
const sellHelp = item => needsSaleConfirmation(item)
  ? `Review the sale for {${itemPrice(item)} gold}. You can still go back before confirming.`
  : `Trade this find for {${itemPrice(item)} gold} immediately. You cannot undo the sale.`;
const PAGE = 4;
const SPIN = 0.78;
const GAP = 0.22;
// A reel's landing, in seconds: the kick (the prize punching up, slipping past the line and back, a
// white wash fading) and the glints off a rare find's corners (GLINT under GAP, so a page reopened,
// already played, shows none). The wash at most WASH, WASH_SOFT under FLASHES: SOFT (the game's
// FLASH_SOFT, not imported: this file loads without the game).
const LAND = 0.14, GLINT = 0.2;
const WASH = 0.6, WASH_SOFT = 0.2;
// How much of the kick is left, landedFor s after the reel landed: 1 as it lands, down to 0.
export const reelKick = (landedFor) => (landedFor >= 0 && landedFor < LAND ? 1 - landedFor / LAND : 0);

// Identifying a find: the lines it brings out land one by one, REVEAL_STEP apart, each a note up the
// scale (ui/card-fx.js stepPitch, its first five steps); a Legendary's power and skill rank wait
// REVEAL_HOLD more and land last, the power with its slam. A line flashes white for REVEAL_FLASH as
// it lands, and a gold halo round the card fades over REVEAL_GLOW from the power's landing. Nothing
// waits on it: every button stays live, and any press shows the rest at once.
const REVEAL_STEP = 0.18, REVEAL_HOLD = 0.35, REVEAL_FLASH = 0.12, REVEAL_GLOW = 1;
// When hidden line j (0-based) of `hidden` lands, the last `special` of them a power and a rank.
export const revealAt = (j, hidden, special) => j * REVEAL_STEP + (j >= hidden - special ? REVEAL_HOLD : 0);
// How many of them have landed t seconds after the identification (all of them when none is running).
export function revealLanded(t, hidden, special) {
  if (t == null) return hidden;
  let n = 0;
  while (n < hidden && revealAt(n, hidden, special) <= t) n++;
  return n;
}
// An item's lines as identification splits them: `ordinary` ones shown all along (itemBaseLines: a
// crypt arm's technique, its base bonus, its weapon class), then `hidden` ones it brings out, the
// last `special` of them power and rank. claimCard splits them the same way.
function revealShape(item) {
  const ordinary = itemBaseLines(item).length;
  return { ordinary, hidden: itemLines(item).length - ordinary, special: Number(!!item.power) + Number(!!item.grant) };
}
// Any key, click, tap, turn of the wheel or pad button this frame.
function anyPress() {
  const pad = input.pad;
  if (input.justDown.size || input.virtual.size || input.mouse.clicked || input.mouse.wheel || pad.nav) return true;
  for (let i = 0; i < pad.buttons.length; i++) if (pad.buttons[i] && !pad.prev[i]) return true;
  return false;
}

// Which way each line of a find's card and of the worn item's moves if the find is equipped: 1 up,
// -1 down, 0 no mark, one entry per itemLines line. The find: up where it beats what is worn (an
// empty slot counts as nothing), down where it falls short. The worn item: down on a stat the find
// lacks altogether, lost on equipping. An unidentified find only promises gains, since its hidden
// magic may make up a loss; a weapon of the other fighting style marks nothing, as none of it would
// work.
export function claimMarks(item, worn, hero) {
  if (!canEquipItem(item, hero)) return { fresh: [], old: [] };
  const other = worn && canEquipItem(worn, hero) ? worn : null, known = itemIdentified(item), has = itemStats(item);
  return {
    fresh: itemDeltas(item, other).map(r => !r ? 0 : r.delta > 0 ? 1 : r.delta < 0 && known ? -1 : 0),
    old: other && known ? itemDeltas(other, item).map(r => r && !(r.id in has) ? -1 : 0) : [],
  };
}

export function reelProgress(t, start, end) {
  return clamp((t - start) / (end - start), 0, 1);
}

export function reelPosition(progress, seed) {
  return (10 + seed % 4) * (1 - ease.outCubic(clamp(progress, 0, 1)));
}

// The selected result is symbol zero; intermediate symbols are a fixed visual strip.
// The strip never chooses loot and uses no gameplay random numbers. landedFor: seconds since it
// landed (below 0, not yet), for its kick (reelKick) and, with glint, the corners' glints; soft:
// FLASHES: SOFT. Only the prize moves in the kick: no neighbour comes into the window (no near miss).
export function drawRewardReel(ctx, { x, y, w, h, progress, icon, color, seed, gear = false, landedFor = -1, soft = false, glint = false }) {
  const accent = progress >= 1 ? color : NEUTRAL;
  const symbols = gear ? GEAR_SYMBOLS : CHEST_SYMBOLS;
  const position = reelPosition(progress, seed), row = Math.floor(position), pitch = h - 4;
  const kick = progress >= 1 ? reelKick(landedFor) : 0, u = 1 - kick;
  x = Math.round(x);
  y = Math.round(y);
  panel(ctx, x, y, w, h, { fill: '#11101a', trim: [accent, '#3a2945'], rivets: false });
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 3, y + 3, w - 6, h - 6);
  ctx.clip();
  ctx.fillStyle = '#1b1e33';
  ctx.fillRect(x + 3, y + Math.round(h / 2) - 9, w - 6, 18);
  if (progress >= 1) itemMount(ctx, x + w / 2, y + h / 2, h >= 48 ? 21 : 10, w - 14, accent);
  for (let index = Math.max(0, row - 1); index <= row + 1; index++) {
    const id = index === 0 ? icon : symbols[(index + seed) % symbols.length];
    const img = (SPR[id] ?? SPR.i_greed).frames[0].c;
    const punch = index === 0 && kick > 0 ? 1 + 0.3 * kick * kick : 1;
    const scale = (Math.min(w - 8, h - 7) >= 30 ? 2 : 1) * punch;
    const dip = index === 0 && kick > 0 ? Math.round(pitch * 0.15 * Math.sin(Math.PI * u)) : 0;
    const sy = y + h / 2 + (index - position) * pitch + dip;
    ctx.globalAlpha = index === 0 ? 1 : 0.56;
    ctx.drawImage(img, Math.round(x + w / 2 - img.width * scale / 2), Math.round(sy - img.height * scale / 2), Math.round(img.width * scale), Math.round(img.height * scale));
  }
  if (kick > 0) {
    ctx.globalAlpha = (soft ? WASH_SOFT : WASH) * kick;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  }
  ctx.restore();
  ctx.fillStyle = accent;
  const cy = Math.round(y + h / 2);
  ctx.fillRect(x + 2, cy, 4, 1);
  ctx.fillRect(x + w - 6, cy, 4, 1);
  if (progress < 1) {
    ctx.fillStyle = '#fee761';
    const lane = Math.round((w - 10) * progress);
    ctx.fillRect(x + 4 + lane, y + h - 3, 3, 1);
  }
  if (glint && progress >= 1 && landedFor >= 0 && landedFor < GLINT) {
    // A rare find: a glint off each corner, thrown outward as it fades.
    const gk = 1 - landedFor / GLINT, o = Math.round(3 * (1 - gk));
    ctx.globalAlpha = gk;
    ctx.fillStyle = soft ? color : '#ffffff';
    for (const [gx, gy] of [[x + 1 - o, y + 1 - o], [x + w - 2 + o, y + 1 - o], [x + 1 - o, y + h - 2 + o], [x + w - 2 + o, y + h - 2 + o]]) {
      ctx.fillRect(gx - 1, gy, 3, 1);
      ctx.fillRect(gx, gy - 1, 1, 3);
    }
    ctx.globalAlpha = 1;
  }
}

// Choose the retained set before committing a run that exceeds the receipt's capacity.
export class SpoilsSelection {
  constructor(ui, finds, submit, volatile = false) {
    this.ui = ui;
    this.finds = finds;
    this.submit = submit;
    this.volatile = volatile;
    const byRarity = finds.map((entry, i) => ({ rarity: entry.item.rarity, i })).sort((a, b) => b.rarity - a.rarity);
    this.kept = new Set(byRarity.slice(0, MAX_CLAIMS).map(({ i }) => i));
    this.page = 0;
    ui.focus('select_spoils_next');
    ui.lock(0.2);
  }

  draw(ctx, W, H, dt) {
    const { ui, finds, kept, page } = this;
    if (this.confirm) {
      const action = this.confirm.draw(ctx, ui, W, H, dt);
      if (action === 'sell') this.submit([...kept].sort((a, b) => a - b));
      if (action === 'close') {
        this.confirm = null;
        ui.focus('select_spoils_review');
        ui.lock(0.2);
      }
      return;
    }
    const perPage = 3, pages = Math.ceil(finds.length / perPage);
    const first = page * perPage, shown = finds.slice(first, first + perPage);
    const w = Math.min(W - 20, 340), x = Math.round((W - w) / 2), y = Math.max(10, Math.round((H - 158) / 2));
    dim(ctx, W, H, 0.88);
    panel(ctx, x, y, w, 158, { title: 'CHOOSE FINDS TO KEEP', fill: '#15131f' });
    const full = kept.size >= MAX_CLAIMS;
    const hint = full ? 'Choose a kept item to free a spot.' : 'Select a find to switch KEEP and SELL.';
    drawText(ctx, hint, W / 2, y + 12, { align: 'center', color: '#c0cbdc' });
    drawText(ctx, `${kept.size}/${MAX_CLAIMS} marked to keep · Page ${page + 1}/${pages}`, W / 2, y + 23, { align: 'center', color: '#fee761' });
    const note = this.volatile ? 'Keep the game open until it saves.' : 'No sale until you confirm.';
    drawText(ctx, note, W / 2, y + 123, { align: 'center', color: this.volatile ? '#feae34' : '#c0cbdc' });
    ui.begin(dt);
    shown.forEach(({ item }, offset) => {
      const index = first + offset, keep = kept.has(index), row = y + 34 + offset * 29;
      const rarity = RARITIES[item.rarity];
      const help = keep ? 'Mark this find for sale to free a spot. No gold changes hands until you confirm.'
        : full ? 'Change one {KEEP} to {SELL} first to free a spot.' : 'Keep this find for review after the sale.';
      const label = fitText(`${keep ? 'KEEP' : 'SELL'} · ${itemName(item)}`, w - 28);
      if (button(ctx, ui, `select_spoils_${offset}`, x + 9, row, w - 18, 15, label, { color: rarity.color, disabled: !keep && full, help })) {
        if (keep) kept.delete(index);
        else kept.add(index);
      }
      const base = itemLines(item).filter(line => !line.startsWith('Unidentified')).slice(0, 2);
      const price = `${itemPrice(item)} gold`, room = w - 16 - textWidth(`${rarity.name} ·  · ${price}`);
      const both = base.join(' · '), stats = textWidth(both) <= room ? both : fitText(base[0], room);
      drawText(ctx, [rarity.name, stats, price].filter(Boolean).join(' · '), W / 2, row + 16, { align: 'center', color: '#c0cbdc' });
    });
    if (button(ctx, ui, 'select_spoils_prev', x + 9, y + 134, 26, 15, '<', { disabled: page === 0 })) this.page--;
    if (button(ctx, ui, 'select_spoils_next', x + w - 35, y + 134, 26, 15, '>', { disabled: page === pages - 1 })) this.page++;
    if (button(ctx, ui, 'select_spoils_review', W / 2 - 56, y + 134, 112, 15, 'REVIEW SALE', { color: '#fee761', help: 'Check the gold for every item marked {SELL} across all pages. Go back to change your choices.' })) {
      const gold = finds.reduce((sum, { item }, i) => sum + (kept.has(i) ? 0 : itemPrice(item)), 0);
      const count = finds.length - kept.size;
      this.confirm = new MenuDialog('Confirm overflow sale', [
        `${kept.size} marked ${kept.size === 1 ? 'find' : 'finds'} will remain available to keep in inventory, equip, identify or sell.`,
        `${count} unmarked ${count === 1 ? 'find' : 'finds'} will be sold for ${gold} gold.`,
      ], [{ id: 'sell', label: `SELL ${count} FOR ${gold} GOLD`, color: '#feae34' }]);
      ui.focus('detail_close');
      ui.lock(0.2);
    }
    ui.end();
  }
}

export class SpoilsReveal {
  constructor(app, receipt, onJourney = null) {
    this.app = app;
    this.onJourney = onJourney;
    this.touchLayout = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    this.receipt = receipt;
    this.entries = unpackSpoils(receipt.spoils);
    this.page = 0;
    this.played = new Set();
    this.loadClaims(receipt);
  }

  // Aim for a 40 CSS pixel target on phones. A tap can sell a common find
  // immediately, so give the actions their own space, including after a turn.
  tapExtra() {
    return this.touchLayout ? clamp(Math.round(40 * view.dpr / view.S) - 15, 0, 23) : 0;
  }

  loadClaims(receipt) {
    this.receipt = receipt;
    this.claims = unpackSpoils(receipt.claims);
    this.claim = this.claims.findIndex(e => e.state === 'sealed');
    if (this.claim < 0) {
      this.openPage(0);
      return;
    }
    this.openOverview();
  }

  openClaim(index) {
    this.claim = index;
    this.overview = false;
    this.claimError = null;
    this.claimReady = false;
    this.revealedMagic = false;
    // An identification's lines landing (revealLanded): seconds since it, null when none is running;
    // and how many of them have rung.
    this.revealT = null;
    this.revealHeard = 0;
    this.detailScroll = {};
    this.app.ui.lock(0.2);
  }

  openOverview(focus = 'finds_keep') {
    this.overview = true;
    this.overviewPage ??= 0;
    this.app.ui.focus(focus);
    this.app.ui.lock(0.2);
  }

  defer() {
    // Leaving the menu never acknowledges or changes the saved receipt. Its
    // sealed finds remain available from the title until each is decided.
    if (!this.saving) this.deferred = true;
  }

  openPage(page) {
    this.page = page;
    this.t = this.played.has(page) ? SPIN + GAP * PAGE : 0;
    this.heard = this.played.has(page) ? PAGE : 0;
    this.spinTick = null;
    this.app.ui.lock(0.2);
    this.app.ui.focusId = 'reveal_skip';
  }

  draw(ctx, W, H, dt) {
    if (this.deferred || this.collected) return;
    if (this.claimDialog) {
      const action = this.claimDialog.draw(ctx, this.app.ui, W, H, dt);
      if (action && !this.saving) this.claimDialogAction(action);
      return;
    }
    if (this.claim >= 0 && this.overview) return this.drawOverview(ctx, W, H, dt);
    if (this.claim >= 0) return this.drawClaim(ctx, W, H, dt);
    const ui = this.app.ui, entries = this.entries;
    this.t += dt;
    const pages = Math.max(1, Math.ceil(entries.length / PAGE));
    const shown = entries.slice(this.page * PAGE, (this.page + 1) * PAGE);
    const cols = W >= 480 ? PAGE : 2, rows = Math.max(1, Math.ceil(shown.length / cols));
    const gap = 5;
    const w = Math.min(124, Math.floor((W - 22 - (cols - 1) * gap) / cols));
    const end = shown.length ? SPIN + GAP * (shown.length - 1) : 0;
    const done = this.t >= end;
    if (done && !this.played.has(this.page)) {
      this.played.add(this.page);
      ui.focus('reveal_done');
    }
    dim(ctx, W, H, 0.9);
    const title = logo('RUN SPOILS', ['#fff6c2', '#fee761', '#feae34', '#f77622', '#be4a2f']);
    const titleScale = Math.min(1, (W - 14) / title.width);
    const titleH = Math.round(title.height * titleScale);
    const h = Math.min(114, Math.floor((H - titleH - 64 - (rows - 1) * gap) / rows));
    const cardsH = rows * h + (rows - 1) * gap;
    const start = Math.max(4, Math.round((H - titleH - cardsH - 60) / 2));
    const top = start + titleH + 24, foot = top + cardsH + 15;
    ctx.drawImage(title, Math.round(W / 2 - title.width * titleScale / 2), start, Math.round(title.width * titleScale), titleH);
    const summary = this.claims.length
      ? `${this.claims.filter(e => e.state === 'worn').length} equipped · ${this.claims.filter(e => e.state === 'stashed').length} stored · ${this.claims.filter(e => e.state === 'sold').length} sold`
      : `${entries.length} collected`;
    drawText(ctx, pages > 1 ? `${summary} · ${this.page + 1}/${pages}` : summary, W / 2, start + titleH + 7, { align: 'center', color: '#c0cbdc' });
    if (!shown.length) drawText(ctx, 'All gear decisions saved', W / 2, top + Math.round(h / 2), { align: 'center', color: '#fee761' });
    else if (this.receipt.reward?.spoilsGold) {
      drawText(ctx, `Excess gear sold · +${this.receipt.reward.spoilsGold} gold`, W / 2, top - 9, { align: 'center', color: '#feae34' });
    }
    if (!done) {
      const tick = Math.floor(reelPosition(reelProgress(this.t, 0, end), this.page));
      if (tick !== this.spinTick) {
        this.spinTick = tick;
        sfx('tally', { pitch: 0.85 + (10 - tick) * 0.035 });
      }
    }
    shown.forEach(({ item, state }, i) => {
      const row = Math.floor(i / cols), cells = Math.min(cols, shown.length - row * cols);
      const x = Math.round((W - cells * w - (cells - 1) * gap) / 2) + (i % cols) * (w + gap), y = top + row * (h + gap);
      const rarity = RARITIES[item.rarity], icon = itemIcon(item);
      const p = reelProgress(this.t, 0, SPIN + i * GAP), landed = p >= 1, landedFor = this.t - (SPIN + i * GAP);
      panel(ctx, x, y, w, h, { fill: '#171421', trim: [landed ? rarity.color : '#5a3f3a', '#302238'], rivets: false });
      drawRewardReel(ctx, { x: x + Math.round((w - 40) / 2), y: y + 4, w: 40, h: 34, progress: p, icon, color: rarity.color, seed: i + this.page * PAGE, gear: true, landedFor, soft: this.app.settings?.softFlash === true, glint: item.rarity >= 3 });
      if (!landed) return;
      if (i >= this.heard) {
        this.heard = i + 1;
        // Each reel rings its rarity: a note up the scale, the Enchanted ping the piece landed with
        // in the run, or the Epic and Legendary slams (each on a page heard, audio.js LIMITS).
        const r = item.rarity;
        if (r >= 3) sfx(r === 4 ? 'legendary' : 'epic');
        else if (r === 2) sfx('gear', { size: 2 });
        else sfx('reveal', { pitch: 1.05 + i * 0.13 });
      }
      const name = wrapText(itemName(item), w - 8);
      const maxName = h < 82 ? 1 : 2;
      // The name drops in a px low and settles, with the reel's kick.
      name.slice(0, maxName).forEach((line, j) => drawText(ctx, line, x + w / 2, y + 41 + j * 9 + (landedFor < 0.07 ? 1 : 0), { align: 'center', color: rarity.color }));
      const detailY = y + 43 + Math.min(name.length, maxName) * 9;
      const details = itemLines(item).flatMap(line => wrapText(line, w - 8));
      const detailRows = Math.max(0, Math.floor((y + h - 15 - detailY) / 8));
      details.slice(0, detailRows).forEach((line, j) => drawText(ctx, line, x + w / 2, detailY + j * 8, { align: 'center', color: '#c0cbdc' }));
      drawText(ctx, `${rarity.name.toUpperCase()} · ${state.toUpperCase()}`, x + w / 2, y + h - 11, { align: 'center', color: state === 'sold' ? '#c28569' : '#ead4aa' });
    });
    if (this.receipt.truncated) drawText(ctx, 'Showing the latest saved finds', W / 2, foot - 10, { align: 'center', color: '#c28569' });
    if (this.error) drawText(ctx, 'Could not confirm. Try again.', W / 2, foot - 10, { align: 'center', color: '#f6757a' });
    ui.begin(dt);
    const y = foot, center = Math.round(W / 2), step = 24, bw = Math.min(114, W - 82);
    if (!done) {
      const skip = button(ctx, ui, 'reveal_skip', center - bw / 2, y, bw, 15, 'STOP REELS');
      if (skip || ui.lockT <= 0 && input.pressed('back')) {
        this.t = end;
        ui.focus('reveal_done');
        ui.lock(0.2);
      }
    } else {
      // A confirmation that fails (a server down, a browser refusing to store) offers TRY AGAIN, and
      // on the results screen this page hides RETURN TO VILLAGE. So beside it a way out, as the finds
      // overview has: the receipt stays pending, and COLLECTED GEAR on the title opens it again. Back
      // does the same, only then: a hurried Escape on a page that saves fine never skips the results.
      const leave = !!this.error, pw = leave ? Math.min(bw, Math.floor((W - 70) / 2)) : bw;
      const left = leave ? center - pw - 3 : center - bw / 2;
      const prev = pages > 1 && button(ctx, ui, 'reveal_prev', left - step - 4, y, step, 15, '<', { disabled: this.page === 0 || this.saving });
      const next = pages > 1 && button(ctx, ui, 'reveal_next', left + (leave ? 2 * pw + 6 : bw) + 4, y, step, 15, '>', { disabled: this.page === pages - 1 || this.saving });
      const advance = !this.claims.length && this.played.size < pages;
      const confirm = button(ctx, ui, 'reveal_done', left, y, pw, 15, this.saving ? 'CONFIRMING…' : advance ? 'NEXT REEL' : this.error ? 'TRY AGAIN' : 'CONTINUE', { disabled: this.saving, color: '#fee761' });
      const away = leave && button(ctx, ui, 'reveal_leave', center + 3, y, pw, 15, pw < 80 ? 'TO TITLE' : 'BACK TO TITLE', { disabled: this.saving, help: TITLE_HELP });
      if (away || leave && !this.saving && ui.lockT <= 0 && !ui.fired && input.pressed('back')) this.defer();
      else if (prev) this.openPage(this.page - 1);
      else if (next) this.openPage(this.page + 1);
      else if (confirm && advance) this.openPage(Array.from({ length: pages }, (_, page) => page).find(page => !this.played.has(page)));
      else if (confirm) this.acknowledge();
    }
    ui.end();
  }

  drawOverview(ctx, W, H, dt) {
    const { ui, store } = this.app;
    const finds = this.claims.flatMap(({ item, state }, index) => state === 'sealed' ? [{ item, index }] : []);
    // One bounded row per find keeps its information and decisions together.
    // Narrow screens put the actions below the item, rather than squeezing names
    // and unrelated buttons into adjacent columns.
    const w = Math.min(480, W - 20), narrow = w < 360, gap = 6;
    const sideBySide = this.touchLayout && w >= 440;
    const needed = Math.max(0, finds.length - (MAX_STASH - store.profile.stash.length));
    const compact = narrow && H < 192;
    const help = wrapText(needed ? compact ? `Free ${needed} more inventory ${needed === 1 ? 'slot' : 'slots'}.`
      : `Need ${needed} more inventory ${needed === 1 ? 'slot' : 'slots'}. Review items or make room.` : 'Keep gear now or review each item.', w - 20);
    const helpY = compact ? 25 : 29;
    const headH = helpY + 3 + help.length * 9;
    const baseRow = narrow ? 68 : 56, rowGrowth = narrow ? 1 : sideBySide ? 0 : 2;
    const spare = H - 20 - headH - 60 - baseRow;
    const extraH = Math.min(this.tapExtra(), Math.max(0, Math.floor(spare / (2 + rowGrowth))));
    const rowH = baseRow + rowGrowth * extraH, footH = 60 + 2 * extraH;
    // Balance the pages and keep the footer stationary, even on the final
    // short page. Rotation during comparison must return to the same find.
    const capacity = Math.max(1, Math.floor((H - 20 - headH - footH + gap) / (rowH + gap)));
    const pages = Math.ceil(finds.length / capacity), perPage = Math.ceil(finds.length / pages);
    const focus = ui.pending ?? ui.focusId;
    const at = finds.findIndex(({ index }) => focus === `find_${index}` || focus === `quick_sell_${index}`);
    const page = this.overviewPage = at >= 0 ? Math.floor(at / perPage) : Math.min(this.overviewPage, pages - 1);
    const shown = finds.slice(page * perPage, (page + 1) * perPage);
    const h = headH + perPage * rowH + (perPage - 1) * gap + footH;
    const x = Math.round((W - w) / 2), y = Math.round((H - h) / 2), cardW = w - 16;
    dim(ctx, W, H, 0.9);
    panel(ctx, x, y, w, h, { title: 'COLLECTED GEAR', fill: '#15131f' });
    const count = `${finds.length} ${finds.length === 1 ? 'find' : 'finds'}`;
    const info = pages > 1 ? `${w >= 318 ? count + ' · ' : ''}Page ${page + 1}/${pages}` : count;
    const gold = `${store.profile.gold} gold`, slots = `${store.profile.stash.length}/${MAX_STASH}`;
    const room = w - 32 - textWidth(info) - textWidth(gold);
    const space = textWidth('Inventory ' + slots) <= room ? 'Inventory ' + slots : textWidth(slots + ' slots') <= room ? slots + ' slots' : slots;
    const center = Math.round(W / 2);
    const invX = clamp(center, x + 16 + textWidth(info) + textWidth(space) / 2, x + w - 16 - textWidth(gold) - textWidth(space) / 2);
    drawText(ctx, info, x + 10, y + 15, { color: '#ead4aa' });
    drawText(ctx, space, invX, y + 15, { align: 'center', color: needed ? '#ffaf77' : '#c0cbdc' });
    drawText(ctx, gold, x + w - 10, y + 15, { align: 'right', color: '#fee761' });
    const message = this.saving ? ['Saving decision…'] : this.claimError ? wrapText(this.claimError, w - 20) : help;
    message.slice(0, help.length).forEach((line, i) => drawText(ctx, line, W / 2, y + helpY + i * 9, { align: 'center', color: this.claimError ? '#f6757a' : '#8b9bb4' }));
    ui.begin(dt);
    for (const [i, { item, index }] of shown.entries()) {
      const bx = x + 8, by = y + headH + i * (rowH + gap);
      const rarity = RARITIES[item.rarity];
      const routine = item.rarity === 0 && item.base !== undefined && !item.arm;
      const on = ui.focused(`find_${index}`) || ui.focused(`quick_sell_${index}`);
      panel(ctx, bx, by, cardW, rowH, { fill: on ? '#211b2a' : '#171421', trim: [on ? '#c28569' : '#3a3448', '#262233'], rivets: false });
      const icon = (SPR[itemIcon(item)] ?? SPR.i_greed).frames[0].c;
      const scale = Math.min(2, 24 / Math.max(icon.width, icon.height));
      const iw = Math.round(icon.width * scale), ih = Math.round(icon.height * scale);
      ctx.drawImage(icon, bx + 18 - Math.floor(iw / 2), by + 22 - Math.floor(ih / 2), iw, ih);
      const textX = bx + 36, actionW = 94, textW = cardW - 44 - (narrow ? 0 : sideBySide ? 2 * actionW + 16 : actionW + 10);
      const name = wrapText(itemName(item), textW).slice(0, 2);
      name.forEach((line, j) => drawText(ctx, line, textX, by + 6 + j * 9, { color: rarity.color }));
      const metaY = by + 8 + name.length * 9;
      drawText(ctx, `${SLOT_NAMES[item.slot].toUpperCase()} · ${rarity.name}`, textX, metaY, { color: '#8b9bb4' });
      const reveal = 'Magic hidden · review to identify';
      const detail = item.arm ? CRYPT_ARMS[item.arm].short : !itemIdentified(item)
        ? textWidth(reveal) <= textW ? reveal : 'Review to identify'
        : itemLines(item)[0] || 'No magical bonuses';
      drawText(ctx, fitText(detail, textW), textX, metaY + 11, { color: !itemIdentified(item) ? '#63b8ff' : '#c0cbdc' });
      const actionX = narrow ? bx + 7 : bx + cardW - actionW - 7 - (sideBySide ? actionW + 6 : 0);
      const actionH = 16 + extraH;
      const actionY = narrow ? by + rowH - actionH - 5 : by + (routine && !sideBySide ? 7 : Math.floor((rowH - actionH - 2) / 2));
      const reviewW = narrow ? (routine ? Math.floor((cardW - 20) / 2) : cardW - 14) : actionW;
      if (button(ctx, ui, `find_${index}`, actionX, actionY, reviewW, actionH, 'REVIEW ITEM', {
        color: '#ead4aa', disabled: this.saving,
        help: itemIdentified(item) ? 'Compare this find with your worn gear before you equip, keep or sell it.'
          : 'Compare base stats for free. Spend gold only if you choose {Identify} to reveal the magic.',
      })) this.openClaim(index);
      const sellX = narrow || sideBySide ? actionX + reviewW + 6 : actionX, sellY = narrow || sideBySide ? actionY : actionY + actionH + 8;
      if (routine && button(ctx, ui, `quick_sell_${index}`, sellX, sellY, narrow ? cardW - 20 - reviewW : actionW, actionH, `SELL +${itemPrice(item)}`, { color: '#feae34', disabled: this.saving, help: sellHelp(item) })) {
        this.claim = index;
        this.resolveClaim('sell');
      }
    }
    const foot = y + h - 33 - extraH, leaveW = Math.min(136, w - (pages > 1 ? 112 : 18));
    // Results can offer the Journey here too. A receipt resumed from the title
    // has no pre-run snapshot and keeps the single centred button.
    const extra = this.onJourney ? 70 : 0, keepW = Math.min(174, w - 18 - extra), keepX = center - (keepW + extra) / 2;
    const base = finds.length === 1 ? 'KEEP ITEM' : 'KEEP ALL';
    const keep = needed ? (keepW < 144 ? 'MAKE ROOM' : 'MAKE ROOM IN INVENTORY')
      : keepW < 124 ? base : base + ' & CONTINUE';
    const keepHelp = needed ? ROOM_HELP : finds.length === 1
      ? 'Store this find in your {shared inventory} and go to the village. Your worn gear stays on.'
      : `Store {all ${finds.length} finds} across every page and go to the village. Your worn gear stays on.`;
    if (button(ctx, ui, 'finds_keep', keepX, foot - 22 - extraH, keepW, 17 + extraH, this.saving ? 'SAVING…' : keep, { disabled: this.saving, color: '#fee761', help: keepHelp })) {
      if (needed) this.openInventory();
      else this.keepAll();
    }
    if (this.onJourney && button(ctx, ui, 'finds_journey', keepX + keepW + 6, foot - 22 - extraH, 64, 17 + extraH, 'JOURNEY', { disabled: this.saving, color: '#9ee562', help: 'Check unlocks and plan your {next upgrade}. Your finds wait here.' })) this.onJourney();
    if (pages > 1) {
      if (button(ctx, ui, 'finds_prev', x + 9, foot, 44, 15 + extraH, '< PREV', { disabled: this.saving || page === 0 })) { this.overviewPage--; ui.focus(`find_${finds[(page - 1) * perPage].index}`); }
      if (button(ctx, ui, 'finds_next', x + w - 53, foot, 44, 15 + extraH, 'NEXT >', { disabled: this.saving || page === pages - 1 })) { this.overviewPage++; ui.focus(`find_${finds[(page + 1) * perPage].index}`); }
    }
    if (button(ctx, ui, 'finds_leave', center - leaveW / 2, foot, leaveW, 15 + extraH, leaveW < 80 ? 'TO TITLE' : 'BACK TO TITLE', { disabled: this.saving, help: TITLE_HELP })) this.defer();
    if (!this.saving && ui.lockT <= 0 && !ui.fired && input.pressed('back')) this.defer();
    drawRich(ctx, 'Resume in {Collected Gear}', center, y + h - 14, { align: 'center', color: '#bac6d8', hi: '#ead4aa' });
    ui.end();
  }

  drawClaim(ctx, W, H, dt) {
    const { app, receipt, claim } = this, ui = app.ui;
    const { item } = this.claims[claim];
    const shape = this.revealT != null ? revealShape(item) : null;
    const revealEnd = shape ? revealAt(shape.hidden - 1, shape.hidden, shape.special) : 0;
    if (shape) {
      // Paused while NEXT RUN STATS is open (above). Any press after the identifying one shows the
      // rest at once, and still does what it was aimed at.
      if (this.revealT > 0 && anyPress()) this.revealT = Math.max(this.revealT, revealEnd);
      else this.revealT += dt;
    }
    const rarity = RARITIES[item.rarity], center = Math.round(W / 2), gear = app.store.profile.gear[receipt.hero] || {};
    const worn = gear[item.slot], refusal = wearRefusal(gear, item, receipt.hero);
    const duplicate = refusal === WEAR_WHY.power, compatible = refusal !== WEAR_WHY.fit, cost = identificationCost(app.store.profile);
    const full = app.store.profile.stash.length >= MAX_STASH;
    const revision = gearRevision(app.store.profile, receipt.hero);
    if (!this.claimReady) {
      this.claimReady = true;
      // Keeping a find is the safe default; replacing worn gear is a choice.
      ui.focus('claim_stash');
    }
    dim(ctx, W, H, 0.9);
    const title = logo('COLLECTED GEAR');
    const scale = Math.min(1, (W - 16) / title.width), titleH = Math.round(title.height * scale);
    // Reserve room for two lines of item name and both scroll targets on each card.
    // Give up the oversized logo and icon first on short landscape screens.
    const target = this.tapExtra(), compact = H - titleH - 124 < 76 + 3 * target;
    // One row of controls above the comparison and two below it.
    const extraH = Math.max(0, Math.min(target, Math.floor((H - 115 - 76) / 3)));
    const actionH = 15 + extraH, freeH = H - 3 * extraH;
    const cardW = Math.min(150, Math.floor((W - 24) / 2)), cardH = compact ? Math.max(70, freeH - 115) : Math.min(134, freeH - titleH - 124);
    const start = Math.max(5, Math.round((freeH - titleH - cardH - 112) / 2));
    const top = extraH + (compact ? freeH - cardH - 65 : start + titleH + 45);
    if (!compact) ctx.drawImage(title, Math.round(center - title.width * scale / 2), start, Math.round(title.width * scale), titleH);
    else if (top - extraH >= 50) drawText(ctx, 'COLLECTED GEAR', center, 3, { align: 'center', color: '#fee761', font: 'gothic' });
    // The find at a whole 2x (its 16-pixel art in the 32 rows between the count and the cards), an
    // enchanted or rarer one breathing a glow of its colour behind it and the count.
    const icon = (SPR[itemIcon(item)] ?? SPR.i_greed).frames[0].c, soft = app.settings?.softFlash === true;
    const iconScale = compact ? 1 : Math.max(1, Math.min(2, Math.floor(32 / Math.max(icon.width, icon.height))));
    const iconW = icon.width * iconScale, iconH = icon.height * iconScale;
    const iconCx = center, iconCy = top - 16 - Math.floor(extraH / 2);
    if (item.rarity >= 2) {
      ctx.globalAlpha = soft ? 0.45 : 0.45 + 0.15 * Math.sin(ui.t * 2.2);
      ctx.drawImage(glow(rarity.color, 64), iconCx - 30, iconCy - 30, 60, 60);
      ctx.globalAlpha = 1;
    }
    drawText(ctx, `${top - extraH < 50 ? 'FIND ' : ''}${claim + 1} OF ${this.claims.length} · ${app.store.profile.gold} GOLD`, center, top - extraH - (compact ? 33 : 40), { align: 'center', color: '#c0cbdc' });
    ctx.drawImage(icon, iconCx - Math.floor(iconW / 2), iconCy - Math.floor(iconH / 2), iconW, iconH);
    const left = center - cardW - 3, right = center + 3;
    ui.begin(dt);
    const compareW = Math.min(94, center - 25);
    // A find is reviewed from the finds overview (openClaim), so back returns there, on its row.
    if (button(ctx, ui, 'claim_back', center - 18 - compareW, top - 24 - extraH, compareW, actionH, W < 220 ? 'FINDS' : 'ALL FINDS', { disabled: this.saving }) ||
        !this.saving && ui.lockT <= 0 && !ui.fired && input.pressed('back')) {
      this.openOverview(`find_${claim}`);
      ui.end();
      return;
    }
    if (button(ctx, ui, 'claim_compare', center + 18, top - 24 - extraH, compareW, actionH, W < 220 ? 'COMPARE' : 'NEXT RUN STATS', { disabled: this.saving, pointer: false, help: 'Preview your next run with this find equipped. Your current gear stays put.' })) {
      this.showClaimDialog(`Next run · ${HEROES[receipt.hero].title}`, gearPreview(app.store.profile, receipt.hero, item), [], () => this.closeClaimDialog('claim_compare'));
    }
    const marks = claimMarks(item, worn, receipt.hero);
    this.claimCard(ctx, left, top, cardW, cardH, this.revealedMagic ? 'MAGIC REVEALED' : 'NEW ' + rarity.name.toUpperCase(), item, 'new', marks.fresh);
    // What the worn item would lose shows once every revealed line has landed (its lines laid out for
    // the arrows all along, so they do not re-wrap when the arrows come).
    this.claimCard(ctx, right, top, cardW, cardH, `WORN ${SLOT_NAMES[item.slot].toUpperCase()}`, worn, 'worn', marks.old, !!shape && this.revealHeard < shape.hidden);
    const foot = top + cardH + 14;
    const equipHint = W < 314 ? 'Identify to reveal hidden bonuses' : item.arm ? 'Equip for the technique now · identify to reveal magic' : 'Equip now for base bonuses · identify to reveal magic';
    const message = this.claimError || (!compatible ? 'Keep for another hero in your shared inventory' : duplicate ? WEAR_WHY.power : full ? 'Manage inventory to make room for gear' : worn ? 'Replaced gear moves to your inventory' : !itemIdentified(item) ? equipHint : 'Equip now or keep in inventory for later');
    if (message) {
      const line = fitText(message, W - 12);
      drawText(ctx, line, center, foot - 10, { align: 'center', color: this.claimError || duplicate ? '#f6757a' : '#c0cbdc' });
    }
    const equipHelp = refusal || (worn && full ? 'Free an inventory slot for the item you are wearing.'
      : worn ? 'Equip this now. The item you are wearing moves to your {shared inventory}.'
        : 'Wear this on your hero. Its base bonuses apply even before identification.');
    const identifyHelp = app.store.profile.gold < cost ? `You need {${cost - app.store.profile.gold} more gold} to reveal this magic.`
      : `Reveal the hidden bonuses and keep reviewing. The next identification costs {${IDENTIFICATION_STEP} more gold} for any hero.`;
    if (button(ctx, ui, 'claim_equip', left, foot, cardW, actionH, this.saving ? 'SAVING…' : 'EQUIP NOW', { disabled: duplicate || !compatible || full && !!worn || this.saving, color: '#ead4aa', help: equipHelp })) this.resolveClaim('equip', revision);
    if (button(ctx, ui, 'claim_sell', right, foot, cardW, actionH, `SELL +${itemPrice(item)}`, { disabled: this.saving, color: '#feae34', help: sellHelp(item) })) {
      if (!needsSaleConfirmation(item)) this.resolveClaim('sell', revision);
      else this.showClaimDialog('Sell this find?', [
        { text: `${rarity.name} · ${itemName(item)}`, color: rarity.color },
        'You cannot undo this sale.',
      ], [{ id: 'sell', label: `SELL FOR ${itemPrice(item)} GOLD`, color: '#feae34' }], action => {
        this.closeClaimDialog('claim_sell');
        if (action === 'sell') this.resolveClaim('sell', revision);
      });
    }
    const identify = `IDENTIFY ${cost} GOLD`, costLabel = textWidth(identify) <= cardW - 8 ? identify : `IDENTIFY ${cost} G`;
    if (button(ctx, ui, 'claim_identify', left, foot + actionH + 6, cardW, actionH, itemIdentified(item) ? 'IDENTIFIED' : costLabel, { disabled: this.saving || itemIdentified(item) || app.store.profile.gold < cost, color: '#63b8ff', help: itemIdentified(item) ? null : identifyHelp })) this.resolveClaim('identify', revision, cost);
    if (button(ctx, ui, 'claim_stash', right, foot + actionH + 6, cardW, actionH, full ? 'MANAGE INVENTORY' : 'KEEP IN INVENTORY', { disabled: this.saving, color: '#fee761', help: full ? ROOM_HELP : 'Save this find for {any hero}. Equip or sell it later in the village.' })) {
      if (full) this.openInventory();
      else this.resolveClaim('stash', revision);
    }
    if (!itemIdentified(item)) drawText(ctx, IDENTIFICATION_RULE, center, foot + 40 + 2 * extraH, { align: 'center', color: '#c0cbdc' });
    ui.end();
    if (shape?.special && this.revealT != null && !soft) {
      // The power landing: eight glints thrown out round the find, over the buttons.
      const u = (this.revealT - revealAt(shape.hidden - shape.special, shape.hidden, shape.special)) / 0.5;
      if (u >= 0 && u < 1) for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4 + u * 0.6, r = 10 + 14 * u;
        glint(ctx, iconCx + Math.cos(a) * r, iconCy + Math.sin(a) * r, 1 + 3 * (1 - u), 1, k % 2 ? '#ffffff' : '#fee761');
      }
    }
    // Every line landed and rung, the halo faded: the card rests as identified magic always shows.
    if (shape && this.revealT != null && this.revealHeard >= shape.hidden && this.revealT >= revealEnd + REVEAL_GLOW) this.revealT = null;
  }

  showClaimDialog(title, lines, actions, handle) {
    this.claimDialog = new MenuDialog(title, lines, actions);
    this.claimDialogAction = handle;
    this.app.ui.focus('detail_close');
    this.app.ui.lock(0.2);
  }

  openInventory(page = 0, error) {
    const { stash } = this.app.store.profile;
    const pages = Math.max(1, Math.ceil(stash.length / 3));
    page = Math.min(page, pages - 1);
    const start = page * 3, shown = stash.slice(start, start + 3);
    const needed = this.overview ? Math.max(0, this.claims.filter(e => e.state === 'sealed').length - (MAX_STASH - stash.length)) : 1;
    const lines = [error || `Free ${needed} inventory ${needed === 1 ? 'slot' : 'slots'} to keep ${this.overview ? 'all finds' : 'this find'}.`, 'Choose stored gear to sell. New finds stay safe.'];
    const actions = shown.map((item, i) => ({ id: String(i), label: itemName(item), color: RARITIES[item.rarity].color }));
    if (pages > 1) actions.push({ id: 'page', label: `NEXT ITEMS · ${page + 1}/${pages}` });
    this.showClaimDialog(`Inventory ${stash.length}/${MAX_STASH}`, lines, actions, action => {
      if (action === 'page') this.openInventory((page + 1) % pages);
      else if (action === 'close') this.closeClaimDialog();
      else this.inspectStored(shown[Number(action)], start + Number(action), page, stash.length);
    });
  }

  closeClaimDialog(focus = this.overview ? 'finds_keep' : 'claim_stash') {
    this.claimDialog = this.claimDialogAction = null;
    this.app.ui.focus(focus);
    this.app.ui.lock(0.2);
  }

  inspectStored(item, index, page, expectedStashSize) {
    const { store } = this.app, hero = this.receipt.hero;
    const claim = { id: this.receipt.id, index: this.claim };
    const decision = { hero, source: 'stash', index, expected: item, expectedGearRev: gearRevision(store.profile, hero), expectedStashSize, action: 'sell', claim };
    const sell = { id: 'sell', label: `SELL STORED ITEM · +${itemPrice(item)} GOLD`, color: '#feae34' };
    this.showClaimDialog(itemName(item), itemLines(item), [sell], async action => {
      if (action === 'close') return this.openInventory(page);
      this.saving = true;
      this.showClaimDialog('Saving inventory', ['Keeping your decision…'], [], () => {});
      const result = await store.manageInventory(decision).catch(() => ({ ok: false, error: 'Could not save. Try again.' }));
      this.saving = false;
      const receipt = store.pendingReveal;
      if (receipt?.id !== this.receipt.id) {
        this.done = true;
        return;
      }
      if (receipt.claims !== this.receipt.claims) {
        this.closeClaimDialog();
        this.loadClaims(receipt);
      } else if (result.ok) {
        this.claimError = null;
        sfx('coin');
        if (this.overview && this.claims.filter(e => e.state === 'sealed').length > MAX_STASH - store.profile.stash.length) this.openInventory(page);
        else this.closeClaimDialog();
      } else this.openInventory(page, result.error);
    });
  }

  // marks: claimMarks's arrows, one per itemLines line, drawn left of the line; hold: room kept for
  // them, none drawn yet.
  claimCard(ctx, x, y, w, h, heading, item, key, marks = [], hold = false) {
    const color = item ? RARITIES[item.rarity].color : '#8b9bb4';
    const revealed = key === 'new' && this.revealedMagic;
    const accent = item?.power || item?.grant ? '#fee761' : '#63b8ff';
    // An identification still landing its lines (revealLanded), on the find's card only.
    const t = revealed && item && this.revealT != null ? this.revealT : null, soft = this.app.settings?.softFlash === true;
    const shape = t != null ? revealShape(item) : null;
    const powerAge = shape?.special ? t - revealAt(shape.hidden - shape.special, shape.hidden, shape.special) : -1;
    if (powerAge >= 0 && powerAge < REVEAL_GLOW) {
      // The power landing: a gold halo round the card, four rims each fainter outward, fading.
      const a = 0.9 * (1 - powerAge / REVEAL_GLOW);
      ctx.save();
      ctx.fillStyle = '#fee761';
      for (let ring = 1; ring <= 4; ring++) {
        const rx = x - ring, ry = y - ring, rw = w + ring * 2, rh = h + ring * 2;
        ctx.globalAlpha = a * (1 - ring / 5);
        ctx.fillRect(rx, ry, rw, 1);
        ctx.fillRect(rx, ry + rh - 1, rw, 1);
        ctx.fillRect(rx, ry + 1, 1, rh - 2);
        ctx.fillRect(rx + rw - 1, ry + 1, 1, rh - 2);
      }
      ctx.restore();
    }
    const trim = powerAge >= 0 && powerAge < REVEAL_FLASH && !soft ? '#ffffff' : revealed ? accent : color;
    panel(ctx, x, y, w, h, { fill: '#171421', trim: [trim, '#302238'], rivets: false });
    drawText(ctx, heading, x + w / 2, y + 5, { align: 'center', color: revealed ? accent : '#c28569' });
    const lines = item ? wrapText(itemName(item), w - 10) : ['Empty slot'];
    const nameColor = t != null && t < 0.2 && !soft ? '#ffffff' : color;
    lines.forEach((line, i) => drawText(ctx, line, x + w / 2, y + 16 + i * 9, { align: 'center', color: nameColor }));
    if (!item) return;
    const dy = 19 + lines.length * 9, rows = Math.max(1, Math.floor((h - 6 - dy) / 8));
    const effects = itemLines(item), ordinary = itemBaseLines(item).length;
    // Laid out from every line, landed or not, so nothing re-wraps or jumps as they land; an arrow
    // takes 16 pixels off every line's width.
    const pad = marks.some(Boolean) ? 16 : 0;
    const wrapEffects = width => effects.flatMap((line, i) => wrapText(line, width).map((text, k) =>
      ({ text, i, first: k === 0, mark: k ? 0 : marks[i] || 0, color: revealed && i >= ordinary ? accent : '#c0cbdc' })));
    let details = wrapEffects(w - 10 - pad);
    const overflow = details.length > rows;
    if (overflow) details = wrapEffects(w - 29 - pad);
    const hidden = effects.length - ordinary, special = shape?.special ?? 0;
    const landed = t != null ? revealLanded(t, hidden, special) : hidden, newly = t != null && landed > this.revealHeard;
    const most = Math.max(0, details.length - rows), mouse = input.mouse;
    this.detailScroll ??= {};
    let scroll = this.detailScroll[key] || 0;
    if (mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h) scroll += Math.sign(mouse.wheel || 0) * 2;
    if (overflow) {
      const ui = this.app.ui;
      if (button(ctx, ui, `claim_${key}_up`, x + w - 20, y + dy, 15, 12, '↑', { pointer: false, disabled: scroll <= 0 })) scroll -= 2;
      if (button(ctx, ui, `claim_${key}_down`, x + w - 20, y + h - 18, 15, 12, '↓', { pointer: false, disabled: scroll >= most })) scroll += 2;
    }
    if (newly) {
      // A line landing below the card's window brings it into view (on a small screen, a Legendary's
      // power and rank); in between, the scroll stays the player's.
      let last = 0;
      for (let r = 0; r < details.length; r++) if (details[r].i === ordinary + landed - 1) last = r;
      scroll = Math.max(scroll, last - rows + 1);
      // One cue a frame however many lines landed in it (a long frame, a skip): the power's slam if
      // it is among them, else the newest line's note up the scale, the rank's an octave up.
      const from = this.revealHeard, newest = landed - 1, power = hidden - special;
      this.revealHeard = landed;
      if (special && from <= power && newest >= power) sfx('legendary');
      else sfx('reveal', { pitch: special && newest >= power ? 2 : stepPitch(Math.min(4, newest)) });
    }
    scroll = this.detailScroll[key] = clamp(scroll, 0, most);
    const cx = x + (w - (overflow ? 18 : 0)) / 2;
    details.slice(scroll, scroll + rows).forEach(({ text, color, i, first, mark }, r) => {
      const rowY = y + dy + r * 8, j = i - ordinary;
      if (j >= landed) {
        if (first) drawText(ctx, '? ? ?', cx, rowY, { align: 'center', color: '#5a6988' });
        return;
      }
      const fresh = t != null && j >= 0 && t - revealAt(j, hidden, special) < REVEAL_FLASH;
      if (fresh) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = accent;
        ctx.fillRect(x + 4, rowY - 1, w - 8 - (overflow ? 18 : 0), 8);
        ctx.restore();
      }
      const tw = drawText(ctx, text, cx, rowY, { align: 'center', color: fresh && !soft ? '#ffffff' : color });
      // Shape and colour both, for colour-blind eyes.
      if (mark && !hold) drawText(ctx, mark > 0 ? '↑' : '↓', Math.round(cx - tw / 2) - 8, rowY, { color: mark > 0 ? '#63c74d' : '#e43b44' });
    });
  }

  async keepAll() {
    if (this.saving) return;
    this.saving = true;
    const store = this.app.store, { id } = this.receipt;
    const result = await store.resolveSpoil({ id, action: 'keep-all' })
      .catch(() => ({ ok: false, error: 'Could not save. Try again.' }));
    this.saving = false;
    if (result.ok && store.profile.lastRun?.id === id && !store.pendingReveal) {
      this.collected = this.done = true;
      sfx('pick');
    } else if (store.pendingReveal?.id !== id) {
      // Another tab may already have completed this run and banked a new one.
      // Reopen the current receipt from the title, never act on stale finds.
      this.defer();
    } else {
      this.loadClaims(store.pendingReveal);
      this.claimError = result.error || 'Could not save. Try again.';
    }
  }

  async resolveClaim(action, expectedGearRev, expectedCost) {
    if (this.saving) return;
    this.saving = true;
    const store = this.app.store, { id } = this.receipt, index = this.claim;
    const r = await store.resolveSpoil({ id, index, action, expectedGearRev, expectedCost })
      .catch(() => ({ ok: false, error: 'Could not save. Try again.' }));
    this.saving = false;
    this.claimError = r.error;
    const receipt = store.pendingReveal;
    if (receipt?.id === id && (r.ok || receipt.claims !== this.receipt.claims)) {
      const claims = unpackSpoils(receipt.claims), identified = claims[index];
      if (action === 'identify' && identified?.state === 'sealed' && itemIdentified(identified.item)) {
        this.receipt = receipt;
        this.claims = claims;
        this.claimError = null;
        this.detailScroll.new = 0;
        this.revealedMagic = true;
        // Its lines land one by one from here, each with its cue (claimCard).
        this.revealHeard = 0;
        if (revealShape(identified.item).hidden > 0) this.revealT = 0;
        else sfx(identified.item.power || identified.item.grant ? 'legendary' : 'reveal');
      } else {
        if (r.ok) sfx(action === 'sell' ? 'coin' : 'pick');
        this.loadClaims(receipt);
      }
    } else if (receipt?.id !== id) this.done = true;
  }

  async acknowledge() {
    if (this.saving) return;
    this.saving = true;
    this.error = !(await this.app.store.acknowledgeReveal(this.receipt.id).catch(() => false));
    this.done = !this.error;
    this.saving = false;
  }
}

// What the spoils screen says of a run it could not save: one kept to save again for a reason the
// player can act on (the store's retry: a newer save, another run's spoils waiting, a trade waiting
// for an update) in the store's own words; else that it was not saved.
export const unsavedLine = (error) => (error?.retry ? error.error : 'The last run could not be saved.');

// The same reveal resumes after closing the tab. If the original request had no
// response, the store sends the exact same run id before showing any items.
export class SpoilsScreen {
  enter(app) {
    this.app = app;
    app.ui.lock(0.3);
    this.resume();
  }

  async resume(report = this.app.store.pendingRun) {
    this.saving = true;
    const store = this.app.store;
    // Whatever throws, saving ends: BACK TO TITLE shows only then, and a screen stuck on
    // "Saving your spoils…" would have no way out.
    try {
      if (report) {
        this.error = await store.resumeRun(report);
        if (this.error?.chooseSpoils) this.selection = new SpoilsSelection(this.app.ui, this.error.chooseSpoils, claimIndices => {
          this.selection = null;
          this.resume({ ...report, claimIndices });
        }, this.error.volatile);
      }
      if (store.pendingReveal) this.reveal = new SpoilsReveal(this.app, store.pendingReveal);
    } catch (e) {
      this.error = { unsaved: true, down: true, error: e?.message };
    } finally {
      this.saving = false;
    }
  }

  draw(ctx, W, H, dt) {
    const { app } = this, ui = app.ui;
    app.scene.draw(ctx, W, H, dt);
    if (this.selection) return this.selection.draw(ctx, W, H, dt);
    if (this.reveal) {
      if (this.reveal.collected) {
        app.choice.hero = this.reveal.receipt.hero;
        app.go('village', { again: true, atGate: true });
        return;
      }
      this.reveal.draw(ctx, W, H, dt);
      if (this.reveal.deferred) app.go('title', { focus: 'spoils' });
      else if (this.reveal.done) app.go('title');
      return;
    }
    if (!this.saving && !this.error?.unsaved) {
      app.go('title');
      return;
    }
    dim(ctx, W, H, 0.8);
    const center = Math.round(W / 2), y = Math.round(H / 2);
    drawText(ctx, this.saving ? 'Saving your spoils…' : unsavedLine(this.error), center, y - 24, { align: 'center', color: '#fee761' });
    ui.begin(dt);
    if (this.error?.down && !this.saving && button(ctx, ui, 'resume_run', center - 48, y - 7, 96, 15, 'SAVE AGAIN')) this.resume();
    if (!this.saving && button(ctx, ui, 'back', center - 48, y + 13, 96, 15, 'BACK TO TITLE')) app.go('title');
    // A run kept to save again blocks every new one (ui/flow.js guardedScreen), so one that fails
    // every time (a server that always errs, a disk that always refuses) needs a way out: asked twice.
    const kept = this.error?.down && !this.saving && app.store.pendingRun;
    if (kept && button(ctx, ui, 'drop_run', center - 48, y + 33, 96, 15, this.dropArmed ? 'SURE? DROP IT' : 'DROP THIS RUN', { color: '#e43b44' })) {
      if (this.dropArmed) {
        app.store.clearReport(kept.runId);
        app.go('title');
      } else {
        this.dropArmed = true;
        ui.lock(0.4);
      }
    }
    ui.end();
  }
}
