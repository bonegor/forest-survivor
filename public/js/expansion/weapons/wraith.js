const id = 'wraith_aftercut';

export default {
  id,
  weapon: {
    name: 'Aftercut Blade', icon: 'i_wraith_aftercut', kind: id, directional: true,
    desc: 'Cut the nearest foe, ahead first, and the nearest on your other side, and leave a shade behind. Your next cut also strikes from the shade’s position. Each foe takes only one hit per cast; foes it kills do not count against its limit.',
    base: { dmg: 27, cd: 0.62, area: 1, amount: 1, dur: 1.6, kb: 0.9, echo: 0.56, arc: 2.3 },
    levels: [
      { dmg: 14, text: 'Damage {+14}.' },
      { area: 0.14, text: 'Cut reach {+14%}.' },
      { amount: 1, arc: 0.19, text: 'Both cuts sweep {wider} and can hit {1} more foe.' },
      { cd: -0.1, text: 'Cut {faster}.' },
      { dmg: 16, dur: 0.2, text: 'Damage {+16}. Shades last {+0.2s}.' },
      { area: 0.12, echo: 0.08, text: 'Cut reach {+12%}. Shade damage {+8% of blade damage}.' },
      { dmg: 18, amount: 1, arc: 0.19, text: 'Damage {+18}. Both cuts sweep {wider} and can hit {1} more foe.' },
    ],
    evo: { into: 'wraith_echo_of_the_veil', with: 'movespeed' },
  },
  evolution: {
    name: 'Echo of the Veil', icon: 'i_wraith_echo_of_the_veil', kind: id, directional: true, evolved: true,
    desc: 'Move away from your shade to stretch a spectral thread. Your next cut also strikes one foe between you and the shade.',
    base: { dmg: 150, cd: 0.42, area: 1.52, amount: 5, dur: 2.1, kb: 1.05, echo: 0.75, arc: 2.85 },
  },
};
