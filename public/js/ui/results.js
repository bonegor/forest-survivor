// The results' screen (ResultsOverlay): the run's rows and weapons tick in, its gold counts up as
// a cascade, then what it opened and what comes next; a new hero's card and the spoils follow. It
// sends the run's report to the store (submit). GameScreen and the pause open it.
import { input, padKey } from '../engine/input.js';
import { downloadSave } from './save-file.js';
import { DEMO } from '../engine/build.js';
import { sfx, playMusic } from '../engine/audio.js';
import { SPR, heroPose } from '../engine/sprites.js';
import { saveSettings, seenBox } from '../engine/storage.js';
import { stripMarkup } from '../engine/font.js';
import { fmtTime, fmtClock, fmtNum, clamp, ease, TAU } from '../engine/util.js';
import { BIOMES } from '../game/biomes.js';
import { compact } from '../game/ultimate.js';
import { LOOT } from '../data/loot.js';
import { WEAPONS } from '../data/weapons.js';
import { HEROES } from '../data/heroes.js';
import { MODES, NIGHTMARE, DIFFS } from '../data/difficulty.js';
import { MAPS } from '../data/maps.js';
import { heatOf } from '../data/oaths.js';
import { recordDaily } from '../data/daily.js';
import { armoryLine, recommendedArmoryRank, worstWound } from './armory-offer.js';
export { armoryLine, recommendedArmoryRank, worstWound, WOUND_RANKS } from './armory-offer.js';
import { openFor, rankTitle, nextGoal, PROGRESS, bountyOf, firstWin } from '../shared/profile.js';
import { CRYPT_ARMS } from '../shared/items.js';
import { tradeOf } from '../shared/trade.js';
import { recordRun, momentsLine, loadHistory, saveHistory, recordFusions } from '../shared/history.js';
import { journey } from '../shared/journey.js';
import { RunJourney } from './run-journey.js';
import { panel, button, dim, drawText, drawRich, textWidth, fitText, textCanvas, logo } from './ui.js';
import { unlockText, goalText, nearestLocks, codexName, codexRecord, codexIcon } from './ladder.js';
import { UnlockReveal, unlockCards } from './recruit.js';
import { SpoilsReveal, SpoilsSelection } from './reward-reels.js';
import { stepPitch } from './card-fx.js';
import { codexBar } from './screens.js';

// How the results tell the run (ResultsOverlay): the title first; then the rows tick in `row`
// seconds apart from `rows` on, a soft tick each, a record broken stamped NEW BEST, each a step
// higher; the gold found counts up with coins climbing in pitch, then each step of the formula is
// stamped in `beat` apart (goldSteps), all within goldMin to goldMax seconds (the more, the longer),
// landing with a thunk. The UNLOCKED chips then come in one every `row`, a page of them held
// `page` seconds where there are more than fit (chipView). Any key, click or tap shows it all at
// once; only then does RETURN TO VILLAGE take a press.
export const TALLY = { rows: 0.6, row: 0.16, weapon: 0.08, gap: 0.3, goldMin: 1.5, goldMax: 2.5, beat: 0.35, countMin: 0.6, page: 2.4 };
// The payout's show, all within the tally's own time: a won night's title slams in (slam s) with a
// fanfare, coins fall while its gold counts (one every `every` s, at the fixed places RAIN_X) and
// the hero stands beside the panel; on any run the total pops as it lands (pop s) and throws a ring
// of `coins` coins (ring s). A new hero's card or the spoils cover the panel only `reveal` s after
// the gold lands, or at the next press once the ring is out, so the total is read before they come.
export const PAYOUT = { slam: 0.25, pop: 0.12, ring: 0.5, coins: 12, every: 0.09, reveal: 1.6 };
const RAIN_X = [0.03, 0.97, 0.09, 0.91, 0.14, 0.86, 0.06, 0.94, 0.3, 0.7, 0.11, 0.89, 0.5, 0.02];
// The bar measures this attempt. State the single-run target first so the
// gap never reads like time that can be banked across several attempts.
export function heroGoalBar(goal, res, w = Infinity) {
  if (goal?.type !== 'survive') return null;
  const need = goal.minutes * 60, left = need - res.time;
  if (left <= 0) return null;
  const name = HEROES[goal.unlocks].title, target = fmtClock(need);
  const action = `Survive ${target}`, recruit = `to recruit the ${name}`;
  const run = goal.met ? 'in your next run' : 'in one run';
  const gap = left < 60 ? `${Math.ceil(left)} s` : fmtClock(Math.ceil(left));
  const full = `${action} ${run} ${recruit}`;
  const forms = [res.time > 0 ? `${full} · ${gap} short` : full, full, `${action} ${recruit}`,
    `${action} for the ${name}`, `${name} · ${action}`, `${target} for ${name}`];
  return { k: clamp(res.time / need, 0, 1), need, text: forms.find(f => textWidth(f) <= w) || forms.at(-1) };
}

// The results' gold as a short cascade: the gold found counts up, then a beat apart each step is
// stamped in, the total stepping up to it: the difficulty's rate (a Nightmare's in it) where it is
// above 1, the wage for the time on the clock, a win's bonus. A rate of 1 or under (Normal's 0.75)
// is no stamp, never told as a step down: the count is of the gold at that rate already, the
// formula saying "× 0.75" beside it from the start. Last the unlock bounty, what the things the run
// opened paid (shared/profile.js bountyOf). All in about the span of a single count (goldFor). What
// is paid is runReward's and the bounty.
// A first win on a map and difficulty (r.first, shared/profile.js firstWin) is paid in the bonus:
// told as a stamp of its own after the victory bonus, where the bonus holds it.
//   { count: its seconds, countTo, stamps: [{ key: 'mult' | 'wage' | 'bonus' | 'first' | 'bounty', to, at }], end, first }
export function goldSteps(r, span) {
  const up = r.multiplier > 1 && r.gold > 0, wage = r.wage || 0, bonus = r.bonus || 0, bounty = bountyOf(r), stamps = [];
  const first = r.first && bonus > r.first ? r.first : 0, vb = bonus - first;
  if (up) stamps.push({ key: 'mult', to: r.collected });
  if (wage) stamps.push({ key: 'wage', to: r.collected + wage });
  if (vb) stamps.push({ key: 'bonus', to: r.collected + wage + vb });
  if (first) stamps.push({ key: 'first', to: r.collected + wage + bonus });
  if (bounty) stamps.push({ key: 'bounty', to: r.collected + wage + bonus + bounty });
  if (r.armoryGrant) stamps.push({ key: 'armory', to: r.total });
  const countTo = up ? r.gold : r.collected;
  const count = countTo > 0 ? Math.max(TALLY.countMin, span - stamps.length * TALLY.beat) : 0;
  stamps.forEach((st, i) => (st.at = count + (i + 1) * TALLY.beat));
  return { count, countTo, stamps, end: stamps.length ? stamps[stamps.length - 1].at : count, first };
}
// The formula's parts, in the longest of its four forms whose whole line fits w: the gold found
// (with its rate, where that is no stamp of its own and not 1), then one part for each stamp. The
// fourth form is the numbers alone after the word Gold, so a first win's long sum is read whole;
// where not even that fits, the third, cut.
export function goldParts(r, gold, time, plan, w) {
  // A short run can pay for time alone. Keep the two tally beats and
  // explain the payment without asking a player to multiply zero.
  if (!gold && r.wage > 0 && plan.stamps.length === 1 && plan.stamps[0].key === 'wage') {
    return ['Survival pay', ` for ${fmtTime(time)}`];
  }
  // The rate as it reads (× 2.4, × 0.825), not as the float it is kept in (2.4000000000000004):
  // each is a difficulty's rate times its oaths' (1 + 0.1 a heat), three decimals at most. What is
  // paid is still the kept rate's (runReward), which the receipt's check matches as it is.
  const m = +Number(r.multiplier).toFixed(3), own = plan.stamps.some((st) => st.key === 'mult');
  const forms = [0, 1, 2, 3].map((form) => {
    const say = (words) => (form < 3 ? ` ${words}` : '');
    const part = { mult: ` × ${m}`, wage: ` + ${r.wage}${say(form === 0 ? `wage for ${fmtTime(time)}` : 'wage')}`, bonus: ` + ${r.bonus - (plan.first || 0)}${say(form < 2 ? 'victory bonus' : 'bonus')}`, first: ` + ${plan.first}${say('first win')}`, armory: ` + ${r.armoryGrant}${say(form < 2 ? 'Armory grant' : 'grant')}`, bounty: ` + ${bountyOf(r)}${say(form < 2 ? 'unlock bounty' : 'bounty')}` };
    return [`${form < 2 ? 'Collected' : 'Gold'} ${gold}${own || m === 1 ? '' : ` × ${m}`}`, ...plan.stamps.map((st) => part[st.key])];
  });
  return forms.find((p) => textWidth(p.join('')) <= w) || forms[2];
}

