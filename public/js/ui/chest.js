// A chest's screen (ChestOverlay): it shakes and opens, its things land one by one on reels (an
// evolution's ceremony last), and its gold is counted and carried to the HUD. GameScreen opens it
// (ui/gamescreen.js).
import { input } from '../engine/input.js';
import { sfx } from '../engine/audio.js';
import { SPR, loopFrame } from '../engine/sprites.js';
import { clamp, ease, rand, TAU, makeCanvas, ctx2d } from '../engine/util.js';
import { FLASH_SOFT } from '../game/tuning.js';
import { tierOf, chestFrame, chestOpenFrame, chestTease, revealOrder, chestSlots, chestTop, slotLevels, chestTimeline, CHEST_TIME, CEREMONY, evolvedFrom, evolveLines, iconColor } from '../game/chests.js';
import { heldBuild, revealOn, SLOT_LIT } from '../game/hud.js';
import { drawLoadout } from '../game/loadout.js';
import { heroStats } from '../game/weapons.js';
import { glint } from '../game/fxsprites.js';
import { WEAPONS } from '../data/weapons.js';
import { PASSIVES, FILLERS } from '../data/passives.js';
import { PROGRESS } from '../shared/profile.js';
import { button, dim, drawText, wrapText, textWidth, fitText, textCanvas, logo } from './ui.js';
import { drawRewardReel, reelProgress } from './reward-reels.js';
import { stepPitch } from './card-fx.js';
import { WEAPON_LINE, RELIC_LINE, choiceInfo } from './card-info.js';
import { DIM_IN, tiltedStamp } from './overlay-fx.js';

export class ChestOverlay {
  constructor(gs, kind) {
    this.gs = gs;
    this.g = gs.game;
    this.kind = kind;
    this.tier = tierOf(kind);
    this.t = 0;
    // The HUD keeps showing the build as it was until each thing is revealed (no spoilers): the
    // chest gives everything at once, its gold too, and only shows it here.
    this.g.hud.held = heldBuild(this.g);
    this.roll = this.g.rollChest(kind);
    // The gold its screen counts: the chest's own and, with it, a full build's Purses of Gold, all
    // of it carried to the HUD's counter by its coins (drawFlyers).
    this.goldTotal = this.roll.gold + this.roll.items.reduce((sum, it) => sum + (it.type === 'gold' ? it.value : 0), 0);
    this.items = revealOrder(this.roll.items); // least first, an evolution last
    this.slots = chestSlots(this.items); // the places they take on the screen: things alike share one
    // Each place's things shown so far, and its change in numbers (chestChange) as of then: worked
    // out as a thing lands, not every frame. The weapons the chest has left ready to evolve (the
    // build is as the chest left it), their place topped with EVOLVE READY once all is shown.
    this.shown = [];
    this.change = [];
    this.ready = new Set(this.g.evolvable().map((w) => w.id));
    this.tease = chestTease(this.roll.items);
    this.tl = chestTimeline(kind, this.items.length);
    // An evolution, shown last, has its ceremony (drawCeremony): the gold waits for it.
    this.evo = this.items.find((it) => it.type === 'evolve') || null;
    if (this.evo) {
      this.evoFrom = this.evo.from || evolvedFrom(this.evo.id);
      this.evoAt = this.tl.at[this.items.length - 1];
      this.evoLines = evolveLines(this.evoFrom, this.evo.id);
      this.signature = this.g.player.hero.unique.includes(this.evoFrom);
      // A fusion (Game.fuse) is told as one: its two parents meet in the ceremony (evoParts).
      this.fusion = !!this.evo.fusion;
      this.evoParts = this.fusion ? WEAPONS[this.evo.id].of : null;
      // An evolution this save has never made (open.evos) is stamped NEW DISCOVERY, once a run.
      // Never a fusion (the save keeps none), never without a profile's list (tests, bots).
      const known = this.g.open?.evos, told = (this.g.discovered ??= new Set());
      this.discovery = !!known && !this.fusion && PROGRESS.evolutions.includes(this.evo.id) && !known.includes(this.evo.id) && !told.has(this.evo.id);
      if (this.discovery) told.add(this.evo.id);
      this.tl.gold += CEREMONY.dur;
      this.tl.end += CEREMONY.dur;
    }
    this.revealed = 0;
    this.sets = 0; // shake sets begun
    this.goldShown = false; // the gold has landed (counted, its coins sent to the HUD)
    this.goldCount = 0;
    this.coins = []; // the burst as the lid opens
    this.flyers = []; // coins on their way to the HUD's gold counter, each with its share of the gold
    this.coinsIn = 0; // of them, landed
    this.lit = []; // the build's slots the things shown have raised, each { row, i, at } (litCell)
    this.lockTime = 0.6;
    this.noSpace = true; // as with level-ups and gear: Space mashed for the ultimate mustn't skip the reveal, nor collect
    sfx('chest', { size: this.kind === 'boss' ? 3 : this.kind === 'lord' ? 2 : 1 });
  }

  // Everything shown at once (a first press): every thing revealed, the gold landed. An evolution
  // not yet broken is not passed over: that press lands on its flash (its stinger, the music's
  // duck, the new weapon and its name), held for the flash; the next press shows the rest.
  skip() {
    const flashAt = this.evo ? this.evoAt + CEREMONY.crack : 0;
    if (this.evo && !this.stung && this.t < flashAt) {
      this.t = flashAt;
      this.lockTime = flashAt + CEREMONY.flash;
      return;
    }
    this.t = Math.max(this.t, this.tl.end);
  }

