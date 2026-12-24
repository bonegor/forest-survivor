// The village's panels (ui/village.js opens them): Nanni's shop (BUY his shelf, SELL what the hero
// wears and what the stash holds, UPGRADES for permanent ranks), Kessa Knucklebones' table (GAMBLE a wrapped kind) and the stash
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
//   twice because it opens by itself mid-fight), and I closes the chest's; for the panel's first
//   LEAVE_HOLD seconds a press on LEAVE only takes the focus;
// - Space, E and Q do nothing (the village reads select, never confirm).

import { input, padKey } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { view } from '../engine/view.js';
import { SPR, idleFrame } from '../engine/sprites.js';
import { heroLook } from '../data/heroes.js';
import { HeroStage } from '../game/hero-stage.js';
import { MAX_STASH, gearRevision, metaBonuses } from '../shared/profile.js';
import { UI, panel, button, drawText, fitText, textWidth } from './ui.js';
import { SCENE, trialScene, sceneHero } from './scenes.js';
import { STAT_ICONS, equippedStats } from './gear-preview.js';
import { villageLayout } from './village-layout.js';
import {
  itemCell, drawRow, itemPane, paneWell, paneNote, panelHead, tabStep, armedLabel, Reveal, ItemSheet,
} from './loot-ui.js';
import { LEGENDARY, sameItem } from '../shared/items.js';
import { say as nanni } from '../data/nanni.js';
import { say as kessa } from '../data/kessa.js';

// Each panel: the name its header gives, the face drawn beside it, and its tabs ([label, the tab
// VillageTrade.cells knows]).
const WHO = {
  nanni: { name: 'NANNI', face: 'i_nanni', tabs: [['BUY', 'buy'], ['SELL', 'sell'], ['UPGRADES', 'upgrades']] },
  kessa: { name: 'KESSA', face: 'i_kessa', tabs: [['GAMBLE', 'gamble']] },
  stash: { name: 'INVENTORY', face: 'i_pack', tabs: [['ITEMS', 'stash']] },
};
const TRADE_TIPS = {
  buy: 'Compare the price and stats before you buy. Purchased gear can go straight into your inventory.',
  sell: 'Trade worn or stored gear for gold. Selling worn gear removes its bonuses.',
  upgrades: 'Buy ranks for {all heroes}. These bonuses last between runs.',
  gamble: 'Pay the listed price for a random item of the chosen type. It goes to your shared inventory.',
  stash: 'All heroes share these items. Each hero keeps their own worn gear.',
  upgrade: 'Buy one permanent rank. The same rank appears in the {Armory}.',
  wear: 'Buy and equip this item now. Any piece it replaces goes to your shared inventory.',
  wearFrom: 'Wear this on the current hero and return any replaced item to your inventory.',
  put: 'Remove this item and share it with other heroes. Its bonuses stop until it is worn again.',
  identify: 'Spend gold to reveal the hidden bonuses. The price rises with each identification.',
};

const SAID = 2.5; // s a word on an action stands before the greeting is back
const PRIZE_LOCK = 0.5; // s the sheet after a reveal holds its buttons, so a press mashed through the reveal lands on nothing
// s LEAVE holds a press after the panel opens: a stop's button tapped twice opens the panel with the
// first tap, and on a phone held upright LEAVE stands where that button was, under the second.
const LEAVE_HOLD = 0.6;
const CAPTION = '#8b9bb4', AMBER = '#feae34', GOLD = '#fee761';
const VEIL = 'rgba(8,6,16,0.45)', SAVING = 'rgba(8,6,16,0.6)';

