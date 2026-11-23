// A choice the run offers off the level-up cards (GameScreen.frame, once the screens before it have
// had their turn), the run standing still under it as under a chest's: a boss's TROPHY (G7 of the
// 21 November 2026 review; data/boons.js), three boons the hero hasn't; a crypt's ALTAR (G8:
// Game.altarCards), a boon, a weapon's rank and a bargain; and the night's MERCHANT (G6:
// game/stall.js), wares for the night's gold, one he can't afford greyed. Its cards side by side, each with its
// icon, its name and what it does (stacked where the screen is too narrow for them), and TAKE NONE
// (the merchant's LEAVE).
// Each opens as a level-up does, in colours and a key of its own (THEME): its title pops in over
// turning rays and its cards flip up one by one, each a note up its scale. After READY a card is
// taken by Enter, a click or a tap, or its number (1-5, as on a level-up); the one in focus lifts in
// a pulsing ring. What is taken is given at once by Game.takeCard; the card flashes for HOLD s while
// the others fall away, then a beam of the screen's colour rises at the hero and the night goes on.
import { sfx } from '../engine/audio.js';
import { input } from '../engine/input.js';
import { SPR } from '../engine/sprites.js';
import { clamp, ease, TAU } from '../engine/util.js';
import { Beam, Ring } from '../game/effects.js';
import { FLASH_SOFT } from '../game/game.js';
import { button, dim, drawRich, drawText, logo, panel, textCanvas, textWidth, wrapText } from './ui.js';

export const READY = 0.5; // s before a card can be taken: it opens mid-fight, as a level-up's do
// The cards come face down and flip up as a level-up's do (gamescreen.js FLIP; not imported, for
// that file imports this one), all of them up by READY: the merchant's five a little closer together.
export const FLIP = { first: 0.05, gap: 0.1, dur: 0.1 };
// s the card taken stays up in its flash, the others falling away, before the night goes on. It is
// given at once; only the close waits, the keys locked, so nothing is taken twice.
export const HOLD = 0.25;
// Each card's flip a note up the screen's scale, from its key (THEME): the level-up's steps.
const STEP = [1, 1.122, 1.26, 1.498, 1.682];
const KEYS = ['one', 'two', 'three', 'four', 'five', 'six']; // a card's number (engine/input.js)
// Each screen's colours and sounds: its title's, its rays' and focus ring's (ray), its cards' backs
// [fill, trim, mark], the light of the beam at the hero, the cue it opens with [name, pitch] and the
// key its flips ring in. A trophy's 'treasure' is G major and its flips go up G's scale; the altar's
// at 0.561 is the A major of the shrine its pickup rings that frame (pickups.js), its flips in A; the
// merchant's 'coinland' a fifth over the coin that rings as his stall is walked up to (Game.takeStall),
// its flips in E. Rung as the screen opens, so one that waited behind a level-up or a chest still
// sounds when it comes.
const THEME = {
  TROPHY: { logo: ['#ffffff', '#ffd0d0', '#f6757a', '#be4a2f', '#5c0f1c'], ray: '#f6757a', back: ['#3b1725', '#be4a2f', '#f6757a'], light: 'red', open: ['treasure', 1], key: 1.498 },
  ALTAR: { logo: ['#ffffff', '#e0c8ff', '#b55088', '#68386c', '#3e2731'], ray: '#b55088', back: ['#2a1a36', '#68386c', '#b55088'], light: 'purple', open: ['treasure', 0.561], key: 1.682 },
  MERCHANT: { logo: ['#fff6c2', '#fee761', '#feae34', '#f77622', '#be4a2f'], ray: '#feae34', back: ['#be4a2f', '#fee761', '#feae34'], light: 'gold', open: ['coinland', 1.5], key: 1.26 },
};
// The way out: a shop is left, a trophy's or an altar's gift refused.
export const wayOut = (title) => (title === 'MERCHANT' ? 'LEAVE' : 'TAKE NONE');
const CARD_LEAST = 70; // px: the widest ware's name (Healing Draught, 68) and a px each side
// px between stacked cards: at 3 (and a line of text fitted from 31 px of card up) the merchant's
// five stacked in a 1024x768 window keep a line of what each does under its name.
const VGAP = 3;
const RED = '#f6757a';
const SUB = { TROPHY: 'Take one boon for the rest of the night, or none', ALTAR: 'The altar grants one thing, or none', MERCHANT: 'One thing for tonight\'s gold, or none' };

