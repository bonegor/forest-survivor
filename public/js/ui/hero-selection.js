import { input, padKey } from '../engine/input.js';
import { view } from '../engine/view.js';
import { SPR, idleFrame } from '../engine/sprites.js';
import { sfx, playMusic } from '../engine/audio.js';
import { clamp, fmtTime } from '../engine/util.js';
import { GLYPH_H } from '../engine/font.js';
import { HEROES, HERO_ORDER, heroLook, startWeapons } from '../data/heroes.js';
import { WEAPONS } from '../data/weapons.js';
import { PROGRESS } from '../shared/progress.js';
import { MAP_LADDER } from '../data/maps.js';
import { nextHeroUnlock, nextGoal, openFor, heroUnlockTime, longestRun, transferUnlocked, gearRevision, TRANSFER_ACHIEVEMENT, identificationCost, MAX_STASH } from '../shared/profile.js';
import { SLOTS, SLOT_NAMES, itemName, itemLines, itemBaseLines, itemPrice, RARITIES, itemIdentified, canEquipItem, sameItem, itemIcon, slotIcon, wearRefusal, WEAR_WHY, identifyLabel, sellLabel } from '../shared/items.js';
import { panel, button, dim, drawText, wrapText, textWidth, textCanvas, fitText } from './ui.js';
import { heroCrop, sceneHero, mix, trialScene, SCENE } from './scenes.js';
import { goalText, featStars } from './ladder.js';
import { flank } from './skin.js';
import { MenuDialog } from './menu-dialog.js';
import { drawGearDoll, gearDollFits, gearDollFoot, DOLL_W, storedFits, slotLines } from './gear-doll.js';
import { IDENTIFICATION_RULE } from './menu-copy.js';
import { gearPreview, equippedStats, STAT_ICONS } from './gear-preview.js';
import { starterRecipe } from './build-guide.js';
import { openingStats } from './weapon-count.js';
import { HeroShowcase } from './hero-showcase.js';
import { DEMO, RELEASE } from '../engine/build.js';
import { DEMO_HEROES, DEMO_DETAILS } from '../shared/demo.js';

const SHOWN_HEROES = DEMO ? DEMO_HEROES : HERO_ORDER;

// Give one practical detail beyond the aim line. The full weapon entry
// stays in the Codex. Dual starters use this space for the second recipe.
const STARTER_TIPS = {
  knight: 'Longsword rank 2 also covers your back.',
  archer: 'Line up a row of foes to pierce them.',
  mage: 'Circle the pack to catch more foes in each blast.',
  rogue: 'Lead the pack into a line behind you.',
  paladin: 'Branded foes take 15% more damage for 3s.',
  druid: 'Slip past a pack while the roots hold it.',
  berserker: 'Steer toward a gap before you land.',
  witchhunter: 'Bolts pierce and hit strong foes harder.',
  footman: 'Stagger the lead foe to slow a column.',
  marksman: 'Hit the middle of a row to catch both sides.',
  templar: 'Crossing a seal recovers 30% of a swing.',
  trailblazer: 'Turn a corner to lead foes across your lines.',
  thornkeeper: 'Every other cast can trap a foe behind you.',
  wraith: 'Draw foes past your shade before the next cut.',
  gravebinder: 'Keep lesser foes near a champion to fuel the final strike.',
  arcanist: 'Move close for a wider arc.',
  praetorian: 'Dodge shots. They charge your cut but still hurt.',
  seraph: 'Keep the nearest enemy just ahead of you.',
  boltguard: 'Line up lesser foes in front of a champion.',
  swordbearer: 'Catch foes at the tip for the strongest hit.',
  sentinel: 'Aim the bash at a crowd to stagger lesser foes.',
};

const ROW_H = 34, ROW_STEP = 36, ROSTER_HEADER = 19;
// Whether the save's longest run with any hero (shared/profile.js longestRun) is as long as a
// recruit's time already: one recruit joins a run (applyRun), so the next run must last it again.
const recruitTimeMet = (p, id) => longestRun(p) >= heroUnlockTime(id);

export function heroSelectionLayout(W, H, count = SHOWN_HEROES.length, tapHeight = 0, safe = {}) {
  const usable = W - (safe.left || 0) - (safe.right || 0);
  const width = Math.min(620, usable - (usable < 400 ? 12 : 24));
  const x = (safe.left || 0) + Math.round((usable - width) / 2);
  H -= safe.bottom || 0;
  const rosterW = clamp(Math.round(width * .31), 78, 170);
  const right = x + rosterW + 6, rightW = width - rosterW - 6;
  const top = 30, twoFooters = width < 340;
  // Keep the stage at its original scale. On phones borrow room from the
  // two scrollable panels for the hero actions, including after rotation.
  const base = H - (twoFooters ? 50 : 30), rows = twoFooters ? 2 : 1;
  const extra = clamp(tapHeight - 15, 0, Math.max(0, Math.floor((base - top - 136) / rows)));
  const bottom = base - rows * extra, by = H - 21 - extra, bh = 15 + extra;
  const wide = twoFooters && tapHeight && width >= 180;
  const bw = wide ? Math.floor((width - 12) / 3) : 44, gw = wide ? bw : 48;
  const jw = wide ? width - 12 - bw - gw : 64;
  const portrait = H >= 490 && H > W * 1.15;
  // A phone held upright has room for a full-width stage above the loadout.
  // Leave the left roster in place, including its independent scroll window.
  const stageH = portrait ? clamp(Math.round((base - top) * .32), 110, 250)
    : clamp(Math.round((bottom - top) * .34), 38, 68);
  // Keep the first stat row and both scroll arrows usable on short displays.
  // A stacked header takes 41 px above the stage, plus 5 px before the stats.
  const stacked = rightW < 205 && (portrait || bottom - top - stageH - 46 >= 49);
  const stageW = portrait || stacked ? rightW : rightW < 205
    ? Math.max(46, Math.round(rightW * .34)) : clamp(Math.round(rightW * .30), 82, 118);
  const stage = { x: right, y: top + (stacked && !portrait ? 41 : 0), w: stageW, h: stageH };
  if (portrait) stage.zoom = H >= 760 ? 4 : 3;
  const header = portrait ? { x: right, y: top + stageH + 3, w: rightW, h: rightW >= DOLL_W + 16 ? 77 : 41 }
    : { x: stacked ? right : right + stageW + 3, y: top, w: stacked ? rightW : rightW - stageW - 3, h: stacked ? 38 : stageH };
  const infoY = Math.max(stage.y + stage.h, header.y + header.h) + 5;
  return {
    x, width, stacked, portrait, stage, header,
    roster: { x, y: top, w: rosterW, h: Math.min(bottom - top, ROSTER_HEADER + count * ROW_STEP + 3) },
    info: { x: right, y: infoY, w: rightW, h: bottom - infoY },
    back: [x, by, bw, bh],
    gear: [x + bw + 6, by, gw, bh],
    journey: [x + bw + gw + 12, by, jw, bh],
    play: { x: twoFooters ? x : x + width - 148, y: bottom + (twoFooters ? 5 : 7), w: twoFooters ? width : 148, h: 17 + extra },
  };
}

