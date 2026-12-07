import sheets from '../../assets/hero-legs/index.js';
import {deltaBuffers} from './baked.js';

// The selected, baked leg registrations replace only travelling poses. The
// original sheets retain their idle, standing attacks, portraits and falls.
export function withWalkingLegs(art) {
  const result={...art};
  for(const [id,sheet] of Object.entries(sheets)) {
    const source=art[id];
    let frames;
    result[id]={...source,gen:()=>{
      if(frames)return frames;
      const original=source.gen();
      if(original.length!==sheet.sourceFrameCount)throw Error(`${id}: rebuild its walking-leg sheet`);
      frames=original.slice();
      const revised=deltaBuffers(sheet);
      sheet.indices.forEach((index,n)=>{frames[index]=revised[n];});
      return frames;
    }};
  }
  return result;
}
