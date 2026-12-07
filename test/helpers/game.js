// The seeded game the tests play in Node (tools/headless.mjs's stand-ins for the browser): Math.random
// seeded with `seed`, the bot's stick at rest, a Knight on a Survival night with the save's Armory
// at nothing and no damage numbers unless the other options say otherwise (they go to the Game as
// they are), `setup` run on it (the file's own: a god hero, the spawner stilled, a first update),
// then fn; Math.random and the stick are put back however fn ends. The dice fall as in a test that
// does all this by hand, in this order.
import '../../tools/headless.mjs';
import { Game } from '../../public/js/game/game.js';
import { input } from '../../public/js/engine/input.js';
import { mulberry32 } from '../../public/js/engine/util.js';
import { defaultProfile, metaBonuses } from '../../public/js/shared/profile.js';

export function seededGame(fn, { seed, setup, ...options }) {
  if (!Number.isInteger(seed)) throw new Error('seededGame: a seed is needed');
  const oldRandom = Math.random, oldBot = input.bot;
  Math.random = mulberry32(seed);
  try {
    input.bot = { x: 0, y: 0 };
    const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false }, ...options });
    setup?.(g, g.player);
    return fn(g, g.player);
  } finally {
    input.bot = oldBot;
    Math.random = oldRandom;
  }
}
