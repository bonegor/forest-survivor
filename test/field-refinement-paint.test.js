import test from 'node:test';
import assert from 'node:assert/strict';
import { hexPack, makeBuf } from '../public/js/engine/pixels.js';
import { refineFrame } from '../public/field-studio/art/refinement.js';
import { BASE_SPEED } from '../public/js/game/player.js';
import { HERO_ART } from '../public/js/art/heroes.js';
import { buildSprite } from '../public/js/engine/sprites.js';
import { heroAttackPose, strikeClip } from '../public/js/game/hero-animation.js';
import { proposalSprite } from '../public/field-studio/runtime.js';

test('a shaded hood facing stays on the head when a similar panel is visible below it', () => {
  const frame = makeBuf(26, 23), cloth = hexPack('#635746'), edge = hexPack('#302f39');
  const main = hexPack('#a26e50'), facing = hexPack('#edce98');
  frame.d.fill(cloth);
  for (const [x, y] of [[9, 7], [15, 14]]) {
    for (let dy = -1; dy < 4; dy++) {
      for (let dx = -1; dx < 4; dx++) {
        frame.d[(y + dy) * frame.w + x + dx] = dx >= 0 && dx < 3 && dy >= 0 && dy < 3 ? main : edge;
      }
    }
  }
  const moving = { ...frame, d: frame.d.slice() };
  for (let y = 7; y < 10; y++) moving.d.fill(hexPack('#976b49'), y * frame.w + 9, y * frame.w + 12);
  const paint = { palette: { l: 'edce98' }, patches: [{ x: 9, y: 7, rows: ['lll', '.ll', '..l'] }] };
  const dressed = refineFrame(paint, moving, frame, { head: [9, 7], pose: 'idle' });
  assert.equal(dressed.d[7 * frame.w + 9], facing);
  assert.equal(dressed.d[14 * frame.w + 15], main);
});

test('a turning panel loses its seam gradually as the underlying material changes', () => {
  const idle = makeBuf(12, 12);
  idle.d.fill(hexPack('#303030'));
  const spec = { palette: { a: 'e8e8e8' }, patches: [{ x: 4, y: 4, rows: ['aaa', 'aaa', 'aaa'] }] };
  const amounts = [];
  for (let grey = 48; grey <= 116; grey += 2) {
    const frame = makeBuf(12, 12);
    frame.d.fill((0xff000000 | grey * 0x010101) >>> 0);
    const result = refineFrame(spec, frame, idle, { head: [5, 5], pose: 'idle' });
    amounts.push((result.d[5 * frame.w + 5] & 255) - grey);
  }
  assert.ok(amounts[0] > 150);
  assert.equal(amounts.at(-1), 0);
  for (let i = 1; i < amounts.length; i++) {
    assert.ok(amounts[i - 1] >= amounts[i] && amounts[i - 1] - amounts[i] < 25);
  }
});

test('Maera drives her ash shield and holds a visible blade clear of the legs through every bash', () => {
  const source = buildSprite('sentinel', HERO_ART.sentinel);
  const sprite = proposalSprite('sentinel', 'refined', source);
  const { from } = strikeClip(sprite), ash = hexPack('#37734f'), steel = hexPack('#e2e4d7');
  for (const step of [null, ...sprite.walk.keys()]) {
    const track = step === null ? sprite.attack : sprite.attackWalk.map(row => row[step]);
    const edges = [];
    for (const key of track.slice(from)) {
      const {d,w} = sprite.frames[sprite.bashFrames[key] ?? key].buf;
      let outer = 0, sword = 0;
      for (let i=0; i<d.length; i++) {
        const x=i%w;
        if (d[i] === ash) outer = Math.max(outer, x);
        if (x<34 && i>=41*w && d[i] === steel) sword++;
      }
      assert.ok(sword>=3, 'rear blade below the waist');
      edges.push(outer);
    }
    const guard = edges.at(-1), peak = Math.max(...edges);
    assert.ok(edges[0] > guard && peak >= guard+5);
    assert.ok(edges.indexOf(peak) < edges.length/2, 'contact followed by withdrawal');
  }
});

