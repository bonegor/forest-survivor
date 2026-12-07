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
import sentinel from './weapons/sentinel.js';

// The recruits' signature weapons, each tuned toward the band a signature is held to: 1.5-2.5x the
// anchors' damage at levels 1 and 8, 2-3x evolved (tools/dps.mjs), with at least the anchors'
// damage on the horde. They are built for the opening swarm rather than for single hard blows: they
// strike often (against a swarm a quicker blow kills more than a harder one), aim at the nearest
// foe (behind him when none is ahead), widen with their '+1 foe' levels, and count no foe they kill
// against a blow's limit. Most also strike the nearest foe on his other side (a backcut, a twin
// crystal, a second arrow, bolt or crow; never by hand in a crypt), so a ring closing on him is cut
// from both sides. The Armory's Echo (+1 for every weapon) gives them one foe more a cast, where it
// gives the first heroes' signatures a whole blade, pillar or arrow. Each weapon's own file holds
// its reaches, widths and damage. Those were last tuned against bot nights in which the bots took
// no trophy boons and wore and sold gear mid-run, which they no longer do, so the ratios to the
// roster's median from those nights are not current measurements.
export const SIGNATURES = { footman, marksman, templar, trailblazer, thornkeeper, wraith, gravebinder, arcanist,
  praetorian, seraph, boltguard, swordbearer, sentinel };

export const EXPANSION_WEAPONS = Object.fromEntries(Object.values(SIGNATURES).flatMap(spec => [
  [spec.id, spec.weapon], [spec.weapon.evo.into, spec.evolution],
]));

export const EXPANSION_EVOLUTIONS = Object.values(SIGNATURES).map(spec => spec.weapon.evo.into);
