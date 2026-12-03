import test from 'node:test';import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import {Frame,buildSprite,PALETTE_CSS,colorIndex,SPR} from '../public/js/engine/sprites.js';
import {pack,hexPack} from '../public/js/engine/pixels.js';
import {OUTLINE} from '../public/js/art/palette.js';
import {Game,DEATH_PUSH} from '../public/js/game/game.js';
import {mulberry32} from '../public/js/engine/util.js';
import {defaultProfile,metaBonuses} from '../public/js/shared/profile.js';
test('unregistered opaque source shades produce byte-palette debris without altering sprite colours',()=>{
 const colour=pack(217,102,41),f=new Frame({w:1,h:1,d:Uint32Array.of(colour)});assert.equal(f.pixels.length,3);assert.ok(f.pixels[2]>=0&&f.pixels[2]<256);assert.equal(f.buf.d[0],colour);
});
test('exact palette colours remain exact, while alpha, outline and custom rim stay out of debris',()=>{
 const red=hexPack('#e43b44'),rim=pack(3,11,27),f=new Frame({w:4,h:1,d:Uint32Array.of(red,0,OUTLINE,rim),rim});assert.deepEqual(f.pixels,[0,0,colorIndex('r')]);
});
test('registering an exact shade later supersedes the cached nearest debris match',()=>{
 if(PALETTE_CSS.length>=256)return;const c=hexPack('#d96b31');new Frame({w:1,h:1,d:Uint32Array.of(c)}).pixels;
 buildSprite('debris-only-test',{outline:false,palette:{'#d96b31':'#d96b31'},gen:()=>[{w:1,h:1,d:Uint32Array.of(c)}]});
 const f=new Frame({w:1,h:1,d:Uint32Array.of(c)});assert.equal(PALETTE_CSS[f.pixels[2]],'#d96b31');
});
test('dense boss death fragments originate inside the visible world body in both facings',()=>{
 const g=new Game({hero:'knight',mode:'s15',meta:metaBonuses(defaultProfile()),settings:{numbers:false}}),e=g.spawnEnemy('butcher',100,100,{instant:true,always:true}),fr=SPR.butcher.frames[0];e.sleeping=true;e.life=0;e.wob=0;e.spawnT=0;
 const old=Math.random;Math.random=()=>.1;try{for(const face of[-1,1]){e.face=face;const emitted=[];g.particles.emit=(...args)=>emitted.push(args);g.particles.burst=()=>{};g.deathFx(e,fr);assert.ok(emitted.length>100,'source shading now yields silhouette fragments');const b=e.body();for(const[x,y,z]of emitted){const sourceX=e.x+(x-e.x)/.2,sourceY=e.y-z+1;assert.ok(sourceX>=b[0]-1&&sourceX<=b[2]+1&&sourceY>=b[1]-1&&sourceY<=b[3]+1,'source-density conversion keeps debris at the visible body');}}}finally{Math.random=old;}
});

// The pieces fly along the killing blow (game.js DEATH_PUSH, the review of 22 November 2026): each
// as fast as it ever was plus the same push the blow's way, harder for an overkill and a crit, its
// kind's burst within a spread of that way; and not a roll of the dice more or less, with a way or
// without.
test('a death throws its pieces along the killing blow, harder for an overkill and a crit, with the same dice', () => {
  const g = new Game({ hero: 'knight', mode: 's15', meta: metaBonuses(defaultProfile()), settings: { numbers: false } });
  const e = g.spawnEnemy('skeleton', 100, 100, { instant: true }), fr = e.spr.frames[0];
  e.face = 1;
  const run = (o) => {
    const emitted = [], bursts = [];
    let rolls = 0;
    g.particles.emit = (...a) => emitted.push(a);
    g.particles.burst = (...a) => bursts.push(a);
    const seeded = mulberry32(9), old = Math.random;
    Math.random = () => (rolls++, seeded());
    try {
      g.deathFx(e, fr, e.spr, o);
    } finally {
      Math.random = old;
    }
    return { emitted, bursts, rolls };
  };
  e.killOver = 0;
  e.killCrit = false;
  const still = run(undefined);
  e.killOver = 2;
  e.killCrit = true;
  const blown = run({ kx: 3, ky: 0 });
  assert.ok(still.emitted.length > 10);
  assert.equal(blown.emitted.length, still.emitted.length, 'as many pieces');
  assert.equal(blown.rolls, still.rolls, 'as many rolls');
  const push = DEATH_PUSH.base * Math.min(DEATH_PUSH.max, DEATH_PUSH.min + DEATH_PUSH.over * 2) * DEATH_PUSH.crit;
  for (let i = 0; i < still.emitted.length; i++) {
    const [x0, y0, z0, vx0, vy0] = still.emitted[i], [x1, y1, z1, vx1, vy1] = blown.emitted[i];
    assert.deepEqual([x1, y1, z1], [x0, y0, z0], 'from the same place');
    assert.ok(Math.abs(vx1 - vx0 - push) < 1e-9, `thrown ${push} px/s the blow's way`);
    assert.ok(Math.abs(vy1 - vy0) < 1e-9, 'and not across it');
  }
  assert.equal(blown.bursts[0][9].angle, 0, "the kind's burst the blow's way");
  assert.equal(still.bursts[0][9].angle, undefined, 'a death with no way bursts all round');
});
