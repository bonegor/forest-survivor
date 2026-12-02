// The original cast was painted over a different stance. Take just its
// billowing cuff, hand and flame. The walking robe, staff and boots can
// then keep following the supporting leg through the cast.
const sleeveEdges = {
  2: [64,59,59,58,55,49,46,45,45,46,47,48,48,50],
  3: [59,58,57,56,49,46,45,45,45,46,47,49,51],
};

export function sorcererCast(rest, cast, phase, step) {
  const out = { ...rest, d: rest.d.slice() };
  // The walking cuff follows the shoulder turn and the two passing steps.
  const side = step == null ? 0 : Math.round(Math.sin(2 * Math.PI * step / 16 - .42));
  const lift = step == null ? 0 : Number(step % 8 >= 3 && step % 8 <= 5);
  if (phase === 4) {
    // Ease the hand and light back toward the sleeve while keeping its seam
    // attached at the elbow. Leave the beard and the skirt on their gait.
    for (let y = 31; y <= 43; y++) {
      const edge = (y < 37 ? 50 : 47) + side, row = (y - lift) * out.w;
      for (let x = edge; x <= 59 + side; x++) {
        const reach = Math.min(2, x - edge);
        out.d[row + x] = rest.d[row + x - reach];
      }
    }
    return out;
  }
  for (let y = 31; y <= 44; y++) {
    const x = (y < 37 ? 50 : y < 42 ? 47 : 49) + side;
    out.d.fill(0, (y - lift) * out.w + x, (y - lift) * out.w + 58 + side);
  }
  const dx = side - (phase === 2 ? 3 : 2);
  for (const [i, left] of sleeveEdges[phase].entries()) {
    const y = 31 + i;
    for (let x = left; x < 71; x++) {
      const ink = cast.d[y * cast.w + x];
      if (ink) out.d[(y - lift) * out.w + x + dx] = ink;
    }
  }
  return out;
}

// Solas braces the staff with his far hand while his near cuff swings out.
// Trace the sleeve and its original orange flame from each release drawing;
// his felt hat, doublet and the boot behind the staff stay on the current leg.
const fireSleeves = {
  2: [60,58,57,55,54,51,48,48,47,47,47,47,51,53],
  3: [57,56,55,54,49,48,47,47,47,47,50,52],
};
export function arcanistCast(rest, cast, phase, step) {
  if (!phase || phase>=5) return rest;
  const dx=step==null ? 0 : Math.round(Math.sin(2*Math.PI*step/16-.42));
  const dy=step==null ? 0 : -Number(step%8>=3 && step%8<=5);
  const out={...rest,d:rest.d.slice()}, w=rest.w;
  for (let y=33;y<=45;y++) {
    const row=(y+dy)*w, left=(y<37 ? 49 : y<=42 ? 47 : 48)+dx;
    for (let x=left;x<59+dx;x++) {
      if (phase===2 || phase===3) out.d[row+x]=0;
      else {
        const offset=Math.min(phase===1 ? 1 : 2,x-left);
        out.d[row+x]=rest.d[row+x+(phase===1 ? offset : -offset)];
      }
    }
  }
  if (fireSleeves[phase]) for (const [i,left] of fireSleeves[phase].entries()) {
    const y=(phase===2 ? 29 : 32)+i;
    for (let x=left;x<=65;x++) {
      const colour=cast.d[y*w+x];
      if (colour) out.d[(y+dy)*w+x+dx]=colour;
    }
  }
  return out;
}
