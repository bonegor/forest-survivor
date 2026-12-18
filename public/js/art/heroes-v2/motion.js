// Distances, not elapsed time, drive a walk. Contacts 0 and 8 are opposite
// feet. Nine supporting intervals then seven returning intervals per boot.
export const STEPS = 16;
export const BREATHS = 16;
const tau = 2 * Math.PI;
const round = Math.round;
const r = (n, k) => round(n * k);

function leg(hero, near, step, bounce, kneeDrop) {
  const phase = (step + (near ? 0 : 8)) % STEPS;
  const side = near ? -1 : 1;
  const armour = hero.dress === 'plate', heavy = armour || hero.dress === 'stone';
  const agile = hero.quiver || hero.fur;
  let travel = 0, lift = 0, toe = 0, knee = 1;
  if (step < 0) travel = (hero.stance || 3) * side;
  else if (phase <= 9) {
    // The toe briefly supports the last part of the transfer.
    travel = (4.5 - phase) * hero.stride / STEPS;
    toe = phase === 9 ? 1 : phase === 0 ? -1 : 0;
    knee = phase < 4 ? (heavy ? 1.15 : 1.6) : .45;
  } else {
    const t = (phase - 9) / 7;
    // Recovery starts heel-first, then the knee leads the swing.
    const curve = Math.sin(t * Math.PI);
    // A heel comes up under the rear hip before the foot swings.
    // In plate the ankle travels lower and the knee leads for longer.
    const sweep = t + curve * (agile ? -.065 : heavy ? .025 : -.02);
    travel = -4.5 * hero.stride / STEPS * Math.cos(sweep * Math.PI);
    lift = Math.max(1, round(hero.lift * curve * (heavy ? .87 : 1.27 - .52 * t)));
    knee = 1 + (heavy ? 3.1 : hero.lift - 1) * curve;
    toe = phase < (agile ? 13 : 12) ? 1 : phase > 14 ? -1 : 0;
  }
  const hip = [side * 2 + (step < 0 ? 0 : 1), -11 + bounce + kneeDrop];
  const ankle = [round(travel + side), -3 - lift];
  const joint = [round(hip[0] * .56 + ankle[0] * .44 + knee),
    round((hip[1] + ankle[1]) / 2) - (phase > 10 && phase < 15 && step >= 0 ? 1 : 0)];
  if (kneeDrop) {
    ankle[0] -= near ? kneeDrop : 0;
    joint[1] += near ? round(kneeDrop / 2) : -round(kneeDrop / 2);
    joint[0] += near ? 0 : round(kneeDrop / 2);
  }
  return { hip, ankle, joint, toe, near };
}

// Combat owns the release frame. A manual strike can begin at contact,
// while the plinth can play the whole anticipation from the start.
function strike(clip, frame) {
  if (frame < 0) return { prep: 0, hit: 0, follow: 0, flight: -1 };
  const n = frame - clip.attackRelease;
  const at = n / Math.max(1, clip.attack.length - clip.attackRelease);
  return {
    prep: n < 0 ? Math.sin(Math.PI * .72 * (frame + 1) / clip.attackRelease) : 0,
    hit: n < 0 ? 0 : Math.cos(at * Math.PI / 2) ** 2,
    follow: n < 0 ? 0 : Math.sin(at * Math.PI) ** 2,
    flight: n,
  };
}

export function pose(id, hero, clip, { idle = 0, step = -1, attack = -1, bash, knee = 0, aim = 0 } = {}) {
  const { prep, hit, follow, flight } = strike(clip, attack);
  const walking = step >= 0;
  const phase = tau * (walking ? step / STEPS : idle / BREATHS);
  // The foot reaches forward at 0/8. Arms and shoulder turn follow
  // the plant by one pose, without changing travel or strike timing.
  const swing = walking ? Math.cos(phase - tau / STEPS) : 0;
  const wave = round(Math.sin(phase - .45));
  const lean = walking ? hero.lean : 0;
  const breath = knee ? 0 : round(-.7 * Math.sin(phase));
  const bounce = hero.floating ? round(1.7 * Math.cos(phase)) - 1
    : walking ? round((hero.dress === 'plate' ? .74 : .92) * Math.cos(2 * phase - 1)) : 0;
  const base = bounce + knee;
  const y = base + (walking ? 0 : breath) + r(.7, follow);
  const pitch = aim * Math.PI / 4 * hit;
  const x = lean + r(2 * Math.cos(pitch), hit) - r(1.4, prep) + r(.7, knee);
  const arms = (1 - Math.max(hit, prep)) * swing;
  return { id, hero, step, idle, walking, phase, swing, wave, arms, x, y, base, knee, breath,
    blink: !walking && (idle === 12 || knee > 0),
    near: leg(hero, true, step, bounce, knee), far: leg(hero, false, step, bounce, knee),
    prep, hit, follow, flight, bash, pitch };
}
