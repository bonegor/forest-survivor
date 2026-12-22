import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { UI } from '../public/js/ui/ui.js';
import { input } from '../public/js/engine/input.js';
import { view } from '../public/js/engine/view.js';
import { CodexScreen, ArmoryScreen, RecordsScreen, ModeScreen, OptionsScreen, menuEntries, upgradeEffect, armoryRowPrice, armoryStartRow, UP_ICONS, UPGRADE_GROUPS } from '../public/js/ui/screens.js';
import { SPR } from '../public/js/engine/sprites.js';
import { codexSummary, evolutionRecipe, controlLines, EFFORT_NOTE, fusionRecipe } from '../public/js/ui/menu-copy.js';
import { defaultProfile, openEverything, HERO_ORDER, UPGRADES } from '../public/js/shared/profile.js';
import { PROGRESS } from '../public/js/shared/progress.js';
const ctx = document.createElement('canvas').getContext('2d');
function app(profile = defaultProfile()) {
  return { ui: new UI(), scene: { draw() {} }, store: { profile }, settings: {}, choice: { hero: 'knight', mode: 's15', diff: 'easy' }, go() {} };
}
function draw(screen, a, W = 480, H = 270) {
  screen.draw(ctx, W, H, 0.3);
  a.ui.lockT = 0;
  input.justDown.clear();input.mouse.clicked = false;input.mouse.moved = false;input.mouse.wheel = 0;
}
function activate(screen, a, id) { a.ui.focusId = id;input.justDown.add('Enter');draw(screen, a); }

test('Codex: browsing never changes the weapon pool; Enter on an open weapon switches it, nothing else; Escape goes back onto CODEX', async () => {
  const a = app({ ...defaultProfile(), effort: 10 });const calls = [];a.store.setHome = async (id, on) => { calls.push([id, on]);return true; };
  let went = null;a.go = (name, params) => { went = [name, params]; };
  const s = new CodexScreen();s.enter(a);draw(s,a);
  a.ui.focusId = 'cx_weapon_axe';draw(s,a);assert.equal(s.shown,'cx_weapon_axe','the panel tells of the tile in focus');assert.equal(calls.length,0);
  activate(s,a,'cx_weapon_axe');await Promise.resolve();assert.deepEqual(calls,[['axe',true]],'one press, one switch');
  activate(s,a,'cx_feature_exclusions');await Promise.resolve();assert.equal(calls.length,1,'nothing to switch on another tile');
  input.justDown.add('Escape');s.draw(ctx,480,270,0.3);input.justDown.clear();
  assert.deepEqual(went,['title',{ focus: 'codex' }]);
});

// Building the Codex sanitizes the profile (shared/profile.js progressList, exclusionEntry): the
// screen builds it once for the profile in hand, not every frame, and anew for a changed save.
test('the Codex builds its lists once for each profile the store holds, not every frame', () => {
  const a = app(openEverything(defaultProfile())), s = new CodexScreen();
  s.enter(a);draw(s, a);
  const built = s.lists(a.store.profile);
  for (let i = 0; i < 3; i++) draw(s, a);
  assert.equal(s.lists(a.store.profile), built, 'the same lists frame after frame');
  assert.deepEqual(built.menu, menuEntries(a.store.profile), 'the menu as menuEntries builds it');
  a.store.profile = { ...a.store.profile, effort: 1e6, home: ['axe'] };draw(s, a);
  assert.notEqual(s.lists(a.store.profile), built, 'a new save, new lists');
  assert.ok(s.lists(a.store.profile).menu.find((e) => e.id === 'axe' && e.type === 'weapon').home, 'told from the new save');
});

test('Armory buys one rank with one Enter, keeps focus, and ignores repeats while saving', async () => {
  const a = app();a.store.profile.gold = 100;let calls = 0, complete;
  a.store.buy = () => { calls++;return new Promise(resolve => { complete = resolve; }); };
  const s = new ArmoryScreen();s.enter(a);draw(s,a);
  a.ui.focusId = 'u_might';draw(s,a);assert.equal(calls,0, 'browsing does not buy');
  const scroll = s.scroll;
  activate(s,a,'u_might');await Promise.resolve();
  assert.equal(calls,1);assert.equal(s.dialog,undefined);assert.equal(a.ui.focusId,'u_might');assert.equal(s.scroll,scroll);
  activate(s,a,'u_might');await Promise.resolve();assert.equal(calls,1,'no duplicate purchase during save');
  complete(true);await new Promise(resolve => setImmediate(resolve));
  assert.equal(s.busy,false);assert.equal(a.ui.focusId,'u_might');assert.equal(s.scroll,scroll);
});

