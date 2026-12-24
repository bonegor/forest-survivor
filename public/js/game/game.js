// A single run: owns every system and runs the update/draw loop. The Game class holds the run's
// state, its clocks, the frame's update and the screen's beats (banners, shake, the big moments);
// the rest of its methods live in parts of their own, installed on its prototype below: the hero's
// build (deck.js), what the run gives him (rewards.js), the horde (horde.js), the fight
// (combat.js), the crypts and floors (worlds.js), his powers and ultimate (powers.js), the run's
// end (run-end.js) and the scene's drawing (scene-draw.js). The tuning they share is tuning.js.

import { diffFor, nightmareFor, moveFor } from '../data/difficulty.js';
import { oathFlags, oathGold } from '../data/oaths.js';
import { dailyDate, dailyOaths } from '../data/daily.js';
import { STALL } from './stall.js';
import { HEROES, startWeapons } from '../data/heroes.js';
import { MAX_WEAPONS, MAX_RELICS } from '../data/weapons.js';
import { isCopper } from '../data/copper.js';
import { DAWN_PHASE, FLOORS, RANKED_BOSS_EVERY } from '../data/waves.js';
import { mapFor } from '../data/maps.js';
import { RANKS } from '../shared/profile.js';
import { sanitizeGear } from '../shared/items.js';
import { SPR } from '../engine/sprites.js';
import { sfx, playMusic, landscapeSound, stairSound } from '../engine/audio.js';
import { ARRIVAL, LOW_HP, CARD_END } from './arrival.js';
import { ULT_LAUNCH } from './ultimate.js';
import { WARN, eventWords, sideWord } from './events.js';
import { rand, damp } from '../engine/util.js';
import { Player } from './player.js';
import { makeEnemyPool } from './enemies.js';
import { Particles } from './particles.js';
import { Numbers } from './numbers.js';
import { Lighting } from './lighting.js';
import { SpatialGrid } from './grid.js';
import { Spawner } from './spawner.js';
import { Forest } from './forest.js';
import { BIOMES } from './biomes.js';
import { Weather } from './weather.js';
import { makeHazards } from './hazards/index.js';
import { Hud } from './hud.js';
import { releaseProjectile } from './projectiles.js';
import { Ring, Beam } from './effects.js';
import { splatSprite } from './fxsprites.js';
import { Hints } from './hints.js';
import { Loot } from './loot/loot.js';
import { Kit } from './loot/kit.js';
import { BANNERS_MOST, CHAMP_FALL, CRYPT_PUSH, CRYPT_STEPS, DAWN_COUNT, DMG_AT_DAWN, DUNGEON_DMG_AT_DAWN, HAND_HIT, oldDmgScale } from './tuning.js';
import { Deck } from './deck.js';
import { Rewards } from './rewards.js';
import { Horde } from './horde.js';
import { Combat } from './combat.js';
import { Worlds } from './worlds.js';
import { Powers } from './powers.js';
import { RunEnd } from './run-end.js';
import { SceneDraw, onScreen } from './scene-draw.js';
import { fitCam } from './hero-stage.js';

// What the menus, the tools and the tests take from the run, wherever it is kept.
export { strikeClip } from './hero-animation.js';
export {
  KNOCKBACK, MOMENT, CHAMP_FALL, HAND_HIT, TROPHY_GOLD, RANKED_LORD_REST, GUARDIAN_HP, MILESTONES, BANNERS_MOST, GEAR_TAKEN,
  DEATH, DAWN_COUNT, FLASH_SOFT, DEATH_PUSH, CRYPT_PUSH, CARD_WEIGHT, SIGNATURE_PITY, HERO_MARK, HERO_BLINK, PROP_HOLD,
  PROP_DROP, BOSS_LOOT, LORD_LOOT, PROP_LOOT, BOX_FIND, POWER_UPS, MAX_SKULLS,
} from './tuning.js';
export { grewFrom, isFiller } from './deck.js';
export { cryptLookFor, cryptName } from './worlds.js';
export { targetable } from './horde.js';
export { DEATH_KINDS } from './combat.js';

