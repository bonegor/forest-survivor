// game/topology: what a Survival map's ground is made of, beyond the Darkwood's lattice. A look names
// its topology as data (look.topology: null or absent is the Darkwood's lattice) and this module turns
// it into a class:
//   a Corridor (topology/corridor.js): the Sunscorch's band along x between its mountain ranges, the
//     Frostfell's along y between its cliffs;
//   a Plates (topology/plates.js): the Abyss, grey fault plates split by rivers of fire or chasms over
//     the void, one or the other per run;
//   a Quilt (topology/quilt.js): the Bloomvale's patchwork of flower fields and lanes;
//   null: the Darkwood and Ranked.
// Pure: no canvas, no SPR, so tools/mapgen/endless.mjs and the tests import it as the game does. The
// surfaces and the lattice's constants live in topology/terrain.js (so the classes can read them without
// an import cycle) and are the contracts every part of the game reads the ground by: here they are.
import { Corridor } from './corridor.js';
import { Plates } from './plates.js';
import { Quilt } from './quilt.js';

export { SURFACE, HERO_BLOCKED, FOE_SLOWED, TSTEP, TN, TMAX } from './terrain.js';

const KINDS = { corridor: Corridor, plates: Plates, quilt: Quilt };
// look.topology null or absent: the Darkwood's lattice (null). runSeed: the run's g.seed (the Abyss's variant).
export function makeTopology(look, mapSeed, runSeed) {
  const T = look && look.topology;
  if (!T) return null;
  const Kind = KINDS[T.kind];
  if (!Kind) throw new Error(`no topology '${T.kind}': ${Object.keys(KINDS).join(', ')}`);
  return new Kind(T, mapSeed, runSeed);
}