test('the Armory returns to its title button or brings the replaying hero back to the village gate', () => {
  for (const [afterRun, expected] of [[false, ['title', { focus: 'armory' }]], [true, ['village', { again: true, atGate: true }]]]) {
    const a = app(), screen = new ArmoryScreen();
    a.go = (...args) => { a.destination = args; };
    screen.enter(a, { afterRun, focus: 'might' });
    draw(screen, a);
    input.justDown.add('Escape');
    draw(screen, a);
    assert.deepEqual(a.destination, expected);
  }
});

// Opened by the lodge's door in the village (ui/village.js toArmory): BACK reads RETURN TO VILLAGE
// and hands the hero back before that door, the village's own flag with him.
test("the Armory opened from the village's lodge returns to its door", () => {
  for (const again of [false, true]) {
    const a = app(), screen = new ArmoryScreen();
    a.go = (...args) => { a.destination = args; };
    screen.enter(a, { from: 'village', again });
    draw(screen, a);
    input.justDown.add('Escape');
    draw(screen, a);
    assert.deepEqual(a.destination, ['village', { again, at: 'armory' }]);
  }
});

test('closing a page of Options returns to the control that opened it', () => {
  const a = app(), screen = new OptionsScreen();
  screen.enter(a);
  for (const id of ['controls', 'credits', 'o_effects', 'o_reset']) {
    draw(screen, a);
    activate(screen, a, id);
    assert.ok(screen.dialog);
    input.justDown.add('Escape');
    draw(screen, a);
    draw(screen, a);
    assert.equal(a.ui.focusId, id);
  }
});

test('compact ranked records page through every hero with readable rows and retain the inspected record', () => {
  const a = app(), screen = new RecordsScreen();
  screen.enter(a);
  screen.tab = 'ranked';
  const paint = () => draw(screen, a, 340, 220);
  const seen = new Set();
  paint();
  for (;;) {
    for (const row of a.ui.items.filter(i => i.id.startsWith('record_'))) {
      seen.add(row.id);
      assert.ok(row.h >= 10);
    }
    if (a.ui.items.find(i => i.id === 'records_next').disabled) break;
    input.justDown.add('PageDown');
    paint();
  }
  assert.equal(seen.size, HERO_ORDER.length);
  a.ui.focus('record_' + HERO_ORDER.at(-1));
  input.justDown.add('Enter');
  paint();
  assert.ok(screen.dialog);
  input.justDown.add('Escape');
  paint();
  paint();
  assert.equal(a.ui.focusId, 'record_' + HERO_ORDER.at(-1));
});

test('unaffordable upgrades show details without opening a modal or buying', async () => {
  const a = app();let calls = 0;a.store.buy = async () => { calls++;return true; };
  const s = new ArmoryScreen();s.enter(a);draw(s,a);activate(s,a,'u_echo');draw(s,a);
  await Promise.resolve();assert.equal(calls,0);assert.equal(s.selected,'echo');assert.equal(s.dialog,undefined);
  assert.ok(a.ui.items.find(i => i.id === 'buy_upgrade').disabled);
});

test('Armory arrows follow the upgrade list and never jump diagonally at its edges', () => {
  const a = app(), s = new ArmoryScreen();s.enter(a);draw(s,a);
  const press = key => { input.justDown.add(key);draw(s,a);draw(s,a); };
  press('ArrowUp');assert.equal(a.ui.focusId,'u_might');
  press('ArrowLeft');assert.equal(a.ui.focusId,'u_might');
  press('ArrowRight');assert.equal(a.ui.focusId,'u_might','unaffordable buy action does not steal focus');
  press('ArrowDown');assert.equal(a.ui.focusId,'u_haste');
  press('ArrowDown');assert.equal(a.ui.focusId,'u_reach');
  press('ArrowUp');assert.equal(a.ui.focusId,'u_haste');
  a.store.profile.gold = 1000;draw(s,a);press('ArrowRight');assert.equal(a.ui.focusId,'buy_upgrade');
  press('ArrowDown');assert.equal(a.ui.focusId,'buy_upgrade');
  press('ArrowLeft');assert.equal(a.ui.focusId,'u_haste');
  a.ui.focusId = 'u_banish';draw(s,a);press('ArrowDown');assert.equal(a.ui.focusId,'back','footer remains reachable from the end of the list');
  press('ArrowUp');assert.equal(a.ui.focusId,'u_banish');
});

