// The village between runs: the screen where the hero chosen in the hero menu walks a small town
// at dusk (game/village.js holds the town itself) up to Nanni, who buys and sells gear, Kessa
// Knucklebones, who gambles it, the stash chest every hero shares and the lodge, whose door opens
// the Armory's screen (the permanent upgrades), and out through a gate for each unlocked mode. The hero
// menu's ENTER VILLAGE leads here, and so does the results' RETURN TO VILLAGE; Esc goes back to
// the hero menu, the gates on to the trial screen.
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
import { SPR } from '../engine/sprites.js';
import { view } from '../engine/view.js';
import { saveSettings } from '../engine/storage.js';
import { clamp, damp, fmtNum, fmtTime } from '../engine/util.js';
import { drawText, drawRich, textWidth, wrapText, dim } from './ui.js';
import { villageButton, routeButton, routeLabel, nameplate, shopSign, gateSign, signOpacity, caption, speech } from './village-signs.js';
import { goldTag, shownMap } from './screens.js';
import { HeroStage } from '../game/hero-stage.js';
import { faceAlong } from '../game/facing.js';
import { Lighting } from '../game/lighting.js';
import { vignette, shadowSprite, ringSprite } from '../game/fxsprites.js';
import { villagePath, followPath } from '../game/village-path.js';
import { Village, VILLAGE } from '../game/village.js';
import { catPose, drawVillageLife, drawVillageSparks } from '../game/village-life.js';
import { drawExitLane, exitLane, gateLane, roadGate, GATE_ROUTES } from '../game/village-exits.js';
import { moveFor } from '../data/difficulty.js';
import { HEROES } from '../data/heroes.js';
import { canPlay, modeUnlocked, heroUnlockTime, metaBonuses, nextHeroUnlock } from '../shared/profile.js';
import { demoHeroAllowed } from '../shared/demo.js';
import { MENU_HELP_DELAY } from './menu-help.js';
import { GateMenu } from './village-gates.js';
import { VillageTrade } from './village-trade.js';
import { VillagePanel } from './village-shop.js';

