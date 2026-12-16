// Where Nanni's shop, the inventory and the village's panels stand (ui/loot-layout.js,
// ui/village-layout.js): pure arithmetic, so every size the game is played at is walked here. At
// each size, with a finger and without, and with a phone's insets: every number whole, every rect
// on the screen inside its insets, nothing a press lands on over another, the layout told from the
// screen inside the insets (not from a list of sizes), the small layout's strip three to seven lines
// high, the pane of the two larger layouts ten lines high, and SELL's four rows (WORN, the STASH's
// two, FINDS) inside the body the shop's six rows take.
import test from 'node:test';
import assert from 'node:assert/strict';
import { shopLayout, bagLayout, findPage } from '../public/js/ui/loot-layout.js';
import { villageLayout } from '../public/js/ui/village-layout.js';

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
// The finds SELL is asked to show in the walks below.
const FINDS = 5;

// The layout the screen inside its insets calls for: wide from 400 across, else tall from 400 high,
// else small.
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

// SELL's cells by name: what he wears, the stash and the finds shown.
const sellCells = (lay) => [
  ...lay.worn.map((r, i) => ['worn' + i, r]), ...lay.stash.map((r, i) => ['stash' + i, r]),
  ...lay.finds.map((r, i) => ['find' + i, r]),
];

