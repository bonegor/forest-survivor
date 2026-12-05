// Nanni's shop (the loot layer of 27 November 2026; persistent gear and one purse since 28
// November): the screen GameScreen.frame opens for a stall's trophyQueue entry, the run standing
// still under it as under a chest's (state 'chest'). Four tabs: BUY, three pieces of gear for this
// hero, potions and the Belt Pouch; SELL, what he wears, the stash every hero shares and the
// night's undecided finds, as cells; GAMBLE, wrapped pieces whose slot is told and whose rarity is
// not; SERVICES, the draught, upgrades, reroll and sealed casket. A pane beside or under the list shows the thing
// chosen, and LEAVE ends the one visit. Everything is paid from the purse (tonight's gold and the
// bank, Game.purse), and nothing is saved until the run ends (game/loot/kit.js).
//
// It holds no rule. What a tab lists, what the pane says, what a press would do and why it can't
// be done are Loot's row, cell and sheet models (game/loot/loot.js), and every act goes through
// Loot.act, here or on an item's sheet (ui/loot-ui.js ItemSheet). What is the screen's own is how
// slowly its hands move, for it opens by itself in the middle of a fight:
// - it holds input LOOT.hold seconds, the focus on the BUY tab and nothing chosen;
// - a first press on a row or cell only chooses it (the pane shows it), the second acts;
// - gold moves from a row only where the pane showed every line that matters whole; a row it could
//   not (every row of the small layout) opens its sheet instead;
// - LEAVE takes two presses, as does whatever a model marks `confirm`, and every act but KEEP on
//   the sheet that follows a gamble's reveal (a click left where GAMBLE was pressed lands on its
//   buttons);
// - Space, E and Q, the ultimate's keys, do nothing: it reads select and back, never confirm.

import { input, padKey } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { view } from '../engine/view.js';
import { LOOT } from '../data/loot.js';
import { say } from '../data/nanni.js';
import { RARITIES } from '../shared/items.js';
import { panel, button, dim, drawText, wrapText, textWidth } from './ui.js';
import { shopLayout } from './loot-layout.js';
import { fitText, priceTag, drawRow, itemCell, itemPane, nanniHead, Reveal, ItemSheet } from './loot-ui.js';

const TABS = ['BUY', 'SELL', 'GAMBLE', 'SERVICES'];
const LISTS = ['buy', null, 'gamble', 'services']; // Loot.rows' name for each tab's list; SELL is cells (Loot.cells)
const SELL = 1;
const ROW_KEYS = ['one', 'two', 'three', 'four', 'five', 'six'];
const SAID = 2.5; // s Nanni's word on an action stands before his greeting is back
const CAPTION = '#8b9bb4', FAINT = '#5a6988', AMBER = '#feae34';
const VEIL = 'rgba(8,6,16,0.45)';

// What the pane says while nothing is chosen: how a thing is read and taken with the device in
// hand (the inventory says the like, ui/bag.js). A mouse and a finger need telling, for their
// first press does not act here.
const HINT = {
  touch: 'Tap a thing to read it. Tap it again to trade.',
  mouse: 'Click a thing to read it. Click it again to trade.',
  kb: 'Arrows to inspect. Enter to trade.',
};
const hint = lists => lists && input.device === 'kb' ? '1–5 or arrows to inspect. Enter or the same number to trade.' : HINT[input.device] || `The stick chooses a thing. ${padKey('A')} trades.`;

// A button armed by its first press: SURE? before its label, or SURE? alone where the two do not
// fit a face w wide (TO STASH's, 80 px in the wide layout: "SURE? TO STASH" would be cut short).
const sure = (label, w) => (textWidth('SURE? ' + label) <= w ? 'SURE? ' + label : 'SURE?');

// What a row's action reads on the action bar. A piece of gear's primary says it is a purchase and
// where it goes (BUY · WEAR, BUY · REPLACE); every other action reads its own short word (TO
// STASH, GAMBLE, BUY).
const barLabel = (row, a) => (row.kind === 'ware' && a === row.primary ? 'BUY · ' + a.short : a.short || a.id.toUpperCase());

// The pane's ground: a dark well in a thin rim, as the inventory's is (ui/bag.js), there whether
// or not a thing is chosen.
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

