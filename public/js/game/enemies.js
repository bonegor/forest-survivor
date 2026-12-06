// Enemies: AI, status effects and drawing. Breakable props and bosses share
// this class; boss behaviour lives in bosses.js.

import { ENEMIES, STANDS_FOR, CRYPT_LORD, LORD_COUNTER, openingTomb } from '../data/enemies.js';
import { WEAPON_SPRITES } from '../data/weapons.js';
import { HEROES } from '../data/heroes.js';
import { UPGRADES } from '../shared/profile.js';
import { BASE_SPEED } from './player.js';
import { SPR, TINTS, nightBuf, NIGHT_PAD, canvasFromBuf } from '../engine/sprites.js';
import { hexPack, makeBuf, pack, outline } from '../engine/pixels.js';
import { OUTLINE } from '../art/palette.js';
import { shade, hexOfPacked } from '../art/tune.js';
import { sfx } from '../engine/audio.js';
import { rand, TAU, clamp, pick, makeCanvas, chance } from '../engine/util.js';
import { shadowSprite, glow } from './fxsprites.js';
import { PC, P } from './particles.js';
import { EnemyShot, SHOT_LOOK } from './projectiles.js';
import { bossAI } from './bosses.js';
import { shamanAI, gemEaterAI } from './pressure.js';
import { bossFrame, poseClock } from './boss-animation.js';
import { merchantAI, ENRAGED_UP } from './eanasir-boss.js';
import { faceAlong, faceAttack } from './facing.js';
import { shotName, bossOf } from './names.js';
import { spriteExtent } from './hitbox.js';

// Hit cooldown channels a foe keeps (hitT): one for each weapon the hero holds (Game.freeSrc).
const N_SRC = 24;
// How much of its speed a monster that hasn't seen the hero strolls at (Dungeon.wander).
export const STROLL = 0.5;
// How much of its speed a monster on a Dungeon Run floor keeps while its feet are in a wall, a
// pillar or lava, which it goes straight through there (Dungeon.throughWalls): "slightly slower".
export const WALL_PACE = 0.8;
// Champions aren't pushed by blows: a blow stops one for HOLD seconds instead, and it
// can't be stopped again until HOLD_EVERY seconds after that, so hits can't pin it.
export const HOLD = 0.2, HOLD_EVERY = 0.6;
// A Gilded Thief (the owner's, 21 October 2026): it runs from the hero at THIEF.run of his own
// base pace (his class's, at the run's walking speed, before the Armory or a relic quickens him)
// once he comes within THIEF.near of it, and keeps running until it is THIEF.safe away; then it
// wanders, a new random way every THIEF.turn seconds, at THIEF.walk of that pace, until he comes
// near again. It escapes when its THIEF.time seconds are up; its bar shows them run down, red for
// the last THIEF.warn (Hud.drawNames; the 27 October 2026 review, C10).
export const THIEF = { run: 0.8, walk: 0.35, near: 140, safe: 220, turn: [1.5, 3], time: 20, warn: 5 };
// What a Gilded Thief carries (Game.killEnemy): THIEF_LOOT.coins coins of THIEF_LOOT.coin gold and
// a pile of THIEF_LOOT.pile, 92 before the hero's greed, and a chest one time in THIEF_LOOT.chest's
// two. Since 28 October 2026 the chest is rolled when it comes (Enemy.init), not when it falls,
// with the same odds, so its bar can show it and its escape can say what got away (the 27 October
// 2026 review, C10).
export const THIEF_LOOT = { coins: 26, coin: 2, pile: 40, chest: 0.5 };
// The hero's base pace a thief measures itself by (px/s).
export const heroPace = (g) => BASE_SPEED * (g.player.hero.stats.speed || 1) * g.move;
// How often a confused foe's touch hurts the monsters about it, in seconds.
export const CONFUSE_TOUCH = 0.5;
// The sparks a foe gives off while it burns or sickens (Enemy.addDot).
const DOT_SPARKS = { fire: [PC.o, PC.y], poison: [PC.l, PC.L], bleed: [PC.r, PC.R] };
const DOT_KINDS = ['fire', 'poison', 'bleed'];
const newDot = () => ({ t: 0, dps: 0, tick: 0, w: null });
// The strongest damage over time burning: its kind ('fire' when none).
function strongestDot(D) {
  let k = 'fire', best = -1;
  for (let i = 0; i < DOT_KINDS.length; i++) {
    const d = D[DOT_KINDS[i]];
    if (d.t > 0 && d.dps > best) {
      best = d.dps;
      k = DOT_KINDS[i];
    }
  }
  return k;
}
// The dust a monster throws up rising out of the ground (def.rise) and on a charge (charger): the
// ground's own where the world gives one (riseDust, chargeDust: a Survival map's, 28 October 2026;
// sand on the dunes, snow on the Frostfell), else the forest's dirt and its grey.
const RISE_DUST = [PC.b, PC.m, PC.a], CHARGE_DUST = [PC.N];
// What charger() and caster() return: a heading and a share of the monster's own speed. The one
// triple is reused by the next call, so it is read at once (Enemy.update), never kept.
const AIM = [0, 0, 0];
function aim(x, y, k) {
  AIM[0] = x;
  AIM[1] = y;
  AIM[2] = k;
  return AIM;
}
// The spot a fleeing thief makes for this frame (Enemy.update), reused likewise.
const AWAY = { x: 0, y: 0 };
// The grid's answer for blowInto and confusedTouch, reused likewise: both run only from a foe's own
// update, never from anything the blows they strike set off, so neither finds it refilled mid-loop.
const NEAR = [];
let nextId = 1;

// The night edge: the owner's "monsters more visible against the night". Out in the dark the
// lighting darkens a monster to the ambient light, a dark one down to the ground's own shade.
// So after the lighting each is drawn again unlit over its lit self (drawNightEdge), at alpha
// nightFloor(ambient): enough that it shows no darker than `floor` of its own colours (lit, it
// is at the ambient's brightness M; with f of the rest unlit, M + f·(1 − M) = floor), none once
// the light is that bright (dawn). With it, 1 px outside its ink outline, a ring of `ring` at
// `ringA` of that alpha, a light edge parting it from the ground. Within `near` px of the hero,
// whose own light shows it, it fades out to `hole` of it at him: no further, as his light shows a
// monster only in its plain colours, so one fading out altogether was the dullest on the screen
// as it came at him (the 22 November 2026 review). Bosses and crypt lords have a light and rim of
// their own and get none, nor do boxes; champions keep their gold edge, their ink outside it and
// no ring round that; the Necromancer's allies are ringed in `allyRing`.
// The owner's (20 October 2026) "Make the monsters brighter because they are not visible": the
// layer is drawn in their own colours lifted (nightLift: `lift` and `gamma` as the sprite tuner's
// sliders, art/tune.js shade), the darkest the most, their hues kept and their ink outline left
// dark, and the floor is higher (0.75 before, so a dark monster sank to three quarters of colours
// already dark); 0.95 still leaves dawn's light alone. The ring stays as faint as it was: not a
// brighter edge, a brighter monster. With the layer drawn stronger it is a smaller share of it
// (`ringA` 0.3, 0.6 before), so no more of it shows than did, at dusk a hair more.
// Then (22 October 2026) "brighter, but like with contrast brighter, not just whiter, but more like
// shiny and easy to see and stand out": their colours saturated (`sat`) and pulled apart (`contrast`),
// on top of the lift (gamma 30 before), so they glow in their own hues instead of paling.
// Then (27 October 2026) "they have to have a ever so slight glow so that the user can easily spot
// them": the ring is a little stronger (`ringA` 0.4, 0.3 before) and a fainter pixel goes round it
// (`haloA`), corners and all, so the edge fades out as a soft glow; and by night the vignette
// darkens the scene under this layer, not over it (Game.draw), so a monster near the edge of the
// screen is no darker for it than one by the hero.
// Swift starts at the unupgraded Knight's pace. Each other class is another tenth slower.
// Individual kinds adjust that pace: a bat gains speed to close faster while weaving, and a
// cultist walks a tenth slower. Nightmare boosts all four classes. Bosses, crypt lords, thieves
// and props use their own speeds.
const KNIGHT_PACE = BASE_SPEED * HEROES.knight.stats.speed;
const SWIFTNESS = UPGRADES.find((u) => u.id === 'swiftness');
export const PACE_CLASS = { swift: 1, quick: 0.9, steady: 0.8, slow: 0.7 };
export const PACE_OF = {
  bat: 'swift', rat: 'swift', imp: 'swift', hellhound: 'swift',
  wolf: 'quick', spider: 'quick', goblin: 'quick', slimelet: 'quick',
  skeleton: 'steady', ghost: 'steady', deathknight: 'steady', slime: 'steady', skeletonarcher: 'steady', skeletonmage: 'steady', eanasir: 'steady',
  zombie: 'slow', ogre: 'slow', orc: 'slow', cultist: 'slow',
  // The pressure kinds (game/pressure.js).
  gemeater: 'quick', shieldbearer: 'steady', bloater: 'slow', shaman: 'slow',
};
// The new maps' kinds walk in the class of the Darkwood kind each stands for (data/enemies.js
// STANDS_FOR; 28 October 2026): a Carrion Scarab as a rat, a Yeti as an Orc Brute.
for (const [id, kind] of Object.entries(STANDS_FOR)) if (PACE_OF[kind]) PACE_OF[id] = PACE_OF[kind];
export const NIGHTMARE_PACE = 1.05 * (1 + 0.05 * SWIFTNESS.max);
const isPaced = (def, o = {}) => !(def.boss || def.prop || o.lord || def.ai === 'flee' || def.ai === 'static' || !def.spd);
// A horde monster's speed in px/s on Normal and Veteran (its class's), or its own for the rest.
export function hordePace(type, o = {}) {
  const def = ENEMIES[type];
  if (!isPaced(def, o) || !PACE_OF[type]) return def.spd;
  return KNIGHT_PACE * PACE_CLASS[PACE_OF[type]] * (def.paceMul ?? 1);
}

export const NIGHT_EDGE = { floor: 0.95, lift: 90, gamma: 20, sat: 40, contrast: 25, ring: '#8b9bb4', allyRing: '#63c74d', ringA: 0.4, haloA: 0.16, near: 60, hole: 0.5 };

// A flyer is drawn up off the ground, bobbing a little (draw, body).
export const HOVER = { up: 6, bob: 2 };
// How long a crypt's lord comes round to the hero once two of its shots in a row broke on a wall (caster).
export const LORD_CLOSE = 1.5;

// What a boss sheet without poses.rest plays through a warned fan's wind (frameIndex), by sprite:
// Azgaroth's wings swept low and wide, the downstroke before his volley's up-throw (the tail of his
// meteor's gather, poses.meteor), so he gathers and then throws (the 22 November 2026 review).
export const FAN_GATHER = { demonlord: [9, 10, 11] };

// Drawing and collision share the same squash/stretch. One scratch pair,
// consumed immediately, so body queries in the projectile hot path allocate nothing.
const DRAW_SCALE = [1, 1];
const FLASH_BOUNDS = [[1, 1], [1.12, 0.9]];
// A squash (a hopper's landing, a Gem Eater's gulp) widens and flattens it, a flash or not.
const SQUASH_BOUNDS = [...FLASH_BOUNDS, [1.25, 0.8], [1.4, 0.72]];
const HOP_BOUNDS = SQUASH_BOUNDS.flatMap(([x, y]) => [[x, y], [x * 0.92, y * 1.12]]);
function renderScale(e, stretchOnHit = true) {
  let sx = e.drawScale, sy = e.drawScale;
  if (stretchOnHit && e.flash > 0) { sx *= 1.12; sy *= 0.9; }
  if (e.squash > 0) { sx *= 1 + e.squash * 0.25; sy *= 1 - e.squash * 0.2; }
  if (e.def.ai === 'hopper' && (e.life * 1.25 + e.wob) % 1 < 0.42) { sy *= 1.12; sx *= 0.92; }
  DRAW_SCALE[0] = sx;
  DRAW_SCALE[1] = sy;
  return DRAW_SCALE;
}

// A sealed guardian (dungeon.js) is iced over, the owner's (27 October 2026) "let it look like its
// being defrosted": the frozen tint (TINTS.frozen, a frozen foe's) over it at `most` while its seal
// holds whole, thinning to `least` as the seal breaks (thaw), when the last of it bursts off
// (Dungeon.thawBurst). Its outline burns in `rim` for as much as the ice is on it, its own colour
// coming back as it thaws, and a cold sheen at `sheen` of the ice glows round it; its ward glows at
// `ward`, fading to `wardLeast` of that as the seal breaks.
export const FROST = { most: 1, least: 0.3, rim: '#9ee7ff', sheen: 0.2, ward: 0.5, wardLeast: 0.3 };