// A card's text and, for a ware, its price, which has a place of its own on the card: out of the
// text, which ends with it (Game.cardInfo: ' {47} gold.'). A text that doesn't keeps it there.
function priced(c, info) {
  const tail = c.kind === 'buy' ? ` {${c.price}} gold.` : null;
  if (!tail || !info.desc.endsWith(tail)) return { desc: info.desc, price: null };
  return { desc: info.desc.slice(0, -tail.length), price: c.price };
}

// A price: the coin and the number, right-aligned to x (align 'right') or centred on it, in gold,
// or red where there isn't the gold for it.
function drawPrice(ctx, price, x, y, poor, align) {
  const s = String(price), w = 10 + textWidth(s), left = align === 'right' ? x - w : Math.round(x - w / 2);
  ctx.drawImage(SPR.h_coin.frames[0].c, left, y);
  drawText(ctx, s, left + 10, y, { color: poor ? '#e43b44' : '#fee761' });
}

// A card face down in its screen's colours (THEME back), as a level-up's (LevelUpOverlay.drawBack):
// a lattice and a ? in the middle; the merchant's a coin, for his wares are no secret.
function drawBack(ctx, x, y, w, h, [fill, trim, mark], coin) {
  panel(ctx, x, y, w, h, { trim: [trim, '#181425'], fill, rivets: false });
  const a = ctx.globalAlpha;
  ctx.fillStyle = mark;
  ctx.globalAlpha = a * 0.35;
  for (let yy = y + 6; yy < y + h - 6; yy += 8) for (let xx = x + 6 + ((yy - y) % 16 ? 4 : 0); xx < x + w - 6; xx += 8) ctx.fillRect(xx, yy, 2, 2);
  ctx.globalAlpha = a;
  const c = coin ? SPR.h_coin.frames[0].c : textCanvas('?', ['#ffffff', trim, mark], '#181425'), k = coin ? 3 : 2;
  ctx.drawImage(c, Math.round(x + w / 2 - (c.width * k) / 2), Math.round(y + h / 2 - (c.height * k) / 2), c.width * k, c.height * k);
}

// A 2 px ring 3 px out from a card: the level-up's focus ring.
function ring(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 3, y - 3, w + 6, 2);
  ctx.fillRect(x - 3, y + h + 1, w + 6, 2);
  ctx.fillRect(x - 3, y - 1, 2, h + 2);
  ctx.fillRect(x + w + 1, y - 1, 2, h + 2);
}

export class TrophyOverlay {
  // entry: { title, cards } (Game.trophyQueue), a trophy's with the name and colour of the boss it
  // came from (from, color).
  constructor(gs, entry) {
    this.gs = gs;
    this.g = gs.game;
    this.title = entry.title;
    this.theme = THEME[entry.title] || THEME.TROPHY;
    this.from = entry.from || null;
    this.color = entry.color || RED;
    // Made afresh now that its turn has come: a level-up or a chest before it may have changed what
    // its cards would give (Game.freshCards; no die thrown).
    this.cards = this.g.freshCards(entry);
    // It rings as its screen opens (THEME open), unless nothing is left on it. A boss's trophy
    // touched while other screens waited rang its pickup then too (pickups.js).
    if (this.cards.length) sfx(this.theme.open[0], { pitch: this.theme.open[1] });
    this.t = 0;
    this.heard = 0; // the cards whose flip has rung
    this.out = null; // the card taken, { i, t, said, gold }: held in its flash HOLD s before the close
    // The flips a gap apart that has the last one up by READY.
    this.gap = Math.min(FLIP.gap, (READY - FLIP.first - FLIP.dur) / Math.max(1, this.cards.length - 1));
    this.lockTime = 0;
    this.noSpace = true; // Space is the ultimate: mashed, it must not take a card
    // In focus the first card that can be taken (a ware he can't afford can't), else the way out.
    const first = this.cards.findIndex((c) => !this.g.cardInfo(c).disabled);
    gs.app.ui.focusId = first >= 0 ? 'boon' + first : 'boon_none';
  }