export class ShopOverlay {
  // entry: the stall's { title: 'MERCHANT', cards } (Game.takeStall). Its cards, priced as the stall was touched, are not read: SERVICES asks Loot for them afresh at every press.
  constructor(gs, entry) {
    this.gs = gs;
    this.g = gs.game;
    // The stock is rolled here, as the shop opens and never before (Loot.openShop), from the
    // shared trade roller's own stream (shared/trade.js), which the server rolls again.
    this.visit = this.g.loot.openShop();
    this.t = 0;
    this.lockTime = 0; // none of the kit's lock: the hold (draw) drops presses and still lets the focus move
    this.noSpace = true; // Space is the ultimate: mashed, it must not buy, sell or leave
    this.tab = 0; // 0 BUY, 1 SELL, 2 GAMBLE, 3 SERVICES
    this.sel = null; // the chosen row's or cell's key, or none: what the pane and the action bar show
    this.sheet = null; // an item's ItemSheet while it is up
    this.reveal = null; // a gamble's Reveal while it plays
    this.armed = null; // the button that reads SURE? or LEAVE? after its first press, or none
    this.armFocus = null; // where the focus and the choice stood as it was armed: either moving disarms it
    this.armSel = null;
    this.from = null; // the row or cell a sheet or a reveal came from: the focus goes back to it
    this.prize = null; // the piece of the gamble being revealed, in the stash already
    this.heard = null; // Nanni's word as speak last timed it, and the time it gave it
    this.heardAt = null;
    sfx('shopbell');
    gs.app.ui.focusId = 'shop_tab0';
  }

