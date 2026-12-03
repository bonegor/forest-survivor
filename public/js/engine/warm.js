// The GPU warmed at boot (23 November 2026). The first time the browser's GPU meets a kind of
// drawing it has not drawn before (a gradient, a blend, a picture off the pixel grid) it compiles a
// shader for it, and the frame waits: 20-500 ms each on a first visit. Left to their moment, they
// fell on the best ones: the title's first seconds, the first level-up froze twice (its beam, the
// cards' stone, the held cards' grey), a Ward Bubble's last flicker for half a second. So boot draws
// one of each kind the game draws, on scratch canvases nobody sees, first thing (main.js), so the
// shaders are built while LIGHTING THE TORCHES is up: on a first visit it stays up about a third
// of a second longer; the browser keeps the shaders on disk, and later visits pay nothing.
// The kinds are those a traced run asked for (Chrome's Skia Graphite on Windows, November 2026):
// which drawing needs which shader is the browser's own business, so this is best effort, and
// tools/perf-browser.mjs --trace lists what is still compiled in play. Never Math.random; nothing
// at all without a real canvas (tools/headless.mjs's dummies).

import { makeCanvas, TAU } from './util.js';

const N = 128; // the scratch canvases' size: room for every shape, and next to no memory
// The blends the GPU does itself, with the shaders source-over builds; multiply, saturation and
// color are shaders of their own (shaderBlends), and copy goes on a canvas of its own.
const SHARED_OPS = ['lighter', 'destination-out', 'destination-in', 'source-atop'];

// A gradient as the game's: linear (the level-up beam, a falling star's streak), radial from a
// point (the glows, the lights, the campfire) or from a ring (the Ward Bubble, the vignettes, the
// halos), with `stops` stops (the GPU's gradients come in up to 4 and up to 8), half see-through.
function gradient(g, kind, stops) {
  const gr = kind === 'linear' ? g.createLinearGradient(0, 0, N, 8)
    : g.createRadialGradient(64, 64, kind === 'ring' ? 12 : 0, 64, 64, 40);
  for (let i = 0; i < stops; i++) gr.addColorStop(i / (stops - 1), `rgba(${40 * i},200,${255 - 30 * i},${i % 2 ? 0.4 : 0.9})`);
  return gr;
}

// Shapes a paint is laid on: a box on the pixel grid, one off it, a disc, a turned box.
const ON_GRID = (g) => g.fillRect(8, 8, 40, 30);
const OFF_GRID = (g) => g.fillRect(8.5, 44.25, 39.5, 29.5);
function disc(g) {
  g.beginPath();
  g.arc(90.5, 30.5, 20, 0, TAU);
  g.fill();
}
function turned(g) {
  g.save();
  g.translate(90.3, 90.7);
  g.rotate(0.4);
  g.fillRect(-12, -7, 24, 14);
  g.restore();
}

