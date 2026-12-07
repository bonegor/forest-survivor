// The run's tuning: the numbers the Game (game.js) and its parts (deck.js, rewards.js, horde.js,
// combat.js, worlds.js, powers.js, run-end.js, scene-draw.js, hero-stage.js) share. game.js
// re-exports those the menus, the tools and the tests read.

import { SOUL_RELEASE } from '../art/hero-fall.js';

// How far behind the hero coins and potions in the forest last (a few screens).
export const PICKUP_FAR = 1400;
// How hard the hero's blows throw a foe back: px/s per point of a blow's kb, before the foe's
// own weight and resistance.
export const KNOCKBACK = 25;
// How long each big beat holds every screen back, in real seconds (Game.moment): a boss's fall
// (its 1.1 s slow motion and flash), a crypt lord's (0.8 s), a revive's.
export const MOMENT = { boss: 1.3, lord: 1, revive: 1.1, levelup: 0.25 };
// A champion's fall (Game.killEnemy): the world holds `stop` real seconds (the hero and the HUD go
// on, as under the ultimate's launch), never again within `gap`; a jolt of the camera (`shake`,
// never the hero); a gold beam `beam` s, `h` px tall where its chest comes down. The stop is the
// game screen's alone (Game feel) and goes with SCREEN SHAKE off.
export const CHAMP_FALL = { stop: 0.07, gap: 1, shake: 0.3, beam: 0.5, h: 70 };
// A blow struck by hand in a crypt that lands (Game.handLanded): the world, the hero with it,
// holds `stop` real seconds (`big` for a crit or a killing blow), once a press and not again within
// `gap`, with a camera kick of `shake` (`bigShake`) and a low knock. The game screen's alone, as above.
export const HAND_HIT = { stop: 0.03, big: 0.05, gap: 0.25, shake: 0.2, bigShake: 0.3 };
// The gold a boss leaves where its trophy would stand when the night is already won (bossDefeated):
// half its pile again.
export const TROPHY_GOLD = 30;
// Seconds of the night's clock after a Ranked lord falls before the next may come (Spawner lordRest).
export const RANKED_LORD_REST = 20;
// A Dungeon Run floor's guardian leaves one piece of gear, always, so the Dungeon builds a hero
// as Survival's crypts do. It rolls as a crypt lord's would at this minute and depth, floor by
// floor: the first as by the start at 5:00, the last floor's as three crypts out at dawn. Luck
// plays no part (shared/items.js rarityOdds), as with the lords.
export const GUARDIAN_GEAR = [{ minute: 5, depth: 1 }, { minute: 10, depth: 2 }, { minute: 15, depth: 3 }];
// A Dungeon Run floor's guardian's health, floor by floor, times his own and the difficulty's: the
// Crypt's Bone King light enough for a Veteran half-Armory Sorcerer or Necromancer to fell, the
// Butcher enough to outlast his second telegraph against a full-Armory Elite hero, and the Lord of
// Cinders, the run's finale, the longest fight of the three. The seal's thaw is a share of it
// (dungeon.js THAW), so it keeps step.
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
// Seconds from the killing blow (Game.deathTiming): ORIGINAL_DEATH for a hero who topples as a
// whole; DEATH for a staged fall, which needs time for the hands-and-knees pause, the final
// collapse and the departing soul before results appear.
export const ORIGINAL_DEATH = { drain: 1, flash: 0.12, fall: 0.45, name: 1.1, end: 2.8 };
export const DEATH = { ...ORIGINAL_DEATH, name: SOUL_RELEASE, end: SOUL_RELEASE + 1.7 };
// The night's last seconds that tick once its last boss is slain (Game.update: a rising tally note
// each whole second; the HUD's clock opens each in white, at its own size).
export const DAWN_COUNT = 10;
// The options' FLASHES: SOFT: no white flash over the screen or a boss's bar brighter than this,
// crits in one steady gold, no white pulse.
export const FLASH_SOFT = 0.2;
// A foe's pieces thrown along the blow that killed it (Game.deathFx), px/s added to each: `base`
// times its overkill's share (`min` for a chip kill, 1 at an exact one-shot, up `over` a whole
// health more, `max` at most), `crit` times for a crit, flattened `flat` up and down as the ground
// is; its kind's burst within `spread` rad of the blow's way, its decal thrown `decal` px that way.
// Late in the night nearly every kill is an overkill: hence the cap.
export const DEATH_PUSH = { base: 40, min: 0.6, max: 1.8, over: 0.4, crit: 1.4, flat: 0.7, spread: 1.1, decal: 3 };
// Going into a crypt is meant: the hero stands on its steps (CRYPT_STEPS: half as wide, how far
// below the door) pushing up for CRYPT_PUSH seconds, half a second, while a prompt fills over the
// door (Hud.drawCryptDoor); stepping off or letting go starts over.
export const CRYPT_STEPS = { w: 9, below: 9 };
export const CRYPT_PUSH = 0.5;
// What a card weighs in the pool a level-up and a chest draw from (Game.upgradePool): a weapon
// he holds grows (held), a new weapon (fresh), the hero's own signature weapons, held or new
// (signature), a relic he holds grows (relic, times its own weight), a new relic (freshRelic,
// likewise), and that new relic again if it is the partner of a weapon he holds that hasn't
// evolved (partner; silent, no card says so).
export const CARD_WEIGHT = { held: 3, fresh: 1, signature: 6, relic: 2, freshRelic: 0.55, partner: 2.5 };
// A level-up screen after SIGNATURE_PITY screens in a row without one of the hero's own signature
// weapons offers one for certain (Game.sureSignature).
export const SIGNATURE_PITY = 2;
// The hero is always found: a ring on the ground in his own colour (HEROES color), softly
// pulsing, turning red under a third of his health, drawn again over the scene when something
// stands in front of him (a foe, a minion, a boss); and he himself is drawn last, over everything
// of the world (Game.drawHero), so no attack's light or smoke ever covers him. No line round him:
// he stands at the screen's centre, seen without one. The ring is `w` px wide and wider than his
// boots and the bar under him (18 HUD px), so its sides always show.
export const HERO_MARK = { rx: 13, ry: 6, w: 2, low: 0.3, hurt: '#e43b44' };
// He blinks only through a long grace (a revive's 2.5 s, waking by a crypt 3 s, climbing back out
// of one 1.5 s), never the 0.22 s after a blow, a dodge's 0.3 s or an ultimate's launch (0.3 s): a
// blink that short would hide him for half of every hit (hero-stage.js placeHero).
export const HERO_BLINK = 0.3;
// The ultimate ready to fire (Player.fury full, not locked, not running): a second ring round his
// own, `grow` art px out, in the fury orb's pink, pulsing at the orb's ALMOST pace (drawHeroRing).
export const FURY_READY = { grow: 2, color: '#f6757a', rate: 7 };
// Game.dropSpots: how far apart two drops lie, side by side or one above the other, and where the
// second goes from the first when neither way is open (a tile on, any way).
const DROP_GAP = 10;
export const DROP_SIDES = [[DROP_GAP, 0], [0, DROP_GAP]];
export const DROP_ON = [[16, 0], [-16, 0], [0, 16], [0, -16]];

