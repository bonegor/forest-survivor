// A choice the run offers off the level-up cards (GameScreen.frame, once the screens before it have
// had their turn), the run standing still under it as under a chest's: a boss's TROPHY
// (data/boons.js), three boons the hero hasn't; or a crypt's ALTAR (Game.altarCards), a boon, a
// weapon's rank and a bargain. Its cards side by side, each with its icon, its name and what it
// does (stacked where the screen is too narrow for them), and TAKE NONE. Nanni's stall opens his
// shop instead (ui/shop.js).
// Each opens as a level-up does, in colours and a key of its own (THEME): its title pops in over
// turning rays and its cards flip up one by one, each a note up its scale. After READY a card is
// taken by Enter, a click or a tap, or its number (as on a level-up); the one in focus lifts in a
// pulsing ring. What is taken is given at once by Game.takeCard; the card flashes for HOLD s while
// the others fall away, then a beam of the screen's colour rises at the hero and the night goes on.
import { sfx } from '../engine/audio.js';
import { input } from '../engine/input.js';
import { SPR } from '../engine/sprites.js';
import { clamp, ease } from '../engine/util.js';
import { Beam, Ring } from '../game/effects.js';
import { FLASH_SOFT } from '../game/game.js';
import { FLIP, drawCardBack, drawRays, flipCard } from './card-fx.js';
import { button, dim, drawRich, drawText, logo, panel, textCanvas, textWidth, wrapText } from './ui.js';

// The cards come face down and flip up as a level-up's do (FLIP), all of them up by READY.
export { FLIP };
export const READY = 0.5; // s before a card can be taken: it opens mid-fight, as a level-up's do
// s the card taken stays up in its flash, the others falling away, before the night goes on. It is
// given at once; only the close waits, the keys locked, so nothing is taken twice.
export const HOLD = 0.25;
// Each card's flip a note up the screen's scale, from its key (THEME): the level-up's steps.
const STEP = [1, 1.122, 1.26, 1.498, 1.682];
const KEYS = ['one', 'two', 'three', 'four', 'five', 'six']; // a card's number (engine/input.js)
// Each screen's colours and sounds: its title's, its rays' and focus ring's (ray), its cards' backs
// [fill, trim, mark], the light of the beam at the hero, the cue it opens with [name, pitch] and the
// key its flips ring in. A trophy's 'treasure' is G major and its flips go up G's scale; the altar's
// at 0.561 is the A major of the shrine its pickup rings that frame (pickups.js), its flips in A.
// Rung as the screen opens, so one that waited behind a level-up or a chest still sounds when it
// comes.
const THEME = {
  TROPHY: { logo: ['#ffffff', '#ffd0d0', '#f6757a', '#be4a2f', '#5c0f1c'], ray: '#f6757a', back: ['#3b1725', '#be4a2f', '#f6757a'], light: 'red', open: ['treasure', 1], key: 1.498 },
  ALTAR: { logo: ['#ffffff', '#e0c8ff', '#b55088', '#68386c', '#3e2731'], ray: '#b55088', back: ['#2a1a36', '#68386c', '#b55088'], light: 'purple', open: ['treasure', 0.561], key: 1.682 },
};
const CARD_LEAST = 70; // px: the narrowest the cards stand side by side; narrower, they stack
// px between stacked cards: few, so a stacked card keeps room for a line of what it does under its
// name.
const VGAP = 3;
const RED = '#f6757a';
const SUB = { TROPHY: 'Take one boon for the rest of the night, or none', ALTAR: 'The altar grants one thing, or none' };