export class Enemy {
  constructor() {
    this.hitT = new Float32Array(N_SRC);
    // Where it was last drawn, [X, Y, w, h, flip (1 or 0)]: one array for its whole life, which
    // _rect points at once it has been drawn (draw, drawEmissive).
    this._r = [0, 0, 0, 0, 0];
    // Its body as drawn, [x0, y0, x1, y1] in the world (body), and how far of it to each side of
    // its feet (hr) and anywhere from them (reach) any frame is drawn (init; hitbox.js).
    this._box = [0, 0, 0, 0];
    this.hr = 0;
    this.reach = 0;
    // Its shadow and the width it was made for (drawShadow).
    this._sh = null;
    this._shW = 0;
    // What other code stores on a foe, there from the start so that every foe has one shape
    // (hidden class) and the hot code reading them stays fast. Unset, as they would be absent.
    this._rect = undefined; // draw
    this._bob = undefined; // draw
    this._look = -1; // draw: its night look (NIGHT_LOOKS), -1 for none
    this._img = null; // draw: the picture it was drawn as
    this._flashA = 0; // draw: how strongly a white flash is over it (1 white; FLASH_HIT_SOFT, BOSS_FLASH.wash, WIND_FLASH faint)
    this._whiteAt = -1; // draw: its clock (life) at a boss's or lord's last whole white frame (BOSS_FLASH)
    this._vis = 0; // draw: of a foe rising from the ground, how many of its frame's rows show
    this._ring = null; // draw: a champion's ink round its gold edge, as drawn round _rect
    this._fi = 0; // draw: the frame it was drawn in this frame (frameIndex), for drawEmissive and the night layer
    this._trailX = 0; // draw: a Swift champion's afterimages' point, and its clock then (drawTrail)
    this._trailY = 0;
    this._trailT = 0;
    this.tellAt = -9; // its life when its champion's affix last showed (Game.hitEnemy's Stoneskin ring, Game.feed)
    this.killOver = 0; // Game.hitEnemy: the killing blow's share of its health, and whether it was a crit (Game.deathFx)
    this.killCrit = false;
    this.wallShots = 0; // a lord's shots in a row a wall took (EnemyShot), and its time coming round to him (caster: LORD_CLOSE)
    this.closeT = 0;
    this._cell = undefined; // grid.js
    this._shown = undefined; // hud.js, a boss's health shown
    this._mTick = undefined; // minions.js
    this._mOn = undefined;
    this.shatterOnDeath = undefined; // Game.hitEnemy
    // Damage over time (addDot), a slot for each kind so that one never puts out another (G1, 21
    // November 2026: Ember Heart's burn put out Miasma's poison): how long each lasts yet, its
    // damage a second, the time to its next blow and the weapon it counts for.
    this.dots = { fire: newDot(), poison: newDot(), bleed: newDot() };
    this.reactT = 0; // reactions.js: when it may react (Scald, Combust) again, on the game's clock
    this.sealed = undefined; // dungeon.js, a guardian
    this.thaw = undefined; // dungeon.js, a sealed guardian: how far its seal is broken (0-1)
  }

  init(g, type, x, y, o = {}) {
    const def = ENEMIES[type];
    this.g = g;
    this.type = type;
    this.def = def;
    this.id = nextId++;
    this.spr = SPR[def.sprite];
    this.x = x;
    this.y = y;
    this.kx = 0;
    this.ky = 0;
    this.elite = !!o.elite;
    this.boss = !!def.boss;
    this.prop = !!def.prop;
    this.r = def.r * (this.elite ? 1.3 : 1);
    this.resize(o.scale ?? (def.scale || 1) * (this.elite ? 1.35 : 1));
    this.maxHp = this.hp = Math.max(1, def.hp * (o.hpMul ?? 1));
    this.spd = hordePace(type, o) * (o.spdMul ?? 1);
    this.paced = isPaced(def, o) && !!PACE_OF[type]; // one of the horde, walking its class's speed (hordePace)
    this.fleeing = true; // a thief runs from the start (THIEF)
    this.turnT = 0;
    this.wanderA = 0;
    this.dmg = def.dmg * (o.dmgMul ?? 1);
    // The difficulty's horde experience (difficulty.js xp; Spawner), kept so a slime's slimelets pay
    // as it does (Game.killEnemy's split; 27 October 2026: on Normal a horde slime paid 12 and its
    // slimelets 1 each).
    this.xpMul = o.xpMul ?? 1;
    this.xp = def.xp * this.xpMul;
    this.face = Math.random() < 0.5 ? -1 : 1;
    this.anim = rand(10);
    this.flash = 0;
    this._whiteAt = -1; // a body back from the pool brings no white frame's stamp (BOSS_FLASH)
    this.dead = false;
    this.slowT = 0;
    this.slowF = 0;
    this.freezeT = 0;
    this.shatterOnDeath = false; // Frozen Heart's mark (Game.hitEnemy): a body back from the pool brings none with it
    // Nor a killing blow's, an affix's last tell, a lord's walls or a trail of its last life.
    this.killOver = 0;
    this.killCrit = false;
    this.wallShots = 0;
    this.closeT = 0;
    this.tellAt = -9;
    this._trailX = x;
    this._trailY = y;
    this._trailT = 0;
    // Branded by Smite (Game.hitEnemy: every blow does brandK more while brandT lasts) and held
    // by roots (rootT: it can't move, though it still strikes what touches it and still shoots);
    // stunned (stunT, Sanctum's: held, and what touches it is not struck).
    this.brandT = 0;
    this.brandK = 0;
    this.rootT = 0;
    this.stunT = 0;
    // Confused (confuse): it wanders any way, its touch hurts other monsters (confuseDmg a touch,
    // for confuseW) and the hero not at all. Cursed (curse): while curseT lasts it records the damage
    // it takes (curseRec); when it ends it takes curseShare of that again as one blow, for curseW.
    this.confuseT = 0;
    this.confuseDmg = 0;
    this.confuseW = null;
    this.confuseA = 0;
    this.confuseTurn = 0;
    this.confuseHit = 0;
    // Asleep in a fae-sown circle (the Bloomvale's thread, game/fae.js, 29 October 2026): no step, no
    // bite, no shot, no charge while lullT lasts; blows still land. Only the Court sets it.
    this.lullT = 0;
    this.curseT = 0;
    this.curseRec = 0;
    this.curseShare = 0;
    this.curseW = null;
    this.holdT = 0;
    this.holdCd = 0;
    for (let i = 0; i < DOT_KINDS.length; i++) {
      const d = this.dots[DOT_KINDS[i]];
      d.t = d.dps = d.tick = 0;
      d.w = null;
    }
    this.reactT = 0;
    this.bleedBy = -1; // which of a weapon's hooks last opened a bleed on it (hook: two at once cut double)
    this.fearT = 0; // afraid (scare): runs from the hero for this long
    this.blowT = 0; // blown back (blow): how long it flies yet, striking foes it meets
    this.blowId = 0; // the blast that blew it, and the last blast whose collision hurt it
    this.blowHit = 0;
    this.blowDmg = 0;
    this.blowW = null;
    this.state = 'move';
    this.stateT = 0;
    this.cdT = rand(1, 2.5);
    this.cd2 = rand(4, 7);
    this.cd3 = rand(8, 12);
    if (def.ai === 'eanasir') {
      this.cdT = 0.5;
      this.cd2 = 0.8;
      this.cd3 = 3.5;
    }
    this.dirX = 0;
    this.dirY = 0;
    this.lockX = 0;
    this.lockY = 0;
    this.lockT = o.lockT || 0;
    if (o.lock) {
      this.lockX = o.lock[0];
      this.lockY = o.lock[1];
    }
    this.spawnMax = this.spawnT = o.instant ? 0 : def.rise ? 0.75 : 0.25;
    this.hitT.fill(0);
    this.name = o.name || null;
    this.mod = o.mod || null;
    this.vampiric = this.mod && this.mod.id === 'vampiric';
    this.wob = rand(TAU);
    this.life = 0;
    this._num = null;
    this.alpha = def.alpha || 1;
    this.squash = 0;
    this.sleeping = !!o.sleeping; // dungeon guardians wait for you
    // A floor's guardian is sealed once spawned (Dungeon.populate); one back from the pool is not.
    this.sealed = false;
    this.thaw = 0;
    this.burnT = 0; // how long the sunrise has burned it (Game.burnBoss)
    this.lord = !!o.lord; // one of a crypt's named bosses, each asleep in a room of its own
    this.lordEnraged = false;
    this.volleyAim = 0;
    this.volleyCount = 1;
    this.volleyWind = 0;
    this.counterUntil = 0;
    this.counterReady = false;
    this.dormant = !!o.dormant; // a crypt's sleeping pack, until the hero comes near
    this.summoned = !!o.summoned; // called up round the hero by a boss (Game.summonRing)
    this.risen = !!o.risen; // risen once more under the Oath of the Restless (Game.killEnemy): not again
    this.hasteT = 0; // rallied by a Shaman (game/pressure.js): hasteK times its pace while it lasts
    this.hasteK = 1;
    this.ate = 0; // a Gem Eater's: the soul gems' worth it has eaten, given back as it falls
    this.fierce = false; // a boss under the Oath of Kings (Game.spawnBoss): his fiercest from the first
    this.steady = !!o.steady; // the steady horde's (Spawner.update): let go when left far behind (Game.relocate)
    // Whether it knows where the hero is. In a crypt one doesn't until it has seen him or been
    // hit (update); what is sent at him (o.aware: a ring, a swarm, a pack), a boss, one that
    // wakes by its own rule (sleeping) and the thief always do. In the forest and on a Dungeon Run
    // floor every one does.
    this.aware = !!(o.aware || def.boss || o.sleeping || def.ai === 'flee');
    this.lookT = 0;
    this.pack = o.pack || 0;
    this.phase = 0;
    this.pose = null; // a boss's pose as it strikes (game/bosses.js), from life = poseAt
    this.poseAt = 0;
    this.poseWarn = 0; // and a warned blow's release in it, its wind-up poseK times slower (boss-animation.js poseClock)
    this.poseK = 1;
    this.speech = null;
    this.shake = 0;
    // A boss fights as his kit's (data/enemies.js kit: a new map's boss with a night boss's attacks).
    this.ai = def.ai === 'eanasir' ? merchantAI : this.boss ? bossAI(def, type) : def.ai === 'shaman' ? shamanAI : def.ai === 'gemeater' ? gemEaterAI : null;
    this.data = {};
    if (this.mod && this.mod.id === 'swift') this.spd *= 1.45;
    if (this.mod && this.mod.id === 'brutal') this.dmg *= 1.5;
    // A thief's chest, rolled as it comes (THIEF_LOOT), last so nothing else here draws other dice.
    this.chest = def.ai === 'flee' && chance(THIEF_LOOT.chest);
    return this;
  }

  // Its size: its scale and all that goes by it, the size it is drawn (drawScale), how far of it to
  // each side of its feet (hr) and anywhere from them (reach) it can be struck, and its height (h);
  // its touch (r) is its own. Set as it comes (init), and anew as a Gem Eater swells (pressure.js).
  resize(scale) {
    const def = this.def, spr = this.spr;
    this.scale = scale;
    // scale remains the established AI/effect scale. Art coordinates, including
    // body/anchor/below, are source pixels and use their authored density.
    this.drawScale = scale / (spr.hires || 1);
    // A boss's width on the ground is its body's (spr.body), not the reach of its swings.
    const ext = spriteExtent(spr), hover = def.fly ? HOVER.up + HOVER.bob : 0;
    this.hr = Math.max(this.r, (spr.body ? spr.body[0] / 2 : ext.side) * this.drawScale + 1);
    // Only hoppers and Gem Eaters squash. Bound the actual paired scales (a flash widens but
    // shortens), so ordinary tall foes do not unnecessarily enter grid.big.
    const bounds = def.ai === 'hopper' ? HOP_BOUNDS : def.ai === 'gemeater' ? SQUASH_BOUNDS : FLASH_BOUNDS;
    let reach = 0;
    for (let i = 0; i < bounds.length; i++) {
      const sx = bounds[i][0], sy = bounds[i][1];
      reach = Math.max(reach, Math.hypot(ext.side * this.drawScale * sx, ext.up * this.drawScale * sy + hover));
    }
    this.reach = reach + 2;
    this.h = (spr.body ? spr.body[1] : spr.h) * this.drawScale;
  }

  update(dt) {
    const g = this.g, p = g.player, def = this.def;
    this.life += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 5);
    // A prop does nothing but fade in, a forest site's (Game.spawnProp) as it comes in view.
    if (this.prop) {
      if (this.spawnT > 0) this.spawnT = Math.max(0, this.spawnT - dt);
      return;
    }

