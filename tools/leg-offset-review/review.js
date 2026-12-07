import {buildSprites,buildSprite,SPR} from '/js/engine/sprites.js';
import {GAME_HERO_ART} from '/js/art/field-heroes.js';
import {deltaBuffers} from '/js/art/baked.js';
import {Game} from '/js/game/game.js';
import {HEROES} from '/js/data/heroes.js';
import {defaultProfile,metaBonuses} from '/js/shared/profile.js';
import {WALK_ART_MOVE} from '/js/data/difficulty.js';
import {input} from '/js/engine/input.js';
import {view} from '/js/engine/view.js';
import {mulberry32} from '/js/engine/util.js';
import {HeroShowcase} from '/js/ui/hero-showcase.js';
const $=id=>document.getElementById(id),titles=['Back 1 pixel','Original','Forward 1 pixel'];
buildSprites();
const ids=await fetch('/roster.json').then(r=>r.json());
for(const id of ids)$('hero').add(new Option(HEROES[id].title,id));
const requested=new URLSearchParams(location.search).get('hero');if(ids.includes(requested))$('hero').value=requested;
for(let v=0;v<3;v++)$('views').insertAdjacentHTML('beforeend',`<section class="panel"><h2>${titles[v]}</h2><canvas class="world" id="world${v}" width="320" height="200"></canvas><canvas class="crop" id="crop${v}" width="72" height="72"></canvas><canvas class="selection" id="selection${v}" width="200" height="200"></canvas></section>`);
const worlds=[0,1,2].map(v=>$('world'+v)),contexts=worlds.map(c=>c.getContext('2d')),ui=document.createElement('canvas');ui.width=320;ui.height=200;
Object.assign(view,{canvas:worlds[0],ctx:contexts[0],ui,uctx:ui.getContext('2d'),S:1,W:320,H:200,pxW:320,pxH:200,zoom:1});
let variants=[],games=[],shows=[],action='right',paused=false,time=0,loading=false;
function withSprite(v,fn){const id=$('hero').value,live=SPR[id];SPR[id]=variants[v];try{return fn();}finally{SPR[id]=live;}}
function clearInput(){input.held.clear();input.justDown.clear();input.virtual.clear();input.bot={x:0,y:0};}
async function load(){loading=true;clearInput();const id=$('hero').value;const packed=await fetch(`/evidence/${id}/variants.json`).then(r=>r.json());variants=packed.map(v=>buildSprite(id,{...GAME_HERO_ART[id],gen:()=>deltaBuffers(v.body)}));
 document.querySelectorAll('.panel').forEach((panel,index)=>{panel.style.borderColor='#35444a';panel.querySelector('h2').textContent=titles[index];});
 try{const r=await fetch(`/evidence/${id}/recommendation.json`);const decision=await r.json();$('reason').textContent=`Chosen: ${titles[decision.choice+1]}. ${Array.isArray(decision.reasoning)?decision.reasoning.join(' '):decision.reasoning||''}`;const panel=document.querySelectorAll('.panel')[decision.choice+1];panel.style.borderColor='#cbb477';panel.querySelector('h2').textContent=titles[decision.choice+1]+' · chosen';}catch{$('reason').textContent='Independent review in progress.';}
 reset();loading=false;}
function reset(){clearInput();time=0;const profile=defaultProfile(),settings={numbers:false,softFlash:true},random=Math.random;
 try{games=variants.map((_,v)=>withSprite(v,()=>{Math.random=mulberry32(29471);const g=new Game({hero:$('hero').value,mode:'s15',map:'forest',diff:'easy',settings,meta:metaBonuses(profile),crypts:false,move:WALK_ART_MOVE});g.spawner.update=()=>{};g.player.devGod=true;g.banners.length=0;g.hints=null;
  if($('setting').value==='crypt'){g.enterCrypt({key:'0,0',depth:1,x:g.player.x,y:g.player.y-40});for(let i=0;i<180&&(!g.inCrypt||g.state!=='play');i++)g.update(1/60);g.enemies.length=0;g.banners.length=0;}
  g.syncCam();g.snapCam();g.player.anim=0;g.player.idleAnim=0;g.player.strikeAt=null;const face=action==='left'?-1:1;g.player.face=face;g.player.aim=face<0?Math.PI:0;
  for(const w of g.player.weapons)w.cd=action==='combat'||action==='play'?.3:1000;
  if(action==='combat'||action==='play'){const e=g.spawnEnemy('skeleton',g.player.x+face*45,g.player.y,{instant:true,always:true,hpMul:10000,xpMul:0});e.speed=0;g.grid.rebuild(g.enemies,g.player.x,g.player.y);}return g;}));}finally{Math.random=random;}
 shows=variants.map((_,v)=>withSprite(v,()=>new HeroShowcase($('hero').value,profile,settings)));draw();}
function tick(){time+=1/60;const direction={right:[1,0],left:[-1,0],diagonal:[Math.SQRT1_2,-Math.SQRT1_2],combat:[1,0]}[action]||[0,0];input.bot=action==='play'?null:{x:direction[0],y:direction[1]};
 if(action==='combat'&&$('setting').value==='crypt')input.held.add('KeyX');
 games.forEach((g,v)=>withSprite(v,()=>{if(action==='combat')for(const e of g.enemies){e.x=g.player.x+45;e.y=g.player.y;}g.update(1/60);shows[v].update(1/60);}));input.endFrame();}
function draw(){games.forEach((g,v)=>withSprite(v,()=>{view.canvas=worlds[v];view.ctx=contexts[v];const ctx=contexts[v];ctx.imageSmoothingEnabled=false;g.draw(ctx);view.uctx.clearRect(0,0,320,200);g.hud.draw(view.uctx,320,200,g.clock,1/60);ctx.drawImage(ui,0,0);
 const crop=$('crop'+v).getContext('2d');crop.imageSmoothingEnabled=false;crop.clearRect(0,0,72,72);const [x,y,w,h]=g.player._rect;crop.drawImage(worlds[v],Math.round(x+w/2-36),Math.round(y+h-68),72,72,0,0,72,72);
 const sc=$('selection'+v).getContext('2d');sc.imageSmoothingEnabled=false;sc.clearRect(0,0,200,200);shows[v].draw(sc,{x:0,y:0,w:200,h:200},false,g.settings);
 }));$('status').textContent=`${HEROES[$('hero').value].title} · ${action} · ${time.toFixed(2)} s${paused?' · paused':''}`;}
$('hero').onchange=load;$('setting').onchange=reset;$('reset').onclick=reset;$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause';};$('step').onclick=()=>{paused=true;tick();draw();};
for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>{action=b.dataset.action;reset();};
const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyX','ShiftLeft','ShiftRight']);
addEventListener('keydown',e=>{if(action!=='play'||!keys.has(e.code)||e.ctrlKey||e.altKey||e.metaKey)return;e.preventDefault();if(!input.held.has(e.code))input.justDown.add(e.code);input.held.add(e.code);});addEventListener('keyup',e=>input.held.delete(e.code));addEventListener('blur',()=>input.held.clear());
let last=performance.now(),accumulator=0;function loop(now){if(!loading&&!paused&&games.length){accumulator+=Math.min(.1,(now-last)/1000);while(accumulator>=1/60){tick();accumulator-=1/60;}draw();}last=now;requestAnimationFrame(loop);}
window.legReview={get games(){return games;},get variants(){return variants;},get state(){return {id:$('hero').value,action,time,paused};},advance(seconds=1){paused=true;for(let i=0;i<Math.round(seconds*60);i++)tick();draw();},reset};
await load();requestAnimationFrame(loop);
