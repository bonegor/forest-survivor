// A single run: owns every system and runs the update/draw loop.

import { diffFor, nightmareFor, moveFor } from '../data/difficulty.js';
import { oathFlags, oathGold } from '../data/oaths.js';
import { dailyDate, dailyOaths } from '../data/daily.js';
import { BOONS, trophyChoices } from '../data/boons.js';
import { FUSION, fusionOf, fusionWith, infuseOf } from '../data/fusions.js';
import { Gas, shieldTakes } from './pressure.js';
import { STALL, WARES, price } from './stall.js';
import { lastMoments } from '../shared/history.js';
import { HEROES, startWeapons, weaponsFor } from '../data/heroes.js';
import { WEAPONS, MAX_WEAPON_LEVEL, MAX_WEAPONS, MAX_RELICS, RANDOM_EVOLUTION, HEX_BURST } from '../data/weapons.js';
import { COPPER_IDS, WHIP_ID, WHIP_EVOLUTION, isCopper, isCursedCopper } from '../data/copper.js';
import { PASSIVES, PASSIVE_IDS, FILLERS, FILLER_IDS, FILLER_ROOM, BLESSING, OVERCHARGE, TORC } from '../data/passives.js';
import { ENEMIES, CRYPT_LORD, LORD_COUNTER, openingTomb } from '../data/enemies.js';
import { DAWN_PHASE, FLOORS, monsterHp, minuteOf, HORDE_CAP, RANKED_BOSS_EVERY } from '../data/waves.js';
import { mapFor, foeAt } from '../data/maps.js';
import { RANKS, heroUnlockTime, countedKills } from '../shared/profile.js';
import { killCredit } from '../shared/population.js';
import { RARITIES, SLOT_NAMES, rollItem, rarityOdds, sanitizeGear, itemPrice, lordDrop, itemName, itemLines, canEquipItem, cryptArmFor, itemBaseName, itemIdentified } from '../shared/items.js';
import { SPR, TINTS, walkFrame, idleFrame, PALETTE_CSS, sprite } from '../engine/sprites.js';
import { SOUL_RELEASE } from '../art/hero-fall.js';
import { sfx, weaponSfx, playMusic, stopMusic, cutToMusic, primeMusic } from '../engine/audio.js';
import { ARRIVAL, LOW_HP, CARD_END, stirWords } from './arrival.js';
import { DAWN_BURN, dawnFront, drawDawnLight } from './dawn-fx.js';
import { ULT_LAUNCH, RECEIPT, compact, ultBlow } from './ultimate.js';
import { WARN, eventWords, sideWord, RECORDS, RECORD_GRACE, LOCK_KIND, LOCK_GAP } from './events.js';
import { view } from '../engine/view.js';
import { input, padKey } from '../engine/input.js';
import { rand, pick, chance, TAU, clamp, damp, weighted, mulberry32, hash2, ease, hexToRgb, makeCanvas, fmtTime } from '../engine/util.js';
import { Player, ULT_DURATION, FURY, COOLDOWN_FLOOR, QUICKSAND, LOW_HEALTH, lowHealthAlpha } from './player.js';
import { heroAttackPose, strikeClip } from './hero-animation.js';
import { watchbladeBashReady } from '../expansion/weapons/sentinel.js';
export { strikeClip } from './hero-animation.js';
import { runSpoils } from '../shared/spoils.js';
import { Weapon, aimAt, SWORD_ARC, SWORD_R, swingAngle } from './weapons.js';
import { faceAttack } from './facing.js';
import { CopperRecall } from './weapons-copper.js';
import { Enemy, makeEnemyPool, drawNightEdge, THIEF_LOOT, HOVER } from './enemies.js';
import { maskHorde, maskBosses, keepHorde, putHorde, maskFromLayer } from './horde-over.js';
import { gpuBatch, MASK_SHOW, MASK_CUT, MASK_SKIP } from '../engine/glbatch.js';
import { Pickup } from './pickups.js';
import { Particles, PC, P } from './particles.js';
import { Numbers } from './numbers.js';
import { Lighting, LIGHT_COLORS, dayLightShare } from './lighting.js';
import { SpatialGrid } from './grid.js';
import { jostle, CROWD } from './crowd.js';
import { Spawner } from './spawner.js';
import { Forest } from './forest.js';
import { BIOMES } from './biomes.js';
import { Weather } from './weather.js';
import { makeHazards } from './hazards/index.js';
import { Dungeon, cryptLords, cryptLook, cryptHasEaNasir } from './dungeon.js';
import { Hud, SHRINE_COLORS, SHRINE_INFO } from './hud.js';
import { releaseProjectile } from './projectiles.js';
import { explode, slashLands, Ring, BossFall, BOSS_FALL, Beam, Whirl, ArrowRain, ShadowDance, Meteor, Sanctum, Overgrowth, Frenzy, Purge, FRENZY, ultFlash, prewarmUlt, stunFoe, rootFoe } from './effects.js';
import { REACT, exposed, isHeavy, scalds, combusts, react } from './reactions.js';
import { shadowSprite, glow, splatSprite, vignette, groundRing } from './fxsprites.js';
import { Minion } from './minions.js';
import { Hints } from './hints.js';
import { Loot } from './loot/loot.js';
import { Kit } from './loot/kit.js';

const tmp = [];
const CONTACT_SOUND_KINDS = new Set(['aura', 'miasma', 'lantern', 'starfall', 'copper_area', 'copper_orbit']);
// How far behind the hero coins and potions in the forest last (a few screens).
const PICKUP_FAR = 1400;
// How hard the hero's blows throw a foe back: px/s per point of a blow's kb, before the foe's
// own weight and resistance. A third of the old 75 since 15 October 2026 (the user's call).
export const KNOCKBACK = 25;
// How long each big beat holds every screen back, in real seconds (Game.moment): a boss's fall
// (its 1.1 s slow motion and flash), a crypt lord's (0.8 s), a revive's.
export const MOMENT = { boss: 1.3, lord: 1, revive: 1.1, levelup: 0.25 };
// A champion's fall (Game.killEnemy, the review of 22 November 2026, CF-4): the world holds `stop`
// real seconds (the hero and the HUD go on, as under the ultimate's launch), never again within
// `gap`; a jolt of the camera (`shake`, never the hero); a gold beam `beam` s, `h` px tall where its
// chest comes down. The stop is the game screen's alone (Game feel) and goes with SCREEN SHAKE off.
export const CHAMP_FALL = { stop: 0.07, gap: 1, shake: 0.3, beam: 0.5, h: 70 };
// A blow struck by hand in a crypt that lands (Game.handLanded, CF-7): the world, the hero with it,
// holds `stop` real seconds (`big` for a crit or a killing blow), once a press and not again within
// `gap`, with a camera kick of `shake` (`bigShake`) and a low knock. The game screen's alone, as above.
export const HAND_HIT = { stop: 0.03, big: 0.05, gap: 0.25, shake: 0.2, bigShake: 0.3 };
// The gold a boss leaves where its trophy would stand when the night is already won (bossDefeated):
// half its pile again.
export const TROPHY_GOLD = 30;
// Seconds of the night's clock after a Ranked lord falls before the next may come (Spawner lordRest).
export const RANKED_LORD_REST = 20;
// A Dungeon Run floor's guardian leaves one piece of gear, always (27 October 2026: the Dungeon
// gave none, so a hero was better built in Survival). It rolls as a crypt lord's would at this
// minute and depth, floor by floor: the first as by the start at 5:00, the last floor's as three
// crypts out at dawn. Luck plays no part (shared/items.js rarityOdds), as with the lords.
export const GUARDIAN_GEAR = [{ minute: 5, depth: 1 }, { minute: 10, depth: 2 }, { minute: 15, depth: 3 }];
// A Dungeon Run floor's guardian's health, floor by floor, times his own and the difficulty's (MO-11,
// 22 November 2026: at 1.3 and 4 a full-Armory Elite hero felled the Butcher in a median 15 s, before
// his second telegraph, and the Lord of Cinders, the run's finale, in 30). The Butcher has twice his
// old health, the Lord half again his: at ten times it, about a minute, no bot hero lived through his
// fight on Elite, where three in nine had; at six as many live. The Crypt's Bone King keeps his 0.65:
// at 1 or 1.3 a Veteran half-Armory Sorcerer or Necromancer fell to him where they had felled him.
// The seal's thaw is a share of it (dungeon.js THAW), so it keeps step.
export const GUARDIAN_HP = [0.65, 2.6, 6];
// The levels whose level-up is a milestone, with a stamp and a stinger of its own (LevelUpOverlay).
export const MILESTONES = [10, 25, 50, 100];
// The most banners on screen at once.
export const BANNERS_MOST = 2;
// A piece of gear walked over, by rarity (Game.gearTaken): the ring about the hero (px out, s,
// thickness), the beam where it lay (s, px tall), its sound, and a Legendary's flash and shake.
export const GEAR_TAKEN = [
  { ring: 26, ringT: 0.35, thick: 2, sound: 'pick' },
  { ring: 26, ringT: 0.35, thick: 2, sound: 'pick' },
  { ring: 40, ringT: 0.5, thick: 2, beam: 0.8, h: 90, sound: 'reveal', pitch: 1.2 },
  { ring: 55, ringT: 0.5, thick: 2, beam: 1.1, h: 120, sound: 'epic' },
  { ring: 70, ringT: 0.6, thick: 3, beam: 1.4, h: 160, sound: 'legendary', flash: 0.25, shake: 0.3 },
];
// Seconds from the killing blow. The staged falls need time for the hands-and-knees
// pause, the final collapse and the departing soul before results appear.
const ORIGINAL_DEATH = { drain: 1, flash: 0.12, fall: 0.45, name: 1.1, end: 2.8 };
export const DEATH = { ...ORIGINAL_DEATH, name: SOUL_RELEASE, end: SOUL_RELEASE + 1.7 };
// Any earlier boss left when the timer and final-boss objectives are met burns away during
// the victory transition. The final boss itself must be slain (burnBoss). The horde burns as the
// dawn's light sweeps the screen from the east (BS-3: dawn-fx.js, where DAWN_BURN lives now).
export { DAWN_BURN } from './dawn-fx.js';
// The night's last seconds that tick once its last boss is slain (BS-10: Game.update, a rising
// tally note each whole second; the HUD's clock opens each in white, at its own size).
export const DAWN_COUNT = 10;
// The options' FLASHES: SOFT (27 October 2026): no white flash over the screen or a boss's bar
// brighter than this, crits in one steady gold, no white pulse.
export const FLASH_SOFT = 0.2;
// A foe's pieces thrown along the blow that killed it (Game.deathFx, the review of 22 November 2026),
// px/s added to each: `base` times its overkill's share (`min` for a chip kill, 1 at an exact
// one-shot, up `over` a whole health more, `max` at most), `crit` times for a crit, flattened `flat`
// up and down as the ground is; its kind's burst within `spread` rad of the blow's way, its decal
// thrown `decal` px that way. Late in the night nearly every kill is an overkill: hence the cap.
export const DEATH_PUSH = { base: 40, min: 0.6, max: 1.8, over: 0.4, crit: 1.4, flat: 0.7, spread: 1.1, decal: 3 };
const NO_BLOW = Object.freeze({}); // a death with no blow's way (deathFx)
// The kill streak (28 October 2026, the 27 October review's C7): kills with no lull of `hold`
// seconds of the world's time between them (Game.update), kept for the record (Game.stats.maxCombo,
// the save's best.combo) and no longer shown. The owner's, the same day: "the combo counter on the
// right actually doesn't make sense, since apart from the very early game, the monsters just keep on
// spawning so quick that it just keeps on rising. Let us make sure to nicely flash damage numbers
// instead": its count, its named tiers and their stings are gone, and every damage number flashes
// white as it pops (numbers.js).
export const COMBO = { hold: 2 };
// Going into a crypt is meant: the hero stands on its steps (CRYPT_STEPS: half as wide, how far
// below the door) pushing up for CRYPT_PUSH seconds, half a second, while a prompt fills over the
// door (Hud.drawCryptDoor); stepping off or letting go starts over.
export const CRYPT_STEPS = { w: 9, below: 9 };
export const CRYPT_PUSH = 0.5;

// What a crypt wears inside (its Dungeon look), by its crossroads (key 'i,j') and the night's look
// (game/biomes.js, the Darkwood's without one): the look's own (the Sunscorch's sandstone tombs, the
// Frostfell's ice caves, the Abyss's Inferno), else one in three an Undercroft (dungeon.js
// cryptLook) and the rest as the night's minute makes it, as in the Darkwood and the Bloomvale.
export function cryptLookFor(key, look = BIOMES.forest) {
  return look.crypt.inside || cryptLook(key);
}

// A crypt's name, by its crossroads (key 'i,j') and the night's look: what its look calls its
// crypts (the Sunscorch's Tombs and Necropolises, the Abyss's Pits...; the Darkwood's CRYPT_KIND),
// and one that wears the Undercroft's look (cryptLookFor, as it is entered) is an Undercroft.
export function cryptName(key, look = BIOMES.forest) {
  const [a, b] = key.split(',').map(Number), kinds = look.crypt.kinds || CRYPT_KIND;
  const kind = cryptLookFor(key, look) === 'undercroft' ? 'Undercroft' : kinds[Math.floor(hash2(a, b, 41) * kinds.length)];
  return `${kind} of ${CRYPT_OF[Math.floor(hash2(a, b, 42) * CRYPT_OF.length)]}`;
}

// The weapon each evolution grows from (WEAPONS' evo.into), for a fusion's partner to be named as
// the player must first find it (Game.fuseState).
const BASE_OF = {};
for (const k in WEAPONS) if (WEAPONS[k].evo?.into) BASE_OF[WEAPONS[k].evo.into] = k;
// A weapon a fusion may take (Game.fusable): evolved, his own (not worn), not fused, no copper.
const fusible = (w) => w.evolved && !w.fromGear && !w.parts && !w.def.copper;
// A weapon an Overcharge strengthens (Game.overTarget): one with damage or damage over time to raise.
const overcharges = (w) => w.s.dmg > 0 || w.s.dot > 0;
// Whether he holds a relic that evolves every weapon (evolvesAny: the Phoenix Heart).
function holdsEvolvesAny(p) {
  for (const id of p.passives.keys()) if (PASSIVES[id].evolvesAny) return true;
  return false;
}
// What Game.evolvable gives with no weapon ready: one list for every frame, never added to.
const NONE_READY = Object.freeze([]);

// Whether a card is one of the fillers a level-up falls back on once fewer upgrades are left than
// it offers (data/passives.js FILLERS). With nothing else left a level-up shows just these, and
// the player may tick ALWAYS on one: the run's level-ups then take it unseen (Game.autoPick).
export const isFiller = (c) => FILLER_IDS.includes(c.type);

// What a card weighs in the pool a level-up and a chest draw from (Game.upgradePool): a weapon
// he holds grows (held), a new weapon (fresh), the hero's own signature weapons, held or new
// (signature: the owner's, 27 October 2026), a relic he holds grows (relic, times its own weight),
// a new relic (freshRelic, likewise), and that new relic again if it is the partner of a weapon he
// holds that hasn't evolved (partner: the owner's, 27 October 2026; silent, no card says so).
export const CARD_WEIGHT = { held: 3, fresh: 1, signature: 6, relic: 2, freshRelic: 0.55, partner: 2.5 };
// The owner's (27 October 2026): a level-up screen after SIGNATURE_PITY screens in a row without
// one of the hero's own signature weapons offers one for certain (Game.sureSignature).
export const SIGNATURE_PITY = 2;

// The hero is always found: a ring on the ground in his own colour (HEROES color), softly
// pulsing, turning red under a third of his health, drawn again over the scene when something
// stands in front of him (a foe, a minion, a boss); and he himself is drawn last, over everything
// of the world (Game.drawHero): the owner's (27 October 2026) "Some attacks, like lighthouse seem
// to cover the hero. Hero must always be on top of everything". No line round him: the owner's
// (20 October 2026) "hero has an outline that is too bright. Undo that bright outline, we dont
// need it because the hero is visible since its always in center". The ring is `w` px wide and
// wider than his boots and the bar under him (18 HUD px), so its sides always show (at 9 × 4, 1 px,
// his boots hid its back and his bar its front: the review of 22 November 2026).
export const HERO_MARK = { rx: 13, ry: 6, w: 2, low: 0.3, hurt: '#e43b44' };
// He blinks only through a long grace (a revive's 2.5 s, waking by a crypt 3 s, climbing back out
// of one 1.5 s), never the 0.22 s after a blow, a dodge's 0.3 s or an ultimate's launch (0.3 s): at
// that length the blink hid him for half of every hit (Game.placePlayer).
export const HERO_BLINK = 0.3;
// The ultimate ready to fire (Player.fury full, not locked, not running): a second ring round his
// own, `grow` art px out, in the fury orb's pink, pulsing at the orb's ALMOST pace (drawHeroRing).
const FURY_READY = { grow: 2, color: '#f6757a', rate: 7 };


// A foe the hero's weapons may pick out, to aim, cast or chain at (nearestEnemy, nearestEnemies,
// enemiesOnScreen): alive, no prop (a barrel or a crate breaks only to what happens to hit it),
// and not still rising out of the ground. A monster that rises (def.rise) is passed over for the
// first 0.45 s of its 0.75 s rise, while spawnT is above 0.3; every other one fades in within a
// quarter second and is never passed over. A blow that lands where one rises still hurts it.
export const targetable = (e) => !e.dead && !e.prop && e.spawnT <= 0.3;

// On a Dungeon Run floor a foe may stand in the rock (Dungeon.throughWalls), where the hero's shots
// break on the wall's face (projectiles.js, Dungeon.solid): it seems this much farther (squared px)
// to his weapons' aim, taken only when no foe on open ground is in reach.
const IN_ROCK = 1e12;

// The ultimates laid over the world rather than about the hero: Overgrowth's vines and the foes
// they hold, the Arrow Rain's storm. A change of world (a crypt's door, the stairs, a faint) ends
// them (Game.clearTransient); those about him (persistent effects) go with him.
const WORLD_ULTS = new Set(['overgrowth', 'arrowstorm', 'liquidation']);

// Game.dropSpots: how far apart two drops lie, side by side or one above the other, and where the
// second goes from the first when neither way is open (a tile on, any way).
const DROP_GAP = 10;
const DROP_SIDES = [[DROP_GAP, 0], [0, DROP_GAP]];
const DROP_ON = [[16, 0], [-16, 0], [0, 16], [0, -16]];

// What each broken barrel, crate, urn or lantern leaves, by weight: at plain luck the weights
// are the odds, and every one holds something. The user's (16 October 2026): "one third of boxes
// have potions, one third has rage powerup, one tenth has a magnet, and the rest have gold" or
// the rarer finds. So a third a potion, a third a fury orb, a tenth a Scroll of Gathering, and
// of the 23% left gold the most (a fifth of all), now and then an elixir or a Frost Rune, and
// a Holy Relic half as often. The horde leaves none of these but the odd coin and fury orb
// (Game.killEnemy). Luck multiplies the rare treasures' weights, so better luck only ever makes
// each of them likelier.
// Seconds a broken box's loot waits before it pops out (breakProp).
export const PROP_HOLD = 0.2;
// The owner's (22 October 2026): "Reduce the number of pickups by half and let it be so that the
// pickups fly a bit away when we break the box, like 2 spots away, perpendicular to hero movement,
// but not far, just so we dont directly pick them up". So half the boxes hold nothing (empty), and
// what one holds hops `toss` px to one side of the way the hero walks (of the way to the box when
// he stands), and waits there to be walked over: the magnet doesn't pull it (Pickup opts.box).
// November 14: halve the remaining pickup drops again, from one in two boxes to one in four.
export const PROP_DROP = { empty: 0.75, toss: 26 };
// A boss's loot comes out as a fountain (bossDefeated), all of it held and then thrown, with no die
// of its own (a Pickup rolls the same however it is held or tossed): coin i of n leaves first + i ×
// gap game seconds after the fall (the first ones inside its slow motion) for a ring r px out, every
// third coin `step` px farther, flattened by `flat`; the gold pile after `pile`; the chest after
// `chest`, out of a beam [s, px tall], landing with its thud; the trophy after `trophy`, in a beam of
// its own. A crypt lord's coins likewise, on a smaller ring (LORD_LOOT; its gear, chest and altar as
// ever).
export const BOSS_LOOT = { first: 0.1, gap: 0.025, r: 22, step: 9, flat: 0.85, pile: 0.35, chest: 0.55, trophy: 0.75, beam: [1.2, 130], trophyBeam: [1, 110] };
export const LORD_LOOT = { first: 0.08, gap: 0.03, r: 16, step: 6, flat: 0.85, pile: 0.3 };

// find (1 a rare find, 2 the rarest) is only how a box tells what it held as it pops out
// (BOX_FIND, Game.boxFind), never the odds: those are the weights alone.
export const PROP_LOOT = [
  { kind: 'potion', w: 1 / 3 },
  { kind: 'fury', w: 1 / 3 },
  { kind: 'magnet', w: 1 / 10, lucky: true },
  { kind: 'coins', w: 0.08 },
  { kind: 'goldpile', w: 0.08 },
  { kind: 'elixir', w: 1 / 75, lucky: true, find: 2 },
  { kind: 'frostrune', w: 1 / 75, lucky: true, find: 1 },
  { kind: 'relic', w: 1 / 150, lucky: true, find: 2 },
  // The timed finds (takePowerUp): a hundredth each; the Treasure Map and the Cursed Skull half as often.
  { kind: 'wildcap', w: 1 / 100, lucky: true, find: 1 },
  { kind: 'ward', w: 1 / 100, lucky: true, find: 1 },
  { kind: 'mirror', w: 1 / 100, lucky: true, find: 1 },
  { kind: 'map', w: 1 / 200, lucky: true, find: 2 },
  { kind: 'skull', w: 1 / 200, lucky: true, find: 2 },
];
// How a rare find out of a broken box tells itself as it pops out (Game.boxFind), by its
// PROP_LOOT find (28 October 2026): 1, a bright two-note chime and a short beam of its own light;
// 2, the rarest, a stronger sting, a taller beam and its name over where it lands (Numbers.text,
// 1.6 s), which shows a Cursed Skull for what it is before he walks onto it. Presentation only.
export const BOX_FIND = [null, { sound: 'find', beam: 0.4, h: 70, tag: false }, { sound: 'treasure', beam: 0.6, h: 110, tag: true }];
const BOX_FIND_NAMES = { elixir: 'Elixir', relic: 'Holy Relic', map: 'Treasure Map', skull: 'Cursed Skull' };

// The timed finds (Game.takePowerUp): [name, what it does, colour, seconds].
export const POWER_UPS = {
  wildcap: ['Wild Mushroom', 'Double damage and +30% speed for 10s', '#e43b44', 10],
  ward: ['Ward Bubble', 'Nothing can touch you for 5s', '#2ce8f5', 5],
  mirror: ['Mirror Shard', 'Every weapon strikes once more for 10s', '#8fb8ff', 10],
};
// The most Cursed Skulls one run can take (Game.cursedSkull).
export const MAX_SKULLS = 3;

// What a hand-struck weapon is called on to do, for the crypt's banner (Game.enterCrypt).
const STRIKE_VERB = { bow: 'shoot', fireball: 'cast', meteor: 'cast', daggers: 'throw', summon: 'raise the dead', smite: 'smite', roots: 'call the roots', leap: 'leap', crossbow: 'shoot' };
// How near the hero a blow struck by hand breaks a box (Game.breakBoxes): px past the box's own
// reach (Enemy.hr), so every box on the tiles round him, the corners too, and none two tiles off.
const BOX_REACH = 20;

// Crypt names, picked by the crossroads; the night's minute picks the stone.
const CRYPT_KIND = ['Crypt', 'Barrow', 'Tomb', 'Ossuary', 'Sepulchre', 'Vault'];
// Survival and Ranked reach triple starting damage at dawn. Dungeon floors use their own curve.
const DMG_AT_DAWN = 3, DUNGEON_DMG_AT_DAWN = 5;
const oldDmgScale = (ph) => 1 + ph * 0.025 + Math.max(0, ph - 10) * 0.06 - Math.max(0, ph - 20) * 0.04 + Math.max(0, ph - 30) * 0.1;

const CRYPT_OF = ['the Hollow King', 'Saint Aldwyn', 'the Nameless', 'Mourn', 'the Weeping Widow', 'Old Bones', 'the Last Knight', 'the Ashen Monk', 'the Drowned', 'Vesper', 'the Pale Hunt', 'Black Ondra'];
// How many of a crypt's lords, in its banners.
const LORDS_WORD = ['No', 'One', 'Two', 'Three', 'Four'];

export class Game {
  constructor(o) {
    this.mode = o.mode;
    // Normal or Veteran (data/difficulty.js), as chosen; Veteran without.
    this.diff = diffFor(o.mode, o.diff);
    this.diffId = this.diff.id;
    // A Nightmare, three times the monsters (data/difficulty.js NIGHTMARE), as chosen: Veteran only,
    // never on Ranked.
    this.nightmare = nightmareFor(o.mode, o.nightmare, this.diffId);
    // The oaths the night is sworn under (data/oaths.js, G4 of 21 November 2026): flags (oath.iron
    // and so on) every rule they change reads; none outside Survival.
    this.oath = oathFlags(o.oaths, o.mode);
    // Where the night is spent (data/maps.js): Survival's map as chosen, the Darkwood without one
    // (the tests, the bots, the tools) and for Ranked and the Dungeon Run.
    this.map = mapFor(o.mode, o.map);
    this.settings = o.settings || {};
    // The run's seed (its weather, its crypts, an Abyss's lava or void), rolled; a Daily Night's
    // own in its place (data/daily.js), the roll still made so the dice that follow fall as ever.
    const rolled = Math.floor(Math.random() * 2 ** 31);
    this.seed = Number.isInteger(o.seed) ? o.seed >>> 0 : rolled;
    this.daily = typeof o.daily === 'string' ? o.daily : null; // the Daily Night's day, if it is one
    // The reactions' own (game/reactions.js): when each word was last said over the field, and
    // the splash bursts drawn this second.
    this.reactSaid = {};
    this.reactBursts = { t: -Infinity, n: 0 };
    this.hexBursts = { t: -Infinity, n: 0 }; // and a Hex curse's bursts this second (hexBurst, HEX_BURST)
    this.duration = this.mode === 's15' ? 15 * 60 : Infinity;
    this.rankedBest = o.rankedBest || 0; // personal best to beat in Ranked
    this.rankIdx = 0;
    this.pace = o.pace || 1; // how much faster than real time the run goes: real time (1) since 21 October 2026
    // How fast the hero and the monsters move (data/difficulty.js moveFor): the bots' too.
    this.move = o.move ?? moveFor(o.mode, this.diffId);
    // How many weapons and relics the hero may carry: the Armory's (shared/profile.js metaBonuses:
    // three of each, one more a rank of Arsenal or Reliquary), unless a run says otherwise (the
    // bots try what a hero can do with fewer slots); never more than MAX_WEAPONS, MAX_RELICS.
    this.maxWeapons = Math.min(MAX_WEAPONS, o.maxWeapons ?? o.meta?.weaponSlots ?? MAX_WEAPONS);
    // The Oath of Few Hands: a slot fewer, though never fewer than he starts with (Player).
    if (this.oath.hands) this.maxWeapons = Math.max(startWeapons(HEROES[o.hero] || HEROES.knight).length, this.maxWeapons - 1);
    this.copperLostWeapons = new Set();
    this.maxRelics = Math.min(MAX_RELICS, o.maxRelics ?? o.meta?.relicSlots ?? MAX_RELICS);
    // What the profile has opened (shared/profile.js openFor): { weapons, relics, ult }, the shared
    // weapons and the relics a run may find and whether the hero's ultimate is open. None given,
    // everything is (the tests, the bots unless they play as a profile).
    this.open = o.open || null;
    // The fusions this browser has seen made (shared/history.js knownFusions), whose recipes the
    // cards may name (fusionKnown); none given, all are (the tests, the bots).
    this.fusions = o.fusions || null;
    // The hero five minutes on the clock bring in, announced as the clock passes them.
    this.unlocks = o.unlocks || null;
    this.time = 0;
    this.floorTime = 0;
    this.frame = 0;
    this.state = 'play'; // play | levelup | chest | item | paused | dying | dawn | cleared | descend | travel | over
    this.levelComplete = false;
    this.finalBossDefeated = false;
    this.overtimeWarned = false;
    this.dawnSting = 0; // a night won's fanfare, waiting out the last boss's fall (victory), dawn seconds
    this.dawnTick = 0; // the last whole second of a won night that ticked (update, DAWN_COUNT)
    this.timeScale = 1;
    this.bossPower = 1;
    this.kills = 0;
    this.killEffort = 0; // fractional progression credit, fixed at each kill's population rate
    this.gold = 0;
    this.stats = { damage: 0, damageTaken: 0, gold: 0, bosses: 0, chests: 0, maxCombo: 0, minHp: 1, fromBoss: 0, fromMobs: 0, fromShots: 0, bossLog: [], killedBy: null, wounds: {} };
    // wounds: the damage taken by who dealt it, a foe by its kind, a boss by his name, a shot as its
    // shooter's (Player.hurt), for the results' wounds line (ui/gamescreen.js woundLines).
    this.cam = { x: 0, y: 0, S: 4, W: 480, H: 270, pxW: 1920, pxH: 1080 };
    this.trauma = 0;
    this.hurtFlash = 0;
    this.whiteFlash = 0;
    this.calm = 0;
    this.dawn = 0;
    // The dawn's sweep (BS-3, victory and update): the horde it has burned of how many stood, its
    // finale played, its banner and that banner's words before the count.
    this.dawnBurned = 0;
    this.dawnFoes = 0;
    this.dawnLit = false;
    this.dawnBanner = null;
    this.dawnSay = '';
    this.magnetAll = 0;
    this.skulls = 0; // Cursed Skulls taken this run (cursedSkull)
    this.combo = 0;
    this.comboT = 0;
    // A boss's arrival (arrival.js): the stir before it, its name card, the heartbeat while it is
    // nearly done.
    this.stir = null; // { id, t, after }
    this.stirFor = -1; // the night's boss the stir was for (Spawner)
    this.card = null; // { name, title, color, t, letterbox }
    this.bossBeatT = 0;
    // The ultimate as a moment (ultimate.js): its launch, the world's stop, and its run (kills, damage).
    this.ultLaunch = null; // { type, t, started }
    this.ultStop = 0;
    this.ultRun = null; // { type, name, kills, dmg }
    // Events announced (events.js): { ev, from: [dx, dy] of its side, t }.
    this.warnings = [];
    // The profile's records as they stood when the run began, and those this run has broken.
    this.records = o.records || {};
    this.recordsBroken = new Set();
    // The Codex's locks this run may open as it goes (shared/profile.js runLocks, named by the game
    // screen), each told once as it is reached (checkLocks); none given, none told (the tests, the bots).
    this.locks = o.locks ? [...o.locks] : [];
    // The clock at which this run opens his ultimate for the next (0: nothing to open), taken now
    // as checkLocks takes its lock out once told; the locked fury orb counts down to it (Hud.lockLabel).
    this.ultAt = this.locks.find((l) => l.type === 'ult')?.at || 0;
    this.lockGapT = 0; // till the next may be told (LOCK_GAP); lockT is a foe's and the ui's
    this.stats.bestUlt = null; // { kills, dmg } the run's best ultimate
    this.gemCombo = 0;
    this.gemComboT = 0;
    this.gemRoll = 0; // gems past the chime's climb (Pickup.collect, GEM_CHIME)
    // Soul gems whose bling was drawn this frame and the last (Pickup.drawBling: their glow budget).
    this.gemGlowN = 0;
    this.gemGlowLast = 0;
    // A run of coins, as of gems: its pitch climbs (Pickup.collect, COIN_COMBO).
    this.coinCombo = 0;
    this.coinComboT = 0;
    this.banners = [];
    this.boss = null;
    this.result = null;
    this.pendingLevels = 0;
    // The filler the player chose to take at every level-up once nothing else is left (one of
    // FILLER_IDS, or null: ask). For this run only; the pause menu clears it.
    this.autoPick = null;
    this.phoenixLostAt = null; // the level a Phoenix Heart was spent at this run (Game.relicOffered)
    // A relic's showings for certain (PASSIVES' `sure`) since it last became one to offer:
    // id -> { n: given, lvl: the level whose screen had the last } (Game.sureRelic).
    this.sureShown = new Map();
    this.partnerOffers = new Set(); // fully learned weapons that earned a recipe offer
    // Level-up screens in a row without a signature card (Game.sureSignature): n so far; before,
    // as it stood when the screen of level lvl came (a reroll of it counts from there again).
    this.sigMiss = { lvl: null, before: 0, n: 0 };
    this.banished = new Set(); // 'weapon:axe', 'passive:might': out of the run (the level-up's BANISH)
    this.chestQueue = [];
    this.trophyQueue = []; // a boss's trophies picked up, each its boons to choose from (ui/trophy.js)
    this.bossPatches = []; // a map boss's quicksand and ice lying a while (boss-mechanics.js)
    // The night's merchant (game/stall.js): when the next stall sets up, and the one standing.
    // Survival's at the night's lulls (STALL.night), Ranked's every STALL.every s; stallN set up so far.
    this.stallN = 0;
    this.stallAt = this.mode === 's15' ? STALL.night[0] : STALL.first;
    this.stall = null;
    this.loot = new Loot(this); // the run's belt and stall visits (game/loot/loot.js); it rolls no die
    this.showMap = false;
    this.floor = 1;
    this.objective = '';
    this.floorName = '';
    this.relocT = 0;
    this.fade = 0;
    this.slowT = 0;
    // The big beat playing now (Game.moment): its kind and the real seconds it still holds.
    this.momentKind = null;
    this.momentT = 0;
    this.hostileCount = 0;
    this.propCount = 0;
    // Gear worn into the run (kept between runs), and the crypts off the forest roads.
    this.gear = sanitizeGear(o.gear);
    this.itemQueue = [];
    this.sealedGear = o.sealedGear === true;
    this.collectedGear = [];
    this.fieldArm = null;
    this.hasTriedCryptArm = false;
    this.trialFinds = new Set(); // Extracted copies that still grant a field trial.
    this.lastHunt = null;
    this.itemsFound = 0; // pieces of gear dropped this run; the server keeps no more new ones than this
    // The save's run count as the run began (the seed of the stall's stock, shared/trade.js), and
    // the run's copy of the shared stash and of the banked gold with every move made with them.
    this.runFrom = Number.isSafeInteger(o.runFrom) ? o.runFrom : 0;
    this.kit = new Kit(this, { stash: o.stash, bank: o.bank }); // the run's stash, bank and gear moves (game/loot/kit.js); no die
    this.gearThenWin = false; // the Dungeon's last guardian is down; finish after its reward beat
    this.crypts = [];
    this.cleared = new Set();
    this.lost = new Set(); // crypts the hero left before their last lord fell, or fainted in: shut to him
    this.inCrypt = null; // the crypt the hero is in; the night's clock stands still meanwhile
    this.hazards = null; // what the map's sky does to the fight (game/hazards: gusts, the dust haze), if anything
    this.boxBlowAt = null; // when the blow he last struck by hand lands on the boxes about him (breakBoxes)
    this.cryptsOpen = o.crypts !== false; // the balance bots keep to the forest unless asked
    this.cryptDoor = null; // the crypt door whose steps the hero stands on (update)
    this.nearDoor = null; // inspect from the approach before committing to the stairs
    this.roadDoor = null; // the fork where the footpath leaves the caravan or sled road
    this.evoReady = []; // the weapons the next chest opened will evolve (update: evolvable)
    this.fuseReady = null; // or, with none, the two it will fuse (update: fusable)
    this.milestones = new Set(); // the milestone levels (MILESTONES) whose stinger has played
    // The first run's hints (hints.js), where the game screen asks for them (o.hints), with the
    // way to keep the settings that remember them (o.saveSettings).
    this.hints = o.hints ? new Hints(this, this.settings, o.saveSettings || (() => {})) : null;
    this.cryptTime = 0; // play time spent in crypts, where the night's clock stands still

    this.enemies = [];
    this.minions = [];
    this.projectiles = [];
    this.eshots = [];
    this.pickups = [];
    this.effects = [];
    this.fxLook = null; // a boss's death blast's look while it is thrown (deathBlast)
    this.lightAs = null; // and the key its lights take while it is drawn (drawDeathFx)
    this.decals = [];
    this.shrines = [];
    this.drawList = [];
    this.topList = []; // bosses and crypt lords, drawn over the rest
    this.flashCrowd = 0; // draw: foes flashing on the screen this frame (enemies.js FLASH_CROWD)
    // A headless run (tools/headless.mjs, the bots) skips what only the screen shows: particles
    // and the forest's ground pixels.
    this.headless = !!o.headless;
    // The beats only the screen feels (CF-4, CF-7): a champion's fall and a blow by hand landing hold
    // the world a blink. Only the game screen asks (o.feel): tests, bots and tools replay frame for frame.
    this.feel = o.feel === true && !this.headless;
    this.impactT = 0; // a champion's stop still to run (impact), real seconds
    this.impactCd = 0; // till another may come (CHAMP_FALL.gap)
    this.handStop = 0; // a hand blow's stop still to run (handLanded)
    this.handGap = 0; // till another may come (HAND_HIT.gap)
    this.particles = new Particles(this.headless);
    this.numbers = new Numbers();
    this.numbers.enabled = this.settings.numbers !== false;
    this.numbers.steady = this.settings.softFlash === true;
    this.lighting = new Lighting();
    this.grid = new SpatialGrid();
    this.enemyPool = makeEnemyPool();
    this.hud = new Hud(this);

    this.player = new Player(this, o.hero, o.meta);
    // The owner's (21 October 2026): the special ability locked at first. Until a run with the hero
    // lasts PROGRESS.ultTime his fury orb stays empty and the ultimate key does nothing (Player).
    this.player.ultLocked = (!!this.open && !this.open.ult) || this.oath.silence; // and under the Oath of Silence
    // The numbers keep clear of the hero and of the bosses' bodies (numbers.js).
    this.numbers.hero = this.player;
    this.numbers.bodies = this.topList;
    this.heroCovered = false; // something stands in front of him this frame (drawHero)
    this.freeSrc = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
    this.spawner = new Spawner(this);

    if (this.mode === 'dungeon') this.enterFloor(this.floor);
    else {
      // The night's ground (game/biomes.js): the map's look, the Darkwood's without a map (and in
      // Ranked), laid out from the map's world seed.
      this.world = new Forest(this, this.seed, this.look);
      // The night's weather (weather.js): the look's climate, forecast from the run's seed.
      this.weather = new Weather(this, this.look.weather);
      // And what that weather does to the fight, where the look says (game/hazards, 28 October 2026:
      // the Frostfell's gusts, the Sunscorch's duststorm haze); none in the Darkwood.
      this.hazards = makeHazards(this, this.look);
      this.player.x = this.world.start.x;
      this.player.y = this.world.start.y;
      playMusic(this.map.music);
    }
    for (const id of startWeapons(HEROES[o.hero])) this.addWeapon(id);
    this.syncGearWeapons();
    this.syncCam();
    this.cam.x = this.player.x - this.cam.W / 2;
    this.cam.y = this.player.y - this.cam.H / 2;
    // A new save's first nights on Normal (FH-11, data/difficulty.js BLESSING: the game screen's
    // o.blessing, its seconds): a Protection shrine's buff for the first minute, its bar and seconds on
    // the HUD. Told before the map's name, so a banner the screen adds after it (the strongbox's) takes
    // this one's place, not the map's. No dice: a Map's set and a banner.
    if (o.blessing > 0) {
      this.player.addBuff('protection', o.blessing);
      this.banner("The caravan's blessing", `Half damage for your first ${o.blessing} seconds`, '#63c74d', 3);
    }
    // The map's name over its night (The Darkwood's as it always was).
    // A map spent in the sun (its look's sun: 28 October 2026) has no dawn to wait for.
    if (this.mode === 's15') this.banner(this.map.name, 'Survive 15 minutes and defeat the final boss', this.map.color, 3.5);
    else if (this.mode === 'ranked') {
      this.banner('The Endless Night', 'No dawn will come. Last as long as you can.', '#f6757a', 3.5);
      this.rankIdx = RANKS.findLastIndex(([min]) => this.time >= min * 60);
      this.bestBeaten = this.rankedBest > 0 && this.time > this.rankedBest;
    }
    // A night under oaths (Survival's only) names them as it starts, a Daily Night its day, with the
    // gold they raise: the dare the player took (or the day dealt him) is on the field, not only on
    // the trial screen. Three named at most, as the line is cut to the screen.
    const sworn = this.oath.ids;
    if (sworn.length) {
      const names = sworn.length <= 3 ? dailyOaths({ oaths: sworn }) : `${sworn.length} oaths`;
      this.banner(this.daily ? `Daily Night · ${dailyDate(this.daily)}` : `Oaths sworn · heat ${this.oath.heat}`, `${names} · gold +${Math.round((oathGold(this.oath.ids) - 1) * 100)}%`, '#f6757a', 3.5);
    }
  }