test('portrait Armory pairs the upgrades and keeps the selected rank visible through navigation and rotation', () => {
  const a = app({ ...defaultProfile(), gold: 5000 }), s = new ArmoryScreen();
  s.enter(a);
  const paint = () => draw(s, a, 240, 460);
  const item = id => a.ui.items.find(it => it.id === id);
  const step = (key, expected) => {
    input.justDown.add(key);paint();paint();
    assert.equal(a.ui.focusId, expected);
    const it = item(expected);
    assert.ok(it.y >= 38 && it.y + it.h <= 460, expected);
    if (expected.startsWith('u_')) assert.ok(it.y + it.h < item('buy_upgrade').y - 100);
  };
  paint();
  step('ArrowRight', 'u_haste');
  step('ArrowDown', 'u_endurance');
  step('ArrowDown', 'u_echo');
  step('ArrowDown', 'u_vitality');
  step('ArrowLeft', 'u_armor');
  step('ArrowDown', 'u_recovery');
  step('ArrowDown', 'u_revival');
  step('ArrowDown', 'u_arsenal');
  step('ArrowDown', 'u_magnet');
  step('ArrowDown', 'u_wisdom');
  step('ArrowDown', 'u_reroll');
  step('ArrowDown', 'buy_upgrade');
  step('ArrowDown', 'back');
  step('ArrowUp', 'u_reroll');
  assert.ok(s.scroll > 0);
  for (const [w, h] of [[480, 270], [260, 563], [293, 633], [390, 844]]) {
    draw(s, a, w, h);
    const it = item('u_reroll');
    assert.ok(it.y >= 38 && it.y + it.h <= h - 33);
    if (w >= h) continue;
    assert.ok(['back', 'refund', 'buy_upgrade'].every(id => item(id).h >= 24));
    assert.ok(it.y + it.h < item('buy_upgrade').y - 100);
    if (h >= 630) assert.ok(a.ui.items.filter(it => it.id.startsWith('u_')).every(it => it.h >= 24 && it.y >= 38 && it.y + it.h < item('buy_upgrade').y));
  }
});

test('tapping an Armory rank inspects it, scrolling cannot buy and one Buy tap spends once', async () => {
  const oldDevice = input.device, oldMouse = { ...input.mouse };
  const a = app({ ...defaultProfile(), gold: 100 }), calls = [];
  a.store.buy = async (id, rank) => { calls.push([id, rank]);return true; };
  const s = new ArmoryScreen(), m = input.mouse;
  const drawPhone = () => draw(s, a, 260, 563);
  const tap = id => {
    const it = a.ui.items.find(it => it.id === id);
    Object.assign(m, { x: it.x + it.w / 2, y: it.y + it.h / 2, clicked: true, moved: true });
    drawPhone();
  };
  try {
    input.device = 'touch';
    s.enter(a);drawPhone();
    tap('u_echo');assert.equal(s.selected, 'echo');
    assert.ok(a.ui.items.find(it => it.id === 'buy_upgrade').disabled);
    tap('u_vitality');assert.equal(s.selected, 'vitality');
    tap('u_vitality');
    Object.assign(m, { down: true, y: 58 });drawPhone();
    m.y = a.ui.items.find(it => it.id === 'buy_upgrade').y + 3;
    drawPhone();m.down = false;m.clicked = true;drawPhone();
    await Promise.resolve();
    assert.deepEqual(calls, []);
    tap('buy_upgrade');await Promise.resolve();
    assert.deepEqual(calls, [['vitality', 0]]);
  } finally { input.device = oldDevice;Object.assign(m, oldMouse); }
});

// MX-9, ME-3 and FH-6 of the 22 November 2026 review: the list showed no price and its three groups
// no heading. Each row's price is the BUY button's (the first rank at its discount), none maxed,
// shut or free; the headings are rows of the list, never in focus.
test('the Armory list: a price on every row, the three headings scrolled with it', () => {
  const p = { ...defaultProfile(), gold: 66 };
  assert.deepEqual(armoryRowPrice(p, 'might'), { cost: 75, can: false });
  assert.deepEqual(armoryRowPrice(p, 'magnet'), { cost: 50, can: true });
  assert.equal(armoryRowPrice({ ...p, up: { echo: 1 } }, 'echo'), null, 'maxed');
  assert.equal(armoryRowPrice(p, 'phoenix'), null, 'shut');
  const a = app({ ...defaultProfile(), gold: 0 }), s = new ArmoryScreen();s.enter(a);draw(s,a);
  // 480 x 270: a window of eight rows (176) over 23, the three headings among them.
  a.ui.focusId = 'u_banish';draw(s,a);assert.equal(s.scroll, 23 * 22 - 176, 'the last row at the foot');
  a.ui.focusId = 'u_armor';draw(s,a);assert.ok(s.scroll <= 7 * 22, 'SURVIVAL over its first upgrade');
  a.ui.focusId = 'u_might';draw(s,a);assert.equal(s.scroll, 0, 'POWER over Might');
  assert.ok(!a.ui.items.some((i) => /^u_(POWER|SURVIVAL|PREPARATION)/.test(i.id)), 'no heading in focus');
  // Down from Echo, the last of POWER, goes on to Armor, past the heading.
  a.ui.focusId = 'u_echo';draw(s,a);input.justDown.add('ArrowDown');draw(s,a);draw(s,a);assert.equal(a.ui.focusId, 'u_armor');
  for (const [W, H] of [[480, 270], [293, 633], [640, 360]]) draw(s, a, W, H);
});

