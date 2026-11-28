// Where Nanni's shop and the inventory stand (the loot layer of 27 November 2026; ui/loot-layout.js):
// pure arithmetic, so every size the game is played at is walked here. At each size, with a finger
// and without, and with a phone's insets: every number whole, every rect on the screen inside its
// insets, nothing a press lands on over another, the layout told from the screen inside the insets
// (not from a list of sizes), the small layout's strip three to seven lines high, and the pane of the
// two larger layouts ten lines high.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shopLayout, bagLayout } from '../public/js/ui/loot-layout.js';

const SIZES = [[640, 360], [580, 216], [480, 270], [427, 240], [320, 240], [293, 633], [240, 210]];
const NONE = { left: 0, right: 0, bottom: 0 };
const INSETS = { left: 20, right: 20, bottom: 10 };
// Every case: each size with a finger and without, at no insets; and with the insets at every size
// but 240 x 210 (inset it is 200 wide, under the frame's 240 and the small layout's 228).
const CASES = [];
for (const [W, H] of SIZES) {
  for (const touch of [false, true]) {
    CASES.push({ W, H, touch, safe: NONE });
    if (W !== 240) CASES.push({ W, H, touch, safe: INSETS });
  }
}
const name = (c) => `${c.W}x${c.H}${c.touch ? ' touch' : ''}${c.safe === INSETS ? ' inset' : ''}`;

// The layout the screen inside its insets calls for, as 5.2 defines it.
function modeOf(W, H, safe) {
  const sw = W - safe.left - safe.right, sh = H - safe.bottom;
  return sw >= 400 ? 'wide' : sh >= 400 ? 'tall' : 'small';
}

// Two rects share a pixel (touching edges do not).
const over = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

function assertWhole(rect, what) {
  assert.equal(rect.length, 4, `${what}: a rect`);
  for (const v of rect) assert.ok(Number.isInteger(v), `${what}: ${rect} is in whole pixels`);
  assert.ok(rect[2] > 0 && rect[3] > 0, `${what}: ${rect} has a size`);
}

// Inside the screen less its insets: from safe.left to W - safe.right, from the top to H - safe.bottom.
function assertOnScreen(rect, c, what) {
  const [x, y, w, h] = rect;
  assert.ok(x >= c.safe.left && x + w <= c.W - c.safe.right, `${what}: ${rect} within the safe width`);
  assert.ok(y >= 0 && y + h <= c.H - c.safe.bottom, `${what}: ${rect} within the safe height`);
}

function assertApart(named, what) {
  for (let i = 0; i < named.length; i++) {
    for (let j = i + 1; j < named.length; j++) {
      assert.ok(!over(named[i][1], named[j][1]), `${what}: ${named[i][0]} ${named[i][1]} is over ${named[j][0]} ${named[j][1]}`);
    }
  }
}

test('the shop: whole pixels, on the screen inside its insets, its layout told from the screen inside them', () => {
  for (const c of CASES) {
    const lay = shopLayout(c.W, c.H, c.touch, c.safe), what = name(c);
    assert.equal(lay.mode, modeOf(c.W, c.H, c.safe), `${what}: the layout`);
    const rects = [
      ['panel', lay.panel], ['head', lay.head], ['pane', lay.pane], ['reveal', lay.reveal], ['leave', lay.leave],
      ...lay.tabs.map((r, i) => ['tab' + i, r]), ...lay.rows.map((r, i) => ['row' + i, r]),
      ...lay.hand.map((r, i) => ['hand' + i, r]), ...lay.pack.map((r, i) => ['pack' + i, r]),
    ];
    if (lay.face) rects.push(['face', lay.face]);
    if (lay.primary) rects.push(['primary', lay.primary], ['secondary', lay.secondary]);
    for (const [n, r] of rects) {
      assertWhole(r, `${what} ${n}`);
      assertOnScreen(r, c, `${what} ${n}`);
    }
    assert.ok(Number.isInteger(lay.rowH) && Number.isInteger(lay.cs), `${what}: row height and cell side whole`);
    assert.equal(lay.tabs.length, 4);
    assert.equal(lay.rows.length, 6);
    assert.equal(lay.hand.length, 6);
    assert.equal(lay.pack.length, 6);
  }
});

