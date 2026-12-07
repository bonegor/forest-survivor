import sheets from '../../assets/heroes-approved/game.js';
import { normalWalkRate } from '../game/hero-animation.js';
import { indexedBuffer } from './baked.js';

// The header fields of a packed sheet that approvedSprite reads: all it needs but the pixels.
export const SHEET_HEADER = ['anchorY', 'hires', 'idle', 'walk', 'attack', 'attackRelease', 'attackFps',
  'attackWalk', 'walkFps', 'idleFps', 'floating'];

// The sprite definition of the approved sheet `id`, from its header, without frames.
export function approvedSprite(id, data) {
  const { anchorY, idle, walk, attack, attackRelease, attackFps, walkFps, idleFps, floating } = data;
  return {
    // The steel Knight's sheet starts the downswing with its sword raised.
    attackStart: id === 'knight' ? attackRelease - 1 : null,
    anchorY, hires: data.hires || 1, idle, walk, attack, attackRelease, attackFps, floating, attackWalk: data.attackWalk,
    motionRate: normalWalkRate(id, walkFps),
    idleRate: idleFps / 1.6,
    selfBob: true, outline: false,
  };
}

// Each packed sheet as a sprite, its frames decoded on first use (packing trims only clear margins,
// so a world frame goes back on the sheet's whole w x h), and its menu pose: the idle loop cut to
// the box the standing poses share.
export function approvedArt(sheets) {
  const art = {};
  for (const [id, data] of Object.entries(sheets)) {
    const { w, h, idle, idleFps } = data;
    let worldFrames, portraitFrames;
    art[id] = {
      gen: () => (worldFrames ??= data.frames.map(frame => indexedBuffer(data, frame, { x: 0, y: 0, w, h }))),
      ...approvedSprite(id, data),
    };
    const standing = idle.map(i => data.frames[i]);
    const x = Math.min(...standing.map(f => f[0])), y = Math.min(...standing.map(f => f[1]));
    const right = Math.max(...standing.map(f => f[0] + f[2])), bottom = Math.max(...standing.map(f => f[1] + f[3]));
    const box = { x, y, w: right - x, h: bottom - y };
    art[id + '_pose'] = {
      gen: () => (portraitFrames ??= standing.map(frame => indexedBuffer(data, frame, box))),
      outline: false, fps: idleFps, hires: data.hires || 1,
    };
  }
  return art;
}

// The approved sheets the game decodes, as assets/heroes-approved/game.js lists them
// (tools/bake-field-picks.mjs writes it; field-heroes.js decodedSheets). heroes.js adds the others
// for the Field Studio and the tools.
export const APPROVED_HERO_ART = approvedArt(sheets);
