import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import {Game} from '../public/js/game/game.js';
import { ART } from '../public/js/art/defs.js';
import {SPR,buildSprite} from '../public/js/engine/sprites.js';
import {HEROES} from '../public/js/data/heroes.js';
import {input} from '../public/js/engine/input.js';
import {defaultProfile,metaBonuses} from '../public/js/shared/profile.js';
import {bounds,flipX,snapAlpha} from '../public/js/engine/pixels.js';
import data from '../public/assets/heroes-approved/archer.js';
import donor from '../tools/animation-round/baseline/trailblazer.js';
import {unpack} from '../tools/animation-round/build.mjs';
import {WALK_ART_MOVE} from '../public/js/data/difficulty.js';

const RANGER=SPR[HEROES.archer.sprite];
const originalRanger = buildSprite('archer', ART.archer);
const context={globalAlpha:1,drawImage(){}};
const shown=g=>{g.drawPlayer(context,g.cam);return {index:RANGER.frames.indexOf(g.player._rect[4]),flip:g.player._rect[5]};};
function run(fn){
  const previous=input.bot;
  try{
    input.bot={x:0,y:0};
    const g=new Game({hero:'archer',mode:'s15',meta:metaBonuses(defaultProfile()),settings:{},crypts:false,move:WALK_ART_MOVE});
    g.spawner.update=()=>{};g.player.devGod=true;
    fn(g,g.player,g.player.weapons[0]);
  }finally{input.bot=previous;}
}

test('ranger sheets share a foot anchor with no clipped pixels or broken mirrors',()=>{
  const spr=RANGER;
  assert.equal(originalRanger.frames.length,data.frames.length,'all authored idle, walk and attack combinations reach the engine');
  for(const [i,fr] of [...spr.frames, ...originalRanger.frames].entries()){
    const f=fr.buf;
    assert.deepEqual([f.w/(spr.hires||1),f.h/(spr.hires||1)],[80,64]);
    assert.equal(spr.anchorY/(spr.hires||1),56,'source detail keeps the logical foot anchor');
    const b=bounds(f);
    assert.ok(b.x0>0&&b.y0>0&&b.x1<f.w-1&&b.y1<f.h-1,`pose ${i} has transparent safety padding`);
    assert.deepEqual(flipX(flipX(f)).d,f.d);
  }
});

test('V1 Ranger wears Trailblazer’s face and ear through the original idle and walk cycles',()=>{
  const trail = snapAlpha(unpack(donor, donor.frames[0])); // as the game snaps its sheets' alpha
  // The donor coordinates cover the forehead, pointed ear, both irises and jaw.
  const samples = [[39,31],[40,32],[34,33],[35,33],[38,33],[41,33],[38,34],[41,34],[39,35],[40,36]];
  for (const index of [...originalRanger.idle, ...originalRanger.walk]) {
    const frame = originalRanger.frames[index].buf;
    const dy = bounds(frame).y0 - 27;
    for (const [x,y] of samples)
      assert.equal(frame.d[(y+dy)*frame.w+x+1],trail.d[y*trail.w+x],`donor pixel (${x},${y}) in frame ${index}`);
    assert.notEqual(frame.d[(29+dy)*frame.w+40],trail.d[29*trail.w+39],'silver fringe changes color');
  }
});

test('V1 Trail keeps two blue irises through resting, travelling, drawing and moving bow shots',()=>{
  const trail = buildSprite('trailblazer', ART.trailblazer);
  for (const index of [...trail.idle, ...trail.walk, ...trail.attack, ...trail.attackWalk.flat()]) {
    const { w, d } = trail.frames[index].buf;
    const eyes = [];
    for (let y = 31; y <= 36; y++) {
      for (let x = 35; x <= 43; x++) {
        const c = d[y*w+x], red = c & 255, green = c >>> 8 & 255, blue = c >>> 16 & 255;
        if ((c >>> 24) > 220 && blue >= green + 20 && green >= red + 20) eyes.push([x,y]);
      }
    }
    assert.equal(eyes.length, 2, 'two visible irises in pose '+index);
    assert.equal(eyes[0][1], eyes[1][1], 'eyes stay level in pose '+index);
  }
});

test('the approved Ranger uses the indexed Hunter clip and its release frame',()=>{
  const spr=RANGER;
  assert.ok(spr.idle.length>=4);
  assert.deepEqual([spr.walk.length,spr.attack.length,spr.attackRelease,spr.attackFps],[16,5,2,8]);
  assert.equal(spr.attackWalk.length,spr.attack.length);
});

