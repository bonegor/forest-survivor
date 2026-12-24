// The level-up's screen (LevelUpOverlay): its cards come face down and flip up, and one is taken,
// banished or rerolled away; a chain of levels stays up from one level to the next. GameScreen opens
// it (ui/gamescreen.js).
import { input, padKey } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { SPR } from '../engine/sprites.js';
import { clamp, ease } from '../engine/util.js';
import { fitRich } from '../engine/font.js';
import { urgentPotion } from '../game/loot/potion-hud.js';
import { MILESTONES } from '../game/tuning.js';
import { isFiller } from '../game/deck.js';
import { WEAPONS } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { PROGRESS } from '../shared/profile.js';
import { panel, button, dim, drawText, drawRich, wrapText, textWidth, fitText, textCanvas, logo } from './ui.js';
import { buttonFace } from './skin.js';
import { takenFlyer } from './taken.js';
import { FLIP, drawCardBack, drawRays, flipCard, stepPitch } from './card-fx.js';
import { itemMount } from './item-mount.js';
import { toldCompletes, completesLine, choiceInfo } from './card-info.js';
import { cardDescription, cardPreview } from './card-preview.js';
import { DIM_IN, tiltedStamp } from './overlay-fx.js';

// A card's levels as pips under its tag: those it has in gold, the one it brings blinking, those
// still to come dark. Nothing for a filler or a relic of one rank.
function drawPips(ctx, cx, y, level, max, t) {
  if (max <= 1) return;
  const pw = max > 5 ? 3 : 4, total = max * pw + (max - 1);
  const x0 = Math.round(cx - total / 2);
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x0 - 1, y - 1, total + 2, 5);
  for (let k = 0; k < max; k++) {
    ctx.fillStyle = k < level - 1 ? '#feae34' : k === level - 1 ? (Math.floor(t * 4) % 2 ? '#ffffff' : '#fee761') : '#3a4466';
    ctx.fillRect(x0 + k * (pw + 1), y, pw, 3);
  }
}

// Show the slots a pick can actually fill. Gear and temporary powers take no
// space. Keep the centre line clear of both the chain and the LUCKY stamps.
function drawSlots(ctx, W, y, g, level, color, forRun) {
  const weapons = g.player.weapons.length, relics = g.player.passives.size;
  const left = `WEAPONS ${weapons}/${g.maxWeapons}`, right = `RELICS ${relics}/${g.maxRelics}`;
  const side = Math.max(textWidth(left), textWidth(right));
  const prompt = level + (forRun ? ' · THIS RUN' : ' · CHOOSE ONE');
  const caption = W >= 2 * (side + 9) + textWidth(prompt) ? prompt : level;
  const counts = W >= 2 * (side + 9) + textWidth(caption);
  const pips = W >= 2 * (side + 20 + 6 * Math.max(g.maxWeapons, g.maxRelics)) + textWidth(caption);
  const gap = Math.ceil(textWidth(caption) / 2) + (pips ? 15 : 6);
  const cx = Math.round(W / 2);
  drawText(ctx, caption, cx, y, { align: 'center', color });
  if (!counts) return;
  const row = (label, x, dir, used, max, tint) => {
    drawText(ctx, label, x, y, { align: dir < 0 ? 'right' : 'left', color: tint });
    if (!pips) return;
    const start = dir < 0 ? x - textWidth(label) - 5 - 6 * max : x + textWidth(label) + 6;
    for (let i = 0; i < max; i++) {
      ctx.fillStyle = '#0d0b14';
      ctx.fillRect(start + i * 6, y + 1, 6, 6);
      ctx.fillStyle = i < used ? tint : '#3a4466';
      ctx.fillRect(start + i * 6 + 1, y + 2, 4, 4);
    }
  };
  row(left, cx - gap, -1, weapons, g.maxWeapons, '#8fb8ff');
  row(right, cx + gap, 1, relics, g.maxRelics, '#9ee562');
}

// The cards dim the flask and its low-health prompt. Tell the player
// *before* they pick so they can be ready when the action starts again.
function healReminder(ctx, g, W, titleY) {
  if (g.levelComplete || !urgentPotion(g)) return;
  const key = input.device === 'touch' ? 'Tap flask' : input.device === 'pad' ? padKey('RS') : 'C';
  const hp = Math.ceil(g.player.hp), room = W - 132; // clear of a chain and LUCKY
  const label = [`${hp} HP · ${key} to heal after picking`, `${hp} HP · ${key} after pick`, `${key} after pick`]
    .find(text => textWidth(text) <= room);
  if (!label) return;
  const cx = Math.round(W / 2), y = titleY - 13, w = textWidth(label) + 10;
  ctx.fillStyle = '#181425';
  ctx.fillRect(Math.floor(cx - w / 2), y - 2, w, 11);
  drawText(ctx, label, cx, y, { align: 'center', color: '#9ee562' });
}

// The key that does what a button of the level-up's foot does, on a small cap at its left.
function keycap(ctx, x, y, k, off) {
  const w = textWidth(k) + 4;
  ctx.fillStyle = off ? '#3a4466' : '#8b9bb4';
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = '#181425';
  ctx.fillRect(x + 1, y + 1, w - 2, 7);
  drawText(ctx, k, x + 2, y + 1, { color: off ? '#5a6988' : '#c0cbdc', outline: null });
}

// A button of the level-up's foot (BANISH, REROLL). Held (the screen's first moments, or cards
// flipping) it is only drawn, greyed: the focus can't land on it and nothing presses it.
function footButton(ctx, ui, id, x, y, w, label, o) {
  let hit = false;
  if (o.held) {
    buttonFace(ctx, x, y, w, 13, 'off');
    drawText(ctx, label, x + w / 2, y + 2, { align: 'center', color: '#5a6988' });
  } else hit = button(ctx, ui, id, x, y, w, 13, label, { color: o.color, disabled: o.disabled });
  // Past the button's pointed end.
  if (o.key) keycap(ctx, x + 9, y + 1, o.key, o.held || o.disabled);
  return hit;
}

