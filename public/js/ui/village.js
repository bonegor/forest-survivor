// The village between runs: the screen where the hero chosen in the hero menu walks a small town
// at dusk (game/village.js holds the town itself) up to Nanni, who buys and sells gear, Kessa
// Knucklebones, who gambles it, the stash chest every hero shares and the lodge, whose door opens
// the Armory's screen (the permanent upgrades), and out on any side to the trial screen. The hero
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
import { sfx, playMusic, villageBed } from '../engine/audio.js';
import { view } from '../engine/view.js';
import { saveSettings } from '../engine/storage.js';
import { clamp, damp, fmtNum } from '../engine/util.js';
import { drawText, drawRich, textWidth, wrapText, dim } from './ui.js';
import { villageButton, routeButton, routeLabel, nameplate, caption, speech } from './village-signs.js';
import { goldTag } from './screens.js';
import { HeroStage } from '../game/hero-stage.js';
import { faceAlong } from '../game/facing.js';
import { Lighting } from '../game/lighting.js';
import { vignette, shadowSprite, ringSprite } from '../game/fxsprites.js';
import { Village, VILLAGE, VT } from '../game/village.js';
import { catPose, drawVillageLife, drawVillageSparks } from '../game/village-life.js';
import { clickedExit, drawExitLane, exitLane } from '../game/village-exits.js';
import { moveFor } from '../data/difficulty.js';
import { metaBonuses } from '../shared/profile.js';
import { demoHeroAllowed } from '../shared/demo.js';
import { VillageTrade } from './village-trade.js';
import { VillagePanel } from './village-shop.js';

