// Short labels for browsing; mechanics and full descriptions stay in the game data.
import { MAX_WEAPON_LEVEL, WEAPONS } from '../data/weapons.js';
import { PASSIVES, TORC } from '../data/passives.js';
import { HEROES, HERO_ORDER, isStarter } from '../data/heroes.js';
import { IDENTIFICATION_STEP, knownEvos } from '../shared/profile.js';
import { PROGRESS } from '../shared/progress.js';
import { reactionLine } from '../data/reactions.js';
import { COPPER_IDS } from '../data/copper.js';
import { runRequirement } from './build-guide.js';
import { demoHeroAllowed } from '../shared/demo.js';
import { input, padKey } from '../engine/input.js';
import { fusionWith } from '../data/fusions.js';
import { knownFusions } from '../shared/history.js';
import { BASE_OF } from '../game/chests.js';

export const IDENTIFICATION_RULE = `Account-wide price · +${IDENTIFICATION_STEP} gold each time`;

const WEAPON_SUMMARY = {
  axe: 'Arcing axes', blades: 'Orbiting swords', aura: 'Burns nearby foes',
  glaive: 'Returning blade', thorns: 'Piercing, snaring thorns', wisps: 'Homing lights',
  lightning: 'Stuns strong foes', chain: 'Chain damage', frost: 'Chilling burst',
  arcane: 'Piercing beam', flask: 'Burning ground', caltrops: 'Slows pursuing foes',
  leech: 'Drains foes to heal', spores: 'Confusing traps', hex: 'Delayed curse damage',
  gale: 'Pushes the horde back', hook: 'Piercing return strike', hollow: 'Pulls foes into a pit',
  bell: 'Makes foes flee', lantern: 'Sweeping fire beam', runestone: 'Bouncing projectile',
  scythe: 'Executes wounded foes', starfall: 'Falling stars',
};
// A share as a tile words it: 0.07 is '7%'; signed, '+7%' (or '-7%').
const pct = (x) => `${+(x * 100).toFixed(2)}%`;
const signed = (x) => (x < 0 ? '' : '+') + pct(x);
// Each relic's rank (data/passives.js stat), so a tile's numbers are the ones a rank adds.
const S = Object.fromEntries(Object.entries(PASSIVES).map(([id, p]) => [id, p.stat]));
const RELIC_SUMMARY = {
  might: `${signed(S.might.might)} damage`, armor: `+${S.armor.armor} armor`,
  vitality: `${signed(S.vitality.maxHp)} health`, regen: `+${S.regen.regen} health each second`,
  cooldown: `${signed(S.cooldown.cooldown)} cooldowns`, area: `${signed(S.area.area)} area`,
  projspeed: `${signed(S.projspeed.projSpeed)} projectile speed`,
  duration: `${signed(S.duration.duration)} duration`, movespeed: `${signed(S.movespeed.speed)} move speed`,
  magnet: `${signed(S.magnet.magnet)} pickup range`,
  luck: `${signed(S.luck.luck)} luck, ${signed(S.luck.crit)} crit`, hunter: `${signed(S.hunter.bane)} champion, lord and boss damage`,
  torc: `${signed(TORC.full * S.torc.torc)} damage, up to ${signed(S.torc.torc)} at low health`,
  thornmail: 'Struck: spikes hit foes close by', cloak: `${pct(S.cloak.dodge)} dodge chance`,
  ember: `${pct(S.ember.ember)} burn chance`,
  ramhorn: `${signed(S.ramhorn.knock)} knockback`, fang: `${pct(S.fang.fang)} damage as healing`,
  rime: 'Freeze foes when hit',
  amount: `+${S.amount.amount} shot, strike or target`, growth: `${signed(S.growth.growth)} experience`,
  phoenix: 'Revive + evolution aid',
  bulwarkseal: `Big hits deal ${pct(S.bulwarkseal.wardReduction)} less`,
  wardrum: `${signed(S.wardrum.battleFury)} fury from strong foes`,
  pilgrimcord: `Walking heals ${pct(S.pilgrimcord.marchHeal)} health`,
};
// By ultimate (data/heroes.js ult), so every hero who shares one has its line.
const ULT_SUMMARY = {
  whirlwind: 'Spin attack · take half melee damage', arrowstorm: 'Arrow rain across the screen',
  cataclysm: 'Meteors across the battlefield', shadowdance: 'Invulnerable blade storm',
  deadrise: 'Summon empowered death knights', sanctum: 'Healing dome burns and stuns foes',
  overgrowth: 'Roots every foe on screen', frenzy: 'Relentless swings · kills heal',
  purge: 'Slows foes · triple explosive bolts', liquidation: 'Copper rings pull foes in',
};

