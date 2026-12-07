// What the looks of the Survival maps (game/biomes.js and the four maps' files beside this one) are
// written with: the particles' palette colours and flags, and packed ground colours. Worked out
// from the palette itself (art/palette.js), so the looks stay data that a Node tool can import
// (tools/mapgen/endless.mjs draws them): no canvas, no sprites.

import { hexPack } from '../../engine/pixels.js';

// The particles' palette colours and flags: the very tables particles.js reads (game/particle-flags.js).
export { PC, P } from '../particle-flags.js';
// Ground colours, packed as paintChunk lays them.
export const tones = (hexes) => hexes.map((h) => hexPack(h));
export const H = (hex) => hexPack(hex);
