// Boss sprites, facing right. Rebuild the king and demon with
// node tools/boss-guild/build.mjs --apply boneking boneking_floating boneking_legs demonlord

import BONEKING from '../../assets/art/bosses-polished/boneking.js';
import BONEKING_FLOATING from '../../assets/art/bosses-polished/boneking_floating.js';
import BONEKING_LEGS from '../../assets/art/bosses-polished/boneking_legs.js';
import DEMONLORD from '../../assets/art/bosses-polished/demonlord.js';
import { bakedDef } from './baked.js';
import { hexPack } from '../engine/pixels.js';
import { SKELETON_MAGE_ART } from './skeleton-mage.js';

// A baked boss: outlined (so his rim can burn in his colour at night), his glow colours packed,
// and his main colours named as his own (drawn as they are) so that his death bursts into them.
const baked = (data, own) => bakedDef(data, {
  outline: true,
  glow: data.glow.map((c) => hexPack(c)),
  palette: Object.fromEntries(own.map((c) => [c, c])),
});
const BONEKING_COLORS = ['#92a9b2', '#576b7b', '#303d50', '#e4c276', '#b88b46', '#d4ccb3'];

export const BOSS_ART = {
  skeletonmage: SKELETON_MAGE_ART,
  // King Ossarian, the Bone King: Foozle's Ancient Skeleton, crowned in his gilded horns
  // (tools/art/bosses.mjs). His poses play as he strikes (game/bosses.js).
  boneking: baked(BONEKING, BONEKING_COLORS),
  boneking_floating: baked(BONEKING_FLOATING, BONEKING_COLORS),
  boneking_legs: baked(BONEKING_LEGS, BONEKING_COLORS),

  // The Skeleton Archer, lord of every crypt off the forest roads: walking (0, 1) with its
  // longbow held at the grip, drawing it (2) as it takes aim.
  skeletonarcher: {
    emissive: 'x',
    walk: [0, 1],
    attack: [2],
    frames: [
      [
        '...............................',
        '..........LLLeeee..............',
        '...i.r..LLLeeeeeeEE............',
        '..riRr.LLeeeeeeeeeeE...........',
        '...ddBLeehzzzzzzZhEEE.y........',
        '...BBbLehzzzzzzzzzZhEEgdb......',
        '...BbmLehzzkkkzkkkZhEEg.db.....',
        '...BbmLehzzkxkzkxkZhEEg.db.....',
        '...BbmeEhzZkkkzkkkZhEEg..db....',
        '...bbmeEhzzzzZkzzZZhEEg..db....',
        '...bbmeEEhZznznznZhEEEg..db....',
        '....eLeEEEhZzzzzZhEEEEg...db...',
        '...eLeLeeEEhhZZhhEEeeEg...db...',
        '...eLeEE.zzzzzzzzZZ...g...dB...',
        '...eLEeEzZnnzzZnnZzZ..g...BB...',
        '...eLEeEzZzzzzzzZZ.zZ.g...rb...',
        '...eeEezZznnzzZnnZ..zzzzzzzb...',
        '...eeEezZ.zzzzzZZ...ZZZZZZzb...',
        '...eeEEzZ...zzZ.......g...Bb...',
        '...EeEezZ...ZzZ.......g...Bb...',
        '...EeEzz..zzzZzzZ.....g...Bb...',
        '...EeEZz.zzZ.Z.zZZ....g...Bb...',
        '...E.e.E..zZ....zZ....g..Bb....',
        '..........zZ....zZ....g..Bb....',
        '.........zzZ....zzZ...g..Bb....',
        '.........zZ......zZ...g.Bb.....',
        '........zZ.......zZ...g.Bb.....',
        '........zZ........zZ..gBb......',
        '.......zZ.........zZ..y........',
        '......zzzZ.......zzzZ..........',
      ],
      [
        '..........LLLeeee..............',
        '...i.r..LLLeeeeeeEE............',
        '..riRr.LLeeeeeeeeeeE...........',
        '...ddBLeehzzzzzzZhEEE.y........',
        '...BBbLehzzzzzzzzzZhEEgdb......',
        '...BbmLehzzkkkzkkkZhEEg.db.....',
        '...BbmLehzzkxkzkxkZhEEg.db.....',
        '...BbmeEhzZkkkzkkkZhEEg..db....',
        '...bbmeEhzzzzZkzzZZhEEg..db....',
        '...bbmeEEhZznznznZhEEEg..db....',
        '....eLeEEEhZzzzzZhEEEEg...db...',
        '...eLeLeeEEhhZZhhEEeeEg...db...',
        '...eLeEE.zzzzzzzzZZ...g...dB...',
        '...eLEeEzZnnzzZnnZzZ..g...BB...',
        '...eLEeEzZzzzzzzZZ.zZ.g...rb...',
        '...eeEezZznnzzZnnZ..zzzzzzzb...',
        '...eeEezZ.zzzzzZZ...ZZZZZZzb...',
        '...eeEEzZ...zzZ.......g...Bb...',
        '...EeEezZ...ZzZ.......g...Bb...',
        '...EeEzz..zzzZzzZ.....g...Bb...',
        '...EeEZz.zzZ.Z.zZZ....g...Bb...',
        '....E.eE..zZ...zZ.....g..Bb....',
        '...........zZ..zZ.....g..Bb....',
        '...........zZ..zZ.....g..Bb....',
        '...........zzZ.zzZ....g.Bb.....',
        '...........zZ...zZ....g.Bb.....',
        '..........zZ....zZ....gBb......',
        '..........zZ....zZ....y........',
        '.........zzzZ...zZ.............',
        '...............zzzZ............',
      ],
      [
        '..........LLLeeee..............',
        '...i.r..LLLeeeeeeEE............',
        '..riRr.LLeeeeeeeeeeE....y......',
        '...ddBLeehzzzzzzZhEEE..g.db....',
        '...BBbLehzzzzzzzzzZhEE.g..db...',
        '...BbmLehzzkkkzkkkZhEEg...db...',
        '...BbmLehzzkxkzkxkZhEEg....db..',
        '...BbmeEhzZkkkzkkkZhEg.....db..',
        '...bbmeEhzzzzZkzzZZhEg.....db..',
        '...bbmeEEhZznznznZhEgE.....db..',
        '....eLeEEEhZzzzzZhEEgE.....Bb..',
        '...eLeLeeEEhhZZhhEEzZrittttttGw',
        '...eLeEE.zzzzzzzzZZzzzzzzzzrb..',
        '...eLEeE..nnzzZnnZzZZZZZZZzrb..',
        '...eLEeE..zzzzzzZZ...g.....Bb..',
        '...eeEeE.znnzzZnnZ...g.....Bb..',
        '...eeEeE..zzzzzZZ.....g....Bb..',
        '...eeEEE....zzZ.......g....Bb..',
        '...EeEeE....ZzZ........g...Bb..',
        '...EeEEE..zzzZzzZ......g..Bb...',
        '...EeEeE.zzZ.Z.zZZ......g.Bb...',
        '...E.E.e..zZ....zZ......gBb....',
        '..........zZ....zZ......y......',
        '.........zZ.....zZ.............',
        '.........zzZ....zzZ............',
        '........zZ.......zZ............',
        '........zZ.......zZ............',
        '.......zZ........zZ............',
        '.......zZ........zZ............',
        '......zzzZ......zzzZ...........',
      ],
    ],
  },

  // Azgaroth, Lord of Cinders: the Gothicvania demon, halved, his skull and horns in embers
  // (tools/art/bosses.mjs).
  demonlord: baked(DEMONLORD, ['#621619', '#470c24', '#262b44', '#0d0415', '#5a6988']),
};
