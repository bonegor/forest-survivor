// Original sounds for the arsenal. Bake short mono voices on first use,
// then play one buffer per attack through the game's combat bus. Changing
// pitch, motion, intensity and sides stays cheap even in a full volley.
import { mulberry32 } from './util.js';

const RATE = 24000;
const TAU = 2 * Math.PI;
const MAX_BUFFERS = 128; // bound the cache even when auditioning every style

// Each line is a playable weapon, the form it becomes, the material that
// makes the attack recognisable, and its main resonance in Hz. A fusion
// keeps both instruments and adds a shared accent to their attacks.
const SCORE = [
  ['sword', 'excalibur', 'sword', 730],
  ['twinaxes', 'bloodstorm', 'chop', 292],
  ['axe', 'whirlwind', 'throw', 392],
  ['scythe', 'harvest', 'scythe', 247],
  ['blades', 'aegis', 'orbit', 880],
  ['daggers', 'shadowstrike', 'knife', 1245],
  ['merchantwhip', 'lionslash', 'whip', 410],
  ['wraith_aftercut', 'wraith_echo_of_the_veil', 'echo', 620],
  ['swordbearer_marchsteel', 'swordbearer_roadbreaker', 'greatsword', 277],
  ['sentinel_watchblade', 'sentinel_last_bastion', 'guard', 440],
  ['praetorian_shieldward_blade', 'praetorian_aegis_reprisal', 'shield', 370],
  ['footman_linebreaker', 'footman_iron_advance', 'charge', 196],
  ['templar_votive_edge', 'templar_hallowed_boundary', 'votive', 554],
  ['seraph_sunwing_edge', 'seraph_aureole_sundering', 'wing', 830],
  ['bow', 'stormstring', 'bow', 310],
  ['crossbow', 'purifier', 'crossbow', 219],
  ['boltguard_ratchet', 'boltguard_bastion_crank', 'ratchet', 175],
  ['marksman_splitpin', 'marksman_splinterline', 'split', 372],
  ['trailblazer_wayline', 'trailblazer_runewire', 'wire', 466],
  ['glaive', 'lodestar', 'glaive', 390],
  ['caltrops', 'razorfield', 'spikes', 1640],
  ['hook', 'kraken', 'hook', 410],
  ['leech', 'tether', 'drain', 260],
  ['thorns', 'briarheart', 'thorn', 410],
  ['roots', 'worldroot', 'root', 176],
  ['thornkeeper_briar_compass', 'thornkeeper_heartwood_convergence', 'briar', 290],
  ['runestone', 'runestorm', 'rune', 560],
  ['fireball', 'meteor', 'flame', 210],
  ['flask', 'hellfire', 'glass', 1250],
  ['lightning', 'thunderstorm', 'storm', 110],
  ['chain', 'stormlash', 'chain', 930],
  ['arcane', 'prismatic', 'ray', 587],
  ['arcanist_meridian_pendulum', 'arcanist_astral_meridian', 'pendulum', 740],
  ['frost', 'frozenheart', 'ice', 1470],
  ['smite', 'judgement', 'pillar', 440],
  ['lantern', 'beacon', 'lantern', 659],
  ['starfall', 'comet', 'star', 988],
  ['wisps', 'faelights', 'wisp', 880],
  ['aura', 'sanctuary', 'aura', 392],
  ['miasma', 'pestilence', 'mist', 192],
  ['spores', 'fairyring', 'puff', 270],
  ['bell', 'knell', 'bell', 294],
  ['gale', 'tempest', 'horn', 196],
  ['hollow', 'abyss', 'vortex', 147],
  ['hex', 'doom', 'hourglass', 311],
  ['raise', 'legion', 'bones', 372],
  ['gravebinder_carrion_tithe', 'gravebinder_ravenous_edict', 'crow', 277],
  ['goodcopper', 'highcopper', 'coin', 1290],
  ['pqc1', 'copper_furnace', 'forge', 580],
  ['pqc2', 'copper_crown', 'crown', 760],
  ['pqc3', 'copper_return', 'return', 910],
  ['pqc4', 'copper_hail', 'hail', 1120],
  ['pqc5', 'copper_arc', 'arc', 960],
  ['pqc6', 'copper_foundry', 'foundry', 670],
];
const FORMS = new Map();
for (const [id, evolution, voice, f] of SCORE) {
  // The six cursed discs start as versions of the same worn penny.
  FORMS.set(id, { voice: id.startsWith('pqc') ? 'penny' : voice, f, evolved: false });
  FORMS.set(evolution, { voice, f, evolved: true });
}
const FUSIONS = { steamvent: 1175, stormglaive: 660, briarroad: 294, maelstrom: 147, stampede: 110, hallowedaegis: 784 };
const caches = new WeakMap();
const clamp = (x, lo, hi) => Math.min(hi, Math.max(x, lo));

