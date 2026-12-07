// The particles' flags and palette colours (game/particles.js), in a module with no canvas, so the map
// looks (biomes/kit.js) and the Node tools take the very tables the particles read.

import { PAL } from '../art/palette.js';

// A particle's flags: GLOW drawn in the additive pass (a halo round one 1.5 px or more); FADE fades
// out over the last half of its life; SHRINK shrinks to 0.3 of its size as it dies; GROUND bounces
// and settles on the ground; STAR (with GLOW) a twinkling four-point glint, for casino glitter. RISE
// marks a puff meant to rise (smoke, souls); the rise itself is the burst's vz, as the particles read
// no RISE.
export const P = { GLOW: 1, FADE: 2, SHRINK: 4, GROUND: 8, RISE: 32, STAR: 64 };
// A palette key's particle colour: its place in the palette (engine/sprites.js PALETTE_KEYS, the
// same list).
export const PC = Object.fromEntries(Object.keys(PAL).map((k, i) => [k, i]));
