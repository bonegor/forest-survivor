// Short labels for browsing; mechanics and full descriptions stay in the game data.
import { MAX_WEAPON_LEVEL, WEAPONS } from '../data/weapons.js';
import { PASSIVES } from '../data/passives.js';
import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { IDENTIFICATION_STEP, knownEvos } from '../shared/profile.js';
import { PROGRESS } from '../shared/progress.js';
import { reactionLine } from '../data/reactions.js';
import { COPPER_IDS } from '../data/copper.js';
import { demoHeroAllowed } from '../shared/demo.js';
import { input, padKey } from '../engine/input.js';
import { fusionWith } from '../data/fusions.js';
import { knownFusions } from '../shared/history.js';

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
const RELIC_SUMMARY = {
  might: '+10% damage', armor: '+1 armor', vitality: '+15% health', regen: '+0.3 health each second',
  cooldown: '-7% cooldowns', area: '+10% area', projspeed: '+12% projectile speed',
  duration: '+12% duration', movespeed: '+8% move speed', magnet: '+30% pickup range',
  luck: '+10% luck, +2% crit', hunter: '+8% boss and elite damage', torc: '+4% damage, up to +10% at low health',
  thornmail: 'Struck: spikes hit foes close by', cloak: '4% dodge chance', ember: '5% burn chance',
  ramhorn: '+15% knockback', fang: '0.4% damage as healing', rime: 'Freeze foes when hit',
  amount: '+1 projectile', growth: '+7% experience', phoenix: 'Revive + evolution aid',
};

export const HERO_SUMMARY = {
  knight: ['Armored · strong regeneration', 'Spinning attack · less melee damage'],
  archer: ['Fast attacks · high critical chance', 'Arrow rain across the screen'],
  mage: ['Faster spells · more area and XP', 'Meteors across the battlefield'],
  rogue: ['Fast movement · critical hits and luck', 'Invulnerable blade storm'],
  necromancer: ['Longer-lived minions · more XP', 'Summon empowered death knights'],
  paladin: ['Stronger healing · kills restore health', 'Healing dome burns and stuns foes'],
  druid: ['Stronger near trees · regeneration', 'Roots every foe on screen'],
  berserker: ['Low health boosts damage and attacks', 'Relentless swings · kills heal'],
  witchhunter: ['Bonus damage to bosses and elites', 'Slows foes · triple explosive bolts'],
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
  return HERO_SUMMARY[e.id]?.[1] ?? HEROES[e.id].ultDesc;
}

// How the kills that open things are counted (shared/progress.js effort, 27 October 2026), for the
// Codex beside every count of them.
// A Normal kill is credited 2.59 at 0:00, falling to 1.38 by 15:00 (L7-14 of the 29 November 2026
// review: 'as eight' put the milestones three to six times nearer than they are).
export const EFFORT_NOTE = 'Kills count as on Veteran: a Normal kill counts about double, an Elite one as half, a Nightmare one as a sixth';

export function codexDescription(e) {
  if (e.type === 'feature') return 'Each level gives one more exclusion slot, five in all: switch a weapon off here and no run offers it, until you switch it back on. Your hero always keeps their signature weapon.';
  if (e.hidden) return 'Win your first night to reveal this weapon.';
  return e.type === 'weapon' ? WEAPONS[e.id].desc : e.type === 'relic' ? PASSIVES[e.id].desc : HEROES[e.id].ultDesc;
}

// What an open weapon or relic sets up or cashes in (data/reactions.js, 21 November 2026), for the
// Codex's panel under its description; '' for none.
export function codexReaction(e) {
  return !e.hidden && e.open && (e.type === 'weapon' || e.type === 'relic') ? reactionLine(e.id) : '';
}

// A weapon's evolution as the Codex tells it, for this profile (prof): the owner's (27 October
// 2026), its relic is not named until a run has made that evolution (knownEvos).
export function evolutionRecipe(e, prof) {
  if (e.hidden || e.type !== 'weapon') return null;
  const evo = WEAPONS[e.id].evo;
  if (!evo) return null;
  const rank = `Learned rank ${MAX_WEAPON_LEVEL}`;
  if (!(evo.random || [evo.into]).some(id => knownEvos(prof).includes(id))) return `${rank} + unknown relic + chest. Leave a relic slot free to experiment.`;
  return `${rank} + ${PASSIVES[evo.with].name} + chest → ${evo.random ? 'random copper evolution' : WEAPONS[evo.into].name}`;
}