// Two building blocks. A falling or rising partial gives the note its
// body. A swept band of noise supplies the air, scrape or grit around it.
// The noise filter is a damped two-pole resonator. Each voice's noise
// seed belongs to this sound alone, never to the simulation.
class Voice {
  constructor(seed) {
    this.rand = mulberry32(seed);
    this.data = new Float32Array(RATE);
    this.end = 0;
  }

  layer(t, seconds, hz, to, gain, attack, q) {
    const data = this.data, at = Math.round(t * RATE), n = Math.round(seconds * RATE);
    const a = Math.max(1, Math.round(attack * RATE)), dur = 1 / (n - a);
    const start = hz * TAU / RATE, step = (to - hz) * TAU / RATE / n;
    let phase = 0, c = 0, r = 0, scale = 0, last = 0, prev = 0;
    for (let i = 0; i < n; i++) {
      const u = (n - i) * dur;
      const env = i < a ? i / a : u * u * u;
      const f = start + step * i;
      if (q) {
        if (!(i & 15)) {
          r = Math.exp(-f / (2 * q));
          c = 2 * r * Math.cos(f);
          scale = Math.sqrt(1 - r * r) * Math.sin(f);
        }
        const s = scale * (this.rand() * 2 - 1) + c * last - r * r * prev;
        data[at + i] += s * env * gain;
        prev = last;
        last = s;
      } else {
        phase += f;
        data[at + i] += Math.sin(phase) * env * gain;
      }
    }
    this.end = Math.max(this.end, at + n);
  }

  note(t, dur, hz, to, vol, attack = 0.002) {
    this.layer(t, dur, hz, to, vol, attack, 0);
  }
  air(t, dur, hz, to, vol, attack = 0.002, q = 1) {
    this.layer(t, dur, hz, to, vol, attack, q);
  }
  // Inharmonic overtones of a struck object; each dies away sooner.
  ring(t, dur, hz, vol, ratio = 2.71) {
    this.note(t, dur, hz, hz * 0.992, vol);
    this.note(t + 0.001, dur * 0.8, hz * ratio, hz * ratio, vol * 0.51);
    this.note(t + 0.003, dur, hz * 1.019, hz * 1.007, vol * 0.29);
    this.note(t, dur * 0.24, hz * 4.18, hz * 4.14, vol * 0.24);
  }
  // A rough scatter of short attacks. Seeded timing breaks up repeated
  // sparks, twigs, chain links and pieces of ice.
  scatter(t, n, gap, hz, vol, q = 3) {
    for (let i = 0; i < n; i++) {
      const k = this.rand();
      this.air(t + (i + k * 0.45) * gap, 0.025 + k * 0.035, hz * (0.72 + k), hz * 0.68, vol * (1 - 0.65 * i / n), 0.0007, q);
    }
  }
  finish(ctx, level) {
    // Two faint early reflections. Use peak and loudest 40 ms together
    // to even out sustained notes and short taps without clipping either.
    const data = this.data, end = this.end + 1020;
    let peak = 0, sum = 0, max = 0;
    for (let i = end - 1; i >= 0; i--) {
      if (i >= 510) data[i] += data[i - 510] * 0.12;
      if (i >= 1020) data[i] += data[i - 1020] * 0.066;
      const s = data[i];
      peak = Math.max(peak, Math.abs(s));
      sum += s * s;
      if (i + 960 < end) sum -= data[i + 960] ** 2;
      max = Math.max(max, sum);
    }
    const gain = Math.min(0.458 / peak, level / Math.sqrt(max / 960));
    const buffer = ctx.createBuffer(1, end, RATE), out = buffer.getChannelData(0);
    for (let i = 0; i < end; i++) out[i] = data[i] * gain;
    return buffer;
  }
}

