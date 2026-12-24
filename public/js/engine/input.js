// Keyboard, mouse, touch and gamepad input folded into a few named actions.

import { view } from './view.js';
import { fullscreenState } from './fullscreen.js';

const BIND = {
  up: { keys: ['KeyW', 'ArrowUp'], pad: [12] },
  down: { keys: ['KeyS', 'ArrowDown'], pad: [13] },
  left: { keys: ['KeyA', 'ArrowLeft'], pad: [14] },
  right: { keys: ['KeyD', 'ArrowRight'], pad: [15] },
  // A page of a long list at a time (the Codex's grid).
  pageUp: { keys: ['PageUp'], pad: [] },
  pageDown: { keys: ['PageDown'], pad: [] },
  // The tab before or after, wherever the focus is (the Codex's tabs): the shoulder buttons on a pad.
  tabPrev: { keys: ['KeyQ'], pad: [4] },
  tabNext: { keys: ['KeyE'], pad: [5] },
  confirm: { keys: ['Enter', 'NumpadEnter', 'Space'], pad: [0] },
  // Confirm without Space, for choices that pop up mid-fight while Space is the ultimate.
  select: { keys: ['Enter', 'NumpadEnter'], pad: [0] },
  back: { keys: ['Escape', 'Backspace'], pad: [1] },
  pause: { keys: ['Escape', 'KeyP'], pad: [9] },
  ult: { keys: ['Space', 'KeyE', 'KeyQ'], pad: [2, 7, 6] },
  // A blow struck by hand, where the hero fights that way (every hero, in the crypts).
  // Not Ctrl: with WASD, Ctrl+W closes the browser tab and no page can stop it.
  strike: { keys: ['KeyX', 'ShiftLeft', 'ShiftRight'], pad: [5, 4] },
  map: { keys: ['Tab', 'KeyM'], pad: [8] },
  // A potion from the belt (a pad's right-stick press), and the inventory (game/loot, ui/bag.js).
  potion: { keys: ['KeyC', 'KeyH'], pad: [11] },
  bag: { keys: ['KeyI'], pad: [] },
  // The tab to the left or right in Nanni's shop (ui/shop.js): the shoulder buttons alone, since
  // tabPrev and tabNext are also Q and E, the ultimate's keys, which a shop takes nothing from.
  tabL: { keys: [], pad: [4] },
  tabR: { keys: [], pad: [5] },
  reroll: { keys: ['KeyR'], pad: [3] },
  // The level-up's BANISH (a card out of the run): B banishes the card in focus at once; a pad's
  // left-stick press only arms it, as the BANISH button does (a stick flicked through the cards is
  // easily pressed by mistake). Neither is bound to anything else.
  banish: { keys: ['KeyB'], pad: [] },
  banishArm: { keys: [], pad: [10] },
  // Held with a card's number: take it at every level-up from now on (the level-up's ALWAYS).
  always: { keys: ['ShiftLeft', 'ShiftRight'], pad: [] },
  one: { keys: ['Digit1', 'Numpad1'], pad: [] },
  two: { keys: ['Digit2', 'Numpad2'], pad: [] },
  three: { keys: ['Digit3', 'Numpad3'], pad: [] },
  four: { keys: ['Digit4', 'Numpad4'], pad: [] },
  five: { keys: ['Digit5', 'Numpad5'], pad: [] }, // a full build's fifth filler (Game.levelChoices)
  six: { keys: ['Digit6', 'Numpad6'], pad: [] }, // and its sixth, the Overcharge
  fps: { keys: ['F3'], pad: [] },
  fullscreen: { keys: ['F11', 'KeyF'], pad: [] },
};
const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Space', 'Tab', 'Backspace', 'F3']);
const MOVE_KEYS = new Set([...BIND.left.keys, ...BIND.right.keys, ...BIND.up.keys, ...BIND.down.keys]);
const DIAGONAL_RELEASE_MS = 80;
// Fingers down that act as a click when they lift, by touch id (initInput).
const taps = new Map();

