import { input } from '../engine/input.js';
import { SPR } from '../engine/sprites.js';
import { clamp } from '../engine/util.js';
import { panel, button, dim, drawRich, drawText, wrapText } from './ui.js';

// A bag's cells (opts.cells): CELL square, GAP apart, the grid held 14 in from each side as the text is.
const CELL = 22, GAP = 2;

// A 1-pixel frame round a box.
function frame(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y + 1, 1, h - 2);
  ctx.fillRect(x + w - 1, y + 1, 1, h - 2);
}

// A readable inspection/confirmation panel. Long details scroll instead of disappearing.
// opts.compact: no blank row after each line. opts.cells: a grid of item cells above the text (the
// review of 22 November 2026, MX-8), each { id, icon (a sprite), color (its frame), mark (a letter at
// its corner), dim (its icon faint), disabled, inert (an empty space: a frame and no control), lines
// (shown above the notes while it has the focus) }, chosen as its id; opts.cols: the most a row.
export class MenuDialog {
  constructor(title, lines, actions = [], opts = {}) {
    this.title = title;
    this.lines = lines;
    this.actions = actions;
    this.scroll = 0;
    this.cells = opts.cells || null;
    this.compact = !!opts.compact || !!this.cells;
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
      cols = Math.max(1, Math.min(this.cols, Math.floor((w - 28 + GAP) / (CELL + GAP))));
      gridH = Math.ceil(cells.length / cols) * (CELL + GAP) + 3;
    }
    const rows = wrap(this.cell ? [...(this.cell.lines || []), ' ', ...this.lines] : this.lines);
    if (!cells) content = rows.length * 10;
    const actions = [...this.actions, { id: 'close', label: 'BACK' }];
    const foot = actions.length * 21 + 12;
    // A tall one leaves the top 38 clear: its plate reaches 12 above it, and centred it covered the
    // screen's own title (header(), rows 7-25) with the title's ends showing either side. Short
    // ones stay centred.
    const h = Math.min(H - 44, Math.max(120, content + gridH + foot + 22));
    const y = Math.max(38, Math.round((H - h) / 2)), grid = y + 14, top = grid + gridH, room = h - foot - 22 - gridH;
    const most = Math.max(0, rows.length * 10 - room);
    this.scroll = clamp(this.scroll + Math.sign(input.mouse.wheel || 0) * 30, 0, most);
    panel(ctx, x, y, w, h, { title: this.title, fill: '#15131f', rivets: false });
    ctx.save();ctx.beginPath();ctx.rect(x + 8, top, w - 16, room);ctx.clip();
    rows.forEach((r, i) => drawRich(ctx, r.text, x + 14, top + i * 10 - this.scroll, { color: r.color, hi: '#fee761' }));
    ctx.restore();
    ui.begin(dt);
    if (most) {
      if (button(ctx, ui, 'detail_up', x + w - 24, top, 18, 14, '↑')) this.scroll = Math.max(0, this.scroll - 40);
      if (button(ctx, ui, 'detail_down', x + w - 24, top + room - 15, 18, 14, '↓')) this.scroll = Math.min(most, this.scroll + 40);
    }
    let result = null;
    if (cells) {
      const gx = x + Math.round((w - (cols * (CELL + GAP) - GAP)) / 2);
      cells.forEach((c, i) => {
        const cx = gx + (i % cols) * (CELL + GAP), cy = grid + Math.floor(i / cols) * (CELL + GAP);
        if (!c.inert && ui.item('detail_' + c.id, cx, cy, CELL, CELL, { disabled: c.disabled })) result = c.id;
        // In focus: lit inside and a pulsing rim round its own colour, as a button's; a rim alone read
        // as a Legendary's gold frame.
        const on = !c.inert && ui.focused('detail_' + c.id);
        ctx.fillStyle = on ? '#3a3448' : '#201e2b';
        ctx.fillRect(cx, cy, CELL, CELL);
        if (c.inert) return frame(ctx, cx, cy, CELL, CELL, '#262b44');
        frame(ctx, cx, cy, CELL, CELL, c.color || '#3a4466');
        if (on) frame(ctx, cx - 1, cy - 1, CELL + 2, CELL + 2, Math.sin(ui.t * 6) > 0 ? '#ffffff' : '#fee761');
        const img = SPR[c.icon]?.frames[0].c;
        if (img) {
          if (c.dim) ctx.globalAlpha = 0.3;
          ctx.drawImage(img, cx + Math.floor((CELL - img.width) / 2), cy + Math.floor((CELL - img.height) / 2));
          ctx.globalAlpha = 1;
        }
        if (c.mark) drawText(ctx, c.mark, cx + CELL - 7, cy + 2, { color: '#63b8ff' });
      });
    }
    actions.forEach((a, i) => {
      if (button(ctx, ui, 'detail_' + a.id, x + 14, y + h - foot + i * 21 + 3, w - 28, 16, a.label, { disabled: a.disabled, color: a.color || (i === 0 && this.actions.length ? '#fee761' : '#c0cbdc') })) result = a.id;
    });
    ui.end();
    if (input.pressed('back')) result = 'close';
    return result;
  }
}