export function shortNeed(text = '') {
  return text.replace('Slay a boss in a run', 'Slay 1 boss')
    .replace('Pick up ', 'Collect ')
    .replace('Win a night to learn more', 'Win a night to reveal');
}

export function codexSummary(e) {
  if (e.type === 'feature') return e.need;
  if (!e.open) return shortNeed(e.need);
  if (e.type === 'weapon') return WEAPON_SUMMARY[e.id] || WEAPONS[e.id].desc;
  if (e.type === 'relic') return RELIC_SUMMARY[e.id] || PASSIVES[e.id].desc.replace(/[{}]/g, '');
  return ULT_SUMMARY[HEROES[e.id].ult] || HEROES[e.id].ultDesc;
}

// How the kills that open things are counted (shared/progress.js effort), for the Codex beside
// every count of them. A Normal kill is credited 2.59 at 0:00, falling to 1.38 by 15:00.
export const EFFORT_NOTE = 'Kills count as on Veteran: a Normal kill counts about double, an Elite one as half, a Nightmare one as a sixth';

export function codexDescription(e) {
  if (e.type === 'feature') return 'Each level gives one more exclusion slot, five in all: switch a weapon off here and no run offers it, until you switch it back on. Your hero always keeps their signature weapon.';
  if (e.hidden) return e.hiddenCount > 1 ? 'Win your first night to reveal these weapons.' : 'Win your first night to reveal this weapon.';
  return e.type === 'weapon' ? WEAPONS[e.id].desc : e.type === 'relic' ? PASSIVES[e.id].desc : HEROES[e.id].ultDesc;
}

// What an open weapon or relic sets up or cashes in (data/reactions.js), for the Codex's panel
// under its description; '' for none.
export function codexReaction(e) {
  return !e.hidden && e.open && (e.type === 'weapon' || e.type === 'relic') ? reactionLine(e.id) : '';
}

// The starting recipe of each recruit is taught in hero selection. Keep the
// result secret until it is actually found, just as on the level-up cards.
const starterKnown = (id, prof) => prof.heroes?.some(hero => HEROES[hero] && isStarter(HEROES[hero], id));
export function evolutionRecipe(e, prof) {
  if (e.hidden || e.type !== 'weapon') return null;
  const evo = WEAPONS[e.id].evo;
  if (!evo) return null;
  const rank = `Learned rank ${MAX_WEAPON_LEVEL}`;
  if (!(evo.random || [evo.into]).some(id => knownEvos(prof).includes(id))) {
    if (starterKnown(e.id, prof)) return `${rank} + ${PASSIVES[evo.with].name} + chest → ???`;
    return `${rank} + unknown relic + chest. Leave a relic slot free to experiment.`;
  }
  return `${rank} + ${PASSIVES[evo.with].name} + chest → ${evo.random ? 'random copper evolution' : WEAPONS[evo.into].name}`;
}

// ------------------------------------------------------------- evolutions --
// The Codex's EVOLUTIONS tab: a tile for each evolution the save keeps (PROGRESS.evolutions), open
// once a run has made it (knownEvos). Until then it is '???', and only the weapon it grows from
// (BASE_OF) is shown, plus its relic if it is an unlocked starter.

// A weapon's place in WEAPONS.
const WEAPON_AT = new Map(Object.keys(WEAPONS).map((id, i) => [id, i]));
// The hero whose signature a weapon is; undefined for a shared one.
const ownerOf = (id) => HERO_ORDER.find((h) => HEROES[h].unique?.includes(id));

// The entries, in the order of the weapons they grow from. hidden: the ids of the shared weapons
// the Codex still keeps '???' (ui/ladder.js codexEntries), whose names a tile does not tell either.
// In the demo, none of a hero it leaves out.
export function evolutionEntries(prof, hidden = new Set()) {
  const known = new Set(knownEvos(prof));
  return PROGRESS.evolutions.filter((id) => BASE_OF[id] && (!ownerOf(BASE_OF[id]) || demoHeroAllowed(ownerOf(BASE_OF[id]))))
    .map((id) => {
      const from = BASE_OF[id], open = known.has(id);
      return { type: 'evo', id, from, open, starter: starterKnown(from, prof) && !hidden.has(from), owner: ownerOf(from), copper: COPPER_IDS.includes(from), hideFrom: hidden.has(from), progress: open ? 1 : 0 };
    })
    .sort((a, b) => WEAPON_AT.get(a.from) - WEAPON_AT.get(b.from));
}

export const evolutionName = (e) => (e.open ? WEAPONS[e.id].name : '???');

// What it grows from, in words: 'the Throwing Axe', "the Knight's Longsword", 'a cursed copper disc'.
function evolvesFrom(e) {
  if (e.hideFrom) return 'a weapon yet to be found';
  if (e.copper) return 'a cursed copper disc';
  const name = WEAPONS[e.from].name;
  return e.owner ? `the ${HEROES[e.owner].title}'s ${name}` : `the ${name}`;
}

