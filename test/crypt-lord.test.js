import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { SPR } from '../public/js/engine/sprites.js';
import { input } from '../public/js/engine/input.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';
import { ELITE } from '../public/js/data/difficulty.js';
import { CRYPT_LORD } from '../public/js/data/enemies.js';
import { HEROES } from '../public/js/data/heroes.js';

const step = (g, n = 1) => { for (let i = 0; i < n; i++) g.update(1 / 60); };

function gameCase(fn, hero = 'knight') {
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(7);
  try {
    const g = new Game({ hero, mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}

// Walk the hero up the steps of the crypt by the start; its packs stay asleep, and unless kept
// are taken away, its lords left alone.
function enterStartCrypt(g, p, keep = false) {
  step(g, 2);
  g.world.syncShrines();
  const door = g.crypts.find((d) => d.key === '0,0');
  for (const e of g.enemies) e.dead = true;
  p.x = door.x;
  p.y = door.y + 10;
  p.invuln = 99;
  input.bot = { x: 0, y: -1 };
  for (let i = 0; i < 120 && !g.inCrypt; i++) step(g);
  input.bot = { x: 0, y: 0 };
  step(g, 60);
  if (!keep) for (const e of g.enemies) if (!e.lord) e.dead = true;
  return door;
}

test('a crypt has Skeleton Archer and Mage lords, each in a room of its own with its guard', () => gameCase((g, p) => {
  enterStartCrypt(g, p, true);
  const w = g.world, T = 16;
  assert.deepEqual([w.W, w.H], [70, 56]);
  assert.ok(w.rooms.length >= 7 && w.rooms.length <= 12, `${w.rooms.length} rooms`);
  const roomOf = (e) => w.rooms.find((r) => Math.floor(e.x / T) >= r.x && Math.floor(e.x / T) < r.x + r.w && Math.floor(e.y / T) >= r.y && Math.floor(e.y / T) < r.y + r.h);
  const lords = g.enemies.filter((e) => e.lord);
  assert.equal(lords.length, 2, 'two at dusk');
  assert.ok(lords.includes(w.guardian) && roomOf(w.guardian) === w.guardRoom, 'one in the farthest room');
  assert.equal(new Set(lords.map(roomOf)).size, 2, 'each in a room of its own');
  assert.deepEqual(new Set(lords.map(e => e.type)), new Set(['skeletonarcher', 'skeletonmage']), 'both ranged lord types appear');
  for (const lord of lords) {
    assert.ok(lord.lord && lord.elite && lord.sleeping && lord.name);
    assert.equal(lord.maxHp, 600 * ELITE.health * CRYPT_LORD.health, 'a crypt lord has its dedicated health multiplier');
    assert.notEqual(lord.mod.id, 'stone', 'never Stoneskin');
    assert.notEqual(lord.mod.id, 'swift', 'never an unexpectedly faster variant');
    assert.equal(lord.scale, 1, 'drawn at its own size');
    const guard = g.enemies.filter((e) => e.dormant && e.pack === lord.pack);
    assert.ok(guard.length && guard.every((e) => roomOf(e) === roomOf(lord)), 'its guard asleep about it');
  }
  // These established world bodies are independent of a different boss's
  // source-canvas resolution, padding and separate AI scale.
  assert.deepEqual(Object.fromEntries(lords.map(lord => [lord.type, lord.h])),
    { skeletonarcher: 32, skeletonmage: 27 }, 'lord world-body sizes stay unchanged');
  // Struck, a lord wakes, and its guard with it; the other sleeps on until its own guard wakes.
  const lord = w.guardian, other = lords.find((l) => l !== lord);
  g.hitEnemy(lord, 1, {});
  step(g);
  assert.ok(!lord.sleeping && g.enemies.every((e) => e.pack !== lord.pack || e.dead || (!e.dormant && e.aware)), 'struck, it wakes its guard');
  assert.ok(other.sleeping && g.enemies.some((e) => e.dormant && e.pack === other.pack), 'the other sleeps on');
  g.wakePack(g.enemies.find((e) => e.dormant && e.pack === other.pack));
  step(g);
  assert.ok(!other.sleeping, 'and wakes with its guard');
}));

// Ten times the previous fourteen-strike fight on Elite.
test('it lasts about one hundred forty strikes of a fully grown sword', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const w = g.mainWeapon(), lord = g.world.guardian;
  while (w.level < 8) w.levelUp();
  p.crit = 0;
  p.devGod = true;
  lord.ai = () => [0, 0, 0];
  let strikes = 0;
  while (!lord.dead && strikes < 180) {
    lord.x = p.x + 20;
    lord.y = p.y;
    lord.state = 'move';
    step(g);
    w.cd = 0;
    if (g.strike()) strikes++;
    for (let i = 0; i < 40 && !lord.dead; i++) {
      lord.x = p.x + 20;
      lord.y = p.y;
      step(g);
    }
  }
  assert.ok(lord.dead, 'it falls');
  assert.ok(strikes >= 120 && strikes <= 160, `${strikes} strikes`);
}));

test('awake, it draws its bow and shoots arrows at the hero', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const lord = g.enemies.find(e => e.lord && e.type === 'skeletonarcher');
  p.devGod = true;
  lord.x = p.x + 120;
  lord.y = p.y;
  lord.cdT = 0;
  g.bossIntro(lord);
  let aimed = false, shot = null;
  for (let i = 0; i < 180 && !shot; i++) {
    step(g);
    aimed ||= lord.frameIndex() === SPR.skeletonarcher.attack[0];
    shot = g.eshots.find((s) => s.kind === 'arrow');
  }
  assert.ok(aimed, 'the drawing frame shows as it aims');
  assert.ok(shot, 'an arrow flies');
  assert.ok(shot.vx < 0, 'toward the hero');
  assert.ok(SPR.skeletonarcher.walk.includes(lord.frameIndex()), 'then it walks again');
}));

