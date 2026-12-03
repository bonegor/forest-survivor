// Passive relics (`stat` is added per rank), and the level-up's filler cards.

export const BULWARK_SEAL = { heavy: 0.1, rest: 8, reduction: 0.08 };
export const WAR_DRUM_FURY = 0.07;
export const PILGRIM_CORD = { distance: 150, heal: 0.005 };
// Berserker's Torc (WB-10, 22 November 2026): at full health it holds `full` of a rank's bonus,
// rising to the whole of it at none (Game.hitEnemy), so the pick is felt at once.
export const TORC = { full: 0.4 };
// Thornmail (WB-10): struck, its spikes hit every foe within `r` px of him (Game.thornBurst) for its
// damage a rank times the night's blows (Game.dmgScale), then rest `rest` s.
export const THORNMAIL = { r: 26, rest: 0.4 };

export const PASSIVES = {
  might: { name: 'Gauntlets of Might', icon: 'i_might', max: 5, desc: 'Damage {+10%}.', stat: { might: 0.1 } },
  armor: { name: 'Plate Armor', icon: 'i_armor', max: 5, desc: 'Armor {+1}: shrugs off blows.', stat: { armor: 1 } },
  vitality: { name: 'Vitality Amulet', icon: 'i_vitality', max: 5, desc: 'Max health {+15%}.', stat: { maxHp: 0.15 } },
  regen: { name: 'Troll Blood', icon: 'i_regen', max: 5, desc: 'Recover {0.3} health per second.', stat: { regen: 0.3 } },
  cooldown: { name: 'Spellbook', icon: 'i_cooldown', max: 5, desc: 'Cooldowns {-7%}.', stat: { cooldown: -0.07 } },
  area: { name: "Giant's Belt", icon: 'i_area', max: 5, desc: 'Area {+10%}.', stat: { area: 0.1 } },
  projspeed: { name: 'Eagle Feather', icon: 'i_projspeed', max: 5, desc: 'Projectile speed {+12%}.', stat: { projSpeed: 0.12 } },
  duration: { name: 'Hourglass', icon: 'i_duration', max: 5, desc: 'Effects last {+12%} longer.', stat: { duration: 0.12 } },
  movespeed: { name: 'Swift Boots', icon: 'i_movespeed', max: 5, desc: 'Move speed {+8%}.', stat: { speed: 0.08 } },
  magnet: { name: 'Lodestone', icon: 'i_magnet', max: 5, desc: 'Pickup range {+30%}.', stat: { magnet: 0.3 } },
  luck: { name: 'Lucky Clover', icon: 'i_luck', max: 5, desc: 'Luck {+10%}: crits, rare finds, chests and a 4th card more often.', stat: { luck: 0.1, crit: 0.02 } },
  hunter: { name: "Hunter's Mark", icon: 'i_hunter', max: 5, desc: 'Damage to champions, lords and bosses {+8%}.', stat: { bane: 0.08 } },
  torc: { name: "Berserker's Torc", icon: 'i_torc', max: 5, desc: 'Damage {+4%}, up to {+10%} the lower your health.', stat: { torc: 0.1 } },
  thornmail: { name: 'Thornmail', icon: 'i_thornmail', max: 5, desc: 'When struck, spikes hit every foe close by for {8}, more as the night goes on.', stat: { thorns: 8 } },
  cloak: { name: 'Shadow Cloak', icon: 'i_cloak', max: 5, desc: '{4%} to dodge a blow entirely.', stat: { dodge: 0.04 } },
  ember: { name: 'Ember Heart', icon: 'i_ember', max: 5, desc: 'Hits {+5%} to set foes burning.', stat: { ember: 0.05 } },
  ramhorn: { name: "Ram's Horn", icon: 'i_ramhorn', max: 5, desc: 'Knockback {+15%}.', stat: { knock: 0.15 } },
  fang: { name: 'Vampire Fang', icon: 'i_fang', max: 5, desc: 'Heal {0.4%} of the damage you deal.', stat: { fang: 0.004 } },
  rime: { name: 'Rimeheart', icon: 'i_rime', max: 5, desc: 'Foes close by freeze {1s} (+0.2s a rank) when you are struck; bosses, lords and champions only slow. Rests {7s} between (-0.6s a rank).', stat: { rime: 1 } },
  amount: { name: 'Echo Rune', icon: 'i_amount', max: 2, desc: 'Weapons fire {+1} extra projectile.', stat: { amount: 1 }, weight: 0.45 },
  growth: { name: "Scholar's Crown", icon: 'i_growth', max: 5, desc: 'Experience {+7%}.', stat: { growth: 0.07 } },
  // The owner's: "+1 revive, evolves any weapon. Available once you have evolved your main
  // weapon. If you die it disappears and you CAN get it again at some level up." Offered only
  // once one of the hero's own signature weapons has evolved (afterSignature); while held, any
  // weapon at its top level evolves at a chest, its relic held or not (evolvesAny); it is the
  // revive spent first when he falls, and goes with it, to be offered again `again` levels on
  // (Game.relicOffered, Player.hurt). Each time it may be offered it is on the first `sure`
  // level-up screens for certain, after that only by its weight (Game.sureRelic).
  phoenix: {
    name: 'Phoenix Heart', icon: 'i_phoenix',
    max: 1, desc: 'Rise {once} from death. Any weapon at its peak {evolves}, with or without its relic.',
    stat: { revivals: 1 }, weight: 0.35, evolvesAny: true, afterSignature: true, again: 5, sure: 2,
  },
  bulwarkseal: {
    name: 'Bulwark Seal', icon: 'i_bulwarkseal', max: 5,
    desc: `Hits of ${BULWARK_SEAL.heavy * 100}% max HP or more deal {${BULWARK_SEAL.reduction * 100}%} less per rank. ${BULWARK_SEAL.rest}s rest.`,
    stat: { wardReduction: BULWARK_SEAL.reduction },
  },
  wardrum: {
    name: 'War Drum', icon: 'i_wardrum', max: 4,
    desc: `Kills and hits on strong foes give {+${Math.round(WAR_DRUM_FURY * 100)}%} Fury per rank.`,
    stat: { battleFury: WAR_DRUM_FURY },
  },
  pilgrimcord: {
    name: "Pilgrim's Cord", icon: 'i_pilgrimcord', max: 5,
    desc: `Heal {${PILGRIM_CORD.heal * 100}%} max HP per rank every ${PILGRIM_CORD.distance} px walked.`,
    stat: { marchHeal: PILGRIM_CORD.heal },
  },
};