    // Frozen and slowed wear off whatever the foe is doing, asleep or not: a Frost Rune taken
    // while a pack sleeps in a crypt's next room would otherwise hold it frozen until it woke.
    if (this.slowT > 0) {
      this.slowT -= dt;
      if (this.slowT <= 0) this.slowF = 0;
    }
    if (this.freezeT > 0) this.freezeT -= dt;
    if (this.brandT > 0) this.brandT -= dt;
    if (this.rootT > 0) this.rootT -= dt;
    if (this.stunT > 0) this.stunT -= dt;
    if (this.confuseT > 0) this.confuseT -= dt;
    if (this.fearT > 0) this.fearT -= dt;
    if (this.lullT > 0) this.lullT -= dt;

    if (this.spawnT > 0) {
      this.spawnT -= dt;
      if (def.rise && Math.random() < 30 * dt) {
        g.particles.emit(this.x + rand(-5, 5), this.y, 0, rand(-15, 15), rand(-5, 5), rand(20, 50), 0.45, 1, pick(g.world.riseDust || RISE_DUST), P.GROUND | P.FADE, 2, 220);
      }
      return;
    }

    if (this.sleeping) {
      this.anim += dt * 0.5;
      return;
    }
    if (this.dormant) {
      this.anim += dt * 0.5;
      if ((p.x - this.x) ** 2 + (p.y - this.y) ** 2 > 120 * 120 || !g.world.lineOfSight(this.x, this.y, p.x, p.y)) return;
      g.wakePack(this);
    }

    // A curse ends: one blow of its share of all that was dealt under it. The recording already holds
    // all the blows' strength (the hero's might, crits, brand, his rage...), so it lands as it is
    // (hitEnemy's o.raw; 27 October 2026).
    if (this.curseT > 0) {
      this.curseT -= dt;
      if (this.curseT <= 0) {
        const rec = this.curseRec * this.curseShare;
        this.curseRec = 0;
        g.particles.burst(this.x, this.y - this.h * 0.5, 6, 6, [PC.P, PC.p, PC.i], 50, 0.5, 1, P.GLOW | P.FADE, {});
        // Bursting on those about it first (Game.hexBurst), then its own blow.
        g.hexBurst?.(this, rec, this.curseW);
        if (rec >= 1) g.hitEnemy(this, rec, { w: this.curseW, type: 'dark', kb: 0, noCrit: true, raw: true });
        if (this.dead) return;
      }
    }

    // Damage over time, each kind's in turn; its sparks one roll a frame however many burn, in the
    // strongest's colours, as when there was only the one.
    let burning = false;
    for (let i = 0; i < DOT_KINDS.length; i++) {
      const d = this.dots[DOT_KINDS[i]];
      if (d.t <= 0) continue;
      burning = true;
      d.t -= dt;
      d.tick -= dt;
      if (d.tick <= 0) {
        d.tick = 0.5;
        g.hitEnemy(this, d.dps * 0.5, { type: DOT_KINDS[i], kb: 0, noCrit: true, tick: true, w: d.w });
        if (this.dead) return;
      }
    }
    if (burning && Math.random() < 18 * dt) g.particles.emit(this.x + rand(-3, 3), this.y - rand(2, 10), 0, 0, 0, rand(15, 30), 0.35, 1, pick(DOT_SPARKS[this.dotType]), P.GLOW | P.FADE, 0);

    // In a crypt (world.vision) a monster that hasn't seen the hero doesn't know where he is:
    // it strolls about (Dungeon.wander) and looks out for him (Dungeon.sees). Once it has seen
    // him, or been hit, it follows him, round corners too (the user's "follow the hero on
    // vision"). Out in the forest and on a Dungeon Run floor every monster knows.
    let unaware = false;
    if (!this.aware) {
      if (!g.world.vision) this.aware = true;
      else if ((this.lookT -= dt) <= 0) {
        this.lookT = rand(0.15, 0.3);
        this.aware = g.world.sees(this, p);
      }
      unaware = !this.aware;
    }

    // The horde walks its class's speed (hordePace), a Nightmare's faster; the rest scale by the difficulty.
    // Crypt lords instead chase at 90% of the fresh Knight's pace, independent of upgrades.
    // All use the run's walking clock (moveFor); ordinary foes also apply foePace.
    let sp = this.lord ? KNIGHT_PACE * CRYPT_LORD.pace * g.move
      : (this.paced ? this.spd * (g.nightmare ? NIGHTMARE_PACE : 1) : this.spd * g.diff.speed) * g.move * (g.diff.foePace ?? 1);
    if (this.slowT > 0) sp *= 1 - this.slowF;
    if (this.hasteT > 0) {
      this.hasteT -= dt;
      sp *= this.hasteK;
    }
    if (this.freezeT > 0 || this.rootT > 0 || this.lullT > 0) sp = 0;
    if (this.holdCd > 0) this.holdCd -= dt;
    if (this.holdT > 0) {
      this.holdT -= dt;
      sp = 0;
    }
    // On a Dungeon Run floor it comes through walls, pillars and lava, slower while its feet are in
    // one (WALL_PACE), whatever its heading; a flier goes over them and a Wraith through them anywhere,
    // at their own pace.
    if (g.world.throughWalls && !def.fly && def.ai !== 'phaser' && !g.world.free(this.x, this.y)) sp *= WALL_PACE;
    // On a Survival map's own ground (game/topology, 28 October 2026) a walker crosses the mountains,
    // the cliffs, the lava and the void as the Dungeon Run's horde comes through walls: slower
    // (WALL_PACE), held by none of it (the owner's rule: monsters bump into nothing). A flier and a
    // Wraith go over at their own pace; quicksand and ice slow no monster. The Forest's slows answers
    // false at once without a topology, so the Darkwood's horde walks as it always did.
    else if (g.world.slows && !def.fly && def.ai !== 'phaser' && g.world.slows(this.x, this.y)) sp *= WALL_PACE;

    let dx = 0, dy = 0;
    if (this.lockT > 0) {
      // Swarm streams keep their forced heading ahead of fear/confusion by design.
      // Those statuses can steer the foe only after its crossing lock expires.
      this.lockT -= dt;
      dx = this.lockX;
      dy = this.lockY;
    } else if (this.lullT > 0) {
      // Asleep in a fae-sown circle (the Bloomvale's thread, game/fae.js, 29 October 2026): no heading,
      // no shot, no charge; its pace is 0 above and it bites no one (the contact test below).
    } else if (this.fearT > 0) {
      // Afraid: after any forced swarm crossing, it runs straight from the hero.
      const l = Math.hypot(this.x - p.x, this.y - p.y) || 1;
      AWAY.x = this.x + ((this.x - p.x) / l) * 60;
      AWAY.y = this.y + ((this.y - p.y) / l) * 60;
      const d = g.world.steer(this, AWAY);
      dx = d[0];
      dy = d[1];
    } else if (unaware) {
      // Neither chasing nor shooting nor charging at a hero it hasn't seen.
      const d = g.world.wander(this, dt);
      dx = d[0];
      dy = d[1];
      sp *= STROLL;
    } else if (this.confuseT > 0) {
      // Confused: a way of its own, a new one now and then, at a stroll.
      this.confuseTurn -= dt;
      if (this.confuseTurn <= 0) {
        this.confuseTurn = rand(0.4, 0.9);
        this.confuseA = rand(TAU);
      }
      dx = Math.cos(this.confuseA);
      dy = Math.sin(this.confuseA);
      sp *= 0.8;
      this.confusedTouch(dt);
    } else if (this.ai) {
      const r = this.ai(this, dt, sp);
      dx = r[0];
      dy = r[1];
      sp *= r[2];
    } else {
      switch (def.ai) {
        case 'walker': {
          const d = g.world.steer(this, p);
          dx = d[0];
          dy = d[1];
          break;
        }
        case 'flyer': {
          const d = g.world.steer(this, p, true);
          const w = Math.sin(this.life * 4 + this.wob) * 0.7;
          dx = d[0] - d[1] * w;
          dy = d[1] + d[0] * w;
          const l = Math.hypot(dx, dy) || 1;
          dx /= l;
          dy /= l;
          break;
        }
        case 'hopper': {
          const d = g.world.steer(this, p);
          const ph = (this.life * 1.25 + this.wob) % 1;
          dx = d[0];
          dy = d[1];
          sp *= ph < 0.42 ? 2.3 : 0.08;
          if (ph < 0.42 && ph + dt * 1.25 >= 0.42) this.squash = 1;
          break;
        }
        case 'skitter': {
          const d = g.world.steer(this, p);
          this.stateT -= dt;
          if (this.stateT <= 0) {
            this.stateT = rand(0.25, 0.6);
            this.data.off = rand(-1, 1);
          }
          const o = this.data.off || 0;
          dx = d[0] - d[1] * o;
          dy = d[1] + d[0] * o;
          const l = Math.hypot(dx, dy) || 1;
          dx /= l;
          dy /= l;
          break;
        }
        case 'phaser': {
          const l = Math.hypot(p.x - this.x, p.y - this.y) || 1;
          dx = (p.x - this.x) / l;
          dy = (p.y - this.y) / l;
          this.alpha = (def.alpha || 0.8) * (0.75 + 0.25 * Math.sin(this.life * 3 + this.wob));
          break;
        }
        // Both return a heading and a share of the monster's own speed.
        case 'charger':
        case 'caster': {
          const r = def.ai === 'charger' ? this.charger(dt) : this.caster(dt);
          dx = r[0];
          dy = r[1];
          sp *= r[2];
          break;
        }
        case 'flee': {
          const l = Math.hypot(this.x - p.x, this.y - p.y) || 1;
          if (l < THIEF.near) this.fleeing = true;
          else if (l > THIEF.safe) this.fleeing = false;
          if (this.fleeing) {
            AWAY.x = this.x + ((this.x - p.x) / l) * 60;
            AWAY.y = this.y + ((this.y - p.y) / l) * 60;
          } else {
            // Far enough: a stroll, a new way now and then.
            this.turnT = (this.turnT ?? 0) - dt;
            if (this.turnT <= 0) {
              this.turnT = rand(...THIEF.turn);
              this.wanderA = rand(TAU);
            }
            AWAY.x = this.x + Math.cos(this.wanderA) * 60;
            AWAY.y = this.y + Math.sin(this.wanderA) * 60;
          }
          const d = g.world.steer(this, AWAY);
          dx = d[0];
          dy = d[1];
          // Its own speed, slows and holds as they are, made the share of the hero's pace it runs or walks at.
          sp *= ((this.fleeing ? THIEF.run : THIEF.walk) * heroPace(g)) / Math.max(1, this.spd * g.diff.speed * g.move);
          if (Math.random() < 12 * dt) g.particles.emit(this.x + rand(-4, 4), this.y - rand(4, 12), 0, 0, 0, rand(5, 15), 0.6, 1, PC.Y, P.GLOW | P.FADE, 0);
          if (this.life > THIEF.time) {
            g.escape(this);
            return;
          }
          break;
        }
        default:
          break;
      }
    }

    this.dirX = dx;
    this.dirY = dy;
    this.x += (dx * sp + this.kx) * dt;
    this.y += (dy * sp + this.ky) * dt;
    const kd = Math.exp(-9 * dt);
    this.kx *= kd;
    this.ky *= kd;
    if (this.walled) g.world.collide(this);
    if (this.blowT > 0) {
      this.blowInto(dt);
      // Struck by its own collision, it may have died of it: a dead foe bites no one.
      if (this.dead) return;
    }
    // It faces the way it goes (facing.js); held, frozen or winding up, it isn't going anywhere.
    if (sp > 0) this.face = faceAlong(this.face, dx, dy);
    this.anim += dt * def.anim * (sp > 1 ? 1 : 0.25);

