// The village between runs: the screen where the hero chosen in the hero menu walks a small town
// at dusk (game/village.js holds the town itself) up to Nanni, who buys and sells gear, Kessa
// Knucklebones, who gambles it, the stash chest every hero shares and the lodge, whose door opens
// the Armory's screen (the permanent upgrades), and out by the gate to the trial screen. The hero
// menu's ENTER VILLAGE leads here, and so does the results' RETURN TO VILLAGE; Esc goes back to
// the hero menu, the gate on to the trial screen.
//
// The screen steers the hero, follows him with the camera, draws the town and him in it, floats a
// prompt over whoever he stands by and opens their panel (ui/village-shop.js). Every trade there is
// saved at once (ui/village-trade.js); nothing of the run's rules applies here, for no run is going.
// The rules that do: a standing hero never turns (game/facing.js), nothing but the walls ever
// moves him, Space, E and Q do nothing, and every screen works with keys, a pad, a mouse and a
// finger. Nothing here rolls a die: the town is fixed, its flicker runs by the screen's own clock.
//
// It has a frame(dt) (main.js calls it in place of draw) and draws the world on view.ctx and the UI
// on view.uctx itself, as GameScreen does. It has no property named `game`: main.js and the
// developer panel read screen.game as a running Game. The hero is a HeroStage (figure,
// game/hero-stage.js), as the hero screen's showcase's is (ui/hero-showcase.js).

import { input, padKey } from '../engine/input.js';
import { sfx, playMusic } from '../engine/audio.js';
import { view } from '../engine/view.js';
import { saveSettings } from '../engine/storage.js';
import { clamp, damp } from '../engine/util.js';
import { drawText, textWidth, wrapText, fitText, dim } from './ui.js';
import { buttonFace, buttonShade } from './skin.js';
import { goldTag } from './screens.js';
import { HeroStage } from '../game/hero-stage.js';
import { faceAlong } from '../game/facing.js';
import { Lighting } from '../game/lighting.js';
import { vignette, shadowSprite, ringSprite } from '../game/fxsprites.js';
import { Village, VILLAGE, VT } from '../game/village.js';
import { moveFor } from '../data/difficulty.js';
import { metaBonuses } from '../shared/profile.js';
import { demoHeroAllowed } from '../shared/demo.js';
import { VillageTrade } from './village-trade.js';
import { VillagePanel } from './village-shop.js';

// The line a first visit ever shows, for WELCOME seconds.
const WELCOME_TEXT = 'Your village between runs. Pick a stop below, or walk there.';
// The village's stops, in the order of their buttons along the foot and of their number keys: who
// trades, the chest, the Armory's door, and last the way out. label: the button's word (short: on a
// button too narrow for it); sign: the plate at the place itself, dx world px off the zone's middle
// (the lodge and the chest stand side by side).
const ROUTES = [
  { id: 'nanni', label: 'Trade', sign: 'Nanni', ink: '#f5bc8d', key: 'one' },
  { id: 'kessa', label: 'Gamble', sign: 'Kessa', ink: '#d8b7f0', key: 'two' },
  { id: 'stash', label: 'Inventory', short: 'Items', sign: 'Inventory', ink: '#d5dfac', key: 'three', dx: 4 },
  { id: 'armory', label: 'Upgrades', short: 'Armory', sign: 'Armory', ink: '#f2d27a', key: 'four', dx: -4 },
  { id: 'gate', label: 'Set out', sign: 'East gate', ink: '#c4dbe6', key: 'five' },
];
const WELCOME = 8;
// After a panel closes, the village reads nothing for HOLD seconds: the press that closed it is no
// press here (a second Esc to the hero menu, an Enter that reopens it, a click that walks).
const HOLD = 0.25;
// A walk by the mouse gives up once the hero has been held this long by something in his way.
const STUCK = 0.25;
// The foot line's words, the menus' way (ui/screens.js keysHint).
const KEYS = `Arrows walk   Enter talk   1-${ROUTES.length} go there   Esc heroes`;
const padKeys = () => `Stick walk   ${padKey('LB')}/${padKey('RB')} choose   ${padKey('A')} visit   ${padKey('B')} heroes`;
const WORDS = '#ead4aa', GOLD = '#fee761';
// The eight ways a walk by the mouse steps from cell to cell.
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

