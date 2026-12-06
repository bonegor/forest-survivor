// Boss behaviour. Each AI returns [dirX, dirY, speedMultiplier] per frame and
// schedules telegraphed attacks so every hit can be dodged.
//
// The four AIs are the night's four bosses' own kits. A new map's boss (data/enemies.js, 28 October
// 2026) fights with one of them (def.kit: the Pharaoh and the Pit Lord as the Bone King, the Frost
// Giant as the Butcher, the Thorn Queen as the Lich) and brings his own shot (def.bolt), his own
// summons (def.summon), his own blast (def.blast, an effects.js style), his own words (def.lines, by
// what the kit says them at: summon; enrage and dash; rage and meteor) and his own particle colours
// (def.sparks, palette keys: the Lich's blink, the Butcher's dust). Each is the kit's own where a
// boss has none, so the four fight as they always did, draw for draw.

import { sfx } from '../engine/audio.js';
import { rand, TAU, pick } from '../engine/util.js';
import { EnemyShot, SHOT_LOOK } from './projectiles.js';
import { Telegraph, Explosion, Ring } from './effects.js';
import { boneKingSweep, sweepHitsPlayer } from './boneking-sweep.js';
import { BoneKingSweepWarning } from './boneking-sweep-fx.js';
import { PC, P } from './particles.js';
import { faceAttack } from './facing.js';
import { foeName, shotName, bossOf } from './names.js';
import { runMech } from './boss-mechanics.js';

const distP = (e) => Math.hypot(e.g.player.x - e.x, e.g.player.y - e.y);
const angP = (e) => Math.atan2(e.g.player.y - e.y, e.g.player.x - e.x);
function pursue(e, speed) {
  const d = e.g.world.steer(e, e.g.player);
  return [d[0], d[1], speed];
}
// A boss left several rooms behind must approach before starting another
// attack at the hero's feet. World distance keeps the fight consistent on phones.
const ENGAGE_RANGE = 280;
// The Butcher's charge: BUTCHER_DASH.spd px/s at the pace the night's monsters walk (Enemy.update: the
// difficulty's speed, the run's walking speed, Normal's foePace) for BUTCHER_DASH.t s. Its red line is
// as long as that and his touch beyond it (e.r + p.r past where the charge stops), and as wide as his
// touch reaches (e.r + p.r each side), so every charge can be dodged by stepping out of the red
// (27 October 2026: it was a fixed 200 x 26).
const BUTCHER_DASH = { spd: 290, t: 0.7 };

// A boss's telegraphed blow lands only while that same boss stands. Once it falls, its body
// goes back to the pool and may come out again as another monster, with a new id.
const still = (e, id) => !e.dead && e.id === id;
const bossDamage = (g, damage) => damage * (1 + (g.dmgScale - 1) * 0.6) * g.bossPower;
const BONE_KING_SWEEP_WINDUP = 0.7;
const BONE_KING_SWEEP_DAMAGE = 20;
// How many times longer than Elite's a boss's warned blow is warned: as much longer as the hero
// walks slower (the difficulty's pace: Veteran's 0.8, Normal's 0.56), so he has as many steps to
// get out of the red on every difficulty, Elite's being the tuned ones (the 22 November 2026
// review: on Normal the first slam left a tenth of a second, the Demon Lord's nova none). Elite,
// Ranked and Nightmare have no pace: exactly 1, every warning as it was. From the difficulty, not
// g.move, which tests and tools set as they like. The boss's hold and pose stretch with it; his
// cooldowns, damage and reach do not.
export const warnSlow = (g) => 1 / (g.diff?.pace ?? 1);
// The fans that flew unwarned (Azgaroth's, and Neferkhet's and Belzakor's in their second phase)
// show each bolt's lane in red for FAN.wind s first, aimed where the hero stood as they rose and
// held there, FAN.len px out from the chest (the 22 November 2026 review).
const FAN = { wind: 0.45, len: 130 };

