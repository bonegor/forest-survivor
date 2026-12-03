// A new hero, land or trial opened by a run gets a card of its own on the results (CB-9 of the 22
// November 2026 review), after the gold lands and before the spoils: rays in its colour turning
// behind it, NEW RECRUIT / NEW LAND / NEW TRIAL stamped over it, the hero standing at his idle (or
// the land's or trial's own picture, as the trial screen paints it), his name in the logo's
// letters, his weapons and his perk; one press each. What else a run opens (a hero let into the
// Dungeon, the Quartermaster) keeps its line among the results' notes. Nothing here is saved.

import { input } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { SPR } from '../engine/sprites.js';
import { TAU } from '../engine/util.js';
import { HEROES, heroLook, startWeapons } from '../data/heroes.js';
import { WEAPONS } from '../data/weapons.js';
import { MAPS } from '../data/maps.js';
import { MODES } from '../data/difficulty.js';
import { heroCrop, trialScene, SCENE } from './scenes.js';
import { button, dim, drawText, wrapText, textWidth, textCanvas, logo } from './ui.js';

// The cards for a run's unlock keys (shared/profile.js openings), in their order: a hero, a map, the
// Dungeon or Ranked. Any other key (a hero let into the Dungeon, an achievement, an id unknown) has none.
export function unlockCards(keys) {
  if (!Array.isArray(keys)) return [];
  const out = [];
  for (const k of keys) {
    if (typeof k !== 'string') continue;
    const [kind, id] = k.split(':');
    if (kind === 'hero' && Object.hasOwn(HEROES, id)) out.push({ kind, id });
    else if (kind === 'map' && Object.hasOwn(MAPS, id)) out.push({ kind, id });
    else if (k === 'mode:dungeon' || k === 'mode:ranked') out.push({ kind: 'mode', id });
  }
  return out;
}

// lock: a press can't pass a card before this (a key mashed through the tally can't skip it unseen);
// stamp: when the kicker stamps in; rays: their strength; fps: the hero's idle.
export const RECRUIT = { lock: 0.75, stamp: 0.3, rays: 0.28, fps: 8 };
const KICKER = { hero: 'NEW RECRUIT', map: 'NEW LAND', mode: 'NEW TRIAL' };
const MODE_COLOR = { dungeon: '#be4a2f', ranked: '#e43b44' };
const NAME_INK = ['#ffffff', '#fee761', '#feae34', '#f77622', '#be4a2f'];

// A line cut to fit a width, with an ellipsis.
function fit(s, w) {
  if (textWidth(s) <= w) return s;
  while (s.length > 1 && textWidth(s + '…') > w) s = s.slice(0, -1);
  return s + '…';
}

export class UnlockReveal {
  constructor(app, cards) {
    this.app = app;
    this.cards = cards;
    this.done = false;
    this.open(0);
  }

  open(i) {
    this.i = i;
    this.t = 0;
    this.stamped = false;
    sfx('unlock');
    this.app.ui.focus('unlock_next');
    this.app.ui.lock(RECRUIT.lock);
  }

  // What the card shows: its colour, name, the lines under it (text, colour) and its figure.
  look(card, W) {
    const tw = W - 24;
    if (card.kind === 'hero') {
      const h = heroLook(card.id);
      const perk = wrapText(h.perk || '', tw).slice(0, 2);
      return { color: h.color, name: h.title.toUpperCase(), sub: h.name, weapons: startWeapons(h), lines: perk };
    }
    if (card.kind === 'map') {
      const m = MAPS[card.id];
      return { color: m.color, name: m.name.toUpperCase(), sub: null, weapons: [], lines: wrapText(m.desc, tw).slice(0, 2) };
    }
    const m = MODES[card.id];
    return { color: MODE_COLOR[card.id] || '#fee761', name: m.name.toUpperCase(), sub: m.sub, weapons: [], lines: wrapText(m.desc, tw).slice(0, 2) };
  }

  // The figure at a whole scale s: the hero's idle cycle in its union box (heroCrop, so nothing
  // jumps) or the land's or trial's scene.
  figure(card, s) {
    if (card.kind === 'hero') {
      const h = heroLook(card.id), spr = SPR[h.sprite], crop = heroCrop(spr), d = spr.hires || 1;
      return { hero: true, crop, w: (crop.w * s) / d, h: (crop.h * s) / d };
    }
    const c = card.kind === 'map' ? trialScene('s15', true, card.id) : trialScene(card.id, true);
    return { hero: false, c, w: SCENE.w * s, h: SCENE.h * s };
  }