const within = (r, x, y) => !!r && x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3];

// The way a mouse's walk takes, world px: from cell to cell of the town's grid where the hero's
// body fits (Village.open), by a breadth-first search that cuts no corner, ending on the point
// itself; round the well and the stalls rather than into them. Null when the point is not open
// ground, or not reachable.
function pathTo(v, x0, y0, x1, y1) {
  const gw = v.W / VT, gh = v.H / VT;
  const ok = (cx, cy) => cx >= 0 && cy >= 0 && cx < gw && cy < gh && v.open(cx * VT + VT / 2, cy * VT + VT / 2, 5);
  const sx = Math.floor(x0 / VT), sy = Math.floor(y0 / VT), tx = Math.floor(x1 / VT), ty = Math.floor(y1 / VT);
  if (!ok(tx, ty)) return null;
  const start = sy * gw + sx, goal = ty * gw + tx, from = new Int32Array(gw * gh).fill(-1);
  from[start] = start;
  const queue = [start];
  for (let q = 0; q < queue.length && from[goal] < 0; q++) {
    const c = queue[q], cx = c % gw, cy = (c - cx) / gw;
    for (const [dx, dy] of STEPS) {
      const nx = cx + dx, ny = cy + dy;
      if (!ok(nx, ny) || from[ny * gw + nx] >= 0) continue;
      if (dx && dy && (!ok(cx + dx, cy) || !ok(cx, cy + dy))) continue;
      from[ny * gw + nx] = c;
      queue.push(ny * gw + nx);
    }
  }
  if (from[goal] < 0) return null;
  const path = [{ x: x1, y: y1 }];
  for (let c = from[goal]; c !== start; c = from[c]) path.unshift({ x: (c % gw) * VT + VT / 2, y: Math.floor(c / gw) * VT + VT / 2 });
  return path;
}

export class VillageScreen {
  enter(app, params = {}) {
    this.app = app;
    const profile = app.store.profile, hero = app.choice.hero;
    // Only a recruited hero walks here (in the demo, a demo hero): any other goes to choose one.
    if (!profile.heroes.includes(hero) || !demoHeroAllowed(hero)) {
      app.go('hero');
      return;
    }
    this.hero = hero;
    // The flag the village was entered with, passed on as it is to the trial screen and the hero
    // menu (their focus on BEGIN and PLAY): never true of the village's own.
    this.again = params.again === true;
    this.atGate = params.atGate === true;
    // Back from the Armory's screen: before the lodge's door, where he went in.
    const at = params.at === 'armory' ? 'armory' : null;
    this.village = new Village({ heroes: profile.heroes.filter(demoHeroAllowed), hero });
    this.model = new VillageTrade(app, hero);
    this.returnTip = this.atGate && profile.runs > 0 ? this.model.returnTip() : null;
    this.tipRect = null;
    this.cam = { x: 0, y: 0, S: 1, W: 1, H: 1, pxW: 1, pxH: 1 };
    this.bx = 0; // the camera's damped place, before Game.draw's rounding against the hero
    this.by = 0;
    this.lighting = new Lighting();
    this.list = [];
    this.panel = null;
    this.held = false; // held by hand (a test, the developer panel): as if a trade were saving
    this.hold = 0;
    this.t = 0;
    this.near = null; // the zone the hero's feet are in
    this.push = 0; // s pushed on through the gate
    this.walkTo = null; // a walk by the mouse: { zone, path, stuck }
    this.arrived = null; // the zone such a walk reached this frame, opened by the controls
    this.greets = {}; // how often each panel has opened this visit, for its greeting in turn
    this.promptRect = null; // the prompt's box, UI px, for a click on it
    this.routeFocus = -1;
    this.regions = (x, y) => {
      const button = this.touchButtons().find(b => within(b.rect, x, y)) || this.routeButtons().find(b => within(b.rect, x, y));
      if (button) return button.action;
      if (this.returnTip && within(this.tipRect, x, y)) return 'visit_' + this.returnTip.id;
      const sign = this.village.zones.find(z => within(z.signRect, x, y));
      return sign ? 'visit_' + sign.id : null;
    };
    this.makeFigure(this.village.spawn(this.atGate, at));
    if (at) this.hold = HOLD; // the press that left the Armory is no press here
    this.syncCam(0, true);
    // The first visit ever says what the village is for, once (a client setting, as hints are).
    this.welcome = 0;
    if (!app.settings.villageSeen) {
      this.welcome = WELCOME;
      app.settings.villageSeen = true;
      saveSettings(app.settings);
    }
    app.ui.noSpace = true;
    app.ui.lock(0.2);
    this.touchFor(false);
    // The player's menu piece, carried on from the hero menu without a restart (playMusic leaves a
    // piece already playing be).
    playMusic(VILLAGE.music);
  }

