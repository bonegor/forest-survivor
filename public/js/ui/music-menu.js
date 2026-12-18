import { input, padKey } from '../engine/input.js';
import { RELEASE } from '../engine/build.js';
import { SCORE_VERSION } from '../engine/music-output.js';
import { fmtClock } from '../engine/util.js';
import { CLASSIC_MUSIC, WATCHFIRE_MUSIC, DEFAULT_MUSIC, MUSIC_ROLES, normalizeMusicTracks, normalizeMusicTrack, musicTracksForRole, recordingFor } from '../engine/combat-music.js';
import { currentMusicTrack, previewMusicTrack, stopMusicPreview, musicPreview, setMusicTrack } from '../engine/audio.js';
import { saveSettings } from '../engine/storage.js';
import { button, dim, drawText, fitText, panel, textWidth } from './ui.js';

const optionId = (id) => 'soundtrack_' + id;
const roleId = (id) => 'music_role_' + id;
export const MUSIC_HELP = 'Hear the third edition of {Second Wind}. The music builds as enemies close in.';
const TAB_HELP = {
  menu: 'Choose what plays at the {title}, in camp and while picking a hero.',
  battle: 'Choose {By map} for a different theme in each land, or pick one tune for all five.',
  boss: 'Choose {By boss} for three different fights, or pick one tune for all bosses.',
  crypt: 'Choose {By floor} for the three {dungeon} themes. A side crypt uses the first one.',
};
function scoreName(choices) {
  const matches = score => MUSIC_ROLES.every(({ id }) => (choices?.[id] ?? DEFAULT_MUSIC[id]) === score[id]);
  return matches(DEFAULT_MUSIC) ? 'SECOND WIND' : matches(WATCHFIRE_MUSIC) ? 'WATCHFIRE'
    : matches(CLASSIC_MUSIC) ? 'CLASSIC' : 'CUSTOM';
}

// On the smallest screens there is room beside Options, but not beside
// the whole stack. Reserve that space before drawing either button.
export function titleMusicLayout(W, top, stack, bw, logoWidth, optionsY, bh) {
  const above = stack - top >= 34, margin = Math.floor((W - bw) / 2);
  if (!above && margin < 49) {
    return { x: Math.round((W + bw) / 2) - 24, y: optionsY, width: 24, h: bh, inline: true };
  }
  const room = above ? 128 : Math.min(128, margin - 25);
  const width = room < 91 ? 24 : room, h = 26;
  const x = above ? Math.round((W - width) / 2) : 7;
  const y = above ? Math.round((top + stack - h) / 2) : (W - logoWidth) / 2 > width + 10 ? 7 : top;
  return { x, y, width, h };
}

// Register after Play so a keyboard still starts the game.
export function titleMusicButton(ctx, app, { x, y, width, h }) {
  const ui = app.ui, id = 'title_music';
  const pressed = ui.item(id, x, y, width, h, { help: MUSIC_HELP, fallback: true });
  const hot = ui.focused(id);
  const current = currentMusicTrack();
  const title = current || recordingFor(app.settings.musicTracks?.menu ?? DEFAULT_MUSIC.menu, 'title');
  const muted = app.settings.music === 0;
  panel(ctx, x, y, width, h, { fill: hot ? '#352032' : '#141423', trim: hot ? ['#fee761', '#ba633a'] : ['#5b5378', '#343044'], rivets: false });
  // Four miniature level bars. Keep the reduced-motion option still.
  for (let i = 0; i < 4; i++) {
    const wave = muted ? 2 : !current || app.settings.softFlash ? [5, 11, 8, 4][i]
      : Math.round(7 + Math.sin(ui.t * 6 + i * 1.8) * 4);
    const level = Math.max(1, Math.round(wave * Math.min(1, (h - 6) / 12)));
    const base = y + Math.floor((h + Math.min(10, h - 6)) / 2);
    ctx.fillStyle = muted ? '#8b9bb4' : hot ? '#fff3a8' : '#feae34';
    ctx.fillRect(x + 6 + 3*i, base - level, 2, level);
    ctx.fillStyle = muted ? '#8b9bb4' : '#fee761';
    ctx.fillRect(x + 6 + 3*i, base - 1 - level, 2, 1);
  }
  if (width > 24) {
    const score = scoreName(app.settings.musicTracks);
    const heading = 'MUSIC · ' + score;
    drawText(ctx, textWidth(heading) <= width - 25 ? heading : 'MUSIC', x + 21, y + 4, { color: hot ? '#fff3a8' : '#feae34', outline: null });
    drawText(ctx, fitText(muted ? 'Muted in Options' : title?.name || 'Choose music', width - 25),
      x + 21, y + 14, { color: hot ? '#ffffff' : '#ead4aa', outline: null });
  }
  return pressed;
}

// The pre-run picker uses the same duration label.
export function trackLength(track) {
  if (!track.seconds) return track.file ? 'LOOP' : 'AUTO';
  return fmtClock(Math.round(track.seconds));
}