// Keep the last reading per controller. A held button on the spare pad is neither a fresh
// press when switching to it nor a reason to take control from the pad currently in hand.
const controllers = new Map();
const NAV = ['', 'up', 'down', 'left', 'right'];
// Browsers can keep reporting gamepads to a background tab or store embed.
// A hidden tab may skip every frame until it regains focus, so also guard
// the first reading back. Each held control must be released independently.
let guardPad = false;
function pollControllers(pads, active, background) {
  let best = null, priority = -1;
  for (const c of controllers.values()) c.connected = false;
  for (const gp of pads) {
    if (!gp?.connected) continue;
    let c = controllers.get(gp.index);
    if (!c || c.id !== gp.id) {
      c = { index: gp.index, id: gp.id, buttons: [], prev: [], muted: [], nav: 0, tilted: false,
        ps: /054c|playstation|dualshock|dualsense/i.test(gp.id || ''),
        nin: /057e|nintendo|joy-con/i.test(gp.id || '') };
      controllers.set(gp.index, c);
    }
    c.connected = true;
    const reuse = c.prev;
    c.prev = c.buttons;
    c.buttons = reuse;
    c.buttons.length = gp.buttons.length;
    c.pressed = false;
    for (let i = 0; i < gp.buttons.length; i++) {
      const b = gp.buttons[i];
      const down = b.pressed || b.value > 0.5;
      c.muted[i] = down && (background || c.muted[i]);
      c.buttons[i] = down && !c.muted[i];
      if (c.buttons[i] && !c.prev[i]) c.pressed = true;
    }
    const rawX = gp.axes[0] || 0, rawY = gp.axes[1] || 0;
    c.center = (background || c.center) && rawX * rawX + rawY * rawY > 0.35 ** 2;
    const x = c.ax = background || c.center ? 0 : rawX, y = c.ay = background || c.center ? 0 : rawY;
    // Let go nearer the centre than the point of engagement. A stick wavering on the
    // threshold mustn't flick through a row of choices or keep stealing the focus.
    const dir = y < -0.6 ? 1 : y > 0.6 ? 2 : x < -0.6 ? 3 : x > 0.6 ? 4 :
      (c.nav === 1 && y < -0.42 || c.nav === 2 && y > 0.42 ||
       c.nav === 3 && x < -0.42 || c.nav === 4 && x > 0.42) ? c.nav : 0;
    c.step = dir && dir !== c.nav ? NAV[dir] : null;
    c.nav = dir;
    const tilted = x * x + y * y > (c.tilted ? 0.35 ** 2 : 0.5 ** 2);
    c.action = c.pressed ? 2 : c.step || (tilted && !c.tilted) ? 1 : 0;
    c.tilted = tilted;
    const score = 2 * c.action + Number(c === active);
    if (score > priority) { best = c; priority = score; }
  }
  for (const [index, c] of controllers) if (!c.connected) controllers.delete(index);
  return best;
}

