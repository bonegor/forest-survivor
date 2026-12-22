// Play one save through all five lands and both gate unlocks. No seeded
// gear, extra slots, unlocked cards, forced drops or free Armory ranks.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setPriority } from 'node:os';
import { playGame } from './headless.mjs';
import { parseOrder, shop } from './campaign.mjs';
import * as P from '../public/js/shared/profile.js';
import { TACTICIAN } from '../public/js/bots/tactician.js';

// The combat benchmark ignores stairs. Once a guardian falls, actually
// follow the walkable route to the next floor, like a player reading the map.
function journey() {
  const fight = TACTICIAN.make({ ult: 1 });
  return v => {
    const stairs = v.world.stairs;
    if (!stairs) return fight(v);
    // Stairs that appear under the hero arm only after stepping away.
    const x = stairs.x, y = stairs.y + (stairs.armed ? 4 : 24);
    const step = v.world.path(x, y);
    const dx = x - v.me.x, dy = y - v.me.y, d = Math.hypot(dx, dy) || 1;
    return step || { x: dx / d, y: dy / d };
  };
}

setPriority(10);
const seed = Number(process.argv[2] || 718), limit = 50;
assert.ok(Number.isSafeInteger(seed), 'Use a whole number for the starting seed');
const order = parseOrder('survival');
const maps = P.PROGRESS.mapLadder, rows = [];
let profile = P.defaultProfile();
mkdirSync('tools/out', { recursive: true });

while (rows.length < limit) {
  // Clear each open land, then take the first founding hero still due a
  // dungeon clear. A locked hero sends us back to Survival for a recruit.
  const land = maps.find(m => !P.mapWon(profile, m));
  const next = P.LADDER.find(id => !P.hasFeat(profile, id, P.FEAT.dungeon));
  const mode = land ? 's15' : !next ? 'ranked' : P.canPlay(profile, 'dungeon', next) ? 'dungeon' : 's15';
  const map = mode === 's15' ? land || maps[0] : undefined;
  const hero = mode === 'dungeon' ? next : 'knight';
  assert.ok(P.canPlay(profile, mode, hero));
  if (map) assert.ok(P.mapOpen(profile, map));
  const g = playGame({ profile, bot: mode === 'dungeon' ? journey() : 'tactician', pick: 'tactical', mode, hero, map,
    diff: mode === 'ranked' ? 'hard' : 'easy', hz: 60, seed: seed + rows.length,
    max: mode === 's15' ? 1250 : 1800 });
  const result = P.applyRun(profile, g.report);
  assert.ok(result.ok, result.error);
  // Compare the value before shopping with the saved balance after a
  // refund on a copy. Catch a double charge or a rank that won't refund.
  const buyingPower = P.refundUpgrades(result.profile).profile.gold;
  const after = shop(result.profile, order);
  const file = P.encodeState(P.packProfile(after.profile));
  const decoded = P.decodeState(file);
  assert.ok(decoded, 'save exceeded storage bounds');
  profile = P.sanitizeProfile(decoded);
  assert.equal(profile.runs, rows.length + 1);
  assert.equal(profile.gold, after.profile.gold);
  assert.deepEqual(profile.up, after.profile.up);
  assert.equal(P.refundUpgrades(profile).profile.gold, buyingPower, 'gold and purchased ranks still balance after reload');
  assert.deepEqual(profile.heroes, after.profile.heroes);
  assert.deepEqual(profile.feats, after.profile.feats);
  assert.equal(P.mapWins(profile), P.mapWins(after.profile));
  const gates = ['s15', 'dungeon', 'ranked'].filter(m => P.modeUnlocked(profile, m));
  const row = { seed: g.seed, hero, mode, map, outcome: g.outcome, time: g.time,
    level: g.level, kills: g.kills, cause: g.cause, gold: result.reward.total, bought: after.bought,
    bank: profile.gold, ranks: profile.up, unlocked: result.reward.unlocks, gates, bytes: file.length, save: file };
  rows.push(row);
  console.log(profile.runs, hero, map || mode, g.outcome, Math.floor(g.time), g.level, row.gold, row.bought.length, gates.length, row.bytes);
  writeFileSync('tools/out/launch-route-' + seed + '.json', JSON.stringify({ rows, profile }, null, 2) + '\n');
  if (mode === 'ranked') break;
}
assert.ok(maps.every(m => P.mapWon(profile, m)));
assert.ok(P.LADDER.every(h => P.hasFeat(profile, h, P.FEAT.dungeon)));
assert.equal(rows.at(-1).mode, 'ranked', 'did not reach Unlimited Survival');
console.log('All maps and gates reached, with a save round-trip after every run.');
