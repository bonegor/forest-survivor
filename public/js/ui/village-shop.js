// The village's panels (ui/village.js opens them): Nanni's shop (BUY his shelf, SELL what the hero
// wears and what the stash holds), Kessa Knucklebones' table (GAMBLE a wrapped kind) and the stash
// chest (STASH: wear a piece, put one away, identify). Each is a frame like the run's shop
// (ui/shop.js): a header with the speaker's face, name and words, the purse and the stash's count;
// the tabs; a body of cells with the pane of the chosen one beside or under it; the action bar.
//
// It holds no rule. The cells, the panes and what may be done are VillageTrade's (ui/village-trade.js),
// and the acts are its store calls, saved at once. What is the panel's own:
// - select, then act: a first press on a cell only chooses it (the pane shows it), the second opens
//   its sheet (ui/loot-ui.js ItemSheet); in the wide and tall layouts the chosen piece's first two
//   actions are also the action bar's buttons, where its pane was read whole;
// - an act that asks to be confirmed reads SURE? and takes a second press;
// - while a trade is saving, everything stands frozen under "Saving..." and nothing answers: no
//   press, no tab, no LEAVE, no back;
// - between runs there is no fight, so LEAVE and back close it on one press (the stall's LEAVE asks
//   twice because it opens by itself mid-fight), and I closes the chest's;
// - Space, E and Q do nothing (the village reads select, never confirm).

import { input, padKey } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { view } from '../engine/view.js';
import { SPR } from '../engine/sprites.js';
import { UI, panel, button, drawText, drawRich, wrapText, textWidth } from './ui.js';
import { villageLayout } from './village-layout.js';
import { fitText, priceTag, itemCell, drawRow, itemPane, Reveal, ItemSheet } from './loot-ui.js';
import { MAX_STASH } from '../shared/profile.js';
import { LEGENDARY, sameItem } from '../shared/items.js';
import { say as nanni } from '../data/nanni.js';
import { say as kessa } from '../data/kessa.js';

// Each panel: the name its header gives, the face drawn beside it, and its tabs ([label, the tab
// VillageTrade.cells knows]).
const WHO = {
  nanni: { name: 'NANNI', face: 'i_nanni', tabs: [['BUY', 'buy'], ['SELL', 'sell']] },
  kessa: { name: 'KESSA', face: 'i_kessa', tabs: [['GAMBLE', 'gamble']] },
  stash: { name: 'INVENTORY', face: 'i_pack', tabs: [['ITEMS', 'stash']] },
};
const SAID = 2.5; // s a word on an action stands before the greeting is back
const PRIZE_LOCK = 0.5; // s the sheet after a reveal holds its buttons, so a press mashed through the reveal lands on nothing
const CAPTION = '#8b9bb4', FAINT = '#5a6988', AMBER = '#feae34', WORDS = '#ead4aa', GOLD = '#fee761';
const VEIL = 'rgba(8,6,16,0.45)', SAVING = 'rgba(8,6,16,0.6)';

// What the pane says while nothing is chosen: how a cell is read and taken with the device in hand.
const HINT = {
  touch: 'Tap a thing to read it. Tap it again to trade.',
  mouse: 'Click a thing to read it. Click it again to trade.',
  kb: 'The arrows choose a thing. Enter trades.',
};
const hint = () => HINT[input.device] || `The stick chooses a thing. ${padKey('A')} trades.`;

// A button armed by its first press: SURE? before its label, or SURE? alone where both do not fit.
const sure = (label, w) => (textWidth('SURE? ' + label) <= w ? 'SURE? ' + label : 'SURE?');

