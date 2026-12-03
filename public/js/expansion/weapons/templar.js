const id = 'templar_votive_edge';

export default {
  id,
  weapon: {
    name: 'Votive Edge', icon: 'i_templar_votive_edge', kind: id, directional: true,
    desc: 'Carve a ward toward the nearest foe, ahead first, that cuts and slows foes; foes it kills do not count against its limit. Step onto its gold seal to recover 30% of a swing.',
    base: { dmg: 36, cd: 0.9, area: 1, amount: 1, dur: 0.88, slow: 0.16, ward: 1 },
    levels: [
      { dmg: 16, text: 'Damage {+16}.' },
      { area: 0.14, text: 'Ward reach and width {+14%}.' },
      { amount: 1, ward: 0.15, text: 'Ward {15%} wider; it can cut {1} more foe.' },
      { cd: -0.1, text: 'Carve wards {faster}.' },
      { dmg: 24, dur: 0.12, text: 'Damage {+24}. Wards last {+0.12s}.' },
      { area: 0.14, amount: 1, ward: 0.15, text: 'Ward reach {+14%}, and {wider}. {+1} foe per ward.' },
      { dmg: 29, slow: 0.06, text: 'Damage {+29}. Ordinary foes are slowed {more}.' },
    ],
    evo: { into: 'templar_hallowed_boundary', with: 'area' },
  },
  evolution: {
    name: 'Hallowed Boundary', icon: 'i_templar_hallowed_boundary', kind: id, directional: true, evolved: true,
    desc: 'A wider ward cuts more foes and lasts longer. Step onto its gold seal to recover 45% of a swing.',
    base: { dmg: 212, cd: 0.59, area: 1.52, amount: 6, dur: 1.3, slow: 0.3, ward: 1.4 },
  },
};