// The line a first visit ever shows, for WELCOME seconds.
const WELCOME_TEXT = 'Upgrades last for every hero · Follow a sign to set out';
// The village's stops, in the order of their buttons along the foot and of their number keys: who
// trades, the chest, the Armory's door, and last the way out. label: the button's word (short: on a
// button too narrow for it); sign: the plate at the place itself.
const ROUTES = [
  { id: 'nanni', label: 'Trade', sign: 'Trade', prompt: 'Trade with Nanni', ink: '#f5bc8d', key: 'one' },
  { id: 'kessa', label: 'Gamble', sign: 'Gamble', prompt: 'Gamble with Kessa', ink: '#d8b7f0', key: 'two' },
  { id: 'stash', label: 'Inventory', short: 'Items', sign: 'Inventory', prompt: 'Open inventory', ink: '#d5dfac', key: 'three' },
  { id: 'armory', label: 'Upgrades', short: 'Forge', sign: 'Upgrades', prompt: 'Browse upgrades', ink: '#f2d27a', key: 'four' },
  { id: 'gate', label: 'Set out', short: 'Leave', prompt: 'Leave town', ink: '#c4dbe6', key: 'five' },
];
// Long and short versions share the same caption space as the welcome.
const ROUTE_TIPS = {
  nanni: ['Buy and sell gear or upgrade all heroes', 'Trade gear and upgrade'],
  kessa: ['Pick a gear slot. Rarity is random.', 'Roll for rare gear'],
  stash: ['Equip or identify items in the shared inventory', 'Equip or identify gear'],
  armory: ['Spend gold on permanent upgrades for every hero', 'Upgrade all heroes'],
  gate: ['Choose a gate for the mode you want to play', 'Choose your next run'],
};
const WELCOME = 8;
// After a panel closes, the village reads nothing for HOLD seconds: the press that closed it is no
// press here (a second Esc to the hero menu, an Enter that reopens it, a click that walks).
const HOLD = 0.25;
// The foot line's words, the menus' way (ui/screens.js keysHint).
const KEYS = `{Arrows} walk    {Enter} talk    {1-${ROUTES.length}} visit    {Esc} heroes`;
const padKeys = () => `{Stick} walk    {${padKey('LB')}/${padKey('RB')}} choose    {${padKey('A')}} visit    {${padKey('B')}} heroes`;
const WORDS = '#ead4aa', GOLD = '#fee761';
const within = (r, x, y) => !!r && x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3];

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
    const company = profile.heroes.filter(demoHeroAllowed);
    const modes = GATE_ROUTES.filter(g => modeUnlocked(profile, g.mode)).map(g => g.mode);
    this.village = new Village({ heroes: company, hero, modes });
    for (const g of this.village.gates) {
      if (!canPlay(profile, g.mode, hero)) g.verb = 'INFO';
    }
    const recruit = nextHeroUnlock(profile);
    if (recruit) {
      const title = HEROES[recruit].title, time = fmtTime(heroUnlockTime(recruit));
      this.fireGoal = [`Survive ${time} in one run to recruit the ${title}`, `${title} · Survive ${time}`];
    } else if (demoHeroAllowed('eanasir') && !profile.heroes.includes('eanasir')) {
      this.fireGoal = ['Recruit Ea-nasir · Win with all six cursed copper discs', 'Ea-nasir · Win with 6 cursed discs'];
    } else {
      this.fireGoal = [`All ${company.length} heroes recruited`];
    }
    this.model = new VillageTrade(app, hero, params.suggest);
    this.returnTip = this.atGate && profile.runs > 0 ? this.model.returnTip() : null;
    this.tipRect = null;
    this.cam = { x: 0, y: 0, S: 1, W: 1, H: 1, pxW: 1, pxH: 1 };
    this.bx = 0; // damped camera position, before snapping to display pixels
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
    this.refused = null;
    this.stride = 0;
    this.leftFoot = false;
    this.walkTo = null; // a walk by the mouse: { zone, path }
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
      if (this.near && within(this.promptRect, x, y)) return 'select';
      const stall = this.stallAt(x, y) || this.gateAt(x, y);
      if (stall) return 'visit_' + stall.id;
      return this.overCat(x, y) ? 'pet' : null;
    };
    this.makeFigure(this.village.spawn(this.atGate, at, app.choice.mode));
    // A returning hero lands short of the threshold. Give confirmation a
    // same-gate shortcut until they move, without arming automatic travel.
    this.returnGate = this.atGate && !at
      ? this.village.gates.find(g => g.mode === app.choice.mode && this.canDepart(g)) : null;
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
    // A pinned menu song carries through the gate without restarting.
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
    this.ranks = profile.up;
    this.figure = new HeroStage(this.hero, this.gearRaw || {}, metaBonuses(profile), { move: moveFor('s15', 'hard') });
    Object.assign(this.figure.player, { x: at.x, y: at.y, face: at.face });
    // The marker clears the highest walk or idle pose. Following the box
    // of the current frame makes it bounce up and down with every footfall.
    const spr = SPR[this.figure.player.hero.sprite];
    const poses = [...(spr.idle || [0]), ...(spr.walk || [0])];
    const crown = Math.min(...poses.map(i => spr.frames[i].box[1]));
    this.crown = (spr.anchorY - crown) / spr.hires + (spr.selfBob ? 0 : 1);
  }

  refit() {
    const profile = this.app.store.profile;
    if (profile.gear[this.hero] === this.gearRaw && profile.up === this.ranks) return;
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
    const routes = ROUTES.map((r, i) => ({ ...r, action: 'visit_' + r.id, rect: [x + i * (w + gap), y, w, h] }));
    const exit = routes.at(-1);
    if (!this.village.gates.some(g => g.id === this.walkTo?.zone) && !this.near?.gate) {
      if (this.village.gates.length > 1) exit.label = exit.short = 'Gates';
      else exit.label = 'Survival';
    }
    return routes;
  }

  gateMenu(blocked) {
    const { app } = this;
    this.walkTo = this.arrived = this.lane = this.hoverRoute = null;
    this.returnTip = null;
    if (blocked && blocked === this.near) this.refused = blocked;
    this.panel = new GateMenu(app, this.village.gates, shownMap(app.store.profile, app.choice.map), blocked);
    this.touchFor(true);
    sfx(blocked ? 'back' : 'select');
    return false;
  }

  visit(id) {
    if (this.busy || this.hold > 0 || this.panel || this.departure) return false;
    this.routeFocus = -1;
    if (id === 'gate') {
      // A second press skips the remaining walk to the chosen gate.
      const target = this.village.gates.find(g => g.id === this.walkTo?.zone);
      if (target || this.near?.gate) return this.setOut(target || this.near);
      if (this.village.gates.length > 1) return this.gateMenu();
      id = this.village.gates[0].id;
    }
    const z = this.village.zones.find(zone => zone.id === id);
    if (!z) return false;
    if (z.gate && !this.canDepart(z)) return this.gateMenu(z);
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
    // The welcome's seconds run only while it can be read: not behind the return tip (nor in the
    // half second before that tip comes up), nor under a panel.
    if (!this.tipRect && !this.panel && !(this.returnTip && this.t < 0.55)) this.welcome = Math.max(0, this.welcome - dt);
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
    const p = this.figure.player;
    if (this.refused && this.near !== this.refused) this.refused = null;
    this.lane = still ? null : exitLane(this.village.gates, p, a);
    if (this.lane && this.lane.gate === this.refused) this.lane = null;
    this.updateCat(dt);
    this.syncCam(dt);
    this.drawWorld(view.ctx, !up);
    if (!still && this.controls(pressed)) return;
    if (up) {
      dim(ctx, W, H, 0.55);
      const action = this.panel.draw(ctx, W, H, dt);
      if (action?.gate) {
        this.panel = null;
        this.touchFor(false);
        this.visit(action.id);
        return;
      }
      if (action === 'hero' && this.panel.who === 'gates') return this.back();
      if (action === 'armory') return this.toArmory(this.panel.sel?.slice(2));
      if (action) {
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
    if (pressed || input.stick.active) { this.returnGate = null; this.walkTo = null; this.routeFocus = -1; } // any key or stick takes the walk over
    const pace = p.moveSpeed, x0 = p.x, y0 = p.y;
    let moved;
    if (this.walkTo) {
      const w = this.walkTo;
      p.vx = p.vy = 0;
      moved = followPath(p, w.path, dt * Math.max(140, pace));
      p.moving = moved > 0;
      if (p.moving) p.face = faceAlong(p.face, p.x - x0, p.y - y0);
      const zone = w.zone && v.zoneAt(p.x, p.y);
      if (zone && zone.id === w.zone) {
        this.arrived = zone;
        this.walkTo = null;
      } else if (!w.path.length) this.walkTo = null;
    } else {
      p.vx = damp(p.vx, a.x * pace, 20, dt);
      p.vy = damp(p.vy, a.y * pace, 20, dt);
      p.moving = pressed;
      if (pressed) p.face = faceAlong(p.face, a.x, a.y);
      // A long frame must not carry a boot through a post or into a wall.
      const steps = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vy) * dt / 3));
      for (let i = 0; i < steps; i++) {
        p.x += p.vx * dt / steps;
        p.y += p.vy * dt / steps;
        v.collide(p);
      }
      moved = Math.min(Math.hypot(p.x - x0, p.y - y0), Math.hypot(p.vx, p.vy) * dt);
      if (moved < 0.001) p.moving = false;
    }
    p.advanceAnimation(dt, moved);
    if (p.moving && !SPR[p.hero.sprite].floating) {
      this.stride += moved;
      if (this.stride >= 24) {
        this.stride %= 24;
        this.leftFoot = !this.leftFoot;
        sfx('villageStep', { kind: v.footfall(p.x, p.y), pitch: this.leftFoot ? 0.96 : 1.04 });
      }
    } else this.stride = 0;
    return a;
  }

  walk(x, y, zone = null) {
    this.returnGate = null;
    const path = villagePath(this.village, this.figure.player, { x, y });
    this.walkTo = { zone, path };
  }

  // Only the gate mouth and the continuation of its road are exits.
  // A click on a fence or elsewhere beyond it is an ordinary walk.
  gateAt(x, y) {
    const c = this.cam;
    return roadGate(this.village.gates, c.x + x * view.S / c.S, c.y + y * view.S / c.S);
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

  stallAt(x, y) {
    const hit = prop => within(prop?._rect, x * view.S, y * view.S);
    return this.village.zones.find(z => hit(z.prop) || z.front.some(hit));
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
    const gate = v.gates.find(g => input.pressed('visit_' + g.id));
    if (gate) return this.visit(gate.id);
    const step = Number(input.pressed('tabR')) - Number(input.pressed('tabL'));
    if (step) {
      this.routeFocus = this.routeFocus < 0 ? (step > 0 ? 0 : ROUTES.length - 1) : (this.routeFocus + step + ROUTES.length) % ROUTES.length;
      sfx('ui');
    }
    if (this.routeFocus >= 0 && input.device === 'pad' && input.pressed('select')) return this.visit(ROUTES[this.routeFocus].id);
    if (this.walkTo?.zone && input.device === 'pad' && input.pressed('select')) return this.visit(this.walkTo.zone);
    if (this.near && input.pressed('select')) return this.activate(this.near);
    if (arrived && this.near === arrived) {
      if (arrived.gate) return this.startDeparture(gateLane(arrived, this.figure.player));
      return this.activate(arrived);
    }
    if (input.pressed('pet') || (this.cat.near && (this.walkTo?.pet || (!this.walkTo && input.pressed('select'))))) return this.petCat();
    if (this.lane?.open >= 1) return this.startDeparture(this.lane);
    if (this.returnGate && this.t >= HOLD && input.pressed('select')) return this.setOut(this.returnGate);
    if (input.mouse.clicked && input.device === 'mouse') {
      const { x: mx, y: my } = input.mouse.release ?? input.mouse;
      input.mouse.clicked = false;
      if (this.returnTip && within(this.tipRect, mx, my)) return this.visit(this.returnTip.id);
      if (this.near && within(this.promptRect, mx, my)) return this.activate(this.near);
      const hit = v.zones.find(z => within(z.signRect, mx, my)) || this.stallAt(mx, my) || this.gateAt(mx, my);
      if (hit) {
        if (hit.gate) return this.visit(hit.id);
        if (this.near === hit || this.walkTo?.zone === hit.id) return this.activate(hit);
        this.walk(hit.x, hit.y, hit.id);
      } else if (this.overCat(mx, my)) return this.petCat();
      else {
        const c = this.cam;
        const x = c.x + (mx * view.S) / c.S, y = c.y + (my * view.S) / c.S;
        this.walk(x, y);
      }
    }
    return false;
  }

  // Into a zone: the gate sets out; the lodge's door opens the Armory; anyone else's panel opens.
  activate(z) {
    if (z.gate) return this.setOut(z);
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
    this.hoverRoute = null;
    this.panel = new VillagePanel(this.app, this.model, who, { greet: n });
    if (this.returnTip?.id === who && this.t < 9.5) {
      this.panel.sel = this.returnTip.key;
      this.app.ui.focusId = 'vp_' + this.returnTip.key;
    }
    this.returnTip = null;
    this.touchFor(true);
    return false;
  }

  canDepart(gate) {
    return this.village.gates.includes(gate) && canPlay(this.app.store.profile, gate.mode, this.hero);
  }

  // Once across the threshold the last few strides are automatic. The player
  // can release the stick immediately, with no second press or sustained hold.
  startDeparture(lane) {
    if (this.busy || this.hold > 0 || this.panel) return false;
    if (!this.canDepart(lane.gate)) {
      // Holding the stick against an ineligible hero's gate must not
      // immediately reopen the explanation when the player dismisses it.
      this.refused = lane.gate;
      return this.gateMenu(lane.gate);
    }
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
    // Straighten the last steps within the opening. The cross-axis
    // stays between the posts for diagonal arrivals at every gate.
    const u = Math.min(1, progress * 1.6), turn = u * u * (3 - 2 * u);
    p.x = lane.dx ? d.x + lane.dx * distance : d.x + (lane.x - d.x) * turn;
    p.y = lane.dy ? d.y + lane.dy * distance : d.y + (lane.y - d.y) * turn;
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
      this.continueThrough(lane.gate);
    }
  }

  // Direct confirmation and the shortcut's second press skip the walk.
  setOut(gate) {
    if (this.busy || this.hold > 0 || this.panel || this.departure || !gate) return false;
    if (!this.canDepart(gate)) return this.gateMenu(gate);
    sfx('select');
    return this.continueThrough(gate);
  }

  continueThrough(gate) {
    // Switching back to Survival after a Dungeon or Unlimited run should
    // always offer a map, even if the previous trial was ready to repeat.
    const again = this.again && this.app.choice.mode === gate.mode;
    this.app.choice.mode = gate.mode;
    this.app.go('mode', { again, gate: gate.id });
    return true;
  }

  // In by the lodge's door to the Armory's screen, once nothing is saving; its RETURN TO VILLAGE
  // comes back to the door (enter's at).
  toArmory(selection) {
    if (this.busy || this.hold > 0) return false;
    sfx('select');
    const pick = this.model.recommendation();
    const focus = selection || (pick && pick.cost <= this.model.profile.gold ? pick.id : null);
    this.app.go('armory', { from: 'village', again: this.again, ...(focus && { focus }) });
    return true;
  }

  // Back to the hero menu, to choose another hero.
  back() {
    sfx('back');
    this.app.go('hero', { again: this.again });
    return true;
  }

  // ------------------------------------------------------------------ drawing --

  // Keep the square still until the hero nears an edge, then ease towards
  // the road. Snap just the camera, once. Rounding the moving hero and the
  // hero-to-camera distance separately makes even a fixed view oscillate.
  syncCam(dt, snap = false) {
    const c = this.cam, p = this.figure.player;
    const portrait = view.pxH > view.pxW;
    c.S = Math.max(1, Math.round(Math.min(view.pxW / (portrait ? 254 : 551), view.pxH / (portrait ? 351 : 440))));
    c.W = (view.W * view.S) / c.S;
    c.H = (view.H * view.S) / c.S;
    c.pxW = view.pxW;
    c.pxH = view.pxH;
    const fit = (pos, margin, size, span) => size + 32 <= span ? margin + (size - span) / 2 :
      clamp(pos - span / 2, margin - 16, margin + size + 16 - span);
    // On a phone, keep the market in sight while the hero walks the east road.
    const pan = c.W * (portrait ? 0.10 : 0.31);
    // Leave room for the watchtowers and a little of the road beyond.
    const center = VILLAGE.mx + (VILLAGE.w + 9) / 2;
    const frameGate = !portrait && c.W >= 410 ? Math.max(center, VILLAGE.mx + VILLAGE.w + 10 - c.W / 2) : center;
    const lookX = clamp(frameGate, p.x - pan, p.x + pan);
    // Let the roofline breathe on entry. Only track vertically when the hero nears the HUD.
    const lookY = clamp(VILLAGE.my + (c.H < 315 ? 163 : 188), p.y - c.H * 0.22, p.y + c.H * 0.27);
    const tx = clamp(fit(lookX, VILLAGE.mx, VILLAGE.w, c.W), p.x - c.W + 45, p.x - 45);
    const extra = clamp((p.y - VILLAGE.my - 278) / 42, 0, 1) * 28;
    const foot = Math.min(c.H * 0.45, 34 + extra + 38 * view.S / c.S);
    // Leave room for the arch above the wall when the north road
    // opens. Reveal its bridge on approach, before reaching the sill.
    const arch = !!this.village.roads.north;
    const north = arch ? clamp((VILLAGE.my + 170 - p.y) / 74, 0, 1) : 0;
    const top = 58 + Math.min(88, c.H * 0.30) * north;
    const roof = arch ? 18 : 0;
    const ty = clamp(fit(lookY, VILLAGE.my - roof, VILLAGE.h + roof, c.H), p.y - c.H + foot, p.y - top);
    this.bx = snap ? tx : damp(this.bx, tx, 9, dt);
    this.by = snap ? ty : damp(this.by, ty, 9, dt);
    const S = c.S;
    c.x = Math.round(this.bx * S) / S;
    c.y = Math.round(this.by * S) / S;
  }

  // The town: the ground; the shadows; the props and the people sorted by their feet; the night's
  // light (the town's lamps and fires, the hero's own) and the vignette; what glows unlit; the hero
  // last, over everything, as the run draws him.
  drawWorld(ctx, hud = false) {
    const c = this.cam, S = c.S, v = this.village, p = this.figure.player, t = this.t;
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0d0b14';
    ctx.fillRect(0, 0, c.pxW, c.pxH);
    v.drawGround(ctx, c, this.app.settings.weather === false || this.app.settings.softFlash ? 0 : t);
    if (this.walkTo) {
      ctx.fillStyle = '#ffdb91';
      let from = p;
      for (const to of this.walkTo.path) {
        const d = Math.hypot(to.x - from.x, to.y - from.y);
        for (let i = 8; i < d; i += 9) {
          const x = from.x + (to.x - from.x) * i / d;
          const y = from.y + (to.y - from.y) * i / d;
          ctx.fillRect(Math.round((x - c.x) * S) - S, Math.round((y - c.y) * S), 2 * S, S);
        }
        from = to;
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
    v.drawDice(ctx, c, this.app.settings.softFlash ? 1 : t);
    drawVillageLife(ctx, c, t, p, VILLAGE, this.app.settings, this.cat);
    villageBed(t, VILLAGE.mx + VILLAGE.hearth.x - p.x, VILLAGE.my + VILLAGE.hearth.y - p.y, !!this.panel);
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
    // The signs are part of the world. The UI canvas with the route bar
    // and touch controls is composited over the hero by presentUI.
    if (hud) this.drawHud(view.uctx, view.W, view.H);
    this.figure.draw(ctx, c, true);
    // Keep the controlled hero legible among recruits wearing the same colours.
    if (!this.panel && !this.departure) {
      const cx = Math.round((p.x - c.x) * S);
      const top = Math.round((p.y - c.y) * S) - Math.round(this.crown * S);
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = '#281828';
        ctx.fillRect(cx - (4 - k) * S, top - (8 - k) * S, (9 - k * 2) * S, 3 * S);
      }
      for (let k = 0; k < 4; k++) {
        ctx.fillStyle = k < 1 ? '#fff6c2' : '#feb943';
        ctx.fillRect(cx - (3 - k) * S, top - (7 - k) * S, (7 - k * 2) * S, S);
      }
    }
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

  // The fire tells a new player who will fill the next empty place. A
  // companion's name appears on approach or hover. These are passive hints
  // so walking through a crowded ring can never open a menu by mistake.
  campLines(pointer) {
    const p = this.figure.player, { mx, my, hearth } = VILLAGE;
    let closest = 21 ** 2, hero;
    for (const n of this.village.npcs) {
      if (!n.hero || !n._rect) continue;
      if (pointer) {
        const [x, y, w, h, frame] = n._rect;
        const u = (pointer.x * view.S - x) * frame.w / w;
        const v = (pointer.y * view.S - y) * frame.h / h;
        const [l, t, r, b] = frame.box;
        if (v >= t && v < b && (n.flip ? u >= frame.w - r && u < frame.w - l : u >= l && u < r)) {
          hero = HEROES[n.hero];
          break;
        }
      }
      const d = (p.x - n.x) ** 2 + (p.y - n.y) ** 2;
      if (d < closest) {
        closest = d;
        hero = HEROES[n.hero];
      }
    }
    if (hero) {
      const name = hero.id === 'eanasir' ? hero.short : hero.name;
      const identity = `${name} · ${hero.title}`;
      return [`${identity} · ${hero.perk.split(': ').at(-1)}`, identity, hero.title];
    }
    const dx = p.x - mx - hearth.x, dy = p.y - my - hearth.y;
    return dx * dx + dy * dy <= (hearth.r + 18) ** 2 ? this.fireGoal : null;
  }

  // The camp shortcuts also steer a walk. Give them a caption without
  // turning them into focusable menu buttons or interrupting movement.
  routeTip(route) {
    const device = input.device;
    if (!route || this.app.settings.menuHelp === false || input.away || this.hold > 0 ||
        this.busy || this.walkTo || this.figure.player.moving || this.near?.gate) {
      this.hoverRoute = null;
      return null;
    }
    if (this.hoverRoute?.id !== route.id || this.hoverRoute.device !== device) {
      this.hoverRoute = { id: route.id, device, since: this.t };
    }
    if (this.t - this.hoverRoute.since < MENU_HELP_DELAY[device]) return null;
    if (route.id === 'gate' && this.village.gates.length === 1) {
      return ['Survival · Follow the east road to choose a map', 'Survival · East gate'];
    }
    return ROUTE_TIPS[route.id];
  }

  // The UI over the town: the places' signs, the prompt over whoever the hero stands by, the purse
  // and the stash's count, the first visit's welcome, the keys at the foot, and on a touch screen
  // the stick and the touch buttons.
  drawHud(ctx, W, H) {
    const app = this.app, safe = view.safe, dev = input.device;
    const c = this.cam, m = input.mouse;
    const destinations = this.routeButtons(W, H, safe);
    const walkingGate = this.village.gates.find(g => g.id === this.walkTo?.zone);
    const walking = destinations.find(r => r.id === (walkingGate ? 'gate' : this.walkTo?.zone));
    const pad = dev === 'pad' && destinations[this.routeFocus];
    const buttonOver = dev === 'mouse' && destinations.find(r => within(r.rect, m.x, m.y));
    let signOver;
    const p = this.figure.player, scale = c.S / view.S;
    const px = Math.round((p.x - c.x) * c.S) / view.S;
    const py = Math.round((p.y - c.y) * c.S) / view.S;
    const crown = py - Math.round(this.crown * c.S) / view.S;
    const signs = dev === 'touch' ? this.touchButtons(W, H).map(b => b.rect) : [];
    signs.push([px - 12 * scale, crown, 24 * scale, py - crown + scale]);
    signs.push([px - 4 * scale, crown - 8 * scale, 9 * scale, 8 * scale]);
    const foot = H - safe.bottom - 55, row = [];
    // Lay out the street independently of animated poses, prompts and
    // input. A fading sign stops taking clicks before the hero covers it.
    for (const z of this.village.zones) {
      z.signRect = null;
      const r = z.gate ? destinations.at(-1) : destinations.find(route => route.id === z.id);
      const board = z.gate ? gateSign(z, c, view, foot)
        : shopSign(z, r, c, view, VILLAGE.mx + VILLAGE.w / 2, foot, row);
      if (!board || this.near === z || this.lane?.gate === z) continue;
      const alpha = signOpacity(board.rect, signs);
      if (!alpha) continue;
      if (alpha >= 0.5) {
        z.signRect = board.rect;
        signs.push(board.rect);
      }
      const over = dev === 'mouse' && within(z.signRect, m.x, m.y);
      if (over) signOver = r;
      const recommended = this.returnTip?.id === r.id && this.t < 6.5 && !this.walkTo;
      const lit = over || (z.gate ? walkingGate === z : r === buttonOver || r === pad || r === walking || recommended);
      nameplate(view, board, lit, alpha);
    }
    this.promptRect = this.near ? this.drawPrompt(ctx, W, this.near) : null;
    this.tipRect = this.returnTip && this.t >= 0.55 && this.t < 6.5 && !this.near && !this.walkTo && !this.figure.player.moving ? this.drawReturnTip(ctx, W, signs) : null;
    const purse = textWidth(fmtNum(app.store.profile.gold)) + 12, right = W - safe.right - 10;
    caption(ctx, right - purse / 2, 7, purse);
    goldTag(ctx, app, right, 6);
    for (const [i, r] of destinations.entries()) {
      const chosen = r === walking || r === pad ||
        (r.id === this.returnTip?.id && !walking && !pad && this.t < 6.5);
      const hover = r === buttonOver || r === signOver;
      routeButton(ctx, r, dev === 'kb' || dev === 'mouse' ? i + 1 : null, chosen || hover);
    }
    // A gate sign picks its own road, even with the route menu available.
    const tip = this.routeTip(buttonOver || pad || (signOver?.id === 'gate' ? null : signOver));
    const pet = !tip && !this.welcome && !this.near && !this.walkTo && !pad && !this.tipRect && this.t - this.pettedAt >= 1.5 &&
      (this.cat.near || (dev === 'mouse' && this.overCat(m.x, m.y)));
    const camp = !this.near && !this.walkTo && !pad && !this.tipRect && this.campLines(dev === 'mouse' ? m : null);
    if (this.lane && this.lane.open > 0.05 && !this.near) {
      const mid = (safe.left + W - safe.right) / 2;
      const g = this.lane.gate;
      const room = W - safe.left - safe.right - 2 * Math.max(50, purse + 17);
      const full = g.verb === 'INFO' ? 'Check hero · ' + g.sign : g.label + ' · Set out';
      const text = textWidth(full) <= room ? full : g.sign;
      caption(ctx, mid, 7, textWidth(text));
      drawText(ctx, text, mid, 7, { align: 'center', color: GOLD, outline: null });
    } else if (pet) {
      const label = dev === 'touch' ? 'Tap the cat' : dev === 'mouse' ? 'Click the cat' : (dev === 'pad' ? padKey('A') : 'Enter') + ' · Pet the cat';
      const mid = (safe.left + W - safe.right) / 2;
      caption(ctx, mid, 7, textWidth(label));
      drawText(ctx, label, mid, 7, { align: 'center', color: WORDS, outline: null });
    } else if (!this.near?.gate && (tip || camp || (walking && !pad) || (this.welcome > 0 && !this.walkTo && !this.tipRect && !this.near && !(this.returnTip && this.t < 0.55)))) {
      // Along the top, between BACK and the purse: over the stops' buttons it would cover a sign.
      const room = W - safe.left - safe.right - 2 * Math.max(50, purse + 17), y = 7;
      const key = dev === 'pad' ? padKey('A') : destinations.indexOf(walking) + 1;
      const skip = dev === 'touch' ? 'Tap' : dev === 'mouse' ? 'Click' : 'Press';
      const action = walking && (dev === 'touch' || dev === 'mouse') ? routeLabel(walking) : key;
      const messages = walking ? [`${skip} ${action} again to skip the walk`, `${skip} ${action} again to skip`, 'Choose again to skip']
        : tip || camp || [WELCOME_TEXT, 'Follow a gate sign to set out', 'Tap a gate sign'];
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
      const shortcut = this.returnGate && !this.near && !this.cat?.near && !pad && !this.walkTo;
      const text = dev === 'pad'
        ? shortcut ? padKeys().replace(' visit ', ' ' + this.returnGate.sign + ' ') : padKeys()
        : shortcut ? KEYS.replace(' talk ', ' ' + this.returnGate.sign + ' ') : KEYS;
      const width = textWidth(text.replace(/[{}]/g, ''));
      if (width <= W - safe.left - safe.right - 12) {
        const mid = (safe.left + W - safe.right) / 2, y = H - safe.bottom - 13;
        caption(ctx, mid, y, width);
        drawRich(ctx, text, mid, y, { align: 'center', color: '#c0cbdc', hi: '#ebc284', outline: null });
      }
    }
  }

  drawReturnTip(ctx, W, occupied) {
    const stop = this.village.zones.find(z => z.id === this.returnTip.id);
    // Pin the suggestion to the sign when the merchant is off-screen.
    const stall = stop?.prop?._rect;
    const rect = stall ? stall.map(v => v / view.S) : stop?.signRect;
    if (!rect) return null;
    const safe = view.safe, room = W - safe.left - safe.right;
    const tip = Math.round(rect[0] + rect[2] / 2);
    const lines = wrapText(this.returnTip.text, Math.min(150, room - 24));
    const w = Math.max(...lines.map(line => textWidth(line))) + 14, h = lines.length * 10 + 8;
    const x = clamp(tip - Math.floor(w / 2), safe.left + 4, W - safe.right - w - 4);
    const y = Math.max(22, Math.round(rect[1]) - h - 9);
    const clear = (x, y, w, h) => !occupied.some(([a, b, u, v]) =>
      x < a + u + 1 && x + w + 1 > a && y < b + v + 1 && y + h + 1 > b);
    if (clear(x, y, w, h + 4)) {
      speech(ctx, x, y, w, h, clamp(tip, x + 8, x + w - 8), lines);
      return [x, y, w, h];
    }
    // A very low roof can leave no space over the signs. Keep Back and
    // the purse accessible, and give the shortened tip its own tap area.
    const margin = Math.max(46, textWidth(fmtNum(this.app.store.profile.gold)) + 30);
    const short = wrapText(this.returnTip.short, room - margin * 2 - 14);
    const width = Math.max(...short.map(line => textWidth(line))) + 14;
    const height = short.length * 10 + 8;
    const left = safe.left + Math.floor((room - width) / 2);
    if (width > room - margin * 2 || !clear(left, 4, width, height)) return null;
    speech(ctx, left, 4, width, height, null, short);
    return [left, 4, width, height];
  }

  // The prompt over whoever stands in the zone (their drawn box, or the zone's centre): its words
  // and the key that answers on this device, on a dark plate kept inside the screen's insets.
  // Returns its box, UI px.
  drawPrompt(ctx, W, z) {
    const c = this.cam, safe = view.safe, dev = input.device;
    const key = dev === 'touch' ? '' : dev === 'pad' ? padKey('A') : dev === 'mouse' ? 'Click' : 'Enter';
    const prompt = z.gate ? z.label + (z.verb === 'INFO' ? ' · Check hero' : ' · Set out') : ROUTES.find(r => r.id === z.id)?.prompt || z.label;
    const room = W - safe.left - safe.right - 2 * Math.max(50, textWidth(fmtNum(this.app.store.profile.gold)) + 29);
    const forms = z.gate ? [prompt, z.label, z.sign] : [prompt];
    const label = !z.gate ? prompt : forms.find(t => textWidth(key ? key + ' · ' + t : t) + 12 <= room);
    const text = !label ? z.sign : key ? `{${key}} · ${label}` : label;
    const w = textWidth(text.replace(/[{}]/g, '')) + 16, h = 14;
    if (z.gate) {
      const mid = Math.round((safe.left + W - safe.right) / 2);
      caption(ctx, mid, 7, w - 12);
      drawRich(ctx, text, mid, 7, { align: 'center', color: WORDS, hi: GOLD, outline: null });
      return [mid - w / 2, 4, w, h];
    }
    const r = z.prop?._rect;
    const cx = r ? (r[0] + r[2] / 2) / view.S : ((z.x - c.x) * c.S) / view.S;
    const top = r ? r[1] / view.S : ((z.y - 30 - c.y) * c.S) / view.S;
    const x = clamp(cx - w / 2, safe.left + 2, W - safe.right - 2 - w), y = Math.max(21, top - h - 2);
    // Stand on the same display pixels as the roof, just like the signs.
    const S = view.S, X = Math.round(x * S), Y = Math.round(y * S), world = view.ctx;
    world.save();
    world.translate(X, Y);
    world.scale(S, S);
    caption(world, w / 2, 3, w - 12);
    drawRich(world, text, 8, 3, { color: WORDS, hi: GOLD, outline: null });
    world.restore();
    return [X / S, Y / S, w, h];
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
