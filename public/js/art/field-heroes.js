// The heroes as the game draws them. The Knight (knight-plumed.js) and Ea-nasir (eanasir.js) have
// art of their own; every other hero wears an approved sheet (approved-heroes.js) and falls with a
// rig posed from it. A hero adopted from the Field Studio (field-picks.js) is baked whole by
// tools/bake-field-picks.mjs into assets/field-heroes: the frames of the body, the fall and the
// soul, and, for a hero who wears an approved sheet, the header of that sheet. GAME_HERO_ART builds
// those heroes from their baked sheets alone and imports only the approved sheets it decodes
// (assets/heroes-approved/game.js, decodedSheets). heroes.js puts the picks back on their source
// art for the Field Studio and the tools.
import baked from '../../assets/field-heroes/index.js';
import { APPROVED_HERO_ART, approvedSprite } from './approved-heroes.js';
import { deltaBuffers } from './baked.js';
import { casterFall } from './caster-falls.js';
import { EANASIR_HERO_ART } from './eanasir.js';
import { idlePose } from './idle-pose.js';
import { sentinelFall } from './knight-fall.js';
import { KNIGHT_PLUMED } from './knight-plumed.js';
import { paladinFall, witchHunterFall } from './martial-falls.js';
import { PLUMED_FALL } from './plumed-fall.js';
import { rangerFall } from './ranger-fall.js';
import { recruitFall } from './recruit-falls.js';
import { shadowFall } from './shadow-fall.js';
import { HOODED_TRAIL_ART, HOODED_TRAIL_POSE } from './trail-hood.js';
import { ylvaFall } from './ylva-fall.js';
import { RECRUITS } from '../expansion/roster.js';

// The heroes who wear an approved sheet.
export const SHEET_HEROES = ['archer', 'mage', 'rogue', 'necromancer', 'paladin', 'druid', 'berserker',
  'witchhunter', ...RECRUITS.map(({ id }) => id)];

// The approved sheet a hero wears: the one of the same name, but the Sentinel wears the steel
// Knight's.
export const sheetOf = id => (id === 'sentinel' ? 'knight' : id);

// The approved sheets the game decodes when the heroes in `picks` have a baked look: those the
// other heroes wear, and always the Trailblazer's, which trail-hood.js hoods when it loads.
// tools/bake-field-picks.mjs lists them in assets/heroes-approved/game.js.
export const decodedSheets = picks =>
  new Set([...SHEET_HEROES.filter(id => !picks[id]).map(sheetOf), 'trailblazer']);

// A hero's fall, posed from the sprite the hero is drawn from. A recruit without a rig of its own
// here falls as recruitFall poses it.
const FALLS = {
  archer: rangerFall,
  mage: sprite => casterFall('mage', sprite),
  rogue: shadowFall,
  necromancer: sprite => casterFall('necromancer', sprite),
  paladin: sprite => paladinFall(sprite),
  druid: sprite => casterFall('druid', sprite),
  berserker: () => ylvaFall,
  witchhunter: witchHunterFall,
  sentinel: sentinelFall,
};
const heroFall = (id, sprite) => (FALLS[id] ? FALLS[id](sprite) : recruitFall(id, sprite));

// The heroes `ids`, all of SHEET_HEROES, as the sprites in `approved` (approvedArt) draw them, each
// with a fall and a menu pose; the Trailblazer wears her hood over her sheet (trail-hood.js). A
// hero whose sheet `approved` lacks is left out, so a game.js older than the roster still loads for
// the bake that rewrites it; test/field-adoption.test.js fails until it does.
export function heroArt(ids, approved) {
  const art = {};
  for (const id of ids) {
    const look = id === 'trailblazer' ? HOODED_TRAIL_ART : approved[sheetOf(id)];
    if (!look) continue;
    art[id] = { ...look, fall: heroFall(id, look) };
    art[id + '_pose'] = id === 'trailblazer' ? HOODED_TRAIL_POSE : approved[sheetOf(id) + '_pose'];
  }
  return art;
}

// The Knight and Ea-nasir, who wear no approved sheet, with their falls and menu poses.
export const OWN_HERO_ART = {
  knight: { ...KNIGHT_PLUMED, fall: PLUMED_FALL },
  knight_pose: idlePose(KNIGHT_PLUMED),
  ...EANASIR_HERO_ART,
};

function bakedOver(def, sheet) {
  let frames;
  return { ...def, gen: () => (frames ??= deltaBuffers(sheet)) };
}

// Hero `id` in an adopted Field Studio look, from its baked sheet (tools/bake-field-picks.mjs
// bakeLook) alone. A hero who wears an approved sheet is rebuilt on that sheet's header and falls
// with the rig posed from it; the Knight and Ea-nasir are rebuilt on their own art and fall. The
// baked frames replace the pixels; the fall keeps the rig's timing, cues and soul.
export function pickedLook(id, sheet) {
  const source = sheet.source ? approvedSprite(sheet.source.sheet, sheet.source) : OWN_HERO_ART[id];
  const fall = sheet.source ? heroFall(id, source) : source.fall;
  const living = { ...bakedOver(source, sheet.body), ...sheet.motion, fall: bakedOver(fall, sheet.fall) };
  if (sheet.wisp) {
    living.fall.wisp = { ...bakedOver(fall.wisp, sheet.wisp), offsetX: sheet.wisp.offsetX, offsetY: sheet.wisp.offsetY };
  }
  return living;
}

// The adopted Field Studio looks and their animated menu poses.
export const PICKED_HERO_ART = {};
for (const [id, sheet] of Object.entries(baked)) {
  PICKED_HERO_ART[id] = pickedLook(id, sheet);
  PICKED_HERO_ART[id + '_pose'] = idlePose(PICKED_HERO_ART[id]);
}

// Every hero's sprite and menu pose in the game.
export const GAME_HERO_ART = {
  ...OWN_HERO_ART,
  ...heroArt(SHEET_HEROES.filter(id => !baked[id]), APPROVED_HERO_ART),
  ...PICKED_HERO_ART,
};