// Keep the tempo with its unit and the duration in the same place in
// both pickers. Otherwise the automatic wrap can leave "BPM" on its own.
export function trackHelp(track, role) {
  if (track.place && track.bpm) {
    return `{Second Wind} · ${track.place}\n${track.genre} · ${track.bpm} BPM · ${trackLength(track)}`;
  }
  if (role === 'boss' && track.id === 'crown-of-cinders') {
    return 'In Survival and Dungeon Run, each boss enters on a new phrase. The {last} gets a guitar solo.';
  }
  return track.help;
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
    const score = scoreName(app.settings.musicTracks);
    const secondWind = score === 'SECOND WIND';
    // Saved song names stay the same between arrangements. Identify
    // the edition here, with a shorter heading on narrow screens.
    const title = secondWind && w >= 204 ? 'SECOND WIND · THIRD EDITION' : 'MUSIC · ' + score;
    panel(ctx, x, y, w, h, { title });
    const tabWidth = (w - 16) / columns;
    for (const [i, role] of MUSIC_ROLES.entries()) {
      if (button(ctx, ui, roleId(role.id), x + 8 + (i % columns) * tabWidth, y + 10 + Math.floor(i / columns) * 16, tabWidth - 2, 14,
        fitText(role.name, tabWidth - 8), { on: role.id === this.role, help: TAB_HELP[role.id] })) {
        this.setRole(role.id); ui.end(); return null;
      }
    }
    const current = currentMusicTrack(), preview = this.audio.state();
    const excerpt = preview && recordingFor(preview.recording || preview.id);
    // The title or field track remains loaded under a preview. Show the
    // selected setting above the list and the temporary excerpt below.
    const label = app.settings.music === 0 ? 'MUTED IN OPTIONS'
      : preview ? 'Selected · ' + tracks[selectedIndex].name
      : current ? 'SONG · ' + current.name : '10 SECOND PREVIEWS';
    // The standalone album lives beside the web game. Offline packages
    // have only the in-game player and never send a player off-site.
    const albumWidth = w < 214 ? 49 : 79;
    drawText(ctx, fitText(label, w - (RELEASE ? 16 : albumWidth + 24)), RELEASE ? W / 2 : x + 12,
      y + 29 + tabExtra, { align: RELEASE ? 'center' : 'left', color: '#c0cbdc' });
    if (!RELEASE && button(ctx, ui, 'music_album', x + w - albumWidth - 8, y + 26 + tabExtra, albumWidth, 13,
      w < 214 ? 'ALBUM' : 'FULL ALBUM', {
        color: '#fee761', pointer: false, fallback: true, help: 'Hear all 15 songs and try the {fight mixes} in a new tab. Your settings stay here.',
      })) {
      const song = excerpt || current;
      window.open('soundtrack/?mix=' + SCORE_VERSION + (song?.cue ? '#' + song.id : ''), '_blank', 'noopener,noreferrer');
    }
    for (let i = 0; i < visible.length; i++) {
      const track = visible[i], id = optionId(track.id), ry = y + 42 + tabExtra + i * row;
      const help = trackHelp(track, this.role);
      const hit = ui.item(id, x + 8, ry, w - 16, row, { group: 'soundtracks', home: track.id === selected, help });
      const focused = ui.focused(id), active = track.id === selected;
      if (focused) {
        ctx.fillStyle = '#3e2731';
        ctx.fillRect(x + 8, ry, w - 16, row - 1);
      }
      const tag = w < 250 ? trackLength(track) : track.place || track.genre || trackLength(track);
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
    const controls = input.device === 'touch' ? 'TAP A TRACK TO CHOOSE' : input.device === 'pad' ? `${padKey('A')} CHOOSE · ${padKey('B')} BACK` : 'ENTER CHOOSE · ESC BACK';
    const status = preview ? `${preview.playing ? '10s PREVIEW' : 'LOADING'} · ${excerpt?.name || 'MUSIC'}` : controls;
    drawText(ctx, fitText(status, w - 14), W / 2, footer + 18,
      { align: 'center', color: preview?.playing ? '#feae34' : '#8b9bb4' });
    const showOlder = secondWind && !this.beforeScore && w >= 214;
    const actions = showOlder ? 204 : 154, left = Math.round((W - actions) / 2);
    if (button(ctx, ui, 'music_score', left, footer + 30, showOlder ? 60 : 90, 14,
      this.beforeScore ? 'UNDO SCORE' : secondWind ? 'CLASSIC' : 'SECOND WIND', {
        help: this.beforeScore ? 'Restore the {four music choices} you had before switching.'
          : secondWind ? 'Play the {classic} menu, battle, boss and crypt tracks. Undo here.'
          : 'Play {Second Wind} on every tab. Each map, floor and boss gets its own song.',
      })) this.switchScore(secondWind ? CLASSIC_MUSIC : DEFAULT_MUSIC);
    if (showOlder && button(ctx, ui, 'music_watchfire', left + 65, footer + 30, 74, 14, 'WATCHFIRE', {
      help: 'Play the previous score, {Watchfire}. Undo here.',
    })) this.switchScore(WATCHFIRE_MUSIC);
    if (button(ctx, ui, 'music_done', left + actions - 60, footer + 30, 60, 14, 'DONE', { fallback: true })) return this.close();
    ui.end();
    const focused = tracks.find((track) => ui.focusId === optionId(track.id));
    if (focused && focused.id !== this.previewed) this.preview(focused.id);
    return null;
  }
}
