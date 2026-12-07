// The heroes the menus show outside a run (game/hero-stage.js HeroStage): the hero screen's plinth,
// the village's walker and the gear tooltips' level-one heroes are each a real Player on a HeroStage,
// never a Game, and a HeroStage's hero is drawn and counted exactly as a run's own.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../tools/headless.mjs';
import { Game } from '../public/js/game/game.js';
import { HeroStage } from '../public/js/game/hero-stage.js';
import { HeroShowcase } from '../public/js/ui/hero-showcase.js';
import { VillageScreen } from '../public/js/ui/village.js';
import { moveFor } from '../public/js/data/difficulty.js';
import { HERO_ORDER } from '../public/js/data/heroes.js';
import { defaultProfile, metaBonuses } from '../public/js/shared/profile.js';

const ctx = document.createElement('canvas').getContext('2d');

test('the hero screen and the village each show their hero on a HeroStage, at their own pace', () => {
  const profile = defaultProfile();
  for (const diff of ['easy', 'medium', 'hard']) {
    const show = new HeroShowcase('knight', profile, { diff });
    assert.ok(show.game instanceof HeroStage && !(show.game instanceof Game), 'the plinth: a HeroStage');
    assert.equal(show.game.move, moveFor('s15', diff), 'the plinth walks him at the chosen difficulty\'s pace');
    assert.equal(show.game.inCrypt?.preview, true, 'the plinth plays his strikes whole');

    // The village's walker, made as the screen makes him (VillageScreen.makeFigure).
    const screen = { app: { settings: { diff }, store: { profile } }, hero: 'knight' };
    VillageScreen.prototype.makeFigure.call(screen, { x: 12, y: 34, face: -1 });
    const fig = screen.figure;
    assert.ok(fig instanceof HeroStage && !(fig instanceof Game), 'the village: a HeroStage');
    assert.equal(fig.move, moveFor('s15', 'hard'), 'the village walks him at Elite\'s pace whatever the difficulty');
    assert.equal(fig.inCrypt, null, 'no strike poses in the village');
    assert.deepEqual([fig.player.x, fig.player.y, fig.player.face], [12, 34, -1]);
  }
});

test('a hero on a HeroStage is the run\'s level-one hero and is drawn as the run draws him', () => {
  const profile = defaultProfile();
  profile.up = { vitality: 2, might: 2, armor: 1 };
  const meta = metaBonuses(profile);
  for (const id of HERO_ORDER) {
    const g = new Game({ hero: id, mode: 's15', diff: 'medium', meta, settings: {}, crypts: false });
    const stage = new HeroStage(id, g.gear, meta, { move: g.move });
    const p = g.player, q = stage.player;
    assert.deepEqual(q.derived(), p.derived(), `${id}: the same stats`);
    assert.equal(q.moveSpeed, p.moveSpeed, `${id}: the same pace`);
    for (const [walking, anim, idleAnim, face] of [[false, 0, 1.3, 1], [true, 5.5, 0, -1], [true, 11, 2, 1]]) {
      Object.assign(p, { walking, anim, idleAnim, face, invuln: 0, flash: 0 });
      Object.assign(q, { walking, anim, idleAnim, face, x: p.x, y: p.y });
      g.placePlayer(g.cam);
      stage.placePlayer(g.cam);
      const at = (r) => [r[0], r[1], r[2], r[3], r[5], r[7], r[8]];
      assert.deepEqual(at(q._rect), at(p._rect), `${id}: the same place on the screen`);
      assert.equal(q._rect[4], p._rect[4], `${id}: the same frame`);
    }
    stage.draw(ctx, g.cam, true);
  }
});

test('a hero on a HeroStage wears his gear and swears no oath', () => {
  const profile = defaultProfile(), meta = metaBonuses(profile);
  const stage = new HeroStage('knight', {}, meta);
  assert.equal(stage.skulls, 0);
  assert.equal(stage.oath.glass, false);
  assert.equal(stage.oath.iron, false);
  assert.equal(stage.clock, 0);
  stage.time = 2.5;
  assert.equal(stage.clock, 2.5, 'his animation runs by the menu\'s clock');
});
