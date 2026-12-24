// The potions on the HUD and the keeper's name over his stall (game/loot/loot.js keeps the belt,
// this only shows it). In code the row is the potions, never the "belt": that word is the loadout
// plates' layout all through Hud.draw.
//
// Draw-only, by the game's own clock: no dice, so a seeded night's rolls fall as they would without
// it, and nothing kept from frame to frame. Until the run's first potion (Loot.seen) the row draws
// nothing at all, and it then stays, empty places too, so that it is not forgotten. The HUD's tests
// count its 18x18 slots and its turned arrows: the row and the name are drawImage and drawText
// alone, and the touch button's one plate is 32 wide. Every function does nothing for a Game
// without a loot layer (the hero screen's showcase builds one).

import { SPR } from '../../engine/sprites.js';
import { drawText, textWidth, GLYPH_H } from '../../engine/font.js';
import { view } from '../../engine/view.js';
import { input, padKey } from '../../engine/input.js';
import { clamp } from '../../engine/util.js';
import { LOOT } from '../../data/loot.js';
import { NARROW } from '../loadout.js';

// The row stands over the health orb, whose box starts 52 px over the screen's foot (Hud.drawOrbs):
// LEFT px in from the safe edge, its top FOOT px up, a place every PITCH px (a flask is 9 x 11).
const LEFT = 5, FOOT = 65, PITCH = 10;
// A drink: the emptied place flashes white for `flash` s and the health it gave reads over the row
// for `shown` s, both from Loot.drinkAt on Game.clock (which runs in a crypt too).
const DRINK = { flash: 0.15, shown: 0.9 };
// Under this share of his health, call out the flask only when he can use it: never on a won
// level's loot walk, where no potion can be drunk (Loot.drink: only in play).
const LOW = 0.35;
export const urgentPotion = g => !g.levelComplete && g.player.hp < g.player.maxHp * LOW && g.loot?.canDrink() === null;
// Where the revive feather's box starts from the safe left edge (Hud.drawOrbs). Under the safe
// width NARROW the plates stand above the orbs (game/loadout.js loadoutLayout), their foot on the
// line over the row.
const FEATHER = 46;

// The row: a flask for each place on the belt, an empty place faint, and after them the key that
// drinks one. Through the wait after a drink (LOOT.potion.wait) the flasks held are at half
// strength; the empty places stay as faint as ever, so an empty belt never looks stocked. The row
// keeps its place whatever the loadout plates do, and its times are the game's clock's.
export function drawPotions(ctx, hud, W, H, t) {
  const g = hud.g, loot = g.loot;
  if (!loot || !loot.seen) return;
  const cap = loot.potionCap, held = loot.potions;
  const bx = LEFT + view.safe.left, by = H - view.safe.bottom - FOOT;
  const since = g.clock - loot.drinkAt, waiting = since < LOOT.potion.wait;
  const soft = g.settings.softFlash === true;
  const frame = SPR.potion.frames[0];
  // On the wide layout use the line normally reserved for healing received.
  // The key stays beside the flasks on narrow displays, below the loadout.
  const high = W - view.safe.left - view.safe.right < NARROW;
  const ready = urgentPotion(g);
  for (let i = 0; i < cap; i++) {
    // The place a drink has just emptied, in white (FLASHES: SOFT: no flash, it only goes faint).
    const flash = i === held && since < DRINK.flash && !soft;
    ctx.globalAlpha = flash ? 1 : i >= held ? 0.25 : waiting ? 0.5 : 1;
    ctx.drawImage(flash ? frame.white() : frame.c, bx + PITCH * i, by);
  }
  ctx.globalAlpha = 1;
  // What the drink gave, on the line over the row: printed here because a floating number would
  // roll dice (game/numbers.js). Left out where the plates stand on that line.
  const gain = Math.round(loot.healed);
  if (since < DRINK.shown && gain > 0 && !high) drawText(ctx, `+${gain}`, bx, by - 9, { color: '#9ee562' });
  // The key: C, or a pad's right stick pressed. None on touch, where the flask button says it.
  if (input.device === 'touch') return;
  const key = input.device === 'pad' ? padKey('RS') : 'C';
  if (ready && !high) {
    const label = key + ' HEAL';
    ctx.fillStyle = '#181425';
    ctx.fillRect(bx - 1, by - 10, textWidth(label) + 4, 10);
    drawText(ctx, label, bx + 1, by - 9, { color: '#9ee562' });
    return;
  }
  const kx = bx + PITCH * cap + 2;
  // A pad's two letters after three places would run into the revive feather's box, 5 px lower:
  // they go up to the number's line, clear of it to the right; where the plates stand on that
  // line there is no room for them either.
  const up = kx + textWidth(key) > view.safe.left + FEATHER;
  if (up && high) return;
  // Low on health with a potion in reach: it blinks white and red (FLASHES: SOFT: steady red).
  const color = !ready ? '#c0cbdc' : soft || Math.floor(t * 3) % 2 ? '#e43b44' : '#ffffff';
  drawText(ctx, key, kx, up ? by - 9 : by + 2, { color });
}

// What the edge markers keep off (Hud.markerBand), [x, y, w, h]: the row, the key after it and the
// line over them where the drink's number and a pad's key go. null until the row shows. The row
// stands by the screen's foot (H) and its safe left edge alone.
export function potionBox(g, H) {
  const loot = g.loot;
  if (!loot || !loot.seen) return null;
  const bx = LEFT + view.safe.left, by = H - view.safe.bottom - FOOT;
  return [bx - 1, by - 10, Math.max(PITCH * loot.potionCap + 14, textWidth('RS HEAL') + 4), 22];
}