    // Contact damage.
    if (this.dmg > 0 && this.freezeT <= 0 && this.stunT <= 0 && this.confuseT <= 0 && this.lullT <= 0 && !(this.counterUntil > g.clock)) {
      const rr = this.r + p.r;
      if ((p.x - this.x) ** 2 + (p.y - this.y) ** 2 < rr * rr) {
        // It costs the hero health only: no blow, a boss's included, shoves him (Player.update).
        p.hurt(this.dmg * (this.boss ? (1 + (g.dmgScale - 1) * 0.6) * g.bossPower : g.dmgScale) * (this.state === 'dash' ? 1.4 : 1), this);
      }
    }
  }

  // Damage over time: dps for t seconds, a blow every half second ('fire', 'poison' or 'bleed',
  // which its numbers and sparks show), counting for weapon w. Each kind has its own slot (dots):
  // in it a stronger one takes over a weaker, and any keeps it going at least t seconds more.
  addDot(type, dps, t, w = null) {
    if (this.dead || this.prop || dps <= 0) return;
    const d = this.dots[type] || this.dots.fire;
    if (d.t <= 0) d.tick = 0.5;
    if (d.t <= 0 || dps >= d.dps) {
      d.dps = dps;
      d.w = w;
    }
    d.t = Math.max(d.t, t);
  }

  // The damage over time as one, for what asks of it so (tests, the hook's twin cut): how long the
  // longest lasts, and the strongest's kind, damage and weapon.
  get dotT() {
    const D = this.dots;
    return Math.max(D.fire.t, D.poison.t, D.bleed.t);
  }
  get dotType() {
    return strongestDot(this.dots);
  }
  get dotDps() {
    return this.dots[strongestDot(this.dots)].dps;
  }
  get dotW() {
    return this.dots[strongestDot(this.dots)].w;
  }

  // The horde alone is shoved, scared or dragged about: never a boss, a crypt's lord, a champion,
  // a prop, a sealed guardian or one still asleep.
  // The Gilded Thief keeps his own pace (THIEF: the owner's, he runs and strolls as set): no gust,
  // pull or fright moves him (22 October 2026: "the thief now seems to jump").
  get movable() {
    return !(this.dead || this.boss || this.lord || this.elite || this.prop || this.sealed || this.sleeping || this.dormant || this.spawnT > 0 || this.def.ai === 'flee');
  }

  // Whether walls hold it (Dungeon.collide, Game.separate): a walker's do in a crypt, and the Gilded
  // Thief's anywhere (fled into a wall it couldn't be caught: the owner's rule that he can always
  // catch it). A flier goes over them and a Wraith (ai 'phaser') through them anywhere, and on a
  // Dungeon Run floor every other monster comes straight through them (Dungeon.throughWalls),
  // slower while in one (WALL_PACE).
  get walled() {
    const d = this.def;
    return !d.fly && d.ai !== 'phaser' && (!this.g.world.throughWalls || d.ai === 'flee');
  }

  // Afraid for t seconds (it runs from the hero); false for one that shrugs it off.
  scare(t) {
    if (!this.movable) return false;
    this.fearT = Math.max(this.fearT, t);
    this.interrupt();
    return true;
  }

  // A charge or a shot being wound up, or a charge under way, is dropped, and the charger's shake
  // with it: fear, confusion and the fae lull take the foe out of its own AI (Enemy.update), so a
  // wind-up left standing would flicker its tell the whole while and then fire along a stale aim.
  // Once it is itself again it winds up anew, aimed afresh. ('skitter' keeps its stateT: its
  // re-aim clock runs in 'move'.)
  interrupt() {
    if (this.state === 'wind' || this.state === 'dash') {
      this.state = 'move';
      this.stateT = 0;
    }
    this.shake = 0;
  }

  // Blown from (fromX, fromY) away at speed v (px/s; it slides about v/9 px, Enemy.update's drag)
  // by blast `id` of weapon w; in flight it strikes any foe it meets for dmg, and is struck for it
  // too, once each per blast (blowInto). False for one too strong to move.
  blow(fromX, fromY, v, id, w, dmg) {
    if (!this.movable) return false;
    const l = Math.hypot(this.x - fromX, this.y - fromY) || 1;
    this.kx = ((this.x - fromX) / l) * v;
    this.ky = ((this.y - fromY) / l) * v;
    this.blowT = 0.4;
    this.blowId = id;
    this.blowW = w;
    this.blowDmg = dmg;
    return true;
  }

  // In flight (blow): the first foe it meets takes a hit, and so does it. Foes bump into nothing
  // else; this is the one collision, and only while blown.
  blowInto(dt) {
    this.blowT -= dt;
    if (this.blowDmg <= 0 || this.blowHit === this.blowId) return;
    const g = this.g;
    for (const o of g.grid.query(this.x, this.y, this.r + 12, NEAR)) {
      if (o === this || o.dead || o.prop || o.blowHit === this.blowId) continue;
      if ((o.x - this.x) ** 2 + (o.y - this.y) ** 2 > (this.r + o.r) ** 2) continue;
      this.blowHit = o.blowHit = this.blowId;
      g.hitEnemy(o, this.blowDmg, { w: this.blowW, kb: 0, noCrit: true });
      if (!this.dead) g.hitEnemy(this, this.blowDmg, { w: this.blowW, kb: 0, noCrit: true });
      return;
    }
  }

  // Confused for t seconds (a regular foe only: no boss, crypt lord, champion or thief), whatever it
  // touches hurt for dmg, counting for weapon w.
  confuse(t, dmg, w = null) {
    if (this.dead || this.prop || this.boss || this.lord || this.elite || this.def.ai === 'flee') return false;
    this.interrupt();
    if (this.confuseT <= 0) {
      this.confuseA = rand(TAU);
      this.confuseTurn = 0;
      this.confuseHit = 0;
    }
    this.confuseT = Math.max(this.confuseT, t);
    this.confuseDmg = dmg;
    this.confuseW = w;
    return true;
  }

  // Cursed for t seconds: it records what it takes, and takes share of that again when it ends.
  curse(t, share, w = null) {
    if (this.dead || this.prop) return false;
    if (this.curseT <= 0) this.curseRec = 0;
    this.curseT = Math.max(this.curseT, t);
    this.curseShare = Math.max(this.curseShare, share);
    this.curseW = w;
    return true;
  }

  // A confused foe's touch (update): every CONFUSE_TOUCH seconds it hurts the monsters it overlaps.
  confusedTouch(dt) {
    this.confuseHit -= dt;
    if (this.confuseHit > 0 || this.confuseDmg <= 0) return;
    this.confuseHit = CONFUSE_TOUCH;
    const g = this.g;
    for (const o of g.grid.query(this.x, this.y, this.r + 14, NEAR)) {
      if (o === this || o.dead || o.prop || o.spawnT > 0.3) continue;
      const rr = this.r + o.r;
      if ((o.x - this.x) ** 2 + (o.y - this.y) ** 2 > rr * rr) continue;
      g.hitEnemy(o, this.confuseDmg, { w: this.confuseW, type: 'poison', kb: 0, noCrit: true });
      if (this.dead) return;
    }
  }

  // A champion taking a blow. A charge already under way carries on.
  stagger() {
    if (this.holdCd > 0 || this.state === 'dash') return;
    this.holdT = HOLD;
    this.holdCd = HOLD_EVERY;
  }

  charger(dt) {
    const g = this.g, p = g.player, c = this.def.charge;
    const dist = Math.hypot(p.x - this.x, p.y - this.y);
    this.cdT -= dt;
    switch (this.state) {
      case 'wind':
        this.stateT -= dt;
        this.shake = 1;
        if (this.stateT <= 0) {
          this.state = 'dash';
          this.stateT = c.dur;
          sfx('charge', { pan: clamp((this.x - p.x) / 200, -1, 1) });
        }
        return aim(this.lockX, this.lockY, 0);
      case 'dash': {
        this.stateT -= dt;
        this.shake = 0;
        // Of the ground's dust (CHARGE_DUST), picked by the same throw that lets a mote fly, so no
        // more dice are thrown than in the forest.
        const r = Math.random();
        if (r < 0.6) {
          const dust = g.world.chargeDust || CHARGE_DUST;
          g.particles.emit(this.x, this.y, 0, -this.lockX * 30, -this.lockY * 30, 5, 0.3, 1, dust[Math.floor(r * 10) % dust.length], P.FADE, 2);
        }
        if (this.stateT <= 0) {
          this.state = 'move';
          this.cdT = c.cd * rand(0.8, 1.2);
        }
        return aim(this.lockX, this.lockY, c.spd / Math.max(1, this.spd));
      }
      default: {
        const d = g.world.steer(this, p);
        if (this.cdT <= 0 && dist < c.range && dist > 20 && this.freezeT <= 0) {
          this.state = 'wind';
          this.stateT = c.wind;
          const l = dist || 1;
          this.lockX = (p.x - this.x) / l;
          this.lockY = (p.y - this.y) / l;
          this.face = faceAttack(this.face, false, this.lockX, this.lockY);
        }
        return aim(d[0], d[1], 1);
      }
    }
  }

  caster(dt) {
    // Frozen, it neither winds up nor looses a shot: a wind-up under way (and the red flash that
    // warns of it, hidden under the ice tint: draw) waits for the thaw, and its cooldown with it (27 October 2026).
    if (this.freezeT > 0) return aim(0, 0, 0);
    const g = this.g, p = g.player, s = this.def.shot;
    if (this.lord && !this.lordEnraged && this.hp <= this.maxHp * CRYPT_LORD.enrageAt) {
      this.lordEnraged = true;
      g.numbers.text(this.x, this.y - this.h - ENRAGED_UP, 'ENRAGED', 'fire');
    }
    const dx = p.x - this.x, dy = p.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    // The opening lasts through a step back into sword reach. Landing a counter
    // spends it immediately, but the lord still has to finish its recovery.
    if (this.counterUntil > g.clock) return aim(0, 0, 0);
    this.counterReady = false;
    this.cdT -= dt;
    if (this.state === 'wind') {
      this.stateT -= dt;
      if (this.stateT <= 0) {
        this.state = 'move';
        this.cdT = s.cd * rand(0.8, 1.2) * (this.lordEnraged ? CRYPT_LORD.cooldown : 1);
        const ang = this.lord ? this.volleyAim : Math.atan2(dy, dx);
        const arrows = this.lord ? this.volleyCount : 1;
        let missed = this.lord && !!g.inCrypt;
        for (let i = 0; i < arrows; i++) {
          const a = ang + (i - (arrows - 1) / 2) * CRYPT_LORD.spread;
          // Use the shot's origin and the actual collision width of each
          // lane. Standing between the three enraged shots counts too.
          const across = Math.abs(dx * Math.sin(a) - (dy + 2) * Math.cos(a));
          const ahead = dx * Math.cos(a) + (dy + 2) * Math.sin(a);
          const gap = ahead >= 0 ? across : Math.hypot(dx, dy + 2);
          if (gap <= p.r + (s.kind === 'cryptfireball' ? 4 : 3)) missed = false;
          const dmg = s.dmg * g.dmgScale * (this.lord ? CRYPT_LORD.damage : 1);
          g.eshots.push(new EnemyShot(g, this.x, this.y - 2, a, s.spd, dmg, s.kind, {
            by: shotName(this, s.kind), boss: bossOf(this), swept: this.lord,
            z: s.kind === 'cryptfireball' ? 18 : 8, // the mage casts from its raised hand
            shooter: this.lord ? this : null, // a lord's shot tells it when a wall took it (wallShots)
          }));
        }
        if (missed) {
          this.counterUntil = g.clock + LORD_COUNTER.recovery;
          this.counterReady = true;
        }
        sfx('enemyshot', { pan: clamp((this.x - p.x) / 200, -1, 1) });
      }
      return aim(0, 0, 0);
    }
    // On a Dungeon Run floor (throughWalls) one standing in the rock neither takes aim (its shot
    // would break on the rock it stands in: EnemyShot.update) nor counts as seeing him: sight is
    // sampled from 6 px along the line (Dungeon.lineOfSight), so one just inside a wall's face
    // would "see" him from there (27 October 2026).
    const open = !g.world.throughWalls || !g.world.solid(this.x, this.y);
    // A crypt's lord shoots only where its shot gets through, past a wall's corner too
    // (Dungeon.clearShot), and keeps its distance only then; with no way through, or its last two
    // shots broken on a wall (EnemyShot: wallShots), it comes round to him for LORD_CLOSE s before
    // it tries again (the review of 22 November 2026: a lord and a ranged hero stood off across a
    // corner, every shot of both dying on it). No dice in any of it.
    const W = g.world, lordShot = this.lord && !!W.clearShot;
    if (lordShot && this.wallShots >= 2) {
      this.wallShots = 0;
      this.closeT = LORD_CLOSE;
    }
    if (this.closeT > 0) {
      this.closeT -= dt;
      const d = W.steer(this, p);
      return aim(d[0], d[1], 1);
    }
    const ready = this.cdT <= 0 && dist < s.range && open;
    const sight = ready || (lordShot && dist < s.range * 0.6) ? (lordShot ? W.clearShot(this.x, this.y - 2, p.x, p.y) : W.lineOfSight(this.x, this.y, p.x, p.y)) : false;
    if (ready && sight) {
      this.state = 'wind';
      this.stateT = s.wind;
      if (this.lord) {
        this.volleyWind = this.stateT = openingTomb(g) ? LORD_COUNTER.openingWind : s.wind;
        this.volleyAim = Math.atan2(dy, dx);
        this.volleyCount = this.lordEnraged ? CRYPT_LORD.arrows : 1;
      }
      // A shot wound up standing still: it turns toward the hero first (facing.js).
      this.face = faceAttack(this.face, false, dx, dy);
      return aim(0, 0, 0);
    }
    // It keeps its distance, but on a Dungeon Run floor, where it comes on through the rock
    // (throughWalls, the owner's 27 October 2026), only once it sees him: one holding off inside a
    // wall would never see him to shoot, nor come out. Out on open floor it backs off no further
    // than the wall's face: a step back into the rock would take it out of the fight again, so
    // there it stands its ground.
    if (dist < s.range * 0.6 && (!lordShot || sight) && (!g.world.throughWalls || (open && g.world.lineOfSight(this.x, this.y, p.x, p.y)))) {
      if (g.world.throughWalls && g.world.solid(this.x - (dx / dist) * 8, this.y - (dy / dist) * 8)) return aim(0, 0, 0);
      return aim(-dx / dist, -dy / dist, 0.8);
    }
    const d = g.world.steer(this, p);
    return aim(d[0], d[1], 1);
  }

  // ------------------------------------------------------------- drawing --

  // Round and round its frames, or its walk if the sprite has one; a shooter with a drawing
  // frame (attack) holds it while it takes aim. A boss with poses plays the one it strikes in
  // (game/bosses.js), held at its end while it casts, and its idle while it stands (asleep,
  // rising, or casting with no pose); its walk goes motionRate frames to a step of the old one.
  // A warned blow's wind-up plays slower as it is warned longer (boss-animation.js poseClock). A
  // warned fan's wind (bosses.js warnFan) on a sheet without poses.rest: Azgaroth's wings sweep low
  // (FAN_GATHER) across the lanes' warning, before his volley throws them up as the bolts fly.
  frameIndex() {
    const s = this.spr;
    if (s.poses?.rest) return bossFrame(this);
    if (this.state === 'cast' && this.pose === 'sweepWind') return s.poses.volley[0];
    if (this.state === 'cast' && this.pose === 'fanWind') {
      const gather = FAN_GATHER[this.def.sprite];
      if (!gather) return s.poses.volley[0];
      return gather[Math.min(gather.length - 1, Math.floor((poseClock(this) / this.poseWarn) * gather.length))];
    }
    if (this.state === 'cast' && this.pose === 'sweep') {
      const volley = s.poses.volley;
      const step = Math.floor((this.life - this.poseAt) * s.poseFps);
      return volley[Math.min(volley.length - 1, 3 + step)];
    }
    if (this.def.ai === 'eanasir' && s.attack?.length) {
      const release = s.attackRelease ?? 2;
      if (this.state === 'wind') {
        const u = 1 - this.stateT / this.data.wind;
        return s.attack[Math.min(release, Math.max(0, Math.floor(u * (release + 1))))];
      }
      if (this.data.releasedAt != null) {
        const frame = release + Math.floor((this.life - this.data.releasedAt) * (s.attackFps || 18));
        if (frame < s.attack.length) return s.attack[frame];
      }
    }
    if (s.attack && this.state === 'wind') return s.attack[0];
    if (s.idle?.length && (this.sleeping || this.dormant || this.spawnT > 0)) return s.idle[Math.floor(this.life * IDLE_FPS) % s.idle.length];
    if (s.poses) {
      const seq = this.pose && s.poses[this.pose];
      if (seq) {
        const i = Math.floor(poseClock(this) * s.poseFps);
        if (i < seq.length || this.state === 'cast') return seq[Math.min(i, seq.length - 1)];
      }
      if (s.idle && (this.sleeping || this.spawnT > 0 || this.state === 'cast')) return s.idle[Math.floor(this.life * IDLE_FPS) % s.idle.length];
    }
    return s.walk ? s.walk[Math.floor(this.anim * s.motionRate) % s.walk.length] : Math.floor(this.anim) % s.frames.length;
  }

  // Its body as drawn this frame (hitbox.js), [x0, y0, x1, y1] in the world: the opaque pixels of
  // the frame draw shows, where it puts them (mirrored as it faces, a flyer up off the ground with
  // the whole of its bob), and a pixel to spare all round. One array, rewritten each call.
  body() {
    const fr = this.spr.frames[this.frameIndex()], b = fr.box, [sx, sy] = renderScale(this), half = fr.w / 2, out = this._box;
    const flip = this.face < 0, l = flip ? half - b[2] : b[0] - half, r = flip ? half - b[0] : b[2] - half;
    const top = this.y + 1 + (this.spr.below - fr.h) * sy - (this.def.fly ? HOVER.up : 0), bob = this.def.fly ? HOVER.bob : 0;
    out[0] = this.x + l * sx - 1;
    out[1] = top + b[1] * sy - bob - 1;
    out[2] = this.x + r * sx + 1;
    out[3] = top + b[3] * sy + bob + 1;
    return out;
  }

  get drawSprite() {
    if (this.type !== 'boneking') return this.spr;
    // Both looks share the original encounter geometry in this.spr.
    return this.g.settings.boneKingLegs === true ? SPR.boneking_legs : SPR.boneking_floating;
  }

  drawShadow(ctx, cam) {
    const S = cam.S;
    const sw = Math.max(6, (this.spr.body ? this.spr.body[0] : this.spr.w) * 0.7 * this.drawScale);
    if (sw !== this._shW) {
      this._shW = sw;
      this._sh = shadowSprite(sw);
    }
    const sh = this._sh;
    const sx = (this.x - cam.x) * S, sy = (this.y - cam.y) * S;
    let a = 0.55;
    if (this.def.fly) a = 0.35;
    if (this.spawnT > 0) a *= 1 - this.spawnT / this.spawnMax;
    ctx.globalAlpha = a * (this.alpha < 1 ? this.alpha : 1);
    ctx.drawImage(sh, Math.round(sx - (sh.width * S) / 2), Math.round(sy - (sh.height * S) / 2), sh.width * S, sh.height * S);
    ctx.globalAlpha = 1;
  }

  draw(ctx, cam) {
    const S = cam.S;
    const sprite = this.drawSprite;
    // The frame drawn, kept for its glowing parts and its night layer this frame (drawEmissive,
    // drawNightEdge): worked out three times a foe a frame, it cost a millisecond or more.
    const fi = (this._fi = this.frameIndex());
    const fr = sprite.frames[fi];
    const flip = this.face < 0, soft = this.g.settings.softFlash === true, elite = this.elite;
    let img, look = 0, wind = false;
    if (this.burnT > 0 && (soft || Math.floor(this.burnT * 10) % 2 === 0)) {
      // Burning in the sunrise (Game.burnBoss): the burn's tint flickering, held steady with
      // FLASHES: SOFT, never a white frame.
      img = tinted(fr, 'burn', elite, flip);
      look = 2;
    } else if (this.freezeT > 0) {
      img = tinted(fr, 'frozen', elite, flip);
      look = 1;
    } else if (this.state === 'wind' && (soft || Math.floor(this.life * 20) % 2)) {
      // Winding up: the burn's tint flickering at 10 Hz, held steady with FLASHES: SOFT as the
      // sunrise's is, and paled on the beat (WIND_FLASH, below).
      img = tinted(fr, 'burn', elite, flip);
      look = 2;
      wind = true;
    } else if (this.lullT > 0) {
      // Asleep in a fae-sown circle (the Bloomvale's thread, game/fae.js): charmed pink, and ringed in
      // pink by night.
      img = tinted(fr, 'charmed', elite, flip);
      look = 6;
    } else if (elite) img = fr.variant('eliteo', eliteOutlineBuf, flip);
    else img = fr.get(flip);
    // Its night look, as drawn: a champion's in its gold edge (CHAMPION_LOOK), whatever it suffers.
    this._look = this.boss || this.lord || this.prop ? -1 : elite ? CHAMPION_LOOK[look] : look;
    // A blow's flash: white, its ink kept dark so a crowd struck at once stays so many figures
    // (whiteInkBuf), over its look by day and by night alike (drawNightEdge lays it over its night
    // look as well: drawn here alone, under the lighting, it came out the dark's slate grey, darker
    // than the foe; the 22 November 2026 review). With FLASHES: SOFT it is laid over the foe faintly
    // (FLASH_HIT_SOFT) instead. A boss or crypt lord, in a white light of its own (Game.draw) and with
    // no night look, flashes in its plain white silhouette, but at most once in BOSS_FLASH.every s;
    // between, a blow lays that white over his own picture (BOSS_FLASH.wash), so his art, eyes, rim
    // and the pose that warns of his next blow stay in sight under steady fire. Timed here, on his own
    // clock: e.flash itself also stretches the body blows are tested against (renderScale).
    // A foe winding up to charge or shoot is paled on its tint's beat (WIND_FLASH): the burn's orange
    // alone hardly shows on a red robe or an orange hound.
    // A crowd struck at once (FLASH_CROWD): with more foes flashing on the screen than it allows,
    // only so many of them, spread evenly by their ids, turn white; the rest take the white faintly
    // over their own look, so a thick pack stays so many monsters. Never a boss, a lord, a champion
    // or a box.
    let flash = null;
    const base = img;
    this._flashA = 0;
    if (this.flash > 0) {
      const big = this.boss || this.lord, n = this.g.flashCrowd;
      flash = big ? fr.white(flip) : fr.variant('white-ink', whiteInkBuf, flip);
      const crowd = !soft && !big && !elite && !this.prop && n > FLASH_CROWD.full && ((this.id * 0.618034) % 1) * n >= FLASH_CROWD.full;
      this._flashA = soft ? FLASH_HIT_SOFT : crowd ? FLASH_CROWD.alpha : 1;
      if (big && !soft) {
        const now = this.life;
        if (now < this._whiteAt || now - this._whiteAt >= BOSS_FLASH.every) this._whiteAt = now;
        if (now - this._whiteAt >= BOSS_FLASH.full) this._flashA = BOSS_FLASH.wash;
      }
      if (this._flashA >= 1) img = flash;
    } else if (wind && this._look >= 0) {
      flash = fr.variant('white-ink', whiteInkBuf, flip);
      this._flashA = soft ? WIND_FLASH.soft : WIND_FLASH.a;
    }
    this._img = img;

    // The sword keeps the scale of the marked area even when the boss flashes.
    const [sx, sy] = renderScale(this, this.state !== 'cast' || this.pose !== 'sweep');
    const w = img.width * S * sx, h = img.height * S * sy;
    let X = (this.x - cam.x) * S - w / 2;
    let Y = (this.y - cam.y) * S - h + S + sprite.below * S * sy;
    if (this.shake) X += (Math.random() - 0.5) * S * 2;
    // A charger rears back from its line as it winds up (WIND_LEAN), its feet (shadow, body) left where they stand.
    if (this.state === 'wind' && this.freezeT <= 0 && this.def.ai === 'charger') {
      const u = clamp(1 - this.stateT / this.def.charge.wind, 0, 1), k = WIND_LEAN * (1 - (1 - u) * (1 - u)) * S;
      X -= this.lockX * k;
      Y -= this.lockY * k;
    }
    if (this.def.fly) {
      const bob = Math.sin(this.life * 6 + this.wob) * HOVER.bob * S;
      this._bob = bob;
    } else this._bob = 0;
    const by = Y - this._bob - (this.def.fly ? HOVER.up * S : 0);
    const r = this._r;
    r[0] = X;
    r[1] = by;
    r[2] = w;
    r[3] = h;
    r[4] = flip ? 1 : 0;
    this._rect = r;
    let alpha = this.alpha;
    this._ring = null;
    if (this.spawnT > 0 && this.def.rise) {
      // Rising from the ground: the rows of it up out of it, standing on it. Its night look goes
      // with it (drawNightEdge), cropped the same, so it comes up in its night colours.
      const k = 1 - this.spawnT / this.spawnMax;
      const vis = Math.max(1, Math.round(img.height * k));
      this._vis = vis;
      drawRows(ctx, img, X, by, w, h, vis);
      if (img !== flash && flash) {
        ctx.globalAlpha = this._flashA;
        drawRows(ctx, flash, X, by, w, h, vis);
        ctx.globalAlpha = 1;
      }
      return;
    }
    if (this.spawnT > 0) alpha *= 1 - this.spawnT / this.spawnMax;
    // A Swift champion leaves afterimages of itself where it just was (CHAMPION_MODS swift).
    if (this.mod && this.mod.id === 'swift' && this.spawnT <= 0) this.drawTrail(ctx, cam, base, X, by, w, h, alpha);
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.drawImage(img, Math.round(X), Math.round(by), Math.round(w), Math.round(h));
    // A champion's ink outside its gold edge (eliteRingBuf), a pixel of the frame out all round, so
    // it is edged dark on sand and snow by day as a plain foe is, the gold alone being as light as
    // the sand (the 22 November 2026 review). Its picture and rectangle (_img, _rect) stay the
    // frame's, as the night's cut and the horde's mask (horde-over.js) take them. Drawn at the
    // body's own scale round its rounded rectangle, so ring and body meet on the same pixels.
    if (elite && img !== flash) {
      const W0 = Math.round(w), H0 = Math.round(h), ux = W0 / img.width, uy = H0 / img.height;
      this._ring = fr.variant('elite-ring', eliteRingBuf, flip);
      ctx.drawImage(this._ring, Math.round(X) - ux, Math.round(by) - uy, W0 + 2 * ux, H0 + 2 * uy);
    }
    if (alpha < 1) ctx.globalAlpha = 1;
    // A sealed guardian's ice over it (FROST), thinning as its seal breaks. The night's cut (_img)
    // is the frame's own shape all the same.
    if (this.sealed && img !== flash) {
      ctx.globalAlpha = alpha * this.frost();
      ctx.drawImage(fr.variant('frozen', TINTS.frozen, flip), Math.round(X), Math.round(by), Math.round(w), Math.round(h));
      ctx.globalAlpha = 1;
    }
    // A soft flash, over it all.
    if (flash && img !== flash) {
      ctx.globalAlpha = alpha * this._flashA;
      ctx.drawImage(flash, Math.round(X), Math.round(by), Math.round(w), Math.round(h));
      ctx.globalAlpha = 1;
    }
  }

  // How thick a sealed guardian's ice is drawn (FROST): `most` with its seal whole, `least` all
  // but broken; 0 for any other foe.
  frost() {
    return this.sealed ? FROST.most - (FROST.most - FROST.least) * clamp(this.thaw || 0, 0, 1) : 0;
  }

  // A Swift champion's afterimages (draw): a point trailing it, easing after it on its own clock (its
  // life), and its own picture twice along the way back to that point, fainter the further back, under
  // it. Standing, it closes up under the body by itself; off the screen a while, it snaps back to it.
  // Draw only: nothing of it feeds the run.
  drawTrail(ctx, cam, img, X, Y, w, h, alpha) {
    const dl = Math.min(0.1, Math.max(0, this.life - this._trailT));
    this._trailT = this.life;
    if (Math.abs(this.x - this._trailX) + Math.abs(this.y - this._trailY) > 40) {
      this._trailX = this.x;
      this._trailY = this.y;
    } else {
      const k = 1 - Math.exp(-8 * dl);
      this._trailX += (this.x - this._trailX) * k;
      this._trailY += (this.y - this._trailY) * k;
    }
    let lx = this._trailX - this.x, ly = this._trailY - this.y;
    const L = Math.hypot(lx, ly);
    if (L <= 1.5) return;
    if (L > 10) {
      lx *= 10 / L;
      ly *= 10 / L;
    }
    const S = cam.S;
    ctx.globalAlpha = alpha * 0.14;
    ctx.drawImage(img, Math.round(X + lx * S), Math.round(Y + ly * S), Math.round(w), Math.round(h));
    ctx.globalAlpha = alpha * 0.28;
    ctx.drawImage(img, Math.round(X + lx * S * 0.5), Math.round(Y + ly * S * 0.5), Math.round(w), Math.round(h));
    ctx.globalAlpha = 1;
  }

  // Unlit layer: glowing eyes, embers, champion auras, and a boss's outline burning in its
  // colour, so the night can't swallow it.
  drawEmissive(ctx, cam) {
    if (!this._rect || this.spawnT > 0) return;
    const index = this._fi; // the frame draw drew this frame
    const sprite = this.drawSprite;
    const fr = sprite.frames[index];
    const r = this._rect, X = r[0], Y = r[1], w = r[2], h = r[3], flip = r[4];
    // Under a white flash its eyes go out with the rest of it; under a soft one they stay lit.
    if (fr.em && this._flashA < 1) {
      ctx.globalAlpha = this.alpha;
      ctx.drawImage(flip ? fr.emf : fr.em, Math.round(X), Math.round(Y), Math.round(w), Math.round(h));
      ctx.globalAlpha = 1;
    }
    // A caster with no drawing frame of its own (the Cultist, the witches) gathers its bolt as it winds
    // up: a mote in the bolt's glow swelling at its hand, where the bolt is then born (caster: y - 2,
    // 8 up), gone as it flies and its own glow takes over (MOTE).
    if (this.state === 'wind' && this.freezeT <= 0 && this._look >= 0 && this.def.ai === 'caster' && !this.spr.attack) {
      const s = this.def.shot, gl = SHOT_LOOK[s.kind]?.glow;
      if (gl) {
        const S = cam.S, u = clamp(1 - this.stateT / s.wind, 0, 1), d = (MOTE.least + (MOTE.most - MOTE.least) * u) * S;
        const cx = X + w / 2 + (flip ? -MOTE.out : MOTE.out) * S, cy = (this.y - MOTE.up - cam.y) * S;
        ctx.globalAlpha = this.alpha * (0.5 + 0.5 * u);
        ctx.drawImage(glow(gl), cx - d / 2, cy - d / 2, d, d);
        ctx.globalAlpha = 1;
      }
    }
    if (this.brandT > 0 || this.curseT > 0 || this.confuseT > 0) {
      const topPad = (fr.h - sprite.below) - (this.spr.frames[index].h - this.spr.below);
      const markY = Y + topPad * h / fr.h;
      if (this.brandT > 0) this.drawBrand(ctx, cam, X, markY, w);
      if (this.curseT > 0 || this.confuseT > 0) this.drawMarks(ctx, cam, X, markY, w);
    }
    // Not a champion's: its health bar and name (hud.js drawNames) stand there and hid all but a speck of it.
    if (this.ate > 0 && !this.elite) this.drawMeal(ctx, cam, fr, X, Y, w, h);
    if ((this.boss || this.lord) && this._flashA < 1) {
      // A sealed guardian's outline burns icy for as much as its ice is on it (FROST), in its own
      // colour for the rest.
      const a = this.alpha * (0.7 + 0.3 * Math.sin(this.life * 6)), ice = this.frost();
      if (ice < 1) this.drawRim(ctx, fr, this.rimColor(), a * (1 - ice));
      if (ice > 0) this.drawRim(ctx, fr, FROST.rim, a * ice);
    }
    if (this.lord && this.def.shot && this.state === 'wind' && !this.sleeping && this.freezeT <= 0) this.drawVolleyAim(ctx, cam);
  }

  // Short, outlined floor marks show the volley lanes. The bright marks
  // advance as the bow is drawn and remain readable with soft flashes.
  drawVolleyAim(ctx, cam) {
    const S = cam.S, progress = 1 - this.stateT / (this.volleyWind || this.def.shot.wind);
    const size = Math.max(1, Math.round(2 * S)), rim = Math.max(1, Math.round(S / 2));
    for (let ray = 0; ray < this.volleyCount; ray++) {
      const a = this.volleyAim + (ray - (this.volleyCount - 1) / 2) * CRYPT_LORD.spread;
      const dx = Math.cos(a), dy = Math.sin(a);
      for (let dot = 0; dot < 5; dot++) {
        const dist = this.r + 6 + dot * 6;
        const x = Math.round((this.x + dx * dist - cam.x) * S - size / 2);
        const y = Math.round((this.y - 2 + dy * dist - cam.y) * S - size / 2);
        ctx.fillStyle = '#181425';
        ctx.fillRect(x - rim, y - rim, size + 2 * rim, size + 2 * rim);
        ctx.fillStyle = dot / 5 <= progress ? '#ffe4be' : '#f6757a';
        ctx.fillRect(x, y, size, size);
      }
    }
  }

  // A Gem Eater's meal over its head (EATEN): the soul gem it will give back, unlit, EATEN.up px over
  // its head or over the marks it bears (drawMarks' stack), bobbing a pixel, and glinting (its art's
  // second frame) for EATEN.glint s in every EATEN.every on its own clock, no die thrown. fr, X, Y,
  // w, h: the frame drawn and where, on the screen.
  drawMeal(ctx, cam, fr, X, Y, w, h) {
    const spr = SPR[eatenGem(this.ate)];
    if (!spr) return;
    const S = cam.S;
    let foot = Y + (fr.box[1] * h) / fr.h - EATEN.up * S;
    if (this.brandT > 0 || this.curseT > 0 || this.confuseT > 0) {
      foot = Math.min(foot, Y - 2 * S);
      const brand = this.brandT > 0 && SPR[WEAPON_SPRITES.brand];
      if (brand) foot -= (brand.frames[0].h + 2) * S;
      if (this.confuseT > 0) foot -= 6 * S;
      if (this.curseT > 0) foot -= 7 * S;
    }
    const glint = (this.life + this.id * 0.37) % EATEN.every < EATEN.glint;
    const img = spr.frames[glint ? spr.frames.length - 1 : 0].c;
    const bob = Math.round(Math.sin(this.life * 3 + this.wob)) * EATEN.bob * S;
    ctx.globalAlpha = this.alpha;
    ctx.drawImage(img, Math.round(X + w / 2 - (img.width * S) / 2), Math.round(foot - img.height * S + bob), img.width * S, img.height * S);
    ctx.globalAlpha = 1;
  }

  // Smite's brand: its sigil (WEAPON_SPRITES.brand) over the foe's head, unlit, bobbing a little,
  // fading out over its last half second. X, Y, w: where the foe was drawn, on the screen.
  drawBrand(ctx, cam, X, Y, w) {
    const spr = SPR[WEAPON_SPRITES.brand];
    if (!spr) return;
    const S = cam.S, img = spr.frames[Math.floor(this.life * 6) % spr.frames.length].c;
    const bob = Math.round(Math.sin(this.life * 5 + this.wob) * 1) * S;
    ctx.globalAlpha = Math.min(1, this.brandT * 2) * 0.95;
    ctx.drawImage(img, Math.round(X + w / 2 - (img.width * S) / 2), Math.round(Y - (img.height + 2) * S + bob), Math.round(img.width * S), Math.round(img.height * S));
    ctx.globalAlpha = 1;
  }

  // A curse's hourglass (violet, its sand running down with the curse) and a confusion's three
  // circling sparks, over the foe's head, stacked: from 2 px over it, where Smite's brand sits
  // (drawBrand), or over the brand and its bob when it bears that too, the sparks, then the
  // hourglass over them. Each on whole screen pixels: filled at the world scale's fractions
  // (cam.S 2.4, 3.2) their edges came out blended, and the two marks lay over the brand (the 22
  // November 2026 review). X, Y, w: where it was drawn, on the screen.
  drawMarks(ctx, cam, X, Y, w) {
    const S = cam.S, cx = Math.round(X + w / 2), brand = this.brandT > 0 && SPR[WEAPON_SPRITES.brand];
    let foot = Y - 2 * S; // the bottom of the next mark up
    if (brand) foot -= (brand.frames[0].h + 2) * S;
    const sparks = this.confuseT > 0 ? foot - 3 * S : null; // the sparks' middle
    if (sparks !== null) foot -= 6 * S;
    if (this.curseT > 0) {
      const top = foot - 5 * S;
      const px = (dx, dy, wd, c) => {
        const x0 = Math.round(cx + dx * S), x1 = Math.round(cx + (dx + wd) * S);
        const y0 = Math.round(top + dy * S), y1 = Math.round(top + (dy + 1) * S);
        ctx.fillStyle = c;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      };
      const sand = Math.min(1, this.curseT / 3);
      px(-2, 0, 5, '#8f5bb0');
      px(-1, 1, 3, sand > 0.5 ? '#b55088' : '#68386c');
      px(0, 2, 1, '#b55088');
      px(-1, 3, 3, sand > 0.5 ? '#68386c' : '#b55088');
      px(-2, 4, 5, '#8f5bb0');
    }
    if (sparks !== null) {
      // Round their middle, 5 px out to each side and 1.5 up and down, each 2 px square.
      const k = Math.max(2, Math.round(2 * S));
      for (let i = 0; i < 3; i++) {
        const a = this.life * 7 + (i * TAU) / 3;
        ctx.fillStyle = i ? '#fee761' : '#ffffff';
        ctx.fillRect(Math.round(cx + Math.cos(a) * 5 * S - k / 2), Math.round(sparks + Math.sin(a) * 1.5 * S - k / 2), k, k);
      }
    }
  }

  // How much of its night layer shows (NIGHT_EDGE): as much as of its body, fading in as that
  // does when it appears. A foe rising from the ground is drawn whole as far as it is up (draw),
  // and so is its layer (drawNightEdge): faded in only once it was up, it came up in the dark's
  // dull colours and then lit up, and the foe behind it showed through it as it did.
  nightShare() {
    let a = this.alpha;
    if (this.spawnT > 0 && !this.def.rise) a *= 1 - this.spawnT / this.spawnMax;
    return a;
  }

  rimColor() {
    if (this.counterReady && this.counterUntil > this.g.clock) return '#fee761';
    return this.boss ? this.def.color : this.mod ? this.mod.color : this.def.color || '#b55088';
  }

  // Its outline in col (rimBuf), unlit at alpha a, where frame fr was last drawn (drawEmissive).
  drawRim(ctx, fr, col, a) {
    // No ink means an entirely transparent rim. Avoid building and retaining
    // two full-size canvases for each colour of that invisible image.
    if (fr.hasInk) {
      const r = this._rect;
      ctx.globalAlpha = a;
      ctx.drawImage(fr.variant('rim' + col, (b) => rimBuf(b, col), r[4]), Math.round(r[0]), Math.round(r[1]), Math.round(r[2]), Math.round(r[3]));
    }
    ctx.globalAlpha = 1;
  }

  drawGlow(ctx, cam) {
    if (!this.elite && !this.boss) return;
    const S = cam.S;
    if (this.sealed) {
      // A shimmering ward around a sealed guardian, fading as its seal breaks, and the cold of its
      // ice about it (FROST).
      const sx = (this.x - cam.x) * S, sy = (this.y - this.h * 0.45 - cam.y) * S;
      const s = this.h * 2.2 * S * (1 + 0.04 * Math.sin(this.life * 4)), c = this.h * 1.4 * S;
      ctx.globalAlpha = FROST.ward * (1 - (1 - FROST.wardLeast) * clamp(this.thaw || 0, 0, 1));
      ctx.drawImage(glow('#b55088'), sx - s / 2, sy - s / 2, s, s);
      ctx.globalAlpha = FROST.sheen * this.frost();
      ctx.drawImage(glow(FROST.rim), sx - c / 2, sy - c / 2, c, c);
      ctx.globalAlpha = 1;
      return;
    }
    // A boss past his change of phase burns hotter (bosses.js PHASE_AT), and a Brutal champion's
    // aura beats harder and wider (a lord's is boss-sized already).
    const hot = this.boss && this.phase > 0, brutal = !hot && this.mod && this.mod.id === 'brutal';
    const sx = (this.x - cam.x) * S, sy = (this.y - this.h * 0.45 - cam.y) * S;
    const s = this.h * (hot ? 3 : 2.6) * S * (brutal && !this.lord ? 1.25 : 1);
    const col = this.boss ? this.def.color : this.mod ? this.mod.color : this.def.color || '#feae34';
    ctx.globalAlpha = hot ? 0.38 + 0.12 * Math.sin(this.life * 9) : brutal ? 0.34 + 0.16 * Math.sin(this.life * 9) : 0.28 + 0.1 * Math.sin(this.life * 5);
    auraOver(ctx, glow(col), sx - s / 2, sy - s / 2, s, this, cam);
    ctx.globalAlpha = 1;
  }
}