  // The look of the night's ground (game/biomes.js), the map's: the Darkwood's without one. What
  // its crypts are called and wear inside go by it too (cryptName, cryptLookFor).
  get look() {
    return BIOMES[this.map.look] || BIOMES.forest;
  }

  // ------------------------------------------------------------- clock --

  get phase() {
    if (this.mode === 'ranked') {
      // The 15-minute night's pace, then a climb that never stops.
      const m = this.time / 60;
      return m <= 15 ? m * 1.4 : DAWN_PHASE + (m - 15) * 0.9;
    }
    if (this.mode === 's15') return (Math.min(this.time, this.duration) / 60) * 1.4;
    const f = FLOORS[this.floor - 1];
    return Math.min(f.cap, f.phase0 + (this.floorTime / 60) * f.rate);
  }

  // What animation runs by: the night's clock, which keeps going in crypts.
  get clock() {
    return this.time + this.cryptTime;
  }

  // Survival and Ranked add the same amount of damage each minute through dawn.
  get dmgScale() {
    const ph = this.phase;
    const dungeon = this.mode === 'dungeon';
    const atDawn = dungeon ? DUNGEON_DMG_AT_DAWN : DMG_AT_DAWN;
    if (ph > DAWN_PHASE) return (atDawn * oldDmgScale(ph)) / oldDmgScale(DAWN_PHASE);
    const progress = ph / DAWN_PHASE;
    return 1 + (atDawn - 1) * (dungeon ? progress ** 2.5 : progress);
  }

  // ------------------------------------------------------------ floors --

  enterFloor(n) {
    const f = FLOORS[n - 1];
    // What lies about the floor he leaves comes with him (sweepLoot) before the floor is cleared away.
    this.sweepLoot();
    this.floor = n;
    this.floorName = f.name;
    this.floorTime = 0;
    for (const e of this.enemies) this.enemyPool.put(e);
    this.enemies.length = 0;
    this.clearTransient();
    this.pickups.length = 0;
    this.decals.length = 0;
    this.shrines.length = 0;
    this.boss = null;
    this.world = new Dungeon(this, n, (this.seed + n * 7919) >>> 0);
    const start = this.world.start;
    this.player.x = start.x;
    this.player.y = start.y;
    this.cam.x = start.x - this.cam.W / 2;
    this.cam.y = start.y - this.cam.H / 2;
    // His raised dead and the Army of the Dead's knights come down with him, as into a crypt.
    this.gatherMinions();
    this.spawner.resetForFloor(f.phase0);
    this.objective = `Slay ${ENEMIES[f.guardian].name}`;
    this.banner(`Floor ${n}`, f.name, n === 3 ? '#f77622' : '#c0cbdc', 3.2);
    playMusic('dungeon-' + f.theme);
  }

  // ------------------------------------------------------------- items --

  addWeapon(id, level = 1) {
    const src = this.freeSrc.shift() ?? 13;
    const w = new Weapon(this, id, src);
    w.level = WEAPONS[id].evolved ? MAX_WEAPON_LEVEL : level;
    w.recompute();
    this.player.weapons.push(w);
    if (this.player.gearWeapons.some(extra => extra.id === id)) this.syncGearWeapons();
    return w;
  }