// Two pulses per revolution. The first is a broad rush of air, the
// second a narrower whistling edge. Pitch and distance fall away on the
// outbound leg, then swell back toward the listener. The turn and catch
// are separate projectile events, never scheduled from the throw.
function flight(v, cue, voice, evolved) {
  const copper = voice === 'return', star = evolved && !copper;
  if (cue === 'glaiveCatch') {
    v.air(0, 0.075, 870, 240, 1.15);
    v.note(0, 0.093, 180, 77, 0.6);
    v.air(0.011, 0.042, 3960, 1150, 0.66, 0.0007);
    v.ring(0.012, 0.12, copper ? 812 : star ? 980 : 540, 0.24);
    return;
  }
  const back = cue === 'glaiveBack', n = back ? 4 : 5;
  if (!back) {
    v.air(0, 0.105, 300, 2400, 1.3, 0.024);
    v.ring(0.02, 0.13, copper ? 920 : 374, 0.19);
  }
  // A continuous narrow band ties the rotations together. The rotating
  // edge crosses this pitch on each pass and whistles above the low rush.
  v.air(0, back ? 0.57 : 0.73, back ? 480 : 1230, back ? 1360 : 510, 0.37, back ? 0.421 : 0.091, 8);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), near = back ? u : 1 - u;
    const t = 0.015 + (back ? 0.403 * u * (1.16 - 0.16 * u) : 0.516 * u * (0.86 + 0.14 * u));
    const pitch = (copper ? 1.26 : star ? 1.12 : 1) * (0.73 + 0.41 * near);
    const k = 0.32 + near * 0.68;
    v.air(t, 0.168, 358 * pitch, 152 * pitch, 1.07 * k, 0.043, 2.4);
    v.air(t + 0.009, 0.158, 1180 * pitch, 410 * pitch, 0.76 * k, 0.04, 4.5);
    v.note(t + 0.006, 0.149, 228 * pitch, 104 * pitch, 0.28 * k, 0.042);
    v.note(t + 0.006, 0.148, 782 * pitch, 369 * pitch, 0.22 * k, 0.042);
    if (star) v.note(t + 0.024, 0.152, 1320 * pitch, 760 * pitch, 0.24 * k, 0.032);
    if (copper) v.ring(t + 0.021, 0.142, 996 * pitch, 0.14);
  }
}

function cut(v, f, reach, weight) {
  v.air(0, reach, f * 0.6, f * 4.3, 1.2, reach * 0.21, 0.76);
  v.air(reach * 0.18, reach * 0.82, f * 4.8, f, 0.8, reach * 0.13);
  v.note(reach * 0.17, reach * 0.66, 212, 61, weight, 0.009);
  v.ring(reach * 0.29, reach * 1.39, f * 1.38, 0.31);
}

function string(v, f, bolt) {
  v.air(0, 0.06, 1350, 350, 1.04, 0.001, 2.6);
  v.air(0.008, 0.191, 3200, 950, 0.61, 0.017, 1.1);
  for (let i = 1; i < 6; i++) {
    const hz = f * i;
    v.note(0.003, (bolt ? 0.15 : 0.253) / Math.sqrt(i), hz * 1.12, hz * 0.61, 0.47 / i);
  }
  if (bolt) {
    v.scatter(0, 3, 0.016, 1800, 1.1, 4);
    v.note(0, 0.115, 163, 58, 0.72);
  }
}

function arc(v, f, count) {
  for (let i = 0; i < count; i++) {
    const t = i * 0.027 + v.rand() * 0.011;
    v.air(t, 0.034, 4900, 780, 0.93, 0.001, 0.68);
    v.note(t, 0.046, f * (1.3 + v.rand()), f * 0.27, 0.34);
  }
}

