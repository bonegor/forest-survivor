// The horde, as Game methods (installed on its prototype by game.js): foes, props and bosses spawned,
// a boss's entrance, the foes the hero's weapons pick out, and the crowd kept apart, moved on and
// recycled as he walks.

import { ENEMIES } from '../data/enemies.js';
import { monsterHp, HORDE_CAP } from '../data/waves.js';
import { foeAt } from '../data/maps.js';
import { sprite } from '../engine/sprites.js';
import { spriteExtent } from './hitbox.js';
import { sfx, playMusic, cutToMusic, primeMusic } from '../engine/audio.js';
import { ARRIVAL, stirWords } from './arrival.js';
import { rand, TAU, clamp } from '../engine/util.js';
import { jostle, CROWD } from './crowd.js';
import { Forest } from './forest.js';
import { Dungeon } from './dungeon.js';
import { Ring } from './effects.js';
import { GUARDIAN_HP, PICKUP_FAR } from './tuning.js';

// Scratch for the grid's queries (SpatialGrid query, foes), read through before the next one.
const tmp = [];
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

// Use the schedule, not the kill count. A side crypt or skipped fight
// must not change the final entrance. Ranked cycles after the third fight.
function bossStage(game, id) {
  if (game.mode === 'dungeon') return game.floor;
  if (game.mode === 'ranked') return (game.spawner?.bossIdx ?? 0) % 3 + 1;
  const slot = game.map?.bosses?.findIndex(b => b.id === id);
  return slot >= 0 ? slot + 1 : 1;
}

