// The potions on the HUD and the names over what lies on the ground (the loot layer of 27 November
// 2026; game/loot/loot.js keeps the belt, this only shows it). In code the row is the potions,
// never the "belt": that word is the loadout plates' layout all through Hud.draw.
//
// Draw-only, by the game's own clock: no dice, so a seeded night's rolls fall as ever, and nothing
// kept but this frame's labels. Until the run's first potion (Loot.seen) the row draws nothing at
// all, and it then stays, empty places too, so that it is not forgotten. The HUD's tests count its
// 18x18 slots and its turned arrows: the row and the labels are drawImage and drawText alone, and
// the touch button's one plate is 32 wide. Every function does nothing for a Game without a loot
// layer (the hero screen's showcase builds one).

import { SPR } from '../../engine/sprites.js';
import { drawText, textWidth, GLYPH_H } from '../../engine/font.js';
import { view } from '../../engine/view.js';
import { input, padKey } from '../../engine/input.js';
import { RARITIES, itemName } from '../../shared/items.js';
import { LOOT } from '../../data/loot.js';

// The row stands over the health orb, whose box starts 52 px over the screen's foot (Hud.drawOrbs):
// LEFT px in from the safe edge, its top FOOT px up, a place every PITCH px (a flask is 9 x 11).
const LEFT = 5, FOOT = 65, PITCH = 10;
// A drink: the emptied place flashes white for `flash` s and the health it gave reads over the row
// for `shown` s, both from Loot.drinkAt on Game.clock (which runs in a crypt too).
const DRINK = { flash: 0.15, shown: 0.9 };
// Under this share of his health, with a potion held, the key that drinks blinks.
const LOW = 0.35;
// Where the revive feather's box starts from the safe left edge (Hud.drawOrbs), and the safe width
// under which the plates stand above the orbs (loadout.js loadoutLayout), their foot on the line
// over the row.
const FEATHER = 46, NARROW = 228;

// The row: a flask for each place on the belt, an empty place faint, and after them the key that
// drinks one. Through the wait after a drink (LOOT.potion.wait) the flasks held are at half
// strength; the empty places stay as faint as ever, so an empty belt never looks stocked.
// plates and dt come as Hud.drawOrbs has them and are not read: the row keeps its place whatever
// the plates do, and its times are the game's clock's.
export function drawPotions(ctx, hud, W, H, t, plates, dt) {
  const g = hud.g, loot = g.loot;
  if (!loot || !loot.seen) return;
  const p = g.player, cap = loot.potionCap, held = loot.potions;
  const bx = LEFT + view.safe.left, by = H - view.safe.bottom - FOOT;
  const since = g.clock - loot.drinkAt, waiting = since < LOOT.potion.wait;
  const soft = g.settings.softFlash === true;
  const frame = SPR.potion.frames[0];
  for (let i = 0; i < cap; i++) {
    // The place a drink has just emptied, in white (FLASHES: SOFT: no flash, it only goes faint).
    const flash = i === held && since < DRINK.flash && !soft;
    ctx.globalAlpha = flash ? 1 : i >= held ? 0.25 : waiting ? 0.5 : 1;
    ctx.drawImage(flash ? frame.white() : frame.c, bx + PITCH * i, by);
  }
  ctx.globalAlpha = 1;
  // What the drink gave, on the line over the row: printed here because a floating number would
  // roll dice (game/numbers.js). Left out where the plates stand on that line.
  const high = W - view.safe.left - view.safe.right < NARROW;
  const gain = Math.round(loot.healed);
  if (since < DRINK.shown && gain > 0 && !high) drawText(ctx, `+${gain}`, bx, by - 9, { color: '#9ee562' });
  // The key: C, or a pad's right stick pressed. None on touch, where the flask button says it.
  if (input.device === 'touch') return;
  const key = input.device === 'pad' ? padKey('RS') : 'C';
  const kx = bx + PITCH * cap + 2;
  // A pad's two letters after three places would run into the revive feather's box, 5 px lower:
  // they go up to the number's line, clear of it to the right; where the plates stand on that
  // line there is no room for them either.
  const up = kx + textWidth(key) > view.safe.left + FEATHER;
  if (up && high) return;
  // Low on health with a potion in reach: it blinks white and red (FLASHES: SOFT: steady red).
  const low = !p.dead && held > 0 && p.hp < p.maxHp * LOW;
  const color = !low ? '#c0cbdc' : soft || Math.floor(t * 3) % 2 ? '#e43b44' : '#ffffff';
  drawText(ctx, key, kx, up ? by - 9 : by + 2, { color });
}

// What the edge markers keep off (Hud.markerBand), [x, y, w, h]: the row, the key after it and the
// line over them where the drink's number and a pad's key go. null until the row shows. W and
// plates are not read: the row stands by the screen's foot and its safe left edge alone.
export function potionBox(g, W, H, plates) {
  const loot = g.loot;
  if (!loot || !loot.seen) return null;
  const bx = LEFT + view.safe.left, by = H - view.safe.bottom - FOOT;
  return [bx - 1, by - 10, PITCH * loot.potionCap + 14, 22];
}

