// The Abyss's look (data/maps.js 'hell'): the fifth and last of the Survival maps, the hardest
// night, a dark, demonic map. Its ground is grey fault plates over lava or the void (game/topology/
// plates.js, painted whole by topology/abyss.js), the lava and the fissures glowing through the dark.
// Ruins and charred trees stand in the Darkwood's slots, obsidian spires and broken pillars where its
// pines do, black thorns and iron stakes where its dead trees do (the flora, art/flora-hell.js);
// brimstone vents breathe fire where its mushrooms glow, braziers burn for its lanterns. What is seen
// there at night is mostly what glows. Its crypts are the Inferno's.
//
// The fields are game/biomes.js's (its header says what each one is); this file is the Abyss's
// alone, so its look can be refined without touching another map's.

import { GROUND } from '../darkwood.js';
import { PC, P, tones, H } from './kit.js';

const ground = {
  ...GROUND,
  zones: [
    tones(['#231d20', '#2b2427', '#332b2d', '#3c3234', '#46393c']), // ash
    tones(['#1a1820', '#211e28', '#282430', '#302b38', '#383242']), // black basalt
    tones(['#2e1418', '#3a191e', '#461e24', '#52232a', '#5e2830']), // the blood fields
  ],
  road: tones(['#2f2422', '#3b2d29', '#473630', '#544037', '#62493e']), // a scorched causeway
  verge: -0.2,
  // Nothing strewn: the Abyss's floor (topology/abyss.js) covers every pixel of its ground.
  tufts: 0,
  leaves: 0,
  flowers: 0,
  pebbles: 0,
};

// The climate (weather.js): clear nights, ash falling, and now and then an ember storm, embers
// whirling up through the ash and red lightning with the forest's thunder. No rain, so no step is
// wet; only the thunder is heard.
const weather = {
  skies: {
    clear: { rain: 0, dark: 0, lightning: 0, flake: 0, ember: 0, haze: 0, wind: 0 },
    ashfall: { rain: 0, dark: 0.1, lightning: 0, flake: 0.7, ember: 0.15, haze: 0.5, wind: 0.1 },
    emberstorm: { rain: 0, dark: 0.18, lightning: 1, flake: 0.5, ember: 1, haze: 0.8, wind: 0.3 },
  },
  spells: {
    clear: { secs: [120, 220], next: { ashfall: 2, emberstorm: 1 } },
    ashfall: { secs: [90, 170], next: { clear: 1, emberstorm: 1 } },
    emberstorm: { secs: [70, 130], next: { ashfall: 1, clear: 1 } },
  },
  dim: [0.6, 1.2, 1],
  flash: [255, 150, 110],
  bolt: { glow: '255,70,40', core: '255,226,200', light: 'red' },
  gap: [5, 13],
  motes: [
    // Grey ash, as grey as the floor it falls on.
    { key: 'flake', kind: 'flake', most: 240, fall: [16, 30], high: [30, 170], sway: 5, big: 0.25, colors: ['125,120,116', '75,72,74', '160,155,150'], alpha: 0.6, wind: 40 },
    { key: 'ember', kind: 'ember', most: 140, rise: [16, 40], high: [0, 12], top: 160, sway: 8, colors: ['247,118,34', '254,174,52', '228,59,68'], alpha: 0.85 },
  ],
};

