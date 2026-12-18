// Pitch a shot in the plane of the room. Keep the elbow below the
// shoulder on a low shot and let the forward hand rise beside the
// cheek on a high shot. The near forearm remains in front of the coat.
const round = Math.round;
const polar = (x, y, angle) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (u, v = 0) => [x + round(c * u - s * v), y + round(s * u + c * v)];
};

export function aimHands(a, [rear, front]) {
  const { x, y, pitch, hero } = a;
  const c = Math.cos(pitch), s = Math.sin(pitch);
  const u = Math.max(0, -s), d = Math.max(0, s);
  if (hero.kit === 'bolts') {
    // When the stock turns over the shoulder, the guard rises in
    // front of it. The supporting glove stays on the same rail.
    const trigger = [rear[0] + round(14 * u + 6 * d), rear[1] - round(5 * d)];
    return [trigger, polar(...trigger, pitch * .80)(10)];
  }

  if (hero.kit === 'bow') {
    // On release, the drawing hand flicks down or up at the collar.
    rear[0] -= round(u * 3);
    rear[1] -= round(s * 2);
    return [rear, [x + Math.max(round((front[0] - x) * c), u ? 14 : 6),
      Math.min(-9, front[1] + round(9 * d - 13 * u))]];
  }

  // A throwing knife needs clearance under the wrist. The Sorcerer's
  // open palm instead carries a flame above the fingers.
  if (hero.focus === 'flame') return [[rear[0] - round(6 * d),
    Math.min(-7, rear[1] + round(10 * d - 11 * u))], front];
  return [rear, [x + Math.max(round((front[0] - x) * c), u ? 13 : 7),
    Math.min(-15, front[1] + round(3 * d - 11 * u))]];
}

export function raisedBow({ path, stamp, line }, a, front) {
  const trail = a.id === 'trailblazer';
  const at = polar(...front, a.pitch * .86);
  const span = trail ? 11 : 12;
  const top = at(-3, -span), bottom = at(-3, span);
  path([top, at(a.flight === 0 ? -2 : -3), bottom], 'Z');
  const limb = [top, at(-3, 2 - span), at(0, -7), at(2, -4), front,
    at(2, 4), at(0, 7), at(-3, span - 2), bottom];
  path(limb, 'k', 3);
  path(limb, trail ? 'b' : 'H', 2);
  path(limb, trail ? 'd' : 'C');
  for (const [x, y] of [top, bottom]) stamp(x - 1, y - 1, trail ? ['Cz', 'dB'] : ['Cz', 'DC']);
  for (const t of [-6, 6]) {
    const [x, y] = at(0, t);
    stamp(x, y - 1, trail ? ['y8', '.B'] : ['DC', '.D']);
  }
  line(...at(0, -3), ...at(0, 3), 'b', 2);
}

function rail(a, rear) {
  const at = polar(...rear, a.pitch * .80);
  // Foreshorten the stock toward the feet. The loaded poses are
  // shared with the level shot once the weapon comes back to rest.
  const len = (a.id === 'boltguard' ? 19 : a.id === 'marksman' ? 18 : 17) - round(Math.max(0, Math.sin(a.pitch)) * 7);
  return { at, len };
}

// Sample the same raised hand / rail that paints the release frame.
// The flame is above the palm. A bolt clears the end of the rail.
export function verticalGrip(a, hands) {
  const [rear, front] = aimHands(a, hands);
  if (a.hero.kit === 'bolts') {
    const { at, len } = rail(a, rear);
    return at(len, -2);
  }
  if (a.hero.focus === 'flame') return [rear[0] + 1, rear[1] - 4];
  return front;
}

export function raisedCrossbow({ line, path, stamp }, a, rear) {
  const crank = a.id === 'boltguard', light = a.id === 'marksman';
  const { at, len } = rail(a, rear);
  const height = crank ? 8 : light ? 6 : 7;
  const top = at(len - 4, -2 - height), bottom = at(len - 4, height - 2);
  path([top, at(len - (a.flight ? 7 : 4), -2), bottom], 'Z');
  const limb = [top, at(len - 1, -1 - height), at(len + 1, -4),
    at(len + 1, 0), at(len - 1, height - 3), bottom];
  path(limb, 'k', 3);
  path(limb, crank ? 'N' : light ? 'n' : 'H', crank ? 3 : 2);
  path(limb, crank || light ? 'G' : 'C');
  for (const [x, y] of [top, bottom]) stamp(x - 1, y - 1, light ? ['Nr', 'NR'] : ['DC', 'HD']);
  const butt = a.pitch > 0 ? -3 : -6;
  const stock = [at(butt, -3), at(0, -2), at(len, -2)];
  path(stock, 'k', 4);
  path(stock, crank ? 'n' : 'b', 3);
  path(stock, crank ? 'g' : 'B');
  line(...at(butt, -5), ...at(butt, -1), 'H', 2);
  line(...at(2, -4), ...at(len, -4), 'n');
  const [tx, ty] = at(len, -2);
  stamp(tx - 1, ty - 1, ['Nggg', 'nNNn', '.Kn']);
  const [x, y] = at(4, -2);
  if (crank) stamp(x - 2, y - 2, ['.Ggg', 'G787N', 'g8G8N', 'N787n', '.nnn']);
  else stamp(x - 1, y - 1, ['.88', '878', '66']);
}