function impact(v, f) {
  v.air(0, 0.24, f * 4, 102, 1.4, 0.004, 0.68);
  v.note(0, 0.21, f, 51, 0.91);
  v.scatter(0.003, 5, 0.024, 1340, 0.85);
}

function material(v, { voice, f, evolved }, cue) {
  if (cue === 'explode') {
    impact(v, voice === 'storm' ? 119 : voice === 'flame' ? 164 : 213);
    if (voice === 'flame') v.air(0.022, 0.34, 610, 190, 1.1, 0.052);
    if (voice === 'storm') {
      v.air(0.017, 0.389, 380, 101, 1.35, 0.042);
      v.air(0.038, 0.411, 147, 63, 1.03, 0.027, 2.5);
    }
    if (voice === 'foundry' || voice === 'crossbow') v.ring(0.02, 0.21, f, 0.4);
    if (voice === 'vortex') v.note(0, 0.37, 94, 40, 0.68);
    return;
  }
  switch (voice) {
    case 'glaive': case 'return':
      flight(v, cue, voice, evolved); break;
    case 'sword':
      cut(v, f, 0.196, 0.35);
      v.air(0.016, 0.183, 5240, 1360, 0.66, 0.027, 5);
      v.ring(0.053, 0.266, 1550, 0.19, 1.71);
      if (evolved) v.ring(0.058, 0.35, 988, 0.24, 1.505);
      break;
    case 'greatsword':
      cut(v, f, 0.27, 0.72);
      v.ring(0.085, 0.32, 406, 0.32);
      if (evolved) impact(v, 126);
      break;
    case 'scythe':
      v.air(0, 0.411, 382, 2700, 1.48, 0.179);
      v.air(0.144, 0.358, 980, 157, 1.17, 0.066);
      v.ring(0.165, 0.32, f, 0.35);
      v.scatter(0.177, 7, 0.026, 2440, 0.9);
      break;
    case 'chop':
      cut(v, f, 0.16, 0.7);
      v.air(0.062, 0.117, 2440, 280, 1.1);
      v.scatter(0.051, 3, 0.023, 812, 0.73);
      break;
    case 'throw':
      cut(v, f, 0.125, 0.68);
      v.air(0.073, 0.152, 1080, 360, 1.28, 0.035);
      if (evolved) v.air(0.158, 0.19, 1220, 410, 1.12, 0.042);
      break;
    case 'knife':
      v.air(0, 0.089, 4400, 1490, 1.32, 0.007);
      v.ring(0.005, 0.109, f, 0.28);
      v.air(0, 0.084, 520, 160, 1);
      break;
    case 'whip':
      v.air(0, 0.129, 430, 2420, 0.77, 0.063);
      v.air(0.071, 0.075, 5400, 430, 2, 0.0007, 0.59);
      v.note(0.072, 0.055, 470, 160, 0.8, 0.001);
      if (evolved) v.scatter(0.09, 3, 0.017, f * 2.5, 0.9);
      break;
    case 'echo':
      cut(v, f, 0.14, 0.3);
      v.air(0.07, 0.18, 750, 2550, 0.85, 0.082);
      v.note(0.062, 0.21, 300, 170, 0.28, 0.063);
      break;
    case 'shield': case 'guard':
      if (cue === 'hit') impact(v, f * 0.49);
      else cut(v, f, voice === 'guard' ? 0.145 : 0.204, 0.47);
      v.ring(0.023, 0.252, f, 0.39, voice === 'guard' ? 2.81 : 1.69);
      break;
    case 'charge':
      cut(v, f, 0.238, 0.6);
      v.scatter(0, 5, 0.022, 800, 1.26, 1.5);
      v.note(0.092, 0.17, 137, 55, 0.86);
      break;
    case 'votive': case 'wing':
      cut(v, f, 0.178, 0.29);
      v.ring(0.032, 0.34, f, 0.24, 2.01);
      if (voice === 'wing') v.air(0.012, 0.266, 1270, 4600, 0.62, 0.102);
      else v.note(0.026, 0.29, f / 2, f / 2, 0.18, 0.018);
      break;
    case 'bow': case 'crossbow': case 'wire': case 'split': case 'ratchet':
      string(v, f, voice !== 'bow' && voice !== 'wire');
      if (voice === 'wire') v.ring(0.021, 0.293, f * 1.5, 0.23, 2.02);
      if (voice === 'split') v.scatter(0.032, 3, 0.027, 3700, 0.91);
      if (voice === 'ratchet') {
        v.ring(0, 0.106, 525, 0.52);
        v.scatter(0.053, 4, 0.022, 923, 1.04, 6);
      }
      break;
    case 'spikes':
      for (let i = 0; i < 4; i++) v.ring(i * 0.024, 0.124, f * (0.57 + 0.5 * v.rand()), 0.35 - i * 0.045);
      v.scatter(0, 6, 0.018, 2930, 0.94);
      break;
    case 'hook': case 'drain':
      for (let i = 0; i < 5; i++) {
        const t = i * 0.039;
        v.ring(t, 0.086, f * (1.5 + v.rand()), 0.35);
        v.air(t, 0.063, 2400, 700, 0.85);
      }
      if (voice === 'hook') cut(v, f, 0.183, 0.36);
      else v.air(0.03, 0.28, 190, 810, 1.2, 0.16, 3);
      break;
    case 'thorn': case 'root': case 'briar':
      v.air(0, 0.185, f * 2.2, 132, 1.32, 0.015, 1.6);
      v.scatter(0, voice === 'root' ? 7 : 4, 0.024, f * 4.2, 1.08, 2.1);
      v.note(0.009, 0.128, f, f * 0.52, 0.28);
      if (voice === 'briar') v.air(0.01, 0.156, 3800, 950, 0.74, 0.026);
      break;
    case 'rune': case 'pendulum':
      v.ring(0, 0.21, f, 0.52, voice === 'rune' ? 1.81 : 2.01);
      v.air(0, 0.117, 1320, 370, 1.5);
      if (voice === 'pendulum') v.ring(0.089, 0.175, f * 1.5, 0.31);
      else v.scatter(0.012, 3, 0.018, 626, 0.86);
      break;
    case 'flame':
      v.note(0, 0.179, f, 70, 0.57);
      v.air(0, 0.286, 400, 1360, 1.22, 0.065, 0.76);
      v.scatter(0.01, 7, 0.021, 2330, 0.64);
      break;
    case 'glass':
      v.ring(0, 0.179, f, 0.46, 2.41);
      v.scatter(0.006, 7, 0.017, 2520, 1.18, 5);
      v.air(0.012, 0.227, 1190, 293, 1.36, 0.025);
      break;
    case 'chain': case 'storm': case 'arc':
      arc(v, voice === 'storm' ? 782 : f, voice === 'chain' ? 5 : 3);
      if (voice === 'storm') v.air(0, 0.185, 2340, 330, 1.08, 0.003);
      if (voice === 'chain') v.note(0.013, 0.179, 1110, 239, 0.33);
      if (voice === 'arc') v.ring(0.019, 0.184, f, 0.28);
      break;
    case 'ray':
      v.note(0, 0.194, 2150, 290, 0.48);
      v.note(0.007, 0.155, 1740, 244, 0.31);
      v.air(0, 0.155, 2780, 417, 1, 0.004, 4);
      break;
    case 'ice':
      v.scatter(0, 9, 0.018, 3540, 0.96, 7);
      for (let i = 0; i < 4; i++) v.ring(i * 0.016, 0.206, f * (1 + v.rand() * 0.44), 0.21, 1.62);
      v.air(0, 0.17, 720, 1400, 1.23, 0.022);
      break;
    case 'pillar':
      v.ring(0, 0.314, f, 0.33, 2.01);
      v.air(0, 0.229, 2260, 230, 1.33, 0.022);
      v.note(0.04, 0.213, 192, 68, 0.7);
      break;
    case 'lantern': case 'star': case 'wisp': case 'aura':
      v.air(0, 0.146, 1320, 460, 0.9, 0.013);
      if (voice === 'wisp') v.note(0, 0.242, f * 0.65, f * 1.44, 0.34, 0.035);
      if (voice === 'star') v.note(0, 0.12, f * 1.9, f * 0.5, 0.36);
      if (voice === 'aura') v.note(0, 0.2, f * 0.5, f * 0.48, 0.42, 0.012);
      v.ring(0.009, 0.211, f, 0.32, 1.503);
      break;
    case 'mist': case 'puff':
      v.air(0, 0.206, 1540, 274, 1.21, 0.029, 0.89);
      for (let i = 0; i < (voice === 'mist' ? 2 : 5); i++) {
        const k = 1 + v.rand();
        v.note(i * 0.03, 0.065, f * k, 2 * f * k, 0.29, 0.008);
      }
      break;
    case 'bell':
      v.ring(0, 0.7, f, 0.55, 2.38);
      v.ring(0.005, 0.67, f * 2.018, 0.38, 1.47);
      v.note(0, 0.74, f * 0.5, f * 0.5, 0.4, 0.02);
      v.air(0, 0.087, 1800, 410, 0.94);
      break;
    case 'horn':
      v.air(0, 0.53, 390, 1720, 1.08, 0.09);
      for (let i = 1; i <= 5; i++) v.note(0, 0.47, f * 0.89 * i, f * i, 0.68 / i, 0.051);
      break;
    case 'vortex':
      v.air(0, 0.59, 1160, 120, 1.15, 0.29, 2.3);
      v.note(0, 0.56, 95, 51, 0.55, 0.25);
      v.note(0.11, 0.49, 146, 63, 0.39, 0.19);
      break;
    case 'hourglass':
      for (let i = 0; i < 3; i++) v.ring(i * 0.114, 0.115, f * (2 - i * 0.25), 0.32);
      v.air(0, 0.415, 2820, 1130, 0.88, 0.16, 1.5);
      break;
    case 'bones': case 'crow':
      v.scatter(0, 6, 0.025, 930, 1.53, 6);
      v.scatter(0.012, 4, 0.037, 1870, 0.85);
      if (voice === 'crow') v.air(0, 0.218, 234, 913, 1.12, 0.067);
      else v.note(0.02, 0.27, f * 0.32, 72, 0.38);
      break;
    case 'orbit':
      for (let i = 0; i < 3; i++) v.air(i * 0.118, 0.17, 1330, 432, 1.04, 0.04);
      v.ring(0.016, 0.27, f, 0.2);
      break;
    case 'forge': case 'crown': case 'coin': case 'penny': case 'hail': case 'foundry':
      v.ring(0, voice === 'coin' ? 0.219 : 0.119, f, 0.42, 2.15);
      v.air(0.003, 0.127, 1450, 460, 1.07, 0.017);
      if (voice === 'forge') v.air(0, 0.15, 610, 160, 1.43);
      if (voice === 'crown') v.ring(0.031, 0.133, f * 1.49, 0.25);
      if (voice === 'hail') v.scatter(0, 3, 0.02, 3190, 0.87);
      if (voice === 'foundry') v.note(0, 0.134, 173, 68, 0.67);
      break;
    default: throw new Error('Missing weapon voice: ' + voice);
  }
}