// The pane's ground, there whether or not a cell is chosen, so the panel keeps its shape.
function well(ctx, [x, y, w, h]) {
  ctx.fillStyle = '#3a4466';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#15131f';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

// A quiet line in the pane where there is no piece to show, wrapped, as many rows as the pane has.
function note(ctx, [x, y, w, h], text) {
  const rows = Math.max(1, Math.floor((h - 6) / 10));
  wrapText(text, w - 8).slice(0, rows).forEach((line, i) => drawText(ctx, line, x + 4, y + 4 + i * 10, { color: FAINT }));
}

// "Saving...", centred over a rect veiled dark: a trade waits on the store.
function saving(ctx, [x, y, w, h]) {
  ctx.fillStyle = SAVING;
  ctx.fillRect(x, y, w, h);
  drawText(ctx, 'Saving...', Math.round(x + w / 2), Math.round(y + h / 2 - 4), { align: 'center', color: AMBER });
}

export class VillagePanel {
  // model: the screen's VillageTrade; who: 'nanni' | 'kessa' | 'stash'; o.greet: how many times this
  // panel has opened in this visit to the village, for its greeting in turn.
  constructor(app, model, who, o = {}) {
    this.app = app;
    this.model = model;
    this.who = who;
    this.def = WHO[who];
    this.t = 0;
    this.tab = 0;
    this.sel = null; // the chosen cell's key, or none: what the pane and the action bar show
    this.sheet = null; // a cell's ItemSheet while it is up
    this.from = null; // the cell that sheet or a reveal came from: the focus goes back to it
    this.reveal = null; // a gamble's Reveal while it plays
    this.prize = null; // the piece it reveals
    this.armed = null; // the action bar's button that reads SURE? after its first press
    this.armSel = null; // the choice as it was armed: a new choice disarms it
    this.said = null; // a word on the last action, standing SAID seconds
    this.saidAt = 0;
    this.deals = 0; // purchases and sales so far, for Nanni's lines in turn
    this.ghost = null; // the stand-in UI the panel draws with while a trade saves (frozen)
    const n = o.greet || 0, hero = model.hero;
    this.greeting = who === 'nanni' ? (hero === 'eanasir' ? nanni('eanasir', n) : nanni('greet', n)) : who === 'kessa' ? kessa('greet', n) : 'Shared by all heroes. Equip to wear now.';
    sfx(who === 'nanni' ? 'shopbell' : who === 'kessa' ? 'wrap' : 'pick');
    app.ui.focusId = 'vp_tab0';
    // The press that opened it lasts its frame: a moment's lock, so it presses nothing here.
    app.ui.lock(0.25);
  }

  // The tab the panel shows, as VillageTrade.cells names it.
  get tabName() {
    return this.def.tabs[this.tab][1];
  }

  tell(text) {
    if (!text) return;
    this.said = text;
    this.saidAt = this.t;
  }

  // A stand-in UI for the frames a trade is saving: it has the real one's focus and time, so the
  // panel and an open sheet draw as they were, but a lock that never runs out, so no widget fires
  // and no arrow moves the focus. The real UI is left as it was, for the moment the answer comes.
  frozen(ui) {
    const g = this.ghost || (this.ghost = new UI());
    g.focusId = ui.focusId;
    g.focusSource = ui.focusSource;
    g.t = ui.t;
    g.lockT = Infinity;
    g.noSpace = true;
    g.pending = undefined;
    return g;
  }

  // True once it has closed (LEAVE, back, or I at the chest), as the village expects.
  draw(ctx, W, H, dt) {
    const ui = this.app.ui, m = this.model;
    this.t += dt;
    if (this.said && this.t - this.saidAt >= SAID) this.said = null;
    const done = m.take();
    if (done) this.answered(ui, done);
    const busy = m.busy, kit = busy ? this.frozen(ui) : ui;
    // A sheet takes the frame over, as in the run's shop: it draws in the panel's place and its
    // MenuDialog runs the frame's begin and end. While a trade saves it is drawn frozen.
    if (this.sheet) {
      const r = this.sheet.draw(ctx, kit, W, H, dt);
      if (busy) saving(ctx, [0, 0, W, H]);
      else if (r) this.sheetDone(ui, r);
      return false;
    }
    const rows = m.cells(this.who, this.tabName);
    const lay = villageLayout(W, H, input.device === 'touch', view.safe, rows.map((r) => r.length));
    const [px, py, pw, ph] = lay.panel;
    panel(ctx, px, py, pw, ph);
    this.head(ctx, lay);

    // Held while a reveal plays, as the shop holds it: every cell takes the focus and drops a
    // press; a press only skips the reveal. Busy, the stand-in UI holds everything.
    const held = !!this.reveal;
    const pressed = input.pressed('select') || input.mouse.clicked;
    kit.begin(dt);
    const keys = !held && !busy && kit.lockT <= 0;
    let leave = false, open = null, act = null;
    const tabs = this.def.tabs;
    const onTab = tabs.some((_, i) => kit.focused('vp_tab' + i));
    if (onTab) kit.take('left', 'right');
    if (keys) {
      // The tab before or after: a pad's shoulders and PageUp / PageDown from anywhere, Left and
      // Right on the tab row (not Q and E, the ultimate's keys).
      const by = (next, prev) => (input.pressed(next) ? 1 : 0) - (input.pressed(prev) ? 1 : 0);
      const step = by('tabR', 'tabL') || by('pageDown', 'pageUp') || (onTab ? by('right', 'left') : 0);
      if (step && tabs[this.tab + step]) this.setTab(kit, this.tab + step);
      if (input.pressed('back') || (this.who === 'stash' && input.pressed('bag'))) leave = true;
    }
    lay.tabs.slice(0, tabs.length).forEach(([x, y, w, h], i) => {
      const on = i === this.tab;
      if (button(ctx, kit, 'vp_tab' + i, x, y, w, h, tabs[i][0], { group: 'vp_tabs', home: on, on, held }) && !on) this.setTab(kit, i);
    });

    // The cells, under the ids the kit knows them by, each chosen by a first press.
    const shown = new Map(), flat = rows.flat();
    if (lay.list) well(ctx, lay.body);
    flat.forEach((cell, i) => {
      const rect = lay.grid[i];
      if (!rect) return;
      const id = 'vp_' + cell.key;
      shown.set(id, cell);
      if (lay.list && i % 2 === 0) {
        ctx.fillStyle = '#211c29';
        ctx.fillRect(rect[0] + 1, rect[1], rect[2] - 2, rect[3]);
      }
      const draw = lay.list ? drawRow : itemCell;
      const r = draw(ctx, kit, id, rect, cell, { selected: cell.key === this.sel, held, purse: m.profile.gold });
      if (held || busy) return;
      if (r === 'select') this.sel = cell.key;
      else if (r === 'act' && cell.ref && !cell.empty) open = id;
    });
    this.captions(ctx, lay, rows);
    if (this.sel && !shown.has('vp_' + this.sel)) this.sel = null;
    const cur = this.sel ? shown.get('vp_' + this.sel) : null;
    const inspect = cur || (lay.list && (flat.find(cell => !cell.poor && !cell.sold) || flat[0]));
    if (this.armed && this.sel !== this.armSel) this.armed = null;

    // The pane, then the action bar of what it showed whole.
    well(ctx, lay.pane);
    const sheet = inspect?.ref && !inspect.empty ? m.sheet(inspect.ref, { shop: this.tabName === 'sell' }) : null;
    let whole = false;
    if (!this.reveal) {
      if (sheet) whole = itemPane(ctx, lay.pane, sheet.pane);
      else note(ctx, lay.pane, cur ? 'Empty.' : hint());
    }
    if (lay.primary && cur && sheet && !this.reveal) {
      const acts = sheet.actions.filter((a) => a.id !== 'keep');
      const bar = [[lay.primary, acts[0], 'vp_primary'], [lay.secondary, whole ? acts[1] : null, 'vp_secondary']];
      for (const [[x, y, w, h], a, id] of bar) {
        if (!a) continue;
        const label = !whole ? 'DETAILS' : this.armed === id ? sure(a.label, w - 12) : a.label;
        const o = { held, disabled: whole && a.disabled, color: id === 'vp_primary' ? GOLD : undefined, pointer: false };
        if (button(ctx, kit, id, x, y, w, h, fitText(label, w - 12), o)) act = { cell: cur, a: whole ? a : null, id };
      }
      if (this.armed && !kit.focused(this.armed)) this.armed = null;
    }
    const [lx, ly, lw, lh] = lay.leave;
    if (button(ctx, kit, 'vp_leave', lx, ly, lw, lh, 'LEAVE', { held, color: CAPTION, pointer: false })) leave = true;

    // Held, the panel stands under a veil, from the tabs down; a reveal plays bright over it.
    if (held) {
      const top = lay.tabs[0][1] - 1;
      ctx.fillStyle = VEIL;
      ctx.fillRect(px + 2, top, pw - 4, py + ph - 2 - top);
    }
    let revealed = false;
    if (this.reveal) {
      if (pressed) this.reveal.skip();
      revealed = this.reveal.draw(ctx, lay.reveal, dt) === 'done';
    }

    // The focus on a button no longer drawn (its cell emptied): back on the chosen cell or the tab.
    if (!kit.items.some((it) => it.id === kit.focusId)) kit.focusId = cur ? 'vp_' + cur.key : 'vp_tab' + this.tab;
    const was = kit.focusId;
    // Down from the tabs goes to the first cell, which the kit's geometry may not choose; moved here
    // as the kit moves a focus, so the choice follows it below.
    if (keys && onTab && flat.length) {
      kit.take('down');
      if (input.pressed('down')) {
        kit.focusId = 'vp_' + flat[0].key;
        kit.focusSource = 'keys';
        sfx('ui');
      }
    }
    kit.end();
    if (busy) {
      saving(ctx, lay.panel);
      return false;
    }
    // The choice follows the focus when the keys or a pad moved it onto a cell.
    if (!held && !open && !act && kit.focusId !== was && kit.focusSource === 'keys') {
      const to = shown.get(kit.focusId);
      if (to) this.sel = to.key;
    }

    if (leave) {
      sfx('back');
      return true;
    }
    if (revealed) this.unwrapped(ui);
    else if (open) {
      this.armed = null;
      this.from = open;
      this.sheet = new ItemSheet(ui, m, shown.get(open).ref, { shop: this.tabName === 'sell' });
    } else if (act) this.press(ui, act);
    return false;
  }

  // The header in the layout's head: the face at twice its size where there is room, the name, the
  // purse and the stash's count at the right, and the speaker's words: the last action's while
  // they stand, else the greeting. Two lines of words under the name with the face; one beside the
  // name, where it fits, without.
  head(ctx, lay) {
    const [hx, hy, hw, hh] = lay.head, [px, py, pw] = lay.panel, p = this.model.profile;
    const lines = hh >= 30, y1 = lines ? hy + 2 : hy + Math.max(3, Math.floor((hh - 8) / 2));
    // A line in the rows of the frame's corner brackets keeps its ends 8 px inside the frame.
    const snug = y1 - py < 6, right = snug ? Math.min(hx + hw, px + pw - 8) : hx + hw;
    let tx = snug ? Math.max(hx, px + 8) : hx;
    if (lay.face) {
      const [fx, fy, fw, fh] = lay.face, img = SPR[this.def.face]?.frames[0].c;
      if (img) {
        const w = Math.min(fw, img.width * 2), h = Math.min(fh, img.height * 2);
        ctx.drawImage(img, fx + ((fw - w) >> 1), fy + ((fh - h) >> 1), w, h);
      }
      tx = fx + fw + 4;
    }
    const words = this.said || this.greeting || '';
    const nw = drawText(ctx, this.def.name, tx, y1, { color: AMBER });
    const gw = priceTag(ctx, p.gold, right, y1, false, 'right');
    const count = `INVENTORY ${p.stash.length}/${MAX_STASH}`, cw = textWidth(count), cx = right - gw - 8 - cw;
    const beside = cx >= tx + nw + 8;
    if (beside) drawText(ctx, count, cx, y1, { color: CAPTION });
    const ink = { color: WORDS, hi: GOLD };
    if (lines && beside) {
      const rows = wrapText(words, right - tx);
      if (rows.length > 2) rows[1] = fitText(rows.slice(1).join(' '), right - tx);
      rows.slice(0, 2).forEach((row, i) => drawRich(ctx, row, tx, hy + 13 + i * 11, ink));
    } else if (lines) {
      drawRich(ctx, fitText(words, right - tx), tx, hy + 13, ink);
      drawText(ctx, count, tx, hy + 24, { color: CAPTION });
    } else if (beside && cx - tx - nw - 16 >= 60) {
      drawRich(ctx, fitText(words, cx - tx - nw - 16), tx + nw + 8, y1, ink);
    }
  }

  // WORN over the hero's slots and STASH over the stash's rows, above them or, in the small layout,
  // beside them, centred on the cells' height.
  captions(ctx, lay, rows) {
    if (rows.length < 2) return;
    const beside = lay.mode === 'small', mid = (lay.cs - 7) >> 1;
    ['WORN', beside ? 'STORED' : 'INVENTORY'].forEach((text, i) => {
      const at = lay.caps[i];
      if (at) drawText(ctx, text, at[0], beside ? at[1] + mid : at[1], { color: CAPTION });
    });
  }

  // Another tab: its button takes the focus and nothing is chosen there.
  setTab(kit, i) {
    this.tab = i;
    this.sel = null;
    this.armed = null;
    kit.focusId = 'vp_tab' + i;
  }

  // A press on the action bar. DETAILS (a pane not shown whole) opens the sheet; an act that asks to
  // be confirmed is armed by its first press and made by the second; any other is made at once.
  press(ui, { cell, a, id }) {
    if (!a) {
      this.armed = null;
      this.from = 'vp_' + cell.key;
      this.sheet = new ItemSheet(ui, this.model, cell.ref, { shop: this.tabName === 'sell' });
      return;
    }
    if (a.confirm && this.armed !== id) {
      this.armed = id;
      this.armSel = this.sel;
      ui.lock(0.35);
      return;
    }
    this.armed = null;
    this.from = 'vp_' + cell.key;
    const r = this.model.act(cell.ref, a.id);
    if (!r.ok && !r.pending) this.tell(r.why);
  }

  // A sheet answered: BACK, or what an action came to. KEEP closes it; an act still saving leaves it
  // up, frozen, until the answer (answered); a refusal leaves it up, its pane saying why.
  sheetDone(ui, r) {
    if (r !== 'close') {
      if (this.model.busy) return;
      if (!r.ok) {
        this.tell(r.why);
        return;
      }
    }
    this.closeSheet(ui);
  }

  closeSheet(ui) {
    this.sheet = null;
    if (this.from) ui.focus(this.from);
    ui.lock(0.2);
  }

  // A store call answered. A refusal keeps everything where it was, the reason in the speaker's
  // words and on the sheet's pane (VillageTrade keeps it). A trade done is heard and the sheet goes;
  // a gamble's piece is revealed over the pane, then its own sheet opens (unwrapped).
  answered(ui, d) {
    if (!d.ok) {
      this.tell(d.why);
      return;
    }
    if (d.did === 'gamble') {
      this.sheet = null;
      this.prize = d.item;
      this.reveal = d.item ? new Reveal(d.item, this.app.settings.softFlash === true) : null;
      this.tell(kessa('gamble'));
      return;
    }
    // A sale empties its cell; a purchase leaves its ware on the shelf, marked SOLD.
    if (d.did === 'wear' || d.did === 'stash') {
      sfx('buy');
      this.tell(nanni('buy', this.deals++));
    } else if (d.did === 'sell') {
      sfx('sell');
      this.tell(this.who === 'nanni' ? nanni('sold', this.deals++) : null);
      this.sel = null;
    } else if (d.did === 'wearFrom') {
      // The stash closes up over the piece taken out of it, so its cell holds another now.
      sfx('forge');
      this.tell(this.who === 'stash' ? 'Equipped.' : null);
      this.sel = null;
    } else if (d.did === 'put') {
      sfx('pick');
      this.tell('Kept in inventory.');
      this.sel = null;
    } else if (d.did === 'identify') {
      sfx(d.item && (d.item.power || d.item.grant) ? 'legendary' : 'reveal');
      this.tell('Identified.');
    }
    if (this.sheet) this.closeSheet(ui);
  }

  // The reveal has played out: Kessa's word on the piece, and its sheet (WEAR, SELL, KEEP), its
  // focus on BACK under a lock and every act asking twice, for a press left where GAMBLE was lands
  // on its buttons. The piece is found in the stash as the store now holds it (the server answers
  // a copy, not the save's own object), the last one equal to it.
  unwrapped(ui) {
    const it = this.prize, stash = this.model.profile.stash;
    this.reveal = null;
    this.prize = null;
    if (!it) return;
    this.tell(it.rarity === LEGENDARY ? kessa('legendary') : kessa('rare'));
    let i = stash.length - 1;
    while (i >= 0 && !sameItem(stash[i], it)) i--;
    if (i >= 0) this.sheet = new ItemSheet(ui, this.model, { stash: i, prize: true }, { shop: false, sure: true, lock: PRIZE_LOCK });
  }
}
