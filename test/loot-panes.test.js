// The parts the loot screens share (game/loot/loot.js's panes, ui/loot-ui.js's widgets): a piece of
// gear reads one way in every pane, as piecePane words it, in the run's shop and inventory and in a
// gamble's reveal (the village's model builds its panes from it too); the header draws a village
// panel's speaker from its options alone, with no run, and counts the purse up; the tab keys step
// one tab; an armed button reads SURE?.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { STALL } from '../public/js/game/stall.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { textCanvas } from '../public/js/engine/font.js';
import { defaultProfile, metaBonuses, MAX_STASH } from '../public/js/shared/profile.js';
import { rollItem, itemName, itemLines, RARITIES, LEGENDARY, POWERS } from '../public/js/shared/items.js';
import { KINDS } from '../public/js/shared/trade.js';
import { piecePane, wornLine, raritySlot, kindName } from '../public/js/game/loot/loot.js';
import { Reveal, panelHead, tabStep, armedLabel } from '../public/js/ui/loot-ui.js';
import { villageLayout } from '../public/js/ui/village-layout.js';

// A Knight's night with no horde of its own, who cannot die (the pattern of test/loot-shop.test.js).
function gameCase(fn) {
  const random = Math.random, bot = input.bot;
  Math.random = mulberry32(61);
  input.bot = { x: 0, y: 0 };
  try {
    const g = new Game({ hero: 'knight', mode: 's15', seed: 4242, meta: metaBonuses(defaultProfile()), settings: { numbers: false }, crypts: false });
    g.spawner.update = () => {};
    g.player.devGod = true;
    return fn(g, g.player, g.loot);
  } finally {
    Math.random = random;
    input.bot = bot;
  }
}
// His shop at the first stall.
function firstShop(g) {
  g.time = STALL.night[0];
  return g.loot.openShop();
}
// A piece of gear for a slot, the same every time for a k.
const piece = (k, slot, o = {}) => rollItem(mulberry32(k), { slot, hero: 'knight', ...o });

test('a piece is named one way: its rarity and slot in title case, a weapon by its fighting style', () => {
  assert.equal(kindName('weapon', 'melee'), 'Melee Weapon');
  assert.equal(kindName('weapon', 'ranged'), 'Ranged Weapon');
  assert.equal(kindName('weapon'), 'Weapon', 'a weapon with no style told');
  assert.deepEqual(KINDS.map((K) => kindName(K.slot, K.id)), [
    'Helm', 'Armor', 'Gloves', 'Boots', 'Amulet', 'Ring', 'Melee Weapon', 'Ranged Weapon', 'Shield',
  ], "the gamble kinds, each by its id");
  const helm = piece(1, 'helm', { minRarity: 3, maxRarity: 3 });
  assert.equal(raritySlot(helm), 'Epic Helm');
  assert.equal(piecePane(helm).sub, 'Epic Helm');
});

test("a legendary's pane shows its power apart, in the legendary ink, and the compare line names the worn piece", () => {
  const it = { ...piece(2, 'ring', { minRarity: LEGENDARY }), identified: true }, power = POWERS[it.power].text;
  const p = piecePane(it, { why: 'No.' });
  assert.deepEqual([p.title, p.color, p.why], [itemName(it), RARITIES[LEGENDARY].color, 'No.']);
  assert.deepEqual(p.power, { text: power, color: RARITIES[LEGENDARY].color });
  assert.ok(!p.lines.some((l) => l.text === power), 'the power is not among its lines');
  assert.equal(p.worn, null, 'nothing to compare unless given');
  const worn = piece(3, 'ring');
  assert.equal(wornLine(worn), `Worn: ${itemName(worn)} · ${itemLines(worn)[0]}`);
  assert.equal(wornLine(undefined), null, 'an empty slot');
});

