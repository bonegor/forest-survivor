// A Dungeon Run is won the moment its last guardian falls (Game.gearThenWin): the dawn only waits
// for his fall's beat and the reward screens. Leaving in that gap, by QUIT RUN or by closing the
// page, keeps the win.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { GameScreen } from '../public/js/ui/gamescreen.js';
import { UI } from '../public/js/ui/ui.js';
import { view } from '../public/js/engine/view.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');
Object.assign(view, { ctx, uctx: ctx, W: 480, H: 270, S: 1, pxW: 480, pxH: 270 });

// With the dice seeded, as test/dungeon.test.js has them.
function seeded(fn) {
  const random = Math.random;
  Math.random = mulberry32(4242);
  try {
    return fn();
  } finally {
    Math.random = random;
  }
}
const dungeon = () => new Game({ hero: 'knight', mode: 'dungeon', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });

test('QUIT RUN after the last guardian falls ends a won Dungeon Run; before it, a run only ended', () => seeded(() => {
  const g = dungeon();
  g.player.invuln = 999;
  g.enterFloor(3);
  g.bossDefeated(g.world.guardian);
  g.update(1 / 60);
  assert.ok(g.gearThenWin, 'the dawn still waits for his fall');
  assert.equal(g.state, 'play');
  g.finish(false);
  assert.equal(g.result.victory, true);
  assert.equal(g.result.died, false);

  const early = dungeon();
  early.finish(false);
  assert.equal(early.result.victory, false, 'no guardian down: no win');
}));

test('a page closed after the last guardian falls parks the Dungeon Run as won', () => seeded(() => {
  const parked = [];
  const app = {
    ui: new UI(), settings: { numbers: false }, devHold: false, screen: null,
    choice: { hero: 'knight', mode: 'dungeon', diff: 'easy' },
    store: { profile: defaultProfile(), stow: (report) => parked.push(report) },
  };
  const gs = new GameScreen();
  gs.enter(app);
  const g = gs.game;
  gs.parkFinishedRun();
  assert.equal(parked.length, 0, 'a live run has no result');
  g.player.invuln = 999;
  g.enterFloor(3);
  g.bossDefeated(g.world.guardian);
  assert.ok(g.gearThenWin);
  gs.parkFinishedRun();
  gs.parkFinishedRun();
  assert.equal(parked.length, 1, 'parked once');
  assert.equal(parked[0].victory, true);
  assert.equal(parked[0].died, false);
  assert.equal(g.result, null, 'the run itself is left untouched');
  gs.leave();
}));
