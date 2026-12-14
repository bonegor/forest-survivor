// Short original Web Audio gestures. The surrounding mixer owns bus routing,
// visibility, voice limits, panning and randomisation independent of gameplay.
// Two quiet catches as the hero holds the stairs. Trigger on crossing, never on a
// timer, so letting go halfway leaves the second catch and the gate silent.
export const STAIR_CATCHES = [0.26, 0.68]; // also the brass stops on the hold meter
export function stairBeat(before, after, duration) {
  if (after >= duration || after <= before) return 0;
  for (let i = 0; i < STAIR_CATCHES.length; i++) {
    const threshold = duration * STAIR_CATCHES[i];
    if (before < threshold && after >= threshold) return i + 1;
  }
  return 0;
}

export function scoreStair(tone, noise, t, up, beat) {
  // A little grit underfoot and a pitched brass latch. The second catches
  // higher on the way out and lower on the way in, just like the door chord.
  const second = beat === 2;
  const f = second === up ? 523.25 : 392;
  const ring = second ? 1.24 : 1;
  const pan = second ? 0.12 : -0.12;
  noise(t, { filter: 'bandpass', f0: 1250, f1: 265, q: 0.82, vol: 0.12, dur: 0.097, pan });
  tone(t + 0.008, { type: 'sine', f0: 187, f1: 71, dur: 0.09, vol: 0.09, pan });
  tone(t + 0.014, { type: 'triangle', f0: f, f1: f * 0.99, vol: 0.068 * ring, dur: 0.17, pan });
  tone(t + 0.014, { type: 'sine', f0: f * 2.67, f1: f * 2.64, vol: 0.031 * ring, dur: 0.14, pan });
  tone(t + 0.022, { type: 'sine', f0: f * 4.12, f1: f * 4.07, vol: 0.018 * ring, dur: 0.085, pan });
}

// A common descending horn identifies danger. Each encounter answers it in
// its own material, leaving the middle register clear for the incoming music.
export function scoreEncounter(tone, noise, t, kind, phase) {
  const sustain = phase ? 0.63 : 1;
  const horn = (at, f0, f1, vol, dur, pan = 0) =>
    tone(t + at, { type: 'sawtooth', f0, f1, vol, dur: dur * sustain, pan, attack: 0.042, lp: 710 });
  const bell = (at, f, amp, pan, dur = 0.64) => {
    tone(t + at, { type: 'sine', f0: f, f1: f * 0.986, vol: amp, dur, pan });
    tone(t + at, { type: 'sine', f0: f * 2.71, f1: f * 2.66, vol: amp * 0.44, dur: dur * 0.49, pan });
  };
  const crash = (at, f0, f1, vol, dur, pan, attack = 0.006) =>
    noise(t + at, { filter: 'bandpass', f0, f1, q: 1.2, vol, dur, pan, attack });
  const thump = (at, root) => {
    tone(t + at, { type: 'sine', f0: root * 2.8, f1: root, vol: 0.24, dur: 0.45, attack: 0.007 });
    crash(at, 560, 74, 0.53, 0.53, 0);
  };
  const root = phase ? 130.81 : 110;
  horn(0, root, root * 0.53, 0.17, 1.4);
  horn(0.026, root * 1.51, root * 0.72, 0.107, 1.17);
  thump(0, 52);
  switch (kind) {
    case 'boneking':
      // Crown hits stone, three progressively smaller pieces fall away.
      bell(0.022, 438, 0.105, 0);
      for (let i = 0; i < 3; i++) {
        const at = [0.105, 0.176, 0.217][i];
        crash(at, 2950, 670, 0.19, 0.077, 0.37 - i * 0.34);
        bell(at, 715 + 152 * i, 0.082 - i * 0.017, 0.37 - i * 0.34, 0.11);
      }
      break;
    case 'butcher':
      crash(0.015, 990, 2580, 0.2, 0.27, -0.3, 0.127);
      bell(0.154, 292, 0.145, 0.18);
      bell(0.157, 418, 0.084, -0.13, 0.5);
      thump(0.169, 60);
      break;
    case 'lich':
      // A breath drawing inward, with two glassy voices bending apart.
      crash(0, 460, 3150, 0.12, 0.78, -0.22, 0.37);
      for (const sign of [-1, 1])
        tone(t + 0.03, { type: 'triangle', f0: 330, f1: sign < 0 ? 216 : 667, vol: 0.069, dur: 1.05, attack: 0.23, pan: sign * 0.45 });
      bell(0.29, 988, 0.059, 0.24);
      break;
    case 'demonlord':
      horn(0.054, 85, 37, 0.21, 1.55);
      crash(0, 185, 940, 0.6, 1.23, -0.08, 0.26);
      crash(0.17, 2300, 224, 0.18, 0.96, 0.34, 0.09);
      break;
    case 'pharaoh':
      crash(0.01, 4700, 1460, 0.124, 0.61, -0.45, 0.07);
      for (let i = 0; i < 4; i++) {
        bell(0.04 + i * 0.072, [440, 466, 554, 660][i], 0.077, i * 0.22 - 0.33, 0.52);
      }
      break;
    case 'frostgiant':
      crash(0, 2860, 470, 0.25, 0.41, 0);
      for (let i = 0; i < 4; i++) bell(0.014 + i * 0.044, [2093, 1397, 1175, 698][i], 0.059, (i & 1) ? 0.36 : -0.36, 0.62);
      thump(0.231, 43);
      break;
    case 'thornqueen':
      for (let i = 0; i < 3; i++) {
        const pan = i * 0.36 - 0.36;
        crash(0.078 * i, 3600, 750, 0.125, 0.32, pan);
        tone(t + 0.081 * i, { type: 'triangle', f0: 880 - 110 * i, f1: 815 - 110 * i, dur: 0.67, vol: 0.085, pan });
      }
      break;
    case 'pitlord':
      for (let i = 0; i < 3; i++) {
        crash(0.139 * i, 940, 132, 0.45, 0.4, i * 0.17 - 0.17);
        bell(0.139 * i, 207 - 26 * i, 0.132, 0, 0.39);
      }
      horn(0.22, 71, 35, 0.15, 1.37);
      break;
    default:
      crash(0.03, 520, 120, 0.25, 1.16, 0, 0.1);
  }
}

