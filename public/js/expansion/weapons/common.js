import { TAU } from '../../engine/util.js';
import { slashFrame } from '../../game/fxsprites.js';
import { nearbyWeaponProp } from '../../game/weapon-targets.js';

// Targeting and drawing the recruits' weapons share. Nothing here rolls dice.

// The way the hero faces, as an angle: 0 (right) or PI (left).
export const facing = (p) => (p.face < 0 ? Math.PI : 0);

// (tx, ty) stands on open ground and (x, y) sees it. Dungeon sight tests only the points between
// the two ends, so the end itself is tested apart.
export const openLine = (world, x, y, tx, ty) => !world.solid(tx, ty) && world.lineOfSight(x, y, tx, ty);

// Sight tests for a foe from the hero. inOpen: he sees it and it stands on open ground, so a foe
// inside the rock of a Dungeon Run floor does not count. inSight: he sees it, wherever it stands.
export const inOpen = (g) => (e) => openLine(g.world, g.player.x, g.player.y, e.x, e.y);
export const inSight = (g) => (e) => g.world.lineOfSight(g.player.x, g.player.y, e.x, e.y);

// A boss, a lord or an elite: a strong foe, which the recruits' blows do not push, stagger or slow.
export const strong = (e) => e.boss || e.lord || e.elite;

// The nearest foe in reach that sees takes, on the side the hero faces, else on either side: the
// blow goes to it without him turning (game/facing.js), so the pack that follows a walking hero is
// struck.
export function facingFoe(g, reach, sees) {
  const p = g.player;
  return g.nearestEnemy(p.x, p.y, reach, (e) => (e.x - p.x) * p.face >= 0 && sees(e)) ||
    g.nearestEnemy(p.x, p.y, reach, sees);
}

// The nearest foe in reach that sees takes on the hero's other side from ang (behind the line
// through him square to ang): the second blow a recruit strikes outside a crypt, so a ring closing
// on him is struck from both sides.
export function backFoe(g, reach, ang, sees) {
  const p = g.player, dx = Math.cos(ang), dy = Math.sin(ang);
  return g.nearestEnemy(p.x, p.y, reach, (e) => (e.x - p.x) * dx + (e.y - p.y) * dy < 0 && sees(e));
}

// What a ranged recruit's weapon fires at by itself: the nearest foe in reach in the open and in
// sight, else a box close by.
export function nearestOrBox(w, reach) {
  const { g } = w, p = g.player;
  return g.nearestEnemy(p.x, p.y, reach, inOpen(g)) || nearbyWeaponProp(w);
}

// The frame of a cut drawn in frames frames, progress (0 to 1) of the way through its life.
export const cutFrame = (progress, frames = 6) => Math.min(frames - 1, Math.floor(progress * frames));

// Draws a cut's crescent (slashFrame) of radius and arc, turned to ang and centred on the world
// point (x, y), at its frame for progress; returns that frame for callers that draw more on it.
export function drawCut(ctx, cam, x, y, radius, arc, ang, progress, palette, frames = 6) {
  const frame = cutFrame(progress, frames), S = cam.S;
  const image = slashFrame(radius, arc, Math.round(ang / TAU * 32), frame, frames, palette);
  const w = image.width * S, h = image.height * S;
  ctx.drawImage(image, Math.round((x - cam.x) * S - w / 2), Math.round((y - cam.y) * S - h / 2),
    Math.round(w), Math.round(h));
  return frame;
}