// The Armory's own tables beside shared/profile.js UPGRADES: an upgrade in no group is never listed
// and can't be bought, and one without an icon stops the Armory drawing.
test('every upgrade has one place in the Armory list, an icon that exists, and an effect it can tell', () => {
  const listed = UPGRADE_GROUPS.flatMap(([, , ids]) => ids), all = UPGRADES.map((u) => u.id);
  assert.deepEqual([...listed].sort(), [...all].sort(), 'each upgrade in a group, and nothing else');
  assert.equal(new Set(listed).size, listed.length, 'none in two places');
  assert.deepEqual(Object.keys(UP_ICONS).sort(), [...all].sort(), 'an icon for each upgrade, and for nothing else');
  for (const id of all) assert.ok(SPR[UP_ICONS[id]]?.frames?.[0]?.c, `${id}: its icon ${UP_ICONS[id]} is a sprite`);
  const p = openEverything(defaultProfile());
  for (const u of UPGRADES) {
    for (const rank of [0, u.max]) assert.doesNotMatch(upgradeEffect({ ...p, up: { ...p.up, [u.id]: rank } }, u.id), /NaN|undefined/, `${u.id} at rank ${rank}`);
  }
});

// Opened from the title, the Armory starts on Might while the gold buys it or buys nothing; else on
// the cheapest rank it buys, BUY lit, rather than a greyed Might. A focus asked for still wins.
test('the Armory opens on a rank the gold buys', () => {
  for (const [gold, want] of [[0, 'might'], [49, 'might'], [66, 'magnet'], [100, 'might']]) {
    const p = { ...defaultProfile(), gold };
    assert.equal(armoryStartRow(p), want, `${gold} gold`);
    const a = app(p), s = new ArmoryScreen();s.enter(a);draw(s,a);
    assert.equal(s.selected, want);assert.equal(a.ui.focusId, 'u_' + want);
  }
  const s = new ArmoryScreen(), a = { ui: new UI() };s.enter(a, { focus: 'greed' });
  assert.equal(s.selected, 'greed', 'the results\' focus, and no store read for it');
});

// ME-3: on a touch screen there is no hover to look first, so a tap on a row shows it and BUY buys.
test('on a touch screen a tap on an Armory row selects it; BUY buys it', async () => {
  const a = app({ ...defaultProfile(), gold: 500 });let calls = 0;
  a.store.buy = async () => { calls++;return true; };
  const s = new ArmoryScreen();s.enter(a);draw(s,a);
  const was = input.device;input.device = 'touch';
  try {
    const row = a.ui.items.find((i) => i.id === 'u_haste');
    Object.assign(input.mouse, { x: row.x + 30, y: row.y + 5, clicked: true });draw(s,a);await Promise.resolve();
    assert.equal(calls, 0, 'the tap bought nothing');assert.equal(s.selected, 'haste');
    const buy = a.ui.items.find((i) => i.id === 'buy_upgrade');
    Object.assign(input.mouse, { x: buy.x + 10, y: buy.y + 5, clicked: true });draw(s,a);await Promise.resolve();
    assert.equal(calls, 1, 'BUY bought one rank');
  } finally { input.device = was;Object.assign(input.mouse, { x: -1, y: -1 }); }
});