// A passing sound, never a loop. The short delay after each event decays
// naturally even if play stops. Only one event can be scheduled in a tick.
export function scoreLandscape(tone, noise, t, id, f, pan) {
  const air = (dt, a, b, q, attack, dur, vol, side = pan) =>
    noise(t + dt, { filter: 'bandpass', f0: a * f, f1: b * f, q, attack, dur, vol, pan: side, curve: 'lin' });
  const call = (dt, a, b, attack, dur, vol, side = pan) =>
    tone(t + dt, { type: 'sine', f0: a * f, f1: b * f, attack, dur, vol, pan: side });
  switch (id) {
    case 'forest':
      // Two hollow calls over foliage.
      air(0, 1350, 660, 1.5, 0.16, 0.86, 0.029, -pan);
      call(0.02, 523, 435, 0.095, 0.5, 0.023);
      call(0.32, 494, 370, 0.055, 0.52, 0.018);
      break;
    case 'meadow':
      for (let i = 0; i < 3; i++)
        call(0.1 * i, 1670 + 100 * i, 2410 - i * 250, 0.024, 0.16, 0.012 - 0.002 * i);
      air(0.05, 1650, 1130, 1, 0.23, 0.72, 0.018, -pan);
      break;
    case 'desert':
      air(0, 360, 675, 2, 0.31, 0.83, 0.092, -pan);
      air(0.18, 2650, 690, 1.6, 0.22, 0.77, 0.036);
      air(0.33, 5400, 3300, 2, 0.07, 0.33, 0.021);
      break;
    case 'frozen':
      air(0, 585, 380, 6, 0.23, 0.86, 0.14);
      air(0.14, 3200, 2030, 2, 0.24, 0.88, 0.024, -pan);
      call(0.27, 1280, 1190, 0.006, 0.53, 0.011);
      break;
    case 'hell':
    case 'inferno':
      air(0, 175, 227, 1.4, 0.23, 0.9, 0.14, -pan);
      for (let i = 0; i < 4; i++) air(i * 0.13, 2850 - 379 * i, 450, 1.4, 0.002, 0.12, 0.065);
      break;
    default: {
      // Reflections of a single droplet on opposite stone walls.
      const k = id === 'icecave' ? 1.5 : id === 'catacombs' || id === 'tomb' ? 0.7 : 1;
      for (let i = 0; i < 3; i++) {
        const at = i * 0.134, p = i & 1 ? -pan : pan;
        call(at, 752 * k, 1490 * k, 0.006, 0.12, 0.039 / (i * 2 + 1), p);
        call(at + 0.007, 490 * k, 484 * k, 0.002, 0.37, 0.016 / (i * 2 + 1), p);
      }
    }
  }
}