  leave() {
    input.joystickEnabled = false;
    input.touchRegions = null;
    input.stick.active = false;
    this.app.ui.noSpace = false;
  }

  // Whether the village waits on a trade being saved (or is held by hand): nothing leaves it then.
  get busy() {
    return this.held || !!this.model?.busy;
  }

  set busy(v) {
    this.held = !!v;
  }

  // The hero on a HeroStage (game/hero-stage.js): a real Player, his own walk and idle sheets, his
  // worn gear's stats for his pace. The village walks him at Elite's full pace whatever the
  // difficulty chosen; the hero screen's plinth walks him at the chosen one's. No world, no dice:
  // only steered here and drawn as a run draws him. Made again, where he stood, when his gear changes.
  makeFigure(at) {
    const profile = this.app.store.profile;
    this.gearRaw = profile.gear[this.hero];
    this.figure = new HeroStage(this.hero, this.gearRaw || {}, metaBonuses(profile), { move: moveFor('s15', 'hard') });
    Object.assign(this.figure.player, { x: at.x, y: at.y, face: at.face });
  }

  refit() {
    if (this.app.store.profile.gear[this.hero] === this.gearRaw) return;
    const p = this.figure.player;
    this.makeFigure({ x: p.x, y: p.y, face: p.face });
  }

  // What a touch does: with no panel up, a finger steers and the touch buttons are buttons; with
  // one up, a touch is only a tap on it, and fingers already down let go as it opens.
  touchFor(up) {
    if (up && input.joystickEnabled) input.releaseTouches();
    input.joystickEnabled = !up;
    input.touchRegions = up ? null : this.regions;
  }

  // The touch buttons, inside the screen's insets as the run's are: BACK top left and, in a zone,
  // TALK (SET OUT at the gate) at the bottom right, over the thumb.
  touchButtons(W = view.W, H = view.H, safe = view.safe) {
    const out = [
      { action: 'back', rect: [safe.left + 4, 4, 36, 16], label: 'BACK' },
    ];
    if (this.near) out.push({ action: 'select', rect: [W - safe.right - 48, H - safe.bottom - 62, 44, 20], label: this.near.verb || 'TALK' });
    return out;
  }

  routeButtons(W = view.W, H = view.H, safe = view.safe) {
    const gap = 3, h = input.device === 'touch' ? 29 : 19, n = ROUTES.length;
    const w = Math.min(75, Math.floor((W - safe.left - safe.right - 14 - (n - 1) * gap) / n));
    const x = safe.left + Math.floor((W - safe.left - safe.right - n * w - (n - 1) * gap) / 2);
    const y = H - safe.bottom - h - (input.device === 'touch' ? 6 : 17);
    return ROUTES.map((r, i) => ({ ...r, action: 'visit_' + r.id, rect: [x + i * (w + gap), y, w, h] }));
  }

  visit(id) {
    const z = this.village.zones.find(zone => zone.id === id);
    this.routeFocus = -1;
    // There already, or asked for a second time on the way: at once, without the rest of the walk
    // (the inventory always: it is the hero's own, wherever he stands).
    if (this.near === z || id === 'stash' || this.walkTo?.zone === id) return this.activate(z);
    this.walk(z.x, z.y, id);
    sfx('select');
    return false;
  }

