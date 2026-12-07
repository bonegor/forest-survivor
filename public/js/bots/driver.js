// Bot play-testing: a Driver plays a run with a bot at the controls, the way
// the game screen would (level-up cards, chests and their evolutions, a boss's
// trophy, a crypt's altar) but at a fixed timestep and as fast as the CPU
// allows. Gear goes through the run's Kit as a player's does from the
// inventory. The headless runner (tools/bots.mjs) and the browser's __fs.sim()
// both use it, so a strategy plays the same in either.

import { input } from '../engine/input.js';
import { WEAPONS } from '../data/weapons.js';
import { PASSIVES, FILLERS } from '../data/passives.js';
import { TILE as T } from '../game/dungeon.js';
import { leaveMedicine } from '../game/pickups.js';
import { botFrom } from './strategies.js';
import { PICKS } from './picks.js';

export class Driver {
  // o: { bot: 'kite:r=60' | strategy, params, label, pick: 'build', hz: 60, rng }
  constructor(g, o = {}) {
    this.g = g;
    this.hz = o.hz || 60;
    this.dt = 1 / this.hz;
    this.ticks = 0;
    this.hits = 0;
    this.cause = null; // what dealt the killing blow
    this.collectedClear = false;
    this.findsSeen = 0; // the finds (g.collectedGear) wearFinds has looked at
    this.bot = botFrom(o.bot ?? 'autopilot', o.params, o.label);
    this.pickName = o.pick || 'build';
    this.policy = PICKS[this.pickName];
    if (!this.policy) throw new Error(`Unknown pick policy "${this.pickName}" (try ${Object.keys(PICKS).join(', ')})`);
    this.view = new BotView(g, this, o.rng || Math.random);
    // Count every blow and remember the one that kills; the hero's own
    // hurt() still does all the work.
    const p = g.player, hurt = p.hurt;
    p.hurt = (amount, src, ...details) => {
      const dmg = hurt.call(p, amount, src, ...details);
      if (dmg > 0) {
        this.hits++;
        if (p.dead) this.cause = this.blame(src, p.lastBlow || details[0], details[1]);
      }
      return dmg;
    };
    this.detach = () => {
      p.hurt = hurt;
    };
  }

  // One frame: the bot looks and acts, the game advances, then what waits on a
  // screen is settled (settle). False once the run is over.
  step() {
    const g = this.g;
    if (g.state === 'over') return false;
    this.settle();
    const a = this.bot.tick(this.view.refresh()) || {};
    let x = Number(a.x) || 0, y = Number(a.y) || 0;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    input.bot = { x, y };
    if (a.ult) input.virtual.add('ult');
    g.update(this.dt);
    input.virtual.clear();
    input.bot = null;
    this.ticks++;
    this.settle();
    return g.state !== 'over';
  }

  // Plays on for `seconds` of game time, or until the run ends.
  run(seconds) {
    const g = this.g, end = g.time + seconds;
    // The clock stops while dying, at dawn and on the stairs: bound the frames too.
    for (let n = Math.ceil(seconds * this.hz * 4) + 600; n > 0 && (g.time < end || g.levelComplete) && this.step(); n--);
    return this;
  }

  // What the game screen does between frames: every pending level-up (the
  // game waits on the cards), else one treasure chest, else one trophy, altar
  // or stall visit; and any new find worn if it is the better piece.
  settle() {
    const g = this.g;
    if (g.state === 'cleared' && !this.collectedClear) {
      // A bot banks the clear's remaining loot without spending simulated minutes walking the
      // safe map. People choose when to finish on GameScreen's completion button.
      this.collectedClear = true;
      g.sweepLoot();
    }
    if (g.state === 'chest') g.state = g.playState;
    if ((g.state === g.playState || g.state === 'levelup') && g.pendingLevels > 0) {
      // The run's auto-pick first, as the game screen does (a bot's run never sets one).
      g.resolveAutoLevels();
      while (g.pendingLevels > 0) {
        const cards = this.planCards(g.levelChoices(g.choiceCount()));
        g.applyChoice(cards[this.choose(cards)]);
        g.pendingLevels--;
      }
      g.state = g.playState;
    } else if (g.state === g.playState && g.chestQueue.length) {
      // The roll gives what it holds, an evolution and its gold too, as the chest screen's does.
      g.rollChest(g.chestQueue.shift());
    } else if (g.state === g.playState && g.trophyQueue.length) {
      // A boss's trophy or a crypt's altar after the chests, its cards made afresh as its screen
      // would make them (ui/trophy.js); Nanni's stall is passed by, as a player leaves his shop
      // having bought nothing, and its visit dropped so a later one may queue.
      const entry = g.trophyQueue.shift();
      if (entry.title !== 'MERCHANT') this.takeBoon(g.freshCards(entry));
    }
    if (g.state === g.playState) this.wearFinds();
    if (g.state === 'cleared') g.finishLevel();
  }