  // When card i starts to flip up.
  flipAt(i) {
    return FLIP.first + i * this.gap;
  }

  // The card taken: given now (Game.takeCard), the screen closing HOLD s later (finish). None (null):
  // the run goes on at once.
  take(c) {
    const g = this.g;
    if (!c) {
      sfx('back');
      g.state = g.playState;
      return 'close';
    }
    const gold = g.gold, said = g.takeCard(c);
    // A card that gives nothing now (Game.takeCard) says no and the screen stays; the Dark Bargain
    // says nothing of itself (its curse has its own banner: Game.cursedSkull).
    if (!said && c.kind !== 'curse') {
      sfx('deny');
      return null;
    }
    // A boon its own swell; a ware the gold landing under its coin (Game.takeCard); the Dark Bargain
    // a pick, for its curse rings out (Game.cursedSkull); the altar's Whetstone, Overcharge or tithe
    // its shrine.
    sfx(c.kind === 'boon' ? 'boon' : c.kind === 'buy' ? 'thunk' : c.kind === 'curse' ? 'pick' : 'shrine');
    const i = this.cards.indexOf(c), ui = this.gs.app.ui;
    this.out = { i, t: this.t, said, gold };
    ui.focusId = 'boon' + i;
    if (this.t <= 0) return this.finish(); // taken before a frame was drawn: nothing to watch
    ui.lock(HOLD); // no second card, no focus moved, while it goes
    return null;
  }

  // The close after the card taken: its banner, a beam and a ring at the hero in the screen's
  // colour, and the night goes on.
  finish() {
    const g = this.g, p = g.player, th = this.theme, said = this.out?.said;
    if (said) g.banner(said.name, said.sub, th.ray, 2.4);
    g.effects.push(new Beam(g, p.x, p.y, th.ray, 0.8, 120, th.light));
    g.effects.push(new Ring(g, p.x, p.y, 4, 60, 0.5, th.ray, true, 2));
    g.state = g.playState;
    return 'close';
  }

