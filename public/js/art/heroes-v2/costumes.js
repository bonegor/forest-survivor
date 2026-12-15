import { dyes } from './ink.js';

const steel = 'KnNgG', sun = 'bBdyY', bronze = 'IHDCT', flame = 'mRroY', glade = 'vEeLl';
const goldHair = 'HDCz', roseHair = 'bOdt', raven = 'knNg', snow = 'NgGz';

// The first two ramps control cloth and heraldry. Each is dark to light.
// The gait describes the distance per stride, lift and forward lean in pixels.
function costume(kit, dress, cloth, trim, hair, stride, lift, lean, details) {
  return { kit, dress, colors: dyes(cloth, trim, hair), stride, lift, lean, ...details };
}

export const COSTUMES = {
  knight: costume('blade', 'plate', steel, steel, raven, 30, 4, 1, { shield: 'heater', helm: 'visor' }),
  archer: costume('bow', 'leather', 'vE21l', bronze, roseHair, 32, 5, 2, { cloak: 11, hood: true, quiver: true }),
  mage: costume('staff', 'robe', 'KnuUc', bronze, snow, 27, 3, 1, { cloak: 17, glow: 'cXY', focus: 'flame' }),
  rogue: costume('knives', 'mist', 'kqpjG', 'KvuMc', raven, 38, 0, 3, { floating: true, glow: 'cX' }),
  necromancer: costume('staff', 'robe', 'kqpjG', 'NgGzX', snow, 28, 3, 1, { cloak: 16, hood: true, focus: 'skull', glow: 'lX' }),
  paladin: costume('blade', 'plate', 'mRRri', sun, 'mRro', 29, 4, 1, { cloak: 13, shield: 'cross', gilded: true }),
  druid: costume('staff', 'hide', glade, bronze, snow, 26, 3, 1, { cloak: 14, hood: true, focus: 'bough', glow: 'l' }),
  berserker: costume('axes', 'hide', 'KvuMc', bronze, goldHair, 35, 6, 2, { fur: true }),
  witchhunter: costume('bolts', 'coat', 'mRRri', bronze, 'mbBt', 30, 5, 2, { brim: 'high' }),
  footman: costume('blade', 'plate', 'ImbBt', steel, raven, 27, 3, 2, { shield: 'round', helm: 'barrel' }),
  marksman: costume('bolts', 'coat', 'kKnNg', flame, roseHair, 33, 5, 2, { brim: 'feather' }),
  templar: costume('blade', 'plate', 'HDCzX', sun, raven, 28, 4, 1, { cloak: 14, shield: 'votive', gilded: true, helm: 'cross' }),
  trailblazer: costume('bow', 'leather', 'KvuUM', 'mBdtY', goldHair, 34, 5, 3, { cloak: 10, hood: true, quiver: true }),
  thornkeeper: costume('staff', 'hide', '4321l', sun, snow, 28, 3, 1, { cloak: 12, focus: 'briar', glow: 'Y' }),
  wraith: costume('knives', 'mist', 'kKnNg', 'qpjPG', raven, 45, 0, 3, { floating: true, glow: 'Xj' }),
  gravebinder: costume('staff', 'robe', 'kqpjP', 'vEeLl', snow, 28, 3, 1, { cloak: 17, focus: 'crook', glow: 'lX' }),
  arcanist: costume('staff', 'robe', 'KnuUj', sun, snow, 29, 4, 1, { cloak: 15, glow: 'Yo', focus: 'sun' }),
  praetorian: costume('blade', 'plate', flame, sun, raven, 28, 3, 2, { cloak: 10, shield: 'tower', helm: 'crest' }),
  seraph: costume('blade', 'plate', 'KuUMX', sun, 'bdyt', 31, 4, 1, { wings: true, gilded: true, shield: 'sun', glow: 'Y' }),
  boltguard: costume('bolts', 'coat', 'KnnNg', bronze, snow, 29, 4, 1, { brim: 'wide' }),
  swordbearer: costume('blade', 'plate', 'KnuUM', bronze, raven, 31, 4, 1, { cloak: 12, shield: 'kite', helm: 'sallet' }),
  sentinel: costume('blade', 'plate', 'vEeeL', bronze, 'mbBS', 30, 4, 2, { shield: 'watch', helm: 'open' }),
  eanasir: costume('whip', 'stone', 'IHDCT', sun, goldHair, 25, 3, 1, { glow: 'Y' }),
};