test('the real ranger movement clock plays the complete revised cycle at its authored cadence',()=>run((g,p,w)=>{
  w.cd=1000;input.bot={x:1,y:0};
  for(let i=0;i<60;i++)p.update(1/60);
  p.anim=0;const visited=new Set(),wraps=[];let previous=shown(g).index;
  for(let i=1;i<=120;i++){
    p.update(1/60);const f=shown(g).index;visited.add(f);
    if(f<previous)wraps.push(i/60);previous=f;
  }
  assert.deepEqual([...visited].sort((a,b)=>a-b),RANGER.walk);
  assert.ok(Math.abs(wraps[1]-wraps[0]-data.walk.length/data.walkFps)<1/30);
}));

for(const face of [-1,1])test(`automatic bow shots preserve idle and real projectile timing facing ${face}`,()=>run((g,p,w)=>{
  p.aim=face===1?0:Math.PI;p.face=face;w.cd=.35;
  const target=g.spawnEnemy('skeleton',p.x+face*100,p.y,{instant:true,always:true,hpMul:1000});target.speed=0;
  const poses=new Set();let fired=false;
  for(let i=0;i<65;i++){
    const before=g.projectiles.length;g.update(1/60);
    const s=shown(g);poses.add(s.index);assert.equal(s.flip,face<0);
    if(g.projectiles.length>before&&!fired){
      fired=true;
      assert.ok(RANGER.idle.includes(s.index),'the real shot cannot interrupt idle');
      assert.ok(g.clock>=.35-1/60&&g.clock<=.35+1/60,'art must not delay the existing shot');
      assert.ok(Math.cos(g.projectiles[0].ang)*face>0,'arrow follows the selected facing');
    }
  }
  assert.ok(fired);
  assert.ok([...poses].some(i=>RANGER.idle.includes(i)),'idle between volleys');
  assert.ok([...poses].every(i=>RANGER.idle.includes(i)),'idle throughout every automatic volley');
}));

// The owner, 16 October 2026: the bow fires straight, the way she faces; it seeks no foe.
test('walking while shooting keeps its leg cycle, and a foe behind her neither flips her nor draws the arrow',()=>run((g,p,w)=>{
  input.bot={x:1,y:0};
  for(let i=0;i<40;i++)p.update(1/60);
  p.aim=0;
  const first=shown(g).index;
  assert.ok(RANGER.walk.includes(first));
  p.anim+=1/(1.4*RANGER.motionRate);
  const next=shown(g).index;
  assert.ok(RANGER.walk.includes(next));assert.notEqual(first,next);
  const foe=g.spawnEnemy('slime',p.x-40,p.y,{instant:true,hpMul:10});foe.dormant=true;
  g.grid.rebuild(g.enemies,p.x,p.y);w.cd=0;w.update(0);
  assert.equal(p.face,1);assert.equal(shown(g).flip,false);
  assert.ok(RANGER.walk.includes(shown(g).index),'the release keeps the ordinary walking pose');
  assert.ok(Math.cos(g.projectiles.at(-1).ang)>0,'the arrow flies straight ahead, not at the foe behind');
}));

test('standing, the ranger shoots straight the way she faces, a foe behind her or not',()=>run((g,p,w)=>{
  assert.equal(w.s.amount,2,'two arrows from level 1 (WB-3, 22 November 2026)');
  p.update(1/60);assert.equal(p.moving,false);assert.equal(p.face,1);
  for(const dx of [-40,60]){const foe=g.spawnEnemy('slime',p.x+dx,p.y,{instant:true,hpMul:10});foe.dormant=true;}
  g.grid.rebuild(g.enemies,p.x,p.y);w.cd=0;w.update(0);
  assert.ok(Math.abs(g.projectiles.at(-1).ang)<1e-9,'the first arrow flies straight ahead, not at the nearer foe behind');
  assert.equal(p.face,1,'without turning her');
  assert.equal(shown(g).flip,false);
  assert.ok(RANGER.idle.includes(shown(g).index),'the automatic arrow leaves the hero idle');
  w.update(.07);
  assert.ok(Math.abs(Math.abs(g.projectiles.at(-1).ang)-0.06)<1e-9,'the second fans out just beside it: one volley');
  assert.equal(p.face,1);assert.equal(shown(g).flip,false);
}));

test('standing with nothing to shoot, a wild arrow never turns the ranger',()=>run((g,p,w)=>{
  p.update(1/60);p.aim=-Math.PI/2;p.face=1; // he last walked straight up
  const flips=new Set();
  for(let i=0;i<20*60;i++){g.update(1/60);flips.add(shown(g).flip);}
  assert.ok(w.volley>=15,`the bow kept shooting (${w.volley} volleys)`);
  assert.deepEqual([...flips],[false]);
}));