test('Maera carries a Watchblade cut and an earned shield bash through the same contact and foot phase', () => {
  const sprite = proposalSprite('sentinel','refined',buildSprite('sentinel',HERO_ART.sentinel));
  const clip = strikeClip(sprite), player = {strikeAt:0, strikeAng:0, face:1};
  const game = {inCrypt:{}, clock:clip.delay, player};
  for (const step of [null, ...sprite.walk.keys()]) {
    player.walking = step !== null;
    const track = player.walking ? sprite.attackWalk.map(row => row[step]) : sprite.attack;
    const contact = track[clip.hit], bash = sprite.bashFrames[contact];
    assert.notEqual(bash, undefined);
    player.shieldBash = false;
    assert.equal(heroAttackPose(game,sprite,step).frame, sprite.frames[contact]);
    player.shieldBash = true;
    assert.equal(heroAttackPose(game,sprite,step).frame, sprite.frames[bash]);
    assert.notDeepEqual(sprite.frames[contact].buf.d, sprite.frames[bash].buf.d);
    assert.equal(sprite.bashFrames[track.at(-1)], undefined, 'both recover to the same guard');
  }
});

test('Paladin and Praetorian cut down past the shield and withdraw low on every supporting foot', () => {
  for (const [id, tipHex] of [['paladin', '#f5bd59'], ['praetorian', '#d8e0dc']]) {
    const sprite = proposalSprite(id, 'refined', buildSprite(id, HERO_ART[id]));
    const { from } = strikeClip(sprite), tip = hexPack(tipHex);
    for (const step of [null, ...sprite.walk.keys()]) {
      const points = [];
      for (let phase = from; phase < sprite.attack.length - 1; phase++) {
        const index = step === null ? sprite.attack[phase] : sprite.attackWalk[phase][step];
        const frame = sprite.frames[index].buf;
        const at = frame.d.lastIndexOf(tip);
        assert.notEqual(at, -1, id + ' sword point is visible at phase ' + phase);
        points.push({ x: at % frame.w, y: Math.floor(at / frame.w) });
      }
      const opening = points.slice(0, 4), start = opening[0], followThrough = opening.at(-1);
      assert.ok(opening.slice(1).every((p, i) => p.y > opening[i].y), id + ' blade descends immediately');
      assert.ok(followThrough.y - start.y >= 17, id + ' cuts from above the shield towards the knee');
      assert.ok(Math.max(...opening.map(p => p.x)) - start.x >= 5, id + ' clears the outside shield rim');
      assert.ok(points.slice(4).every(p => p.x <= followThrough.x && p.y >= followThrough.y - 4),
        id + ' blade comes inward beneath the shield on recovery');
    }
  }
});

test('Paladin and Praetorian carry their blade finish through contact and back to the resting point', () => {
  for (const [id, pointColour, tip, edge] of [
    ['paladin','#f5bd59',[22,51],[[23,51],[23,49],[25,47],[26,46],[24,49]]],
    ['praetorian','#d8e0dc',[55,53],[[56,52],[50,50],[46,49],[54,52],[53,52]]],
  ]) {
    const sprite = proposalSprite(id, 'refined', buildSprite(id, HERO_ART[id]));
    const guard = sprite.frames[sprite.idle[0]].buf;
    const steel = new Set(edge.map(([x,y]) => guard.d[y*guard.w+x]));
    const {from} = strikeClip(sprite), glint = hexPack(pointColour);
    for (const step of [null, ...sprite.walk.keys()]) {
      const clip = step === null ? sprite.attack : sprite.attackWalk.map(row => row[step]);
      for (let phase = from; phase < clip.length-1; phase++) {
        const {d,w} = sprite.frames[clip[phase]].buf, at = d.lastIndexOf(glint);
        const x = at % w, y = Math.floor(at / w);
        assert.ok(d.some((c,i) => steel.has(c) && Math.hypot(i%w-x,Math.floor(i/w)-y) <= 9),
          id+' keeps the carried blade face alongside the swinging point');
        if (phase === clip.length-2) {
          assert.ok(Math.hypot(x-tip[0],y-tip[1]) < 3, id+' retracts into the current guard');
        }
      }
    }
  }
});

