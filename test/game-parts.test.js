// The Game is one class whose methods live in parts of their own (game/deck.js, rewards.js, horde.js,
// combat.js, worlds.js, powers.js, run-end.js, scene-draw.js), installed on its prototype by
// game.js: each part's methods there as a class body's own are, its getters still getters, and no
// part leaning on game.js, so the parts load in any order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { Deck } from '../public/js/game/deck.js';
import { Rewards } from '../public/js/game/rewards.js';
import { Horde } from '../public/js/game/horde.js';
import { Combat } from '../public/js/game/combat.js';
import { Worlds } from '../public/js/game/worlds.js';
import { Powers } from '../public/js/game/powers.js';
import { RunEnd } from '../public/js/game/run-end.js';
import { SceneDraw } from '../public/js/game/scene-draw.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const PARTS = { deck: Deck, rewards: Rewards, horde: Horde, combat: Combat, worlds: Worlds, powers: Powers, 'run-end': RunEnd, 'scene-draw': SceneDraw };

test("every part's methods are the Game's, as a class's own: not enumerable, getters kept", () => {
  const seen = new Set();
  for (const [file, part] of Object.entries(PARTS)) {
    for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(part))) {
      assert.ok(!seen.has(name), `${name} in one part only`);
      seen.add(name);
      const own = Object.getOwnPropertyDescriptor(Game.prototype, name);
      assert.ok(own, `${file}.js ${name} is on Game.prototype`);
      assert.equal(own.enumerable, false, `${name} is not enumerable`);
      if (d.get) assert.equal(own.get, d.get, `${name} is still a getter`);
      else assert.equal(own.value, d.value, `${name} is the part's own`);
    }
  }
  for (const name of ['caveStrike', 'deathTiming']) assert.ok(Object.getOwnPropertyDescriptor(Game.prototype, name).get, `${name} is a getter`);
  assert.deepEqual(Object.keys(Game.prototype), [], 'nothing enumerable on the prototype');
});

test('no part imports game.js', () => {
  for (const file of [...Object.keys(PARTS), 'tuning', 'hero-stage']) {
    const src = readFileSync(new URL(`../public/js/game/${file}.js`, import.meta.url), 'utf8');
    assert.ok(!/from '\.\/game\.js'/.test(src), `${file}.js leaves game.js alone`);
  }
});

test('a run moves through its states by their own ticks, as one update did', () => {
  const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: {}, crypts: false });
  const ticks = [];
  for (const name of ['tickDying', 'tickFaint', 'tickDescend', 'tickTravel', 'tickDawn']) g[name] = (...a) => ticks.push([name, a.length]);
  for (const state of ['dying', 'faint', 'descend', 'travel', 'dawn']) {
    g.state = state;
    g.update(1 / 60);
  }
  assert.deepEqual(ticks.map(([n]) => n), ['tickDying', 'tickFaint', 'tickDescend', 'tickTravel', 'tickDawn']);
});
