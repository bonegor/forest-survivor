// The inventory (the loot layer of 27 November 2026; persistent gear and the shared stash since 28
// November): what the hero has tonight, as cells. WORN: his eight slots, whose pieces take effect
// the moment they are put on or taken off. STASH: the twelve places every hero shares, a copy of
// the saved stash that the run's end report settles (game/loot/kit.js). BELT: the potions. FINDS:
// the gear picked up tonight and not yet worn, stashed or sold; one still undecided when the night
// ends becomes a claim on the spoils screen. Opened by I, in play or in the pause menu, or by that
// menu's BAG, it is a sub-screen of PauseOverlay (ui/gamescreen.js) under the pause's own state:
// drawn instead of the PAUSED panel while it is up, as the pause's dialogs are.
//
// It holds no rule. The cells, what the pane says of each and what may be done with it are Loot's
// (cells, sheet); the acts are an ItemSheet's (ui/loot-ui.js), which makes them through Loot.act.
// Selling is the stall's alone. A first press on a cell only chooses it and the pane shows it; a
// press on the chosen cell opens its sheet. Space, E and Q do nothing here: they are the ultimate,
// mashed in a fight a moment ago.

import { input, padKey } from '../engine/input.js';
import { view } from '../engine/view.js';
import { fmtNum } from '../engine/util.js';
import { panel, button, dim, drawText, wrapText, textWidth } from './ui.js';
import { bagLayout } from './loot-layout.js';
import { itemCell, itemPane, priceTag, ItemSheet } from './loot-ui.js';

const CAPTION = '#8b9bb4', FAINT = '#5a6988';

// What the pane says while nothing is chosen: the purse, and how a cell is read and opened with the
// device in hand. A mouse and a finger need telling, for their first press does not act here.
const HINT = {
  touch: 'Tap a thing to read it. Tap it again to open it.',
  mouse: 'Click a thing to read it. Click it again to open it.',
  kb: 'The arrows choose a thing. Enter opens it.',
};
const hint = () => HINT[input.device] || `The stick chooses a thing. ${padKey('A')} opens it.`;
const purseLine = (g) => `Purse: ${fmtNum(g.gold)} tonight + ${fmtNum(g.kit.bank)} banked.`;

