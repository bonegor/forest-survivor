// The first runs' hints: lines in the banners' style, each said once, when it is of use: how to
// move (a moment in), what a soul gem is (the first one picked up), that the weapons strike by
// themselves (when the first level-up closes), the ultimate's key and name (the first time the
// fury orb is full) and what a crypt is (the first time a crypt door is on screen); and a sixth,
// the first level-up screen's footer (ui/gamescreen.js LevelUpOverlay teach). Each fits the device
// in hand. Each counts as said only once its banner has played out in full (27 October 2026: they
// counted as soon as they were queued, and other banners could push them out unseen); one pushed
// off or replaced comes again, in this run or a later one. Which have been said is kept with the
// settings (settings.hints), and the settings cookie keeps it when the run ends (nothing is
// written while a run lasts). A player whose first run ended before then (settings.hintsDone,
// no longer written) knows the gem's and the level-up's already. The profile's shape doesn't change.
// Since 21 November 2026 (G1), the first time each reaction is seen (data/reactions.js: Shatter,
// Scald, Combust) its rule is told too, in any run, not only the first.
// Since the 29 November 2026 review, in any run too: a crypt far off, when its arrow first shows
// (L6-01: on the Sunscorch and the Frostfell the nearest is over a minute's walk); each map hazard
// the first time it bites (L6-04: quicksand, the ice's slide, a gust's ring, the duststorm); each
// pressure kind the first time it acts on the screen (L5-09: the Bloater's gas, the Shieldbearer's
// shield, the Shaman's rally, the Gem Eater's meal); and a Dungeon Run floor's seal (J6-01). Each
// has its own id: one shared with another would count that one said too.

import { input, padKey } from '../engine/input.js';
import { REACT_WORD } from '../data/reactions.js';

export const HINT_IDS = [
  'move', 'gem', 'weapons', 'fury', 'crypt', 'levelup', 'shatter', 'scald', 'combust',
  'farCrypt', 'quicksand', 'ice', 'gust', 'dust', 'bloater', 'shieldbearer', 'shaman', 'gemeater', 'seal',
];
// A crypt this far off (world px) when its arrow first shows is told as far (L6-01); the Darkwood's,
// the Bloomvale's and the Abyss's stand about 90 px from the start, the two day maps' about 4,900.
export const FAR_CRYPT = 1200;
// A gust's ring this near the hero (world px from its middle) is one he has met (L6-04).
const GUST_NEAR = 120;
// How often (s of the run's clock) the horde is looked over for a Shaman's rally or a Gem Eater's meal.
const SCAN = 0.5;
// What each says, the hazards' and the foes' (one line under its name, as the reactions' are).
const TOLD = {
  quicksand: ['Quicksand', 'It slows you to a crawl: walk out of it'],
  ice: ['Slick ice', 'You slide on until a wall stops you or the ice ends'],
  gust: ['A gust gathers', 'When it blows, all in its ring freeze, you too: step out'],
  dust: ['A duststorm', 'Sight closes in; markers show what the sand hides'],
  bloater: ['A Bloater', 'It bursts into gas where it dies: kill it from afar'],
  shieldbearer: ['A Shieldbearer', 'Its shield blunts blows from your side: strike it from behind'],
  shaman: ['A Shaman', 'It speeds and heals the horde about it: kill it first'],
  gemeater: ['A Gem Eater', 'It eats your soul gems; slay it and they fall again'],
  seal: ['The guardian is sealed', 'Slay foes and strike its ice: the seal breaks sooner'],
};
// The hints a player whose first run ended before 27 October 2026 counts as said (said).
const LATER = ['gem', 'levelup'];
const COLOR = '#8fb8ff';
const DUR = 4.5;