  // 'close' once the visit is over, as GameScreen.frame expects of an overlay; null while it lasts.
  draw(ctx, W, H, dt) {
    const g = this.g, ui = this.gs.app.ui, loot = g.loot;
    // The state changed from outside (the bots' driver, the developer panel, the run's end): gone,
    // as a trophy's cards are (ui/trophy.js), the state left as whoever changed it set it. Nothing
    // is half done: every purchase is whole inside one call of Loot's.
    if (g.state !== 'chest') {
      loot.closeShop();
      return 'close';
    }
    // A sheet takes the frame over, as the pause's dialogs take the pause's: it draws in the shop's
    // place, its MenuDialog runs the frame's ui.begin and ui.end, and it reads the keys. So the
    // press that closes a sheet is never also a press on LEAVE, on a tab or on a row.
    if (this.sheet) {
      const r = this.sheet.draw(ctx, ui, W, H, dt);
      if (r) this.sheetDone(ui, r);
      return null;
    }
    this.t += dt;
    // The hold: for the shop's first moments, and while a reveal plays, every item is registered
    // held (it takes the focus, a press on it is dropped and never kept), nothing is chosen and
    // the keys the shop reads itself are dropped. The arrows still move the focus.
    const held = this.t < LOOT.hold || !!this.reveal;
    const lay = shopLayout(W, H, input.device === 'touch', view.safe, g.hud.loadout(W, H), g.kit.finds().length);
    const [px, py, pw, ph] = lay.panel;
    // The press that may skip a reveal (Enter, a pad's A, a click, a tap; never Space), noted
    // before the kit drops it on a held item.
    const pressed = input.pressed('select') || input.mouse.clicked;
    dim(ctx, W, H, 0.62);
    panel(ctx, px, py, pw, ph);
    this.speak();
    nanniHead(ctx, lay, this.visit, g);

    ui.begin(dt);
    this.settle(ui);
    // The shop's own keys are read only with the hold over and no lock running: a press lasts its
    // whole frame, and the kit's lock is what parts a first press from a second.
    const keys = !held && ui.lockT <= 0;
    let leave = false, act = null;
    // A tab's button in focus keeps Left and Right for itself: they step the tab, not the focus.
    const onTab = TABS.some((name, i) => ui.focused('shop_tab' + i));
    if (onTab) ui.take('left', 'right');
    if (keys) {
      // The tab before or after, without wrapping: a pad's shoulders and PageUp / PageDown from
      // anywhere, Left and Right on the tab row. (Not Q and E: those are the ultimate.)
      const by = (next, prev) => (input.pressed(next) ? 1 : 0) - (input.pressed(prev) ? 1 : 0);
      const step = by('tabR', 'tabL') || by('pageDown', 'pageUp') || (onTab ? by('right', 'left') : 0);
      if (step && TABS[this.tab + step]) this.setTab(ui, this.tab + step);
      // Back from anywhere is a press on LEAVE, and puts the focus on it.
      if (input.pressed('back')) {
        ui.focusId = 'shop_leave';
        leave = this.pressLeave(ui);
        if (!leave) sfx('ui');
      }
    }
    // The tabs: one row of choices, the current one its home, so Up from the body lands on it and
    // changes nothing. A tab becomes current by its button's press, never by hover or the focus.
    lay.tabs.forEach(([x, y, w, h], i) => {
      const on = i === this.tab;
      if (button(ctx, ui, 'shop_tab' + i, x, y, w, h, TABS[i], { group: 'shop_tabs', home: on, on, held }) && !on) this.setTab(ui, i);
    });

    // The body: what the tab holds, and of it the thing chosen, if it is still there.
    const things = this.things(loot, lay);
    // Number shortcuts address the visible lists. SELL uses the inventory grid.
    // Quick presses share activate() with Enter and the pointer, including the
    // detailed sheet on small screens and the confirmation for a replacement.
    if (this.tab !== SELL && !this.reveal && !leave && !ui.fired && ui.lockT <= 0) {
      const shortcut = ROW_KEYS.findIndex(key => input.pressed(key));
      const target = things[shortcut];
      if (target) {
        const selected = this.sel === target.m.key && ui.focused(target.id);
        ui.focusId = target.id;
        ui.focusSource = 'keys';
        ui.fired = true;
        if (!held) {
          this.sel = target.m.key;
          if (selected) act = { th: target };
        }
        sfx(selected && !held ? 'select' : 'ui');
      }
    }
    const chosen = () => things.find((th) => th.m.key === this.sel) || null;
    let cur = chosen();
    if (!cur) this.sel = null;
    if (this.tab === SELL) this.captions(ctx, lay);
    // The pane before the rows: whether it showed the chosen row whole decides what a press on
    // that row does this frame. A reveal plays in its place.
    let whole = !this.reveal && this.showPane(ctx, loot, lay.pane, cur);
    const purse = g.purse();
    for (const th of things) {
      const selected = th.m.key === this.sel;
      const r = th.cell
        ? itemCell(ctx, ui, th.id, th.rect, th.m, { selected, held })
        : drawRow(ctx, ui, th.id, th.rect, th.m, { selected, held, armed: selected && this.armed === 'shop_primary', purse });
      // A row in focus keeps Left and Right: by the kit's geometry either would land on a tab.
      // Right reaches TO STASH (below). SELL's cells keep nothing, the arrows walk their grid; but
      // the last cell of a row keeps Right, for nothing lies that way but a tab either.
      if (ui.focused(th.id)) {
        if (!th.cell) ui.take('left', 'right');
        else if (th.end) ui.take('right');
      }
      if (held) continue;
      if (r === 'select') this.sel = th.m.key;
      else if (r === 'act') act = { th };
    }
    // A press chose another thing: the pane shows it at once, over what it drew above.
    if (!this.reveal && chosen() !== cur) {
      cur = chosen();
      whole = this.showPane(ctx, loot, lay.pane, cur);
    }

    // The action bar. PRIMARY is the press on the chosen row, as a button; SECONDARY is TO STASH.
    // Both are drawn only for a chosen row and only where the layout has them (not the small one).
    // A row the pane could not show whole is not bought from here: PRIMARY reads DETAILS and
    // opens its sheet, and there is no SECONDARY.
    const row = cur && !cur.cell && !cur.m.sold ? cur.m : null;
    const direct = !!lay.primary && whole;
    const first = row && row.primary ? lay.primary : null;
    const second = direct && row && row.secondary ? lay.secondary : null;
    if (keys && second && input.pressed('right') && things.some((th) => !th.cell && ui.focused(th.id))) ui.focusId = 'shop_secondary';
    if (first) {
      const [x, y, w, h] = first, a = row.primary;
      const label = !direct ? 'DETAILS' : this.armed === 'shop_primary' ? sure(barLabel(row, a), w - 12) : barLabel(row, a);
      const o = { held, disabled: direct && (a.disabled ?? row.disabled), color: '#fee761', pointer: false };
      if (button(ctx, ui, 'shop_primary', x, y, w, h, fitText(label, w - 12), o)) act = { th: cur };
    }
    if (second) {
      const [x, y, w, h] = second, a = row.secondary;
      const label = this.armed === 'shop_secondary' ? sure(barLabel(row, a), w - 12) : barLabel(row, a);
      const o = { held, disabled: a.disabled ?? row.disabled, pointer: false };
      if (button(ctx, ui, 'shop_secondary', x, y, w, h, fitText(label, w - 12), o)) act = { th: cur, second: true };
    }
    // PRIMARY and SECONDARY keep Up and Left: either goes back to the chosen row.
    if ((first && ui.focused('shop_primary')) || (second && ui.focused('shop_secondary'))) {
      ui.take('up', 'left');
      if (keys && (input.pressed('up') || input.pressed('left'))) ui.focusId = cur.id;
    }
    const [lx, ly, lw, lh] = lay.leave, bye = this.armed === 'shop_leave' ? 'LEAVE?' : 'LEAVE';
    if (button(ctx, ui, 'shop_leave', lx, ly, lw, lh, bye, { held, color: CAPTION, pointer: false })) leave = this.pressLeave(ui);

    // Held, all of it stands under a veil, from the tabs down; a reveal plays bright over that.
    if (held) {
      const top = lay.tabs[0][1] - 1;
      ctx.fillStyle = VEIL;
      ctx.fillRect(px + 2, top, pw - 4, py + ph - 2 - top);
    }
    let shown = false;
    if (this.reveal) {
      // The reveal itself drops a press that comes in its first moments (Reveal.skip).
      if (pressed) this.reveal.skip();
      shown = this.reveal.draw(ctx, lay.reveal, dt) === 'done';
    }

    // The focus on a button that is drawn no more (its row sold, its pane cut short): back on the
    // chosen thing, or on the tab, and not wherever the kit's first item is.
    if (!ui.items.some((it) => it.id === ui.focusId)) ui.focusId = cur ? cur.id : 'shop_tab' + this.tab;
    // The choice follows the focus when the keys or a pad moved it onto a row or cell, which is a
    // focus that changes inside UI.end; a pointer chooses only by a press (hover moves the kit's
    // rim and no more). It stays while the focus is on a button or a tab, and in a frame that
    // also pressed something: that press is for the thing as it was chosen.
    const was = ui.focusId;
    // Down from the tab row on SELL is the shop's own: onto the first WORN cell, moved here as the
    // kit moves a focus (at the frame's end, with its tick, never under a lock), so the choice
    // follows it below. Left to the kit's geometry it lands wherever a cell stands nearest under
    // the tab in focus, which is not where the rows begin.
    if (this.tab === SELL && things.length && TABS.some((name, i) => ui.focused('shop_tab' + i))) {
      ui.take('down');
      if (ui.lockT <= 0 && input.pressed('down')) {
        ui.focusId = things[0].id;
        ui.focusSource = 'keys';
        sfx('ui');
      }
    }
    ui.end();
    if (!held && !act && ui.focusId !== was && ui.focusSource === 'keys') {
      const to = things.find((th) => th.id === ui.focusId);
      if (to) this.sel = to.m.key;
    }
    this.settle(ui);

    if (leave) return this.close();
    if (shown) this.unwrapped(ui);
    else if (act) {
      if (act.second) this.take(ui, act.th, act.th.m.secondary, 'shop_secondary');
      else this.activate(ui, act.th, direct);
    }
    return null;
  }