  // Each landed bad-copper disc claims one slot. Lower ranks go first, then the
  // lower nominal damage per second, a fusion's being both its parts'. Copper
  // (including its evolutions) is never consumed twice. Missing slots fill after
  // ordinary weapons have been replaced. A fusion replaced takes its parts with it:
  // neither is offered or granted again, and their hit channels are freed.
  infestCopper() {
    if (!this.inCrypt || this.player.id === 'eanasir') return false;
    const p = this.player;
    const id = COPPER_IDS.find(id => !p.weapons.some(w => w.baseId === id || w.def.copperSlot === WEAPONS[id].copperSlot));
    if (!id || p.weapons.filter(isCopper).length >= MAX_WEAPONS) return false;
    const power = w => w.parts ? w.parts.reduce((t, q) => t + power(q), 0) : (w.s.dmg || 0) * (w.s.amount || 1) / Math.max(0.08, w.s.cd);
    const old = p.weapons.filter(w => !isCopper(w)).sort((a, b) =>
      a.level - b.level || power(a) - power(b))[0];
    if (old) {
      const at = p.weapons.indexOf(old), gone = [old, ...(old.parts || [])];
      const foes = [...this.enemies, ...(this.forestState?.enemies || [])];
      for (const w of gone) {
        this.copperLostWeapons.add(w.baseId);
        if (w.fx) w.fx.dead = true;
        this.effects = this.effects.filter(fx => fx.w !== w);
        this.minions = this.minions.filter(m => m.w !== w);
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          if (this.projectiles[i].w !== w) continue;
          releaseProjectile(this.projectiles[i]);
          this.projectiles.splice(i, 1);
        }
        for (const e of foes) e.hitT[w.src] = 0;
        if (w !== old && !this.freeSrc.includes(w.src)) this.freeSrc.push(w.src);
      }
      const copper = new Weapon(this, id, old.src);
      copper.level = old.level;
      copper.recompute();
      p.weapons[at] = copper;
    } else {
      if (p.weapons.length >= MAX_WEAPONS) return false;
      this.addWeapon(id);
    }
    // The curse can claim all six slots even before the Armory has opened them.
    this.maxWeapons = Math.max(this.maxWeapons, p.weapons.length);
    this.syncGearWeapons();
    const count = p.weapons.filter(isCopper).length;
    this.banner(`Poor Quality Copper · ${count}/6`, old ? `${old.def.name} replaced. No refunds.` : 'Another slot claimed. No refunds.', '#c28569', 3);
    if (count === MAX_WEAPONS) this.banner('The copper contract is complete', 'Win this run with all six to recruit Ea-nāṣir', '#fee761', 5);
    return true;
  }

  syncGearWeapons() {
    const p = this.player, grants = p.gearRanks.weapons;
    for (let i = p.gearWeapons.length - 1; i >= 0; i--) {
      const w = p.gearWeapons[i];
      if (grants.has(w.id) && !this.ownsWeapon(w.id) && !this.copperLostWeapons.has(w.id)) continue;
      p.gearWeapons.splice(i, 1);
      this.freeSrc.push(w.src);
      this.effects = this.effects.filter(effect => effect.w !== w);
      this.minions = this.minions.filter(minion => minion.w !== w);
      for (let j = this.projectiles.length - 1; j >= 0; j--) {
        const shot = this.projectiles[j];
        if (shot.w !== w) continue;
        this.projectiles.splice(j, 1);
        releaseProjectile(shot);
      }
      for (const enemy of this.enemies) enemy.hitT[w.src] = 0;
    }
    for (const id of grants) {
      if (!this.copperLostWeapons.has(id) && !this.ownsWeapon(id) && !p.gearWeapons.some(w => w.id === id) && this.freeSrc.length) {
        p.gearWeapons.push(new Weapon(this, id, this.freeSrc.shift(), true));
      }
    }
  }

  // The developer panel's (dev/panel.js): a weapon taken away (by its id, or the id it evolved
  // from), his own as freely as any other, but never his last (false: he keeps it). Its hit
  // channel is free for the next weapon; its blades or aura go out, and what else of it is about
  // (pools, shots, the raised dead) fades out at once. A fusion goes with both its parts.
  removeWeapon(id) {
    const p = this.player, w = p.weapons.find((x) => x.id === id || x.baseId === id ||
      (x.baseId === x.id && !WEAPONS[id]?.evo?.random && WEAPONS[id]?.evo?.into === x.id));
    if (!w || p.weapons.length <= 1) return false;
    p.weapons.splice(p.weapons.indexOf(w), 1);
    for (const x of [w, ...(w.parts || [])]) {
      if (!p.weapons.some((y) => y.src === x.src) && !this.freeSrc.includes(x.src)) this.freeSrc.push(x.src);
      x.fx = null;
      for (const fx of this.effects) {
        if (fx.w !== x) continue;
        if (fx.persistent) fx.dead = true; // an orbit of blades, an aura
        else if (fx.dur > fx.t + 0.4) fx.dur = fx.t + 0.4; // a pool, as one that runs out
      }
      for (const s of this.projectiles) {
        if (s.w !== x) continue;
        s.onLand = null; // a flask in the air breaks on nothing
        s.life = Math.min(s.life, 0.15);
      }
      for (const m of this.minions) if (m.w === x) m.life = Math.min(m.life, 0.6);
    }
    this.syncGearWeapons();
    return true;
  }

  // The developer panel's: the night's clock set to any second, and all that runs by it with it.
  // The horde comes from that minute's pocket by itself (phase); timed swarms and bosses whose
  // time has passed count as done, and those still to come, after a jump back too, wait for
  // theirs: none comes on the jump itself. A Dungeon floor's clock moves as far; Ranked's rank and
  // best are as they would be. The game's own clock (clock: hit cooldowns, animations) runs on
  // unbroken, so nothing waits out a jump back.
  setTime(seconds) {
    const t = Math.max(0, seconds), d = t - this.time, sp = this.spawner;
    this.time = t;
    this.cryptTime -= d;
    if (this.mode === 'dungeon') this.floorTime = Math.max(0, this.floorTime + d);
    const ph = this.phase, from = this.mode === 'dungeon' ? FLOORS[this.floor - 1].phase0 + 1.5 : 0;
    sp.eventIdx = sp.events.findIndex((e) => e.at > ph && e.at >= from);
    if (sp.eventIdx < 0) sp.eventIdx = sp.events.length;
    sp.loopAt = 0;
    sp.waveClock = Math.max(0, sp.waveClock + d); // the waves' own clock jumps with it (Spawner.setPiece)
    sp.rewarn();
    if (this.mode === 'ranked') {
      sp.bossIdx = Math.floor(t / RANKED_BOSS_EVERY);
      this.rankIdx = RANKS.findLastIndex(([min]) => t >= min * 60);
      this.bestBeaten = this.rankedBest > 0 && t > this.rankedBest;
    } else if (this.mode === 's15') {
      // Survival's are its map's (data/maps.js bosses), as the Spawner brings them.
      const bosses = this.map.bosses;
      sp.bossIdx = 0;
      while (sp.bossIdx < bosses.length && bosses[sp.bossIdx].at <= t) sp.bossIdx++;
      // A clock jump may skip optional arrivals, but cannot skip the boss required to finish.
      const final = bosses.at(-1);
      if (final && t >= final.at && !this.finalBossDefeated && !this.enemies.some(e => !e.dead && e.type === final.id)) {
        sp.bossIdx = Math.min(sp.bossIdx, bosses.length - 1);
      }
    }
    return t;
  }

  addPassive(id, rank = 1) {
    this.player.passives.set(id, rank);
    this.player.recompute();
  }

  ownsWeapon(id) {
    const has = (w) => w.id === id || w.baseId === id ||
      (w.def.evolved && w.baseId === w.id && !WEAPONS[id]?.evo?.random && WEAPONS[id]?.evo?.into === w.id);
    // Both of a fusion's are his still (data/fusions.js): never offered again.
    return this.player.weapons.some((w) => has(w) || (w.parts && w.parts.some(has)));
  }

  // Two evolved weapons he holds that a fusion makes (data/fusions.js), [a, b, fusion id]; null if
  // none (or under the Hollow Crown, where nothing evolves).
  // Taken every frame (update: fuseReady), so it makes no list to walk.
  fusable() {
    const p = this.player;
    if (p.noEvolve) return null;
    const ws = p.weapons;
    for (let i = 0; i < ws.length; i++) {
      if (!fusible(ws[i])) continue;
      for (let j = i + 1; j < ws.length; j++) {
        if (!fusible(ws[j])) continue;
        const id = fusionOf(ws[i].id, ws[j].id);
        if (id) return [ws[i], ws[j], id];
      }
    }
    return null;
  }

  // Whether the player knows a fusion's recipe (WB-8 of the 22 November 2026 review): once a run in
  // this browser has made it (fusions, shared/history.js), as an evolution's relic is told once made
  // (evoKnown). With no list (the tests, the bots) every one is.
  fusionKnown(id) {
    return !this.fusions || this.fusions.includes(id);
  }

  // What a weapon (or its evolution) may fuse with, as its card and the pause screen tell it, or null
  // for one in no recipe (a fused weapon too, and under the Hollow Crown): { state: 'unknown' }
  // until the recipe is known, never naming the partner, held or not; else { id, name, icon, held,
  // state }: the partner as he holds it (its base weapon or its evolution), or the base weapon he
  // must find; 'owned' once the partner's evolution is held, else 'open'.
  fuseState(id) {
    const def = WEAPONS[id], into = !def || def.fusion ? null : def.evolved ? id : def.evo?.into;
    const f = into ? fusionWith(into) : null;
    if (!f || this.player.noEvolve) return null;
    if (!this.fusionKnown(f.id)) return { state: 'unknown' };
    const ws = this.player.weapons, base = BASE_OF[f.partner];
    const w = ws.find((x) => x.id === f.partner) || ws.find((x) => x.id === base);
    const d = WEAPONS[w ? w.id : base];
    return { id: f.id, name: d.name, icon: d.icon, held: !!w, state: w && w.id === f.partner ? 'owned' : 'open' };
  }

  // a and b become the fusion id (a chest's: rollChest), in a's place, b's slot freed: both go on
  // as its parts, each carrying the other's mark, what they had dealt and slain counted as its.
  fuse(a, b, id) {
    const p = this.player;
    const f = new Weapon(this, id, this.freeSrc.shift() ?? 13);
    f.level = MAX_WEAPON_LEVEL;
    f.parts = [a, b];
    a.owner = b.owner = f;
    a.infuse = infuseOf(b.id);
    b.infuse = infuseOf(a.id);
    f.over = Math.max(a.over, b.over);
    f.dmgDealt = a.dmgDealt + b.dmgDealt;
    f.kills = a.kills + b.kills;
    p.weapons[p.weapons.indexOf(a)] = f;
    p.weapons.splice(p.weapons.indexOf(b), 1);
    f.recompute();
    return f;
  }

  // Every weapon that fights for him: those he holds or wears, and both parts of a fusion
  // (Weapon.parts), which are in no list of their own. Only on a change of world (enterCrypt,
  // clearTransient), never each frame.
  eachWeapon(fn) {
    for (const w of this.player.combatWeapons) {
      fn(w);
      if (w.parts) for (const q of w.parts) fn(q);
    }
  }

  // Every frost on a foe, for t s. A boss or a crypt's lord is only ever slowed by it, as roots and
  // a stun only slow them (effects.js rootFoe, stunFoe). A champion is frozen by a blow's own frost
  // (the Frost-Bound Sigil, a fusion's freeze mark, a freezing shard) but only slowed by an area's
  // (area: a Frost Rune, Rimeheart, a Frostfell gust). Anything else freezes. A longer freeze or
  // slow, or a stronger slow, already on the foe holds.
  chill(e, t, area = false) {
    if (e.boss || e.lord || (area && e.elite)) {
      e.slowT = Math.max(e.slowT, t);
      e.slowF = Math.max(e.slowF, 0.6);
    } else e.freezeT = Math.max(e.freezeT, t);
  }

  // A fusion part's mark on a foe it struck (data/fusions.js FUSION): d, the blow as the weapon
  // struck it, before the hero's might: each tick of a burn or a bleed takes that in (hitEnemy), as
  // for Ember Heart, so it is not in the mark twice.
  infuse(e, mark, d, w) {
    const F = FUSION, strong = e.boss || e.lord;
    if (mark === 'freeze') {
      if (!e.boss && Math.random() < F.freeze) this.chill(e, F.freezeT);
    } else if (mark === 'burn') e.addDot('fire', d * F.burn, F.dot, w);
    else if (mark === 'bleed') e.addDot('bleed', d * F.bleed, F.dot, w);
    else if (mark === 'stun') stunFoe(e, F.stun);
    else if (mark === 'root') rootFoe(e, F.root);
    else if (mark === 'slow' && !strong) {
      e.slowT = Math.max(e.slowT, F.slowT);
      e.slowF = Math.max(e.slowF, F.slow);
    } else if (mark === 'fear') e.scare(F.fear);
  }

  // Everything a level-up card or a chest can still give, each with its weight (CARD_WEIGHT): a
  // weapon he holds grows (3); a new weapon while a slot is free (1: the hero's own signature and
  // those shared by all, never another class's, weaponsFor); the hero's own signatures, held or
  // new, 6; a relic he holds grows (twice its weight); a new relic while a slot is free (about
  // half its weight, two and a half times that for the partner of a weapon he holds that hasn't
  // evolved, silent: no card says so; the Phoenix Heart only when relicOffered says so). Empty
  // once the whole build is maxed, and it stays so: an evolution adds nothing to choose. (Only a
  // Phoenix Heart spent frees a slot again.) Nothing banished comes back (the level-up's BANISH),
  // at a level-up or in a chest.
  upgradePool() {
    const p = this.player;
    const pool = [];
    const out = (type, id) => this.banished.has(type + ':' + id);
    const sig = (id) => p.hero.unique.includes(id);
    for (const w of p.weapons) {
      if (!w.maxed && !out('weapon', w.id)) pool.push({ type: 'weapon', id: w.id, level: w.level + 1, weight: sig(w.id) ? CARD_WEIGHT.signature : CARD_WEIGHT.held });
    }
    if (p.weapons.length < this.maxWeapons) {
      for (const id of weaponsFor(p.hero)) if (this.weaponOpen(id) && !this.ownsWeapon(id) && !p.gearRanks.weapons.has(id) && !out('weapon', id)) pool.push({ type: 'weapon', id, level: 1, isNew: true, weight: sig(id) ? CARD_WEIGHT.signature : CARD_WEIGHT.fresh });
    }
    // A held relic's rank counts the one worn gear adds (Player.effectivePassiveRank): one gear has
    // already lifted to its top has no rank left to give.
    for (const [id, rank] of p.passives) {
      if (p.effectivePassiveRank(id, rank) < PASSIVES[id].max && !out('passive', id)) pool.push({ type: 'passive', id, level: rank + 1, weight: (PASSIVES[id].weight || 1) * CARD_WEIGHT.relic });
    }
    if (p.passives.size < this.maxRelics) {
      const partner = (id) => p.weapons.some((w) => !w.evolved && w.def.evo?.with === id);
      for (const id of PASSIVE_IDS) {
        if (!p.passives.has(id) && !p.gearRanks.passives.has(id) && this.relicOpen(id) && this.relicOffered(id) && !out('passive', id)) {
          pool.push({ type: 'passive', id, level: 1, isNew: true, weight: (PASSIVES[id].weight || 1) * CARD_WEIGHT.freshRelic * (partner(id) ? CARD_WEIGHT.partner : 1) });
        }
      }
    }
    return pool;
  }

  // Whether the profile has opened a weapon (the hero's own signatures always are) or a relic
  // (open, shared/profile.js openFor): nothing locked is ever offered, at a level-up or in a chest.
  weaponOpen(id) {
    if (this.copperLostWeapons.has(id)) return false;
    return !this.open || this.player.hero.unique.includes(id) || this.open.weapons.includes(id);
  }

  relicOpen(id) {
    if (id === 'phoenix' && this.player.id === 'eanasir') return this.merchantWhipEvolved();
    if (id === 'phoenix' && this.player.weapons.some(isCursedCopper)) return true;
    return !this.open || this.open.relics.includes(id);
  }

  // Whether the player knows what a weapon evolves with: the owner's (27 October 2026), not until
  // a run before has made its evolution (the profile's open.evos, shared/profile.js knownEvos).
  // With no profile's open (the tests, the bots) every evolution is known.
  evoKnown(id) {
    const evo = WEAPONS[id]?.evo;
    return !!evo && (!this.open?.evos || (evo.random || [evo.into]).some(into => this.open.evos.includes(into)));
  }

  // What a weapon's evolution waits on, as the cards and the pause screen tell it, or null for
  // one with none: { state: 'unknown' } while evoKnown says no, else { relic, state }: 'owned'
  // (held; a Phoenix Heart held, which evolves any, is owned for all), 'open' (it may still
  // come), or blocked this run: 'locked' (the profile hasn't opened it), 'banished', or 'full'
  // (no relic slot free). Null too under the Hollow Crown, where nothing evolves.
  evoState(id) {
    const evo = WEAPONS[id]?.evo, p = this.player;
    if (!evo || p.noEvolve) return null;
    const any = [...p.passives.keys()].find((r) => PASSIVES[r].evolvesAny);
    if (any && !evo.onlyPartner && !p.hasRelic(evo.with)) return { relic: any, state: 'owned' };
    if (!this.evoKnown(id)) return { state: 'unknown' };
    const r = evo.with;
    const state = p.hasRelic(r) ? 'owned' : !this.relicOpen(r) ? 'locked' : this.banished.has('passive:' + r) ? 'banished' : p.passives.size >= this.maxRelics ? 'full' : 'open';
    return { relic: r, state };
  }

  // Whether a relic he doesn't hold may be offered. The Phoenix Heart (afterSignature) only once
  // one of the hero's own signature weapons has evolved, and, if one was spent this run, not
  // until `again` levels after.
  relicOffered(id) {
    const r = PASSIVES[id], p = this.player;
    // A relic of fury alone (War Drum) while the ultimate is locked does nothing at all (J3-08).
    if (p.ultLocked && Object.keys(r.stat).every((k) => k === 'battleFury')) return false;
    if (!r.afterSignature) return true;
    const ready = p.id === 'eanasir' ? this.merchantWhipEvolved() : this.signatureEvolved() || p.weapons.some(isCursedCopper);
    return ready && (this.phoenixLostAt == null || p.level - this.phoenixLostAt >= (r.again || 0));
  }

  merchantWhipEvolved() {
    return this.player.weapons.some(w => w.evolved && (w.baseId === WHIP_ID || w.id === WHIP_EVOLUTION));
  }

  // Whether one of the hero's own signature weapons has evolved this run (the Knight's opens the
  // Phoenix Heart in the Armory, shared/progress.js).
  signatureEvolved() {
    const p = this.player;
    return p.weapons.some((w) => w.evolved && (p.hero.unique.includes(w.baseId) ||
      (w.baseId === w.id && p.hero.unique.some((u) => !WEAPONS[u].evo?.random && WEAPONS[u].evo?.into === w.id))));
  }

  // A relic used up (the Phoenix Heart, by the revive it gave): gone, its slot free again, and
  // remembered so it is not offered again too soon (relicOffered). Once it may be offered again,
  // its showings for certain start over (sureRelic).
  spendRelic(id) {
    const p = this.player;
    p.passives.delete(id);
    p.recompute();
    this.phoenixLostAt = p.level;
    this.sureShown.delete(id);
  }

  // Up to n different upgrades, drawn by weight from the pool (upgradePool, or one given).
  drawUpgrades(n, pool = this.upgradePool()) {
    const out = [];
    pool = [...pool];
    while (out.length < n && pool.length) {
      const c = weighted(pool, (x) => x.weight);
      out.push(c);
      pool.splice(pool.indexOf(c), 1);
    }
    return out;
  }

  // A level-up's cards: n drawn from the pool, the fillers after them while there is room (the
  // first of them: Valor, an Overcharge once a weapon is at its top, the heal, the gold:
  // FILLER_ROOM). With nothing left to draw, every filler, each with
  // its ALWAYS, whatever n (the owner's, 27 October 2026: the Blessing comes in three kinds). A
  // relic due for certain (sureRelic: the Phoenix Heart) and a signature due for certain
  // (sureSignature) are among the n, each in a place of chance. (A chest draws from the plain
  // pool by weight: the showings for certain are the cards'.) A Blessing that would give nothing
  // more (blessingCapped) is not among them.
  levelChoices(n, previous = []) {
    const pool = this.upgradePool();
    if (!pool.length) return FILLER_IDS.filter((type) => !this.blessingCapped(type)).map((type) => this.filler(type));
    const sure = [this.sureRelic(pool), this.sureSignature(pool)].filter(Boolean);
    // Reaching the final learned rank earns one opportunity to finish that recipe.
    // Leave room for a weighted choice, and let a paid reroll discard this offer.
    if (!previous.length && sure.length < n - 1) {
      const partner = this.recipeOffer(pool);
      if (partner && !sure.includes(partner)) sure.push(partner);
    }
    const remaining = pool.filter((c) => !sure.includes(c));
    const shown = (c) => previous.some((old) => old.type === c.type && old.id === c.id);
    const fresh = previous.length ? remaining.filter((c) => !shown(c)) : remaining;
    const out = this.drawUpgrades(n - sure.length, fresh);
    if (out.length + sure.length < n && previous.length) {
      out.push(...this.drawUpgrades(n - sure.length - out.length, remaining.filter(shown)));
    }
    for (const c of sure) out.splice(Math.floor(Math.random() * (out.length + 1)), 0, c);
    this.signatureSeen(pool, out);
    for (const type of FILLER_ROOM) if (out.length < n && !this.blessingCapped(type)) out.push(this.filler(type));
    return out;
  }

  recipeOffer(pool) {
    const p = this.player;
    if (p.noEvolve) return null;
    for (const w of p.weapons) {
      const recipe = w.def.evo;
      if (!recipe || w.evolved || w.level < MAX_WEAPON_LEVEL || this.partnerOffers.has(w.id)) continue;
      // The Phoenix Heart follows its own two guaranteed appearances, including for copper.
      if (PASSIVES[recipe.with].sure || (!recipe.onlyPartner && p.hasRelic('phoenix'))) continue;
      const card = pool.find((c) => c.type === 'passive' && c.isNew && c.id === recipe.with);
      if (card) {
        this.partnerOffers.add(w.id);
        return card;
      }
    }
    return null;
  }

  hasRerollAlternative(shown) {
    return this.upgradePool().some((c) => !shown.some((old) => old.type === c.type && old.id === c.id));
  }

  // The owner's (2026-10-20): the Phoenix Heart "should be available as soon as it is legal on the
  // very next level up. Then on the one after that, and then only if randomly selected." A relic
  // with `sure` (PASSIVES) is on the first `sure` level-up screens at which it can be offered (in
  // the pool: legal, a slot free, not banished), then only by its weight; spent, it starts over
  // (spendRelic). The screen is told by its level, so a reroll of the same level
  // keeps it among the new cards and spends no showing. Its card from `pool`, or null.
  sureRelic(pool) {
    const lvl = this.player.level - this.pendingLevels + 1;
    for (const c of pool) {
      const sure = c.type === 'passive' && c.isNew && PASSIVES[c.id].sure;
      if (!sure) continue;
      const s = this.sureShown.get(c.id) || { n: 0, lvl: null };
      if (s.lvl === lvl) return c;
      if (s.n >= sure) continue;
      this.sureShown.set(c.id, { n: s.n + 1, lvl });
      return c;
    }
    return null;
  }

  // A signature card due for certain (SIGNATURE_PITY screens in a row without one): drawn by
  // weight among the hero's own in the pool, or null. The screen is told by its level, as
  // sureRelic's: a reroll of it is the same screen. A maxed or banished signature isn't in the
  // pool, so it is never forced.
  sureSignature(pool) {
    const lvl = this.player.level - this.pendingLevels + 1, s = this.sigMiss;
    if (s.lvl !== lvl) {
      s.lvl = lvl;
      s.before = s.n;
    }
    const mine = pool.filter((c) => c.type === 'weapon' && this.player.hero.unique.includes(c.id));
    return s.before >= SIGNATURE_PITY && mine.length ? weighted(mine, (x) => x.weight) : null;
  }

  // After a screen is drawn: its run of screens without a signature card ends, or grows (with
  // none left to offer, none was missed).
  signatureSeen(pool, out) {
    const s = this.sigMiss, mine = (c) => c.type === 'weapon' && this.player.hero.unique.includes(c.id);
    s.n = !pool.some(mine) || out.some(mine) ? 0 : s.before + 1;
  }

  // BANISH: a weapon or relic out of the run for good, never offered again, at a level-up or in a
  // chest (upgradePool). A filler can't be banished. False when it wasn't.
  banish(c) {
    if (!c || (c.type !== 'weapon' && c.type !== 'passive')) return false;
    this.banished.add(c.type + ':' + c.id);
    return true;
  }

  // A card in the place of one banished: drawn by weight from the pool, less the cards still on
  // the screen (shown); else a filler not there yet (and not a Blessing capped); else none.
  redrawCard(shown) {
    const on = (c) => shown.some((s) => s.type === c.type && s.id === c.id);
    const pool = this.upgradePool().filter((c) => !on(c));
    if (pool.length) return weighted(pool, (x) => x.weight);
    for (const type of FILLER_ROOM) if (!shown.some((s) => s.type === type) && !this.blessingCapped(type)) return this.filler(type);
    return null;
  }

  // A filler card: a heal of 35%; gold that grows with the night and with the hero's greed, as
  // every coin he picks up does; else a Blessing, of Valor, Haste or Reach (data/passives.js
  // BLESSING), Valor for any other and for one that would give nothing more (blessingCapped).
  filler(type) {
    if (type === 'heal') return { type, value: 0.35 };
    if (type === 'over') {
      const w = this.overTarget();
      return w ? { type, id: w.id } : { type: 'bless' };
    }
    if (type === 'gold') return { type, value: Math.max(1, Math.round(30 * (1 + this.phase / 10) * this.player.greed)) };
    return { type: FILLERS[type]?.count && !this.blessingCapped(type) ? type : 'bless' };
  }

  // Whether a Blessing would give nothing more (27 October 2026): Haste once his cooldowns are at
  // the floor every cooldown has (COOLDOWN_FLOOR), Reach once taken BLESSING.reachMost times.
  // Valor, and any other card, never is. A capped one leaves the level-up's fillers and a
  // chest's, and an ALWAYS on it turns to Valor (resolveAutoLevels), so no level is spent on it.
  blessingCapped(type) {
    const p = this.player;
    if (type === 'over') return !this.overTarget(); // no weapon at its top yet
    if (type === 'haste') return p.cooldown <= COOLDOWN_FLOOR + 1e-9;
    if (type === 'reach') return p.reaches >= BLESSING.reachMost;
    return false;
  }

  // The weapon an Overcharge goes to: of his own at their top (not gear's extras), the one that has
  // dealt the most this run; null while none is at its top. Only a weapon an Overcharge strengthens
  // (its damage or damage over time), so the Hex and Doom, which have neither, never take one. A
  // fusion has neither of its own but strikes through its parts, which share its Overcharge
  // (Weapon.recompute), so it counts by them.
  overTarget() {
    let best = null;
    for (const w of this.player.weapons) {
      if (w.maxed && !w.fromGear && (overcharges(w) || w.parts?.some(overcharges)) && (!best || w.dmgDealt > best.dmgDealt)) best = w;
    }
    return best;
  }

  // WB-4 (22 November 2026): the hero's own signature that rides along with an Overcharge on w
  // (every OVERCHARGE.also-th taken): one of his own at its top (evolved or not, or a fusion holding
  // it), not w itself, the least charged first (the Necromancer's two by turns, and when w is one of
  // them, the other); null when none but w is (a one-signature hero's own the target: it grows already).
  overRider(w) {
    const p = this.player, u = p.hero.unique;
    const own = (x) => u.includes(x.baseId) || u.some((id) => !WEAPONS[id]?.evo?.random && WEAPONS[id]?.evo?.into === x.id);
    let best = null;
    for (const x of p.weapons) {
      if (x === w || !x.maxed || x.fromGear || !(own(x) || (x.parts && x.parts.some(own)))) continue;
      if (!best || x.over < best.over) best = x;
    }
    return best;
  }

  // What an Overcharge card on w says of its rider (overRider), in the hero's colour: that this one
  // charges it too, or that the next one will.
  overRiderLine(w) {
    const o = w && this.overRider(w);
    return o ? { text: (this.player.overcharges + 1) % OVERCHARGE.also === 0 ? `Also: ${o.def.name}` : `Next also: ${o.def.name}`, color: this.player.hero.color } : null;
  }

  choiceCount() {
    return Math.random() < 0.06 + (this.player.luck - 1) * 0.6 ? 4 : 3;
  }

  // Gives what a card (or a chest's draw) holds. quiet: no sound or number of its own, for
  // whatever shows it instead (the chest screen, a burst of auto-picked levels).
  applyChoice(c, quiet = false) {
    const p = this.player;
    if (c.type === 'weapon') {
      const w = p.weapons.find((x) => x.id === c.id);
      if (w) w.levelUp();
      else if (!this.ownsWeapon(c.id) && !p.gearRanks.weapons.has(c.id) && p.weapons.length < this.maxWeapons && this.weaponOpen(c.id)) this.addWeapon(c.id);
    } else if (c.type === 'passive') {
      const rank = p.passives.get(c.id) || 0, def = PASSIVES[c.id];
      if (!def || p.effectivePassiveRank(c.id, rank) >= def.max || (!rank && (p.gearRanks.passives.has(c.id) || !this.relicOpen(c.id) || p.passives.size >= this.maxRelics))) return;
      p.passives.set(c.id, rank + 1);
      p.recompute();
    } else if (c.type === 'gold') {
      this.gold += c.value;
      this.stats.gold += c.value;
      if (!quiet) sfx('coin');
    } else if (c.type === 'heal') {
      p.heal(p.maxHp * c.value, quiet);
    } else if (c.type === 'over') {
      // Its weapon, or the one at its top that has dealt the most if that one is gone.
      const w = p.weapons.find((x) => x.id === c.id && x.maxed && !x.fromGear) || this.overTarget();
      if (w) {
        w.over++;
        p.overcharges++;
        w.recompute();
        // Every OVERCHARGE.also-th one taken also charges his own signature (overRider); the count
        // stays the cards taken.
        const own = p.overcharges % OVERCHARGE.also === 0 && this.overRider(w);
        if (own) {
          own.over++;
          own.recompute();
        }
      }
    } else if (FILLERS[c.type]?.count) {
      p[FILLERS[c.type].count]++; // a Blessing, of Valor, Haste or Reach
      p.recompute();
    }
  }

  // Level-ups that need no screen: once nothing but the fillers is left and the player ticked
  // ALWAYS on one (autoPick), every waiting level takes it at once, with no pause. Every place
  // that would open the level-up screen asks here first (the game screen, the screen itself for
  // the next waiting level, the bots, the developer panel). The levels' own sound and beam
  // played as they came (queueLevelUp); one line over the hero says what the lot gave
  // ("Blessing ×17", "Haste ×4", "+35% health", "+41 gold"). True when no level-up is left waiting.
  resolveAutoLevels() {
    const n = this.pendingLevels;
    if (n <= 0) return true;
    if (!this.autoReady()) return false;
    const p = this.player;
    let gold = 0, heal = 0;
    for (let i = 0; i < n; i++) {
      // ALWAYS on a Blessing that gives nothing more is ALWAYS on Valor from then on, as the
      // pause menu then names it (blessingCapped).
      if (this.blessingCapped(this.autoPick)) this.autoPick = 'bless';
      const c = this.filler(this.autoPick);
      this.applyChoice(c, true);
      if (c.type === 'gold') gold += c.value;
      else if (c.type === 'heal') heal += c.value * p.healMul; // as Player.heal gives it (the Paladin's Devotion)
    }
    this.pendingLevels = 0;
    const [text, style, sound] =
      this.autoPick === 'gold' ? [`+${gold} gold`, 'gold', 'coin']
      : this.autoPick === 'heal' ? [`+${Math.min(100, Math.round(heal * 100))}% health`, 'heal', 'heal']
      : [`${FILLERS[this.autoPick].tally} ×${p[FILLERS[this.autoPick].count]}`, 'holy', 'pick'];
    this.numbers.text(p.x, p.y - 22, text, style);
    sfx(sound);
    // A milestone among the levels taken unseen: its banner and stinger (else the screen has them).
    for (let lvl = p.level - n + 1; lvl <= p.level; lvl++) if (this.milestoneDue(lvl)) this.banner('MILESTONE', `LEVEL ${lvl}`, '#fee761');
    return true;
  }

  // Whether a level is a milestone whose stinger has not played yet this run; plays it if so.
  milestoneDue(lvl) {
    if (!MILESTONES.includes(lvl) || this.milestones.has(lvl)) return false;
    this.milestones.add(lvl);
    sfx('milestone');
    return true;
  }

  // Whether nothing is left to offer but the fillers: the whole build maxed, as it stays unless a
  // Phoenix Heart is spent (its slot free again). A level-up then shows every filler alone,
  // each with its ALWAYS (LevelUpOverlay).
  fillersOnly() {
    return !this.upgradePool().length;
  }

  // Whether a level-up waiting is taken unseen now (resolveAutoLevels, the developer panel): the
  // player ticked ALWAYS on a filler (autoPick), nothing else is left to offer, and the level-up
  // screen isn't open (its cards come first).
  autoReady() {
    return this.state !== 'levelup' && FILLER_IDS.includes(this.autoPick) && this.fillersOnly();
  }

  queueLevelUp() {
    this.pendingLevels++;
    // The beam plays out before the cards: a short lead-in (MOMENT.levelup).
    // (A level the auto-pick takes unseen needs none.)
    if (!this.autoReady()) this.moment('levelup', MOMENT.levelup);
    sfx('levelup');
    const p = this.player;
    this.effects.push(new Beam(this, p.x, p.y, '#2ce8f5', 0.8, 120));
    this.effects.push(new Ring(this, p.x, p.y, 4, 60, 0.5, '#2ce8f5', true, 2));
    this.particles.burst(p.x, p.y - 8, 4, 30, [PC.c, PC.w, PC.U], 100, 0.8, 1, P.GLOW | P.FADE, { vz: 80 });
    this.pushback(p.x, p.y, 50, 160);
  }

  // The last card of a level-up taken on its screen (LevelUpOverlay.choose, as it closes): a short
  // beam and a ring round the hero in the card's colour (7-digit hex, as beamSprite needs) as play
  // resumes, while the card's icon flies to its cell (ui/taken.js). No dice, no sound, no push; bots
  // and applyChoice never call it.
  cardTaken(color) {
    const p = this.player;
    this.effects.push(new Beam(this, p.x, p.y, color, 0.5, 80), new Ring(this, p.x, p.y, 4, 44, 0.4, color, true, 2));
  }

  // The weapon a card completes an evolution of (its id, or null): a level that brings a weapon to
  // the top while its relic is held (or the Phoenix Heart), or a new relic that pairs with a weapon
  // already at the top (the Phoenix Heart with any). The next chest then evolves it (evolvable).
  completesEvolution(c) {
    const p = this.player;
    if (p.noEvolve) return null; // under the Hollow Crown nothing evolves, so no card says it will
    const anyRelic = holdsEvolvesAny(p);
    if (c.type === 'weapon' && !c.isNew && c.level >= MAX_WEAPON_LEVEL) {
      const w = p.weapons.find((x) => x.id === c.id);
      if (w && !w.evolved && w.def.evo && ((anyRelic && !w.def.evo.onlyPartner) || p.hasRelic(w.def.evo.with))) return w.def.evo.random ? RANDOM_EVOLUTION : w.def.evo.into;
    }
    if (c.type === 'passive' && c.isNew) {
      for (const w of p.weapons) {
        if (w.evolved || !w.def.evo || w.level < MAX_WEAPON_LEVEL) continue;
        if (w.def.evo.with === c.id || (!w.def.evo.onlyPartner && PASSIVES[c.id].evolvesAny)) return w.def.evo.random ? RANDOM_EVOLUTION : w.def.evo.into;
      }
    }
    return null;
  }

  // Weapons a chest may evolve: at their top level, with their relic held, or with any relic that
  // evolves them all (the Phoenix Heart, which evolving doesn't use up). Taken every frame (update:
  // evoReady), so with none ready it makes no list: it gives the one shared empty NONE_READY.
  evolvable() {
    const p = this.player;
    if (p.noEvolve) return NONE_READY; // the Hollow Crown (data/boons.js)
    const any = holdsEvolvesAny(p);
    let ready = NONE_READY;
    for (const w of p.weapons) {
      if (w.evolved || w.level < MAX_WEAPON_LEVEL || !w.def.evo) continue;
      if (!(w.def.evo.onlyPartner ? p.hasRelic(w.def.evo.with) : any || p.hasRelic(w.def.evo.with))) continue;
      if (ready === NONE_READY) ready = [];
      ready.push(w);
    }
    return ready;
  }

  // What a chest holds, given at once: an evolution if one is ready, then draws from the
  // level-up cards' own pool, and gold. The owner's (22 October 2026): "chests can never give new
  // stuff. Only upgrade existing. If there is no existing to upgrade (all are maxxed out) boxes
  // give out somehting random only then". So a draw is a level of a weapon or relic the hero has;
  // only when none is left to raise is it anything of the pool (a new weapon or relic, while a
  // slot is free). With the pool empty, it is the run's auto-pick if the player chose one, else a
  // Blessing of Valor. The gold is the hero's at once too. The chest screen only shows them.
  rollChest(kind = 'elite') {
    const p = this.player;
    const items = [];
    const ev = this.evolvable();
    if (ev.length) {
      const w = ev[0];
      const from = w.id;
      if (w.evolve()) items.push({ type: 'evolve', w, from, id: w.id });
    } else {
      // With no evolution due, a fusion (G2, data/fusions.js): an evolve item marked fusion, which the
      // chest's screen tells as a fusion (ChestOverlay.fusion).
      const fz = this.fusable();
      if (fz) {
        const [a, b, id] = fz, from = a.id;
        items.push({ type: 'evolve', w: this.fuse(a, b, id), from, id, fusion: true });
      }
    }
    let n = 1;
    // Luck makes a chest richer, but not a crypt lord's ('lord', drawn as a champion's at plain luck).
    const r = Math.random() / (kind === 'lord' ? 1 : p.luck);
    if (kind === 'boss') n = r < 0.35 ? 5 : 3;
    else n = r < 0.04 ? 5 : r < 0.2 ? 3 : 1;
    if (items.length) n = Math.max(0, n - 2);
    for (let i = 0; i < n; i++) {
      // The plain pool by weight: a Phoenix Heart due for certain is due on a level-up's cards
      // (levelChoices), not in a chest; nothing banished.
      const pool = this.upgradePool(), held = pool.filter((c) => !c.isNew);
      const u = this.drawUpgrades(1, held.length ? held : pool)[0] || this.filler(this.autoPick || 'bless');
      items.push(u);
      // Apply as we go so later draws see the new levels.
      this.applyChoice(u, true);
      if (u.type === 'weapon') u.level = p.weapons.find((w) => w.id === u.id).level;
      else if (u.type === 'passive') u.level = p.passives.get(u.id);
      else if (FILLERS[u.type]?.count) u.level = p[FILLERS[u.type].count];
    }
    const gold = this.chestGold(kind);
    this.gold += gold;
    this.stats.gold += gold;
    return { items, gold };
  }

  // Gold grows with the night and the hero's Greed. Boss chests pay triple.
  chestGold(kind) {
    return Math.round(rand(15, 40) * (1 + this.phase / 10) * this.player.greed * (kind === 'boss' ? 3 : 1));
  }

  openChest(opts = {}) {
    this.chestQueue.push(opts.kind || 'elite');
    this.stats.chests++;
  }

  // A boss's trophy taken (pickups.js): its boons drawn now, to choose from once the screens before
  // it have had their turn (ui/trophy.js), with the name and colour of the boss it came from (its
  // opts); none if the hero already has every boon.
  takeTrophy(opts = {}) {
    const ids = trophyChoices(this.player.boons);
    if (ids.length) this.trophyQueue.push({ title: 'TROPHY', from: opts.from || null, color: opts.color || null, cards: ids.map((id) => ({ kind: 'boon', id })) });
  }

  // The merchant's stall (game/stall.js): set up ahead of the hero on its clock, in Survival and
  // Ranked out in the open; packed up once it has stood STALL.stay s unvisited.
  stallTick() {
    if (this.inCrypt || (this.mode !== 's15' && this.mode !== 'ranked')) return;
    const s = this.stall;
    if (s && (s.pk.dead || this.time > s.until)) {
      if (!s.pk.dead) {
        s.pk.dead = true;
        this.banner('Nanni moves on', 'His stall is gone', '#8b9bb4', 1.8);
      }
      this.stall = null;
    }
    if (this.time < this.stallAt) return;
    // Beside his way, not on it (STALL.aside radians off it, to the left and the right by turns), so
    // he walks up to it when he chooses rather than into it mid-fight.
    const n = this.stallN++;
    this.stallAt = this.mode === 's15' ? STALL.night[n + 1] ?? Infinity : this.stallAt + STALL.every;
    const p = this.player, w = this.world, a = p.aim + (n % 2 ? -STALL.aside : STALL.aside);
    let x = p.x + Math.cos(a) * STALL.ahead, y = p.y + Math.sin(a) * STALL.ahead;
    if (w.free && !w.free(x, y)) {
      x = p.x - Math.cos(a) * STALL.ahead;
      y = p.y - Math.sin(a) * STALL.ahead;
      if (!w.free(x, y)) [x, y] = [p.x, p.y + 30];
    }
    if (this.stall) this.stall.pk.dead = true;
    const pk = this.addPickup('stall', x, y, 0, { pop: false, t: 0 });
    this.stall = pk ? { pk, until: this.time + STALL.stay } : null;
    this.banner('Nanni sets up his stall', 'Gold banked or found, all of it spends', '#feae34', 2.4);
  }

  // Nanni also buys gear and may offer a sample to a penniless traveller.
  // Stepping away from the stall re-arms its prompt until it moves on.
  takeStall() {
    if (this.trophyQueue.some(q => q.title === 'MERCHANT')) return;
    this.trophyQueue.push({ title: 'MERCHANT', cards: this.stallCards() });
    sfx('coin');
  }

  // The stall's wares, priced for this moment of the night: a draught, a Whetstone for his weakest
  // weapon not at its top (an Overcharge for his best once all are), a polish for his lowest relic
  // not at its top, worn gear's rank counted (while he has one), a reroll, and a Sealed Casket (a
  // champion's chest).
  stallCards() {
    const p = this.player, ph = this.phase, out = [{ kind: 'buy', id: 'heal', price: price('heal', ph) }];
    let low = null;
    for (const w of p.weapons) if (!w.maxed && !w.fromGear && (!low || w.level < low.level)) low = w;
    const top = low || this.overTarget();
    if (top) out.push({ kind: 'buy', id: 'whet', price: price('whet', ph), target: top.id, over: !low });
    let relic = null;
    for (const [id, rank] of p.passives) if (p.effectivePassiveRank(id, rank) < PASSIVES[id].max && (!relic || rank < p.passives.get(relic))) relic = id;
    if (relic) out.push({ kind: 'buy', id: 'polish', price: price('polish', ph), target: relic });
    // Fortune Cards only while a level-up can be rerolled: with only fillers left it has no REROLL.
    if (!this.fillersOnly()) out.push({ kind: 'buy', id: 'reroll', price: price('reroll', ph) });
    out.push({ kind: 'buy', id: 'casket', price: price('casket', ph) });
    return out;
  }

  // A crypt's altar taken (pickups.js; G8): its three cards, to choose from as a trophy's are.
  takeAltar() {
    this.trophyQueue.push({ title: 'ALTAR', cards: this.altarCards() });
  }

  // An altar's cards: a boon he hasn't (while any is left); a rank for his weakest weapon not at its
  // top, else an Overcharge for his best; and a bargain, a Cursed Skull (while the curse can grow)
  // with three Blessings of Valor, or else the Blessings for a fifth of his health. Made again as its
  // screen opens (freshCards), the boon it drew is given (null: none), so no die is thrown again.
  altarCards(boon = trophyChoices(this.player.boons)[0]) {
    const p = this.player, out = [];
    if (boon) out.push({ kind: 'boon', id: boon });
    let low = null;
    for (const w of p.weapons) if (!w.maxed && !w.fromGear && (!low || w.level < low.level)) low = w;
    const top = this.overTarget();
    if (low) out.push({ kind: 'rank', id: low.id });
    else if (top) out.push({ kind: 'over', id: top.id });
    out.push({ kind: this.skulls < MAX_SKULLS ? 'curse' : 'tithe' });
    return out;
  }

  // What a trophy's, an altar's or a stall's card shows (ui/trophy.js): its name, icon, text and
  // colour, and whether it can be taken (a ware he can't afford can't).
  cardInfo(c) {
    const p = this.player;
    if (c.kind === 'buy') {
      const W = WARES[c.id], cost = ` {${c.price}} gold.`, disabled = this.purse() < c.price;
      if (c.id === 'whet') {
        const def = WEAPONS[c.target], w = p.weapons.find((x) => x.id === c.target);
        const desc = c.over ? `{${def.name}} takes an Overcharge.` : `{${def.name}} rises to level {${(w?.level || 1) + 1}}.`;
        return { name: W.name, icon: def.icon, desc: desc + cost, color: '#feae34', disabled };
      }
      if (c.id === 'polish') {
        const d = PASSIVES[c.target];
        return { name: W.name, icon: d.icon, desc: `{${d.name}} rises to rank {${(p.passives.get(c.target) || 0) + 1}}.` + cost, color: '#feae34', disabled };
      }
      if (c.id === 'casket') {
        // An evolution that is ready comes for sure, as from any chest (EVOLVE READY).
        const ev = this.evolvable()[0];
        return { name: W.name, icon: W.icon, desc: (ev ? `It will evolve {${ev.def.name}}.` : W.desc) + cost, color: '#feae34', disabled };
      }
      return { name: W.name, icon: W.icon, desc: W.desc + cost, color: '#feae34', disabled };
    }
    if (c.kind === 'boon') {
      const b = BOONS[c.id];
      return { name: b.name, icon: b.icon, desc: b.desc, color: '#f6757a' };
    }
    if (c.kind === 'rank' || c.kind === 'over') {
      const w = p.weapons.find((x) => x.id === c.id), def = WEAPONS[c.id];
      const desc = c.kind === 'rank' ? `{${def.name}} rises to level {${(w?.level || 1) + 1}}.` : `{${def.name}} takes an Overcharge.`;
      return { name: c.kind === 'rank' ? 'Whetstone' : 'Overcharge', icon: def.icon, desc, color: '#fee761' };
    }
    const blessed = `three Blessings of Valor (might {+${Math.round(BLESSING.might * 300)}%}, health {+${Math.round(BLESSING.maxHp * 300)}%})`;
    return c.kind === 'curse'
      ? { name: 'Dark Bargain', icon: 'i_skull', desc: `A Cursed Skull (monsters {+25%}, gold {+50%}) for ${blessed}.`, color: '#e43b44' }
      : { name: 'Blood Tithe', icon: 'i_skull', desc: `A fifth of your health for ${blessed}.`, color: '#e43b44' };
  }

  // A trophy's, an altar's or a stall's cards are made when it is touched, but a level-up or a chest
  // queued before it may open first and change what they would give (a weapon risen to its top, a
  // relic to its last rank, a boon taken): made afresh as its own screen opens (ui/trophy.js), with
  // no die thrown. The stall prices and aims its wares again, the altar keeps the boon it drew (if
  // he still hasn't it), and a trophy only drops a boon he has since taken.
  freshCards(entry) {
    const p = this.player;
    if (entry.title === 'MERCHANT') return this.stallCards();
    if (entry.title === 'ALTAR') {
      const b = entry.cards.find((c) => c.kind === 'boon');
      return this.altarCards(b && !p.boons.has(b.id) ? b.id : null); // null, not undefined: no new roll
    }
    return entry.cards.filter((c) => c.kind !== 'boon' || !p.boons.has(c.id));
  }

  // A trophy's, an altar's or a stall's card taken. What the banner says of it, or null for none.
  // A card that would give nothing now (its weapon at its top, its relic at its last rank) is never
  // taken, and its gold never spent.
  takeCard(c) {
    const p = this.player;
    if (c.kind === 'buy') {
      if (c.id === 'heal' && (this.oath.famine || p.potionMul <= 0 || p.hp >= p.maxHp)) return null;
      if (c.id === 'whet' && !(c.over ? this.overTarget() : p.weapons.some((w) => w.id === c.target && !w.maxed))) return null;
      if (c.id === 'polish') {
        const r = p.passives.get(c.target) || 0;
        if (!r || p.effectivePassiveRank(c.target, r) >= PASSIVES[c.target].max) return null;
      }
      if (!this.kit.pay(c.price)) return null;
      if (c.id === 'heal') p.heal(p.maxHp * WARES.heal.share);
      else if (c.id === 'whet') this.applyChoice(c.over ? { type: 'over', id: c.target } : { type: 'weapon', id: c.target }, true);
      else if (c.id === 'polish') this.applyChoice({ type: 'passive', id: c.target }, true);
      else if (c.id === 'casket') this.openChest({ kind: 'elite' }); // rolled as its screen opens
      else p.rerolls++;
      sfx('coin');
      return { name: WARES[c.id].name, sub: `-${c.price} gold` };
    }
    if (c.kind === 'boon') {
      p.boons.add(c.id);
      p.recompute();
      return { name: BOONS[c.id].name, sub: 'Yours for the rest of the night' };
    }
    if (c.kind === 'rank') {
      if (!p.weapons.some((w) => w.id === c.id && !w.maxed)) return null;
      this.applyChoice({ type: 'weapon', id: c.id }, true);
      return { name: WEAPONS[c.id].name, sub: 'Sharpened at the altar' };
    }
    if (c.kind === 'over') {
      if (!this.overTarget()) return null;
      this.applyChoice({ type: 'over', id: c.id }, true);
      return { name: WEAPONS[c.id].name, sub: 'Overcharged at the altar' };
    }
    if (c.kind === 'curse') this.cursedSkull();
    else p.hp = Math.max(1, p.hp - p.maxHp * 0.2);
    p.blessings += 3;
    p.recompute();
    return c.kind === 'curse' ? null : { name: 'Blood Tithe', sub: 'Three Blessings of Valor' };
  }

  // The director of the big beats. A boss or a crypt lord slain, a revive: for `secs` of real
  // time no level-up, chest or gear screen opens (GameScreen.frame asks momentRunning), so the
  // slow motion, the flash and the fall play out in full; then what waited opens in its usual
  // order, level-ups, then chests, then gear. A longer beat over a shorter one extends it. A boss's
  // coming holds them too (arriving): his stir, then his name card until his bar has landed, so the
  // staged entrance is never played out unseen under a level-up's cards.
  moment(kind, secs) {
    if (secs <= this.momentT) return;
    this.momentT = secs;
    this.momentKind = kind;
  }

  // A boss on his way (arrival.js): the stir before him (at most ARRIVAL.stirMost s, should no place
  // be found for him), then his name card until his bar has slammed in (ARRIVAL.hold, Ranked's
  // lighter ARRIVAL.lightHold). Slain while his card is up (card.end), he is no longer arriving.
  get arriving() {
    const s = this.stir, c = this.card;
    if (s && !s.done && s.t < ARRIVAL.stirMost) return true;
    return !!c && c.end == null && c.t < (c.letterbox ? ARRIVAL.hold : ARRIVAL.lightHold);
  }

  get momentRunning() {
    return this.momentT > 0 || this.arriving;
  }

  // ----------------------------------------------------------- enemies --

  // Past HORDE_CAP.most foes a new one comes only in the place of one far off-screen
  // (recycleFar), else not at all; a boss comes all the same (o.always). What is sent at the hero
  // (o.sent, o.summoned) may take any off-screen, and so may the steady horde while the screen is
  // all but empty (o.room, Spawner.update). Props standing don't count (a dungeon floor's
  // stand all floor long), and a new one comes whatever the count, taking no foe's place (spawnProp).
  spawnEnemy(type, x, y, o = {}) {
    if (this.enemies.length - this.propCount > HORDE_CAP.most && !o.always && !this.recycleFar(o.sent || o.summoned || o.room)) return null;
    const e = this.enemyPool.get().init(this, type, x, y, o);
    this.enemies.push(e);
    const cap = this.horde;
    if (cap && cap.frame === this.frame && !e.prop) cap.live++;
    return e;
  }

  spawnProp(type, x, y) {
    // On land, where a Survival map's ground has gaps and rock to keep a box out of (Forest.landSpot,
    // 28 October 2026: none found, no box); the Darkwood's and a Dungeon floor's free spot otherwise.
    const spot = this.world.landSpot ? this.world.landSpot(x, y) : this.world.freeSpot(x, y);
    if (!spot) return null;
    // Not instant: it fades in over the usual 0.25 s (Enemy spawnT), so a site coming in view doesn't pop in.
    return this.spawnEnemy(type, spot.x, spot.y, { always: true });
  }

  // A boss at the night's health (a Dungeon Run floor's its own), the difficulty's and the map's
  // (data/maps.js foe hp, last).
  spawnBoss(id, x, y, o = {}) {
    const mul = this.mode === 'dungeon' ? GUARDIAN_HP[this.floor - 1] : monsterHp(this.phase, this.mode) * 0.8;
    const e = this.spawnEnemy(id, x, y, { hpMul: this.diff.hp * mul * foeAt(this, 'hp'), instant: true, always: true, ...o });
    if (!e) return null;
    // The Oath of Kings: he fights as he would below half his health from the first (bosses.js).
    e.fierce = this.oath.kings;
    // The Crypt's guardian is the gentler first boss: cramped rooms make every blow count.
    this.bossPower = this.mode === 'dungeon' && this.floor === 1 ? 0.75 : 1;
    // Asleep (a Dungeon Run's guardian), his piece loads while the floor is explored (primeMusic).
    if (!o.sleeping) this.bossIntro(e);
    else primeMusic('boss');
    return e;
  }

  // Something stirs in the dark: the edges darken and a rumble rises before a night's boss, and his
  // piece starts loading, so the cut's slam lands with his name card (primeMusic). Its words are set
  // once (arrival.js stirWords): the night's last boss is told as the final one, and by day the
  // stir comes from beyond the map's side, not the dark.
  bossStir(id, last = false) {
    this.stir = { id, t: 0, after: 0, last, words: stirWords(this.look, this.map, last) };
    sfx('rumble');
    // Decode the approaching boss in a spare frame before its entrance.
    // In a busy or unsupported browser its first draw resolves the same sprite.
    globalThis.requestIdleCallback?.(() => {
      if (this.stir?.id === id && !this.stir.done) sprite(ENEMIES[id].sprite);
    });
    primeMusic('boss');
  }

  // A boss comes (arrival.js). A night's boss or a Dungeon Run's guardian: the horde near it
  // recoils (never the hero), the music cuts and the boss piece slams in, its name card with the
  // letterbox, then its bar slams in (Hud.drawBoss, at e.slamAt). Ranked's returns the same,
  // lighter: no letterbox, no cut, the bar sooner. A crypt's lord waking: its banner as before, a
  // short sting and the bar slamming in at once.
  bossIntro(e) {
    e.sleeping = false;
    this.boss = e;
    e.introT = 0;
    e.slammed = false;
    this.stats.bossLog.push({ id: e.lord ? 'lord ' + e.type : e.type, t: Math.round(this.time), rt: this.clock, lvl: this.player.level, hp: Math.round(e.maxHp) });
    // A crypt's lord is a champion: its colour is its affix's.
    const color = e.lord ? (e.mod ? e.mod.color : '#b55088') : e.def.color;
    if (this.stir) this.stir.done = true;
    if (e.lord) {
      this.banner(e.name, e.def.shot && !this.inCrypt?.counterHint ? 'Sidestep the shot. Strike when OPEN.' : '', color, 3);
      if (e.def.shot && this.inCrypt) this.inCrypt.counterHint = true;
      e.slamAt = 0;
      sfx('lordsting');
      playMusic('boss');
    } else {
      const full = this.mode !== 'ranked';
      this.card = { name: e.def.name, title: '', color, t: 0, letterbox: full };
      e.slamAt = full ? ARRIVAL.slamAt : ARRIVAL.lightSlamAt;
      this.pushback(e.x, e.y, ARRIVAL.recoilR, ARRIVAL.recoilF);
      // He comes in beyond the screen's edge (Spawner: 30 px out), where the ring and the recoil go
      // unseen (BS-11): a second ring where he will step onto it, clear of the letterbox bars, and a
      // blink of light. No dice; nothing moved.
      const c = this.cam, R = ARRIVAL.edgeRing;
      if (e.x < c.x || e.x > c.x + c.W || e.y < c.y || e.y > c.y + c.H) {
        const lb = full ? c.H * ARRIVAL.bars : 0;
        this.effects.push(new Ring(this, clamp(e.x, c.x + R.in, c.x + c.W - R.in), clamp(e.y, c.y + lb + R.in, c.y + c.H - lb - R.in), 4, R.r, R.dur, color, false, 3));
      }
      if (full) this.whiteFlash = Math.max(this.whiteFlash, ARRIVAL.flash);
      sfx('boss');
      if (full) cutToMusic('boss', ARRIVAL.gap);
      else playMusic('boss');
    }
    this.shake(0.5);
    this.effects.push(new Ring(this, e.x, e.y, 6, e.lord ? 140 : ARRIVAL.recoilR + 20, 0.9, color, false, 3));
  }

  summonRing(type, n, R, o = {}) {
    const p = this.player;
    // Of the map's own kind in their place where it has one (data/maps.js summons: the Lich's
    // Wraiths rise as Dust Wraiths on the Sunscorch), the Darkwood's as they always were.
    type = this.map.summons?.[type] ?? type;
    // Summoned round the hero by a boss: they know where he is (Enemy.aware), and at the cap they
    // come in full and are never the ones that make room (recycleFar).
    const st = { hpMul: monsterHp(this.phase, this.mode) * this.diff.hp * foeAt(this, 'hp'), aware: true, summoned: true, ...o };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.2, 0.2);
      const spot = this.world.freeSpot(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R * 0.85);
      if (spot) this.spawnEnemy(type, spot.x, spot.y, st);
    }
  }

  hitEnemy(e, dmg, o = {}) {
    if (this.inCrypt && isCopper(o.w) && !this.world.lineOfSight(this.player.x, this.player.y, e.x, e.y)) return 0;
    // Once the hero has fallen nothing he left behind (a pool, a blade, a minion) fells anything more.
    if (e.dead || this.player.dead) return 0;
    // A sealed guardian (dungeon.js) neither wakes to a blow nor loses health to it: what the blow
    // would have dealt, worked out below as for any foe, thaws its seal instead (Dungeon.strikeSeal).
    const sealed = e.sealed;
    if (!sealed) {
      if (e.sleeping) this.bossIntro(e);
      if (e.dormant) this.wakePack(e);
      // Hit, it knows where the hero is, in a crypt too (Enemy.aware).
      e.aware = true;
    }
    const p = this.player;
    let d = dmg, crit = false, shatter = false, scald = false;
    // A blow already reckoned in full (o.raw: a Hex curse's payoff, Enemy.update, a share of blows
    // that each had the hero's strength, his crits and the foe's brand and stone in them) is dealt as
    // it is: put through all that again it counted twice (27 October 2026).
    if (!o.raw) {
      d *= p.might;
      if (p.buff('fury')) d *= 1.6;
      if (p.buff('wildcap')) d *= 2;
      // The ultimate's blows grow with nothing but its own strength: no 4% a level more, the
      // owner's "Levelups do not make hero stronger" (21 October 2026; player.js LEVEL_MIGHT), 27 October 2026.
      // Smite's brand on the foe; the Witch Hunter's Inquisition on the strong, the Berserker's
      // Bloodrage, the Druid's Grove Warden.
      if (e.brandT > 0) d *= 1 + e.brandK;
      const hs = p.hero.stats;
      if (hs.bane && (e.boss || e.lord || e.elite)) d *= 1 + hs.bane;
      if (p.huntBane && (e.boss || e.lord || e.elite)) d *= 1 + p.huntBane; // Hunter's Mark
      // Berserker's Torc: TORC.full of it at full health (WB-10), the whole of it at none.
      if (p.torc) d *= 1 + p.torc * (TORC.full + (1 - TORC.full) * (1 - clamp(p.hp / p.maxHp, 0, 1)));
      if (hs.rage) d *= 1 + hs.rage.might * p.rage;
      if (hs.grove && p.inGrove) d *= 1 + hs.grove;
      // A crypt's lord struck by hand with a crowd weapon (CRYPT_LORD.hand, MO-2): keyed by his
      // signature, as evolving changes the weapon's id. In a crypt only it and the copper discs fight.
      if (this.inCrypt && e.lord && o.w && !o.ult && !isCopper(o.w)) d *= CRYPT_LORD.hand[p.hero.weapon] || 1;
      // A tick of damage over time (Enemy.addDot) never crits.
      if (!o.noCrit) {
        // A held or slowed foe is Exposed (reactions.js): crit the more easily.
        crit = Math.random() < p.crit + (o.crit || 0) + exposed(e);
        if (crit) d *= p.critMult + (o.critDmg || 0);
      }
      d *= rand(0.9, 1.1);
      if (e.mod && e.mod.id === 'stone') {
        d *= 0.65;
        // Blows ring off a Stoneskin champion: a small grey ring at its middle, a few a second at most.
        if (!sealed && e.life - e.tellAt >= 0.3) {
          e.tellAt = e.life;
          this.effects.push(new Ring(this, e.x, e.y - e.h * 0.5, 4, e.hr + 8, 0.18, '#c0cbdc', false, 1));
        }
      }
      // A Shieldbearer's shield (game/pressure.js): a blow from the hero's side of it, the less.
      // Its first block seen is told (hints.js: the 29 November 2026 review, L5-09).
      if (e.def.shield) {
        const kept = shieldTakes(e, o, p);
        d *= kept;
        if (kept < 1 && this.hints) this.hints.met('shieldbearer', e.x, e.y);
      }
      // Shatter (reactions.js): Frozen Heart's shards and, since 21 November 2026, every heavy
      // blow strike a frozen foe half again as hard, and a heavy one marks it to burst if it dies so.
      if (e.freezeT > 0 && (o.shatter || (!o.noReact && isHeavy(o.w)))) {
        d *= REACT.shatter.mul;
        shatter = true;
        if (!o.shatter && !e.boss) e.shatterOnDeath = true;
      }
      // Scald: fire on a frozen foe melts it, twice the blow and a splash (react, below).
      if (scalds(this, e, o)) {
        d *= REACT.scald.mul;
        scald = true;
      }
    }
    if (e.counterReady && e.counterUntil > this.clock && this.inCrypt && p.strikeAt != null &&
        p.strikeAt >= e.counterUntil - LORD_COUNTER.recovery - 1e-6 && o.w && !isCopper(o.w) &&
        o.w === this.mainWeapon() && !o.tick && !o.raw && !o.noReact && !o.ult) {
      e.counterReady = false;
      d += e.maxHp * (openingTomb(this) ? LORD_COUNTER.openingShare : LORD_COUNTER.share);
      this.numbers.text(e.x, e.y - e.h - 18, 'COUNTER', 'holy', true);
      sfx('crit', { pitch: 0.85 });
    }
    d = Math.max(1, Math.round(d));
    if (sealed) {
      this.world.strikeSeal(e, d);
      return 0;
    }
    // A blow on a boss, a lord or a champion charges the orb by the share of its health it takes
    // (FURY.hit); the ultimate's own blows don't (o.ult, or o.noFury for Shadow Dance's blades,
    // which keep their own strength).
    if (!o.ult && !o.noFury && (e.boss || e.lord || e.elite)) p.furyHit(e, Math.min(d, e.hp));
    e.hp -= d;
    if (!e.prop) e.flash = 0.09;
    else e.flash = 0.06;
    const kbRes = e.def.kbRes || 0;
    // Champions don't get pushed around: a blow stops them for a moment instead.
    if (e.elite) {
      if (o.kb) e.stagger();
    } else if (o.kb && kbRes < 1 && !e.prop) {
      const k = (o.kb * KNOCKBACK * (1 - kbRes) * (1 + p.knock)) / Math.sqrt(e.def.mass || 1); // Ram's Horn
      e.kx += (o.kx || 0) * k;
      e.ky += (o.ky || 0) * k;
    }
    if (o.slow) {
      e.slowT = Math.max(e.slowT, o.slowT || 1.5);
      e.slowF = Math.max(e.slowF, o.slow);
    }
    // A fusion's part (data/fusions.js): its blow carries its partner's mark.
    if (o.w?.infuse && !o.tick && !o.raw && !o.noReact && !e.prop && !e.dead) this.infuse(e, o.w.infuse, dmg, o.w);
    // The Frost-Bound Sigil (data/boons.js): any blow (not a burn's tick or a splash) may freeze.
    const frosted = p.frostHit > 0 && !o.tick && !o.raw && !o.noReact && !e.boss && !e.prop && Math.random() < p.frostHit;
    if (frosted && e.freezeT <= 0) this.chill(e, 1.6);
    // A freezing shard (Frost Nova's, Frozen Heart's): its ice bursts as it takes hold. A lord is only
    // slowed (chill), with no ice to burst or shatter.
    if (o.freeze && !e.boss && !e.prop && (o.freeze >= 1 || Math.random() < o.freeze)) {
      if (!e.lord && e.freezeT <= 0) this.particles.burst(e.x, e.y - 6, 4, 6, [PC.w, PC.c], 40, 0.4, 1, P.GLOW | P.FADE, {});
      this.chill(e, 1.6);
      if (!e.lord) e.shatterOnDeath = o.shatter;
    }
    if (this.numbers.enabled && !o.noNum) this.numbers.add(e.x, e.y - e.h * 0.85, d, crit ? 'crit' : o.numType || o.type || 'normal', e);
    // Dealt: the health it took, not the overkill.
    const took = Math.min(d, Math.max(0, e.hp + d));
    if (e.curseT > 0 && !o.hex) e.curseRec += took; // Hex Hourglass's curse (Enemy.curse); never a curse's own burst
    if (o.w) o.w.dmgDealt += took;
    if (o.w?.owner) o.w.owner.dmgDealt += took; // a fusion's part counts for the fusion too
    if (this.ultRun && ultBlow(o)) this.ultRun.dmg += took;
    this.stats.damage += took;
    if (p.fang > 0) p.fangHeal(took); // Vampire Fang
    // Ember Heart: a blow (not a burn's own tick) may set the foe alight for 3 s at a quarter of the blow
    // as the weapon struck it (dmg) a second: each tick puts the hero's strength in (hitEnemy), as for
    // every other burn, so the blow's own is not in it twice (27 October 2026).
    const lit = p.ember > 0 && !o.noCrit && !e.prop && Math.random() < p.ember;
    if (lit) e.addDot('fire', dmg * 0.25, 3, o.w);
    const pan = clamp((e.x - p.x) / 200, -1, 1);
    // Fields, beams and falling stars deliver their sound on contact.
    const contactWeapon = CONTACT_SOUND_KINDS.has(o.w?.def?.kind) ? o.w : null;
    weaponSfx(contactWeapon, crit ? 'crit' : 'hit', { pitch: crit ? rand(0.9, 1.1) : rand(0.8, 1.2), pan });
    // A blow struck by hand in a crypt that lands: its weight (handLanded), once a press. feel first,
    // so the horde's blows elsewhere cost one test.
    const c = this.feel && this.inCrypt;
    if (c && c.strikes > 0 && c.landed !== c.strikes && o.w && !o.tick && !o.raw && !e.prop && !isCopper(o.w)) this.handLanded(crit || e.hp <= 0, pan);
    if (crit) this.particles.burst(e.x, e.y - e.h * 0.5, 4, 5, [PC.Y, PC.w], 90, 0.25, 1, P.GLOW | P.FADE, {});
    if (e.hp <= 0) {
      // The killing blow's share of its health and whether it was a crit, on the body (not on the
      // game or the caller's options): its pieces fly the harder for them (deathFx, DEATH_PUSH).
      e.killOver = d / e.maxHp;
      e.killCrit = crit;
      this.killEnemy(e, o);
    }
    // The reaction the blow set off, once it is dealt (reactions.js): Scald's splash, Combust's.
    if (scald) react(this, e, 'scald', d, o.w);
    else if (combusts(this, e, o, lit)) react(this, e, 'combust', d, o.w);
    else if (shatter) react(this, e, 'shatter', d, o.w);
    return d;
  }

  killEnemy(e, o = {}) {
    if (e.dead || this.player.dead) return; // no kill counts once the hero has fallen
    e.dead = true;
    const sprite = e.drawSprite;
    const fr = sprite.frames[e.frameIndex()];
    if (e.prop) {
      this.breakProp(e, fr);
      return;
    }
    const p = this.player;
    this.kills++;
    this.killEffort += killCredit(this.phase, this.diffId, this.nightmare, this.mode, this.time);
    if (this.ultRun && ultBlow(o)) this.ultRun.kills++;
    this.combo++;
    this.comboT = COMBO.hold;
    this.stats.maxCombo = Math.max(this.stats.maxCombo, this.combo);
    p.furyKill(e);
    // Kills that heal: the Paladin's Devotion (a little, KILL_HEAL), Red Frenzy's (FRENZY.heal each).
    if (p.hero.stats.killHeal) p.leech(p.hero.stats.killHeal);
    if (p.boonLeech) p.leech(p.maxHp * p.boonLeech); // the Blood Pact (data/boons.js): a share of health a kill
    if (p.ult && p.ult.type === 'frenzy') p.heal(p.maxHp * FRENZY.heal, true);
    if (o.w) {
      o.w.kills++;
      if (o.w.owner) o.w.owner.kills++;
      if (o.w.onKill) o.w.onKill(e);
    }
    // Weapons that watch every foe fall, whoever struck it (Weapon.onFoeDeath): his own, then gear's,
    // as Player.combatWeapons lists them, walked in place so a kill makes no list.
    for (const w of p.weapons) w.onFoeDeath(e);
    for (const w of p.gearWeapons) w.onFoeDeath(e);
    this.deathFx(e, fr, sprite, o);
    // Loot.
    if (e.xp > 0) {
      let xp = e.xp;
      if (this.inCrypt && e.lord && e.type !== 'eanasir') {
        // Keep the stairs decision on screen after one upgrade. Price this
        // lord's gem when it dies; growth and shrines still apply at pickup.
        xp = Math.min(xp, Math.ceil(p.xpNext / p.gemXp(1)));
        if (openingTomb(this)) xp = Math.min(xp, 60);
      }
      this.dropGem(e.x, e.y, xp);
    }
    const luck = p.luck;
    if (e.type === 'thief') {
      // Its gold, and the chest it was given as it came (Enemy.init) if it carries one.
      const L = THIEF_LOOT;
      for (let i = 0; i < L.coins; i++) this.addPickup('coin', e.x, e.y, L.coin);
      this.addPickup('goldpile', e.x, e.y, L.pile);
      if (e.chest) this.addPickup('chest', e.x, e.y, 0, { kind: 'elite' });
      this.banner('Thief slain!', 'Its stolen gold is yours', '#feae34', 1.8);
    } else if (e.boss) {
      this.bossDefeated(e);
    } else if (e.lord) {
      this.lordDefeated(e);
    } else if (e.elite) {
      // A champion leaves its chest and gold. Potions, scrolls, relics and runes come only
      // from what the hero breaks (PROP_LOOT). A crypt's hoard keeper's (dungeon.js KEEPER) is a
      // lord's chest: in a crypt luck plays no part (rollChest).
      this.addPickup('chest', e.x, e.y, 0, { kind: this.inCrypt ? 'lord' : 'elite' });
      this.addPickup('goldpile', e.x + rand(-8, 8), e.y, Math.round(rand(10, 20)));
      this.effects.push(new Ring(this, e.x, e.y, 4, 34, 0.45, '#fee761', false, 2)); // a gold ring where it fell, its chest on the way
      // Its fall's own beat (CHAMP_FALL): a gold beam, a jolt, a bell, the world held a blink. No dice.
      this.effects.push(new Beam(this, e.x, e.y, '#fee761', CHAMP_FALL.beam, CHAMP_FALL.h, 'gold'));
      this.shake(CHAMP_FALL.shake);
      sfx('champslain', { pan: clamp((e.x - p.x) / 200, -1, 1) });
      this.impact(CHAMP_FALL.stop);
    } else {
      // The horde leaves its soul gems and, now and then, a coin or a fury orb: nothing else.
      const r = Math.random();
      if (r < 0.007 * luck) this.addPickup('coin', e.x, e.y, 1);
      else if (!p.ultLocked && r < (0.007 + 0.5 * FURY.hordeOrb * Math.max(p.killShare, FURY.orbFloor)) * luck) this.addPickup('fury', e.x, e.y);
      // The Oath of the Restless: what rose from the ground rises once more where it fell, and
      // pays nothing the second time (no soul gem: xpMul 0).
      if (this.oath.restless && e.def.rise && !e.risen) this.spawnEnemy(e.type, e.x, e.y, { hpMul: monsterHp(this.phase, this.mode) * this.diff.hp * foeAt(this, 'hp'), aware: true, xpMul: 0, risen: true });
    }
    if (e.def.split && !o.noSplit) {
      for (let i = 0; i < e.def.splitN; i++) {
        // Its experience as its own: a Normal horde slime's slimelets pay NORMAL_XP times theirs,
        // a champion's or a crypt's as ever (Enemy xpMul).
        const c = this.spawnEnemy(e.def.split, e.x + rand(-5, 5), e.y + rand(-5, 5), { hpMul: monsterHp(this.phase, this.mode) * this.diff.hp * foeAt(this, 'hp'), instant: true, aware: true, xpMul: e.xpMul });
        if (c) {
          c.kx = rand(-60, 60);
          c.ky = rand(-60, 60);
        }
      }
    }
    if (e.shatterOnDeath && e.freezeT > 0) {
      explode(this, e.x, e.y, 22, 16 * (1 + this.phase * 0.05), null, 'frost', { kb: 1 });
    }
    // The pressure kinds (game/pressure.js): a Bloater's gas where it burst; what a Gem Eater ate.
    if (e.def.burst) {
      this.effects.push(new Gas(this, e.x, e.y));
      if (this.hints) this.hints.met('bloater', e.x, e.y); // its first gas seen is told (L5-09)
    }
    if (e.ate > 0) this.dropGem(e.x, e.y, e.ate);
  }

  // A foe's death: its sprite shattered into its own pixels, its kind's burst and decal and sound.
  // The pieces and the burst fly along the killing blow (o.kx, o.ky), the harder the more it overkilled
  // and harder again for a crit (DEATH_PUSH; Enemy.killOver, killCrit), the decal thrown a little that
  // way; a death with no blow's way (a burn, a curse) crumbles where it stands, as every one did.
  // Not a roll more or less either way.
  deathFx(e, fr, sprite = e.spr, o = NO_BLOW) {
    const ps = this.particles;
    const pix = fr.pixels;
    const S = e.scale / (sprite.hires || 1);
    const ox = e.x - (fr.w * S) / 2, oy = e.y - (fr.h - sprite.below) * S;
    const DP = DEATH_PUSH, kl = Math.hypot(o.kx || 0, o.ky || 0), way = kl > 0.001;
    const ux = way ? o.kx / kl : 0, uy = way ? o.ky / kl : 0;
    const push = way ? DP.base * clamp(DP.min + DP.over * (e.killOver || 0), DP.min, DP.max) * (e.killCrit ? DP.crit : 1) : 0;
    const pvx = ux * push, pvy = uy * push * DP.flat, ang = way ? Math.atan2(uy, ux) : undefined;
    const dx0 = e.x + ux * DP.decal, dy0 = e.y + uy * DP.decal * DP.flat;
    // The sprite shatters into its own pixels.
    const step = pix.length > 300 ? 3 : 1;
    const flip = e.face < 0;
    for (let i = 0, n = ps.off ? 0 : pix.length; i < n; i += 3 * step) {
      if (Math.random() > 0.45 * ps.budget) continue;
      const px = flip ? fr.w - 1 - pix[i] : pix[i];
      const x = ox + px * S, y = oy + pix[i + 1] * S;
      const dx = x - e.x, dy = y - (e.y - fr.h * S * 0.5);
      ps.emit(e.x + dx * 0.2, e.y, (e.y - y) + 1, dx * rand(3, 7) + rand(-20, 20) + pvx, dy * rand(1, 3) + rand(-10, 10) + pvy, rand(40, 110), rand(0.6, 1.3), S > 1.2 ? 2 : 1, pix[i + 2], P.GROUND | P.FADE, 1.5, 300);
    }
    const D = e.def.death;
    const pan = clamp((e.x - this.player.x) / 200, -1, 1);
    switch (D) {
      case 'blood':
        ps.burst(e.x, e.y, 6, 8, [PC.r, PC.R, PC.x], 70, 0.7, 1, P.GROUND | P.FADE, { vz: 70, grav: 280, angle: ang, spread: DP.spread });
        if (chance(0.6)) this.addDecal('blood', dx0, dy0, 3 + e.r * 0.6);
        sfx('die', { pitch: rand(0.8, 1.1), pan });
        break;
      case 'bones':
        ps.burst(e.x, e.y, 8, 6, [PC.z, PC.Z, PC.T], 80, 1, 1, P.GROUND | P.FADE, { vz: 100, grav: 300, angle: ang, spread: DP.spread });
        if (chance(0.5)) this.addDecal('bones', dx0, dy0, 4);
        sfx('bones', { pitch: rand(0.9, 1.2), pan });
        break;
      case 'goo':
        ps.burst(e.x, e.y, 4, 10, [PC.L, PC.l, PC.e], 70, 0.7, 1, P.GROUND | P.FADE, { vz: 60, grav: 250, angle: ang, spread: DP.spread });
        this.addDecal('goo', dx0, dy0, 3 + e.r * 0.6);
        sfx('goo', { pitch: rand(0.9, 1.3), pan });
        break;
      case 'ecto':
        ps.burst(e.x, e.y - 6, 4, 14, [PC.c, PC.G, PC.w], 40, 1, 2, P.GLOW | P.FADE | P.SHRINK, { vz: 40, drag: 2 });
        sfx('die', { pitch: 1.5, pan });
        break;
      case 'ash':
        ps.burst(e.x, e.y - 4, 4, 12, [PC.o, PC.y, PC.O], 80, 0.8, 1, P.GLOW | P.FADE, { vz: 60 });
        ps.burst(e.x, e.y, 4, 6, [PC.a, PC.A], 40, 1.2, 2, P.FADE, { vz: 30 });
        this.addDecal('ash', e.x, e.y, 4);
        sfx('die', { pitch: 0.7, pan });
        break;
      case 'dark':
        ps.burst(e.x, e.y - 4, 4, 10, [PC.P, PC.p, PC.q], 70, 0.7, 1, P.GLOW | P.FADE, { vz: 50 });
        if (chance(0.5)) this.addDecal('dark', e.x, e.y, 3 + e.r * 0.5);
        sfx('die', { pitch: rand(1, 1.3), pan });
        break;
      // The new maps' (data/enemies.js, 28 October 2026): the desert's dead crumble to sand and dust,
      // the Frostfell's shatter in shards of ice, the Bloomvale's burst in sap and petals. Each with
      // the death's own sound, pitched: low and dry, high and glassy, the goo's lower and wetter.
      case 'sand':
        ps.burst(e.x, e.y, 6, 10, [PC.T, PC.C, PC.D], 60, 0.8, 1, P.GROUND | P.FADE, { vz: 60, grav: 260, angle: ang, spread: DP.spread });
        ps.burst(e.x, e.y - 4, 4, 6, [PC.t, PC.D, PC.H], 25, 1.2, 2, P.FADE, { vz: 20, drag: 1.5 });
        if (chance(0.5)) this.addDecal('sand', dx0, dy0, 3 + e.r * 0.6);
        sfx('die', { pitch: rand(0.6, 0.75), pan });
        break;
      case 'ice':
        ps.burst(e.x, e.y - 4, 6, 12, [PC.w, PC.X, PC.c, PC.G], 80, 0.7, 1, P.GLOW | P.GROUND | P.FADE, { vz: 90, grav: 300, angle: ang, spread: DP.spread });
        if (chance(0.5)) this.addDecal('ice', dx0, dy0, 3 + e.r * 0.5);
        sfx('die', { pitch: rand(1.4, 1.7), pan });
        break;
      case 'sap':
        ps.burst(e.x, e.y, 6, 8, [PC.L, PC.e, PC.y], 70, 0.7, 1, P.GROUND | P.FADE, { vz: 70, grav: 280, angle: ang, spread: DP.spread });
        ps.burst(e.x, e.y - 6, 6, 6, [PC.i, PC.P, PC.Y, PC.l], 30, 1.3, 1, P.FADE, { vz: 25, drag: 2.5 });
        if (chance(0.6)) this.addDecal('sap', dx0, dy0, 3 + e.r * 0.6);
        sfx('goo', { pitch: rand(0.7, 0.9), pan });
        break;
      case 'gold':
        ps.burst(e.x, e.y - 4, 6, 24, [PC.Y, PC.y, PC.w], 120, 1, 1, P.GLOW | P.FADE, { vz: 90 });
        sfx('chest');
        break;
      default:
        sfx('die', { pan });
    }
    if (e.elite || e.boss || e.def.mass >= 3) {
      sfx('bigdie', { pan });
      if (e.boss) this.shake(0.8);
    }
  }

  breakProp(e, fr) {
    const ps = this.particles;
    const cols = e.type === 'urn' ? [PC.d, PC.O, PC.B] : e.type === 'lantern' ? [PC.b, PC.y, PC.N] : [PC.b, PC.B, PC.t, PC.m];
    ps.burst(e.x, e.y - 5, 6, 16, cols, 90, 1.1, 1, P.GROUND | P.FADE, { vz: 110, grav: 300 });
    sfx('wood', { pan: clamp((e.x - this.player.x) / 200, -1, 1), weaponSound: false });
    this.addDecal('wood', e.x, e.y, 3);
    if (chance(PROP_DROP.empty)) return;
    const p = this.player, luck = p.luck;
    const { kind, find } = weighted(PROP_LOOT, (d) => (d.lucky ? d.w * luck : d.w));
    // A locked ultimate cannot consume fury. Leave its roll empty instead of
    // replacing it with extra potions and undoing the lower drop rate.
    if (kind === 'fury' && p.ultLocked) return;
    // Nor is there a potion or an elixir under the Oath of Famine: its roll empty likewise.
    if ((kind === 'potion' || kind === 'elixir') && this.oath.famine) return;
    // The owner's (22 October 2026): what a box held pops out a moment after it breaks (PROP_HOLD),
    // not under the hero's feet the instant he walks into it, and to one side (PROP_DROP).
    const [tx, ty] = this.propToss(e);
    // A rare find tells itself as it pops out (find, boxFind); no more dice for it.
    const drop = (k, value, spread = 0) => this.addPickup(k, e.x, e.y, value, { hold: PROP_HOLD, box: true, find, toss: [tx + rand(-spread, spread), ty + rand(-spread, spread)] });
    if (kind === 'coins') {
      const n = Math.floor(rand(1, 4));
      for (let i = 0; i < n; i++) drop('coin', 1, 5);
    } else if (kind === 'goldpile') drop('goldpile', Math.round(rand(5, 12)));
    else if (kind) drop(kind, 1);
  }

  // A rare find out of a box, just popped out (Pickup.update, PROP_HOLD after the break): a beam of
  // its own light where the box stood and its sound; the rarest also its name over where it lands,
  // the Cursed Skull's in red and its sting lower. The odds are PROP_LOOT's as ever.
  boxFind(pk) {
    const F = BOX_FIND[pk.opts.find];
    if (!F) return;
    this.effects.push(new Beam(this, pk.x, pk.y, pk.glowColor, F.beam, F.h, pk.lightKey || 'holy'));
    const skull = pk.kind === 'skull';
    sfx(F.sound, { pan: clamp((pk.x - this.player.x) / 200, -1, 1), pitch: skull ? 0.75 : 1 });
    const name = BOX_FIND_NAMES[pk.kind];
    if (F.tag && name) {
      const [dx, dy] = pk.opts.toss || [0, 0];
      this.numbers.text(pk.x + dx, pk.y + dy - 14, name, skull ? 'bleed' : 'holy');
    }
  }

  // Coin i of n in a boss's or a lord's fountain (BOSS_LOOT, LORD_LOOT): when it leaves and where it
  // is thrown. No dice.
  lootRing(L, i, n) {
    const a = (i / n) * TAU, r = L.r + (i % 3) * L.step;
    return { hold: L.first + i * L.gap, toss: [Math.cos(a) * r, Math.sin(a) * r * L.flat] };
  }

  // A boss's chest or trophy out of its hold (Pickup.update): a beam of its light where it comes out.
  lootOut(pk) {
    const [dur, h] = pk.opts.beam;
    this.effects.push(new Beam(this, pk.x, pk.y, pk.glowColor, dur, h, pk.lightKey || 'gold'));
  }

  // Where a broken box's loot lands, from the box: PROP_DROP.toss px across the way the hero walks,
  // to either side; standing, across the way from him to the box.
  propToss(e) {
    const p = this.player;
    let ax = p.vx, ay = p.vy;
    if (Math.hypot(ax, ay) < 5) {
      ax = e.x - p.x;
      ay = e.y - p.y;
    }
    let m = Math.hypot(ax, ay);
    if (m < 1e-3) {
      const a = rand(TAU);
      ax = Math.cos(a);
      ay = Math.sin(a);
      m = 1;
    }
    const side = chance(0.5) ? 1 : -1, d = (PROP_DROP.toss * side) / m;
    return [-ay * d, ax * d];
  }

  bossDefeated(e) {
    const p = this.player;
    if (this.mode === 's15' && e.type === this.map.bosses.at(-1)?.id) this.finalBossDefeated = true;
    this.stats.bosses++;
    const log = this.stats.bossLog.find((b) => b.id === e.type && b.kill === undefined);
    if (log) log.kill = Math.round(this.time - log.t);
    // A boss whose time came before the last one fell is still fighting: the bar and music go to it.
    const next = this.enemies.find((o) => o !== e && o.boss && !o.dead && !o.sleeping);
    if (this.boss === e) this.boss = next || null;
    this.moment('boss', MOMENT.boss);
    // Ranked's next lord comes no sooner than RANKED_LORD_REST s after this one's fall (Spawner
    // lordRest): one overdue while this one stood gives the fall its beat and the field a breather;
    // one slain well inside its turn delays nothing.
    if (this.mode === 'ranked') this.spawner.lordRest = this.time + RANKED_LORD_REST;
    // His name card, if it is still up, goes first (CARD_END); his banner waits for it.
    if (this.card && this.card.end == null) this.card.end = this.card.t;
    this.timeScale = 0.35;
    this.slowT = 1.1;
    this.whiteFlash = 0.6;
    sfx('bossslain');
    // His body stands a moment in his blast and sinks into the ground (BossFall), before the blast,
    // so it is never dressed as the blast's.
    this.effects.push(new BossFall(this, this.fallOf(e), BOSS_FALL.boss));
    const fx = this.deathBlast(deathLook(e));
    explode(this, e.x, e.y - 8, 60, 0, null, 'fire');
    for (let i = 0; i < 6; i++) {
      this.effects.push(new Meteor(this, null, e.x + rand(-30, 30), e.y + rand(-24, 24), 20, 0, 0.1 + i * 0.12, { fall: 0.01 }));
    }
    this.dressDeath(fx);
    // A Dungeon Run floor's guardian is gone for good: its body goes back to the pool and walks
    // again as another foe, which its minimap dot and marker would follow (Dungeon.drawMap, marker).
    if (this.world.guardian === e) this.world.guardian = null;
    // Its loot and its stairs together on the open floor nearest where it fell: a Dungeon Run
    // floor's guardian comes through the walls (Dungeon.throughWalls) and may fall deep in one.
    const at = this.world.floorNear ? this.world.floorNear(e.x, e.y) : e;
    // As a fountain (BOSS_LOOT): the coins ringing out one by one, then the pile, then the chest and
    // the trophy out of their beams. The elixir, a heal, at once.
    this.addPickup('chest', at.x, at.y, 0, { kind: 'boss', hold: BOSS_LOOT.chest, beam: BOSS_LOOT.beam, thud: true });
    for (let i = 0; i < 18; i++) this.addPickup('coin', at.x, at.y, 2, this.lootRing(BOSS_LOOT, i, 18));
    this.addPickup('goldpile', at.x, at.y, 60, { hold: BOSS_LOOT.pile });
    this.addPickup('elixir', at.x + rand(-10, 10), at.y + rand(-10, 10));
    // Its trophy beside its chest (G7, 21 November 2026): walked over, a choice of boons the hero
    // hasn't (data/boons.js, trophyCards), while any is left.
    // On open floor, never in a wall (a Dungeon Run floor's, the Sunscorch's cliffs). The last boss of
    // a night already won (Survival's final boss in its overtime, the Dungeon Run's last guardian)
    // leaves no boon for a night that is over: its worth lies there as gold instead, a second pile
    // where the trophy would stand (TROPHY_GOLD; the same dice as the trophy's).
    if (trophyChoices(p.boons).length) {
      const w = this.world, tx = at.x + 16, ty = at.y + 4;
      const tp = w.floorNear ? w.floorNear(tx, ty) : !w.free || w.free(tx, ty) ? { x: tx, y: ty } : at;
      const over = (this.mode === 's15' && this.finalBossDefeated && this.time >= this.duration) || (this.mode === 'dungeon' && this.floor === 3);
      if (over) this.addPickup('goldpile', tp.x, tp.y, TROPHY_GOLD, { hold: BOSS_LOOT.trophy });
      else this.addPickup('trophy', tp.x, tp.y, 0, { hold: BOSS_LOOT.trophy, beam: BOSS_LOOT.trophyBeam, from: e.def.name, color: e.def.color });
    }
    // A Dungeon Run guardian's gear is secured directly, without a pickup on the ground.
    let gear = null;
    if (this.mode === 'dungeon') {
      gear = rollItem(mulberry32((Math.random() * 2 ** 32) >>> 0), { ...GUARDIAN_GEAR[this.floor - 1], hero: this.player.id });
      this.itemsFound++;
      this.queueItem(gear);
    }
    const R = gear && RARITIES[gear.rarity];
    let sub = gear ? `${R.name} ${SLOT_NAMES[gear.slot].toLowerCase()} secured` : '';
    if (this.mode === 's15') {
      // What is left of the night (BS-6): the final boss down, the time still to hold (none once it
      // is up: the dawn's own banner follows this frame); another, how many of the night's are down,
      // counted by their falls (bossLog: lords log as 'lord …', so they are not among them).
      const bosses = this.map.bosses;
      if (e.type === bosses.at(-1)?.id) {
        const left = this.duration - this.time;
        if (left > 0) sub = `The final boss is down. ${this.look.sun ? 'Hold out' : 'Dawn in'} ${fmtTime(left)}`;
      } else if (bosses.some((b) => b.id === e.type)) {
        const n = this.stats.bossLog.filter((b) => b.kill !== undefined && bosses.some((m) => m.id === b.id)).length;
        sub = `${n} of ${bosses.length} bosses slain`;
      }
    }
    this.banner(`${e.def.name} is slain!`, sub, gear ? R.color : '#fee761', 3.2);
    if (this.mode === 'dungeon') {
      if (this.floor < 3) {
        this.world.openStairs(at.x, at.y);
        this.objective = 'Descend the stairs';
      } else {
        // Give the guardian's reward beat room, with grace from its remaining shots and touches.
        this.objective = '';
        this.gearThenWin = true;
        this.player.invuln = Math.max(this.player.invuln, 0.2);
      }
    }
    if (next) return;
    // The music eases back to the night's over a few seconds: its map's (data/maps.js music).
    if (this.mode !== 'dungeon' || this.floor < 3) playMusic(this.mode === 'dungeon' ? 'dungeon-' + FLOORS[this.floor - 1].theme : this.map.music, { fade: ARRIVAL.easeBack });
  }

  // A crypt's lord has fallen, and leaves its coins, its gold and, rolled lord by lord (LORD_DROPS
  // in shared/items.js), a piece of gear, a champion's chest or both. The last one's fall breaks
  // the wall open on a way out (Dungeon.lightWayOut). Luck plays no part in any of it: the drop,
  // the gear's rarity (the night's minute and the crypt's depth only) and the chest ('lord',
  // Game.rollChest) are plain chance.
  lordDefeated(e) {
    const c = this.inCrypt;
    const arm = c && !c.keeperFell && !this.world.eanasir && e === this.world.guardian ? cryptArmFor(this.map.id) : null;
    if (arm) c.keeperFell = true;
    const left = this.world.lordsStanding ? this.world.lordsStanding() : 0;
    // The last one down: cleared now, however the hero leaves, so no more lords (and no more gear)
    // from going back in.
    if (c && !left) this.cleared.add(c.key);
    this.stats.bosses++;
    const log = this.stats.bossLog.find((b) => b.id === 'lord ' + e.type && b.kill === undefined);
    if (log) log.kill = Math.round(this.clock - log.rt);
    // Another lord still fighting: the bar and the music go to it.
    const next = this.enemies.find((o) => o !== e && o.lord && !o.dead && !o.sleeping);
    if (this.boss === e) this.boss = next || null;
    this.moment('lord', MOMENT.lord);
    this.timeScale = 0.4;
    this.slowT = 0.8;
    this.whiteFlash = 0.4;
    sfx('lordslain');
    this.effects.push(new BossFall(this, this.fallOf(e), BOSS_FALL.lord)); // its body's fall, as a boss's
    const fx = this.deathBlast(deathLook(e));
    explode(this, e.x, e.y - 8, 40, 0, null, 'fire');
    this.dressDeath(fx);
    for (let i = 0; i < 10; i++) this.addPickup('coin', e.x, e.y, 2, this.lootRing(LORD_LOOT, i, 10));
    this.addPickup('goldpile', e.x, e.y, left ? 20 : 30, { hold: LORD_LOOT.pile });
    const drop = lordDrop(Math.random());
    // Counted for the visit, for the tally on the way out (leaveCrypt).
    if (c) {
      c.lords = (c.lords || 0) + 1;
      if (drop.item) c.gear = (c.gear || 0) + 1;
      if (drop.chest) c.chests = (c.chests || 0) + 1;
    }
    // Gear and a chest lie side by side, so neither hides the other, and neither in a wall.
    const [gearAt, chestAt] = drop.item && drop.chest ? this.dropSpots(e.x, e.y) : [e, e];
    let it = null;
    if (drop.item) {
      it = rollItem(mulberry32((Math.random() * 2 ** 32) >>> 0), {
        minute: c ? c.minute : minuteOf(this.phase), depth: c ? c.depth : 1, hero: this.player.id, arm: arm?.id,
      });
      this.itemsFound++;
      this.addPickup('item', gearAt.x, gearAt.y, 0, { item: it });
    }
    if (drop.chest) this.addPickup('chest', chestAt.x, chestAt.y, 0, { kind: 'lord' });
    const R = it && RARITIES[it.rarity];
    const gearName = it?.arm ? itemName(it) : it && `${R.name} ${SLOT_NAMES[it.slot].toLowerCase()}`;
    const what = it ? gearName + (drop.chest ? ' and a chest' : '') : 'A chest';
    const rest = left ? `. ${LORDS_WORD[left] || left} ${left === 1 ? 'lord remains' : 'lords remain'}` : '';
    this.banner(`${e.name} is slain!`, `${what} dropped${rest}`, it ? R.color : '#feae34', 3.2);
    if (left) this.world.revealRefuge?.(e.x, e.y);
    else if (this.world.lightWayOut) this.world.lightWayOut();
    // The last lord of a crypt leaves its altar (G8, 21 November 2026): walked up to, a boon, a
    // weapon's rank or a bargain for this night (altarCards).
    if (c && !left) {
      const at = this.world.floorNear ? this.world.floorNear(e.x, e.y - 22) : e;
      this.addPickup('altar', at.x, at.y, 0);
    }
    if (!next) playMusic('crypt');
  }

  // A boss's or a crypt lord's death blast (bossDefeated, lordDefeated) is thrown as it always was,
  // the same blast and shower with the same dice whoever falls; only its look is the fallen one's
  // (bosses-10, the review of 22 November 2026: every one went up in the same hellfire, and the
  // horde was drawn over it). deathBlast notes where what it throws begins (in the effects and the
  // particles) and puts its look on while it is thrown (fxLook: addDecal's splat); dressDeath dresses
  // what was thrown: its effects drawn over the horde in its colour (drawDeathFx), its sparks and
  // smoke in that colour's shades.
  deathBlast(look) {
    this.fxLook = look;
    return { look, n: this.effects.length, k: this.particles.n };
  }

  // What a slain boss's or lord's fall (effects.js BossFall) needs of its body, as it was drawn when
  // it fell: never the Enemy itself, which goes back to the pool. No dice.
  fallOf(e) {
    const spr = e.drawSprite;
    return { fr: spr.frames[e.frameIndex()], flip: e.face < 0, x: e.x, y: e.y, s: e.drawScale, below: spr.below, lift: e.def.fly ? HOVER.up : 0, h: e.h, col: e.rimColor(), seed: e.id | 0 };
  }

  dressDeath({ look, n, k }) {
    for (let i = n; i < this.effects.length; i++) this.effects[i].deathLook = look;
    const ps = this.particles;
    if (look.parts) for (let i = k; i < ps.n; i++) ps.col[i] = look.parts[ps.col[i]];
    this.fxLook = null;
  }

  // The effects, one after another as updateList goes; a boss's death blast's (deathLook) dresses
  // what it throws as it goes on (its shower's crashes, their domes, sparks and scorch) as it is
  // dressed itself.
  updateEffects(dt) {
    const list = this.effects;
    let j = 0;
    for (let i = 0; i < list.length; i++) {
      const o = list[i], fx = o.deathLook ? this.deathBlast(o.deathLook) : null;
      const keep = o.update(dt);
      if (fx) this.dressDeath(fx);
      if (keep) list[j++] = o;
    }
    list.length = j;
  }

  descend() {
    if (this.state !== 'play') return;
    this.state = 'descend';
    this.descendT = 0;
    sfx('descend');
  }

  // ------------------------------------------------------------ crypts --

  // What the prompt over a crypt's door says (Hud.drawCryptDoor): its name, how many lords sleep
  // below were he to go in now, and how far his push up its steps has come (0 to 1).
  doorInfo(d) {
    const [a, b] = d.key.split(',').map(Number);
    const seed = (this.seed ^ Math.floor(hash2(a, b, 43) * 2 ** 31)) >>> 0;
    const minute = minuteOf(this.phase);
    const copper = cryptHasEaNasir(seed, this.player.id);
    const lords = copper ? 1 : cryptLords(minute, d.depth);
    const hunt = copper ? null : cryptArmFor(this.map.id);
    return { name: cryptName(d.key, this.look), lords, hunt, gearOdds: rarityOdds(minute, d.depth),
      huntOdds: hunt ? rarityOdds(minute, d.depth, 'weapon') : null,
      k: clamp((d.push || 0) / CRYPT_PUSH, 0, 1) };
  }

  // Every hero fights by hand below: in a crypt only his own weapon (the knight's sword, the
  // ranger's bow, ...) fights, and only when the player strikes (X or either Shift; a pad's
  // shoulder buttons; a second finger on a touch screen).
  get caveStrike() {
    return !!this.inCrypt;
  }

  activeCryptArm() {
    const worn = this.gear.weapon;
    return this.fieldArm || (worn?.arm && canEquipItem(worn, this.player.id) ? worn.arm : null);
  }

  // Wearing a trial piece switches it to normal equipment rules. Selling it also ends
  // that copy's trial. Another extracted copy can still supply the same technique.
  endItemTrial(item) {
    if (this.trialFinds.delete(item) && !this.trialFinds.size) this.fieldArm = null;
  }

  // The hero's own weapon, or what it evolved into.
  mainWeapon() {
    const id = this.player.hero.weapon, into = WEAPONS[id].evo?.into;
    return this.player.weapons.find((w) => w.id === id || w.baseId === id ||
      (w.baseId === w.id && !WEAPONS[id].evo?.random && w.id === into)) || this.player.weapons.find(isCopper) || null;
  }

  // The foe a blow struck by hand goes for, the way it goes and whether it lands (`lands`: false
  // only for a sword whose sideways swing can reach no foe near him, Hud.drawCryptStrike's STEP
  // BESIDE IT). The Knight's sword (rule: sideways only) goes first for the nearest foe its swing
  // lands on, turned to it standing as Player.strike turns him; with none, for the nearest as before,
  // so he still turns to one coming at him. Every other weapon as it always did. No dice.
  strikeAim(w) {
    const p = this.player, sword = w.def.kind === 'sword', melee = sword || w.def.directional, W = this.world;
    // In sight; and for what flies, its way clear past a wall's corner too, where sight's coarser
    // steps let one through that the shot then dies on (Dungeon.clearShot). A blade's reach is sight.
    const seen = (e) => W.lineOfSight(p.x, p.y, e.x, e.y) && (melee || !W.clearShot || W.clearShot(p.x, p.y - 1, e.x, e.y)) && (!melee || !p.moving || (e.x - p.x) * p.face >= 0);
    let target = null, lands = true;
    if (sword) {
      const R = Math.round(SWORD_R * w.s.area), n = Math.max(1, w.s.amount || 1);
      target = this.nearestEnemy(p.x, p.y, w.reach, (e) => {
        if (!seen(e)) return false;
        const side = faceAttack(p.face, p.moving, e.x - p.x, e.y - p.y) < 0 ? Math.PI : 0;
        for (let i = 0; i < n; i++) if (slashLands(p, e, swingAngle(side, i), R, SWORD_ARC)) return true;
        return false;
      });
      lands = !!target || !!w.s.wave; // Excalibur's wave flies on past the blade: no hint for it
    }
    target ||= this.nearestEnemy(p.x, p.y, w.reach, seen);
    const fallback = !melee ? p.aim : p.face < 0 ? Math.PI : 0;
    return { target, angle: aimAt(p, target, fallback), lands: lands || !target };
  }

  // A blow struck by the player (Player.update reads the keys), once the weapon is ready: at
  // the nearest foe in its reach (Weapon.reach; a sword on the move, only one ahead of him, as
  // he keeps facing the way he walks), else straight ahead, or for a shot the way he last
  // walked. The sprite starts at the strike, and the blade lands or the shot leaves on its
  // release frame (strikeClip).
  strike() {
    if (!this.caveStrike || this.state !== 'play') return false;
    const p = this.player, w = this.mainWeapon();
    // Copper fires on its own below. A manual gesture may still break boxes,
    // including after the leading disc becomes a continuous halo or orbit.
    if (w && isCopper(w)) {
      if (p.dead || this.clock < (this.copperStrikeReadyAt || 0)) return false;
      const delay = strikeClip(SPR[p.hero.sprite])?.delay ?? 0;
      p.strike(p.aim, this.clock);
      this.copperStrikeReadyAt = this.clock + 0.5;
      this.boxBlowAt = this.clock + delay;
      this.inCrypt.strikes = (this.inCrypt.strikes || 0) + 1;
      return true;
    }
    // Finish a pending release before accepting another press or held input.
    if (!w || w.cd > 0 || w.handAt != null || p.dead) return false;
    const { target, angle } = this.strikeAim(w);
    const delay = strikeClip(SPR[p.hero.sprite])?.delay ?? 0;
    p.strike(angle, this.clock, watchbladeBashReady(w));
    w.strike(angle, delay, target);
    this.boxBlowAt = this.clock + delay;
    this.inCrypt.strikes = (this.inCrypt.strikes || 0) + 1;
    return true;
  }

  // The owner's (27 October 2026): a blow struck by hand breaks every box about the hero as it
  // lands (BOX_REACH), all round him and whatever his weapon, so one beside him needs no aiming
  // at. Never one through a wall.
  breakBoxes() {
    this.boxBlowAt = null;
    const p = this.player;
    if (p.dead) return;
    for (const e of this.enemies) {
      if (e.dead || !e.prop) continue;
      const R = BOX_REACH + e.hr;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= R * R && this.world.lineOfSight(p.x, p.y, e.x, e.y)) this.killEnemy(e);
    }
  }

  // Whether foe e shows (its body, shadow, glow, name and bar): in a crypt only while the hero sees
  // it, with no wall between them (the owner's, 27 October 2026), a box always; anywhere else, all.
  inView(e) {
    return !this.inCrypt || e.prop || this.world.lineOfSight(this.player.x, this.player.y, e.x, e.y);
  }

  // The hero walks into a crypt: the forest is set aside exactly as it was, and the night's clock stops.
  enterCrypt(d) {
    if (this.inCrypt || this.state !== 'play') return;
    this.stir = null;
    // A boss's stir cut short comes again once he is back (Spawner: stirFor), the night's clock
    // having stood still below.
    this.stirFor = -1;
    this.travel(() => {
      const p = this.player;
      this.forestState = {
        world: this.world, enemies: this.enemies, pickups: this.pickups, decals: this.decals, shrines: this.shrines,
        crypts: this.crypts, boss: this.boss, objective: this.objective, door: d, warnings: this.warnings,
      };
      // An event told just before he went down waits with the forest (Spawner.update sleeps in a
      // crypt): left here, its edge arrow pointed off into the rock all the while.
      this.warnings = [];
      this.enemies = [];
      this.pickups = [];
      this.decals = [];
      this.shrines = [];
      this.crypts = [];
      this.boss = null;
      this.clearTransient();
      const [a, b] = d.key.split(',').map(Number);
      const minute = minuteOf(this.phase);
      const name = cryptName(d.key, this.look);
      this.inCrypt = { key: d.key, depth: d.depth, minute, name, hp: p.hp, strikes: 0, enteredAt: this.clock, gearAtEntry: this.collectedGear.length, mapHintSeen: false };
      // What lies there and sleeps there by the night's minute; how it looks by the map's look too.
      const theme = minute < 6 ? 'crypt' : minute < 11 ? 'catacombs' : 'inferno';
      new Dungeon(this, 1, (this.seed ^ Math.floor(hash2(a, b, 43) * 2 ** 31)) >>> 0, { name, theme, look: cryptLookFor(d.key, this.look), lords: cryptLords(minute, d.depth) });
      this.inCrypt.keeper = this.world.guardian?.name;
      p.x = this.world.start.x;
      p.y = this.world.start.y;
      // Whatever of the map's ground slowed, held or carried him (quicksand, a gust's frost, a slide)
      // stays up here: he goes down on his own feet (Player.clearTerrain, 28 October 2026).
      p.clearTerrain();
      this.gatherMinions();
      this.snapCam();
      this.objective = '';
      this.banner(name, this.world.eanasir ? 'Ea-nāṣir waits below. Beware his poor quality copper.' : `Here the night stands still. ${LORDS_WORD[this.world.lordCount] || this.world.lordCount} lords${this.world.keeper ? ' and a hoard keeper' : ''} sleep below`, this.world.eanasir ? '#c28569' : '#b55088', 3.2).cryptOnly = true;
      // The other weapons wait outside: their blades and auras go out until he is back, a fusion's
      // parts' too (Hallowed Aegis's blades and holy ground).
      const main = this.mainWeapon();
      this.eachWeapon((w) => {
        if (w === main || isCopper(w) || !w.fx) return;
        w.fx.dead = true;
        w.fx = null;
        w.cd = Math.min(w.cd, 0.35);
      });
      // A second finger held keeps striking, as a held key does (input.js; the 29 November 2026 review, L8-05).
      const keys = input.device === 'touch' ? 'Hold a second finger' : `Press or hold ${input.device === 'pad' ? padKey('RB') : 'X or Shift'}`;
      const copper = p.weapons.some(isCopper);
      this.banner(copper ? 'Copper follows you below' : `Your ${main ? main.def.name : 'weapon'} alone`, copper ? 'Copper discs attack automatically. Other weapons wait outside.' : `${keys} to ${STRIKE_VERB[main?.def.kind] || 'strike'}`, '#feae34', 4).cryptOnly = true;
      playMusic('crypt');
    });
  }

  // Back up to the forest, by the stairs he came down (whenever he likes) or the hole the last
  // lord's fall broke, out by the crypt's door. It is sealed behind him for the rest of the run:
  // cleared once its last lord has fallen, else shut with its lords below (lost). Cleared, he is
  // told so in gold with what the dive brought, and a fanfare.
  leaveCrypt() {
    if (!this.inCrypt || this.state !== 'play') return;
    this.travel(() => {
      // What lies about comes along, a lord's loot too if a shot still in flight as he turned to go
      // felled it during the fade (sweepLoot).
      this.sweepLoot();
      const trial = this.settleHunt(true);
      const c = this.inCrypt, door = this.backToForest(), done = this.cleared.has(c.key);
      if (!done) this.lost.add(c.key);
      door.sealed = true;
      if (trial) {
        this.banner(trial.name, `For this run · ${trial.short}`, '#fee761', 3.6);
      }
      if (!done) {
        if (!trial) this.banner('The crypt is sealed', 'Its lords sleep on below', '#8b9bb4', 2.4);
        return;
      }
      const n = c.lords || 0, parts = [];
      if (n) parts.push(`${n} ${n === 1 ? 'lord' : 'lords'} slain`);
      if (c.gear) parts.push(`${c.gear} gear`);
      if (c.chests) parts.push(`${c.chests} ${c.chests === 1 ? 'chest' : 'chests'}`);
      if (c.enteredAt != null) parts.push(`${fmtTime(this.clock - c.enteredAt).replace(/^0/, '')} below`);
      // Held under a screen the swept loot may open (a level-up, a chest, the altar), as a lock's
      // banner is (fadeReal), to be seen in full after.
      this.banner(`${c.name || 'The crypt'} cleared!`, parts.length ? parts.join(' · ') : 'The night goes on', '#fee761', 3.6).lock = true;
      sfx('milestone');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
    });
  }

  settleHunt(walkedOut) {
    const c = this.inCrypt, arm = cryptArmFor(this.map.id);
    if (!arm || this.world.eanasir) return null;
    const finds = this.collectedGear.slice(c.gearAtEntry).filter(item => item.arm === arm.id);
    this.lastHunt = { arm: arm.id, keeper: c.keeper, defeated: !!c.keeperFell };
    if (!walkedOut || !this.sealedGear || !finds.length || !canEquipItem(finds[0], this.player.id)) return null;
    const surfaceBoss = this.forestState?.boss;
    if (!this.hasTriedCryptArm && arm.id === 'sunward' && (!surfaceBoss || surfaceBoss.dead) &&
        (this.ownsWeapon('sword') || this.player.gearWeapons.some(w => w.def.kind === 'sword'))) {
      this.spawner.sunwardSentryUntil = this.time + 10;
    }
    for (const item of finds) {
      if (item !== this.gear.weapon) this.trialFinds.add(item);
    }
    if (this.trialFinds.size) this.fieldArm = arm.id;
    this.hasTriedCryptArm = true;
    return arm;
  }

  // Felled in a crypt, the hero only faints (Player.hurt): the dark takes him, and he wakes by
  // its door in the forest at half his health (or what he went in with, if less: a crypt is no
  // place to heal), the crypt shut to him for good. Whatever lay about in it is lost.
  faint() {
    if (!this.inCrypt || this.state !== 'play') return;
    this.state = 'faint';
    this.faintT = 0;
    this.timeScale = 0.3;
    const p = this.player;
    this.particles.burst(p.x, p.y - 8, 6, 20, [PC.w, PC.G], 40, 2, 2, P.GLOW | P.FADE, { vz: 50, drag: 1 });
    this.shake(0.8);
    sfx('descend');
  }

  wake() {
    this.settleHunt(false);
    const c = this.inCrypt, door = this.backToForest(), p = this.player;
    this.lost.add(c.key);
    door.sealed = true;
    p.hp = Math.max(1, Math.min(Math.round(c.hp), Math.round(p.maxHp * 0.5)));
    p.invuln = 3;
    this.timeScale = 1;
    this.banner('You wake by the crypt', 'Its door will not open again', '#8b9bb4', 3.2);
  }

  // The forest as the hero left it, him by the crypt's door; returns the door.
  backToForest() {
    const f = this.forestState, p = this.player;
    for (const e of this.enemies) this.enemyPool.put(e);
    this.clearTransient();
    this.world = f.world;
    this.enemies = f.enemies;
    this.pickups = f.pickups;
    this.decals = f.decals;
    this.shrines = f.shrines;
    this.crypts = f.crypts;
    this.boss = f.boss;
    this.objective = f.objective;
    this.warnings = f.warnings;
    this.forestState = null;
    this.inCrypt = null;
    this.showMap = false; // the crypt's map closes with it, so the next crypt opens on its start room
    this.banners = this.banners.filter(b => !b.cryptOnly);
    p.x = f.door.x;
    p.y = f.door.y + 12;
    p.invuln = Math.max(p.invuln, 1.5);
    p.clearTerrain(); // and comes back up on his own feet, by the stairs, the hole or waking
    this.gatherMinions();
    this.snapCam();
    playMusic(this.boss && !this.boss.dead ? 'boss' : this.map.music);
    return f.door;
  }

  // Fade out, swap worlds, fade back in.
  travel(go) {
    this.state = 'travel';
    this.travelT = 0;
    this.travelGo = go;
    sfx('descend');
  }

  // What lies about the world he leaves comes along: a crypt's on the way back up, a Dungeon Run
  // floor's on the way down (its guardian's chest and elixir among it, by stairs that open where
  // it fell), and the last floor's when the run is won (finish). Gems as XP (xp false: at the run's
  // end, where they would raise only the level shown), gold as gold, gear and chests to wait their
  // turn (itemQueue, chestQueue), a floor's elixir drunk; a crypt's stays below, a crypt being no
  // place to heal. Nothing else (a potion, a scroll) comes.
  sweepLoot(xp = true) {
    const p = this.player;
    for (const pk of this.pickups) {
      if (pk.dead) continue;
      if (pk.kind === 'gem') {
        if (xp) p.addXp(pk.value);
      } else if (pk.kind === 'coin' || pk.kind === 'goldpile') {
        // Fortune's double too, as walking over it would give (Pickup.collect).
        const v = Math.max(1, Math.round(pk.value * p.greed * (p.buff('fortune') ? 2 : 1)));
        this.gold += v;
        this.stats.gold += v;
      } else if (pk.kind === 'item') this.queueItem(pk.opts.item);
      else if (pk.kind === 'chest') this.openChest(pk.opts);
      else if (pk.kind === 'trophy') this.takeTrophy(pk.opts);
      else if (pk.kind === 'altar') this.takeAltar();
      else if (pk.kind === 'elixir' && !this.inCrypt) p.heal(p.maxHp * p.potionMul);
      pk.dead = true;
    }
  }

  clearTransient() {
    const p = this.player;
    // A manual strike belongs to the world where it was pressed. Entering or
    // leaving a crypt must never replay an old gesture or a buffered press.
    p.strikeAt = null;
    p.strikeBuf = 0;
    // An ultimate over the world he leaves ends with it, its receipt next frame (ultReceipt).
    if (p.ult && WORLD_ULTS.has(p.ult.type)) p.ult = null;
    this.copperSeal = null;
    this.eachWeapon((w) => {
      // Its pending hit and follow-up volley belong to the world left behind,
      // as does the target (which may now be returned to the enemy pool).
      // Keep the cooldown already paid by the attack.
      w.handAt = null;
      w.handTarget = null;
      w.handTargetId = null;
      w.queue = 0;
      // Leech Chains must also release their slots in the departed world.
      if (w.chains) w.chains = [];
    });
    for (const pr of this.projectiles) releaseProjectile(pr);
    this.projectiles.length = 0;
    this.eshots.length = 0;
    this.effects = this.effects.filter((e) => e.persistent);
    // A map boss's quicksand and ice (boss-mechanics.js) leave the list only from their own update,
    // gone with the effects above: left, they lay unseen by the crypt's door for good.
    this.bossPatches.length = 0;
    this.particles.clear();
    this.boxBlowAt = null;
  }

  gatherMinions() {
    const p = this.player;
    for (const m of this.minions) {
      m.x = p.x + rand(-12, 12);
      m.y = p.y + rand(-10, 10);
      m.forget(); // the foes it was on are in the world he left
    }
  }

  snapCam() {
    const c = this.cam, p = this.player;
    c.x = p.x - c.W / 2;
    c.y = p.y - 8 - c.H / 2;
  }

  // A crypt's pack wakes together; a hoard keeper among it (dungeon.js KEEPER) with its name and a horn.
  wakePack(e) {
    for (const o of this.enemies) {
      if (o.dormant && o.pack === e.pack) {
        o.dormant = false;
        o.aware = true;
        if (o.elite && !o.lord) {
          this.banner(o.name, 'The hoard keeper wakes', o.mod ? o.mod.color : '#feae34', 2.2);
          sfx('champion');
        }
      }
    }
  }

  // A piece of gear taken: its notice leads with its rarity while its magic is hidden ("Legendary
  // Gauntlets!"), a Common or a piece already known by its name. No effect of its own: walked over,
  // the pickup rings it in too (gearTaken); swept up or secured off a guardian, the notice alone.
  queueItem(it) {
    if (!this.sealedGear) this.itemQueue.push(it);
    this.collectedGear.push(it);
    const base = itemLines(it).find(line => line.startsWith('+') || line.startsWith('-'));
    const R = RARITIES[it.rarity], sealed = !itemIdentified(it);
    const title = sealed ? `${R.name} ${itemBaseName(it)}!` : `${itemName(it)} collected`;
    this.banner(title, `${base ? base + ' · ' : ''}Equip or keep in Inventory · ${sealed ? 'Identify at camp · ' : ''}${this.collectedGear.length} found`, R.color, 3.2);
  }

  // A piece of gear walked over (pickups.js), by its rarity (GEAR_TAKEN): a ring of its colour about
  // the hero, a beam where it lay for the rarer, a Legendary's flash and shake, and its sound. No dice.
  gearTaken(pk) {
    const T = GEAR_TAKEN[pk.opts.item.rarity] || GEAR_TAKEN[0], p = this.player, color = pk.glowColor;
    sfx(this.sealedGear ? T.sound : 'chestopen', { pitch: T.pitch ?? 1 });
    this.effects.push(new Ring(this, p.x, p.y, 4, T.ring, T.ringT, color, true, T.thick));
    if (T.beam) this.effects.push(new Beam(this, pk.x, pk.y, color, T.beam, T.h, pk.lightKey || 'holy'));
    if (T.flash) {
      this.whiteFlash = Math.max(this.whiteFlash, T.flash);
      this.shake(T.shake);
    }
  }

  // Gear from the pickup screen: wear it (selling what it replaces), or sell it, or sell what is worn.
  wearItem(it) {
    if (!canEquipItem(it, this.player.id)) return false;
    const old = this.gear[it.slot];
    if (old) this.earnGold(itemPrice(old));
    this.gear[it.slot] = it;
    this.player.gearChanged();
    return true;
  }

  sellItem(it) {
    this.earnGold(itemPrice(it));
  }

  sellWorn(slot) {
    const it = this.gear[slot];
    if (!it) return;
    delete this.gear[slot];
    this.earnGold(itemPrice(it));
    this.player.gearChanged();
  }

  earnGold(v) {
    this.gold += v;
    this.stats.gold += v;
    sfx('coin');
  }

  // Everything the stall can spend: tonight's gold and the bank (game/loot/kit.js).
  purse() {
    return this.kit.purse();
  }

  // A thief gone at its time's end (Enemy.update). What got away is told in its own numbers (the
  // 27 October 2026 review, C10): its gold as he would have had it (thiefGold), and its chest if it
  // carried one; the default 2.4 s, not 1.6, so the line can be read.
  escape(e) {
    e.dead = true;
    this.particles.burst(e.x, e.y - 6, 4, 20, [PC.Y, PC.y, PC.w], 60, 0.8, 1, P.GLOW | P.FADE, { vz: 60 });
    this.banner('The thief escaped...', `${this.thiefGold()} gold${e.chest ? ' and a chest' : ''} got away`, '#8b9bb4', 2.4);
    sfx('teleport');
  }

  // The gold a thief's coins and pile come to as the hero would pick them up now (Pickup.collect:
  // his greed, before a Shrine of Fortune's passing double).
  thiefGold() {
    const k = this.player.greed, L = THIEF_LOOT;
    return L.coins * Math.max(1, Math.round(L.coin * k)) + Math.max(1, Math.round(L.pile * k));
  }

  // ----------------------------------------------------------- pickups --

  // Two spots side by side for two things dropped at (x, y), both on open floor: DROP_GAP px to
  // either side of it, else above and below it (against a wall), else the open floor nearest it
  // and a spot a tile on from there (in a corner). Anywhere does in the forest, which has no walls.
  dropSpots(x, y) {
    const w = this.world, free = (a, b) => !w.free || w.free(a, b);
    for (const [dx, dy] of DROP_SIDES) {
      if (free(x + dx, y + dy) && free(x - dx, y - dy)) return [{ x: x + dx, y: y + dy }, { x: x - dx, y: y - dy }];
    }
    const a = (w.freeSpot && w.freeSpot(x, y)) || { x, y };
    for (const [dx, dy] of DROP_ON) if (free(a.x + dx, a.y + dy)) return [a, { x: a.x + dx, y: a.y + dy }];
    return [a, a];
  }

  addPickup(kind, x, y, value = 1, opts = {}) {
    // Never inside a wall: whatever falls there starts from the nearest open floor, however deep in
    // it (Dungeon.floorNear: on a Dungeon Run floor a foe falls in the walls it comes through).
    const w = this.world;
    if (w.free && !w.free(x, y)) ({ x, y } = w.floorNear(x, y));
    const pk = new Pickup(this, kind, x, y, value, opts);
    this.pickups.push(pk);
    return pk;
  }

  // At most 380 gems lie about. Past that, the one lying farthest from the hero (in the forest,
  // where gems never fade, often where he fought minutes ago) gives its XP to this new one, which
  // falls where he fights now: XP no longer piles up in a gem he left far behind.
  dropGem(x, y, value) {
    const p = this.player;
    let gems = 0, far = null, farD = -1;
    for (const pk of this.pickups) {
      if (pk.kind !== 'gem' || pk.dead) continue;
      gems++;
      if (pk.pulled) continue; // on its way to him already
      const d = (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2;
      if (d > farD) {
        far = pk;
        farD = d;
      }
    }
    if (gems >= 380 && far) {
      far.dead = true;
      value += far.value;
    }
    this.addPickup('gem', x, y, value);
  }

  // A Gem Eater let go far off (relocate, recycleFar) leaves what it ate where it stood, as one gem
  // that lies there with no die thrown (pop false, t given): the gems are the hero's, eaten or not.
  spillMeal(e) {
    if (e.ate > 0) this.addPickup('gem', e.x, e.y, e.ate, { pop: false, t: 0 });
  }

  // ------------------------------------------------------------ queries --

  // Up to n foes within maxR of (x, y), nearest first. Like the two below, only targetable ones.
  nearestEnemies(x, y, n, maxR) {
    const cands = this.grid.query(x, y, maxR, tmp), rock = this.world.throughWalls ? this.world : null;
    const list = [];
    for (const e of cands) {
      if (!targetable(e)) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d <= maxR * maxR) list.push([rock && rock.solid(e.x, e.y) ? d + IN_ROCK : d, e]);
    }
    list.sort((a, b) => a[0] - b[0]);
    return list.slice(0, n).map((v) => v[1]);
  }

  // The nearest foe within maxR of (x, y) that filter (if any) takes, or null; on a Dungeon Run
  // floor one in the rock only if none stands in the open (IN_ROCK).
  nearestEnemy(x, y, maxR, filter) {
    const cands = this.grid.query(x, y, maxR, tmp), R2 = maxR * maxR, rock = this.world.throughWalls ? this.world : null;
    let best = null, bd = Infinity;
    for (const e of cands) {
      if (!targetable(e) || (filter && !filter(e))) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d >= R2) continue;
      const k = rock && rock.solid(e.x, e.y) ? d + IN_ROCK : d;
      if (k < bd) {
        bd = k;
        best = e;
      }
    }
    return best;
  }

  // Every foe on screen.
  enemiesOnScreen() {
    const c = this.cam, out = [];
    for (const e of this.enemies) {
      if (!targetable(e)) continue;
      if (e.x > c.x - 8 && e.x < c.x + c.W + 8 && e.y > c.y - 4 && e.y < c.y + c.H + 16) out.push(e);
    }
    return out;
  }

  // ------------------------------------------------------------- juice --

  // A light, in its key's colour; a boss's death blast's in its own (lightAs, drawDeathFx).
  light(x, y, r, key, i = 1) {
    this.lighting.add(x, y, r, this.lightAs || key, i);
  }

  shake(a) {
    if (this.settings.shake === false) return;
    this.trauma = Math.min(1, this.trauma + a);
  }

  // A big kill's beat (CHAMP_FALL): the world holds a moment, as under the ultimate's launch (the
  // hero and the HUD go on, so nothing is lost to it). Only on the game screen (feel), never with
  // SCREEN SHAKE off, and once per CHAMP_FALL.gap of real time.
  impact(secs) {
    if (!this.feel || this.settings.shake === false || this.impactCd > 0) return;
    this.impactT = Math.max(this.impactT, secs);
    this.impactCd = CHAMP_FALL.gap;
  }

  // A blow struck by hand in a crypt landed (hitEnemy, CF-7): a low knock, and the world, the hero
  // too, held for a blink with a kick of the camera; big: a crit or the killing blow. Once a press,
  // however many foes it strikes, and not again within HAND_HIT.gap. No dice.
  handLanded(big, pan) {
    const c = this.inCrypt;
    c.landed = c.strikes;
    if (this.handGap > 0) return;
    this.handGap = HAND_HIT.gap;
    sfx('thud', { pitch: big ? 0.85 : 1, pan });
    if (this.settings.shake === false || this.slowT > 0 || this.ultStop > 0) return; // SCREEN SHAKE off: no stop, no kick
    this.handStop = big ? HAND_HIT.big : HAND_HIT.stop;
    this.shake(big ? HAND_HIT.bigShake : HAND_HIT.shake);
  }

  // A Vampiric champion feeding on a blow it dealt (Player.hurt): a ring closing in on it in its
  // colour, and its bar flashes as it fills (Hud.drawNames, its tellAt).
  feed(e) {
    e.tellAt = e.life;
    this.effects.push(new Ring(this, e.x, e.y - e.h * 0.45, 26, 4, 0.35, '#b55088', false, 2));
  }

  // A Hex curse's payoff bursting on the foes about its foe, as the curse ends (Enemy.update) or the
  // foe falls (weapons.js hex.death): `pay` (its share of all it suffered) times the weapon's spill,
  // on up to HEX_BURST.most within HEX_BURST.R, dealt as it is (o.raw: no crit, no reaction) and never
  // recorded by another curse (o.hex), so bursts never feed bursts; at most HEX_BURST.cap a second,
  // the damage too, whatever Doom's spreading curses bring. No dice of its own.
  hexBurst(e, pay, w) {
    if (!w || !(w.s.spill > 0)) return;
    const dmg = pay * w.s.spill;
    if (dmg < 1) return;
    const b = this.hexBursts;
    if (this.clock - b.t > HEX_BURST.per) {
      b.t = this.clock;
      b.n = 0;
    }
    if (b.n >= HEX_BURST.cap) return;
    b.n++;
    // A fresh list: a burst may fell a cursed foe whose own burst runs inside this loop.
    const cands = this.grid.foes(e.x, e.y, HEX_BURST.R);
    for (let i = 0, n = 0; i < cands.length && n < HEX_BURST.most; i++) {
      const f = cands[i];
      if (f === e || f.dead || f.prop || f.sealed) continue;
      if (Math.hypot(f.x - e.x, f.y - e.y) > HEX_BURST.R + f.hr) continue;
      this.hitEnemy(f, dmg, { w, type: 'dark', kb: 0, noCrit: true, raw: true, noReact: true, hex: true });
      n++;
    }
    this.effects.push(new Ring(this, e.x, e.y, 6, HEX_BURST.R, 0.3, '#68386c', false, 3));
  }

  // An evolution (or a fusion) collected from its chest lands on the hero (ChestOverlay's COLLECT):
  // a beam and a ring in the new weapon's colour. No dice, no push, no particles, no sound (its
  // stinger has played).
  evolutionLanded(color) {
    const p = this.player;
    this.effects.push(new Beam(this, p.x, p.y, color, 1.2, 150), new Ring(this, p.x, p.y, 4, 80, 0.6, color, true, 2));
  }

  // A banner: at most BANNERS_MOST at once (the oldest gives way), and one with the same title
  // takes its twin's place rather than stacking under it.
  banner(title, sub = '', color = '#ffffff', dur = 2.4) {
    const twin = this.banners.findIndex((b) => b.title === title);
    if (twin >= 0) this.banners.splice(twin, 1);
    const b = { title, sub, color, dur, t: 0 };
    this.banners.push(b);
    if (this.banners.length > BANNERS_MOST) this.banners.shift();
    return b;
  }

  // Whether a banner can come up without pushing the oldest off (banner): a first-run hint waits
  // for that (hints.js say).
  get bannerRoom() {
    return this.banners.length < BANNERS_MOST;
  }

  // Whether a first-run hint must wait (hints.js): while an event's warning, the ultimate's cut-in, a
  // boss's name card or the stir before him has the screen, and whenever the battlefield isn't what
  // is shown (a level-up, a chest, a find, the pause, a fall, a crossing). It is neither drawn nor
  // run down meanwhile (Game.fadeReal, Hud.drawBanners): 27 October 2026, a gem's hint ran out
  // unseen under the first level-up's cards, which come a second or two after it, and counted as said.
  get hintsHeld() {
    return this.state !== 'play' || this.warnings.length > 0 || !!this.ultLaunch || !!this.card || !!(this.stir && !this.stir.done);
  }

  // A boss's death blast leaves its own death's splat where a fire's scorch would be (fxLook,
  // deathBlast): the same roll, the same life.
  addDecal(kind, x, y, r) {
    let img;
    if (kind === 'bones') img = SPR.bonepile.frames[0].c;
    else img = splatSprite((kind === 'scorch' && this.fxLook && this.fxLook.splat) || kind, Math.floor(rand(6)), r);
    this.decals.push({ img, x, y, t: 0, life: kind === 'scorch' ? 6 : 14 });
    if (this.decals.length > 240) this.decals.shift();
  }

  pushback(x, y, R, force) {
    const cands = this.grid.query(x, y, R + 10, tmp);
    for (const e of cands) {
      // Nor the Gilded Thief (its kbRes 1): no shove carries it out of the hero's reach.
      if (e.dead || e.prop || e.boss || e.elite || e.def.ai === 'flee') continue;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > R) continue;
      const k = (force * (1 - d / R)) / Math.sqrt(e.def.mass || 1);
      e.kx += (dx / d) * k;
      e.ky += (dy / d) * k;
    }
  }

  // Rimeheart: the foes within R of (x, y) freeze for t s; a boss, a lord or a champion is only
  // slowed (chill). A frozen foe stands, so it is those chasing him that are held. A Frostfell
  // gust's (hazards/gusts.js) takes the ring its tell drew on the snow, R out to the sides and ry up
  // and down (Rimeheart's: ry = R, the circle), and is heard only where it is seen (heard).
  rimeFreeze(x, y, R, t, ry = R, heard = true) {
    if (heard) sfx('freeze');
    this.particles.burst(x, y - 6, 10, 10, [PC.w, PC.c, PC.U], 70, 0.5, 1, P.GLOW | P.FADE, {});
    for (const e of this.grid.foes(x, y, R, tmp)) {
      if (e.dead || e.prop || e.sealed || e.sleeping || e.dormant) continue;
      if (ry === R ? Math.hypot(e.x - x, e.y - y) > R + e.hr : ((e.x - x) / (R + e.hr)) ** 2 + ((e.y - y) / (ry + e.hr)) ** 2 > 1) continue;
      this.chill(e, t, true);
    }
  }

  // Thornmail (WB-10, data/passives.js THORNMAIL): struck, its spikes hit every foe within R of him
  // for dmg, as its one foe's blow back was (his might and the rest apply), a small grey ring round
  // him. Its own list of foes (as explode's): one felled here may split and ask the grid again.
  // Not through a crypt's walls.
  thornBurst(x, y, R, dmg) {
    this.effects.push(new Ring(this, x, y, 4, R, 0.25, '#c0cbdc', true, 2));
    for (const e of this.grid.foes(x, y, R)) {
      if (e.dead || e.prop || e.sleeping || e.dormant) continue;
      if (Math.hypot(e.x - x, e.y - y) > R + e.hr) continue;
      if (this.inCrypt && !this.world.lineOfSight(x, y, e.x, e.y)) continue;
      this.hitEnemy(e, dmg, { type: 'normal', kb: 0, noCrit: true });
    }
  }

  holyNova() {
    this.whiteFlash = 0.8;
    sfx('relic');
    this.shake(0.6);
    this.banner('Holy Relic', 'The wicked are purged', '#fee761', 2);
    const p = this.player;
    this.effects.push(new Ring(this, p.x, p.y, 6, 260, 0.8, '#fee761', false, 3));
    // Bosses, crypt lords and champions only take a heavy blow: a relic is no way past them. The
    // blow grows and shrinks with their health (difficulty.js health, and the map's: data/maps.js foe
    // hp), so it takes the same share of them on Normal as on Veteran, in the Sunscorch as in the
    // Abyss: a flat 200 would take too large a share of a weakened Normal crypt lord.
    for (const e of this.enemiesOnScreen()) {
      if (e.boss || e.elite) this.hitEnemy(e, 200 * this.diff.health * (e.lord ? this.map.foe.hp : foeAt(this, 'hp')), { type: 'holy' });
      else this.killEnemy(e, { noSplit: true });
    }
  }

  // A Wild Mushroom (double damage, +30% speed, 10 s), a Ward Bubble (untouchable, 5 s) or a
  // Mirror Shard (every weapon one more shot, 10 s): a buff on the hero (Player.buffs).
  takePowerUp(kind) {
    const p = this.player;
    const [title, sub, col, t] = POWER_UPS[kind];
    p.addBuff(kind, t);
    if (kind === 'mirror') p.recompute();
    sfx(kind === 'ward' ? 'shrine' : 'pick');
    this.banner(title, sub, col, 1.8);
    this.effects.push(new Ring(this, p.x, p.y, 4, 50, 0.5, col, true));
    this.particles.burst(p.x, p.y - 8, 2, 16, [PC.w, PC.c, PC.Y], 70, 0.6, 1, P.GLOW | P.FADE, { vz: 60 });
  }

  // A Treasure Map: a champion's chest lies a screen or so away in the forest, and the edge
  // arrow (Hud.drawIndicators) leads to it. Underground there is no such place: gold instead.
  treasureMap() {
    const p = this.player;
    sfx('pick');
    if (this.mode === 'dungeon' || this.inCrypt) {
      this.banner('Treasure Map', 'A purse of gold', '#feae34', 1.8);
      this.addPickup('goldpile', p.x, p.y, Math.round(rand(25, 45)));
      return;
    }
    let x = p.x, y = p.y + 330;
    for (let i = 0; i < 24; i++) {
      const a = rand(0, TAU), r = rand(330, 480);
      x = p.x + Math.cos(a) * r;
      y = p.y + Math.sin(a) * r;
      if (!this.world.free || this.world.free(x, y)) break;
    }
    this.addPickup('chest', x, y, 0, { kind: 'elite', pop: false });
    this.banner('Treasure Map', 'Find the chest it marks', '#feae34', 2);
  }

  // A Cursed Skull: from now on a quarter more monsters (spawner.js hordeMore) and half as much
  // gold again (Player.recompute), up to three skulls.
  cursedSkull() {
    const p = this.player;
    sfx('boss');
    this.shake(0.3);
    if (this.skulls >= MAX_SKULLS) {
      this.banner('Cursed Skull', 'The curse can grow no deeper', '#e43b44', 2);
      return;
    }
    this.skulls++;
    p.recompute();
    this.banner('Cursed Skull', `Monsters +${25 * this.skulls}%, gold +${50 * this.skulls}%`, '#e43b44', 2.4);
    this.effects.push(new Ring(this, p.x, p.y, 4, 80, 0.7, '#e43b44', true));
  }

  freezeAll(t) {
    sfx('freeze');
    this.banner('Frost Rune', 'Time itself freezes', '#2ce8f5', 2);
    this.whiteFlash = 0.3;
    // The strong (bosses, crypt lords, champions) are slowed rather than frozen (chill).
    for (const e of this.enemies) if (!e.prop && !e.dead) this.chill(e, t, true);
  }

  // The hero rises (Player.hurt): by a relic spent for it (the Phoenix Heart), or a Second Wind.
  revive(relic = null) {
    const p = this.player;
    this.moment('revive', MOMENT.revive);
    this.whiteFlash = 1;
    sfx('revive');
    if (relic) {
      this.banner(`${PASSIVES[relic].name}!`, 'You rise from the ashes', '#f77622', 2.5);
      this.numbers.text(p.x, p.y - 22, `${PASSIVES[relic].name} spent`, 'fire');
    } else this.banner('Second Wind!', 'You rise again', '#feae34', 2.5);
    this.effects.push(new Beam(this, p.x, p.y, '#feae34', 1.5, 160));
    explode(this, p.x, p.y, 90, 120, null, 'holy', { kb: 3 });
  }

  addShrine(x, y, type) {
    const spot = this.world.freeSpot(x, y);
    if (!spot) return;
    this.shrines.push({ x: spot.x, y: spot.y, type, used: false, t: rand(6), spr: SPR.shrine, shrine: true });
  }

  useShrine(s) {
    s.used = true;
    const p = this.player;
    p.addBuff(s.type, 30 * p.shrineMul); // twice as long under the Lantern of Truth (data/boons.js)
    if (s.type === 'protection') p.heal(p.maxHp * 0.25);
    const [title, sub] = SHRINE_INFO[s.type];
    this.banner(title, sub, SHRINE_COLORS[s.type], 2.6);
    sfx('shrine');
    this.effects.push(new Beam(this, s.x, s.y, SHRINE_COLORS[s.type], 1.2, 140));
    this.effects.push(new Ring(this, p.x, p.y, 4, 50, 0.5, SHRINE_COLORS[s.type], true));
  }

  // ---------------------------------------------------------- ultimate --

  // The fury orb just filled (Player.addFury): its burst at the hero too, where the player is
  // looking, half the size of the release's (startUlt), so ready reads as launch's smaller sibling.
  furyFilled() {
    const p = this.player;
    if (!p || !this.effects) return;
    this.effects.push(new Ring(this, p.x, p.y, 4, 46, 0.5, '#f6757a', true, 2), new Ring(this, p.x, p.y, 3, 30, 0.35, '#ffffff', true));
  }

  // The press: the world stops for ULT_LAUNCH.stop (the hero and the HUD go on) under the cut-in,
  // with the sound and a low hit; then the ultimate itself (startUlt, from update once the stop ends).
  launchUlt(type) {
    const p = this.player;
    this.ultLaunch = { type, t: 0, started: false };
    this.ultStop = ULT_LAUNCH.stop;
    // Through the whole cut-in, whose band hides his legs and the ground about them (L1-09).
    p.invuln = Math.max(p.invuln, ULT_LAUNCH.dur);
    sfx('ult', { kind: type });
    prewarmUlt(this, type); // its baked art made ready under the stop (effects.js)
  }

  startUlt(type) {
    const p = this.player;
    const dur = ULT_DURATION[type];
    p.ult = { type, t: dur, max: dur, k: 0 };
    // Its own kills and damage, for the live count and the receipt (T3: a shake, no white flash).
    this.ultRun = { type, name: p.hero.ultName, kills: 0, dmg: 0 };
    this.shake(0.4);
    this.effects.push(new Ring(this, p.x, p.y, 4, 90, 0.5, '#f6757a', true, 2));
    // And over it, the release of a charge (the owner's, 28 October 2026: "see what of their
    // effects we can use for weapons and bake it in with our approach"): effects.js ultFlash.
    ultFlash(this, p);
    if (type === 'whirlwind') this.effects.push(new Whirl(this, dur));
    else if (type === 'arrowstorm') this.effects.push(new ArrowRain(this, dur));
    else if (type === 'liquidation') {
      for (let i = 0; i < 3; i++) this.effects.push(new CopperRecall(this, i * .75, 100 + i * 18));
    } else if (type === 'shadowdance') {
      this.effects.push(new ShadowDance(this, dur));
      p.invuln = dur;
    } else if (type === 'deadrise') {
      // Army of the Dead: a ring of empowered death knights.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const spot = this.world.freeSpot(p.x + Math.cos(a) * 34, p.y + Math.sin(a) * 26);
        if (spot) this.minions.push(new Minion(this, spot.x, spot.y, { dmg: 24, dur: 11 * p.duration * p.summonDur, speed: 1.3, knight: true, burst: true, ult: true }));
      }
      this.effects.push(new Ring(this, p.x, p.y, 6, 110, 0.7, '#9ee562', false, 3));
      this.pushback(p.x, p.y, 70, 260);
    } else if (type === 'sanctum') this.effects.push(new Sanctum(this, dur));
    else if (type === 'overgrowth') this.effects.push(new Overgrowth(this, dur));
    else if (type === 'frenzy') this.effects.push(new Frenzy(this, dur));
    else if (type === 'purge') {
      this.effects.push(new Purge(this, dur));
      // A volley at once: her crossbow is ready as the purge begins.
      const w = this.mainWeapon();
      if (w && w.def.kind === 'crossbow') w.cd = Math.min(w.cd, 0);
    }
  }

  // The ultimate over (and, for the Army of the Dead, its last knight gone; for Arrow Storm and
  // Cataclysm, their last arrow or meteor down): its receipt, once.
  ultReceipt() {
    const r = this.ultRun;
    if (!r || this.player.ult || this.minions.some((m) => m.ult) || this.effects.some((f) => f.ult)) return;
    this.ultRun = null;
    const best = this.stats.bestUlt, beats = !best || r.kills > best.kills || (r.kills === best.kills && r.dmg > best.dmg);
    if (beats) this.stats.bestUlt = { kills: r.kills, dmg: Math.round(r.dmg) };
    this.receipts = (this.receipts || 0) + 1;
    this.banner(`${r.name.toUpperCase()} · ${r.kills} slain · ${compact(r.dmg)} damage`, beats && best ? 'BEST' : '', '#f6757a', RECEIPT);
    sfx('tally', { pitch: 1.5 });
  }

  updateUlt(u, dt) {
    if (u.type !== 'cataclysm') return;
    u.k -= dt;
    while (u.k <= 0 && u.t > 0.3) {
      u.k += 0.12;
      const list = this.enemiesOnScreen();
      const e = list.length ? pick(list) : null;
      const p = this.player;
      const x = e ? e.x : p.x + rand(-150, 150), y = e ? e.y : p.y + rand(-90, 90);
      this.effects.push(new Meteor(this, null, x, y, 34, 55, 0, { fall: 0.45, ult: true }));
    }
  }

  // Ranked: announce each new rank, and the moment the personal best falls. A lock reached waits
  // LOCK_GAP after either (checkLocks).
  rankedMilestones() {
    const next = RANKS[this.rankIdx + 1];
    if (next && this.time >= next[0] * 60) {
      this.rankIdx++;
      this.banner(`Rank: ${next[1]}`, `${next[0]} minutes survived`, '#fee761', 2.6);
      sfx('levelup');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
    }
    if (!this.bestBeaten && this.rankedBest > 0 && this.time > this.rankedBest) {
      this.bestBeaten = true;
      this.banner('New personal best!', 'Every second now is a record', '#63c74d', 3);
      sfx('record');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
    }
  }

  // Five minutes on the clock bring in the next hero; the profile takes them in when the run ends.
  // A lock reached with him (Ram's Horn, also at 5:00) comes LOCK_GAP after, with its own sting
  // (checkLocks; 28 October 2026): in the same frame the unlock's limit dropped his.
  heroMilestone() {
    if (!this.unlocks || this.time < heroUnlockTime(this.unlocks)) return;
    const h = HEROES[this.unlocks];
    this.unlocks = null;
    this.banner(`${h.title} unlocked!`, `${h.name} can join your next run`, h.color, 3.5);
    sfx('unlock');
    this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
  }

  // -------------------------------------------------------- end states --

  get deathTiming() {
    const fall = SPR[this.player.hero.sprite]?.fall, soul = fall?.wisp;
    if (soul?.walkOff) {
      return { ...DEATH, end: Math.max(fall.remainsAt ?? DEATH.end, soul.release + this.soulDuration(soul)) + .18 };
    }
    return soul?.release === DEATH.name ? DEATH : ORIGINAL_DEATH;
  }

  soulDuration(soul) {
    if (!soul.walkOff) return soul.duration;
    const p = this.player, x = p.x - this.cam.x;
    const left = p._rect ? p._rect[5] : p.face < 0;
    const distance = Math.max(0, left ? x : this.cam.W - x);
    return soul.walkOff.rise + (distance + soul.walkOff.clearance) / soul.walkOff.speed;
  }

  onPlayerDeath() {
    this.state = 'dying';
    this.deathT = 0;
    this.timeScale = 0.3;
    const p = this.player;
    this.particles.burst(p.x, p.y - 8, 6, 60, [PC.r, PC.R, PC.x, PC.w], 120, 1.4, 1, P.GROUND | P.FADE, { vz: 120, grav: 250 });
    // Keep the glowing flecks clear of Aldric's bowed helmet during the kneel.
    if (!SPR[p.hero.sprite]?.fall) this.particles.burst(p.x, p.y - 8, 6, 20, [PC.w, PC.G], 40, 2, 2, P.GLOW | P.FADE, { vz: 50, drag: 1 });
    this.shake(1);
    // Silence at the blow; the lament plays with the results (ResultsOverlay).
    stopMusic();
  }

  // An event about to come (Spawner.warn): its banner in its own words, its family's sting, and its
  // side for the edge arrow (a swarm comes from opposite the way it heads; a pack from its point).
  eventWarning(ev) {
    const R = Math.hypot(this.cam.W, this.cam.H) * 0.55;
    const from = ev.type === 'swarm' ? [-Math.cos(ev.dir) * R, -Math.sin(ev.dir) * R] : ev.type === 'pack' && ev.off ? ev.off : null;
    const [title, sub] = eventWords(ev, from ? sideWord(from) : '', this.map.side);
    // A batch's swarms each say which they are (data/waves.js batchEvents), "2 of 4".
    const which = ev.of > 1 ? `${ev.batch + 1} of ${ev.of}` : '';
    this.banner(title, [sub, which].filter(Boolean).join(' · '), '#e43b44', WARN.lead + 0.4);
    sfx('warn' + ev.type);
    this.warnings.push({ ev, from, t: 0 });
  }

  // A record of the profile's passed (kills, level, the night's time) for the first time this run:
  // one line and the record's sting, once each; never in the first minute.
  checkRecords() {
    if (this.time < RECORD_GRACE) return;
    // The night's time no further than its end: the saved best stops at 15:00, and a clock just past
    // it rang a false record at every dawn after the first win (L9-06).
    const now = { kills: this.kills, level: this.player.level, time: this.mode === 's15' ? Math.min(this.time, this.duration) : 0 };
    for (const k of Object.keys(RECORDS)) {
      const rec = this.records[k] || 0;
      if (rec <= 0 || now[k] <= rec || this.recordsBroken.has(k)) continue;
      this.recordsBroken.add(k);
      this.banner(`NEW RECORD · ${RECORDS[k]}`, '', '#63c74d', 2.4);
      sfx('record');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP); // a lock reached with it waits (checkLocks)
    }
  }

  // Whether this run has reached a lock's deed (shared/profile.js runLocks), measured as the run will
  // report it (finish; sanitizeRun): the clock, his level, the gold picked up, the bosses and lords
  // slain, the kills counted as Veteran's on top of the profile's, an evolution held, or held as a
  // fusion's part (never before l.after on the clock). A plain loop for an evolution, so nothing is
  // made each frame.
  lockReached(l) {
    const p = this.player, t = Math.floor(this.time);
    if (t < l.after) return false;
    switch (l.need) {
      case 'time':
        return t >= l.at;
      case 'level':
        return p.level >= l.at;
      case 'gold':
        // What the run has found, not what is left of it after Nanni's stall (Loot.goldFound): the
        // same figure for a run that spends nothing.
        return this.loot.goldFound() >= l.at;
      case 'bosses':
        return this.stats.bosses >= l.at;
      case 'kills':
        // Held as the report will be (sanitizeRun), its map's more monsters too (the Abyss's).
        return l.from + countedKills(this.kills, t, this.diffId, this.nightmare, this.map.id, this.killEffort, this.mode) >= l.at;
      case 'evolution':
        for (const w of p.weapons) {
          if (w.evolved && w.id === l.of) return true;
          if (w.parts) for (const q of w.parts) if (q.id === l.of) return true;
        }
        return false;
      case 'evolve':
        return this.signatureEvolved();
      default:
        return false;
    }
  }

  // A lock of the Codex this run has reached (the 27 October 2026 review, C12: a milestone crossed
  // mid-run said nothing until the results): its name over what it is and "yours when this run
  // ends", one at a time (LOCK_GAP apart), each once, with the unlock's sting. Never in the first
  // minute (RECORD_GRACE), and never over a big beat (a boss's or a lord's fall, a revive: moment), a
  // boss's coming (his stir, his name card) or the ultimate's cut-in, which it waits out; nor into a
  // full banner place, where it would push one off (bannerRoom). Display only: the profile opens it
  // when the run ends, whether he wins, falls or quits (applyRun), as with the next hero (heroMilestone).
  // 28 October 2026: nor while a level-up, a chest or a find waits to open (GameScreen.frame opens it
  // the frame a level-up's beam ends, so the banner ran out unseen under the cards, its sting on the
  // level-up's: a level's lock is reached with the level's screen queued, Player.addXp), nor over an
  // event's warning and its sting (hintsHeld waits on it too). It comes after the other banners of
  // its frame and LOCK_GAP after any of them (update: the next hero's, a rank, a record), so Ram's
  // Horn at 5:00 follows the next hero's "unlocked!" rather than ringing over it.
  checkLocks(rdt) {
    if (this.lockGapT > 0) this.lockGapT -= rdt;
    if (!this.locks.length || this.time < RECORD_GRACE || this.lockGapT > 0) return;
    if (this.momentRunning || this.card || (this.stir && !this.stir.done) || this.ultLaunch || !this.bannerRoom) return;
    if (this.pendingLevels > 0 || this.chestQueue.length || this.itemQueue.length || this.warnings.length) return;
    for (let i = 0; i < this.locks.length; i++) {
      const l = this.locks[i];
      if (!this.lockReached(l)) continue;
      this.locks.splice(i, 1);
      this.lockGapT = LOCK_GAP;
      // Held under a screen that opens while it is up, to be seen in full after (fadeReal).
      this.banner(l.name, `${LOCK_KIND[l.type]} · ${l.buy ? 'for sale in the Armory when this run ends' : 'yours when this run ends'}`, '#fee761', 3).lock = true;
      sfx('unlock');
      return;
    }
  }

  victory(kind) {
    if (this.levelComplete || this.state === 'over') return false;
    if (kind === 'survival' && (this.mode !== 's15' || this.time < this.duration || !this.finalBossDefeated)) return false;
    // An ultimate pressed but still in its launch's stop starts only in play (update), so it never
    // would: it is dropped and its fury given back, else its dim and cut-in hold through the dawn.
    if (this.ultLaunch && !this.ultLaunch.started) {
      this.ultLaunch = null;
      this.ultStop = 0;
      this.player.fury = 100;
    }
    this.levelComplete = true;
    this.state = 'dawn';
    this.dawnT = 0;
    this.calm = 1;
    this.victoryKind = kind;
    // A boss still standing burns in the sunrise (burnBoss), and the dawn says so. On a map spent in
    // the sun (its look's sun) the horde breaks instead, the boss fleeing the field. Its banner in
    // the big logo's letters (Hud.layoutBanners), its sub-line counting the horde the light burns as
    // it sweeps the field (update), the words before the count in dawnSay.
    const sun = kind === 'survival' && this.look.sun;
    const b = sun ? this.banner('The horde breaks!', 'The final boss is slain. You held out.', '#fee761', 4)
      : kind === 'survival' ? this.banner('Dawn breaks!', 'The final boss is slain. You survived the night.', '#fee761', 4)
      : this.banner('Victory!', 'The Lord of Cinders is no more', '#fee761', 4);
    b.logo = true;
    this.dawnBanner = b;
    this.dawnSay = sun ? 'You held out' : kind === 'survival' ? 'You survived the night' : 'The Lord of Cinders is no more';
    this.dawnBurned = 0;
    this.dawnLit = false;
    this.dawnFoes = 0;
    for (const e of this.enemies) if (!e.dead && !e.prop && !e.boss) this.dawnFoes++;
    // The win's own fanfare (audio.js dawn). When the last blow is what won the night it waits
    // out the boss's fall (its moment), so the two are heard in turn; the results piece rises under
    // it with the sun.
    this.dawnSting = this.momentKind === 'boss' && this.momentT > 0 ? this.momentT : 0;
    if (!this.dawnSting) sfx('dawn');
    playMusic('results', { fade: 2.5 });
    return true;
  }

  // Reward screens and pause return to safe collection once the level has been completed.
  get playState() {
    return this.levelComplete ? 'cleared' : 'play';
  }

  finishLevel() {
    if (!this.levelComplete || this.state !== 'cleared' || this.pendingLevels || this.chestQueue.length || this.itemQueue.length) return false;
    this.finish(true);
    return true;
  }

  // A boss caught by the sunrise (the dawn's update): it fades and flickers over DAWN_BURN.boss s,
  // sparks pouring off it, then a last flare. Not a kill: no loot, no tally. The flicker is the
  // burn's tint (Enemy.draw burnT), steady with FLASHES: SOFT: a white frame every tenth of a
  // second over a boss 57 px tall was the white pulse that option holds back (27 October 2026).
  burnBoss(e, dt) {
    e.burnT += dt;
    const k = Math.min(1, e.burnT / DAWN_BURN.boss);
    e.alpha = (e.def.alpha || 1) * (1 - k);
    if (Math.random() < 30 * dt) this.particles.burst(e.x + rand(-e.hr, e.hr), e.y, rand(4, e.h), 4, [PC.y, PC.o, PC.w], 60, 0.9, 1, P.GLOW | P.FADE, { vz: 60 });
    if (k >= 1) {
      e.dead = true;
      this.particles.burst(e.x, e.y, e.h / 2, 48, [PC.y, PC.o, PC.w], 110, 1.2, 2, P.GLOW | P.FADE, { vz: 80 });
      this.shake(0.4);
      sfx('bigdie');
    }
  }

  finish(victory) {
    const died = this.state === 'dying'; // fallen, not quit (Game.update's death, DEATH.end)
    this.state = 'over';
    if (this.hints) this.hints.done();
    const p = this.player;
    // The Dungeon Run won: the last floor's guardian falls as dawn comes, its chest and gold still
    // lying where it fell, and they are his (sweepLoot). Then what still waits for its screen, which
    // never opens now, pays all the same: a chest its gold (chestGold; its draws go unseen, so none
    // is made), legacy unclaimed gear its price. Sealed gear stays in the results ledger.
    if (victory && this.mode === 'dungeon') this.sweepLoot(false);
    let paid = 0;
    for (const kind of this.chestQueue) paid += this.chestGold(kind);
    for (const it of this.itemQueue) paid += itemPrice(it);
    this.chestQueue.length = 0;
    this.itemQueue.length = 0;
    this.gold += paid;
    this.stats.gold += paid;
    this.result = {
      ...this.runReport(victory, died),
      weapons: p.weapons.map((w) => ({ id: w.id, level: w.level, dmg: Math.round(w.dmgDealt), kills: w.kills, since: w.since })),
      stats: { ...this.stats },
      crypts: this.cleared.size,
    };
  }

  // The same progression report for the browser and headless tools. A capped simulation reports
  // its progress without claiming a win or death; an ended run keeps its actual outcome.
  runReport(victory = this.result?.victory === true, died = this.result?.died === true) {
    if (this.result) {
      const report = { ...this.result };
      for (const key of ['weapons', 'stats', 'crypts']) delete report[key];
      return report;
    }
    const p = this.player, trade = this.kit.report();
    if (trade && this.mode === 's15' && this.time >= this.duration) trade.surfaceTime = Math.floor(this.time);
    // Every evolution he held, a fusion's two with it (its parts: fuse); sanitizeRun drops the
    // fusion's own id, which no relic waits on.
    const evos = [];
    for (const w of p.weapons) {
      if (w.evolved) evos.push(w.id);
      if (w.parts) for (const q of w.parts) evos.push(q.id);
    }
    return {
      victory,
      died, // for the Consecration's milestone (shared/progress.js deaths)
      mode: this.mode,
      map: this.mode === 's15' ? this.map.id : null, // the Survival map it was spent on (data/maps.js)
      diff: this.diffId,
      nightmare: this.nightmare,
      oaths: this.oath.ids, // the night's oaths (data/oaths.js), for its gold and its best heat won
      daily: this.daily, // a Daily Night's day (data/daily.js), for the Records' DAILY
      lastBlows: lastMoments(p.recent, this.clock), // the blows of its last moments, by who struck them (shared/history.js)
      hero: p.id,
      time: Math.floor(this.mode === 's15' ? Math.min(this.time, this.duration) : this.time),
      gold: this.gold,
      picked: this.loot.goldFound(), // gold found, for the milestones; the gold above is what is banked
      kills: this.kills,
      effort: this.killEffort,
      level: p.level,
      bosses: this.stats.bosses, // bosses and crypt lords slain, for the milestones (shared/progress.js)
      combo: this.stats.maxCombo, // his longest kill streak, for the record (shared/profile.js best.combo)
      evolved: this.signatureEvolved(), // and his signature evolved
      evos, // and every evolution he held
      copperWeapons: p.weapons.filter(isCursedCopper).map(w => w.id),
      floor: this.floor,
      gear: this.gear,
      spoils: runSpoils(this.collectedGear, this.gear, this.sealedGear, trade ? this.kit.fates() : null),
      ...(this.sealedGear && { sealedGear: true }),
      realTime: Math.floor(this.clock),
      found: this.itemsFound,
      ...(trade && { trade }), // the stash, the stall's deals and the bank drawn, settled by shared/profile.js
    };
  }

  // ------------------------------------------------------------ update --

  syncCam() {
    const c = this.cam;
    // Zoomed out from the HUD scale, but never below one screen pixel per art pixel.
    c.S = Math.max(1, view.S * view.zoom);
    c.W = (view.W * view.S) / c.S;
    c.H = (view.H * view.S) / c.S;
    c.pxW = view.pxW;
    c.pxH = view.pxH;
  }

  // What runs by real time, under the cards as well (an open screen freezes the rest of the run):
  // the flashes and the shake fade, a slow motion runs out (so it can't resume when the screen
  // closes), and a big beat (moment) counts down. The shake fades as fast as it did by the game's
  // clock at its own pace.
  fadeReal(rdt) {
    this.trauma = Math.max(0, this.trauma - rdt * 1.6 * this.pace);
    this.hurtFlash = Math.max(0, this.hurtFlash - rdt * 2);
    this.whiteFlash = Math.max(0, this.whiteFlash - rdt * 1.5);
    this.momentT = Math.max(0, this.momentT - rdt);
    // The rain goes on under the cards, a chest and a find; only the pause lets it fade (Weather.hear).
    if (this.weather && (this.state === 'levelup' || this.state === 'chest' || this.state === 'item')) this.weather.hear(rdt);
    // A boss's coming waits out a pause (the quiet one on leaving the tab too): its stir, its card
    // and its bar's slam are not spent behind the PAUSED panel.
    if (this.state !== 'paused') {
      if (this.stir) {
        this.stir.t += rdt;
        if (this.stir.done && (this.stir.after += rdt) >= ARRIVAL.stirOut) this.stir = null;
      }
      if (this.card && ((this.card.t += rdt) >= ARRIVAL.card || (this.card.end != null && this.card.t - this.card.end >= CARD_END))) this.card = null;
      const bb = this.boss;
      if (bb && bb.introT !== undefined) {
        bb.introT += rdt;
        if (!bb.slammed && bb.introT >= bb.slamAt + ARRIVAL.slam) {
          bb.slammed = true;
          sfx('thunk');
          this.shake(0.25);
        }
      }
    }
    this.ultStop = Math.max(0, this.ultStop - rdt);
    // A champion's stop and a hand blow's (impact, handLanded), by real time: they run out under
    // the cards too.
    this.impactT = Math.max(0, this.impactT - rdt);
    this.impactCd = Math.max(0, this.impactCd - rdt);
    this.handStop = Math.max(0, this.handStop - rdt);
    this.handGap = Math.max(0, this.handGap - rdt);
    for (const w of this.warnings) w.t += rdt;
    if (this.ultLaunch && this.ultLaunch.started && (this.ultLaunch.t += rdt) >= ULT_LAUNCH.dur) this.ultLaunch = null;
    // Banners too. A boss's name card holds them back (they wait, unseen, and go on after it), a
    // first-run hint waits for whatever holds hints (hintsHeld), and every banner waits under a
    // screen that hides them (Hud.drawBanners: a level-up, a chest, a find, the pause), to be seen
    // in full after it. The owner, 28 November 2026, lost one that came just before a level-up:
    // "text stays there if interrupted by menu ... should be certain time visible".
    const hidden = this.state === 'levelup' || this.state === 'chest' || this.state === 'item' || this.state === 'paused';
    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      if (!this.card && !(b.hint && this.hintsHeld) && !hidden) b.t += rdt;
      if (b.t >= b.dur) this.banners.splice(i, 1);
    }
    if (this.slowT > 0) {
      this.slowT -= rdt;
      if (this.slowT <= 0 && this.state !== 'dying' && this.state !== 'faint') this.timeScale = 1;
    }
  }

  update(rdt) {
    this.syncCam();
    // A blow by hand that landed holds everything, the hero too (handLanded): read before fadeReal
    // runs it down, so even a 30 fps frame holds once.
    const held = this.handStop > 0;
    this.fadeReal(rdt);
    // The weapons the next chest will evolve (EVOLVE READY on their slots and on the chests lying about),
    // or with none, the two it will fuse (WB-8: marked and glowing alike), as rollChest takes them.
    this.evoReady = this.evolvable();
    this.fuseReady = this.evoReady.length ? null : this.fusable();
    if (this.state === 'paused' || this.state === 'levelup' || this.state === 'chest' || this.state === 'item' || this.state === 'over') return;
    // The ultimate's launch stops the world for a moment: the hero (and the HUD) go on; so does a
    // champion's fall (impact).
    const pdt = held ? 0 : Math.min(rdt, 1 / 30) * this.timeScale * this.pace, dt = this.ultStop > 0 || this.impactT > 0 ? 0 : pdt;
    this.frame++;
    if (this.ultLaunch && !this.ultLaunch.started && this.ultStop <= 0 && this.state === 'play') {
      this.ultLaunch.started = true;
      this.startUlt(this.ultLaunch.type);
    }
    this.ultReceipt();
    const p = this.player;

    if (this.state === 'play') {
      if (this.inCrypt) this.cryptTime += dt;
      else this.time += dt;
      this.floorTime += dt;
      // A won night's last seconds tick (DAWN_COUNT), only once its last boss is slain, so the tick
      // never promises a dawn that will not come. No dice (sfx is silent headless).
      if (this.mode === 's15' && this.finalBossDefeated) {
        const s = Math.ceil(this.duration - this.time);
        if (s !== this.dawnTick && s >= 1 && s <= DAWN_COUNT) sfx('tally', { pitch: 0.85 + (DAWN_COUNT - s) * 0.035 });
        this.dawnTick = s;
      }
    }
    this.magnetAll = Math.max(0, this.magnetAll - dt);
    this.gemComboT -= dt;
    this.coinComboT -= dt;
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }
    if (this.state === 'play') {
      // A boss nearly done: a slow drum of its own (not the hero's quickening heart: the two had
      // one sound and cut each other off), and its bar pulses (Hud.drawBoss).
      const b = this.boss;
      if (b && !b.dead && b.hp < b.maxHp * LOW_HP) {
        this.bossBeatT -= rdt;
        if (this.bossBeatT <= 0) {
          this.bossBeatT = ARRIVAL.beat;
          sfx('bossbeat');
        }
      } else this.bossBeatT = 0;
      p.update(pdt);
      this.spawner.update(dt);
      this.stallTick();
      this.checkRecords();
    } else if (this.state === 'dying') {
      const before = this.deathT;
      this.deathT += rdt;
      for (const cue of SPR[p.hero.sprite]?.fall?.cues ?? []) {
        if (before < cue.time && this.deathT >= cue.time) sfx(cue.sound);
      }
      if (this.deathT > this.deathTiming.end) this.finish(false);
    } else if (this.state === 'faint') {
      // The world slows and goes dark; then the fade back in, outside (as a journey's).
      this.faintT += rdt;
      this.fade = Math.min(1, this.faintT / 1.2);
      if (this.faintT >= 1.4) {
        this.wake();
        this.state = 'travel';
        this.travelT = 0.6;
        this.travelGo = null;
      }
    } else if (this.state === 'descend') {
      this.descendT += rdt;
      this.fade = Math.min(1, this.descendT / 0.8);
      if (this.descendT >= 0.8 && !this.descended) {
        this.descended = true;
        this.player.heal(this.player.maxHp * 0.3, true);
        this.enterFloor(this.floor + 1);
      }
      if (this.descendT >= 1.2) {
        this.fade = Math.max(0, 1 - (this.descendT - 1.2) / 0.8);
        if (this.descendT >= 2) {
          this.state = 'play';
          this.descended = false;
          this.fade = 0;
        }
      }
    } else if (this.state === 'travel') {
      this.travelT += rdt;
      this.fade = Math.min(1, this.travelT / 0.6);
      if (this.travelT >= 0.6 && this.travelGo) {
        const go = this.travelGo;
        this.travelGo = null;
        go();
      }
      if (this.travelT >= 0.9) {
        this.fade = Math.max(0, 1 - (this.travelT - 0.9) / 0.6);
        if (this.travelT >= 1.5) {
          this.state = 'play';
          this.fade = 0;
        }
      }
    } else if (this.state === 'dawn') {
      this.dawnT += rdt;
      if (this.dawnSting > 0 && this.dawnT >= this.dawnSting) {
        this.dawnSting = 0;
        sfx('dawn');
      }
      this.dawn = Math.min(1, this.dawnT / 2.5);
      // The light sweeps the screen from the east over DAWN_BURN.sweep real seconds (BS-3), and each
      // foe burns as it reaches it, by where it stands, not by dice or frames (its sparks only where
      // it is seen); one off the screen to the east at once, one off it to the west at the end. A
      // boss burns slowly, in sight (burnBoss). The banner counts them as they go, a soft tick a step
      // higher every so many, and the sweep ends on a flash, a ring and a beam on the hero.
      const c = this.cam, B = DAWN_BURN, k = Math.min(1, this.dawnT / B.sweep), front = dawnFront(c, k), before = this.dawnBurned;
      for (const e of this.enemies) {
        if (e.dead || e.prop || e.boss || (k < 1 && e.x < front)) continue;
        e.dead = true;
        this.dawnBurned++;
        if (onScreen(c, e.x, e.y, 20)) this.particles.burst(e.x, e.y - 6, 4, 8, [PC.y, PC.o, PC.w], 50, 0.8, 1, P.GLOW | P.FADE, { vz: 50 });
      }
      if (this.dawnBurned !== before && this.dawnFoes >= 10) {
        if (this.dawnBanner) this.dawnBanner.sub = `${this.dawnSay} · ${this.dawnBurned} ${this.look.sun && this.victoryKind === 'survival' ? 'routed' : 'burned away'}`;
        const step = Math.max(1, Math.ceil(this.dawnFoes / B.tick));
        if (Math.floor(this.dawnBurned / step) > Math.floor(before / step)) sfx('tally', { pitch: 0.8 + k });
      }
      if (k >= 1 && !this.dawnLit) {
        this.dawnLit = true;
        this.whiteFlash = Math.max(this.whiteFlash, 0.25);
        this.effects.push(new Ring(this, p.x, p.y, 6, 200, 0.8, '#fee761', false, 3), new Beam(this, p.x, p.y, '#fee761', 0.9, 110));
      }
      for (const e of this.enemies) if (e.boss && !e.dead) this.burnBoss(e, rdt);
      p.update(dt);
      if (this.dawnT > 5) {
        for (const e of this.enemies) if (!e.prop) e.dead = true;
        this.state = 'cleared';
      }
    } else if (this.state === 'cleared') {
      p.update(dt);
    }

    this.world.update(dt);
    if (this.weather) this.weather.update(dt);
    // What the weather does to the fight (game/hazards: its own sleep in a crypt and outside play).
    if (this.hazards) this.hazards.update(dt);
    // Sweep last frame's dead before indexing; the grid must match the array.
    const E = this.enemies;
    for (let i = E.length - 1; i >= 0; i--) {
      if (E[i].dead) {
        this.enemyPool.put(E[i]);
        E[i] = E[E.length - 1];
        E.pop();
      }
    }
    this.grid.rebuild(E, p.x, p.y);

    if (this.state === 'play') {
      if (this.caveStrike) {
        const main = this.mainWeapon();
        if (main && !isCopper(main)) main.update(dt, true);
        for (const w of p.weapons) if (isCopper(w)) w.update(dt);
        if (this.boxBlowAt !== null && this.clock >= this.boxBlowAt - 1e-6) this.breakBoxes();
      } else {
        // His own, then gear's (Player.combatWeapons), walked in place so a frame makes no list.
        for (const w of p.weapons) w.update(dt);
        for (const w of p.gearWeapons) w.update(dt);
      }
      updateList(this.minions, dt);
    }
    updateList(this.projectiles, dt, releaseProjectile);
    updateList(this.eshots, dt);

    // Enemies.
    let hostile = 0, props = 0;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (this.state === 'play' || this.state === 'dying') e.update(dt);
      if (e.speech && (e.speech.t -= rdt) <= 0) e.speech = null; // a boss's words, by real time
      if (e.prop) props++;
      else hostile++;
    }
    this.hostileCount = hostile;
    this.propCount = props;
    this.separate(dt);
    this.relocT -= dt;
    if (this.relocT <= 0) {
      this.relocT = 0.5;
      this.relocate();
    }
    if (this.boss && this.boss.dead) this.boss = null;

    this.updateEffects(dt);
    updateList(this.pickups, dt);
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const d = this.decals[i];
      d.t += dt;
      if (d.t > d.life) this.decals.splice(i, 1);
    }
    // Shrines.
    for (const s of this.shrines) {
      s.t += dt;
      if (!s.used && this.state === 'play' && Math.hypot(p.x - s.x, p.y - s.y) < 13) this.useShrine(s);
    }
    // Resolve a completed Survival level before a doorway can start another journey.
    if (this.state === 'play' && this.mode === 's15' && this.time >= this.duration && !this.inCrypt) {
      if (!this.victory('survival') && !this.overtimeWarned) {
        this.overtimeWarned = true;
        this.banner('Time survived!', 'Defeat the final boss to complete the level', '#fee761', 3.5);
      }
    }
    // Crypt doors: on the steps, pushing up for CRYPT_PUSH goes in (cryptDoor: the one he is on,
    // for the HUD's prompt).
    this.cryptDoor = null;
    this.nearDoor = null;
    this.roadDoor = null;
    for (const d of this.crypts) {
      d.t += dt;
      if (d.turnoff && !d.sealed && this.cryptsOpen && Math.hypot(p.x - d.turnoff.x, p.y - d.turnoff.y) < 169) this.roadDoor = d;
      if (!d.sealed && this.cryptsOpen && Math.abs(p.x - d.x) < 30 && p.y >= d.y - 6 && p.y < d.y + 42) this.nearDoor = d;
      const on = !d.sealed && this.cryptsOpen && this.state === 'play' && Math.abs(p.x - d.x) < CRYPT_STEPS.w && p.y > d.y - 6 && p.y < d.y + CRYPT_STEPS.below;
      d.push = on && p.vy < -10 ? (d.push || 0) + dt : 0;
      if (!on) continue;
      this.cryptDoor = d;
      if (d.push >= CRYPT_PUSH) this.enterCrypt(d);
    }
    this.particles.budget = this.particles.n > 3500 ? 0.4 : this.particles.n > 2000 ? 0.7 : 1;
    this.particles.update(dt);
    this.numbers.update(rdt * (this.timeScale < 1 ? 0.6 : 1));

    // Camera.
    const c = this.cam;
    const tx = p.x - c.W / 2, ty = p.y - 8 - c.H / 2;
    c.x = damp(c.x, tx, 9, rdt);
    c.y = damp(c.y, ty, 9, rdt);
    if (Math.abs(c.x - tx) > c.W) c.x = tx;
    if (Math.abs(c.y - ty) > c.H) c.y = ty;

    // The last guardian's chest and any level-ups can finish before the results.
    if (this.gearThenWin) {
      const ready = this.state === 'play' && !this.itemQueue.length;
      const presenting = this.sealedGear && (this.momentRunning || this.pendingLevels > 0 || this.chestQueue.length);
      if (ready && !presenting) {
        this.gearThenWin = false;
        this.victory('dungeon');
      } else this.player.invuln = Math.max(this.player.invuln, 0.2);
    }
    if (this.state === 'play' && this.mode === 'ranked') this.rankedMilestones();
    if (this.state === 'play') this.heroMilestone();
    // The Codex's locks last, after the frame's other banners (checkLocks).
    if (this.state === 'play') this.checkLocks(rdt);
    if (this.hints) this.hints.update();
  }

  // Foes pass through props (barrels, crates...), and in the forest through the trees, so nothing
  // holds a horde up (the user's rule of 16 October). They ease apart from one another (crowd.js,
  // the owner's "monsters repel one another" of 22 October), and none can stand inside the hero:
  // last, so that easing one off another can't leave it in him. The foes on him ease him off them
  // too, softly (CROWD.hero: never as fast as he walks), all but a boss or a lord. Dungeon walls stop him, and in a crypt
  // its walkers (Dungeon.collide, Enemy.walled: a Dungeon Run floor's horde goes through them), after the easing too.
  separate(dt) {
    const E = this.enemies, p = this.player;
    const live = this.state === 'play' || this.state === 'dying';
    if (live) jostle(E, p.x, p.y, dt);
    const walls = this.world instanceof Dungeon;
    let sx = 0, sy = 0;
    for (let i = 0; i < E.length; i++) {
      const a = E[i];
      if (a.dead || a.prop) continue;
      if (walls && a.walled) this.world.collide(a);
      if (!a.def.fly) {
        const dx = a.x - p.x, dy = a.y - p.y, d2 = dx * dx + dy * dy, rr = a.r + p.r - 2;
        if (d2 < rr * rr && d2 > 0.01) {
          const d = Math.sqrt(d2), o = rr - d;
          a.x += (dx / d) * o * 0.5;
          a.y += (dy / d) * o * 0.5;
          // A boss or a lord never moves him (the rule of 15 October: the Bone King shoved him).
          if (!a.boss && !a.lord) {
            sx -= (dx / d) * o;
            sy -= (dy / d) * o;
          }
        }
      }
    }
    // Frozen by a gust (28 October 2026), the crowd moves him no more than his steering does
    // (Player.update), as a boss never does; the foes on him are eased off alone. Wading in quicksand
    // (29 October 2026: it slows him, never holds him) they ease him only as much slower as he walks
    // (Player.sandPace), so the horde never carries him through it faster than he could wade. Never
    // held nor wading in the Darkwood. Nor in the air: his leap alone carries him, and a push of over
    // a pixel (at under 40 fps) read as being carried off mid-leap (Player.update), losing the landing's chop.
    if (live && !p.dead && !p.held && !p.leap && (sx || sy)) {
      const H = CROWD.hero, k = 1 - Math.exp(-H.rate * dt), most = H.most * dt * p.sandPace;
      let mx = sx * k, my = sy * k;
      const m = Math.hypot(mx, my);
      if (m > most) {
        mx *= most / m;
        my *= most / m;
      }
      p.x += mx;
      p.y += my;
      this.world.collide(p);
    }
  }

  // Foes left far behind (the world's tooFar). Since the steady horde comes at a rate rather than
  // keeping a number standing (26 October 2026, data/waves.js HORDE_RATE), one of it the hero has
  // left behind is let go: it simply vanishes, never seen (no drops, no kill, no XP), as at the cap
  // (recycleFar). Moved back to the screen's edge, it was one more monster on top of the rate,
  // coming again and again however far he ran. What was sent at him (a swarm, a ring, a pack, a
  // champion, a boss's summons) is still brought back in, as before (on a Dungeon Run floor: one
  // more than 30 tiles off as the crow flies, Dungeon.tooFar, in a wall or not, as it comes
  // straight through them; the steady horde's let go likewise); bosses, lords, the thief and
  // sleeping packs are never touched.
  relocate() {
    const w = this.world;
    // In a crypt nothing is moved: its packs and lords come to the hero on their own feet, or not at
    // all (a woken lord far behind him used to appear at his side).
    if (this.inCrypt) return;
    for (const e of this.enemies) {
      if (e.dead || e.boss || e.lord || e.type === 'thief' || e.sleeping || e.dormant) continue;
      if (!w.tooFar(e, this.cam)) continue;
      if (e.prop) {
        // The forest's are put down about the hero as he goes, and fade behind him; a dungeon's
        // stand in the rooms they furnish until they are broken.
        if (w instanceof Forest) e.dead = true;
        continue;
      }
      if (e.steady) {
        this.spillMeal(e);
        e.dead = true;
        continue;
      }
      const pt = w.spawnPoint(this);
      if (pt) {
        e.x = pt.x;
        e.y = pt.y;
        e.lockT = 0;
      }
    }
    // Ranked's lords come one at a time, the next once the last has fallen: one left far behind (the
    // Butcher, out-walked) stopped every later lord for the rest of the run (the 29 November 2026
    // review, L9-01, L6-X2). He is put back on his own bearing just off the screen, with no dice, and
    // does not charge the moment he is back.
    const b = this.boss;
    if (this.mode === 'ranked' && b && !b.dead && w.tooFar(b, this.cam)) {
      const p = this.player, a = Math.atan2(b.y - p.y, b.x - p.x), R = Math.hypot(this.cam.W, this.cam.H) / 2 + 30;
      b.x = p.x + Math.cos(a) * R;
      b.y = p.y + Math.sin(a) * R;
      b.cdT = Math.max(b.cdT || 0, 1.5);
    }
    // The forest never ends: what the hero walked away from fades, or the list would only grow.
    // Gems, chests, gear and a boss's trophy stay (gems are folded together once there are many:
    // dropGem).
    if (w instanceof Forest) {
      const p = this.player;
      for (const pk of this.pickups) {
        if (pk.dead || pk.kind === 'gem' || pk.kind === 'chest' || pk.kind === 'item' || pk.kind === 'trophy') continue;
        if (Math.abs(pk.x - p.x) > PICKUP_FAR || Math.abs(pk.y - p.y) > PICKUP_FAR) pk.dead = true;
      }
    }
  }

  // Room for one more foe at the cap (spawnEnemy; data/waves.js HORDE_CAP). The one farthest from
  // the hero, if it stands HORDE_CAP.far screen diagonals off or more, simply vanishes: never seen,
  // so it doesn't die (no drops, no kill, no XP). What is sent at him (sent: a ring, a swarm, a
  // pack, a champion, the thief, a boss's summons) may take the farthest anywhere off the screen,
  // as many as it brings; the steady horde HORDE_CAP.perFrame a frame at most. Never a boss, a
  // crypt's lord, a champion, the thief, a boss's summons or a sleeping pack. The horde is counted
  // and those off the screen listed (and sorted, the farthest first) once a frame, however many
  // spawns ask. Returns whether there is room now: there may be already, with the foes killed this
  // frame not yet swept away.
  recycleFar(sent) {
    const E = this.enemies;
    const c = (this.horde ??= { frame: -1, of: null, live: 0, used: 0, far2: 0, list: [], ids: [], d2: [], ord: [], at: 0, sorted: false, recycled: 0 });
    if (c.frame !== this.frame || c.of !== E) {
      const p = this.player, cam = this.cam, m = HORDE_CAP.edge;
      const far = Math.hypot(cam.W, cam.H) * HORDE_CAP.far;
      const x0 = cam.x - m, x1 = cam.x + cam.W + m, y0 = cam.y - m, y1 = cam.y + cam.H + m;
      c.frame = this.frame;
      c.of = E;
      c.live = c.used = 0;
      c.at = 0;
      c.sorted = false;
      c.far2 = far * far;
      c.list.length = c.ids.length = c.d2.length = 0;
      for (const e of E) {
        if (e.dead || e.prop) continue;
        c.live++;
        if (e.boss || e.lord || e.elite || e.summoned || e.sleeping || e.dormant || e.type === 'thief') continue;
        if (e.x > x0 && e.x < x1 && e.y > y0 && e.y < y1) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        c.list.push(e);
        c.ids.push(e.id);
        c.d2.push(dx * dx + dy * dy);
      }
    }
    if (c.live <= HORDE_CAP.most) return true;
    if (!sent && c.used >= HORDE_CAP.perFrame) return false;
    // The farthest still standing: the list sorted farthest first once a frame, the first time room
    // is asked for, and walked with a cursor (it was scanned whole for every spawn: at the cap an
    // Elite Nightmare ring of some 4,600 cost about ten million steps in one frame, 27 October 2026).
    // One gone since (killed, or made room) is passed over for good, and so is one swept away and
    // back from the pool as another foe with another id. Past the end there is no one left to take.
    // Turned away for standing too near (the steady horde), the cursor stays: a spawn sent at the
    // hero this frame may still take that one.
    if (!c.sorted) {
      c.ord.length = c.list.length;
      for (let i = 0; i < c.ord.length; i++) c.ord[i] = i;
      c.ord.sort((a, b) => c.d2[b] - c.d2[a]);
      c.sorted = true;
    }
    while (c.at < c.ord.length) {
      const i = c.ord[c.at];
      if (!c.list[i].dead && c.list[i].id === c.ids[i]) break;
      c.at++;
    }
    if (c.at >= c.ord.length) return false;
    const best = c.ord[c.at];
    if (!sent && c.d2[best] < c.far2) return false;
    this.spillMeal(c.list[best]);
    c.list[best].dead = true;
    c.at++;
    c.live--;
    c.used++;
    c.recycled++;
    return true;
  }

  // -------------------------------------------------------------- draw --

  // The world's drifting overlay (the forest's fog) and the weather over it (draw).
  drawSkies(ctx, c) {
    if (this.world.drawOverlay) this.world.drawOverlay(ctx, c, this.clock);
    // The duststorm's blinding sand over the fog, the storm's grains blowing over it (game/hazards/haze.js).
    if (this.hazards) this.hazards.drawOverlay(ctx, c);
    if (this.weather) this.weather.draw(ctx, c);
  }

  // The unlit layers (eyes, embers, a foe's marks, a boss's burning rim, a crypt's door, a prop's
  // glowing parts, a pickup's shine) over the lit scene, but never over what stands in front of them
  // (bosses-1 and world-1, the review of 22 November 2026: the horde's eyes and the gems under a
  // boss were stamped on his body, eyes floated on the canopies, an ember tree's cracks and a
  // crypt's door glowed over the monsters before them). They go into a layer of their own in the
  // order the scene was drawn (the pickups on the ground, the y-sorted list, the bosses over it all),
  // each thing cutting its shape out of the glows behind it before its own go on, as drawNightEdge
  // cuts the night layer; and only where a glow already lies (UNLIT_CELL). A foe or a minion cuts
  // only a prop's or a crypt's glow (STILL): the crowd's eyes over one another and the pickups'
  // shine at its feet stay as they were, a cut for every foe of the horde being too dear. The hero,
  // drawn last over it all, cuts nothing; his own glow goes with him (drawHero).
  drawUnlit(ctx, c, list, tops, p) {
    const gpu = gpuBatch();
    const l = gpu ? gpu.begin(c.pxW, c.pxH) : screenLayer(0, c);
    unlitCells(c);
    const S = c.S;
    for (const pk of this.pickups) {
      pk.drawEmissive(l);
      const r = pk._rect;
      if (r) unlitMark(r[0], r[1], r[2], r[3], GROUND);
    }
    for (const o of list) {
      if (o === p) continue;
      const figure = !!(o.def || o.minion), drawn = drawnAs(o, c);
      if (drawn) unlitCut(l, figure ? STILL : ANY_GLOW);
      if (figure) {
        o.drawEmissive(l, c);
        // A foe's marks (a brand, a curse, a confusion) stand over its head.
        if (drawn) unlitMark(DRAWN[0], DRAWN[1] - 14 * S, DRAWN[2], DRAWN[3] + 14 * S, FIGURE);
      } else if (o.crypt) {
        this.drawCryptEmissive(l, o);
        if (drawn && !o.sealed && o._rect[4].em) unlitMark(DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3], STILL);
      } else if (!o.shrine && this.world.drawPropEmissive) {
        this.world.drawPropEmissive(l, o);
        if (drawn && o._rect[4].em) unlitMark(DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3], STILL);
      }
    }
    for (const e of tops) {
      const drawn = drawnAs(e, c);
      if (drawn) unlitCut(l, ANY_GLOW);
      e.drawEmissive(l, c);
      if (drawn) unlitMark(DRAWN[0], DRAWN[1] - 14 * S, DRAWN[2], DRAWN[3] + 14 * S, FIGURE);
    }
    if (unlitAny) ctx.drawImage(l.canvas, 0, 0, c.pxW, c.pxH);
  }

  // What a boss's or a lord's death blast throws (deathBlast) in one of the effects' passes
  // ('drawGround', 'draw', or 'drawGlow' as light is added): each look's into a layer of its own,
  // laid on in its colour (deathTint) with its lights in their own key (lightAs); a fire's (Azgaroth's,
  // the Pit Lord's) as it is.
  drawDeathFx(ctx, c, pass) {
    const looks = DEATH_LOOKS_DRAWN;
    looks.length = 0;
    for (const e of this.effects) if (e.deathLook && e[pass] && !looks.includes(e.deathLook)) looks.push(e.deathLook);
    for (const look of looks) {
      this.lightAs = look.light;
      const l = look.col ? screenLayer(0, c) : ctx;
      if (l !== ctx && pass === 'drawGlow') l.globalCompositeOperation = 'lighter';
      for (const e of this.effects) if (e.deathLook === look && e[pass]) e[pass](l, c);
      if (l !== ctx) deathTint(ctx, c, look.col);
      this.lightAs = null;
    }
  }

  draw(ctx) {
    this.syncCam();
    const c = this.cam;
    const S = c.S;
    // Screen shake offsets the camera for this frame only. The camera sits on
    // whole screen pixels, so a fractional scale keeps a steady pixel pattern.
    // It is put there from the hero's own place, rounded, less his offset from the damped camera,
    // rounded: the camera's rounding and his were apart, and beat against each other as he walked,
    // so he twitched a screen pixel to and fro against the world (pipeline-7, the review of 22
    // November 2026). Now he moves on the screen only as that offset does, the world still in whole
    // pixels. The shake's two rolls as ever, x then y.
    const sh = this.trauma * this.trauma;
    const bx = c.x, by = c.y, p = this.player;
    const shx = (Math.random() - 0.5) * 9 * sh, shy = (Math.random() - 0.5) * 9 * sh;
    c.x = (Math.round(p.x * S) - Math.round((p.x - bx - shx) * S)) / S;
    c.y = (Math.round(p.y * S) - Math.round((p.y - by - shy) * S)) / S;

    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    this.world.drawGround(ctx, c, this.clock);

    // Decals.
    for (const d of this.decals) {
      const a = Math.min(1, (d.life - d.t) / 3) * 0.85;
      if (a <= 0) continue;
      const sx = (d.x - c.x) * S, sy = (d.y - c.y) * S;
      if (sx < -40 || sy < -40 || sx > c.pxW + 40 || sy > c.pxH + 40) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(d.img, Math.round(sx - (d.img.width * S) / 2), Math.round(sy - (d.img.height * S) / 2), d.img.width * S, d.img.height * S);
    }
    ctx.globalAlpha = 1;
    if (this.world.drawGroundProps) this.world.drawGroundProps(ctx, c, this.clock);
    // A gust gathering on the snow, under everything standing (game/hazards/gusts.js).
    if (this.hazards) this.hazards.drawGround(ctx, c);

    for (const e of this.effects) if (e.drawGround && !e.deathLook) e.drawGround(ctx, c);
    this.drawDeathFx(ctx, c, 'drawGround');
    for (const pk of this.pickups) pk.draw(ctx, c);

    // Shadows. Where the GPU draws (engine/glbatch.js: the horde's passes in a few calls, not a
    // drawImage each), on its batch, laid over the scene as one picture.
    const gpu = gpuBatch();
    const sctx = gpu ? gpu.begin(c.pxW, c.pxH) : ctx;
    for (const e of this.enemies) {
      if (!e.dead && onScreen(c, e.x, e.y, 40) && this.inView(e)) e.drawShadow(sctx, c);
    }
    for (const m of this.minions) if (onScreen(c, m.x, m.y, 40)) m.drawShadow(sctx, c);
    if (gpu && gpu.count) ctx.drawImage(gpu.canvas, 0, 0);
    if (!p.dead) {
      const shd = shadowSprite(10);
      ctx.globalAlpha = 0.55;
      ctx.drawImage(shd, Math.round((p.x - c.x) * S) - Math.round((shd.width * S) / 2), Math.round((p.y - c.y) * S) - Math.round((shd.height * S) / 2), shd.width * S, shd.height * S);
      ctx.globalAlpha = 1;
      this.drawHeroRing(ctx, c);
    }

    // Y-sorted actors and props. Bosses and crypt lords aren't among them: they stand over it all.
    // In a crypt a foe behind a wall from the hero isn't drawn at all (inView), nor its night layer.
    const list = this.drawList, tops = this.topList;
    list.length = 0;
    tops.length = 0;
    this.world.collectProps(c, list);
    for (const s of this.shrines) list.push(s);
    for (const d of this.crypts) if (onScreen(c, d.x, d.y, 60)) list.push(d);
    // And how many of the horde flash on the screen this frame (enemies.js FLASH_CROWD), counted as
    // they are gathered, before any is drawn.
    let struck = 0;
    for (const e of this.enemies) {
      if (e.dead || !onScreen(c, e.x, e.y, 60) || !this.inView(e)) continue;
      if (e.boss || e.lord) tops.push(e);
      else {
        list.push(e);
        if (e.flash > 0 && !e.prop) struck++;
      }
    }
    this.flashCrowd = struck;
    for (const m of this.minions) if (onScreen(c, m.x, m.y, 60)) list.push(m);
    list.push(p);
    list.sort((a, b) => a.y - b.y);
    // The hero keeps his place in the sort, for what stands in front of him and the night's cut,
    // but is drawn only at the end, over everything (drawHero).
    if (!p.dead) this.placePlayer(c);
    // Whether a foe, a minion or a boss stands in front of the hero (his ring goes over it).
    let covered = false, after = false;
    // Where the GPU draws, all of them on its batch in this order, laid over the scene as one
    // picture; each quad also told its part in the weapons' mask (horde-over.js): a monster or a
    // raised dead shown, one still rising left out, a tree, a box, a shrine or a crypt cutting out
    // what it hides. `shown`: whether a monster or a raised dead is among them.
    const fig = gpu ? gpu.begin(c.pxW, c.pxH) : null, dc = fig || ctx;
    let shown = false;
    for (const o of list) {
      if (o === p) {
        after = true;
        continue;
      }
      if (fig) {
        const role = o.minion ? (o.rise > 0 ? MASK_SKIP : MASK_SHOW) : o.def && !o.prop ? (o.spawnT > 0 && o.def.rise ? MASK_SKIP : MASK_SHOW) : MASK_CUT;
        fig.mask = role;
        if (role === MASK_SHOW) shown = true;
      }
      if (o.shrine) this.drawShrine(dc, c, o);
      else if (o.crypt) this.drawCrypt(dc, c, o);
      else if (o.def || o.minion) {
        o.draw(dc, c);
        if (after && !covered && !o.prop && standsOver(o, p)) covered = true;
      } else this.world.drawProp(dc, c, o, this.clock);
    }
    if (fig && fig.count) ctx.drawImage(fig.canvas, 0, 0);
    // A Survival map's traps told over whatever stands on them (28 October 2026, REQS2: never hidden
    // under the horde's feet without a tell): the quicksand pools and ice sheets by the hero outlined
    // (Forest.drawTerrainTells), a gust's ring and snow (game/hazards/gusts.js). Neither in the Darkwood.
    if (this.world.drawTerrainTells) this.world.drawTerrainTells(ctx, c);
    if (this.hazards) this.hazards.drawOver(ctx, c);
    // The weapons' shots and blasts over the trees and boxes, under the monsters (horde-over.js).
    const armed = this.projectiles.length > 0 || this.effects.length > 0;
    // The mask from the batch's own quads drawn again (GLBatch.replayMask), or the 2D way.
    let horde = armed && (fig && fig.count && fig.replayMask() ? maskFromLayer(c, fig.canvas, shown) : maskHorde(c, list, p));
    if (horde) keepHorde(ctx, c);
    for (const pr of this.projectiles) pr.draw(ctx, c);
    for (const e of this.effects) if (e.draw && !e.deathLook) e.draw(ctx, c);
    if (horde) putHorde(ctx);
    // A boss's or a lord's death blast over the horde: no weapon's, the night's great moment
    // (deathBlast). Under the bosses still standing and the hero.
    this.drawDeathFx(ctx, c, 'draw');
    // The particles on the GPU's batch where it draws, laid over as one picture.
    if (gpu) {
      this.particles.draw(gpu.begin(c.pxW, c.pxH), c, false);
      if (gpu.count) ctx.drawImage(gpu.canvas, 0, 0);
    } else this.particles.draw(ctx, c, false);
    // Bosses and crypt lords over everything of the world but the hero (the trees, the horde, the
    // weapons' shots and blasts), each in a light of its own so the night can't hide it either:
    // only the hero, the HUD and its own telegraphs, on the ground, go over one. A slain one's body
    // sinking into the ground (BossFall) first, under any still standing, over its own blast.
    for (const e of this.effects) if (e.drawTop && onScreen(c, e.x, e.y, 80) && this.inView(e)) e.drawTop(ctx, c);
    tops.sort((a, b) => a.y - b.y);
    for (const e of tops) {
      e.draw(ctx, c);
      this.light(e.x, e.y - e.h * 0.5, Math.max(56, e.h * 1.6), 'white', 0.85);
      if (!covered && standsOver(e, p)) covered = true;
    }
    if (armed) horde = maskBosses(c, tops, horde);

    // Lighting.
    this.world.addLights(this);
    if (this.weather) this.weather.addLights(this);
    // An open crypt's door in its look's light (game/biomes.js crypt: the Abyss's hellgates by fire).
    const doorLight = this.look.crypt.light || 'purple';
    for (const d of this.crypts) if (!d.sealed && onScreen(c, d.x, d.y, 80)) this.light(d.x, d.y - 8, 44 + 4 * Math.sin(d.t * 2), doorLight, 0.8);
    const flick = 0.94 + 0.06 * Math.sin(this.clock * 9) * Math.sin(this.clock * 5.3);
    this.light(p.x, p.y - 6, (this.mode === 'dungeon' ? 130 : 125) * flick, 'warm', 1);
    this.light(p.x, p.y - 8, 46, 'white', 0.7);
    // The Oath of the Dark dims the night's light outside the crypts (the monsters' own lift still
    // reads the undimmed one, enemies.js nightFloor, so they stay as visible as ever).
    // By day the lights count only as far as the sun is dimmed (lighting.js dayLightShare), the
    // world's own sun: the Oath's dimming doesn't bring the night's lights back by day.
    const amb = this.world.ambient();
    this.lighting.render(ctx, c, this.oath.dark && !this.inCrypt ? [amb[0] * 0.7, amb[1] * 0.7, amb[2] * 0.7] : amb, this.world.daylight ? dayLightShare(amb) : 1);
    // By night the vignette darkens the scene, its fog and rain with it, before the horde is
    // lifted out of it, so the far monsters at the screen's edge stand out of the dark as the
    // near ones do (enemies.js NIGHT_EDGE); the glows, shots and numbers drawn after it go over it.
    // By day the fog and weather and then the vignette go over everything, last. Its colour and
    // strength by night are the world's look's (game/biomes.js; the Darkwood's, and a crypt's or a
    // Dungeon Run floor's, as they always were).
    const wv = this.world.vignette;
    const vig = vignette(256, 144, wv ? wv[0] : '8,6,16', this.world.daylight ? 0.18 : wv ? wv[1] : 0.7);
    if (!this.world.daylight) {
      this.drawSkies(ctx, c);
      ctx.drawImage(vig, 0, 0, c.pxW, c.pxH);
    }
    // The horde lifted out of the dark and edged in light (enemies.js NIGHT_EDGE).
    drawNightEdge(ctx, c, this, gpu ? gpu.begin(c.pxW, c.pxH) : undefined);

    // Unlit / additive layers.
    this.drawUnlit(ctx, c, list, tops, p);
    // The weapons' glows under the monsters too, lit and lifted out of the dark by now.
    if (horde) keepHorde(ctx, c);
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.effects) if (e.drawGlow && !e.deathLook) e.drawGlow(ctx, c);
    for (const pr of this.projectiles) pr.drawGlow(ctx, c);
    if (horde) putHorde(ctx);
    this.drawDeathFx(ctx, c, 'drawGlow');
    // The world's own glow over the horde (the Bloomvale's fae rings' lines: game/fae.js; 28 October 2026).
    if (this.world.drawGlow) this.world.drawGlow(ctx, c);
    for (const s of this.shrines) this.drawShrineGlow(ctx, c, s);
    for (const d of this.crypts) if (!d.sealed && onScreen(c, d.x, d.y, 60)) this.drawCryptGlow(ctx, c, d);
    this.gemGlowLast = this.gemGlowN;
    this.gemGlowN = 0;
    for (const pk of this.pickups) pk.drawGlow(ctx, c);
    if (p.buff('ward') && !p.dead) this.drawWard(ctx, c);
    for (const s of this.eshots) s.drawGlow(ctx, c);
    for (const e of this.enemies) if (!e.dead && (e.elite || e.boss) && onScreen(c, e.x, e.y, 60) && this.inView(e)) e.drawGlow(ctx, c);
    for (const m of this.minions) if (onScreen(c, m.x, m.y, 40)) m.drawGlow(ctx, c);
    // Their glow additive on the batch, laid over with 'lighter' (ctx's blend here).
    if (gpu) {
      this.particles.draw(gpu.begin(c.pxW, c.pxH, true), c, true);
      if (gpu.count) ctx.drawImage(gpu.canvas, 0, 0);
    } else this.particles.draw(ctx, c, true);
    ctx.globalCompositeOperation = 'source-over';

    if (this.world.daylight) this.drawSkies(ctx, c);
    this.numbers.draw(ctx, c);
    // Hostile warning outlines stay readable over spell glows, pickups, weather and the numbers.
    for (const e of this.effects) if (e.drawThreat) e.drawThreat(ctx, c);
    // The foes' shots over everything, unlit: none can be lost behind a tree, in the horde, in
    // the dark or under a damage number.
    for (const s of this.eshots) s.draw(ctx, c);
    // The hero over all of it: trees, the horde, bosses, every weapon's blast and glow, the foes'
    // shots and the numbers. Only the screen's own effects (a flash, a fade) go over him.
    this.heroCovered = covered;
    this.drawHero(ctx, c);

    // Screen-space post effects.
    if (this.world.daylight) ctx.drawImage(vig, 0, 0, c.pxW, c.pxH);
    if (p.dead && this.deathT !== undefined) this.drawFallen(ctx, c);
    // A blow's red flash (Player.hurt: as strong as the share of his health it took) over the red
    // of being near death (LOW_HEALTH: deeper the lower he is, beating with his heart), the two
    // added so a blow still shows over it, never over LOW_HEALTH.cap; by day a little stronger, as
    // sand and snow swallow red. The screen's middle stays clear, the hero and the foes on him with it.
    const lowA = p.dead ? 0 : lowHealthAlpha(p.hp / p.maxHp, p.heartEvery - p.heartT, this.settings.softFlash === true);
    if (this.hurtFlash > 0 || lowA > 0) {
      ctx.globalAlpha = Math.min(LOW_HEALTH.cap, (lowA + this.hurtFlash * 0.7) * (this.world.daylight ? 1.25 : 1));
      ctx.drawImage(vignette(256, 144, '200,20,40', 0.9), 0, 0, c.pxW, c.pxH);
      ctx.globalAlpha = 1;
    }
    drawDawnLight(ctx, c, this); // a night won: the light sweeping the field, the sun's rays (BS-3)
    if (this.whiteFlash > 0) {
      ctx.globalAlpha = Math.min(this.settings.softFlash ? FLASH_SOFT : 0.85, this.whiteFlash);
      ctx.fillStyle = '#fff8e8';
      ctx.fillRect(0, 0, c.pxW, c.pxH);
      ctx.globalAlpha = 1;
    }
    if (this.fade > 0) {
      ctx.globalAlpha = Math.min(1, this.fade);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, c.pxW, c.pxH);
      ctx.globalAlpha = 1;
    }
    c.x = bx;
    c.y = by;
  }

  // The Ward Bubble round the hero: a shimmering shell, flickering in its last second.
  drawWard(ctx, c) {
    const p = this.player, S = c.S, t = this.clock, left = p.buffs.get('ward').t;
    const sx = (p.x - c.x) * S, sy = (p.y - 10 - c.y) * S, R = 17 * S * (1 + 0.03 * Math.sin(t * 6));
    const a = left < 1 ? 0.4 + 0.4 * Math.sin(t * 30) : 1;
    const gr = ctx.createRadialGradient(sx, sy, R * 0.55, sx, sy, R);
    gr.addColorStop(0, 'rgba(44,232,245,0)');
    gr.addColorStop(1, 'rgba(44,232,245,0.45)');
    ctx.globalAlpha = a;
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(sx, sy, R, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#d6fbff';
    ctx.lineWidth = Math.max(1, S * 0.6);
    ctx.globalAlpha = a * (0.55 + 0.25 * Math.sin(t * 5));
    ctx.beginPath();
    ctx.arc(sx, sy, R, 0, TAU);
    ctx.stroke();
    // A sheen that turns round the shell.
    ctx.globalAlpha = a * 0.8;
    ctx.lineWidth = Math.max(1, S);
    ctx.beginPath();
    ctx.arc(sx, sy, R * 0.82, t * 1.7, t * 1.7 + 0.9);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawPlayer(ctx, c) {
    const p = this.player;
    if (p.dead) return; // fallen: drawn after the world has drained (drawFallen)
    this.placePlayer(c);
    const r = p._rect;
    ctx.globalAlpha = r[7];
    heroImage(ctx, r[6], r, c.S);
    ctx.globalAlpha = 1;
  }

  // Where the hero stands on the screen this frame and in which picture, unless he has fallen:
  // p._rect, [X, Y, w, h, frame, flip, picture, alpha, sink]. On a Survival map's ground (28 October
  // 2026): frozen by a gust, his standing frame in the frozen foes' ice tint (TINTS.frozen), still;
  // sliding on ice, his standing frame, no bob; wading in quicksand (29 October 2026), walking on,
  // sunk `sink` px into it (Player.sink, easing in and out), as many rows cut off his feet as he is
  // drawn lower (heroImage), so his feet stay at the sand's top. Struck, his frame in TINTS.hurt
  // (red, his colours and ink kept), whole; half seen on alternate 1/18 s only while more than
  // HERO_BLINK of a grace is left.
  placePlayer(c) {
    const p = this.player;
    const S = c.S;
    const spr = SPR[p.hero.sprite];
    const moving = p.walking;
    const frozen = !!p.held && p.held.kind === 'frost', still = frozen || !!p.slide;
    // Walk cycles step a little faster so planted feet slide less against the ground.
    const step = Math.floor(p.anim * (spr.walk ? 1.4 : 1) * spr.motionRate);
    // Standing always breathes; travelling always walks or floats. Only a manual
    // crypt strike can overlay attack arms/equipment on that shared locomotion.
    let fr = still ? idleFrame(spr, 0) : moving ? walkFrame(spr, step) : idleFrame(spr, Math.floor(p.idleAnim * spr.idleRate));
    const attackPose = still ? null : heroAttackPose(this, spr, step);
    if (attackPose) fr = attackPose.frame;
    const flip = attackPose ? attackPose.flip : p.face < 0;
    let img = p.flash > 0 ? fr.variant('hurt', TINTS.hurt, flip) : frozen ? fr.variant('frozen', TINTS.frozen, flip) : fr.get(flip);
    // Walk cycles carry their own body bob; two-frame sprites hop on alternate steps.
    const bob = spr.selfBob || still ? 0 : moving ? (spr.walk ? 0 : -(step % 2)) : Math.sin(p.idleAnim * 2) > 0.6 ? -1 : 0;
    // Higher-density art carries finer authored detail, not a larger world body.
    const density = spr.hires || 1, pixelScale = S / density;
    const w = img.width * pixelScale, h = img.height * pixelScale;
    const sink = Math.round(p.sink);
    // His place on the screen rounded first and his picture's offsets from it after, each on its
    // own, so he stands still on the screen as the camera follows him (Game.draw, pipeline-7).
    const X = Math.round((p.x - c.x) * S) - Math.round(w / 2);
    const Y = Math.round((p.y - c.y) * S) - Math.round((spr.anchorY / density - bob + p.hop) * S) + Math.round(sink * S);
    let alpha = 1;
    if (p.invuln > HERO_BLINK && !(p.ult && p.ult.type === 'shadowdance') && Math.floor(p.invuln * 18) % 2 === 0) alpha = 0.45;
    if (p.ult && p.ult.type === 'shadowdance') alpha = 0.35 + 0.15 * Math.sin(this.clock * 20);
    p._rect = [X, Y, w, h, fr, flip, img, alpha, sink];
  }

  // The hero falls in colour over the darkening field, anchored where the blow landed.
  drawFallen(ctx, c) {
    const p = this.player, D = this.deathTiming, t = this.deathT, S = c.S;
    const k = clamp(t / D.drain, 0, 1);
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = k;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.45 * k;
    ctx.fillStyle = '#05040a';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    ctx.globalAlpha = 1;
    const spr = SPR[p.hero.sprite], flash = t < D.flash;
    let fr = idleFrame(spr, 0);
    if (spr.fall) {
      // Freeze the pose that actually took the hit, then play the fall once and hold it.
      fr = flash ? (p._rect?.[4] ?? fr) : spr.fall.frames[spr.fall.frameAt(t)];
    }
    const anchorY = spr.fall && !flash ? spr.fall.anchorY : spr.anchorY;
    const pixelScale = S / (spr.hires || 1);
    const flip = spr.fall && p._rect ? p._rect[5] : p.face < 0;
    const img = flash ? fr.white(flip) : fr.get(flip);
    ctx.save();
    ctx.translate(Math.round((p.x - c.x) * S), Math.round((p.y - c.y) * S));
    if (!spr.fall) ctx.rotate(ease.outBack(clamp(t / D.fall, 0, 1)) * (Math.PI / 2) * (flip ? -1 : 1));
    ctx.drawImage(img, Math.round((-img.width * pixelScale) / 2), Math.round(-anchorY * pixelScale), img.width * pixelScale, img.height * pixelScale);
    ctx.restore();
  }

  drawPlayerEmissive(ctx) {
    const p = this.player;
    if (p.dead || !p._rect) return;
    const r = p._rect, fr = r[4];
    if (fr.em) heroImage(ctx, r[5] ? fr.emf : fr.em, r, this.cam.S);
  }

  // The ring on the ground under the hero (HERO_MARK): his colour, pulsing; red when he is low.
  // His ultimate ready to fire, a second ring round it in the fury orb's pink, pulsing until it is
  // fired (FURY_READY), at low health too, when its launch's grace matters most.
  // k: how strongly (drawHero draws them again over the crowd).
  drawHeroRing(ctx, c, k = 1) {
    const p = this.player, M = HERO_MARK, S = c.S;
    const low = p.hp / p.maxHp < M.low;
    const sx = Math.round((p.x - c.x) * S), sy = Math.round((p.y - c.y) * S) + Math.round(S);
    const img = groundRing(M.rx, M.ry, low ? M.hurt : p.hero.color, M.w);
    ctx.globalAlpha = k * (0.7 + (low ? 0.3 : 0.2) * Math.sin(this.clock * (low ? 9 : 3)));
    ctx.drawImage(img, sx - Math.round((img.width * S) / 2), sy - Math.round((img.height * S) / 2), img.width * S, img.height * S);
    if (p.fury >= 100 && !p.ult && !p.ultLocked) {
      const F = FURY_READY, rdy = groundRing(M.rx + F.grow, M.ry + F.grow, F.color);
      ctx.globalAlpha = k * (0.55 + 0.35 * Math.sin(this.clock * F.rate));
      ctx.drawImage(rdy, sx - Math.round((rdy.width * S) / 2), sy - Math.round((rdy.height * S) / 2), rdy.width * S, rdy.height * S);
    }
    ctx.globalAlpha = 1;
  }

  // The hero, last of the world (HERO_MARK): over everything but the screen's own effects and the
  // HUD, unlit, as his own light shows him in full anyway; and when something stands in front of
  // him, his ring over it first, so it is never lost in the crowd.
  drawHero(ctx, c) {
    const p = this.player;
    if (p.dead || !p._rect) return;
    const r = p._rect;
    if (this.heroCovered && !(p.ult && p.ult.type === 'shadowdance')) this.drawHeroRing(ctx, c);
    if (p.held || p.sink > 0) this.drawHold(ctx, c);
    ctx.globalAlpha = r[7];
    heroImage(ctx, r[6], r, c.S);
    ctx.globalAlpha = 1;
    this.drawPlayerEmissive(ctx);
  }

  // What a Survival map's ground does to the hero, drawn just under him so no crowd hides it (REQS2:
  // every trap readable). Wading in quicksand, the sinking swirl he wades in (art/terrain.js
  // fx_quicksand), as strong as he is sunk (Player.sink); it slows him and never holds him (29 October
  // 2026), so it has no clock. Frozen by a gust (Player.held, 28 October 2026), the hold's clock, an arc
  // round his feet running down as the hold does, in the ice's colour (how long it holds him too).
  drawHold(ctx, c) {
    const p = this.player, h = p.held, S = c.S, M = HERO_MARK, lw = Math.max(1, Math.round(S));
    const sx = Math.round((p.x - c.x) * S), sy = Math.round((p.y - c.y) * S) + S;
    const spr = p.sink > 0 && SPR.fx_quicksand;
    if (spr) {
      const img = spr.frames[Math.floor(this.clock * (spr.fps || 5)) % spr.frames.length].c, w = img.width * S, hh = img.height * S;
      ctx.globalAlpha = 0.8 * Math.min(1, p.sink / QUICKSAND.sink);
      ctx.drawImage(img, Math.round(sx - w / 2), Math.round(sy - hh / 2), w, hh);
    }
    if (h) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#9ee7ff';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.ellipse(sx, sy, (M.rx + 3) * S, (M.ry + 2) * S, 0, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(h.t / h.max, 0, 1));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  drawShrine(ctx, c, s) {
    const S = c.S;
    // Its type's altar (art/props.js), burning or shining at its own pace until used, then still.
    const spr = SPR['shrine_' + s.type] || s.spr;
    const fr = spr.frames[s.used ? 0 : Math.floor(s.t * (spr.fps || 0)) % spr.frames.length];
    const img = s.used ? fr.variant('dim', TINTS.dim, false) : fr.c;
    const w = img.width * S, h = img.height * S;
    const X = Math.round((s.x - c.x) * S - w / 2), Y = Math.round((s.y - c.y) * S - h + S);
    ctx.globalAlpha = s.used ? 0.6 : 1;
    ctx.drawImage(img, X, Y, w, h);
    ctx.globalAlpha = 1;
    s._rect = [X, Y, w, h, fr]; // what it hides of the horde's night layer (drawNightEdge)
  }

  drawCrypt(ctx, c, d) {
    const S = c.S, fr = d.spr.frames[d.sealed ? 1 : 0], img = fr.c;
    const w = img.width * S, h = img.height * S;
    const X = Math.round((d.x - c.x) * S - w / 2), Y = Math.round((d.y - c.y) * S - h + S);
    ctx.drawImage(img, X, Y, w, h);
    d._rect = [X, Y, w, h, fr];
  }

  drawCryptEmissive(ctx, d) {
    if (!d._rect || d.sealed) return;
    const [X, Y, w, h, fr] = d._rect;
    if (fr.em) ctx.drawImage(fr.em, X, Y, w, h);
  }

  drawCryptGlow(ctx, c, d) {
    const S = c.S;
    const sx = (d.x - c.x) * S, sy = (d.y - 7 - c.y) * S;
    const sz = (24 + 3 * Math.sin(d.t * 2)) * S;
    ctx.globalAlpha = 0.6;
    ctx.drawImage(glow(this.look.crypt.glow || '#8f5bb0'), sx - sz / 2, sy - sz / 2, sz, sz);
    ctx.globalAlpha = 1;
  }

  drawShrineGlow(ctx, c, s) {
    if (s.used) return;
    const S = c.S;
    const col = SHRINE_COLORS[s.type];
    const sx = (s.x - c.x) * S, sy = (s.y - 15 - c.y) * S;
    const sz = (26 + 4 * Math.sin(s.t * 3)) * S;
    ctx.drawImage(glow(col), sx - sz / 2, sy - sz / 2, sz, sz);
    ctx.drawImage(glow(col), sx - sz / 4, sy - sz / 4, sz / 2, sz / 2);
    this.light(s.x, s.y - 12, 70, s.type === 'fury' ? 'red' : s.type === 'haste' ? 'cyan' : s.type === 'fortune' ? 'gold' : s.type === 'wisdom' ? 'purple' : 'green', 0.9);
    // A sparkle on a fifth of draws, but none put out while the particles stand still (paused,
    // choosing, over: update stops short of them), where they piled up on the shrine. Its dice are
    // rolled all the same, so the world's fall as they always have (seeded runs, the tests).
    if (Math.random() < 0.2) {
      const x = s.x + rand(-4, 4), life = rand(10, 25);
      const still = this.state === 'paused' || this.state === 'levelup' || this.state === 'chest' || this.state === 'item' || this.state === 'over';
      if (!still) this.particles.emit(x, s.y - 14, 0, 0, 0, life, 0.8, 1, PC.w, P.GLOW | P.FADE, 0);
    }
  }
}

// ------------------------------------------------------ layers of the screen --

// Canvases the size of the screen, drawn into and laid over the scene within a frame: 0 the unlit
// layers' (Game.drawUnlit) and a death blast's (drawDeathFx), 1 that blast in its colour (deathTint).
// Each comes cleared, drawn into as the scene is (no smoothing).
// Each canvas's 2D context is kept beside it: asked for again every frame it cost a little each time.
const layers = [null, null], layerCtx = [null, null];
function screenLayer(i, c) {
  const w = Math.max(1, c.pxW), h = Math.max(1, c.pxH);
  let cv = layers[i];
  if (!cv) {
    cv = layers[i] = makeCanvas(w, h);
    layerCtx[i] = cv.getContext('2d');
  } else if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const l = layerCtx[i];
  l.globalCompositeOperation = 'source-over';
  l.globalAlpha = 1;
  l.imageSmoothingEnabled = false;
  l.clearRect(0, 0, w, h);
  return l;
}

// The unlit layer's cells, UNLIT_CELL screen px square (Game.drawUnlit): which hold a glow drawn so
// far this frame, a figure's (FIGURE: a foe's, a minion's, a boss's), one standing still (STILL: a
// prop's, a crypt's) or one on the ground (GROUND: a pickup's); and whether any was drawn at all.
const UNLIT_CELL = 16, FIGURE = 1, STILL = 2, GROUND = 4, ANY_GLOW = FIGURE | STILL | GROUND;
let cells = new Uint8Array(0), cellsW = 0, cellsH = 0, unlitAny = false;
function unlitCells(c) {
  cellsW = Math.ceil(c.pxW / UNLIT_CELL);
  cellsH = Math.ceil(c.pxH / UNLIT_CELL);
  if (cells.length < cellsW * cellsH) cells = new Uint8Array(cellsW * cellsH);
  else cells.fill(0, 0, cellsW * cellsH);
  unlitAny = false;
}

// The cells under a screen rectangle: marked with `bit` (unlitMark), or whether any holds one of
// `bits` (unlitUnder).
function unlitMark(X, Y, w, h, bit) {
  unlitAny = true;
  const x0 = Math.max(0, Math.floor(X / UNLIT_CELL)), x1 = Math.min(cellsW - 1, Math.floor((X + w) / UNLIT_CELL));
  const y0 = Math.max(0, Math.floor(Y / UNLIT_CELL)), y1 = Math.min(cellsH - 1, Math.floor((Y + h) / UNLIT_CELL));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y * cellsW + x] |= bit;
}
function unlitUnder(X, Y, w, h, bits) {
  const x0 = Math.max(0, Math.floor(X / UNLIT_CELL)), x1 = Math.min(cellsW - 1, Math.floor((X + w) / UNLIT_CELL));
  const y0 = Math.max(0, Math.floor(Y / UNLIT_CELL)), y1 = Math.min(cellsH - 1, Math.floor((Y + h) / UNLIT_CELL));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (cells[y * cellsW + x] & bits) return true;
  return false;
}