export const input = {
  held: new Set(),
  stopAim: null, // two movement keys lifted together this frame (aim only, never extra movement)
  justDown: new Set(),
  virtual: new Set(), // actions triggered by touch buttons this frame
  mouse: { x: -1, y: -1, down: false, clicked: false, release: null, rclicked: false, moved: false, wheel: 0 },
  // lost: the steering finger let go as an overlay opened (releaseTouches), taken back as the stick
  // when it moves again in play, while it is still down.
  stick: { active: false, id: -1, lost: -1, ox: 0, oy: 0, x: 0, y: 0, vx: 0, vy: 0 },
  joystickEnabled: false,
  touchRegions: null, // (x, y) => action | null, set by the active screen
  device: 'kb',
  pad: { index: -1, buttons: [], prev: [], ax: 0, ay: 0, nav: null, navHeld: '', ps: false, nin: false },
  anyKey: false,
  typed: [],
  // The game was left this frame (initInput): its window lost the focus or its tab was hidden.
  away: false,

  // Lets go of every finger on the screen, for a screen that changes what a touch does (the game
  // screen as an overlay opens): the stick stops, and a finger already down neither steers nor
  // clicks when it lifts. The steering finger is remembered (stick.lost): when the overlay goes and
  // that finger moves or another lands, it steers again, so a thumb held through a level-up is not
  // dead until lifted. No other finger is adopted: a thumb sliding off a button must not walk the hero.
  releaseTouches() {
    if (this.stick.active) this.stick.lost = this.stick.id;
    this.stick.active = false;
    if (taps.size) this.mouse.down = false;
    taps.clear();
  },

  // A single stationary menu touch can inspect a button. The same
  // record reaches touchend, so a held tip cannot also buy or sell.
  menuTap() {
    if (this.joystickEnabled || taps.size !== 1) return null;
    const tap = taps.values().next().value;
    return tap.dragged ? null : tap;
  },

  down(action) {
    const b = BIND[action];
    if (!b) return false;
    for (const k of b.keys) if (this.held.has(k)) return true;
    for (const i of b.pad) if (this.pad.buttons[i]) return true;
    // A second finger held down in play strikes for as long as it stays down, as a held X or
    // Shift does: no fresh tap for every blow.
    if (action === 'strike' && this.joystickEnabled && taps.size > 0) return true;
    return false;
  },

  pressed(action) {
    if (this.virtual.has(action)) return true;
    const b = BIND[action];
    if (!b) return false;
    for (const k of b.keys) if (this.justDown.has(k)) return true;
    for (const i of b.pad) if (this.pad.buttons[i] && !this.pad.prev[i]) return true;
    if (this.pad.nav === action) return true;
    return false;
  },

  bot: null, // { x, y } override used by automated play-tests

  // Movement vector (length <= 1).
  axis() {
    if (this.bot) return this.bot;
    let x = 0, y = 0;
    if (this.down('left')) x -= 1;
    if (this.down('right')) x += 1;
    if (this.down('up')) y -= 1;
    if (this.down('down')) y += 1;
    if (x || y) {
      const l = Math.hypot(x, y);
      return { x: x / l, y: y / l };
    }
    const p = this.pad;
    const pl = Math.hypot(p.ax, p.ay);
    if (pl > 0.2) {
      const m = Math.min(1, (pl - 0.2) / 0.7);
      return { x: (p.ax / pl) * m, y: (p.ay / pl) * m };
    }
    const s = this.stick;
    if (s.active) {
      const dx = s.x - s.ox, dy = s.y - s.oy;
      const l = Math.hypot(dx, dy);
      const R = 18;
      if (l > 2) {
        // A thumb put down nearer an edge than the stick's reach cannot be pushed that far toward
        // it: full speed is then what the screen leaves that way, so the hero runs toward the edge
        // as fast as away from it.
        const W = view.W || Infinity, H = view.H || Infinity;
        const room = Math.min(dx > 0 ? (W - s.ox) * l / dx : dx < 0 ? s.ox * l / -dx : Infinity,
          dy > 0 ? (H - s.oy) * l / dy : dy < 0 ? s.oy * l / -dy : Infinity);
        const m = Math.min(1, l / Math.max(6, Math.min(R, room - 1)));
        return { x: (dx / l) * m, y: (dy / l) * m };
      }
    }
    return { x: 0, y: 0 };
  },

  update() {
    // Gamepad polling. A frame whose permissions policy keeps gamepads from it throws here (some
    // portals' iframes): no pad there, as where the browser has none.
    let pads = [];
    try {
      pads = navigator.getGamepads?.() || [];
    } catch {}
    const pad = this.pad;
    const active = controllers.get(pad.index);
    const doc = globalThis.document;
    const background = doc?.hidden || doc?.hasFocus?.() === false;
    const c = pollControllers(pads, active, background || guardPad);
    guardPad = background;
    // Pause on losing the pad in hand even if a spare is still connected. Don't let a
    // simultaneous press on the spare confirm a decision in the newly opened menu.
    const lost = active && !active.connected && this.device === 'pad';
    if (lost) this.away = true;
    pad.index = c?.index ?? -1;
    pad.buttons = c?.buttons ?? [];
    pad.prev = lost ? pad.buttons : c?.prev ?? [];
    pad.nav = lost ? null : c?.step ?? null;
    pad.navHeld = c ? NAV[c.nav] : '';
    pad.ax = c?.ax ?? 0;
    pad.ay = c?.ay ?? 0;
    pad.ps = c?.ps ?? false;
    pad.nin = c?.nin ?? false;
    if (c?.action) this.device = 'pad';
    // A pad taken up in play (or on the village walk) hides the mouse's arrow left over the field;
    // the mouse moved brings it back (initInput). The tests' stand-in canvases have no style.
    if (c?.action && this.joystickEnabled && view.canvas?.style) view.canvas.style.cursor = 'none';
    if (!lost && c?.pressed) this.anyKey = true;
  },

  endFrame() {
    this.stopAim = null;
    this.justDown.clear();
    this.virtual.clear();
    this.mouse.clicked = false;
    this.mouse.release = null;
    this.mouse.rclicked = false;
    this.mouse.moved = false;
    this.mouse.wheel = 0;
    this.anyKey = false;
    this.typed.length = 0;
    this.away = false;
  },
};

