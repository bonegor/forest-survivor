import sheets from '../../assets/heroes-approved/game.js';
import { normalWalkRate } from '../game/hero-animation.js';

// Packing trims transparent margins only; world frames are reconstructed on the original pivot.
function unpack(data, [x, y, w, h, encoded], box) {
  const pixels = new Uint32Array(box.w * box.h);
  const raw = atob(encoded), n = data.indexBytes;
  for (let iy = 0; iy < h; iy++) {
    for (let ix = 0; ix < w; ix++) {
      const index = (iy * w + ix) * n;
      const color = raw.charCodeAt(index) | (n === 2 ? raw.charCodeAt(index + 1) << 8 : 0);
      pixels[(iy + y - box.y) * box.w + ix + x - box.x] = data.palette[color];
    }
  }
  return { w: box.w, h: box.h, d: pixels };
}

// Strike release delays of the first nine heroes, which the animation-round review tools read
// (SPR[id].manualDelay); the game does not use them. The other sheets carry their own.
const manualDelay = {
  knight: 2 / 10, archer: 2 / 14, mage: 2 / 12, rogue: 0, necromancer: 2 / 12,
  paladin: 2 / 13, druid: 2 / 12, berserker: 2 / 12, witchhunter: 2 / 12,
};

// The header fields of a packed sheet that approvedSprite reads: all it needs but the pixels.
export const SHEET_HEADER = ['anchorY', 'hires', 'idle', 'walk', 'attack', 'attackRelease', 'attackFps',
  'attackWalk', 'walkFps', 'idleFps', 'floating', 'manualDelay'];

// The sprite definition of the approved sheet `id`, from its header, without frames.
export function approvedSprite(id, data) {
  const { anchorY, idle, walk, attack, attackRelease, attackFps, walkFps, idleFps, floating } = data;
  return {
    // The original steel sheet starts the downswing with its sword raised.
    attackStart: id === 'knight' ? attackRelease - 1 : null,
    anchorY, hires: data.hires || 1, idle, walk, attack, attackRelease, attackFps, floating, attackWalk: data.attackWalk, manualDelay: manualDelay[id] ?? data.manualDelay,
    motionRate: normalWalkRate(id, walkFps),
    idleRate: idleFps / 1.6,
    selfBob: true, outline: false,
  };
}

// Each packed sheet as a sprite, its frames decoded on first use, and its menu pose: the idle
// loop cut to the box the standing poses share.
export function approvedArt(sheets) {
  const art = {};
  for (const [id, data] of Object.entries(sheets)) {
    const { w, h, idle, idleFps } = data;
    let worldFrames, portraitFrames;
    art[id] = {
      gen: () => (worldFrames ??= data.frames.map(frame => unpack(data, frame, { x: 0, y: 0, w, h }))),
      ...approvedSprite(id, data),
    };
    const standing = idle.map(i => data.frames[i]);
    const x = Math.min(...standing.map(f => f[0])), y = Math.min(...standing.map(f => f[1]));
    const right = Math.max(...standing.map(f => f[0] + f[2])), bottom = Math.max(...standing.map(f => f[1] + f[3]));
    const box = { x, y, w: right - x, h: bottom - y };
    art[id + '_pose'] = {
      gen: () => (portraitFrames ??= standing.map(frame => unpack(data, frame, box))),
      outline: false, fps: idleFps, hires: data.hires || 1,
    };
  }
  return art;
}

// The approved sheets the game decodes, as assets/heroes-approved/game.js lists them
// (tools/bake-field-picks.mjs writes it; field-heroes.js decodedSheets). heroes.js adds the others
// for the Field Studio and the tools.
export const APPROVED_HERO_ART = approvedArt(sheets);