  draw(ctx, W, H, dt) {
    const ui = this.gs.app.ui, g = this.g, T = this.tier, tl = this.tl;
    this.t += dt;
    const t = this.t;
    dim(ctx, W, H, 0.7 * Math.min(1, t / DIM_IN));
    const lay = chestLayout(W, H, this.slots.length, T.scale), cx = W / 2, cy = lay.cy;
    const opened = t >= tl.open;
    const k = opened ? clamp((t - tl.open) / 0.4, 0, 1) : 0;
    const rich = this.tease.rich; // a three-draw roll 1, a five-draw 2 (chestTease): a wider light, stronger rays
    // The room lit in the tier's colour once it is open, its rays turning slowly.
    if (opened) {
      const gl = ctx.createRadialGradient(cx, cy, 2, cx, cy, (70 + 30 * T.scale + 16 * rich) * k + 10);
      gl.addColorStop(0, `rgba(${T.room},0.6)`);
      gl.addColorStop(1, `rgba(${T.room},0)`);
      ctx.fillStyle = gl;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.4);
      ctx.globalAlpha = 0.16 * k * (0.7 + 0.3 * T.scale) * (1 + 0.2 * rich);
      ctx.fillStyle = T.ray;
      for (let i = 0; i < T.rays; i++) {
        ctx.rotate(TAU / T.rays);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(W, -T.rayW);
        ctx.lineTo(W, T.rayW);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    // An evolution's ceremony (drawCeremony), and EVOLUTION! over the screen's top once it is over.
    const ceremony = this.evo && t >= this.evoAt && t < this.evoAt + CEREMONY.dur;
    const evoLogo = this.evo && t >= this.evoAt + CEREMONY.dur ? evolutionLogo(W, this.fusion) : null;
    // What the chest gives lands on the build as the HUD shows it: each cell of the WEAPONS and
    // POWERS plates it raises comes up out of the dim in full light for a moment (SLOT_LIT), framed
    // and washed in white, fading back as the next comes (litCell). The gold counter shows over the
    // dim too, its gold coming in coin by coin (drawFlyers). Not while an evolution's ceremony plays:
    // its cell holds the new weapon from the first crack, which the ceremony is there to show, so it
    // waits under its dim with the rest.
    if (!ceremony) {
      const lit = new Map();
      for (const l of this.lit) {
        const u = (t - l.at) / SLOT_LIT, key = l.row + l.i;
        if (u >= 0 && u < 1 && !(lit.get(key)?.k >= 1 - u)) lit.set(key, { row: l.row, i: l.i, k: 1 - u });
      }
      if (lit.size) {
        const belt = g.hud.loadout(W, H);
        for (const l of lit.values()) this.litCell(ctx, belt, l, t);
      }
      g.hud.drawGold(ctx, W);
    }
    // Shut, it shakes in sets (a champion's one, a lord's two, a boss's three), each stronger and a
    // step higher, light leaking from the crack: a beam for each thing inside, one orange for an
    // evolution (chestTease: always true); a rich roll's shake and beams a little stronger. A
    // champion's one set shakes 2 px at least, so it reads. Then it squats, and the lid flies up
    // over three frames (chestOpenFrame, CHEST_OPEN s each) as it springs up tall and settles over
    // the lid's moment (CHEST_TIME.lid), its feet where they stood; open, a glint steps across its
    // gold every 1.2 s. All of it by the screen's clock alone (a press's skip lands on it open).
    const shut = chestFrame(this.kind), s = CHEST_SCALE * T.scale, u = t - tl.open;
    const fr = opened ? chestOpenFrame(this.kind, Math.floor(u / CHEST_OPEN)) : shut;
    const per = CHEST_TIME.set + CHEST_TIME.setGap, set = Math.floor(t / per), inSet = t - set * per;
    let shake = 0;
    if (!opened) {
      if (set >= this.sets) {
        this.sets = set + 1;
        sfx('chestshake', { pitch: 1 + set * 0.15 });
      }
      if (inSet < CHEST_TIME.set) shake = Math.sin(t * 60) * Math.max(2, (1 + set) * 1.4) * (1 + 0.2 * rich);
    }
    let sx = 1, sy = 1;
    if (!opened && u > -0.08) {
      const a = 1 + u / 0.08;
      sx = 1 + 0.08 * a;
      sy = 1 - 0.12 * a;
    } else if (opened && u < CHEST_TIME.lid) {
      const e = ease.outBack(u / CHEST_TIME.lid);
      sx = 0.9 + 0.1 * e;
      sy = 1.18 - 0.18 * e;
    }
    const cw = Math.round(fr.width * s * sx), ch = Math.round(fr.height * s * sy), foot = Math.round(cy + (shut.height * s) / 2);
    const left = Math.round(cx - cw / 2 + shake), top = foot - ch;
    // Not under an evolution's ceremony: its icon stands where the chest does (it comes back after).
    if (!ceremony) ctx.drawImage(fr, left, top, cw, ch);
    if (opened && u >= CHEST_TIME.lid && !ceremony) {
      const gi = Math.floor((u % 1.2) / 0.1);
      if (gi < CHEST_GLINT.length) {
        const [gx, gy] = CHEST_GLINT[gi];
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(left + (gx + 1) * s), Math.round(top + (gy + 1) * s), Math.ceil(s), Math.ceil(s));
      }
    }
    // The light from the crack, over the shut chest.
    if (!opened) {
      const n = this.tease.beams, crackY = top + 3 * s * sy;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (n > 1 ? (i / (n - 1) - 0.5) * 1.6 : 0);
        const len = (26 + 14 * set + 6 * rich) * (0.8 + 0.2 * Math.sin(t * 20 + i));
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 13 + i * 2);
        const evoBeam = this.tease.orange && i === Math.floor(n / 2);
        ctx.strokeStyle = evoBeam ? '#f77622' : T.ray;
        ctx.lineWidth = evoBeam && this.tease.fused ? 4 : rich === 2 ? 3 : 2; // a fusion's heavier, white-hot at its core
        ctx.beginPath();
        ctx.moveTo(cx + shake, crackY);
        ctx.lineTo(cx + shake + Math.cos(a) * len, crackY + Math.sin(a) * len);
        ctx.stroke();
        if (evoBeam && this.tease.fused) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    if (opened && !this.burst) {
      this.burst = true;
      sfx('chestlid', { size: T.shakes }); // the lid by tier
      for (let i = 0; i < 24 + 16 * T.shakes; i++) this.coins.push({ x: cx, y: cy - 6, vx: rand(-90, 90), vy: rand(-160, -60), life: rand(0.8, 1.6) });
      // A rich roll (chestTease): a chime over the lid for three draws, a sting for five, and more
      // coins, thrown without dice (their index's golden angle), so no roll moves.
      if (rich === 2) sfx('treasure');
      else if (rich) sfx('find');
      for (let j = 0, m = 14 * rich; j < m; j++) this.coins.push({ x: cx, y: cy - 6, vx: Math.sin(j * 2.399) * 110, vy: -80 - 110 * ((j * 0.618) % 1), life: 0.9 + 0.8 * ((j * 0.382) % 1) });
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.coins.splice(i, 1);
        continue;
      }
      c.vy += 260 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (!ceremony) ctx.drawImage(SPR.coin.frames[Math.floor((c.life * 12) % 4)].c, Math.round(c.x), Math.round(c.y));
    }
    // A five-draw roll (chestTease rich 2): HOARD! stamped beside the chest as the lid goes, as
    // LUCKY! is beside the level-up's title (at the lid's height where the screen is narrow).
    if (rich === 2 && opened && !ceremony) {
      const c = tiltedStamp(HOARD, ['#ffffff', '#fee761', '#feae34'], true);
      const pk = u < 0.25 ? 2.2 - 1.2 * ease.outBack(u / 0.25) : 1;
      const right = cx + (shut.width * s) / 2 + 8, fits = right + c.width * 2 <= W - 2, sz = fits ? 2 : 1;
      const sw = c.width * sz * pk, sh = c.height * sz * pk;
      const hx = fits ? right + sw / 2 : Math.min(right + sw / 2, W - 4 - sw / 2), hy = fits ? cy : top;
      ctx.drawImage(c, Math.round(hx - sw / 2), Math.round(hy - sh / 2), Math.round(sw), Math.round(sh));
    }
    // The things, least first, the gaps growing toward the last; each a note a step up, a chime over
    // one that tops its weapon or relic (MAX!).
    const items = this.items;
    const iy = lay.iy;
    while (this.revealed < items.length && t >= tl.at[this.revealed]) {
      const it = items[this.revealed++];
      const raised = g.hud.held ? revealOn(g.hud.held, it, g) : null;
      // A fusion took a cell away (revealOn's gone): the cells lit after it are one to the left now.
      if (raised?.gone != null) for (const l of this.lit) if (l.row === 'w' && l.i > raised.gone) l.i--;
      // The slot it raised lights up; an evolution's once its ceremony is over.
      if (raised) this.lit.push({ ...raised, at: it.type === 'evolve' ? Math.max(t, this.evoAt + CEREMONY.dur) : t });
      // An evolution's sound and flash are its ceremony's.
      if (it.type === 'evolve') continue;
      sfx(it.isNew ? 'revealnew' : 'reveal', { pitch: stepPitch(this.revealed - 1) });
      // The last of a five-draw roll's things: its sting again, higher, and a fountain of coins (no
      // dice). An evolution last has its ceremony, which owns that moment.
      if (rich === 2 && this.revealed === items.length) {
        sfx('treasure', { pitch: 1.5 });
        for (let j = 0; j < 20; j++) this.coins.push({ x: cx, y: cy - 6, vx: Math.sin(j * 2.399 + 1) * 120, vy: -90 - 100 * ((j * 0.618) % 1), life: 0.8 + 0.7 * ((j * 0.382) % 1) });
      } else if (chestTop(it)) sfx('find');
    }
    if (ceremony) this.drawCeremony(ctx, W, H, t - this.evoAt);
    else {
      // At twice their size where they fit (chestLayout), their own where they don't (phones). Each
      // place (chestSlots) shows its last thing shown; things alike share one, whose count climbs. A
      // weapon's or relic's place tells its climb (slotLevels): its pips in the reel's foot, "LV 4 → 6"
      // or MAX! at its top (EVOLVE READY, once all is shown, for a weapon now ready to evolve), and
      // what changed in numbers (chestChange) under it. Each reel lands with a kick (drawRewardReel:
      // landedFor), an evolution's as its ceremony ends.
      const k = lay.k, slots = this.slots, soft = g.settings.softFlash === true;
      const slot = Math.min(84 * k, Math.floor((W - 16) / Math.max(1, slots.length)));
      const rowW = slot * slots.length;
      slots.forEach((ix, si) => {
        const n = ix.filter((j) => j < this.revealed).length; // shown so far (they are shown in order)
        const last = ix[Math.max(0, n - 1)], it = items[last], first = items[ix[0]];
        const x = Math.round(W / 2 - rowW / 2 + (si + 0.5) * slot);
        const L = slotLevels(items, ix, n);
        const info = chestItemInfo(g, L?.isNew ? first : it);
        const ready = !!L?.top && it.type === 'weapon' && this.ready.has(it.id) && this.revealed >= items.length;
        if (n !== (this.shown[si] || 0)) {
          this.shown[si] = n;
          this.change[si] = n ? chestChange(g, first, it) : null;
        }
        const reelW = Math.min(slot - 4, 52 * k);
        const progress = n ? 1 : reelProgress(t, 0, tl.at[last]);
        const landAt = it.type === 'evolve' ? this.evoAt + CEREMONY.dur : tl.at[last];
        drawRewardReel(ctx, { x: x - reelW / 2, y: iy, w: reelW, h: 31 * k, progress, icon: info.icon, color: ready ? '#f77622' : L?.top ? '#fee761' : info.color, seed: si, landedFor: n ? t - landAt : -1, soft, glint: it.type === 'evolve' || !!first.isNew || !!L?.top });
        if (!n) return;
        // Purses together: their gold added up (counted with the chest's own, goldTotal).
        if (it.type === 'gold' && n > 1) info.sub = `+${ix.slice(0, n).reduce((sum, j) => sum + items[j].value, 0)}`;
        const { name, color } = info;
        let sub = info.sub, subColor = it.type === 'evolve' || it.isNew ? '#fee761' : '#8b9bb4';
        if (it.type === 'evolve' && this.discovery) {
          // Kept after the ceremony, which a press skips: the save's first of it.
          sub = textWidth('NEW DISCOVERY') * k <= slot - 4 ? 'NEW DISCOVERY' : 'NEW!';
          subColor = '#9ee562';
        }
        if (L) {
          const forms = ready ? ['EVOLVE READY', 'MAX!'] : L.top ? ['MAX!'] : L.isNew && n === 1 ? ['NEW!'] : L.isNew ? [`NEW! LV ${L.to}`, `LV ${L.to}`] : [`LV ${L.from} → ${L.to}`, `LV ${L.to}`];
          sub = forms.find((f) => textWidth(f) * k <= slot - 4) || forms[forms.length - 1];
          subColor = ready ? '#f77622' : L.top || L.isNew ? '#fee761' : '#c0cbdc';
        }
        const lines = wrapText(name, Math.floor((slot - 6) / k));
        lines.forEach((ln, j) => drawScaled(ctx, ln, x, iy + 34 * k + j * 9 * k, k, color));
        drawScaled(ctx, sub, x, iy + 34 * k + lines.length * 9 * k, k, subColor);
        // Its pips in the reel's foot, at the things' scale: the levels it had in orange, those this
        // chest gave in gold, the last of them blinking (steady under FLASHES: SOFT), the rest dark.
        const pips = L && L.max > 1;
        if (pips) {
          const pw = L.max > 5 ? 3 : 4, total = L.max * pw + L.max - 1;
          const x0 = Math.round(x - (total * k) / 2), py = iy + 28 * k - 4;
          ctx.fillStyle = '#0d0b14';
          ctx.fillRect(x0 - 1, py - 1, total * k + 2, 3 * k + 2);
          for (let i = 0; i < L.max; i++) {
            ctx.fillStyle = i < L.from ? '#feae34' : i < L.to - 1 ? '#fee761' : i === L.to - 1 ? (!soft && Math.floor(t * 4) % 2 ? '#ffffff' : '#fee761') : '#3a4466';
            ctx.fillRect(x0 + i * (pw + 1) * k, py, pw * k, 3 * k);
          }
        }
        // A shared place: how many of them so far, on the icon's lower right (its upper right over pips).
        if (ix.length > 1) {
          const c = textCanvas(`×${n}`, ['#ffffff', '#fee761', '#feae34'], '#181425');
          ctx.drawImage(c, Math.round(x + reelW / 2 - c.width * k - 3), pips ? iy + 2 * k : iy + 29 * k - c.height * k, c.width * k, c.height * k);
        }
        // What it changed, in green under its level, where its name took one line and it fits.
        const delta = this.change[si];
        if (delta && lines.length === 1) {
          const line = [delta.text + delta.pct, delta.text].find((s) => textWidth(s) <= slot - 4);
          if (line) drawText(ctx, line, x, iy + 34 * k + 18 * k + (k === 2 ? 3 : 0), { align: 'center', color: '#9ee562' });
        }
      });
      if (evoLogo) ctx.drawImage(evoLogo.L, evoLogo.x, evoLogo.y, evoLogo.w, evoLogo.h);
    }
    // The gold last (its own and its purses', goldTotal): counted up, coins ticking up the scale, a
    // thunk as it lands, and a stream of coins carries it to the HUD's gold counter, which takes
    // each one's share as it lands (drawFlyers); the last one in, the HUD shows the build and the
    // gold as they are.
    const gold = this.goldTotal;
    if (t >= tl.gold && !ceremony) {
      const kg = clamp((t - tl.gold) / CHEST_TIME.gold, 0, 1), before = this.goldCount;
      this.goldCount = Math.round(gold * ease.outCubic(kg));
      const step = Math.max(1, gold / 8);
      if (!this.goldShown && Math.floor(this.goldCount / step) > Math.floor(before / step)) sfx('coin', { pitch: 1 + 0.5 * kg });
      if (kg >= 1 && !this.goldShown) {
        this.goldShown = true;
        sfx('thunk');
        // The gold the counter still owes (all of it: the chest's own and its purses'), in ten
        // shares as even as whole coins make them. How much gold is unchanged: it is Game.gold's.
        const owed = g.hud.held ? Math.max(0, g.gold - g.hud.held.gold) : 0, n = 10;
        for (let i = 0; i < n; i++) this.flyers.push({ x: cx + rand(-12, 12), y: lay.goldY + 2, t: -i * 0.04, gold: Math.round((owed * (i + 1)) / n) - Math.round((owed * i) / n) });
      }
      const c = textCanvas(`+${this.goldCount} GOLD`, ['#fff3a8', '#fee761', '#feae34'], '#181425');
      ctx.drawImage(c, Math.round(W / 2 - c.width), lay.goldY, c.width * 2, c.height * 2);
    }
    this.drawFlyers(ctx, W, dt);
    ui.begin(dt);
    let res = null;
    const done = this.goldShown && t >= tl.end;
    if (done) {
      if (button(ctx, ui, 'take', Math.round(W / 2 - 40), H - 22, 80, 14, 'COLLECT') || input.pressed('back')) {
        this.g.state = this.g.playState;
        g.hud.held = null;
        if (this.evo) g.evolutionLanded(iconColor(WEAPONS[this.evo.id].icon)); // it lands on the hero
        res = 'close';
      }
    } else if (t > this.lockTime && (input.pressed('select') || input.pressed('back') || input.mouse.clicked)) {
      // A first press shows it all (an evolution's flash first: skip); the next collects.
      this.skip();
      ui.lock(0.2);
    }
    ui.end();
    return res;
  }

  // One cell of the HUD's plates a chest has raised (l: { row: 'w' a weapon's or 'r' a relic's, i,
  // k its light, 1 down to 0 }), over the dim: the plates as they stand (drawLoadout, the held
  // build) cut to the cell and the gaps round it, at k of their light over their dimmed selves, a
  // white frame in the gaps and a white wash over the icon (FLASHES: SOFT: the frame in gold and
  // the wash held to FLASH_SOFT, as a boss's chest raises up to five in a row). Its weapons are
  // held.weapons in order, its powers held.relics first (loadoutItems), as revealOn counts them.
  litCell(ctx, belt, l, t) {
    const group = belt.groups.find((gr) => gr.name === (l.row === 'w' ? 'WEAPONS' : 'POWERS'));
    if (!group || l.i >= group.slots.length) return;
    const left = group.x + Math.floor((group.w - group.cols * BELT_CELL) / 2);
    const x = left + (l.i % group.cols) * BELT_CELL, y = group.y + (group.header ?? BELT_HEADER) + Math.floor(l.i / group.cols) * BELT_ROW;
    const c = (this.cellCanvas ??= makeCanvas(20, 20)), cc = ctx2d(c);
    cc.setTransform(1, 0, 0, 1, 0, 0);
    cc.clearRect(0, 0, 20, 20);
    cc.translate(1 - x, 1 - y);
    drawLoadout(cc, belt, t);
    cc.setTransform(1, 0, 0, 1, 0, 0);
    const soft = this.g.settings.softFlash === true;
    ctx.globalAlpha = l.k;
    ctx.drawImage(c, x - 1, y - 1);
    ctx.fillStyle = soft ? '#fee761' : '#ffffff';
    ctx.fillRect(x - 1, y - 1, 20, 1);
    ctx.fillRect(x - 1, y + 18, 20, 1);
    ctx.fillRect(x - 1, y, 1, 18);
    ctx.fillRect(x + 18, y, 1, 18);
    ctx.globalAlpha = (soft ? FLASH_SOFT : 0.45) * l.k;
    ctx.fillRect(x + 1, y + 1, 16, 16);
    ctx.globalAlpha = 1;
  }

  // The evolution's ceremony, u seconds in (CEREMONY): the room darker still; the old icon at 3x
  // trembling as cracks run through it; one flash; the new icon at 4x with rays in its colour, its
  // name in the logo's letters and what changed; for the hero's own weapon, him beside it and the
  // word SIGNATURE. Its own stinger as it breaks. Then the icon floats and twinkles and the hero
  // breathes until it ends, rather than a still picture for its last second. A fusion's two parents
  // are drawn together and meet instead of one cracking, under its own heavier stinger, its rays in
  // both parents' colours and TWO BECOME ONE over it.
  drawCeremony(ctx, W, H, u) {
    const C = CEREMONY, from = WEAPONS[this.evoFrom], to = WEAPONS[this.evo.id];
    dim(ctx, W, H, 0.55);
    const cx = Math.round(W / 2), cy = Math.round(H * 0.4);
    // A dark pool under the icon (the chest and its coins are not drawn meanwhile): the room's glow
    // is most icons' own gold.
    const pool = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44);
    pool.addColorStop(0, 'rgba(13,11,20,0.8)');
    pool.addColorStop(1, 'rgba(13,11,20,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(cx - 44, cy - 44, 88, 88);
    if (u < C.crack && this.fusion) {
      // A fusion: its two parents side by side at 3x, trembling (without dice), an arc leaping
      // between them as they are drawn together, and a white glow where they meet; the flash then
      // covers the meeting.
      const k = u / C.crack, gap = Math.round(44 * (1 - ease.inCubic(k)));
      for (let n = 0; n < 2; n++) {
        const img = SPR[WEAPONS[this.evoParts[n]].icon].frames[0].c, w = img.width * 3, h = img.height * 3;
        const jx = Math.round(Math.sin(u * 91 + n * 2) * 2 * k), jy = Math.round(Math.cos(u * 77 + n * 2) * 1.5 * k);
        ctx.drawImage(img, Math.round(cx + (n ? gap : -gap) - w / 2) + jx, Math.round(cy - h / 2) + jy, w, h);
      }
      ctx.globalAlpha = 0.5 + 0.5 * k;
      if (gap > 24) {
        const x0 = cx - gap + 24, x1 = cx + gap - 24;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, cy);
        for (let j = 1; j <= 3; j++) ctx.lineTo(Math.round(x0 + ((x1 - x0) * j) / 3), cy + (j < 3 ? Math.round(Math.sin(u * 60 + j * 2) * 3) : 0));
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.6 * k;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 4 + 10 * k, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (u < C.crack) {
      const k = u / C.crack, img = SPR[from.icon].frames[0].c, s = 3;
      const jx = Math.round(Math.sin(u * 91) * 2 * k), jy = Math.round(Math.cos(u * 77) * 1.5 * k); // trembling, without dice
      const w = img.width * s, h = img.height * s;
      ctx.drawImage(img, cx - w / 2 + jx, cy - h / 2 + jy, w, h);
      // Cracks running out from its middle, longer as it goes.
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.5 + 0.5 * k;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3 + 0.4;
        let x = cx + jx, y = cy + jy;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let j = 1; j <= 3; j++) {
          x += Math.cos(a + (j % 2 ? 0.5 : -0.5)) * 7 * k;
          y += Math.sin(a + (j % 2 ? 0.5 : -0.5)) * 7 * k;
          ctx.lineTo(Math.round(x), Math.round(y));
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      return;
    }
    const v = u - C.crack;
    if (!this.stung) {
      this.stung = true;
      sfx(this.fusion ? 'fuse' : 'evolve');
    }
    // The new weapon, rays in its colour turning behind it (a fusion's in its two parents' by turns).
    const color = iconColor(to.icon);
    const cA = this.fusion ? iconColor(WEAPONS[this.evoParts[0]].icon) : color, cB = this.fusion ? iconColor(WEAPONS[this.evoParts[1]].icon) : color;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(v * 0.6);
    ctx.globalAlpha = 0.28 * Math.min(1, v / 0.3);
    ctx.fillStyle = color;
    for (let i = 0; i < 16; i++) {
      if (this.fusion) ctx.fillStyle = i % 2 ? cB : cA;
      ctx.rotate(TAU / 16);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, -12);
      ctx.lineTo(W, 12);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // Once popped in it floats (2 px up and down), a glint crossing its face, six twinkles circling
    // it; its name comes in just after it with the LEVEL UP title's pop, the lines under it after
    // that. The motion is round the icon: the name and what changed stand still to be read.
    const img = SPR[to.icon].frames[0].c, pop = v < 0.3 ? 1 + 0.5 * (1 - ease.outBack(v / 0.3)) : 1, s = 4 * pop;
    const fy = v > 0.3 ? Math.round(Math.sin((v - 0.3) * 4.5) * 2) : 0;
    ctx.drawImage(img, Math.round(cx - (img.width * s) / 2), Math.round(cy + fy - (img.height * s) / 2), Math.round(img.width * s), Math.round(img.height * s));
    const ph0 = ((v - 0.3) % 0.7) / 0.3;
    if (v > 0.3 && ph0 < 1) {
      const a = Math.sin(ph0 * Math.PI);
      ctx.globalAlpha = a;
      glint(ctx, cx - 10, cy + fy - 12, 2 + 5 * a, 2, '#ffffff');
    }
    const tk = Math.min(1, v / 0.3);
    for (let i = 0; i < 6; i++) {
      const a = v * 1.6 + (i * TAU) / 6, tw = Math.abs(Math.sin(v * 7 + i * 1.7));
      ctx.globalAlpha = (0.35 + 0.65 * tw) * tk;
      glint(ctx, cx + Math.cos(a) * 44, cy + Math.sin(a) * 30, 1 + 2 * tw, 1, i % 2 ? '#ffffff' : color);
    }
    ctx.globalAlpha = 1;
    const L = logo(to.name.toUpperCase(), ['#ffffff', '#fee761', '#feae34', '#f77622', '#be4a2f']);
    const ls = Math.min(1, (W - 20) / L.width);
    const ly = cy + 40, nv = v - 0.12;
    if (nv >= 0) {
      const np = nv < 0.2 ? 1.4 - 0.4 * ease.outBack(nv / 0.2) : 1, nk = ls * np;
      ctx.drawImage(L, Math.round(cx - (L.width * nk) / 2), Math.round(ly - (L.height * (nk - ls)) / 2), Math.round(L.width * nk), Math.round(L.height * nk));
    }
    let ty = ly + Math.round(L.height * ls) + 4;
    if (v >= 0.3) drawText(ctx, fitText(to.desc, W - 16), cx, ty, { align: 'center', color: '#c0cbdc' });
    ty += 11;
    if (this.evoLines.length && v >= 0.42) drawText(ctx, fitText(this.evoLines.join(' · '), W - 16), cx, ty, { align: 'center', color: '#9ee562' });
    if (this.fusion) {
      // A fusion's word over it, where a signature's would be.
      const c = textCanvas('TWO BECOME ONE', ['#ffffff', '#fee761', '#feae34'], '#181425'), k2 = c.width * 2 <= W - 8 ? 2 : 1;
      ctx.drawImage(c, Math.round(cx - (c.width * k2) / 2), cy - 52, c.width * k2, c.height * k2);
    } else if (this.signature) {
      // The hero beside his own weapon, and the word.
      const pose = SPR[this.g.player.hero.pose] || SPR[this.g.player.hero.sprite];
      // At twice his size, every hero alike: a whole scale, as 64 px over his height (1.39-1.94
      // for most) would draw some of his rows one pixel tall and others two. His feet kept clear of the
      // weapon's name under him (at cy + 40), a tall pose standing higher. He breathes: his pose's
      // own loop (loopFrame), its frames one size, so his feet never shift.
      const pf = loopFrame(pose, v).c, ps = 2, pw = pf.width * ps, ph = pf.height * ps;
      ctx.drawImage(pf, Math.max(2, Math.round(cx - 64 - pw)), Math.round(Math.min(cy - ph / 2, cy + 38 - ph)), pw, ph);
      const c = textCanvas('SIGNATURE', ['#ffffff', '#fee761', '#feae34'], '#181425');
      ctx.drawImage(c, Math.round(cx - c.width), cy - 52, c.width * 2, c.height * 2);
    }
    if (this.discovery && v >= 0.45) {
      // The save's first of it (constructor): NEW DISCOVERY stamped in green over it all, popping as
      // LUCKY! does, with a note on the stinger's own chord (C6 then G6).
      if (!this.discSaid) {
        this.discSaid = true;
        sfx('pick', { pitch: 4 / 3 });
      }
      const c = tiltedStamp('NEW DISCOVERY', ['#ffffff', '#9ee562', '#63c74d'], true), sc = c.width * 2 <= W - 8 ? 2 : 1;
      const w = v - 0.45, pk = w < 0.25 ? 2.2 - 1.2 * ease.outBack(w / 0.25) : 1, dw = c.width * sc * pk, dh = c.height * sc * pk;
      const top = Math.max(2, cy - (this.signature ? 56 : 38) - c.height * sc);
      ctx.drawImage(c, Math.round(cx - dw / 2), Math.round(top + (c.height * sc) / 2 - dh / 2), Math.round(dw), Math.round(dh));
    }
    // One flash as it breaks (≤0.6, FLASHES: SOFT's FLASH_SOFT), fading.
    if (v < C.flash) {
      ctx.globalAlpha = (this.g.settings.softFlash ? FLASH_SOFT : 0.6) * (1 - v / C.flash);
      ctx.fillStyle = '#fff8e8';
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }

  // Coins flying from the chest to the HUD's gold counter (top right), arcing up. Each one landing
  // puts its share on the counter with a tick a step higher than the last ('coinland': the coin's
  // chime under a limit of its own, as the coin's own would drop any landing two frames after the
  // last and the climb would skip steps). The last one in, the HUD shows the build as it is, EVOLVE
  // READY taken anew with it (the run, and Game.update with it, stand still under the chest).
  drawFlyers(ctx, W, dt) {
    const tx = W - 12, ty = 32;
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.t += dt;
      if (f.t < 0) continue;
      const k = f.t / 0.5;
      if (k >= 1) {
        this.flyers.splice(i, 1);
        const held = this.g.hud.held;
        if (held) held.gold += f.gold;
        this.coinsIn++;
        sfx('coinland', { pitch: 1.5 + 0.05 * this.coinsIn }); // on up from where the count ended
        if (!this.flyers.length) {
          this.g.hud.held = null; // the last one in: the build and gold as they are
          this.g.evoReady = this.g.evolvable();
        }
        continue;
      }
      const e = ease.inOutSine(k);
      const x = f.x + (tx - f.x) * e, y = f.y + (ty - f.y) * e - Math.sin(k * Math.PI) * 30;
      ctx.drawImage(SPR.coin.frames[Math.floor((f.t * 14) % 4)].c, Math.round(x - 3), Math.round(y - 3));
    }
  }
}