// A champion's or a boss's aura (img, over x, y, s × s on the screen), added to the scene
// ('lighter', Game.draw) round it and not over it, nor over the monsters and allies about it:
// drawn first into a canvas of its own, with their shapes as drawn cut out of it. Added over them,
// its bright middle washed the champion's own colours and shading out to a flat pastel and dyed
// its neighbours (the 22 November 2026 review).
let auraC = null;
function auraOver(ctx, img, x, y, s, e, cam) {
  const ox = Math.floor(x), oy = Math.floor(y), W = Math.ceil(x + s) - ox, H = Math.ceil(y + s) - oy;
  if (W <= 0 || H <= 0) return;
  if (!auraC) auraC = makeCanvas(W, H);
  if (auraC.width < W || auraC.height < H) {
    auraC.width = Math.max(auraC.width, W);
    auraC.height = Math.max(auraC.height, H);
  }
  const a = auraC.getContext('2d'), smooth = ctx.imageSmoothingEnabled !== false;
  a.globalCompositeOperation = 'source-over';
  a.globalAlpha = 1;
  a.clearRect(0, 0, W, H);
  a.imageSmoothingEnabled = smooth;
  a.drawImage(img, x - ox, y - oy, s, s);
  a.globalCompositeOperation = 'destination-out';
  a.imageSmoothingEnabled = false;
  cutAura(a, e, ox, oy, W, H, cam);
  const g = e.g;
  if (g?.drawList) for (const o of g.drawList) if (o !== e) cutAura(a, o, ox, oy, W, H, cam);
  if (g?.topList) for (const o of g.topList) if (o !== e) cutAura(a, o, ox, oy, W, H, cam);
  a.globalCompositeOperation = 'source-over';
  a.globalAlpha = 1;
  ctx.drawImage(auraC, 0, 0, W, H, ox, oy, W, H);
}