function heading(ctx, W) {
  const c = textCanvas('Choose your Hero', ['#fff6c2', '#fee761', '#feae34', '#f77622'], '#181425', '#0d0b14', 'heading');
  ctx.drawImage(c, Math.round((W - c.width) / 2), 7);
  flank(ctx, (W - c.width) / 2 - 4, (W + c.width) / 2 + 4, 16, Math.min(40, (W - c.width) / 2 - 12));
}

export class HeroScreen {
  enter(app, params = {}) {
    this.app = app;
    this.touchLayout = input.device === 'touch' || globalThis.navigator?.maxTouchPoints > 0;
    this.t = 0;
    const owned = SHOWN_HEROES.filter(id => app.store.profile.heroes.includes(id));
    this.lastHero = owned.includes(app.choice.hero) ? app.choice.hero : owned[0] || 'knight';
    this.rosterScroll = 0;
    this.rosterFocus = null;
    this.scrollFocus = null;
    this.rosterDrag = null;
    this.infoScroll = 0;
    this.infoDrag = null;
    // Returning to camp switches from the results' echo guitar to the menu piece.
    playMusic('title');
    app.ui.lock(0.2);
    // Back from a run (the results' RETURN TO VILLAGE, by way of the village's Esc): the hero is as
    // he was, so the focus starts on PLAY, and the trial screen's on BEGIN. Every run passes the
    // hero menu, then the village (ui/village.js), whose gate leads on to the trial screen.
    this.again = params.again && app.store.profile.heroes.includes(this.lastHero) ? this.lastHero : null;
    app.ui.focusId = this.again || owned.length < 2 ? 'hero_continue' : 'h_' + this.lastHero; // one hero: nothing to choose
  }

  draw(ctx, W, H, dt) {
    const app = this.app, ui = app.ui, profile = app.store.profile;
    this.t += dt;
    app.scene.draw(ctx, W, H, dt, { campfire: false });
    dim(ctx, W, H, 0.62);
    heading(ctx, W);
    if (this.dialog) {
      const action = this.dialog.draw(ctx, ui, W, H, dt);
      // An armed action (it reads SURE?) is disarmed as soon as the focus leaves it.
      for (const a of this.dialog.actions) if (a.armed && !ui.focused('detail_' + a.id)) Object.assign(a, { armed: false, label: a.plain });
      if (action && !this.inventorySaving) {
        const handle = this.dialogAction;
        this.dialog = this.dialogAction = null;
        ui.focus(this.dialogFrom || 'h_' + this.lastHero);
        ui.lock(0.2);
        handle?.(action);
      }
      return;
    }
    ui.begin(dt);
    const next = nextHeroUnlock(profile) || SHOWN_HEROES.find(id => !profile.heroes.includes(id));
    const roster = SHOWN_HEROES.filter(id => profile.heroes.includes(id));
    if (next && SHOWN_HEROES.includes(next)) roster.push(next);
    const tap = this.touchLayout ? Math.round(40 * view.dpr / view.S) : 0;
    const L = this.layout = heroSelectionLayout(W, H, roster.length, tap, this.touchLayout ? view.safe : undefined);
    // Let a swipe finish outside the panel without activating the hero, stage or
    // footer underneath the finger when it lifts.
    const m = input.mouse, box = L.info;
    if (m.down && !this.infoDrag && !this.rosterDrag && this.infoContentHeight > box.h - 12 &&
        m.x >= box.x && m.x < box.x + box.w - 18 && m.y >= box.y && m.y < box.y + box.h) {
      this.infoDrag = { y: m.y, start: this.infoScroll, moved: false };
    }
    if (this.infoDrag) {
      const drag = this.infoDrag, dy = Math.round(drag.y - m.y);
      if (Math.abs(dy) > 3) drag.moved = true;
      if (drag.moved) this.infoScroll = drag.start + dy;
      if (!m.down) {
        if (drag.moved) m.clicked = false;
        this.infoDrag = null;
      }
    }
    this.drawRoster(ctx, ui, L.roster, roster, next);
    if (next && roster.includes(next) && !HEROES[next].unlock) this.drawRecruit(ctx, L, next);

    const id = this.lastHero, h = heroLook(id), locked = !profile.heroes.includes(id);
    if (!this.preview || this.preview.game.player.id !== id || this.preview.game.player.hero.sprite !== h.sprite) {
      this.preview = new HeroShowcase(id, profile, app.settings);
      this.infoScroll = 0;
      this.infoDrag = null;
    }
    this.preview.update(locked ? 0 : dt);
    const stage = L.stage;
    this.preview.draw(ctx, stage, locked);
    if (ui.item('preview_attack', stage.x, stage.y, stage.w, stage.h, { disabled: locked })) this.preview.attack();
    const focused = ui.focused('preview_attack'), touch = input.device === 'touch';
    const striking = this.preview.manualAt !== null && this.preview.time - this.preview.manualAt < 0.9;
    if ((focused || touch || input.device === 'mouse') && !locked && !striking) {
      const hint = input.device === 'pad' ? `${padKey('A')} ATTACK` : touch ? 'TAP TO ATTACK' : input.device === 'mouse' ? 'CLICK TO ATTACK' : 'ENTER TO ATTACK';
      const { foot, top, scale } = this.preview.geometry;
      const hy = foot + top * scale >= stage.y + 13 ? stage.y + 3 : stage.y + stage.h - 9;
      const short = hint.replace(' TO ', ' · ');
      const label = textWidth(hint) <= stage.w - 6 ? hint : textWidth(short) <= stage.w - 6 ? short : 'ATTACK';
      drawText(ctx, label, stage.x + stage.w / 2, hy, { align: 'center', color: focused ? '#fee761' : '#c0cbdc' });
    }
    if (L.portrait && !locked) {
      const cd = Number(openingStats(h.weapon, this.preview.game.player).cd.toFixed(2));
      const name = WEAPONS[h.weapon].name, line = `${name} · ${cd}s cooldown`;
      const tempo = textWidth(line) <= stage.w - 8 ? line : `Cooldown ${cd}s`;
      drawText(ctx, tempo, stage.x + stage.w / 2, stage.y + stage.h - 12, { align: 'center', color: '#c0cbdc' });
    }
    const doll = gearDollFits(L);
    this.identity(ctx, h, L.header, locked, doll ? gearDollFoot(L) : 0);
    this.details(ctx, ui, L.info, h, locked, dt);
    if (doll) drawGearDoll(ctx, ui, this, L, id, locked);

    if (button(ctx, ui, 'back', ...L.back, 'BACK', { fallback: true })) app.go('title');
    if (button(ctx, ui, 'equipment', ...L.gear, 'GEAR', { disabled: locked, help: locked ? 'Recruit this hero to change their equipment.' : 'Equip items from your {shared inventory}. Each hero keeps their own gear.' })) this.equipment(id);
    if (button(ctx, ui, 'journey', ...L.journey, 'JOURNEY', { help: 'See your progress and the goals that unlock more heroes.' })) this.journey();
    if (button(ctx, ui, 'hero_continue', L.play.x, L.play.y, L.play.w, L.play.h, locked ? 'HERO LOCKED' : 'ENTER VILLAGE', {
      disabled: locked, color: '#fee761', pointer: L.play.x >= 18,
      help: locked ? 'Check {Journey} for recruitment goals.' : 'Trade and upgrade in the village. Each {gate} leads to a different mode.',
    })) {
      app.choice.hero = id;
      app.go('village', { again: this.again === id });
    }
    ui.end();
    if (input.pressed('back') && ui.lockT <= 0) app.go('title');
  }

