// The gate centres sit one stride inside the wall. Use the same opening
// for the posts, the collision cells, the approach prompt and the last step.
import { clamp } from '../engine/util.js';

export const GATE_HALF = 24;
const INSET = 16;
const NOTICE = 68;

// Only the active roads get an opening, roadbed, lights, sign or input
// target. Mode ids are stable across the desktop build and older saves.
export const GATE_ROUTES = [
  { id: 'east', mode: 's15', sign: 'Survival', label: 'Survival', direction: 'East', ink: '#ffda89' },
  { id: 'north', mode: 'dungeon', sign: 'Dungeon', label: 'Dungeon Run', direction: 'North', ink: '#98e4eb' },
  { id: 'west', mode: 'ranked', sign: 'Unlimited', label: 'Unlimited Survival', direction: 'West', ink: '#f99fa8' },
];

export function gatesFor(w, h, roadX, roadY, modes = ['s15']) {
  const edges = {
    east: [w, roadY, 1, 0],
    north: [roadX, 0, 0, -1],
    west: [0, roadY, -1, 0],
  };
  return GATE_ROUTES.filter(g => g.mode === 's15' || modes.includes(g.mode)).map(g => {
    const [x, y, dx, dy] = edges[g.id];
    return { ...g, x: x - dx * INSET, y: y - dy * INSET, dx, dy, gate: true, verb: 'SET OUT' };
  });
}

const distance = (g, x, y) => INSET + (g.x - x) * g.dx + (g.y - y) * g.dy;
const aligned = (g, x, y, r) => Math.abs(g.dx ? g.y - y : g.x - x) <= GATE_HALF - r;

// A circular interaction zone can reach sideways through a post. Match the
// actual width of the passage and leave room for the hero's feet.
export function atGate(g, x, y, r = 5) {
  return distance(g, x, y) <= 36 && aligned(g, x, y, r);
}

// A click beyond a gate is a request to follow its road. Clicking anywhere
// along the solid fence only walks up to that spot, even out in the woods.
export function roadGate(gates, x, y) {
  return gates.find(g => distance(g, x, y) <= INSET && aligned(g, x, y, 1));
}

export function gateLane(g, p) {
  const { dx, dy } = g, gap = distance(g, p.x, p.y);
  return { gate: g, dx, dy, gap, x: g.x + dx * INSET, y: g.y + dy * INSET,
    open: clamp((NOTICE - gap) / (NOTICE - INSET), 0, 1) };
}

export function exitLane(gates, p, intent) {
  if (!intent) return null;
  for (const g of gates) {
    // Moving parallel to the fence, stick drift, and a guided route past
    // a gate are all safe. Only walking out through the opening commits.
    const outward = intent.x * g.dx + intent.y * g.dy;
    if (outward < 0.25 || outward < Math.abs(intent.y * g.dx - intent.x * g.dy)) continue;
    if (distance(g, p.x, p.y) > NOTICE || !aligned(g, p.x, p.y, Math.min(p.r, 6))) continue;
    return gateLane(g, p);
  }
  return null;
}

// Keep the arrows out ahead of the hero, visible against both wood and grass.
export function drawExitLane(ctx, c, lane, t) {
  const { dx, dy, x, y, open } = lane;
  const S = c.S, ox = Math.round((x - c.x) * S), oy = Math.round((y - c.y) * S);
  for (let i = 0; i < 3; i++) {
    const pulse = (t * 1.45 + 1 - i / 3) % 1;
    ctx.globalAlpha = Math.min(1, open * 3) * (0.55 + 0.45 * Math.sin(Math.PI * pulse));
    for (let shade = 1; shade >= 0; shade--) {
      ctx.fillStyle = shade ? '#482632' : i === 1 ? '#fff1aa' : lane.gate.ink;
      for (let j = -4; j <= 4; j++) {
        const d = 1 + i * 7 - Math.abs(j) - shade;
        const X = ox + (d * dx + j * dy - 1) * S, Y = oy + (d * dy + j * dx - 1) * S;
        ctx.fillRect(X, Y + shade * S, 2 * S, 2 * S);
      }
    }
  }
  ctx.globalAlpha = 1;
}