  // What the current tab holds, each thing with the ui item it is and its place: Loot's rows down
  // the list (BUY, GAMBLE, SERVICES), or for SELL its cells: his eight slots, the stash's twelve
  // (two rows of six) and the undecided finds that fit, each under the id 'shop_' + its key.
  things(loot, lay) {
    if (this.tab !== SELL) {
      const rows = loot.rows(LISTS[this.tab]).slice(0, lay.rows.length);
      return rows.map((m, i) => ({ id: 'shop_row' + i, rect: lay.rows[i], m, cell: false }));
    }
    const cells = loot.cells(), out = [];
    // end: the last cell of its row (draw: it keeps Right).
    const put = (list, rects, ends) => rects.forEach((rect, i) => {
      const m = list[i];
      if (m) out.push({ id: 'shop_' + m.key, rect, m, cell: true, end: ends.includes(i) });
    });
    put(cells.worn, lay.worn, [lay.worn.length - 1]);
    put(cells.stash, lay.stash, [5, lay.stash.length - 1]);
    put(cells.finds, lay.finds, [lay.finds.length - 1]);
    return out;
  }

  // SELL's captions: WORN, STASH (over both its rows) and FINDS, above their rows or in the room
  // left of them as the layout has it (lay.captions); with no find yet the FINDS row says so, and
  // the finds that do not fit are counted (+N) after the last one shown.
  captions(ctx, lay) {
    const mid = (lay.cs - 7) >> 1, above = lay.captions === 'above';
    const caption = (text, [x, y]) => drawText(ctx, text, above ? x : x - 38, above ? y - 10 : y + mid, { color: CAPTION });
    caption('WORN', lay.worn[0]);
    caption(above ? 'INVENTORY' : 'STORED', lay.stash[0]);
    caption('FINDS', lay.findsAt);
    if (!lay.finds.length) drawText(ctx, 'None yet', lay.findsAt[0], lay.findsAt[1] + mid, { color: FAINT });
    const last = lay.finds[lay.finds.length - 1];
    if (last && lay.more > 0) drawText(ctx, '+' + lay.more, last[0] + lay.cs + 3, last[1] + mid, { color: CAPTION });
  }

