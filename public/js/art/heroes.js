// Every hero as the source art draws them, before any Field Studio look: the game's table
// (field-heroes.js) with each baked pick back on its own art, the Knight and Ea-nasir on theirs and
// every other hero on the approved sheet it was posed from. The Field Studio poses its looks from
// this table and tools/bake-field-picks.mjs bakes the picks from it. This module imports every
// approved sheet (assets/heroes-approved/index.js); GAME_HERO_ART imports only those it decodes.
import every from '../../assets/heroes-approved/index.js';
import baked from '../../assets/field-heroes/index.js';
import { APPROVED_HERO_ART, approvedArt } from './approved-heroes.js';
import { GAME_HERO_ART, OWN_HERO_ART, SHEET_HEROES, heroArt } from './field-heroes.js';

const unloaded = Object.fromEntries(Object.entries(every).filter(([id]) => !APPROVED_HERO_ART[id]));
const approved = { ...APPROVED_HERO_ART, ...approvedArt(unloaded) };

export const HERO_ART = {
  ...GAME_HERO_ART,
  ...OWN_HERO_ART,
  ...heroArt(Object.keys(baked).filter(id => SHEET_HEROES.includes(id)), approved),
};