export const Horde = {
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
  },

  spawnProp(type, x, y) {
    // On land, where a Survival map's ground has gaps and rock to keep a box out of (Forest.landSpot:
    // none found, no box); the Darkwood's and a Dungeon floor's free spot otherwise.
    const spot = this.world.landSpot ? this.world.landSpot(x, y) : this.world.freeSpot(x, y);
    if (!spot) return null;
    // Not instant: it fades in over the usual 0.25 s (Enemy spawnT), so a site coming in view doesn't pop in.
    return this.spawnEnemy(type, spot.x, spot.y, { always: true });
  },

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
    else primeMusic('boss', bossStage(this, id));
    return e;
  },

  // Something stirs in the dark: the edges darken and a rumble rises before a night's boss, and his
  // piece starts loading, so the cut's slam lands with his name card (primeMusic). Its words are set
  // once (arrival.js stirWords): the night's last boss is told as the final one, and by day the
  // stir comes from beyond the map's side, not the dark.
  bossStir(id, last = false) {
    this.stir = { id, t: 0, after: 0, last, words: stirWords(this.look, this.map, last) };
    sfx('rumble');
    // Prime the same bounds Enemy.resize needs. Resolving the asset alone
    // leaves a scan of every pose's alpha on the first frame of the fight.
    globalThis.requestIdleCallback?.(() => {
      if (this.stir?.id !== id || this.stir.done) return;
      const spr = sprite(ENEMIES[id].sprite);
      spriteExtent(spr);
      // The King's selectable costume is separate from his geometry.
      const art = id === 'boneking' ? sprite(this.settings.boneKingLegs ? 'boneking_legs' : 'boneking_floating') : spr;
      const pose = art.frames[art.idle?.[0] ?? 0];
      pose.get(false);
      pose.get(true);
    }, { timeout: 850 });
    primeMusic('boss', bossStage(this, id));
  },

  // A boss comes (arrival.js). A night's boss or a Dungeon Run's guardian: the horde near it
  // recoils (never the hero), the music cuts and the boss piece slams in, its name card with the
  // letterbox, then its bar slams in (Hud.drawBoss, at e.slamAt). Ranked's returns the same,
  // lighter: no letterbox, no cut, the bar sooner. A crypt's lord waking: its banner, a short
  // sting and the bar slamming in at once.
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
      // unseen: a second ring where he will step onto it, clear of the letterbox bars, and a
      // blink of light. No dice; nothing moved.
      const c = this.cam, R = ARRIVAL.edgeRing;
      if (e.x < c.x || e.x > c.x + c.W || e.y < c.y || e.y > c.y + c.H) {
        const lb = full ? c.H * ARRIVAL.bars : 0;
        this.effects.push(new Ring(this, clamp(e.x, c.x + R.in, c.x + c.W - R.in), clamp(e.y, c.y + lb + R.in, c.y + c.H - lb - R.in), 4, R.r, R.dur, color, false, 3));
      }
      if (full) this.whiteFlash = Math.max(this.whiteFlash, ARRIVAL.flash);
      sfx('boss', { kind: e.type });
      const stage = bossStage(this, e.type);
      if (full) cutToMusic('boss', ARRIVAL.gap, stage);
      else playMusic('boss', { stage });
    }
    this.shake(0.5);
    this.effects.push(new Ring(this, e.x, e.y, 6, e.lord ? 140 : ARRIVAL.recoilR + 20, 0.9, color, false, 3));
  },

  summonRing(type, n, R, o = {}) {
    const p = this.player;
    // Of the map's own kind in their place where it has one (data/maps.js summons: the Lich's
    // Wraiths rise as Dust Wraiths on the Sunscorch); elsewhere the kind summoned.
    type = this.map.summons?.[type] ?? type;
    // Summoned round the hero by a boss: they know where he is (Enemy.aware), and at the cap they
    // come in full and are never the ones that make room (recycleFar).
    const st = { hpMul: monsterHp(this.phase, this.mode) * this.diff.hp * foeAt(this, 'hp'), aware: true, summoned: true, ...o };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.2, 0.2);
      const spot = this.world.freeSpot(p.x + Math.cos(a) * R, p.y + Math.sin(a) * R * 0.85);
      if (spot) this.spawnEnemy(type, spot.x, spot.y, st);
    }
  },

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
  },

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
  },

  // Every foe on screen.
  enemiesOnScreen() {
    const c = this.cam, out = [];
    for (const e of this.enemies) {
      if (!targetable(e)) continue;
      if (e.x > c.x - 8 && e.x < c.x + c.W + 8 && e.y > c.y - 4 && e.y < c.y + c.H + 16) out.push(e);
    }
    return out;
  },

  // Foes pass through props (barrels, crates...), and in the forest through the trees, so nothing
  // holds a horde up. They ease apart from one another (crowd.js), and none can stand inside the
  // hero: last, so that easing one off another can't leave it in him. The foes on him ease him off
  // them too, softly (CROWD.hero: never as fast as he walks), all but a boss or a lord. Dungeon walls
  // stop him, and in a crypt its walkers (Dungeon.collide, Enemy.walled: a Dungeon Run floor's horde
  // goes through them), after the easing too.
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
          // A boss or a lord never moves him.
          if (!a.boss && !a.lord) {
            sx -= (dx / d) * o;
            sy -= (dy / d) * o;
          }
        }
      }
    }
    // Frozen by a gust, the crowd moves him no more than his steering does
    // (Player.update), as a boss never does; the foes on him are eased off alone. Wading in quicksand
    // (it slows him, never holds him) they ease him only as much slower as he walks
    // (Player.sandPace), so the horde never carries him through it faster than he could wade. Never
    // held nor wading in the Darkwood. Nor in the air: his leap alone carries him, and a push of over
    // a pixel (at under 40 fps) would read as being carried off mid-leap (Player.update), losing the
    // landing's chop.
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
  },

  // Foes left far behind (the world's tooFar). The steady horde comes at a rate rather than keeping
  // a number standing (data/waves.js HORDE_RATE), so one of it the hero has left behind is let go:
  // it simply vanishes, never seen (no drops, no kill, no XP), as at the cap (recycleFar); moved
  // back to the screen's edge, it would be one more monster on top of the rate, coming again and
  // again however far he ran. What was sent at him (a swarm, a ring, a pack, a champion, a boss's
  // summons) is brought back in (on a Dungeon Run floor: one more than 30 tiles off as the crow
  // flies, Dungeon.tooFar, in a wall or not, as it comes straight through them; the steady horde's
  // let go likewise); bosses, lords, the thief and sleeping packs are never touched.
  relocate() {
    const w = this.world;
    // In a crypt nothing is moved: its packs and lords come to the hero on their own feet, or not at
    // all, so a woken lord far behind him never appears at his side.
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
    // Ranked's lords come one at a time, the next once the last has fallen, so one left far behind
    // (the Butcher, out-walked) would stop every later lord for the rest of the run. He is put back
    // on his own bearing just off the screen, with no dice, and does not charge the moment he is back.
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
  },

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
    // is asked for, and walked with a cursor (a whole scan for every spawn would cost an Elite
    // Nightmare ring of some 4,600 at the cap about ten million steps in one frame).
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
  },
};
