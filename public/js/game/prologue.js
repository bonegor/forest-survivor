// A short, distance-based journey before the first night. Uses the real Knight, sword,
// enemies and pickups, with its own road and encounters instead of the night's director.
// Since 28 October 2026 the road to the Sunscorch, where a new player's first night is spent
// (data/maps.js FIRST_MAP): a caravan road across the desert by day (DayForest).
import { Game } from './game.js';
import { Forest } from './forest.js';
import { BIOMES } from './biomes.js';
import { layoutChunk, CHUNK } from './darkwood.js';
import { BASE_SPEED } from './player.js';
import { HEROES } from '../data/heroes.js';
import { defaultProfile, metaBonuses } from '../shared/profile.js';
import { clamp, damp, hash2, TAU } from '../engine/util.js';
import { playMusic } from '../engine/audio.js';

export const ROAD = {
  seconds: 40,
  length: BASE_SPEED * HEROES.knight.stats.speed * 40,
  left: -64,
  halfWidth: 21,
  guideAfter: 8,
  encounters: [[200, 2], [650, 2], [1150, 3], [1675, 3], [2210, 3], [2750, 3]],
  bends: [[0, 0], [0.14, 0], [0.27, -90], [0.42, -90], [0.58, 95], [0.75, 95], [0.9, 0], [1, 0]],
  // The caravan's pay for the escort, once: it joins the first night's gold (ui/prologue.js
  // finish), so even a quick first fall affords an Armory rank (80 at Normal's 0.75 banks 60; the
  // cheapest first ranks cost 50-65). A replay of the road pays nothing.
  pay: 80,
};

// The last stand at the road's end (FH-8 of the 22 November 2026 review): rats come up out of the
// sand round the camp, his fury stands full (its chime, the pink rings round him: the road's screen
// has no orb), and one press shows the Whirlwind, the ultimate the first night still keeps locked. ring: the first ring's rats, r px off (squash: its height's share,
// about two seconds' walk for them); waves: rings more while the spin lasts, `wave` rats at waveR,
// the first `first` s into it and then `every` s apart, each about a second's walk from its blade,
// so its 3.5 s have something to cut to the end (measured: the kills run on to 0.5 s before it
// stops, pressed at once or late); wait: never pressed, the road ends this long after; after: the
// coins' flight in once it is over; coin: what a rat of the stand is worth (a road rat's 3), so
// the whole stand pays at most 52.
export const STAND = { ring: 24, r: 104, squash: 0.8, waves: 2, wave: 14, waveR: 90, every: 1, first: 0.2, wait: 10, after: 1.4, coin: 1 };

// A few soft turns, always heading east. The camps keep a straight approach.
export function roadY(x) {
  const u = clamp(x / ROAD.length, 0, 1);
  for (let i = 1; i < ROAD.bends.length; i++) {
    const [b, by] = ROAD.bends[i];
    if (u > b) continue;
    const [a, ay] = ROAD.bends[i - 1], t = (u - a) / (b - a);
    return ay + (by - ay) * t * t * (3 - 2 * t);
  }
  return 0;
}

export function needsPrologue(profile, settings) {
  return !settings.prologueDone && profile.runs === 0;
}

function roadScene() {
  const xs = [], ys = [], hw = [], av = [];
  for (let x = -64; x <= ROAD.length + 300; x += 4) {
    xs.push(x); ys.push(roadY(x)); hw.push(ROAD.halfWidth); av.push(0);
  }
  // Camps as the night's start camp is (darkwood.js place): dressed by the look as it dresses that
  // one (biomes.js biomeProp, 'start:stump': the Sunscorch's sitting stones by the fire).
  const camp = (x) => ({
    kind: 'start',
    clear: { x, y: 0, r: 100 },
    props: [
      { n: 'campfire', x: x - 20, y: 32, anim: 8, light: ['fire', 60] },
      { n: 'stump', x: x + 8, y: 48 },
      { n: 'stump', x: x - 48, y: 42 },
      { n: 'crate', x: x - 39, y: -32 },
      { n: 'barrel', x: x - 53, y: -29 },
    ],
  });
  return { paths: [{ kind: 'road', xs, ys, hw, av }], places: [camp(0), camp(ROAD.length)], landmarks: [] };
}