// A tile's two lines: made, its recipe in short; not yet, what it grows from.
export function evolutionSummary(e) {
  if (!e.open && !e.starter) return `Evolves from ${evolvesFrom(e)}`;
  return `${e.copper ? 'Copper disc' : WEAPONS[e.from].name} + ${PASSIVES[WEAPONS[e.from].evo.with].name}`;
}

// All undiscovered results stay secret, even for known starter recipes.
export function evolutionDetail(e) {
  const local = runRequirement(WEAPONS[e.from]?.evo?.with, e.owner);
  const note = local ? [{ text: `${local} to find Phoenix Heart. No Armory purchase needed.`, color: '#8fb8ff' }] : [];
  if (!e.open) {
    if (e.starter) return [`It grows from ${evolvesFrom(e)}.`, {
      text: `Learned rank ${MAX_WEAPON_LEVEL} + ${PASSIVES[WEAPONS[e.from].evo.with].name} + chest → ???`, color: '#fee761',
    }, ...note];
    return [e.copper ? 'One of the six forms a cursed copper disc can be forged into. Not yet made.' : `Not yet made. It grows from ${evolvesFrom(e)}.`,
      { text: `Learned rank ${MAX_WEAPON_LEVEL} + unknown relic + chest. Its recipe is told once a run has made it.`, color: '#feae34' }];
  }
  const base = WEAPONS[e.from], relic = PASSIVES[base.evo.with].name;
  const lines = [WEAPONS[e.id].desc, { text: `${base.name} rank ${MAX_WEAPON_LEVEL} + ${relic} + chest → ${WEAPONS[e.id].name}`, color: '#fee761' }, ...note];
  if (e.copper) lines.push({ text: 'Each of the six cursed discs is forged into a form of its own.', color: '#8b9bb4' });
  if (e.owner) lines.push({ text: `The ${HEROES[e.owner].title}'s signature weapon: no other hero can make it.`, color: '#8b9bb4' });
  return lines;
}

// A relic's Codex line: the evolutions it is known to make, 'Evolves Throwing Axe →
// Whirlwind'; '' while none has been made.
export function relicEvolutions(relic, prof) {
  const made = knownEvos(prof).filter((id) => BASE_OF[id] && WEAPONS[BASE_OF[id]].evo.with === relic);
  return made.length ? `Evolves ${made.map((id) => `${WEAPONS[BASE_OF[id]].name} → ${WEAPONS[id].name}`).join(', ')}` : '';
}

// --------------------------------------------------------------- controls --
// The Controls page (Options) for the device in hand: every key and button read from
// engine/input.js's own table, by asking input.down on a stand-in for its state with that one key
// or button held, so the page follows the bindings. It changes none of them.
const CODES = ['Enter', 'NumpadEnter', 'Space', 'Escape', 'Backspace', 'Tab',
  ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => 'Key' + c), 'ShiftLeft', 'ShiftRight',
  ...[...'1234567890'].map((d) => 'Digit' + d), ...[...'123456789'].map((d) => 'Numpad' + d),
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1))];
const KEY_WORD = { NumpadEnter: 'Enter', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: 'Up', ArrowDown: 'Down',
  ArrowLeft: 'Left', ArrowRight: 'Right', PageUp: 'Page Up', PageDown: 'Page Down' };
const keyWord = (code) => KEY_WORD[code] || (/^(Key|Digit|Numpad)./.test(code) ? code.slice(-1) : code);
// The standard mapping's buttons, as an Xbox pad names them (padKey: a PlayStation pad's own).
const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'D-pad', 'D-pad', 'D-pad', 'D-pad'];
const held = (action, code, button) => input.down.call({ held: new Set(code ? [code] : []), pad: { buttons: PAD.map((_, i) => i === button) }, joystickEnabled: false }, action);
const uniq = (a) => [...new Set(a)];
export const keysOf = (action) => uniq(CODES.filter((c) => held(action, c)).map(keyWord));
export const buttonsOf = (action) => uniq(PAD.map((_, i) => i).filter((i) => held(action, null, i)).map((i) => padKey(PAD[i])));
const keys = (action) => keysOf(action).join(' / ');
const buttons = (action) => buttonsOf(action).join(' / ');
const CARD_KEYS = ['one', 'two', 'three', 'four', 'five', 'six'];
const MAP_WHERE = '(in crypts and the Dungeon)';

// The four ways' keys: 'WASD / arrows'.
function moveKeys() {
  const ways = ['up', 'left', 'down', 'right'].map(keysOf);
  const letters = ways.map((k) => k.find((n) => /^[A-Z]$/.test(n)));
  const arrows = ways.every((k, i) => k.includes(['Up', 'Left', 'Down', 'Right'][i]));
  return [letters.every(Boolean) && letters.join(''), arrows && 'arrows'].filter(Boolean).join(' / ');
}

