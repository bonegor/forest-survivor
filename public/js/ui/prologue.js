import { Prologue, ROAD } from '../game/prologue.js';
import { input, padKey } from '../engine/input.js';
import { view } from '../engine/view.js';
import { saveSettings } from '../engine/storage.js';
import { clamp } from '../engine/util.js';
import { FIRST_MAP } from '../data/maps.js';
import { PROGRESS } from '../shared/progress.js';
import { button, panel, dim, drawText, wrapText, textWidth, textCanvas } from './ui.js';
import { flank } from './skin.js';
import { MusicMenu } from './music-menu.js';
import { stopCombatMusicPreview } from '../engine/audio.js';

const POINTER_ONLY = { pointerOnly: true }; // ui.js item: a click or a tap only, no key focus

export class PrologueScreen {
  enter(app, params = {}) {
    this.app = app;
    this.replay = !!params.replay;
    this.game = new Prologue({ settings: app.settings });
    this.paused = false;
    this.musicMenu = null;
    this.arrival = null;
    this.finished = false;
    this.ultRect = null; // the stand's key panel, a tap or a click on it the press (drawStand)
    // What the stand's panel says as last drawn, made anew only when it changes (drawStand).
    this.keyFor = null;
    this.slainN = this.tallyN = -1;
    app.ui.lock(0.4);
    app.ui.noSpace = true;
    input.releaseTouches();
    input.joystickEnabled = true;
    input.touchRegions = (x, y) => {
      // The ultimate's press as the night's orb gives it (Player.update reads 'ult'): Space still
      // can't reach SKIP INTRO (ui.noSpace), and 'skip' has no key of its own.
      const r = this.ultRect;
      if (r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return 'ult';
      if (x > view.W - 78 && y < 28) return 'skip';
      if (x > view.W - 32 && y > view.H - 28) return 'pause';
      return null;
    };
  }

  leave() {
    stopCombatMusicPreview();
    input.joystickEnabled = false;
    input.touchRegions = null;
    input.releaseTouches();
    this.app.ui.noSpace = false;
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    const app = this.app;
    if (this.replay) {
      app.go('title');
      return;
    }
    // The road ends in the desert, and the first night is spent there (the owner's, 28 October 2026:
    // "the first one where we start is the desert map"; data/maps.js FIRST_MAP), as is the trial
    // screen's until another map is picked: saved with the intro done, in the one write.
    app.settings.prologueDone = true;
    app.settings.map = FIRST_MAP;
    // One who walked the whole road knows how to move (at its end, the stand there skipped or not):
    // the first night's banners go to the rest.
    if (this.game.reached || this.game.stand) app.settings.hints = { ...app.settings.hints, move: 1 };
    saveSettings(app.settings);
    app.choice = { hero: 'knight', mode: 's15', diff: 'easy', nightmare: false, map: FIRST_MAP };
    // These coins join the first night, and with them the caravan's pay for the escort (ROAD.pay,
    // however the road ended: walked, skipped or left from its pause), all banked with the night's
    // ordinary end-of-run save, so even a quick first fall buys an Armory rank.
    app.go('game', { prologueGold: this.game.gold + ROAD.pay });
  }

  frame(dt) {
    const { app, game: g } = this, ui = app.ui;
    // Left behind (input.away): paused, as Esc would.
    const away = input.away && !this.paused && g.state === 'play' && this.arrival === null;
    if (away || (!this.musicMenu && input.pressed('pause') && ui.lockT <= 0 && this.arrival === null && (g.state === 'play' || this.paused))) {
      this.paused = !this.paused;
      g.state = this.paused ? 'paused' : 'play';
      input.releaseTouches();
      ui.focus('road_resume');
      ui.lock(0.2);
    }
    input.joystickEnabled = !this.paused && this.arrival === null && g.state !== 'over';
    // A click on the stand's key panel looses the ultimate too, as a tap on it does (touchRegions).
    const r = this.ultRect, m = input.mouse;
    if (r && m.clicked && m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h) input.virtual.add('ult');
    if (!app.devHold && !this.paused && this.arrival === null) g.update(dt);
    if (g.reached && this.arrival === null) {
      this.arrival = 0;
      g.state = 'paused';
      input.releaseTouches();
      this.ultRect = null; // no key panel under the card (its RETURN TO CAMP took no tap there)
    }
    // The card holds longer when it names the ultimate's goal too (a Whirlwind shown at the stand).
    const goal = !this.replay && !!g.stand?.pressed;
    if (this.arrival !== null) {
      this.arrival += dt;
      g.fade = clamp(this.arrival / 1.2, 0, 1);
      if (!this.replay && this.arrival >= (goal ? 5.5 : 4)) { this.finish(); return; }
    }
    g.draw(view.ctx);
    const ctx = view.uctx, W = view.W, H = view.H;
    ctx.clearRect(0, 0, W, H);
    if (this.arrival !== null) {
      // The road's end, the Sunscorch: the desert of the first night (28 October 2026). Its name as
      // every screen's title is set (screens.js header: Jacquard 12 in gold between the dividers),
      // the dark it comes up out of the menus' ink, not a bare black; the words fading in with the
      // dark, not printed over the desert while it is still there to see.
      ctx.fillStyle = `rgba(13,11,20,${g.fade})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = g.fade;
      // Its words in blocks 5 pixels apart: the story; then, on the way to the first night, the
      // gems' lesson, the caravan's pay (ROAD.pay) and, if the stand's Whirlwind was shown, when it
      // is his to keep (the next run after one of PROGRESS.ultTime). Title and words centred
      // together on the screen once they run longer than the title is tall.
      const wrap = Math.min(290, W - 32), blocks = (this.cardBlocks ??= []);
      blocks.length = 0;
      blocks.push([wrapText('By midday, Aldric reached the Sunscorch. Something stirred beneath the sand.', wrap), '#ead4aa']);
      if (!this.replay) {
        blocks.push([wrapText('In the Sunscorch, gather soul gems to choose an upgrade.', wrap), '#8fb8ff']);
        blocks.push([wrapText(`The caravan pays you ${ROAD.pay} gold.`, wrap), '#fee761']);
        // As the hero screen says it (hero-selection.js: 'Survive 02:00 with this hero to use
        // Whirlwind next run'), the time as prose writes it, on one line at 320 wide: it opens for
        // the run after one that lasts it, never during it.
        const t = PROGRESS.ultTime, at = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
        if (goal) blocks.push([wrapText(`Survive ${at} to use the ${g.player.hero.ultName} from your next run.`, wrap), '#f6757a']);
      }
      const textH = blocks.reduce((n, [ls]) => n + ls.length * 11, 0) + (blocks.length - 1) * 5;
      const title = textCanvas('The Sunscorch', ['#fff6c2', '#fee761', '#feae34', '#f77622'], '#181425', '#0d0b14', 'heading');
      const top = Math.round(H / 2 - Math.max(0, (textH - 8 - title.height) / 2));
      const hw = title.width / 2, ty = top - 8 - title.height;
      ctx.drawImage(title, Math.round(W / 2 - hw), ty);
      flank(ctx, W / 2 - hw - 4, W / 2 + hw + 4, ty + 9, Math.min(48, W / 2 - hw - 10));
      let y = top;
      for (const [ls, color] of blocks) {
        for (const s of ls) { drawText(ctx, s, W / 2, y, { align: 'center', color }); y += 11; }
        y += 5;
      }
      ctx.globalAlpha = 1;
      if (this.replay) {
        ui.begin(dt);
        if (button(ctx, ui, 'road_done', W / 2 - 65, H / 2 + 45, 130, 15, 'RETURN TO CAMP')) this.finish();
        ui.end();
      }
      return;
    }
    // The stand's Whirlwind launched as the night's is (Hud: the dimming round him under the band,
    // the cut-in over it all); neither draws anything without a launch.
    g.hud.drawUltDim(ctx, W, H);
    this.drawHud(ctx, W, H, dt);
    g.hud.drawUltBand(ctx, W, H);
    if (this.paused || g.state === 'over') this.drawPause(ctx, W, H, dt);
  }

  drawHud(ctx, W, H, dt) {
    const { app, game: g } = this, p = g.player, ui = app.ui;
    // The band in the menus' own inks (it was a green of its own, left from the forest road, over
    // the sand): the panels' dark, edged under with their copper trim and ink line; its title in
    // the plates' gold gothic, the road's bar a groove filling in amber as the Codex's bars do.
    ctx.fillStyle = 'rgba(21,19,31,0.88)';
    ctx.fillRect(0, 0, W, 47);
    ctx.fillStyle = '#b86f50'; ctx.fillRect(0, 47, W, 1);
    ctx.fillStyle = '#0d0b14'; ctx.fillRect(0, 48, W, 1);
    // The road to the Sunscorch (28 October 2026), its title clear of SKIP INTRO: 144 pixels from 320
    // wide, the short one's 104 under it (the Darkwood's were 127 and 106).
    drawText(ctx, W < 320 ? 'Road to Sunscorch' : 'The road to the Sunscorch', 9, 7, { color: ['#fff6c2', '#fee761', '#feae34', '#d77643'], font: 'gothic' });
    drawText(ctx, `HP ${Math.ceil(p.hp)}/${p.maxHp}   GOLD ${g.gold}`, 9, 26, { color: '#ead4aa' });
    // The way from the camp to its end, a bar between their names, 12 pixels clear of each.
    const end = 'SUNSCORCH', bar = Math.max(16, W - 65 - textWidth(end)), done = Math.round(bar * g.progress);
    drawText(ctx, 'CAMP', 9, 39, { color: '#8b9bb4' });
    drawText(ctx, end, W - 9, 39, { align: 'right', color: '#8b9bb4' });
    ctx.fillStyle = '#262b44'; ctx.fillRect(44, 41, bar, 3);
    ctx.fillStyle = '#feae34'; ctx.fillRect(44, 41, done, 3);
    ctx.fillStyle = '#fee761'; ctx.fillRect(44, 41, done, 1);
    if (!this.paused && g.state === 'play') {
      // Both answer a click or a tap only (POINTER_ONLY): the walking keys moved a focus between
      // them, and Enter or a pad's A threw the road away. Esc, P or Start opens the pause instead.
      ui.begin(dt);
      if (button(ctx, ui, 'road_skip', W - 73, 7, 65, 14, this.replay ? 'END REPLAY' : 'SKIP INTRO', POINTER_ONLY) || (input.pressed('skip') && ui.lockT <= 0)) {
        this.finish();
      }
      if (button(ctx, ui, 'road_pause', W - 27, H - 23, 20, 15, 'II', POINTER_ONLY)) {
        this.paused = true; g.state = 'paused'; input.releaseTouches(); ui.focus('road_resume'); ui.lock(0.2);
      }
      ui.end();
    }
    if (g.time < 7) {
      const move = input.device === 'touch' ? 'Drag to walk' : input.device === 'pad' ? 'Left stick to walk' : 'WASD or arrows to walk';
      // The way to the pause panel (SKIP THE ROAD is there) for those who can't click the buttons.
      const menu = input.device === 'touch' ? '' : input.device === 'pad' ? ' Start: menu.' : ' Esc: menu.';
      // In a framed panel as the menus' are, as wide as its words (a box to the screen's edge held
      // two lines in its left half), its words inside the frame's lines; well clear of the II button.
      // The sword cuts only to the side the hero faces (weapons.js sideways): said, not "automatically".
      const lines = wrapText(`${move}. Follow the road east. Your sword swings by itself, to the side you face.${menu}`, Math.min(300, W - 55));
      const bw = Math.max(...lines.map((s) => textWidth(s))) + 14, bh = lines.length * 11 + 9, by = H - 5 - bh;
      panel(ctx, 5, by, bw, bh, { fill: 'rgba(21,19,31,0.88)', rivets: false });
      lines.forEach((s, i) => drawText(ctx, s, 12, by + 5 + i * 11, { color: '#ead4aa' }));
    }
    if (g.guideAlpha > 0.02 && !this.paused) {
      const target = g.guideTarget(), angle = Math.atan2(target.y - p.y, target.x - p.x);
      const a = g.guideAlpha * (0.6 + 0.15 * Math.sin(g.time * 2.5));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(W / 2 + Math.cos(angle) * 40, H / 2 + Math.sin(angle) * 40);
      ctx.rotate(angle);
      ctx.fillStyle = '#fff0b0';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-3, -7); ctx.lineTo(0, -2); ctx.lineTo(-10, -2); ctx.lineTo(-10, 2); ctx.lineTo(0, 2); ctx.lineTo(-3, 7); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = g.guideAlpha;
      drawText(ctx, 'Follow the path', W / 2, H - 44, { align: 'center', color: '#fff0b0' });
      ctx.globalAlpha = 1;
    }
    this.ultRect = null;
    if (g.stand && !this.paused && g.state === 'play') this.drawStand(ctx, W, H);
  }

  // The last stand at the road's end (game/prologue.js STAND), over the bottom of the screen: the
  // key that looses the ultimate in a framed panel as the walking hint's, blinking as the night's
  // orb does when full (hud.js drawOrbs), a tap on it the press (touchRegions); once pressed, its
  // kills counting there as beside the night's orb, then its tally.
  drawStand(ctx, W, H) {
    const g = this.game, s = g.stand, foot = H - 34;
    if (!s.pressed) {
      const device = input.device;
      if (this.keyFor !== device || this.keyPs !== input.pad.ps) {
        this.keyFor = device;
        this.keyPs = input.pad.ps;
        this.keyText = device === 'pad' ? `Press ${padKey('X')}` : device === 'touch' ? 'Tap here' : 'Press SPACE';
        this.ultText = g.player.hero.ultName.toUpperCase();
      }
      const bw = Math.max(textWidth(this.keyText), textWidth(this.ultText)) + 20, bh = 31;
      const bx = Math.round(W / 2 - bw / 2), by = foot - bh;
      panel(ctx, bx, by, bw, bh, { fill: 'rgba(21,19,31,0.88)', rivets: false });
      const blink = Math.floor(g.time * 3) % 2 === 0;
      drawText(ctx, this.keyText, W / 2, by + 6, { align: 'center', color: blink ? '#ffffff' : '#fee761' });
      drawText(ctx, this.ultText, W / 2, by + 17, { align: 'center', color: '#f6757a' });
      // Its tap target 10 pixels round it, short of the II button's corner.
      const r = (this.ultAt ??= { x: 0, y: 0, w: 0, h: 0 });
      r.x = bx - 10;
      r.y = by - 10;
      r.w = Math.min(bw + 20, W - 36 - r.x);
      r.h = bh + 20;
      this.ultRect = r;
      return;
    }
    if (s.over < 0) {
      const run = g.ultRun;
      if (!run || run.kills <= 0) return;
      if (this.slainN !== run.kills) {
        this.slainN = run.kills;
        this.slainImg = textCanvas(`×${run.kills}`, ['#ffffff', '#f6757a', '#be4a2f'], '#181425', null, 'bold');
      }
      const c = this.slainImg;
      ctx.drawImage(c, Math.round(W / 2 - c.width), foot - c.height * 2, c.width * 2, c.height * 2);
      return;
    }
    // Its tally where the count was, lettered as the night's receipt banner is (Hud.layoutBanners):
    // twice its size where that fits.
    if (this.tallyN !== s.slain) {
      this.tallyN = s.slain;
      this.tallyImg = textCanvas(`${g.player.hero.ultName.toUpperCase()} · ${s.slain} slain`, ['#ffffff', '#f6757a', '#f6757a'], '#181425');
    }
    const c = this.tallyImg, k = c.width * 2 <= W - 16 ? 2 : 1;
    ctx.drawImage(c, Math.round(W / 2 - (c.width * k) / 2), foot - c.height * k, c.width * k, c.height * k);
  }

  drawPause(ctx, W, H, dt) {
    const { app, game: g } = this, ui = app.ui, fallen = g.state === 'over';
    if (this.musicMenu) {
      if (this.musicMenu.draw(ctx, W, H, dt) === 'close') {
        this.musicMenu = null;
        ui.focus('road_music');
      }
      return;
    }
    dim(ctx, W, H, 0.6);
    const w = Math.min(250, W - 20), x = (W - w) / 2;
    const lines = wrapText(fallen ? 'Try the road again, or go on to the Sunscorch.' : 'A short journey before the first fight.', w - 16);
    const h = 111 + lines.length * 11, y = H / 2 - h / 2, by = y + 32 + lines.length * 11;
    panel(ctx, x, y, w, h, { title: fallen ? 'Back on your feet' : 'The road can wait' });
    lines.forEach((s, i) => drawText(ctx, s, W / 2, y + 22 + i * 11, { align: 'center', color: '#c0cbdc' }));
    ui.begin(dt);
    if (button(ctx, ui, 'road_resume', W / 2 - 65, by, 130, 15, fallen ? 'TRY AGAIN' : 'RESUME')) {
      if (fallen) this.game = new Prologue({ settings: app.settings });
      this.paused = false; this.game.state = 'play'; ui.lock(0.2);
    }
    if (button(ctx, ui, 'road_music', W / 2 - 65, by + 23, 130, 15, 'MUSIC')) this.musicMenu = new MusicMenu(app);
    if (button(ctx, ui, 'road_leave', W / 2 - 65, by + 46, 130, 15, this.replay ? 'RETURN TO CAMP' : 'SKIP THE ROAD')) this.finish();
    ui.end();
  }
}