  // The pane: the chosen thing from its own model, in its well. True when every line that must be
  // read before gold moves was drawn uncut (itemPane): only then is a row bought straight from the
  // list. Two things take the pane's last line, the item's own lines standing over it:
  // - on SELL, what Nanni pays for the piece (its cell's price);
  // - with gold milestones reading gold in hand (LOOT.grossGold off), the milestone a purchase
  //   would cost (Loot.goldWarning; never with it on).
  showPane(ctx, loot, rect, cur) {
    well(ctx, rect);
    if (!cur || !cur.m.pane) {
      note(ctx, rect, cur ? 'Empty.' : hint(this.tab !== SELL));
      return false;
    }
    const pays = cur.cell ? cur.m.price : null;
    const mark = cur.cell || cur.m.disabled ? null : loot.goldWarning(cur.m.price);
    if (pays == null && !mark) return itemPane(ctx, rect, cur.m.pane);
    const [x, y, w, h] = rect, foot = y + h - 10;
    if (mark) drawText(ctx, fitText(`Costs you ${mark.name} (${mark.at} gold).`, w - 8), x + 4, foot, { color: AMBER });
    else {
      drawText(ctx, 'Nanni pays', x + 4, foot, { color: CAPTION });
      priceTag(ctx, pays, x + w - 4, foot, false, 'right');
    }
    return itemPane(ctx, [x, y, w, h - 10], cur.m.pane);
  }

  // Nanni's word on an action stands SAID seconds, then his greeting is back. The visit holds it
  // for nanniHead to draw, and Loot leaves the timing to the screen (it sets saidAt to 0 with
  // every word, the same one twice too): the time is the shop's own, for the run's clocks stand
  // still under it.
  speak() {
    const v = this.visit;
    if (v.said !== this.heard || v.saidAt !== this.heardAt) {
      this.heard = v.said;
      this.heardAt = v.saidAt = this.t;
    } else if (v.said && this.t - v.saidAt >= SAID) v.said = this.heard = null;
  }

  // A word the screen gives Nanni itself, left for speak to time as Loot's are.
  tell(text) {
    if (!text) return;
    this.visit.said = text;
    this.visit.saidAt = 0;
  }

  // Another tab is current. The focus goes to its button and nothing is chosen there.
  setTab(ui, i) {
    this.tab = i;
    this.sel = null;
    this.armed = null;
    ui.focusId = 'shop_tab' + i;
  }

  // A button armed by its first press reads SURE? (LEAVE?) and a moment passes with no input; the
  // next press on it acts. It disarms as soon as the focus or the choice moves.
  arm(ui, id) {
    this.armed = id;
    this.armFocus = ui.focusId;
    this.armSel = this.sel;
    ui.lock(0.35);
  }

