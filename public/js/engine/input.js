// Keyboard, mouse, touch and gamepad input folded into a few named actions.

import { view } from './view.js';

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
  pad: { index: -1, buttons: [], prev: [], ax: 0, ay: 0, navPrev: 0, ps: false },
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
        const m = Math.min(1, l / R);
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
    let gp = null;
    for (const p of pads) if (p && p.connected) { gp = p; break; }
    const pad = this.pad;
    // The pad in hand went (asleep, flat, its cable out): the run pauses as for a lost focus, rather
    // than leave the hero standing still while the horde hits.
    if (!gp && pad.index >= 0 && this.device === 'pad') this.away = true;
    pad.index = gp ? gp.index : -1;
    pad.prev = pad.buttons;
    pad.nav = null;
    if (gp) {
      pad.buttons = gp.buttons.map((b) => b.pressed || b.value > 0.5);
      pad.ax = gp.axes[0] || 0;
      pad.ay = gp.axes[1] || 0;
      // A PlayStation pad (Sony's vendor id, or its name): the hints show its symbols (padKey).
      pad.ps = /054c|playstation|dualshock|dualsense/i.test(gp.id || '');
      if (pad.buttons.some((b, i) => b && !pad.prev[i]) || Math.hypot(pad.ax, pad.ay) > 0.5) this.device = 'pad';
      // Stick-to-dpad edge for menu navigation.
      let dir = 0;
      if (pad.ay < -0.6) dir = 1;
      else if (pad.ay > 0.6) dir = 2;
      else if (pad.ax < -0.6) dir = 3;
      else if (pad.ax > 0.6) dir = 4;
      if (dir && dir !== pad.navPrev) pad.nav = ['', 'up', 'down', 'left', 'right'][dir];
      pad.navPrev = dir;
    } else {
      pad.buttons = [];
      pad.ax = pad.ay = 0;
    }
    if (this.anyKey === false && pad.buttons.some((b, i) => b && !pad.prev[i])) this.anyKey = true;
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
// pad's symbols and names for an Xbox pad's.
const PS_KEYS = { A: '×', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', View: 'Share', Menu: 'Options', LS: 'L3', RS: 'R3' };
export const padKey = (k) => (input.pad.ps ? PS_KEYS[k] || k : k);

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
  window.addEventListener('keydown', (e) => {
    if (typing(e)) return;
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (MOVE_KEYS.has(e.code)) diagonal = input.stopAim = null;
      input.justDown.add(e.code);
      input.anyKey = true;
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
  canvas.addEventListener('wheel', (e) => { input.mouse.wheel += Math.sign(e.deltaY); }, { passive: true });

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
        input.mouse.clicked = !cancelled && !tap.dragged && Math.hypot(p.x - tap.x, p.y - tap.y) <= 6;
      }
    }
  };
  canvas.addEventListener('touchend', e => end(e, false), { passive: false });
  canvas.addEventListener('touchcancel', e => end(e, true), { passive: false });
}