// The touch button that drinks, in the strip left of the pause button, the mirror of MAP on its
// right (Hud.drawTouch): an ink plate with the flask and how many are held. Drawn only while one
// is held, as its region is (potionRegion). H: the screen's height less its safe foot.
export function drawPotionButton(ctx, g, W, H) {
  const loot = g.loot;
  if (!loot || !(loot.potions > 0)) return;
  const x = Math.floor(W / 2) - 51, y = H - 20;
  ctx.fillStyle = '#181425';
  ctx.fillRect(x, y, 32, 18);
  ctx.drawImage(SPR.potion.frames[0].c, x + 5, y + 3);
  drawText(ctx, `×${loot.potions}`, x + 16, y + 5, { color: '#c0cbdc' });
}

// Whether a finger down at (x, y) is on that button (GameScreen.regions). Only while a potion is
// held: with none, a touch there is the stick or a strike, as ever. H: as drawPotionButton's.
export function potionRegion(g, x, y, W, H) {
  const loot = g.loot;
  return !!loot && loot.potions > 0 && x >= W / 2 - 51 && x < W / 2 - 19 && y >= H - 20;
}

// The names on the ground. Gear and the stall are 14 px icons, 16 with their outline (pickups.js):
// a name's foot stands OVER world px over its thing's own, clear of it as it bobs. Only the MOST
// pieces of gear nearest the hero are named, so that a pile's names do not bury the fight.
const OVER = 19, MOST = 4;
const NEAR = new Array(MOST).fill(null), NEAR_D = new Float64Array(MOST);
// The labels placed this frame, [x, y, w] with their outlines, which the next ones keep off.
const PLACED = [];
let placedN = 0;

// The top of a label already placed that one at (x, y), w wide, would print on; null if none.
function placedOn(x, y, w) {
  for (let i = 0; i < placedN; i++) {
    const r = PLACED[i];
    if (x < r[0] + r[2] && x + w > r[0] && Math.abs(y - r[1]) < GLYPH_H) return r[1];
  }
  return null;
}

// One name, centred on HUD column x with its top at `top`, kept whole on the screen. Where it
// would print on a label already placed it goes a line (9 px) up off that one, and on up while
// another is in its way; one that this takes off the top of the screen is left out.
function label(ctx, str, color, x, top, W, H) {
  const w = textWidth(str), half = w / 2 + 2;
  const cx = Math.round(Math.min(Math.max(x, half), W - half)), left = Math.round(cx - w / 2) - 1;
  let y = Math.round(Math.min(Math.max(top, 2), H - GLYPH_H - 3)), on;
  while ((on = placedOn(left, y, w + 2)) !== null) y = on - GLYPH_H;
  if (y < 2) return;
  const r = (PLACED[placedN++] ??= [0, 0, 0]);
  r[0] = left;
  r[1] = y;
  r[2] = w + 2;
  drawText(ctx, str, cx, y, { align: 'center', color });
}

// The names over what lies on the ground, after the champions' (Hud.draw): each piece of gear's in
// its rarity's colour, nearest the hero first, and the keeper's over his stall while it stands.
// Outlined text and no box, in HUD pixels (the world is drawn smaller than the HUD). Only over
// what is on the screen and shows: not over a find still waiting to pop out, nor over ground the
// hero has not seen (a Dungeon Run floor's fog). Nothing is drawn when there is neither.
export function drawLootLabels(ctx, hud, W, H) {
  const g = hud.g;
  if (!g.loot) return;
  const cam = g.cam, p = g.player, world = g.world, z = cam.S / view.S;
  placedN = 0;
  let near = 0;
  for (const pk of g.pickups) {
    if ((pk.kind !== 'item' && pk.kind !== 'stall') || pk.dead || pk.hold > 0) continue;
    const x = (pk.x - cam.x) * z, y = (pk.y - cam.y) * z;
    if (x < 0 || y < 0 || x > W || y > H || (world.seenAt && !world.seenAt(pk.x, pk.y))) continue;
    if (pk.kind === 'stall') {
      // The stall first: its name keeps its place, and gear's names go up off it.
      label(ctx, 'Nanni', '#feae34', x, (pk.y - OVER - cam.y) * z - GLYPH_H, W, H);
      continue;
    }
    const d = (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2;
    if (near === MOST && d >= NEAR_D[MOST - 1]) continue;
    let i = near < MOST ? near++ : MOST - 1;
    for (; i > 0 && NEAR_D[i - 1] > d; i--) {
      NEAR[i] = NEAR[i - 1];
      NEAR_D[i] = NEAR_D[i - 1];
    }
    NEAR[i] = pk;
    NEAR_D[i] = d;
  }
  for (let i = 0; i < near; i++) {
    const pk = NEAR[i], it = pk.opts.item;
    const x = (pk.x - cam.x) * z, top = (pk.y - (pk.z || 0) - OVER - cam.y) * z - GLYPH_H;
    NEAR[i] = null; // nothing picked up is held on to
    label(ctx, itemName(it), RARITIES[it.rarity].color, x, top, W, H);
  }
}
