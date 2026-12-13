import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { SPR } from '../public/js/engine/sprites.js';
import { packedPalette } from '../public/js/art/palette.js';
import { contract } from '../tools/boss-polish/contracts.mjs';

// These displays share the base king's gameplay, but each has a different
// hand-corrected sweep, travel silhouette and/or stance to preserve.
test('both king variants retain the shipped cel masks including shield corrections', () => {
  assert.equal(contract(SPR.boneking_floating).alpha, '07fcc682403cfa984c47046d47cc53393758dba468d610d0a656e48298d5cbba');
  assert.equal(contract(SPR.boneking_legs).alpha, '6b4be76359abbd1355cd8f8f9ea719cba72dd93b5bfec068f2cce04957252a96');
});

test('boss accents brighten through the strike and settle back during recovery', () => {
  for (const id of ['butcher', 'lich', 'pharaoh', 'frostgiant', 'thornqueen', 'pitlord']) {
    const { frames, poses } = SPR[id];
    const bright = packedPalette()[id === 'butcher' ? 'f' : 'w'];
    const lit = n => {
      const { d } = frames[n].buf;
      // The spark is a cluster of at least two world pixels on the upper body.
      let count = 0;
      for (let i = 0; i < d.length / 2; i++) if (d[i] === bright && ++count >= 8) return true;
      return false;
    };
    for (const n of [...poses.rest, ...poses.travel]) assert.ok(!lit(n), id + ' is calm at rest and in travel');
    for (const [wind, attack] of [['charge', 'dash'], ['summonWind', 'summon'], ['volleyWind', 'volley']]) {
      if (!poses[attack]) continue;
      assert.ok(lit(poses[wind].at(-1)) && lit(poses[attack][0]), id + ' bright across ' + attack + ' release');
      const end = attack === 'dash' ? poses.recover.at(-1) : poses[attack].at(-1);
      assert.ok(!lit(end), id + ' settles after ' + attack);
    }
    for (const action of ['slam', 'nova']) {
      const seq = poses[action];
      if (!seq) continue;
      assert.ok(!lit(seq[0]) && lit(seq[17]) && !lit(seq.at(-1)), id + ' pulse brackets ' + action);
    }
  }
});
