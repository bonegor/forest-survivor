// The scene drawn, as Game methods (installed on its prototype by game.js): the world's layers, lit
// and unlit, the hero (hero-stage.js) and his ring, the shrines and crypts, and the screen's own
// effects over them.

import { MAX_WEAPONS } from '../data/weapons.js';
import { SPR, heroSprite, TINTS, idleFrame, buildSprite } from '../engine/sprites.js';
import { drawDawnLight } from './dawn-fx.js';
import { rand, TAU, clamp, ease, makeCanvas } from '../engine/util.js';
import { QUICKSAND, LOW_HEALTH, lowHealthAlpha } from './player.js';
import { drawNightEdge } from './enemies.js';
import { frontRanks, sortRanks } from './crowd-depth.js';
import { maskHorde, maskBosses, keepHorde, putHorde, maskFromLayer, maskRole, beginShots, putShots } from './horde-over.js';
import { gpuBatch, canTryCanvas, MASK_SHOW, MASK_SKIP } from '../engine/glbatch.js';
import { PC, P } from './particles.js';
import { dayLightShare } from './lighting.js';
import { SHRINE_COLORS } from './hud.js';
import { shadowSprite, glow, vignette, groundRing } from './fxsprites.js';
import { FLASH_SOFT, FURY_READY, HERO_MARK, CRYPT_PUSH } from './tuning.js';
import { placeHero, drawCrowdRim, drawHeroFigure, drawHeroEmissive, drawWildSpores, drawBashLight } from './hero-stage.js';
import { watchbladeBashReady } from '../expansion/weapons/sentinel.js';

// Protection halves damage. A small buckler catches the blow on that side,
// distinct from the Ward Bubble which holds a whole hit off.
let guard;
function drawGuard(ctx, c, p, age, soft) {
  const f = guard ??= buildSprite('guardImpact', { burst: false, frames: [[
    '....Y....', '.YYywYyY.', 'Ywccccccy', 'YcUuwuUcy', 'YcUwwwUcY',
    'ycUuwuUcy', 'ycuUwUucy', '.ycUUUcy.', '..ycUcy..', '...ycy...', '....y....',
  ]] }).frames[0].c;
  const S = c.S, t = age / 0.5;
  // Keep it beside the resting figure through steps and turns. Cap the
  // offset at one ring width so a long bow cannot push it into the crowd.
  const spr = heroSprite(p), rest = idleFrame(spr, 0);
  const radius = Math.max(rest.w / 2 - rest.box[0], rest.box[2] - rest.w / 2) / spr.hires;
  const reach = Math.min(HERO_MARK.rx * 2, radius + f.width / 2 + 1) + (soft ? 0 : 4 * (1 - t) ** 3);
  const x = Math.round((p.x - c.x) * S) + p.guardSide * reach * S;
  const y = Math.round((p.y - c.y) * S) - (8 + (soft ? 0 : 6 * t)) * S;
  ctx.globalAlpha = Math.min(1, (1 - t) * 2) * (soft ? 0.7 : 1);
  ctx.drawImage(f, Math.round(x - f.width * S / 2), Math.round(y - f.height * S / 2), f.width * S, f.height * S);
  ctx.globalAlpha = 1;
}