// The road by day, in the Sunscorch's look (game/biomes.js DESERT): its sand and a caravan road in
// the sun (its `day` ground), its saguaros, joshua trees and scrub standing where the trail's
// woods stood, thinned as the desert thins them, a palm here and there by the road.
export class DayForest extends Forest {
  constructor(g) {
    // The Sunscorch's look without its ground (game/topology, 28 October 2026): the road keeps its own
    // scene, no corridor between mountains.
    super(g, 7361, BIOMES.desert, { topology: false });
    this.daylight = true;
    this.noWeather = true; // the road's sky stays clear: no weather is seen or heard on it
    this.scene = roadScene();
    this.start = { x: 0, y: 0 };
  }

  layout(cx, cy) {
    const lay = layoutChunk(cx, cy, this.scene, this.look.density);
    lay.daylight = true;
    lay.ground = this.look.day;
    // The trees behind camp make the western boundary visible even after a detour (in the oaks'
    // slots: saguaros, and palms by the road's end, as the look has them).
    if (cx === -1) {
      for (let y = cy * CHUNK; y < (cy + 1) * CHUNK; y += 28) {
        lay.props.push({ n: hash2(0, y, 3) > 0.5 ? 'oak1' : 'oak2', x: -88 - Math.round(hash2(1, y, 4) * 16), y });
      }
    }
    return lay;
  }

  syncShrines() {} // No crypts or shrines on this road.
  ambient() { return [255, 250, 232]; }
  drawOverlay() {} // Clear daylight, without the night's drifting fog.

  collide(e) {
    super.collide(e);
    if (e === this.g.player) e.x = Math.max(ROAD.left, e.x);
  }