// The results' UNLOCKED: what the run opened (reward.unlocked), as chips of an icon and a name in
// rows at most maxW wide, the first led by the word itself. Each chip { e, w } or { label, w }.
const UNLOCK_ROW = 17;
const UNLOCK_LABEL = 'UNLOCKED';
// A chip's name. A milestone that only puts its relic up for sale in the Armory (a lock with
// `buy`: the Phoenix Heart) says so, as it isn't the hero's yet.
const chipName = (e) => (e.buy ? `${codexName(e)} · NOW FOR SALE` : codexName(e));
export function chipRows(list, maxW) {
  const rows = [];
  let row = [{ label: UNLOCK_LABEL, w: textWidth(UNLOCK_LABEL) }], w = row[0].w;
  for (const e of list) {
    const cw = Math.min(maxW, 19 + textWidth(chipName(e)));
    if (w + 10 + cw > maxW && row.length) {
      rows.push(row);
      row = [];
      w = -10;
    }
    row.push({ e, w: cw });
    w += 10 + cw;
  }
  if (list.length) rows.push(row);
  return rows;
}

// The UNLOCKED rows a page at a time, perPage rows each (what room the panel has).
export const chipPages = (rows, perPage) => {
  const n = Math.max(1, perPage), out = [];
  for (let i = 0; i < rows.length; i += n) out.push(rows.slice(i, i + n));
  return out;
};
// What of them shows dt seconds after they began: the page, and how many of its chips are in, one
// every TALLY.row; a page full holds TALLY.page, then the next comes; after the last they go round
// again, whole (first: false). A single page stays. Where there are more than fit, nothing is lost
// behind a "+N MORE".
//   { page, shown, first }
export function chipView(pages, dt) {
  const n = pages.map((rows) => rows.flat().filter((c) => c.e).length);
  let t = Math.max(0, dt);
  for (let i = 0; i < pages.length; i++) {
    if (t < n[i] * TALLY.row + TALLY.page) return { page: i, shown: Math.min(n[i], Math.floor(t / TALLY.row) + 1), first: true };
    t -= n[i] * TALLY.row + TALLY.page;
  }
  const page = Math.floor(t / TALLY.page) % pages.length;
  return { page, shown: n[page], first: false };
}

// One row of those chips, centred on cx, its icons' tops at y, laid out whole so nothing moves as
// they come in: its label always, its first `shown` chips, and `tail` at its end (a page's "1/2").
function drawChips(ctx, row, cx, y, tail, shown = row.length) {
  const total = row.reduce((s, c) => s + c.w, 0) + 10 * (row.length - 1) + (tail ? 10 + textWidth(tail) : 0);
  let x = Math.round(cx - total / 2), k = 0;
  for (const c of row) {
    if (c.label) drawText(ctx, c.label, x, y + 4, { color: ['#ffffff', '#9ee562', '#63c74d'] });
    else if (k++ < shown) {
      codexIcon(ctx, c.e, x, y, false);
      drawText(ctx, fitText(chipName(c.e), c.w - 19), x + 19, y + 4, { color: '#fee761' });
    }
    x += c.w + 10;
  }
  if (tail) drawText(ctx, tail, x, y + 4, { color: '#8b9bb4' });
}

// The second circle's weapons (shared/progress.js deep), revealed by the first night won: the
// results say how many.
const SECOND_CIRCLE = PROGRESS.locks.filter((l) => l.deep && !l.retired).length;

// The results' NEXT line where it is no bar (heroGoalBar): the next goal's words (ui/ladder.js
// goalText) in the longest of their forms that fits w. A time to survive then names the recruit
// first ('NEXT: Necromancer · survive 5:00 in one run with any hero'), the last form without
// 'with any hero', cut to fit at the last.
export function nextLine(goal, w) {
  const forms = ['NEXT: ' + goalText(goal)];
  if (goal?.type === 'survive') {
    const short = `NEXT: ${HEROES[goal.unlocks].title} · survive ${fmtClock(goal.minutes * 60)} in ${goal.met ? 'your next run' : 'one run'}`;
    forms.push(`${short} with any hero`, short);
  }
  return fitText(forms.find((f) => textWidth(f) <= w) || forms.at(-1), w);
}

// The locks nearest to opening, as lines under the gold: 'Frost Nova · Survive 3:00 in a run
// — 2:14 best', all in the longest form that fits every one of them, cut to fit at the last.
function nearLines(list, w) {
  const forms = list.map((e) => {
    const name = codexName(e), rec = codexRecord(e), tail = rec ? ` — ${rec}` : '';
    return [`${name} · ${e.need}${tail}`, `${name} · ${e.need}`, `${name} ${e.need}`];
  });
  let k = 0;
  while (k < 2 && forms.some((f) => textWidth(f[k]) > w)) k++;
  return forms.map((f) => fitText(f[k], w));
}

// A fall's results tell what dealt the hero's wounds, the three that dealt most by their share of
// all he took (Game.stats.wounds), and one tip for the worst kind of them ("slain by" names only the
// last blow, in a crowd often a rat). A win or a quit tells none.
// A boss's share is all his blows, his touch, slams and shots (Player.hurt), and his tip is for both.
export const WOUND_TIPS = {
  boss: "Tip: keep a boss at arm's length, out of the ground he marks",
  mobs: 'Circle foes for gems. Armor, Vitality and Recovery buy time.',
  shots: 'Tip: bolts and blasts are aimed where you stand: keep moving',
};
const SHORT_TIPS = {
  boss: 'Step clear of the marked ground',
  mobs: 'Circle foes. Loop back for gems.',
  shots: 'Keep moving to dodge shots',
};
export function woundLines(res, w = Infinity) {
  const st = res.stats, all = st?.damageTaken;
  if (!res.died || !all || !st.wounds) return [];
  const top = Object.entries(st.wounds).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([who, d]) => `${who} ${Math.round((100 * d) / all)}%`);
  const line = () => 'Wounds: ' + top.join(' · ');
  while (top.length > 1 && textWidth(line()) > w) top.pop();
  const worst = worstWound(res);
  // Backpedalling with a bow aims every volley away from the pack.
  // Teach the timing on early falls. Keep the specific oath advice.
  const bow = worst === 'mobs' && res.hero === 'archer' && res.time < 120 && !res.oaths?.includes('iron');
  const tip = bow ? 'Turn toward the pack as the gold bar fills, then dodge.'
    : worst === 'mobs' && res.oaths?.includes('iron')
    ? 'Under the Oath of Iron, try Vitality and Recovery.' : WOUND_TIPS[worst];
  return [
    [line(), '#c0cbdc'],
    [textWidth(tip) <= w ? tip : bow ? 'Turn to fire, then dodge.' : SHORT_TIPS[worst], '#8b9bb4'],
  ];
}

