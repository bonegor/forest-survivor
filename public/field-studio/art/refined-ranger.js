import { fromRows, hexPack } from '../../js/engine/pixels.js';
import { line, place, stamp } from './reforged/rig-pixels.js';

const ink = Object.fromEntries(Object.entries({
  k:'2c2721', d:'46342e', o:'394c39', g:'536c4e', l:'889a70',
  b:'83553c', t:'b6855e', f:'cc906b', h:'e4b48b', n:'d4c29c',
  s:'a9a087', w:'d9ddd0',
}).map(([key,colour])=>[key,hexPack('#'+colour)]));

// The carrying bow crosses the forward thigh at its lower horn. Trace just
// the stave, string and knuckles. The cape, hip and boot stay on this step.
const bowRows = [
  [45,47],[45,46],[45,46],[45,47],[44,48],[44,48],[44,48],[44,48],
  [43,48],[43,48],[43,47],[43,46],[43,46],[43,45],[43,45],[43,44],[43,43],
];

// Bow hand, sleeve and shooting fingers are drawn at the shoulder on the
// current gait. The upper horn keeps its pale nock as the string settles.
const shots = [
  {
    hand:[51,38], stave:[[50,28],[52,30],[54,33],[55,36],[55,39],[53,42],[48,46]], cord:[50,38],
    sleeve:['....kkkkkk......','.ogglttddkkkkk..','ogglgdtffbbtthhk',
      '.kooddkddbbtffdk','..kk......kkkkk.'],
    rear:[29,36,['......khhhk','...kktffhk.','kobbfffdk..','kgtbbkk....','.ogkk......']],
  },
  {
    hand:[50,39], stave:[[51,29],[53,32],[54,35],[54,39],[53,42],[50,45],[47,47]], cord:[51,39],
    sleeve:['...kkkk.........','.oggltdkkkk.....','ogglgbtbbttkkkk.',
      '.koodddbbttfhhd.','..kk....kkbffdk.','...........kkk..'],
    rear:[28,36,['......kthhk','.....ktffk.','..kkbffdk..','kobbtbkk...','klgkbk.....','.kkk.......']],
  },
  {
    hand:[48,41], stave:[[49,32],[51,35],[52,38],[52,41],[50,44],[47,47],[45,49]], cord:[48,41],
    sleeve:['...kk.........','.oggltkk......','oglggbbbk.....','.koobbtfbbkk..',
      '..kk..dbtthhk.','.......kffddk.','........kkk...'],
    rear:[31,38,['....khhk','...ktffk','..obbbk.','kggbkk..','kllok...','.kkk....']],
  },
].map(shot=>({...shot,sleeve:fromRows(shot.sleeve,ink), rear:[shot.rear[0],shot.rear[1],fromRows(shot.rear[2],ink)]}));

export function rangerShot(guard, phase, step) {
  const out={...guard,d:guard.d.slice()};
  const dip=step!=null && (step%8<2 || step%8===7) ? 1 : 0;
  const turn=step==null ? 0 : Math.sin(2*Math.PI*step/16-.72);
  for(const [i,[left,right]] of bowRows.entries()) {
    const y=34+i+dip, shift=Math.round(turn*Math.min(1,Math.max(0,(47-y)/8)));
    for(let x=left+shift;x<=right+shift;x++)out.d[y*out.w+x]=0;
  }
  // At the passing steps a shin can pass behind the last four pixels of
  // the horn. Close that edge from the same leg directly under the horn.
  for(let y=50+dip;y>=47+dip;y--) {
    const x=43, under=(y+1)*out.w+x;
    if(out.d[y*out.w+x-1] && out.d[under])out.d[y*out.w+x]=ink.k;
  }
  if(phase===5) {
    // As the fingers reach the belt, bring back this step's own horn,
    // leather grip and string. The wrist finishes one pixel high and the
    // raised upper limb tilts one pixel ahead of the lower nock.
    for(const [i,[left,right]] of bowRows.entries()) {
      const y=34+i+dip, shift=Math.round(turn*Math.min(1,Math.max(0,(47-y)/8)));
      const lead=i<9 ? 2 : 1;
      for(let x=left+shift;x<=right+shift;x++) {
        const colour=guard.d[y*out.w+x];
        if(colour)out.d[(y-1)*out.w+x+lead]=colour;
      }
    }
    const x=42+Math.round(turn*.5),y=43+dip;
    line(out,[x,y],[x+2,y],ink.b);
    out.d[(y-1)*out.w+x+1]=ink.t;
    return out;
  }
  const shot=shots[phase-2];
  const dx=Math.round(turn), pt=([x,y])=>[x+dx,y+dip];
  const stave=shot.stave.map(pt), cord=pt(shot.cord), hand=pt(shot.hand);
  line(out,stave[0],cord,ink.s);
  line(out,cord,stave.at(-1),ink.s);
  for(let i=1;i<stave.length;i++) {
    const a=stave[i-1], b=stave[i];
    line(out,[a[0]+1,a[1]],[b[0]+1,b[1]],ink.k);
    line(out,a,b,i===1||i===stave.length-1?ink.t:ink.b);
  }
  for(const [x,y] of [stave[0],stave.at(-1)]) {
    out.d[y*out.w+x]=ink.n;
    out.d[y*out.w+x+1]=ink.d;
  }
  stamp(out,shot.sleeve,place(...pt([38,36]),[0,0]));
  const [rx,ry,arm]=shot.rear;
  stamp(out,arm,place(...pt([rx,ry]),[0,0]));
  line(out,hand,[hand[0]+3,hand[1]],ink.f);
  out.d[(hand[1]-1)*out.w+hand[0]+2]=ink.h;
  if(phase===2) {
    const [x,y]=hand;
    line(out,[x+1,y-1],[x+9,y-1],ink.d);
    line(out,[x+1,y],[x+10,y],ink.t);
    line(out,[x+9,y-1],[x+12,y-1],ink.w);
  }
  return out;
}
