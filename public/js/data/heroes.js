// Playable heroes. `stats` are multipliers/overrides on the base player.
//
// Each hero class has signature weapons no other can get (`unique`; Necromancer and Ea-nāṣir have two),
// and every other weapon is shared by all (SHARED_WEAPONS): a level-up offers a hero his own and
// the shared ones (weaponsFor). `start`: what he starts a run with, if not his `weapon` alone
// (startWeapons). `targeting`: how his weapon aims, in one line (the hero screen's Field targeting,
// and the banner on his first run). Relics are shared by all.

import { WEAPONS } from './weapons.js';
import { RECRUITS } from '../expansion/roster.js';
import { SIGNATURES } from '../expansion/signatures.js';
import { GOOD_COPPER_ID, WHIP_ID } from './copper.js';

// The owner's rule (21 October 2026): every hero loses a night on Normal without the Armory and
// wins it with the Armory full, as the best bot plays it (tools/bots.mjs). The tactical policy
// reserves evolution slots and spends only the run's owned rerolls/banishes; tactician walks
// actual terrain and faces directional attacks. Generic circling alone does not test every kit. The
// Knight, Ranger, Shadow, Necromancer, Paladin and Berserker were cut to it that day: their health,
// the Knight's armour and regeneration, the Berserker's Bloodrage.
// The owner's (22 November 2026): "heroes can be one harder than the other, but not too much".
// On Veteran with half the Armory (tactician, tactical picks, seeds 1-8) the Ranger, Necromancer,
// Druid and Witch Hunter fell at 2:13-3:13 against a pack at 4:41-5:22 (Paladin, Berserker,
// Sorcerer, Shadow); 30% more health brought them to 2:53-5:41. The Knight's 10:49 there was luck:
// over seeds 1-24 (23 November 2026) he wins 7 at a median of 4:52, beside the Ranger (3 wins,
// 4:50), the Shadow (0, 4:46), the Berserker (5, 5:35) and the Witch Hunter (2, 5:26); the Sorcerer
// wins 9 (5:41), and his 5 of 8 on Elite with the full Armory fell to 1 when his experience bonus
// was halved. Any change reshuffles the level-up rolls, so 8 runs are a new sample each time: no
// trim on them. Compare heroes over 24 seeds (--runs=24) by how many runs fall before 1:15 (the
// first wave), at 1:15-3:20 (the second, with the slimes), at 3:20-5:40 (the first boss and the
// Bloaters) and how many win, not by the median: the Knight 0 / 3 / 13 / 7 wins, the Sorcerer
// 0 / 3 / 9 / 9, the Necromancer 0 / 14 / 10 / 0, the Paladin 13 / 2 / 4 / 5 (the rest fell later).
// Later on 23 November 2026 (the likeability pass, the tree easier by then; same settings, seeds
// 1-24; falls before 1:15 / 1:15-3:20 / 3:20-5:40 / later, then wins): the Knight 0 / 4 / 1 / 1,
// 18 wins; the Sorcerer 0 / 5 / 4 / 2, 13; the Witch Hunter 2 / 7 / 0 / 3, 12; the Shadow
// 0 / 4 / 4 / 8, 8; the Berserker 0 / 5 / 8 / 10, 1. Two Smite pillars from level 1 took the
// Paladin from 13 / 1 / 4 / 0, 6 wins to 1 / 8 / 1 / 0, 14; 186 health (was 143) the Druid from
// 0 / 15 / 4 / 2, 3 to 0 / 8 / 0 / 2, 14; the Hunting Bow in its band the Ranger from 1 / 10 / 2 / 4,
// 7 to 0 / 1 / 0 / 2, 21 at 104 health, so 92: 0 / 3 / 1 / 1, 19. Harder skeletons took the
// Necromancer from 0 / 16 / 5 / 2, 1 to 0 / 11 / 10 / 2, 1 (median 2:27 to 4:03: he falls to the
// first boss now); the Whip's new table Ea-nāṣir from 9 / 15 / 0 / 0, 0 to 1 / 19 / 2 / 0, 2
// (median 1:20 to 2:09: the opening rats and bats still take him).
// The balance round that evening (mean night over the roster's median, a win counted as 15:00; on
// Veteran with half the Armory, on Elite with all of it, on Normal with none): one aimed blow a
// cast let the ring of rats and bats close on six recruits in the first two minutes, so their blows
// go to the nearest foe on the other side as well (expansion/signatures.js). Veteran before / after:
// the Wraith 0.30 / 1.12, the Arcanist 0.42 / 1.12, the Gravebinder 0.49 / 1.02, the Praetorian
// 0.55 / 1.24, the Trailblazer 0.62 / 1.03, the Boltguard 0.48 / 1.27; on Elite over 24 seeds they
// sit at 0.77-1.61, between the recruits' old 0.3-0.6 and the first ten heroes' 1.8-3.5. Harder
// Miasma took the Necromancer from 0.54 / 0.54 to 0.85 / 0.74; Ea-nāṣir's backlash took him from
// 0.46 to 0.84 on Veteran. The Ranger led all three (1.4-1.9): her bow fires every 0.8 s and she has
// 80 health, 1.16 on Veteran after, though on Normal she still reaches the first boss. The Witch
// Hunter outlived everyone on Normal with 130 health (1.86): 110, 1.32 there and 1.09 on Veteran.
// Its second round (the same settings; over 24 seeds where marked, before / after): the Footman's
// cut strikes every foe in its arc (Veteran 0.50 / 1.12 (24), Elite 0.83 / 1.28 (24)); the
// Swordbearer's lanes are wider and he has 110 health (Veteran 0.61 / 0.92 (24), Elite 0.67 / 1.14
// (24)); the Necromancer's Miasma slows and his raised dead guard him (Elite 0.63 / 0.85 (24),
// Veteran 0.77 / 1.17); the Ranger has 70 health (Normal 1.68 / 1.10 (24), Elite 2.32 / 1.90 (24),
// Veteran 1.05 / 1.15); the Druid 176 and a lighter World Root (Elite 1.66 / 1.47 (24)); the
// Sorcerer +5% experience, not +10% (Elite 2.99 / 2.36, Veteran 1.33 / 0.94); the Boltguard 80
// health (Normal 1.41 / 1.34 (24)); Excalibur 52 a blow (the Knight on Veteran 12 / 10 wins of 12,
// on Elite 2.65 / 2.41). On Elite the first heroes still lead (2.2-2.4, the Ranger 1.9): any hero
// whose signature has not evolved by about 2:30 falls there, and theirs evolve in three runs of
// four or more, the recruits' in a third or fewer.
// Its third round (over 24 seeds where marked): that lead on Elite is mostly the Armory's Echo, +1
// for every weapon: without it the Knight fell from 2.23 to 1.21 times the median, the Sorcerer
// from 2.25 to 1.19 and the Paladin from 2.11 to 0.64 (seeds 1-12), the Berserker not at all. It
// gives their signatures a whole blade, fireball, pillar or arrow, the recruits' one foe more a
// cast. The Arcanist, the Wraith and the Thornkeeper got wider or twin strikes (signatures.js),
// Elite 0.55-0.59 to 0.94-0.98 (24). The Army of the Dead's knights no longer guard the master's
// feet (game/minions.js GUARD): the Gravebinder on Normal 1.50 / 1.09 (24). The Knight's
// regeneration is half as much again, not twice (Veteran 1.35 / 1.11 (24), Elite 2.35 / 2.14
// (24)). Lighter evolutions (Excalibur 45, Meteor Storm's area 1.35 of 1.6, Judgement 58,
// Bloodstorm 54), no experience bonus for the Sorcerer and less regeneration for the Paladin moved
// none of the first heroes on Elite past the seeds' noise, so they stay as they were; the
// Paladin's cost her a quarter on Veteran.
export const HEROES = {
  knight: {
    id: 'knight',
    short: 'Knight', // on a hero card too narrow for the title (a phone held upright)
    name: 'Sir Aldric',
    title: 'Knight',
    sprite: 'knight',
    pose: 'knight_pose', // his painted pose on the in-run panels; the hero screen frames the in-game sprite, as for every hero
    weapon: 'sword', // in the crypts each hero has his own weapon alone, struck by the player (Game.caveStrike)
    unique: ['sword'],
    targeting: 'Slashes left or right, toward the side you face',
    color: '#0099db',
    // regenMul scales every kind of regeneration he gets (his own, Troll Blood, the Armory's
    // Recovery, the Protection shrine, Sanctuary): half as much again. Twice as much, on 0.15 of his
    // own, until the third balance round (23 November 2026): the Armory's Recovery doubled with it,
    // and he led Veteran with half the Armory (17 wins of 24, 1.35 times the roster's median; 15
    // and 1.11 after) and Elite with all of it (2.35; 2.14). Without the Armory he regenerates 0.3 a
    // second as before.
    stats: { maxHp: 85, armor: 1, speed: 1.067, regen: 0.2, regenMul: 1.5 },
    perk: 'Bulwark: +1 armor, regenerates, every regeneration +50%',
    ult: 'whirlwind',
    ultName: 'Whirlwind',
    ultDesc: 'Spin for 3.5s, shredding nearby foes and halving melee and area damage.',
  },
  archer: {
    id: 'archer',
    short: 'Ranger',
    name: 'Lyra',
    title: 'Ranger',
    sprite: 'archer',
    pose: 'archer_pose',
    weapon: 'bow',
    unique: ['bow'],
    targeting: 'Fires along your last movement direction',
    color: '#63c74d',
    // The owner's (20 October 2026): "make ranger attack faster and stronger (both by 20%) and
    // increase ranger health by 50%". Faster is how often her weapons strike (every cooldown
    // divided by 1.2), not her pace, which the thief is measured against; stronger is her damage
    // (might), the bow's and all else she fires. Her health, 150 then, is 80 since the rule above,
    // 104 since 22 November 2026 (the rule below HEROES' head), 92 once the bow became a
    // signature's (WB-3, 23 November 2026): at 104 with it she won 21 of 24 there, past the Knight;
    // and 80 again since the balance round that day, when at 92 she still led every bot setting;
    // 70 since its second round, when at 80 she still outlived everyone on Normal without the
    // Armory (1.68 times the roster's median over 24 seeds; 1.10 after) and stood at 2.32 on Elite
    // (1.90 after).
    // Fewer piercing arrows for more damage made her stronger there (the first boss falls sooner).
    stats: { maxHp: 70, might: 1.2, cooldown: 1 / 1.2, speed: 1.15, crit: 0.12, projSpeed: 1.1 },
    perk: 'Eagle Eye: +20% damage & attack speed, +12% crit',
    ult: 'arrowstorm',
    ultName: 'Arrow Storm',
    ultDesc: 'Arrows rain on the horde for 3 seconds.',
  },
  mage: {
    id: 'mage',
    short: 'Sorc',
    name: 'Eldrin',
    title: 'Sorcerer',
    sprite: 'mage',
    pose: 'mage_pose',
    weapon: 'fireball',
    unique: ['fireball'],
    targeting: 'Fires at nearby foes and bursts on impact',
    color: '#b55088',
    // growth: +5% experience since the second balance round (23 November 2026; +10%): Meteor Storm
    // came in every Elite night and the levels it brought won him 10 of 12 there (2.99 times the
    // roster's median; 2.36 after), 10 of 12 on Veteran with half the Armory (1.33; 0.94).
    // A lighter Meteor Storm (48 a meteor, 55) moved neither.
    stats: { maxHp: 95, cooldown: 0.9, area: 1.1, growth: 1.05 },
    perk: 'Arcane Mind: -10% cooldowns, +10% area, +5% XP',
    ult: 'cataclysm',
    ultName: 'Cataclysm',
    ultDesc: 'Call down a storm of meteors across the battlefield.',
  },
  rogue: {
    id: 'rogue',
    short: 'Shadow',
    name: 'Kael',
    title: 'Shadow',
    sprite: 'rogue',
    pose: 'rogue_pose',
    weapon: 'daggers',
    unique: ['daggers'],
    targeting: 'Throws piercing blades at the nearest foe, even behind you',
    color: '#8f5bb0',
    // A faint 1 px light line round him on the menus (ui/hero-showcase.js): his dark tones are lost on
    // their dark panels otherwise. Drawn round him, his colours untouched. None in play, where he is
    // always in the middle of the screen (game.js HERO_MARK).
    line: 1,
    stats: { maxHp: 45, speed: 1.2, crit: 0.18, luck: 1.2 },
    perk: 'Shadowstep: +18% crit, +20% speed & luck',
    ult: 'shadowdance',
    ultName: 'Shadow Dance',
    ultDesc: 'Vanish for 3s: untouchable, and blades fly in every direction.',
  },
  necromancer: {
    id: 'necromancer',
    short: 'Necro',
    name: 'Morvath',
    title: 'Necromancer',
    sprite: 'necromancer',
    pose: 'necromancer_pose',
    weapon: 'raise', // the one struck by hand in the crypts; Miasma waits outside
    unique: ['raise', 'miasma'],
    start: ['raise', 'miasma'],
    targeting: 'Allies guard you first; moving leaves a poisonous trail',
    color: '#9ee562',
    stats: { maxHp: 65, summonDur: 1.3, growth: 1.1 },
    perk: 'Grave Pact: minions last 30% longer, +10% XP',
    ult: 'deadrise',
    ultName: 'Army of the Dead',
    ultDesc: 'Raise a ring of empowered death knights around you.',
  },
  // The Paladin, the Druid, the Berserker and the Witch Hunter follow the Necromancer in HERO_ORDER:
  // extras beside the ladder's five (shared/profile.js LADDER). Their sprites, as every hero's, come
  // from art/field-heroes.js: approved sheets (art/approved-heroes.js), or baked Field Studio picks.
  paladin: {
    id: 'paladin',
    short: 'Paladin',
    name: 'Dame Seraphine',
    title: 'Paladin',
    sprite: 'paladin',
    pose: 'paladin_pose',
    // A holy crusader after Diablo 2's Paladin (lab paladin/knightstyle-e) in a cylindrical great helm
    // (knightstyle-e2), in neutral iron and aged gold, her tabard and cape included.
    weapon: 'smite',
    unique: ['smite'],
    targeting: 'Prioritizes the strongest nearby foe',
    color: '#fee761',
    // Devotion: every heal, regeneration of any kind included, does healMul as much (Player.heal,
    // regenMul); each kill heals killHeal, at most KILL_HEAL.most a second.
    stats: { maxHp: 55, regen: 0.1, regenMul: 1.5, healMul: 1.5, killHeal: 0.15 },
    perk: 'Devotion: all healing x1.5, kills heal a little',
    ult: 'sanctum',
    ultName: 'Sanctum',
    ultDesc: 'A dome of light for 5s: foes in it are stunned and burn; the hero heals.',
  },
  druid: {
    id: 'druid',
    short: 'Druid',
    name: 'Bramwyn',
    title: 'Druid',
    sprite: 'druid',
    pose: 'druid_pose',
    weapon: 'roots',
    unique: ['roots'],
    targeting: 'Roots the nearest foe',
    color: '#b86f50',
    // Grove Warden: `grove` more damage while a tree stands within GROVE.near of him (the forest's;
    // never in a crypt or the Dungeon), and he regenerates. Health 176 since the second balance
    // round (23 November 2026; 186): on Elite with the full Armory he led all but the first five
    // (1.66 times the roster's median over 24 seeds), on 550-825 health once World Root came; with
    // it a lighter World Root (weapons.js), 1.47 there, 0.90 on Veteran with half the Armory (1.18
    // before), 0.92 on Normal without it. 165 cost him more on Veteran than on Elite, and less
    // regeneration (0.3) moved neither.
    stats: { maxHp: 176, regen: 0.4, grove: 0.25 },
    perk: 'Grove Warden: +25% damage near trees, regenerates',
    ult: 'overgrowth',
    ultName: 'Overgrowth',
    ultDesc: 'Vines burst over the whole screen, rooting every foe for 3s.',
  },
  berserker: {
    id: 'berserker',
    short: 'Berserk',
    name: 'Ylva Wolf-Tooth',
    title: 'Berserker',
    sprite: 'berserker',
    pose: 'berserker_pose',
    weapon: 'twinaxes',
    unique: ['twinaxes'],
    targeting: 'Leaps at a foe ahead; chops nearby foes on landing',
    color: '#e43b44',
    // Bloodrage: the lower her health, the harder and faster she strikes, up to rage.might more
    // damage and rage.haste faster weapons at none left (Player.rage).
    stats: { maxHp: 40, speed: 1.15, rage: { might: 0.3, haste: 0.15 } },
    perk: 'Bloodrage: up to +30% damage & +15% attack speed as health falls, +15% speed',
    ult: 'frenzy',
    ultName: 'Red Frenzy',
    ultDesc: 'For 5s she chops in all directions. Each kill heals 3%.',
  },
  witchhunter: {
    id: 'witchhunter',
    short: 'Hunter',
    name: 'Mercy Crane',
    title: 'Witch Hunter',
    sprite: 'witchhunter',
    pose: 'witchhunter_pose',
    weapon: 'crossbow',
    unique: ['crossbow'],
    targeting: 'Prioritizes strong foes',
    color: '#c0cbdc',
    // Inquisition: `bane` more damage on champions, crypt lords and bosses, from all she has.
    // Her health, 100, was 130 from 22 November 2026; with it she outlived every other hero on Normal
    // without the Armory (1.86 times the roster's median over 16 seeds), so 110 since the balance
    // round of 23 November 2026: 1.32 times there, 1.09 on Veteran with half the Armory.
    stats: { maxHp: 110, speed: 1.05, crit: 0.1, bane: 0.3 },
    perk: 'Inquisition: +30% damage to champions, lords & bosses, +10% crit',
    ult: 'purge',
    ultName: 'Purge',
    ultDesc: 'For 4s foes are slowed by half; every bolt flies three at once and bursts.',
  },
  eanasir: {
    id: 'eanasir', short: 'Ea-nasir', name: 'Ea-nāṣir', title: 'Copper Merchant',
    sprite: 'eanasir', pose: 'eanasir_pose', weapon: WHIP_ID,
    unique: [WHIP_ID, GOOD_COPPER_ID], start: [WHIP_ID, GOOD_COPPER_ID], color: '#c28569',
    targeting: 'Whip seals a foe. Your next copper disc hits it 50% harder',
    startDesc: 'Whip + Medium Quality Copper. Evolve Whip with Gauntlets of Might to open Phoenix Heart; the Heart forges rank-8 copper into High Quality Copper (not for sale). Evolutions require a chest.',
    stats: { maxHp: 100, armor: 1, greed: 1.25 },
    perk: 'Private stock: +25% gold; never encounters himself',
    ult: 'liquidation', ultName: 'Liquidation',
    ultDesc: 'Three rings of stamped copper close on your casting spot, striking foes and drawing them inward.',
    unlock: 'Accept all six Poor Quality Copper weapons from Ea-nāṣir, then win the run with them. Phoenix evolutions count.',
  },
};