  // Give a small roster a visible goal without displacing any of the selectable
  // rows. The longest run belongs to the save, regardless of the hero in focus.
  drawRecruit(ctx, L, id) {
    const { x, y, w, h } = L.roster, top = y + h + 5;
    if (top + 92 > L.info.y + L.info.h) return;
    const profile = this.app.store.profile, met = recruitTimeMet(profile, id);
    const hero = heroLook(id), cx = x + (w >> 1);
    const spr = SPR[hero.sprite], frame = idleFrame(spr, Math.floor(this.t * SPR[hero.pose].fps));
    panel(ctx, x, top, w, 92, { rivets: false, trim: ['#81503a', '#473144'] });
    const name = 'Recruit ' + hero.title;
    drawText(ctx, textWidth(name) <= w - 12 ? name : fitText(hero.title, w - 12), cx, top + 6, { align: 'center', color: '#fee761' });
    ctx.drawImage(trialScene('s15', true, 'forest'), cx - (SCENE.w >> 1), top + 17);
    sceneHero(ctx, spr, frame, cx, top + 14, top + 63, top + 17 + SCENE.h - 2, 1, true);
    const target = fmtTime(heroUnlockTime(id));
    drawText(ctx, 'Survive ' + target, cx, top + 64, { align: 'center', color: '#fff0c4' });
    drawText(ctx, met ? 'Next run' : longestRun(profile) ? 'Best ' + fmtTime(longestRun(profile)) : 'Any hero', cx, top + 76, { align: 'center', color: '#c0cbdc' });
  }

  drawRoster(ctx, ui, box, ids, next) {
    const { x, y, w, h } = box;
    // The rows' window holds whole rows and the list comes to rest on whole rows, so no name or
    // portrait is ever cut through at the window's edge (a sliver of one reads as a glitch). What
    // the panel has left under the last row stays empty; the scrollbar runs its full length.
    const room = h - ROSTER_HEADER - 3, gap = ROW_STEP - ROW_H;
    const top = y + ROSTER_HEADER, height = room < ROW_H ? room : Math.floor((room + gap) / ROW_STEP) * ROW_STEP - gap;
    const most = Math.max(0, ids.length * ROW_STEP - gap - height);
    const m = input.mouse;
    const inside = m.x >= x && m.x < x + w && m.y >= top && m.y < top + room;
    const track = most > 0 && m.x >= x + w - 8;
    const thumb = Math.max(12, Math.round(room * height / (height + most)));
    let at = ids.findIndex(id => ui.focused('h_' + id));
    if (at >= 0 && ui.lockT <= 0) {
      const page = Number(input.pressed('pageDown')) - Number(input.pressed('pageUp'));
      const dir = page * Math.max(1, Math.floor(height / ROW_STEP)) || ui.listStep(at, ids.length);
      if (dir && (page || ids[at + dir])) {
        ui.take('up', 'down');
        at = clamp(at + dir, 0, ids.length - 1);
        ui.focusId = 'h_' + ids[at];
        ui.focusSource = 'keys';
        this.scrollFocus = null;
        sfx('ui');
      }
    }
    if (ui.focusId !== this.rosterFocus || this.rosterHeight !== height) {
      const index = at >= 0 ? at : ids.indexOf(this.lastHero);
      if (index >= 0) this.rosterScroll = clamp(this.rosterScroll, index * ROW_STEP + ROW_H - height, index * ROW_STEP);
    }
    this.rosterHeight = height;
    if (inside && m.wheel) this.rosterScroll += m.wheel * ROW_STEP;
    if (inside && most && m.down && !this.rosterDrag && !this.infoDrag) {
      if (track) this.rosterScroll = clamp((m.y - top - thumb / 2) / (room - thumb), 0, 1) * most;
      this.rosterDrag = { y: m.y, scroll: this.rosterScroll, track, moved: track };
    }
    const drag = this.rosterDrag;
    if (drag) {
      const dy = m.y - drag.y;
      if (Math.abs(dy) > 3) drag.moved = true;
      if (drag.moved) this.rosterScroll = drag.scroll + dy * (drag.track ? most / (room - thumb) : -1);
      if (!m.down) {
        if (drag.moved) m.clicked = false;
        this.rosterDrag = null;
      }
    }
    // Only a drag holds the list between rows; let go, it settles on the nearest.
    const rest = this.rosterDrag?.moved ? this.rosterScroll : Math.round(this.rosterScroll / ROW_STEP) * ROW_STEP;
    this.rosterScroll = Math.round(clamp(rest, 0, most));

    panel(ctx, x, y, w, h, { rivets: false, fill: '#14131f', trim: ['#5a5465', '#262b44'] });
    const count = ids.length - Number(ids.includes(next));
    drawText(ctx, `${count} RECRUITED`, x + 7, y + 5, { color: '#c0cbdc' });
    const rowX = x + 3, rowW = w - (most ? 11 : 6);
    const first = Math.floor(this.rosterScroll / ROW_STEP);
    const end = Math.min(ids.length, Math.ceil((this.rosterScroll + height) / ROW_STEP));
    // Keep keyboard navigation in the viewport during a swipe or wheel scroll.
    // Moving focus for this purpose leaves the inspected hero in the preview.
    if (at >= 0 && (at * ROW_STEP + ROW_H <= this.rosterScroll || at * ROW_STEP >= this.rosterScroll + height)) {
      const visible = clamp(at, Math.ceil(this.rosterScroll / ROW_STEP), end - 1);
      this.scrollFocus = ui.focusId = 'h_' + ids[visible];
    }
    if (this.scrollFocus !== ui.focusId) this.scrollFocus = null;
    ctx.save();ctx.beginPath();ctx.rect(rowX, top, rowW, height);ctx.clip();
    for (let i = first; i < end; i++) {
      const id = ids[i], rowY = top + i * ROW_STEP - this.rosterScroll;
      const hitTop = Math.max(top, rowY), hitBottom = Math.min(top + height, rowY + ROW_H);
      if (hitBottom <= hitTop) continue;
      const activated = ui.item('h_' + id, rowX, hitTop, rowW, hitBottom - hitTop, {
        group: 'heroes', home: id === this.lastHero, noMouse: !!drag?.moved,
      });
      if (ui.focused('h_' + id)) {
        const pointed = !drag?.moved && m.moved && m.x >= rowX && m.x < rowX + rowW && m.y >= hitTop && m.y < hitBottom;
        if (activated || pointed) this.scrollFocus = null;
        if (!this.scrollFocus) this.lastHero = id;
      }
      if (activated && id !== next) {
        this.app.choice.hero = id;
        ui.focus('hero_continue');
      }
      this.rosterRow(ctx, rowX, rowY, rowW, id, id === next);
    }
    ctx.restore();
    if (most) {
      const pos = Math.round((room - thumb) * this.rosterScroll / most);
      ctx.fillStyle = '#282631';ctx.fillRect(x + w - 6, top, 3, room);
      ctx.fillStyle = '#a39378';ctx.fillRect(x + w - 6, top + pos, 3, thumb);
    }
    this.rosterFocus = ui.focusId;
  }

