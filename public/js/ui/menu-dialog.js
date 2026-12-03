import { input } from '../engine/input.js';
import { clamp } from '../engine/util.js';
import { panel, button, dim, drawRich, wrapText } from './ui.js';

// A readable inspection/confirmation panel. Long details scroll instead of disappearing.
export class MenuDialog {
  constructor(title, lines, actions = [], o = {}) {
    this.title = title;
    this.lines = lines;
    this.actions = actions;
    this.scroll = 0;
    this.tight = !!o.tight; // an item's sheet (ui/loot-ui.js): no empty row after an entry, and nearer the top
  }

  draw(ctx, ui, W, H, dt) {
    dim(ctx, W, H, 0.78);
    const w = Math.min(360, W - 20), x = Math.round((W - w) / 2);
    const rows = this.lines.flatMap(line => {
      const l = typeof line === 'string' ? { text: line } : line;
      return wrapText(l.text || ' ', w - 48).map(text => ({ text, color: l.color || '#c0cbdc' })).concat(this.tight ? [] : [{ text: '', color: '' }]);
    });
    const actions = [...this.actions, { id: 'close', label: 'BACK' }];
    const actionStep = actions.length >= 4 && H < 250 ? 18 : 21;
    const foot = actions.length * actionStep + 12;
    // A tall one leaves the top 38 clear: its plate reaches 12 above it, and centred it covered the
    // screen's own title (header(), rows 7-25) with the title's ends showing either side. Short
    // ones stay centred. A tight one has no screen drawn under it, so no title to keep clear: it
    // goes up to 14 from the top and takes the room for its lines.
    const h = Math.min(H - (this.tight ? 20 : 44), Math.max(120, rows.length * 10 + foot + 22));
    const y = Math.max(this.tight ? 14 : 38, Math.round((H - h) / 2)), top = y + 14, room = h - foot - 22;
    const most = Math.max(0, rows.length * 10 - room);
    ui.begin(dt);
    const mouse = input.mouse;
    const page = ui.lockT > 0 ? 0 : Number(input.pressed('pageDown')) - Number(input.pressed('pageUp'));
    this.scroll = clamp(this.scroll + Math.sign(mouse.wheel || 0) * 30 + page * Math.max(10, room - 10), 0, most);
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
    ctx.save();ctx.beginPath();ctx.rect(x + 8, top, w - 16, room);ctx.clip();
    rows.forEach((r, i) => drawRich(ctx, r.text, x + 14, top + i * 10 - this.scroll, { color: r.color, hi: '#fee761' }));
    ctx.restore();
    if (most) {
      if (button(ctx, ui, 'detail_up', x + w - 24, top, 18, 14, '↑', { disabled: this.scroll === 0 })) this.scroll = Math.max(0, this.scroll - 40);
      if (button(ctx, ui, 'detail_down', x + w - 24, top + room - 15, 18, 14, '↓', { disabled: this.scroll === most })) this.scroll = Math.min(most, this.scroll + 40);
    }
    let result = null;
    actions.forEach((a, i) => {
      if (button(ctx, ui, 'detail_' + a.id, x + 14, y + h - foot + i * actionStep + 3, w - 28, 16, a.label, { disabled: a.disabled, color: a.color || (i === 0 && this.actions.length ? '#fee761' : '#c0cbdc') })) result = a.id;
    });
    ui.end();
    if (input.pressed('back')) result = 'close';
    return result;
  }
}
