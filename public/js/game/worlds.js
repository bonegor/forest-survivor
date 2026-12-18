// The crypts and the Dungeon's floors, as Game methods (installed on its prototype by game.js):
// going down and coming back up, a blow struck by hand inside, the faint, a journey's fade, and what a
// change of world clears.

import { isCopper } from '../data/copper.js';
import { FLOORS, minuteOf } from '../data/waves.js';
import { rarityOdds, canEquipItem, cryptArmFor } from '../shared/items.js';
import { SPR } from '../engine/sprites.js';
import { sfx, playMusic } from '../engine/audio.js';
import { LOCK_GAP } from './events.js';
import { input, padKey } from '../engine/input.js';
import { rand, clamp, hash2, fmtTime } from '../engine/util.js';
import { strikeClip } from './hero-animation.js';
import { watchbladeBashReady } from '../expansion/weapons/sentinel.js';
import { aimAt, SWORD_ARC, SWORD_R, swingAngle } from './weapons.js';
import { faceAttack } from './facing.js';
import { PC, P } from './particles.js';
import { BIOMES } from './biomes.js';
import { Dungeon, cryptLords, cryptLook, cryptHasEaNasir } from './dungeon.js';
import { releaseProjectile } from './projectiles.js';
import { slashLands } from './effects.js';
import { BOX_REACH, CRYPT_PUSH } from './tuning.js';
import { grewFrom } from './deck.js';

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
// Crypt names, picked by the crossroads; the night's minute picks the stone.
const CRYPT_KIND = ['Crypt', 'Barrow', 'Tomb', 'Ossuary', 'Sepulchre', 'Vault'];
const CRYPT_OF = ['the Hollow King', 'Saint Aldwyn', 'the Nameless', 'Mourn', 'the Weeping Widow', 'Old Bones', 'the Last Knight', 'the Ashen Monk', 'the Drowned', 'Vesper', 'the Pale Hunt', 'Black Ondra'];
// How many of a crypt's lords, in its banners.
export const LORDS_WORD = ['No', 'One', 'Two', 'Three', 'Four'];
// What a hand-struck weapon is called on to do, for the crypt's banner (Game.enterCrypt).
const STRIKE_VERB = { bow: 'shoot', fireball: 'cast', meteor: 'cast', daggers: 'throw', summon: 'raise the dead', smite: 'smite', roots: 'call the roots', leap: 'leap', crossbow: 'shoot' };
// The ultimates laid over the world rather than about the hero: Overgrowth's vines and the foes
// they hold, the Arrow Rain's storm, Liquidation's copper rings. A change of world (a crypt's door,
// the stairs, a faint) ends them (Game.clearTransient); those about him (persistent effects) go
// with him.
const WORLD_ULTS = new Set(['overgrowth', 'arrowstorm', 'liquidation']);

// The hero and the new enemy list are in place. A chest can hold play
// before the usual grid rebuild, and world.update can wake a guardian
// before that rebuild too. Never query indices from the previous world.
function arrive(g) {
  g.grid.rebuild(g.enemies, g.player.x, g.player.y);
  g.gatherMinions();
}