  rosterRow(ctx, x, y, w, id, locked) {
    const h = heroLook(id), selected = this.lastHero === id;
    ctx.fillStyle = selected ? '#302a31' : '#1b1924';
    ctx.fillRect(x, y, w, ROW_H);
    if (selected) { ctx.fillStyle = '#fee761';ctx.fillRect(x, y, 2, ROW_H); }
    const spr = SPR[h.sprite], frame = idleFrame(spr, Math.floor(this.t * SPR[h.pose].fps));
    const slot = Math.min(39, Math.floor(w * .36), Math.max(22, w - 45));
    // The full pose moves on the stage. In the roster a fixed crop keeps
    // even one-pixel eyes and helmet slits intact on a narrow phone.
    ctx.globalAlpha = locked ? .55 : 1;
    if (spr.portrait) {
      const { cx } = spr.portrait;
      // Include tall crests and halos without chasing the breathing cycle.
      const top = Math.max(0, Math.min(spr.portrait.top, heroCrop(spr).y - 1));
      const width = Math.min(slot - 2, 32), height = ROW_H - 2;
      const left = x + 2 + Math.floor((slot - width - 1) / 2);
      ctx.fillStyle = selected ? '#494051' : '#2c2a3c';
      ctx.fillRect(left, y + 1, width, height);
      ctx.fillStyle = selected ? '#211e2c' : '#121320';
      ctx.fillRect(left + 1, y + 2, width - 2, height - 2);
      ctx.drawImage(frame.c, cx - Math.floor(width / 2) + 1, top, width - 2, height - 2,
        left + 1, y + 2, width - 2, height - 2);
    } else {
      this.legacyPortrait(ctx, x, y, slot, spr, frame);
    }
    ctx.globalAlpha = 1;
    this.rosterLabel(ctx, x, y, w, slot, h, locked, selected);
  }

  legacyPortrait(ctx, x, y, slot, spr, frame) {
    const crop = heroCrop(spr);
    const whole = 1 / (spr.hires || 1);
    if (crop.w * whole <= slot + 1) {
      const dw = Math.round(crop.w * whole), dy = Math.max(1, Math.round((ROW_H - crop.h * whole) / 2));
      const rows = Math.min(crop.h, Math.floor((ROW_H - dy) / whole));
      ctx.drawImage(frame.c, crop.x, crop.y, crop.w, rows, x + Math.round((slot - dw) / 2) + 1, y + dy, dw, Math.round(rows * whole));
    } else {
      const scale = Math.min(whole, (slot - 4) / crop.w, (ROW_H - 4) / crop.h);
      const dw = Math.round(crop.w * scale), dh = Math.round(crop.h * scale);
      ctx.drawImage(frame.c, crop.x, crop.y, crop.w, crop.h, x + Math.round((slot - dw) / 2) + 1, y + Math.round((ROW_H - dh) / 2), dw, dh);
    }
  }

  rosterLabel(ctx, x, y, w, slot, h, locked, selected) {
    const { id } = h;
    const tx = x + slot + 2, room = w - slot - 5;
    const label = textWidth(h.title) <= room ? h.title : id === 'eanasir' ? 'Merchant' : h.short;
    const sub = locked ? (room >= textWidth('Next recruit') ? 'Next recruit' : 'Next') : h.name;
    const showSub = locked || textWidth(sub) <= room;
    drawText(ctx, fitText(label, room), tx, y + (showSub ? 6 : 12), { color: selected ? '#fee761' : '#ead4aa' });
    if (showSub) drawText(ctx, sub, tx, y + 18, { color: locked ? '#e4a672' : '#8b9bb4' });
    if (locked && !h.unlock) {
      // Only the next recruit's bar fills, as one recruit joins a run, in order: with the longest run
      // with any hero, for any hero's run brings him in, and empty where that run is as long as his
      // time already, as the next run starts from nothing.
      const profile = this.app.store.profile;
      const progress = id === nextHeroUnlock(profile) && !recruitTimeMet(profile, id) ? clamp(longestRun(profile) / heroUnlockTime(id), 0, 1) : 0;
      ctx.fillStyle = '#3d3540';ctx.fillRect(tx, y + 29, room, 2);
      ctx.fillStyle = '#feae34';ctx.fillRect(tx, y + 29, Math.round(room * progress), 2);
    }
  }