function arrange(v, part, cue, style, fusion) {
  const { f, evolved, voice } = part;
  const flight = voice === 'glaive' || voice === 'return';
  material(v, part, cue);
  if (evolved && !flight) {
    // Let the instrument's own resonance bloom after the first attack.
    v.note(0.017, 0.193, f * 0.51, f * 0.47, 0.26, 0.021);
    v.air(0.027, 0.134, f * 2.8, f, 0.57, 0.02, 2.6);
  }
  if (cue === 'crit') {
    v.ring(0, 0.126, f * 1.52, 0.44);
    v.note(0.001, 0.088, 216, 63, 0.53);
  }
  if (cue === 'gem') v.ring(0.046, 0.231, f * 1.5, 0.38, 2.01);
  if (fusion) v.ring(0.031, 0.231, fusion, 0.26, 1.51);
  // Saved styles colour the same instruments, including the moving disc.
  if (style === 'heavy') {
    v.note(0, 0.19, 149, 51, 0.71, 0.009);
    v.air(0.006, 0.144, 641, 117, 0.73);
  } else if (style === 'tempered') {
    v.air(0, 0.096, 3340, 1320, 1.08, 0.004);
    v.ring(0.003, 0.088, f * 1.27, 0.24);
  } else if (style === 'arcade') {
    for (let i = 1; i < 6; i += 2) v.note(0, 0.103, (f + 222) * i, f * 0.55 * i, 0.63 / i);
    v.note(0.029, 0.087, f * 2, f, 0.24);
  }
}