  draw(ctx, W, H, dt) {
    const ui = this.app.ui, card = this.cards[this.i], cx = Math.round(W / 2);
    this.t += dt;
    dim(ctx, W, H, 0.85);
    const kicker = textCanvas(KICKER[card.kind], ['#ffffff', '#fee761', '#feae34'], '#181425');
    const lk = this.lk && this.lkI === this.i && this.lkW === W ? this.lk : (this.lk = this.look(card, W));
    this.lkI = this.i;
    this.lkW = W;
    const L = logo(lk.name, NAME_INK), ls = Math.min(1, (W - 20) / L.width), lh = Math.round(L.height * ls);
    // Laid out from the top, from what each part measures: the figure at the largest whole scale
    // that fits (three times on a tall screen, twice for a scene), the perk giving way first.
    let fig = null, lines = lk.lines;
    const heightOf = () => kicker.height * 2 + 4 + fig.h + 6 + lh + 2 + (lk.sub ? 11 : 0) + lk.weapons.length * 17 + lines.length * 9 + 8 + 15 + (this.cards.length > 1 ? 11 : 0);
    for (let s = card.kind === 'hero' && H >= 300 ? 3 : 2; s >= 1; s--) {
      fig = this.figure(card, s);
      lines = lk.lines;
      while (lines.length && heightOf() > H - 8) lines = lines.slice(0, -1);
      if (heightOf() <= H - 8) break;
    }
    let y = Math.max(4, Math.round((H - heightOf()) / 2));
    const ky = y;
    y += kicker.height * 2 + 4;
    const fy = y, fcy = Math.round(fy + fig.h / 2);
    // Rays in its colour behind the figure, turning (no white flash: FLASHES SOFT needs no branch).
    ctx.save();
    ctx.translate(cx, fcy);
    ctx.rotate(this.t * 0.6);
    ctx.globalAlpha = RECRUIT.rays * Math.min(1, this.t / 0.3);
    ctx.fillStyle = lk.color;
    for (let i = 0; i < 16; i++) {
      ctx.rotate(TAU / 16);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, -12);
      ctx.lineTo(W, 12);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    if (fig.hero) {
      const { crop } = fig, fr = crop.list[Math.floor(this.t * RECRUIT.fps) % crop.list.length];
      ctx.drawImage(fr.c, crop.x, crop.y, crop.w, crop.h, Math.round(cx - fig.w / 2), fy, fig.w, fig.h);
    } else {
      ctx.fillStyle = '#0d0b14';
      ctx.fillRect(Math.round(cx - fig.w / 2) - 1, fy - 1, fig.w + 2, fig.h + 2);
      ctx.drawImage(fig.c, Math.round(cx - fig.w / 2), fy, fig.w, fig.h);
    }
    y += fig.h + 6;
    // The kicker stamped over it: three times its size for a moment, then twice, with a stamp.
    if (this.t >= RECRUIT.stamp) {
      if (!this.stamped) {
        this.stamped = true;
        sfx('stamp');
      }
      const k = this.t - RECRUIT.stamp < 0.12 ? 3 : 2;
      ctx.drawImage(kicker, Math.round(cx - (kicker.width * k) / 2), Math.round(ky + kicker.height - (kicker.height * k) / 2), kicker.width * k, kicker.height * k);
    }
    ctx.drawImage(L, Math.round(cx - (L.width * ls) / 2), y, Math.round(L.width * ls), lh);
    y += lh + 2;
    if (lk.sub) {
      drawText(ctx, fit(lk.sub, W - 16), cx, y, { align: 'center', color: '#ead4aa' });
      y += 11;
    }
    // A hero's weapons, a row each: the icon, then the name.
    for (const id of lk.weapons) {
      const def = WEAPONS[id], icon = SPR[def?.icon]?.frames[0].c, name = fit(def?.name || id, W - 40);
      const rw = (icon ? 18 : 0) + textWidth(name), rx = Math.round(cx - rw / 2);
      if (icon) ctx.drawImage(icon, rx, y);
      drawText(ctx, name, rx + (icon ? 18 : 0), y + 4, { color: '#fee761' });
      y += 17;
    }
    lines.forEach((line, i) => drawText(ctx, line, cx, y + i * 9, { align: 'center', color: '#c0cbdc' }));
    y += lines.length * 9 + 8;
    if (this.cards.length > 1) {
      drawText(ctx, `${this.i + 1} / ${this.cards.length}`, cx, y, { align: 'center', color: '#8b9bb4' });
      y += 11;
    }
    ui.begin(dt);
    const next = button(ctx, ui, 'unlock_next', cx - 50, Math.min(H - 20, y), 100, 15, 'CONTINUE', { color: '#fee761' });
    if (next || (ui.lockT <= 0 && input.pressed('back'))) {
      if (this.i + 1 < this.cards.length) this.open(this.i + 1);
      else this.done = true;
    }
    ui.end();
  }
}
