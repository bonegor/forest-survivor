// Compare the current production sheet with isolated +/- one-native-pixel legs.
import { createRequire } from 'node:module';
import { mkdirSync,writeFileSync } from 'node:fs';
import { resolve,join } from 'node:path';
const require=createRequire(import.meta.url);
const bundled='C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@napi-rs/canvas';
const {createCanvas}=require(process.env.CANVAS_MODULE||bundled);
globalThis.document={createElement:()=>createCanvas(1,1)};
const {buildSprites,SPR}=await import('../../public/js/engine/sprites.js');
const {candidates}=await import('./candidates.mjs');
const {Game}=await import('../../public/js/game/game.js');
const {HEROES}=await import('../../public/js/data/heroes.js');
const {defaultProfile,metaBonuses}=await import('../../public/js/shared/profile.js');
const {input}=await import('../../public/js/engine/input.js');
const {view}=await import('../../public/js/engine/view.js');
const {mulberry32}=await import('../../public/js/engine/util.js');
const {WALK_ART_MOVE}=await import('../../public/js/data/difficulty.js');
const {packDeltaFrames}=await import('../pack-delta-frames.mjs');
buildSprites();
const id=process.argv[2];
const result=await candidates(id), {variants,current}=result;
const root=resolve(`output/leg-offset-review/${id}`);mkdirSync(root,{recursive:true});
const names=['Back 1 pixel','Current','Forward 1 pixel'];
writeFileSync(join(root,'variants.json'),JSON.stringify(variants.map(v=>({dx:v.dx,body:packDeltaFrames(v.frames)}))));
function canvas(w,h){const c=createCanvas(w,h);c.getContext('2d').imageSmoothingEnabled=false;return c;}
function text(g,s,x,y){g.fillStyle='#eee3ce';g.font='12px sans-serif';g.fillText(s,x,y);}
let x0=current.w,y0=current.h,x1=0,y1=0;
for(const variant of variants)for(const index of current.walk) {
 const f=variant.frames[index];
 for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++)if(f.d[y*f.w+x]>>>24){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);}
}
x0=Math.max(0,x0-3);y0=Math.max(0,y0-3);x1=Math.min(current.w,x1+3);y1=Math.min(current.h,y1+3);
const cw=x1-x0,ch=y1-y0,scale=3,tw=Math.max(126,cw*scale+8),th=ch*scale+28;
for(const flip of [false,true])for(let page=0;page<Math.ceil(current.walk.length/4);page++){
 const c=canvas(tw*3,th*4),g=c.getContext('2d');g.fillStyle='#222e36';g.fillRect(0,0,c.width,c.height);
 for(let row=0;row<4;row++){
  const step=page*4+row,index=current.walk[step%current.walk.length];
  variants.forEach((v,col)=>{const xx=col*tw,yy=row*th; text(g,`${names[col].replace('1 pixel','1px')} / ${step}`,xx+5,yy+16);
   const sx=flip?current.w-x1:x0;
   g.drawImage(v.sprite.frames[index].get(flip),sx,y0,cw,ch,xx+(tw-cw*scale)/2,yy+23,cw*scale,ch*scale);
  });
 }
 writeFileSync(join(root,`walk-${flip?'left':'right'}-${page+1}.png`),c.toBuffer('image/png'));
}
const W=320,H=200,world=canvas(W,H),ctx=world.getContext('2d'),ui=canvas(W,H),uctx=ui.getContext('2d');
Object.assign(view,{canvas:world,ctx,ui,uctx,S:1,W,H,pxW:W,pxH:H,zoom:1});
const originalRandom=Math.random,previousBot=input.bot,live=SPR[id];
const profile=defaultProfile(),profileBefore=JSON.stringify(profile),report={hero:id,sourceHash:result.before,names,variants:variants.map(v=>({dx:v.dx,changed:v.changed,hash:v.hash})),phases:{},clipped:0};
const frameDir=join(root,'motion');mkdirSync(frameDir,{recursive:true});
const walkFps=9.8*Math.max(.6,Math.min(1.6,WALK_ART_MOVE*(HEROES[id].stats.speed||1)))*current.motionRate;
const FPS=walkFps>30?60:30,STRIDE=60/FPS;report.fps=FPS;
const cycle=current.walk.length/walkFps;
const seconds=Math.max(.85,cycle*1.35);
const phases=[{name:'right',x:1,y:0,face:1,seconds},{name:'left',x:-1,y:0,face:-1,seconds},
 {name:'diagonal',x:Math.SQRT1_2,y:-Math.SQRT1_2,face:1,seconds},
 {name:'rest',x:0,y:0,face:1,seconds:.65},
 {name:'combat',x:1,y:0,face:1,seconds,combat:true},
 {name:'crypt',x:-1,y:0,face:-1,seconds:Math.max(1.1,current.attack.length/(current.attackFps||10)+.15),combat:true,manual:true}];
