import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { HeroScreen, heroSelectionLayout } from '../public/js/ui/hero-selection.js';
import { gearDollFits, DOLL_W } from '../public/js/ui/gear-doll.js';
import { input } from '../public/js/engine/input.js';
import { UI } from '../public/js/ui/ui.js';
import { mulberry32 } from '../public/js/engine/util.js';
import { SLOTS, rollItem } from '../public/js/shared/items.js';
import { defaultProfile } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');

function camp(heroes = ['knight'], selected = heroes[0]) {
  const profile = defaultProfile();
  profile.heroes = [...heroes];
  const app = { ui: new UI(), store: { profile }, settings: {}, choice: { hero: selected }, scene: { draw() {} } };
  const screen = new HeroScreen();
  screen.enter(app);
  return { screen, ui: app.ui, profile };
}
const boxes = ui => ui.items.filter(item => item.id.startsWith('gear_'));
const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
function frame(screen, W, H, key) {
  if (key) input.justDown.add(key);
  try { screen.draw(ctx, W, H, 0.3); } finally { input.endFrame(); }
}

test('wide screens show the hero\'s eight slots as a row in the header, small and upright ones keep GEAR only', () => {
  const mouse = { ...input.mouse };
  input.mouse.x = input.mouse.y = -1;
  try {
    for (const [W, H] of [[640, 360], [480, 270], [568, 320], [844, 390]]) {
      const { screen, ui } = camp();
      frame(screen, W, H);
      const row = boxes(ui), header = screen.layout.header;
      assert.deepEqual(row.map(b => b.id), SLOTS.map(slot => 'gear_' + slot), `${W}x${H}`);
      for (const b of row) {
        assert.ok(b.x >= header.x && b.y >= header.y && b.x + b.w <= header.x + header.w && b.y + b.h <= header.y + header.h, `${W}x${H}: ${b.id} inside the header`);
        for (const other of ui.items) if (other !== b) assert.equal(overlap(b, other), false, `${W}x${H}: ${b.id} clear of ${other.id}`);
      }
    }
    for (const [W, H] of [[320, 240], [400, 300], [293, 633]]) {
      const { screen, ui } = camp();
      frame(screen, W, H);
      assert.equal(gearDollFits(heroSelectionLayout(W, H)), false);
      assert.equal(boxes(ui).length, 0, `${W}x${H} keeps the GEAR button only`);
      assert.ok(ui.items.some(item => item.id === 'equipment'));
    }
    assert.ok(DOLL_W + 16 <= heroSelectionLayout(480, 270).header.w);
  } finally {
    Object.assign(input.mouse, mouse);
  }
});

test('the next recruit\'s row takes no focus, and drawing the row writes nothing to the save', () => {
  const { screen, ui, profile } = camp(['knight'], 'archer');
  profile.gear.knight = { helm: rollItem(mulberry32(1), { slot: 'helm' }) };
  profile.stash = [rollItem(mulberry32(2), { slot: 'boots' })];
  const before = JSON.stringify(profile);
  input.mouse.x = input.mouse.y = -1;
  ui.focusId = 'h_archer';
  frame(screen, 640, 360);
  frame(screen, 640, 360);
  assert.equal(screen.lastHero, 'archer');
  assert.equal(boxes(ui).length, 0);
  ui.focusId = 'h_knight';
  for (let i = 0; i < 3; i++) frame(screen, 640, 360);
  assert.equal(boxes(ui).length, SLOTS.length);
  for (const slot of SLOTS) {
    ui.focusId = 'gear_' + slot;
    frame(screen, 640, 360);
  }
  assert.equal(JSON.stringify(profile), before);
});

test('a worn slot opens its inspection, an empty one the inventory, and BACK comes straight back to the row', () => {
  const { screen, ui, profile } = camp();
  profile.gear.knight = { helm: rollItem(mulberry32(1), { slot: 'helm' }) };
  profile.stash = [rollItem(mulberry32(3), { slot: 'ring' }), rollItem(mulberry32(2), { slot: 'boots' })];
  input.mouse.x = input.mouse.y = -1;
  frame(screen, 640, 360);
  ui.focus('gear_helm');
  frame(screen, 640, 360);
  frame(screen, 640, 360, 'Enter');
  assert.equal(screen.dialog?.title, 'Inspect item');
  frame(screen, 640, 360);
  assert.equal(ui.focusId, 'detail_compare', 'a worn item opens on NEXT RUN STATS');
  frame(screen, 640, 360, 'Escape');
  assert.equal(screen.dialog, null);
  frame(screen, 640, 360);
  assert.equal(ui.focusId, 'gear_helm', 'back on the slot, not through the Equipment dialog');

  ui.focus('gear_boots');
  frame(screen, 640, 360);
  frame(screen, 640, 360, 'Enter');
  assert.match(screen.dialog?.title, /^Inventory/);
  frame(screen, 640, 360);
  assert.equal(ui.focusId, 'detail_1', 'on the stored boots that fit the empty slot');
  frame(screen, 640, 360, 'Escape');
  frame(screen, 640, 360);
  assert.equal(screen.dialog, null);
  assert.equal(ui.focusId, 'gear_boots');
});
