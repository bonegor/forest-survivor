import { input, padKey } from '../engine/input.js';
import { view } from '../engine/view.js';
import { SPR } from '../engine/sprites.js';
import { clamp } from '../engine/util.js';
import { panel, button, dim, drawRich, drawText, wrapText, fitText } from './ui.js';

// A bag's cells (opts.cells) sit 14 in from each side, as the text does.
const GAP = 2;

// A 1-pixel frame round a box.
function frame(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y + 1, 1, h - 2);
  ctx.fillRect(x + w - 1, y + 1, 1, h - 2);
}

// A readable inspection/confirmation panel. Long details scroll instead of disappearing.
// opts.compact: no blank row after each line. opts.cells: a grid of item cells above the text,
// each { id, icon (a sprite), color (its frame), mark (a letter at its corner), dim (its icon
// faint), disabled, inert (an empty space: a frame and no control), lines (shown above the notes
// while it has the focus) }, chosen as its id; opts.cols: the most a row.
export class MenuDialog {
  constructor(title, lines, actions = [], opts = {}) {
    this.touchLayout = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    this.title = title;
    this.lines = lines;
    this.actions = actions;
    this.closeLabel = opts.closeLabel || 'BACK';
    this.scroll = 0;
    this.tight = !!opts.tight; // an item's sheet (ui/loot-ui.js): no empty row after an entry, and nearer the top
    this.cells = opts.cells || null;
    this.compact = this.tight || !!opts.compact || !!this.cells;
    this.cols = opts.cols || 8;
    this.cell = null;
  }