  settle(ui) {
    if (this.armed && (ui.focusId !== this.armFocus || this.sel !== this.armSel)) this.armed = null;
  }

  armedOn(ui, id) {
    this.settle(ui);
    return this.armed === id;
  }

  // A press on LEAVE, or back: true when it leaves. The first only arms it and Nanni says his
  // goodbye, so neither a rhythm press of Escape after the hold nor a stray tap ends the one visit.
  pressLeave(ui) {
    if (this.armedOn(ui, 'shop_leave')) return true;
    this.arm(ui, 'shop_leave');
    this.tell(say('leave'));
    return false;
  }

  // The shop closes; its stock stays with the physical stall until it moves on.
  close() {
    this.g.loot.closeShop();
    this.g.state = this.g.playState;
    sfx('back');
    return 'close';
  }

  // The chosen row or cell pressed again (PRIMARY is the same press). A cell, and a row whose
  // lines the pane could not show whole, open the item's sheet, where its actions are; a row
  // shown whole acts at once.
  activate(ui, th, direct) {
    if (th.cell ? th.m.empty || !th.m.ref : th.m.sold) return; // an empty cell, a ware already sold: nothing to open
    if (th.cell || !direct) {
      this.armed = null;
      this.from = th.id;
      this.sheet = new ItemSheet(ui, this.g.loot, th.m.ref, { shop: true });
    } else this.take(ui, th, th.m.primary, 'shop_primary');
  }

  // One of a row's two actions, through Loot's one door. One that asks to be confirmed (a piece
  // bought over a worn one: REPLACE) is armed by its first press and done by the second. A row he
  // cannot take is not armed: Loot refuses it at once, and the reason is Nanni's word.
  take(ui, th, action, id) {
    if (!action) return;
    if (!th.m.disabled && action.confirm && !this.armedOn(ui, id)) {
      this.arm(ui, id);
      return;
    }
    this.armed = null;
    this.from = th.id;
    this.answer(ui, action.id, this.g.loot.act(th.m.ref, action.id));
  }

  // What Loot answered to an action, made here or on a sheet: Nanni's word on it (a refusal's
  // reason is his word too), a moment's lock after a purchase, and a gamble's reveal. True when
  // the action was done.
  answer(ui, did, r) {
    this.tell(r.said || r.why);
    if (!r.ok) return false;
    ui.lock(0.15);
    if (did === 'gamble' && r.item) this.unwrap(r.item);
    return true;
  }

  // A gamble is bought: it is paid for and in the stash already, and the reveal tells what it
  // held (ui/loot-ui.js Reveal), drawn where the layout says. Nanni gives nothing away meanwhile.
  unwrap(item) {
    this.prize = item;
    this.reveal = new Reveal(item, this.g.settings.softFlash === true);
    this.tell(say('bundle'));
  }

  // The reveal has played out: Nanni's word on what it was, and the piece's own sheet as it lies in
  // the stash (WEAR, SELL, KEEP), its focus on BACK under the hold's lock, so a key mashed through
  // the reveal lands on nothing and then on BACK, which keeps the piece in the stash. A click or a
  // tap left where GAMBLE was pressed goes to whatever button of the sheet stands there instead
  // (WEAR, SELL), so on this sheet every act but KEEP asks twice (`sure`): that press only arms it.
  unwrapped(ui) {
    this.reveal = null;
    this.tell(say(RARITIES[this.prize.rarity].id));
    const ref = { stash: this.g.kit.stash.indexOf(this.prize) };
    this.sheet = new ItemSheet(ui, this.g.loot, ref, { shop: true, lock: LOOT.hold, sure: true });
  }

  // A sheet answered: BACK, or what an action came to. A refused action leaves it up, where
  // Loot.sheet has greyed it and says why. Otherwise it is dropped, the focus back on the row or
  // cell it came from, a moment locked so the press that closed it presses nothing under it.
  sheetDone(ui, r) {
    if (r !== 'close') {
      if (!this.answer(ui, r.did, r)) return;
      if (this.tab === SELL) this.sel = null; // what the cell held is sold, worn or in the stash now
    }
    this.sheet = null;
    ui.focus(this.from);
    ui.lock(0.2);
  }
}