  frame(dt) {
    const app = this.app, ui = app.ui, W = view.W, H = view.H, ctx = view.uctx;
    this.t += dt;
    this.welcome = Math.max(0, this.welcome - dt);
    this.refit();
    // A panel up as the frame starts has this frame's input to itself, even if it closes in it.
    const up = !!this.panel;
    this.hold = Math.max(0, this.hold - dt);
    const still = up || this.busy || this.hold > 0;
    this.touchFor(up);
    ctx.clearRect(0, 0, W, H);
    let pressed = null;
    if (!up) {
      // The kit's clock and lock run on with no widget of the village's registered: BACK is the
      // mouse's alone (mouseButtons), so Enter or a pad's A never presses it.
      ui.begin(dt);
      ui.end();
      pressed = this.mouseButtons(ctx, W, !still);
    }
    const a = this.steer(dt, still);
    this.near = this.village.zoneAt(this.figure.player.x, this.figure.player.y);
    this.syncCam(dt);
    this.drawWorld(view.ctx);
    if (!up) this.drawHud(ctx, W, H);
    if (!still && this.controls(a, pressed, dt)) return;
    if (up) {
      dim(ctx, W, H, 0.55);
      if (this.panel.draw(ctx, W, H, dt)) {
        this.panel = null;
        this.hold = HOLD;
        ui.lock(0.2);
      }
    }
  }

  // ------------------------------------------------------------------ steering --

  // The hero's step this frame, Player.update's plain branch without its ground (player.js): the
  // stick or the keys, or a walk by the mouse, damped to his pace, turned only by a sideways move
  // (a standing hero never turns), pushed out of the walls and nothing else. Under a panel, the
  // hold or a save he stands, idling. Returns the stick's or the keys' axis, for the gate's push.
  steer(dt, still) {
    const p = this.figure.player, v = this.village;
    if (still || input.away) {
      p.vx = p.vy = 0;
      p.moving = false;
      this.push = 0;
      this.walkTo = null;
      this.arrived = null;
      p.advanceAnimation(dt, 0);
      return null;
    }
    const a = input.axis(), pressed = Math.abs(a.x) + Math.abs(a.y) > 0.1;
    if (pressed || input.stick.active) { this.walkTo = null; this.routeFocus = -1; } // any key or stick takes the walk over
    let ax = a.x, ay = a.y, moving = pressed;
    const auto = !pressed && this.walkTo ? this.walkStep(p) : null;
    if (auto) {
      ax = auto.x;
      ay = auto.y;
      moving = true;
    }
    const pace = p.moveSpeed;
    p.vx = damp(p.vx, ax * pace, 16, dt);
    p.vy = damp(p.vy, ay * pace, 16, dt);
    p.moving = moving;
    if (moving) p.face = faceAlong(p.face, ax, ay);
    const x0 = p.x, y0 = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    v.collide(p);
    const moved = Math.hypot(p.x - x0, p.y - y0);
    p.advanceAnimation(dt, Math.min(moved, Math.hypot(p.vx, p.vy) * dt));
    if (auto && this.walkTo) {
      this.walkTo.stuck = moved < pace * dt * 0.1 ? this.walkTo.stuck + dt : 0;
      if (this.walkTo.stuck >= STUCK) this.walkTo = null;
    }
    return a;
  }

  // The way a mouse's walk goes now, as a unit axis, or null once it is over: arrived in its zone
  // (kept in `arrived` for the controls to open), or at its point.
  walkStep(p) {
    const w = this.walkTo;
    if (w.zone) {
      const z = this.village.zoneAt(p.x, p.y);
      if (z && z.id === w.zone) {
        this.walkTo = null;
        this.arrived = z;
        return null;
      }
    }
    while (w.path.length && Math.hypot(w.path[0].x - p.x, w.path[0].y - p.y) < 2) w.path.shift();
    if (!w.path.length) {
      this.walkTo = null;
      return null;
    }
    const dx = w.path[0].x - p.x, dy = w.path[0].y - p.y, l = Math.hypot(dx, dy);
    return { x: dx / l, y: dy / l };
  }

  // A walk by the mouse to a world point, or into a zone (to its centre, opened on arrival).
  walk(x, y, zone = null) {
    const p = this.figure.player;
    const path = pathTo(this.village, p.x, p.y, x, y) || [{ x, y }];
    this.walkTo = { zone, path, stuck: 0 };
  }

  // ------------------------------------------------------------------ input --