let sample=0;const samples=[];
try{
 for(const phase of phases){
  const games=variants.map(v=>{
   SPR[id]=v.sprite;Math.random=mulberry32(29471);input.bot={x:0,y:0};
   const g=new Game({hero:id,mode:'s15',map:'forest',diff:'easy',meta:metaBonuses(profile),settings:{numbers:false,softFlash:true},crypts:false,move:WALK_ART_MOVE});
   g.spawner.update=()=>{};g.player.devGod=true;g.banners.length=0;g.hints=null;
   if(phase.manual){g.enterCrypt({key:'0,0',depth:1,x:g.player.x,y:g.player.y-40});for(let t=0;t<180&&(!g.inCrypt||g.state!=='play');t++)g.update(1/60);g.enemies.length=0;g.world.entrance=g.world.exit=null;g.banners.length=0;}
   g.syncCam();g.snapCam();g.player.anim=0;g.player.idleAnim=0;g.player.strikeAt=null;g.player.face=phase.face;g.player.aim=phase.face<0?Math.PI:0;
   for(const w of g.player.weapons)w.cd=phase.combat?.35:1000;
   if(phase.combat){const e=g.spawnEnemy('skeleton',g.player.x+phase.face*45,g.player.y,{instant:true,always:true,hpMul:10000,xpMul:0});e.speed=0;g.grid.rebuild(g.enemies,g.player.x,g.player.y);}
   return g;
  });
  const seen=variants.map(()=>new Set()),ticks=Math.ceil(phase.seconds*60),start=sample;
  for(let n=0;n<ticks;n++){
   const board=canvas(tw*3,th),bg=board.getContext('2d');bg.fillStyle='#17202a';bg.fillRect(0,0,board.width,board.height);
   const record=[];
   for(let v=0;v<3;v++){
    SPR[id]=variants[v].sprite;const g=games[v];input.bot={x:phase.x,y:phase.y};
    if(phase.combat)for(const e of g.enemies){e.x=g.player.x+phase.face*45;e.y=g.player.y;}
    if(phase.manual&&n===8){g.mainWeapon().cd=0;g.strike();}
    g.update(1/60);g.placePlayer(g.cam);const index=SPR[id].frames.indexOf(g.player._rect[4]);seen[v].add(index);
    if(n%STRIDE)continue;
    g.draw(ctx);uctx.clearRect(0,0,W,H);g.hud.draw(uctx,W,H,g.clock,1/FPS);ctx.drawImage(ui,0,0);
    const [rx,ry,rw,rh]=g.player._rect;if(rx<0||ry<0||rx+rw>W||ry+rh>H)report.clipped++;
    const sx=phase.face<0?current.w-x1:x0;
    bg.drawImage(world,rx+sx,ry+y0,cw,ch,v*tw+(tw-cw*scale)/2,23,cw*scale,ch*scale);text(bg,names[v]+' / '+phase.name,v*tw+5,16);
    if(n===Math.floor(ticks/4)*2)writeFileSync(join(root,`${phase.name}-${v}-world.png`),world.toBuffer('image/png'));
    record.push({index,time:g.clock,face:g.player.face,rect:[rx,ry,rw,rh]});
   }
   if(n%STRIDE===0){writeFileSync(join(frameDir,`${String(sample).padStart(4,'0')}.png`),board.toBuffer('image/png'));samples.push({frame:sample,phase:phase.name,variants:record});sample++;}
  }
  report.phases[phase.name]={first:start,last:sample-1,seen:seen.map(s=>[...s]),fullWalk:seen.map(s=>current.walk.every(i=>s.has(i)))};
  if(['right','left','diagonal','combat'].includes(phase.name)&&report.phases[phase.name].fullWalk.some(x=>!x))throw Error(`${id} ${phase.name} incomplete gait`);
 }
}finally{SPR[id]=live;Math.random=originalRandom;input.bot=previousBot;}
if(JSON.stringify(profile)!==profileBefore)throw Error('Profile changed');
writeFileSync(join(root,'coverage.json'),JSON.stringify(report,null,2));writeFileSync(join(root,'samples.json'),JSON.stringify(samples));
console.log(`${id}: ${sample} comparison frames, ${report.clipped} clipped. Every walk pose captured in both directions, diagonally and during combat. ${root}`);