test("the run's shop and inventory build every piece's pane with piecePane, and its gambles name their kind", () => gameCase((g, p, L) => {
  const v = firstShop(g), it = v.gear[0].item, worn = piece(4, it.slot);
  g.gear[it.slot] = worn;
  const row = L.rows('buy')[0];
  assert.deepEqual(row.pane, piecePane(it, { worn: wornLine(worn), why: row.pane.why }), 'a ware, the piece worn in its slot to compare');
  assert.equal(row.pane.sub, raritySlot(it));
  const cell = L.cells().worn.find((c) => c.ref?.worn === it.slot);
  assert.deepEqual(cell.pane, piecePane(worn, { worn: null }), 'a worn piece: nothing to compare');
  assert.deepEqual(L.sheet({ worn: it.slot }).pane, cell.pane, 'its sheet says the same');
  L.rows('gamble').forEach((r, j) => {
    const K = KINDS[v.kinds[j].k];
    assert.equal(r.title, 'Wrapped ' + kindName(K.slot, K.id));
    assert.equal(r.pane.worn, wornLine(g.gear[K.slot]));
  });
}));

test("a gamble's reveal words the piece as its pane does, and its kind while it is wrapped", () => {
  for (const it of [piece(5, 'weapon', { hero: 'archer', minRarity: 2 }), piece(6, 'weapon', { minRarity: 2 }), piece(7, 'amulet', { minRarity: 2 })]) {
    const r = new Reveal(it, true);
    assert.equal(r.sub, piecePane(it).sub);
    assert.equal(r.wrapped, 'Wrapped ' + kindName(it.slot, it.weaponType));
  }
  assert.equal(new Reveal(piece(5, 'weapon', { hero: 'archer', minRarity: 2 }), true).wrapped, 'Wrapped Ranged Weapon');
});

// What one call draws, as the text canvases it puts down (engine/font.js caches one per text and ink).
function drawn(fn) {
  const ctx = document.createElement('canvas').getContext('2d'), out = [], draw = ctx.drawImage;
  ctx.drawImage = function (img, ...rest) {
    out.push(img);
    return draw.call(this, img, ...rest);
  };
  fn(ctx);
  return out;
}

test("the header draws a village panel's speaker from its options alone, with no run, and counts the purse up", () => {
  const lay = villageLayout(480, 270, false, view.safe, [9]), key = {};
  const kessa = { face: 'i_kessa', name: 'KESSA', words: 'Sit down.', stash: 3, key };
  let images = drawn((ctx) => panelHead(ctx, lay, { ...kessa, purse: 120 }));
  assert.ok(images.includes(textCanvas('KESSA', '#feae34')), 'the name');
  assert.ok(images.includes(textCanvas(`INVENTORY 3/${MAX_STASH}`, '#8b9bb4')), 'the stash, and no belt between runs');
  assert.ok(images.includes(textCanvas('120', '#fee761')), 'the purse');
  images = drawn((ctx) => panelHead(ctx, lay, { ...kessa, purse: 240 }));
  assert.ok(images.includes(textCanvas('140', '#fee761')), 'a sixth of the way to the new sum, kept by the panel');
  images = drawn((ctx) => panelHead(ctx, lay, { face: 'i_nanni', name: 'NANNI', words: '', purse: 0, stash: 0, belt: [1, 3], key: {} }));
  assert.ok(images.includes(textCanvas(`INVENTORY 0/${MAX_STASH} · BELT 1/3`, '#8b9bb4')), 'in a run, the belt beside the stash');
});

test('the tab keys step one tab: the shoulders and PageUp / PageDown anywhere, Left and Right on the tab row', () => {
  const press = (key, onTab) => {
    input.virtual.add(key);
    try {
      return tabStep(onTab);
    } finally {
      input.endFrame();
    }
  };
  assert.deepEqual(['tabR', 'tabL', 'pageDown', 'pageUp'].map((k) => press(k, false)), [1, -1, 1, -1]);
  assert.deepEqual([press('right', false), press('left', false)], [0, 0], 'off the tab row the arrows move the focus');
  assert.deepEqual([press('right', true), press('left', true)], [1, -1]);
  assert.equal(tabStep(true), 0, 'nothing pressed');
});

test('an armed button reads SURE? before its label, or SURE? alone where both do not fit', () => {
  assert.equal(armedLabel('EQUIP', 200), 'SURE? EQUIP');
  assert.equal(armedLabel('BUY · INVENTORY', 40), 'SURE?');
});