test('felled in a crypt the hero faints, wakes outside, and cannot go back in', () => gameCase((g, p) => {
  const door = enterStartCrypt(g, p);
  p.invuln = 0;
  p.revivals = 0;
  p.hurt(p.hp + 999);
  assert.equal(g.state, 'faint', 'he faints');
  assert.ok(!p.dead);
  for (let i = 0; i < 300 && g.state !== 'play'; i++) step(g);
  assert.equal(g.state, 'play', 'and the run goes on');
  assert.equal(g.inCrypt, null, 'outside');
  assert.ok(Math.abs(p.x - door.x) < 2 && p.y > door.y, 'by its door');
  assert.equal(p.hp, Math.round(p.maxHp * 0.5), 'at half his health');
  assert.ok(door.sealed && g.lost.has('0,0') && !g.cleared.has('0,0'), 'shut, not cleared');
  // Up the steps again: the door stays shut.
  p.x = door.x;
  p.y = door.y + 10;
  input.bot = { x: 0, y: -1 };
  step(g, 120);
  input.bot = { x: 0, y: 0 };
  assert.equal(g.inCrypt, null, 'it will not open');
  g.finish(false);
  assert.equal(g.result.crypts, 0, 'not counted as cleared');
}));

test('a crypt is no place to heal or to spend a Second Wind', () => gameCase((g, p) => {
  p.hp = Math.round(p.maxHp * 0.1);
  enterStartCrypt(g, p);
  const low = p.hp;
  p.invuln = 0;
  p.revivals = 1;
  p.hurt(p.hp + 999);
  assert.equal(g.state, 'faint', 'he faints rather than rising again');
  assert.equal(p.revivals, 1, 'the Second Wind is kept for the forest');
  for (let i = 0; i < 300 && g.state !== 'play'; i++) step(g);
  assert.ok(p.hp <= Math.round(low) && p.hp < p.maxHp * 0.5, 'and wakes with no more health than he went in with');
}));

test('a Holy Relic or a Frost Rune is no way past a crypt lord', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const lord = g.enemies.find((e) => e.lord);
  p.x = lord.x - 40;
  p.y = lord.y;
  g.snapCam();
  step(g);
  g.holyNova();
  assert.ok(!lord.dead && lord.hp < lord.maxHp, 'it takes a heavy blow, not its death');
  g.freezeAll(5);
  assert.ok(!(lord.freezeT > 0) && lord.slowT > 0, 'slowed, not frozen');
}));