test('low effects preset applies the existing controls together and can restore standard effects', () => {
  const a = app(), s = new OptionsScreen();
  Object.assign(a.settings, { music: 0.5, sfx: 0.75, shake: true, numbers: true, weather: true, softFlash: false, crt: true });
  let applied = 0;
  a.applySettings = () => { applied++; };
  s.enter(a);
  draw(s, a, 400, 225);
  activate(s, a, 'o_effects');
  draw(s, a, 400, 225);
  activate(s, a, 'detail_low');
  assert.deepEqual([a.settings.softFlash, a.settings.shake, a.settings.numbers, a.settings.weather], [true, false, false, false]);
  draw(s, a, 400, 225);
  activate(s, a, 'o_effects');
  draw(s, a, 400, 225);
  activate(s, a, 'detail_standard');
  assert.deepEqual([a.settings.softFlash, a.settings.shake, a.settings.numbers, a.settings.weather], [false, true, true, true]);
  assert.equal(a.settings.crt, true);
  assert.equal(applied, 2);
});

test('mouse hover does not change mode or saved difficulty', () => {
  const p=openEverything(defaultProfile());p.heroes=[...HERO_ORDER];p.feats.necromancer=3;
  const a=app(p),s=new ModeScreen();s.enter(a);draw(s,a);
  for(const id of ['m_dungeon','d_hard']) {
    if(id.startsWith('d_')) { s.step='difficulty';draw(s,a); }
    const it=a.ui.items.find(i=>i.id===id);input.mouse.x=it.x+3;input.mouse.y=it.y+3;input.mouse.moved=true;draw(s,a);
    draw(s,a);assert.equal(a.choice.mode,'s15');assert.equal(a.choice.diff,'easy');
  }
});

// MX-7 of the 22 November 2026 review: Left from ELITE landed on OATHS (the difficulty unchanged),
// Left from OATHS on ELITE and from the Nightmare box on NORMAL (the difficulty in focus is the one
// picked, so it changed unasked); on an upright phone the box and OATHS overlapped.
test('the challenge step: sideways keeps to the difficulties, and to the Nightmare line; on a phone the box and OATHS stand apart', () => {
  const p=openEverything(defaultProfile());p.heroes=[...HERO_ORDER];
  const a=app(p),s=new ModeScreen();s.enter(a);a.choice.diff='hard';s.step='difficulty';draw(s,a);
  const press=key=>{input.justDown.add(key);draw(s,a);draw(s,a);};
  a.ui.focusId='d_hard';draw(s,a);
  press('ArrowLeft');assert.equal(a.ui.focusId,'d_medium');assert.equal(a.choice.diff,'medium');
  press('ArrowLeft');assert.equal(a.ui.focusId,'d_easy');
  press('ArrowRight');press('ArrowRight');assert.equal(a.ui.focusId,'d_hard');assert.equal(a.choice.diff,'hard');
  a.ui.focusId='oaths';a.choice.diff='easy';draw(s,a);
  press('ArrowLeft');assert.equal(a.ui.focusId,'nightmare');assert.equal(a.choice.diff,'easy','OATHS to the box, the difficulty kept');
  press('ArrowLeft');assert.equal(a.ui.focusId,'nightmare');assert.equal(a.choice.diff,'easy','nothing further left on the line');
  press('ArrowRight');assert.equal(a.ui.focusId,'oaths');
  press('ArrowRight');assert.equal(a.ui.focusId,'oaths');assert.equal(a.choice.diff,'easy');
  for(const [W,H] of [[293,633],[480,270]]) {
    draw(s,a,W,H);
    const box=a.ui.items.find(i=>i.id==='nightmare'),oaths=a.ui.items.find(i=>i.id==='oaths');
    assert.ok(box.x+box.w<=oaths.x,`${W}: the box ends before OATHS`);assert.ok(oaths.x+oaths.w<=W,`${W}: OATHS on the screen`);
  }
  const wide=a.ui.items.find(i=>i.id==='nightmare');assert.equal(wide.x,Math.round((480-wide.w)/2),'where both fit, the box still centred');
});

test('all ranked records remain accessible on short and narrow screens', () => {
  for(const [W,H] of [[480,270],[640,360],[390,844],[293,633]]) {
    const a=app(),s=new RecordsScreen();s.enter(a);s.tab='ranked';draw(s,a,W,H);
    const rows=a.ui.items.filter(i=>i.id.startsWith('record_'));assert.equal(rows.length,HERO_ORDER.length);
    for(const r of rows) assert.ok(r.y>=54 && r.y+r.h<H-20);
  }
});