  // What the player asked for this frame, with no panel up, no hold and no save running: back to
  // the hero menu, the stash, a talk or the gate, the gate's push, a click on someone or on the
  // ground. True when the screen was left (nothing more is drawn by this one).
  controls(a, pressed, dt) {
    const v = this.village;
    // A walk's arrival counts on this frame only: taken before any early return, so a press that
    // wins the frame cannot leave it standing to open the zone, unasked, once that panel closes.
    const arrived = this.arrived;
    this.arrived = null;
    if (pressed === 'back' || input.pressed('back')) return this.back();
    if (input.pressed('bag')) return this.open('stash');
    const hot = ROUTES.find(r => pressed === 'visit_' + r.id || input.pressed('visit_' + r.id) || input.pressed(r.key));
    if (hot) return this.visit(hot.id);
    const step = Number(input.pressed('tabR')) - Number(input.pressed('tabL'));
    if (step) {
      this.routeFocus = this.routeFocus < 0 ? (step > 0 ? 0 : ROUTES.length - 1) : (this.routeFocus + step + ROUTES.length) % ROUTES.length;
      sfx('ui');
    }
    if (this.routeFocus >= 0 && input.device === 'pad' && input.pressed('select')) return this.visit(ROUTES[this.routeFocus].id);
    if (this.near && input.pressed('select')) return this.activate(this.near);
    if (arrived && this.near === arrived) return this.activate(arrived);
    // Pushing on east through the gate for VILLAGE.push seconds sets out, as a crypt's door opens.
    if (this.near?.id === 'gate' && a && a.x > 0.5) {
      this.push += dt;
      if (this.push >= VILLAGE.push) return this.setOut();
    } else this.push = 0;
    if (input.mouse.clicked && input.device === 'mouse') {
      const mx = input.mouse.x, my = input.mouse.y;
      input.mouse.clicked = false;
      if (this.returnTip && within(this.tipRect, mx, my)) return this.visit(this.returnTip.id);
      if (this.near && within(this.promptRect, mx, my)) return this.activate(this.near);
      const hit = v.zones.find(z => within(z.signRect, mx, my) || z.prop?._rect && within(z.prop._rect, mx * view.S, my * view.S));
      if (hit) {
        if (this.near === hit) return this.activate(hit);
        this.walk(hit.x, hit.y, hit.id);
      } else {
        const c = this.cam;
        this.walk(c.x + (mx * view.S) / c.S, c.y + (my * view.S) / c.S);
      }
    }
    return false;
  }

  // Into a zone: the gate sets out; the lodge's door opens the Armory; anyone else's panel opens.
  activate(z) {
    if (z.id === 'gate') return this.setOut();
    if (z.id === 'armory') return this.toArmory();
    return this.open(z.id);
  }

  // A panel up: the hero stands, a finger lets go, and the panel has the input from the next frame.
  open(who) {
    const p = this.figure.player, n = this.greets[who] || 0;
    this.greets[who] = n + 1;
    p.vx = p.vy = 0;
    this.walkTo = null;
    this.arrived = null;
    this.push = 0;
    this.panel = new VillagePanel(this.app, this.model, who, { greet: n });
    if (this.returnTip?.id === who && this.t < 9.5) {
      this.panel.sel = this.returnTip.key;
      this.app.ui.focusId = 'vp_' + this.returnTip.key;
    }
    this.returnTip = null;
    this.touchFor(true);
    return false;
  }

  // Out by the gate to the trial screen, once nothing is saving.
  setOut() {
    if (this.busy || this.hold > 0) return false;
    sfx('select');
    this.app.go('mode', { again: this.again });
    return true;
  }

  // In by the lodge's door to the Armory's screen, once nothing is saving; its RETURN TO VILLAGE
  // comes back to the door (enter's at).
  toArmory() {
    if (this.busy || this.hold > 0) return false;
    sfx('select');
    this.app.go('armory', { from: 'village', again: this.again });
    return true;
  }

  // Back to the hero menu, to choose another hero.
  back() {
    sfx('back');
    this.app.go('hero', { again: this.again });
    return true;
  }

  // ------------------------------------------------------------------ drawing --