// The main set, drawn in whatever blend g is in: a see-through colour on every shape, a ring and an
// arc; pictures on the grid, off it, a frame of a sheet, smoothed, flipped and turned, at full and
// half alpha; the stone pattern of the panels; and the gradients, each where the game lays it.
// A pattern after a gradient is drawn dithered (Chrome keeps the gradient's dither on the fill), so
// the panels' stone comes twice, before and after one.
function mainSet(g, pics) {
  g.fillStyle = 'rgba(165,185,230,0.3)';
  ON_GRID(g);
  OFF_GRID(g);
  disc(g);
  turned(g);
  // A ring and an arc of one (the Ward Bubble's edge and sheen).
  g.strokeStyle = '#d6fbff';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(64, 64, 30, 0, TAU);
  g.stroke();
  g.beginPath();
  g.arc(64, 64, 24.6, 0.3, 1.2);
  g.stroke();
  const stone = g.createPattern(pics.small, 'repeat');
  for (const alpha of [1, 0.5]) {
    g.globalAlpha = alpha;
    g.drawImage(pics.small, 4, 80, 48, 48);
    g.drawImage(pics.small, 4.5, 80.25, 47.5, 40.5);
    g.drawImage(pics.small, 2, 2, 8, 8, 60, 70, 24, 24);
    g.save();
    g.translate(100, 100);
    g.scale(-1, 1);
    g.drawImage(pics.small, -8, -8, 16, 16);
    g.rotate(0.6);
    g.drawImage(pics.small, -8, -8, 16, 16);
    g.restore();
    g.imageSmoothingEnabled = true;
    g.drawImage(pics.big, 4, 4, 120, 70);
    g.drawImage(pics.big, 0.5, 0.25, 64.5, 40.5);
    g.imageSmoothingEnabled = false;
    g.fillStyle = stone;
    ON_GRID(g);
    if (alpha === 1) OFF_GRID(g);
  }
  g.globalAlpha = 1;
  // On the grid: the bakes (beam, glows, lights, vignettes) and the full-screen dims.
  for (const [kind, stops] of [['linear', 3], ['linear', 6], ['radial', 3], ['radial', 6], ['ring', 2]]) {
    g.fillStyle = gradient(g, kind, stops);
    ON_GRID(g);
  }
  // Off it: a streak, the campfire and the level-up's shade, the Ward Bubble (fading too).
  for (const [kind, stops] of [['linear', 3], ['radial', 3], ['ring', 2]]) {
    g.fillStyle = gradient(g, kind, stops);
    OFF_GRID(g);
  }
  disc(g);
  g.globalAlpha = 0.5;
  disc(g);
  g.globalAlpha = 1;
  g.fillStyle = stone;
  ON_GRID(g);
  OFF_GRID(g);
}

// Opaque paint, which the GPU lays on as a copy, with the see-through's shader (so after it): a
// light (all its stops solid, as lighting.js's) and a flat colour on every shape.
function opaque(g) {
  const light = g.createRadialGradient(64, 64, 0, 64, 64, 32);
  for (let i = 0; i < 5; i++) light.addColorStop(i / 4, `rgb(${255 - 50 * i},${186 - 36 * i},${120 - 24 * i})`);
  g.fillStyle = light;
  ON_GRID(g);
  g.fillStyle = '#3a5';
  ON_GRID(g);
  OFF_GRID(g);
  disc(g);
  turned(g);
}

