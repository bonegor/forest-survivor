// The walkable grid is fixed for the duration of a visit. Put nodes at tile
// *corners* so even a two-tile passage has a usable centre line. A hero's
// five-pixel radius cannot fit four pixels from the edge of a blocked tile.
import { VT } from './village.js';

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// End points are open. Check the entire swept circle, including the corners
// between samples. A 1 px chord on a radius of 5 has under 0.026 px of sag.
function clear(v, a, b, r) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const n = Math.ceil(Math.hypot(dx, dy));
  for (let i = 1; i < n; i++) {
    if (!v.open(a.x + dx * i / n, a.y + dy * i / n, r + 0.03)) return false;
  }
  return true;
}

function network(v) {
  const w = v.W / VT, nodes = new Array(w * (v.H / VT));
  for (let i = 0; i < nodes.length; i++) {
    const x = i % w * VT, y = Math.floor(i / w) * VT;
    if (v.open(x, y, 6)) nodes[i] = { x, y, edges: [] };
  }
  nodes.forEach((node, i) => {
    for (const [dx, dy] of STEPS) {
      const next = i + dx + dy * w;
      if (!nodes[next] || (dx && dy && !(nodes[i + dx] && nodes[i + dy * w]))) continue;
      node.edges.push(next);
    }
  });
  return nodes;
}

// Prefer a straight walk. Otherwise connect the hero's exact place (including
// a stop flush against a wall) to the mesh and find the nearest reachable
// point to the click. Clicking a tent still brings you up to its edge.
export function villagePath(v, start, target) {
  const r = start.r, open = v.open(target.x, target.y, r);
  if (open && clear(v, start, target, r)) return [target];
  const nodes = v.paths ??= network(v);
  const from = new Int32Array(nodes.length).fill(-1), queue = [];
  nodes.forEach((node, i) => {
    if (Math.abs(node.x - start.x) > VT * 2 || Math.abs(node.y - start.y) > VT * 2) return;
    if (clear(v, start, node, r)) {
      from[i] = i;
      queue.push(i);
    }
  });
  let end = -1, closest = Infinity;
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], node = nodes[i];
    const d = (target.x - node.x) ** 2 + (target.y - node.y) ** 2;
    if (d < closest) {
      closest = d;
      end = i;
      if (d === 0) break;
    }
    for (const next of node.edges) {
      if (from[next] >= 0) continue;
      from[next] = i;
      queue.push(next);
    }
  }
  if (end < 0) return [];
  const reverse = [];
  if (open && closest > 0 && clear(v, nodes[end], target, r)) reverse.push(target);
  for (let i = end; ; i = from[i]) {
    reverse.push(nodes[i]);
    if (from[i] === i) break;
  }
  // Straighten the grid's staircases and keep only the necessary turns.
  const path = [];
  let at = start;
  while (reverse.length) {
    let i = 0;
    while (i + 1 < reverse.length && !clear(v, at, reverse[i], r)) i++;
    at = reverse[i];
    path.push({ x: at.x, y: at.y });
    reverse.length = i;
  }
  return path;
}

// Choose on request, using the distance around the hearth and buildings.
// Keep the winning route so the hero leaves by the gate we measured.
export function nearestGate(v, start) {
  let best = null, shortest = Infinity;
  for (const z of v.gates) {
    const path = villagePath(v, start, z);
    if (!path.length || v.zoneAt(path.at(-1).x, path.at(-1).y) !== z) continue;
    let d = 0, prev = start;
    for (const p of path) {
      d += Math.hypot(p.x - prev.x, p.y - prev.y);
      prev = p;
    }
    if (d < shortest) {
      best = { zone: z.id, path };
      shortest = d;
    }
  }
  return best;
}

// Spend this frame's distance along the polyline, even when it contains
// several short segments. Easing a velocity past a waypoint can miss the
// turn indefinitely at low frame rates and can leave momentum on arrival.
export function followPath(p, path, budget) {
  const initial = budget;
  while (path.length && budget > 0) {
    const { x, y } = path[0], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    if (d > budget) {
      p.x += dx * budget / d;
      p.y += dy * budget / d;
      return initial;
    }
    p.x = x;
    p.y = y;
    budget -= d;
    path.shift();
  }
  return initial - budget;
}
