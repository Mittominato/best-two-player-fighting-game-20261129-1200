// game.js — the match itself: title screen, versus face-off, round intros,
// the fight, K.O. banners and the winner screen. It owns the two fighters,
// the projectiles, the particles, the timer and the hitstop that makes a
// landed blow feel like it lands.

import { Fighter, FIGHTER_DEFS, MOVES, GROUND_Y, ARENA_LEFT, ARENA_RIGHT } from './fighter.js';
import { PLAYER_ONE_KEYS, PLAYER_TWO_KEYS } from './input.js';
import { drawStage } from './stage.js';
import { drawFighter, drawHud, drawBanner } from './renderer.js';
import {
  Particle, FloatingText, Projectile,
  spawnHitSparks, spawnBlockSparks, spawnDust, spawnKoBurst, rectsOverlap,
} from './effects.js';

export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export class Match {
  constructor(sounds) {
    this.sounds = sounds;
    this.p1 = new Fighter(FIGHTER_DEFS.ember, 420, 1);
    this.p2 = new Fighter(FIGHTER_DEFS.tide, 860, -1);
    this.round = 1;
    this.timer = ROUND_TIME;
    this.phase = 'title'; // title | versus | intro | fight | roundEnd | matchEnd
    this.phaseTime = 0;
    this.banner = '';
    this.bannerSub = '';
    this.particles = [];
    this.projectiles = [];
    this.texts = [];
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.demo = null;
    this.aiTimerP1 = 0;
    this.aiTimerP2 = 0;
  }

  /** ?demo=fight drops straight into a mid-fight action shot; ?demo=ko shows the winner screen. */
  applyDemoMode(search) {
    const demo = new URLSearchParams(search).get('demo');
    if (demo !== 'fight' && demo !== 'ko') return;
    this.demo = demo;
    if (demo === 'fight') {
      this.phase = 'fight';
      this.phaseTime = 0;
      this.p1.resetForRound(560, 1);
      this.p2.resetForRound(700, -1);
      this.p1.health = 58;
      this.p1.displayHealth = 58;
      this.p2.health = 73;
      this.p2.displayHealth = 73;
      this.p1.startMove('heavy');
      this.spawnProjectile(this.p1);
      this.p2.startBlock();
      this.timer = 41;
    } else {
      this.phase = 'matchEnd';
      this.phaseTime = 0;
      this.p2.roundsWon = 2;
      this.p1.health = 0;
      this.p1.displayHealth = 0;
      this.p1.state = 'ko';
      this.p1.stateTime = 0.4;
      this.matchWinner = this.p2;
      this.timer = 0;
    }
  }

  startVersus() {
    this.phase = 'versus';
    this.phaseTime = 0;
    this.sounds.roundBell();
  }

  startRound() {
    this.p1.resetForRound(420, 1);
    this.p2.resetForRound(860, -1);
    this.projectiles = [];
    this.texts = [];
    this.timer = ROUND_TIME;
    this.roundWinner = null;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = 'First to 2 rounds takes the match';
    this.sounds.roundBell();
  }

  update(dt, input) {
    this.phaseTime += dt;

    if (this.phase === 'title') {
      if (input.wasPressedCode('Enter') || input.anyKeyPressed) {
        this.startVersus();
      }
      return;
    }
    if (this.phase === 'versus') {
      if (this.phaseTime > 2.4 || input.wasPressedCode('Enter')) this.startRound();
      return;
    }
    if (this.phase === 'intro') {
      if (this.phaseTime > 1.6) {
        this.phase = 'fight';
        this.phaseTime = 0;
        this.banner = 'FIGHT!';
        this.bannerSub = '';
      }
      return;
    }
    if (this.phase === 'roundEnd') {
      this.updateParticles(dt);
      this.p1.update(dt, this.p2);
      this.p2.update(dt, this.p1);
      if (this.phaseTime > 2.4) {
        if (this.matchWinner) {
          this.phase = 'matchEnd';
          this.phaseTime = 0;
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }
    if (this.phase === 'matchEnd') {
      this.updateParticles(dt);
      if (input.wasPressedCode('Enter') && this.phaseTime > 1) this.restartMatch();
      return;
    }

    // ---- fight ----
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0;
      this.endRoundByTime();
      return;
    }

    this.readFighterInput(this.p1, input, PLAYER_ONE_KEYS, this.demo === 'fight');
    this.readFighterInput(this.p2, input, PLAYER_TWO_KEYS, this.demo === 'fight');
    this.p1.update(dt, this.p2);
    this.p2.update(dt, this.p1);
    for (const fighter of [this.p1, this.p2]) {
      if (fighter.justLanded) {
        fighter.justLanded = false;
        this.sounds.land();
        spawnDust(this.particles, fighter.x, GROUND_Y, 7);
      }
    }
    this.resolveMeleeHits();
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    for (const text of this.texts) text.update(dt);
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.shake > 0) this.shake -= dt * 3;
  }

  readFighterInput(fighter, input, keys, aiDriven) {
    if (fighter.state === 'ko') return;
    const opponent = fighter === this.p1 ? this.p2 : this.p1;
    if (aiDriven) {
      this.driveAi(fighter, opponent);
      return;
    }
    if (fighter.isBusy) return;

    const left = input.isHeld(keys, 'left');
    const right = input.isHeld(keys, 'right');
    const toward = fighter.facing === 1 ? right : left;
    const away = fighter.facing === 1 ? left : right;

    if (input.isHeld(keys, 'block')) {
      fighter.startBlock();
      return;
    }
    fighter.stopBlock();

    if (input.wasPressed(keys, 'jump')) {
      if (fighter.startJump()) {
        this.sounds.jump();
        spawnDust(this.particles, fighter.x, GROUND_Y, 5);
      }
      return;
    }
    if (input.wasPressed(keys, 'dash')) {
      if (fighter.startDash(fighter.facing)) this.sounds.dash();
      return;
    }
    if (input.wasPressed(keys, 'jab') && fighter.startMove('jab')) this.sounds.swing();
    else if (input.wasPressed(keys, 'heavy') && fighter.startMove('heavy')) this.sounds.swing();
    else if (input.wasPressed(keys, 'special') && fighter.startMove('special')) {
      this.sounds.specialLaunch();
      this.spawnProjectile(fighter);
    }

    if (!fighter.isBusy && fighter.onGround) {
      if (toward) {
        fighter.state = 'walk';
        fighter.vx = fighter.facing * fighter.walkSpeed;
      } else if (away) {
        fighter.state = 'walk';
        fighter.vx = -fighter.facing * fighter.walkSpeed * 0.8;
      } else {
        fighter.state = 'idle';
        fighter.vx = 0;
      }
    }
    if (!fighter.onGround) fighter.state = 'jump';
  }

  /** A simple sparring brain, used only for the demo action shot. */
  driveAi(fighter, opponent) {
    if (fighter.isBusy) return;
    fighter.stopBlock();
    const distance = Math.abs(opponent.x - fighter.x);
    const roll = Math.random();
    if (distance > 130) {
      fighter.state = 'walk';
      fighter.vx = fighter.facing * fighter.walkSpeed * 0.9;
      if (roll < 0.02 && fighter.specialCooldown <= 0) {
        if (fighter.startMove('special')) {
          this.sounds.specialLaunch();
          this.spawnProjectile(fighter);
        }
      } else if (roll < 0.03) {
        if (fighter.startDash(fighter.facing)) this.sounds.dash();
      }
      return;
    }
    if (roll < 0.12) {
      if (fighter.startMove('jab')) this.sounds.swing();
    } else if (roll < 0.2) {
      if (fighter.startMove('heavy')) this.sounds.swing();
    } else if (roll < 0.24) {
      fighter.startBlock();
    } else if (roll < 0.27 && fighter.onGround) {
      if (fighter.startJump()) this.sounds.jump();
    } else if (roll < 0.3 && fighter.specialCooldown <= 0) {
      if (fighter.startMove('special')) {
        this.sounds.specialLaunch();
        this.spawnProjectile(fighter);
      }
    } else {
      fighter.state = 'idle';
      fighter.vx = 0;
    }
  }

  spawnProjectile(fighter) {
    const def = fighter.def;
    const startX = fighter.x + fighter.facing * 55;
    this.projectiles.push(new Projectile(
      startX, GROUND_Y - 96, fighter.facing, fighter, def.specialColor, MOVES.special.projectileDamage,
    ));
  }

  resolveMeleeHits() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const box = attacker.activeHitbox();
      // The special's damage comes from its projectile, not its melee box.
      if (!box || box.move === 'special' || attacker.moveHasHit) continue;
      if (!rectsOverlap(box, defender.hurtbox())) continue;
      attacker.moveHasHit = true;
      this.applyHit(attacker, defender, box.move, box.x + box.w / 2, box.y + box.h / 2);
    }
  }

  applyHit(attacker, defender, moveKey, hitX, hitY) {
    const move = MOVES[moveKey];
    const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
    const damage = defender.takeHit(moveKey, blocked);
    this.hitstop = move.hitstop;
    this.shake = blocked ? 0.08 : 0.22;
    if (blocked) {
      this.sounds.blockHit();
      spawnBlockSparks(this.particles, hitX, hitY);
      this.texts.push(new FloatingText(defender.x, defender.y - 180, 'BLOCK', '#cfe8ff'));
    } else {
      if (moveKey === 'heavy') this.sounds.heavyHit();
      else this.sounds.jabHit();
      spawnHitSparks(this.particles, hitX, hitY, attacker.def.primary, moveKey === 'heavy' ? 26 : 14, moveKey === 'heavy' ? 1.4 : 1);
      this.texts.push(new FloatingText(defender.x, defender.y - 185, `-${damage}`, '#ffd23e'));
    }
    if (defender.health <= 0) this.endRoundByKo(attacker, defender);
  }

  updateProjectiles(dt) {
    for (const projectile of this.projectiles) {
      projectile.update(dt);
      const target = projectile.owner === this.p1 ? this.p2 : this.p1;
      if (!projectile.dead && rectsOverlap(projectile.rect, target.hurtbox())) {
        projectile.dead = true;
        const blocked = target.state === 'block' && target.facing === -projectile.owner.facing;
        const damage = target.takeHit('special', blocked);
        this.hitstop = 0.05;
        if (blocked) {
          this.sounds.blockHit();
          spawnBlockSparks(this.particles, projectile.x, projectile.y);
        } else {
          this.sounds.heavyHit();
          spawnHitSparks(this.particles, projectile.x, projectile.y, projectile.color, 18, 1.2);
          this.texts.push(new FloatingText(target.x, target.y - 185, `-${damage}`, '#ffd23e'));
        }
        if (target.health <= 0) this.endRoundByKo(projectile.owner, target);
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  updateParticles(dt) {
    for (const particle of this.particles) particle.update(dt);
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  endRoundByKo(winner, loser) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    this.banner = 'K.O.!';
    this.bannerSub = `${winner.def.name} takes Round ${this.round}`;
    this.sounds.koBoom();
    this.shake = 0.5;
    spawnKoBurst(this.particles, loser.x, loser.y - 90, winner.def.primary);
    if (winner.roundsWon >= ROUNDS_TO_WIN) this.matchWinner = winner;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
  }

  endRoundByTime() {
    const winner = this.p1.health === this.p2.health ? null : (this.p1.health > this.p2.health ? this.p1 : this.p2);
    if (!winner) {
      this.banner = 'DRAW';
      this.bannerSub = 'Nobody takes this round';
      this.phase = 'roundEnd';
      this.phaseTime = 0;
      return;
    }
    this.roundWinner = winner;
    winner.roundsWon += 1;
    this.banner = 'TIME UP';
    this.bannerSub = `${winner.def.name} takes Round ${this.round} on health`;
    this.sounds.roundBell();
    if (winner.roundsWon >= ROUNDS_TO_WIN) this.matchWinner = winner;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
  }

  restartMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.matchWinner = null;
    this.startRound();
  }

  // ---- drawing ----

  draw(ctx, time) {
    ctx.save();
    if (this.shake > 0) {
      const mag = this.shake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawStage(ctx, 1280, 720, time);
    if (this.phase !== 'title') {
      drawFighter(ctx, this.p1, time);
      drawFighter(ctx, this.p2, time);
      for (const projectile of this.projectiles) projectile.draw(ctx, time);
      for (const particle of this.particles) particle.draw(ctx);
      for (const text of this.texts) text.draw(ctx);
    }
    if (this.phase === 'title') {
      this.drawTitleScreen(ctx, time);
      ctx.restore();
      return;
    }
    drawHud(ctx, this);
    if (this.phase === 'versus') this.drawVersusScreen(ctx);
    if (this.phase === 'intro') drawBanner(ctx, this.banner, this.bannerSub, '#ffffff');
    if (this.phase === 'fight' && this.phaseTime < 0.9) {
      drawBanner(ctx, this.banner, '', '#ffe98a');
    }
    if (this.phase === 'roundEnd') drawBanner(ctx, this.banner, this.bannerSub, '#ff5a4a');
    if (this.phase === 'matchEnd') this.drawWinnerScreen(ctx);
    ctx.restore();
  }

  drawTitleScreen(ctx, time) {
    ctx.save();
    // Dim the stage so the title reads.
    ctx.fillStyle = 'rgba(8, 6, 18, 0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9d97b8';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('A TWO-PLAYER FIGHTING GAME', 640, 96);
    ctx.shadowColor = '#ff5a2a';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ff5a2a';
    ctx.fillText('EMBER', 640, 200);
    ctx.shadowColor = '#2aa8ff';
    ctx.fillStyle = '#2aa8ff';
    ctx.fillText('vs  TIDE', 640, 296);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#e8e6df';
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('Flame of the Forge  ·  Voice of the Deep', 640, 372);
    ctx.fillText('Best of 3 rounds  ·  60-second timer  ·  First to 2 rounds wins', 640, 404);
    // Controls, two columns.
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('PLAYER 1 — EMBER', 380, 462);
    ctx.fillStyle = '#7fe7ff';
    ctx.fillText('PLAYER 2 — TIDE', 900, 462);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#cfc9dd';
    const p1Lines = ['A / D — move', 'W — jump    S — block', 'F — jab    G — heavy', 'H — fireball    E — dash'];
    const p2Lines = ['← / → — move', '↑ — jump    ↓ — block', ', — jab    . — heavy', '/ — tidebolt    Shift — dash'];
    p1Lines.forEach((line, i) => ctx.fillText(line, 380, 492 + i * 26));
    p2Lines.forEach((line, i) => ctx.fillText(line, 900, 492 + i * 26));
    if (Math.sin(time * 4) > -0.2) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.fillText('PRESS ENTER TO FIGHT', 640, 640);
    }
    ctx.restore();
  }

  drawVersusScreen(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 6, 18, 0.6)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ff5a2a';
    ctx.fillText('EMBER', 330, 300);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.fillText('VS', 640, 300);
    ctx.fillStyle = '#2aa8ff';
    ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
    ctx.fillText('TIDE', 950, 300);
    ctx.fillStyle = '#cfc9dd';
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillText('Flame of the Forge', 330, 360);
    ctx.fillText('Voice of the Deep', 950, 360);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('ROUND 1 — first to 2 rounds wins the match', 640, 440);
    ctx.restore();
  }

  drawWinnerScreen(ctx) {
    const winner = this.matchWinner;
    ctx.save();
    ctx.fillStyle = 'rgba(8, 6, 18, 0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    drawBanner(ctx, `${winner.def.name} WINS!`, `${winner.def.title} — ${winner.roundsWon} rounds to ${winner === this.p1 ? this.p2.roundsWon : this.p1.roundsWon}`, winner.def.primary);
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    if (Math.sin(this.phaseTime * 4) > -0.2) {
      ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, 470);
    }
    ctx.restore();
  }
}
