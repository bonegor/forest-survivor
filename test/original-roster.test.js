// Reference from the pre-redraw roster in da770746, in order within
// each hero: body, portrait, fall, spirit. Each cell starts with w and h.
// Deliberately request frames out of order before reading the whole sheet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { ART, GAME_ART } from '../public/js/art/defs.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { buildSprite } from '../public/js/engine/sprites.js';

const original = {
  knight: '3355cfcf46168136f1abafa278dc9a4d008195d0b301c64270e4ce1ff7873cdc',
  archer: 'f676c9556100a4f247ca14e50e7cac6a161f5072806bd4037a790c574ccde72c',
  mage: '4c075fe397bad70d7f1a7b3f5bdf4f0d22020d5987a8caa4f18e40ad2040e93e',
  rogue: 'b69c7913aaca08b93b5a0e2dacf34738f166451bfb2a65118d15a1773fcea120',
  necromancer: '846b1ac0145609c28134b8efdeb33343be9b5e2eb8f8cea256143caff7b18c52',
  paladin: '6fcfcb420ff1d82b46cb1c02720be564fcd4452edd4677e04dec74224d741c44',
  druid: '1169669c5a1bcd23cd068a510a4b31d19d7b4e9a97168b61a22099caf27b6a17',
  berserker: '50194a5cac829698e811af94bc202f310b848d7b554c0d54538780f30f24aebd',
  witchhunter: '59774ddbd2ec335f3cb015a56ac1845f45c33648039785fd8f2365ff17f209ae',
  footman: '439553143fb2ba0d43f36abafcf7103810f540f35554190d24d768c5b65ba6b2',
  marksman: '26c7482c73e873a446a679feb7fd5c976c88eacd1a66320f67658886fed22730',
  templar: '833d77fb180ad4b52ac0f6f4116237bacaccd15747f44cd3c57197bdace7b00c',
  trailblazer: '0310396280a025f27a58a8454e5d26f7b3c01279d6c623fcc3c97ce70a880e19',
  thornkeeper: '907039ae7aaf6ab3c50e416071733c79fd186dc32652a0c9b65e9b02e5b70efb',
  wraith: '91407e87213eccc9af5261db7c6efb69d58b79212b67f0266fe83bb480d47631',
  gravebinder: '9f1797da0a3428e9315599d1251725df2a8c277d732e7d88ae1ff131a9a5d5ba',
  arcanist: '569279ea01a0570449a02f838bd9b53cc44c36ac2f36204de6011eb98abd7411',
  praetorian: '74761f37136cbd239f5355ff2283fff2d8cf6205509e174b2c94e7c9012f5974',
  seraph: '3ab30df6d3f350700e587f30ee625e288498710994398eee334733665760e94e',
  boltguard: '14888938b8002dece06c88953f5938ebd20413e3d21a7fb22d31d118b3143065',
  swordbearer: 'dcdadd83e91f279c0151b2792391cf19c7c1f786541cc1670bf86112ecbbfe6b',
  sentinel: '4a3590c920e798e280cf3f7ee61c5c2966d786d251cf63dc6fb47060db673abf',
  eanasir: '5ad729eb9811dba1ac1c5a30252d18f3103d70aeff0660aa603687796cb41e65'
};

test('the original roster preserves every cell, including the first frame after a random seek', () => {
  assert.deepEqual(Object.keys(original).sort(), [...HERO_ORDER].sort());
  for (const id of HERO_ORDER) {
    // Only the Footman's in-game thrust is offset. Hash his unshifted
    // source here and check the exact displacement in field-adoption.
    const hero = buildSprite(id, id === 'footman' ? ART[id] : GAME_ART[id]);
    const pose = buildSprite(id + '_pose', GAME_ART[id + '_pose']);
    const hash = createHash('sha256');
    for (const sheet of [hero, pose, hero.fall, hero.fall?.wisp]) {
      if (!sheet?.frames) continue;
      const { frames } = sheet;
      for (const i of [frames.length - 1, 16, 15, 32, 1, 0]) {
        if (i < frames.length) assert.ok(frames[i].buf.d.length);
      }
      for (const { buf } of frames) {
        hash.update(new Uint32Array([buf.w, buf.h]));
        hash.update(buf.d);
      }
    }
    assert.equal(hash.digest('hex'), original[id], id);
  }
});

test('the Sentinel charge light stays on the shield through every walk, strike and bash', () => {
  const sprite = buildSprite('sentinel', GAME_ART.sentinel);
  const shield = [0xff80ceb3, 0xff6da65b, 0xff4f7337];
  for (const [i, { buf }] of sprite.frames.entries()) {
    assert.ok(buf.bashLight, 'missing light at ' + i);
    const [x, y] = buf.bashLight;
    assert.ok(shield.includes(buf.d[y * buf.w + x]), 'light lost the shield at ' + i);
  }
});