  // A trophy's or an altar's pick: the first card that gives something now (Game.takeCard), never
  // the altar's bargain (a Cursed Skull or a fifth of his health for Blessings). If none gives
  // anything, nothing is taken, as TAKE NONE.
  takeBoon(cards) {
    for (const c of cards) if (c.kind !== 'curse' && c.kind !== 'tithe' && this.g.takeCard(c)) return;
  }

  // Each find not yet looked at, worn through the Kit if nothing is worn in its slot or it is at
  // least as rare as what is, as a player may from the inventory: the piece it replaces goes to the
  // stash, no gold changes hands, and the Kit's rules hold (a fit for his class, one Undying rise,
  // room in the stash for the piece it replaces). Otherwise it stays sealed for the results.
  wearFinds() {
    const g = this.g;
    for (; this.findsSeen < g.collectedGear.length; this.findsSeen++) {
      const i = this.findsSeen, it = g.kit.findAt(i), worn = it && g.gear[it.slot];
      if (it && (!worn || it.rarity >= worn.rarity)) g.kit.wear({ find: i });
    }
  }

  // The bot's own pick if it makes a valid one, else the policy's.
  planCards(cards) {
    if (!this.policy.score) return cards;
    const g = this.g, p = g.player;
    for (let attempt = 0; attempt < 14; attempt++) {
      const v = this.view.refresh(), scores = cards.map(c => this.policy.score(cardInfo(c), v));
      if (Math.min(...scores) < 12) break;
      const worst = scores.indexOf(Math.max(...scores)), card = cards[worst];
      if (p.banishes > 0 && g.banish(card)) {
        p.banishes--;
        const replacement = g.redrawCard(cards.filter((_, i) => i !== worst));
        if (replacement) cards[worst] = replacement;
        else cards.splice(worst, 1);
      } else if (p.rerolls > 0 && g.hasRerollAlternative(cards)) {
        p.rerolls--;
        cards = g.levelChoices(g.choiceCount(), cards);
      } else break;
    }
    return cards;
  }

  choose(cards) {
    const v = this.view.refresh(), shown = cards.map(cardInfo);
    const ok = (i) => Number.isInteger(i) && i >= 0 && i < cards.length;
    let i = this.bot.pick ? this.bot.pick(shown, v) : -1;
    if (!ok(i)) i = this.policy.pick(shown, v);
    return ok(i) ? i : 0;
  }

  // Who to blame for a blow: the foe that struck, the missile that landed, what
  // the blow names itself by (a Bloater's gas, a boss's fault; a boss's own
  // blast by its name), or a blast.
  blame(src, by, boss) {
    if (src) return src.elite && !src.boss ? 'elite ' + src.type : src.type;
    if (by && by !== boss) return by;
    const p = this.g.player;
    for (const s of this.g.eshots) if ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 < (s.r + p.r) ** 2) return s.kind;
    if (typeof by !== 'string' || !by) return 'blast';
    return by === boss ? `${by}'s blast` : by;
  }

  // How the run went (so far).
  summary() {
    const g = this.g, p = g.player, s = g.stats;
    const won = g.result ? g.result.victory : g.levelComplete;
    return {
      outcome: won ? 'win' : p.dead ? 'dead' : 'alive',
      time: Math.round(g.time * 10) / 10,
      level: p.level,
      kills: g.kills,
      gold: g.gold,
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: p.maxHp,
      damageTaken: s.damageTaken,
      hits: this.hits,
      fromBoss: s.fromBoss,
      fromMobs: s.fromMobs,
      fromShots: s.fromShots,
      minHp: Math.round(s.minHp * 1000) / 1000,
      cause: this.cause,
      bosses: s.bosses,
      bossLog: s.bossLog.map((b) => ({ ...b })),
      floor: g.floor,
      weapons: p.weapons.map((w) => `${w.id}:${w.level}`),
      passives: [...p.passives].map(([id, r]) => `${id}:${r}`),
      ticks: this.ticks,
    };
  }
}

function cardInfo(c) {
  const def = c.type === 'weapon' ? WEAPONS[c.id] : c.type === 'passive' ? PASSIVES[c.id] : null;
  return { type: c.type, id: c.id ?? c.type, name: def ? def.name : FILLERS[c.type].name, level: c.level ?? 0, isNew: !!c.isNew, value: c.value ?? 0 };
}

const byDist = (a, b) => a.d - b.d;

// A map boss's hedge of thorns or burning fault (game/boss-mechanics.js Hedge, Fault, which it keeps
// to itself): a strip from (x, y) along a for m.len px, m.w wide, hurting whoever stands in it. Known
// by its fields (by: the blow's name), so test/bot-tactician.test.js lays one of each.
const lyingLine = (fx) => typeof fx.by === 'string' && !!fx.m && fx.m.len > 0 && fx.m.w > 0 && typeof fx.a === 'number';