test("the Frost-Bound Sigil's frost, and a fusion's, only slow a crypt lord", () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const lord = g.enemies.find((e) => e.lord);
  p.frostHit = 1; // the Sigil, its one hit in ten made sure
  g.hitEnemy(lord, 1, {});
  assert.ok(!(lord.freezeT > 0), 'not frozen');
  assert.ok(lord.slowT >= 1.6 - 1e-9 && lord.slowF >= 0.6, 'slowed as a Frost Rune slows it');
  lord.slowT = 0;
  const roll = Math.random;
  Math.random = () => 0;
  try {
    g.infuse(lord, 'freeze', 10, null);
  } finally {
    Math.random = roll;
  }
  assert.ok(!(lord.freezeT > 0) && lord.slowT > 0, "nor by a fusion's freeze mark");
  // A champion and the horde freeze as before.
  const champ = g.spawnEnemy('skeleton', p.x + 20, p.y, { elite: true, instant: true });
  assert.ok(champ, 'a champion beside him');
  g.hitEnemy(champ, 1, {});
  assert.ok(champ.freezeT > 0, 'a champion still freezes');
}));

test("a freezing shard (Frozen Heart's, Frost Nova's) only slows a crypt lord, and still freezes a champion", () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const lord = g.enemies.find((e) => e.lord);
  for (let i = 0; i < 3; i++) g.hitEnemy(lord, 1, { freeze: 1, shatter: 1 });
  assert.ok(!(lord.freezeT > 0), 'not frozen');
  assert.ok(lord.slowT >= 1.6 - 1e-9 && lord.slowF >= 0.6, 'slowed as any frost slows it');
  assert.ok(!lord.shatterOnDeath, 'with no ice on it to shatter');
  const champ = g.spawnEnemy('skeleton', p.x + 20, p.y, { elite: true, instant: true, hpMul: 100 });
  g.hitEnemy(champ, 1, { freeze: 1 });
  assert.ok(champ.freezeT > 0, 'a champion freezes');
}));

test('a Frost Rune never weakens a stronger or longer slow already on a champion', () => gameCase((g, p) => {
  step(g, 2);
  const champ = g.spawnEnemy('skeleton', p.x + 60, p.y, { elite: true, instant: true, hpMul: 100 });
  champ.slowT = 9;
  champ.slowF = 0.75; // Briarheart's
  g.freezeAll(6);
  assert.ok(!(champ.freezeT > 0), 'slowed, not frozen');
  assert.equal(champ.slowF, 0.75, 'its stronger slow holds');
  assert.equal(champ.slowT, 9, 'and its longer one');
}));

test('in the forest a death still ends the run', () => gameCase((g, p) => {
  step(g, 2);
  p.revivals = 0;
  p.hurt(p.hp + 999);
  assert.ok(p.dead);
  assert.equal(g.state, 'dying');
}));

// A lord and a ranged hero stood off across a wall's corner, each "seeing" the other along the
// coarse sight line while every shot died on the corner (the review of 22 November 2026, MO-14): a
// shot's way is now walked finer and a little to either side (Dungeon.clearShot), a lord's shots
// tell it when a wall took them, and after two in a row it comes round to the hero.
test('a shot\'s way is clear only past a wall\'s corner too; sight alone let it through', async () => {
  const { Dungeon, CLEAR_SHOT } = await import('../public/js/game/dungeon.js');
  const d = Object.create(Dungeon.prototype);
  d.W = 12;
  d.H = 12;
  d.grid = new Uint8Array(144);
  d.grid[5 * 12 + 5] = 1; // one wall tile, (80..96, 80..96)
  let grazing = 0;
  for (let x0 = 20; x0 < 80; x0 += 3) {
    for (let y1 = 70; y1 < 130; y1 += 1.5) {
      const sight = d.lineOfSight(x0, 60, 150, y1), clear = d.clearShot(x0, 60, 150, y1);
      if (sight && !clear) grazing++;
    }
  }
  assert.ok(CLEAR_SHOT > 0);
  assert.ok(grazing > 0, 'lines that slipped past the corner by sight are no clear shot');
  assert.ok(d.clearShot(20, 40, 150, 40), 'a way well clear of it is');
  assert.ok(!d.clearShot(20, 88, 150, 88), 'nor one straight through it');
});

