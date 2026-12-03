import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { playGame } from '../tools/headless.mjs';
import { BOTS, botFrom, parseSpec } from '../public/js/bots/strategies.js';
import { PICKS } from '../public/js/bots/picks.js';
import * as P from '../public/js/shared/profile.js';

const strip = ({ ms, ...r }) => r; // wall time is all that may differ between replays

test('loot-seeking bots revisit medicine only when it can heal them', () => {
  playGame({ max: 1 / 60, bot: v => {
    const g = v.g, p = g.player;
    g.pickups.length = 0;
    for (const kind of ['potion', 'elixir', 'coin']) g.addPickup(kind, p.x, p.y, 1);
    const visible = () => v.pickups(40, false).map(pk => pk.kind);
    p.hp = p.maxHp;
    assert.deepEqual(visible(), ['coin']);
    p.hp--;
    assert.deepEqual(visible(), ['potion', 'elixir', 'coin']);
    p.potionMul = 0;
    assert.deepEqual(visible(), ['coin']);
    return { x: 0, y: 0 };
  } });
});

test('a seeded bot game replays exactly and reports its stats', () => {
  // Thirty times his health (a test buff), so a bare Knight outlives the 45 s (data/heroes.js: he loses
  // early now, his sword cuts only 45°, and since 23 October 2026 a blow can land every 0.22 s).
  const play = (seed) => strip(playGame({ bot: 'kite', hero: 'knight', mode: 's15', seed, max: 45, buff: { life: 2900 } }));
  // Seed 3 (3, then 8, then 2, until the weapons, the quicker sword, the crowd's push and the
  // emptier boxes of 22 October 2026 changed what the level-ups draw and when he cuts): with two thirds of the old horde on Elite (data/difficulty.js ELITE_CROWD), some seeds
  // keep the kiting Knight clear of the monsters all 45 s; this one fights.
  const a = play(3);
  assert.deepEqual(play(3), a);
  assert.equal(a.outcome, 'alive');
  assert.equal(a.time, 45);
  // Fixed 60 Hz steps; an ultimate's launch stops the world 0.2 s (ULT_LAUNCH.stop), 12 more steps each.
  const stops = (a.ticks - 45 * 60) / 12;
  assert.ok(a.ticks >= 45 * 60 - 1 && Math.abs(stops - Math.round(stops)) <= 0.1 && stops <= 4, `fixed 60 Hz steps (${a.ticks})`);
  assert.ok(a.kills > 0 && a.level > 1, 'it fought and levelled');
  assert.ok(a.damageTaken >= 0 && a.hits >= 0 && a.weapons[0].startsWith('sword:'));
  assert.notDeepEqual(play(5), a, 'another seed plays another game');
});

test('every strategy and level-up policy plays', () => {
  // Five times his health (a test buff): the monsters walk at the game's speed (moveFor), and a
  // bare Knight standing idle may fall inside the 8 s without it.
  for (const bot of Object.keys(BOTS)) assert.equal(playGame({ bot, seed: 1, max: 8, buff: { life: 400 } }).time, 8, bot);
  for (const pick of Object.keys(PICKS)) assert.ok(playGame({ bot: 'idle', pick, seed: 2, max: 20 }).level > 1, pick);
  assert.equal(playGame({ bot: 'autopilot', mode: 'dungeon', seed: 1, max: 8 }).floor, 1);
});

test('a death ends the run and names the killer', () => {
  const r = playGame({ bot: 'idle:ult=0', hero: 'rogue', seed: 1, max: 120 });
  assert.equal(r.outcome, 'dead');
  assert.ok(r.time < 120 && r.hp === 0);
  assert.equal(typeof r.cause, 'string');
  assert.equal(r.report.died, true, 'the campaign can credit death milestones');
  for (const key of ['combo', 'evolved', 'evos', 'gear', 'found', 'effort']) assert.ok(Object.hasOwn(r.report, key), key);
});