  // foot: the header's bottom rows kept for the gear row (gear-doll.js).
  identity(ctx, h, box, locked, foot = 0) {
    const { x, y, w, h: height } = box;
    panel(ctx, x, y, w, height, { rivets: false, fill: '#171b2e', trim: [locked ? '#59505b' : '#b47c55', '#262b44'] });
    const earned = locked ? [] : featStars(this.app.store.profile, h.id).filter(s => s[2]);
    const title = h.title.toUpperCase();
    const wrapStars = earned.length && textWidth(title) + earned.length * 7 + 20 > w;
    const showGear = foot && height - foot >= 44 && !locked && !wrapStars;
    const top = y + Math.floor((height - foot - (showGear ? 38 : wrapStars ? 36 : 29)) / 2);
    const font = textWidth(h.name, 'heading') <= w - 16 ? 'heading' : 'gothic';
    drawText(ctx, fitText(h.name, w - 16, font), x + 8, top + (font === 'heading' ? 0 : 2), { font, color: ['#fff6c2', '#fee761', '#feae34'] });
    drawText(ctx, fitText(title, w - 16), x + 8, top + 17, { color: locked ? '#c28569' : '#c0cbdc' });
    if (showGear) drawText(ctx, fitText('Equipped gear stays between runs', w - 16), x + 8, top + 27, { color: '#8fb8ff' });
    const starsX = wrapStars ? x + 8 : x + w - 6 - earned.length * 7;
    earned.forEach(([, color], i) => drawText(ctx, '★', starsX + i * 7, top + (wrapStars ? 27 : 17), { color }));
  }

  details(ctx, ui, box, h, locked, dt) {
    const { x, y, w, h: height } = box, p = this.preview.game.player, profile = this.app.store.profile;
    const inner = w - 30, tx = x + 10; // leave a clear lane for the scroll arrows
    const perk = wrapText(h.perk, inner);
    const ult = wrapText(h.ultDesc, inner);
    const loadout = new Map();
    for (const id of startWeapons(h)) { const name = WEAPONS[id].name; loadout.set(name, (loadout.get(name) || 0) + 1); }
    const weapons = wrapText([...loadout].map(([name, count]) => count > 1 ? `${name} ×${count}` : name).join(' + '), inner - 20);
    const targeting = wrapText(`Auto · ${h.targeting}`, inner);
    const weaponDesc = STARTER_TIPS[h.id] ? wrapText(STARTER_TIPS[h.id], inner) : [];
    const open = openFor(profile, h.id), ownedUltimate = open.ult;
    const recipe = locked ? [] : starterRecipe(h, open, p).flatMap(line => wrapText(line, inner));
    const next = nextHeroUnlock(profile);
    // Each hero's longest run on the clock, any mode (profile bt): the next hero's note tells the
    // save's longest run with any hero (any hero's run recruits him), a hero of the save his own
    // under the note. Where that run is as long as his time already, the note asks it of the next
    // run instead, as one recruit joins a run.
    const longest = (hid) => profile.bt?.[hid] || 0;
    const met = locked && h.id === next && recruitTimeMet(profile, h.id), minutes = heroUnlockTime(h.id) / 60;
    const prevRun = locked && h.id === next && longestRun(profile) ? ` Your longest run: ${fmtTime(longestRun(profile))}.` : '';
    const recruit = met ? `Survive ${minutes} minutes in your next run, with any hero, to recruit this hero. One recruit joins per run.` : `Survive ${minutes} minutes in one run, with any hero, to recruit this hero.${prevRun}`;
    const note = locked ? h.unlock || recruit : !ownedUltimate ? `Survive ${fmtTime(PROGRESS.ultTime)} with this hero to use ${h.ultName} next run.` : goalText(nextGoal(profile));
    const notes = wrapText(note, inner);
    const runs = !locked && longest(h.id) ? wrapText(`Longest run with this hero: ${fmtTime(longest(h.id))}`, inner) : [];
    const statsY = locked ? notes.length * 9 + 20 : 0;
    const roomy = this.layout.portrait && height >= 360;
    const cols = inner < 165 || (roomy && inner < 250) ? 2 : 4;
    // Keep numbers with their labels when the hero panel narrows.
    const rates = [`Attack rate ${Math.round(100 / p.cooldown)}%`];
    for (const stat of [`Crit ${Math.round(p.crit * 100)}%`, `Regen ${Number(p.regen.toFixed(2))} HP/s`]) {
      const row = rates.at(-1) + ' · ' + stat;
      if (textWidth(row) <= inner) rates[rates.length - 1] = row;
      else rates.push(stat);
    }
    const ratesY = statsY + 14 + (4 / cols) * 28;
    const gap = roomy ? 12 : 0;
    const weaponY = ratesY + rates.length * 9 + 7 + gap;
    const descriptionY = weaponY + Math.max(16, weapons.length * 9) + 4 + gap / 2;
    const recipeY = descriptionY + targeting.length * 9 + gap;
    const summaryY = recipeY + recipe.length * 9 + gap / 2;
    const perkY = summaryY + weaponDesc.length * 9 + 6 + gap;
    const ultimateY = perkY + perk.length * 9 + 10 + gap;
    const goalY = ultimateY + 13 + ult.length * 9 + 7 + gap;
    const total = goalY + (locked ? 0 : notes.length + runs.length) * 9 + 8;
    const most = Math.max(0, total - (height - 12));
    const mouse = input.mouse;
    if (mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + height) this.infoScroll += Math.sign(mouse.wheel || 0) * 27;
    this.infoScroll = clamp(this.infoScroll, 0, most);
    panel(ctx, x, y, w, height, { rivets: false, fill: '#14131f', trim: ['#3a4466', '#262b44'] });
    ctx.save();ctx.beginPath();ctx.rect(x + 4, y + 4, w - 8, height - 8);ctx.clip();
    // Only whole lines, stat boxes and icons show in the window: one cut through its middle at
    // the edge reads as a glitch, and the arrows and the scrollbar already tell there is more.
    const shown = (sy, sh) => sy >= y + 4 && sy + sh <= y + height - 4;
    const text = (str, sx, sy, o) => { if (shown(sy, GLYPH_H)) drawText(ctx, str, sx, sy, o); };
    const top = y + 7 - this.infoScroll;
    if (locked) {
      text('NEXT RECRUIT', tx, top, { color: '#feae34' });
      notes.forEach((line, i) => text(line, tx, top + 12 + i * 9, { color: '#ead4aa' }));
    }
    text(locked ? 'STARTING STATS' : 'EQUIPPED STATS', tx, top + statsY, { color: '#8b9bb4' });
    const stats = equippedStats(p);
    const sw = Math.floor((inner - 3 * (cols - 1)) / cols);
    const withIcons = stats.every(([label, value], i) => Math.max(textWidth(label), textWidth(String(value))) + SPR[STAT_ICONS[i]].frames[0].c.width + 7 <= sw);
    stats.forEach(([label, value], i) => {
      const sx = tx + i % cols * (sw + 3), sy = top + statsY + 13 + Math.floor(i / cols) * 28;
      if (!shown(sy, 25)) return;
      ctx.fillStyle = '#20253b';ctx.fillRect(sx, sy, sw, 25);
      drawText(ctx, label, sx + 4, sy + 3, { color: '#afbdd2' });
      drawText(ctx, String(value), sx + 4, sy + 14, { color: '#ead4aa' });
      const icon = SPR[STAT_ICONS[i]].frames[0].c;
      if (withIcons) ctx.drawImage(icon, sx + sw - icon.width - 1, sy + ((24 - icon.height) >> 1));
      ctx.fillStyle = mix(h.color, '#3a4466', 0.55);ctx.fillRect(sx, sy + 24, sw, 1);
    });
    rates.forEach((line, i) => text(line, tx, top + ratesY + i * 9, { color: '#c0cbdc' }));
    // The weapon line starts after the starting-stat caption.
    const wy = weaponY, icon = SPR[WEAPONS[h.weapon].icon].frames[0].c;
    if (shown(top + wy, icon.height)) ctx.drawImage(icon, tx, top + wy);
    weapons.forEach((line, i) => text(line, tx + 20, top + wy + 3 + i * 9, { color: '#fee761' }));
    targeting.forEach((line, i) => text(line, tx, top + descriptionY + i * 9, { color: '#ead4aa' }));
    recipe.forEach((line, i) => text(line, tx, top + recipeY + i * 9, { color: '#9ee562' }));
    weaponDesc.forEach((line, i) => text(line, tx, top + summaryY + i * 9, { color: '#c0cbdc' }));
    perk.forEach((line, i) => text(line, tx, top + perkY + i * 9, { color: '#c0cbdc' }));
    text(fitText(h.ultName.toUpperCase() + (ownedUltimate ? '' : ' · LOCKED'), inner), tx, top + ultimateY, { color: ownedUltimate ? '#f6757a' : '#b39aac' });
    ult.forEach((line, i) => text(line, tx, top + ultimateY + 11 + i * 9, { color: '#c0cbdc' }));
    if (!locked) notes.forEach((line, i) => text(line, tx, top + goalY + i * 9, { color: '#c28569' }));
    runs.forEach((line, i) => text(line, tx, top + goalY + (notes.length + i) * 9, { color: '#8b9bb4' }));
    ctx.restore();
    if (most) {
      const bh = Math.max(12, Math.round((height - 8) ** 2 / total));
      ctx.fillStyle = '#3a4466';ctx.fillRect(x + w - 4, y + 4 + Math.round((height - 8 - bh) * this.infoScroll / most), 1, bh);
      if (button(ctx, ui, 'hero_info_up', x + w - 18, y + 5, 14, 12, '↑', { pointer: false, disabled: this.infoScroll <= 0 })) this.infoScroll = Math.max(0, this.infoScroll - 30);
      if (button(ctx, ui, 'hero_info_down', x + w - 18, y + height - 17, 14, 12, '↓', { pointer: false, disabled: this.infoScroll >= most })) this.infoScroll = Math.min(most, this.infoScroll + 30);
    }
    this.infoContentHeight = total;
  }