function say(e, text, dur = 2.2) {
  e.speech = { text, t: dur };
}

// Where each kit's fight turns (its share of his health left), the Demon Lord's twice: what the
// kits below test, and the gold marks on his bar (Hud.drawBoss: phaseMarks).
export const PHASE_AT = { boneking: [0.5], butcher: [0.3], lich: [0.5], demonlord: [0.55, 0.25] };
const NO_MARKS = [];
export const phaseMarks = (e) => (e.boss && PHASE_AT[e.def.kit ?? e.type]) || NO_MARKS;

// A boss's fight turning (the review of 22 November 2026: five of the eight changed phase in
// silence): his line, the boss horn, a shake and a ring in his colour, as the Demon Lord always had.
// Nothing rolls and nothing moves (no shove: a seeded run's dice stay where they were).
function enrage(e, text) {
  const g = e.g;
  say(e, text);
  sfx('boss');
  g.shake(0.6);
  g.effects.push(new Ring(g, e.x, e.y, 6, 120, 0.7, e.def.color, false, 3));
}

// A boss's own particle colours (def.sparks, palette keys), as the particles take them: worked out
// once a set. Null for a boss without (his kit's own then).
const SPARKS = new Map();
function sparksOf(e) {
  const keys = e.def.sparks;
  if (!keys) return null;
  let cols = SPARKS.get(keys);
  if (!cols) SPARKS.set(keys, (cols = [...keys].map((k) => PC[k])));
  return cols;
}

// The ring round a boss's blast, by its style: a fire's gold, a frost's ice, a holy one's gold, the
// Bone King's dark nova's grave violet and the Butcher's slam's blood (the old pink for any other).
const BLAST_RING = { fire: '#fee761', frost: '#c8f4ec', holy: '#fee761', dark: '#68386c', blood: '#a22633' };
// And the blast's own look over its style's (effects.js EXPLO): the dark nova and the bloody slam
// were one pink-white flash, neither dark nor bloody (the review of 22 November 2026), so each burns
// in its own colours, its ring rimmed dark, round no white heart.
const BLAST_LOOK = {
  dark: { ring: '#b55088', edge: '#181425', glow: '#68386c', core: false },
  blood: { ring: '#e43b44', edge: '#3e2731', glow: '#a22633', core: false },
};

// by: who struck it, as the results name the blow that slew the hero; boss: the boss's name alone,
// for the results' wounds (names.js bossOf).
function blast(g, x, y, r, dmg, style, by, boss = null) {
  g.effects.push(new Explosion(g, x, y, r, style, undefined, BLAST_LOOK[style]));
  g.effects.push(new Ring(g, x, y, 4, r * 1.1, 0.4, BLAST_RING[style] || '#f6757a'));
  const p = g.player;
  // As a boss's touch grows with the night (Enemy.update): 0.6 of the night's own growth (Game.dmgScale), so a
  // warned slam late in the night never hurts less than a stray bolt (27 October 2026).
  if (Math.hypot(p.x - x, p.y - y) < r + p.r) p.hurt(bossDamage(g, dmg), null, by, boss, 'warned');
  g.shake(0.45);
  sfx('slam');
}

// A shot leaves the boss's chest (10 px up, as much higher as he is drawn bigger: the Lich), or
// opts.out px out from it along its own line.
function shoot(g, e, ang, kind, speed, dmg, opts) {
  const out = (opts && opts.out) || 0;
  g.eshots.push(new EnemyShot(g, e.x + Math.cos(ang) * out, e.y - 10 * e.scale + Math.sin(ang) * out, ang, speed, dmg * g.dmgScale * g.bossPower, kind, { ...opts, by: shotName(e, kind), boss: bossOf(e) }));
}

