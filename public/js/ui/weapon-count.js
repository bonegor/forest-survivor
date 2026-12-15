// Actual starting volleys and per-attack target limits. The merchant's
// automatic disc gains a shot from Echo. His whip always lashes once.
import { heroStats } from '../game/weapons.js';
import { WEAPONS } from '../data/weapons.js';
import { GOOD_COPPER_ID } from '../data/copper.js';
import { SIGNATURES } from '../expansion/signatures.js';
import * as limits from '../expansion/weapons/limits.js';

const amount = s => s.amount;
export const weaponCount = {
  sword: ['Slashes', amount], bow: ['Arrows', amount], fireball: ['Fireballs', amount],
  daggers: ['Daggers', amount], raise: ['Summons', amount], smite: ['Pillars', amount],
  roots: ['Targets', amount], twinaxes: ['Chops', amount], crossbow: ['Bolts', amount],
  [GOOD_COPPER_ID]: ['Copper discs', amount],
  [SIGNATURES.footman.id]: ['Shock targets', limits.shockHits],
  [SIGNATURES.marksman.id]: ['Splinters', s => 2 * limits.splinterPairs(s)],
  [SIGNATURES.templar.id]: ['Ward charges', limits.wardCharges],
  [SIGNATURES.trailblazer.id]: ['Trips per line', limits.lineTrips],
  [SIGNATURES.thornkeeper.id]: ['Thorns', limits.thornSpokes],
  [SIGNATURES.wraith.id]: ['Cut targets', limits.shadeCuts],
  [SIGNATURES.gravebinder.id]: ['Siphons', limits.siphons],
  [SIGNATURES.arcanist.id]: ['Hits per sweep', limits.sweepHits],
  [SIGNATURES.praetorian.id]: ['Cut targets', limits.guardCuts],
  [SIGNATURES.seraph.id]: ['Wing hits', limits.wingHits],
  [SIGNATURES.boltguard.id]: ['Bolt impacts', limits.boltImpacts],
  [SIGNATURES.swordbearer.id]: ['Cut targets', limits.cleaveHits],
  [SIGNATURES.sentinel.id]: ['Cut targets', amount],
};

// A worn bonus to this weapon raises the effective starting level once.
export function openingStats(weapon, player) {
  const { allWeapons, weapons } = player.gearRanks;
  return heroStats(WEAPONS[weapon], allWeapons || weapons.has(weapon) ? 2 : 1, player);
}
