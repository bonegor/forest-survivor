// The display canvas and the pixel scale.
//
// The art is authored in "world pixels". Each frame is drawn straight onto
// the full-resolution canvas with every art pixel blown up to S×S device
// pixels, so motion stays smooth while sprites stay crisp. W×H is the screen
// size measured in art pixels; HUD/menus are drawn into a W×H canvas and
// scaled up by S. The world itself is drawn at S × zoom (Game.syncCam), so it
// shows more of the forest around the hero than the HUD scale alone would.

import { makeCanvas, ctx2d } from './util.js';

// The world is drawn about WORLD_ZOOM times the HUD's scale: 0.8 shows 25% more each way.
const WORLD_ZOOM = 0.8;
// true: resize() rounds the world's scale to the nearest whole number of
// screen pixels per art pixel (at least 1), so every art pixel comes out the
// same size. At exactly 0.8 the world is 1.6, 2.4 or 3.2 screen pixels per
// art pixel on 720p, 768p/900p and 1080p screens, so neighbouring pixels are
// 1 and 2, 2 and 3 or 3 and 4 wide, and thin outlines and eyes change width
// across a sprite. The cost is that each screen shows a little more or less
// of the field than 0.8 would. false draws the world at exactly WORLD_ZOOM.
const PIXEL_WORLD = true;

export const view = {
  canvas: null,
  ctx: null,
  ui: null, // low-res UI canvas (W×H)
  uctx: null,
  dpr: 1,
  pxW: 0,
  pxH: 0,
  S: 4,
  W: 480,
  H: 270,
  safe: { left: 0, right: 0, bottom: 0 },
  zoom: WORLD_ZOOM, // world scale relative to the HUD (rounded by resize() under PIXEL_WORLD)
  listeners: [],
};

// The canvas holds at most MAX_PIXELS, and at most MAX_RATIO canvas pixels per
// CSS pixel. A screen with more is drawn at a whole fraction of its own pixels
// (a half, a third...), which the browser blows up by that whole factor
// (image-rendering: pixelated in index.html), so every pixel stays the same
// size. Cutting the resolution by any other factor makes the browser stretch
// the frame by 1.07-1.42 on 4K, Retina and 150% screens, so even the HUD's
// pixels come out uneven.
const MAX_PIXELS = 2560 * 1600;
const MAX_RATIO = 3;

// The scale S for a canvas pxW × pxH at dpr canvas pixels per CSS pixel: about 270-330 art pixels
// on the short side. On a touch screen (coarse) where that leaves an art pixel under 1.25 CSS
// pixels (at one CSS pixel, text is 7 CSS pixels tall and buttons 13-17: a 360-wide phone at 2
// canvas pixels per CSS pixel, a phone on its side under a browser's bars), one step more, as
// long as the short side keeps TOUCH_SHORT art pixels.
const TOUCH_SHORT = 240;
export function pickScale(pxW, pxH, dpr, coarse) {
  const short = Math.min(pxW, pxH);
  const S = Math.max(1, Math.round(short / 300));
  return coarse && S / dpr < 1.25 && short / (S + 1) >= TOUCH_SHORT ? S + 1 : S;
}

// The world's scale relative to the HUD's S for a canvas pxW × pxH. The world keeps the field the
// plain scale (no touch step) shows: a touch screen's larger menus and HUD never zoom the world in,
// so a phone sees as much of the field as before. Under PIXEL_WORLD the world's own scale, S × zoom,
// is a whole number of canvas pixels per art pixel.
export function worldZoom(pxW, pxH, S) {
  const plain = Math.max(1, Math.round(Math.min(pxW, pxH) / 300));
  return PIXEL_WORLD ? Math.max(1, Math.round(plain * WORLD_ZOOM)) / S : WORLD_ZOOM * plain / S;
}

export function initView(canvas) {
  view.canvas = canvas;
  view.ctx = canvas.getContext('2d', { alpha: false });
  view.ui = makeCanvas(480, 270);
  view.uctx = ctx2d(view.ui);
  resize();
  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', resize);
}

export function onResize(fn) {
  view.listeners.push(fn);
}

function resize() {
  const cssW = Math.max(1, window.innerWidth);
  const cssH = Math.max(1, window.innerHeight);
  const ratio = window.devicePixelRatio || 1;
  const devW = Math.round(cssW * ratio);
  const devH = Math.round(cssH * ratio);
  // The smallest whole divisor that brings the screen's own pixels within both limits.
  const div = Math.max(1, Math.ceil(ratio / MAX_RATIO - 1e-9), Math.ceil(Math.sqrt((devW * devH) / MAX_PIXELS) - 1e-9));
  const pxW = Math.round(devW / div);
  const pxH = Math.round(devH / div);
  const dpr = ratio / div; // canvas pixels per CSS pixel
  view.dpr = dpr;
  view.pxW = pxW;
  view.pxH = pxH;
  view.canvas.width = pxW;
  view.canvas.height = pxH;
  view.S = pickScale(pxW, pxH, dpr, !!window.matchMedia?.('(pointer: coarse)').matches);
  view.zoom = worldZoom(pxW, pxH, view.S);
  view.W = Math.ceil(pxW / view.S);
  view.H = Math.ceil(pxH / view.S);
  const style = window.getComputedStyle?.(view.canvas);
  for (const edge of Object.keys(view.safe)) {
    const inset = parseFloat(style?.getPropertyValue('--hud-' + edge)) || 0;
    view.safe[edge] = Math.ceil(inset * dpr / view.S);
  }
  view.ui.width = view.W;
  view.ui.height = view.H;
  view.uctx.imageSmoothingEnabled = false;
  view.ctx.imageSmoothingEnabled = false;
  for (const fn of view.listeners) fn(view);
}

// Blit the UI canvas onto the display.
export function presentUI() {
  const { ctx, ui, S } = view;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ui, 0, 0, ui.width * S, ui.height * S);
}

// For a screen with a backdrop behind its UI (the campfire scene under the title menu): presents
// what is drawn so far and clears the UI canvas for the rest of the screen, which the loop's
// presentUI then lays over it.
export function presentBackdrop() {
  presentUI();
  view.uctx.clearRect(0, 0, view.ui.width, view.ui.height);
}