// The pane's ground: a dark well in a thin rim, there whether or not a cell is chosen, so the
// panel does not change shape as the choice comes and goes.
function well(ctx, [x, y, w, h]) {
  ctx.fillStyle = '#3a4466';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#15131f';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

// A quiet line in the pane where there is no item to show, wrapped, as many rows as the pane has.
function note(ctx, [x, y, w, h], text) {
  const rows = Math.max(1, Math.floor((h - 6) / 10));
  wrapText(text, w - 8).slice(0, rows).forEach((line, i) => drawText(ctx, line, x + 4, y + 4 + i * 10, { color: FAINT }));
}

export class BagPanel {
  // direct: opened by I straight from the fight, so closing it goes back there and not to the
  // pause menu (PauseOverlay.draw reads it).
  constructor(gs, direct = false) {
    this.g = gs.game;
    this.direct = direct;
    this.sel = null; // the chosen cell's key ('whelm', 's2', 'b1', 'f0') or none: what the pane shows
    this.sheet = null; // the chosen cell's ItemSheet while it is up
    this.from = null; // the cell that sheet was opened from: the focus goes back to it
    const ui = gs.app.ui;
    // The pause panel lets Space confirm, and GameScreen.open sets this only for the overlay it
    // opens: the inventory sets it for itself and gives it back as it closes (draw).
    ui.noSpace = true;
    // On the first slot, handed over as a dialog's focus is: opened from the pause menu, that
    // panel still ends this frame and would put a focus set outright back on one of its buttons.
    ui.focus('bag_whelm');
    // Opened by a deliberate press, so a short hold is enough. It also covers the I that opened
    // it, which stays pressed for the rest of this frame and would close it again (draw).
    ui.lock(0.25);
  }

  // True once it has closed. It runs the frame's one ui.begin and ui.end itself: the pause panel
  // returns before its own while the inventory is up.
  draw(ctx, ui, W, H, dt) {
    const g = this.g, loot = g.loot;
    // A sheet takes the frame over, as the pause's dialogs take the pause's: no cell is registered
    // under it, no key is read, and its MenuDialog runs the begin and the end. So the press that
    // closes a sheet is never also a press on a cell, on BACK or the key that closes the inventory.
    // A refused act leaves the sheet up, where the reason is; BACK is always there.
    if (this.sheet) {
      const r = this.sheet.draw(ctx, ui, W, H, dt);
      if (r === 'close' || r?.ok) {
        if (r?.ok) this.sel = null; // the piece moved: what the cell held is worn or in the stash now
        this.sheet = null;
        ui.focus(this.from);
        ui.lock(0.2);
      }
      return false;
    }
    dim(ctx, W, H, 0.6);
    const cells = loot.cells();
    const counts = { worn: cells.worn.length, stash: cells.stash.length, belt: cells.belt.length, finds: cells.finds.length };
    const lay = bagLayout(W, H, input.device === 'touch', view.safe, counts);
    const [px, py, pw, ph] = lay.panel, cs = lay.cs, small = lay.mode === 'small';
    panel(ctx, px, py, pw, ph);
    // The title line: the screen's name and the purse (tonight's gold and the bank), kept off the
    // frame's corners: its ends 8 px inside the frame, and never less than 3 px under the title's
    // top. In the small layout that top is 2 px under the panel's, and a line 4 px down has its
    // outline on the panel's row 3, where the corner brackets run inward to column 12: it cut a
    // row out of each.
    const [tx, ty, tw, th] = lay.title, line = ty + Math.max(3, (th - 7) >> 1);
    drawText(ctx, 'INVENTORY', Math.max(tx, px + 8), line, { color: '#feae34' });
    priceTag(ctx, g.purse(), Math.min(tx + tw, px + pw - 8), line, false, 'right');
    // A row's caption: over its first cell, or in the 38 px left of it where the rows stand close
    // (the small layout). The stash's two rows share one.
    const mid = (cs - 7) >> 1;
    const caption = (text, [x, y]) => (small ? drawText(ctx, text, x - 38, y + mid, { color: CAPTION }) : drawText(ctx, text, x, y - 10, { color: CAPTION }));
    for (const [text, rects] of [['WORN', lay.worn], [small ? 'STORED' : 'INVENTORY', lay.stash], ['BELT', lay.belt]]) if (rects.length) caption(text, rects[0]);
    // The finds share the belt's row. With none yet the wide and tall layouts say so where the
    // first would lie, four cells in; the small one has no room to.
    const first = lay.finds[0], last = lay.finds[lay.finds.length - 1];
    if (first) caption('FINDS', first);
    else if (!small && lay.belt.length) {
      const at = [lay.belt[0][0] + 4 * (cs + 2), lay.belt[0][1]];
      caption('FINDS', at);
      drawText(ctx, 'None yet', at[0], at[1] + mid, { color: FAINT });
    }

    ui.begin(dt);
    // Every cell shown, under the id the kit knows it by. One that is not the chosen cell is
    // registered held (itemCell): a press on it is dropped and only chooses it. An empty cell can
    // be chosen as any other, but has no sheet to open.
    const shown = new Map();
    let opened = null;
    const put = (list, rects) => rects.forEach((rect, i) => {
      const cell = list[i];
      if (!cell) return;
      const id = 'bag_' + cell.key;
      shown.set(id, cell);
      const r = itemCell(ctx, ui, id, rect, cell, { selected: cell.key === this.sel, held: false });
      if (r === 'select') this.sel = cell.key;
      else if (r === 'act' && cell.ref && !cell.empty) opened = id;
    });
    put(cells.worn, lay.worn);
    put(cells.stash, lay.stash);
    put(cells.belt, lay.belt);
    put(cells.finds, lay.finds);
    // The finds that did not fit: +N after the last one shown where the row has room for it (the
    // pane stands right of the cells in the wide layout), else over that cell's corner.
    if (last && lay.more > 0) {
      const text = '+' + lay.more, x = last[0] + cs + 3, edge = lay.mode === 'wide' ? lay.pane[0] - 2 : px + pw - 6;
      if (x + textWidth(text) <= edge) drawText(ctx, text, x, last[1] + mid, { color: CAPTION });
      else drawText(ctx, text, last[0] + cs - 1, last[1] + cs - 8, { align: 'right' });
    }
    // BACK, or the keys that go back: Escape, Backspace, a pad's B, and I again. The keys are read
    // only once the hold is over, as the kit asks of BACK itself: a press lasts the whole frame,
    // so the I that opened the inventory would close it again in the frame it opened. No arrow
    // points at BACK: across a phone's whole panel it would stand outside the frame.
    const [bx, by, bw, bh] = lay.back;
    const leave = button(ctx, ui, 'bag_back', bx, by, bw, bh, 'BACK', { fallback: true, pointer: false }) || (ui.lockT <= 0 && (input.pressed('back') || input.pressed('bag')));
    // The choice follows the focus when the keys or a pad moved it; a pointer chooses only by a
    // press (hover moves the kit's rim and no more). A focus that changes inside UI.end was moved
    // by a direction, unless it stood on nothing and was only put back on the first item: hence
    // `was` must be an item of this frame. The choice stays while the focus is on BACK.
    const was = ui.focusId;
    ui.end();
    if (!opened && ui.focusId !== was && ui.focusSource === 'keys' && (shown.has(was) || was === 'bag_back')) {
      const to = shown.get(ui.focusId);
      if (to) this.sel = to.key;
    }
    if (this.sel && !shown.has('bag_' + this.sel)) this.sel = null; // its cell is gone (a resize, a find decided)
    // The pane shows the chosen cell, never the focus; with none chosen, the purse and the hint.
    const chosen = shown.get('bag_' + this.sel);
    well(ctx, lay.pane);
    if (chosen?.pane) itemPane(ctx, lay.pane, chosen.pane);
    else note(ctx, lay.pane, chosen ? 'Empty.' : `Equip to wear now. Inventory is shared between heroes. ${purseLine(g)} ${hint()}`);

    if (leave) {
      ui.noSpace = false;
      ui.lock(0.2); // the press that closed it is no press on the pause menu under it
      return true;
    }
    // The chosen cell's sheet: it opens with the focus on its BACK, under its own lock (ItemSheet).
    if (opened) {
      this.from = opened;
      this.sheet = new ItemSheet(ui, loot, shown.get(opened).ref, { shop: false });
    }
    return false;
  }
}