// One thing to take away from the run, using the same clock, controls and icons as in play.
// The fatal hit itself can fill the orb. Only call out fury held for a few seconds beforehand.
// A win remembers the best cast by kills, then damage (Powers.ultReceipt), including one
// still in flight when the run ended. These details stay here, outside the save.
export function runHighlight(g, reward, w = Infinity) {
  const { result: res, player: p, loot } = g;
  if (!res.died && !res.victory) return null;
  const line = (icon, ...forms) => {
    const text = forms.find(f => textWidth(stripMarkup(f)) + SPR[icon].frames[0].c.width + 4 <= w);
    return text ? { icon, text } : null;
  };
  const name = p.hero.ultName;
  if (res.victory) {
    const best = res.stats.bestUlt, live = g.ultRun;
    const cast = live && (!best || live.kills > best.kills || (live.kills === best.kills && live.dmg > best.dmg)) ? live : best;
    if (cast?.kills || cast?.dmg) {
      const kills = cast.kills ? `${fmtNum(cast.kills)} slain` : '', damage = `${compact(cast.dmg)} damage`;
      return line('fury', `Best {${name}} · ${kills ? kills + ' in one cast · ' : ''}${damage}`, `Best {${name}} · ${kills || damage}`);
    }
  }
  const touch = input.device === 'touch', pad = input.device === 'pad';
  const fire = touch ? 'Tap the fury orb' : `Press ${pad ? padKey('X') : 'SPACE'}`;
  if (res.died) {
    const held = p.furyFullAt == null ? 0 : Math.floor(g.clock - p.furyFullAt);
    if (!p.ultLocked && !p.ult && !g.ultLaunch && p.fury >= 100 && held >= 3) {
      return line('fury', `Fury full for ${held} s · {${fire}} for ${name}`, `Fury full for ${held} s · {${fire}}`);
    }
    if (loot?.potions > 0 && p.potionMul > 0 && g.clock >= loot.drinkAt + LOOT.potion.wait) {
      const drink = touch ? 'Tap the flask' : `Press ${pad ? padKey('RS') : 'C'}`;
      const left = `${loot.potions} potion${loot.potions === 1 ? '' : 's'} left`;
      return line('potion', `${left} · {${drink}} to heal when wounded`, `${left} · {${drink}} to heal`);
    }
  }
  if (!reward?.unsaved && reward?.unlocked?.some(e => e.type === 'ult' && e.id === res.hero)) {
    return line('fury', `${name} unlocked · {${fire}} when fury fills`, `Full fury · {${fire}} for ${name}`, `Full fury · {${fire}} to cast`);
  }
  if (res.died && res.stats?.killedBy === "a Bloater's gas") {
    return line('i_movespeed', 'Bloater gas · {Leave the yellow ring} before it turns green', 'Gas · {Leave the ring} before it turns green');
  }
  if (res.died && res.stats?.killedBy === 'Shieldbearer') {
    return line('i_armor', 'Shieldbearer · {Circle behind} while the shield glints', 'Shield glints · {Circle behind}');
  }
  if (res.died && g.world?.seals?.missed) {
    return line('i_armor', '{Walk over all 3 suns} to heal and take half damage', '{Collect 3 suns} for half damage');
  }
  return null;
}

function drawHighlight(ctx, highlight, cx, y) {
  const icon = SPR[highlight.icon].frames[0].c;
  const x = Math.round(cx - (textWidth(stripMarkup(highlight.text)) + icon.width + 4) / 2);
  ctx.drawImage(icon, x, y - Math.floor((icon.height - 7) / 2));
  drawRich(ctx, highlight.text, x + icon.width + 4, y, { color: '#e8eef6', hi: '#fee761' });
}

// A fall's last blows (Game.result lastBlows, the hardest first) as their line (shared/history.js
// momentsLine) in w: as many as fit whole, never a name cut through; the hardest alone where not
// even two fit (cut to fit at the last, by the draw).
export function blowsLine(blows, w) {
  let n = blows.length;
  while (n > 1 && textWidth(momentsLine(blows.slice(0, n))) > w) n--;
  return momentsLine(blows.slice(0, n));
}

// The results' weapons in `lines` lines of the panel: all of them where they fit; else those that
// dealt most, in their order, and a line for how many more (none where only one line is left).
//   { shown: the weapons to list, more: how many are left out }
export function weaponLines(list, lines) {
  if (lines <= 0) return { shown: [], more: 0 };
  if (lines >= list.length) return { shown: list, more: 0 };
  const keep = Math.max(1, lines - 1), top = new Set([...list].sort((a, b) => b.dmg - a.dmg).slice(0, keep));
  const shown = list.filter((w) => top.has(w));
  return { shown, more: lines > 1 ? list.length - shown.length : 0 };
}

function huntResult(g) {
  const { boltsCut, longPierces } = g.stats;
  if (boltsCut) return `${CRYPT_ARMS.sunward.name} · ${fmtNum(boltsCut)} ${boltsCut === 1 ? 'bolt' : 'bolts'} cut`;
  if (longPierces) return `${CRYPT_ARMS.rimewake.name} · ${fmtNum(longPierces)} extra ${longPierces === 1 ? 'foe' : 'foes'} pierced`;
  const found = g.collectedGear.find(it => it.arm);
  if (found) return `${CRYPT_ARMS[found.arm].name} recovered · ${CRYPT_ARMS[found.arm].short}`;
  const hunt = g.lastHunt;
  if (!hunt) return null;
  const arm = CRYPT_ARMS[hunt.arm];
  return hunt.defeated ? `${hunt.keeper} fell · ${arm.name} still to find` : `Next hunt · ${arm.name} in the deepest room`;
}

// The results' rows for the gold left at Nanni's stall and the gold he paid for gear
// (ResultsOverlay.tally), and the rows that give way on a low screen, the last of them first
// (ResultsOverlay.draw): none is ever a record.
const SPENT_ROW = "Spent at Nanni's";
const SOLD_ROW = 'Sold to Nanni';
const SPARE_ROWS = ['Damage dealt', SOLD_ROW, SPENT_ROW];
// The results' note on what the night's trades did to the bank (shared/trade.js tradeOf of the
// receipt): what the purchases took from it and what the sales paid into it.
const tradeLine = (t) => 'Nanni: ' + [t.drawn && `-${fmtNum(t.drawn)} from the bank`, t.sold && `+${fmtNum(t.sold)} for gear`].filter(Boolean).join(' · ');
// The bank another window spent while this run drew on it (the receipt's short, shared/profile.js
// settleTrades): paid from the unlock bounty as far as the bounty reaches. Null for none.
export function shortLine(r) {
  if (!(r?.short > 0)) return null;
  const paid = Math.min(r.short, bountyOf(r));
  return `Bank spent in another window${paid ? ` · -${fmtNum(paid)} from the unlock bounty` : ''}`;
}

// What the results say of a run the store did not save: one kept to save again for a reason the
// player can act on (the store's retry: a newer save, another run's spoils waiting, a trade waiting
// for an update) in the store's own words; else that its gold isn't saved, and why.
export function unsavedNotice(r) {
  if (r.retry) return r.error;
  const why = r.down ? "the game server can't be reached" : r.error;
  return `This run's gold isn't saved${why ? `: ${why}` : ''}`;
}

// The normal finish and the page-close fallback use identical settlement
// fields, including the original run id, starting equipment and trade ledger.
export function settlementReport(gs, res) {
  return {
    mode: res.mode, map: res.map, diff: res.diff, nightmare: res.nightmare, oaths: res.oaths, hero: res.hero, victory: res.victory, died: res.died, time: res.time, gold: res.gold, picked: res.picked, kills: res.kills, level: res.level, bosses: res.bosses, evolved: res.evolved, evos: res.evos, floor: res.floor,
    gear: res.gear, realTime: res.realTime, found: res.found, copperWeapons: res.copperWeapons,
    effort: res.effort,
    spoils: res.spoils, sealedGear: res.sealedGear, selectSpoils: true, runId: gs.runId, runFrom: gs.runFrom, gearRev: gs.gearRev, gearStart: gs.gearStart,
    // The night's gear trades and bank draws (game/loot/kit.js report), only where the kit was used.
    ...(res.trade && { trade: res.trade }),
  };
}

// A Daily counts only the first try. History, known fusions and first finds
// are local to the browser and do not belong in the settlement payload.
export function recordResults(gs, res) {
  const daily = recordDaily(gs.app.settings, res);
  if (daily?.counted) saveSettings(gs.app.settings);
  saveHistory(recordRun(loadHistory(), res));
  recordFusions(res.evos);
  if (gs.offeredNew?.length) seenBox.add('offered', gs.offeredNew);
  return daily;
}

export class ResultsOverlay {
  constructor(gs) {
    this.touchLayout = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    this.gs = gs;
    this.g = gs.game;
    this.t = 0;
    this.reward = null;
    this.shown = 0;
    this.lockTime = 1;
    this.noSpace = true; // as with level-ups: Space mashed for the ultimate through a fall mustn't leave for the village
    const res = this.g.result || (this.g.finish(false), this.g.result);
    this.res = res;
    this.hunt = huntResult(this.g);
    this.daily = recordResults(gs, res);
    this.blows = res.died && res.lastBlows?.length ? res.lastBlows : null;
    // Quit Run: no win and no fall (Game.finish's died). Its own neutral title, and the title piece.
    this.quit = !res.victory && !res.died;
    // The records as they stood before this run: a row beating one is stamped NEW BEST. All read
    // before submit, which the browser's own store applies at once.
    const prof = gs.app.store.profile;
    // The full Journey includes lands and heroes outside the demo's roster.
    this.journeyBefore = DEMO ? null : journey(prof);
    this.before = { ...prof.best };
    this.evosBefore = new Set(openFor(prof, res.hero).evos); // the recipes known before it (RECIPE LEARNED)
    this.btBefore = prof.bt?.[res.hero] || 0; // his longest run before this one (the NEXT bar's tick)
    // The first night won shows the second circle (shared/profile.js hiddenLock): the results say so.
    this.firstNight = res.victory && res.mode === 's15' && !(prof.wins?.s15 || []).some((n) => n > 0);
    this.first = firstWin(prof, res); // a first win on this map and difficulty: its bounty, read before the save marks it
    this.tallied = this.tally();
    this.rows = this.tallied; // the rows shown: the tallied, less those a low screen leaves out (draw)
    this.ticked = 0; // rows that have ticked in
    this.goldAt = null; // when the gold began to count (this.t)
    this.plan = null; // the gold's cascade (goldSteps): its plan, the stamps in, the last one's moment
    this.stamped = 0;
    this.stampAt = null;
    this.chipsAt = null; // when the UNLOCKED chips began to come in (this.t), and how many were heard
    this.chipsHeard = 0;
    this.landed = false; // the count is done (or skipped): RETURN TO VILLAGE takes a press
    this.landedAt = null; // when the gold landed (this.t): its pop and ring of coins (PAYOUT)
    this.submit();
    // Keep the dawn march going through the tally. The lament starts after the
    // fall animation. Retiring a living hero takes us straight back to camp music.
    playMusic(res.victory ? 'victory' : this.g.player.dead ? 'results' : 'title');
    if (res.victory) sfx('milestone'); // a won night's title slams in with a fanfare (PAYOUT.slam)
    gs.app.ui.focusId = 'camp';
  }