// The standard mapping's buttons as the pad in hand names them: the same places, a PlayStation
// pad's symbols and names for an Xbox pad's, or a Nintendo pad's letters (its A and B, and its X
// and Y, sit the other way round: the bottom button, which confirms, is its B).
const PS_KEYS = { A: '×', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', View: 'Share', Menu: 'Options', LS: 'L3', RS: 'R3' };
const NINTENDO_KEYS = { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', View: 'Minus', Menu: 'Plus' };
export const padKey = (k) => (input.pad.ps ? PS_KEYS[k] : input.pad.nin ? NINTENDO_KEYS[k] : null) || k;

function toUI(clientX, clientY) {
  const r = view.canvas.getBoundingClientRect();
  const sx = view.pxW / r.width;
  const sy = view.pxH / r.height;
  return { x: ((clientX - r.left) * sx) / view.S, y: ((clientY - r.top) * sy) / view.S };
}

export function initInput(canvas) {
  if (window.matchMedia?.('(pointer: coarse)').matches) input.device = 'touch';
  // Typing into a form field (the developer panel) is not game input.
  const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '');
  // Measure between real key events, so the same release works through a
  // slow frame or slow motion. A fresh turn always cancels a pending stop.
  const held = (dir) => BIND[dir].keys.some(k => input.held.has(k));
  let diagonal = null;
  // The mouse's arrow over the game: hidden while the hero is steered by keys or a pad (a run or
  // the village walk with no panel up: joystickEnabled), else it would lie over the horde or the
  // HUD all run; back the moment the mouse moves or clicks. The tests' stand-in canvases have no style.
  const pointer = (shown) => {
    if (canvas.style) canvas.style.cursor = shown ? '' : 'none';
  };
  window.addEventListener('keydown', (e) => {
    if (typing(e)) return;
    // Let the browser handle its own shortcut in a locked or already expanded
    // embed. Else the browser and the game can both toggle on the same press.
    if (e.code === 'F11') {
      const state = fullscreenState();
      if (state === 'blocked' || state === 'host') return;
      e.preventDefault();
    }
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (MOVE_KEYS.has(e.code)) diagonal = input.stopAim = null;
      input.justDown.add(e.code);
      input.anyKey = true;
      // (A key held repeats: only a fresh press hides it, or a moving mouse's arrow would flicker.)
      if (input.joystickEnabled) pointer(false);
    }
    input.held.add(e.code);
    input.device = 'kb';
    if (e.key && e.key.length === 1) input.typed.push(e.key);
  });
  window.addEventListener('keyup', (e) => {
    if (!MOVE_KEYS.has(e.code) || !input.held.has(e.code)) {
      input.held.delete(e.code);
      return;
    }
    const x = held('right') - held('left'), y = held('down') - held('up');
    input.held.delete(e.code);
    if (x && y) diagonal = { aim: Math.atan2(y, x), at: e.timeStamp };
    else if (diagonal && !held('left') && !held('right') && !held('up') && !held('down')) {
      if (e.timeStamp - diagonal.at <= DIAGONAL_RELEASE_MS) input.stopAim = diagonal.aim;
      diagonal = null;
    }
  });
  // The game left behind: a click on the page around its frame (itch.io), an alt-tab, another tab
  // or app. Keys held let go, and the frame is marked away for the game screen to pause the run
  // (GameScreen.pause). The tests' stand-in document may be missing or hear nothing, hence the ?.
  // Fingers and the mouse button too: switching apps with a thumb on the stick sends no touchend,
  // and the hero would walk on when the game came back.
  const away = () => {
    guardPad = true;
    diagonal = input.stopAim = null;
    input.held.clear();
    input.releaseTouches();
    input.stick.lost = -1; // a thumb on the stick as the app switched is not taken back
    input.mouse.down = false;
    input.away = true;
  };
  window.addEventListener('blur', away);
  globalThis.document?.addEventListener?.('visibilitychange', () => {
    if (globalThis.document.hidden) away();
  });
  // Leaving fullscreen pauses: the browser keeps the Esc that does it, so the game never hears its
  // pause key and the fight would go on in a smaller window. A portal's own fullscreen button (itch.io)
  // tells the frame nothing but its size: a large shrink on a screen with no touch pauses too.
  let full = !!globalThis.document?.fullscreenElement;
  globalThis.document?.addEventListener?.('fullscreenchange', () => {
    const now = !!globalThis.document.fullscreenElement;
    if (full && !now) away();
    full = now;
  });
  const area = () => (window.innerWidth || 0) * (window.innerHeight || 0);
  let lastArea = area();
  window.addEventListener('resize', () => {
    const a = area();
    if (input.device !== 'touch' && lastArea > 0 && a < lastArea * 0.6) away();
    lastArea = a;
  });

  canvas.addEventListener('mousemove', (e) => {
    const p = toUI(e.clientX, e.clientY);
    // Only a mouse that went somewhere: a browser may send a move of its own, to the same spot,
    // as the arrow is hidden under it.
    if (p.x !== input.mouse.x || p.y !== input.mouse.y) pointer(true);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.moved = true;
    input.device = 'mouse';
  });
  // A mouse's back and forward buttons (3 and 4) over the game would take the page, or the portal
  // page around its frame, to another address and end the run: they do nothing here.
  const noHistory = (e) => {
    if (e.button === 3 || e.button === 4) e.preventDefault();
  };
  canvas.addEventListener('mousedown', (e) => {
    noHistory(e);
    // Not scrolled into view: a portal page around the frame stays where its reader left it.
    canvas.focus({ preventScroll: true });
    const p = toUI(e.clientX, e.clientY);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    if (e.button === 0) input.mouse.down = true;
    input.device = 'mouse';
    input.anyKey = true;
    pointer(true);
  });
  window.addEventListener('mouseup', (e) => {
    noHistory(e);
    if (e.button === 0 && input.mouse.down) {
      input.mouse.down = false;
      input.mouse.clicked = true;
      // Hover can move again before the next frame processes this click.
      input.mouse.release = toUI(e.clientX, e.clientY);
    }
    if (e.button === 2) input.mouse.rclicked = true;
  });
  canvas.addEventListener('auxclick', noHistory);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // The wheel in steps for the lists, by the distance turned, not by the event: a trackpad's swipe
  // or a smooth wheel sends dozens of small events, about one a frame, and a step for each would
  // fling a list to its end. A fresh gesture (a pause of 200 ms, or a turn the other way) steps at
  // once; after that a step for every notch's worth (100 px, or 3 lines). A notched wheel's click
  // is one step, as ever.
  let wheelRest = 0, wheelDir = 0, wheelAt = -Infinity;
  canvas.addEventListener('wheel', (e) => {
    const dir = Math.sign(e.deltaY);
    if (!dir) return;
    const notches = Math.abs(e.deltaY) / (e.deltaMode === 1 ? 3 : e.deltaMode === 2 ? 1 : 100);
    const fresh = dir !== wheelDir || !(e.timeStamp - wheelAt <= 200);
    wheelDir = dir;
    wheelAt = e.timeStamp;
    let steps;
    if (fresh) {
      steps = Math.max(1, Math.round(notches));
      wheelRest = 0;
    } else {
      wheelRest += notches;
      steps = Math.floor(wheelRest);
      wheelRest -= steps;
    }
    input.mouse.wheel += dir * steps;
  }, { passive: true });

  // Touch: buttons registered by the active screen fire instantly; any other
  // touch either drives the virtual joystick (in game) or acts as a click. A
  // second finger down while the first drives the joystick also strikes.
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    input.device = 'touch';
    input.anyKey = true;
    // The steering finger held through an overlay steers again before a new finger can take the
    // stick: the new one strikes instead.
    if (input.joystickEnabled && !input.stick.active && input.stick.lost >= 0) {
      const fresh = new Set([...e.changedTouches].map((t) => t.identifier));
      for (const t of e.touches || []) {
        if (t.identifier !== input.stick.lost || fresh.has(t.identifier)) continue;
        const p = toUI(t.clientX, t.clientY);
        Object.assign(input.stick, { active: true, id: t.identifier, lost: -1, ox: p.x, oy: p.y, x: p.x, y: p.y });
      }
    }
    for (const t of e.changedTouches) {
      const p = toUI(t.clientX, t.clientY);
      const action = input.touchRegions ? input.touchRegions(p.x, p.y) : null;
      if (action) { input.virtual.add(action); continue; }
      if (input.joystickEnabled && !input.stick.active) {
        Object.assign(input.stick, { active: true, id: t.identifier, ox: p.x, oy: p.y, x: p.x, y: p.y });
      } else {
        if (input.joystickEnabled) input.virtual.add('strike');
        taps.set(t.identifier, { x: p.x, y: p.y, dragged: false });
        input.mouse.x = p.x;
        input.mouse.y = p.y;
        input.mouse.down = true;
      }
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const p = toUI(t.clientX, t.clientY);
      if (input.joystickEnabled && !input.stick.active && t.identifier === input.stick.lost) {
        Object.assign(input.stick, { active: true, id: t.identifier, lost: -1, ox: p.x, oy: p.y, x: p.x, y: p.y });
      } else if (input.stick.active && t.identifier === input.stick.id) {
        input.stick.x = p.x;
        input.stick.y = p.y;
        // Drag the anchor along so the stick never feels "stuck".
        const dx = p.x - input.stick.ox, dy = p.y - input.stick.oy, l = Math.hypot(dx, dy), R = 26;
        if (l > R) {
          input.stick.ox = p.x - (dx / l) * R;
          input.stick.oy = p.y - (dy / l) * R;
        }
      } else if (taps.has(t.identifier)) {
        const tap = taps.get(t.identifier);
        if (Math.hypot(p.x - tap.x, p.y - tap.y) > 6) tap.dragged = true;
        input.mouse.x = p.x;
        input.mouse.y = p.y;
      }
    }
  }, { passive: false });
  const end = (e, cancelled) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (input.stick.active && t.identifier === input.stick.id) input.stick.active = false;
      if (t.identifier === input.stick.lost) input.stick.lost = -1;
      const tap = taps.get(t.identifier);
      if (tap) {
        taps.delete(t.identifier);
        const p = toUI(t.clientX, t.clientY); // the click is where this finger lifts, not the last one down
        input.mouse.x = p.x;
        input.mouse.y = p.y;
        input.mouse.down = taps.size > 0;
        // A system gesture or a swipe that ends over a card is never a choice.
        input.mouse.clicked = !cancelled && !tap.dragged && !tap.help && Math.hypot(p.x - tap.x, p.y - tap.y) <= 6;
      }
    }
  };
  canvas.addEventListener('touchend', e => {
    // preventDefault suppresses the synthetic mouse click. Once the tap
    // grants activation, ensure leaving an embedded game will pause it.
    if (globalThis.top && globalThis.top !== globalThis && document.activeElement !== canvas) canvas.focus({ preventScroll: true });
    end(e, false);
  }, { passive: false });
  canvas.addEventListener('touchcancel', e => end(e, true), { passive: false });
}