// Where a thing of the scene was drawn this frame, as its own draw drew it: DRAWN [X, Y, w, h] on
// the screen, and its picture (drawnImg) and alpha (drawnAlpha). A foe its picture (Enemy _img) over
// its rounded rectangle, a minion by Minion.rect, a tree, a box, a crypt or a shrine (a spent one
// dimmed) its frame over its rectangle (_rect). False if it wasn't drawn whole: a foe or a minion
// still rising out of the ground (as drawNightEdge's cut leaves it).
const DRAWN = [0, 0, 0, 0];
let drawnImg = null, drawnAlpha = 1;
function drawnAs(o, c) {
  if (o.minion) {
    if (o.rise > 0) return false;
    const m = o.rect(c);
    DRAWN[0] = m.X;
    DRAWN[1] = m.Y;
    DRAWN[2] = m.w;
    DRAWN[3] = m.h;
    drawnImg = m.img;
    drawnAlpha = o.life < 1 ? o.life : 1;
    return true;
  }
  const r = o._rect;
  if (!r) return false;
  if (o.def) {
    if (!o._img || (o.spawnT > 0 && o.def.rise)) return false;
    DRAWN[0] = Math.round(r[0]);
    DRAWN[1] = Math.round(r[1]);
    DRAWN[2] = Math.round(r[2]);
    DRAWN[3] = Math.round(r[3]);
    drawnImg = o._img;
    drawnAlpha = o.spawnT > 0 ? o.alpha * (1 - o.spawnT / o.spawnMax) : o.alpha;
    return true;
  }
  DRAWN[0] = r[0];
  DRAWN[1] = r[1];
  DRAWN[2] = r[2];
  DRAWN[3] = r[3];
  drawnImg = r[4].c;
  drawnAlpha = o.shrine && o.used ? 0.6 : 1;
  return true;
}

