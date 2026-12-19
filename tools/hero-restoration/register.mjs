// Sprite coordinates are measured from the original foot line and centre
// column. These points are between the eyes on frame idle[0] of the *source*.
// Keep the original artists' breathing, lean and follow-through. A rigid
// registration on the whole helmet (or face and hair) follows it in motion.
export const EYES = {
  knight: [2, -23],
  archer: [1, -22],
  mage: [4, -27],
  rogue: [13, -24],
  necromancer: [5, -25],
  paladin: [0, -25],
  druid: [3, -22],
  berserker: [1, -23],
  witchhunter: [0, -23],
  footman: [6, -26],
  marksman: [4, -22],
  templar: [2, -24],
  trailblazer: [0, -22],
  thornkeeper: [0, -26],
  wraith: [9, -23],
  gravebinder: [2, -27],
  arcanist: [5, -25],
  praetorian: [0, -23],
  seraph: [3, -25],
  boltguard: [3, -22],
  swordbearer: [1, -25],
  sentinel: [2, -25],
  eanasir: [0, -37],
};

export function colourCost(a, b) {
  if (a === b) return 0;
  if (!a || !b) return 1;
  const r = Math.abs((a & 255) - (b & 255));
  const g = Math.abs(((a >> 8) & 255) - ((b >> 8) & 255));
  const blue = Math.abs(((a >> 16) & 255) - ((b >> 16) & 255));
  return Math.min(1, (r + 2 * g + blue) / 360);
}

export function register(id, source, anchor) {
  const [x, y] = EYES[id],
    points = [];
  for (let j = -5; j <= 3; j++)
    for (let i = -5; i <= 3; i++) {
      const off = (y + anchor + j) * source.w + source.w / 2 + x + i;
      const c = source.d[off];
      if (c >>> 24 > 126) points.push([off, c, Math.abs(i) < 3 && Math.abs(j) < 2 ? 3 : 1]);
    }
  const weights = points.reduce((sum, p) => sum + p[2], 0);
  return (frame) => {
    let best = Infinity,
      at;
    for (let dy = -9; dy <= 9; dy++)
      for (let dx = -10; dx <= 10; dx++) {
        const shift = dx + frame.w * dy;
        let error = (Math.abs(dx) + Math.abs(dy)) * 0.012;
        for (const [off, c, weight] of points) {
          error += colourCost(c, frame.d[off + shift]) * weight;
          if (error >= best) break;
        }
        if (error < best) {
          best = error;
          at = { x: x + dx, y: y + dy, error: error / weights };
        }
      }
    return at;
  };
}
