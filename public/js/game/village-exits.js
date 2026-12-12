// The gap to the east is always open. Elsewhere the palisade lowers in
// front of the visitor as they walk out. Distances are measured from feet.
import { clamp } from '../engine/util.js';

const SIDES = [
  { dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
];

export function exitLane(town, p, intent) {
  if (!intent) return null;
  const x = p.x - town.mx, y = p.y - town.my;
  let lane = null;
  for (const { dx, dy } of SIDES) {
    // Ignore analogue drift while walking along a wall. A diagonal works at either end.
    const ix = intent.dx ?? intent.x, iy = intent.dy ?? intent.y;
    const outward = ix * dx + iy * dy;
    if (outward < 0.5 || outward < Math.abs(iy * dx - ix * dy)) continue;
    const gap = dx > 0 ? town.w - x : dx < 0 ? x : dy > 0 ? town.h - y : y;
    const preview = dx ? 72 : 54;
    if (gap > preview || (lane && gap >= lane.gap)) continue;
    // The trees and lamps occupy the outer 46 px on the two verges.
    // The southern lane starts beyond the inventory and Armory thresholds.
    const threshold = dx ? 46 : dy > 0 ? 16 : 20;
    const open = clamp((preview - gap) / (preview - threshold), 0, 1);
    const road = dx > 0 && Math.abs(y - 160) <= 36;
    lane = { dx, dy, gap, open, road, x: p.x + dx * gap, y: road ? town.my + 160 : p.y + dy * gap };
  }
  return lane;
}

// A click on a fence or the forest beyond it chooses that edge, leaving the
// hero a safe target for pathfinding on this side of the fence.
export function clickedExit(town, x, y) {
  const localX = x - town.mx, localY = y - town.my;
  const distances = [town.w - localX, localX, town.h - localY, localY];
  const nearest = Math.min(...distances);
  if (nearest > 8) return null;
  const { dx, dy } = SIDES[distances.indexOf(nearest)];
  return { x: town.mx + clamp(localX, 20, town.w - 20), y: town.my + clamp(localY, 20, town.h - 20), dx, dy };
}

export function fenceOpening(p, lane) {
  if (!lane || lane.road || p.spr.name !== 'v_fence') return 0;
  const x = p.x - lane.x, y = p.y - lane.y;
  if (Math.abs(x * lane.dx + y * lane.dy) > 9) return 0;
  return Math.min(1, lane.open * 1.5) * clamp((30 - Math.abs(y * lane.dx - x * lane.dy)) / 9, 0, 1);
}

// Keep the arrows out ahead of the hero, visible against both wood and grass.
export function drawExitLane(ctx, c, lane, t) {
  const { dx, dy, x, y, open } = lane;
  const S = c.S, ox = Math.round((x - c.x) * S), oy = Math.round((y - c.y) * S);
  for (let i = 0; i < 3; i++) {
    const pulse = (t * 1.45 + 1 - i / 3) % 1;
    ctx.globalAlpha = Math.min(1, open * 3) * (0.55 + 0.45 * Math.sin(Math.PI * pulse));
    for (let shade = 1; shade >= 0; shade--) {
      ctx.fillStyle = shade ? '#482632' : i === 1 ? '#fff1aa' : '#ffc261';
      for (let j = -4; j <= 4; j++) {
        const d = (lane.road ? 1 : -8) + i * 7 - Math.abs(j) - shade;
        const X = ox + (d * dx + j * dy - 1) * S, Y = oy + (d * dy + j * dx - 1) * S;
        ctx.fillRect(X, Y + shade * S, 2 * S, 2 * S);
      }
    }
  }
  ctx.globalAlpha = 1;
}