// A ring's and a fan's shots know the turn from one to the next (gap), so each is drawn no wider
// than the room it has as the volley opens (EnemyShot.bloom: only a picture).
function ring(g, e, n, kind, speed, dmg, off = 0, opts) {
  const o = { ...opts, gap: TAU / n };
  for (let i = 0; i < n; i++) shoot(g, e, off + (i / n) * TAU, kind, speed, dmg, o);
  sfx('enemyshot');
}

function fan(g, e, n, spread, kind, speed, dmg, opts) {
  const a0 = opts?.aim ?? angP(e);
  const o = { ...opts, gap: spread };
  for (let i = 0; i < n; i++) shoot(g, e, a0 + (i - (n - 1) / 2) * spread, kind, speed, dmg, o);
  sfx('enemyshot');
}

function strike(g, e, x, y, r, dmg, delay, style = 'fire') {
  const by = foeName(e), boss = bossOf(e), id = e.id;
  // Lands only while its caster stands (still): the Demon Lord's meteors fall no more once he has (27 October 2026).
  g.effects.push(new Telegraph(g, {
    shape: 'circle', x, y, r, dur: delay * warnSlow(g),
    onDone: () => {
      if (still(e, id)) blast(g, x, y, r, dmg, style, by, boss);
    },
  }));
}

// Stands casting for t s, in a pose of its sprite's if it has one (Enemy.frameIndex). A warned
// blow's pose winds up k times slower up to its release at `warn` s (Elite's), so it lands as the
// blast does (warnSlow; boss-animation.js poseClock).
function cast(e, t, pose = null, warn = 0, k = 1) {
  e.state = 'cast';
  e.stateT = t;
  strikePose(e, pose);
  e.poseWarn = warn;
  e.poseK = k;
}

// A pose played from now, cast or not.
function strikePose(e, pose) {
  e.pose = pose;
  e.poseAt = e.life;
  e.poseWarn = 0;
  e.poseK = 1;
}

function casting(e, dt) {
  if (e.state !== 'cast') return false;
  e.stateT -= dt;
  if (e.stateT <= 0) e.state = 'move';
  return true;
}

function warnBoneKingSweep(e) {
  const g = e.g, p = g.player;
  const aim = angP(e);
  const face = faceAttack(e.face, false, p.x - e.x, p.y - e.y);
  const area = boneKingSweep(e.x, e.y, face, e.drawScale);
  const recovery = (e.spr.poses.volley.length - 3) / e.spr.poseFps;
  // The wind-up pose is one held frame (Enemy.frameIndex), so only its length stretches.
  const wind = BONE_KING_SWEEP_WINDUP * warnSlow(g);
  e.face = face;
  cast(e, wind + recovery, 'sweepWind');
  g.effects.push(new BoneKingSweepWarning(g, {
    area,
    dur: wind,
    follow: e,
    active: () => e.state === 'cast' && e.pose === 'sweepWind' && e.face === face &&
      !e.sleeping && !e.dormant && e.lullT <= 0 && e.fearT <= 0 && e.confuseT <= 0,
    onDone(points) {
      cast(e, recovery, 'sweep');
      fan(g, e, 5, 0.22, 'bone', 115, 12, { aim });
      if (sweepHitsPlayer(points, p)) {
        p.hurt(bossDamage(g, BONE_KING_SWEEP_DAMAGE), null, `${foeName(e)}'s sword sweep`, bossOf(e), 'warned');
      }
    },
  }));
}

