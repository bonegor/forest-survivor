import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { buildSprite } from '../../public/js/engine/sprites.js';
import { GAME_HERO_ART } from '../../public/js/art/field-heroes.js';

export const hashFrames = frames => createHash('sha256').update(Buffer.concat(frames.map(f => Buffer.from(f.d.buffer,f.d.byteOffset,f.d.byteLength)))).digest('hex');

export async function candidates(id) {
  const definition = GAME_HERO_ART[id];
  assert.ok(definition, `Unknown hero ${id}`);
  const current = buildSprite(id,definition);
  const frames = current.frames.map(f=>f.buf);
  const before = hashFrames(frames);
  const { shiftHeroLegs } = await import(`./heroes/${id}.mjs`);
  const variants = [];
  for (const dx of [-1,0,1]) {
    const adjusted = shiftHeroLegs(frames,current,dx);
    assert.equal(hashFrames(frames),before,`${id} mutated its source`);
    assert.equal(adjusted.length,frames.length,`${id} frame count`);
    const moving = new Set([...(current.walk||[]),...(current.attackWalk||[]).flat()]);
    if(current.bashFrames) for(const index of [...moving]) if(current.bashFrames[index]!=null) moving.add(current.bashFrames[index]);
    let changed = 0;
    adjusted.forEach((f,i)=>{
      assert.deepEqual([f.w,f.h],[frames[i].w,frames[i].h],`${id} dimensions ${i}`);
      if(dx===0 || !moving.has(i)) assert.deepEqual(f.d,frames[i].d,`${id} changed an unrequested pose ${i}`);
      if(f.d.some((c,p)=>c!==frames[i].d[p])) changed++;
    });
    const sprite = buildSprite(id,{...definition,gen:()=>adjusted});
    variants.push({dx,frames:adjusted,sprite,changed,hash:hashFrames(adjusted)});
  }
  return {id,current,definition,frames,before,variants};
}
