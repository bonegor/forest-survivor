import { buildSprites, buildSprite, SPR } from '/js/engine/sprites.js';
import { ART } from '/js/art/defs.js';
import { POLISHED_HERO_ART } from '/js/art/heroes-v1/index.js';
import { V2_HERO_ART } from '/js/art/heroes-v2/index.js';
import { Game } from '/js/game/game.js';
import { HERO_ORDER, HEROES } from '/js/data/heroes.js';
import { defaultProfile, metaBonuses } from '/js/shared/profile.js';
import { input } from '/js/engine/input.js';
import { view } from '/js/engine/view.js';
import { mulberry32 } from '/js/engine/util.js';
import { HeroScreen } from '/js/ui/hero-selection.js';
import { UI } from '/js/ui/ui.js';
import { MenuScene } from '/js/ui/background.js';

const el = id => document.getElementById(id);
const { hero, action, area } = Object.fromEntries(['hero', 'action', 'area'].map(k => [k, el(k)]));
const sides = ['old', 'current'], shown = [];
const sets = [ART, POLISHED_HERO_ART], caches = [{}, {}];
const compare = el('compare');
function setPair() {
  const wild = compare.value === 'wild';
  sets[0] = wild ? POLISHED_HERO_ART : ART;
  sets[1] = wild ? V2_HERO_ART : POLISHED_HERO_ART;
  caches[0] = {};
  caches[1] = {};
  el('oldTitle').textContent = wild ? 'Restored V1 · Default' : 'Original V1';
  el('currentTitle').textContent = wild ? 'Wild Mushroom · V2' : 'Restored V1 · Default';
}
const profile = { ...defaultProfile(), heroes: [...HERO_ORDER] };
const settings = { diff: 'easy', numbers: false, softFlash: true };
const dt = 1 / 60;
const ui = document.createElement('canvas');
ui.width = 480; ui.height = 270;
Object.assign(view, { ui, uctx: ui.getContext('2d'), S: 2, zoom: 1, W: 480, H: 270, pxW: 960, pxH: 540 });
view.uctx.imageSmoothingEnabled = false;
for (const side of sides) {
  el(side).width = 960; el(side).height = 540;
  el(side + 'Detail').width = el(side + 'Detail').height = 160;
}
for (const id of HERO_ORDER) hero.add(new Option(HEROES[id].title, id));
const query = new URLSearchParams(location.search);
for (const select of [hero, action, area, compare]) {
  const name = query.get(select.id);
  if ([...select.options].some(o => o.value === name)) select.value = name;
}
setPair();
buildSprites();
function use(version) {
  const ids = action.value === 'menu' ? HERO_ORDER : [hero.value];
  for (const id of ids) for (const key of [id, id + '_pose']) {
    SPR[key] = caches[version][key] ??= buildSprite(key, sets[version][key]);
  }
}
let game, screens, seconds, last, speed = 1, paused = false;
function pause(value) {
  paused = value;
  el('pause').textContent = paused ? 'Resume' : 'Pause';
}
function reset() {
  const id = hero.value;
  const aim = action.value === 'aim';
  area.disabled = aim || action.value === 'menu';
  if (aim) area.value = 'crypt';
  if (action.value === 'fall' && area.value === 'crypt') area.value = 'forest';
  seconds = bank = 0;
  input.held.clear(); input.justDown.clear(); input.virtual.clear(); input.bot = { x: 0, y: 0 };
  const saved = Math.random;
  try {
    use(1);
    Math.random = mulberry32(20261214);
    game = new Game({ hero: id, mode: 's15', map: area.value === 'crypt' ? 'forest' : area.value,
      diff: 'easy', settings, meta: metaBonuses(profile), crypts: false });
    game.spawner.update = () => {};
    game.hints = null;
    // A lethal blow underground only faints the hero. Defeat always
    // uses the surface, even after switching away from a crypt strike.
    if (area.value === 'crypt' && action.value !== 'fall') {
      game.enterCrypt({ key: '2,3', depth: 1, x: game.player.x, y: game.player.y });
      for (let n = 0; n < 180 && game.state !== 'play'; n++) game.update(dt);
      game.world.entrance = game.world.exit = null;
    }
    game.banners.length = game.enemies.length = 0;
    const p = game.player;
    Object.assign(p, { devGod: true, anim: 0, idleAnim: 0, face: action.value === 'left' ? -1 : 1 });
    if (aim) {
      // A clear room for all eight bearings. Aim and release use the
      // regular crypt strike, including its cooldown and moving hand.
      const room = game.world.rooms.slice().sort((a, b) => Math.min(b.w, b.h) - Math.min(a.w, a.h))[0];
      p.x = room.cx * 16 + 8;
      p.y = room.cy * 16 + 8;
      game.world.reveal(p.x, p.y, 25);
    }
    if (aim || ['combat', 'striking', 'manual'].includes(action.value)) {
      const enemy = game.spawnEnemy('skeleton', p.x + 32, p.y, { instant: true, always: true, hpMul: 1000, xpMul: 0 });
      if (enemy) enemy.speed = 0;
    }
    game.grid.rebuild(game.enemies, p.x, p.y);
    game.syncCam(); game.snapCam();
    screens = sides.map(() => {
      const screen = new HeroScreen();
      screen.enter({ settings, choice: { hero: id }, ui: new UI(), scene: new MenuScene(), store: { profile }, go() {} });
      return screen;
    });
  } finally { Math.random = saved; }
  draw(0);
  last = performance.now();
}