// The cards come face down and flip up FLIP.gap apart, each in FLIP.dur (ui/card-fx.js, shared with a
// trophy's); they can be taken once the last is up. A press before that is dropped, not kept.
export { FLIP };
const flipAt = (i) => FLIP.first + i * FLIP.gap;
export const cardsReadyAt = (n) => flipAt(n - 1) + FLIP.dur;
// The screen pops up mid-fight, where Space, E or Q is the ultimate and a number key may be under a
// finger, so for its first LEVELUP_DELAY no card can be taken, and it shows: the focus moves from
// the first frame (the arrows, a pad, the mouse, a click or tap, a card's number), but a press that
// would take a card, reroll or banish is dropped, never kept for later; the cards stand greyed, the
// focused one framed in grey over a bar that fills to the moment, and then the ready highlight
// snaps in.
export const LEVELUP_DELAY = 0.75;
// A banished card takes BANISH_GO s to go before its place flips up anew; on touch a finger held
// BANISH_HOLD s on a card banishes it.
export const BANISH_GO = 0.3;
export const BANISH_HOLD = 0.5;
// A card's back tells its kind: an upgrade's plain, a NEW weapon's blue, a NEW relic's green, and
// gold for one that completes an evolution (Game.completesEvolution). [fill, trim, pattern]
const BACKS = {
  plain: ['#262b44', '#5a6988', '#3a4466'],
  weapon: ['#124e89', '#0099db', '#2ce8f5'],
  relic: ['#265c42', '#63c74d', '#9ee562'],
  gold: ['#be4a2f', '#fee761', '#feae34'],
};
const backOf = (c, completes) => (completes ? 'gold' : c.isNew ? (c.type === 'weapon' ? 'weapon' : 'relic') : 'plain');
// How big a card sounds as it flips up and as it is taken (audio.js flip, pick): 1 an upgrade, 2
// NEW, 3 gold. By its back, so the ear is told no more than the eye (an untold pairing stays untold).
const backSize = (b) => (b === 'gold' ? 3 : b === 'plain' ? 1 : 2);
// A chain of levels gained at once: its first screen stamped "×3" beside the title, the next "2 of
// 3", as a batch of swarms says which it is ("N of M", Game.eventWarning). Nothing for a level
// alone. ({ at, of }: LevelUpOverlay.chain.)
export const chainStamp = ({ at, of }) => (of <= 1 ? '' : at === 1 ? `×${of}` : `${at} of ${of}`);
// FIRST FIND: a level-up card's tag the first time this browser is offered a weapon or relic a
// milestone opened (shared/progress.js locks), in place of NEW WEAPON or NEW RELIC. offerKey: its
// key in the seen list (engine/storage.js seenBox; ui/ladder.js seenKey's letters). Never without a
// seen list.
export const offerKey = (c) => `${c.type === 'weapon' ? 'w' : 'r'}:${c.id}`;
export function firstFind(c, seen) {
  if (!seen || !c.isNew || (c.type !== 'weapon' && c.type !== 'passive')) return false;
  const type = c.type === 'weapon' ? 'weapon' : 'relic';
  return PROGRESS.locks.some((l) => !l.retired && l.type === type && l.id === c.id) && !seen.offered.has(offerKey(c));
}

export class LevelUpOverlay {
  constructor(gs) {
    this.gs = gs;
    this.g = gs.game;
    this.t = 0;
    this.age = 0; // seconds up; roll() zeroes t on a reroll and the next level, this never: the dim's ramp
    this.roll();
    // The second screen of a chain (more levels waiting) or a reroll comes when the player is already
    // choosing, so only the flips hold it; the first waits the full LEVELUP_DELAY.
    this.readyAt = Math.max(this.readyAt, LEVELUP_DELAY);
    // No lock on the keys: the focus moves from the first frame, and the cards hold themselves
    // (heldCard) until they can be taken.
    this.lockTime = 0;
    this.noSpace = true; // it pops up mid-fight: Space mashed for the ultimate mustn't pick a card
    // Shift is the crypts' strike too: held as the screen opens, it isn't ALWAYS until it has been
    // let go and pressed again.
    this.heldAlways = input.down('always');
    // The first level-up screen's footer tells what a card is (hints.js 'levelup'), until a card is
    // taken from it.
    this.teach = !!this.g.hints && !this.g.hints.said('levelup');
    // The screens of its chain already taken (chain): it stays up from one level to the next.
    this.taken = 0;
  }

  roll(previous = []) {
    this.choices = this.g.levelChoices(this.g.choiceCount(), previous);
    this.rerollable = this.g.hasRerollAlternative(this.choices);
    // What each card completes (an evolution, or UNTOLD while unknown), its back, and when it flips up.
    this.completes = this.choices.map((c) => toldCompletes(this.g, c));
    this.backs = this.choices.map((c, i) => backOf(c, this.completes[i]));
    this.first = this.choices.map((c) => this.markFirst(c)); // FIRST FIND, in place of NEW
    this.flips = this.choices.map((c, i) => flipAt(i));
    this.heard = this.choices.map(() => false); // each card's note, played as it turns face up (draw)
    this.luckyHeard = false; // the lucky fourth card's run of notes, once a deal
    this.readyAt = cardsReadyAt(this.choices.length);
    // Nothing but the fillers (the whole build maxed, which lasts unless a Phoenix Heart is
    // spent): each card offers ALWAYS, and no reroll or banish is spent on them.
    this.fillersOnly = this.g.fillersOnly();
    this.always = -1; // the card whose ALWAYS is ticked
    this.banishing = false; // BANISH pressed: the next card clicked, tapped or confirmed is banished
    this.gone = null; // a banished card on its way out: { info, rect, t }
    this.press = null; // a finger on a card (touch): { i, t, done }; held BANISH_HOLD s, it banishes
    this.t = 0;
    this.gs.app.ui.focusId = 'c0';
    this.lastCard = 'c0';
  }

  // Whether a card is this browser's first offer of a milestone's weapon or relic (firstFind): then
  // it is offered, kept in the run's seen list and among the marks written as the run ends.
  markFirst(c) {
    const seen = this.gs.seen, first = firstFind(c, seen);
    if (first) {
      seen.offered.add(offerKey(c));
      (this.gs.offeredNew ??= []).push(offerKey(c));
    }
    return first;
  }