// What drawnAs found, cut out of the unlit layer l (as much as it covers: its alpha) where a glow
// of `bits` lies under it.
function unlitCut(l, bits) {
  if (!unlitUnder(DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3], bits)) return;
  l.globalCompositeOperation = 'destination-out';
  l.globalAlpha = drawnAlpha;
  l.drawImage(drawnImg, DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3]);
  l.globalCompositeOperation = 'source-over';
  l.globalAlpha = 1;
}

// ------------------------------------------------------------ death blasts --

// How a fallen boss's or crypt lord's death blast looks (Game.deathBlast), by the colour it burned
// in (Enemy.rimColor) and how it dies: col, the colour it is laid on in (deathTint; null, a fire's
// as it is: Azgaroth's and the Pit Lord's ash); light, its lights' key, the nearest of LIGHT_COLORS;
// splat, what it leaves where a fire leaves its scorch (DEATH_SPLAT; null, the scorch); parts, each
// particle colour (a palette index) to its shade in col.
const DEATH_SPLAT = { blood: 'blood', ecto: 'goo', ice: 'ice', sand: 'sand', sap: 'sap', dark: 'dark' };
const FIRE_LOOK = Object.freeze({ col: null, light: null, splat: null, parts: null });
const deathLooks = new Map();
const DEATH_LOOKS_DRAWN = []; // the looks of a pass (Game.drawDeathFx), gathered anew each time
function deathLook(e) {
  if (e.def.death === 'ash') return FIRE_LOOK;
  const col = e.rimColor(), splat = DEATH_SPLAT[e.def.death] || null, key = `${col}|${splat}`;
  let look = deathLooks.get(key);
  if (!look) deathLooks.set(key, (look = { col, light: nearestLight(col), splat, parts: shadesIn(col) }));
  return look;
}