test('the abandoned staff heads and crossbow stock finish on the ground inside the sheet', () => {
  for (const id of ['arcanist','gravebinder','boltguard']) {
    const {fall}=proposalSprite(id,'refined',buildSprite(id,HERO_ART[id]));
    const gear=fall.frames.at(-1), [left,top,right,bottom]=gear.box;
    assert.ok(left>0 && right<gear.w, id+' keeps the full weapon');
    assert.ok(right-left>=(bottom-top)*2, id+' settles along the ground');
    assert.equal(bottom-1,fall.anchorY, id+' rests on the floor');
    assert.deepEqual(fall.frames[fall.frameAt(8)].buf.d,gear.buf.d);
  }
});
test('Garran drives the cutting edge down past the shield before drawing it back', () => {
  const sprite = proposalSprite('footman','refined',buildSprite('footman',HERO_ART.footman));
  const white = hexPack('#e5e4e8');
  for(const step of [null,...sprite.walk.keys()]) {
    const tips = [];
    for(let beat=strikeClip(sprite).from; beat < sprite.attack.length-1; beat++) {
      const frame = sprite.frames[step==null ? sprite.attack[beat] : sprite.attackWalk[beat][step]].buf;
      let right=-1, height=0;
      for(let i=0;i<frame.d.length;i++) if(frame.d[i]===white && i%frame.w>=right) {
        right=i%frame.w; height=Math.floor(i/frame.w);
      }
      assert.ok(right>40,'blade edge clears the shoulder');
      tips.push([right,height]);
    }
    const [high,across,low]=tips;
    assert.ok(across[0]-high[0]>=6 && across[1]-high[1]>=7,'the opening edge goes out and down');
    assert.ok(low[1]-across[1]>=8 && low[1]-high[1]>=17,'the blade crosses the shield on the slash');
    assert.ok(tips.at(-1)[0] < low[0]-6,'the sword hand retracts before guard');
  }
});

test('the Knight swings in front of his face without marking the plume or the air behind him', () => {
  const sprite = proposalSprite('knight','refined',buildSprite('knight',HERO_ART.knight));
  const { from } = strikeClip(sprite);
  for (const step of [null, ...sprite.walk.keys()]) {
    const guard = sprite.frames[step == null ? sprite.idle[0] : sprite.walk[step]].buf;
    const swings = step == null ? sprite.attack : sprite.attackWalk.map(row => row[step]);
    for (const key of swings.slice(from, -1)) {
      const {d,w} = sprite.frames[key].buf;
      for (let y=18; y<32; y++) {
        const row = y*w;
        assert.deepEqual(d.subarray(row+21,row+34),guard.d.subarray(row+21,row+34));
      }
    }
  }
});

test('the carried Knight and Praetorian blades project beyond the kit throughout the gait', () => {
  const spine = hexPack('#506171'), facet = hexPack('#667887');
  for (const [id,rim] of [['knight',49],['praetorian',48]]) {
    const sprite = proposalSprite(id,'refined',buildSprite(id,HERO_ART[id]));
    for (const key of new Set([...sprite.idle,...sprite.walk])) {
      const {d,w} = sprite.frames[key].buf;
      const outside = (colour,reach) => d.some((pixel,i)=>pixel===colour && i%w>=rim+reach);
      assert.ok(outside(spine,4),id+' keeps a tapered point outside the shield');
      assert.ok(outside(facet,1),id+' carries the darker blade face with it');
    }
    assert.equal(sprite.attack.at(-1),sprite.idle[0]);
    assert.deepEqual(sprite.attackWalk.at(-1),sprite.walk);
  }
});