// ------------------------------------------------------------- evolutions --
// The Codex's EVOLUTIONS tab (J4-03 of the 29 November 2026 review): a tile for each evolution the
// save keeps (PROGRESS.evolutions), open once a run has made it (knownEvos). The owner's rule (27
// October 2026): until then it is '???', and only the weapon it grows from is told, never its relic.

// The weapon each evolution grows from, by the evolution's id; a weapon's place in WEAPONS.
const EVO_FROM = Object.fromEntries(Object.entries(WEAPONS).filter(([, w]) => w.evo?.into).map(([id, w]) => [w.evo.into, id]));
const WEAPON_AT = new Map(Object.keys(WEAPONS).map((id, i) => [id, i]));
// The hero whose signature a weapon is; undefined for a shared one.
const ownerOf = (id) => HERO_ORDER.find((h) => HEROES[h].unique?.includes(id));

// The entries, in the order of the weapons they grow from. hidden: the ids of the shared weapons
// the Codex still keeps '???' (ui/ladder.js codexEntries), whose names a tile does not tell either.
// In the demo, none of a hero it leaves out.
export function evolutionEntries(prof, hidden = new Set()) {
  const known = new Set(knownEvos(prof));
  return PROGRESS.evolutions.filter((id) => EVO_FROM[id] && (!ownerOf(EVO_FROM[id]) || demoHeroAllowed(ownerOf(EVO_FROM[id]))))
    .map((id) => {
      const from = EVO_FROM[id], open = known.has(id);
      return { type: 'evo', id, from, open, owner: ownerOf(from), copper: COPPER_IDS.includes(from), hideFrom: hidden.has(from), progress: open ? 1 : 0 };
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
  if (!e.open) return `Evolves from ${evolvesFrom(e)}`;
  return `${e.copper ? 'Copper disc' : WEAPONS[e.from].name} + ${PASSIVES[WEAPONS[e.from].evo.with].name}`;
}

// The panel's lines: made, what it does and its whole recipe; not yet, only what it grows from.
export function evolutionDetail(e) {
  if (!e.open) {
    return [e.copper ? 'One of the six forms a cursed copper disc can be forged into. Not yet made.' : `Not yet made. It grows from ${evolvesFrom(e)}.`,
      { text: `Learned rank ${MAX_WEAPON_LEVEL} + unknown relic + chest. Its recipe is told once a run has made it.`, color: '#feae34' }];
  }
  const base = WEAPONS[e.from], relic = PASSIVES[base.evo.with].name;
  const lines = [WEAPONS[e.id].desc, { text: `${base.name} rank ${MAX_WEAPON_LEVEL} + ${relic} + chest → ${WEAPONS[e.id].name}`, color: '#fee761' }];
  if (e.copper) lines.push({ text: 'Each of the six cursed discs is forged into a form of its own.', color: '#8b9bb4' });
  if (e.owner) lines.push({ text: `The ${HEROES[e.owner].title}'s signature weapon: no other hero can make it.`, color: '#8b9bb4' });
  return lines;
}

// A relic's Codex line (J4-03): the evolutions it is known to make, 'Evolves Throwing Axe →
// Whirlwind'; '' while none has been made.
export function relicEvolutions(relic, prof) {
  const made = knownEvos(prof).filter((id) => EVO_FROM[id] && WEAPONS[EVO_FROM[id]].evo.with === relic);
  return made.length ? `Evolves ${made.map((id) => `${WEAPONS[EVO_FROM[id]].name} → ${WEAPONS[id].name}`).join(', ')}` : '';
}

// --------------------------------------------------------------- controls --
// The Controls page (Options) for the device in hand (L8-08 and J4-05 of the 29 November 2026
// review): every key and button read from engine/input.js's own table, by asking input.down on a
// stand-in for its state with that one key or button held, so the page follows the bindings. It
// changes none of them.
const CODES = ['Enter', 'NumpadEnter', 'Space', 'Escape', 'Backspace', 'Tab',
  ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => 'Key' + c), 'ShiftLeft', 'ShiftRight',
  ...[...'1234567890'].map((d) => 'Digit' + d), ...[...'123456789'].map((d) => 'Numpad' + d),
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1))];
const KEY_WORD = { NumpadEnter: 'Enter', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: 'Up', ArrowDown: 'Down',
  ArrowLeft: 'Left', ArrowRight: 'Right', PageUp: 'Page Up', PageDown: 'Page Down' };
