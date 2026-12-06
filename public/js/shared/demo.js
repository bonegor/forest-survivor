// One edition boundary for the free browser and Windows demos. These are product limits,
// not copy protection: the full game keeps its ordinary progression when DEMO is false.
import { DEMO } from '../engine/build.js';

export const DEMO_HEROES = Object.freeze(['knight', 'archer', 'mage']);
export const DEMO_MAPS = Object.freeze(['desert']);
export const DEMO_MODES = Object.freeze(['s15']);
// Let each starter find the relic needed for their signature evolution in the first run.
// The Knight's Might relic is already in the normal starting pool.
export const DEMO_START_RELICS = Object.freeze(['cooldown', 'projspeed']);
export const demoHeroAllowed = (id) => !DEMO || DEMO_HEROES.includes(id);
export const demoMapAllowed = (id) => !DEMO || DEMO_MAPS.includes(id);
export const demoModeAllowed = (id) => !DEMO || DEMO_MODES.includes(id);

// The edition's choices for the flag handed in, so a test can ask the demo's answer without a demo
// build. The demo plays no Daily Night: the day's night is drawn from the full game's map ladder,
// GameScreen builds the run on its map, and applyRun refuses that run at its end as outside the
// demo, losing all its gold, kills and finds. So a daily left in the choice goes.
export function demoChoiceFor(choice = {}, demo = DEMO) {
  if (!demo) return choice;
  const { daily, ...rest } = choice;
  return {
    ...rest,
    hero: DEMO_HEROES.includes(rest.hero) ? rest.hero : DEMO_HEROES[0],
    mode: DEMO_MODES[0],
    map: DEMO_MAPS[0],
  };
}

export const demoChoice = (choice = {}) => demoChoiceFor(choice, DEMO);

export const DEMO_DETAILS = Object.freeze([
  'Play the Knight, Ranger and Sorcerer in the Sunscorch. Replay as often as you like.',
  'Explore optional crypts, fight their lords by hand, and keep the gear you find in one inventory your heroes share. Trade it in the village, and spend earned gold on permanent upgrades.',
  'Evolve a weapon by learning all its ranks, carrying its matching relic, and opening a chest. Each demo hero can find their matching relic from the start.',
  'The full game adds more heroes, four more Survival lands, a three-floor Dungeon Run and endless Ranked runs with personal bests.',
  // Its saves are its own (25 November 2026, 2521565), so the player is told before moving up (L7-05).
  'Demo progress stays in the demo: the full game starts its own save.',
]);
