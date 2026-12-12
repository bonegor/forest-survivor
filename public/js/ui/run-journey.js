// An optional look at the same seven counts as Records, with this run's gains and
// a few adventures the save can actually play. Nothing here writes to the save.
import { HEROES } from '../data/heroes.js';
import { MAPS, FIRST_MAP } from '../data/maps.js';
import { DIFFS, MODES } from '../data/difficulty.js';
import { input } from '../engine/input.js';
import { SPR } from '../engine/sprites.js';
import { fmtClock, clamp } from '../engine/util.js';
import { journey } from '../shared/journey.js';
import {
  canPlay, mapOpen, mapWon, nextHeroUnlock, heroUnlockTime, openFor,
  FEAT, hasFeat, LADDER, RANKS, PROGRESS, FIRST_WIN,
} from '../shared/profile.js';
import { button, panel, drawText, textCanvas, wrapText } from './ui.js';
import { heroCrop, trialScene, SCENE } from './scenes.js';

// Keep the gate's challenge editable. Start new adventures on Normal unless the
// goal itself calls for a harder setting. Never bring a Daily seed or oath along.
export function adventures(p, res, reward) {
  const options = [], hero = res.hero;
  const offer = (goal, who = hero, mode = 's15', map = FIRST_MAP, diff = 'easy', nightmare = false) => {
    if (!canPlay(p, mode, who) || (mode === 's15' && !mapOpen(p, map))) return;
    if (options.some(c => c.hero === who && c.mode === mode && c.map === map && c.diff === diff && c.nightmare === nightmare)) return;
    options.push({ hero: who, mode, map, diff, nightmare, goal });
  };
  const ranked = () => {
    const best = p.ranked[hero] || 0, next = RANKS.find(([min]) => min * 60 > best);
    offer(next ? `Reach ${fmtClock(next[0] * 60)} for ${next[1]}.` : `Beat your best of ${fmtClock(best)}.`, hero, 'ranked', FIRST_MAP, 'hard');
  };
  if (res.mode === 'ranked') ranked();
  const next = nextHeroUnlock(p);
  const land = PROGRESS.mapLadder.find(id => mapOpen(p, id) && !mapWon(p, id));
  if (next && (!land || !p.wins.s15.some(Boolean))) offer(`Survive ${fmtClock(heroUnlockTime(next))} to recruit the ${HEROES[next].title}.`);
  if (land) offer(`First win here earns ${FIRST_WIN.easy} extra gold.`, hero, 's15', land);
  const recruit = reward.unlocks?.find(k => k.startsWith('hero:'))?.slice(5);
  if (recruit && HEROES[recruit] && !openFor(p, recruit).ult) {
    offer(`Survive ${fmtClock(PROGRESS.ultTime)} to unlock ${HEROES[recruit].ultName}.`, recruit);
  }
  const delver = LADDER.find(id => !hasFeat(p, id, FEAT.dungeon));
  if (delver) {
    const after = LADDER[LADDER.indexOf(delver) + 1];
    const goal = !after ? 'Clear all floors to open Ranked.' : p.heroes.includes(after)
      ? `Clear all floors to let the ${HEROES[after].title} enter.` : 'Clear all floors for a Dungeon star.';
    offer(goal, delver, 'dungeon');
  }
  // Once the trail of new lands ends, there are still eight win stars per hero.
  // Offer a missing one, even to a player who has filled out their favourite hero.
  const stars = [
    ['easy', FEAT.survivalHard, FEAT.dungeon], ['medium', FEAT.nightVeteran, FEAT.dungeonVeteran],
    ['hard', FEAT.nightElite, FEAT.dungeonElite], ['hard', FEAT.nightNightmare, FEAT.dungeonNightmare, true],
  ];
  starsFor: for (const who of [hero, ...p.heroes.filter(h => h !== hero)]) {
    for (const [diff, night, dungeon, nightmare] of stars) {
      for (const [mode, bit] of [['s15', night], ['dungeon', dungeon]]) {
        if (hasFeat(p, who, bit) || !canPlay(p, mode, who)) continue;
        const star = diff === 'easy' ? (mode === 's15' ? 'Survival' : 'Dungeon') : nightmare ? 'Nightmare' : DIFFS[diff].name;
        offer(`Win a ${star} star for the ${HEROES[who].title}.`, who, mode, FIRST_MAP, diff, nightmare);
        break starsFor;
      }
    }
  }
  ranked();
  return options;
}

const GOLD = '#fee761', GREEN = '#9ee562', TEXT = '#ead4aa';
function meter(ctx, x, y, w, h, start, end, t) {
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#262b44';
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  const before = Math.round((w - 2) * start), gain = Math.round((w - 2) * (end - start) * clamp(t * 2, 0, 1));
  ctx.fillStyle = '#feae34';
  ctx.fillRect(x + 1, y + 1, before, h - 2);
  if (gain > 0) {
    ctx.fillStyle = GREEN;
    ctx.fillRect(x + 1 + before, y + 1, gain, h - 2);
  }
}

function landscape(ctx, pick, x, y, s, t) {
  const scene = trialScene(pick.mode, true, pick.map);
  const w = SCENE.w * s, h = SCENE.h * s;
  ctx.fillStyle = '#0d0b14';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.drawImage(scene, x, y, w, h);
  const spr = SPR[HEROES[pick.hero].sprite], crop = heroCrop(spr), d = spr.hires || 1;
  const fr = crop.list[Math.floor(t * 8) % crop.list.length], size = Math.min(s / d, (h - 3) / crop.h);
  const sw = Math.round(crop.w * size), sh = Math.round(crop.h * size);
  ctx.drawImage(fr.c, crop.x, crop.y, crop.w, crop.h, x + Math.round((w - sw) / 2), y + h - sh - 2, sw, sh);
}