test('the Templar longsword rolls down from its point and rests alongside the heater', () => {
  const {fall} = proposalSprite('templar','refined',buildSprite('templar',HERO_ART.templar));
  const blade = frame => {
    let left=frame.w, right=-1, top=frame.h, bottom=-1;
    for (let y=0; y<frame.h; y++) for (let x=0; x<frame.w/2; x++) {
      if (frame.d[y*frame.w+x]>>>24<128) continue;
      left=Math.min(left,x); right=Math.max(right,x); top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    return {width:right-left+1,height:bottom-top+1,bottom};
  };
  const landed = blade(fall.frames.at(-1).buf);
  assert.ok(landed.width >= 2*landed.height,'the released sword lies along the ground');
  assert.equal(landed.bottom,fall.anchorY);
  assert.deepEqual(fall.frames[fall.frameAt(5)].buf.d,fall.frames.at(-1).buf.d);
});
test('Aurelia cuts down and forward, then lifts the blade back inside the outgoing arc', () => {
  const sprite = proposalSprite('seraph', 'refined', buildSprite('seraph', HERO_ART.seraph));
  const { from } = strikeClip(sprite);
  const steel = new Set(['#a1b1bd', '#dae2df', '#67788b', '#394355'].map(c => hexPack(c)));
  for (const step of [null, ...sprite.walk.keys()]) {
    const edge = [];
    for (let phase = from; phase < sprite.attack.length - 1; phase++) {
      const index = step === null ? sprite.attack[phase] : sprite.attackWalk[phase][step];
      const { w, h, d } = sprite.frames[index].buf;
      // Beyond the breastplate, the sword is the only exposed steel. Read the
      // height of its leading edge from the native art as it turns with the hand.
      let right = -1, totalY = 0, count = 0;
      for (let x = w - 1; x >= w / 2 + 11 && right < 0; x--) {
        for (let y = 0; y < h; y++) {
          if (!steel.has(d[y * w + x])) continue;
          right = x;
          totalY += y;
          count++;
        }
      }
      assert.ok(count > 0, 'sword edge remains visible at phase ' + phase);
      edge.push({ x: right, y: totalY / count });
    }
    const cut = edge.slice(0, 4), reach = Math.max(...cut.map(p => p.x));
    assert.ok(cut.slice(1).every((p, i) => p.y > cut[i].y), 'opening drives the sword downward');
    assert.ok(cut[3].y - cut[0].y >= 18 && reach - cut[0].x >= 4, 'blade passes out into the target');
    assert.ok(edge.slice(5).every(p => p.x <= reach - 6), 'recovery stays close to the body');
  }
});

test('Ylva, Aurelia and Ea-nāṣir enter the fall in their exact registered guard', () => {
  for (const id of ['berserker','seraph','eanasir']) {
    const sprite = proposalSprite(id, 'refined', buildSprite(id, HERO_ART[id]));
    const guard = sprite.frames[sprite.idle[0]].buf;
    const first = sprite.fall.frames[sprite.fall.frameAt(0)].buf;
    const dx = (first.w - guard.w) / 2, dy = sprite.fall.anchorY - sprite.anchorY;
    for (let y=0; y<guard.h; y++) {
      const start = (y+dy)*first.w+dx;
      assert.deepEqual(first.d.subarray(start,start+guard.w), guard.d.subarray(y*guard.w,(y+1)*guard.w), id);
    }
  }
});

test('Aurelia lands on her back with the feathers tucked against her body', () => {
  const { fall } = proposalSprite('seraph','refined',buildSprite('seraph',HERO_ART.seraph));
  const skinAndLeather = new Set(['503441','823f37','dfa688','f4c6a3','d95a76'].map(x=>hexPack('#'+x)));
  const feather = new Set(['40354f','705382','9d8eb4','d9c6d6','f3ebdf'].map(x=>hexPack('#'+x)));
  for (const time of [1.32,1.48,1.65,1.80]) {
    const {w,d} = fall.frames[fall.frameAt(time)].buf;
    const lowRow = ink => Math.floor(d.findLastIndex(c=>ink.has(c))/w);
    assert.ok(lowRow(feather) >= 0, 'folded feathers remain visible');
    // At most a one-texel fold between her back and the ground line.
    assert.ok(lowRow(feather) <= lowRow(skinAndLeather) + 1);
    assert.ok(lowRow(skinAndLeather) >= fall.anchorY - 3);
  }
});

test('both ends of Eldrin’s and Bramwyn’s staffs settle before the soul departs', () => {
  for (const id of ['mage','druid']) {
    const {fall} = proposalSprite(id,'refined',buildSprite(id,HERO_ART[id]));
    const staff = fall.frames.at(-1).buf, floor = fall.anchorY-1;
    const contact = [];
    for(let x=0; x<staff.w; x++) if(staff.d[floor*staff.w+x]) contact.push(x);
    assert.ok(contact.at(-1)-contact[0] >= 22, id+' supports the butt and crown on the ground');
    assert.ok(contact[0] > 0 && contact.at(-1) < staff.w-1);
    const planted = fall.frames[fall.frameAt(fall.wisp.release-.15)].buf;
    for(let i=0; i<staff.d.length; i++) {
      if(staff.d[i]) assert.equal(planted.d[i],staff.d[i],id+' grounded before the soul appears');
    }
  }
});

test('lifting the Paladin sword removes its low gold point at every walking phase', () => {
  const sprite = proposalSprite('paladin', 'refined', buildSprite('paladin', HERO_ART.paladin));
  const { from } = strikeClip(sprite);
  for (const index of sprite.attackWalk[from]) {
    const { w, d } = sprite.frames[index].buf;
    for (let y = 50; y <= 53; y++) {
      for (let x = 20; x <= 24; x++) {
        const c = d[y * w + x];
        const gold = (c & 255) > 195 && (c >>> 8 & 255) > 100 && (c >>> 16 & 255) < 65;
        assert.ok(!(c >>> 24 && gold), 'carried blade left a detached point at ' + x + ', ' + y);
      }
    }
  }
});

test('the Knight plants each heel through the loaded half of his refined walk', () => {
  const sprite = proposalSprite('knight', 'refined', buildSprite('knight', HERO_ART.knight));
  const distancePerPose = BASE_SPEED / (7 * 1.4 * sprite.motionRate);
  const soles = sprite.walk.map(index => {
    const { d, w } = sprite.frames[index].buf;
    const floor = (sprite.anchorY - 1) * w;
    const heels = [];
    for (let x = 1; x < w; x++) {
      if (d[floor + x] >>> 24 > 90 && d[floor + x - 1] >>> 24 <= 90) heels.push(x);
    }
    return heels;
  });
  for (const contact of [0, 4]) {
    assert.equal(soles[contact].length, 2, 'heel strike overlaps the opposite toe-off');
    const planted = [soles[contact].at(-1)];
    for (let step = 1; step < 4; step++) {
      assert.equal(soles[contact + step].length, 1, 'the returning boot clears the ground');
      planted.push(soles[contact + step][0] + step * distancePerPose);
    }
    assert.ok(Math.max(...planted) - Math.min(...planted) < 1, 'the loaded heel stays within one world pixel');
  }
});

function* strikesAndGuards(id) {
  const sprite = proposalSprite(id, 'refined', buildSprite(id, HERO_ART[id]));
  for (const step of [null, ...sprite.walk.keys()]) {
    const guard = sprite.frames[step === null ? sprite.idle[0] : sprite.walk[step]].buf;
    for (let phase = strikeClip(sprite).from; phase < sprite.attack.length; phase++) {
      const index = step === null ? sprite.attack[phase] : sprite.attackWalk[phase][step];
      yield { frame: sprite.frames[index].buf, guard, step, gaitLength: sprite.walk.length };
    }
  }
}

test('Eldrin keeps his robe hem, staff foot and supporting boot through the cast', () => {
  for (const {frame,guard} of strikesAndGuards('mage')) {
    assert.deepEqual(frame.d.subarray(46 * frame.w), guard.d.subarray(46 * guard.w));
  }
});

test('Bramwyn casts from the same cloak and feet as the current gait', () => {
  for (const {frame,guard} of strikesAndGuards('druid')) {
    for (let y = 37; y < 56; y++) {
      const start = y * frame.w + 24, end = y * frame.w + (y < 44 ? 38 : 51);
      assert.deepEqual(frame.d.subarray(start, end), guard.d.subarray(start, end));
    }
  }
});

test('Bramwyn’s casting fingers travel with his hood on the passing steps', () => {
  const sprite = proposalSprite('druid', 'refined', buildSprite('druid', HERO_ART.druid));
  const hood = hexPack('#324530'), finger = hexPack('#dfb38a');
  function reach(index) {
    const ink = sprite.frames[index].buf.d;
    const hoodAt = ink.indexOf(hood), fingerAt = ink.indexOf(finger);
    assert.ok(hoodAt >= 0 && fingerAt >= 0);
    return fingerAt - hoodAt;
  }
  const release = strikeClip(sprite).hit;
  for (const phase of [release, release + 1]) {
    const standing = reach(sprite.attack[phase]);
    for (const index of sprite.attackWalk[phase]) assert.equal(reach(index), standing);
  }
});

test('Lyra keeps her belt and hip under the drawing arm throughout every release', () => {
  for (const {frame,guard} of strikesAndGuards('archer')) {
    for (let y = 45; y < 52; y++) {
      const start = y * frame.w + 28, end = y * frame.w + 42;
      assert.deepEqual(frame.d.subarray(start, end), guard.d.subarray(start, end));
    }
    assert.deepEqual(frame.d.subarray(52 * frame.w), guard.d.subarray(52 * guard.w));
  }
});

test('Ea-nāṣir keeps carrying his copper through the manual lash', () => {
  for (const {frame,guard,step,gaitLength} of strikesAndGuards('eanasir')) {
    const turn = 2 * Math.PI * (step ?? 0) / gaitLength;
    const dx = Number(step !== null && Math.sin(turn) > .65);
    const dy = Number(step !== null && Math.cos(2 * turn) < -.35);
    for (let y = 30 + dy; y <= 34 + dy; y++) {
      const start = y * frame.w + 44 + dx;
      assert.deepEqual(frame.d.subarray(start, start + 8), guard.d.subarray(start, start + 8));
    }
  }
});

test('Ea-nāṣir flicks a short visible hook past the ingot on contact and reels it back', () => {
  const sprite = proposalSprite('eanasir', 'refined', buildSprite('eanasir', HERO_ART.eanasir));
  const { hit } = strikeClip(sprite);
  for (const step of [null, ...sprite.walk.keys()]) {
    const guard = sprite.frames[step === null ? sprite.idle[0] : sprite.walk[step]];
    const clip = step === null ? sprite.attack : sprite.attackWalk.map(row => row[step]);
    const frames = clip.slice(hit).map(i => sprite.frames[i]);
    const reach = frames.map(frame => frame.box[2] - guard.box[2]);
    assert.ok(reach[0] >= 3 && reach[0] <= 5, 'contact clears the fixed ingot');
    assert.ok(reach.every((n, i) => i === 0 || n <= reach[i - 1]), 'the cord gathers');
    assert.equal(reach.at(-1), 0);

    // At least one column outside the body crosses the curved tip twice,
    // with daylight between the rising end and the low strand.
    const { d, w, h } = frames[0].buf;
    let openHook = false;
    for (let x = guard.box[2]; x < frames[0].box[2]; x++) {
      let spans = 0;
      for (let y = 1; y < h; y++) {
        if (d[y*w+x] && !d[(y-1)*w+x]) spans++;
      }
      if (spans >= 2) openHook = true;
    }
    assert.ok(openHook, 'the leather hook has an open contour');
  }
});

test('the eye stays inside the face through every hover, stride and strike', () => {
  for (const [id, eye, neighbour, down] of [
    ['rogue','#a9e3ce','#58998d',false], ['trailblazer','#38363b','#5c827c',false],
    ['wraith','#463b50','#d2baba',true], ['sentinel','#464640',null,false],
  ]) {
    const sprite = proposalSprite(id, 'refined', buildSprite(id,HERO_ART[id]));
    for (const index of new Set([...sprite.idle, ...sprite.walk, ...sprite.attack, ...sprite.attackWalk.flat()])) {
      const {d,w} = sprite.frames[index].buf, iris = d.indexOf(hexPack(eye));
      assert.ok(iris >= 0, id+' missing eye');
      if (neighbour) assert.equal(d[iris+(down?w:1)], hexPack(neighbour), id+' face registration');
      else assert.ok(d[iris-1]>>>24 && d[iris+1]>>>24, 'visor frames the Sentinel eye');
    }
  }
});

test('Sylva’s bow rolls from its lower horn onto the ground and stays there', () => {
  const fall = proposalSprite('trailblazer','refined',buildSprite('trailblazer',HERO_ART.trailblazer)).fall;
  const bowTop = t => {
    const {d,w} = fall.frames[fall.frameAt(t)].buf;
    return Math.floor(d.findIndex((c,i) => i%w>=50 && c>>>24>96)/w);
  };
  assert.ok(bowTop(1.035) < bowTop(1.15));
  assert.ok(bowTop(1.15) < bowTop(1.38));
  assert.ok(bowTop(1.38) >= fall.anchorY-5);
  assert.equal(bowTop(1.38), bowTop(5));
});

test('resting guards breathe around planted feet and a registered face', () => {
  for (const [id, eyeX, eyeY] of [['knight', 42, 25], ['berserker', 24, 16], ['eanasir', 42, 20]]) {
    const sprite = proposalSprite(id, 'refined', buildSprite(id, HERO_ART[id]));
    const poses = sprite.idle.map(i => sprite.frames[i].buf), rest = poses[0];
    let movement = 0;
    for (const [step, pose] of poses.entries()) {
      for (let y = eyeY - 3; y <= eyeY; y++) {
        const at = y * pose.w + eyeX - 3;
        assert.deepEqual(pose.d.subarray(at, at + 6), rest.d.subarray(at, at + 6), id + ' eye registration');
      }
      const prev = poses[(step + poses.length - 1) % poses.length];
      movement += pose.d.some((c, i) => c !== prev.d[i]);
    }
    assert.ok(movement >= poses.length / 2, id + ' hands and equipment continue to breathe');
  }
});

// Count opaque islands so a pivoting staff's leaves, ferrule and lantern
// cannot break off when a diagonal bond rounds to a pair of screen pixels.
function solidIslands({ d, w, h }, minSize = 1) {
  const pending = d.map(c => c >>> 24 > 90 ? 1 : 0);
  let count = 0;
  for (let i = 0; i < pending.length; i++) {
    if (!pending[i]) continue;
    pending[i] = 0;
    const queue = [i];
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const at = queue[cursor], x = at % w, y = Math.floor(at / w);
      for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) {
        for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
          const neighbour = yy * w + xx;
          if (!pending[neighbour]) continue;
          pending[neighbour] = 0;
          queue.push(neighbour);
        }
      }
    }
    if (queue.length >= minSize) count++;
  }
  return count;
}