function cache(ctx) {
  if (!caches.has(ctx)) caches.set(ctx, {
    voices: new Map(), next: new Map(), random: mulberry32(0x98621), pressure: 0, last: 0,
  });
  return caches.get(ctx);
}

// Two alternating takes per instrument. This is also the rendering entry
// point for the sound checks, which need the actual PCM before mixing.
export function weaponBuffer(ctx, id, form, cue, style = 'current', take = 0) {
  const part = FORMS.get(form);
  if (!part) return null;
  const { voices } = cache(ctx), key = [id, form, cue, style, take].join('/');
  if (!voices.has(key)) {
    let seed = 2166136261;
    for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
    const v = new Voice(seed);
    arrange(v, part, cue, style, FUSIONS[id]);
    const level = cue === 'hit' ? 0.051 : cue === 'crit' ? 0.067
      : cue === 'explode' || part.voice === 'storm' ? 0.082 : 0.097;
    if (voices.size >= MAX_BUFFERS) voices.delete(voices.keys().next().value);
    voices.set(key, v.finish(ctx, level));
  }
  return voices.get(key);
}

export function playWeaponVoice(ctx, out, cue, style, opts, time, layered = false) {
  const id = opts.weaponId, form = opts.formId || id;
  const state = cache(ctx), key = form + '/' + cue;
  const take = state.next.get(key) || 0;
  const buffer = weaponBuffer(ctx, id, form, cue, style, take);
  if (!buffer) return false;
  state.next.set(key, 1 - take);

  const going = cue === 'glaive', back = cue === 'glaiveBack';
  const tone = style === 'heavy' ? 0.81 : style === 'tempered' ? 1.07 : style === 'arcade' ? 1.17 : 1;
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  const variance = state.random() - 0.5;
  const pitch = clamp(((opts.pitch || 1) - 1) * 0.23, -0.18, 0.18);
  const size = Math.pow(opts.size || 1, 0.25);
  // The return reaches its loudest point close to the estimated catch.
  source.playbackRate.value = back ? clamp(0.46 / (opts.flightTime || 0.46), 0.77, 1.6)
    : going ? 1 + variance * 0.029 + pitch * 0.57
    : tone * (1 + variance * 0.091 + pitch) / size;
  // As more attacks land together, leave headroom for the next one.
  state.pressure *= Math.exp(-Math.max(0, time - state.last) / 0.19);
  const level = (layered ? 0.6 : 1) * (opts.pan ? 1.15 : 1) / Math.sqrt(1 + state.pressure * 0.29);
  state.pressure += opts.salvo ? 0.5 : 1;
  state.last = time;
  source.connect(gain);
  if (opts.salvo) {
    // One sustained voice per volley. Other discs add just their release.
    gain.gain.setValueAtTime(level * 0.57, time);
    gain.gain.linearRampToValueAtTime(0, time + 0.18);
  } else gain.gain.value = level;
  let pan;
  if (opts.pan && ctx.createStereoPanner) {
    pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(going ? 0 : opts.pan, time);
    if (going || back) pan.pan.linearRampToValueAtTime(back ? 0 : opts.pan, time + (opts.flightTime || 0.52));
    gain.connect(pan);
    pan.connect(out);
  } else gain.connect(out);
  source.onended = () => { source.disconnect(); gain.disconnect(); pan?.disconnect(); };
  source.start(time);
  if (opts.salvo) source.stop(time + 0.19);
  return true;
}