  // The camera as the run's (Game.syncCam): zoomed from the UI's scale, never under a screen pixel a
  // world pixel; following the hero a little above his feet, damped, kept on the bake (centred where
  // the bake is narrower than the view); then put on whole pixels from the hero's rounded place
  // (Game.draw), so he does not twitch against the ground as he walks.
  syncCam(dt, snap = false) {
    const c = this.cam, p = this.figure.player;
    const portrait = view.pxH > view.pxW;
    c.S = Math.max(1, Math.round(Math.min(view.pxW / (portrait ? 230 : 455), view.pxH / 268)));
    c.W = (view.W * view.S) / c.S;
    c.H = (view.H * view.S) / c.S;
    c.pxW = view.pxW;
    c.pxH = view.pxH;
    const fit = (pos, margin, size, span) => size + 32 <= span ? margin + (size - span) / 2 :
      clamp(pos - span / 2, margin - 16, margin + size + 16 - span);
    // On a phone, keep the market in sight while the hero walks the east road.
    const lookX = portrait ? clamp(VILLAGE.mx + VILLAGE.w / 2, p.x - c.W * 0.30, p.x + c.W * 0.30) : p.x;
    const tx = fit(lookX, VILLAGE.mx, VILLAGE.w, c.W), ty = fit(p.y - 20, VILLAGE.my, VILLAGE.h, c.H);
    this.bx = snap ? tx : damp(this.bx, tx, 9, dt);
    this.by = snap ? ty : damp(this.by, ty, 9, dt);
    const S = c.S;
    c.x = (Math.round(p.x * S) - Math.round((p.x - this.bx) * S)) / S;
    c.y = (Math.round(p.y * S) - Math.round((p.y - this.by) * S)) / S;
  }

  // The town: the ground; the shadows; the props and the people sorted by their feet; the night's
  // light (the town's lamps and fires, the hero's own) and the vignette; what glows unlit; the hero
  // last, over everything, as the run draws him.
  drawWorld(ctx) {
    const c = this.cam, S = c.S, v = this.village, p = this.figure.player, t = this.t;
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    v.drawGround(ctx, c);
    if (this.walkTo?.zone) {
      ctx.fillStyle = '#e8c67e';
      for (let i = 1; i < this.walkTo.path.length; i += 2) {
        const node = this.walkTo.path[i];
        ctx.fillRect(Math.round((node.x - c.x) * S) - S, Math.round((node.y - c.y) * S), 2 * S, S);
      }
    }
    const shd = shadowSprite(10), sw = shd.width * S, sh = shd.height * S;
    ctx.globalAlpha = 0.55;
    ctx.drawImage(shd, Math.round((p.x - c.x) * S) - Math.round(sw / 2), Math.round((p.y - c.y) * S) - Math.round(sh / 2), sw, sh);
    ctx.globalAlpha = 1;
    v.drawShadows(ctx, c);
    const list = this.list;
    list.length = 0;
    v.collectProps(list, c);
    list.sort((a, b) => a.y - b.y);
    for (const o of list) v.drawProp(ctx, c, o, t, p);
    v.drawBunting(ctx, c, t);
    v.drawDice(ctx, c, this.app.settings.softFlash ? 1 : t);
    v.addLights(this.lighting, t, this.panel?.who || null);
    this.lighting.add(p.x, p.y - 6, 90, 'warm', 1);
    this.lighting.render(ctx, c, VILLAGE.ambient);
    ctx.drawImage(vignette(256, 144, '18,14,28', 0.26), 0, 0, c.pxW, c.pxH);
    v.drawGroundEmissive(ctx, c);
    for (const o of list) v.drawPropEmissive(ctx, c, o, t);
    this.figure.draw(ctx, c, true);
  }

  // BACK for the keyboard's and the mouse's player, drawn as the menus' buttons, and a click on it or
  // on a route button. live: they answer (no hold, no save). Returns 'back', a route's 'visit_<id>'
  // action, or null.
  mouseButtons(ctx, W, live) {
    const dev = input.device;
    if (dev !== 'kb' && dev !== 'mouse') return null;
    const r = [view.safe.left + 4, 4, 36, 14];
    const m = input.mouse;
    const over = dev === 'mouse' && within(r, m.x, m.y), state = over && live ? 'focus' : 'idle';
    buttonFace(ctx, r[0], r[1], r[2], r[3], state);
    drawText(ctx, 'BACK', r[0] + r[2] / 2, r[1] + Math.floor((r[3] - 8) / 2), { align: 'center', color: over && live ? GOLD : WORDS, outline: null, shadow: buttonShade(state) });
    let hit = live && m.clicked && within(r, m.x, m.y) ? 'back' : null;
    if (!hit && live && m.clicked) hit = this.routeButtons().find(b => within(b.rect, m.x, m.y))?.action;
    if (hit) m.clicked = false;
    return hit;
  }

