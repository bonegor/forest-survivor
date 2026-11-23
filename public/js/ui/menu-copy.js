// Short labels for browsing; mechanics and full descriptions stay in the game data.
import { MAX_WEAPON_LEVEL, WEAPONS } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { HEROES } from '../data/heroes.js';
import { IDENTIFICATION_STEP, knownEvos } from '../shared/profile.js';
import { reactionLine } from '../data/reactions.js';
import { fusionWith } from '../data/fusions.js';
import { knownFusions } from '../shared/history.js';

export const IDENTIFICATION_RULE = `Account-wide price · +${IDENTIFICATION_STEP} gold each time`;

const WEAPON_SUMMARY = {
  axe: 'Arcing axes', blades: 'Orbiting swords', aura: 'Burns nearby foes',
  glaive: 'Returning blade', thorns: 'Piercing, snaring thorns', wisps: 'Homing lights',
  lightning: 'Stuns strong foes', chain: 'Chain damage', frost: 'Chilling burst',
  arcane: 'Piercing beam', flask: 'Burning ground', caltrops: 'Slows pursuing foes',
  leech: 'Drains foes to heal', spores: 'Confusing traps', hex: 'Delayed curse damage',
  gale: 'Pushes the horde back', hook: 'Piercing return strike', hollow: 'Pulls foes into a pit',
  bell: 'Makes foes flee', lantern: 'Sweeping fire beam', runestone: 'Bouncing projectile',
  scythe: 'Executes wounded foes', starfall: 'Falling stars',
};
const RELIC_SUMMARY = {
  might: '+10% damage', armor: '+1 armor', vitality: '+15% health', regen: '+0.3 health each second',
  cooldown: '-7% cooldowns', area: '+10% area', projspeed: '+12% projectile speed',
  duration: '+12% duration', movespeed: '+8% move speed', magnet: '+30% pickup range',
  luck: '+10% luck, +2% crit', hunter: '+8% boss and elite damage', torc: '+4% damage, up to +10% at low health',
  thornmail: 'Struck: spikes hit foes close by', cloak: '4% dodge chance', ember: '5% burn chance',
  ramhorn: '+15% knockback', fang: '0.4% damage as healing', rime: 'Freeze foes when hit',
  amount: '+1 projectile', growth: '+7% experience', phoenix: 'Revive + evolution aid',
};

export const HERO_SUMMARY = {
  knight: ['Armored · strong regeneration', 'Spinning attack · less melee damage'],
  archer: ['Fast attacks · high critical chance', 'Arrow rain across the screen'],
  mage: ['Faster spells · more area and XP', 'Meteors across the battlefield'],
  rogue: ['Fast movement · critical hits and luck', 'Invulnerable blade storm'],
  necromancer: ['Longer-lived minions · more XP', 'Summon empowered death knights'],
  paladin: ['Stronger healing · kills restore health', 'Healing dome burns and stuns foes'],
  druid: ['Stronger near trees · regeneration', 'Roots every foe on screen'],
  berserker: ['Low health boosts damage and attacks', 'Relentless swings · kills heal'],
  witchhunter: ['Bonus damage to bosses and elites', 'Slows foes · triple explosive bolts'],
};

export function shortNeed(text = '') {
  return text.replace('Slay a boss in a run', 'Slay 1 boss')
    .replace('Pick up ', 'Collect ')
    .replace('Win a night to learn more', 'Win a night to reveal');
}

export function codexSummary(e) {
  if (e.type === 'feature') return e.need;
  if (!e.open) return shortNeed(e.need);
  if (e.type === 'weapon') return WEAPON_SUMMARY[e.id] || WEAPONS[e.id].desc;
  if (e.type === 'relic') return RELIC_SUMMARY[e.id] || PASSIVES[e.id].desc.replace(/[{}]/g, '');
  return HERO_SUMMARY[e.id]?.[1] ?? HEROES[e.id].ultDesc;
}

// How the kills that open things are counted (shared/progress.js effort, 27 October 2026), for the
// Codex beside every count of them.
export const EFFORT_NOTE = 'Kills count as on Veteran: a Normal kill as eight, an Elite one as half, a Nightmare one as a sixth';

export function codexDescription(e) {
  if (e.type === 'feature') return 'Each level gives one more exclusion slot, five in all: switch a weapon off here and no run offers it, until you switch it back on. Your hero always keeps their signature weapon.';
  if (e.hidden) return 'Win your first night to reveal this weapon.';
  return e.type === 'weapon' ? WEAPONS[e.id].desc : e.type === 'relic' ? PASSIVES[e.id].desc : HEROES[e.id].ultDesc;
}

// What an open weapon or relic sets up or cashes in (data/reactions.js, 21 November 2026), for the
// Codex's panel under its description; '' for none.
export function codexReaction(e) {
  return !e.hidden && e.open && (e.type === 'weapon' || e.type === 'relic') ? reactionLine(e.id) : '';
}

// A weapon's evolution as the Codex tells it, for this profile (prof): the owner's (27 October
// 2026), its relic is not named until a run has made that evolution (knownEvos).
export function evolutionRecipe(e, prof) {
  if (e.hidden || e.type !== 'weapon') return null;
  const evo = WEAPONS[e.id].evo;
  if (!evo) return null;
  const rank = `Learned rank ${MAX_WEAPON_LEVEL}`;
  if (!(evo.random || [evo.into]).some(id => knownEvos(prof).includes(id))) return `${rank} + unknown relic + chest. Leave a relic slot free to experiment.`;
  return `${rank} + ${PASSIVES[evo.with].name} + chest → ${evo.random ? 'random copper evolution' : WEAPONS[evo.into].name}`;
}

// A weapon's fusion as the Codex tells it (WB-8 of the 22 November 2026 review): that it can fuse,
// never with what, until a run in this browser has made that fusion (shared/history.js knownFusions);
// then the recipe. Null for a weapon in none.
export function fusionRecipe(e, known = knownFusions()) {
  if (e.hidden || e.type !== 'weapon') return null;
  const into = WEAPONS[e.id].evo?.into, f = into ? fusionWith(into) : null;
  if (!f) return null;
  return known.includes(f.id) ? `${WEAPONS[into].name} + ${WEAPONS[f.partner].name} + chest → ${WEAPONS[f.id].name}` : 'Evolved + unknown evolved weapon + chest → ???';
}