  // Whether card i can't be taken yet: the screen's first moments (LEVELUP_DELAY, or a chain's or
  // a reroll's flips), or the card itself still flipping up (one drawn in place of one banished).
  heldCard(i) {
    return this.t < this.readyAt || this.t < this.flips[i] + FLIP.dur;
  }

  // Whether BANISH and REROLL wait: the screen's first moments, or a card still flipping.
  busy() {
    return this.t < this.readyAt || this.flips.some((f) => this.t < f + FLIP.dur);
  }

  // Where this screen stands in its chain: { at, of }, `of` the screens taken and the levels still
  // waiting, this one among them (Game.pendingLevels). A level the run's ALWAYS takes unseen never
  // comes to a screen (Game.resolveAutoLevels, before it opens and after each card), so it is not
  // counted; a chain ALWAYS cuts short simply closes.
  chain() {
    return { at: this.taken + 1, of: this.taken + Math.max(1, this.g.pendingLevels) };
  }

  // Whether a card can be banished: one left this run, a weapon or relic (no filler), and not on
  // a maxed build's screen of fillers (it has ALWAYS).
  canBanish(c) {
    return this.g.player.banishes > 0 && !this.fillersOnly && !!c && !isFiller(c);
  }

  // Takes card i; with its ALWAYS ticked (or Shift held), every level-up from now on takes it
  // unseen, and so do any levels still waiting.
  choose(i, always = this.always === i) {
    const g = this.g, c = this.choices[i];
    // The card as drawn (none: taken with no frame drawn, as the tests do), read before it is given
    // (an Overcharge's icon is its weapon's) and before roll() deals the next.
    const rect = this.rects?.[i], info = rect ? choiceInfo(g, c) : null, gold = this.backs[i] === 'gold';
    if (always && this.fillersOnly) g.autoPick = c.type;
    const reward = g.applyChoice(c);
    const shown = info && reward.type !== c.type ? choiceInfo(g, reward) : info;
    this.gs.took = shown ? takenFlyer(g, reward, rect, shown, gold) : null; // it flies to its cell (ui/taken.js)
    if (this.teach) {
      const def = c.type === 'weapon' ? WEAPONS[c.id] : c.type === 'passive' ? PASSIVES[c.id] : null;
      if (def) g.hints.firstChoice = c.isNew ? `${def.name} learned` : `${def.name} reached rank ${c.level}`;
      g.hints.mark('levelup');
      this.teach = false;
    }
    g.pendingLevels = Math.max(0, g.pendingLevels - 1); // never below none (draw: levels taken elsewhere)
    this.taken++;
    sfx('pick', { size: backSize(this.backs[i]) });
    g.state = g.playState;
    if (g.hints) g.hints.levelClosed = true; // the first-run hint on weapons and gems comes next
    if (g.resolveAutoLevels()) {
      if (info) g.cardTaken(gold ? '#fee761' : info.color); // a beam and a ring on the hero as play resumes
      return 'close';
    }
    g.state = 'levelup';
    this.roll(); // the next level's cards, held until they are up (no lock on the keys: browsing goes on)
    return null;
  }

  // BANISH card i: out of the run for good (Game.banish), and its place drawn anew (Game.redrawCard),
  // flipping up once the old one has gone; with nothing left to draw, its place closes.
  banishCard(i) {
    const g = this.g, c = this.choices[i];
    if (this.busy() || !this.canBanish(c) || !g.banish(c)) {
      sfx('deny');
      return false;
    }
    g.player.banishes--;
    this.banishing = false;
    sfx('banish');
    this.gone = { info: choiceInfo(g, c), rect: this.rects?.[i], t: this.t };
    const next = g.redrawCard(this.choices.filter((x, j) => j !== i));
    if (next) {
      this.choices[i] = next;
      this.completes[i] = toldCompletes(g, next);
      this.backs[i] = backOf(next, this.completes[i]);
      this.first[i] = this.markFirst(next);
      this.flips[i] = this.t + BANISH_GO;
      this.heard[i] = false; // its note as it flips up in place
    } else {
      for (const a of [this.choices, this.completes, this.backs, this.flips, this.first, this.heard]) a.splice(i, 1);
      this.fillersOnly = g.fillersOnly();
    }
    this.rerollable = g.hasRerollAlternative(this.choices);
    return true;
  }

  // The BANISH button: arms the screen (the next card taken is banished instead), or disarms it.
  toggleBanishing() {
    if (this.banishing) {
      this.banishing = false;
      sfx('back');
    } else if (this.choices.some((c) => this.canBanish(c))) {
      this.banishing = true;
      sfx('ui');
      this.gs.app.ui.focus(this.lastCard); // back on the cards, to choose one
    } else sfx('deny');
  }