// Points hazard h from the hero p (dx, dy, d: to a circle's centre, or the nearest point of a
// line) and returns d.
function reach(h, p) {
  let cx = h.x, cy = h.y;
  if (h.shape === 'line') {
    const ux = Math.cos(h.ang), uy = Math.sin(h.ang);
    const k = Math.max(0, Math.min(h.len, (p.x - h.x) * ux + (p.y - h.y) * uy));
    cx = h.x + ux * k;
    cy = h.y + uy * k;
  }
  h.dx = cx - p.x;
  h.dy = cy - p.y;
  return (h.d = Math.hypot(h.dx, h.dy));
}

// What a bot sees. Positions are world pixels; dx, dy point from the hero to
// the thing and d is that distance. Every query returns fresh plain objects,
// so a strategy can keep or change them without touching the game.
class BotView {
  constructor(g, driver, rng) {
    this.g = g;
    this.driver = driver;
    this.rng = rng; // the bot's own dice, apart from the game's
    this.dt = driver.dt;
    this.hero = g.player.id;
    this.mode = g.mode;
    this.world = new WorldView(g);
  }

  // Called before every tick and level-up card.
  refresh() {
    const g = this.g, p = g.player, b = g.boss;
    this.tick = this.driver.ticks;
    this.t = g.time; // seconds survived
    this.phase = g.phase; // how far the enemy mix and scaling have advanced
    this.state = g.state;
    this.kills = g.kills;
    this.gold = g.gold;
    this.me = {
      x: p.x,
      y: p.y,
      r: p.r,
      hp: p.hp,
      maxHp: p.maxHp,
      hpFrac: p.hp / p.maxHp,
      level: p.level,
      xp: p.xp,
      xpNext: p.xpNext,
      fury: p.fury,
      ultReady: p.fury >= 100 && !p.ult && !p.ultLocked,
      ulting: !!p.ult,
      speed: p.moveSpeed,
      magnet: p.magnet,
      armor: p.armor,
      invuln: p.invuln > 0,
      relicSlots: g.maxRelics,
      weapons: p.weapons.map((w) => ({ id: w.id, level: w.level, evolved: w.evolved, cd: w.cd })),
      passives: Object.fromEntries(p.passives),
    };
    // The boss fight in progress, if any.
    this.boss = b && !b.dead && !b.sleeping ? this.foe(b) : null;
    return this;
  }

  // Awake foes within r, nearest first:
  // { x, y, dx, dy, d, r, hp, maxHp, type, boss, elite, dmg, speed, fly, rising }
  enemies(r = Infinity) {
    const p = this.g.player, out = [], r2 = r * r;
    for (const e of this.g.enemies) {
      if (e.dead || e.prop || e.sleeping) continue;
      if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 <= r2) out.push(this.foe(e));
    }
    return out.sort(byDist);
  }

  // The closest awake foe within r, or null.
  nearest(r = Infinity) {
    const p = this.g.player;
    let best = null, bd = Infinity;
    for (const e of this.g.enemies) {
      if (e.dead || e.prop || e.sleeping) continue;
      const d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
      if (d2 < bd) {
        bd = d2;
        best = e;
      }
    }
    return best && bd <= r * r ? this.foe(best) : null;
  }

  foe(e) {
    const p = this.g.player, dx = e.x - p.x, dy = e.y - p.y;
    return {
      x: e.x, y: e.y, dx, dy, d: Math.hypot(dx, dy), r: e.r, hp: e.hp, maxHp: e.maxHp, type: e.type,
      boss: e.boss, elite: e.elite, dmg: e.dmg, speed: e.spd, fly: !!e.def.fly, rising: e.spawnT > 0,
    };
  }

  // Enemy missiles within r, nearest first: { x, y, dx, dy, d, vx, vy, r, kind, dmg }
  shots(r = Infinity) {
    const p = this.g.player, out = [];
    for (const s of this.g.eshots) {
      const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy);
      if (!s.dead && d <= r) out.push({ x: s.x, y: s.y, dx, dy, d, vx: s.vx, vy: s.vy, r: s.r, kind: s.kind, dmg: s.dmg });
    }
    return out.sort(byDist);
  }

  // Telegraphed strikes that haven't landed yet, from their warning marks,
  // nearest first; left is the seconds until they do. What already lies on
  // the ground and hurts or hinders comes with left 0 (now, for as long as it
  // lies): a Bloater's gas, a map boss's quicksand or ice, hedge of thorns or fault.
  //   { shape: 'circle', x, y, r, ... } or { shape: 'line', x, y, ang, len, w, ... }
  // with d the distance to the circle's centre or to the line.
  hazards(r = Infinity) {
    const p = this.g.player, out = [];
    for (const fx of this.g.effects) {
      let h;
      if (lyingLine(fx)) h = { shape: 'line', x: fx.x, y: fx.y, ang: fx.a, len: fx.m.len, w: fx.m.w, left: 0 };
      else {
        const o = fx.o;
        if (!o || !o.shape) continue;
        h = { shape: o.shape, x: o.x, y: o.y, left: Math.max(0, o.dur - fx.t) };
        if (o.shape === 'line') Object.assign(h, { ang: o.ang, len: o.len, w: o.w });
        else h.r = o.r;
      }
      if (reach(h, p) <= r) out.push(h);
    }
    // A map boss's quicksand or ice (game/boss-mechanics.js): no bite, but it slows or slides him; a squat
    // disc too. Its Patch is in g.effects as well, matched by neither test above.
    for (const bp of this.g.bossPatches) {
      const h = { shape: 'circle', x: bp.x, y: bp.y, r: bp.r, left: 0 };
      if (reach(h, p) <= r) out.push(h);
    }
    return out.sort(byDist);
  }

  // Things to pick up within r, nearest first: { x, y, dx, dy, d, kind, value, pulled }.
  // kind: gem (value = XP), coin, goldpile, potion, elixir, magnet, relic,
  // frostrune, fury, chest. Pulled ones are already flying to the hero. sorted false: in no
  // order, for a bot that weighs them all anyway (sorting thousands of gems a frame is dear).
  pickups(r = Infinity, sorted = true) {
    const p = this.g.player, out = [], r2 = r * r;
    for (const pk of this.g.pickups) {
      if (pk.dead || leaveMedicine(pk.kind, p)) continue;
      const dx = pk.x - p.x, dy = pk.y - p.y, d2 = dx * dx + dy * dy;
      if (d2 <= r2) out.push({ x: pk.x, y: pk.y, dx, dy, d: Math.sqrt(d2), kind: pk.kind, value: pk.value, pulled: pk.pulled });
    }
    return sorted ? out.sort(byDist) : out;
  }
}