  equipment(id) {
    this.dialogFrom = 'equipment';
    const profile = this.app.store.profile, gear = profile.gear[id] || {};
    const lines = [{ text: `${HEROES[id].title}'s equipment · kept between runs`, color: '#fee761' }];
    // The eight slots as cells, each one's lines (gear-doll.js slotLines) shown while it has the
    // focus. An empty one opens the inventory on a stored item that fits it, and is greyed if none does.
    const cells = SLOTS.map(slot => {
      const it = gear[slot], told = slotLines(profile, slot, id);
      if (!it) return { id: slot, icon: slotIcon(slot, id), color: '#3a4466', dim: true, disabled: !storedFits(profile, slot, id).length, lines: told };
      return { id: slot, icon: itemIcon(it), color: RARITIES[it.rarity].color, mark: itemIdentified(it) ? '' : '?', dim: !canEquipItem(it, id), lines: told };
    });
    // Gear always moves between heroes through the inventory; the Quartermaster's TRANSFER GEAR
    // makes the move one step. The demo has no Dungeon to earn it in.
    const unlocked = transferUnlocked(profile);
    lines.splice(1, 0, unlocked
      ? 'Quartermaster earned. TRANSFER GEAR hands worn gear to another recruit in one step, through the inventory. It costs nothing.'
      : `Move worn gear to the inventory to give it to another hero. One-step TRANSFER GEAR: ${DEMO ? 'available in the full game' : TRANSFER_ACHIEVEMENT}.`);
    lines.splice(1, 0, `${profile.gold} gold · Next identification: ${identificationCost(profile)} gold`, IDENTIFICATION_RULE, `Inventory: ${profile.stash.length}/${MAX_STASH}. Replaced equipment is stored here.`);
    const actions = [
      { id: 'inventory', label: 'INVENTORY' },
      { id: 'transfer', label: 'TRANSFER GEAR', disabled: !unlocked || !Object.keys(gear).length },
    ];
    // The focus starts on the slot last looked at, else the first worn one, else the inventory.
    const focus = gear[this.gearAt] ? this.gearAt : SLOTS.find(slot => gear[slot]) || 'inventory';
    this.gearDialog('Equipment', lines, actions, action => {
      if (action === 'transfer') this.transferSlots(id);
      else if (action === 'inventory') this.inventory(id);
      else if (action === 'close') this.app.ui.focus('equipment');
      else if (gear[action]) this.inspectOwned(id, 'gear', { item: gear[action], slot: action });
      else {
        const at = storedFits(profile, action, id)[0];
        if (at !== undefined) {
          this.gearAt = at;
          this.inventory(id);
        }
      }
    }, { cells, cols: 8, focus });
  }

  // The shared inventory as a bag of twelve cells, every stored item at once. source: where BACK
  // from an item goes, the inventory or ('gear') the Equipment dialog.
  inventory(hero, source = 'stash') {
    if (source === 'gear') return this.equipment(hero);
    const profile = this.app.store.profile, items = profile.stash.map((item, index) => ({ item, index }));
    const lines = [`${HEROES[hero].title} · ${profile.gold} gold`, 'Shared by all heroes. Equip to wear gear now.', `Next identification: ${identificationCost(profile)} gold`, IDENTIFICATION_RULE];
    if (!items.length) lines.push('No items stored yet. Crypt lords drop gear. Keep your finds after a run and they wait here.');
    const cells = Array.from({ length: MAX_STASH }, (_, index) => {
      const item = profile.stash[index];
      if (!item) return { id: 'e' + index, inert: true };
      const color = RARITIES[item.rarity].color, refusal = wearRefusal(profile.gear[hero], item, hero);
      return { id: String(index), icon: itemIcon(item), color, mark: itemIdentified(item) ? '' : '?', dim: !!refusal,
        lines: [{ text: `${SLOT_NAMES[item.slot]} · ${itemName(item)}`, color }, ...itemLines(item), ...(refusal ? [refusal] : [])] };
    });
    const focus = Number.isInteger(this.gearAt) && profile.stash[this.gearAt] ? String(this.gearAt) : items.length ? '0' : 'close';
    this.gearDialog(`Inventory ${items.length}/${MAX_STASH}`, lines, [], action => {
      if (action === 'close') this.equipment(hero);
      else if (items[Number(action)]) this.inspectOwned(hero, 'stash', items[Number(action)]);
    }, { cells, cols: 6, focus });
  }

