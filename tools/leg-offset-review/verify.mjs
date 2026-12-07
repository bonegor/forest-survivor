import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../headless.mjs';
import {SPR} from '../../public/js/engine/sprites.js';
import {candidates,hashFrames} from './candidates.mjs';
const decisions=JSON.parse(readFileSync(new URL('./decisions.json',import.meta.url),'utf8'));
for(const decision of decisions.heroes){
 const {hero:id,choice}=decision;
 const data=await candidates(id),selected=data.variants.find(v=>v.dx===choice),live=SPR[id];
 assert.equal(data.before,decision.sourceHash,`${id}: reviewed source must match the main sheet`);
 assert.equal(selected.hash,decision.selectedHash,`${id}: candidate must match its recorded selection`);
 assert.equal(hashFrames(live.frames.map(f=>f.buf)),selected.hash,`${id}: game must draw the selected animation`);
 for(const key of ['walk','idle','attack','attackWalk','attackStart','attackRelease','attackFps','motionRate','idleRate','anchorY','hires','floating','selfBob','bashFrames'])
  assert.deepEqual(live[key],data.current[key],`${id}: preserved ${key}`);
 for(const index of [...live.idle,...live.attack])assert.deepEqual(live.frames[index].buf.d,data.frames[index].d,`${id}: stationary pose ${index}`);
 console.log(`${id}: ${choice===0?'current':choice<0?'back':'forward'}, runtime pixels and all animation metadata verified`);
}