  draw(ctx, W, H, dt) {
    const g = this.g, ui = this.gs.app.ui, th = this.theme;
    if (g.state !== 'chest' || !this.cards.length) {
      if (g.state === 'chest') g.state = g.playState;
      return 'close';
    }
    this.t += dt;
    const out = this.out;
    if (out && this.t - out.t >= HOLD) return this.finish();
    const k = out ? clamp((this.t - out.t) / HOLD, 0, 1) : 0; // how far the card taken has gone
    dim(ctx, W, H, 0.62);
    const L = logo(this.title, th.logo);
    const s = Math.min(1, (W - 20) / L.width), mid = 8 + (L.height * s) / 2;
    // Light rays behind the title, in the screen's colour, as behind a level-up's.
    ctx.save();
    ctx.translate(W / 2, mid);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = th.ray;
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, -14 + Math.sin(this.t * 2 + i) * 4);
      ctx.lineTo(W, 14);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // The title pops in from half again its size and settles where it stands (the layout never moves).
    const ps = s * (this.t < 0.25 ? 1.6 - 0.6 * ease.outBack(this.t / 0.25) : 1);
    ctx.drawImage(L, Math.round(W / 2 - (L.width * ps) / 2), Math.round(mid - (L.height * ps) / 2), Math.round(L.width * ps), Math.round(L.height * ps));
    const top = 14 + L.height * s;
    const cards = this.cards.map((c) => {
      const info = g.cardInfo(c);
      return { c, info, ...priced(c, info) };
    });
    // A trophy's names the boss it came from, in his colour, where the line fits. The merchant's: the
    // gold there is to spend (game/stall.js), counting down in red as a ware is bought; with a ware
    // he can't afford in focus, how much he is short (no room for it on the card).
    const fits = (str) => textWidth(str.replace(/[{}]/g, '')) <= W - 12;
    const named = this.title === 'TROPHY' && this.from ? `{${this.from}}'s trophy: one boon for the rest of the night, or none` : null;
    if (named && fits(named)) drawRich(ctx, named, W / 2, top, { align: 'center', color: '#c0cbdc', hi: this.color });
    else if (this.title === 'MERCHANT') {
      const fc = cards.find((x, i) => ui.focused('boon' + i));
      const short = !out && fc && fc.c.kind === 'buy' && fc.info.disabled ? fc.c.price - g.gold : 0;
      const tail = short > 0 ? `{${short}} gold short` : `gold {${out ? Math.round(out.gold + (g.gold - out.gold) * k) : g.gold}}`;
      const line = `${SUB.MERCHANT} · ${tail}`;
      drawRich(ctx, fits(line) ? line : tail, W / 2, top, { align: 'center', color: '#c0cbdc', hi: out || short > 0 ? '#e43b44' : '#fee761' });
    } else drawText(ctx, SUB[this.title] || '', W / 2, top, { align: 'center', color: '#c0cbdc' });
    ui.begin(dt);
    // Stacked where the cards side by side would be narrower than CARD_LEAST (the merchant's five in
    // a narrow window), as on a phone held upright.
    const n = this.cards.length, side = Math.min(132, Math.floor((W - 20 - (n - 1) * 6) / n)), vertical = W < 300 || side < CARD_LEAST;
    const y0 = top + 14, foot = 24;
    const w = vertical ? W - 16 : side;
    // Side by side, the cards as tall as the longest text needs (from 60 px down, under the icon
    // and the name, and a ware's price on its own line at the foot), no taller than the screen
    // leaves; stacked (a phone held upright), as the screen shares out, the price beside the name
    // and of the text the lines that fit.
    const lines = cards.map(({ desc }) => wrapText(desc, vertical ? w - 56 : w - 12));
    const pad = cards.some((k) => k.price != null) ? 12 : 0;
    const h = vertical ? Math.min(64, Math.floor((H - y0 - foot) / n) - VGAP) : Math.min(140, H - y0 - foot, 66 + Math.min(6, Math.max(...lines.map((l) => l.length))) * 9 + pad);
    const room = Math.max(0, vertical ? Math.min(3, Math.floor((h - 22) / 9)) : Math.min(6, Math.floor((h - 66 - pad) / 9)));
    // Every card is up by READY (this.gap), so nothing waits longer for the flips.
    const ready = this.t >= READY, touch = input.device === 'touch';
    // Each card's flip rings as it turns face up, a note up the screen's scale; a boon's with a glint.
    while (this.heard < n && this.t >= this.flipAt(this.heard) + FLIP.dur / 2) {
      const i = this.heard++;
      sfx('flip', { pitch: th.key * STEP[Math.min(STEP.length - 1, i)], size: this.cards[i].kind === 'boon' ? 2 : 1 });
    }
    let pick; // the card taken this frame; null: none
    for (let i = 0; i < n; i++) {
      const { c, info, price } = cards[i], id = 'boon' + i;
      const x = vertical ? 8 : Math.round(W / 2 - (n * w + (n - 1) * 6) / 2) + i * (w + 6), y = vertical ? y0 + i * (h + VGAP) : y0;
      // Registered from the first frame, so the focus moves at once. Before READY a press only moves
      // the focus (ui.item held); a ware he can't afford says no. Not while the card taken goes: no
      // key, click or mouse moved over another card moves the focus off it then.
      const hit = !out && ui.item(id, x, y, w, h, { held: !ready, disabled: !!info.disabled });
      const f = ui.focused(id);
      // Its number, as on a level-up: before READY it only moves the focus there (taking nothing, now
      // or later; on the card already in focus a low blip); on a ware he can't afford it says no.
      if (!out && pick === undefined && i < KEYS.length && input.pressed(KEYS[i])) {
        if (ready && info.disabled) sfx('deny');
        else if (!ready) sfx('ui', { pitch: ui.focusId !== id ? 1 : 0.7 });
        if (!ready || info.disabled) ui.focusId = id;
        else pick = c;
      }
      if (hit && pick === undefined) pick = c;
      const chosen = out && i === out.i;
      ctx.save();
      // Under the card taken the others fall away and fade.
      if (out && !chosen) {
        ctx.globalAlpha = 1 - k;
        ctx.translate(0, Math.round(k * k * 40));
      }
      // Face down, then flipping up (half its width gone, back to the front), as a level-up's.
      const fk = clamp((this.t - this.flipAt(i)) / FLIP.dur, 0, 1), face = fk >= 0.5;
      ctx.translate(x + w / 2, 0);
      ctx.scale(Math.max(0.05, face ? fk * 2 - 1 : 1 - fk * 2), 1);
      ctx.translate(-(x + w / 2), 0);
      if (!face) {
        drawBack(ctx, x, y, w, h, th.back, this.title === 'MERCHANT');
        ctx.restore();
        continue;
      }
      // The one in focus once it can be taken: lifted (side by side; stacked, the gap is too narrow)
      // in a ring pulsing white and the screen's colour; the one taken stays so, in white.
      const lit = chosen || (f && ready && !info.disabled && !out), cy = y + (lit && !vertical ? -2 : 0);
      if (lit) ring(ctx, x, cy, w, h, chosen || Math.sin(this.t * 6) > 0 ? '#ffffff' : th.ray);
      panel(ctx, x, cy, w, h, { fill: f ? '#2a1f2d' : '#15131f', trim: lit ? ['#ffffff', th.ray] : f ? [th.ray, '#733e39'] : ['#5d4a52', '#3e2731'], rivets: false });
      const icon = SPR[info.icon]?.frames[0].c;
      if (vertical) {
        // Twice its size where the card is tall enough for it, else at its own, centred in the card.
        if (icon && h >= 46) ctx.drawImage(icon, x + 8, cy + 8, icon.width * 2, icon.height * 2);
        else if (icon) ctx.drawImage(icon, x + 24 - (icon.width >> 1), cy + ((h - icon.height) >> 1));
        // The name and the price on the card's middle where no line of the text fits under them.
        const ny = room > 0 ? 6 : Math.max(6, (h - 9) >> 1);
        drawText(ctx, info.name, x + 48, cy + ny, { color: f ? '#fee761' : info.color || RED });
        if (price != null) drawPrice(ctx, price, x + w - 6, cy + ny, info.disabled, 'right');
        lines[i].slice(0, room).forEach((ln, j) => drawRich(ctx, ln, x + 48, cy + 18 + j * 9, { color: '#c0cbdc' }));
      } else {
        if (icon) ctx.drawImage(icon, Math.round(x + w / 2 - icon.width), cy + 8, icon.width * 2, icon.height * 2);
        drawText(ctx, info.name, x + w / 2, cy + 46, { align: 'center', color: f ? '#fee761' : info.color || RED });
        lines[i].slice(0, room).forEach((ln, j) => drawRich(ctx, ln, x + w / 2, cy + 60 + j * 9, { align: 'center', color: '#c0cbdc' }));
        if (price != null) drawPrice(ctx, price, x + w / 2, cy + h - 14, info.disabled);
        // Its number in the corner, as a level-up card's (stacked, the icon is there; the keys work).
        if (!touch) drawText(ctx, String(i + 1), x + 7, cy + 6, { color: f ? '#8b9bb4' : '#5a6988', outline: null });
      }
      if (chosen) {
        // The card taken flashes white (FLASHES: SOFT holds it to FLASH_SOFT), fading as it goes.
        ctx.globalAlpha = (1 - k) * (g.settings.softFlash === true ? FLASH_SOFT : 0.7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, cy, w, h);
      } else if (!ready || info.disabled) {
        ctx.fillStyle = 'rgba(8,6,16,0.45)';
        ctx.fillRect(x, y, w, h);
      } else if (!lit && !touch) {
        // The cards not in focus a shade darker, so the one that is stands out.
        ctx.globalAlpha *= 0.18;
        ctx.fillStyle = '#0d0b14';
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
    }
    const by = vertical ? y0 + n * (h + VGAP) + 2 : y0 + h + 6;
    if (!out && button(ctx, ui, 'boon_none', Math.round(W / 2 - 45), Math.min(H - 18, by), 90, 14, wayOut(this.title), { color: '#8b9bb4', held: !ready }) && ready && pick === undefined) pick = null;
    ui.end();
    if (pick !== undefined) return this.take(pick);
    return null;
  }
}