export const Worlds = {
  enterFloor(n) {
    const f = FLOORS[n - 1];
    // What lies about the floor he leaves comes with him (sweepLoot) before the floor is cleared away.
    this.sweepLoot();
    this.floor = n;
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
    arrive(this);
    this.spawner.resetForFloor(f.phase0);
    this.banner(`Floor ${n}`, f.name, n === 3 ? '#f77622' : '#c0cbdc', 3.2);
    playMusic('dungeon-' + f.theme, { fresh: true });
  },

  descend() {
    if (this.state !== 'play') return;
    this.state = 'descend';
    this.descendT = 0;
    sfx('descend');
  },

  // The Dungeon's stairs (descend): the screen fades out, the next floor comes (enterFloor) with
  // three tenths of his health back, and it fades in.
  tickDescend(rdt) {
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
  },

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
  },

  // Every hero fights by hand below: in a crypt only his own weapon (the knight's sword, the
  // ranger's bow, ...) fights, and only when the player strikes (X or either Shift; a pad's
  // shoulder buttons; a second finger on a touch screen).
  get caveStrike() {
    return !!this.inCrypt;
  },

  activeCryptArm() {
    const worn = this.gear.weapon;
    return this.fieldArm || (worn?.arm && canEquipItem(worn, this.player.id) ? worn.arm : null);
  },

  // Wearing a trial piece switches it to normal equipment rules. Selling it also ends
  // that copy's trial. Another extracted copy can still supply the same technique.
  endItemTrial(item) {
    if (this.trialFinds.delete(item) && !this.trialFinds.size) this.fieldArm = null;
  },

  // The hero's own weapon, or what it evolved into.
  mainWeapon() {
    const id = this.player.hero.weapon;
    return this.player.weapons.find((w) => grewFrom(w, id)) || this.player.weapons.find(isCopper) || null;
  },

  // The foe a blow struck by hand goes for, the way it goes and whether it lands (`lands`: false
  // only for a sword whose sideways swing can reach no foe near him, Hud.drawCryptStrike's STEP
  // BESIDE IT). The Knight's sword (rule: sideways only) goes first for the nearest foe its swing
  // lands on, turned to it standing as Player.strike turns him; with none, for the nearest foe in
  // sight, so he still turns to one coming at him. Every other weapon goes for the nearest foe in
  // sight. No dice.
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
  },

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
  },

  // A blow struck by hand breaks every box about the hero as it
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
  },

  // Whether foe e shows (its body, shadow, glow, name and bar): in a crypt only while the hero sees
  // it, with no wall between them, a box always; anywhere else, all.
  inView(e) {
    return !this.inCrypt || e.prop || this.world.lineOfSight(this.player.x, this.player.y, e.x, e.y);
  },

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
        crypts: this.crypts, boss: this.boss, door: d, warnings: this.warnings,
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
      // stays up here: he goes down on his own feet (Player.clearTerrain).
      p.clearTerrain();
      arrive(this);
      this.snapCam();
      const n = this.world.lordCount, keeper = this.world.keeper;
      const quiet = this.look.sun ? 'Time stands still.' : 'Here the night stands still.';
      const below = `${LORDS_WORD[n] || n} lord${n === 1 ? '' : 's'}${keeper ? ' and a hoard keeper' : ''} sleep${n === 1 && !keeper ? 's' : ''} below`;
      const notice = this.banner(name, this.world.eanasir ? 'Ea-nāṣir waits below. Beware his poor quality copper.' : `${quiet} ${below}`, this.world.eanasir ? '#c28569' : '#b55088', 3.2);
      notice.cryptOnly = true;
      notice.shortSub = this.world.eanasir ? "Beware Ea-nāṣir's copper" : `Clock paused · ${n} lord${n === 1 ? '' : 's'}${keeper ? ' + hoard keeper' : ''}`;
      // The other weapons wait outside: their blades and auras go out until he is back, a fusion's
      // parts' too (Hallowed Aegis's blades and holy ground).
      const main = this.mainWeapon();
      this.eachWeapon((w) => {
        if (w === main || isCopper(w) || !w.fx) return;
        w.fx.dead = true;
        w.fx = null;
        w.cd = Math.min(w.cd, 0.35);
      });
      // A second finger held keeps striking, as a held key does (engine/input.js).
      const keys = input.device === 'touch' ? 'Hold a second finger' : `Press or hold ${input.device === 'pad' ? padKey('RB') : 'X or Shift'}`;
      const copper = p.weapons.some(isCopper);
      const verb = STRIKE_VERB[main?.def.kind] || 'strike';
      const lesson = this.banner(copper ? 'Copper follows you below' : `Your ${main ? main.def.name : 'weapon'} alone`, copper ? 'Copper discs attack automatically. Other weapons wait outside.' : `${keys} to ${verb}`, '#feae34', 4);
      lesson.cryptOnly = true;
      lesson.shortSub = copper ? 'Discs attack automatically' : input.device === 'touch' ? `Hold 2nd finger to ${verb}` : `${keys} to ${verb}`;
      playMusic('crypt');
    });
  },

  // Back up to the forest, by the stairs he came down (whenever he likes), the refuge stairs the
  // first fallen lord uncovers, or the hole the last lord's fall broke, out by the crypt's door. It
  // is sealed behind him for the rest of the run: cleared once its last lord has fallen, else shut
  // with its lords below (lost). Cleared, he is told so in gold with what the dive brought, and a
  // fanfare.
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
      // Held under a screen the swept loot may open (a level-up, a chest, the altar), as every
      // banner is (fadeReal), to be seen in full after.
      this.banner(`${c.name || 'The crypt'} cleared!`, parts.length ? parts.join(' · ') : 'The night goes on', '#fee761', 3.6);
      sfx('milestone');
      this.lockGapT = Math.max(this.lockGapT, LOCK_GAP);
    });
  },

  settleHunt(walkedOut) {
    const c = this.inCrypt, arm = cryptArmFor(this.map.id);
    if (!arm || this.world.eanasir) return null;
    const finds = this.collectedGear.slice(c.gearAtEntry).filter(item => item.arm === arm.id);
    this.lastHunt = { arm: arm.id, keeper: c.keeper, defeated: !!c.keeperFell };
    if (!walkedOut || !finds.length || !canEquipItem(finds[0], this.player.id)) return null;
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
  },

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
  },

  // The world slows and goes dark; then the fade back in, outside (as a journey's).
  tickFaint(rdt) {
    this.faintT += rdt;
    this.fade = Math.min(1, this.faintT / 1.2);
    if (this.faintT >= 1.4) {
      this.wake();
      this.state = 'travel';
      this.travelT = 0.6;
      this.travelGo = null;
    }
  },

  wake() {
    this.settleHunt(false);
    const c = this.inCrypt, door = this.backToForest(), p = this.player;
    this.lost.add(c.key);
    door.sealed = true;
    p.hp = Math.max(1, Math.min(Math.round(c.hp), Math.round(p.maxHp * 0.5)));
    p.invuln = 3;
    this.timeScale = 1;
    this.banner('You wake by the crypt', 'Its door will not open again', '#8b9bb4', 3.2);
  },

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
    this.warnings = f.warnings;
    this.forestState = null;
    this.inCrypt = null;
    this.showMap = false; // the crypt's map closes with it, so the next crypt opens on its start room
    this.banners = this.banners.filter(b => !b.cryptOnly);
    p.x = f.door.x;
    p.y = f.door.y + 12;
    p.invuln = Math.max(p.invuln, 1.5);
    p.clearTerrain(); // and comes back up on his own feet, by the stairs, the hole or waking
    arrive(this);
    this.snapCam();
    playMusic(this.boss && !this.boss.dead ? 'boss' : this.map.music, { resume: true });
    return f.door;
  },

  // Fade out, swap worlds, fade back in.
  travel(go) {
    this.state = 'travel';
    this.travelT = 0;
    this.travelGo = go;
    sfx('descend', { kind: this.inCrypt ? 'exit' : 'enter' });
  },

  // A journey (travel): the screen fades out, the move is made at its darkest (travelGo), and it
  // fades back in.
  tickTravel(rdt) {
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
  },

  // What lies about the world he leaves comes along: a crypt's on the way back up, a Dungeon Run
  // floor's on the way down (its guardian's chest and elixir among it, by stairs that open where
  // it fell), and the last floor's when the run is won (finish). Gems as XP (xp false: at the run's
  // end, where they would raise only the level shown), gold as gold, gear to the finds (queueItem),
  // chests, trophies and an altar to wait their turn (chestQueue, trophyQueue), a floor's elixir
  // drunk; a crypt's stays below, a crypt being no place to heal. Nothing else (a potion, a scroll)
  // comes.
  sweepLoot(xp = true) {
    const p = this.player;
    for (const pk of this.pickups) {
      if (pk.dead) continue;
      if (pk.kind === 'gem') {
        if (xp) p.addXp(pk.value);
      } else if (pk.kind === 'coin' || pk.kind === 'goldpile') {
        // Fortune's double too, as walking over it would give (Pickup.collect).
        this.findGold(p.coinGold(pk.value));
      } else if (pk.kind === 'item') this.queueItem(pk.opts.item);
      else if (pk.kind === 'chest') this.openChest(pk.opts);
      else if (pk.kind === 'trophy') this.takeTrophy(pk.opts);
      else if (pk.kind === 'altar') this.takeAltar();
      else if (pk.kind === 'elixir' && !this.inCrypt) p.heal(p.maxHp * p.potionMul);
      pk.dead = true;
    }
  },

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
  },

  gatherMinions() {
    const p = this.player;
    for (const m of this.minions) {
      m.x = p.x + rand(-12, 12);
      m.y = p.y + rand(-10, 10);
      m.forget(); // the foes it was on are in the world he left
    }
  },

  snapCam() {
    const c = this.cam, p = this.player;
    c.x = p.x - c.W / 2;
    c.y = p.y - 8 - c.H / 2;
  },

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
  },
};
