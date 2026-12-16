import { input, padKey } from '../engine/input.js';
import { fmtClock } from '../engine/util.js';
import { CLASSIC_MUSIC, DEFAULT_MUSIC, MUSIC_ROLES, normalizeMusicTracks, normalizeMusicTrack, musicTracksForRole, recordingFor } from '../engine/combat-music.js';
import { previewMusicTrack, stopMusicPreview, musicPreview, setMusicTrack } from '../engine/audio.js';
import { saveSettings } from '../engine/storage.js';
import { button, dim, drawText, fitText, panel, textWidth } from './ui.js';

const optionId = (id) => 'soundtrack_' + id;
const roleId = (id) => 'music_role_' + id;
export const MUSIC_HELP = 'Preview tracks or choose a theme for each {map} and {dungeon floor}. Bosses have their own music.';
const TAB_HELP = {
  menu: 'Choose what plays at the {title}, in camp and while picking a hero.',
  battle: 'Choose {By map} for a different theme in each land, or pick one tune for all five.',
  boss: 'This theme takes over for {boss fights}. Your regular music resumes afterwards.',
  crypt: 'Choose {By floor} for the three {dungeon} themes. A side crypt uses the first one.',
};
// The pre-run picker uses the same duration label.
export function trackLength(track) {
  if (!track.seconds) return track.file ? 'LOOP' : 'AUTO';
  return fmtClock(Math.round(track.seconds));
}

// The MUSIC menu, opened from Options and the pause panel: a tab for each role (menu, battle, boss,
// crypt), each keeping its own choice in settings.musicTracks; browsing only auditions a short
// excerpt. Pages leave room for more tracks.
export class MusicMenu {
  constructor(app, audio = {}) {
    this.app = app;
    this.audio = { preview: previewMusicTrack, stop: stopMusicPreview,
      state: musicPreview, choose: setMusicTrack, ...audio };
    this.role = 'battle';
    this.page = null;
    this.previewed = null;
    this.noSpace = app.ui.noSpace;
    app.ui.noSpace = false;
    app.ui.focusId = optionId(this.selected());
    app.ui.focus(app.ui.focusId);
    app.ui.lock(0.18);
  }

  selected() {
    return normalizeMusicTrack(this.app.settings.musicTracks?.[this.role], this.role);
  }

  setRole(role) {
    if (role === this.role) return;
    this.role = role;
    this.page = null;
    this.previewed = null;
    this.audio.stop();
    this.app.ui.focusId = optionId(this.selected());
    this.app.ui.focus(this.app.ui.focusId);
  }

  close() {
    this.audio.stop();
    this.app.ui.noSpace = this.noSpace;
    input.mouse.clicked = false;
    this.app.ui.fired = true;
    this.app.ui.lock(0.18);
    return 'close';
  }

  preview(id) {
    this.previewed = id;
    // A boss can temporarily own the music on any map or floor. Preview
    // the place the player paused in, even during that interruption.
    const game = this.app.screen?.game;
    let cue;
    if (this.role === 'battle') cue = game?.map?.music ?? this.app.choice?.map;
    if (this.role === 'crypt') cue = game?.mode === 'dungeon' ? 'dungeon-' + game.world.info.theme : 'crypt';
    this.audio.preview(id, cue);
  }

  switchScore(target) {
    // Switching the whole score can be undone until a single role is edited or the panel closes.
    const { app } = this, previous = this.beforeScore;
    this.beforeScore = previous ? null : normalizeMusicTracks(app.settings.musicTracks);
    const next = previous || target;
    this.audio.stop();
    this.previewed = null;
    app.settings.musicTracks = Object.fromEntries(MUSIC_ROLES.map(({ id }) => [id, this.audio.choose(id, next[id])]));
    saveSettings(app.settings);
    this.page = null;
    app.ui.focus(optionId(this.selected()));
    app.ui.lock(.14);
  }