for (const recruit of RECRUITS) {
  const { id, name, title, short = title, stats, perk, targeting, color, ultimate, floating } = recruit;
  const signature = SIGNATURES[id];
  const { ult, ultName, ultDesc } = HEROES[ultimate];
  HEROES[id] = { id, name, title, short, sprite: id, pose: id + '_pose',
    stats, perk, targeting, color, ult, ultName, ultDesc, floating, weapon: signature.id, unique: [signature.id] };
}

// The weapons a hero starts a run with, each at level 1.
export const startWeapons = (hero) => hero.start || [hero.weapon];

// Every weapon that is no hero's signature (evolutions aside): any hero may find these.
export const SHARED_WEAPONS = Object.keys(WEAPONS).filter((id) => !WEAPONS[id].evolved && !WEAPONS[id].special && !Object.values(HEROES).some((h) => h.unique.includes(id)));

// The weapons a level-up may offer a hero: his own signature, then those shared by all.
export const weaponsFor = (hero) => [...hero.unique, ...SHARED_WEAPONS];

// Unlock order lives in shared/profile.js (enforced by the server): five minutes on the clock
// with one hero bring in the next.
export { HERO_ORDER } from '../shared/profile.js';

// A hero as drawn: his roster entry, whatever look an older save's settings name.
export function heroLook(id) {
  return HEROES[id];
}