// The chest's lid: seconds a frame as it flies up (chestOpenFrame), and the cells of its open
// frame's heap of gold a glint steps across while it stands open ([x, y] in art pixels).
const CHEST_OPEN = 0.04;
const CHEST_GLINT = [[3, 6], [5, 5], [7, 4], [9, 6], [11, 5]];
// The word stamped beside a chest that rolled five draws (chestTease rich 2), as LUCKY! is beside
// four level-up cards.
const HOARD = 'HOARD!';

// The chest's things at twice their size when each gets CHEST_ITEMS.big of the width, else at their own.
export const CHEST_ITEMS = { big: 116 };
export const chestItemScale = (W, n) => ((W - 16) / Math.max(1, n) >= CHEST_ITEMS.big ? 2 : 1);
// The chest is drawn CHEST_SCALE times its tier's scale. Under it its things stand in a row,
// CHEST_ROW px a scale (the icon and up to three lines); under them the gold line and COLLECT take
// CHEST_FOOT px to the screen's foot; the chest's lid stays below CHEST_TOP (clear of EVOLUTION!).
const CHEST_SCALE = 3, CHEST_ROW = 34 + 3 * 9, CHEST_FOOT = 4 + 22 + 4 + 22, CHEST_TOP = 44;
// Where a cell stands on the HUD's plates (game/loadout.js: its cells 19 px apart, rows 20, under
// an 11-px header), for a chest's screen to light the one it raised (ChestOverlay.litCell).
const BELT_CELL = 19, BELT_ROW = 20, BELT_HEADER = 11;