test('the shop: tabs, rows, the pane and the buttons never stand over one another; nor on SELL the tabs, cells and LEAVE', () => {
  for (const c of CASES) {
    const lay = shopLayout(c.W, c.H, c.touch, c.safe), what = name(c);
    const body = [
      ...lay.tabs.map((r, i) => ['tab' + i, r]), ...lay.rows.map((r, i) => ['row' + i, r]),
      ['pane', lay.pane], ['leave', lay.leave],
    ];
    if (lay.mode === 'small') {
      assert.equal(lay.primary, null, `${what}: no PRIMARY in the small layout`);
      assert.equal(lay.secondary, null, `${what}: no SECONDARY in the small layout`);
    } else {
      assert.ok(lay.primary && lay.secondary, `${what}: PRIMARY and SECONDARY`);
      body.push(['primary', lay.primary], ['secondary', lay.secondary]);
    }
    assertApart(body, what);
    assertApart([
      ...lay.tabs.map((r, i) => ['tab' + i, r]), ...lay.hand.map((r, i) => ['hand' + i, r]),
      ...lay.pack.map((r, i) => ['pack' + i, r]), ['leave', lay.leave],
    ], `${what} SELL`);
  }
});

test("the shop's pane: a strip of three to seven lines in the small layout, ten lines or more in the others", () => {
  for (const c of CASES) {
    const lay = shopLayout(c.W, c.H, c.touch, c.safe), what = name(c);
    if (lay.mode === 'small') {
      assert.ok(lay.pane[3] >= 30 && lay.pane[3] <= 70, `${what}: the strip is ${lay.pane[3]} high`);
      // The reveal takes the rows and the strip together.
      const top = lay.rows[0];
      assert.deepEqual(lay.reveal, [top[0], top[1], top[2], lay.pane[1] + lay.pane[3] - top[1]], `${what}: the reveal`);
      assertOnScreen(lay.leave, c, `${what}: the action bar`);
    } else {
      assert.ok(lay.pane[3] >= 100, `${what}: the pane is ${lay.pane[3]} high`);
      assert.deepEqual(lay.reveal, lay.pane, `${what}: the reveal plays over the pane`);
    }
  }
  assert.equal(shopLayout(240, 210, false, NONE).pane[3], 68, '240 x 210: a strip of 68');
  assert.equal(shopLayout(240, 210, true, NONE).pane[3], 47, '240 x 210 with a finger: a strip of 47');
});

test('the layout is told from the screen inside its insets: 427 x 240 is wide, and inset 20 a side it is small', () => {
  assert.equal(shopLayout(427, 240, false, NONE).mode, 'wide');
  assert.equal(shopLayout(427, 240, false, INSETS).mode, 'small');
  assert.equal(bagLayout(427, 240, false, INSETS, { hand: 3, pack: 6, belt: 2, sealed: 0 }).mode, 'small');
  assert.equal(shopLayout(293, 633, true, NONE).mode, 'tall');
  assert.equal(shopLayout(320, 240, false, NONE).mode, 'small');
});

test("the shop at 480 x 270 and 240 x 210 stands where the hand's arithmetic put it", () => {
  const wide = shopLayout(480, 270, false, NONE);
  assert.deepEqual(wide.panel, [8, 2, 464, 185]);
  assert.deepEqual(wide.rows[0], [14, 58, 232, 18]);
  assert.deepEqual(wide.pane, [250, 58, 216, 108]);
  assert.deepEqual(wide.primary, [14, 169, 150, 14]);
  assert.deepEqual(wide.secondary, [168, 169, 80, 14]);
  assert.deepEqual(wide.leave, [376, 169, 90, 14]);
  assert.deepEqual(wide.hand[0], [18, 70, 20, 20]);
  const small = shopLayout(240, 210, false, NONE);
  assert.deepEqual(small.panel, [2, 2, 236, 208]);
  assert.deepEqual(small.pane, [6, 124, 228, 68]);
  assert.deepEqual(small.leave, [144, 194, 90, 13]);
  const tap = shopLayout(240, 210, true, NONE);
  assert.deepEqual(tap.pane, [6, 142, 228, 47]);
  assert.deepEqual(tap.leave, [144, 191, 90, 16]);
  assert.equal(tap.panel[1] + tap.panel[3], 210, 'its foot at the screen foot');
});