test('the shop: whole pixels, on the screen inside its insets, its layout told from the screen inside them', () => {
  for (const c of CASES) {
    const lay = shopLayout(c.W, c.H, c.touch, c.safe, null, FINDS), what = name(c);
    assert.equal(lay.mode, modeOf(c.W, c.H, c.safe), `${what}: the layout`);
    const rects = [
      ['panel', lay.panel], ['head', lay.head], ['pane', lay.pane], ['reveal', lay.reveal], ['leave', lay.leave],
      ...lay.tabs.map((r, i) => ['tab' + i, r]), ...lay.rows.map((r, i) => ['row' + i, r]), ...sellCells(lay),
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
    assert.equal(lay.worn.length, 8, `${what}: his eight slots`);
    assert.equal(lay.stash.length, 12, `${what}: the stash's twelve`);
    assert.ok(lay.finds.length >= 1, `${what}: a find is shown`);
    assert.equal(lay.finds.length + lay.more, FINDS, `${what}: every find shown or counted`);
    assert.equal(lay.cs, lay.worn[0][2], `${what}: cs is SELL's cell side`);
  }
});

test('the shop: tabs, rows, the pane and the buttons never stand over one another; nor on SELL the tabs, cells, the pane and LEAVE', () => {
  for (const c of CASES) {
    const lay = shopLayout(c.W, c.H, c.touch, c.safe, null, FINDS), what = name(c);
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
    assertApart([...lay.tabs.map((r, i) => ['tab' + i, r]), ...sellCells(lay), ['pane', lay.pane], ['leave', lay.leave]], `${what} SELL`);
    // Every SELL cell in the body the six rows take, so it is above the pane where the pane is under
    // the list (the small and tall layouts).
    const top = lay.rows[0][1], foot = top + 6 * lay.rowH;
    for (const [n, [, y, , h]] of sellCells(lay)) {
      assert.ok(y >= top && y + h <= foot, `${what}: ${n} inside the body (${top} to ${foot})`);
      if (lay.mode !== 'wide') assert.ok(y + h <= lay.pane[1], `${what}: ${n} above the pane`);
    }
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
  assert.equal(bagLayout(427, 240, false, INSETS, { worn: 8, stash: 12, belt: 2, finds: 0 }).mode, 'small');
  assert.equal(shopLayout(293, 633, true, NONE).mode, 'tall');
  assert.equal(shopLayout(320, 240, false, NONE).mode, 'small');
});

// By hand (ui/loot-layout.js): 480 x 270 with a mouse is wide, its body from y 58 with rows of 18
// (108 high), the list 232 wide from x 14. SELL's captions go above: a cell of 20 needs 36 + 80 =
// 116, so it is 18, cells from x 18 every 20; WORN at 58 + 10, the STASH at 58 + 22 + 18 and
// 58 + 24 + 36, FINDS at 58 + 36 + 54 = 148 (its foot 166, the body's), and floor((242 - 18 - 18)
// / 20) + 1 = 11 places for finds. 240 x 210 is small, its body from y 32 with rows of 15: the
// captions beside, cells of 18 from x 6 + 38 = 44, rows 21 apart, FINDS at 95 with
// floor((230 - 44 - 18) / 20) + 1 = 9 places.
test("the shop at 480 x 270 and 240 x 210 stands where the hand's arithmetic put it", () => {
  const wide = shopLayout(480, 270, false, NONE);
  assert.deepEqual(wide.panel, [8, 2, 464, 185]);
  assert.deepEqual(wide.rows[0], [14, 58, 232, 18]);
  assert.deepEqual(wide.pane, [250, 58, 216, 108]);
  assert.deepEqual(wide.primary, [14, 169, 150, 14]);
  assert.deepEqual(wide.secondary, [168, 169, 80, 14]);
  assert.deepEqual(wide.leave, [376, 169, 90, 14]);
  assert.deepEqual(wide.worn[0], [18, 68, 18, 18]);
  assert.deepEqual(wide.stash[0], [18, 98, 18, 18]);
  assert.deepEqual(wide.stash[6], [18, 118, 18, 18]);
  assert.equal(wide.cs, 18);
  assert.equal(wide.captions, 'above');
  assert.deepEqual(wide.findsAt, [18, 148]);
  const wideAll = shopLayout(480, 270, false, NONE, null, 11), wideMore = shopLayout(480, 270, false, NONE, null, 12);
  assert.deepEqual([wideAll.finds.length, wideAll.more], [11, 0], 'eleven finds fit');
  assert.deepEqual([wideMore.finds.length, wideMore.more], [10, 2], 'twelve: ten, and the last place left for paging');
  assert.deepEqual(wideAll.finds[10], [218, 148, 18, 18]);
  const small = shopLayout(240, 210, false, NONE);
  assert.deepEqual(small.panel, [2, 2, 236, 208]);
  assert.deepEqual(small.pane, [6, 124, 228, 68]);
  assert.deepEqual(small.leave, [144, 194, 90, 13]);
  assert.deepEqual(small.worn[0], [44, 32, 18, 18]);
  assert.deepEqual(small.stash[0], [44, 53, 18, 18]);
  assert.deepEqual(small.stash[6], [44, 74, 18, 18]);
  assert.equal(small.cs, 18);
  assert.equal(small.captions, 'beside');
  assert.deepEqual(small.findsAt, [44, 95]);
  const smallAll = shopLayout(240, 210, false, NONE, null, 9), smallMore = shopLayout(240, 210, false, NONE, null, 10);
  assert.deepEqual([smallAll.finds.length, smallAll.more], [9, 0], 'nine finds fit');
  assert.deepEqual([smallMore.finds.length, smallMore.more], [8, 2]);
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
  assert.deepEqual(low.worn[0], [free.worn[0][0], free.worn[0][1] + dy, free.worn[0][2], free.worn[0][3]]);
});

test('the inventory: whole pixels, on the screen, four rows, no two cells and BACK over one another, all inside the panel', () => {
  for (const c of CASES) {
    for (const counts of [{ worn: 8, stash: 12, belt: 2, finds: 0 }, { worn: 8, stash: 12, belt: 3, finds: 12 }]) {
      const lay = bagLayout(c.W, c.H, c.touch, c.safe, counts), what = `${name(c)} belt ${counts.belt} finds ${counts.finds}`;
      assert.equal(lay.mode, modeOf(c.W, c.H, c.safe), `${what}: the layout`);
      const [px, py, pw, ph] = lay.panel;
      const cells = [
        ...lay.worn.map((r, i) => ['worn' + i, r]), ...lay.stash.map((r, i) => ['stash' + i, r]),
        ...lay.belt.map((r, i) => ['belt' + i, r]), ...lay.finds.map((r, i) => ['find' + i, r]),
      ];
      for (const [n, r] of [['panel', lay.panel], ['title', lay.title], ['pane', lay.pane], ['back', lay.back], ...cells]) {
        assertWhole(r, `${what} ${n}`);
        assertOnScreen(r, c, `${what} ${n}`);
      }
      assertApart([...cells, ['back', lay.back], ['pane', lay.pane]], what);
      assert.equal(lay.worn.length, 8, `${what}: his eight slots`);
      assert.equal(lay.stash.length, 12, `${what}: the stash's twelve`);
      for (const [n, [x, y, w, h]] of cells) {
        assert.ok(x >= px && x + w <= px + pw && y >= py && y + h <= py + ph, `${what}: ${n} inside the panel`);
      }
      // Four rows: WORN, the STASH's two of six, and BELT with the FINDS after it, each lower than the last.
      const ys = [lay.worn[0][1], lay.stash[0][1], lay.stash[6][1], lay.belt[0][1]];
      for (let i = 1; i < ys.length; i++) assert.ok(ys[i] > ys[i - 1], `${what}: row ${i} under row ${i - 1}`);
      assert.ok(lay.stash.slice(0, 6).every((r) => r[1] === ys[1]) && lay.stash.slice(6).every((r) => r[1] === ys[2]), `${what}: two rows of six`);
      assert.ok(lay.finds.every((r) => r[1] === ys[3]), `${what}: the finds on the belt's row`);
      assert.equal(lay.belt.length, counts.belt);
      assert.ok(lay.finds.length <= counts.finds);
      assert.equal(lay.more, counts.finds - lay.finds.length, `${what}: the finds not shown are counted`);
      assert.equal(lay.cs, lay.stash[0][2]);
    }
  }
});

// By hand (ui/loot-layout.js bagLayout, four rows): 240 x 210 is small, cells of 18, rows 21 apart:
// 16 + 4 x 21 + 40 + 2 + 13 + 3 = 158, BACK under the pane at 18 + 84 + 40 + 2 = 144. 480 x 270 is
// wide, cells of 20, rows 34 apart: 20 + 136 + 3 + 14 + 3 = 176. 293 x 633 with a finger is tall,
// cells of 24, rows 38 apart: 20 + 152 + 3 + 96 + 3 + 22 + 4 = 300. 580 x 216 with a finger is wide,
// cells of 24, rows 38 apart (14 + 196 fits the 216): 20 + 152 + 3 + 18 + 3 = 196.
test('the inventory at the sizes checked by hand', () => {
  const counts = { worn: 8, stash: 12, belt: 2, finds: 0 };
  assert.equal(bagLayout(240, 210, false, NONE, counts).panel[3], 158);
  assert.equal(bagLayout(293, 633, true, NONE, counts).panel[3], 300);
  assert.equal(bagLayout(480, 270, false, NONE, counts).panel[3], 176);
  assert.equal(bagLayout(580, 216, true, NONE, counts).panel[3], 196);
  assert.deepEqual(bagLayout(240, 210, false, NONE, counts).back, [174, 144, 60, 13]);
});

test('the inventory and Sell page through every find, with a fixed button clear of other actions', () => {
  for (const c of CASES) {
    const { W, H, safe, touch } = c;
    for (const finds of [0, 1, 5, 12, 21]) {
      for (const lay of [
        bagLayout(W, H, touch, safe, { worn: 8, stash: 12, belt: 3, finds }),
        shopLayout(W, H, touch, safe, null, finds),
      ]) {
        const first = findPage(lay), what = name(c) + ' ' + finds;
        const covered = [];
        for (let i = 0; i < first.pages; i++) {
          const page = findPage(lay, i);
          assert.ok(page.end - page.start <= lay.finds.length);
          assert.deepEqual(page.button, first.button, what);
          for (let j = page.start; j < page.end; j++) covered.push(j);
        }
        assert.deepEqual(covered, Array.from({ length: finds }, (_, i) => i), what);
        assert.equal(findPage(lay, 1000).page, first.pages - 1, 'shrinking the list clamps the page');
        if (!lay.more) {
          assert.equal(first.button, null);
          continue;
        }
        assertWhole(first.button, what);
        assertOnScreen(first.button, c, what);
        const other = lay.back ? [lay.back, ...lay.belt] : [lay.leave, ...lay.tabs];
        assertApart([...sellCells(lay), ...other.map((r, i) => ['action' + i, r]), ['pane', lay.pane], ['pager', first.button]], what);
      }
    }
  }
});

// The village's panels (ui/village-layout.js), at the same sizes: Nanni's BUY and Kessa's kinds are
// one row of nine, SELL and the chest are WORN and the STASH's two rows.
test("the village's panels: whole pixels, on the screen, nothing a press lands on over another, every cell in the body", () => {
  const portrait = [400, 844].map(H => ({ W: 390, H, safe: NONE, touch: true }));
  for (const c of [...CASES, ...portrait]) {
    for (const rows of [[9], [8, 6, 6]]) {
      const lay = villageLayout(c.W, c.H, c.touch, c.safe, rows), what = `${name(c)} village [${rows}]`;
      assert.equal(lay.mode, modeOf(c.W, c.H, c.safe), `${what}: the layout`);
      const grid = lay.grid.map((r, i) => ['cell' + i, r]);
      assert.equal(grid.length, rows.reduce((a, b) => a + b, 0), `${what}: a cell for each`);
      const rects = [
        ['panel', lay.panel], ['head', lay.head], ['body', lay.body], ['pane', lay.pane], ['reveal', lay.reveal], ['leave', lay.leave],
        ...lay.tabs.map((r, i) => ['tab' + i, r]), ...grid,
      ];
      if (lay.face) rects.push(['face', lay.face]);
      if (lay.primary) rects.push(['primary', lay.primary], ['secondary', lay.secondary]);
      for (const [n, r] of rects) {
        assertWhole(r, `${what} ${n}`);
        assertOnScreen(r, c, `${what} ${n}`);
      }
      if (lay.mode === 'small') assert.equal(lay.primary, null, `${what}: LEAVE alone in the small layout`);
      if (lay.wearer) {
        assert.ok(rows.length > 1 && lay.mode !== 'small');
        const [x, y, w, h] = lay.wearer;
        const [bx, by, bw, bh] = lay.body;
        assert.ok(x >= bx && x + w <= bx + bw && y >= by && y + h <= by + bh);
        assertApart([...grid, ['wearer', lay.wearer]], what);
      }
      const buttons = lay.mode === 'small' ? [['leave', lay.leave]]
        : [['primary', lay.primary], ['secondary', lay.secondary], ['leave', lay.leave]];
      assertApart([...lay.tabs.map((r, i) => ['tab' + i, r]), ...grid, ['pane', lay.pane], ...buttons], what);
      const [bx, by, bw, bh] = lay.body;
      for (const [n, [x, y, w, h]] of grid) {
        assert.ok(x >= bx && x + w <= bx + bw && y >= by && y + h <= by + bh, `${what}: ${n} inside the body`);
      }
      if (lay.list) {
        assert.ok(lay.grid.every(([x, , w, h]) => x === bx && w === bw && h >= 13), `${what}: named wares occupy full-width rows`);
      } else assert.equal(lay.cs, lay.grid[0][2]);
    }
  }
});