// The page's lines for a device ('kb' and 'mouse' the keyboard's, 'pad', 'touch'), the others
// told where to look last.
export function controlLines(device = input.device) {
  const n = CARD_KEYS.filter((a) => keysOf(a).length).length;
  const note = (text) => ({ text, color: '#8b9bb4' });
  if (device === 'touch') {
    return ['Move: put a finger down anywhere and drag', 'Ultimate: tap the fury orb, bottom right',
      'Crypt strike: hold a second finger down; it keeps striking while held', 'Pause: the pause button, bottom center', 'Potion: tap the flask · Inventory: BAG in Pause or Inventory in the village',
      `Map: the map button right of Pause ${MAP_WHERE}`, 'Menus: tap to choose', 'Hold a menu button for a tip. Lift to dismiss it.', 'Tap Trade beside Pause to revisit a nearby stall.',
      'Village: drag to walk, tap a stop to visit or pick a gate to choose a mode',
      'Level-up: tap a card to take it; REROLL and BANISH under the cards',
      note('A keyboard\'s or a gamepad\'s controls show here once one is used.')];
  }
  if (device === 'pad') {
    const move = uniq([...['up', 'down', 'left', 'right'].flatMap(buttonsOf)]).join(' / ');
    return [`Move: left stick / ${move}`, `Ultimate: ${buttons('ult')}`, `Crypt strike: ${buttons('strike')}; held, it keeps striking`,
      `Pause: ${buttons('pause')}`, `Potion: ${buttons('potion')} · Inventory: BAG in Pause`, `Map: ${buttons('map')} ${MAP_WHERE}`,
      `Menus: D-pad or stick to browse · ${buttons('confirm')} to choose · ${buttons('back')} to go back\n${buttons('tabL')} / ${buttons('tabR')} change tabs or scroll dialogs`,
      'Stay on a choice for a tip. Turn menu tips off in Options.',
      `Press ${buttons('select')} near Nanni to revisit his stall.`,
      `Village: stick to walk · ${buttons('tabL')} / ${buttons('tabR')} pick a stop · ${buttons('select')} goes there or talks · pick a gate to choose a mode · ${buttons('back')} to the heroes`,
      `Level-up: ${buttons('select')} takes the card in focus · ${buttons('reroll')} reroll · ${buttons('banishArm')} arms BANISH`,
      note('A keyboard\'s or touch controls show here once one is used.')];
  }
  const fullscreen = keysOf('fullscreen');
  return [`Move: ${moveKeys()}`, `Ultimate: ${keys('ult')}`, `Crypt strike: ${keys('strike')}; held, it keeps striking`,
    `Pause: ${keys('pause')}`, `Potion: ${keys('potion')} · Inventory: ${keys('bag')}`, `Map: ${keys('map')} ${MAP_WHERE}`,
    `Fullscreen: ${fullscreen.join(' / ')}${fullscreen.includes('F11') && fullscreen.length > 1 ? ' · in a fight and in the village, F11 only' : ''} · Frame rate: ${keys('fps')} in a run`,
    `Menus: arrows to browse · ${keys('confirm')} to choose · ${keys('back')} to go back · ${keys('tabPrev')} / ${keys('tabNext')} tabs (shop tabs: ${keys('pageUp')} / ${keys('pageDown')}) · ${keys('pageUp')} / ${keys('pageDown')} a page`,
    'Hover or use the arrows to see a tip. Turn menu tips off in Options.',
    `Press ${keys('select')} or click Trade near Nanni to revisit his stall.`,
    `Village: ${moveKeys()} to walk · ${keys('select')} to talk · 1–4 visit a stop · 5 walks to Survival or lists open gates · ${keys('bag')} inventory · ${keys('back')} to the heroes`,
    `Level-up: 1–${n} take a card · ${keys('reroll')} reroll · ${keys('banish')} banish · build maxed: ${keys('always')} + number takes that filler at every level-up (ALWAYS)`,
    note('A gamepad\'s or touch controls show here once one is used.')];

}

// A weapon's fusion as the Codex tells it: that it can fuse, never with what, until a run in this
// browser has made that fusion (shared/history.js knownFusions); then the recipe. Null for a weapon
// in none.
export function fusionRecipe(e, known = knownFusions()) {
  if (e.hidden || e.type !== 'weapon') return null;
  const into = WEAPONS[e.id].evo?.into, f = into ? fusionWith(into) : null;
  if (!f) return null;
  return known.includes(f.id) ? `${WEAPONS[into].name} + ${WEAPONS[f.partner].name} + chest → ${WEAPONS[f.id].name}` : 'Evolved + unknown evolved weapon + chest → ???';
}
