// Visible greaves on the eight original Plumed Knight walk cels. At the top
// the tabard covers the thighs. In the last two cels the sword crosses both
// knees. These native x ranges trace the exposed armour around those edges.
const visibleRows = [
  { 41: [35, 39], 42: [35, 39], 43: [34, 39] },
  { 37: [41, 41], 38: [40, 42], 39: [38, 39, 41, 43], 40: [35, 44], 41: [35, 43] },
  { 38: [41, 41], 39: [40, 42], 40: [38, 38, 40, 43], 41: [35, 37, 40, 44],
    42: [34, 37, 42, 46] },
  { 39: [42, 42], 40: [42, 43], 41: [38, 38, 42, 45] },
  { 39: [39, 39], 40: [38, 42], 41: [38, 41] },
  { 40: [37, 39], 41: [36, 41], 42: [34, 41] },
  { 39: [40, 41], 40: [38, 43], 41: [38, 44], 42: [34, 36, 42, 46],
    43: [33, 36, 42, 47], 44: [33, 36, 43, 47], 45: [32, 35, 43, 46] },
  { 39: [43, 43], 40: [41, 44], 41: [35, 35, 39, 45], 42: [33, 37, 42, 45],
    43: [32, 36, 43, 45], 44: [31, 35, 43, 45], 45: [31, 34, 43, 45] },
];

function visibleGreave(step, x, y) {
  if (x < 31 || x > 47 || y < 37 || y > 46) return false;
  const spans = visibleRows[step][y];
  if (!spans) return y >= 42;
  for (let n = 0; n < spans.length; n += 2) {
    if (x >= spans[n] && x <= spans[n + 1]) return true;
  }
  return false;
}

function walkLayers(walk, step) {
  const frame = walk[step], otherStep = (step + 4) % walk.length;
  const other = walk[otherStep], leg = new Uint32Array(frame.d.length);
  const inFront = new Uint8Array(frame.d.length);
  for (let y = 37; y <= 46; y++) {
    for (let x = 30; x <= 48; x++) {
      const i = y * frame.w + x, colour = frame.d[i];
      if (!colour) continue;
      if (visibleGreave(step, x, y)) {
        leg[i] = colour;
      } else {
        inFront[i] = 1;
        // The opposite half-stride reveals the shape behind a sword or hem.
        // Where this step exposes its edge, continue its own lit/shadowed steel.
        if (visibleGreave(otherStep, x, y) && other.d[i]) {
          const left = visibleGreave(step, x - 1, y) && frame.d[i - 1];
          const right = visibleGreave(step, x + 1, y) && frame.d[i + 1];
          leg[i] = left || right || other.d[i];
        }
      }
    }
  }
  return { leg, inFront };
}

// The production moving strike uses these source pixels from the walk and its
// opposite half. Keep any cloth, shield or blade in those samples stationary.
function strikeLeg(walk, step) {
  const frame = walk[step], otherStep = (step + 4) % walk.length;
  const leg = new Uint32Array(frame.d.length);
  for (let y = 40; y <= 46; y++) {
    for (let x = 31; x <= 47; x++) {
      if ((step === 0 && x >= 40) || (step === 4 && x > 42 && y === 40)) continue;
      const opposite = (step === 5 && x >= 42 && y <= 42) ||
        (step >= 6 && x >= 35 && x <= 41 && y <= 45);
      const src = opposite ? otherStep : step;
      if (visibleGreave(src, x, y)) leg[y * frame.w + x] = walk[src].d[y * frame.w + x];
    }
  }
  return leg;
}

// Moving strikes paint the original standing upper pose over the walk with
// this bob and these per-column hems (public/js/art/knight-plumed.js).
const strikeBob = [0, -1, 0, 1, 0, -1, 0, 1];
function strikeInFront(strike, pose, step, x, y) {
  y -= strikeBob[step];
  let hem = pose >= 3 ? 41 : 40;
  if (pose <= 2 && x < 35) hem = 44 - Math.max(0, x - 32);
  if (pose === 0 && x >= 38) hem = x >= 42 && x <= 45 ? 42 : 41;
  if (pose >= 4 && x <= 40) hem = 43;
  return y <= hem && strike.d[y * strike.w + x];
}

function shiftBehindForeground(out, source, leg, dx, inFront) {
  for (let y = 37; y <= 46; y++) {
    for (let x = 30; x <= 48; x++) {
      const i = y * source.w + x;
      if (inFront(x, y, i) || (source.d[i] && !leg[i])) continue;
      out.d[i] = leg[i - dx];
    }
  }
}

export function shiftHeroLegs(frames, sprite, dx) {
  const out = frames.map(frame => ({ ...frame, d: frame.d.slice() }));
  if (!dx) return out;
  if ((dx !== -1 && dx !== 1) || sprite.walk.length !== 8 || frames[0].w !== 80 || frames[0].h !== 64)
    throw new Error('Expected the eight 80×64 Plumed Knight walk cels and a one-pixel leg shift.');
  const walk = sprite.walk.map(index => frames[index]);
  const movingLegs = walk.map((_, step) => strikeLeg(walk, step));
  for (const [step, index] of sprite.walk.entries()) {
    const { leg, inFront } = walkLayers(walk, step);
    shiftBehindForeground(out[index], frames[index], leg, dx, (x, y, i) => inFront[i]);
  }
  const attackCels = [...new Set(sprite.attack)];
  const drawn = new Set();
  for (const [tick, steps] of sprite.attackWalk.entries()) {
    const strikeIndex = sprite.attack[tick], pose = attackCels.indexOf(strikeIndex);
    const strike = frames[strikeIndex];
    for (const [step, index] of steps.entries()) {
      if (drawn.has(index)) continue;
      drawn.add(index);
      shiftBehindForeground(out[index], frames[index], movingLegs[step], dx,
        (x, y) => strikeInFront(strike, pose, step, x, y));
    }
  }
  return out;
}