export const HELL = {
  id: 'hell',
  ground,
  // A plain with almost nothing growing on it: the forest's stands are thinned hard (`standing` 0.25)
  // and what stands in their slots is mostly ruin: broken pillars where its pines stand, iron stakes
  // among the thorns where its dead trees do, a fallen drum or a pillar stump for its bushes, wall ends
  // and an arch at the ruins, a seal stone in the circles (art/flora-hell.js). A few charred trees by
  // the lava are the accents.
  density: { standing: 0.25, bushes: 1, rocks: 1.4, stumps: 1, graves: 2 },
  props: {
    oak1: ['hell_tree1', 'hell_tree2'],
    oak2: ['hell_tree2', 'hell_tree1'],
    oak3: ['hell_tree1', 'hell_tree2'],
    pine1: ['hell_pillar2', 'hell_spire2'],
    pine2: ['hell_pillar3', 'hell_spire1'],
    deadtree1: ['hell_stake', 'hell_thorn1'],
    deadtree2: ['hell_thorn2', 'hell_stake'],
    bush1: 'hell_drum',
    bush2: 'hell_pillar1',
    'ruins:ruinpillar': 'hell_pillar2',
    'ruins:brokenpillar': 'hell_pillar1',
    'ruins:rubble': 'hell_wall1',
    'ruins:lm_gargoyle2': 'hell_arch',
    'ruins:lm_rockpile': 'hell_wall2',
    rock1: 'hell_rock1',
    rock2: 'hell_rock2',
    rock3: 'hell_rock3',
    stump: 'skullpile',
    redcaps: 'hell_bones',
    // The vents breathe fire where the mushrooms glow.
    mushrooms: { n: 'hell_vent', light: ['fire', 34], anim: 6 },
    gravestone: ['lm_skullpost', 'lm_skullpost2'],
    gravecross: ['lm_skullpost2', 'lm_skullpost'],
    lantern: { n: 'brazier', light: ['fire', 70], anim: 9 },
    'start:stump': 'bonepile',
    'woodcamp:stump': 'bonepile',
    // The stones of the circles and the start's waystone cast a blood-red light here (the waystone's
    // runes are the menhir's own; the circles' stones are seal stones, their rune burning red).
    'start:menhir': { n: 'menhir', light: ['red', 40] },
    'circle:menhir': { n: 'hell_seal', light: ['red', 34] },
    'circle:lm_monument': { n: 'lm_monument', light: ['red', 80] },
  },
  trunks: { hell_tree1: 3.5, hell_tree2: 3.5, hell_spire1: 3, hell_spire2: 3, hell_thorn1: 2.5, hell_thorn2: 2.5, hell_pillar1: 3, hell_pillar2: 3, hell_pillar3: 3, hell_stake: 2 },
  // The embers in the charred trees and the lava in the spires cast a little light of their own.
  lit: { hell_tree1: ['ember', 22], hell_tree2: ['ember', 22], hell_spire1: ['ember', 16], hell_spire2: ['ember', 16] },
  // The light: a near-neutral night, a hair warm at dusk and dawn, a grey fog and a vignette black with
  // only a breath of red, so the grey floor stays grey (a coloured night would tint it); the lava and
  // the fissures' glow are the reds.
  night: [
    [0, [150, 142, 144]],
    [0.1, [136, 130, 134]],
    [0.5, [124, 120, 124]],
    [0.86, [128, 122, 124]],
    [0.95, [156, 142, 136]],
    [1, [230, 190, 170]],
  ],
  dawn: [255, 214, 180],
  fog: { rgb: [118, 108, 104], alpha: [0.1, 0.07], drift: [3.5, 6], rise: [0.8, 1.5], haze: 1.2, wind: 50 },
  vignette: ['12,8,8', 0.72],
  dust: { step: PC.a, rise: [PC.a, PC.A, PC.m], charge: [PC.a, PC.A] },
  // Embers rising for the fireflies, ash falling for the leaves.
  fx: [
    { every: 0.1, at: 'view', z: [0, 8], vx: [-6, 6], vy: [-4, 4], vz: [10, 26], life: [1.5, 3], size: 1, colors: [PC.o, PC.y, PC.O], flags: P.GLOW | P.FADE, drag: 0.3, wind: 30 },
    { every: [0.2, 0.5], at: 'sky', z: [60, 60], vx: [4, 14], vy: [3, 9], vz: [-15, -10], life: [3.5, 4.5], size: 1, colors: [PC.a, PC.A, PC.W], flags: P.FADE, drag: 0.1, wind: 40 },
  ],
  weather,
  // Hellgates, their stairs burning orange (crypt_hell's emissive), lit by fire, not the crypts' violet.
  crypt: { door: 'crypt_hell', inside: 'inferno', kinds: ['Pit', 'Abyss Gate'], light: 'fire', glow: '#f77622' },
  flicker: ['fire', 'ember'],
  lightK: { cyan: 0.55, ember: 0.8 },
  // Its ground: fault plates (game/topology/plates.js, whose PLATES holds every number of their layout):
  // jagged plates grouped into masses, rivers of fire between the masses, every node of land with a way
  // home, walkways over the rivers they cross. Below: lava or the void, one or the other per run by the
  // run's seed (`variants`); the land and its walkways the same in both.
  topology: { kind: 'plates', variants: ['lava', 'void'] },
  // How the floor is painted (game/topology/abyss.js, `style` 'abyss': every pixel, no Darkwood ground
  // under it), a grey hellscape palette (our own pixels): flagstones (`stone`, dark to lit, one in six
  // `slate`), the bare rock's slabs (`rock`), dark joints (`mortar`, never a light chalk) and hairline
  // cracks (`crack`), `rubble` and grit, an `ash` film, bone flecks (`bones`) and dried `blood`; the
  // lava's `scorch` on the rock by it and by the fissures (`fissure`: edge, body, core); the lava (its
  // `ramp`; its `crust`: cooled, ember, ember dark) and its cooled `floe`s (body, rim); the cliff under a
  // south rim (`cliff`: its face high to low and its foot; `strata`, `under` its foot's glow over the
  // lava) and the `lip` atop it; the void (deep, its near rim, a speck: neutral black, no violet); the
  // walkways (`walk` stone slabs, `curb`, `joint`; `iron` plates and their `ironJoint`; flat slabs of
  // `bone`) and the `shade` each casts; the Sanctuary's plaza under the camp (`tile` A, B, bevel;
  // `grout`; `inlay` red and gold). The lava and the fissures glow into the chunk's glow pad
  // (Forest.generate), which lights the night at `glow.alpha`, pulsing by `glow.pulse` (Forest.addLights).
  terrain: {
    style: 'abyss',
    glow: { alpha: 0.7, pulse: 0.2 },
    lava: { ramp: tones(['#be4a2f', '#f77622', '#feae34', '#fee761']), crust: tones(['#16110f', '#5c2418', '#3a1812']) },
    stone: tones(['#3d3936', '#4f4a45', '#625c55', '#776f66', '#8e867b']),
    slate: tones(['#3a3b41', '#4a4b52', '#5c5d64', '#707178', '#85868c']),
    rock: tones(['#3a3633', '#46423e', '#57524c', '#6a645c', '#7c756b']),
    mortar: H('#262322'),
    crack: H('#2e2a28'),
    rubble: tones(['#34302d', '#403b37', '#6e675e']),
    ash: tones(['#7f7a74', '#97928b', '#aca79f']),
    bones: tones(['#d9d0b8', '#b3a990', '#7d745f']),
    blood: tones(['#3f1d1f', '#55262a', '#6e2a2c']),
    scorch: tones(['#5e4036', '#7a4632', '#94502e']),
    fissure: tones(['#7a2a22', '#f77622', '#feae34']),
    floe: tones(['#4a1d15', '#8a3220']),
    cliff: tones(['#57514b', '#47423d', '#39342f', '#2b2724', '#1c1917']),
    strata: H('#322d29'),
    under: H('#6b2e1e'),
    lip: H('#8e867b'),
    void: tones(['#050507', '#15141a', '#34313a']),
    walk: tones(['#5d5853', '#6a645f', '#77716a']),
    curb: H('#3b3734'),
    joint: H('#2a2725'),
    iron: tones(['#3a3a40', '#55555c', '#707078']),
    ironJoint: H('#24242a'),
    bone: tones(['#d8ccb4', '#c4b69c', '#a89a80', '#8a7e68']),
    tile: tones(['#4d4954', '#58535f', '#6a6572']),
    grout: H('#211e26'),
    inlay: tones(['#7a2630', '#a07a3a']),
    shade: 0.5,
  },
};