// One monster's or ally's shape, as it was drawn, cut out of the aura's canvas (at ox, oy on the
// screen, W × H) where it lies over it, as much as it shows (a wraith, one fading in).
function cutAura(a, o, ox, oy, W, H, cam) {
  if (o.minion) {
    if (o.rise > 0) return;
    const S = cam.S, mx = (o.x - cam.x) * S, my = (o.y - cam.y) * S, m = 40 * S;
    if (mx < ox - m || mx > ox + W + m || my < oy - m || my > oy + H + m) return;
    const { img, X, Y, w, h } = o.rect(cam);
    a.globalAlpha = o.life < 1 ? o.life : 1;
    a.drawImage(img, X - ox, Y - oy, w, h);
    return;
  }
  if (!(o instanceof Enemy) || o.prop || !o._rect || !o._img) return;
  const r = o._rect, X = Math.round(r[0]), Y = Math.round(r[1]), w = Math.round(r[2]), h = Math.round(r[3]);
  if (X > ox + W || Y > oy + H || X + w < ox || Y + h < oy) return;
  const rising = o.spawnT > 0 && o.def.rise;
  let al = o.alpha < 1 ? o.alpha : 1;
  if (o.spawnT > 0 && !rising) al *= 1 - o.spawnT / o.spawnMax;
  a.globalAlpha = al;
  if (rising) drawRows(a, o._img, r[0] - ox, r[1] - oy, r[2], r[3], o._vis);
  else a.drawImage(o._img, X - ox, Y - oy, w, h);
  // A champion's ink round its gold too (Enemy.draw), to stay dark.
  if (o._ring) {
    const ux = w / o._img.width, uy = h / o._img.height;
    a.drawImage(o._ring, X - ux - ox, Y - uy - oy, w + 2 * ux, h + 2 * uy);
  }
}

