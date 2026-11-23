const id = 'praetorian_shieldward_blade';

export default {
  id,
  weapon: {
    name: 'Shieldward Blade', icon: 'i_praetorian_shieldward_blade', kind: id, directional: true,
    desc: 'Slash a short, narrow lane toward the nearest foe, ahead first, breaking boxes in its path. Foes it kills do not count against its limit. Incoming shots briefly charge your next cut; they are not blocked.',
    base: { dmg: 44, cd: 0.59, area: 1, amount: 1, kb: 0.85, dur: 0.20, guard: 1, reprisal: 0.28, width: 10 },
    levels: [
      { dmg: 20, text: 'Damage {+20}.' },
      { dur: 0.05, width: 2, text: 'A {wider} lane. Guard lasts {0.05s} longer.' },
      { area: 0.13, text: 'Cut and guard area {+13%}.' },
      { cd: -0.14, text: 'Cuts {faster}.' },
      { amount: 1, guard: 1, width: 2, text: 'A {wider} lane that cuts {one more foe}; sense {one more incoming shot}.' },
      { dmg: 28, text: 'Damage {+28}.' },
      { dmg: 24, area: 0.12, reprisal: 0.08, text: 'Damage {+24}, area {+12%}, and a stronger reprisal.' },
    ],
    evo: { into: 'praetorian_aegis_reprisal', with: 'vitality' },
  },
  evolution: {
    name: 'Aegis Reprisal', icon: 'i_praetorian_aegis_reprisal', kind: id, directional: true, evolved: true,
    desc: 'A longer, stronger slash cuts more foes and boxes in front. The brief guard senses three incoming shots and charges a fiercer next cut; it does not block damage.',
    base: { dmg: 226, cd: 0.38, area: 1.55, amount: 5, kb: 1.1, dur: 0.31, guard: 3, reprisal: 0.44, width: 15 },
  },
};