export class RunJourney {
  constructor(before, p, res, reward) {
    this.before = before;
    this.after = journey(p);
    this.options = adventures(p, res, reward);
    this.index = 0;
  }

  open(ui) {
    this.t = 0;
    ui.focus(this.options.length > 1 ? 'route_next' : 'route_choose');
    ui.lock(0.2);
  }

  draw(ctx, ui, W, H, dt) {
    this.t += dt;
    const wide = W >= 384, w = Math.min(412, W - 12);
    const h = Math.min(H - 10, wide ? 238 : 356), x = Math.round((W - w) / 2), y = Math.round((H - h) / 2);
    panel(ctx, x, y, w, h, { trim: ['#feae34', '#733e39'], rivets: true });
    const left = x + 12, right = x + w - 12, center = Math.round(W / 2);
    const title = textCanvas('JOURNEY', ['#fff6c2', GOLD, '#feae34']);
    ctx.drawImage(title, left - 2, y + 7, title.width * 2, title.height * 2);
    const from = this.before.pct, to = this.after.pct;
    drawText(ctx, from < to ? `${from}% → ${to}%` : `${to}% complete`, right, y + 14, { align: 'right', color: from < to ? GREEN : GOLD });
    meter(ctx, left, y + 30, right - left, 6, from / 100, to / 100, this.t);

    const foot = y + h - 26, top = y + (H < 225 ? 38 : 44);
    const colEnd = wide ? center - 11 : right;
    const step = Math.min(wide ? 21 : 17, Math.max(10, Math.floor((foot - top - (wide ? 6 : 76)) / 7)));
    this.after.parts.forEach(({ label, have, of }, i) => {
      const prev = this.before.parts[i].have, delta = have - prev, ty = top + i * step;
      drawText(ctx, label, left, ty, { color: delta ? GREEN : TEXT });
      drawText(ctx, `${have}/${of}`, colEnd, ty, { align: 'right', color: have === of ? GOLD : '#c0cbdc' });
      if (delta > 0) drawText(ctx, `+${delta}`, colEnd - 48, ty, { align: 'right', color: GREEN });
      if (step >= 15) meter(ctx, left, ty + 10, colEnd - left, 4, prev / of, have / of, this.t - i * 0.035);
    });

    const sx = wide ? center + 10 : left, sy = wide ? top : top + step * 7 + 4;
    const cx = Math.round((sx + right) / 2), n = this.options.length, pick = this.options[this.index];
    ui.begin(dt);
    if (pick) {
      drawText(ctx, n > 1 ? `NEXT RUN · ${this.index + 1}/${n}` : 'NEXT RUN', cx, sy + 4, { align: 'center', color: GOLD });
      const room = foot - sy, compact = !wide && room < 114;
      const scale = room >= 160 ? 2 : room >= 68 ? 1 : 0, ay = sy + 21;
      const beside = compact && scale ? SCENE.w + 6 : 0;
      if (scale) landscape(ctx, pick, compact ? sx : cx - SCENE.w * scale / 2, ay, scale, this.t);
      const tx = Math.round((sx + beside + right) / 2);
      const ty = compact ? ay + 1 : ay + SCENE.h * scale + 4;
      const dest = pick.mode === 's15' ? MAPS[pick.map] : MODES[pick.mode];
      const who = `${HEROES[pick.hero].title} · ${pick.nightmare ? 'Nightmare' : DIFFS[pick.diff].name}`;
      if (scale) {
        drawText(ctx, dest.name, tx, ty, { align: 'center', color: dest.color || '#8fb8ff' });
        drawText(ctx, who, tx, ty + 11, { align: 'center', color: TEXT });
      } else drawText(ctx, `${dest.name} · ${who}`, tx, ty, { align: 'center', color: TEXT });
      const lines = wrapText(pick.goal, right - sx - beside);
      lines.forEach((line, i) => drawText(ctx, line, tx, ty + (scale ? 23 : 11) + i * 9, { align: 'center', color: '#c0cbdc' }));
      if (n > 1) {
        const prev = button(ctx, ui, 'route_prev', sx, sy, 26, 16, '<', { pointer: false });
        const next = button(ctx, ui, 'route_next', right - 26, sy, 26, 16, '>', { pointer: false });
        const browsing = ui.focused('route_prev') || ui.focused('route_next');
        if (browsing) ui.take('left', 'right');
        const dir = ui.lockT > 0 ? 0 : Number(next || input.pressed('tabNext') || (browsing && input.pressed('right')))
          - Number(prev || input.pressed('tabPrev') || (browsing && input.pressed('left')));
        this.index = (this.index + n + dir) % n;
      }
    }
    const back = button(ctx, ui, 'route_back', center - 96, foot, 70, 16, 'BACK');
    const choose = button(ctx, ui, 'route_choose', center - 20, foot, 116, 16, 'SET AT GATE', { color: GOLD, disabled: !pick });
    ui.end();
    if (back || (!ui.lockT && !ui.fired && input.pressed('back'))) return 'back';
    if (choose) return pick;
    return null;
  }
}