test('Ylva carries both axe pommels through every step and moving recovery', () => {
  const s = proposalSprite('berserker','refined',buildSprite('berserker',HERO_ART.berserker));
  for (const index of new Set([...s.walk, ...s.attackWalk.flat()])) {
    assert.equal(solidIslands(s.frames[index].buf), 1, 'rear axe stays attached on frame ' + index);
  }
});

test('Vesper releases two complete knives and lowers both blades onto the floor', () => {
  const s = proposalSprite('wraith','refined',buildSprite('wraith',HERO_ART.wraith)), fall = s.fall;
  for (const key of s.idle) assert.equal(solidIslands(s.frames[key].buf), 1);
  for (let i = 0; i <= fall.frameAt(1.7); i++) {
    const frame = fall.frames[i].buf;
    assert.equal(solidIslands(frame), solidIslands(frame,10), 'the cuff stays on the sleeve at ' + i);
  }
  const remains = fall.frames.at(-1), [left,top,right,bottom] = remains.box;
  assert.equal(solidIslands(remains.buf,10), 2);
  assert.ok(right-left > 32 && bottom-top <= 6 && bottom === fall.anchorY+1);
});

test('turning a staff through a complete gait keeps its fittings attached', () => {
  for (const id of ['mage', 'druid', 'thornkeeper', 'gravebinder', 'arcanist']) {
    const source = buildSprite(id, HERO_ART[id]), sprite = proposalSprite(id, 'refined', source);
    for (const index of sprite.walk) {
      assert.ok(solidIslands(sprite.frames[index].buf) <= solidIslands(source.frames[index].buf),
        id + ' staff at gait frame ' + index);
    }
  }
});