// Where a chest's n things go on a W x H screen, the chest drawn at its tier's scale: at twice
// their size where the width allows (chestItemScale) and the row, its gold line and COLLECT fit
// under the chest (standing higher on a short screen, its lid below CHEST_TOP), else at their own.
// The things' scale k, the chest's middle cy, the row's top iy and the gold line's goldY.
export function chestLayout(W, H, n, scale) {
  const half = (SPR.chest.frames[0].h * CHEST_SCALE * scale) / 2, below = 18 + 15 * scale;
  for (let k = chestItemScale(W, n); ; k--) {
    const cy = Math.min(H * 0.36, H - CHEST_FOOT - CHEST_ROW * k - below), iy = Math.round(cy + below);
    if (k === 1 || cy - half >= CHEST_TOP) return { k, cy, iy, goldY: iy + CHEST_ROW * k + 4 };
  }
}

// EVOLUTION! (FUSION! for a fusion) over a chest's screen once its ceremony is over: centred at the
// HUD's height, at most half the screen wide (above CHEST_TOP), drawn at x, y, w by h.
function evolutionLogo(W, fusion) {
  const L = logo(fusion ? 'FUSION!' : 'EVOLUTION!', ['#ffffff', '#fee761', '#feae34', '#f77622', '#be4a2f']);
  const kk = Math.min(1, W / 2 / L.width);
  return { L, x: Math.round(W / 2 - (L.width * kk) / 2), y: 10, w: Math.round(L.width * kk), h: Math.round(L.height * kk) };
}

