// Finish the roster on the exact adventure saved by launch-route.mjs 718.
// Contains spoilers. The seed picks a night with the rare merchant in the
// first Darkwood crypt. Damage, rewards and shot outcomes use normal rules.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setPriority } from 'node:os';
import { playGame } from './headless.mjs';
import { TACTICIAN } from '../public/js/bots/tactician.js';
import { PICKS, tacticalScore } from '../public/js/bots/picks.js';
import { COPPER_EVOLUTIONS, isCopper } from '../public/js/data/copper.js';
import { input } from '../public/js/engine/input.js';
import * as P from '../public/js/shared/profile.js';

function roundTrip(profile) {
  const packed = P.encodeState(P.packProfile(profile));
  const loaded = P.sanitizeProfile(P.decodeState(packed));
  assert.deepEqual(loaded.heroes, profile.heroes);
  assert.deepEqual(loaded.up, profile.up);
  assert.equal(loaded.runs, profile.runs);
  assert.equal(loaded.gold, profile.gold);
  return loaded;
}

function night(profile, options) {
  assert.ok(P.canPlay(profile, 's15', options.hero) && P.mapOpen(profile, options.map));
  const game = playGame({ mode: 's15', diff: 'easy', profile, hz: 60, max: 1250, ...options });
  console.log(game.hero, game.map, game.seed, game.outcome, game.time, game.cause, game.report.copperWeapons);
  const paid = P.applyRun(profile, game.report);
  assert.ok(paid.ok, paid.error);
  assert.equal(paid.profile.runs, profile.runs + 1);
  return { profile: roundTrip(paid.profile), unlocks: paid.reward.unlocks, game };
}

function copperScore(card, view) {
  if (card.id === 'phoenix') return -20;
  if (card.type === 'weapon' && isCopper(card.id)) return -card.level + .01 * Number(card.id.slice(-1));
  if (['armor', 'regen', 'attack', 'vitality'].includes(card.id)) return 0;
  return tacticalScore(card, view);
}

function merchantRoute() {
  const fight = TACTICIAN.make({ ult: 1 });
  let visited = false, returned = false;
  return view => {
    const g = view.g, p = g.player, w = g.world;
    if (g.state !== 'play') return {};
    if (!visited && !g.inCrypt) {
      assert.ok(g.time < 20, 'did not enter the starting crypt');
      const door = g.crypts.find(d => d.key === '0,0');
      if (!door) return {};
      if (Math.abs(door.x - p.x) < 3 && p.y < door.y + 32) return { x: 0, y: -1 };
      return view.world.path(door.x, door.y + 16);
    }
    if (!g.inCrypt) {
      if (!returned) {
        assert.equal(p.weapons.filter(isCopper).length, 6);
        assert.equal(g.cleared.size, 1);
        returned = true;
        console.log('Six discs carried out of the crypt after', g.cryptTime.toFixed(1), 'seconds.');
      }
      return fight(view);
    }
    visited = true;
    assert.ok(w.eanasir && g.cryptTime < 180, 'merchant or exit not reached');
    const lord = g.enemies.find(e => e.type === 'eanasir' && !e.dead);
    if (!lord) return view.world.path(w.exit.x, w.exit.y);
    const dx = p.x - lord.x, dy = p.y - lord.y, d = Math.hypot(dx, dy);
    if (lord.sleeping || d >= 166 || !w.lineOfSight(lord.x, lord.y, p.x, p.y)) return view.world.path(lord.x, lord.y);
    // Stand in the discs' path. Circle away from the whip and fireballs.
    const count = p.weapons.filter(isCopper).length;
    if (!count || count === 6) input.virtual.add('strike');
    if (d > .1 && lord.state === 'wind' && lord.data.attack !== 'pqc') {
      return { x: (dx - 1.35 * dy) / d, y: (dy + 1.35 * dx) / d };
    }
    if (d > .1 && d < 27) return { x: dx / d, y: dy / d };
    return {};
  };
}

setPriority(10);
const start = JSON.parse(readFileSync('tools/out/launch-route-718.json', 'utf8')).profile;
assert.equal(start.heroes.length, 21);
const knight = night(start, { seed: 743, hero: 'knight', map: 'desert', bot: 'tactician', pick: 'tactical' });
assert.ok(knight.unlocks.includes('hero:sentinel'));
// Trade the last three Greed ranks for a second revive. Buy each
// individual rank at the same price as the village, from earned gold.
const ranks = { ...knight.profile.up, greed: 4, echo: 1, revival: 2 };
let profile = P.refundUpgrades(knight.profile).profile;
for (const [id, ranksWanted] of Object.entries(ranks)) {
  for (let rank = 0; rank < ranksWanted; rank++) {
    const buy = P.buyUpgrade(profile, id, rank);
    assert.ok(buy.ok, buy.error);
    profile = buy.profile;
  }
}

PICKS.copper = {
  score: copperScore,
  pick: (cards, view) => cards.reduce((best, c, i) => copperScore(c, view) < copperScore(cards[best], view) ? i : best, 0),
};
const druid = night(profile, { seed: 933, hero: 'druid', map: 'forest', bot: merchantRoute(), pick: 'copper', crypts: true });
assert.equal(druid.game.outcome, 'win');
assert.deepEqual(new Set(druid.game.report.copperWeapons), new Set(COPPER_EVOLUTIONS));
assert.ok(druid.unlocks.includes('hero:eanasir'));
const discoveries = P.knownEvos(druid.profile);
for (const id of COPPER_EVOLUTIONS) assert.ok(discoveries.includes(id), id);
assert.deepEqual(new Set(druid.profile.heroes), new Set(P.HERO_ORDER));
console.log('Complete roster persisted after', druid.profile.runs, 'runs.');