// MX-11 of the 22 November 2026 review: the Records' tabs are a row of choices as the Codex's: the
// keys moving along them show the tab they land on, Q and E step round them, a way into the row
// from under it lands on the tab shown, and the pointer's hover changes nothing.
test('the Records tabs follow the keys, step round with Q and E, and keep the tab on a way in from below', () => {
  const a = app(), s = new RecordsScreen();s.enter(a);draw(s,a);
  const press = (key) => { input.justDown.add(key);draw(s,a);draw(s,a); };
  assert.equal(s.tab, 'overview');
  press('ArrowRight');assert.deepEqual([a.ui.focusId, s.tab], ['records_heroes', 'heroes']);
  press('KeyE');assert.deepEqual([a.ui.focusId, s.tab], ['records_ranked', 'ranked']);
  press('ArrowDown');assert.ok(a.ui.focusId.startsWith('record_'), a.ui.focusId);
  press('ArrowRight');assert.equal(s.tab, 'ranked', 'sideways off a record, the tab stays');
  assert.ok(!a.ui.focusId.startsWith('records_') || a.ui.focusId === 'records_ranked', a.ui.focusId);
  a.ui.focusId = 'record_' + HERO_ORDER[0];draw(s,a);
  press('ArrowUp');assert.deepEqual([a.ui.focusId, s.tab], ['records_ranked', 'ranked'], 'back up onto the tab shown');
  a.ui.focusId = 'records_overview';s.tab = 'overview';draw(s,a);
  press('KeyQ');assert.deepEqual([a.ui.focusId, s.tab], ['records_history', 'history'], 'round from the first to the last');
  const daily = a.ui.items.find((i) => i.id === 'records_daily');
  Object.assign(input.mouse, { x: daily.x + 3, y: daily.y + 3, moved: true });draw(s,a);draw(s,a);
  assert.deepEqual([a.ui.focusId, s.tab], ['records_daily', 'history'], 'the hover shows nothing new');
  Object.assign(input.mouse, { x: -1, y: -1 });
});

// ME-12: OVERVIEW opens with the save's Journey and its seven parts, two to a row.
test("the Records' OVERVIEW opens with the Journey, its parts under it, all in the panel", () => {
  for (const [W, H] of [[480, 270], [427, 240], [293, 633]]) {
    const a = app(), s = new RecordsScreen();s.enter(a);draw(s, a, W, H);
    assert.ok(s.journey && s.journey.pct >= 0 && s.journey.parts.length === 7, `${W}x${H}`);
  }
});

test('mystery weapons share one discovery card and unlocked copy describes effects', () => {
  const entries=menuEntries(defaultProfile()),hidden=entries.filter(e=>e.hidden);
  assert.equal(hidden.length,1);assert.ok(hidden[0].hiddenCount>1);
  assert.equal(codexSummary(entries.find(e=>e.id==='axe')),'Arcing axes');
  // The owner's (27 October 2026): a relic is not named until a run has made its evolution.
  const axe=entries.find(e=>e.id==='axe');
  assert.equal(evolutionRecipe(axe,defaultProfile()),'Learned rank 8 + unknown relic + chest. Leave a relic slot free to experiment.');
  const known={...defaultProfile(),ek:2**PROGRESS.evolutions.indexOf('whirlwind')};
  assert.match(evolutionRecipe(axe,known),/Learned rank 8.*Giant.*Whirlwind/);
  // WB-8 (22 November 2026): a fusion's recipe, only once a run in this browser has made it.
  const frost={type:'weapon',id:'frost',open:true};
  assert.equal(fusionRecipe(frost,[]),'Evolved + unknown evolved weapon + chest → ???');
  assert.equal(fusionRecipe(frost,['steamvent']),'Frozen Heart + Hellfire + chest → Steamvent');
  assert.equal(fusionRecipe(axe,['steamvent']),null,'the axe fuses with nothing');
  assert.equal(upgradeEffect({up:{might:2}},'might'),'+10%');
  assert.equal(upgradeEffect({up:{arsenal:1}},'arsenal'),'4');
});