// A line of text at a whole-number scale, centred on x (crisp: a text canvas drawn k times its size).
function drawScaled(ctx, s, x, y, k, color) {
  if (k === 1) return drawText(ctx, s, x, y, { align: 'center', color });
  const c = textCanvas(s, color, '#181425');
  ctx.drawImage(c, Math.round(x - (c.width * k) / 2), Math.round(y), c.width * k, c.height * k);
}

// How a chest's screen shows one thing it gave.
function chestItemInfo(g, it) {
  if (it.type === 'evolve') {
    const d = WEAPONS[it.id];
    return { icon: d.icon, name: d.name, sub: d.fusion ? 'FUSED!' : 'EVOLVED!', color: '#f77622' };
  }
  if (it.type === 'weapon' || it.type === 'passive') {
    const d = (it.type === 'weapon' ? WEAPONS : PASSIVES)[it.id];
    const color = it.type === 'weapon' ? (it.isNew ? '#0099db' : '#c0cbdc') : it.isNew ? '#63c74d' : '#9ee562';
    return { icon: d.icon, name: d.name, sub: it.isNew ? 'NEW!' : `LV ${it.level}`, color };
  }
  // A filler, once the whole build is maxed: the run's auto-pick, else a Blessing.
  const { icon, name, color } = choiceInfo(g, it);
  return { icon, name, color, sub: FILLERS[it.type]?.count ? `x${it.level}` : it.type === 'gold' ? `+${it.value}` : `+${Math.round(it.value * 100)}%` };
}