// What the pane says while nothing is chosen: how a cell is read and taken with the device in hand.
const HINT = {
  touch: 'Tap an item to read it. Tap it again to choose what to do.',
  mouse: 'Click an item to read it. Click it again to choose what to do.',
  kb: 'Arrows pick an item. Enter chooses what to do with it. Esc leaves.',
};
const hint = () => HINT[input.device] || `The stick picks an item. ${padKey('A')} chooses what to do with it.`;
// What it says instead while the hero wears nothing and the chest is empty: there is no item to
// pick, so where gear comes from.
const BARE = {
  sell: 'Nothing to sell yet. Crypt lords drop gear. Keep your finds after a run.',
  stash: 'No gear yet. Crypt lords drop it. Nanni and Kessa sell it.',
};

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

  // True to close (LEAVE, back or I at the chest), 'armory' to continue to the full catalogue.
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
    const startTab = this.tab;
    let rows = m.cells(this.who, this.tabName);
    const layout = () => villageLayout(W, H, input.device === 'touch', view.safe, rows.map((r) => r.length), this.def.tabs.length);
    let lay = layout();
    const [px, py, pw, ph] = lay.panel;
    panel(ctx, px, py, pw, ph);

    // Held while a reveal plays, as the shop holds it: every cell takes the focus and drops a
    // press; a press only skips the reveal. Busy, the stand-in UI holds everything.
    const held = !!this.reveal;
    const pressed = input.pressed('select') || input.mouse.clicked;
    kit.begin(dt);
    const keys = !held && !busy && kit.lockT <= 0;
    let leave = false, armory = false, open = null, act = null, toBar = false;
    const tabs = this.def.tabs;
    const onTab = tabs.some((_, i) => kit.focused('vp_tab' + i));
    if (onTab) kit.take('left', 'right');
    if (keys) {
      const step = tabStep(onTab);
      if (step && tabs[this.tab + step]) this.setTab(kit, this.tab + step);
      if (input.pressed('back') || (this.who === 'stash' && input.pressed('bag'))) leave = true;
    }
    lay.tabs.slice(0, tabs.length).forEach(([x, y, w, h], i) => {
      const on = i === this.tab;
      if (button(ctx, kit, 'vp_tab' + i, x, y, w, h, tabs[i][0], { group: 'vp_tabs', home: on, on, held, help: TRADE_TIPS[tabs[i][1]] }) && !on) this.setTab(kit, i);
    });

    // The panel and tab strip stay put. Switch the cells, prices and actions
    // together, including on the very frame a shoulder button changes tabs.
    if (this.tab !== startTab) {
      rows = m.cells(this.who, this.tabName);
      lay = layout();
    }
    this.head(ctx, lay);
    const shown = new Map(), flat = rows.flat();
    if (this.chooseRank && this.tabName === 'upgrades' && flat[0]?.ref?.upgrade) {
      this.sel = flat[0].key;
      this.chooseRank = false;
    }
    // Mark the displayed example without turning its first tap into an action.
    const preview = !this.sel && lay.list && (flat.find(cell => !cell.poor && !cell.sold && !cell.pane?.why)
      || flat.find(cell => !cell.sold && !cell.poor) || flat.find(cell => !cell.sold) || flat[0]);
    if (lay.list) paneWell(ctx, lay.body);
    flat.forEach((cell, i) => {
      const rect = lay.grid[i];
      if (!rect) return;
      const id = 'vp_' + cell.key;
      shown.set(id, cell);
      if (lay.list && i % 2 === 0) {
        ctx.fillStyle = '#1b2034';
        ctx.fillRect(rect[0] + 1, rect[1], rect[2] - 2, rect[3]);
      }
      const draw = lay.list ? drawRow : itemCell;
      const r = draw(ctx, kit, id, rect, cell, { selected: cell.key === this.sel, preview: cell === preview, held, purse: m.profile.gold });
      // A row of a list in focus keeps Left and Right, as the run's shop does: by the kit's geometry
      // either would land on a tab. Right reaches the action bar (below). The grids' cells keep
      // nothing: the arrows walk them.
      if (lay.list && kit.focused(id)) {
        kit.take('left', 'right');
        if (keys && input.pressed('right')) toBar = true;
      }
      if (held || busy) return;
      if (r === 'select') this.sel = cell.key;
      else if (r === 'act' && cell.ref && !cell.empty) open = id;
    });
    this.captions(ctx, lay, rows);
    if (lay.wearer) this.drawWearer(ctx, lay.wearer);
    if (this.sel && !shown.has('vp_' + this.sel)) this.sel = null;
    const cur = this.sel ? shown.get('vp_' + this.sel) : null;
    const inspect = cur || preview;
    if (this.armed && this.sel !== this.armSel) this.armed = null;

    // The pane, then the action bar of what it showed whole.
    paneWell(ctx, lay.pane);
    const sheet = inspect?.ref && !inspect.empty ? m.sheet(inspect.ref, { shop: this.tabName === 'sell' }) : null;
    let whole = false;
    if (!this.reveal) {
      if (sheet) whole = itemPane(ctx, lay.pane, sheet.pane, inspect);
      else paneNote(ctx, lay.pane, cur ? 'Empty.' : (!lay.list && flat.length && flat.every((c) => c.empty) && BARE[this.tabName]) || hint());
    }
    if (lay.primary && cur && sheet && !this.reveal) {
      const acts = sheet.actions.filter((a) => a.id !== 'keep');
      const bar = [[lay.primary, acts[0], 'vp_primary'], [lay.secondary, whole ? acts[1] : null, 'vp_secondary']];
      for (const [[x, y, w, h], a, id] of bar) {
        if (!a) continue;
        const label = !whole ? 'DETAILS' : this.armed === id ? armedLabel(a.label, w - 12) : a.label;
        const help = !whole ? 'Read the full item details and see your choices.' : a.why ||
          (a.id === 'stash' ? 'Buy this item for your shared inventory. Your worn gear stays on.' : TRADE_TIPS[a.id]);
        const o = { held, help, disabled: whole && a.disabled, color: id === 'vp_primary' ? GOLD : undefined, pointer: false };
        if (button(ctx, kit, id, x, y, w, h, fitText(label, w - 12), o)) act = { cell: cur, a: whole ? a : null, id };
      }
      if (this.armed && !kit.focused(this.armed)) this.armed = null;
    } else if (lay.primary && preview && !held) {
      const [x, y, w, h] = lay.primary;
      const label = input.device === 'touch' ? 'Tap a row for actions' : input.device === 'mouse' ? 'Click a row for actions' : 'Choose a row for actions';
      drawText(ctx, label, x + 3, y + ((h - 7) >> 1), { color: CAPTION });
    }
    // Right from a row: onto the chosen row's first action, where the bar shows one.
    if (toBar && kit.items.some((it) => it.id === 'vp_primary')) {
      kit.focusId = 'vp_primary';
      kit.focusSource = 'keys';
      sfx('ui');
    }
    if (this.tabName === 'upgrades' && lay.secondary && !this.reveal) {
      // The short shelf never hides the full catalogue or its refund action.
      if (button(ctx, kit, 'vp_armory', ...lay.secondary, 'FULL ARMORY', { held, pointer: false, help: 'Browse every upgrade, check unlocks or refund your ranks.' })) armory = true;
    }
    const [lx, ly, lw, lh] = lay.leave;
    if (button(ctx, kit, 'vp_leave', lx, ly, lw, lh, 'LEAVE', { held: held || this.t < LEAVE_HOLD, color: CAPTION, pointer: false, help: 'Close this panel and return to the village.' })) leave = true;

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
    if (armory) return 'armory';
    if (revealed) this.unwrapped(ui);
    else if (open) {
      this.armed = null;
      this.from = open;
      this.sheet = new ItemSheet(ui, m, shown.get(open).ref, { shop: this.tabName === 'sell' });
    } else if (act) this.press(ui, act);
    return false;
  }

  // The header (ui/loot-ui.js panelHead, as the run's shop draws Nanni's): the speaker's face and
  // name, the purse and the stash's count, and the speaker's words: the last action's while they
  // stand, else the greeting.
  head(ctx, lay) {
    const p = this.model.profile;
    panelHead(ctx, lay, {
      face: this.def.face, name: this.def.name, words: this.said ||
        (this.tabName === 'upgrades' ? 'Permanent for all heroes. Refund ranks at the Armory.' : this.greeting), purse: p.gold, stash: p.stash.length, key: this,
      capacity: this.who === 'stash',
    });
  }

  // WORN over the hero's slots and STASH over the stash's rows, above them or, in the small layout,
  // beside them, centred on the cells' height.
  captions(ctx, lay, rows) {
    if (rows.length < 2) return;
    const beside = lay.mode === 'small', mid = (lay.cs - 7) >> 1;
    ['WORN', beside ? 'STORED' : `STORED · ${this.model.profile.stash.length}/${MAX_STASH}`].forEach((text, i) => {
      const at = lay.caps[i];
      if (at) drawText(ctx, text, at[0], beside ? at[1] + mid : at[1], { color: CAPTION });
    });
  }

  // The chest is shared. Show who a piece goes to and how their starting stats
  // change after a trade. A highlighted piece alone never changes these figures.
  drawWearer(ctx, [x, y, w, h]) {
    const { profile, hero } = this.model, rev = gearRevision(profile, hero);
    if (this.wearer?.profile !== profile || this.wearer.hero !== hero || this.wearer.rev !== rev) {
      const stage = new HeroStage(hero, profile.gear[hero] || {}, metaBonuses(profile));
      this.wearer = { profile, hero, rev, stats: equippedStats(stage.player) };
    }
    const look = heroLook(hero), spr = SPR[look.sprite];
    const scale = h >= 96 && w >= 282 ? 2 : 1, sw = SCENE.w * scale, sh = SCENE.h * scale;
    const left = x + 3, top = y + ((h - sh) >> 1), cx = left + (sw >> 1);
    ctx.fillStyle = '#10131f';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#3a4466';
    ctx.fillRect(left - 1, top - 1, sw + 2, sh + 2);
    ctx.drawImage(trialScene('s15', true, 'forest'), left, top, sw, sh);
    const pose = idleFrame(spr, Math.floor(this.t * SPR[look.pose].fps));
    sceneHero(ctx, spr, pose, cx, y, y + h, top + sh - 2 * scale, scale, true);

    const tx = left + sw + 5, width = x + w - tx - 3;
    const two = h >= 76, step = Math.floor((width + 2) / (two ? 2 : 4));
    const ty = y + ((h - (two ? 68 : 40)) >> 1);
    const name = look.title + ' · LEVEL 1';
    drawText(ctx, textWidth(name) <= width ? name : look.title + ' · LV 1', tx, ty + 1, { color: GOLD });
    const icons = this.wearer.stats.every(([label, value], i) =>
      Math.max(textWidth(label), textWidth(String(value))) + SPR[STAT_ICONS[i]].frames[0].c.width + 9 <= step);
    this.wearer.stats.forEach(([label, value], i) => {
      const bx = tx + (two ? i % 2 : i) * step, by = ty + 13 + (two && i >= 2 ? 28 : 0);
      ctx.fillStyle = '#20253b';
      ctx.fillRect(bx, by, step - 2, 25);
      const title = textWidth(label) <= step - 7 ? label : ['HP', 'ARM', 'DMG', 'SPD'][i];
      drawText(ctx, title, bx + 3, by + 3, { color: '#afbdd2' });
      drawText(ctx, String(value), bx + 3, by + 14, { color: '#ead4aa' });
      const icon = SPR[STAT_ICONS[i]].frames[0].c;
      if (icons) {
        ctx.drawImage(icon, bx + step - icon.width - 4, by + ((24 - icon.height) >> 1));
      }
      ctx.fillStyle = look.color;
      ctx.fillRect(bx, by + 24, step - 2, 1);
    });
  }

  // Leave the previous deal's dialogue behind, so the new tab explains
  // itself immediately. A warning about an unsaved change stays visible.
  setTab(kit, i) {
    if (this.app.store.kept !== false) this.said = null;
    this.tab = i;
    this.chooseRank = this.tabName === 'upgrades';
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
    if (d.did === 'upgrade') {
      const u = this.model.ranks.find(u => u.id === d.ref.upgrade);
      sfx('forge');
      this.tell(this.app.store.kept === false ? 'This change could not be saved.' :
        `${u.name} rank ${d.ref.rank + 1} · ${u.desc} for all heroes.`);
      // A repeated press must never buy a second, more expensive rank.
      ui.focus(this.from);
      ui.lock(0.35);
    } else if (d.did === 'wear' || d.did === 'stash') {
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