// The map, for bots that need to find their way: the Darkwood is open ground,
// the other Survival maps have mountains, cliffs, lava or the void, the
// dungeon has walls, a sealed guardian and, once it falls, stairs.
class WorldView {
  constructor(g) {
    this.g = g;
    this.flow = null;
    this.flowOf = null;
    this.flowKey = '';
  }

  get dungeon() {
    return this.g.mode === 'dungeon';
  }

  get floor() {
    return this.g.floor;
  }

  get objective() {
    return this.g.objective;
  }

  // What stops the hero at (x, y): a wall, and on a Survival map's own ground (game/topology) the
  // mountains, cliffs, water, lava and void the world's free() holds him out of (its solid() only
  // answers for walls).
  solid(x, y) {
    const w = this.g.world;
    return w.solid(x, y) || (!!w.topo && !w.free(x, y));
  }

  sight(x0, y0, x1, y1) {
    return this.g.world.lineOfSight(x0, y0, x1, y1);
  }

  get stairs() {
    const s = this.g.world.stairs;
    return s ? { x: s.x, y: s.y, armed: !!s.armed } : null;
  }

  get guardian() {
    const w = this.g.world, e = w.guardian;
    return e && !e.dead ? { x: e.x, y: e.y, sleeping: e.sleeping, sealed: !!w.sealed } : null;
  }

  // Unit heading for the next step of the shortest walkable path to (x, y),
  // or null when already there or it can't be reached.
  path(x, y) {
    const w = this.g.world, p = this.g.player;
    if (!w.bfs) {
      const dx = x - p.x, dy = y - p.y, l = Math.hypot(dx, dy);
      return l > 1 ? { x: dx / l, y: dy / l } : null;
    }
    // A distance field rooted at the goal tile, rebuilt when the goal moves.
    const gx = Math.floor(x / T), gy = Math.floor(y / T), key = gx + ',' + gy;
    if (this.flowOf !== w || this.flowKey !== key) {
      this.flow = w.bfs(gx, gy, this.flowOf === w ? this.flow : new Int16Array(w.W * w.H));
      this.flowOf = w;
      this.flowKey = key;
    }
    const f = this.flow, W = w.W, tx = Math.floor(p.x / T), ty = Math.floor(p.y / T);
    let best = -1, bd = f[ty * W + tx];
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const i = (ty + oy) * W + tx + ox, d = f[i];
        if (d >= 0 && d < bd) {
          bd = d;
          best = i;
        }
      }
    }
    if (best < 0) return null;
    const dx = (best % W) * T + T / 2 - p.x, dy = Math.floor(best / W) * T + T / 2 - p.y, l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
  }
}