// L8-08 and J4-05 of the 29 November 2026 review: the Controls page tells the device in hand's
// keys, as the bindings have them, with every card key and where the map opens.
test('Controls: the device in hand, its keys read from the bindings', () => {
  const page = (device) => controlLines(device).map((l) => (typeof l === 'string' ? l : l.text)).join('\n');
  const kb = page('kb');
  assert.match(kb, /Potion: C \/ H · Inventory: I/);
  assert.match(kb, /Move: WASD \/ arrows/);
  assert.match(kb, /Ultimate: Space \/ E \/ Q/);
  assert.match(kb, /Crypt strike: X \/ Shift; held, it keeps striking/);
  assert.match(kb, /Pause: Esc \/ P/);
  assert.match(kb, /Map: Tab \/ M \(in crypts and the Dungeon\)/);
  assert.match(kb, /Level-up: 1–6 take a card/);
  assert.match(kb, /Q \/ E tabs \(shop tabs: Page Up \/ Page Down\) · Page Up \/ Page Down a page/, 'the shops turn their tabs by Page Up / Page Down, not Q / E');
  assert.match(kb, /Fullscreen: F \/ F11 · in a fight and in the village, F11 only/);
  assert.doesNotMatch(kb, /1–5|finger|D-pad/);
  assert.equal(page('mouse'), kb, 'a mouse goes with the keyboard');
  const pad = page('pad');
  assert.match(pad, /Potion: RS · Inventory: BAG in Pause/);
  assert.match(pad, /Ultimate: X \/ LT \/ RT/);
  assert.match(pad, /Crypt strike: LB \/ RB/);
  assert.match(pad, /Pause: Menu\n/);
  assert.match(pad, /Map: View \(in crypts and the Dungeon\)/, 'the button the HUD calls VIEW');
  assert.match(pad, /Y reroll · LS arms BANISH/);
  assert.doesNotMatch(pad, /WASD|finger|\bBack\b|\bStart\b/);
  // A PlayStation pad: its own names for every button, Share for the map as the HUD has it.
  const ps = input.pad.ps;
  try {
    input.pad.ps = true;
    const sony = page('pad');
    assert.match(sony, /Ultimate: □ \/ L2 \/ R2/);
    assert.match(sony, /Crypt strike: L1 \/ R1/);
    assert.match(sony, /Pause: Options\n/);
    assert.match(sony, /Map: Share \(in crypts and the Dungeon\)/);
    assert.match(sony, /Potion: R3 /);
    assert.doesNotMatch(sony, /\b(LT|RT|LB|RB|LS|RS|Start|Back|View|Menu)\b/);
  } finally {
    input.pad.ps = ps;
  }
  const touch = page('touch');
  assert.match(touch, /Potion: tap the flask/);
  assert.match(touch, /Crypt strike: hold a second finger down; it keeps striking while held/);
  assert.match(touch, /Map: .*\(in crypts and the Dungeon\)/);
  assert.doesNotMatch(touch, /WASD|Tab \//);
  assert.match(EFFORT_NOTE, /a Normal kill counts about double/, 'L7-14: not "as eight"');
});

test('Enter on a volume row steps it up, wherever the mouse last was', () => {
  const a = app(), s = new OptionsScreen();
  Object.assign(a.settings, { music: 0.5, sfx: 0.5 });
  a.applySettings = () => {};
  s.enter(a);
  draw(s, a);
  input.mouse.x = input.mouse.y = 0; // left of every row: a click there would step down
  activate(s, a, 'o_music');
  assert.equal(a.settings.music, 0.6);
  input.mouse.x = input.mouse.y = -1;
});

test('Options keeps touch targets separated in portrait, landscape, pause and short frames', () => {
  const device = input.device, safe = view.safe;
  try {
    input.device = 'touch';
    for (const [W, H, inset, bottom] of [[293, 633, 0, 12], [240, 426, 0, 0], [633, 293, 22, 12],
      [426, 240, 0, 0], [406, 228, 15, 16], [320, 180, 0, 0], [228, 172, 0, 0]]) {
      view.safe = { left: inset, right: inset, bottom };
      for (const paused of [true, false]) {
        const a = app(), s = new OptionsScreen();
        Object.assign(a.store, { mode: 'local', exportSave: () => 'save' });
        Object.assign(a.settings, { music: 0.55, sfx: 0.75 });
        s.enter(a);
        s.draw(ctx, W, H, .3, paused);
        assert.equal(a.ui.items.some(i => i.id === 'o_reset'), !paused);
        for (const [j, b] of a.ui.items.entries()) {
          const label = `${W}x${H} ${b.id}`;
          assert.ok(b.x >= inset && b.y >= 24 && b.x + b.w <= W - inset && b.y + b.h <= H - bottom, label);
          if (H >= 240) assert.ok(b.h >= 22, label);
          for (const c of a.ui.items.slice(0, j)) {
            assert.ok(b.x + b.w <= c.x || c.x + c.w <= b.x || b.y + b.h <= c.y || c.y + c.h <= b.y, `${label}/${c.id}`);
          }
        }
      }
    }
  } finally { input.device = device; view.safe = safe; }
});

test('the volume ends step down and up, and the meter sets an exact level from a half step', () => {
  const a = app(), s = new OptionsScreen();
  a.applySettings = () => {};
  Object.assign(a.settings, { music: .5, sfx: .55 });
  s.enter(a);
  draw(s, a);
  const click = (id, offset) => {
    const b = a.ui.items.find(b => b.id === id);
    Object.assign(input.mouse, { x: b.x + offset, y: b.y + (b.h >> 1), clicked: true });
    draw(s, a);
  };
  try {
    click('o_music', 8);
    assert.equal(a.settings.music, .4);
    click('o_music', 212);
    assert.equal(a.settings.music, .5);
    // At 220 px, the ten divisions span x = 101 to 171.
    click('o_sfx', 143);
    assert.equal(a.settings.sfx, .6);
    click('o_sfx', 115);
    assert.equal(a.settings.sfx, .2);
    click('o_sfx', 171);
    assert.equal(a.settings.sfx, 1);
    click('o_sfx', 101);
    assert.equal(a.settings.sfx, 0);
    assert.equal(a.settings.music, .5);
  } finally { input.mouse.x = input.mouse.y = -1; }
});

// L7-01 of the 29 November 2026 review: SAVE FILE beside RESET PROGRESS where the save is this
// browser's alone, none where the server keeps it.
test('Options: SAVE FILE in local mode only, beside RESET PROGRESS and clear of every other control', () => {
  const apart = (c, o) => c.x + c.w <= o.x || o.x + o.w <= c.x || c.y + c.h <= o.y || o.y + o.h <= c.y;
  for (const [W, H] of [[480, 270], [406, 228], [293, 633]]) {
    const a = app();
    Object.assign(a.store, { mode: 'local', exportSave: () => 'save' });
    const s = new OptionsScreen();
    s.enter(a);
    draw(s, a, W, H);
    assert.ok(a.ui.items.some((i) => i.id === 'o_savefile') && a.ui.items.some((i) => i.id === 'o_reset'), `${W}x${H}`);
    a.ui.items.forEach((c, i) => {
      assert.ok(c.y >= 0 && c.y + c.h <= H, `${W}x${H} ${c.id}`);
      for (const o of a.ui.items.slice(i + 1)) assert.ok(apart(c, o), `${W}x${H} ${c.id}/${o.id}`);
    });
    activate(s, a, 'o_savefile');
    assert.equal(s.dialog?.title, 'Save file');
    assert.deepEqual(s.dialog.actions.map((x) => x.id), ['export', 'import']);
    s.dialog = null;
    a.store.mode = 'server';
    draw(s, a, W, H);
    assert.ok(!a.ui.items.some((i) => i.id === 'o_savefile'), 'not where the server keeps the save');
  }
});

test('landscape Armory keeps the purchased rank, Buy, Back and Refund apart inside the safe area', async () => {
  const { S, dpr, safe } = view, device = input.device, mouse = { ...input.mouse };
  input.device = 'touch';
  try {
    for (const [w, h, scale, ratio, inset] of [[568, 320, 2, 2, 0], [633, 293, 4, 3, 32], [480, 240, 3, 2, 0]]) {
      Object.assign(view, { S: scale, dpr: ratio, safe: { left: inset, right: inset, bottom: inset / 2 } });
      const a = app({ ...defaultProfile(), gold: 1000, up: { might: 1 } }), calls = [];
      a.store.buy = async (id, rank) => { calls.push([id, rank]);return true; };
      const screen = new ArmoryScreen();
      screen.enter(a, { from: 'village' });
      const show = () => draw(screen, a, w, h);
      const item = id => a.ui.items.find(it => it.id === id);
      show();
      const rank = item('u_might'), buy = item('buy_upgrade'), refund = item('refund'), back = item('back');
      for (const it of [rank, buy, refund, back]) {
        assert.ok(it.h * scale / ratio >= 38, `${w} ${it.id} ${it.h}`);
        assert.ok(it.x >= inset && it.x + it.w <= w - inset && it.y + it.h <= h - inset / 2);
      }
      assert.ok(buy.y + buy.h + 12 < refund.y);
      assert.ok(back.x + back.w < refund.x && rank.x + rank.w < buy.x);
      Object.assign(input.mouse, { x: rank.x + rank.w / 2, y: rank.y + rank.h / 2, down: true, moved: true });
      show();
      Object.assign(input.mouse, { x: buy.x + buy.w / 2, y: buy.y + buy.h / 2, moved: true });
      show();
      Object.assign(input.mouse, { down: false, clicked: true });show();
      await Promise.resolve();
      assert.deepEqual(calls, [], 'dragging onto Buy must never buy');
      input.mouse.clicked = true;show();
      await Promise.resolve();
      assert.deepEqual(calls, [['might', 1]]);
    }
  } finally { Object.assign(view, { S, dpr, safe }); input.device = device; Object.assign(input.mouse, mouse); }
});