  // A piece the hero owns, worn (source 'gear', entry { item, slot }) or stored (source 'stash',
  // entry { item, index }): identify it, wear it or put it away, sell it, or see the next run's
  // stats with it. revealed: just identified, its magic lit; error: why the last act was refused;
  // armed: SELL was pressed once and reads SURE?, and the next press sells.
  inspectOwned(hero, source, entry, { revealed = false, error, armed = false } = {}) {
    const profile = this.app.store.profile, { item } = entry, cost = identificationCost(profile);
    this.gearAt = entry.index ?? entry.slot;
    const accent = item.power || item.grant ? '#fee761' : '#63b8ff';
    const ordinary = itemBaseLines(item).length;
    const effects = itemLines(item).map((text, i) => revealed && i >= ordinary ? { text, color: accent } : text);
    const lines = [{ text: itemName(item), color: RARITIES[item.rarity].color }, ...effects, `${profile.gold} gold · Sell value ${itemPrice(item)} gold`];
    // Why it cannot be worn: a stored piece by every rule the save keeps, a worn one by its fighting style.
    const refusal = source === 'stash' ? wearRefusal(profile.gear[hero], item, hero) : canEquipItem(item, hero) ? null : WEAR_WHY.fit;
    if (refusal) lines.push(refusal);
    // Why a worn piece's MOVE TO INVENTORY is greyed: the gear row shows no count of the inventory.
    if (source === 'gear' && profile.stash.length >= MAX_STASH) lines.push({ text: `Inventory full (${MAX_STASH}/${MAX_STASH}). Sell a stored item to make room.`, color: '#feae34' });
    if (!itemIdentified(item)) lines.splice(1, 0, IDENTIFICATION_RULE);
    if (error) lines.unshift({ text: error, color: '#f6757a' });
    // SELL asks twice, as the village's does: armed, it reads SURE?; the focus leaving it disarms it (draw).
    const sale = sellLabel(item);
    const sell = { id: 'sell', label: armed ? 'SURE? ' + sale : sale, plain: sale, armed, color: '#feae34' };
    const actions = [
      { id: 'identify', label: itemIdentified(item) ? 'IDENTIFIED' : identifyLabel(cost), disabled: itemIdentified(item) || profile.gold < cost, color: '#63b8ff' },
      source === 'stash' ? { id: 'equip', label: 'EQUIP NOW', disabled: !!refusal } : { id: 'stash', label: 'MOVE TO INVENTORY', disabled: profile.stash.length >= MAX_STASH },
      sell,
      { id: 'compare', label: 'NEXT RUN STATS' },
    ];
    const decision = { hero, source, index: entry.index, slot: entry.slot, expected: item, expectedGearRev: gearRevision(profile, hero), expectedCost: cost,
      ...(source === 'stash' && { expectedStashSize: profile.stash.length }) };
    // The focus starts on what costs nothing and undoes as easily: a stored item's EQUIP, a worn one's
    // NEXT RUN STATS. Never on IDENTIFY, on SELL only once it is armed, and on BACK just after a
    // reveal or an error, so a fast second Enter does nothing.
    const focus = armed ? 'sell' : revealed || error ? undefined : source === 'stash' ? (refusal ? undefined : 'equip') : 'compare';
    // Compact (no blank row after each line), as the village's item sheet is, so at the 480x270 embed
    // size a worn legendary's power and sale line show with its stats.
    this.gearDialog(revealed ? 'Magic revealed' : 'Inspect item', lines, actions, async action => {
      if (action === 'close') return this.inventory(hero, source);
      if (action === 'sell' && !sell.armed) return this.inspectOwned(hero, source, entry, { revealed, armed: true });
      const { store } = this.app;
      if (action === 'compare') {
        this.gearDialog(`Next run · ${HEROES[hero].title}`, gearPreview(store.profile, hero, item, source === 'gear'), [],
          () => this.inspectOwned(hero, source, entry, { revealed, error }));
        return;
      }
      this.inventorySaving = true;
      this.gearDialog('Saving inventory', ['Keeping your decision…'], []);
      const result = await store.manageInventory({ ...decision, action }).catch(() => ({ ok: false, error: 'Could not save. Try again.' }));
      this.inventorySaving = false;
      if (action === 'identify') {
        const current = source === 'stash' ? store.profile.stash[entry.index] : store.profile.gear[hero]?.[entry.slot];
        if (sameItem(current, { ...item, identified: true })) {
          this.preview = null;
          sfx(current.power || current.grant ? 'legendary' : 'reveal');
          return this.inspectOwned(hero, source, { ...entry, item: current }, { revealed: true });
        }
        if (!result.ok && sameItem(current, item)) return this.inspectOwned(hero, source, { ...entry, item: current }, { error: result.error });
      }
      if (result.ok) {
        this.preview = null;
        sfx(action === 'sell' ? 'coin' : 'pick');
        this.inventory(hero, source);
      } else this.gearDialog('Inventory unchanged', [result.error], [], () => this.inventory(hero, source));
    }, { focus, compact: true });
    // Armed, a moment's lock before the press that sells, as an item sheet's (ui/loot-ui.js).
    if (armed) this.app.ui.lock(0.35);
    else if (revealed) this.app.ui.lock(0);
  }

  // opts: MenuDialog's, and focus: the action or cell the dialog opens on (BACK if none).
  gearDialog(title, lines, actions, handle, opts = {}) {
    this.dialog = new MenuDialog(title, lines, actions, opts);
    this.dialogAction = handle;
    this.app.ui.focus('detail_' + (opts.focus ?? 'close'));
    this.app.ui.lock(0.2);
  }