  drawGroundProps(ctx, cam) {
    // Canvas-native tents, in the same small pixel scale as the forest's props.
    for (const x of [0, ROAD.length]) {
      if (Math.abs(x - this.g.player.x) > cam.W) continue;
      ctx.save();
      ctx.translate(Math.round((x - 26 - cam.x) * cam.S), Math.round((-52 - cam.y) * cam.S));
      ctx.scale(cam.S, cam.S);
      ctx.fillStyle = 'rgba(48,32,18,0.25)'; // its shadow on the sand
      ctx.fillRect(-24, 1, 49, 9);
      ctx.fillStyle = '#393b30';
      ctx.beginPath(); ctx.moveTo(-25, 5); ctx.lineTo(-7, -25); ctx.lineTo(11, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c7b887';
      ctx.beginPath(); ctx.moveTo(-7, -25); ctx.lineTo(14, -25); ctx.lineTo(33, 5); ctx.lineTo(11, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#998b63';
      ctx.beginPath(); ctx.moveTo(-25, 5); ctx.lineTo(-7, -25); ctx.lineTo(11, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#33382f';
      ctx.beginPath(); ctx.moveTo(-16, 5); ctx.lineTo(-7, -15); ctx.lineTo(2, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5e4d35';
      ctx.fillRect(-8, -27, 2, 34);
      ctx.restore();
    }
  }
}

export class Prologue extends Game {
  constructor(options = {}) {
    super({ ...options, hero: 'knight', mode: 's15', diff: 'easy', move: 1, meta: metaBonuses(defaultProfile()),
      gear: undefined, open: { weapons: [], relics: [], ult: false }, hints: false,
      records: {}, unlocks: null, crypts: false, nightmare: false });
    this.prologue = true;
    this.duration = Infinity;
    this.world = new DayForest(this);
    this.player.x = 0;
    this.player.y = 0;
    this.banners.length = 0;
    this.encounters = new Set();
    this.guideIdle = 0;
    this.guideAlpha = 0;
    this.reached = false;
    this.stand = null; // the last stand at the road's end (beginStand), once he is there
    this.spawner = { update: () => this.spawnRoad() };
    this.snapCam();
    playMusic('title');
  }

  get phase() { return 0; }
  get progress() { return clamp(this.player.x / ROAD.length, 0, 1); }
  checkRecords() {}
  heroMilestone() {}
  relocate() {} // Rats left behind stay behind; the road has a finite set of encounters.
  dropGem() {} // No experience, level-up screens or evolution rewards in the prologue.

  addPickup(kind, ...args) {
    if (kind === 'coin' || kind === 'potion') return super.addPickup(kind, ...args);
  }

  spawnRoad() {
    const p = this.player;
    if (Math.abs(p.y - roadY(p.x)) > 100) return;
    ROAD.encounters.forEach(([x, count], i) => {
      if (this.encounters.has(i) || p.x < x - 100) return;
      this.encounters.add(i);
      for (let j = 0; j < count; j++) {
        const sx = x + j * 19;
        const e = this.spawnEnemy('rat', sx, roadY(sx) + (j % 2 ? -1 : 1) * (9 + j * 5), { instant: true, spdMul: 0.55, dmgMul: 0.15 });
        e.hp = e.maxHp = 8;
        e.xp = 0;
      }
    });
  }

  killEnemy(e, options = {}) {
    const killed = !e.dead && !this.player.dead;
    super.killEnemy(e, options);
    if (!killed || !e.dead) return;
    this.addPickup('coin', e.x, e.y, this.stand ? STAND.coin : 3);
    // In the stand a potion only when he needs one: fifty kills at a third each littered the camp.
    const low = this.player.hp < this.player.maxHp * 0.7;
    if (this.stand ? low : this.kills % 3 === 0 || low) this.addPickup('potion', e.x + 8, e.y, 1);
  }

  update(dt) {
    const wasPlaying = this.state === 'play', x = this.player.x;
    super.update(dt);
    if (!wasPlaying || this.state !== 'play' || this.reached) return;
    if (this.stand) {
      this.updateStand(dt);
      return;
    }
    const p = this.player;
    const headingRight = p.x - x > dt * 4 && Math.abs(p.y - roadY(p.x)) < 70 && p.x < ROAD.length;
    this.guideIdle = headingRight ? 0 : this.guideIdle + dt;
    this.guideAlpha = damp(this.guideAlpha, this.guideIdle >= ROAD.guideAfter ? 1 : 0, 2, dt);
    if (p.x >= ROAD.length && Math.abs(p.y - roadY(ROAD.length)) <= 42) this.beginStand();
  }

  // A ring of n road rats round the hero, r px off (squashed in height as the view is), turned by
  // `turn` of a place so the rings after the first come up between the last one's.
  ringOfRats(n, r, turn = 0) {
    const p = this.player;
    for (let i = 0; i < n; i++) {
      const a = ((i + turn) / n) * TAU;
      // Not instant: each fades up out of the sand over the usual quarter second (Enemy spawnT).
      const e = this.spawnEnemy('rat', p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * STAND.squash, { spdMul: 0.55, dmgMul: 0.15 });
      if (!e) continue;
      e.hp = e.maxHp = 8;
      e.xp = 0;
    }
  }

  // At the road's end: the ring comes up, his ultimate opens for this once, and his fury fills
  // (Player.addFury rings its chime, Game.furyFilled its rings). The screen shows the key to press
  // (ui/prologue.js drawHud).
  beginStand() {
    const p = this.player;
    this.stand = { t: 0, pressed: false, waves: 0, next: STAND.first, over: -1, slain: 0 };
    this.guideIdle = 0;
    this.ringOfRats(STAND.ring, STAND.r);
    p.ultLocked = false;
    p.addFury(100);
    this.shake(0.25);
  }

  updateStand(dt) {
    const s = this.stand, p = this.player;
    s.t += dt;
    this.guideAlpha = damp(this.guideAlpha, 0, 2, dt);
    const ulting = !!this.ultLaunch || !!p.ult;
    if (ulting) s.pressed = true;
    if (this.ultRun) s.slain = this.ultRun.kills;
    // The spin under way: more rats come up round it, between the last ring's.
    if (s.pressed && p.ult && s.waves < STAND.waves && (s.next -= dt) <= 0) {
      s.waves++;
      s.next = STAND.every;
      this.ringOfRats(STAND.wave, STAND.waveR, s.waves * 0.5);
    }
    if (s.pressed && !ulting && !this.ultRun) {
      // Over (its receipt taken, Game.ultReceipt): every coin on the sand flies to him, the pull a
      // magnet's (Pickup.update), a straggler's the sword cuts down meanwhile too, and the road
      // ends as they land.
      if (s.over < 0) s.over = 0;
      for (const q of this.pickups) if (q.kind === 'coin' && !q.pulled) { q.pulled = true; q.speed = -60; }
      if ((s.over += dt) >= STAND.after) this.endStand();
    } else if (!s.pressed && s.t >= STAND.wait) this.endStand();
  }

  // The stand over, pressed or not: the orb locked again, as the first night will have it.
  endStand() {
    const p = this.player;
    p.ultLocked = true;
    p.fury = 0;
    this.reached = true;
  }

  guideTarget() {
    const p = this.player;
    const x = clamp(p.x + (Math.abs(p.y - roadY(p.x)) > 70 ? 25 : 130), 0, ROAD.length);
    return { x, y: roadY(x) };
  }
}