// What each says, for the device: [title, line under it].
function words(id, g, firstChoice) {
  const dev = input.device, p = g.player;
  if (id === 'move') {
    return [dev === 'pad' ? 'Left stick to move' : dev === 'touch' ? 'Drag anywhere to move' : 'WASD or arrows to move', 'Your weapon attacks automatically'];
  }
  if (id === 'gem') return ['A soul gem', 'Gems fill the bar: a full bar is a level, and a card to choose'];
  if (id === 'weapons') return [firstChoice || 'Upgrade chosen', 'Gather soul gems for your next choice'];
  if (id === 'fury') {
    const key = dev === 'pad' ? padKey('X') : dev === 'touch' ? 'Tap the orb' : 'SPACE';
    return [`Fury full: ${key}`, `${p.hero.ultName}: ${p.hero.ultDesc}`];
  }
  if (REACT_WORD[id]) return [REACT_WORD[id].name, REACT_WORD[id].hint];
  if (TOLD[id]) return TOLD[id];
  if (id === 'farCrypt') {
    // The walk at his pace now, in tens of seconds: a minute or more on the day maps.
    const d = nearCrypt(g), secs = d && p.moveSpeed > 0 ? Math.max(10, Math.round(d.dist / p.moveSpeed / 10) * 10) : 0;
    return ['A crypt, far off', secs ? `Its arrow at the edge points the way: about ${secs} s on foot` : 'Its arrow at the edge points the way'];
  }
  return ['A crypt', 'Walk up its steps: below, time stands still and lords guard their gear'];
}

// The nearest crypt still open to the hero, and how far it is (world px); null if none.
function nearCrypt(g) {
  const p = g.player;
  let best = null, bd = Infinity;
  for (const d of g.crypts || []) {
    if (d.sealed) continue;
    const dist = Math.hypot(d.x - p.x, d.y - p.y);
    if (dist < bd) [best, bd] = [d, dist];
  }
  return best && { d: best, dist: bd };
}

export class Hints {
  // settings: the settings object (its `hints` holds what has been said); save: writes it.
  constructor(g, settings, save) {
    this.g = g;
    this.settings = settings;
    this.save = save;
    this.levelClosed = false; // the first level-up screen has closed (GameScreen)
    this.gemTaken = false; // a soul gem picked up (pickups.js)
    this.out = new Map(); // id -> its banner, shown but not yet played out
    this.seen = []; // the reactions, hazards and foes seen this run (saw), to be told once each
    this.scanAt = 0; // the run's clock at the horde's next look-over (SCAN)
    this.aim = null; // [title, line]: how this hero's weapon aims, on the first run with him (GameScreen); never kept in the settings
  }

  // A reaction set off (game/reactions.js), a hazard met or a foe at its work, to tell the first time.
  saw(kind) {
    if (!this.seen.includes(kind) && !this.said(kind)) this.seen.push(kind);
  }

  // What happened at world point (x, y), told only if the hero could see it there (Game.hitEnemy: a
  // Shieldbearer's shield; Game.killEnemy: a Bloater's gas).
  met(kind, x, y) {
    if (onScreen(this.g.cam, { x, y })) this.saw(kind);
  }

  said(id) {
    return !!this.settings.hints?.[id] || (!!this.settings.hintsDone && LATER.includes(id));
  }

  mark(id) {
    this.settings.hints = { ...this.settings.hints, [id]: 1 };
    this.marked = true; // for done() to keep
  }

  // A banner played out in full: said. The aim's is done for this run only, nothing written.
  count(id) {
    if (id === 'aim') this.aim = null;
    else this.mark(id);
  }

  // Its banner, to be counted once it has played out (update). Only into free room (Game.bannerRoom):
  // a hint pushed off and said again must not push the game's own banners off in turn (27 October
  // 2026: two hints up cut every new one within two frames). One that never finds room comes in a
  // later run.
  say(id) {
    if (this.said(id) || this.out.has(id) || !this.g.bannerRoom) return;
    const [title, sub] = id === 'aim' ? this.aim : words(id, this.g, this.firstChoice);
    const b = this.g.banner(title, sub, COLOR, DUR);
    if (!b) return;
    b.hint = true; // held back, not drawn or run down, while the screen is another's (Game.hintsHeld)
    this.out.set(id, b);
  }