// The touch button that drinks, in the strip left of the pause button, the mirror of MAP on its
// right (Hud.drawTouch): an ink plate with the flask and how many are held. Drawn only while one
// is held, as its region is (potionRegion). H: the screen's height less its safe foot.
export function drawPotionButton(ctx, g, W, H) {
  const loot = g.loot;
  if (!loot || !(loot.potions > 0)) return;
  const x = Math.floor(W / 2) - 51, y = H - 20;
  if (urgentPotion(g)) {
    ctx.fillStyle = '#9ee562';
    ctx.fillRect(x - 1, y - 1, 34, 20);
  }
  ctx.fillStyle = '#181425';
  ctx.fillRect(x, y, 32, 18);
  const wait = clamp((g.clock - loot.drinkAt) / LOOT.potion.wait, 0, 1);
  if (wait < 1) {
    ctx.fillStyle = '#9ee562';
    ctx.fillRect(x, y + 16, Math.round(32 * wait), 2);
    ctx.globalAlpha = 0.5;
  }
  ctx.drawImage(SPR.potion.frames[0].c, x + 5, y + 3);
  ctx.globalAlpha = 1;
  drawText(ctx, `×${loot.potions}`, x + 16, y + 5, { color: '#c0cbdc' });
}

// Whether a finger down at (x, y) is on that button (GameScreen.regions). Only while a potion is
// held: with none, a touch there is the stick or a strike, as ever. H: as drawPotionButton's.
export function potionRegion(g, x, y, W, H) {
  const loot = g.loot;
  return !!loot && loot.potions > 0 && x >= W / 2 - 51 && x < W / 2 - 19 && y >= H - 20;
}

// The first visit is automatic. On return, let the player deliberately
// trade without stopping or passing exactly through the merchant's feet.
// On touch the surface has room for Trade where Map sits underground.
export function tradeButton(g, W, H) {
  const pk = g.stall?.pk;
  if (pk?.tradeAt == null || pk.dead || g.time > g.stall.until || g.clock < pk.tradeAt ||
      g.state !== 'play' || g.inCrypt || g.player.dead || g.momentRunning) return null;
  const p = g.player;
  if ((pk.x - p.x) ** 2 + (pk.y - p.y + 3) ** 2 > 40 ** 2) return null;
  if (input.device === 'touch') {
    return { x: Math.floor(W / 2) + 19, y: H - view.safe.bottom - 20, w: 32, h: 18, text: 'TRADE' };
  }
  const key = input.device === 'pad' ? padKey('A') : 'Enter';
  const text = input.device === 'mouse' ? 'Nanni · Trade' : `Nanni · ${key} to trade`;
  const w = textWidth('Nanni · Enter to trade') + 12, z = g.cam.S / view.S;
  const x = Math.round((pk.x - g.cam.x) * z - w / 2);
  const y = Math.round((Math.min(pk.y - OVER, p.y - 42) - g.cam.y) * z - 15);
  return { x: clamp(x, 2, W - w - 2), y: Math.max(19, y), w, h: 15, text };
}

export function drawTradeButton(ctx, box) {
  const { x, y, w, h, text } = box;
  ctx.fillStyle = '#181425';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ad7242';
  ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
  drawText(ctx, text, x + Math.floor(w / 2), y + Math.floor((h - GLYPH_H) / 2), { align: 'center', color: '#fee761' });
}

// The keeper's name over his stall while it stands (Hud.draw, after the names Hud.drawNames
// places; gear lies only in crypts and the stall only in the open, so his name never meets a piece
// of gear's). Outlined text and no box, in HUD pixels (the world is drawn smaller than the HUD): its
// foot OVER world px over the stall's, clear of the travelling counter,
// kept whole on the screen. Only while the stall is on the screen and on ground the hero has seen.
const OVER = 31;
// The hero can cover the entire merchant, including on touch where Trade
// lives on the HUD. A bare name here would appear to be the hero's own.
const STALL_NAME = "Nanni's stall", STALL_TEXT = { align: 'center', color: '#feae34' };
export function drawStallLabel(ctx, hud, W, H) {
  const g = hud.g;
  if (!g.loot) return;
  const cam = g.cam, world = g.world, z = cam.S / view.S;
  for (const pk of g.pickups) {
    if (pk.kind !== 'stall' || pk.dead || pk.hold > 0) continue;
    const x = (pk.x - cam.x) * z, y = (pk.y - cam.y) * z;
    if (x < 0 || y < 0 || x > W || y > H || (world.seenAt && !world.seenAt(pk.x, pk.y))) continue;
    if (input.device !== 'touch' && tradeButton(g, W, H)) continue;
    const half = textWidth(STALL_NAME) / 2 + 2;
    const tx = Math.round(clamp(x, half, W - half));
    // Keep the label above the hero too when walking past the stall.
    const near = Math.abs(pk.x - g.player.x) * z < half + 20 * z;
    const labelY = near && pk.y - g.player.y < OVER + 12 ? Math.min(pk.y - OVER, g.player.y - 42) : pk.y - OVER;
    const top = Math.round(clamp((labelY - cam.y) * z - GLYPH_H, 2, H - GLYPH_H - 3));
    // The travelling stall stays visible. Let a notice or the boss's
    // advance warning take precedence over a name in the same space.
    const span = hud.bannerSpan;
    if (span && top <= span.bottom + 3 && top + GLYPH_H >= span.top - 3 && tx + half >= span.x0 && tx - half <= span.x1) continue;
    if (g.stir && !g.stir.done && Math.abs(top - hud.stirLineY(H)) <= GLYPH_H + 2 &&
      Math.abs(tx - W / 2) <= half + textWidth(g.stir.words || 'Something stirs in the dark…') / 2 + 4) continue;
    drawText(ctx, STALL_NAME, tx, top, STALL_TEXT);
  }
}