  draw(ctx, ui, W, H, dt) {
    dim(ctx, W, H, 0.78);
    const w = Math.min(360, W - 20), x = Math.round((W - w) / 2), cells = this.cells;
    const wrap = list => list.flatMap(line => {
      const l = typeof line === 'string' ? { text: line } : line;
      const out = wrapText(l.text || ' ', w - 48).map(text => ({ text, color: l.color || '#c0cbdc' }));
      return this.compact ? out : out.concat([{ text: '', color: '' }]);
    });
    let content = 0, cols = 0, gridH = 0;
    // Keep eight equipment slots together on the narrowest screens. A lone
    // shield on a second row would leave no room to read or scroll its stats.
    const size = clamp(Math.floor((w - 28 + GAP) / this.cols) - GAP, 18, 22);
    if (cells) {
      // The cell in focus (the one asked for, else last frame's) shows its lines above the notes.
      const want = ui.pending !== undefined ? ui.pending : ui.focusId;
      const hit = cells.find(c => !c.inert && want === 'detail_' + c.id);
      if (hit && hit !== this.cell) {
        this.cell = hit;
        this.scroll = 0;
      }
      this.cell ||= cells.find(c => !c.inert) || null;
      // As tall as its tallest cell needs, so the panel and its grid hold still as the focus moves.
      if (this.tallW !== w) {
        this.tallW = w;
        this.tall = Math.max(0, ...cells.map(c => c.lines ? wrap(c.lines).length + 1 : 0)) + wrap(this.lines).length;
      }
      content = this.tall * 10;
      cols = Math.max(1, Math.min(this.cols, Math.floor((w - 28 + GAP) / (size + GAP))));
      gridH = Math.ceil(cells.length / cols) * (size + GAP) + 3;
    }
    const rows = wrap(this.cell ? [...(this.cell.lines || []), ' ', ...this.lines] : this.lines);
    if (!cells) content = rows.length * 10;
    const actions = [...this.actions, { id: 'close', label: this.closeLabel }];
    const minStep = actions.length >= 4 && H < 250 ? 18 : 21;
    let actionStep = minStep;
    if (this.touchLayout) {
      // A phone held sideways can still have space for two finger-sized choices.
      // Grow short confirmations into the spare room, keeping all the text visible.
      const fit = Math.floor((H - gridH - content - 78) / actions.length);
      const thumb = Math.round(40 * view.dpr / view.S) + minStep - 16;
      const reading = Math.min(37, Math.floor(H / 15), Math.floor((H - gridH - 110) / actions.length));
      actionStep = Math.max(minStep, reading, Math.min(thumb, fit));
    }
    // Keep room for two separate scroll buttons even above a full set of actions.
    // On the shortest screens use the spare space above the panel before reducing its padding.
    const actionH = actions.length * actionStep;
    const tight = this.tight || H - 44 - gridH - 22 - actionH - 12 < 32;
    const foot = actionH + (H - 20 - gridH - 22 - actionH - 12 < 32 ? 8 : 12);
    // A tall one leaves the top 38 clear: its plate reaches 12 above it, and centred it would cover
    // the screen's own title (header(), rows 7-25) with the title's ends showing either side. Short
    // ones stay centred.
    const h = Math.min(H - (tight ? 20 : 44), Math.max(120, content + gridH + foot + 22));
    const y = Math.max(tight ? 14 : 38, Math.round((H - h) / 2)), grid = y + 14, top = grid + gridH, room = h - foot - 22 - gridH;
    // Keep a full line in common between pages, with no fractional line at
    // the foot. A sheet just a few pixels too tall still uses all its room.
    // The final paragraph gap pads the panel. Never offer a scroll to an
    // empty row when the last word already fits.
    if (!this.compact && rows.at(-1)?.text === '') rows.pop();
    const visible = room >= 10 && rows.length * 10 - room >= 10 ? Math.floor(room / 10) * 10 : room;
    const most = Math.max(0, rows.length * 10 - visible);
    ui.begin(dt);
    const mouse = input.mouse;
    // Shoulder buttons turn the page without leaving the selected item or
    // moving focus to an action. The menu's tabs are behind this dialog.
    const page = ui.lockT > 0 || !most ? 0 :
      Number(input.pressed('pageDown') || input.pressed('tabR')) - Number(input.pressed('pageUp') || input.pressed('tabL'));
    this.scroll = clamp(this.scroll + Math.sign(mouse.wheel || 0) * 30 + page * Math.max(10, visible - 10), 0, most);
    if (most && mouse.down && !this.drag && mouse.x >= x && mouse.x < x + w - 24 && mouse.y >= top && mouse.y < top + room) {
      this.drag = { y: mouse.y, scroll: this.scroll, moved: false };
    }
    if (this.drag) {
      const dy = mouse.y - this.drag.y;
      if (Math.abs(dy) > 3) this.drag.moved = true;
      if (this.drag.moved) this.scroll = clamp(this.drag.scroll - dy, 0, most);
      if (!mouse.down) {
        if (this.drag.moved) mouse.clicked = false;
        this.drag = null;
      }
    }
    panel(ctx, x, y, w, h, { title: this.title, fill: '#15131f', rivets: false });
    ctx.save();ctx.beginPath();ctx.rect(x + 8, top, w - 16, visible);ctx.clip();
    const end = Math.min(rows.length, Math.ceil((this.scroll + visible) / 10));
    for (let i = Math.floor(this.scroll / 10); i < end; i++) {
      drawRich(ctx, rows[i].text, x + 14, top + i * 10 - this.scroll, { color: rows[i].color, hi: '#fee761' });
    }
    ctx.restore();
    if (most) {
      const pad = input.device === 'pad' && room >= 72, cx = x + w - 15;
      if (pad) {
        drawText(ctx, padKey('LB'), cx, top + 16, { align: 'center', color: '#c0cbdc' });
        drawText(ctx, padKey('RB'), cx, top + room - 25, { align: 'center', color: '#c0cbdc' });
      }
      const inset = pad ? 27 : 17, track = room - 2 * inset - 1;
      if (track >= 12) {
        const thumb = Math.max(5, Math.round(track * visible / (visible + most)));
        ctx.fillStyle = '#3a4466';
        ctx.fillRect(cx - 1, top + inset, 2, track);
        ctx.fillStyle = '#8b9bb4';
        ctx.fillRect(cx - 1, top + inset + Math.round((track - thumb) * this.scroll / most), 2, thumb);
      }
      if (button(ctx, ui, 'detail_up', x + w - 24, top, 18, 14, '↑', { pointer: false, disabled: this.scroll === 0 })) this.scroll = Math.max(0, this.scroll - 40);
      if (button(ctx, ui, 'detail_down', x + w - 24, top + room - 15, 18, 14, '↓', { pointer: false, disabled: this.scroll === most })) this.scroll = Math.min(most, this.scroll + 40);
    }
    let result = null;
    if (cells) {
      const gx = x + Math.round((w - (cols * (size + GAP) - GAP)) / 2);
      cells.forEach((c, i) => {
        const cx = gx + (i % cols) * (size + GAP), cy = grid + Math.floor(i / cols) * (size + GAP);
        if (!c.inert && ui.item('detail_' + c.id, cx, cy, size, size, { disabled: c.disabled })) result = c.id;
        // In focus: lit inside and a pulsing rim round its own colour, as a button's; a rim alone
        // would read as a Legendary's gold frame.
        const on = !c.inert && ui.focused('detail_' + c.id);
        ctx.fillStyle = on ? '#3a3448' : '#201e2b';
        ctx.fillRect(cx, cy, size, size);
        if (c.inert) return frame(ctx, cx, cy, size, size, '#262b44');
        frame(ctx, cx, cy, size, size, c.color || '#3a4466');
        if (on) frame(ctx, cx - 1, cy - 1, size + 2, size + 2, Math.sin(ui.t * 6) > 0 ? '#ffffff' : '#fee761');
        const img = SPR[c.icon]?.frames[0].c;
        if (img) {
          if (c.dim) ctx.globalAlpha = 0.3;
          ctx.drawImage(img, cx + Math.floor((size - img.width) / 2), cy + Math.floor((size - img.height) / 2));
          ctx.globalAlpha = 1;
        }
        if (c.mark) drawText(ctx, c.mark, cx + size - 7, cy + 2, { color: '#63b8ff' });
      });
    }
    actions.forEach((a, i) => {
      if (button(ctx, ui, 'detail_' + a.id, x + 14, y + h - foot + i * actionStep + 3, w - 28, 16 + actionStep - minStep, fitText(a.label, w - 38), { disabled: a.disabled, color: a.color || (i === 0 && this.actions.length ? '#fee761' : '#c0cbdc') })) result = a.id;
    });
    ui.end();
    if (input.pressed('back')) result = 'close';
    return result;
  }
}
