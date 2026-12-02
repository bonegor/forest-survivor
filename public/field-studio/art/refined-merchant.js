// The far arm cradles the fixed copper ingot. Only the near hand operates the
// leather lash. This small plate is the bare chest beneath the carried coil,
// traced from the same native statue used for its idle and walking poses.
import { hexPack } from '../../js/engine/pixels.js';
import { line } from './reforged/rig-pixels.js';

const ink = Object.fromEntries(Object.entries({
  k:'302b27', t:'c7ac92', T:'dbc4aa', s:'cfb59a', S:'ad9178', B:'b89c82',
  leather:'49332e', wrap:'b78c63', edge:'9e7151',
}).map(([key, hex]) => [key, hexPack('#'+hex)]));
const chest = [
  '.....----', '.....--k', '....--k.s', '....--k.T', '....--ktT',
  '....--kt.TTTs', '...---ktTTTTs', '...----.TTTsssss', '...----ttTssssss',
  '...----ttssss', '...----ktsss', '....---kTTTT', '...----TTTTT',
  '..-----TTTTT', '.-----.TTTT', '.-----kTTTT', '.-----kTTT', '..----kT',
];

// The first playable pose is contact. The wrist passes under the ingot and
// snaps a short hook into the empty space beside it. The tip rolls down one
// beat later, then folds inward as the forearm draws back across the waist.
const keys = [
  null,
  { elbow:[28,32], hand:[28,28], handle:[[-2,-2],[2,2]], cord:[[-2,-2],[-6,-3],[-9,-1],[-8,3],[-5,4]] },
  { elbow:[34,38], hand:[47,39], handle:[[-3,1],[2,1]], cord:[[2,1],[4,2],[7,2],[9,0],[9,-2],[8,-3]] },
  { elbow:[35,39], hand:[46,40], handle:[[-3,0],[2,0]], cord:[[2,0],[5,2],[8,4],[9,3],[9,0],[8,-1]] },
  { elbow:[33,38], hand:[43,39], handle:[[-3,1],[2,0]], cord:[[2,0],[6,1],[9,3],[9,5],[7,6],[5,4]] },
  { elbow:[31,35], hand:[38,35], handle:[[-3,2],[1,-1]], cord:[[1,-1],[-1,2],[-4,4],[-6,7],[-4,8],[-2,6],[0,3]] },
];

function stoneArm(out, from, to) {
  const perpendicular = Math.abs(to[0]-from[0]) > Math.abs(to[1]-from[1]) ? [0,1] : [1,0];
  for (const [off, key] of [[-2,'k'],[-1,'B'],[0,'t'],[1,'S'],[2,'k']]) {
    const dx=perpendicular[0]*off, dy=perpendicular[1]*off;
    line(out, [from[0]+dx,from[1]+dy], [to[0]+dx,to[1]+dy], ink[key]);
  }
}

// A one-texel sampling hole falls inside the copper rim and another at the
// foot of the last wool pleat. Carry their own surface colours across the
// holes as the ingot and hem move separately. The open whip loops remain.
function mendSurface(frame, x, y) {
  const i = y*frame.w+x, d = frame.d, w = frame.w;
  if (!d[i] && d[i-1] && d[i+1] && d[i-w] && d[i+w]) d[i] = d[i-w];
}

export function merchantSurfaces(frame) {
  for (let y=37; y<=38; y++) for (let x=49; x<=50; x++) mendSurface(frame,x,y);
  for (let y=53; y<=55; y++) for (let x=45; x<=46; x++) mendSurface(frame,x,y);
  return frame;
}

export function merchantFallSurfaces(pieces) {
  // Before rotation the rim lands at (49,37) and the cut skirt at (45,54).
  // At the hem the foot supplies the bottom outline in the assembled guard.
  for (const [part,x,y] of [[pieces.copper,49,37],[pieces.skirt,45,54]]) {
    const {buf} = part, i=(y-part.y)*buf.w+x-part.x;
    buf.d[i] = buf.d[i-buf.w];
  }
  return pieces;
}

export function merchantWhipFrame(source, {phase, step}, paint) {
  const pose=step==null?'idle':'walk', guard=source.gen()[source[pose][step??0]], key=keys[phase];
  if (!key) return merchantSurfaces(paint(guard,pose));
  const t=2*Math.PI*(step??0)/source.walk.length;
  const dx=Number(step!=null && Math.sin(t)>.65), dy=Number(step!=null && Math.cos(2*t)<-.35);
  const out={...guard,d:guard.d.slice()};
  for (const [y,row] of chest.entries()) for(let x=0;x<row.length;x++) {
    const c=row[x];
    if(c!=='.')out.d[(27+y+dy)*out.w+25+x+dx]=c==='-'?0:ink[c];
  }
  const shoulder=[32+dx,29+dy], elbow=[key.elbow[0]+dx,key.elbow[1]+dy];
  const hand=[key.hand[0]+dx,key.hand[1]+dy];
  const at=([x,y])=>[hand[0]+x,hand[1]+y];
  stoneArm(out,shoulder,elbow);
  stoneArm(out,elbow,hand);
  line(out,[shoulder[0]-1,shoulder[1]], [shoulder[0],shoulder[1]+2],ink.T);
  const [butt,tip]=key.handle.map(at);
  if (key.cord) {
    const cord=key.cord.map(at);
    for(let i=1;i<cord.length;i++) {
      const a=cord[i-1], b=cord[i];
      line(out,[a[0],a[1]+1],[b[0],b[1]+1],ink.leather);
      line(out,a,b,ink.edge);
    }
  }
  line(out,[butt[0],butt[1]+1],[tip[0],tip[1]+1],ink.leather);
  line(out,butt,tip,ink.wrap);
  const [x,y]=hand;
  line(out,[x-2,y-1],[x,y-1],ink.T);
  line(out,[x-1,y],[x+1,y],ink.t);
  line(out,[x,y+1],[x+1,y+1],ink.S);
  return merchantSurfaces(paint(out,pose));
}