// Canvases the size of the screen, drawn into and laid over the scene within a frame: 0 the unlit
// layers' (Game.drawUnlit) and a death blast's (drawDeathFx), 1 that blast in its colour (deathTint).
// Each comes cleared, drawn into as the scene is (no smoothing).
// Each canvas's 2D context is kept beside it: asked for again every frame it cost a little each time.
const layers = [null, null], layerCtx = [null, null];
let crowded;
function screenLayer(i, c) {
  const w = Math.max(1, c.pxW), h = Math.max(1, c.pxH);
  let cv = layers[i];
  if (!cv) {
    cv = layers[i] = makeCanvas(w, h);
    layerCtx[i] = cv.getContext('2d');
  } else if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  const l = layerCtx[i];
  l.globalCompositeOperation = 'source-over';
  l.globalAlpha = 1;
  l.imageSmoothingEnabled = false;
  l.clearRect(0, 0, w, h);
  return l;
}
// The unlit layer's cells, UNLIT_CELL screen px square (Game.drawUnlit): which hold a glow drawn so
// far this frame, a figure's (FIGURE: a foe's, a minion's, a boss's), one standing still (STILL: a
// prop's, a crypt's) or one on the ground (GROUND: a pickup's); and whether any was drawn at all.
const UNLIT_CELL = 16, FIGURE = 1, STILL = 2, GROUND = 4, ANY_GLOW = FIGURE | STILL | GROUND;
let cells = new Uint8Array(0), cellsW = 0, cellsH = 0, unlitAny = 0;
function unlitCells(c) {
  cellsW = Math.ceil(c.pxW / UNLIT_CELL);
  cellsH = Math.ceil(c.pxH / UNLIT_CELL);
  if (cells.length < cellsW * cellsH) cells = new Uint8Array(cellsW * cellsH);
  else cells.fill(0, 0, cellsW * cellsH);
  unlitAny = 0;
}
// The cells under a screen rectangle: marked with `bit` (unlitMark), or whether any holds one of
// `bits` (unlitUnder).
function unlitMark(X, Y, w, h, bit) {
  unlitAny |= bit;
  const x0 = Math.max(0, Math.floor(X / UNLIT_CELL)), x1 = Math.min(cellsW - 1, Math.floor((X + w) / UNLIT_CELL));
  const y0 = Math.max(0, Math.floor(Y / UNLIT_CELL)), y1 = Math.min(cellsH - 1, Math.floor((Y + h) / UNLIT_CELL));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cells[y * cellsW + x] |= bit;
}
function unlitUnder(X, Y, w, h, bits) {
  const x0 = Math.max(0, Math.floor(X / UNLIT_CELL)), x1 = Math.min(cellsW - 1, Math.floor((X + w) / UNLIT_CELL));
  const y0 = Math.max(0, Math.floor(Y / UNLIT_CELL)), y1 = Math.min(cellsH - 1, Math.floor((Y + h) / UNLIT_CELL));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (cells[y * cellsW + x] & bits) return true;
  return false;
}
// Where a thing of the scene was drawn this frame, as its own draw drew it: DRAWN [X, Y, w, h] on
// the screen, and its picture (drawnImg) and alpha (drawnAlpha). A foe its picture (Enemy _img) over
// its rounded rectangle, a minion by Minion.rect, a tree, a box, a crypt or a shrine (a spent one
// dimmed) its frame over its rectangle (_rect). False if it wasn't drawn whole: a foe or a minion
// still rising out of the ground (as drawNightEdge's cut leaves it).
const DRAWN = [0, 0, 0, 0];
let drawnImg = null, drawnAlpha = 1;
function drawnAs(o, c) {
  if (o.minion) {
    if (o.rise > 0) return false;
    const m = o.rect(c);
    DRAWN[0] = m.X;
    DRAWN[1] = m.Y;
    DRAWN[2] = m.w;
    DRAWN[3] = m.h;
    drawnImg = m.img;
    drawnAlpha = o.life < 1 ? o.life : 1;
    return true;
  }
  const r = o._rect;
  if (!r) return false;
  if (o.def) {
    if (!o._img || (o.spawnT > 0 && o.def.rise)) return false;
    DRAWN[0] = Math.round(r[0]);
    DRAWN[1] = Math.round(r[1]);
    DRAWN[2] = Math.round(r[2]);
    DRAWN[3] = Math.round(r[3]);
    drawnImg = o._img;
    drawnAlpha = o.spawnT > 0 ? o.alpha * (1 - o.spawnT / o.spawnMax) : o.alpha;
    return true;
  }
  DRAWN[0] = r[0];
  DRAWN[1] = r[1];
  DRAWN[2] = r[2];
  DRAWN[3] = r[3];
  drawnImg = r[4].c;
  drawnAlpha = o.shrine && o.used ? 0.6 : 1;
  return true;
}
// What drawnAs found, cut out of the unlit layer l (as much as it covers: its alpha) where a glow
// of `bits` lies under it.
function unlitCut(l, bits) {
  if (!unlitUnder(DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3], bits)) return;
  l.globalCompositeOperation = 'destination-out';
  l.globalAlpha = drawnAlpha;
  l.drawImage(drawnImg, DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3]);
  l.globalCompositeOperation = 'source-over';
  l.globalAlpha = 1;
}
const DEATH_LOOKS_DRAWN = []; // the looks of a pass (Game.drawDeathFx), gathered anew each time
// Layer 0 laid over ctx in colour col (in ctx's own way: added, in the glow pass): its hue and
// saturation col's, its lightness and its alpha its own (the 'color' blend, cut back to its shape).
function deathTint(ctx, c, col) {
  const a = layers[0], t = screenLayer(1, c);
  t.drawImage(a, 0, 0);
  t.globalCompositeOperation = 'color';
  t.fillStyle = col;
  t.fillRect(0, 0, a.width, a.height);
  t.globalCompositeOperation = 'destination-in';
  t.drawImage(a, 0, 0);
  t.globalCompositeOperation = 'source-over';
  ctx.drawImage(layers[1], 0, 0, c.pxW, c.pxH);
}
// Whether a figure drawn after the hero stands over him: its body overlaps his on the screen.
function standsOver(o, p) {
  const r = o._rect, q = p._rect;
  if (!r || !q) return Math.abs(o.x - p.x) < 9 && o.y > p.y && o.y - p.y < 14;
  return r[0] < q[0] + q[2] && r[0] + r[2] > q[0] && r[1] < q[1] + q[3] && r[1] + r[3] > q[1];
}
export function onScreen(c, x, y, m) {
  return x > c.x - m && x < c.x + c.W + m && y > c.y - m && y < c.y + c.H + m * 1.5;
}

// Some browsers pay for copying each WebGL pass back into the 2D
// canvas. Measure actual draws, never a slow update, a hidden tab or the
// refresh rate. Reuse the artwork-scale path even on an empty field if
// full-size compositing alone repeatedly costs most of a 30 Hz frame.
function drawTimed(g, ctx, canShrink) {
  const pace = g.fieldPace;
  const start = performance.now();
  g.drawField(ctx);
  const elapsed = performance.now() - start;
  if (canShrink) {
    pace.slow = elapsed >= 25 ? pace.slow + 1 : 0;
  } else if (!pace.decided) {
    // At native scale, compare a short stretch of ordinary frames with
    // the same renderer's Canvas path. Require a clear, sustained win
    // before keeping it. No double drawing and no switch on a fast GPU.
    if (pace.canvas) {
      if (elapsed < pace.best * .8) pace.wins++;
      if (++pace.tried >= 6) {
        pace.canvas = pace.wins >= 4;
        pace.decided = true;
      }
    } else if (elapsed < 20) {
      pace.late = 0;
      pace.best = Infinity;
    } else {
      pace.best = Math.min(pace.best, elapsed);
      if (++pace.late === 4) {
        pace.canvas = canTryCanvas();
        pace.decided = !pace.canvas;
      }
    }
  }
  return elapsed;
}