  movePage(delta, tracks, capacity, pages) {
    const next = Math.max(0, Math.min(pages - 1, this.page + delta));
    if (next === this.page) return;
    this.page = next;
    this.app.ui.focusId = optionId(tracks[next * capacity].id);
    this.app.ui.focus(this.app.ui.focusId);
  }

  draw(ctx, W, H, dt) {
    const { app } = this, ui = app.ui;
    dim(ctx, W, H, 0.75);
    ui.begin(dt);
    if ((input.pressed('back') || input.pressed('pause')) && ui.lockT <= 0) return this.close();
    if (ui.lockT <= 0 && (input.pressed('tabPrev') || input.pressed('tabNext'))) {
      const index = MUSIC_ROLES.findIndex((role) => role.id === this.role);
      this.setRole(MUSIC_ROLES[(index + (input.pressed('tabNext') ? 1 : MUSIC_ROLES.length - 1)) % MUSIC_ROLES.length].id);
    }
    const tracks = musicTracksForRole(this.role), selected = this.selected();
    const w = Math.min(340, W - 20), columns = w < 220 ? 2 : MUSIC_ROLES.length;
    const tabExtra = (Math.ceil(MUSIC_ROLES.length / columns) - 1) * 16;
    const row = 16, capacity = Math.max(1, Math.min(tracks.length, Math.floor((H - 110 - tabExtra) / row)));
    const pages = Math.ceil(tracks.length / capacity);
    const selectedIndex = Math.max(0, tracks.findIndex((track) => track.id === selected));
    const focusedIndex = tracks.findIndex((track) => ui.focusId === optionId(track.id));
    if (this.page === null || this.capacity !== capacity) this.page = Math.floor((focusedIndex >= 0 ? focusedIndex : selectedIndex) / capacity);
    this.capacity = capacity;
    this.page = Math.min(pages - 1, this.page);
    if (ui.lockT <= 0) {
      if (input.pressed('pageDown') || input.pressed('pageUp')) this.movePage(input.pressed('pageDown') ? 1 : -1, tracks, capacity, pages);
      if (focusedIndex >= 0) {
        if (input.pressed('down') && focusedIndex + 1 < tracks.length && Math.floor((focusedIndex + 1) / capacity) !== this.page) {
          ui.take('down'); this.page++; ui.focusId = optionId(tracks[focusedIndex + 1].id);
        } else if (input.pressed('up') && focusedIndex > 0 && Math.floor((focusedIndex - 1) / capacity) !== this.page) {
          ui.take('up'); this.page--; ui.focusId = optionId(tracks[focusedIndex - 1].id);
        }
        if (pages > 1) {
          ui.take('left', 'right');
          if (input.pressed('left') || input.pressed('right')) this.movePage(input.pressed('right') ? 1 : -1, tracks, capacity, pages);
        }
      }
    }
    const visible = tracks.slice(this.page * capacity, (this.page + 1) * capacity);
    const h = 92 + tabExtra + capacity * row;
    const x = Math.round((W - w) / 2), y = Math.round((H - h) / 2);
    const matches = score => MUSIC_ROLES.every(({ id }) => (app.settings.musicTracks?.[id] ?? DEFAULT_MUSIC[id]) === score[id]);
    const watchfire = matches(DEFAULT_MUSIC);
    const score = watchfire ? 'WATCHFIRE' : matches(CLASSIC_MUSIC) ? 'CLASSIC' : 'CUSTOM';
    panel(ctx, x, y, w, h, { title: 'MUSIC · ' + score });
    const tabWidth = (w - 16) / columns;
    for (const [i, role] of MUSIC_ROLES.entries()) {
      if (button(ctx, ui, roleId(role.id), x + 8 + (i % columns) * tabWidth, y + 10 + Math.floor(i / columns) * 16, tabWidth - 2, 14,
        fitText(role.name, tabWidth - 8), { on: role.id === this.role, help: TAB_HELP[role.id] })) {
        this.setRole(role.id); ui.end(); return null;
      }
    }
    drawText(ctx, '10 SECOND PREVIEWS', W / 2, y + 29 + tabExtra, { align: 'center', color: '#8b9bb4' });
    for (let i = 0; i < visible.length; i++) {
      const track = visible[i], id = optionId(track.id), ry = y + 42 + tabExtra + i * row;
      const help = this.role === 'boss' && track.id === 'crown-of-cinders'
        ? 'In Survival and Dungeon Run, each boss enters on a new phrase. The {last} gets a guitar solo.'
        : track.help;
      const hit = ui.item(id, x + 8, ry, w - 16, row, { group: 'soundtracks', home: track.id === selected, help });
      const focused = ui.focused(id), active = track.id === selected;
      if (focused) {
        ctx.fillStyle = '#3e2731';
        ctx.fillRect(x + 8, ry, w - 16, row - 1);
      }
      const tag = w < 250 ? trackLength(track) : track.genre || trackLength(track);
      drawText(ctx, active ? '>' : ' ', x + 12, ry + 4, { color: '#fee761' });
      drawText(ctx, fitText(track.name, w - textWidth(tag) - 47), x + 23, ry + 4,
        { color: focused ? '#ffffff' : active ? '#fee761' : '#c0cbdc' });
      drawText(ctx, tag, x + w - 13, ry + 4, { align: 'right', color: '#8b9bb4' });
      if (hit) {
        this.beforeScore = null;
        this.preview(track.id);
        app.settings.musicTracks ??= {};
        app.settings.musicTracks[this.role] = this.audio.choose(this.role, track.id);
        saveSettings(app.settings);
      }
    }
    const footer = y + 42 + tabExtra + capacity * row + 3;
    if (pages > 1) {
      if (button(ctx, ui, 'music_prev', x + 8, footer, 48, 14, 'PREV', { disabled: this.page === 0 })) this.movePage(-1, tracks, capacity, pages);
      drawText(ctx, `${this.page + 1} / ${pages}`, W / 2, footer + 3, { align: 'center', color: '#8b9bb4' });
      if (button(ctx, ui, 'music_next', x + w - 56, footer, 48, 14, 'NEXT', { disabled: this.page === pages - 1 })) this.movePage(1, tracks, capacity, pages);
    }
    const preview = this.audio.state();
    const controls = input.device === 'touch' ? 'TAP A TRACK TO CHOOSE' : input.device === 'pad' ? `${padKey('A')} CHOOSE · ${padKey('B')} BACK` : 'ENTER CHOOSE · ESC BACK';
    const title = preview && recordingFor(preview.recording || preview.id)?.name;
    const status = preview ? `${preview.playing ? 'PREVIEW' : 'LOADING'} · ${title || 'MUSIC'}` : controls;
    drawText(ctx, fitText(status, w - 14), W / 2, footer + 18,
      { align: 'center', color: preview?.playing ? '#feae34' : '#8b9bb4' });
    if (button(ctx, ui, 'music_score', W / 2 - 79, footer + 30, 91, 14,
      this.beforeScore ? 'UNDO SCORE' : watchfire ? 'USE CLASSIC' : 'USE NEW SCORE', {
        help: this.beforeScore ? 'Restore the {four music choices} you had before switching.'
          : watchfire ? 'Play the {classic} menu, battle, boss and crypt tracks. Undo here.'
          : 'Play {Watchfire} in all four tabs, with a different theme for each map and floor. Undo here.',
      })) this.switchScore(watchfire ? CLASSIC_MUSIC : DEFAULT_MUSIC);
    if (button(ctx, ui, 'music_done', W / 2 + 19, footer + 30, 60, 14, 'DONE', { fallback: true })) return this.close();
    ui.end();
    const focused = tracks.find((track) => ui.focusId === optionId(track.id));
    if (focused && focused.id !== this.previewed) this.preview(focused.id);
    return null;
  }
}