// A fan of n bolts warned first (FAN): a red lane along each, from his chest where they will leave
// it, as wide as a bolt reaches either side of it (its r and the hero's: feet out of the red are
// safe, as with the Butcher's line), aimed where the hero stands now and held there. He stands
// winding up in 'fanWind' (FAN.wind s, longer as the hero walks slower: warnSlow), then looses them
// all down the lanes and stands `rest` s more in his volley's pose. The lanes go with him if he
// falls, and nothing flies (Telegraph follow); n is the phase's as the lanes rose, so a phase
// changing mid-wind looses no more bolts than were shown.
function warnFan(e, n, spread, kind, speed, dmg, rest) {
  const g = e.g, id = e.id, aim = angP(e), oy = -10 * e.scale, k = warnSlow(g), wind = FAN.wind * k;
  const w = 2 * ((SHOT_LOOK[kind]?.r ?? 3) + g.player.r);
  cast(e, wind + rest, 'fanWind', FAN.wind, k);
  for (let i = 0; i < n; i++) {
    g.effects.push(new Telegraph(g, {
      shape: 'line', x: e.x, y: e.y + oy, oy, ang: aim + (i - (n - 1) / 2) * spread, len: FAN.len, w, dur: wind, follow: e,
      onDone: i < n - 1 ? null : () => {
        if (!still(e, id)) return;
        fan(g, e, n, spread, kind, speed, dmg, { aim });
        strikePose(e, 'volley');
      },
    }));
  }
}

// A boss's AI (Enemy.ai): its kit's, and a map boss's mechanic of his own after it (def.mech,
// boss-mechanics.js), the kit standing still while Sylvaine is dazed by a loop of the Fae Thread.
// One function a boss kind, made once.
const AI_OF = new Map();
// On a Dungeon Run floor (throughWalls) a boss standing in the rock between attacks only walks at the
// hero: no kit starts an attack there, as the horde's casters hold fire in it (Enemy.caster), for the
// hero's shots break on the rock while a nova, slam or meteor would land through it. An attack begun
// in the open (a cast, or the Butcher's aim, dash and recovery) plays out wherever it carries him, so
// a charge that runs into the rock finishes along its line. He still walks through walls.
export function bossAI(def, type) {
  const kit = BOSS_AI[def.kit ?? type];
  if (!kit) return kit;
  let ai = AI_OF.get(type);
  if (!ai) {
    ai = (e, dt) => {
      if (def.mech && e.data.dazedT > 0) {
        e.data.dazedT -= dt;
        return [0, 0, 0];
      }
      const g = e.g;
      if (g.world.throughWalls && e.state === 'move' && g.world.solid(e.x, e.y)) {
        const d = g.world.steer(e, g.player);
        return [d[0], d[1], 1];
      }
      const distance = distP(e);
      const r = kit(e, dt, distance);
      if (def.mech && distance <= ENGAGE_RANGE) runMech(e, dt);
      return r;
    };
    AI_OF.set(type, ai);
  }
  return ai;
}