// The key of LIGHT_COLORS nearest a colour.
function nearestLight(col) {
  const [r, g, b] = hexToRgb(col);
  let best = 'white', d = Infinity;
  for (const k in LIGHT_COLORS) {
    const [R, G, B] = LIGHT_COLORS[k], q = (R - r) ** 2 + (G - g) ** 2 + (B - b) ** 2;
    if (q < d) (d = q), (best = k);
  }
  return best;
}

// Each colour of the palette (a particle's: particles.js) to the palette's nearest to its shade in
// col: col's hue and saturation at its own lightness, as deathTint lays a blast on (the 'color'
// blend of the canvas, W3C compositing: SetLum and ClipColor).
function shadesIn(col) {
  const hue = hexToRgb(col), pal = PALETTE_CSS.map(hexToRgb), out = new Uint8Array(pal.length);
  const lum = (v) => 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2];
  for (let i = 0; i < pal.length; i++) {
    const d = lum(pal[i]) - lum(hue);
    let v = hue.map((x) => x + d);
    const l = lum(v), lo = Math.min(...v);
    if (lo < 0) v = v.map((x) => l + ((x - l) * l) / (l - lo));
    const hi = Math.max(...v);
    if (hi > 255) v = v.map((x) => l + ((x - l) * (255 - l)) / (hi - l));
    let best = i, dist = Infinity;
    for (let j = 0; j < pal.length; j++) {
      const q = (pal[j][0] - v[0]) ** 2 + (pal[j][1] - v[1]) ** 2 + (pal[j][2] - v[2]) ** 2;
      if (q < dist) (dist = q), (best = j);
    }
    out[i] = best;
  }
  return out;
}