const keyWord = (code) => KEY_WORD[code] || (/^(Key|Digit|Numpad)./.test(code) ? code.slice(-1) : code);
// The standard mapping's buttons, as an Xbox pad names them (padKey: a PlayStation pad's own).
const PAD = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'LS', 'RS', 'D-pad', 'D-pad', 'D-pad', 'D-pad'];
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
      'Crypt strike: hold a second finger down; it keeps striking while held', 'Pause: the pause button, bottom centre', 'Potion: tap the flask · Inventory: BAG in Pause or Inventory in the village',
      `Map: the map button beside it ${MAP_WHERE}`, 'Menus: tap to choose', 'Level-up: tap a card to take it; REROLL and BANISH under the cards',
      note('A keyboard\'s or a gamepad\'s controls show here once one is used.')];
  }
  if (device === 'pad') {
    const move = uniq([...['up', 'down', 'left', 'right'].flatMap(buttonsOf)]).join(' / ');
    return [`Move: left stick / ${move}`, `Ultimate: ${buttons('ult')}`, `Crypt strike: ${buttons('strike')}; held, it keeps striking`,
      `Pause: ${buttons('pause')}`, `Potion: ${buttons('potion')} · Inventory: BAG in Pause`, `Map: ${buttons('map')} ${MAP_WHERE}`,
      `Menus: D-pad or stick to browse · ${buttons('confirm')} to choose · ${buttons('back')} to go back · ${buttons('tabPrev')} / ${buttons('tabNext')} tabs`,
      `Level-up: ${buttons('select')} takes the card in focus · ${buttons('reroll')} reroll · ${buttons('banishArm')} arms BANISH`,
      note('A keyboard\'s or touch controls show here once one is used.')];
  }
  const fullscreen = keysOf('fullscreen');
  return [`Move: ${moveKeys()}`, `Ultimate: ${keys('ult')}`, `Crypt strike: ${keys('strike')}; held, it keeps striking`,
    `Pause: ${keys('pause')}`, `Potion: ${keys('potion')} · Inventory: ${keys('bag')}`, `Map: ${keys('map')} ${MAP_WHERE}`,
    `Fullscreen: ${fullscreen.join(' / ')}${fullscreen.includes('F11') && fullscreen.length > 1 ? ' · in a fight, F11 only' : ''} · Frame rate: ${keys('fps')} in a run`,
    `Menus: arrows to browse · ${keys('confirm')} to choose · ${keys('back')} to go back · ${keys('tabPrev')} / ${keys('tabNext')} tabs · ${keys('pageUp')} / ${keys('pageDown')} a page`,
    `Level-up: 1–${n} take a card · ${keys('always')} + number takes it at every level-up (ALWAYS) · ${keys('reroll')} reroll · ${keys('banish')} banish`,
    note('A gamepad\'s or touch controls show here once one is used.')];

}

// A weapon's fusion as the Codex tells it (WB-8 of the 22 November 2026 review): that it can fuse,
// never with what, until a run in this browser has made that fusion (shared/history.js knownFusions);
// then the recipe. Null for a weapon in none.
export function fusionRecipe(e, known = knownFusions()) {
  if (e.hidden || e.type !== 'weapon') return null;
  const into = WEAPONS[e.id].evo?.into, f = into ? fusionWith(into) : null;
  if (!f) return null;
  return known.includes(f.id) ? `${WEAPONS[into].name} + ${WEAPONS[f.partner].name} + chest → ${WEAPONS[f.id].name}` : 'Evolved + unknown evolved weapon + chest → ???';
}