export const PASSIVE_IDS = Object.keys(PASSIVES);

// The cards a level-up falls back on once fewer upgrades are left than it offers
// (Game.levelChoices), in the order they come: a stacking Blessing of Valor, a heal, a purse of
// gold that grows with the night, and the stacking Blessings of Haste and Reach. A screen with
// upgrades still to offer has room for three of them at most (Valor, the heal, the gold); once
// the whole build is full a level-up shows them all, the owner's (27 October 2026): one Blessing
// for ever made every level the same, so it comes in three kinds (BLESSING). name: on the card,
// and as a bot reads it; short: as the pause menu names the one every level-up takes once the
// player ticked ALWAYS on it (Game.autoPick); count: a Blessing's Player counter; tally: its word
// over the hero when level-ups take it unseen (Game.resolveAutoLevels).
export const FILLERS = {
  bless: { name: 'Blessing of Valor', short: 'Blessing of Valor', icon: 'i_might', count: 'blessings', tally: 'Blessing' },
  heal: { name: 'Roast Chicken', short: 'Roast Chicken', icon: 'i_vitality' },
  gold: { name: 'Purse of Gold', short: 'Gold', icon: 'i_greed' },
  haste: { name: 'Blessing of Haste', short: 'Blessing of Haste', icon: 'i_cooldown', count: 'hastes', tally: 'Haste' },
  reach: { name: 'Blessing of Reach', short: 'Blessing of Reach', icon: 'i_area', count: 'reaches', tally: 'Reach' },
  // Overcharge (G9 of the 21 November 2026 review, answering the October review's D8): a rank past
  // its top for the weapon at its top that has dealt the most this run (Game.overTarget), offered
  // once one is; count: how many he has taken in all, of every weapon (Weapon.over holds each's).
  over: { name: 'Overcharge', short: 'Overcharge', icon: 'i_might', count: 'overcharges', tally: 'Overcharge' },
};
export const FILLER_IDS = Object.keys(FILLERS);
// The order the fillers fill a screen that still has upgrades on it (Game.levelChoices): Valor,
// then an Overcharge, the heal and the gold; a full build's screen shows them all in FILLER_IDS's.
export const FILLER_ROOM = ['bless', 'over', 'heal', 'gold', 'haste', 'reach'];
// What each Overcharge rank r gives its weapon (Weapon.recompute): damage 1 + dmg·r^bend times
// (each rank a little less than the last, never an end: +10% at one, +56% at ten, +95% at
// twenty), and area `area` more a rank, `areaMost` at most. Every `also`-th Overcharge taken (WB-4,
// 22 November 2026) also gives a rank to the hero's own signature at its top when the Overcharge
// went to another weapon (Game.overRider), so the weapon he was picked for grows in the long end too.
export const OVERCHARGE = { dmg: 0.1, bend: 0.75, area: 0.02, areaMost: 0.2, also: 2 };
export const overDamage = (r) => OVERCHARGE.dmg * r ** OVERCHARGE.bend;
// What each Blessing gives a time (Player.recompute): Valor's might and health; Haste's cooldowns,
// down to the floor every cooldown has (0.35); Reach's area, counted up to reachMost times
// (+100% at most).
export const BLESSING = { might: 0.05, maxHp: 0.02, cooldown: -0.03, area: 0.05, reachMost: 20 };