function tick() {
  seconds += dt;
  const mode = action.value;
  if (mode === 'menu') return;
  const half = Math.SQRT1_2;
  const direction = game.inCrypt && Math.cos(seconds * 3.8) < 0 ? -1 : 1;
  const [x, y] = { right: [1, 0], left: [-1, 0], diagonal: [half, -half], striking: [direction, 0] }[mode] || [0, 0];
  input.bot = mode === 'manual' ? null : { x, y };
  if (mode === 'aim') {
    input.held.add('KeyX');
    const foe = game.enemies[0], p = game.player;
    const ang = Math.floor(seconds * .86) * Math.PI / 4;
    const dist = SPR[hero.value].aimFrames ? 75 : 32;
    if (foe) Object.assign(foe, { x: p.x + Math.cos(ang) * dist, y: p.y + Math.sin(ang) * dist });
    p.aim = ang;
    game.grid.rebuild(game.enemies, p.x, p.y);
  }
  if (mode === 'combat' || mode === 'striking') {
    input.held.add('KeyX');
    const foe = game.enemies[0];
    if (foe) Object.assign(foe, { x: game.player.x + 32 * (mode === 'striking' ? direction : 1), y: game.player.y });
  }
  if (mode === 'fall' && seconds > .46 && game.state === 'play') {
    const p = game.player;
    p.devGod = false;
    p.invuln = 0;
    p.hurt(100000, null, 'Practice');
  }
  if (mode === 'fall' && game.deathT + dt >= game.deathTiming.end) return pause(true);
  game.update(dt);
  input.endFrame();
}

function draw(delta) {
  sides.forEach((side, version) => {
    use(version);
    const canvas = el(side), ctx = canvas.getContext('2d');
    view.canvas = canvas; view.ctx = ctx;
    ctx.imageSmoothingEnabled = false;
    view.uctx.clearRect(0, 0, 480, 270);
    let x, y;
    if (action.value === 'menu') {
      const screen = screens[version];
      screen.draw(view.uctx, 480, 270, delta);
      const { center, foot } = screen.preview.geometry;
      x = center * 2; y = foot * 2;
    } else {
      game.draw(ctx);
      game.hud.draw(view.uctx, 480, 270, game.clock, delta);
      x = (game.player.x - game.cam.x) * game.cam.S;
      y = (game.player.y - game.cam.y) * game.cam.S;
    }
    // The selection screen paints the hero into the UI. In a fight, take
    // the close-up before adding prompts wider than the crop (e.g. Shift).
    const menu = action.value === 'menu';
    if (menu) ctx.drawImage(ui, 0, 0, 960, 540);
    const crop = el(side + 'Detail').getContext('2d');
    crop.clearRect(0, 0, 160, 160);
    crop.drawImage(canvas, Math.round(x) - 80, Math.round(y) - 120, 160, 160, 0, 0, 160, 160);
    if (!menu) ctx.drawImage(ui, 0, 0, 960, 540);
    const s = SPR[hero.value];
    const player = action.value === 'menu' ? screens[version].preview.game.player : game.player;
    shown[version] = { sheet: s, frame: player._rect?.[4], flip: player._rect?.[5] };
    el(side + 'Note').textContent = [s.idle.length + ' idle', s.walk.length + (s.floating ? ' hover' : ' walk'),
      s.attack.length + ' attack frames'].join(' · ');
  });
  el('status').textContent = HEROES[hero.value].name + ' · ' + seconds.toFixed(2) + ' s';
}
function advance(ticks = 1) {
  for (let i = 0; i < ticks; i++) tick();
  draw(ticks * dt);
}
function pick(id, motion, scene) {
  hero.value = id; action.value = motion; area.value = scene;
  reset();
}
let bank = 0;
function loop(now) {
  if (!paused) {
    bank += Math.min(.1, Math.max(0, now - last) / 1000) * speed;
    const count = Math.floor(bank / dt);
    bank -= count * dt;
    if (count) advance(count);
  }
  last = now;
  requestAnimationFrame(loop);
}
for (const select of [hero, action, area]) select.onchange = () => { pause(false); reset(); };
compare.onchange = () => { setPair(); reset(); };
el('pause').onclick = () => pause(!paused);
if (el('speed')) el('speed').onchange = () => { speed = Number(el('speed').value); };
el('step').onclick = () => { pause(true); advance(); };
el('reset').onclick = () => { pause(false); reset(); };
addEventListener('keydown', e => {
  if (action.value !== 'manual' || !/^(Key[WASDX]|Arrow(Up|Down|Left|Right))$/.test(e.code)) return;
  e.preventDefault();
  input.held.add(e.code); input.justDown.add(e.code);
});
addEventListener('keyup', e => input.held.delete(e.code));
addEventListener('blur', () => input.held.clear());
reset();
window.review = {
  pick, pause, advance, shown, get game() { return game; }, get screens() { return screens; },
  // An earlier artwork pass can also be loaded as the reference.
  reference(sheets = ART) {
    sets[0] = sheets;
    caches[0] = {};
    reset();
  },
};
requestAnimationFrame(loop);