test("the tall shop stands just over the HUD's plates, or down to the screen's foot over them where it cannot", () => {
  const free = shopLayout(293, 633, true, NONE);
  assert.equal(free.panel[3], 389);
  assert.equal(free.panel[1], 633 - 4 - 389, 'without plates: 4 over the foot');
  const clear = shopLayout(293, 633, true, NONE, { y: 518 });
  assert.equal(clear.panel[1], 518 - 4 - 389, 'clear above the plates');
  const low = shopLayout(293, 498, true, NONE, { y: 383 });
  assert.equal(low.panel[3], 389, 'the same height');
  assert.equal(low.panel[1], 498 - 2 - 389, 'too low to stand over them: down to the foot, over them whole');
  // Every other rect keeps its place against the panel's top.
  const dy = low.panel[1] - free.panel[1];
  assert.deepEqual(low.pane, [free.pane[0], free.pane[1] + dy, free.pane[2], free.pane[3]]);
  assert.deepEqual(low.leave, [free.leave[0], free.leave[1] + dy, free.leave[2], free.leave[3]]);
});

test('the inventory: whole pixels, on the screen, no two cells and BACK over one another, eight in hand inside the panel', () => {
  for (const c of CASES) {
    for (const counts of [{ hand: 3, pack: 6, belt: 2, sealed: 0 }, { hand: 8, pack: 6, belt: 3, sealed: 12 }]) {
      const lay = bagLayout(c.W, c.H, c.touch, c.safe, counts), what = `${name(c)} hand ${counts.hand}`;
      assert.equal(lay.mode, modeOf(c.W, c.H, c.safe), `${what}: the layout`);
      const [px, py, pw, ph] = lay.panel;
      const cells = [
        ...lay.hand.map((r, i) => ['hand' + i, r]), ...lay.pack.map((r, i) => ['pack' + i, r]),
        ...lay.belt.map((r, i) => ['belt' + i, r]), ...lay.sealed.map((r, i) => ['sealed' + i, r]),
      ];
      for (const [n, r] of [['panel', lay.panel], ['title', lay.title], ['pane', lay.pane], ['back', lay.back], ...cells]) {
        assertWhole(r, `${what} ${n}`);
        assertOnScreen(r, c, `${what} ${n}`);
      }
      assertApart([...cells, ['back', lay.back], ['pane', lay.pane]], what);
      // IN HAND: as many as it has, eight at most, and in the small layout what stands beside the caption.
      const most = lay.mode === 'small' ? Math.min(8, Math.floor((pw - 44) / 20)) : 8;
      assert.equal(lay.hand.length, Math.min(counts.hand, most), `${what}: the cells in hand`);
      for (const [n, [x, y, w, h]] of cells) {
        assert.ok(x >= px && x + w <= px + pw && y >= py && y + h <= py + ph, `${what}: ${n} inside the panel`);
      }
      assert.equal(lay.pack.length, 6);
      assert.equal(lay.belt.length, counts.belt);
      assert.ok(lay.sealed.length <= counts.sealed);
      assert.equal(lay.more, counts.sealed - lay.sealed.length, `${what}: the sealed finds not shown are counted`);
      assert.equal(lay.cs, lay.pack[0][2]);
    }
  }
});

test('the inventory at the sizes checked by hand', () => {
  const counts = { hand: 3, pack: 6, belt: 2, sealed: 0 };
  assert.equal(bagLayout(240, 210, false, NONE, counts).panel[3], 137);
  assert.equal(bagLayout(293, 633, true, NONE, counts).panel[3], 262);
  assert.equal(bagLayout(480, 270, false, NONE, counts).panel[3], 142);
  assert.equal(bagLayout(580, 216, true, NONE, counts).panel[3], 158);
  assert.deepEqual(bagLayout(240, 210, false, NONE, counts).back, [174, 123, 60, 13]);
});