// The top `rows` rows of img, standing on the bottom of its rectangle (X, Y, w, h): a foe
// rising from the ground, as far as it is up (Enemy.draw).
function drawRows(ctx, img, X, Y, w, h, rows) {
  const k = h / img.height;
  ctx.drawImage(img, 0, 0, img.width, rows, Math.round(X), Math.round(Y + h - rows * k), Math.round(w), Math.round(rows * k));
}

const GOLD = hexPack('#feae34');
// The ink (a tuned sprite's own: b.ink) on a frame's silhouette's edge, as a mask: what lies
// beside the clear space round the figure, flood-filled in from the frame's border (through a
// tuned sprite's rim, b.rim, which lies outside its ink), or on the border itself. A hole inside
// the body is not outside it, so the ink inside (eyes, mouths, visor slits, rib gaps, a hood's
// void, the line between an arm and the body) is not on the edge.
function edgeInk(b) {
  const { w, h, d } = b, ink = b.ink ?? OUTLINE, rim = b.rim, n = w * h;
  const out = new Uint8Array(n), outside = new Uint8Array(n), stack = [];
  const seed = (i) => {
    if (!outside[i] && (!(d[i] >>> 24) || d[i] === rim)) {
      outside[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    seed(x);
    seed(n - w + x);
  }
  for (let y = 0; y < h; y++) {
    seed(y * w);
    seed(y * w + w - 1);
  }
  while (stack.length) {
    const i = stack.pop(), x = i % w;
    if (x > 0) seed(i - 1);
    if (x < w - 1) seed(i + 1);
    if (i >= w) seed(i - w);
    if (i < n - w) seed(i + w);
  }
  for (let i = 0; i < n; i++) {
    if (d[i] !== ink) continue;
    const x = i % w;
    if (x === 0 || x === w - 1 || i < w || i >= n - w || outside[i - 1] || outside[i + 1] || outside[i - w] || outside[i + w]) out[i] = 1;
  }
  return out;
}
// Champions are edged in gold (b's edge ink turned gold) over `over`: b itself, or b tinted
// (frozen, burning, charmed), so a champion stays one whatever it suffers. Only the edge: turning
// every ink pixel gold filled their faces, visors, hoods and eye sockets in gold too (the 22
// November 2026 review).
function gild(b, over = b) {
  const edge = edgeInk(b), out = { w: over.w, h: over.h, d: over.d.slice() };
  for (let i = 0; i < edge.length; i++) if (edge[i]) out.d[i] = GOLD;
  return out;
}
const eliteOutlineBuf = (b) => gild(b);
// The ink round a champion's gold edge (Enemy.draw), a pixel out from its frame all round: the
// frame outlined (a tuned sprite's own ink), the frame itself left clear.
function eliteRingBuf(b) {
  const out = outline(b, b.ink ?? OUTLINE);
  for (let y = 0; y < b.h; y++) {
    for (let x = 0; x < b.w; x++) if (b.d[y * b.w + x] >>> 24) out.d[(y + 1) * out.w + x + 1] = 0;
  }
  return out;
}
// A status's tint (TINTS) as Enemy.draw shows it, a champion's over its gold edge.
const CHAMPION_TINTS = {
  burn: ['burn-e', (b) => gild(b, TINTS.burn(b))],
  frozen: ['frozen-e', (b) => gild(b, TINTS.frozen(b))],
  charmed: ['charmed-e', (b) => gild(b, TINTS.charmed(b))],
};
function tinted(fr, key, elite, flip) {
  if (!elite) return fr.variant(key, TINTS[key], flip);
  const [k, fn] = CHAMPION_TINTS[key];
  return fr.variant(k, fn, flip);
}
// A champion's night look (NIGHT_LOOKS) for each of a plain foe's: plain, frozen, burning, charmed.
const CHAMPION_LOOK = { 0: 3, 1: 4, 2: 5, 6: 7 };
// How strongly a blow's white flash goes over a foe with FLASHES: SOFT: as the screen's white
// flashes are held then (game.js FLASH_SOFT).
export const FLASH_HIT_SOFT = 0.2;
// A crowd struck at once (Enemy.draw; the review of 22 November 2026: a late night's evolved area
// weapon had a quarter of the screen's horde white at any moment, one white sheet round the hero):
// with more than `full` foes flashing on the screen (Game.flashCrowd), only `full` of them, spread
// evenly, turn white; the rest take the white at `alpha` over their own look. full: Infinity is
// the old look.
export const FLASH_CROWD = { full: 40, alpha: 0.5 };
// A boss's or crypt lord's flash under fire (Enemy.draw; the 22 November 2026 review: under steady
// fire he was a blank white cut-out a fifth to a half of the time, his wind-up poses with him): his
// whole white silhouette at most once in `every` s, for `full` s, and any other moment of a blow's
// flash that white laid over his own picture at `wash`. Levers for the eye: wash 1 and every 0 is
// the old look.
export const BOSS_FLASH = { every: 0.35, full: 0.05, wash: 0.3 };
// How strongly a foe winding up (Enemy.draw) is paled on its burn tint's beat (`a`), or steadily with
// FLASHES: SOFT (`soft`): the orange alone barely shows on a red Cultist or an orange Hellhound (the
// 22 November 2026 review).
export const WIND_FLASH = { a: 0.4, soft: 0.25 };
// How far (world px) a charger rears back from its line over its wind-up (Enemy.draw).
export const WIND_LEAN = 2;
// A frameless caster's gathering bolt (Enemy.drawEmissive): a glow `least` to `most` world px
// across as the wind-up runs, `out` px before its middle the way it faces and `up` px over its feet.
export const MOTE = { least: 8, most: 24, out: 3, up: 10 };
// What a Gem Eater has eaten, over its head (BW-7 of the 22 November 2026 pass: the night's soul
// gems walked about inside a few monsters that looked like every other of their kind, so the hunt
// for the gem thief never registered). Shown as the very gem it gives back as it falls (one of all
// it ate: Game.killEnemy), in that gem's own art and tier as pickups.js GEM_TIERS sorts a gem's
// worth: [least worth, sprite], richest first. `up` px over its head, bobbing `bob` px, glinting
// for `glint` s in every `every` (Enemy.drawMeal); never over a champion's, where its health bar and
// name stand. It swells as it eats too, a champion as well (pressure.js GLUTTON).
export const EATEN = { tiers: [[100, 'gem4'], [25, 'gem3'], [5, 'gem2'], [0, 'gem1']], up: 2, bob: 1, every: 1.4, glint: 0.18 };
// The gem sprite for so much eaten (EATEN tiers).
export function eatenGem(ate) {
  const T = EATEN.tiers;
  for (let i = 0; i < T.length; i++) if (ate >= T[i][0]) return T[i][1];
  return T[T.length - 1][1];
}
// A blow's white flash (Enemy.draw): the frame white, each pixel at its own alpha, but its ink
// (and a tuned sprite's rim) as dark as drawn, so foes struck together stay apart.
function whiteInkBuf(b) {
  const ink = b.ink ?? OUTLINE, out = makeBuf(b.w, b.h);
  for (let i = 0; i < b.d.length; i++) {
    const c = b.d[i];
    if (!(c >>> 24)) continue;
    out.d[i] = c === ink || c === b.rim ? c : ((c & 0xff000000) | 0xffffff) >>> 0;
  }
  return out;
}

// ------------------------------------------------------------ the night edge --

// How strongly the night layer is drawn under ambient light [r, g, b] (0–255): NIGHT_EDGE.
export function nightFloor(amb) {
  const m = (0.299 * amb[0] + 0.587 * amb[1] + 0.114 * amb[2]) / 255, f = NIGHT_EDGE.floor;
  return m < f ? (f - m) / (1 - m) : 0;
}

// The night layers are drawn first into a canvas of their own the size of the screen, in the
// order Game.draw drew the scene (its y-sorted list, then the bosses over it), each over those
// behind it as the figures themselves are, a foe's blow's white flash over its own (Enemy.draw),
// a foe still rising from the ground as far as it is up; and whatever else was drawn there (a
// tree, a box, the hero, a crypt, a boss) cuts its own shape out of them. So nothing shows
// through what stands in front of it, a foe through a tree or through another foe. A hole round
// the hero fades them out near him, to NIGHT_EDGE.hole of them at him; then the one canvas goes
// over the lit scene at the floor's alpha. Called after the lighting, before the unlit layers
// (eyes, glows) that go over it. `n`: the night canvas's context (tests pass their own).
export function drawNightEdge(ctx, cam, g, n = nightContext(cam)) {
  const f = nightFloor(g.world.ambient());
  if (f <= 0) return;
  const p = g.player;
  n.globalCompositeOperation = 'source-over';
  n.globalAlpha = 1;
  n.imageSmoothingEnabled = false;
  n.clearRect(0, 0, cam.pxW, cam.pxH);
  let any = false, cut = false;
  for (const o of g.drawList) {
    let fr, key, fn, flip, X, Y, w, h, a, rows = 0, flash = 0;
    if (o instanceof Enemy && o._look >= 0) {
      a = o.nightShare();
      if (o.spawnT > 0 && o.def.rise) rows = o._vis;
      flash = o._flashA;
      const r = o._rect, look = NIGHT_LOOKS[o._look];
      fr = o.spr.frames[o._fi]; // the frame Enemy.draw drew this frame
      key = look[0];
      fn = look[1];
      flip = r[4];
      X = Math.round(r[0]);
      Y = Math.round(r[1]);
      w = Math.round(r[2]);
      h = Math.round(r[3]);
    } else if (o.minion) {
      if (o.rise > 0) continue;
      const m = o.rect(cam);
      a = o.life < 1 ? o.life : 1;
      fr = m.fr;
      key = ALLY_LOOK[0];
      fn = ALLY_LOOK[1];
      flip = m.flip;
      X = m.X;
      Y = m.Y;
      w = m.w;
      h = m.h;
    } else {
      // Not lifted: cuts its shape out of those behind it.
      if (any) cut = nightCut(n, o, p, cut);
      continue;
    }
    if (a < 0.02) continue;
    if (cut) n.globalCompositeOperation = 'source-over';
    cut = false;
    const ux = (NIGHT_PAD * w) / fr.w, uy = (NIGHT_PAD * h) / fr.h;
    n.globalAlpha = a;
    nightDraw(n, fr.variant(key, fn, flip), X, Y, w, h, ux, uy, rows, fr.h);
    if (flash > 0) {
      n.globalAlpha = a * flash;
      nightDraw(n, fr.variant('night-flash', nightFlashBuf, flip), X, Y, w, h, ux, uy, rows, fr.h);
    }
    any = true;
  }
  if (!any) return;
  for (const e of g.topList) cut = nightCut(n, e, p, cut);
  // Fading out near the hero, to NIGHT_EDGE.hole of it at the middle of his light.
  const S = cam.S, R = NIGHT_EDGE.near * S;
  n.globalCompositeOperation = 'destination-out';
  n.globalAlpha = NIGHT_EDGE.hole;
  n.imageSmoothingEnabled = true;
  n.drawImage(nightHole(), (p.x - cam.x) * S - R, (p.y - 6 - cam.y) * S - R, R * 2, R * 2);
  n.imageSmoothingEnabled = false;
  n.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = f;
  ctx.drawImage(n.canvas, 0, 0);
  ctx.globalAlpha = 1;
}

// A night layer (NIGHT_PAD pixels of the frame, ux × uy on the screen, round it) over a figure
// drawn at X, Y, w, h; of a foe still rising from the ground, only its top `rows` rows of frame
// and the pad over them, standing on the ground as Enemy.draw shows it.
function nightDraw(n, img, X, Y, w, h, ux, uy, rows, frH) {
  if (!rows) return n.drawImage(img, X - ux, Y - uy, w + 2 * ux, h + 2 * uy);
  const k = h / frH;
  n.drawImage(img, 0, 0, img.width, rows + NIGHT_PAD, X - ux, Y + h - rows * k - uy, w + 2 * ux, (rows + NIGHT_PAD) * k);
}

// One thing drawn in the scene and not lifted, cutting its shape out of the night layers behind
// it: a foe (as drawn: _img over _rect, one still rising as far as it is up), the hero, or a tree,
// box, crypt or shrine (_rect, its frame last). Returns that the night canvas is cutting now.
function nightCut(n, o, p, cut) {
  const r = o._rect;
  const foe = o instanceof Enemy, rising = foe && o.spawnT > 0 && o.def.rise;
  if (!r || (o === p && p.dead) || (rising && !o._vis)) return cut;
  if (!cut) n.globalCompositeOperation = 'destination-out';
  n.globalAlpha = 1;
  // Exactly where it was drawn: a foe rounds its rectangle as it draws, the rest draw at theirs.
  if (rising) drawRows(n, o._img, r[0], r[1], r[2], r[3], o._vis);
  else if (foe) n.drawImage(o._img, Math.round(r[0]), Math.round(r[1]), Math.round(r[2]), Math.round(r[3]));
  else n.drawImage(r[4].get(r[5]), r[0], r[1], r[2], r[3]);
  return true;
}

let nightC = null, nightX = null, holeC = null;
// The night canvas, the size of the screen.
function nightContext(cam) {
  if (!nightC) {
    nightC = makeCanvas(cam.pxW, cam.pxH);
    nightX = nightC.getContext('2d'); // kept: asked for every frame it cost a little each time
  }
  if (nightC.width !== cam.pxW || nightC.height !== cam.pxH) {
    nightC.width = cam.pxW;
    nightC.height = cam.pxH;
  }
  return nightX;
}

// The hole round the hero: opaque at its middle, clear at its edge, straight between.
export function nightHoleBuf(size = 64) {
  const b = makeBuf(size, size), c = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const k = 1 - Math.hypot(x - c, y - c) / c;
      if (k > 0) b.d[y * size + x] = pack(0, 0, 0, Math.round(255 * k));
    }
  }
  return b;
}
const nightHole = () => (holeC ??= canvasFromBuf(nightHoleBuf()));

