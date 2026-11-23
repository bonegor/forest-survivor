const id = 'footman_linebreaker';

export default {
  id,
  weapon: {
    name: 'Linebreaker', icon: 'i_footman_linebreaker', kind: id, directional: true,
    desc: 'Cut into the nearest foe, ahead first, and the nearest on your other side. Each impact staggers its foe and sends a shock through the rank behind it. Foes it kills do not count against its limit.',
    base: { dmg: 42, cd: 0.81, area: 1, amount: 1, kb: 0.95, dur: 0.3, shock: 1 },
    levels: [
      { dmg: 20, text: 'Damage {+20}.' },
      { amount: 1, shock: 0.1, text: 'The shock spreads {wider} and can hit {1} more foe.' },
      { area: 0.14, text: 'Cut and shock reach {+14%}.' },
      { cd: -0.12, text: 'Cuts {faster}.' },
      { dmg: 28, text: 'Damage {+28}.' },
      { amount: 1, area: 0.14, shock: 0.1, text: 'The shock spreads {wider} and can hit {1} more foe. Cut and shock reach {+14%}.' },
      { dmg: 33, dur: 0.08, text: 'Damage {+33}. Lead foe staggers {longer}.' },
    ],
    evo: { into: 'footman_iron_advance', with: 'armor' },
  },
  evolution: {
    name: 'Iron Advance', icon: 'i_footman_iron_advance', kind: id, evolved: true, directional: true,
    desc: 'An unyielding cut drives a wider, stronger shock through more of the ranks behind the lead foe.',
    base: { dmg: 245, cd: 0.54, area: 1.58, amount: 6, kb: 1.22, dur: 0.48, shock: 1.3 },
  },
};