  // The rows: [label, value, record broken]: every record the profile keeps (best) stamped where
  // this run beat it.
  tally() {
    const res = this.res, st = res.stats, b = this.before, ranked = res.mode === 'ranked';
    // The gold the run found (Game.runReport's picked): more than the gold it holds, which is what
    // it banks, where some was spent at Nanni's stall. The record keeps what was found
    // (shared/profile.js applyRun), so the row and its NEW BEST read that figure too.
    const found = Math.max(res.gold, res.picked ?? res.gold);
    // Entering and immediately leaving a run should not announce records
    // for the starting floor, level or a clock that barely started.
    const played = res.victory || res.died || res.level > 1 || res.kills > 0 || found > 0;
    const timeBest = res.mode === 's15' && played && Math.floor(res.time) > (b.s15 || 0);
    const rows = [[ranked ? 'Survived' : 'Time', fmtTime(res.time), timeBest]];
    if (ranked) rows.push(['Rank', rankTitle(res.time), false]);
    // A won Dungeon Run counts as its fourth floor, as the save keeps it (applyRun best.dungeon) and
    // the Records say Conquered; its row is 'Dungeon', as 'Floor reached' would run into the word.
    if (res.mode === 'dungeon') rows.push(res.victory ? ['Dungeon', 'Conquered', 4 > (b.dungeon || 0)] : ['Floor reached', String(res.floor), res.floor > (b.dungeon || 1)]);
    rows.push(
      ['Level', String(res.level), res.level > (b.level || 1)],
      ['Kills', fmtNum(res.kills), res.kills > (b.kills || 0)],
      ['Bosses slain', String(st.bosses), st.bosses > (b.bosses || 0)],
      ['Gold found', fmtNum(found), found > (b.gold || 0)],
    );
    // What a run that shopped paid at the stall (Game.stats.spent: purchases, gambles, potions and
    // services, from tonight's gold or the bank), then what Nanni paid for gear (Game.stats.sold,
    // into the bank). Before Damage dealt, which stays the last row and the first to give way
    // (draw); the sales give way next, then the spending.
    if (st.spent > 0) rows.push([SPENT_ROW, fmtNum(st.spent), false]);
    if (st.sold > 0) rows.push([SOLD_ROW, fmtNum(st.sold), false]);
    rows.push(['Damage dealt', fmtNum(st.damage), false]);
    return rows;
  }

  submit(claimIndices) {
    const res = this.res;
    this.reward = null;
    // SAVE AGAIN starts the gold's count afresh: the unsaved line marks it landed, and a save that
    // then goes through would show +0 GOLD.
    this.landed = false;
    this.landedAt = null;
    this.unlockReveal = undefined; // an unsaved run showed no cards: a save that goes through shows them
    this.hurried = false; // a press since the gold landed: the cards and the spoils come once the ring is out
    this.shown = 0;
    this.goldAt = null;
    this.plan = null;
    this.stamped = 0;
    this.stampAt = null;
    this.report ??= settlementReport(this.gs, res);
    if (claimIndices !== undefined) this.report.claimIndices = claimIndices;
    this.gs.app.store.submitRun(this.report).then((r) => {
      if (r.chooseSpoils) {
        this.selection = new SpoilsSelection(this.gs.app.ui, r.chooseSpoils, indices => {
          this.selection = null;
          this.submit(indices);
        }, r.volatile);
        return;
      }
      // Nothing paid for a run that found gold or won: the store didn't take it, whatever the
      // reason (on static hosting a refused run comes back as a bare zero), and the screen says so.
      this.reward = !r.unsaved && !r.total && (res.gold > 0 || res.victory) ? { ...r, unsaved: true } : r;
    });
  }

  // When the rows and the weapons have all ticked in.
  get rowsEnd() {
    return TALLY.rows + this.rows.length * TALLY.row + Math.min(6, this.res.weapons.length) * TALLY.weapon;
  }

  // How long the gold counts: the more, the longer.
  goldFor(total) {
    return TALLY.goldMin + (TALLY.goldMax - TALLY.goldMin) * clamp(Math.log10(total + 1) / 4, 0, 1);
  }

  // Everything shown at once.
  skip() {
    this.t = Math.max(this.t, this.rowsEnd + TALLY.gap);
    this.ticked = this.rows.length;
    this.stampAt = null;
    if (this.reward && !this.reward.unsaved) {
      this.shown = this.reward.total;
      this.land();
    }
  }

  // Home through the village's gate, the run's hero (again: the hero menu's and the trial screen's
  // focus on PLAY and BEGIN). After a run that opened a land or a trial the trial screen starts at
  // its destinations instead, where the new one is (ModeScreen.enter).
  home(hero) {
    const app = this.gs.app;
    if (this.route) {
      const { hero, mode, map, diff, nightmare } = this.route;
      Object.assign(app.choice, { hero, mode, map, diff, nightmare, daily: null, oaths: [] });
    } else app.choice.hero = hero;
    // The destination step carries Ranked's one-time introduction to endless Elite.
    const again = this.route ? this.route.mode !== 'ranked' || !!app.settings.rankedNote : !this.opened;
    // Carry the reason for the suggestion into camp, even if a sale or
    // identification changes what the player can afford on the way.
    app.go('village', { again, atGate: true, ...(this.pick && { suggest: this.pick.id }) });
  }

  showJourney(from) {
    this.journeyFrom = from;
    this.journey.open(this.gs.app.ui);
  }
  // Whether the saved run opened a land or a trial (a map: or mode: unlock).
  get opened() {
    return !this.reward?.unsaved && (this.reward?.unlocks || []).some((k) => k.startsWith('map:') || k.startsWith('mode:'));
  }

  land() {
    if (this.landed) return;
    this.landed = true;
    // A new hero, land or trial: its card (UnlockReveal) rings the unlock's bell as it comes
    // (PAYOUT.reveal), not the notes or the chips as they show now.
    if (unlockCards(this.reward?.unlocks).length && !this.reward.ranked?.personalBest) this.announced = true;
    if (this.reward && this.reward.total > 0) {
      sfx('thunk');
      this.landedAt = this.t; // the total's pop and ring of coins (burst)
    }
  }

