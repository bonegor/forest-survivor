// Context for buttons with a second decision or a lasting consequence.
// A tip is paint only. It never joins the focus order or catches a click.
import { input } from '../engine/input.js';
import { drawRich, stripMarkup, textWidth, wrapText } from '../engine/font.js';
import { clamp } from '../engine/util.js';
import { bevel } from './enamel.js';

export const MENU_HELP_DELAY = { mouse: 0.42, touch: 0.52, kb: 0.75, pad: 0.75 };
const inside = (it, p) => p.x >= it.x && p.x < it.x + it.w && p.y >= it.y && p.y < it.y + it.h;

// Try the space beside the button first. On a phone prefer the space
// above the finger. Never cover the target, and avoid its neighbours.
export function helpLayout(item, items, { W, H, safe }, touch) {
  const x0 = safe.left + 4, x1 = W - safe.right - 4, y0 = 5, y1 = H - safe.bottom - 5;
  const cx = item.x + item.w / 2, cy = item.y + item.h / 2;
  const gap = touch ? 10 : 6, minWidth = 88;
  let best = null, score = Infinity;
  for (const side of touch ? ['above', 'right', 'left', 'below'] : ['right', 'left', 'above', 'below']) {
    const horizontal = side === 'right' || side === 'left';
    const room = side === 'right' ? x1 - item.x - item.w - gap : side === 'left' ? item.x - x0 - gap : x1 - x0;
    if (room < minWidth) continue;
    // If this row has page arrows, also try wrapping inside the nearer arrow.
    let clear = room;
    if (horizontal) for (const other of items) {
      if (other.y >= item.y + item.h || other.y + other.h <= item.y) continue;
      const space = side === 'right' ? other.x - item.x - item.w : item.x - other.x - other.w;
      // Only the side facing the target needs space for a pointer or finger.
      if (space > 0) clear = Math.min(clear, space - gap - 4);
    }
    for (const width of clear >= minWidth && clear < Math.min(212, room) ? [room, clear] : [room]) {
      const lines = wrapText(item.help, Math.min(196, Math.floor(width) - 16));
      const w = Math.max(...lines.map(line => textWidth(stripMarkup(line)))) + 16, h = 12 + lines.length * 10;
      if (w > width || h > y1 - y0) continue;
      const x = Math.round(horizontal ? (side === 'right' ? item.x + item.w + gap : item.x - gap - w) : clamp(cx - w / 2, x0, x1 - w));
      // Leave space for a one-line caption. At the side the arrow can point
      // near the top or bottom of the box to keep adjacent rows visible.
      const positions = horizontal ? [cy - h / 2, item.y, item.y + item.h - h]
        : [side === 'above' ? item.y - h - gap : item.y + item.h + 21];
      // When the next row is immediately above a footer (Keep All and
      // Journey), try clearing that row too before covering any control.
      if (side === 'above') {
        const adjacent = items.filter(b => b.y < item.y && item.y - b.y <= 30 && b.x < x + w && b.x + b.w > x);
        if (adjacent.length) positions.push(Math.min(...adjacent.map(b => b.y)) - h - gap);
      }
      for (const top of positions) {
        const y = Math.round(horizontal ? clamp(top, y0, y1 - h) : top);
        if (y < y0 || y + h > y1 || x < x0 || x + w > x1) continue;
        const covered = items.filter(i => i !== item && x < i.x + i.w && x + w > i.x && y < i.y + i.h && y + h > i.y).length;
        const cost = covered * 10 + lines.length + (side === 'below' ? 2 : 0) + (top === positions[0] ? 0 : horizontal ? .5 : 4);
        if (cost < score) {
          score = cost;
          best = { x, y, w, h, lines, side };
        }
      }
    }
  }
  return best;
}

function paint(ctx, { x, y, w, h, lines, side }, item) {
  const edge = '#d8a464', ink = '#100e1c';
  bevel(ctx, x, y + 2, w, h, ink);
  bevel(ctx, x, y, w, h, edge);
  bevel(ctx, x + 1, y + 1, w - 2, h - 2, '#1b1b2f');
  ctx.fillStyle = '#39334a';
  ctx.fillRect(x + 3, y + 2, w - 6, 1);
  const ax = clamp(Math.round(item.x + item.w / 2), x + 7, x + w - 7);
  const ay = clamp(Math.round(item.y + item.h / 2), y + 7, y + h - 7);
  ctx.fillStyle = edge;
  for (let i = 0; i < 4; i++) {
    if (side === 'above' || side === 'below') ctx.fillRect(ax - 3 + i, side === 'above' ? y + h + i : y - 1 - i, 7 - i * 2, 1);
    else ctx.fillRect(side === 'right' ? x - 1 - i : x + w + i, ay - 3 + i, 1, 7 - i * 2);
  }
  lines.forEach((line, i) => drawRich(ctx, line, x + 8, y + 7 + 10 * i, { color: '#f5e8cb', hi: '#fee761', shadow: ink, outline: null }));
}

// Called once after the screen has finished drawing. A fresh registration
// is required every frame, so a sheet or screen change dismisses it.
export function drawMenuHelp(ui, view, enabled) {
  const ready = ui.helpReady;
  ui.helpReady = false;
  const prev = ui.tip, device = input.device, m = input.mouse;
  ui.tip = null;
  if (!ready || !enabled || ui.pending !== undefined || ui.fired ||
      input.away || m.clicked || m.wheel || m.rclicked || (device === 'mouse' && m.down)) return;
  const touch = device === 'touch', tap = touch && input.menuTap();
  if (touch && !tap) return;
  const pointer = touch || device === 'mouse';
  const it = ui.items.find(i => pointer ? !i.noMouse && inside(i, m) : i.id === ui.focusId);
  if (!it?.help || (touch && !inside(it, tap))) return;
  if (!prev || prev.device !== device || prev.id !== it.id || prev.help !== it.help || prev.tap !== tap) {
    // Don't open a tip on the default selection, or under a stationary
    // mouse when a new page takes the place of the previous one.
    if (device === 'mouse' && !m.moved) return;
    if (!pointer && !['up', 'down', 'left', 'right', 'tabL', 'tabR'].some(k => input.pressed(k))) return;
    ui.tip = { id: it.id, help: it.help, device, tap, since: ui.t };
    return;
  }
  // A pointer can arrive during an opening transition. Remember its
  // deliberate hover, but never paint over a locked panel.
  ui.tip = prev;
  if (ui.lockT > 0 || ui.t - prev.since < MENU_HELP_DELAY[device]) return;
  const box = prev.box = helpLayout(it, ui.items, view, touch);
  if (!box) return;
  // Suppress only the finger that opened the tip, even if the screen
  // changes before it lifts. A quick tap still activates on release.
  if (touch) tap.help = true;
  paint(view.uctx, box, it);
  return box;
}