  // The UI over the town: the places' signs, the prompt over whoever the hero stands by, the purse
  // and the stash's count, the first visit's welcome, the keys at the foot, and on a touch screen
  // the stick and the touch buttons.
  drawHud(ctx, W, H) {
    const app = this.app, safe = view.safe, dev = input.device;
    const c = this.cam, m = input.mouse;
    const signs = [];
    // The lowest a sign stands, clear of the stops' buttons along the foot: a sign that would fall
    // lower stands here.
    const foot = H - safe.bottom - 55;
    for (const z of this.village.zones) {
      z.signRect = null;
      const r = ROUTES.find(route => route.id === z.id);
      if (this.near === z || !r) continue;
      const w = textWidth(r.sign) + 10;
      const projected = Math.round(((z.x + (r.dx || 0) - c.x) * c.S) / view.S - w / 2);
      const x = clamp(projected, safe.left + 5, W - safe.right - w - 5);
      let y = Math.min(Math.round(((z.y + 2 - c.y) * c.S) / view.S), foot);
      while (signs.some(([sx, sy, sw]) => x < sx + sw && x + w > sx && Math.abs(y - sy) < 12)) y -= 13;
      if (y < 28) continue;
      ctx.fillStyle = '#402c2c'; ctx.fillRect(x, y, w, 11);
      ctx.fillStyle = r.ink; ctx.fillRect(x + 1, y + 10, w - 2, 1);
      if (projected !== x) {
        const left = projected < x;
        for (let j = 0; j < 3; j++) ctx.fillRect(left ? x - j - 1 : x + w + j, y + 2 + j, 1, 5 - 2 * j);
      }
      drawText(ctx, r.sign, x + w / 2, y + 1, { align: 'center', color: r.ink });
      z.signRect = [x, y, w, 11];
      signs.push(z.signRect);
    }
    this.promptRect = this.near ? this.drawPrompt(ctx, W, this.near) : null;
    this.tipRect = this.returnTip && this.t >= 0.55 && this.t < 6.5 && !this.near && !this.walkTo ? this.drawReturnTip(ctx, W) : null;
    goldTag(ctx, app, W - safe.right - 4, 6);
    const destinations = this.routeButtons(W, H, safe);
    for (const [i, r] of destinations.entries()) {
      const [x, y, w, h] = r.rect;
      const chosen = this.walkTo?.zone === r.id || dev === 'pad' && this.routeFocus === i;
      const hover = dev === 'mouse' && within(r.rect, m.x, m.y);
      buttonFace(ctx, x, y, w, h, chosen ? 'on' : hover ? 'focus' : 'idle');
      // With a keyboard in hand, the number key that goes there before its word, where both fit;
      // its short word on a button too narrow for the full one (a phone held upright).
      const keyed = (dev === 'kb' || dev === 'mouse') && textWidth(r.label) + 22 <= w;
      const label = textWidth(r.label) + 8 <= w ? r.label : r.short || r.label;
      const ty = y + Math.floor((h - 8) / 2);
      if (keyed) drawText(ctx, String(i + 1), x + 8, ty, { color: chosen ? GOLD : '#8b9bb4' });
      drawText(ctx, label, x + w / 2 + (keyed ? 4 : 0), ty, { align: 'center', color: chosen ? GOLD : r.ink });
    }
    if (this.welcome > 0 && !this.walkTo && !this.tipRect) {
      // Along the top, between BACK and the purse: over the stops' buttons it would cover a sign.
      const text = fitText(WELCOME_TEXT, W - safe.left - safe.right - 2 * 46), y = 7;
      this.plate(ctx, W / 2, y, textWidth(text));
      drawText(ctx, text, W / 2, y, { align: 'center', color: WORDS });
    }
    if (dev === 'touch') this.drawTouch(ctx, W, H);
    else {
      // The keys, on a plate of their own: the town behind them is no menu's dark ground.
      const text = dev === 'pad' ? padKeys() : KEYS;
      if (textWidth(text) <= W - safe.left - safe.right - 12) {
        this.plate(ctx, W / 2, H - 16, textWidth(text));
        drawText(ctx, text, W / 2, H - 16, { align: 'center', color: '#c0cbdc', outline: null });
      }
    }
  }