export const BOSS_AI = {
  boneking(e, dt, distance = distP(e)) {
    const g = e.g;
    // His second phase below half his health, or from the first under the Oath of Kings (fierce),
    // told as it comes (enrage).
    e.phase = e.fierce || e.hp / e.maxHp < PHASE_AT.boneking[0] ? 1 : 0;
    if (e.phase && !e.data.enraged) {
      e.data.enraged = true;
      enrage(e, e.def.lines?.enrage ?? 'THE CROWN DOES NOT FALL!');
    }
    const inCast = casting(e, dt);
    // His cooldowns run on through his five-bone attack (the sword sweep, the warned fan), so it
    // comes every 3.75 s as it did when the fan flew unwarned.
    if (inCast && e.pose !== 'sweepWind' && e.pose !== 'sweep' && e.pose !== 'fanWind' && e.pose !== 'volley') return [0, 0, 0];
    e.cdT -= dt;
    e.cd2 -= dt;
    e.cd3 -= dt;
    if (inCast) return [0, 0, 0];
    if (e.cdT <= 0 && distance < 160) {
      e.cdT = e.phase ? 4.6 : 6.4;
      const k = warnSlow(g);
      cast(e, 1.15 + (k - 1) * 1, 'nova', 1, k);
      const R = 64, id = e.id;
      g.effects.push(new Telegraph(g, {
        shape: 'circle', x: e.x, y: e.y, r: R, dur: 1 * k, follow: e,
        onDone: () => {
          if (!still(e, id)) return;
          blast(g, e.x, e.y, R, 24, e.def.blast ?? 'dark', foeName(e), bossOf(e));
          // Each bone sets off out along its own line, about 10 px from the next (19 px round
          // him, 25 for the ring of 15), so the ring never stacks on one point.
          ring(g, e, e.phase ? 15 : 11, e.def.bolt ?? 'bone', 85, 11, rand(TAU), { out: e.phase ? 25 : 19 });
        },
      }));
      return [0, 0, 0];
    }
    if (e.cd2 <= 0 && distance <= ENGAGE_RANGE) {
      e.cd2 = e.phase ? 9 : 12.5;
      cast(e, 0.9, 'summon');
      if (Math.random() < 0.6) say(e, pick(e.def.lines?.summon ?? ['RISE, MY SERVANTS!', 'KNEEL BEFORE YOUR KING!', 'THE DEAD OBEY ME!']));
      g.summonRing(e.def.summon ?? 'skeleton', e.phase ? 10 : 7, 72, { elite: false });
      sfx('boss');
      return [0, 0, 0];
    }
    if (e.phase && e.cd3 <= 0 && distance <= ENGAGE_RANGE) {
      // Five bones, the middle one at the hero; every 3.75 s, so as few as four a volley would be.
      // The King's own come after his sword sweep; a map boss's fan is warned in lanes (warnFan).
      e.cd3 = 3.75;
      if (e.type === 'boneking') warnBoneKingSweep(e);
      else warnFan(e, 5, 0.22, e.def.bolt ?? 'bone', 115, 12, 0.1);
      return [0, 0, 0];
    }
    return pursue(e, e.phase ? 1.3 : 1);
  },

  butcher(e, dt, d = distP(e)) {
    const g = e.g, p = g.player;
    e.phase = e.fierce || e.hp / e.maxHp < PHASE_AT.butcher[0] ? 1 : 0;
    if (e.phase && !e.data.enraged) {
      e.data.enraged = true;
      enrage(e, e.def.lines?.enrage ?? 'NOW I AM ANGRY!');
    }
    e.cdT -= dt;
    e.cd2 -= dt;
    switch (e.state) {
      case 'aim':
        e.stateT -= dt;
        e.shake = 1;
        if (e.stateT <= 0) {
          e.state = 'dash';
          e.stateT = BUTCHER_DASH.t;
          e.shake = 0;
          sfx('charge');
        }
        return [e.lockX, e.lockY, 0];
      case 'dash': {
        e.stateT -= dt;
        // His dust: his own (sparks: the Frost Giant's snow) picked by the throw that lets it fly, so
        // the Butcher's ash takes no more dice than it did.
        const r = Math.random(), dust = sparksOf(e);
        if (r < 0.8) g.particles.emit(e.x + rand(-6, 6), e.y, 0, -e.lockX * 40, -e.lockY * 40, 10, 0.4, 2, dust ? dust[Math.floor(r * 10) % dust.length] : PC.a, P.FADE, 2);
        if (e.stateT <= 0) {
          e.state = 'recover';
          e.stateT = e.phase ? 0.3 : 0.6;
          g.shake(0.25);
        }
        return [e.lockX, e.lockY, BUTCHER_DASH.spd / e.spd];
      }
      case 'recover':
        e.stateT -= dt;
        if (e.stateT <= 0) e.state = 'move';
        return [0, 0, 0];
      case 'cast':
        casting(e, dt);
        return [0, 0, 0];
      default:
        break;
    }
    if (e.cdT <= 0 && d < 220) {
      e.cdT = e.phase ? 2.8 : 4.6;
      e.state = 'aim';
      // Aimed as much longer as the hero walks slower (warnSlow): the line to step out of is as wide.
      e.stateT = (e.phase ? 0.55 : 0.8) * warnSlow(g);
      const a = angP(e);
      e.lockX = Math.cos(a);
      e.lockY = Math.sin(a);
      e.face = faceAttack(e.face, false, e.lockX, e.lockY);
      const len = BUTCHER_DASH.spd * g.diff.speed * g.move * (g.diff.foePace ?? 1) * BUTCHER_DASH.t + e.r + p.r;
      g.effects.push(new Telegraph(g, { shape: 'line', x: e.x, y: e.y, ang: a, len, w: 2 * (e.r + p.r), dur: e.stateT }));
      if (Math.random() < 0.35) say(e, pick(e.def.lines?.dash ?? ['FRESH MEAT!', 'COME HERE!', 'MEAT FOR THE HOOKS!']), 1.6);
      return [0, 0, 0];
    }
    if (e.cd2 <= 0 && d < 70) {
      e.cd2 = 5;
      const k = warnSlow(g), id = e.id;
      cast(e, 0.95 + (k - 1) * 0.85, 'slam', 0.85, k);
      g.effects.push(new Telegraph(g, {
        shape: 'circle', x: e.x, y: e.y, r: 54, dur: 0.85 * k, follow: e,
        onDone: () => {
          if (still(e, id)) blast(g, e.x, e.y, 54, 30, e.def.blast ?? 'blood', foeName(e), bossOf(e));
        },
      }));
      return [0, 0, 0];
    }
    return pursue(e, e.phase ? 1.45 : 1);
  },

  lich(e, dt, d = distP(e)) {
    const g = e.g, p = g.player;
    e.phase = e.fierce || e.hp / e.maxHp < PHASE_AT.lich[0] ? 1 : 0;
    if (e.phase && !e.data.enraged) {
      e.data.enraged = true;
      enrage(e, e.def.lines?.enrage ?? 'DEATH HAS MORE TO SHOW YOU.');
    }
    if (casting(e, dt)) return [0, 0, 0];
    e.cdT -= dt;
    e.cd2 -= dt;
    e.cd3 -= dt;
    e.data.off = (e.data.off || 0) + dt * 0.6;
    if (d > ENGAGE_RANGE) return pursue(e, 1.2);
    if (e.cdT <= 0) {
      e.cdT = e.phase ? 2 : 2.7;
      const bolt = e.def.bolt ?? 'skullbolt';
      ring(g, e, e.phase ? 16 : 12, bolt, 58, 13, e.data.off);
      if (e.phase) fan(g, e, 3, 0.3, bolt, 70, 13, { homing: 0.9, life: 5 });
      cast(e, 0.35, 'volley');
      return [0, 0, 0];
    }
    // Blinks away when cornered, but not right after a blink: melee gets a window.
    if (e.cd2 <= 0 || (d < 45 && e.cd2 < 3.5)) {
      e.cd2 = rand(8, 11);
      // Blink away in a puff of grave-light (or of his own: the Thorn Queen's petals).
      const puff = sparksOf(e);
      g.particles.burst(e.x, e.y - 12 * e.scale, 0, 24, puff ?? [PC.l, PC.L, PC.e], 90, 0.6, 2, P.GLOW | P.FADE, { vz: 40 });
      const a = rand(TAU), r = rand(85, 120);
      const spot = g.world.freeSpot(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r) || { x: e.x, y: e.y };
      e.x = spot.x;
      e.y = spot.y;
      g.particles.burst(e.x, e.y - 12 * e.scale, 0, 24, puff ?? [PC.l, PC.L, PC.w], 90, 0.6, 2, P.GLOW | P.FADE, { vz: 40 });
      sfx('teleport');
      cast(e, 0.5, 'blink');
      return [0, 0, 0];
    }
    if (e.cd3 <= 0) {
      e.cd3 = e.phase ? 9 : 12;
      if (Math.random() < 0.5) say(e, pick(e.def.lines?.summon ?? ['YOUR SOUL IS MINE.', 'DEATH IS ONLY THE BEGINNING.', 'SERVE ME IN DEATH!']));
      g.summonRing(e.def.summon ?? 'ghost', e.phase ? 8 : 6, 80);
      cast(e, 0.8, 'summon');
      return [0, 0, 0];
    }
    // Keep a respectful distance and drift sideways.
    const a = angP(e);
    if (d < 85) return [-Math.cos(a), -Math.sin(a), 1.05];
    if (d > 160) return [Math.cos(a), Math.sin(a), 1.2];
    const side = Math.sin(e.life * 0.7) > 0 ? 1 : -1;
    return [-Math.sin(a) * side, Math.cos(a) * side, 0.8];
  },

  demonlord(e, dt, d = distP(e)) {
    const g = e.g, p = g.player;
    const hpf = e.hp / e.maxHp;
    const phase = hpf < PHASE_AT.demonlord[1] ? 2 : hpf < PHASE_AT.demonlord[0] || e.fierce ? 1 : 0;
    if (phase > e.phase) {
      e.phase = phase;
      const rage = e.def.lines?.rage;
      // His line, the horn, a shake and a ring in his colour (Azgaroth's '#f77622').
      enrage(e, rage ? rage[phase - 1] : phase === 2 ? 'I WILL BURN THIS WORLD!' : 'YOU DARE?!');
    }
    // His cooldowns run on through his fan's warning (warnFan), so his volleys, meteors, nova and
    // summons come as often as when the fan flew unwarned; the 0.4 s he stands after it is his rest.
    const inCast = casting(e, dt);
    if (inCast && e.pose !== 'fanWind') return [0, 0, 0];
    e.cdT -= dt;
    e.cd2 -= dt;
    e.cd3 -= dt;
    e.data.cd4 = (e.data.cd4 ?? 6) - dt;
    if (inCast) return [0, 0, 0];
    const pursuit = e.phase === 0 ? 1 : e.phase === 1 ? 1.15 : 1.35;
    if (d > ENGAGE_RANGE) return pursue(e, pursuit);
    if (e.cdT <= 0) {
      e.cdT = [3.6, 2.8, 2][e.phase];
      warnFan(e, [5, 7, 9][e.phase], 0.2, e.def.bolt ?? 'firebolt', 105, 15, 0.4);
      return [0, 0, 0];
    }
    if (e.cd2 <= 0) {
      e.cd2 = [8.5, 7, 5.5][e.phase];
      const n = [6, 9, 12][e.phase];
      for (let i = 0; i < n; i++) {
        const a = rand(TAU), r = i === 0 ? 0 : rand(16, 110);
        strike(g, e, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 24, 22, 1.05 + i * 0.07, e.def.blast ?? 'fire');
      }
      if (Math.random() < 0.5) say(e, pick(e.def.lines?.meteor ?? ['BURN!', 'THE SKY FALLS!', 'KNEEL IN ASH!']), 1.6);
      cast(e, 0.6, 'meteor');
      return [0, 0, 0];
    }
    if (e.data.cd4 <= 0 && d < 85) {
      e.data.cd4 = 5;
      const k = warnSlow(g), id = e.id;
      cast(e, 1 + (k - 1) * 0.9, 'nova', 0.9, k);
      g.effects.push(new Telegraph(g, {
        shape: 'circle', x: e.x, y: e.y, r: 84, dur: 0.9 * k, follow: e,
        onDone: () => {
          if (!still(e, id)) return;
          blast(g, e.x, e.y, 84, 32, e.def.blast ?? 'fire', foeName(e), bossOf(e));
          ring(g, e, 16, e.def.bolt ?? 'firebolt', 90, 12, rand(TAU));
        },
      }));
      return [0, 0, 0];
    }
    if (e.cd3 <= 0) {
      e.cd3 = [13, 11, 9][e.phase];
      g.summonRing(e.def.summon ?? 'imp', [6, 8, 10][e.phase], 90);
      cast(e, 0.7, 'summon');
      return [0, 0, 0];
    }
    return pursue(e, pursuit);
  },
};