test('a lord\'s shots tell it when a wall takes them, and after two it comes round to the hero', () => gameCase((g, p) => {
  enterStartCrypt(g, p);
  const lord = g.enemies.find((e) => e.lord);
  lord.sleeping = false;
  lord.wallShots = 0;
  // A wall right before it: its shot dies on it, short of him.
  const solid = g.world.solid.bind(g.world);
  g.world.solid = (x, y) => Math.hypot(x - lord.x, y - (lord.y - 2)) > 6;
  lord.state = 'wind';
  lord.stateT = 0;
  lord.cdT = 0;
  p.x = lord.x + 80;
  p.y = lord.y;
  lord.caster(1 / 60);
  const shots = g.eshots.filter((s) => s.shooter === lord);
  assert.ok(shots.length >= 1);
  for (const s of shots) for (let i = 0; i < 60 && s.update(1 / 60); i++);
  assert.equal(lord.wallShots, shots.length, 'the wall took it');
  g.world.solid = solid;
  lord.wallShots = 2;
  lord.state = 'move';
  lord.cdT = 99;
  const steer = g.world.steer.bind(g.world);
  let steered = 0;
  g.world.steer = (e, q) => (steered++, steer(e, q));
  lord.caster(1 / 60);
  assert.ok(lord.closeT > 0 && lord.wallShots === 0, 'it comes round to him');
  assert.equal(steered, 1);
  g.world.steer = steer;
}));

// MO-2 (22 November 2026): struck by hand, the crowd weapons took two to three times the Knight's
// while over a lord. A blow on a crypt's lord with one of them bites CRYPT_LORD.hand times deeper,
// keyed by the hero's signature; nothing else changes: not outside a crypt, not on a lesser foe, not
// the ultimate's, not another hero's.
test("a crowd weapon struck by hand bites a crypt's lord CRYPT_LORD.hand times deeper, and nothing else", () => {
  const signatures = new Set(Object.values(HEROES).map((h) => h.weapon));
  for (const [id, k] of Object.entries(CRYPT_LORD.hand)) {
    assert.ok(signatures.has(id), `${id} is a hero's signature`);
    assert.ok(k > 1 && k <= 2.6, `${id} x${k}`);
  }
  for (const id of ['sword', 'bow', 'raise', 'crossbow']) assert.equal(CRYPT_LORD.hand[id], undefined, `${id} left as it is`);
  const blows = (hero) => gameCase((g, p) => {
    enterStartCrypt(g, p);
    const lord = g.enemies.find((e) => e.lord && !e.dead), w = g.mainWeapon();
    const foe = g.spawnEnemy('skeleton', p.x + 30, p.y, { instant: true, hpMul: 100 });
    const roll = Math.random;
    Math.random = () => 0.5; // no crit, rand(0.9, 1.1) = 1
    try {
      const took = (e, o, crypt = g.inCrypt) => {
        const was = g.inCrypt;
        g.inCrypt = crypt;
        const hp = e.hp;
        g.hitEnemy(e, 100, o);
        g.inCrypt = was;
        return hp - e.hp;
      };
      return { k: CRYPT_LORD.hand[p.hero.weapon] || 1, might: p.might, lord: took(lord, { w }), outside: took(lord, { w }, null), ult: took(lord, { w, ult: true }), foe: took(foe, { w }) };
    } finally {
      Math.random = roll;
    }
  }, hero);
  const pal = blows('paladin');
  assert.equal(pal.k, CRYPT_LORD.hand.smite);
  assert.equal(pal.lord, Math.round(100 * pal.might * pal.k), 'the Paladin bites a lord deeper');
  for (const k of ['outside', 'ult', 'foe']) assert.equal(pal[k], Math.round(100 * pal.might), `${k}: as ever`);
  const kn = blows('knight');
  assert.equal(kn.lord, Math.round(100 * kn.might), 'the Knight as ever');
});