// Layer 0 laid over ctx in colour col (in ctx's own way: added, in the glow pass): its hue and
// saturation col's, its lightness and its alpha its own (the 'color' blend, cut back to its shape).
function deathTint(ctx, c, col) {
  const a = layers[0], t = screenLayer(1, c);
  t.drawImage(a, 0, 0);
  t.globalCompositeOperation = 'color';
  t.fillStyle = col;
  t.fillRect(0, 0, a.width, a.height);
  t.globalCompositeOperation = 'destination-in';
  t.drawImage(a, 0, 0);
  t.globalCompositeOperation = 'source-over';
  ctx.drawImage(layers[1], 0, 0, c.pxW, c.pxH);
}

// Whether a figure drawn after the hero stands over him: its body overlaps his on the screen.
function standsOver(o, p) {
  const r = o._rect, q = p._rect;
  if (!r || !q) return Math.abs(o.x - p.x) < 9 && o.y > p.y && o.y - p.y < 14;
  return r[0] < q[0] + q[2] && r[0] + r[2] > q[0] && r[1] < q[1] + q[3] && r[1] + r[3] > q[1];
}

// The hero's picture, or its glowing parts, at his rectangle r (Game.placePlayer): whole; or, sunk in
// quicksand as he wades (r[8] px, 28 and 29 October 2026), with that many rows cut off its foot and
// drawn that much shorter, as he is drawn that much lower, so his feet stay at the sand's top.
function heroImage(ctx, img, r, S) {
  const sink = r[8] || 0;
  if (!sink) {
    ctx.drawImage(img, r[0], r[1], r[2], r[3]);
    return;
  }
  const sourceSink = Math.min(img.height, Math.round(sink * img.height * S / r[3]));
  ctx.drawImage(img, 0, 0, img.width, img.height - sourceSink, r[0], r[1], r[2], r[3] - Math.round(sink * S));
}

function onScreen(c, x, y, m) {
  return x > c.x - m && x < c.x + c.W + m && y > c.y - m && y < c.y + c.H + m * 1.5;
}

function updateList(list, dt, release) {
  let j = 0;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    if (o.update(dt)) list[j++] = o;
    else if (release) release(o);
  }
  list.length = j;
}