test('the tactician walks the Abyss\'s plates instead of into the void', () => {
  // Blind to the void, the Ranger walked into a plate's edge, stuck there and fell to the rats at
  // 0:10-0:19 on every seed (Normal, no Armory); seeing it, the first of eight seeds fell at 1:17.
  const r = playGame({ bot: 'tactician', pick: 'tactical', hero: 'archer', map: 'hell', diff: 'easy', seed: 3, max: 40 });
  assert.equal(r.outcome, 'alive', `${r.cause} at ${r.time}`);
});

test('headless runs honor map selection and a profile starts on its newest unlocked map', () => {
  assert.equal(playGame({ map: 'frozen', max: 0 }).report.map, 'frozen');
  assert.equal(playGame({ max: 0 }).report.map, 'forest', 'unrestricted tools preserve their default');
  const profile = P.defaultProfile();
  assert.equal(playGame({ profile, max: 0 }).report.map, 'desert');
  profile.gear.knight = { ring: { slot: 'ring', rarity: 0, stats: { crit: 2 }, power: null, seed: 1 } };
  const geared = playGame({ profile, max: 0 });
  assert.deepEqual(geared.report.gear, profile.gear.knight, 'the simulation actually wears the save’s gear');
  assert.equal(geared.banked, P.applyRun(profile, geared.report).reward.total, 'the tool uses the save’s actual reward rules');
  const won = P.applyRun(profile, { mode: 's15', map: 'desert', diff: 'easy', hero: 'knight', victory: true, time: 900 }).profile;
  assert.equal(playGame({ profile: won, max: 0 }).report.map, 'frozen');
  assert.equal(playGame({ mode: 'ranked', map: 'desert', max: 0 }).report.map, null);
  assert.throws(() => playGame({ map: 'constructor', max: 0 }), /Unknown map/);
  assert.throws(() => playGame({ profile, map: 'hell', max: 0 }), /locked/);
});

test('headless Armory presets grant the same rerolls and banishes as a real profile', () => {
  for (const armory of [{}, Object.fromEntries(P.UPGRADES.map(u => [u.id, u.max]))]) {
    const expected = P.metaBonuses(P.sanitizeProfile({ up: armory }));
    let resources;
    playGame({ armory, max: 1 / 60, bot: v => {
      resources = { rerolls: v.g.player.rerolls, banishes: v.g.player.banishes };
      return { x: 0, y: 0 };
    } });
    assert.deepEqual(resources, { rerolls: expected.reroll, banishes: expected.banish });
  }
});

test('strategies of your own, and their parameters', () => {
  // Five times his health (a test buff): walking into the first swarm, a bare Knight falls in under
  // 5 s since a blow can land every 0.22 s (23 October 2026).
  const east = playGame({ bot: (v) => ({ x: 1, y: 0 }), label: 'east', seed: 1, max: 5, buff: { life: 400 } });
  assert.equal(east.bot, 'east');
  assert.equal(east.time, 5);
  const picky = { params: { slot: 0 }, make: (o) => ({ tick: () => ({ x: 0, y: 0 }), pick: () => o.slot }) };
  assert.ok(playGame({ bot: picky, params: { slot: 1 }, seed: 3, max: 20 }).level > 1);
  assert.deepEqual(parseSpec('circle:r=60:dir=-1'), { name: 'circle', params: { r: 60, dir: -1 } });
  assert.deepEqual(parseSpec('C:\\bots\\mine.mjs:panic=40'), { name: 'C:\\bots\\mine.mjs', params: { panic: 40 } });
  assert.throws(() => botFrom('circle:radius=60'), /no parameter "radius"/);
  assert.throws(() => botFrom('nope'), /Unknown bot/);
});

test('the command line prints a comparison table', () => {
  const cli = fileURLToPath(new URL('../tools/bots.mjs', import.meta.url));
  // A test buff of five times the health keeps a bare Knight standing the 10 s.
  const out = execFileSync(process.execPath, [cli, '--bot=idle,kite', '--map=forest', '--runs=2', '--max=10', '--jobs=2', '--buff=life:400'], { encoding: 'utf8' });
  assert.match(out, /map forest/);
  assert.match(out, /buff life \+400%/);
  assert.match(out, /^bot\s+won\s+died\s+alive\s+median/m);
  assert.match(out, /^idle\s+0\s+0\s+2\s+00:10/m);
  assert.match(out, /^kite\s+/m);
});