// A card face down in its screen's colours (THEME back), as a level-up's: a lattice and a ? in the
// middle.
function drawBack(ctx, x, y, w, h, back) {
  drawCardBack(ctx, x, y, w, h, back, textCanvas('?', ['#ffffff', back[1], back[2]], '#181425'));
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
    this.out = null; // the card taken, { i, t, said }: held in its flash HOLD s before the close
    // The flips a gap apart that has the last one up by READY.
    this.gap = Math.min(FLIP.gap, (READY - FLIP.first - FLIP.dur) / Math.max(1, this.cards.length - 1));
    this.lockTime = 0;
    this.noSpace = true; // Space is the ultimate: mashed, it must not take a card
    // In focus the first card, else the way out.
    gs.app.ui.focusId = this.cards.length ? 'boon0' : 'boon_none';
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
    const said = g.takeCard(c);
    // A card that gives nothing now (Game.takeCard) says no and the screen stays; the Dark Bargain
    // says nothing of itself (its curse has its own banner: Game.cursedSkull).
    if (!said && c.kind !== 'curse') {
      sfx('deny');
      return null;
    }
    // A boon its own swell; the Dark Bargain a pick, for its curse rings out (Game.cursedSkull); the
    // altar's Whetstone, Overcharge or tithe its shrine.
    sfx(c.kind === 'boon' ? 'boon' : c.kind === 'curse' ? 'pick' : 'shrine');
    const i = this.cards.indexOf(c), ui = this.gs.app.ui;
    this.out = { i, t: this.t, said };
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
    drawRays(ctx, W / 2, mid, W, this.t, th.ray, 0.12);
    // The title pops in from half again its size and settles where it stands (the layout never moves).
    const ps = s * (this.t < 0.25 ? 1.6 - 0.6 * ease.outBack(this.t / 0.25) : 1);
    ctx.drawImage(L, Math.round(W / 2 - (L.width * ps) / 2), Math.round(mid - (L.height * ps) / 2), Math.round(L.width * ps), Math.round(L.height * ps));
    const top = 14 + L.height * s;
    const infos = this.cards.map((c) => g.cardInfo(c));
    // A trophy's names the boss it came from, in his colour, where the line fits.
    const fits = (str) => textWidth(str.replace(/[{}]/g, '')) <= W - 12;
    const named = this.title === 'TROPHY' && this.from ? `{${this.from}}'s trophy: one boon for the rest of the night, or none` : null;
    if (named && fits(named)) drawRich(ctx, named, W / 2, top, { align: 'center', color: '#c0cbdc', hi: this.color });
    else drawText(ctx, SUB[this.title] || '', W / 2, top, { align: 'center', color: '#c0cbdc' });
    ui.begin(dt);
    // Stacked where the cards side by side would be narrower than CARD_LEAST, as on a phone held
    // upright.
    const n = this.cards.length, side = Math.min(132, Math.floor((W - 20 - (n - 1) * 6) / n)), vertical = W < 300 || side < CARD_LEAST;
    const y0 = top + 14, foot = 24;
    const w = vertical ? W - 16 : side;
    // Side by side, the cards as tall as the longest text needs (from 60 px down, under the icon
    // and the name), no taller than the screen leaves; stacked (a phone held upright), as the
    // screen shares out, and of the text the lines that fit.
    const lines = infos.map(({ desc }) => wrapText(desc, vertical ? w - 56 : w - 12));
    const h = vertical ? Math.min(64, Math.floor((H - y0 - foot) / n) - VGAP) : Math.min(140, H - y0 - foot, 66 + Math.min(6, Math.max(...lines.map((l) => l.length))) * 9);
    const room = Math.max(0, vertical ? Math.min(3, Math.floor((h - 22) / 9)) : Math.min(6, Math.floor((h - 66) / 9)));
    // Every card is up by READY (this.gap), so nothing waits longer for the flips.
    const ready = this.t >= READY, touch = input.device === 'touch';
    // Each card's flip rings as it turns face up, a note up the screen's scale; a boon's with a glint.
    while (this.heard < n && this.t >= this.flipAt(this.heard) + FLIP.dur / 2) {
      const i = this.heard++;
      sfx('flip', { pitch: th.key * STEP[Math.min(STEP.length - 1, i)], size: this.cards[i].kind === 'boon' ? 2 : 1 });
    }
    let pick; // the card taken this frame; null: none
    for (let i = 0; i < n; i++) {
      const c = this.cards[i], info = infos[i], id = 'boon' + i;
      const x = vertical ? 8 : Math.round(W / 2 - (n * w + (n - 1) * 6) / 2) + i * (w + 6), y = vertical ? y0 + i * (h + VGAP) : y0;
      // Registered from the first frame, so the focus moves at once. Before READY a press only moves
      // the focus (ui.item held). Not while the card taken goes: no key, click or mouse moved over
      // another card moves the focus off it then.
      const hit = !out && ui.item(id, x, y, w, h, { held: !ready });
      const f = ui.focused(id);
      // Its number, as on a level-up: before READY it only moves the focus there (taking nothing, now
      // or later; on the card already in focus a low blip).
      if (!out && pick === undefined && i < KEYS.length && input.pressed(KEYS[i])) {
        if (ready) pick = c;
        else {
          sfx('ui', { pitch: ui.focusId !== id ? 1 : 0.7 });
          ui.focusId = id;
        }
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
      if (!flipCard(ctx, x, w, clamp((this.t - this.flipAt(i)) / FLIP.dur, 0, 1))) {
        drawBack(ctx, x, y, w, h, th.back);
        ctx.restore();
        continue;
      }
      // The one in focus once it can be taken: lifted (side by side; stacked, the gap is too narrow)
      // in a ring pulsing white and the screen's colour; the one taken stays so, in white.
      const lit = chosen || (f && ready && !out), cy = y + (lit && !vertical ? -2 : 0);
      if (lit) ring(ctx, x, cy, w, h, chosen || Math.sin(this.t * 6) > 0 ? '#ffffff' : th.ray);
      panel(ctx, x, cy, w, h, { fill: f ? '#2a1f2d' : '#15131f', trim: lit ? ['#ffffff', th.ray] : f ? [th.ray, '#733e39'] : ['#5d4a52', '#3e2731'], rivets: false });
      const icon = SPR[info.icon]?.frames[0].c;
      if (vertical) {
        // Twice its size where the card is tall enough for it, else at its own, centred in the card.
        if (icon && h >= 46) ctx.drawImage(icon, x + 8, cy + 8, icon.width * 2, icon.height * 2);
        else if (icon) ctx.drawImage(icon, x + 24 - (icon.width >> 1), cy + ((h - icon.height) >> 1));
        // The name on the card's middle where no line of the text fits under it.
        const ny = room > 0 ? 6 : Math.max(6, (h - 9) >> 1);
        drawText(ctx, info.name, x + 48, cy + ny, { color: f ? '#fee761' : info.color || RED });
        lines[i].slice(0, room).forEach((ln, j) => drawRich(ctx, ln, x + 48, cy + 18 + j * 9, { color: '#c0cbdc' }));
      } else {
        if (icon) ctx.drawImage(icon, Math.round(x + w / 2 - icon.width), cy + 8, icon.width * 2, icon.height * 2);
        drawText(ctx, info.name, x + w / 2, cy + 46, { align: 'center', color: f ? '#fee761' : info.color || RED });
        lines[i].slice(0, room).forEach((ln, j) => drawRich(ctx, ln, x + w / 2, cy + 60 + j * 9, { align: 'center', color: '#c0cbdc' }));
        // Its number in the corner, as a level-up card's (stacked, the icon is there; the keys work).
        if (!touch) drawText(ctx, String(i + 1), x + 7, cy + 6, { color: f ? '#8b9bb4' : '#5a6988', outline: null });
      }
      if (chosen) {
        // The card taken flashes white (FLASHES: SOFT holds it to FLASH_SOFT), fading as it goes.
        ctx.globalAlpha = (1 - k) * (g.settings.softFlash === true ? FLASH_SOFT : 0.7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, cy, w, h);
      } else if (!ready) {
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
    if (!out && button(ctx, ui, 'boon_none', Math.round(W / 2 - 45), Math.min(H - 18, by), 90, 14, 'TAKE NONE', { color: '#8b9bb4', held: !ready }) && ready && pick === undefined) pick = null;
    ui.end();
    if (pick !== undefined) return this.take(pick);
    return null;
  }
}
