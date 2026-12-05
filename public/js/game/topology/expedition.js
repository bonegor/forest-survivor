// Camp belongings occupy the shoulders of the two passes, never the walking lane.
// Added to existing places, so layoutChunk owns their feet and clears the nearby
// vegetation exactly as it does the fire, lanterns and waystone. No new colliders.
import { adder } from './places.js';

function shoulder(topo, P, u0, side) {
  const add = adder(P), snow = topo.axis === 'y';
  return (name, du, distance, radius = 8, extra) => {
    const u = u0 + du, road = topo.road(u), hw = topo.roadHw(u);
    const edge = side > 0 ? topo.hi(u) : topo.lo(u);
    const room = Math.abs(edge - road);
    const cross = snow ? radius : Math.min(radius, 12);
    const d = Math.min(distance, room - cross - 22);
    if (d < hw + cross + 14) return;
    const v = road + side * d, x = topo.X(u, v), y = topo.Y(u, v);
    // Sample the whole base: a bend must not leave the far post in the cliff.
    for (const dx of [-radius, 0, radius]) {
      const a = topo.U(x + dx, y), b = topo.V(x + dx, y);
      if (b - topo.lo(a) < 14 || topo.hi(a) - b < 14) return;
    }
    add(name, x, y, extra);
  };
}

export function dressCamp(topo, P, side) {
  const add = shoulder(topo, P, 0, side), snow = topo.axis === 'y';
  if (snow) {
    add('expedition_tent', -60, 110, 33, { light: ['warm', 36], fade: true });
    add('expedition_sled', 55, 100, 22);
    add('expedition_supplies', -20, 128, 16);
    add('expedition_firewood', 20, 112, 13);
    add('expedition_pennant', -112, 58, 14, { anim: 3 });
  } else {
    add('caravan_canopy', -69, 89, 36, { fade: true });
    add('caravan_jars', -25, 99, 13);
    add('caravan_supplies', 49, 80, 16);
    add('caravan_pennant', -121, 51, 14, { anim: 3 });
  }
  return P;
}

export function dressWaystation(topo, P, u, index) {
  const road = topo.road(u), side = topo.hi(u) - road >= road - topo.lo(u) ? 1 : -1;
  const add = shoulder(topo, P, u, side), snow = topo.axis === 'y';
  add(snow ? 'expedition_pennant' : 'caravan_pennant', -35, 44, 14, { anim: 3 });
  add(snow ? 'expedition_supplies' : 'caravan_jars', 33, 48, 16);
  if (Math.abs(index) % 3 === 1) add(snow ? 'expedition_sled' : 'caravan_supplies', 62, 70, 22);
  return P;
}