export class Game {
  constructor(o) {
    this.mode = o.mode;
    // Normal, Veteran or Elite (data/difficulty.js diffFor), as chosen; Elite without a choice and
    // always on Ranked.
    this.diff = diffFor(o.mode, o.diff);
    this.diffId = this.diff.id;
    // A Nightmare, three times the monsters (data/difficulty.js NIGHTMARE), as chosen: Elite only,
    // never on Ranked.
    this.nightmare = nightmareFor(o.mode, o.nightmare, this.diffId);
    // The oaths the night is sworn under (data/oaths.js): flags (oath.iron
    // and so on) every rule they change reads; none outside Survival.
    this.oath = oathFlags(o.oaths, o.mode);
    // Where the night is spent (data/maps.js): Survival's map as chosen, the Darkwood without one
    // (the tests, the bots, the tools) and for Ranked and the Dungeon Run.
    this.map = mapFor(o.mode, o.map);
    this.settings = o.settings || {};
    // The run's seed (its weather, its crypts, an Abyss's lava or void), rolled; a Daily Night's
    // own in its place (data/daily.js), the roll still made so the dice that follow fall the same.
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
    this.bestBeaten = false; // the Ranked best beaten this run (rankedMilestones, setTime)
    // How fast the hero and the monsters move (data/difficulty.js moveFor): the bots' too.
    this.move = o.move ?? moveFor(o.mode, this.diffId);
    // How many weapons and relics the hero may carry: the Armory's (shared/profile.js metaBonuses:
    // three of each, one more a rank of Arsenal or Reliquary), unless a run says otherwise (the
    // bots try what a hero can do with fewer slots); never more than MAX_WEAPONS, MAX_RELICS.
    this.maxWeapons = Math.min(MAX_WEAPONS, o.maxWeapons ?? o.meta?.weaponSlots ?? MAX_WEAPONS);
    // The Oath of Few Hands: a slot fewer, though never fewer than he starts with (Player).
    if (this.oath.hands) this.maxWeapons = Math.max(startWeapons(HEROES[o.hero] || HEROES.knight).length, this.maxWeapons - 1);
    this.copperLostWeapons = new Set();
    this.copperLostEvos = new Set(); // discoveries survive the curse, including both parts of a fusion
    this.maxRelics = Math.min(MAX_RELICS, o.maxRelics ?? o.meta?.relicSlots ?? MAX_RELICS);
    // What the profile has opened (shared/profile.js openFor): { weapons, relics, ult }, the shared
    // weapons and the relics a run may find and whether the hero's ultimate is open. None given,
    // everything is (the tests, the bots unless they play as a profile).
    this.open = o.open || null;
    // The fusions this browser has seen made (shared/history.js knownFusions), whose recipes the
    // cards may name (fusionKnown); none given, all are (the tests, the bots).
    this.fusions = o.fusions || null;
    // The hero this run brings in once the clock passes his unlock time (shared/profile.js
    // heroUnlockTime), announced as it does (heroMilestone).
    this.unlocks = o.unlocks || null;
    this.time = 0;
    this.floorTime = 0;
    this.frame = 0;
    this.state = 'play'; // play | levelup | chest | paused | dying | faint | dawn | cleared | descend | travel | over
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
    this.stats = { damage: 0, damageTaken: 0, gold: 0, bosses: 0, chests: 0, minHp: 1, fromBoss: 0, fromMobs: 0, fromShots: 0, bossLog: [], killedBy: null, wounds: {} };
    // wounds: the damage taken by who dealt it, a foe by its kind, a boss by his name, a shot as its
    // shooter's (Player.hurt), for the results' wounds line (ui/results.js woundLines).
    this.cam = { x: 0, y: 0, S: 4, W: 480, H: 270, pxW: 1920, pxH: 1080 };
    this.trauma = 0;
    this.hurtFlash = 0;
    this.whiteFlash = 0;
    this.calm = 0;
    this.dawn = 0;
    // The dawn's sweep (victory and tickDawn): the horde it has burned of how many stood, its
    // finale played, its banner and that banner's words before the count.
    this.dawnBurned = 0;
    this.dawnFoes = 0;
    this.dawnLit = false;
    this.dawnBanner = null;
    this.dawnSay = '';
    this.magnetAll = 0;
    this.skulls = 0; // Cursed Skulls taken this run (cursedSkull)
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
    // Every piece of gear found this run, in the order found (queueItem). Each stays sealed for the
    // results until the player wears it, stashes it or sells it mid-run (Kit: wear, stashFind, take).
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
    this.evoReady = []; // weapons ready in chest order, one per chest (update: evolvable)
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
    // The beats only the screen feels: a champion's fall and a blow by hand landing hold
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
    // The special ability is locked at first. Until a run with the hero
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
      // And what that weather does to the fight, where the look says (game/hazards: the
      // Frostfell's gusts, the Sunscorch's duststorm haze); none in the Darkwood.
      this.hazards = makeHazards(this, this.look);
      this.player.x = this.world.start.x;
      this.player.y = this.world.start.y;
      playMusic(this.map.music, { fresh: true });
    }
    for (const id of startWeapons(HEROES[o.hero])) this.addWeapon(id);
    this.syncGearWeapons();
    this.syncCam();
    this.cam.x = this.player.x - this.cam.W / 2;
    this.cam.y = this.player.y - this.cam.H / 2;
    // A new save's first nights on Normal (data/difficulty.js BLESSING: the game screen's
    // o.blessing, its seconds): a Protection shrine's buff for the first minute, its bar and seconds on
    // the HUD. Told before the map's name, so a banner the screen adds after it (the strongbox's) takes
    // this one's place, not the map's. No dice: a Map's set and a banner.
    if (o.blessing > 0) {
      this.player.addBuff('protection', o.blessing);
      this.banner("The caravan's blessing", `Half damage for your first ${o.blessing} seconds`, '#63c74d', 3);
    }
    // The map's name over its night; Ranked has its own.
    if (this.mode === 's15') this.banner(this.map.name, 'Survive 15 minutes and defeat the final boss', this.map.color, 3.5);
    else if (this.mode === 'ranked') {
      this.banner('Unlimited Survival', 'Collect gems early. Full horde at 2:00.', '#f6757a', 3.5);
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

  // The developer panel's: the night's clock set to any second, and all that runs by it with it.
  // The horde comes from that minute's pocket by itself (phase); timed swarms and bosses whose
  // time has passed count as done, and those still to come, after a jump back too, wait for
  // theirs: none comes on the jump itself. A Dungeon floor's clock moves as far; Ranked's rank and
  // best are as they would be. The game's own clock (clock: hit cooldowns, animations) runs on
  // unbroken, so nothing waits out a jump back.
  setTime(seconds) {
    const t = Math.max(0, seconds), d = t - this.time, sp = this.spawner;
    this.time = t;
    this.world.seals?.seek(t);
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
      this.bestBeaten = this.rankedBest > 0 && this.recordTime > this.rankedBest;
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

  // A blow struck by hand in a crypt landed (hitEnemy): a low knock, and the world, the hero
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

  // An evolution (or a fusion) collected from its chest lands on the hero (COLLECT on ui/chest.js's
  // ChestOverlay): a beam and a ring in the new weapon's colour. No dice, no push, no particles, no
  // sound (its stinger has played).
  evolutionLanded(color) {
    const p = this.player;
    this.effects.push(new Beam(this, p.x, p.y, color, 1.2, 150), new Ring(this, p.x, p.y, 4, 80, 0.6, color, true, 2));
  }

  // Sleeping camps off camera and unopened crypt rooms put no pressure on the HUD.
  // Count only until the first crowded screenful, and only when a notice needs room.
  get crowdedScreen() {
    if (this.hostileCount < 100) return false;
    let n = 0;
    for (const e of this.enemies) {
      if (e.dead || e.prop || !onScreen(this.cam, e.x, e.y, 0)) continue;
      if (this.inCrypt && (!this.world.seenAt(e.x, e.y) || !this.inView(e))) continue;
      if (++n === 100) return true;
    }
    return false;
  }

  // At most BANNERS_MOST at once. The oldest gives way and a repeated title replaces its twin.
  banner(title, sub = '', color = '#ffffff', dur = 2.4) {
    const twin = this.banners.findIndex((b) => b.title === title);
    if (twin >= 0) this.banners.splice(twin, 1);
    const b = { title, sub, color, dur, t: 0, compact: this.crowdedScreen };
    this.banners.push(b);
    if (this.banners.length > BANNERS_MOST) this.banners.shift();
    return b;
  }

  // Whether a banner can come up without pushing the oldest off (banner): a first-run hint waits
  // for that (hints.js say).
  get bannerRoom() {
    // Let optional hints and Codex unlocks take turns during a heavy wave. Urgent
    // events still go straight to banner() and can use both slots.
    return !this.banners.length || (this.banners.length < BANNERS_MOST && !this.crowdedScreen);
  }

  // Whether a first-run hint must wait (hints.js): while an event's warning, the ultimate's cut-in, a
  // boss's name card or the stir before him has the screen, and whenever the battlefield isn't what
  // is shown (a level-up, a chest, a find, the pause, a fall, a crossing). It is neither drawn nor
  // run down meanwhile (Game.fadeReal, Hud.drawBanners), so a hint is never spent unseen, as a gem's
  // would be under the first level-up's cards, which come a second or two after it.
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

  // An event about to come (Spawner.warn): its banner in its own words, its family's sting, and its
  // side for the edge arrow (a swarm comes from opposite the way it heads; a pack from its point).
  eventWarning(ev) {
    const R = Math.hypot(this.cam.W, this.cam.H) * 0.55;
    const from = ev.type === 'swarm' ? [-Math.cos(ev.dir) * R, -Math.sin(ev.dir) * R] : ev.type === 'pack' && ev.off ? ev.off : null;
    const words = eventWords(ev, from ? sideWord(from) : '', this.map.side), title = words[0];
    // The last stand on a map spent by day (the Sunscorch, the Frostfell) has no night to name: its
    // horrors are the map's own beyond (data/maps.js side: the dunes, the snows).
    const sub = ev.type === 'stand' && this.look.sun ? `Every horror of the ${this.map.side} closes in` : words[1];
    // A batch's swarms each say which they are (data/waves.js batchEvents), "2 of 4".
    const which = ev.of > 1 ? `${ev.batch + 1} of ${ev.of}` : '';
    this.banner(title, [sub, which].filter(Boolean).join(' · '), '#e43b44', WARN.lead + 0.4);
    sfx('warn' + ev.type, { from, kind: ev.enemy });
    this.warnings.push({ ev, from, t: 0 });
  }

  // Reward screens and pause return to safe collection once the level has been completed.
  get playState() {
    return this.levelComplete ? 'cleared' : 'play';
  }

  // Whether a screen stands over the run and holds it still: a level-up, the pause, or 'chest', the
  // state a chest's, a trophy's, an altar's and Nanni's screens all share (ui/gamescreen.js).
  get screenUp() {
    return this.state === 'levelup' || this.state === 'chest' || this.state === 'paused';
  }

  // The camera fitted to the screen (hero-stage.js fitCam).
  syncCam() {
    fitCam(this.cam);
  }

  // What runs by real time, under the cards as well (an open screen freezes the rest of the run):
  // the flashes and the shake fade, a slow motion runs out (so it can't resume when the screen
  // closes), and a big beat (moment) counts down. The shake fades by 1.6 a second.
  fadeReal(rdt) {
    this.trauma = Math.max(0, this.trauma - rdt * 1.6);
    this.hurtFlash = Math.max(0, this.hurtFlash - rdt * 2);
    this.whiteFlash = Math.max(0, this.whiteFlash - rdt * 1.5);
    this.momentT = Math.max(0, this.momentT - rdt);
    // The rain goes on under the cards and a chest's screen; only the pause lets it fade (Weather.hear).
    if (this.weather && (this.state === 'levelup' || this.state === 'chest')) this.weather.hear(rdt);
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
    // screen (screenUp; Hud.drawBanners hides them there), so one that came just before a screen
    // opened is seen in full after it.
    const hidden = this.screenUp;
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
    // Weapons ready to evolve, first in line first (EVOLVE READY on their slots and on the chests lying about),
    // or with none, the two it will fuse (marked and glowing alike), as rollChest takes them.
    this.evoReady = this.evolvable();
    this.fuseReady = this.evoReady.length ? null : this.fusable();
    if (this.screenUp || this.state === 'over') return;
    // The ultimate's launch stops the world for a moment: the hero (and the HUD) go on; so does a
    // champion's fall (impact).
    const pdt = held ? 0 : Math.min(rdt, 1 / 30) * this.timeScale, dt = this.ultStop > 0 || this.impactT > 0 ? 0 : pdt;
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
    if (this.state === 'play') {
      // A boss nearly done: a slow drum of its own (not the hero's quickening heart's sound, so
      // neither cuts the other off), and its bar pulses (Hud.drawBoss).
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
    } else if (this.state === 'dying') this.tickDying(rdt);
    else if (this.state === 'faint') this.tickFaint(rdt);
    else if (this.state === 'descend') this.tickDescend(rdt);
    else if (this.state === 'travel') this.tickTravel(rdt);
    else if (this.state === 'dawn') this.tickDawn(rdt, dt);
    else if (this.state === 'cleared') p.update(dt);

    this.world.update(dt);
    if (this.weather) this.weather.update(dt);
    if (!this.headless && this.state === 'play') landscapeSound(this);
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
      this.world.seals?.update(this);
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
      const before = d.push || 0;
      d.push = on && p.vy < -10 ? before + dt : 0;
      if (!on) continue;
      this.cryptDoor = d;
      if (d.push) stairSound(before, d.push, CRYPT_PUSH, 'enter');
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
      const ready = this.state === 'play';
      const presenting = this.momentRunning || this.pendingLevels > 0 || this.chestQueue.length;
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
}

// Each part's methods and getters on Game's prototype, as a class body's own are (not enumerable,
// getters kept as getters). No part may name a method the class or another part has: it would
// replace that one unseen.
for (const part of [Deck, Rewards, Horde, Combat, Worlds, Powers, RunEnd, SceneDraw]) {
  for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(part))) {
    if (Object.hasOwn(Game.prototype, name)) throw new Error(`Game.${name} is defined twice`);
    Object.defineProperty(Game.prototype, name, { ...d, enumerable: false });
  }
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