// Paths in flat colour: an ellipse's arc (a hold's ring), a thick broken line, a star, a box of
// many rects, a wide shape of curves, a clipped panel. Any of them sends the GPU to draw the whole
// batch multisampled, as it does a frame holding one.
function paths(g, pics) {
  g.strokeStyle = '#d6fbff';
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(64, 64, 30, 12, 0, -1.57, 2);
  g.stroke();
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(10, 120);
  g.lineTo(70.5, 99.5);
  g.lineTo(120, 118);
  g.stroke();
  g.fillStyle = '#fa3';
  g.beginPath();
  g.moveTo(50, 50);
  g.lineTo(110, 70);
  g.lineTo(70, 110);
  g.lineTo(90, 60);
  g.lineTo(40, 100);
  g.closePath();
  g.fill();
  g.beginPath();
  for (let i = 0; i < 12; i++) g.rect(20 + i * 7, 50 + i * 3, 3, 9);
  g.fill();
  // A wide shape of many curves, filled and edged: the GPU lays one that big another way than a
  // small one (as in a night's frame, 23 November 2026).
  g.beginPath();
  g.moveTo(264, 64);
  for (let i = 1; i <= 60; i++) {
    const a = (i / 60) * TAU, r = i % 2 ? 80 : 200;
    g.quadraticCurveTo(64 + Math.cos(a - 0.05) * 230, 64 + Math.sin(a - 0.05) * 230, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  g.stroke();
  g.save();
  g.beginPath();
  g.rect(20.5, 20.5, 60, 50);
  g.clip();
  g.drawImage(pics.small, 10, 10, 48, 48);
  g.fillRect(0, 0, 70, 40);
  g.restore();
}

// The blends that are shaders of their own, as the game uses them: multiply (the light map, a
// smoothed picture), saturation (the held cards' grey, the fallen hero's) and color (a boss's
// death blast tinted), on flat colour and pictures only.
function shaderBlends(g, pics) {
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#808080';
  ON_GRID(g);
  g.imageSmoothingEnabled = true;
  g.drawImage(pics.big, 4, 4, 120, 70);
  g.drawImage(pics.big, 0.5, 60.25, 64.5, 40.5);
  g.imageSmoothingEnabled = false;
  for (const op of ['saturation', 'color']) {
    g.globalCompositeOperation = op;
    g.globalAlpha = 0.85;
    ON_GRID(g);
    OFF_GRID(g);
    g.globalAlpha = 1;
  }
  g.globalCompositeOperation = 'source-over';
}

// Draws it all, once, and lets go. view: the game's view (engine/view.js). Returns false when there
// is no real canvas (the headless dummies), true when the work was handed to the GPU. Best effort,
// and never in boot's way: a browser that will not make a scratch canvas just goes without it
// (false), and the game loads as it did.
export function warmGpu(view) {
  if (typeof HTMLCanvasElement === 'undefined' || !(view?.canvas instanceof HTMLCanvasElement)) return false;
  try {
    warmAll();
    return true;
  } catch {
    return false;
  }
}

function warmAll() {
  // The pictures: a sprite (its pixels put in, as the game's are) and a larger canvas.
  const small = makeCanvas(16, 16), big = makeCanvas(96, 96);
  const sg = small.getContext('2d'), px = sg.createImageData(16, 16);
  for (let i = 0; i < px.data.length; i += 4) {
    const k = (i >> 2) % 7;
    px.data[i] = 40 * k;
    px.data[i + 1] = 200 - 20 * k;
    px.data[i + 2] = 120;
    px.data[i + 3] = k ? 255 : 0;
  }
  sg.putImageData(px, 0, 0);
  const bg = big.getContext('2d');
  bg.fillStyle = '#3e8948';
  bg.fillRect(0, 0, 96, 96);
  bg.drawImage(small, 8, 8, 64, 64);
  const pics = { small, big };
  // A canvas is drawn by the GPU only when something takes a picture of it: drawing it into the
  // sink does, with no wait (a getImageData would hold boot until all of it was done). The GPU
  // builds the shaders one canvas asks for side by side, and a canvas after another finds them
  // built; but the same shader asked for twice on one canvas (in two blends) is built twice. So the
  // first canvas holds each new kind once, and the blends that share its shaders come after it.
  const sink = makeCanvas(1, 1).getContext('2d');
  const flush = (c) => sink.drawImage(c, 0, 0, 1, 1);
  const batches = [
    (g) => {
      mainSet(g, pics);
      shaderBlends(g, pics);
    },
    opaque,
    ...SHARED_OPS.map((op) => (g) => {
      g.globalCompositeOperation = op;
      mainSet(g, pics);
    }),
    // Copy lays its picture over all the canvas, so whatever came before it on a canvas is dropped.
    (g) => {
      g.globalCompositeOperation = 'copy';
      g.drawImage(big, 0, 0);
    },
    // Multisampled, over a drawn ground and over a fresh one.
    (g) => {
      paths(g, pics);
      mainSet(g, pics);
      g.globalCompositeOperation = 'lighter';
      paths(g, pics);
    },
  ];
  const scratch = [small, big];
  for (const [i, draw] of batches.entries()) {
    for (const ground of i === batches.length - 1 ? [true, false] : [true]) {
      const c = makeCanvas(N, N), g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      if (ground) {
        g.fillStyle = '#262b44';
        g.fillRect(0, 0, N, N);
        flush(c);
      }
      draw(g);
      flush(c);
      scratch.push(c);
    }
  }
  // Their memory let go: the GPU has its orders. The sink's own drawing is never wanted.
  for (const c of scratch) c.width = c.height = 1;
}