// A posed boss's idle, frames a second (frameIndex).
const IDLE_FPS = 8;
// A ring colour, at its share of the layer's alpha; its halo, the fainter pixel round it.
const ringOf = (hex) => hexPack(hex, Math.round(255 * NIGHT_EDGE.ringA));
const haloOf = (hex) => hexPack(hex, Math.round(255 * NIGHT_EDGE.haloA));
const RING = ringOf(NIGHT_EDGE.ring), HALO = haloOf(NIGHT_EDGE.ring);
// A fae-sown circle's sleepers' (NIGHT_LOOKS 6).
const CHARM_RING = ringOf('#ff8fc8'), CHARM_HALO = haloOf('#ff8fc8');
// A frame in its night colours (NIGHT_EDGE lift, gamma, sat and contrast), each colour worked out once; its ink
// outline (a tuned sprite's own: b.ink) and a rim of its own (b.rim) stay as they are.
// Lifted first, then saturated and pulled apart: contrast before the lift would crush the darks
// it is there to raise.
const NIGHT_TUNE = { lift: NIGHT_EDGE.lift, gamma: NIGHT_EDGE.gamma }, NIGHT_POP = { sat: NIGHT_EDGE.sat, contrast: NIGHT_EDGE.contrast };
const nightColours = new Map();
const lumOf = (p) => 0.299 * (p & 255) + 0.587 * ((p >> 8) & 255) + 0.114 * ((p >> 16) & 255);
// One colour by night: lifted, then popped; a mid tone the contrast would leave darker than it was
// keeps the lift alone, so no monster is ever darker for it.
function nightColour(hex) {
  const lifted = shade(hex, NIGHT_TUNE), popped = hexPack(shade(lifted, NIGHT_POP));
  return (lumOf(popped) >= lumOf(hexPack(hex)) ? popped : hexPack(lifted)) & 0xffffff;
}
export function nightLift(b) {
  const ink = b.ink ?? OUTLINE, out = { w: b.w, h: b.h, d: b.d.slice() };
  if (b.ink !== undefined) out.ink = b.ink;
  if (b.rim !== undefined) out.rim = b.rim;
  for (let i = 0; i < out.d.length; i++) {
    const c = out.d[i];
    if (!(c >>> 24) || c === ink || c === b.rim) continue;
    const rgb = c & 0xffffff;
    let to = nightColours.get(rgb);
    if (to === undefined) nightColours.set(rgb, (to = nightColour(hexOfPacked(c))));
    out.d[i] = ((c & 0xff000000) | to) >>> 0;
  }
  return out;
}
// A champion's night look: lifted (nightLift), then tinted as drawn (tint, if any), edged in gold
// (gild) and its ink round that (as Enemy.draw draws it by day), with no ring.
function championNight(b, tint) {
  const lifted = nightLift(b);
  return nightBuf(gild(lifted, tint ? tint(lifted) : lifted), b.ink ?? OUTLINE);
}
// A foe's night looks, by Enemy._look: as drawn plain, frozen, winding up; then a champion's
// (CHAMPION_LOOK), unringed round its gold edge. Each is lifted first (nightLift), then tinted or
// edged in gold as drawn. [variant key, how it is built from the frame]
export const NIGHT_LOOKS = [
  ['night', (b) => nightBuf(nightLift(b), RING, HALO)],
  ['night-frozen', (b) => nightBuf(TINTS.frozen(nightLift(b)), RING, HALO)],
  ['night-burn', (b) => nightBuf(TINTS.burn(nightLift(b)), RING, HALO)],
  ['night-eliteo', (b) => championNight(b)],
  ['night-frozen-e', (b) => championNight(b, TINTS.frozen)],
  ['night-burn-e', (b) => championNight(b, TINTS.burn)],
  // A fae-sown circle's sleepers (the Bloomvale's thread, game/fae.js, 29 October 2026): charmed and
  // ringed in pink, so the sleepers read apart from the free horde's grey-blue. Appended, so 0-5 keep
  // their meaning.
  ['night-charmed', (b) => nightBuf(TINTS.charmed(nightLift(b)), CHARM_RING, CHARM_HALO)],
  // A champion asleep in one: charmed, in its gold (before, look 6 + 3 had no look at all).
  ['night-charmed-e', (b) => championNight(b, TINTS.charmed)],
];
// A blow's white flash by night (Enemy.draw, drawNightEdge), over the foe's own night look.
const nightFlashBuf = (b) => nightBuf(whiteInkBuf(b), 0);
// An ally's, lifted as the horde's and ringed in green so that a skeleton of the hero's reads
// apart from the horde's.
const ALLY_RING = ringOf(NIGHT_EDGE.allyRing), ALLY_HALO = haloOf(NIGHT_EDGE.allyRing);
export const ALLY_LOOK = ['night-ally', (b) => nightBuf(nightLift(b), ALLY_RING, ALLY_HALO)];

// Just a boss's or crypt lord's outline, in its colour: drawn unlit over it. Its silhouette's
// edge only (edgeInk): the ink inside it burning too drew its face and ribs as a glowing wireframe.
function rimBuf(b, color) {
  const c = hexPack(color), edge = edgeInk(b);
  const out = { w: b.w, h: b.h, d: new Uint32Array(b.d.length) };
  for (let i = 0; i < out.d.length; i++) if (edge[i]) out.d[i] = c;
  return out;
}

export function makeEnemyPool() {
  const pool = [];
  return {
    get() {
      return pool.pop() || new Enemy();
    },
    put(e) {
      e.g = null;
      e._num = null;
      e._rect = null;
      pool.push(e);
    },
  };
}
