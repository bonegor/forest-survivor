// A first minute that breathes (order 1, item 4). Going into a crypt is meant: no direction held
// from the spawn walks into one, and a crypt's steps must be pushed up for half a second while its
// prompt fills; stepping off starts over. The XP curve stays the game's own (the side version's
// slower opening was not taken). The first run's hints come once each, and a second run shows none.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game, CRYPT_PUSH } from '../public/js/game/game.js';
import { xpFor } from '../public/js/game/player.js';
import { GameScreen, ChestOverlay, STRONGBOX } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { WEAPONS } from '../public/js/data/weapons.js';
import { PASSIVES } from '../public/js/data/passives.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { rarityOdds } from '../public/js/shared/items.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

// A seeded Knight on Veteran, unkillable: the clock in real time, he walks at Veteran's speed (moveFor).
function game(fn, seed = 4) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(seed);
  try {
    const g = new Game({ hero: 'knight', mode: 's15', diff: 'medium', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
    g.player.devGod = true;
    return fn(g, g.player);
  } finally {
    input.bot = bot;
    Math.random = random;
  }
}
const real = (g, secs) => {
  for (let i = 0; i < Math.round(secs * 60); i++) g.update(1 / 60);
};

test('no direction held from where the hero starts walks him into a crypt in 6 s', () => {
  for (const [x, y] of [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]) {
    game((g) => {
      const l = Math.hypot(x, y);
      input.bot = { x: x / l, y: y / l };
      for (let i = 0; i < 360; i++) {
        g.update(1 / 60);
        assert.ok(g.state === 'play' && !g.inCrypt, `holding ${x},${y}: still outside at ${(i / 60).toFixed(1)} s`);
      }
    });
  }
});

test("a crypt's steps must be pushed up for half a second, its prompt filling; stepping off starts over", () =>
  game((g, p) => {
    real(g, 0.2);
    const door = g.crypts.find((d) => d.key === '0,0');
    for (const e of g.enemies) e.dead = true;
    g.spawner.update = () => {};
    p.x = door.x;
    p.y = door.y + 32;
    input.bot = { x: 0, y: 0 };
    real(g, 0.1);
    assert.equal(g.nearDoor, door);
    assert.equal(g.cryptDoor, null, 'reading the approach preview cannot enter the crypt');
    assert.deepEqual(g.doorInfo(door).gearOdds, rarityOdds(g.time / 60, door.depth));
    p.x = door.x;
    p.y = door.y + 6;
    input.bot = { x: 0, y: -1 };
    real(g, 0.3);
    assert.equal(g.cryptDoor, door, 'on its steps: the prompt is up');
    const k = g.doorInfo(door).k;
    assert.ok(k > 0 && k < 1, `it fills (${k.toFixed(2)})`);
    assert.ok(p.y > door.y - 6, 'the crypt walls stop him at its door');
    assert.equal(CRYPT_PUSH, 0.5, 'half a second (the clock is real time)');
    // Off the steps and back: it starts over.
    input.bot = { x: 1, y: 0 };
    real(g, 0.3);
    assert.equal(g.cryptDoor, null);
    assert.equal(door.push, 0);
    p.x = door.x;
    p.y = door.y + 2;
    input.bot = { x: 0, y: -1 };
    real(g, 0.3);
    assert.equal(g.state, 'play', 'not yet');
    real(g, 0.3);
    assert.equal(g.state, 'travel', 'pushed long enough: in he goes');
  }));

test("XP: the game's own curve, 5, 15 ... 185 below level 20, and as it was from there", () => {
  for (let l = 1; l < 20; l++) assert.equal(xpFor(l), 5 + (l - 1) * 10, `level ${l}`);
  for (const [l, xp] of [[20, 200], [21, 218], [39, 542], [40, 560], [41, 615], [100, 3860], [120, 5760]]) assert.equal(xpFor(l), xp, `level ${l}`);
});

test("the first run's hints come once each, and a second run shows none", () => {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(6);
  input.bot = { x: 0, y: 0 };
  const settings = { numbers: false };
  let saved = 0;
  const app = {
    ui: new UI(), settings, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
    // The Knight's ultimate open (shared/progress.js), so his orb fills and its hint comes.
    store: { profile: { ...defaultProfile(), uu: 1 }, submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
    go() {},
  };
  const frames = (gs, n) => {
    for (let i = 0; i < n; i++) {
      gs.frame(1 / 60);
      input.endFrame();
    }
  };
  const said = (g) => g.banners.map((b) => b.title);
  // A hint counts as said once its banner has played out in full (hints.js, 27 October 2026).
  const playOut = (g, title) => {
    const b = g.banners.find((x) => x.title === title);
    b.t = b.dur;
    g.hints.update();
  };
  try {
    let gs = new GameScreen();
    gs.enter(app);
    let g = gs.game;
    g.player.devGod = true;
    g.hints.save = () => saved++;
    frames(gs, 150);
    assert.ok(said(g).includes('WASD or arrows to move'), 'how to move, a moment in');
    assert.match(g.banners.find(b => b.title === 'WASD or arrows to move').sub, /attacks automatically/);
    assert.ok(!settings.hints?.move, 'not counted before it has played out');
    playOut(g, 'WASD or arrows to move');
    assert.equal(settings.hints.move, 1);
    assert.equal(saved, 0, 'nothing written while the run lasts');
    // The first level-up screen closes: the weapons' hint.
    g.pendingLevels = 1;
    frames(gs, 2);
    const choice = gs.overlay.choices[0];
    const def = (choice.type === 'weapon' ? WEAPONS : PASSIVES)[choice.id];
    gs.overlay.choose(0);
    frames(gs, 2);
    const followup = g.banners.find(b => b.title.includes(def.name));
    assert.match(followup.sub, /next choice/, 'the chosen upgrade and the route to another');
    playOut(g, followup.title);
    assert.equal(settings.hints.levelup, 1, "a card taken from the first level-up screen: its footer's said");
    g.player.addFury(100);
    frames(gs, 2);
    assert.ok(said(g).includes('Fury full: SPACE'));
    playOut(g, 'Fury full: SPACE');
    g.finish(false);
    assert.equal(saved, 1, 'the run over: remembered, once');
    assert.ok(settings.hints.move && settings.hints.weapons && settings.hints.fury, 'what has played out counts as said');
    assert.ok(!settings.hints.crypt, 'a hint never shown comes in a later run');
    gs.leave();
    // A second run: none of them.
    gs = new GameScreen();
    gs.enter(app);
    g = gs.game;
    g.player.devGod = true;
    frames(gs, 150);
    g.pendingLevels = 1;
    frames(gs, 2);
    gs.overlay.choose(0);
    g.player.addFury(100);
    frames(gs, 4);
    for (const t of ['WASD or arrows to move', followup.title, 'Fury full: SPACE', 'A crypt']) assert.ok(!said(g).includes(t), `no "${t}"`);
    gs.leave();
  } finally {
    Math.random = random;
    input.bot = bot;
  }
});

// The first soul gem has its hint, and the first level-up screen a footer that tells what a card is
// (hints.js).
test("the first gem's hint and the first level-up screen's footer", () => {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(6);
  input.bot = { x: 0, y: 0 };
  const settings = { numbers: false, hints: {} };
  const app = {
    ui: new UI(), settings, devHold: false, choice: { hero: 'knight', mode: 's15', diff: 'medium' },
    store: { profile: defaultProfile(), submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
    go() {},
  };
  const frames = (gs, n) => {
    for (let i = 0; i < n; i++) {
      gs.frame(1 / 60);
      input.endFrame();
    }
  };
  try {
    const gs = new GameScreen();
    gs.enter(app);
    const g = gs.game;
    g.player.devGod = true;
    g.hints.save = () => {};
    g.hints.gemTaken = true;
    frames(gs, 150); // past the opening's first moments, as the hints above wait for
    assert.ok(g.banners.some((b) => b.title === 'A soul gem'), 'the first gem picked up');
    g.pendingLevels = 1;
    frames(gs, 2);
    const overlay = gs.overlay;
    assert.equal(overlay.teach, true, 'the first level-up screen teaches');
    overlay.choose(0);
    assert.equal(settings.hints.levelup, 1);
    gs.leave();
  } finally {
    Math.random = random;
    input.bot = bot;
  }
});

// FH-5 of the 22 November 2026 review: on the first run with a hero, how his weapon aims, in the
// hero screen's own words (the Knight's sword cuts only to the side he faces, so walking away from
// the swarm strikes nothing). Never kept in the settings: the hero's time kept (profile bt) tells it.
test("the first run with a hero says how his weapon aims, once; a hero played before is not told", () => {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(6);
  input.bot = { x: 0, y: 0 };
  const run = (profile, hero = 'knight', seconds = 12) => {
    const settings = { numbers: false, hints: { move: 1 } };
    let saved = 0;
    const app = { ui: new UI(), settings, devHold: false, choice: { hero, mode: 's15', diff: 'medium' }, store: { profile, submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) }, go() {} };
    const gs = new GameScreen();
    gs.enter(app);
    const g = gs.game;
    g.player.devGod = true;
    g.hints.save = () => saved++;
    const seen = [];
    for (let i = 0; i < 60 * seconds; i++) {
      gs.frame(1 / 60);
      input.endFrame();
      if (gs.overlay?.choose) gs.overlay.choose(0); // a level-up on the way: its first card
      for (const b of g.banners) if (!seen.includes(b)) seen.push(b);
    }
    gs.leave();
    return { seen, settings, saved, g };
  };
  try {
    const first = run(defaultProfile());
    const aim = first.seen.find((b) => b.title === 'Longsword');
    assert.ok(aim, 'the Longsword, by name');
    assert.equal(aim.sub, 'Slashes left or right, toward the side you face');
    aim.t = aim.dur;
    first.g.hints.update();
    assert.equal(first.g.hints.aim, null, 'played out: done for this run');
    first.g.hints.done();
    assert.equal(first.settings.hints.aim, undefined, 'never kept in the settings');
    assert.equal(first.saved, 0, 'nothing written for it');
    const later = run({ ...defaultProfile(), bt: { knight: 60 } });
    assert.ok(!later.seen.some((b) => b.title === 'Longsword'), 'a hero with a run kept is not told again');
    // Let the strongbox banner give up its slot after two seconds.
    const ranger = run({ ...defaultProfile(), heroes: ['knight', 'archer'], runs: 1 }, 'archer', 2.5);
    const bow = ranger.seen.find(b => b.title === 'Hunting Bow');
    assert.ok(bow, 'a new Ranger learns to aim before the opening rush');
    assert.match(bow.sub, /stop to hold your aim/i);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
});

// FH-4 of the 22 November 2026 review: the first champion's chest comes at 2:20 and a new hero falls
// before it, so a save's first runs never saw the chest screen. On its first STRONGBOX.runs Survival
// nights a champion's chest stands by the camp, told from the second on; it draws no dice as it is
// put down, and walked over it opens as any chest does, a rank of the hero's own weapon in it.
test("a strongbox by the camp on a save's first three nights, told from the second, drawing no dice", () => {
  const random = Math.random, bot = input.bot;
  const enter = (runs, mode = 's15') => {
    const app = {
      ui: new UI(), settings: { numbers: false }, devHold: false, choice: { hero: 'knight', mode, diff: 'medium' },
      store: { profile: { ...defaultProfile(), runs }, submitRun: async () => ({ collected: 0, bonus: 0, total: 0, multiplier: 1 }) },
      go() {},
    };
    const gs = new GameScreen();
    gs.enter(app);
    return gs;
  };
  const boxes = (g) => g.pickups.filter((pk) => pk.kind === 'chest');
  const told = (g) => g.banners.find((b) => b.title === "The caravan's strongbox");
  try {
    input.bot = { x: 0, y: 0 };
    assert.equal(STRONGBOX.runs, 3);
    for (const runs of [0, 1, 2]) {
      Math.random = mulberry32(6);
      const gs = enter(runs), g = gs.game, p = g.player, [box] = boxes(g);
      assert.equal(boxes(g).length, 1, `run ${runs + 1}: one strongbox`);
      assert.equal(g.guideChest, runs === 0 ? box : undefined, 'only the first run labels the chest itself');
      assert.equal(box.opts.kind, 'elite', "a champion's chest");
      assert.ok(Math.abs(Math.hypot(box.x - p.x, box.y - p.y) - Math.hypot(STRONGBOX.dx, STRONGBOX.dy)) < 1e-6, 'by the camp');
      assert.ok(!g.world.free || g.world.free(box.x, box.y), 'on open ground');
      if (runs === 0) assert.equal(told(g), undefined, "the first night's hints keep the banners' room");
      else assert.equal(told(g)?.sub, `${runs + 1} of 3 · walk over it`);
      gs.leave();
    }
    Math.random = mulberry32(6);
    let gs = enter(3);
    assert.equal(boxes(gs.game).length, 0, 'the fourth night has none');
    const after = Math.random();
    gs.leave();
    Math.random = mulberry32(6);
    gs = enter(0);
    assert.equal(Math.random(), after, 'putting it down drew no dice');
    gs.leave();
    Math.random = mulberry32(6);
    gs = enter(0, 'ranked');
    assert.equal(boxes(gs.game).length, 0, 'none in Ranked');
    gs.leave();
    // Walked over, it opens: a rank or more of the Longsword, as any champion's chest gives.
    Math.random = mulberry32(6);
    gs = enter(0);
    const g = gs.game;
    g.player.devGod = true;
    input.bot = { x: 1, y: 0 };
    for (let i = 0; i < 90 && !(gs.overlay instanceof ChestOverlay); i++) {
      gs.frame(1 / 60);
      input.endFrame();
    }
    assert.ok(gs.overlay instanceof ChestOverlay, 'its screen opens');
    assert.equal(g.stats.chests, 1);
    assert.ok(gs.overlay.items.every((it) => it.type === 'weapon' && it.id === 'sword'), 'the Longsword raised');
    gs.leave();
  } finally {
    Math.random = random;
    input.bot = bot;
  }
});
