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

// Older files have no edition label. Warn before a full save can be
// re-exported from the demo, and before replacing any unlocked roster.
export function saveTransferNote(source, current, incoming) {
  if (DEMO && source !== 'demo') {
    return 'A copy saved here keeps only the three demo heroes and the Sunscorch. Keep the original file for the full game.';
  }
  const missing = current.filter(id => !incoming.includes(id)).length;
  if (missing) {
    return `${missing} of your ${current.length} heroes ${missing === 1 ? 'is' : 'are'} missing from this file.`;
  }
  return !DEMO && source === 'demo' ? 'This brings your demo progress into the full game.' : '';
}

export const DEMO_DETAILS = Object.freeze([
  'Start as the {Knight}. After one run, try the Ranger and Sorcerer. Replay the Sunscorch as often as you like.',
  'Trade gear in the village. Spend gold on {permanent upgrades} for all heroes. Fight crypt lords by hand.',
  'Raise the {Longsword} to rank 8. Carry the {Gauntlets of Might} and open a chest to forge Excalibur.',
  // Separate automatic saves. A deliberate file transfer can carry progress over.
  'A demo win opens the {Frostfell and Dungeon Run} when you load it in the full game.',
  'Use {Options → Save File} in both editions. Export from the demo, then load in the full game. Loading replaces your current adventure.',
  'The full game has 23 heroes, five lands, a three-floor dungeon and Unlimited Survival with personal bests.',
]);
