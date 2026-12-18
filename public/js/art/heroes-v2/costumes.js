import { dyes } from './ink.js';

const steel = 'KnNgG', sun = 'bBdyY', bronze = 'IHDCT', flame = 'mRroY', glade = 'vEe1L';
const goldHair = 'HDCz', roseHair = 'bOdt', raven = 'knNg', snow = 'NgGz';

// The first two ramps control cloth and heraldry. Each is dark to light.
// The gait describes the distance per stride, lift and forward lean in pixels.
function costume(kit, dress, cloth, trim, hair, stride, lift, lean, details) {
  return { kit, dress, colors: dyes(cloth, trim, hair), stride, lift, lean, ...details };
}

export const COSTUMES = {
  knight: costume('blade', 'plate', steel, steel, raven, 30, 4, 1, { shield: 'heater', guard: -.74, reach: 31, grip: 2, liftHand: 11, stance: 5, brace: 18, highGuard: true, helm: 'visor' }),
  archer: costume('bow', 'leather', 'vE21l', bronze, roseHair, 32, 5, 2, { cloak: 14, hood: true, quiver: true }),
  mage: costume('staff', 'robe', 'KnuUc', 'bBDTY', snow, 27, 3, 1, { cloak: 17, glow: 'cXYo', focus: 'flame' }),
  rogue: costume('knives', 'mist', 'kqpjG', 'KvuMc', raven, 38, 0, 3, { floating: true, glow: 'cX', backKnife: -.28, leadKnife: -.72 }),
  necromancer: costume('staff', 'robe', 'kKqpj', 'nNgGz', snow, 28, 3, 1, { cloak: 16, hood: true, focus: 'skull', glow: 'lX' }),
  paladin: costume('blade', 'plate', 'mRRri', sun, 'mRro', 29, 4, 1, { cloak: 13, shield: 'cross', guard: -.47, reach: 20, grip: 11, liftHand: 10, stance: 4, brace: 18, gilded: true }),
  druid: costume('staff', 'hide', glade, bronze, snow, 26, 3, 1, { cloak: 14, hood: true, focus: 'bough', glow: 'l' }),
  berserker: costume('axes', 'hide', 'KvEMc', bronze, goldHair, 35, 6, 2, { stance: 5, fur: true }),
  witchhunter: costume('bolts', 'coat', 'mRRri', bronze, 'mbBt', 30, 5, 2, { cloak: 16, stance: 4, brim: 'high' }),
  footman: costume('blade', 'plate', 'ImbBt', 'InNDG', raven, 27, 3, 2, { shield: 'round', guard: -.41, reach: 17, grip: 9, liftHand: 11, stance: 4, brace: 18, helm: 'barrel' }),
  marksman: costume('bolts', 'coat', 'kKnNg', flame, roseHair, 33, 5, 2, { brim: 'feather' }),
  templar: costume('blade', 'plate', 'HDCTz', sun, raven, 28, 4, 1, { cloak: 14, shield: 'votive', guard: -.72, reach: 29, grip: 3, liftHand: 11, stance: 3, brace: 18, highGuard: true, gilded: true, helm: 'cross' }),
  trailblazer: costume('bow', 'leather', 'KvuUM', 'mBdtY', goldHair, 34, 5, 3, { cloak: 10, stance: 4, hood: true, quiver: true }),
  thornkeeper: costume('staff', 'hide', '4321l', 'IbBty', 'HDCz', 28, 3, 1, { cloak: 15, focus: 'briar', glow: 'Y' }),
  wraith: costume('knives', 'mist', 'kKnNg', 'qpjPG', raven, 45, 0, 3, { floating: true, glow: 'Xj', bladeRamp: 'jP', backKnife: -.23, leadKnife: -.45 }),
  gravebinder: costume('staff', 'robe', 'kqpjP', 'vEMLl', snow, 28, 3, 1, { cloak: 16, focus: 'crook', glow: 'lX' }),
  arcanist: costume('staff', 'robe', 'KqpjP', sun, snow, 29, 4, 1, { cloak: 16, glow: 'YcX', focus: 'sun' }),
  praetorian: costume('blade', 'plate', flame, sun, raven, 28, 3, 2, { cloak: 10, shield: 'tower', guard: -.30, reach: 18, grip: 11, liftHand: 10, stance: 4, brace: 18, helm: 'crest' }),
  seraph: costume('blade', 'plate', 'KuUMX', sun, 'bdyt', 31, 4, 1, { wings: true, gilded: true, shield: 'sun', guard: -.38, reach: 20, grip: 12, liftHand: 10, stance: 4, brace: 17, glow: 'Y' }),
  boltguard: costume('bolts', 'coat', 'KnNNg', bronze, snow, 29, 4, 1, { stance: 4, brim: 'wide' }),
  swordbearer: costume('blade', 'plate', 'KnuUM', bronze, raven, 31, 4, 1, { cloak: 12, shield: 'kite', guard: -.75, reach: 30, grip: 2, liftHand: 11, stance: 4, brace: 19, highGuard: true, helm: 'sallet' }),
  sentinel: costume('blade', 'plate', 'vEeeL', bronze, 'mbBS', 30, 4, 2, { shield: 'watch', guard: -.41, reach: 18, grip: 11, liftHand: 11, stance: 4, brace: 18, helm: 'open' }),
  eanasir: costume('whip', 'stone', 'IHDCT', sun, goldHair, 25, 3, 1, { glow: 'Y' }),
};
