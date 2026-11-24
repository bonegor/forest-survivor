const id = 'gravebinder_carrion_tithe';

export default {
  id,
  weapon: {
    name: 'Carrion Tithe', icon: 'i_gravebinder_carrion_tithe', kind: id,
    desc: 'Send a spectral crow at a foe, and another at the nearest lesser foe on your other side. Each siphons lesser foes nearby, adding their strength to one final strike. Foes the siphon kills do not count against its limit.',
    base: { dmg: 39, cd: 0.76, area: 1, amount: 2, siphon: 0.78, tithe: 0.10 },
    levels: [
      { dmg: 12, text: 'Damage {+12}.' },
      { area: 0.15, text: 'Siphon radius {+15%}.' },
      { amount: 1, area: 0.15, text: 'Siphon {+1} lesser foe, radius {+15%}.' },
      { cd: -0.12, text: 'Send the crow {faster}.' },
      { dmg: 22, siphon: 0.05, text: 'Damage {+22}. Siphons take {more} health.' },
      { amount: 1, area: 0.15, text: 'Siphon {+1} foe, radius {+15%}.' },
      { dmg: 26, tithe: 0.01, text: 'Damage {+26}. Siphons {feed} a stronger final strike.' },
    ],
    evo: { into: 'gravebinder_ravenous_edict', with: 'cooldown' },
  },
  evolution: {
    name: 'Ravenous Edict', icon: 'i_gravebinder_ravenous_edict', kind: id, evolved: true,
    desc: 'The raven collects a greater toll from more foes and strikes its target harder.',
    base: { dmg: 195, cd: 0.5, area: 1.75, amount: 6, siphon: 0.9, tithe: 0.12 },
  },
};
