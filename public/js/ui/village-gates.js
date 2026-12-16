// The shortcut and the physical sign choose the same road. Keep this
// panel in camp so Back never discards the hero's place or a shop visit.
import { input } from '../engine/input.js';
import { canPlay } from '../shared/profile.js';
import { HEROES } from '../data/heroes.js';
import { lockReason } from './ladder.js';
import { MenuDialog } from './menu-dialog.js';
import { trialScene, SCENE } from './scenes.js';
import { panel, button, drawText, fitText, padlock } from './ui.js';

const NOTES = {
  s15: 'Choose a map · 15 minutes',
  dungeon: 'Defeat three guardians',
  ranked: 'Ranked · Elite only',
};

export class GateMenu {
  constructor(app, gates, map, blocked = null) {
    this.app = app;
    this.gates = gates;
    this.map = map;
    this.who = 'gates';
    const current = gates.find(g => g.mode === app.choice.mode && this.ready(g)) || gates[0];
    app.ui.focus('road_' + current.id);
    app.ui.lock(.2);
    if (blocked) this.explain(blocked);
  }

  ready(gate) {
    return canPlay(this.app.store.profile, gate.mode, this.app.choice.hero);
  }

  explain(gate) {
    const { ui, choice, store } = this.app;
    this.dialog = new MenuDialog(gate.label, [
      'The ' + gate.direction.toLowerCase() + ' gate is open. Your ' + HEROES[choice.hero].title + ' cannot enter yet.',
      lockReason(store.profile, gate.mode, choice.hero) + ' to enter with this hero. Or choose an eligible hero now.',
    ], [{ id: 'hero', label: 'CHANGE HERO' }], { tight: true });
    ui.focus('detail_hero');
    ui.lock(.2);
  }

  draw(ctx, W, H, dt) {
    const ui = this.app.ui;
    if (this.dialog) return this.dialog.draw(ctx, ui, W, H, dt);
    const w = Math.min(290, W - 20), x = Math.round((W - w) / 2);
    const row = Math.min(47, Math.floor((H - 65) / this.gates.length));
    const h = row * this.gates.length + 43, y = Math.floor((H - h) / 2) + 4;
    panel(ctx, x, y, w, h, { title: 'Choose a Gate' });
    ui.begin(dt);
    let result = null;
    this.gates.forEach((g, i) => {
      const top = y + 10 + i * row, left = x + 8, ww = w - 16, id = 'road_' + g.id;
      const ready = this.ready(g);
      const note = ready ? NOTES[g.mode] : 'Check hero requirement';
      const choose = ui.item(id, left, top, ww, row - 3, { help: ready
        ? 'Walk to the {' + g.direction + ' gate}. Choose Set out again to skip the walk.'
        : lockReason(this.app.store.profile, g.mode, this.app.choice.hero) });
      const hot = ui.focused(id);
      panel(ctx, left, top, ww, row - 3, { rivets: false, fill: hot ? '#342034' : '#171423',
        trim: hot ? ['#fee761', '#ba633a'] : ['#494462', '#352f48'] });
      const sw = w < 208 ? 28 : 47, sh = Math.min(row - 11, SCENE.h);
      const art = trialScene(g.mode, ready, g.mode === 's15' ? this.map : undefined);
      ctx.drawImage(art, Math.floor((SCENE.w - sw) / 2), Math.floor((SCENE.h - sh) / 2),
        sw, sh, left + 4, top + 4, sw, sh);
      if (!ready) padlock(ctx, left + Math.floor(sw / 2), top + Math.floor(sh / 2), 1, '#8b9bb4', '#eee3d5');
      const tx = left + sw + 10, room = ww - sw - 16, ty = top + Math.floor((row - 23) / 2);
      drawText(ctx, fitText(g.label, room), tx, ty, { color: hot ? '#fff3a8' : g.ink });
      drawText(ctx, fitText(note, room), tx, ty + 11, { color: '#b5c3da' });
      if (w >= 236) drawText(ctx, g.direction.toUpperCase(), left + ww - 7, ty, { align: 'right', color: g.ink });
      if (choose) {
        if (ready) result = g;
        else this.explain(g);
      }
    });
    if (button(ctx, ui, 'roads_back', Math.round((W - 84) / 2), y + h - 29, 84, 20, 'BACK') ||
        (ui.lockT <= 0 && input.pressed('back'))) result = 'close';
    ui.end();
    return result;
  }
}