  // TRANSFER GEAR (the Quartermaster's): a worn piece handed to another recruit in one step, made
  // of the inventory's own two (manageInventory: MOVE TO INVENTORY from the giver, then EQUIP NOW
  // on the recipient), so every check and refusal is the inventory's. The piece passes through the
  // inventory, which needs a free cell for it; what the recipient wore in that slot is stored there.
  transferSlots(from, page = 0, paged = false) {
    const p = this.app.store.profile, gear = p.gear[from] || {};
    const slots = SLOTS.filter(slot => gear[slot]);
    if (!slots.length) return this.equipment(from);
    if (p.stash.length >= MAX_STASH) {
      return this.gearDialog('Transfer gear', [
        `Inventory: ${p.stash.length}/${MAX_STASH}.`,
        'A transfer passes the item through the inventory, which needs one free cell. Sell or equip a stored item to make room.',
      ], [], () => this.equipment(from));
    }
    const pages = Math.ceil(slots.length / 3);
    const visible = slots.slice(page * 3, page * 3 + 3);
    const lines = [`Choose an equipped item from ${HEROES[from].title}.`];
    const actions = visible.map(slot => {
      const it = gear[slot];
      lines.push(`${SLOT_NAMES[slot]} · ${itemName(it)}`);
      return { id: slot, label: SLOT_NAMES[slot].toUpperCase() };
    });
    if (pages > 1) actions.push({ id: 'page', label: `NEXT ITEMS · ${page + 1}/${pages}` });
    this.gearDialog('Transfer gear', lines, actions, action => {
      if (action === 'page') this.transferSlots(from, (page + 1) % pages, true);
      else if (action === 'close') this.equipment(from);
      else this.transferRecipients(from, action);
    }, { compact: true, focus: paged ? 'page' : actions.find(a => !a.disabled)?.id });
  }

  transferRecipients(from, slot, page = 0, paged = false) {
    const p = this.app.store.profile, it = p.gear[from]?.[slot];
    if (!it) return this.equipment(from);
    const heroes = HERO_ORDER.filter(id => id !== from && p.heroes.includes(id));
    const pages = Math.ceil(heroes.length / 3);
    const lines = [`${itemName(it)} · free to hand over`];
    if (!heroes.length) lines.push('Recruit another hero to transfer this item.');
    const actions = heroes.slice(page * 3, page * 3 + 3).map(id => {
      const refusal = wearRefusal(p.gear[id], it, id), worn = p.gear[id]?.[slot];
      lines.push(`${HEROES[id].title} · ${refusal || (worn ? `${itemName(worn)} goes to the inventory` : 'Eligible')}`);
      return { id, label: HEROES[id].title.toUpperCase(), disabled: !!refusal };
    });
    if (pages > 1) actions.push({ id: 'page', label: `NEXT RECIPIENTS · ${page + 1}/${pages}` });
    this.gearDialog('Choose a recipient', lines, actions, action => {
      if (action === 'page') this.transferRecipients(from, slot, (page + 1) % pages, true);
      else if (action === 'close') this.transferSlots(from);
      else this.confirmTransfer(from, action, slot);
    }, { compact: true, focus: paged ? 'page' : actions.find(a => !a.disabled)?.id });
  }

  confirmTransfer(from, to, slot) {
    const p = this.app.store.profile, item = p.gear[from]?.[slot];
    if (!item || !p.heroes.includes(to) || wearRefusal(p.gear[to], item, to)) return this.transferRecipients(from, slot);
    // Both heroes' gear as confirmed here: either changed meanwhile (another tab), its step is refused.
    const fromRev = gearRevision(p, from), toRev = gearRevision(p, to), worn = p.gear[to]?.[slot];
    this.gearDialog('Confirm transfer', [
      `${itemName(item)} · ${HEROES[from].title} → ${HEROES[to].title}`,
      `No gold is spent. ${HEROES[from].title} gives the item up.`,
      ...(worn ? [`${HEROES[to].title}'s ${itemName(worn)} goes to the inventory.`] : []),
    ], [{ id: 'confirm', label: 'TRANSFER' }], async action => {
      if (action !== 'confirm') return this.transferRecipients(from, slot);
      // Held open until both answers come, as an inventory save is: dismissed mid-request, its result
      // would pop up later, perhaps once a run had begun with the gear as it was.
      this.inventorySaving = true;
      this.gearDialog('Transferring', ['Checking the recipient and moving the item.'], [], null);
      const { store } = this.app, failed = () => ({ ok: false, error: 'Could not save. Try again.' });
      let result = await store.manageInventory({ hero: from, source: 'gear', slot, expected: item, expectedGearRev: fromRev, action: 'stash' }).catch(failed);
      let lines = [result.error];
      if (result.ok) {
        // Stored last, so it is the inventory's last item; failing here, it stays stored.
        const index = store.profile.stash.length - 1;
        result = sameItem(store.profile.stash[index], item)
          ? await store.manageInventory({ hero: to, source: 'stash', index, expected: item, expectedGearRev: toRev, expectedStashSize: store.profile.stash.length, action: 'equip' }).catch(failed)
          : { ok: false, error: 'Inventory changed. Review the item again.' };
        lines = result.ok ? [`${HEROES[to].title} received ${itemName(item)}.`] : [result.error, `${itemName(item)} waits in the inventory.`];
      }
      this.inventorySaving = false;
      // The showcase reads the hero's gear once, when built: rebuilt from the profile the answers
      // leave, EQUIPPED STATS match the gear doll.
      this.preview = null;
      if (result.ok) sfx('pick');
      if (result.ok && store.kept === false) lines.push('Could not save this change.');
      this.gearDialog(result.ok ? 'Transfer complete' : 'Transfer unavailable', lines, [], () => this.equipment(from));
    });
  }

  journey() {
    this.dialogFrom = 'journey';
    const p = this.app.store.profile;
    this.dialog = new MenuDialog(DEMO ? 'Your demo adventure' : 'Your journey', DEMO ? [
      { text: goalText(nextGoal(p)), color: '#fee761' },
      ...DEMO_DETAILS,
    ] : [
      { text: goalText(nextGoal(p)), color: '#fee761' },
      `${p.heroes.length} of ${HERO_ORDER.length} heroes recruited. Survive the time listed on each recruit's card.`,
      // The Survival maps in the order they open (data/maps.js).
      `Win a night in Survival to open the next land: ${MAP_LADDER.map((m) => m.name.replace(/^The /, 'the ')).join(', ').replace(/, (?=[^,]*$)/, ', then ')}.`,
      'The east gate leads to Survival. Win a night with any hero to open the north gate to the Dungeon.',
      'Clear the Dungeon with Knight, Ranger, Sorcerer, Shadow, then Necromancer to open the west gate. Other heroes may enter once the Dungeon opens.',
      'The west gate leads to Unlimited Survival. Ranked records your best time and title for each hero.',
      'Weapons and relics unlock through milestones in the Codex. Permanent upgrades are bought in the Armory.',
    ], RELEASE ? [] : [{ id: 'guide', label: 'FIELD GUIDE · NEW TAB' }]);
    // The guide is a web companion. Packaged games stay offline.
    this.dialogAction = action => {
      if (!RELEASE && action === 'guide') window.open('guide/#' + this.lastHero, '_blank', 'noopener,noreferrer');
    };
    this.app.ui.focus('detail_close');this.app.ui.lock(0.2);
  }
}
