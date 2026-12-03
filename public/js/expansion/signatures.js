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

// Their damage was raised 1.8-6.7x on 22 November 2026 to reach the owner's band for a signature
// (1.5-2.5x the anchors at levels 1 and 8, evolved 2-3x, tools/dps.mjs), yet their heroes still fell
// to the opening rats: each blow struck two or three foes and spent its limit on foes it killed. On
// 23 November a kill stopped counting against the limit, the blades began to aim at the nearest foe
// (behind him when none is ahead; the Linebreaker and the Greatsword cut behind him as well), their
// '+1 foe' levels widened them, and every one strikes a third to two thirds more often (the bots:
// against a swarm a quicker blow kills more than a harder one); damage came back down (Linebreaker
// 273 to 42 a blow) so each sits in the band again with at least the anchors' damage on the horde.
// Later that day (the balance round, tactician bots on Veteran with half the Armory and on Elite
// with all of it) the Wraith, Arcanist, Gravebinder, Praetorian, Trailblazer and Boltguard still
// fell to the ring of rats and bats that closes in the first two minutes, at 0.3-0.6 of the
// roster's median: one aimed blow a cast. Their blows now go to the nearest foe on the other side
// as well (a backcut, a twin crystal, a second arrow, bolt or crow; never by hand in a crypt), and
// their damage a blow came down so each stays in the band. The Aftercut and the Marchsteel
// Greatsword's plain cut reach 40 px (32), and the Greatsword's lane is 14 px wide (10).
// Its second round that evening: the Linebreaker's cut strikes every foe in its arc as drawn
// (1.3 rad; its lead alone, 0.9 rad drawn, before), 38 a blow (42) and Iron Advance 220 (245), as
// the Footman was a coin flip on evolving it (0.50 of the median on Veteran over 24 seeds, 1.12
// after; on Elite 0.83, 1.28); and the Greatsword's lane is 18 px wide (14) and Roadbreaker's 23
// (19, held to 20, now to 26): slimelets piled at the Swordbearer's sides.
// The third round: three recruits fell to that ring on Elite with the full Armory in 18-22 nights
// of 24 (0.55-0.59 of the roster's median), as the Armory's Echo (+1 for every weapon) gives their
// signatures one foe more a cast where it gives the first heroes' a whole blade, pillar or arrow.
// The Meridian Pendulum's crystal cuts 6 px either side of its path (3.5) and Astral Meridian 158
// (166): 0.55 to 0.96 over 24 seeds. The Aftercut sweeps 0.73 pi (0.58; Echo of the Veil 0.91 pi,
// 0.75), with 84 health (roster.js): 0.56 to 0.98. The Briar Compass closes round the nearest foe
// within 60 px on the Thornkeeper's other side as well every second cast, for 20 a thorn at level 1
// (26), +12 at level 2 (+9) and Heartwood Convergence 134 (142): 0.59 to 0.94.
export const SIGNATURES = { footman, marksman, templar, trailblazer, thornkeeper, wraith, gravebinder, arcanist,
  praetorian, seraph, boltguard, swordbearer, sentinel };

export const EXPANSION_WEAPONS = Object.fromEntries(Object.values(SIGNATURES).flatMap(spec => [
  [spec.id, spec.weapon], [spec.weapon.evo.into, spec.evolution],
]));

export const EXPANSION_EVOLUTIONS = Object.values(SIGNATURES).map(spec => spec.weapon.evo.into);
