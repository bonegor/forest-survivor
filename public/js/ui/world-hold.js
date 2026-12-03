// The world under a screen (the level-up's cards, a chest, a find, the merchant, the pause, the
// results). While one is up the run stands still (Game.update returns before anything moves, its
// clock stopped), yet the whole field, a horde of up to 2,500 with it, was drawn again every frame:
// late in a night the cards' flips and their 0.75 s hold ran at 8 to 30 frames a second (the
// review of 22 November 2026, PF-1). So the world is drawn once and kept, and each later frame puts
// that picture back. Only while nothing in it still moves by real time: the shake, the hurt and the
// white flashes and a fade (Game.fadeReal runs them out under the cards) have it drawn anew until
// they are over. Kept from the second still frame on, as the lights the glow pass gathers in one
// frame are drawn in the next. Any other screen (none up, another one, the run's state changed, the
// canvas resized) draws it afresh. The HUD and the screen itself are drawn every frame as ever, on
// the UI canvas. Without a display canvas (the tests, the bots) the world is simply drawn.

import { makeCanvas, ctx2d } from '../engine/util.js';

let kept = null; // the picture, one for the page: only one game screen draws at a time

export function drawWorld(screen, g, view) {
  const hold = (screen.worldHold ??= { overlay: null, sub: null, state: null, still: 0 });
  const overlay = screen.overlay || null;
  // A screen within the screen (the pause's Options, its music, its lists): closed, the world is
  // drawn anew, for the Options may have changed how it looks (the weather, the damage numbers).
  const sub = overlay && (overlay.options || overlay.musicMenu || overlay.powerDetails || overlay.rankGear) || null;
  const still = !!overlay && !!view.canvas && g.trauma === 0 && g.hurtFlash === 0 && g.whiteFlash === 0 && !(g.fade > 0);
  if (!still || overlay !== hold.overlay || sub !== hold.sub || g.state !== hold.state) hold.still = 0;
  hold.overlay = overlay;
  hold.sub = sub;
  hold.state = g.state;
  if (still && hold.still >= 2 && kept && kept.width === view.pxW && kept.height === view.pxH) {
    const c = view.ctx;
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'copy';
    c.drawImage(kept, 0, 0);
    c.globalCompositeOperation = 'source-over';
    return;
  }
  g.draw(view.ctx);
  if (!still || ++hold.still < 2) return;
  if (!kept || kept.width !== view.pxW || kept.height !== view.pxH) kept = makeCanvas(view.pxW, view.pxH);
  const k = ctx2d(kept);
  k.globalCompositeOperation = 'copy';
  k.drawImage(view.canvas, 0, 0);
  k.globalCompositeOperation = 'source-over';
}
