const id = 'arcanist_meridian_pendulum';

export default {
  id,
  weapon: {
    name: 'Meridian Pendulum', icon: 'i_arcanist_meridian_pendulum', kind: id,
    desc: 'Swing a crystal along a narrow arc at a foe’s distance, and its twin the other way at the nearest foe on your other side; close foes get a wider swing. It cuts each body once and reverses direction each cast. Foes it kills do not count against its limit.',
    base: { dmg: 21, cd: 0.66, area: 1, speed: 1, amount: 2, sweep: 0.68 },
    levels: [
      { dmg: 15, text: 'Damage {+15}.' },
      { area: 0.12, text: 'The arc’s cutting edge widens {12%}.' },
      { amount: 1, sweep: 0.1, text: 'The crystal swings {farther} and can cut {1} more foe.' },
      { cd: -0.1, text: 'Cast {faster}.' },
      { dmg: 20, sweep: 0.08, text: 'Damage {+20}. The crystal swings farther.' },
      { amount: 1, speed: 0.12, sweep: 0.1, text: '{+1} foe per sweep. The crystal swings {farther} and {faster}.' },
      { dmg: 21, area: 0.12, text: 'Damage {+21}. The arc’s cutting edge widens {12%}.' },
    ],
    evo: { into: 'arcanist_astral_meridian', with: 'projspeed' },
  },
  evolution: {
    name: 'Astral Meridian', icon: 'i_arcanist_astral_meridian', kind: id, evolved: true,
    desc: 'An astral crystal sweeps a wider arc, cutting more foes on its way across.',
    base: { dmg: 158, cd: 0.46, area: 1.52, speed: 1.28, amount: 7, sweep: 1.06 },
  },
};