test('Rowan carries the complete lantern and willow leaves through the return stroke', () => {
  const source = buildSprite('thornkeeper', HERO_ART.thornkeeper);
  const sprite = proposalSprite('thornkeeper', 'refined', source);
  const returning = 3;
  for (const index of [sprite.attack[returning], ...sprite.attackWalk[returning]]) {
    const frame = sprite.frames[index].buf;
    assert.equal(solidIslands(frame), 1, 'the folding leaves stay attached to the staff');
    const leftLeaves = [23, 24, 25].map(y => frame.d[y * frame.w + 49] >>> 24);
    assert.ok(leftLeaves.every(alpha => alpha > 90), 'the leaf cluster is still painted beside the lantern');
  }
  const landed = sprite.fall.frames.at(-1);
  const [left, top, right, bottom] = landed.box;
  assert.ok(right - left >= 32 && bottom - top <= 11, 'the full staff lies across the ground');
  assert.ok(right < landed.w && bottom === sprite.fall.anchorY + 1, 'the crown fits inside the grounded pose');
});

test('the casting hand leaves the Necromancer’s book and the Arcanist’s braced staff on their supporting leg', () => {
  for (const id of ['necromancer','arcanist']) {
    const [left,top,right,bottom] = id==='necromancer' ? [42,35,51,46] : [25,19,42,55];
    for (const {frame,guard} of strikesAndGuards(id)) {
      for (let y=top;y<=bottom;y++) for (let x=left;x<=right;x++) {
        const i=y*guard.w+x;
        if (guard.d[i]) assert.equal(frame.d[i],guard.d[i],id+' carried equipment at '+x+','+y);
      }
    }
  }
});

test('the Gravebinder turns the butt of the staff across her robe and keeps both boots attached', () => {
  const id='gravebinder', sprite=proposalSprite(id,'refined',buildSprite(id,HERO_ART[id]));
  for (const step of [null,...sprite.walk.keys()]) {
    const track=step===null ? sprite.attack : sprite.attackWalk.map(row=>row[step]);
    for (const index of track.slice(1,-1)) {
      assert.equal(solidIslands(sprite.frames[index].buf),1,'shaft, grip and both boots remain joined');
    }
    const {d,w}=sprite.frames[track[strikeClip(sprite).hit]].buf;
    let ferrule=0;
    for (let y=44;y<=51;y++) for (let x=34;x<=42;x++) {
      if (d[y*w+x]===hexPack('#946c53')) ferrule++;
    }
    assert.ok(ferrule>=2,'the lower staff extends behind the hand at release, gait '+step);
  }
});
