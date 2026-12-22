// Source-model art shared by the merchant hero and crypt encounter. All pixels
// and clips are packed in the repository; no image generation runs in the game.
import data from '../../assets/heroes-authored/eanasir.js';
import { indexedBuffer, frameSource } from './baked.js';
const idle=data.idle.map(i=>data.frames[i]);
const x=Math.min(...idle.map(f=>f[0])),y=Math.min(...idle.map(f=>f[1]));
const box={x,y,w:Math.max(...idle.map(f=>f[0]+f[2]))-x,h:Math.max(...idle.map(f=>f[1]+f[3]))-y};
let portraitFrames;
export function merchantFallParts() {
 return Object.fromEntries(Object.entries(data.fallLayers).map(([name,packed])=>{
  const [x,y]=packed;
  return [name,{x,y,buf:indexedBuffer(data,packed)}];
 }));
}
export function merchantSoulWalk() {
 return data.soulWalk.map(frame=>indexedBuffer(data,frame,{x:0,y:0,w:data.w,h:data.h}));
}
export const EANASIR_MODEL_ART={
 eanasir:{gen:frameSource(data.frames.length,i=>indexedBuffer(data,data.frames[i],{x:0,y:0,w:data.w,h:data.h})),
  ...Object.fromEntries(['hires','anchorY','below','body','idle','walk','attack','attackWalk','motionRate','idleRate','attackFps','attackRelease','selfBob','outline'].map(k=>[k,data[k]]))},
 eanasir_pose:{gen:()=>portraitFrames??=idle.map(f=>indexedBuffer(data,f,box)),hires:data.hires,outline:false,fps:data.idleFps},
};
