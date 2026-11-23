// The roster, weapon definitions and evolution progression share this append-only order.
import footman from './weapons/footman.js';
import marksman from './weapons/marksman.js';
import templar from './weapons/templar.js';
import trailblazer from './weapons/trailblazer.js';
import thornkeeper from './weapons/thornkeeper.js';
import wraith from './weapons/wraith.js';
import gravebinder from './weapons/gravebinder.js';
import arcanist from './weapons/arcanist.js';
import praetorian from './weapons/praetorian.js';
import seraph from './weapons/seraph.js';
import boltguard from './weapons/boltguard.js';
import swordbearer from './weapons/swordbearer.js';

// Their damage was raised 1.8-6.7x on 22 November 2026 to reach the owner's band for a signature
// (1.5-2.5x the anchors at levels 1 and 8, evolved 2-3x, tools/dps.mjs), yet their heroes still fell
// to the opening rats: each blow struck two or three foes and spent its limit on foes it killed. On
// 23 November a kill stopped counting against the limit, the blades began to aim at the nearest foe
// (behind him when none is ahead; the Linebreaker and the Greatsword cut behind him as well), their
// '+1 foe' levels widened them, and every one strikes a third to two thirds more often (the bots:
// against a swarm a quicker blow kills more than a harder one); damage came back down (Linebreaker
// 273 to 42 a blow) so each sits in the band again with at least the anchors' damage on the horde.
export const SIGNATURES = { footman, marksman, templar, trailblazer, thornkeeper, wraith, gravebinder, arcanist,
  praetorian, seraph, boltguard, swordbearer };

export const EXPANSION_WEAPONS = Object.fromEntries(Object.values(SIGNATURES).flatMap(spec => [
  [spec.id, spec.weapon], [spec.weapon.evo.into, spec.evolution],
]));

export const EXPANSION_EVOLUTIONS = Object.values(SIGNATURES).map(spec => spec.weapon.evo.into);