  // A dark plate behind a line of words centred on cx, so they read over the town.
  plate(ctx, cx, y, w) {
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(Math.round(cx - w / 2) - 5, y - 2, w + 10, 12);
    ctx.globalAlpha = 1;
  }

  drawReturnTip(ctx, W) {
    const stall = this.village.zones.find(z => z.id === 'kessa').prop?._rect;
    if (!stall) return null;
    const tip = Math.round((stall[0] + stall[2] / 2) / view.S);
    const safe = view.safe;
    if (tip < safe.left + 5 || tip > W - safe.right - 5) return null;
    const lines = wrapText(this.returnTip.text, Math.min(150, W - safe.left - safe.right - 24));
    const w = Math.max(...lines.map(line => textWidth(line))) + 10, h = lines.length * 10 + 5;
    const x = clamp(tip - Math.floor(w / 2), safe.left + 4, W - safe.right - w - 4);
    const y = Math.max(22, Math.round(stall[1] / view.S) - h - 9);
    ctx.fillStyle = '#362934';
    ctx.fillRect(x, y, w, h);
    ctx.fillRect(tip - 2, y + h, 5, 2);
    ctx.fillRect(tip, y + h + 2, 2, 2);
    ctx.fillStyle = '#e3d1a7';
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillRect(tip - 1, y + h - 1, 3, 2);
    lines.forEach((line, i) => drawText(ctx, line, x + 5, y + 3 + 10 * i, { color: '#362934', outline: null, shadow: null }));
    return [x, y, w, h];
  }

  // The prompt over whoever stands in the zone (their drawn box, or the zone's centre): its words
  // and the key that answers on this device, on a dark plate kept inside the screen's insets.
  // Returns its box, UI px.
  drawPrompt(ctx, W, z) {
    const c = this.cam, safe = view.safe, dev = input.device;
    const key = dev === 'touch' ? z.verb || 'TALK' : dev === 'pad' ? padKey('A') : dev === 'mouse' ? 'CLICK' : 'ENTER';
    const lw = textWidth(z.label), w = lw + 6 + textWidth(key) + 8, h = 12;
    const r = z.prop?._rect;
    const cx = r ? (r[0] + r[2] / 2) / view.S : ((z.x - c.x) * c.S) / view.S;
    const top = r ? r[1] / view.S : ((z.y - 30 - c.y) * c.S) / view.S;
    const x = Math.round(clamp(cx - w / 2, safe.left + 2, W - safe.right - 2 - w)), y = Math.round(Math.max(2, top - h - 2));
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    drawText(ctx, z.label, x + 4, y + 2, { color: WORDS });
    drawText(ctx, key, x + 4 + lw + 6, y + 2, { color: GOLD });
    return [x, y, w, h];
  }

  // The stick's ring while a finger steers (game/hud.js drawTouch's first part) and the touch
  // buttons (touchButtons), as plates the thumb can find.
  drawTouch(ctx, W, H) {
    const s = input.stick;
    if (s.active) {
      const base = ringSprite(22, '#c0cbdc', 1, ['#c0cbdc', 128]), knob = ringSprite(9, '#c0cbdc', 99);
      const dx = s.x - s.ox, dy = s.y - s.oy, l = Math.hypot(dx, dy), k = Math.min(1, 22 / (l || 1));
      ctx.globalAlpha = 0.6;
      ctx.drawImage(base, Math.round(s.ox - base.width / 2), Math.round(s.oy - base.height / 2));
      ctx.globalAlpha = 0.7;
      ctx.drawImage(knob, Math.round(s.ox + dx * k - knob.width / 2), Math.round(s.oy + dy * k - knob.height / 2));
      ctx.globalAlpha = 1;
    }
    for (const b of this.touchButtons(W, H)) {
      const [x, y, w, h] = b.rect;
      buttonFace(ctx, x, y, w, h, b.action === 'select' ? 'on' : 'idle');
      drawText(ctx, b.label, x + w / 2, y + Math.floor((h - 8) / 2), { align: 'center', color: b.action === 'select' ? GOLD : WORDS, outline: null, shadow: buttonShade('idle') });
    }
  }
}