  // Each frame of play: whatever has come up.
  update() {
    const g = this.g;
    // A banner played out in full is said; one gone before (pushed off, or a twin's) is not.
    for (const [id, b] of this.out) {
      if (b.t >= b.dur) {
        this.count(id);
        this.out.delete(id);
      } else if (!g.banners.includes(b)) this.out.delete(id);
    }
    // Not while a warning, the ultimate's cut-in or a boss's card has the screen: they wait.
    if (g.state !== 'play' || g.inCrypt || g.hintsHeld) return;
    if (g.clock > 2) this.say('move');
    if (this.gemTaken) this.say('gem');
    if (this.levelClosed) this.say('weapons');
    if (g.player.fury >= 100) this.say('fury');
    // After the opening's lines have had their say, not on top of them.
    if (g.clock > 10 && !this.said('crypt') && g.crypts.some((d) => !d.sealed && onScreen(g.cam, d))) this.say('crypt');
    // The 29 November 2026 review (L6-01): the nearest crypt far off its arrow (Hud.drawIndicators),
    // after the opening's first line; a crypt on the screen has its own hint above.
    if (g.clock > 7 && g.cryptsOpen && !this.said('farCrypt')) {
      const n = nearCrypt(g);
      if (n && n.dist > FAR_CRYPT && !onScreen(g.cam, n.d)) this.say('farCrypt');
    }
    this.hazardsMet();
    this.foesAtWork();
    // A Dungeon Run floor's guardian sealed (J6-01), once the floor's own banner has had its say.
    if (g.mode === 'dungeon' && g.world.sealed && g.floorTime > 6) this.saw('seal');
    for (let i = 0; i < this.seen.length; i++) this.say(this.seen[i]);
    // Last, so the others keep first call on the banners' room.
    if (this.aim && g.clock > 4) this.say('aim');
  }

  // The map's hazards as they first bite (the 29 November 2026 review, L6-04): wading deep in
  // quicksand (Player.wade), the first slide on ice, a gust gathering about him, a thick duststorm.
  hazardsMet() {
    const g = this.g, p = g.player;
    if (p.wade > 0.5) this.saw('quicksand');
    if (p.slide) this.saw('ice');
    const hz = g.hazards;
    if (!hz) return;
    if (hz.hazeR != null) this.saw('dust');
    if (this.said('gust')) return;
    for (const h of hz.list) {
      if (!h.list) continue; // the gusts' (hazards/gusts.js); the haze has none
      for (const q of h.list) if (!q.blown && Math.hypot(q.x - p.x, q.y - p.y) < GUST_NEAR) this.saw('gust');
    }
  }

  // The pressure kinds that act without a blow of his to tell by (the 29 November 2026 review,
  // L5-09): a Shaman on the screen while the horde about it runs rallied (Enemy.hasteT), and a Gem
  // Eater on the screen that has eaten. The horde is looked over every SCAN s of the clock, and not
  // at all once both are told. The Bloater and the Shieldbearer are told where they act (met).
  foesAtWork() {
    const g = this.g;
    const shaman = !this.said('shaman') && !this.seen.includes('shaman'), eater = !this.said('gemeater') && !this.seen.includes('gemeater');
    if ((!shaman && !eater) || g.clock < this.scanAt) return;
    this.scanAt = g.clock + SCAN;
    let rally = false, rallied = false;
    for (const e of g.enemies) {
      if (e.dead || !onScreen(g.cam, e)) continue;
      if (shaman && e.def?.rally) rally = true;
      if (shaman && e.hasteT > 0) rallied = true;
      if (eater && e.def?.eats && e.ate > 0) this.saw('gemeater');
    }
    if (rally && rallied) this.saw('shaman');
  }

  // The run is over: what has played out in full counts as said, and the settings cookie
  // remembers what is new. A hint never shown (a crypt's in a run that met none, the ultimate's
  // while it is locked) comes in a later run.
  done() {
    for (const [id, b] of this.out) if (b.t >= b.dur) this.count(id);
    this.out.clear();
    if (this.marked) this.save();
  }
}

const onScreen = (c, d) => d.x > c.x + 8 && d.x < c.x + c.W - 8 && d.y > c.y + 20 && d.y < c.y + c.H;