  // A win's backdrop: a sunrise (a warm sky, slow rays from the sun under the panel). A fall's
  // stays cold: the dark over the drained world.
  backdrop(ctx, W, H) {
    if (!this.res.victory) {
      dim(ctx, W, H, Math.min(0.85, this.t * 1.5));
      return;
    }
    const k = clamp(this.t * 1.2, 0, 1);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, 'rgba(26,16,48,0.92)');
    sky.addColorStop(0.55, 'rgba(116,44,52,0.86)');
    sky.addColorStop(0.85, 'rgba(247,118,34,0.8)');
    sky.addColorStop(1, 'rgba(254,231,97,0.85)');
    ctx.globalAlpha = k;
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H + 10);
    ctx.rotate(this.t * 0.05);
    ctx.globalAlpha = 0.12 * k;
    ctx.fillStyle = '#fff3a8';
    for (let i = 0; i < 16; i++) {
      ctx.rotate(TAU / 16);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W + H, -12);
      ctx.lineTo(W + H, 12);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // The gold landed: a ring of coins thrown out from the total, falling as they fade (PAYOUT.ring).
  burst(ctx, cx, cy) {
    if (this.landedAt == null) return;
    const k = (this.t - this.landedAt) / PAYOUT.ring;
    if (k >= 1) return;
    const e = ease.outCubic(k), frames = SPR.coin.frames;
    ctx.globalAlpha = 1 - k * k;
    for (let i = 0; i < PAYOUT.coins; i++) {
      const a = (i * TAU) / PAYOUT.coins + 0.26;
      const x = cx + Math.cos(a) * (20 + 50 * e), y = cy + Math.sin(a) * (8 + 22 * e) + 10 * k * k;
      ctx.drawImage(frames[(i + Math.floor(this.t * 12)) % frames.length].c, Math.round(x - 3), Math.round(y - 3));
    }
    ctx.globalAlpha = 1;
  }

  // A won night's gold counting: coins falling behind the panel, one every PAYOUT.every s at fixed
  // places, none new once it has landed (those in the air fall on out).
  rain(ctx, W, H) {
    if (this.goldAt == null) return;
    const at = this.t - this.goldAt, frames = SPR.coin.frames;
    const last = Math.min(Math.floor(((this.landedAt ?? this.t) - this.goldAt) / PAYOUT.every), Math.floor(at / PAYOUT.every));
    for (let n = Math.max(0, Math.floor((at - (H + 14) / 110) / PAYOUT.every)); n <= last; n++) {
      const v = 110 + 5 * ((n * 5) % 7), y = (at - n * PAYOUT.every) * v - 7;
      if (y > H) continue;
      ctx.drawImage(frames[(n + Math.floor(this.t * 10)) % frames.length].c, Math.round(W * RAIN_X[n % RAIN_X.length]) - 3, Math.round(y));
    }
  }

  // A won night's hero on the stage beside the panel (its left edge m), his final look at a whole
  // scale where the margin holds him (none on a narrow screen), coming in with the rows.
  stage(ctx, m, y, cap) {
    const pose = heroPose(this.g.player);
    const pf = pose.frames[pose.fps ? Math.floor(this.t * pose.fps) % pose.frames.length : 0].c;
    const ps = pf.width * 2 + 6 <= m ? 2 : pf.width + 6 <= m ? 1 : 0;
    if (!ps) return;
    const feet = y + Math.min(104, cap - 6), hx = Math.round((m - pf.width * ps) / 2);
    ctx.globalAlpha = clamp((this.t - (TALLY.rows - 0.2)) * 5, 0, 1);
    ctx.fillStyle = 'rgba(24,20,37,0.4)';
    ctx.fillRect(hx + 2 * ps, feet - ps, (pf.width - 4) * ps, 2 * ps);
    ctx.fillRect(hx + 4 * ps, feet + ps, (pf.width - 8) * ps, ps);
    ctx.drawImage(pf, hx, feet - pf.height * ps, pf.width * ps, pf.height * ps);
    ctx.globalAlpha = 1;
  }

  draw(ctx, W, H, dt) {
    const ui = this.gs.app.ui, app = this.gs.app, res = this.res;
    const saved = this.reward && !this.reward.unsaved;
    if (this.journeyBefore && saved) this.journey ??= new RunJourney(this.journeyBefore, app.store.profile, res, this.reward);
    // Freeze the reveal clock while browsing. A route is only applied at home, after
    // every card and gear decision has been handled by the ordinary results flow.
    if (this.journeyFrom) {
      this.backdrop(ctx, W, H);
      const action = this.journey.draw(ctx, ui, W, H, dt);
      if (action) {
        if (action !== 'back') {
          this.route = action;
          this.hurried = true;
        }
        ui.focus(this.journeyFrom === 'finds_journey' && this.route ? 'finds_keep' : this.journeyFrom);
        ui.lock(0.2);
        this.journeyFrom = null;
      }
      return null;
    }
    if (this.selection) {
      this.backdrop(ctx, W, H);
      this.selection.draw(ctx, W, H, dt);
      return null;
    }
    // A new hero, land or trial gets a card of its own (ui/recruit.js) once the gold has landed and
    // stood PAYOUT.reveal s (once its ring of coins is out, after a press), before the spoils (which
    // wait as long); its note line stays among the others; the card rings its own bell (land).
    const settled = this.landed && (this.landedAt == null || this.t - this.landedAt >= (this.hurried ? PAYOUT.ring : PAYOUT.reveal));
    if (settled && this.unlockReveal === undefined) {
      const cards = this.reward?.unsaved ? [] : unlockCards(this.reward?.unlocks);
      this.unlockReveal = cards.length ? new UnlockReveal(app, cards) : null;
    }
    if (this.unlockReveal && !this.unlockReveal.done) {
      this.backdrop(ctx, W, H);
      this.unlockReveal.draw(ctx, W, H, dt);
      if (this.unlockReveal.done) {
        ui.focus('camp');
        ui.lock(0.3);
      }
      return null;
    }
    const pending = !this.reveal && settled ? app.store.pendingReveal : null;
    if (pending && pending.id === this.gs.runId) {
      this.reveal = new SpoilsReveal(app, pending, this.journey ? () => this.showJourney('finds_journey') : null);
    }
    if (this.reveal?.collected) {
      this.home(this.reveal.receipt.hero);
      return null;
    }
    if (this.reveal && !this.reveal.done) {
      this.backdrop(ctx, W, H);
      this.reveal.draw(ctx, W, H, dt);
      if (this.reveal.deferred) {
        app.go('title', { focus: 'spoils' });
      } else if (this.reveal.done) {
        ui.focus('camp');
        ui.lock(0.3);
      }
      return null;
    }
    if (this.route && settled) {
      this.home(res.hero);
      return null;
    }
    this.t += dt;
    // Any key, click or tap before the end shows it all.
    if (!this.landed && this.t > 0.3 && (input.anyKey || input.mouse.clicked)) {
      this.skip();
      input.mouse.clicked = false;
      ui.lock(Math.max(ui.lockT, 0.25)); // never cutting short the second the results open with
    } else if (this.landed && ui.lockT <= 0 && (input.anyKey || input.mouse.clicked)) this.hurried = true;
    this.backdrop(ctx, W, H);
    if (res.victory) this.rain(ctx, W, H);
    // A Survival win on a map spent in the sun (its look's sun) sees no dawn: a victory, as the Dungeon's.
    const sunlit = res.mode === 's15' && BIOMES[MAPS[res.map]?.look]?.sun;
    const title = res.victory ? (res.mode === 'dungeon' || sunlit ? 'Victory' : 'Dawn Breaks') : this.quit ? 'Run Ended' : 'You Have Fallen';
    const cols = res.victory ? ['#ffffff', '#fee761', '#feae34', '#f77622', '#be4a2f'] : this.quit ? ['#ffffff', '#e8eef6', '#c0cbdc', '#8b9bb4', '#5a6988'] : ['#f6757a', '#e43b44', '#a22633', '#5c0f1c', '#3e2731'];
    const L = logo(title.toUpperCase(), cols);
    const s = Math.min(1, (W - 20) / L.width);
    // At low heights the full logo costs more than three tally rows. Share a
    // header with the hero so that even a six-row Dungeon receipt can fit.
    // Keep 130 px for that receipt and 28 for the footer when possible.
    const shortHeader = H < 228, panelTop = shortHeader ? clamp(H - 158, 20, 26) : 24 + L.height * s;
    const edge = Math.max(9, Math.round(W / 2) - 168);
    // A win's title slams in from larger (PAYOUT.slam); a fall's or a quit's fades in.
    const pop = res.victory && this.t < PAYOUT.slam ? 1.6 - 0.6 * ease.outBack(this.t / PAYOUT.slam) : 1, ts = s * pop;
    ctx.globalAlpha = clamp(this.t * (res.victory ? 8 : 2), 0, 1);
    if (shortHeader) drawText(ctx, title, edge, Math.floor(panelTop / 2) - 8, { font: 'heading', color: cols });
    else ctx.drawImage(L, Math.round(W / 2 - (L.width * ts) / 2), Math.round(8 + (L.height * (s - ts)) / 2), Math.round(L.width * ts), Math.round(L.height * ts));
    ctx.globalAlpha = 1;
    // In Survival the map the night was spent on ('Sir Aldric · The Frostfell'; data/maps.js), each
    // map's the same 15-minute night; elsewhere the trial and its length.
    const where = res.mode === 's15' && Object.hasOwn(MAPS, res.map ?? '') ? MAPS[res.map].name : `${MODES[res.mode].name} ${MODES[res.mode].sub}`;
    // And the heat of its oaths (data/oaths.js), if it was sworn under any.
    const heat = heatOf(res.oaths || []);
    let sub = `${HEROES[res.hero].name} · ${where}${res.nightmare ? ` · ${NIGHTMARE.name}` : ''}${heat ? ` · Oaths ${heat}` : ''}`;
    if (res.died && res.stats.killedBy) sub += ` · slain by ${res.stats.killedBy}`;
    const subW = shortHeader ? W - 2 * edge - 10 - textWidth(title, 'heading') : W - 8;
    drawText(ctx, fitText(sub, subW), shortHeader ? W - edge : W / 2, shortHeader ? Math.floor(panelTop / 2) - 4 : panelTop - 12, { align: shortHeader ? 'right' : 'center', color: res.victory ? '#feae34' : '#8b9bb4' });
    if (this.t < TALLY.rows - 0.2) return null;
    // Personal bests and anything this run unlocked, shown above the gold once it has landed; a
    // fall's wounds over them, in what room is left (below). Their room is kept from the moment
    // the store answers, as the unlocked's is, so nothing moves when they show (nor the weapons,
    // which give way to them on a low screen). Each [text, colour, kind]: 'card' for a line a
    // card of its own tells again (unlockCards: a new hero, land or trial), 'recipe' for the
    // recipes learned; on a screen too low for them those give way (below).
    const notes = this.hunt ? [[this.hunt, '#fee761']] : [];
    if (this.reward) {
      const rk = this.reward.ranked;
      if (rk) notes.push(rk.personalBest ? ['★ NEW PERSONAL BEST ★', '#63c74d'] : [`Personal best: ${fmtTime(rk.best)}`, '#8b9bb4']);
      if (this.daily) notes.push([this.daily.counted ? `DAILY NIGHT · day ${this.daily.streak} in a row · share it from RECORDS` : 'DAILY NIGHT · practice: the first try today counted', '#8fb8ff']);
      // A night won under more heat of oaths than this hero had won under (shared/profile.js oh).
      if (this.reward.heatBest) notes.push([`★ OATHS ${this.reward.heat} · ${HEROES[res.hero].name.toUpperCase()}'S BEST ★`, '#f6757a']);
      // A first win on this map and difficulty, where the store paid it.
      const firstWon = this.first && this.reward.bonus > this.first && !this.reward.unsaved;
      if (firstWon) notes.push([`FIRST WIN · ${MAPS[res.map].name.toUpperCase()} · ${DIFFS[res.diff].name.toUpperCase()} · +${fmtNum(this.first)} GOLD`, '#fee761']);
      for (const k of this.reward.unlocks || []) notes.push([unlockText(k), '#fee761', !this.reward.unsaved && unlockCards([k]).length ? 'card' : '']);
      if (!this.reward.unsaved) {
        // The evolutions this run made for the first time (read after the save, as this.near is):
        // their relics are named on the cards from now on. One line, however many.
        this.learned ??= openFor(this.gs.app.store.profile, res.hero).evos.filter((id) => !this.evosBefore.has(id));
        const n = this.learned.length;
        if (n) notes.push([n === 1 ? `RECIPE LEARNED · ${WEAPONS[this.learned[0]].name} · its relic is named from now on` : `${n} RECIPES LEARNED · their relics are named from now on`, '#9ee562', 'recipe']);
      }
      if (this.reward.gearConflict) notes.push(['Gear moved during the run. Current slots kept.', '#c28569']);
      if (this.reward.spoilsGold) notes.push([`Excess gear sold · +${fmtNum(this.reward.spoilsGold)} gold`, '#feae34']);
      const t = tradeOf(this.reward);
      if (t && (t.drawn || t.sold)) notes.push([tradeLine(t), '#feae34']);
      const short = shortLine(this.reward);
      if (short) notes.push([short, '#c28569']);
      // The first night won reveals the second circle: told here, its weapons marked NEW in the
      // Codex (ui/ladder.js isNewEntry).
      const circle = this.firstNight && !this.reward.unsaved;
      if (circle) notes.push([`THE SECOND CIRCLE STIRS · ${SECOND_CIRCLE} weapons revealed`, '#fee761']);
      if (this.landed && !this.announced && (this.reward.unlocks?.length || rk?.personalBest || circle || this.learned?.length || firstWon)) {
        this.announced = true;
        sfx(rk?.personalBest ? 'record' : 'unlock');
      }
    }
    // The weapons beside the rows, or under them on a narrow screen.
    const pw = Math.min(W - 16, 340), side = pw >= 330, nw = Math.min(6, res.weapons.length);
    if (this.woundWidth !== pw) {
      this.woundWidth = pw;
      this.wounds = woundLines(res, pw - 12);
    }
    const highlight = runHighlight(this.g, this.reward, pw - 12);
    // Keep room for a concrete next-run action before a second page's worth of unlocks.
    // A victory highlight takes only spare room, never displacing a first win's rewards.
    const adviceH = res.died && highlight ? 10 : 0;
    // What the run opened (reward.unlocked, from applyRun), in rows of an icon and a name each
    // under UNLOCKED, and the one or two locks nearest to opening, told under the gold. Their room
    // is kept from the moment the store answers, so nothing moves when they show. They take the
    // room the rows and weapons leave (tight: what those, the notes and the gold need), the panel
    // growing for them where the screen allows; on a low screen the locks give way first, then
    // the rows of the unlocked down to one. The gold's block and the lines under it stand on a
    // foot of 4 px (the 59 of need, 182 of base), clear of the frame's trim and bracket, which would
    // cut the last line's descenders.
    const unlocked = saved ? this.reward.unlocked || [] : [];
    const near = saved ? (this.near ??= nearestLocks(this.gs.app.store.profile, 2)) : [];
    const buttonH = this.touchLayout && H >= 380 ? Math.min(32, Math.floor(H / 18)) : 14;
    const session = saved && this.reward.volatile && typeof app.store.exportSave === 'function';
    const extraRow = session && H >= 380 ? buttonH + 6 : 0;
    const cap = H - 14 - buttonH - extraRow - panelTop, rowStep = H < 182 ? 9 : 10;
    let shownW = nw; // the weapons' lines (weaponLines): fewer than the weapons where they give way
    // The rows that give way do so for this frame only: taken from the full tally each frame, so a
    // window made taller again shows them again.
    this.rows = this.tallied;
    // At the embed size two rows of unlocks and the advice can fit alongside the
    // biggest wounds by narrowing the gap below the tally from seven pixels to two.
    const inset = shortHeader || adviceH && side ? 11 : 16;
    const need = () => inset + Math.max(this.rows.length * rowStep, side ? shownW * 15 : 0) + (side || !shownW ? 0 : shownW * 15 + 4) + notes.length * 10 + 59;
    let tight = need();
    // The rows give way before the unlocked do: where not even one row of them fits under the rows
    // (a 240-high screen), Damage dealt is left out, so it is not pushed under the chips. It is
    // never a record, and each weapon's damage is told beside it. (Not where the weapons beside
    // the rows are the longer column: that frees nothing.)
    if (cap - tight < (unlocked.length ? UNLOCK_ROW : 0) + adviceH && this.rows[this.rows.length - 1][0] === 'Damage dealt' && (!side || this.rows.length * rowStep > nw * 15)) {
      this.rows = this.rows.slice(0, -1);
      this.ticked = Math.min(this.ticked, this.rows.length);
      tight = need();
    }
    let chips = chipRows(unlocked, pw - 16);
    const fit = Math.max(1, Math.floor((cap - tight - adviceH) / UNLOCK_ROW));
    // More rows than fit: a page at a time (chipView), each row with room at its end for its "1/2".
    if (chips.length > fit) chips = chipRows(unlocked, pw - 16 - 10 - textWidth('9/9'));
    const nChips = Math.min(chips.length, fit);
    let unH = unlocked.length ? nChips * UNLOCK_ROW : 0;
    // Where even that is more than the panel holds (a low screen: a full build's weapons down from
    // the top met the gold, the notes and the unlocked up from the foot, printed over them), Damage
    // dealt and the weapons give way in turn, the weapons that dealt least first, a line saying how
    // many more; side by side, each only while its column is the longer. A run that shopped has a
    // row more (tally), and it goes as Damage dealt does, right after it (SPARE_ROWS): so on a
    // screen too low for it the results are laid out as they would be without it. Then the notes
    // a card of its own tells again give way, the last first, then the recipes' note, so a first
    // win's many notes leave the unlocked their row at the 480x270 embed size; where not even one
    // row of them fits after all that, they are left out rather than printed over the rows (the
    // Codex marks what opened NEW).
    while (tight + unH > cap) {
      const rowsH = this.rows.length * rowStep, wH = shownW * 15;
      if (SPARE_ROWS.includes(this.rows[this.rows.length - 1][0]) && (!side || rowsH >= wH)) {
        this.rows = this.rows.slice(0, -1);
        this.ticked = Math.min(this.ticked, this.rows.length);
      } else if (shownW > 1 && (!side || wH >= rowsH)) shownW--;
      else {
        const card = notes.findLastIndex((n) => n[2] === 'card'), at = card >= 0 ? card : notes.findIndex((n) => n[2] === 'recipe');
        if (at < 0) break;
        notes.splice(at, 1);
      }
      tight = need();
    }
    if (tight + unH > cap) unH = 0;
    // On a very short and narrow screen even one weapon under the tally
    // can print through the payout. Never draw into the gold or next goal.
    if (tight > cap && !side && shownW) {
      shownW = 0;
      tight = need();
    }
    if (tight > cap && notes.length) {
      // When several notices remain, cycle through the space above the gold.
      // A full-size last page keeps the receipt still while the notices change.
      const room = Math.max(0, notes.length - Math.ceil((tight - cap) / 10));
      const page = room ? Math.floor((this.t - (this.landedAt ?? this.t)) / TALLY.page) % Math.ceil(notes.length / room) : 0;
      const first = Math.min(page * room, notes.length - room);
      notes.splice(0, notes.length, ...notes.slice(first, first + room));
      tight = need();
    }
    // A fall's wounds, their tip (woundLines) and its last blows (blowsLine) take the room the rest
    // leaves, the last of them giving way first, before the nearest locks do, so on a 480x270
    // screen they never push a fall's unlocked down onto its sixth weapon.
    // One tip per fall. Prefer a specific action to the general tip, even if only one
    // line fits. The Armory still recommends a rank for the worst source of damage.
    const feature = highlight && cap - tight - unH >= 10;
    const wounds = feature ? this.wounds.slice(0, 1) : this.wounds.slice();
    if (this.blows) wounds.push([blowsLine(this.blows, pw - 12), '#f6757a']);
    if (feature) {
      notes.unshift([highlight.text, null, 'highlight']);
      tight += 10;
    }
    const nWounds = clamp(Math.floor((cap - tight - unH) / 10), 0, wounds.length);
    notes.unshift(...wounds.slice(0, nWounds));
    tight += nWounds * 10;
    const base = 182 + notes.length * 10 + (side ? 0 : shownW * 15 - 10);
    const nNear = clamp(Math.floor((cap - tight - unH) / 10), 0, near.length);
    const ph = Math.min(cap, Math.max(base, tight + unH + nNear * 10));
    const x = Math.round(W / 2 - pw / 2), y = Math.round(panelTop);
    panel(ctx, x, y, pw, ph, res.victory ? { trim: ['#fee761', '#be4a2f'], rivets: true } : {});
    if (res.victory) this.stage(ctx, x, y, cap);
    // The rows, one by one, each with a tick; a record broken stamped NEW BEST.
    const due = Math.min(this.rows.length, Math.floor((this.t - TALLY.rows) / TALLY.row) + 1);
    while (this.ticked < due) {
      const [, , best] = this.rows[this.ticked++];
      sfx(best ? 'pick' : 'tally', { pitch: 1 + this.ticked * 0.04 });
    }
    let ty = y + 8;
    this.rows.slice(0, this.ticked).forEach(([k, v, best], i) => {
      drawText(ctx, k, x + 8, ty, { color: '#8b9bb4' });
      drawText(ctx, v, x + 108, ty, { align: 'right', color: best ? '#fee761' : '#c0cbdc' });
      if (best) {
        // Stamped: twice the size for a moment, then set (whole pixels, the font stays crisp).
        const pop = this.t - (TALLY.rows + i * TALLY.row) < 0.12 ? 2 : 1;
        const c = textCanvas('NEW BEST', ['#ffffff', '#9ee562', '#63c74d'], '#181425');
        ctx.drawImage(c, x + 112, Math.round(ty - 1 - (c.height * (pop - 1)) / 2), c.width * pop, c.height * pop);
      }
      ty += rowStep;
    });
    // The weapons, after the rows.
    const wFrom = TALLY.rows + this.rows.length * TALLY.row;
    let wy = side ? y + 8 : y + 14 + this.rows.length * rowStep;
    const wx = side ? x + 166 : x + 8;
    // The one that dealt the most, marked MVP, where there are two or more.
    const mvp = res.weapons.length > 1 ? res.weapons.slice(0, 6).reduce((a, w) => (w.dmg > a.dmg ? w : a)) : null;
    const { shown: weapons, more } = weaponLines(res.weapons.slice(0, 6), shownW);
    weapons.forEach((w, j) => {
      if (this.t < wFrom + j * TALLY.weapon) return;
      const def = WEAPONS[w.id], star = w === mvp && w.dmg > 0;
      // Total damage relative to the MVP. Keep the per-second number alongside
      // it for weapons picked up late, and the strip clear of both numbers.
      if (mvp?.dmg > 0) {
        const width = x + pw - 8 - (wx + 18);
        ctx.fillStyle = '#30364e';
        ctx.fillRect(wx + 18, wy + 11, width, 2);
        ctx.fillStyle = star ? '#feae34' : '#6fb8b0';
        ctx.fillRect(wx + 18, wy + 11, Math.round(width * w.dmg / mvp.dmg), 2);
      }
      ctx.drawImage(SPR[def.icon].frames[0].c, wx, wy - 3);
      const name = fitText(def.name, x + pw - 74 - wx - 18 - (star ? textWidth('MVP') + 4 : 0));
      drawText(ctx, name, wx + 18, wy + 1, { color: def.evolved ? '#f77622' : '#c0cbdc' });
      if (star) drawText(ctx, 'MVP', wx + 18 + textWidth(name) + 4, wy + 1, { color: ['#ffffff', '#fee761', '#feae34'] });
      const secs = Math.max(1, res.time - (w.since || 0));
      drawText(ctx, `${fmtNum(w.dmg)}  ${fmtNum(w.dmg / secs)}/s`, x + pw - 8, wy + 1, { align: 'right', color: '#feae34' });
      wy += 15;
    });
    if (more && this.t >= wFrom + weapons.length * TALLY.weapon) drawText(ctx, `+${more} more`, wx + 18, wy + 1, { color: '#8b9bb4' });
    // The gold, counting up once the rows are in and the store has answered; then what next.
    const gy = y + ph - 55 - nNear * 10;
    notes.forEach(([text, color, kind], i) => {
      if (i >= nWounds && !this.landed) return;
      const ny = gy - 4 - (notes.length - i) * 10;
      if (kind === 'highlight') drawHighlight(ctx, highlight, W / 2, ny);
      else drawText(ctx, fitText(text, pw - 12), W / 2, ny, { align: 'center', color });
    });
    if (this.landed && unH) {
      this.chipsAt ??= this.t;
      const pages = chipPages(chips, nChips), view = chipView(pages, this.t - this.chipsAt);
      // Each chip's first showing: the unlock's bell with the first, a note a step up the scale each.
      if (view.first) {
        const upto = pages.slice(0, view.page).reduce((n, rows) => n + rows.flat().filter((c) => c.e).length, 0) + view.shown;
        while (this.chipsHeard < upto) {
          if (!this.announced) {
            this.announced = true;
            sfx('unlock');
          }
          sfx('reveal', { pitch: stepPitch(this.chipsHeard++) });
        }
      }
      const rows = pages[view.page], tail = pages.length > 1 ? `${view.page + 1}/${pages.length}` : '';
      let left = view.shown;
      rows.forEach((row, r) => {
        const k = row.filter((c) => c.e).length;
        drawChips(ctx, row, W / 2, gy - 6 - notes.length * 10 - unH + r * UNLOCK_ROW, r === rows.length - 1 ? tail : '', clamp(left, 0, k));
        left -= k;
      });
    }
    const unsaved = this.reward?.unsaved;
    const counting = this.reward && !unsaved && this.t >= this.rowsEnd + TALLY.gap;
    if (unsaved) {
      drawText(ctx, fitText(unsavedNotice(this.reward), pw - 12), W / 2, gy, { align: 'center', color: '#e43b44' });
      this.landed = true;
    } else if (counting) {
      // The gold picked up, the wage for the time on the clock (shared/progress.js wage) and a
      // win's bonus, as a cascade (goldSteps). The gold as credited (runReward gold: within the cap,
      // with gear sold), so the line adds up; a reward without it falls back to what was picked up.
      const r = this.reward, total = r.total, gold = r.gold ?? res.gold;
      this.goldAt ??= this.t;
      const plan = (this.plan ??= goldSteps({ ...r, gold, first: this.first }, this.goldFor(total))), at = this.t - this.goldAt;
      if (!total) this.land(); // nothing to count
      if (!this.landed) {
        if (!this.stamped) {
          const k = plan.count > 0 ? clamp(at / plan.count, 0, 1) : 1, before = this.shown;
          this.shown = plan.countTo * ease.outCubic(k);
          // A coin a twentieth of the way, climbing in pitch.
          const step = Math.max(1, plan.countTo / 20);
          if (Math.floor(this.shown / step) > Math.floor(before / step)) sfx('coin', { pitch: 1 + 0.6 * (this.shown / Math.max(1, plan.countTo)) });
        }
        // Each stamp in its turn: the total steps up to it, a step on up the scale past the coins.
        while (this.stamped < plan.stamps.length && at >= plan.stamps[this.stamped].at) {
          this.shown = plan.stamps[this.stamped++].to;
          this.stampAt = this.t;
          sfx('stamp', { pitch: stepPitch(3 + this.stamped) });
        }
        if (at >= plan.end) {
          this.shown = total;
          this.land(); // the thunk, on the last stamp
        }
      }
      // The formula, built as its stamps land: laid out as its whole line, so nothing moves; the
      // newest part gold for a moment.
      const w = pw - 12, parts = total || gold ? goldParts(r, gold, res.time, plan, w)
        : ['Collect coins and survive longer'];
      const n = this.landed ? parts.length : 1 + this.stamped;
      const line = parts.join(''), fresh = n > 1 && this.stampAt != null && this.t - this.stampAt < 0.4;
      if (textWidth(line) > w) drawText(ctx, fitText(parts.slice(0, n).join(''), w), W / 2, gy, { align: 'center', color: '#8b9bb4' });
      else {
        const x0 = Math.round(W / 2 - textWidth(line) / 2), done = parts.slice(0, n - 1).join('');
        if (done) drawText(ctx, done, x0, gy, { color: '#8b9bb4' });
        drawText(ctx, parts[n - 1], x0 + textWidth(done), gy, { color: fresh ? '#fee761' : '#8b9bb4' });
      }
      // The total flashes white as a stamp lands (held gold with FLASHES: SOFT).
      const hot = !this.g.settings?.softFlash && this.stampAt != null && this.t - this.stampAt < 0.12;
      const c = textCanvas(total ? `+${fmtNum(Math.floor(this.shown))} GOLD` : 'NO GOLD BANKED', hot ? ['#ffffff', '#ffffff', '#fee761'] : ['#fff3a8', '#fee761', '#feae34'], '#181425');
      // And pops to three times as it lands (PAYOUT.pop), where the panel is wide enough.
      const big = this.landedAt != null && this.t - this.landedAt < PAYOUT.pop && c.width * 3 <= pw - 8 ? 3 : 2;
      ctx.drawImage(c, Math.round(W / 2 - (c.width * big) / 2), gy + 9 - Math.round((c.height * (big - 2)) / 2), c.width * big, c.height * big);
    } else if (!this.reward) drawText(ctx, 'Counting your spoils…', W / 2, gy + 6, { align: 'center', color: '#8b9bb4' });
    const prof = app.store.profile;
    // The rank the Armory line names and UPGRADES opens on (recommendedArmoryRank: a fall's own first),
    // worked out once for each answer of the store.
    if (this.landed && this.reward && (this.pickFor !== this.reward || this.pickProf !== prof)) {
      this.pickFor = this.reward;
      this.pickProf = prof;
      this.pick = recommendedArmoryRank(prof, res);
      this.advice = armoryLine(prof, this.pick, res.oaths?.includes('iron') ? null : res.hero);
    }
    const armoryRank = this.landed && this.reward ? this.pick : null;
    if (this.landed && this.reward) {
      // What next: the next goal, and what the gold buys.
      nearLines(near.slice(0, nNear), pw - 12).forEach((line, i) => drawText(ctx, line, W / 2, y + ph - 24 - (nNear - i) * 10, { align: 'center', color: '#c28569' }));
      const goal = nextGoal(prof), bw = 40, bar = heroGoalBar(goal, res, pw - 12 - bw - 4), ny = y + ph - 24;
      if (bar) {
        // The distance as a bar before its words (heroGoalBar, in the form that fits); a pale tick
        // where his longest run before this one stood, if it went further.
        const text = fitText(bar.text, pw - 12 - bw - 4), bx = Math.round(W / 2 - (bw + 4 + textWidth(text)) / 2);
        codexBar(ctx, bx, ny + 2, bw, bar.k, '#feae34');
        const was = this.btBefore / bar.need;
        if (was > bar.k && was < 1) {
          ctx.fillStyle = '#ead4aa';
          ctx.fillRect(bx + 1 + Math.round((bw - 2) * was), ny + 1, 1, 6);
        }
        drawText(ctx, text, bx + bw + 4, ny, { color: '#feae34' });
      } else drawText(ctx, nextLine(goal, pw - 12), W / 2, ny, { align: 'center', color: '#feae34' });
      if (!session || extraRow) {
        const advice = this.reward.volatile ? 'Session only · Load your file in Options next time' : this.advice;
        drawText(ctx, fitText(advice, pw - 12), W / 2, y + ph - 14, { align: 'center', color: this.reward.volatile ? '#feae34' : '#c0cbdc' });
      }
    }
    this.burst(ctx, W / 2, gy + 18);
    ui.begin(dt);
    if (unsaved && this.reward.down && button(ctx, ui, 'resubmit', Math.round(W / 2 - 50), gy + 10, 100, 13, 'SAVE AGAIN')) this.submit();
    const by = Math.min(H - 6 - buttonH - extraRow, y + ph + 6);
    const beforeSpoils = this.landed && !this.reveal && !!this.gs.runId && app.store.pendingReveal?.id === this.gs.runId;
    const showJourney = !!this.journeyBefore && !unsaved;
    const bw = showJourney ? Math.min(110, Math.floor((W - 28) / 3)) : 100;
    const firstX = Math.round(W / 2 - (showJourney ? 1.5 * bw : bw) - 6);
    const nextX = firstX + bw + (showJourney ? 6 : 12);
    // A new hero's card still to come (settled, above): a press brings it on, never leaves it unseen.
    const beforeCards = this.landed && this.unlockReveal === undefined && !unsaved && unlockCards(this.reward?.unlocks).length > 0;
    // Return to this hero or spend the spoils. Before the tally lands, a press only reveals it.
    const home = this.landed ? (showJourney && bw < 108 ? 'VILLAGE' : 'RETURN TO VILLAGE') : (bw < 85 ? 'RESULTS' : 'SHOW RESULTS');
    if (button(ctx, ui, 'camp', firstX, by, bw, buttonH, home, { color: this.landed ? '#fee761' : '#8b9bb4', disabled: beforeSpoils })) {
      if (this.landed && !beforeCards) this.home(res.hero);
      else if (!this.landed) this.skip();
    }
    if (button(ctx, ui, 'upgrades', nextX, by, bw, buttonH, 'UPGRADES', { disabled: !this.landed || !this.reward || unsaved || beforeSpoils, help: 'Spend gold on lasting upgrades for {every hero}.' }) && !beforeCards) {
      app.choice.hero = res.hero;
      app.go('armory', { afterRun: true, again: !this.opened, focus: armoryRank?.id });
    }
    if (showJourney) {
      const label = this.journey && this.landed && bw >= 86 ? `JOURNEY ${this.journey.after.pct}%` : 'JOURNEY';
      if (button(ctx, ui, 'journey', nextX + bw + 6, by, bw, buttonH, label, { disabled: !this.landed || !this.journey, color: '#9ee562', help: 'See what this run unlocked and choose what to work toward next.' })) this.showJourney('journey');
    }
    if (session && this.landed) {
      const label = this.exportStatus || (extraRow ? 'SAVE TO FILE' : 'SESSION ONLY · SAVE TO FILE');
      const width = Math.min(180, pw - 12);
      if (button(ctx, ui, 'save_result', Math.round((W - width) / 2), extraRow ? by + buttonH + 6 : y + ph - 16,
        width, extraRow ? buttonH : 12, fitText(label, width - 10), {
          color: '#feae34', disabled: beforeSpoils,
          help: 'This device could not save. Keep a file before you leave. Load it in {Options} next time.',
        })) {
        this.exportStatus = downloadSave(app.store) ? 'CHECK DOWNLOADS · SAVE AGAIN' : 'EXPORT FAILED · RETRY';
      }
    }
    ui.end();
    return null;
  }
}
