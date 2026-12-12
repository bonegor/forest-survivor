// The hero screen's next recruit after a run as long as his time: one recruit joins a run
// (shared/profile.js applyRun), so his card asks the next run for that time and his bar stands
// empty, rather than full over HERO LOCKED; short of it, the card tells the longest run and the bar
// how far it went.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { HeroScreen } from '../public/js/ui/hero-selection.js';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { defaultProfile } from '../public/js/shared/profile.js';
import { textCanvas, wrapText } from '../public/js/engine/font.js';

const base = document.createElement('canvas').getContext('2d');

// The Sorcerer's card on a save with the Knight and the Ranger, its longest runs bt: the lines drawn
// and the roster's bar under his name (its track, and the fill over it).
function sorcerer(bt) {
  const profile = defaultProfile();
  profile.heroes = ['knight', 'archer'];
  profile.bt = bt;
  const app = { ui: new UI(), store: { profile }, settings: {}, choice: { hero: 'knight' }, scene: { draw() {} } };
  const screen = new HeroScreen();
  screen.enter(app);
  const drawn = new Set(), rects = [];
  const ctx = new Proxy(base, { get: (t, k) => (k === 'drawImage' ? (img) => drawn.add(img) : k === 'fillRect' ? (x, y, w, h) => rects.push({ style: t.fillStyle, x, y, w, h }) : t[k]) });
  const previousMouse = { ...input.mouse };
  try {
    input.mouse.x = input.mouse.y = -1;
    app.ui.focusId = 'h_mage';
    screen.draw(ctx, 640, 1000, 0.1); // tall enough that the whole card shows, unscrolled
  } finally {
    input.endFrame();
    Object.assign(input.mouse, previousMouse);
  }
  assert.equal(screen.preview.game.player.id, 'mage');
  const track = rects.find((r) => r.style === '#3d3540' && r.h === 2);
  const fill = rects.find((r) => r.style === '#feae34' && r.h === 2 && r.x === track.x && r.y === track.y);
  const told = (note) => wrapText(note, screen.layout.info.w - 24).every((line) => drawn.has(textCanvas(line, '#ead4aa')));
  return { track, fill, told };
}

test("after a run as long as the next recruit's time, his card asks it of the next run and his bar stands empty", () => {
  const { fill, told } = sorcerer({ knight: 733 });
  assert.ok(told('Survive 5 minutes in your next run, with any hero, to recruit this hero. One recruit joins per run.'));
  assert.ok(!told('Survive 5 minutes in one run, with any hero, to recruit this hero. Your longest run: 12:13.'), 'not the longest run, which reads as a recruit that failed');
  assert.equal(fill.w, 0, 'the next run starts from nothing');
});

test("short of the next recruit's time, his card tells the longest run and his bar how far it went", () => {
  const { track, fill, told } = sorcerer({ knight: 200 });
  assert.ok(told('Survive 5 minutes in one run, with any hero, to recruit this hero. Your longest run: 03:20.'));
  assert.equal(fill.w, Math.round(track.w * (200 / 300)));
  assert.ok(fill.w > 0);
});
