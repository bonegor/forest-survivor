// The Armory's purchase beat: as a rank is bought its row flashes and its count is stamped, the
// upgrade's icon pops, its Current line says what it was and is, its rank pips light the new one,
// the gold counts down as the price's coins fly from the purse to the upgrade, and a last rank is
// stamped MAXED. All of it is drawn from the screen's own clock (b.t, advanced by draw's dt):
// no dice, nothing saved. Only a press within BUY_FX.lock of a purchase is held up (ArmoryScreen.buy):
// the second click of a double-click buys no second, dearer rank; the next rank bought after it
// starts the beat anew.
// b: the purchase, { id, t, rank, max, cost, from, was } (ArmoryScreen.buy), or null.
import { SPR } from '../engine/sprites.js';
import { ease, fmtNum } from '../engine/util.js';
import { stepPitch } from './card-fx.js';
import { drawText, textCanvas } from './ui.js';

// How long each part lasts, in seconds; coins: how many fly; soft: the row's wash under FLASHES: SOFT;
// lock: how long after a purchase the next press buys nothing (as Nanni's shelf holds for 0.35 s).
export const BUY_FX = { lock: 0.35, life: 1.2, wash: 0.3, stamp: 0.12, pop: 0.2, fresh: 0.8, count: 0.4, coins: 6, fly: 0.35, stagger: 0.04, soft: 0.2, blink: 0.5, maxed: 0.25 };
// Each rank rings a step higher up the menus' pentatonic run (ui/card-fx.js STEPS), the first rank
// on its root, held on its top step past its end.
export const buyPitch = (rank) => stepPitch(Math.max(0, rank - 1));

const GOLD = ['#fff6c2', '#fee761', '#feae34'];

// The gold the tag shows: from what it was down to the purse over BUY_FX.count (the purse itself, so
// a total the server corrects still lands right).
export function shownGold(b, gold) {
  if (!b || b.t >= BUY_FX.count) return gold;
  return Math.round(gold + (b.from - gold) * (1 - ease.outCubic(b.t / BUY_FX.count)));
}

// The bought row washed over, fading: white, or a dim gold under FLASHES: SOFT.
export function rowWash(ctx, b, id, x, y, w, h, soft) {
  if (!b || b.id !== id || b.t >= BUY_FX.wash) return;
  ctx.globalAlpha = (soft ? BUY_FX.soft : 0.55) * (1 - b.t / BUY_FX.wash);
  ctx.fillStyle = soft ? '#fee761' : '#ffffff';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.globalAlpha = 1;
}

// The bought row's count stamped at twice its size for a moment (as the results' NEW BEST), its right
// edge at right, on the row at y; whether it drew (else the row draws its count as ever).
export function rowStamp(ctx, b, id, text, right, y) {
  if (!b || b.id !== id || b.t >= BUY_FX.stamp) return false;
  const c = textCanvas(text, GOLD, '#181425');
  ctx.drawImage(c, Math.round(right - c.width * 2 + 2), Math.round(y + 10 - c.height), c.width * 2, c.height * 2);
  return true;
}

// The detail panel's icon scale: three times over, popping from a little larger as a rank is bought
// (the level-up card's pop).
export const iconScale = (b, id) => (b && b.id === id && b.t < BUY_FX.pop ? 3.6 - 0.6 * ease.outBack(b.t / BUY_FX.pop) : 3);

// The detail panel's Current line, [text, colour]: for a moment after a rank is bought, what it was
// and what it is now, in green.
export const currentLine = (b, id, now) => (b && b.id === id && b.t < BUY_FX.fresh && b.was !== now ? [`Current: ${b.was} → ${now}`, '#9ee562'] : [`Current: ${now}`, '#8b9bb4']);

// A pip for each rank, 5 x 4 a pip on a dark backing, at (x, y): the ranks owned in amber, the rest
// iron; the one just bought blinks white and gold for a moment (steady gold under FLASHES: SOFT).
// None for an upgrade of one rank. Its width.
export function rankPips(ctx, x, y, rank, max, b, id, soft) {
  if (max <= 1) return 0;
  const w = max * 6 + 1;
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x, y, w, 6);
  const fresh = b && b.id === id && b.t < BUY_FX.blink;
  for (let i = 0; i < max; i++) {
    let col = i < rank ? '#feae34' : '#3a4466';
    if (fresh && i === rank - 1) col = soft || Math.floor(b.t * 16) % 2 ? '#fee761' : '#ffffff';
    ctx.fillStyle = col;
    ctx.fillRect(x + 1 + i * 6, y + 1, 5, 4);
  }
  return w;
}

// Over the screen: the price, in red, sinking from under the gold tag (its right edge at tagX, its top
// at tagY) as it fades; the price's coins flying from the tag's coin (fromX, fromY) to the upgrade's
// icon (toX, toY), each a moment after the one before, on a low arc; and on a last rank, MAXED
// stamped at (stampX, stampY), in the panel's room under its lines.
export function drawBuyFx(ctx, b, { tagX, tagY, fromX, fromY, toX, toY, stampX, stampY }) {
  if (!b) return;
  const t = b.t;
  if (b.cost > 0 && t < BUY_FX.fresh) {
    const k = t / BUY_FX.fresh;
    ctx.globalAlpha = 1 - k * k;
    drawText(ctx, `-${fmtNum(b.cost)}`, tagX, Math.round(tagY + 10 + 8 * ease.outCubic(k)), { align: 'right', color: '#f6757a' });
    ctx.globalAlpha = 1;
    const frames = SPR.coin.frames, fx = fromX, fy = fromY;
    for (let i = 0; i < BUY_FX.coins; i++) {
      const u = (t - i * BUY_FX.stagger) / BUY_FX.fly;
      if (u < 0 || u >= 1) continue;
      const e = ease.inOutSine(u);
      const cx = fx + (toX - fx) * e, cy = fy + (toY - fy) * e - Math.sin(u * Math.PI) * 14;
      ctx.drawImage(frames[Math.floor(u * 14 + i) % frames.length].c, Math.round(cx - 3), Math.round(cy - 3));
    }
  }
  if (b.rank >= b.max) {
    const c = textCanvas('MAXED', GOLD, '#181425');
    const s = 2 * (t < BUY_FX.maxed ? 2.2 - 1.2 * ease.outBack(t / BUY_FX.maxed) : 1), w = c.width * s, h = c.height * s;
    ctx.globalAlpha = Math.min(1, (BUY_FX.life - t) / 0.3);
    ctx.drawImage(c, Math.round(stampX - w / 2), Math.round(stampY - h / 2), Math.round(w), Math.round(h));
    ctx.globalAlpha = 1;
  }
}
