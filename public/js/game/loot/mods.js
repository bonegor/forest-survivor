// What a craft does to the weapon that carries it (a craft: the quality, affixes and power of a
// weapon bought or won at Nanni's stall, data/loot.js). It acts at the two places every weapon's
// strength already passes, and nowhere else: its shape as Weapon.recompute works it out, and its
// blows as Game.hitEnemy deals them. `m` is the weapon's mods (game/loot/forge.js modsOf): one
// number a key, 0 where the craft gives nothing. A weapon as it is made has no mods and neither
// function is called for it, so it computes exactly what it always did. No dice here, and nothing
// imported: weapons.js and game.js both lean on this file.

// The shape, on the stats Weapon.recompute has just worked out (the hero's own area, cooldown,
// speed, duration and projectiles are in them already, and an Overcharge's reach). The cooldown
// keeps the floor heroStats gives it; data/loot.js FIT sees to it that a weapon only carries what
// its kind reads.
export function applyMods(s, m) {
  if (m.area) s.area *= 1 + m.area;
  if (m.cd) s.cd = Math.max(0.08, s.cd * (1 - m.cd));
  if (m.speed) s.speed *= 1 + m.speed;
  if (m.dur) s.dur *= 1 + m.dur;
  if (m.amount) s.amount += m.amount;
}

// What a blow of the weapon is multiplied by on foe e (Game.hitEnemy, beside the hero's might,
// never for a blow dealt raw), read before the blow lands: its damage; more on a champion, a
// crypt's lord or a boss (bane); more on a foe under 30% of its health (cull) or at full health
// (first). The craft's crit is not here: the game adds m.crit to the one crit roll it already makes.
export function hitMul(m, e) {
  let k = 1 + m.dmg;
  if (m.bane && (e.boss || e.lord || e.elite)) k *= 1 + m.bane;
  if (m.cull && e.hp < e.maxHp * 0.3) k *= 1 + m.cull;
  if (m.first && e.hp >= e.maxHp) k *= 1 + m.first;
  return k;
}