// The line a first visit ever shows, for WELCOME seconds.
const WELCOME_TEXT = 'Visit a stop or walk out on any side';
// The village's stops, in the order of their buttons along the foot and of their number keys: who
// trades, the chest, the Armory's door, and last the way out. label: the button's word (short: on a
// button too narrow for it); sign: the plate at the place itself, dx world px off the zone's middle
// (the lodge and the chest stand side by side).
const ROUTES = [
  { id: 'nanni', label: 'Trade', sign: 'Nanni', prompt: 'Trade with Nanni', ink: '#f5bc8d', key: 'one' },
  { id: 'kessa', label: 'Gamble', sign: 'Kessa', prompt: 'Gamble with Kessa', ink: '#d8b7f0', key: 'two' },
  { id: 'stash', label: 'Inventory', short: 'Items', sign: 'Inventory', prompt: 'Open inventory', ink: '#d5dfac', key: 'three', dx: 4 },
  { id: 'armory', label: 'Upgrades', short: 'Armory', sign: 'Armory', prompt: 'Browse upgrades', ink: '#f2d27a', key: 'four', dx: -4 },
  { id: 'gate', label: 'Set out', short: 'Leave', sign: 'East gate', prompt: 'Leave town', ink: '#c4dbe6', key: 'five' },
];
const WELCOME = 8;
// After a panel closes, the village reads nothing for HOLD seconds: the press that closed it is no
// press here (a second Esc to the hero menu, an Enter that reopens it, a click that walks).
const HOLD = 0.25;
// A walk by the mouse gives up once the hero has been held this long by something in his way.
const STUCK = 0.25;
// The foot line's words, the menus' way (ui/screens.js keysHint).
const KEYS = `{Arrows} walk    {Enter} talk    {1-${ROUTES.length}} visit    {Esc} heroes`;
const padKeys = () => `{Stick} walk    {${padKey('LB')}/${padKey('RB')}} choose    {${padKey('A')}} visit    {${padKey('B')}} heroes`;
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
    this.catTime = 0;
    this.pettedAt = -Infinity;
    this.cat = null;
    this.near = null; // the zone the hero's feet are in
    this.lane = null;
    this.departure = null;
    this.stride = 0;
    this.leftFoot = false;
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
      if (sign) return 'visit_' + sign.id;
      return this.overCat(x, y) ? 'pet' : null;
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
    const gap = 3, n = ROUTES.length;
    const w = Math.min(82, Math.floor((W - safe.left - safe.right - 14 - (n - 1) * gap) / n));
    const tall = input.device === 'touch' || w < 58, h = tall ? 29 : 19;
    const x = safe.left + Math.floor((W - safe.left - safe.right - n * w - (n - 1) * gap) / 2);
    const y = H - safe.bottom - h - (tall ? 6 : 17);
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
    if (this.departure) return this.walkOut(dt);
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
    const edge = this.walkTo?.exit;
    const p = this.figure.player;
    const target = edge && Math.hypot(edge.x - p.x, edge.y - p.y) < 33 ? edge : a;
    this.lane = still ? null : exitLane(VILLAGE, p, target);
    this.updateCat(dt);
    this.syncCam(dt);
    this.drawWorld(view.ctx);
    if (!up) this.drawHud(ctx, W, H);
    if (!still && this.controls(pressed)) return;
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
  // hold or a save he stands, idling. Return the manual axis so that a route past
  // the edge of town cannot accidentally set out.
  steer(dt, still) {
    const p = this.figure.player, v = this.village;
    if (still || input.away) {
      p.vx = p.vy = 0;
      p.moving = false;
      this.stride = 0;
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
    if (moving) {
      this.stride += moved;
      if (this.stride >= 24) {
        this.stride %= 24;
        this.leftFoot = !this.leftFoot;
        sfx('villageStep', { kind: v.footfall(p.x, p.y), pitch: this.leftFoot ? 0.96 : 1.04 });
      }
    } else this.stride = 0;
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

  walkToEdge(edge) {
    const v = this.village, p = this.figure.player;
    // A trunk can stand at the clicked spot. Take the nearest clear lane instead.
    for (const n of [0, -1, 1, -2, 2, -3, 3, -4, 4]) {
      const x = edge.x + edge.dy * n * VT, y = edge.y + edge.dx * n * VT;
      const path = pathTo(v, p.x, p.y, x, y);
      if (!path) continue;
      this.walkTo = { path, exit: { ...edge, x, y }, stuck: 0 };
      return;
    }
  }

  // The tabby waits for a visitor, then picks up its walk at the same spot.
  // It has no collision cell and never takes priority over a shop or route.
  updateCat(dt) {
    const p = this.figure.player, hx = p.x - VILLAGE.mx, hy = p.y - VILLAGE.my;
    const petAge = this.t - this.pettedAt;
    if (!this.walkTo?.pet && petAge >= 1.5) this.catTime += dt;
    const cat = this.cat = catPose(this.catTime, hx, hy);
    cat.near = Math.hypot(cat.x - hx, cat.y - hy) < 27;
    if (petAge < 1.5 || this.walkTo?.pet) {
      cat.pose = (petAge < 1.2 ? 2 : 0) + Math.floor(this.t * 4) % 2;
      cat.flip = hx < cat.x;
      cat.petAge = petAge;
      cat.greeting = false;
    }
  }

  overCat(x, y) {
    if (!this.cat) return false;
    const c = this.cam, dx = c.x + x * view.S / c.S - VILLAGE.mx - this.cat.x;
    const dy = c.y + y * view.S / c.S - VILLAGE.my - this.cat.y;
    return Math.abs(dx) <= 13 && dy >= -20 && dy <= 4;
  }

  petCat() {
    if (!this.cat.near) {
      this.walk(VILLAGE.mx + this.cat.x, VILLAGE.my + this.cat.y);
      this.walkTo.pet = true;
    } else if (this.t - this.pettedAt >= 1.5) {
      this.walkTo = null;
      this.pettedAt = this.t;
      sfx('purr');
    }
    return false;
  }

  // ------------------------------------------------------------------ input --

  // What the player asked for this frame, with no panel up, no hold and no save running: back to
  // the hero menu, the stash, a talk or the gate, walking out, a click on someone or on the
  // ground. True when the screen was left (nothing more is drawn by this one).
  controls(pressed) {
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
    if (this.walkTo?.zone && input.device === 'pad' && input.pressed('select')) return this.visit(this.walkTo.zone);
    if (this.near && input.pressed('select')) return this.activate(this.near);
    if (arrived && this.near === arrived) {
      if (arrived.id === 'gate') {
        const lane = exitLane(VILLAGE, this.figure.player, { x: 1, y: 0 });
        if (lane) return this.startDeparture(lane);
      }
      return this.activate(arrived);
    }
    if (input.pressed('pet') || (this.cat.near && (this.walkTo?.pet || (!this.walkTo && input.pressed('select'))))) return this.petCat();
    if (this.lane && (this.lane.open >= 1 || (this.walkTo?.exit && this.lane.gap <= 24))) {
      return this.startDeparture(this.lane);
    }
    if (input.mouse.clicked && input.device === 'mouse') {
      const { x: mx, y: my } = input.mouse.release ?? input.mouse;
      input.mouse.clicked = false;
      if (this.returnTip && within(this.tipRect, mx, my)) return this.visit(this.returnTip.id);
      if (this.near && within(this.promptRect, mx, my)) return this.activate(this.near);
      const hit = v.zones.find(z => within(z.signRect, mx, my) || z.prop?._rect && within(z.prop._rect, mx * view.S, my * view.S));
      if (hit) {
        if (this.near === hit || this.walkTo?.zone === hit.id) return this.activate(hit);
        this.walk(hit.x, hit.y, hit.id);
      } else if (this.overCat(mx, my)) return this.petCat();
      else {
        const c = this.cam;
        const x = c.x + (mx * view.S) / c.S, y = c.y + (my * view.S) / c.S;
        const exit = clickedExit(VILLAGE, x, y);
        if (exit) this.walkToEdge(exit);
        else this.walk(x, y);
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
    this.lane = null;
    this.panel = new VillagePanel(this.app, this.model, who, { greet: n });
    if (this.returnTip?.id === who && this.t < 9.5) {
      this.panel.sel = this.returnTip.key;
      this.app.ui.focusId = 'vp_' + this.returnTip.key;
    }
    this.returnTip = null;
    this.touchFor(true);
    return false;
  }

  // Once across the threshold the last few strides are automatic. The player
  // can release the stick immediately, with no second press or sustained hold.
  startDeparture(lane) {
    if (this.busy || this.hold > 0 || this.panel) return false;
    this.walkTo = null;
    this.lane = { ...lane, open: 1 };
    const p = this.figure.player;
    this.departure = { x: p.x, y: p.y, age: 0 };
    if (lane.dx) p.face = lane.dx;
    p.moving = true;
    sfx('leaveTown');
    return false;
  }

  walkOut(dt) {
    const d = this.departure, lane = this.lane, p = this.figure.player;
    if (this.busy || this.hold > 0 || this.panel || d.done) return;
    const duration = 0.34;
    d.age += dt;
    const progress = Math.min(1, d.age / duration);
    const distance = (lane.gap + 9) * progress;
    p.x = d.x + lane.dx * distance;
    // Take the last bend onto the east road for the player.
    const u = Math.min(1, progress * 1.6);
    p.y = lane.road ? d.y + (lane.y - d.y) * u * u * (3 - 2 * u) : d.y + lane.dy * distance;
    p.advanceAnimation(dt, dt * (lane.gap + 9) / duration);
    this.syncCam(dt);
    this.drawWorld(view.ctx);
    const ctx = view.uctx;
    ctx.clearRect(0, 0, view.W, view.H);
    ctx.fillStyle = '#100f20';
    ctx.globalAlpha = progress * progress;
    ctx.fillRect(0, 0, view.W, view.H);
    ctx.globalAlpha = 1;
    if (progress === 1) {
      d.done = true;
      this.app.go('mode', { again: this.again });
    }
  }

  // Direct confirmation and the shortcut's second press skip the walk.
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
    const pan = c.W * (portrait ? 0.14 : 0.31);
    // Include the nine pixels of the gate's eave beyond the palisade.
    const lookX = clamp(VILLAGE.mx + (VILLAGE.w + 9) / 2, p.x - pan, p.x + pan);
    // Let the roofline breathe on entry. Only track vertically when the hero nears the HUD.
    const lookY = clamp(VILLAGE.my + 145, p.y - c.H * 0.22, p.y + c.H * 0.27);
    const tx = clamp(fit(lookX, VILLAGE.mx, VILLAGE.w, c.W), p.x - c.W + 45, p.x - 45);
    const extra = clamp((p.y - VILLAGE.my - 192) / 42, 0, 1) * 28;
    const foot = Math.min(c.H * 0.45, 34 + extra + 38 * view.S / c.S);
    const ty = clamp(fit(lookY, VILLAGE.my, VILLAGE.h, c.H), p.y - c.H + foot, p.y - 58);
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
    v.drawGround(ctx, c, this.app.settings.weather === false || this.app.settings.softFlash ? 0 : t);
    if (this.walkTo?.zone || this.walkTo?.exit) {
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
    for (const o of list) v.drawProp(ctx, c, o, t, p, this.lane);
    v.drawDice(ctx, c, this.app.settings.softFlash ? 1 : t);
    drawVillageLife(ctx, c, t, p, VILLAGE, this.app.settings, this.cat);
    villageBed(t, p.x - VILLAGE.mx, p.y - VILLAGE.my, !!this.panel);
    v.addLights(this.lighting, t, this.panel?.who || null);
    if (this.lane) this.lighting.add(this.lane.x, this.lane.y, 52, 'gold', this.lane.open);
    this.lighting.add(p.x, p.y - 6, 64, 'warm', 0.72);
    this.lighting.render(ctx, c, VILLAGE.ambient);
    ctx.drawImage(vignette(256, 144, '11,11,36', 0.39), 0, 0, c.pxW, c.pxH);
    v.drawGroundEmissive(ctx, c);
    for (const o of list) v.drawPropEmissive(ctx, c, o, t);
    v.drawBunting(ctx, c, this.app.settings.softFlash ? 1 : t);
    drawVillageSparks(ctx, c, t, VILLAGE, this.app.settings);
    if (this.lane) drawExitLane(ctx, c, this.lane, this.app.settings.softFlash ? 0 : t);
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
    const over = dev === 'mouse' && within(r, m.x, m.y);
    villageButton(ctx, r, 'BACK', over && live);
    const click = m.release ?? m;
    let hit = live && m.clicked && within(r, click.x, click.y) ? 'back' : null;
    if (!hit && live && m.clicked) hit = this.routeButtons().find(b => within(b.rect, click.x, click.y))?.action;
    if (hit) m.clicked = false;
    return hit;
  }

  // The UI over the town: the places' signs, the prompt over whoever the hero stands by, the purse
  // and the stash's count, the first visit's welcome, the keys at the foot, and on a touch screen
  // the stick and the touch buttons.
  drawHud(ctx, W, H) {
    const app = this.app, safe = view.safe, dev = input.device;
    const c = this.cam, m = input.mouse;
    const destinations = this.routeButtons(W, H, safe);
    const walking = destinations.find(r => r.id === this.walkTo?.zone);
    const pad = dev === 'pad' && destinations[this.routeFocus];
    const buttonOver = dev === 'mouse' && destinations.find(r => within(r.rect, m.x, m.y));
    let signOver;
    // Keep the touch action at the lower right clear of signs, even when
    // the camera brings two off-screen stops to the same edge.
    const signs = dev === 'touch' ? this.touchButtons(W, H).map(b => b.rect) : [];
    // The lowest a sign stands, clear of the stops' buttons along the foot: a sign that would fall
    // lower stands here.
    const foot = H - safe.bottom - 55;
    for (const z of this.village.zones) {
      z.signRect = null;
      const r = destinations.find(route => route.id === z.id);
      if (this.near === z || !r || (this.lane?.dx > 0 && z.id === 'gate')) continue;
      const w = textWidth(r.sign) + 14;
      const projected = Math.round(((z.x + (r.dx || 0) - c.x) * c.S) / view.S - w / 2);
      const x = clamp(projected, safe.left + 5, W - safe.right - w - 5);
      let y = Math.min(Math.round(((z.y + 2 - c.y) * c.S) / view.S), foot);
      // Keep the passage under the arch visible. On short screens the row
      // of shortcuts can push a sign up across its building, so hang that
      // one just above the roof instead. Edge arrows keep the stop's height.
      const box = z.prop?._rect;
      if (box && Math.abs(projected - x) < w / 2 && (z.id === 'stash' || z.id === 'armory' || z.id === 'gate')) {
        const top = Math.floor(box[1] / view.S), bottom = Math.ceil((box[1] + box[3]) / view.S);
        if (z.id === 'gate') y = Math.min(foot, bottom + 2);
        if (top < y + 13 && bottom + 1 > y) y = top - 15;
      }
      while (signs.some(([sx, sy, sw, sh]) => x < sx + sw + 1 && x + w + 1 > sx && y < sy + sh + 1 && y + 14 > sy)) y -= 15;
      if (y < 28) continue;
      z.signRect = [x, y, w, 13];
      signs.push(z.signRect);
      if (dev === 'mouse' && within(z.signRect, m.x, m.y)) signOver = r;
      const lit = r === signOver || r === buttonOver || r === pad || r === walking;
      nameplate(ctx, r, z.signRect, projected, lit);
    }
    this.promptRect = this.near ? this.drawPrompt(ctx, W, this.near) : null;
    this.tipRect = this.returnTip && this.t >= 0.55 && this.t < 6.5 && !this.near && !this.walkTo ? this.drawReturnTip(ctx, W) : null;
    const purse = textWidth(fmtNum(app.store.profile.gold)) + 12, right = W - safe.right - 10;
    caption(ctx, right - purse / 2, 7, purse);
    goldTag(ctx, app, right, 6);
    for (const [i, r] of destinations.entries()) {
      const chosen = r === walking || r === pad;
      const hover = r === buttonOver || r === signOver;
      routeButton(ctx, r, dev === 'kb' || dev === 'mouse' ? i + 1 : null, chosen || hover);
    }
    const pet = !this.near && !this.walkTo && !pad && !this.tipRect && this.t - this.pettedAt >= 1.5 &&
      (this.cat.near || (dev === 'mouse' && this.overCat(m.x, m.y)));
    if (this.lane && this.lane.open > 0.05 && !this.near && this.lane.dy >= 0) {
      const mid = (safe.left + W - safe.right) / 2;
      caption(ctx, mid, 7, textWidth('Leave town'));
      drawText(ctx, 'Leave town', mid, 7, { align: 'center', color: GOLD, outline: null });
    } else if (pet) {
      const label = dev === 'touch' ? 'Tap the cat' : dev === 'mouse' ? 'Click the cat' : (dev === 'pad' ? padKey('A') : 'Enter') + ' · Pet the cat';
      const mid = (safe.left + W - safe.right) / 2;
      caption(ctx, mid, 7, textWidth(label));
      drawText(ctx, label, mid, 7, { align: 'center', color: WORDS, outline: null });
    } else if ((walking && !pad) || (this.welcome > 0 && !this.walkTo && !this.tipRect && !this.near)) {
      // Along the top, between BACK and the purse: over the stops' buttons it would cover a sign.
      const room = W - safe.left - safe.right - 2 * Math.max(50, purse + 17), y = 7;
      const key = dev === 'pad' ? padKey('A') : destinations.indexOf(walking) + 1;
      const skip = dev === 'touch' ? 'Tap' : dev === 'mouse' ? 'Click' : 'Press';
      const action = walking && (dev === 'touch' || dev === 'mouse') ? routeLabel(walking) : key;
      const messages = walking ? [`${skip} ${action} again to skip the walk`, `${skip} ${action} again to skip`, 'Choose again to skip']
        : [WELCOME_TEXT, 'Visit a stop or walk out', 'Walk out to leave'];
      const text = messages.find(line => textWidth(line) <= room);
      if (text) {
        const mid = (safe.left + W - safe.right) / 2;
        caption(ctx, mid, y, textWidth(text));
        drawText(ctx, text, mid, y, { align: 'center', color: WORDS, outline: null });
      }
    }
    if (dev === 'touch') this.drawTouch(ctx, W, H);
    else if (destinations[0].rect[3] === 19) {
      // The keys, on a plate of their own: the town behind them is no menu's dark ground.
      const text = dev === 'pad' ? padKeys() : KEYS, width = textWidth(text.replace(/[{}]/g, ''));
      if (width <= W - safe.left - safe.right - 12) {
        const mid = (safe.left + W - safe.right) / 2, y = H - safe.bottom - 13;
        caption(ctx, mid, y, width);
        drawRich(ctx, text, mid, y, { align: 'center', color: '#c0cbdc', hi: '#ebc284', outline: null });
      }
    }
  }

  drawReturnTip(ctx, W) {
    const stall = this.village.zones.find(z => z.id === 'kessa').prop?._rect;
    if (!stall) return null;
    const tip = Math.round((stall[0] + stall[2] / 2) / view.S);
    const safe = view.safe;
    if (tip < safe.left + 5 || tip > W - safe.right - 5) return null;
    const lines = wrapText(this.returnTip.text, Math.min(150, W - safe.left - safe.right - 24));
    const w = Math.max(...lines.map(line => textWidth(line))) + 14, h = lines.length * 10 + 8;
    const x = clamp(tip - Math.floor(w / 2), safe.left + 4, W - safe.right - w - 4);
    const y = Math.max(22, Math.round(stall[1] / view.S) - h - 9);
    speech(ctx, x, y, w, h, clamp(tip, x + 8, x + w - 8), lines);
    return [x, y, w, h];
  }

  // The prompt over whoever stands in the zone (their drawn box, or the zone's centre): its words
  // and the key that answers on this device, on a dark plate kept inside the screen's insets.
  // Returns its box, UI px.
  drawPrompt(ctx, W, z) {
    const c = this.cam, safe = view.safe, dev = input.device;
    const key = dev === 'touch' ? '' : dev === 'pad' ? padKey('A') : dev === 'mouse' ? 'Click' : 'Enter';
    const prompt = ROUTES.find(r => r.id === z.id)?.prompt || z.label;
    const text = key ? `{${key}} · ${prompt}` : prompt;
    const w = textWidth(text.replace(/[{}]/g, '')) + 16, h = 14;
    const r = z.prop?._rect;
    const cx = r ? (r[0] + r[2] / 2) / view.S : ((z.x - c.x) * c.S) / view.S;
    const top = r ? r[1] / view.S : ((z.y - 30 - c.y) * c.S) / view.S;
    const x = Math.round(clamp(cx - w / 2, safe.left + 2, W - safe.right - 2 - w)), y = Math.round(Math.max(21, top - h - 2));
    caption(ctx, x + w / 2, y + 3, w - 12);
    drawRich(ctx, text, x + 8, y + 3, { color: WORDS, hi: GOLD, outline: null });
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
      villageButton(ctx, b.rect, b.label, b.action === 'select');
    }
  }
}