// What a chest's draws of one weapon or relic changed, from before its first to its last shown, as
// a level-up card tells one rank (cardChange): the first of the weapon's stats they move, or the
// relic's own stat, as this hero has it. Null for a NEW weapon drawn once, a filler, an evolution or
// a relic with nothing to measure. { text, pct }: pct the damage's rise, dropped where the line
// would not fit.
function chestChange(g, first, last) {
  const p = g.player;
  if (first.type === 'weapon') {
    const from = first.isNew ? 1 : first.level - 1, to = last.level;
    if (to <= from) return null;
    const def = WEAPONS[first.id], w = p.weapons.find((x) => x.id === first.id);
    const a = heroStats(def, w?.effectiveRank(from) ?? from, p), b = heroStats(def, w?.effectiveRank(to) ?? to, p);
    const row = WEAPON_LINE.find(([key, , as]) => a[key] !== undefined && b[key] !== undefined && Math.abs(as(a[key], p) - as(b[key], p)) > 1e-9);
    if (!row) return null;
    const [key, label, as, fmt] = row, va = as(a[key], p), vb = as(b[key], p);
    return { text: `${label} ${fmt(va)} → ${fmt(vb)}`, pct: key === 'dmg' && va > 0 ? ` (+${Math.round((vb / va - 1) * 100)}%)` : '' };
  }
  if (first.type === 'passive') {
    const row = RELIC_LINE[Object.keys(PASSIVES[first.id].stat)[0]];
    if (!row) return null;
    const [label, of, fmt] = row, before = new Map(p.passives), after = new Map(p.passives).set(first.id, last.level);
    if (first.isNew) before.delete(first.id);
    else before.set(first.id, first.level - 1);
    return { text: `${label} ${fmt(of(p.derived(before), p))} → ${fmt(of(p.derived(after), p))}`, pct: '' };
  }
  return null;
}