// Seconds a broken box's loot waits before it pops out (breakProp).
export const PROP_HOLD = 0.2;
// Three boxes in four hold nothing (empty), and what one holds hops `toss` px to one side of the
// way the hero walks (of the way to the box when he stands), and waits there to be walked over,
// never picked up in the same step that broke the box: the magnet doesn't pull it (Pickup opts.box).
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

// What a broken barrel, crate, urn or lantern that holds anything (PROP_DROP) leaves, by weight: at
// plain luck the weights are the odds. A third a potion, a third a fury orb, a tenth a Scroll of
// Gathering, and of the rest gold the most, now and then an elixir or a Frost Rune, a Holy Relic
// half as often, and the timed finds. The horde leaves none of these but the odd coin and fury orb
// (Game.killEnemy). Luck multiplies the rare treasures' weights, so better luck only ever makes
// each of them likelier. find (1 a rare find, 2 the rarest) is only how a box tells what it held as
// it pops out (BOX_FIND, Game.boxFind), never the odds: those are the weights alone.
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
// PROP_LOOT find: 1, a bright two-note chime and a short beam of its own light; 2, the rarest, a
// stronger sting, a taller beam and its name over where it lands (Numbers.text, 1.6 s), which shows
// a Cursed Skull for what it is before he walks onto it. Presentation only.
export const BOX_FIND = [null, { sound: 'find', beam: 0.4, h: 70, tag: false }, { sound: 'treasure', beam: 0.6, h: 110, tag: true }];
// The timed finds (Game.takePowerUp): [name, what it does, colour, seconds].
export const POWER_UPS = {
  wildcap: ['Wild Mushroom', 'Double damage and +30% speed for 10s', '#e43b44', 10],
  ward: ['Ward Bubble', 'Nothing can touch you for 5s', '#2ce8f5', 5],
  mirror: ['Mirror Shard', 'Every weapon strikes once more for 10s', '#8fb8ff', 10],
};
// The most Cursed Skulls one run can take (Game.cursedSkull).
export const MAX_SKULLS = 3;
// How near the hero a blow struck by hand breaks a box (Game.breakBoxes): px past the box's own
// reach (Enemy.hr), so every box on the tiles round him, the corners too, and none two tiles off.
export const BOX_REACH = 20;
// Survival and Ranked reach triple starting damage at dawn. Dungeon floors use their own curve.
export const DMG_AT_DAWN = 3, DUNGEON_DMG_AT_DAWN = 5;
// Past dawn the damage keeps climbing along this curve's shape, from its dawn value (Game.dmgScale).
export const oldDmgScale = (ph) => 1 + ph * 0.025 + Math.max(0, ph - 10) * 0.06 - Math.max(0, ph - 20) * 0.04 + Math.max(0, ph - 30) * 0.1;