export const SceneDraw = {
  // The world's drifting overlay (the forest's fog) and the weather over it (draw).
  drawSkies(ctx, c) {
    if (this.world.drawOverlay) this.world.drawOverlay(ctx, c, this.clock);
    // The duststorm's blinding sand over the fog, the storm's grains blowing over it (game/hazards/haze.js).
    if (this.hazards) this.hazards.drawOverlay(ctx, c);
    if (this.weather) this.weather.draw(ctx, c);
  },

  // The unlit layers (eyes, embers, a foe's marks, a boss's burning rim, a crypt's door, a prop's
  // glowing parts, a pickup's shine) over the lit scene, but never over what stands in front of them
  // (the horde's eyes and the gems under a boss never on his body, no eyes floating on the canopies,
  // an ember tree's cracks and a crypt's door never glowing over the monsters before them). They go
  // into a layer of their own in the order the scene was drawn (the pickups on the ground, the
  // y-sorted list, the bosses over it all), each thing cutting its shape out of the glows behind it
  // before its own go on, as drawNightEdge cuts the night layer; and only where a glow already lies
  // (UNLIT_CELL). Solid figures hide the glowing eyes of the ranks behind them. A fading
  // or ghostly one still lets them shine through. Pickups stay visible at their feet. The hero,
  // drawn last over it all, cuts nothing; his own glow goes with him (drawHero).
  drawUnlit(ctx, c, list, tops, p) {
    const gpu = this.fieldPace?.canvas ? null : gpuBatch();
    const l = gpu ? gpu.begin(c.pxW, c.pxH) : screenLayer(0, c);
    unlitCells(c);
    const S = c.S;
    for (const pk of this.pickups) {
      pk.drawEmissive(l);
      const r = pk._rect;
      if (r) unlitMark(r[0], r[1], r[2], r[3], GROUND);
    }
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === p) continue;
      const figure = !!(o.def || o.minion);
      const drawn = drawnAs(o, c);
      const bits = !figure ? ANY_GLOW : drawnAlpha === 1 ? STILL | FIGURE : STILL;
      if (drawn && (unlitAny & bits)) unlitCut(l, bits);
      if (figure) {
        o.drawEmissive(l, c);
        // A foe's marks (a brand, a curse, a confusion) stand over its head.
        if (drawn) unlitMark(DRAWN[0], DRAWN[1] - 14 * S, DRAWN[2], DRAWN[3] + 14 * S, FIGURE);
      } else if (o.crypt) {
        this.drawCryptEmissive(l, o);
        if (drawn && !o.sealed && o._rect[4].em) unlitMark(DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3], STILL);
      } else if (!o.shrine && this.world.drawPropEmissive) {
        this.world.drawPropEmissive(l, o);
        if (drawn && o._rect[4].em) unlitMark(DRAWN[0], DRAWN[1], DRAWN[2], DRAWN[3], STILL);
      }
    }
    for (const e of tops) {
      const drawn = drawnAs(e, c);
      if (drawn) unlitCut(l, ANY_GLOW);
      e.drawEmissive(l, c);
      if (drawn) unlitMark(DRAWN[0], DRAWN[1] - 14 * S, DRAWN[2], DRAWN[3] + 14 * S, FIGURE);
    }
    if (unlitAny) ctx.drawImage(l.canvas, 0, 0, c.pxW, c.pxH);
  },

  // What a boss's or a lord's death blast throws (deathBlast) in one of the effects' passes
  // ('drawGround', 'draw', or 'drawGlow' as light is added): each look's into a layer of its own,
  // laid on in its colour (deathTint) with its lights in their own key (lightAs); a fire's (Azgaroth's,
  // the Pit Lord's) as it is.
  drawDeathFx(ctx, c, pass) {
    const looks = DEATH_LOOKS_DRAWN;
    looks.length = 0;
    for (const e of this.effects) if (e.deathLook && e[pass] && !looks.includes(e.deathLook)) looks.push(e.deathLook);
    for (const look of looks) {
      this.lightAs = look.light;
      const l = look.col ? screenLayer(0, c) : ctx;
      if (l !== ctx && pass === 'drawGlow') l.globalCompositeOperation = 'lighter';
      for (const e of this.effects) if (e.deathLook === look && e[pass]) e[pass](l, c);
      if (l !== ctx) deathTint(ctx, c, look.col);
      this.lightAs = null;
    }
  },

  draw(ctx) {
    this.syncCam();
    const c = this.cam;
    // At 1080p the compositing passes work on nine screen pixels per art
    // pixel. Under sustained load, compose at art resolution instead. Use
    // the same field of view and integer upscale, leaving the HUD untouched.
    // Six full weapons or a carpet of drops can cost as much to draw
    // as a horde. Only switch after six expensive draws in a row and
    // keep the scale until the field quiets down.
    const drops = this.pickups?.length || 0;
    const fx = (this.projectiles?.length || 0) + (this.effects?.length || 0);
    // A full loadout in the open can keep hundreds of particles in
    // flight even between salvos. A short lull must not flip the scale.
    const loaded = !this.inCrypt && this.player?.weapons?.length >= MAX_WEAPONS;
    const canShrink = c.S >= 2 && Number.isInteger(c.S) && c.pxW > 0 && c.pxH > 0;
    let pace = this.fieldPace;
    if (!pace || pace.w !== c.pxW || pace.h !== c.pxH || pace.scale !== c.S) {
      const resize = !!pace;
      pace = this.fieldPace = { w: c.pxW, h: c.pxH, scale: c.S, slow: 0, canvas: false,
        decided: false, late: 0, tried: 0, wins: 0, best: Infinity };
      if (resize) this.crowdedFrames = 0;
    }
    const quiet = !loaded && this.enemies.length < 400 && drops < 120 && fx < 24;
    if (!canShrink) this.crowdedFrames = 0;
    else if (pace.slow >= 6) this.crowdedFrames = 6;
    else if (quiet) this.crowdedFrames = 0;
    if ((this.crowdedFrames || 0) < 6) {
      const volley = loaded && (fx >= 16 || this.particles?.n >= 500);
      const heavy = canShrink && !quiet && (volley || this.enemies.length >= 700 || drops >= 256 || fx >= 64);
      const elapsed = drawTimed(this, ctx, canShrink);
      this.crowdedFrames = heavy && elapsed > 15 ? (this.crowdedFrames || 0) + 1 : 0;
      return;
    }
    const scale = c.S, width = c.pxW, height = c.pxH;
    const w = Math.ceil(width / scale), h = Math.ceil(height / scale);
    if (!crowded || crowded.width !== w || crowded.height !== h) crowded = makeCanvas(w, h);
    const x = c.x, y = c.y;
    try {
      c.S = 1;
      c.pxW = w;
      c.pxH = h;
      drawTimed(this, crowded.getContext('2d'), false);
    } finally {
      c.S = scale;
      c.pxW = width;
      c.pxH = height;
      c.x = x;
      c.y = y;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(crowded, 0, 0, w * scale, h * scale);
  },

  drawField(ctx) {
    const c = this.cam;
    const S = c.S;
    // Screen shake offsets the camera for this frame only. The camera sits on
    // whole screen pixels, so a fractional scale keeps a steady pixel pattern.
    // It is put there from the hero's own place, rounded, less his offset from the damped camera,
    // rounded: two separate roundings, the camera's and his, would beat against each other as he
    // walked, and he would twitch a screen pixel to and fro against the world. So he moves on the
    // screen only as that offset does, the world still in whole pixels. The shake's two rolls, x
    // then y.
    const sh = this.trauma * this.trauma;
    const bx = c.x, by = c.y, p = this.player;
    const shx = (Math.random() - 0.5) * 9 * sh, shy = (Math.random() - 0.5) * 9 * sh;
    c.x = (Math.round(p.x * S) - Math.round((p.x - bx - shx) * S)) / S;
    c.y = (Math.round(p.y * S) - Math.round((p.y - by - shy) * S)) / S;

    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    this.world.drawGround(ctx, c, this.clock);

    // Decals.
    for (const d of this.decals) {
      const a = Math.min(1, (d.life - d.t) / 3) * 0.85;
      if (a <= 0) continue;
      const sx = (d.x - c.x) * S, sy = (d.y - c.y) * S;
      if (sx < -40 || sy < -40 || sx > c.pxW + 40 || sy > c.pxH + 40) continue;
      ctx.globalAlpha = a;
      ctx.drawImage(d.img, Math.round(sx - (d.img.width * S) / 2), Math.round(sy - (d.img.height * S) / 2), d.img.width * S, d.img.height * S);
    }
    ctx.globalAlpha = 1;
    if (this.world.drawGroundProps) this.world.drawGroundProps(ctx, c, this.clock);
    for (const d of this.crypts) {
      if (!d.spr?.apron || !onScreen(c, d.x, d.y, 60)) continue;
      const step = d.spr.step;
      ctx.drawImage(step, Math.round((d.x - 28 - c.x) * S), Math.round((d.y - 7 - c.y) * S), step.width * S, step.height * S);
    }
    const seals = this.world.seals;
    if (seals?.sites && !p.dead) seals.drawGround(ctx, c, this.time);
    // A gust gathering on the snow, under everything standing (game/hazards/gusts.js).
    if (this.hazards) this.hazards.drawGround(ctx, c);

    for (const e of this.effects) if (e.drawGround && !e.deathLook) e.drawGround(ctx, c);
    this.drawDeathFx(ctx, c, 'drawGround');
    // Ground loot and shadows share a batch. Both go under the actors
    // and stay out of the weapon mask. There can be hundreds of gems.
    const gpu = this.fieldPace?.canvas ? null : gpuBatch();
    const sctx = gpu ? gpu.begin(c.pxW, c.pxH) : ctx;
    if (gpu) gpu.mask = MASK_SKIP;
    for (const pk of this.pickups) pk.draw(sctx, c);

    // Y-sorted actors and props. Bosses and crypt lords aren't among them: they stand over it all.
    // In a crypt a foe behind a wall from the hero isn't drawn at all (inView), nor its night layer.
    const list = this.drawList, tops = this.topList;
    list.length = 0;
    tops.length = 0;
    this.world.collectProps(c, list);
    for (const s of this.shrines) list.push(s);
    for (const d of this.crypts) if (onScreen(c, d.x, d.y, 60)) list.push(d);
    const scenery = list.length;
    // And how many of the horde flash on the screen this frame (enemies.js FLASH_CROWD), counted as
    // they are gathered, before any is drawn.
    let struck = 0, pressure = 0;
    for (const e of this.enemies) {
      if (this.inCrypt && !this.world.seenAt(e.x, e.y)) continue;
      if (e.dead || !onScreen(c, e.x, e.y, 60) || !this.inView(e)) continue;
      if (!e.prop && pressure < 9) {
        const d2 = (e.x - p.x) ** 2 + (e.y - p.y) ** 2;
        if (d2 < 1600) pressure += 1 - d2 / 1600;
      }
      if (e.boss || e.lord) tops.push(e);
      else {
        list.push(e);
        if (e.flash > 0 && !e.prop) struck++;
      }
    }
    this.flashCrowd = struck;
    const packed = list.length - scenery >= 384;
    for (const m of this.minions) if (onScreen(c, m.x, m.y, 60)) list.push(m);
    list.push(p);
    if (packed) {
      sortRanks(list, c);
      frontRanks(list, c);
    } else list.sort((a, b) => a.y - b.y);
    // Shadows use the same visible ranks as the figures, including the bosses set aside.
    // At high density, keep the shadow quads in the figure batch to avoid an extra
    // full-screen copy. Neither those nor the hero's rings belong in the weapons' mask.
    const joined = packed && gpu;
    for (const o of list) {
      if ((o.def || o.minion) && onScreen(c, o.x, o.y, 40)) o.drawShadow(sctx, c);
    }
    for (const e of tops) if (onScreen(c, e.x, e.y, 40)) e.drawShadow(sctx, c);
    if (gpu && !joined && gpu.count) ctx.drawImage(gpu.canvas, 0, 0);
    if (!p.dead) {
      const shd = shadowSprite(10);
      const floor = joined || ctx;
      floor.globalAlpha = 0.55;
      floor.drawImage(shd, Math.round((p.x - c.x) * S) - Math.round((shd.width * S) / 2), Math.round((p.y - c.y) * S) - Math.round((shd.height * S) / 2), shd.width * S, shd.height * S);
      floor.globalAlpha = 1;
      this.drawHeroRing(floor, c);
    }
    // The hero keeps his place in the sort, for what stands in front of him and the night's cut,
    // but is drawn only at the end, over everything (drawHero).
    if (!p.dead) this.placePlayer(c);
    // Whether a foe, a minion or a boss stands in front of the hero (his ring goes over it).
    let covered = false, after = false;
    // Where the GPU draws, all of them on its batch in this order, laid over the scene as one
    // picture; each quad also told its part in the weapons' mask (horde-over.js maskRole): a monster
    // or a raised dead shown, one still rising left out, a tree, a box, a shrine or a crypt cutting
    // out what it hides. `shown`: whether a monster or a raised dead is among them.
    const fig = joined || (gpu ? gpu.begin(c.pxW, c.pxH) : null), dc = fig || ctx;
    let shown = false;
    for (const o of list) {
      if (o === p) {
        after = true;
        continue;
      }
      if (fig) {
        const role = maskRole(o);
        fig.mask = role;
        if (role === MASK_SHOW) shown = true;
      }
      if (o.shrine) this.drawShrine(dc, c, o);
      else if (o.crypt) this.drawCrypt(dc, c, o);
      else if (o.def || o.minion) {
        o.draw(dc, c);
        if (after && !covered && !o.prop && standsOver(o, p)) covered = true;
      } else this.world.drawProp(dc, c, o, this.clock);
    }
    if (fig && fig.count) ctx.drawImage(fig.canvas, 0, 0);
    // A Survival map's traps told over whatever stands on them (never hidden under the horde's feet
    // without a tell): the quicksand pools and ice sheets by the hero outlined
    // (Forest.drawTerrainTells), a gust's ring and snow (game/hazards/gusts.js). Neither in the Darkwood.
    if (this.world.drawTerrainTells) this.world.drawTerrainTells(ctx, c);
    if (this.hazards) this.hazards.drawOver(ctx, c);
    // The weapons' shots and blasts over the trees and boxes, under the monsters (horde-over.js).
    const armed = this.projectiles.length > 0 || this.effects.length > 0;
    // The mask from the batch's own quads drawn again (GLBatch.replayMask), or the 2D way.
    let horde = armed && (fig && fig.count && fig.replayMask() ? maskFromLayer(c, fig.canvas, shown) : maskHorde(c, list, p));
    const shots = horde ? beginShots(c) : ctx;
    for (const pr of this.projectiles) pr.draw(shots, c);
    for (const e of this.effects) if (e.draw && !e.deathLook) e.draw(shots, c);
    if (horde) putShots(ctx);
    // A boss's or a lord's death blast over the horde: no weapon's, the night's great moment
    // (deathBlast). Under the bosses still standing and the hero.
    this.drawDeathFx(ctx, c, 'draw');
    // The particles on the GPU's batch where it draws, laid over as one picture.
    if (gpu) {
      this.particles.draw(gpu.begin(c.pxW, c.pxH), c, false);
      if (gpu.count) ctx.drawImage(gpu.canvas, 0, 0);
    } else this.particles.draw(ctx, c, false);
    // Bosses and crypt lords over everything of the world but the hero (the trees, the horde, the
    // weapons' shots and blasts), each in a light of its own so the night can't hide it either:
    // only the hero, the HUD and its own telegraphs, on the ground, go over one. A slain one's body
    // sinking into the ground (BossFall) first, under any still standing, over its own blast.
    for (const e of this.effects) if (e.drawTop && onScreen(c, e.x, e.y, 80) && this.inView(e)) e.drawTop(ctx, c);
    tops.sort((a, b) => a.y - b.y);
    for (const e of tops) {
      e.draw(ctx, c);
      this.light(e.x, e.y - e.h * 0.5, Math.max(56, e.h * 1.6), 'white', 0.85);
      if (!covered && standsOver(e, p)) covered = true;
    }
    if (armed) horde = maskBosses(c, tops, horde);

    // Lighting.
    this.world.addLights(this);
    if (this.weather) this.weather.addLights(this);
    // An open crypt's door in its look's light (game/biomes.js crypt: the Abyss's hellgates by fire).
    const doorLight = this.look.crypt.light || 'purple';
    for (const d of this.crypts) if (!d.sealed && onScreen(c, d.x, d.y, 80)) this.light(d.x, d.y - 8, 44 + 4 * Math.sin(d.t * 2), doorLight, 0.8);
    const flick = 0.94 + 0.06 * Math.sin(this.clock * 9) * Math.sin(this.clock * 5.3);
    this.light(p.x, p.y - 6, (this.mode === 'dungeon' ? 130 : 125) * flick, 'warm', 1);
    this.light(p.x, p.y - 8, 46, 'white', 0.7);
    // The Oath of the Dark dims the night's light outside the crypts (the monsters' own lift still
    // reads the undimmed one, enemies.js nightFloor, so they stay as visible as on any night).
    // By day the lights count only as far as the sun is dimmed (lighting.js dayLightShare), the
    // world's own sun: the Oath's dimming doesn't bring the night's lights back by day.
    const amb = this.world.ambient();
    this.lighting.render(ctx, c, this.oath.dark && !this.inCrypt ? [amb[0] * 0.7, amb[1] * 0.7, amb[2] * 0.7] : amb, this.world.daylight ? dayLightShare(amb) : 1);
    // By night the vignette darkens the scene, its fog and rain with it, before the horde is
    // lifted out of it, so the far monsters at the screen's edge stand out of the dark as the
    // near ones do (enemies.js NIGHT_EDGE); the glows, shots and numbers drawn after it go over it.
    // By day the fog and weather and then the vignette go over everything, last. Its colour and
    // strength by night are the world's look's (game/biomes.js); a crypt and a Dungeon Run floor,
    // which have none, take the Darkwood's.
    const wv = this.world.vignette;
    const vig = vignette(256, 144, wv ? wv[0] : '8,6,16', this.world.daylight ? 0.18 : wv ? wv[1] : 0.7);
    if (!this.world.daylight) {
      this.drawSkies(ctx, c);
      ctx.drawImage(vig, 0, 0, c.pxW, c.pxH);
    }
    // The horde lifted out of the dark and edged in light (enemies.js NIGHT_EDGE).
    drawNightEdge(ctx, c, this, gpu ? gpu.begin(c.pxW, c.pxH) : undefined);

    // Unlit / additive layers.
    this.drawUnlit(ctx, c, list, tops, p);
    // The weapons' glows under the monsters too, lit and lifted out of the dark by now.
    if (horde) keepHorde(ctx, c);
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.effects) if (e.drawGlow && !e.deathLook) e.drawGlow(ctx, c);
    for (const pr of this.projectiles) pr.drawGlow(ctx, c);
    if (horde) putHorde(ctx);
    this.drawDeathFx(ctx, c, 'drawGlow');
    // The world's own glow over the horde (the Bloomvale's fae rings' lines: game/fae.js).
    if (this.world.drawGlow) this.world.drawGlow(ctx, c);
    for (const s of this.shrines) this.drawShrineGlow(ctx, c, s);
    for (const d of this.crypts) if (!d.sealed && onScreen(c, d.x, d.y, 60)) this.drawCryptGlow(ctx, c, d);
    this.gemGlowLast = this.gemGlowN;
    this.gemGlowN = 0;
    // Haloes and particle glows both add light. Keep the pickup order
    // for the next light map while collecting their pixels in one pass.
    const spark = gpu ? gpu.begin(c.pxW, c.pxH, true) : ctx;
    for (const pk of this.pickups) pk.drawGlow(spark, c);
    if (p.buff('ward') && !p.dead) this.drawWard(ctx, c);
    for (const s of this.eshots) s.drawGlow(ctx, c);
    for (const e of list) if (e.elite || e.boss) e.drawGlow(ctx, c);
    for (const e of tops) if (e.elite || e.boss) e.drawGlow(ctx, c);
    for (const m of this.minions) if (onScreen(c, m.x, m.y, 40)) m.drawGlow(ctx, c);
    // Their glow additive on the batch, laid over with 'lighter' (ctx's blend here).
    this.particles.draw(spark, c, true);
    if (gpu && gpu.count) ctx.drawImage(gpu.canvas, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    if (this.world.daylight) this.drawSkies(ctx, c);
    if (this.inCrypt) this.world.drawFog(ctx, c);
    if (seals?.sites && !p.dead) seals.draw(ctx, c, this.time);
    // Let the rim fade in with the local press of bodies, not the size of the whole wave.
    // Keep numbers, threats, shots and the hero's own colour above the shade.
    if (pressure > 2 && !p.dead) {
      // Centre the shade at the chest. The falloff needs to extend past
      // the tallest helmet and the end of a bow, even on a busy floor.
      const d = 122 * S, k = Math.min(1, (pressure - 2) / 7);
      ctx.globalAlpha = 0.8 * k;
      ctx.drawImage(glow('#160e24'), Math.round((p.x - c.x) * S - d / 2), Math.round((p.y - c.y - 18) * S - d / 2), d, d);
      ctx.globalAlpha = 1;
      drawCrowdRim(ctx, p, k);
    }
    this.numbers.draw(ctx, c);
    // Hostile warning outlines stay readable over spell glows, pickups, weather and the numbers.
    for (const e of this.effects) if (e.drawThreat) e.drawThreat(ctx, c);
    // The foes' shots over everything, unlit: none can be lost behind a tree, in the horde, in
    // the dark or under a damage number.
    for (const s of this.eshots) s.draw(ctx, c);
    // The hero over all of it: trees, the horde, bosses, every weapon's blast and glow, the foes'
    // shots and the numbers. Only the screen's own effects (a flash, a fade) go over him.
    this.heroCovered = covered;
    this.drawHero(ctx, c);

    // Screen-space post effects.
    if (this.world.daylight) ctx.drawImage(vig, 0, 0, c.pxW, c.pxH);
    if (p.dead && this.deathT !== undefined) this.drawFallen(ctx, c);
    // A blow's red flash (Player.hurt: as strong as the share of his health it took) over the red
    // of being near death (LOW_HEALTH: deeper the lower he is, beating with his heart), the two
    // added so a blow still shows over it, never over LOW_HEALTH.cap; by day a little stronger, as
    // sand and snow swallow red. The screen's middle stays clear, the hero and the foes on him with it.
    const lowA = p.dead ? 0 : lowHealthAlpha(p.hp / p.maxHp, p.heartEvery - p.heartT, this.settings.softFlash === true);
    if (this.hurtFlash > 0 || lowA > 0) {
      ctx.globalAlpha = Math.min(LOW_HEALTH.cap, (lowA + this.hurtFlash * 0.7) * (this.world.daylight ? 1.25 : 1));
      ctx.drawImage(vignette(256, 144, '200,20,40', 0.9), 0, 0, c.pxW, c.pxH);
      ctx.globalAlpha = 1;
    }
    drawDawnLight(ctx, c, this); // a night won: the light sweeping the field, the sun's rays
    if (this.whiteFlash > 0) {
      ctx.globalAlpha = Math.min(this.settings.softFlash ? FLASH_SOFT : 0.85, this.whiteFlash);
      ctx.fillStyle = '#fff8e8';
      ctx.fillRect(0, 0, c.pxW, c.pxH);
      ctx.globalAlpha = 1;
    }
    if (this.fade > 0) {
      ctx.globalAlpha = Math.min(1, this.fade);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, c.pxW, c.pxH);
      ctx.globalAlpha = 1;
    }
    c.x = bx;
    c.y = by;
  },

  // The Ward Bubble round the hero: a shimmering shell, flickering in its last second.
  drawWard(ctx, c) {
    const p = this.player, S = c.S, t = this.clock, left = p.buffs.get('ward').t;
    const sx = (p.x - c.x) * S, sy = (p.y - 10 - c.y) * S, R = 17 * S * (1 + 0.03 * Math.sin(t * 6));
    const soft = this.settings.softFlash === true;
    const a = left >= 1 ? 1 : soft ? 0.3 + 0.7 * left : 0.4 + 0.4 * Math.sin(t * 30);
    const gr = ctx.createRadialGradient(sx, sy, R * 0.55, sx, sy, R);
    gr.addColorStop(0, 'rgba(44,232,245,0)');
    gr.addColorStop(1, 'rgba(44,232,245,0.45)');
    ctx.globalAlpha = a;
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(sx, sy, R, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#d6fbff';
    ctx.lineWidth = Math.max(1, S * 0.6);
    ctx.globalAlpha = a * (soft ? 0.55 : 0.55 + 0.25 * Math.sin(t * 5));
    ctx.beginPath();
    ctx.arc(sx, sy, R, 0, TAU);
    ctx.stroke();
    // A sheen that turns round the shell.
    ctx.globalAlpha = a * 0.8;
    ctx.lineWidth = Math.max(1, S);
    ctx.beginPath();
    ctx.arc(sx, sy, R * 0.82, t * 1.7, t * 1.7 + 0.9);
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  // The hero placed (placePlayer) and drawn alone, his picture only: no ring, hold or glow (the
  // run draws him whole in drawHero). Fallen, nothing: he is drawn after the world has drained
  // (drawFallen).
  drawPlayer(ctx, c) {
    const p = this.player;
    if (p.dead) return;
    this.placePlayer(c);
    drawHeroFigure(ctx, p);
  },

  // Where the hero stands on the screen this frame and in which picture (hero-stage.js placeHero).
  placePlayer(c) {
    placeHero(this, c);
  },

  // The hero falls in colour over the darkening field, anchored where the blow landed.
  drawFallen(ctx, c) {
    const p = this.player, D = this.deathTiming, t = this.deathT, S = c.S;
    const k = clamp(t / D.drain, 0, 1);
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = k;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.45 * k;
    ctx.fillStyle = '#05040a';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    ctx.globalAlpha = 1;
    const spr = heroSprite(p), flash = t < D.flash;
    let fr = idleFrame(spr, 0);
    if (spr.fall) {
      // Freeze the pose that actually took the hit, then play the fall once and hold it.
      fr = flash ? (p._rect?.[4] ?? fr) : spr.fall.frames[spr.fall.frameAt(t)];
    }
    const anchorY = spr.fall && !flash ? spr.fall.anchorY : spr.anchorY;
    const pixelScale = S / (spr.hires || 1);
    const flip = spr.fall && p._rect ? p._rect[5] : p.face < 0;
    const img = flash ? fr.white(flip) : fr.get(flip);
    ctx.save();
    ctx.translate(Math.round((p.x - c.x) * S), Math.round((p.y - c.y) * S));
    if (!spr.fall) ctx.rotate(ease.outBack(clamp(t / D.fall, 0, 1)) * (Math.PI / 2) * (flip ? -1 : 1));
    ctx.drawImage(img, Math.round((-img.width * pixelScale) / 2), Math.round(-anchorY * pixelScale), img.width * pixelScale, img.height * pixelScale);
    ctx.restore();
  },

  // The ring on the ground under the hero (HERO_MARK): his colour, pulsing; red when he is low.
  // His ultimate ready to fire, a second ring round it in the fury orb's pink, pulsing until it is
  // fired (FURY_READY), at low health too, when its launch's grace matters most.
  // k: how strongly (drawHero draws them again over the crowd).
  drawHeroRing(ctx, c, k = 1) {
    const p = this.player, M = HERO_MARK, S = c.S;
    const low = p.hp / p.maxHp < M.low;
    const sx = Math.round((p.x - c.x) * S), sy = Math.round((p.y - c.y) * S) + Math.round(S);
    const img = groundRing(M.rx, M.ry, low ? M.hurt : p.hero.color, M.w);
    const soft = this.settings.softFlash === true;
    ctx.globalAlpha = k * (soft ? 0.8 : 0.7 + (low ? 0.3 : 0.2) * Math.sin(this.clock * (low ? 9 : 3)));
    ctx.drawImage(img, sx - Math.round((img.width * S) / 2), sy - Math.round((img.height * S) / 2), img.width * S, img.height * S);
    if (p.fury >= 100 && !p.ult && !p.ultLocked) {
      const F = FURY_READY, rdy = groundRing(M.rx + F.grow, M.ry + F.grow, F.color);
      ctx.globalAlpha = k * (soft ? 0.7 : 0.55 + 0.35 * Math.sin(this.clock * F.rate));
      ctx.drawImage(rdy, sx - Math.round((rdy.width * S) / 2), sy - Math.round((rdy.height * S) / 2), rdy.width * S, rdy.height * S);
    }
    ctx.globalAlpha = 1;
  },

  // The hero, last of the world (HERO_MARK): over everything but the screen's own effects and the
  // HUD, unlit, as his own light shows him in full anyway; and when something stands in front of
  // him, his ring over it first, so it is never lost in the crowd.
  drawHero(ctx, c) {
    const p = this.player;
    if (p.dead || !p._rect) return;
    if (this.heroCovered && !(p.ult && p.ult.type === 'shadowdance')) this.drawHeroRing(ctx, c);
    if (p.held || p.sink > 0) this.drawHold(ctx, c);
    drawHeroFigure(ctx, p);
    drawHeroEmissive(ctx, p);
    const cap = p.buffs?.get('wildcap');
    if (cap) drawWildSpores(ctx, p, cap, this.settings.softFlash);
    if (p.hero.id === 'sentinel') {
      const blade = this.mainWeapon();
      if (blade && watchbladeBashReady(blade)) drawBashLight(ctx, p, this.clock, this.settings.softFlash);
    }
    // Let the hit flash read even as the weapon sweeps across it.
    const sinceGuard = this.clock - p.guardAt;
    if (sinceGuard >= 0 && sinceGuard < 0.5) drawGuard(ctx, c, p, sinceGuard, this.settings.softFlash);
  },

  // What a Survival map's ground does to the hero, drawn just under him so no crowd hides it (every
  // trap readable). Wading in quicksand, the sinking swirl he wades in (art/terrain.js
  // fx_quicksand), as strong as he is sunk (Player.sink); it slows him and never holds him, so it
  // has no clock. Frozen by a gust (Player.held), the hold's clock, an arc
  // round his feet running down as the hold does, in the ice's colour (how long it holds him too).
  drawHold(ctx, c) {
    const p = this.player, h = p.held, S = c.S, M = HERO_MARK, lw = Math.max(1, Math.round(S));
    const sx = Math.round((p.x - c.x) * S), sy = Math.round((p.y - c.y) * S) + S;
    const spr = p.sink > 0 && SPR.fx_quicksand;
    if (spr) {
      const img = spr.frames[Math.floor(this.clock * (spr.fps || 5)) % spr.frames.length].c, w = img.width * S, hh = img.height * S;
      ctx.globalAlpha = 0.8 * Math.min(1, p.sink / QUICKSAND.sink);
      ctx.drawImage(img, Math.round(sx - w / 2), Math.round(sy - hh / 2), w, hh);
    }
    if (h) {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#9ee7ff';
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.ellipse(sx, sy, (M.rx + 3) * S, (M.ry + 2) * S, 0, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(h.t / h.max, 0, 1));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },

  drawShrine(ctx, c, s) {
    const S = c.S;
    // Its type's altar (art/props.js), burning or shining at its own pace until used, then still.
    const spr = SPR['shrine_' + s.type];
    const fr = spr.frames[s.used ? 0 : Math.floor(s.t * (spr.fps || 0)) % spr.frames.length];
    const img = s.used ? fr.variant('dim', TINTS.dim, false) : fr.c;
    const w = img.width * S, h = img.height * S;
    const X = Math.round((s.x - c.x) * S - w / 2), Y = Math.round((s.y - c.y) * S - h + S);
    ctx.globalAlpha = s.used ? 0.6 : 1;
    ctx.drawImage(img, X, Y, w, h);
    ctx.globalAlpha = 1;
    s._rect = [X, Y, w, h, fr]; // what it hides of the horde's night layer (drawNightEdge)
  },

  drawCrypt(ctx, c, d) {
    const beat = d.spr.apron && !this.settings.softFlash ? Math.floor(d.t * 4) % 4 : 0;
    const S = c.S, fr = d.spr.frames[d.sealed ? 1 : beat ? beat + 1 : 0], img = fr.c;
    const w = img.width * S, h = img.height * S;
    const X = Math.round((d.x - c.x) * S - w / 2), Y = Math.round((d.y - c.y) * S - h + S);
    ctx.drawImage(img, X, Y, w, h);
    d._rect = [X, Y, w, h, fr];
  },

  drawCryptEmissive(ctx, d) {
    if (!d._rect || d.sealed) return;
    const [X, Y, w, h, fr] = d._rect;
    if (fr.em) ctx.drawImage(fr.em, X, Y, w, h);
  },

  drawCryptGlow(ctx, c, d) {
    const S = c.S;
    const sx = (d.x - c.x) * S, sy = (d.y - 7 - c.y) * S;
    const hold = clamp((d.push || 0) / CRYPT_PUSH, 0, 1);
    const t = this.settings.softFlash ? 0 : d.t;
    const sz = (28 + 3 * Math.sin(t * 2) + 10 * hold) * S;
    ctx.globalAlpha = 0.6;
    ctx.drawImage(glow(this.look.crypt.glow || '#8f5bb0'), sx - sz / 2, sy - sz / 2, sz, sz);
    if (d.spr.apron) {
      const r = (14 + 2 * Math.sin(t * 3) + 10 * hold) * S;
      ctx.globalAlpha = 0.37 + 0.41 * hold;
      const lamp = glow(this.look.crypt.glow || '#8f5bb0');
      for (let side = -1; side <= 1; side += 2)
        ctx.drawImage(lamp, sx + side * 15.5 * S - r / 2, sy - 11 * S - r / 2, r, r);
    }
    ctx.globalAlpha = 1;
  },

  drawShrineGlow(ctx, c, s) {
    if (s.used) return;
    const S = c.S;
    const col = SHRINE_COLORS[s.type];
    const sx = (s.x - c.x) * S, sy = (s.y - 15 - c.y) * S;
    const sz = (26 + 4 * Math.sin(s.t * 3)) * S;
    ctx.drawImage(glow(col), sx - sz / 2, sy - sz / 2, sz, sz);
    ctx.drawImage(glow(col), sx - sz / 4, sy - sz / 4, sz / 2, sz / 2);
    this.light(s.x, s.y - 12, 70, s.type === 'fury' ? 'red' : s.type === 'haste' ? 'cyan' : s.type === 'fortune' ? 'gold' : s.type === 'wisdom' ? 'purple' : 'green', 0.9);
    // A sparkle on a fifth of draws, but none put out while the particles stand still (paused,
    // choosing, over: update stops short of them), where they would pile up on the shrine. Its dice
    // are rolled all the same, so the dice after them fall alike either way (seeded runs, the tests).
    if (Math.random() < 0.2) {
      const x = s.x + rand(-4, 4), life = rand(10, 25);
      const still = this.screenUp || this.state === 'over';
      if (!still) this.particles.emit(x, s.y - 14, 0, 0, 0, life, 0.8, 1, PC.w, P.GLOW | P.FADE, 0);
    }
  },
};