  draw(ctx, W, H, dt) {
    const ui = this.gs.app.ui, g = this.g;
    // Its levels were taken while it was up (a bot's __fs.sim settles the cards itself), or the run
    // ended: nothing is left to choose, and the game screen goes on from there.
    if (g.state !== 'levelup' || g.pendingLevels <= 0) {
      if (g.state === 'levelup') g.state = g.playState;
      return 'close';
    }
    this.t += dt;
    this.age += dt || 0;
    // The level this screen is for; a milestone (10, 25, 50, 100) is told in gold, its stinger once.
    const lvl = g.player.level - g.pendingLevels + 1, mile = MILESTONES.includes(lvl);
    if (mile) g.milestoneDue(lvl);
    dim(ctx, W, H, 0.6 * Math.min(1, this.age / DIM_IN));
    const L = mile ? logo(`LEVEL ${lvl}!`) : logo('LEVEL UP!', ['#ffffff', '#c0f8ff', '#2ce8f5', '#0099db', '#124e89']);
    const n = this.choices.length;
    // Keep the entire choice group together and within thumb reach on a tall
    // phone. Use real coordinates for buttons, long presses and hit testing.
    const vertical = W < 300 || (n > 4 && W < 420) || (W < 420 && H >= 420);
    const group = vertical ? n * (n === 4 ? 72 : 76) + 118 : 286;
    const inset = Math.max(0, Math.floor((H - group) / 2));
    const titleY = 18 + inset;
    // A shade behind the title, so the HUD's clock under it doesn't show through its letters.
    ctx.save();
    ctx.translate(W / 2, titleY + L.height / 2);
    ctx.scale(1, 0.32);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, L.width * 0.62);
    shade.addColorStop(0, 'rgba(8,6,16,0.85)');
    shade.addColorStop(0.65, 'rgba(8,6,16,0.75)');
    shade.addColorStop(1, 'rgba(8,6,16,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(-L.width, -L.width, L.width * 2, L.width * 2);
    ctx.restore();
    // Rotating light rays behind the title.
    drawRays(ctx, W / 2, titleY + 10, W, this.t, mile ? '#feae34' : '#2ce8f5', mile ? 0.18 : 0.12);
    const pop = this.t < 0.25 ? 1.6 - 0.6 * ease.outBack(this.t / 0.25) : 1;
    const s = Math.min(1, (W - 40) / L.width) * pop;
    ctx.drawImage(L, Math.round(W / 2 - (L.width * s) / 2), Math.round(titleY - (L.height * (s - 1)) / 2), Math.round(L.width * s), Math.round(L.height * s));
    const healed = g.world.seals?.heals.get(lvl);
    const level = mile ? 'MILESTONE' : `LEVEL ${lvl}`;
    drawSlots(ctx, W, titleY + L.height + 2, g, healed ? `LV ${lvl} · +${healed} HP` : level,
      healed ? '#9ee562' : mile ? '#feae34' : '#c0cbdc', !this.fillersOnly);
    // Four cards: LUCKY!, stamped beside the title (where the screen is narrow, over its right end,
    // clear of the line under it).
    if (this.choices.length === 4 && !this.fillersOnly) {
      const c = tiltedStamp('LUCKY!', ['#ffffff', '#9ee562', '#63c74d'], true);
      const k = this.t < 0.25 ? 2.2 - 1.2 * ease.outBack(this.t / 0.25) : 1, cw = c.width * 2 * k, ch = c.height * 2 * k;
      const right = W / 2 + (L.width * s) / 2 + 6, fits = right + c.width * 2 <= W - 2;
      const cx = fits ? right + cw / 2 : W - 4 - cw / 2, cy = fits ? titleY + L.height / 2 : inset + Math.max(14, c.height + 1);
      ctx.drawImage(c, Math.round(cx - cw / 2), Math.round(cy - ch / 2), Math.round(cw), Math.round(ch));
    }
    // A chain of levels (chainStamp): "×3", then "2 of 3", stamped left of the title as LUCKY! is
    // right of it (where the screen is narrow, over its left end).
    const stamp = chainStamp(this.chain());
    if (stamp) {
      const c = tiltedStamp(stamp, mile ? ['#ffffff', '#fee761', '#feae34'] : ['#ffffff', '#c0f8ff', '#2ce8f5'], false);
      const k = this.t < 0.25 ? 2.2 - 1.2 * ease.outBack(this.t / 0.25) : 1, cw = c.width * 2 * k, ch = c.height * 2 * k;
      const left = W / 2 - (L.width * s) / 2 - 6, fits = left - c.width * 2 >= 2;
      const cx = fits ? left - cw / 2 : 4 + cw / 2, cy = fits ? titleY + L.height / 2 : inset + Math.max(14, c.height + 1);
      ctx.drawImage(c, Math.round(cx - cw / 2), Math.round(cy - ch / 2), Math.round(cw), Math.round(ch));
    }

    if (this.t >= .25) healReminder(ctx, g, W, titleY);

    ui.begin(dt);
    const always = this.fillersOnly; // each card has its ALWAYS toggle: under it, or beside it when stacked
    const touch = input.device === 'touch';
    let result = null, act = null; // act: a card to banish, once all are drawn
    const top = titleY + L.height + 16; // clear of the line above, the focus ring and all
    // Under the cards their foot: a line of help, and the row of BANISH and REROLL (a maxed
    // build's screen: the line on ALWAYS alone).
    const foot = always ? 14 : 36;
    const toggleGap = always && !vertical ? (touch && H >= 300 ? 28 : 15) : 0;
    let w, h;
    if (vertical) {
      w = W - 16 - (always ? 56 : 0);
      // On a four-card phone deal leave the footer clear of the HUD plates.
      h = Math.min(n === 4 ? 68 : 72, Math.floor((H - top - foot) / n) - 4);
    } else {
      w = Math.min(118, Math.floor((W - 20 - (n - 1) * 6) / n));
      h = Math.min(156, H - top - foot - toggleGap);
    }
    const compact = !always && (h < 150 || w < 90);
    const at = (i) => (vertical ? [8, top + i * (h + 4)] : [Math.round(W / 2 - (n * w + (n - 1) * 6) / 2) + i * (w + 6), top]);
    // The foot stands right under the cards (a tall phone's), else at the bottom of the screen.
    const bottom = vertical ? top + n * (h + 4) - 4 : top + h + toggleGap;
    const p = g.player;
    const hasB = p.banishes > 0 || this.banishing || (p.meta?.banish || 0) > 0, hasR = p.rerolls > 0 || (p.meta?.reroll || 0) > 0;
    // Keep the buttons still as focus changes. Reserve a second line over them
    // for the selected card's payoff only when the screen can fit both.
    const separateTip = !always && (hasB || hasR) && H - bottom >= 47;
    const rowY = Math.min(H - 18, bottom + (separateTip ? 29 : 18)), tipY = always ? Math.min(H - 12, bottom + 6) : rowY - 11;
    // A finger lifted after a long press (it banished a card) takes nothing.
    if (this.press && !input.mouse.down) {
      if (this.press.done) input.mouse.clicked = false;
      this.press = null;
    }
    this.rects = [];
    const shown = this.choices;
    let firstOutcome, preview;
    for (let i = 0; i < n; i++) {
      if (result || this.choices !== shown) break; // a card was taken: the next level's cards come next frame
      const c = this.choices[i], info = choiceInfo(g, c);
      const desc = cardDescription(g, c, info);
      const [x, y] = at(i);
      this.rects[i] = { x, y, w, h, ix: vertical ? x + 22 : Math.round(x + w / 2), iy: y + (vertical ? Math.min(21, h >> 1) : compact ? 16 : 24) }; // ix, iy: its icon's middle (ui/taken.js)
      const id = 'c' + i, held = this.heldCard(i);
      // Touch: a finger held on a card banishes it (BANISH_HOLD), its fill told on the card.
      const m = input.mouse, under = m.x >= x && m.x < x + w && m.y >= y && m.y < y + h;
      if (touch && m.down && under && !held && this.canBanish(c)) {
        // One banish a touch: a finger that has banished, slid onto another card, neither banishes
        // it nor takes it as it lifts.
        if (!this.press || (this.press.i !== i && !this.press.done)) this.press = { i, t: 0, done: false };
        if (this.press.i === i && !this.press.done && (this.press.t += dt) >= BANISH_HOLD) {
          this.press.done = true;
          act = i;
        }
      } else if (this.press && this.press.i === i && !this.press.done) this.press = null; // slid off, or not yet
      if (ui.item(id, x, y, w, h, { held }) && !result && act === null) {
        if (this.banishing) act = i;
        else result = this.choose(i);
      }
      if (result) break;
      if (always) {
        const on = this.always === i;
        const th = vertical ? (touch ? Math.min(h, 30) : 12) : toggleGap - 3;
        const tx = vertical ? x + w + 6 : x + 5, ty = vertical ? y + Math.floor((h - th) / 2) : y + h + 3;
        const tw = vertical ? 48 : w - 10;
        if (button(ctx, ui, 'a' + i, tx, ty, tw, th, '  ALWAYS', { color: on ? '#fee761' : '#8b9bb4', pointer: false, held })) {
          this.always = on ? -1 : i;
          sfx(on ? 'back' : 'pick');
        }
        // The tick box, left of the word.
        const bx = Math.round(tx + tw / 2 - textWidth('  ALWAYS') / 2), by = ty + Math.floor((th - 6) / 2);
        ctx.fillStyle = on ? '#fee761' : '#5a6988';
        ctx.fillRect(bx, by, 6, 6);
        ctx.fillStyle = on ? '#feae34' : '#181425';
        ctx.fillRect(bx + 1, by + 1, 4, 4);
        if (on) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bx + 2, by + 2, 2, 2);
        }
      }
      const f = ui.focused(id);
      if (f) {
        this.lastCard = id;
        preview = held || always ? null : cardPreview(g, c, info, this.completes[i]);
      }
      if (f && this.teach && !held) {
        if (c.type === 'weapon' && c.isNew) firstOutcome = `Add ${info.name} to your attacks`;
        else if (c.type === 'passive' && c.isNew) firstOutcome = `Gain ${info.name} for this run`;
        else if (c.type === 'weapon' || c.type === 'passive') firstOutcome = `Raise ${info.name} to rank ${c.level}`;
      }
      // The ready highlight: lifted, framed white in its colour, pulsing, a ring round it; armed
      // to banish, the ring and frame are red (a filler, which can't be, keeps its own).
      const lit = f && !held, red = lit && this.banishing && this.canBanish(c);
      const lift = lit ? -2 : 0;
      // A banished card's place stays empty while it goes.
      if (this.gone && this.t < this.flips[i]) continue;
      // Face down, then flipping up (half its width gone, back to the front).
      const fk = clamp((this.t - this.flips[i]) / FLIP.dur, 0, 1), face = fk >= 0.5;
      // Its note as it turns face up, a step up the run a card (stepPitch), as big as its back
      // (backSize: NEW rings, gold chimes); the lucky fourth card dealt a run of notes over it. A
      // maxed build's fillers turn in silence: the same choices every level.
      if (face && this.heard && !this.heard[i]) {
        this.heard[i] = true;
        if (!this.fillersOnly) {
          sfx('flip', { pitch: stepPitch(i), size: backSize(this.backs[i]) });
          if (i === 3 && n === 4 && !this.luckyHeard) {
            this.luckyHeard = true;
            sfx('lucky');
          }
        }
      }
      ctx.save();
      if (!flipCard(ctx, x, w, fk)) {
        this.drawBack(ctx, x, y, w, h, this.backs[i]);
        ctx.restore();
        continue;
      }
      const gold = this.backs[i] === 'gold';
      if (gold && !held) {
        // A card that completes an evolution glows gold round its edge.
        ctx.globalAlpha = 0.45 + 0.3 * Math.sin(this.t * 6);
        ctx.fillStyle = '#feae34';
        ctx.fillRect(x - 3, y + lift - 3, w + 6, h + 6);
        ctx.globalAlpha = 1;
      }
      if (lit) {
        // Just past the hold the ring flashes white, then pulses in the card's colour.
        const snap = this.g.settings.softFlash !== true && this.t - Math.max(this.readyAt, this.flips[i] + FLIP.dur) < 0.12;
        ctx.fillStyle = red ? '#e43b44' : snap ? '#ffffff' : gold ? '#fee761' : info.color;
        ctx.fillRect(x - 3, y + lift - 3, w + 6, 2);
        ctx.fillRect(x - 3, y + lift + h + 1, w + 6, 2);
        ctx.fillRect(x - 3, y + lift - 1, 2, h + 2);
        ctx.fillRect(x + w + 1, y + lift - 1, 2, h + 2);
      }
      const trim = red ? ['#ffffff', '#e43b44']
        : held ? (f ? ['#c0cbdc', '#5a6988'] : [info.color, '#262b44'])
        : gold ? (lit ? ['#ffffff', '#fee761'] : ['#fee761', '#feae34'])
        : lit ? ['#ffffff', info.color] : [info.color, '#262b44'];
      panel(ctx, x, y + lift, w, h, { trim, rivets: lit || gold, fill: red ? '#2a1420' : gold ? '#2e2218' : undefined });
      if (lit) {
        ctx.globalAlpha = 0.12 + 0.06 * Math.sin(this.t * 6);
        ctx.fillStyle = red ? '#e43b44' : info.color;
        ctx.fillRect(x + 3, y + lift + 3, w - 6, h - 6);
        ctx.globalAlpha = 1;
      }
      const icon = SPR[info.icon].frames[0];
      const blink = this.g.settings.softFlash !== true && Math.floor(this.t * 4) % 2;
      const accent = gold ? '#fee761' : info.color;
      const nameColor = info.color === '#0099db' ? '#62d8ff' : info.color === '#63c74d' ? '#9ee562' : info.color;
      // FIRST FIND in green over NEW's gold (firstFind); its short form where the card is narrow. Its
      // white blink holds steady green with FLASHES: SOFT. A card that takes the last free slot says
      // so in orange in NEW's place (lastSlot), its short form LAST SLOT; a FIRST FIND keeps its own
      // word.
      const first = this.first?.[i], full = first ? 'FIRST FIND' : info.tag, short = first ? 'FIRST!' : info.short || (info.isNew ? 'NEW!' : info.tag);
      const tagColor = first ? (blink && this.g.settings.softFlash !== true ? '#ffffff' : '#9ee562') : info.last ? (blink ? '#f77622' : '#feae34') : info.isNew ? (blink ? '#fee761' : '#feae34') : '#8b9bb4';
      if (vertical) {
        // The icon at the left over its pips; name and tag on top, the text under them. A short
        // card (a low screen's) has the icon at its own size, centred with its pips in the card,
        // as twice it and the pips under it reach 46 px down, past a frame that short.
        const tall = h >= 50, ic = icon.c, iw = tall ? ic.width * 2 : ic.width, ih = tall ? ic.height * 2 : ic.height;
        const iy = tall ? 5 : Math.max(3, (h - ih - (info.max > 1 ? 5 : 0)) >> 1);
        if (tall) itemMount(ctx, x + 22, y + lift + 21, 17, 38, accent);
        ctx.drawImage(ic, x + 22 - (iw >> 1), y + lift + iy, iw, ih);
        drawPips(ctx, x + 22, y + lift + (tall ? 41 : iy + ih + 2), c.level, info.max, this.t);
        const tag = textWidth(info.name) + textWidth(full) + 58 <= w ? full : short;
        // A six-card hand can be only one line tall on a small landscape
        // display. Show the benefit there even when no body text fits.
        const title = h < 31 && info.brief ? info.brief : info.name;
        drawText(ctx, fitText(title, w - 56 - (tag ? textWidth(tag) : 0)), x + 44, y + lift + 6, { color: nameColor });
        if (tag) drawText(ctx, tag, x + w - 6, y + lift + 6, { align: 'right', color: tagColor });
        // The lines that fit over the frame's foot, or over the gold line or the evolution's at it.
        const low = gold ? 33 : info.hint && h >= 64 ? 35 : 22;
        const lines = wrapText(desc, w - 52), room = Math.max(0, Math.floor((h - low) / 9));
        // Its change in numbers (cardChange), in green, on the lines the text leaves free.
        const change = info.change ? wrapText(info.change, w - 52) : [];
        const told = lines.slice(0, room), more = change.length <= room - told.length ? change : [];
        if (room && lines.length > room) told[room - 1] = fitRich(told[room - 1] + '…', w - 52);
        told.forEach((ln, j) => drawRich(ctx, ln, x + 44, y + lift + 17 + j * 9, { color: '#c0cbdc' }));
        more.forEach((ln, j) => drawRich(ctx, ln, x + 44, y + lift + 17 + (told.length + j) * 9, { color: '#9ee562' }));
        // Its synergy with the hero's perk (cardSynergy), in his colour, on a line still free.
        if (info.synergy && told.length + more.length < room) drawText(ctx, fitText(info.synergy.text, w - 52), x + 44, y + lift + 17 + (told.length + more.length) * 9, { color: info.synergy.color });
        if (gold) drawText(ctx, completesLine(this.completes[i]), x + w - 6, y + lift + h - 14, { align: 'right', color: blink ? '#fee761' : '#feae34' });
        else if (info.hint && h >= 64) {
          // Known relics get an icon. Unseen recipes teach the general rule.
          const eh = info.hint, hx = x + w - 6 - (eh.icon ? 16 : 0), hy = y + lift + h - 20;
          const word = eh.short && textWidth(`${eh.name} · ${eh.word}`) > w - 50 ? 'locked' : eh.word;
          const note = eh.warning ? `${eh.line1} ${eh.name}` : eh.unknown ? eh.name : `${eh.name} · ${word}`;
          drawText(ctx, fitText(note, w - 50), hx - 3, hy + 4, { align: 'right', color: eh.color });
          if (eh.icon) ctx.drawImage(SPR[eh.icon].frames[0].c, hx, hy);
        }
      } else {
        // Use the native icon on short cards so the text still fits above
        // the evolution. Otherwise each pixel is a block of four.
        const ic = icon.c, scale = compact ? 1 : 2;
        itemMount(ctx, x + w / 2, y + lift + (compact ? 16 : 24), compact ? 10 : 18, w - 16, accent);
        ctx.drawImage(ic, Math.round(x + (w - ic.width * scale) / 2), y + lift + 8, ic.width * scale, ic.height * scale);
        let ty = y + lift + (compact ? 27 : 44);
        for (const ln of wrapText(info.name, w - 10)) {
          drawText(ctx, ln, x + w / 2, ty, { align: 'center', color: nameColor });
          ty += 9;
        }
        if (full) {
          const tag = textWidth(full) <= w - 8 ? full : short;
          drawText(ctx, tag, x + w / 2, ty + 1, { align: 'center', color: tagColor });
          ty += 11;
        }
        if (info.max > 1) {
          drawPips(ctx, x + w / 2, ty + 1, c.level, info.max, this.t);
          ty += 6;
        }
        ty += 3;
        const low = (gold || info.hint) && h > 120 ? 28 : 6;
        const lines = wrapText(desc, w - 12), room = Math.floor((y + lift + h - low - ty) / 9);
        for (let j = 0; j < lines.length && j < room; j++) {
          const cut = j + 1 === room && lines.length > room;
          drawRich(ctx, fitRich(lines[j] + (cut ? '…' : ''), w - 12), x + w / 2, ty, { align: 'center', color: '#c0cbdc' });
          ty += 9;
        }
        // Its change in numbers (cardChange), in green, clear of the evolution's lines at the foot.
        const change = info.change ? wrapText(info.change, w - 12) : [];
        if (lines.length + change.length <= room) for (const ln of change) {
          drawRich(ctx, ln, x + w / 2, ty + 2, { align: 'center', color: '#9ee562' });
          ty += 9;
        }
        // Its synergy with the hero's perk (cardSynergy), in his colour, above the evolution's foot.
        if (info.synergy && ty + 9 <= y + lift + h - low) drawText(ctx, fitText(info.synergy.text, w - 12), x + w / 2, ty + 3, { align: 'center', color: info.synergy.color });
        if (gold && h > 120) {
          // It completes an evolution: said in gold where the hint was.
          const lines = wrapText(completesLine(this.completes[i]), w - 10);
          lines.forEach((ln, j) => drawText(ctx, ln, x + w / 2, y + lift + h - 17 - (lines.length - 1 - j) * 9, { align: 'center', color: blink ? '#fee761' : '#feae34' }));
        } else if (info.hint && h > 120) {
          // Its evolution (evoHint), on two lines: the relic (or "Evolves with a relic") and its state.
          const hy = y + lift + h - 25, eh = info.hint;
          const line2 = eh.short && textWidth(eh.line2) > w - 12 ? eh.short : eh.line2;
          drawText(ctx, fitText(eh.line1 || eh.name, w - 12), x + w / 2, hy - 2, { align: 'center', color: '#c0cbdc' });
          drawText(ctx, fitText(line2, w - 12), x + w / 2, hy + 8, { align: 'center', color: eh.color });
        }
      }
      if (!touch && input.device !== 'pad') drawText(ctx, String(i + 1), x + 7, y + lift + 6, { color: lit ? '#8b9bb4' : '#5a6988', outline: null });
      if (held) {
        // Not yet: the card drained of its colours and darkened; the focused one is framed in grey
        // (above) over a bar that fills to the moment it can be taken.
        ctx.globalCompositeOperation = 'saturation';
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#808080';
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = '#0d0b14';
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.globalAlpha = 1;
        if (f) {
          // Its ring in grey, still: the "not yet" of the ready one's.
          ctx.fillStyle = '#8b9bb4';
          ctx.fillRect(x - 3, y - 3, w + 6, 2);
          ctx.fillRect(x - 3, y + h + 1, w + 6, 2);
          ctx.fillRect(x - 3, y - 1, 2, h + 2);
          ctx.fillRect(x + w + 1, y - 1, 2, h + 2);
          const from = this.gone ? this.gone.t : 0, to = Math.max(this.readyAt, this.flips[i] + FLIP.dur);
          const k = clamp((this.t - from) / Math.max(0.01, to - from), 0, 1), bw = w - 10;
          ctx.fillStyle = '#0d0b14';
          ctx.fillRect(x + 4, y + h - 8, bw + 2, 5);
          ctx.fillStyle = '#3a4466';
          ctx.fillRect(x + 5, y + h - 7, bw, 3);
          ctx.fillStyle = '#c0cbdc';
          ctx.fillRect(x + 5, y + h - 7, Math.round(bw * k), 3);
        }
      } else if ((!lit && !touch) || (this.banishing && !this.canBanish(c))) {
        // The cards not in focus a shade darker, so the one that is stands out (armed to banish,
        // a filler too: it can't be).
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#0d0b14';
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.globalAlpha = 1;
      }
      if (this.press && this.press.i === i && !this.press.done && this.press.t > 0.12) {
        // A finger held to banish it: the card reddens as a bar fills.
        const k = clamp((this.press.t - 0.12) / (BANISH_HOLD - 0.12), 0, 1);
        ctx.globalAlpha = 0.35 * k;
        ctx.fillStyle = '#e43b44';
        ctx.fillRect(x, y + lift, w, h);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#0d0b14';
        ctx.fillRect(x + 4, y + lift + h - 8, w - 8, 5);
        ctx.fillStyle = '#e43b44';
        ctx.fillRect(x + 5, y + lift + h - 7, Math.round((w - 10) * k), 3);
        drawText(ctx, 'BANISH', x + w / 2, y + lift + h - 18, { align: 'center', color: '#ffffff' });
      }
      ctx.restore();
    }
    // A banished card going: it drops and fades, crossed out, before its place flips up anew.
    if (this.gone) this.drawGone(ctx);
    // A line of the foot fits between the HUD's orbs in the bottom corners (a phone's are far below).
    const room = vertical ? W - 8 : W - 120;
    const fit = (lines) => lines.find((s) => textWidth(s) <= room) || lines[lines.length - 1];
    if (always) {
      // What ALWAYS does, and where it is undone. (No reroll: fillers are all there is.)
      const keys = input.device === 'kb' ? ` · Shift+1-${n}` : '';
      const hint = fit([`ALWAYS takes that card at every level-up from now on${keys} · undo it in the pause menu`, `ALWAYS: every level-up from now on${keys} · undo in pause`, 'ALWAYS: every level-up · undo in pause']);
      drawText(ctx, hint, W / 2, tipY, { align: 'center', color: this.always >= 0 ? '#fee761' : '#8b9bb4' });
    } else if (!result) {
      // BANISH (B, or a pad's left-stick press to arm it) and REROLL (R, a pad's Y), side by side;
      // held while the cards are, greyed with none left. A run that began with none of one (none
      // bought in the Armory's Exile or Insight: shared/progress.js) has no button for it at all,
      // and the other stands alone in the middle; with neither, the line of help alone.
      const busy = this.busy(), pad = input.device === 'pad', kb = input.device === 'kb';
      const bw = Math.min(96, Math.floor((W - 22) / 2)), bx = Math.round(W / 2 - (hasB && hasR ? bw + 3 : bw / 2));
      const canB = this.choices.some((c) => this.canBanish(c));
      const bl = this.banishing ? 'CANCEL' : `BANISH ×${p.banishes}`;
      if (hasB && footButton(ctx, ui, 'banish', bx, rowY, bw, bl, { color: '#e43b44', held: busy, disabled: !canB && !this.banishing, key: kb ? 'B' : pad ? padKey('LS') : null })) this.toggleBanishing();
      const canReroll = this.rerollable && p.rerolls > 0;
      const rerolled = hasR && footButton(ctx, ui, 'reroll', hasB ? bx + bw + 6 : bx, rowY, bw, `REROLL ×${p.rerolls}`, { color: '#2ce8f5', held: busy, disabled: !canReroll, key: kb ? 'R' : pad ? padKey('Y') : null });
      if ((rerolled || input.pressed('reroll')) && !busy && canReroll) {
        p.rerolls--;
        sfx('teleport');
        this.roll(this.choices);
      } else if (hasR && !busy && !rerolled && input.pressed('reroll')) sfx('deny'); // none left, or nothing else to draw: heard, as B with nothing to banish
      // The line of help over them: what the focused button does, the armed BANISH, else the keys;
      // the first level-up screen's teaching line keeps them too, on the one screen a new player
      // needs them most.
      const take = touch ? ['Tap a card to take it', 'Tap: take'] : pad ? [`${padKey('A')} takes the card in focus`, `${padKey('A')}: take`] : kb ? [`Enter or 1-${n} takes a card`, `Enter/1-${n}: take`] : [`Click or 1-${n} takes a card`, `Click/1-${n}: take`];
      let tip, color = '#8b9bb4'; // light enough to read over the dimmed day's snow and sand
      if (this.banishing) {
        tip = fit(['Choose a card to banish: it is gone for the rest of the run', 'Choose a card to banish', 'Banish which?']);
        color = '#e43b44';
      } else if (ui.focusId === 'banish') tip = fit(['BANISH: the card in focus is gone for the rest of the run', 'BANISH: gone for the run']);
      else if (ui.focusId === 'reroll') tip = this.rerollable ? fit(['REROLL: draw different upgrades', 'REROLL']) : 'All available upgrades shown';
      else if (this.teach) {
        tip = fit([
          ...(firstOutcome ? [`${firstOutcome} · ${take[1]}`] : []),
          `Your first level: a new weapon or relic, or a rank of one you hold · ${take[1]}`,
          `A new weapon or relic, or a rank of one held · ${take[1]}`,
          `Take a card · ${take[1]}`,
          take[1],
        ]);
        color = '#8fb8ff';
      } else if (touch) tip = fit(canB ? ['Tap a card to take it · hold a card to banish it', 'Tap: take · hold: banish'] : take);
      else tip = fit(take);
      // The selected card's payoff stays separate from the controls where
      // there's room. Never reveal a replacement before it has flipped up.
      if (preview && this.choices === shown && !this.banishing && ui.focusId === this.lastCard && textWidth(preview.text) <= room) {
        if (separateTip || (!hasB && !hasR)) drawText(ctx, preview.text, W / 2, bottom + 7, { align: 'center', color: preview.color });
        else {
          const line = `${preview.text} · ${touch && canB ? 'Tap: take · hold: banish' : take[1]}`;
          if (textWidth(line) <= room) {
            tip = line;
            color = preview.color;
          }
        }
      }
      drawText(ctx, tip, W / 2, hasB || hasR ? tipY : rowY + 2, { align: 'center', color });
    }
    ui.end();
    if (this.banishing && input.pressed('back')) this.toggleBanishing();
    if (!result && act === null && !this.fillersOnly && !this.busy()) {
      // B: the card in focus, at once; with a button in focus, arms the screen as BANISH does. A
      // pad's left-stick press only arms it, or disarms it, as the button does: the next A on a
      // card banishes that card.
      const i = this.choices.findIndex((c, j) => ui.focusId === 'c' + j);
      if (input.pressed('banishArm')) this.toggleBanishing();
      else if (input.pressed('banish')) {
        if (i >= 0) act = i;
        else this.toggleBanishing();
      }
    }
    if (!input.down('always')) this.heldAlways = false;
    const keys = ['one', 'two', 'three', 'four', 'five', 'six'], shift = input.down('always') && !this.heldAlways;
    for (let i = 0; i < n && !result && act === null && this.choices === shown; i++) {
      if (!input.pressed(keys[i]) || i >= this.choices.length) continue;
      if (this.heldCard(i)) {
        // Held: the number moves the focus there, and takes nothing, now or later (on the card
        // already in focus, a low blip: the press was heard, and dropped).
        sfx('ui', { pitch: ui.focusId !== 'c' + i ? 1 : 0.7 });
        ui.focusId = 'c' + i;
      } else if (this.banishing) act = i;
      else result = this.choose(i, this.always === i || shift);
    }
    if (act !== null && !result) this.banishCard(act);
    return result;
  }

  // The banished card going (BANISH_GO s): dropping, tilting and fading under a red cross.
  drawGone(ctx) {
    const { info, rect, t } = this.gone, k = clamp((this.t - t) / BANISH_GO, 0, 1);
    if (k >= 1 || !rect) return;
    const { w, h } = rect;
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.translate(Math.round(rect.x + w / 2), Math.round(rect.y + h / 2 + k * k * 40));
    ctx.rotate(k * 0.25);
    panel(ctx, -w / 2, -h / 2, w, h, { trim: ['#e43b44', '#5c0f1c'], rivets: false });
    ctx.drawImage(SPR[info.icon].frames[0].c, -8, Math.min(-h / 2 + 10, -16));
    ctx.strokeStyle = '#e43b44';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 6, -h / 2 + 6);
    ctx.lineTo(w / 2 - 6, h / 2 - 6);
    ctx.moveTo(w / 2 - 6, -h / 2 + 6);
    ctx.lineTo(-w / 2 + 6, h / 2 - 6);
    ctx.stroke();
    ctx.restore();
  }

  // A card face down in its kind's colours (BACKS): a ? in the middle, a gold one's a ★ and rivets.
  drawBack(ctx, x, y, w, h, kind) {
    const back = BACKS[kind], gold = kind === 'gold';
    drawCardBack(ctx, x, y, w, h, back, textCanvas(gold ? '★' : '?', ['#ffffff', back[1], back[2]], '#181425'), 2, gold);
  }
}
