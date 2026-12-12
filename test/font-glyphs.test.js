// The pixel fonts draw every character the game's words use: one a face lacks is drawn as its
// nearest glyph (engine/font.js NAME_SWAP), never as '?'. The curly quotes and the minus sign read
// as the plain ones in every face, so the recruits' perks ('cooldowns −8%'), the expansion's
// weapons ('a foe’s distance') and the oaths ('Nanni’s') print whole.
import test from 'node:test';
import assert from 'node:assert/strict';
import { textWidth, textMask, stripMarkup } from '../public/js/engine/font.js';
import { RECRUITS } from '../public/js/expansion/roster.js';
import arcanist from '../public/js/expansion/weapons/arcanist.js';
import wraith from '../public/js/expansion/weapons/wraith.js';
import { OATHS } from '../public/js/data/oaths.js';

const FACES = ['normal', 'bold', 'gothic', 'title', 'heading'];

// Whether two strings are drawn alike in a face, pixel for pixel.
function alike(a, b, font) {
  const A = textMask(a, font), B = textMask(b, font);
  return A.w === B.w && A.h === B.h && A.mask.every((v, i) => v === B.mask[i]);
}

// Every string a value holds, however deep.
function strings(v, out = []) {
  if (typeof v === 'string') out.push(v);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
}

test('the curly quotes and the minus sign are drawn as the plain ones, in every face', () => {
  for (const font of FACES) {
    for (const [fancy, plain] of [['’', "'"], ['‘', "'"], ['“', '"'], ['”', '"'], ['−', '-']]) {
      assert.equal(textWidth(fancy, font), textWidth(plain, font), `${font}: ${fancy}`);
      assert.ok(alike(`a${fancy}b`, `a${plain}b`, font), `${font}: ${fancy} drawn as ${plain}`);
      assert.ok(!alike(fancy, '?', font), `${font}: ${fancy} is not drawn as '?'`);
    }
  }
});

test("the recruits, the Arcanist's and the Wraith's weapons and the oaths have no character drawn as '?'", () => {
  const lines = strings([RECRUITS, arcanist, wraith, OATHS]).map(stripMarkup);
  assert.ok(lines.some((l) => l.includes('’')) && lines.some((l) => l.includes('−')), 'the lines that hold them are read');
  for (const line of lines) {
    const lost = [...line].filter((ch) => ch !== '?' && ch !== '\n' && alike(ch, '?', 'normal'));
    assert.deepEqual(lost, [], line);
  }
  assert.equal(textWidth('Quick Study: cooldowns −8%'), textWidth('Quick Study: cooldowns -8%'));
});
