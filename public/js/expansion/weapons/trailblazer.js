export const TRAILBLAZER_WEAPON = 'trailblazer_wayline';

export default {
  id: TRAILBLAZER_WEAPON,
  weapon: {
    name: 'Wayline Bow', icon: 'i_trailblazer_wayline', kind: TRAILBLAZER_WEAPON,
    desc: 'Arrows at the nearest foe and at the nearest on your other side each pin a tripline along their flight. Other foes that touch it take damage and slow; foes it kills do not count against its limit.',
    base: { dmg: 28, cd: 0.69, amount: 2, area: 1, speed: 1, dur: 1.25, kb: 0.65, slow: 0.2, width: 4 },
    levels: [
      { dmg: 14, text: 'Damage {+14}.' },
      { dur: 0.25, text: 'Tripline lasts {0.25s} longer.' },
      { amount: 1, width: 1, text: 'A {wider} tripline that trips {+1} foe.' },
      { dmg: 20, text: 'Damage {+20}.' },
      { cd: -0.14, text: 'Fires {0.14s} faster.' },
      { amount: 1, area: 0.15, width: 1, text: 'Trips {+1} foe. Tripline {wider}, its reach and width {+15%}.' },
      { dmg: 24, text: 'Damage {+24}.' },
    ],
    evo: { into: 'trailblazer_runewire', with: 'duration' },
  },
  evolution: {
    name: 'Runewire', icon: 'i_trailblazer_runewire', kind: TRAILBLAZER_WEAPON, evolved: true,
    desc: 'A stronger arrow leaves a wider, longer tripline that deals more damage and slows harder.',
    base: { dmg: 193, cd: 0.47, amount: 6, area: 1.42, speed: 1.14, dur: 2.1, kb: 0.8, slow: 0.28, width: 7 },
  },
};
