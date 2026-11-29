// renderer.js — everything the player sees of the fighters and the match:
// vector-drawn bodies with distinct silhouettes, health bars that drain in
// two stages, the round timer, round pips and the big centre banners.

import { GROUND_Y, MOVES } from './fighter.js';

export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const f = fighter.facing;
  const x = fighter.x;
  const groundY = fighter.y;
  const bob = fighter.state === 'idle' ? Math.sin(time * 2.4 + fighter.uid) * 2.5 : 0;
  const lean = fighter.state === 'dash' ? 0.22 * f : fighter.state === 'block' ? -0.08 * f : 0;
  const koFall = fighter.state === 'ko' ? 1 : 0;

  ctx.save();
  ctx.translate(x, groundY + bob);
  ctx.rotate(lean + koFall * (Math.PI / 2.15) * f * -1);
  ctx.scale(f, 1);

  // Ground shadow.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 8, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Elemental aura while attacking, and a brief white flash while hurt.
  // The flash is a translucent overlay, so the fighter's own colours
  // always stay readable even in a fast exchange of blows.
  if (fighter.state === 'attack' || fighter.hurtFlash > 0) {
    const aura = ctx.createRadialGradient(0, -70, 6, 0, -70, 110);
    const auraColor = fighter.hurtFlash > 0 ? 'rgba(255,255,255,0.3)' : def.glow;
    aura.addColorStop(0, auraColor);
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(-110, -180, 220, 220);
  }

  const body = def.primary;
  const dark = def.dark;
  const trim = def.secondary;

  const broad = def.build === 'broad';
  const shoulderW = broad ? 56 : 44;
  const hipW = broad ? 46 : 36;

  // Legs: front leg planted, back leg trailing.
  ctx.fillStyle = dark;
  drawLimb(ctx, -8, -58, -20, 0, 11);
  drawLimb(ctx, 12, -58, 26, 0, 11);
  // Boots.
  ctx.fillStyle = def.dark;
  ctx.fillRect(-28, -8, 22, 9);
  ctx.fillRect(18, -8, 22, 9);

  // Torso with sash.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-shoulderW / 2, -118);
  ctx.lineTo(shoulderW / 2, -118);
  ctx.lineTo(hipW / 2, -56);
  ctx.lineTo(-hipW / 2, -56);
  ctx.closePath();
  ctx.fill();
  // Chest emblem: a small flame for Ember, a droplet for Tide.
  ctx.fillStyle = trim;
  if (def.id === 'ember') {
    drawFlameMark(ctx, 0, -92, 11);
  } else {
    drawDropMark(ctx, 0, -92, 11);
  }
  // Sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-hipW / 2, -70, hipW, 9);

  drawArms(ctx, fighter, body, dark, trim, time);
  drawHead(ctx, fighter, body, dark, trim, time);

  // Hurt flash: a translucent white wash over the body, fading as it ends.
  if (fighter.hurtFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.55, (fighter.hurtFlash / 0.16) * 0.55);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -85, 34, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawLimb(ctx, x1, y1, x2, y2, width) {
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawArms(ctx, fighter, body, dark, trim, time) {
  const def = fighter.def;
  const move = fighter.currentMove;
  const mt = fighter.moveTime;
  // Rear arm hangs; front arm poses by state.
  ctx.fillStyle = dark;
  drawLimb(ctx, -14, -112, -30, -66, 10);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(-32, -64, 8, 0, Math.PI * 2);
  ctx.fill();

  let fx = 26;
  let fy = -72;
  let reach = 0;
  if (fighter.state === 'attack' && move) {
    const m = MOVES[move];
    const extend = mt < m.startup ? (mt / m.startup) * 0.7 : 1;
    reach = (move === 'jab' ? 46 : move === 'heavy' ? 72 : 40) * extend;
    fx = 22 + reach;
    fy = move === 'heavy' ? -96 : -82;
  } else if (fighter.state === 'block') {
    fx = 30;
    fy = -96;
    reach = 6;
  } else if (fighter.state === 'hit') {
    fx = -6;
    fy = -110;
  } else {
    // Idle guard: fists up, gently bobbing.
    fx = 24 + Math.sin(time * 2.4 + fighter.uid) * 2;
    fy = -78 + Math.cos(time * 2.4 + fighter.uid) * 2;
  }
  ctx.fillStyle = body;
  drawLimb(ctx, 14, -112, fx, fy, 11);
  // Fist.
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.arc(fx, fy, fighter.state === 'attack' && move === 'heavy' ? 13 : 10, 0, Math.PI * 2);
  ctx.fill();
  // Heavy swing leaves an arc trail.
  if (fighter.state === 'attack' && move === 'heavy' && mt < MOVES.heavy.startup + MOVES.heavy.active) {
    ctx.strokeStyle = def.glow;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(10, -90, 62, -0.9, 0.5);
    ctx.stroke();
  }
  // Special charge glow at the fist.
  if (fighter.state === 'attack' && move === 'special' && mt < MOVES.special.startup) {
    const glow = ctx.createRadialGradient(fx, fy, 2, fx, fy, 34);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.4, def.specialColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy, 34, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHead(ctx, fighter, body, dark, trim, time) {
  const def = fighter.def;
  // Neck and head.
  ctx.fillStyle = body;
  ctx.fillRect(-7, -140, 14, 24);
  ctx.beginPath();
  ctx.arc(0, -148, 21, 0, Math.PI * 2);
  ctx.fill();
  // Headband.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-21, -162, 42, 7);
  // Hair: flame spikes for Ember, a flowing crest for Tide.
  ctx.fillStyle = trim;
  if (def.hair === 'flame') {
    ctx.beginPath();
    ctx.moveTo(-20, -158);
    ctx.lineTo(-26, -186);
    ctx.lineTo(-12, -170);
    ctx.lineTo(-6, -192);
    ctx.lineTo(2, -170);
    ctx.lineTo(12, -188);
    ctx.lineTo(16, -166);
    ctx.lineTo(22, -176);
    ctx.lineTo(20, -156);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-21, -156);
    ctx.quadraticCurveTo(-30, -186, -6, -182);
    ctx.quadraticCurveTo(8, -196, 20, -176);
    ctx.quadraticCurveTo(26, -162, 20, -154);
    ctx.closePath();
    ctx.fill();
    // Crest tip flicks with the wind.
    ctx.beginPath();
    ctx.moveTo(14, -180);
    ctx.quadraticCurveTo(30 + Math.sin(time * 3) * 4, -188, 34, -172);
    ctx.quadraticCurveTo(24, -174, 14, -172);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes: determined, looking forward.
  ctx.fillStyle = '#101018';
  ctx.beginPath();
  ctx.arc(8, -150, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(9, -151, 1.2, 0, Math.PI * 2);
  ctx.fill();
  // Block guard: a translucent shield arc in front.
  if (fighter.state === 'block') {
    ctx.strokeStyle = 'rgba(180, 220, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(26, -84, 62, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(120, 180, 255, 0.12)';
    ctx.beginPath();
    ctx.arc(26, -84, 62, -1.1, 1.1);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFlameMark(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.8, y - size * 0.2, x + size * 0.4, y + size * 0.6);
  ctx.quadraticCurveTo(x, y + size * 0.2, x - size * 0.4, y + size * 0.6);
  ctx.quadraticCurveTo(x - size * 0.8, y - size * 0.2, x, y - size);
  ctx.fill();
}

function drawDropMark(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x + size * 0.75, y, x, y + size * 0.7);
  ctx.quadraticCurveTo(x - size * 0.75, y, x, y - size);
  ctx.fill();
}

// ---- HUD ----

export function drawHud(ctx, match) {
  const { p1, p2, round, timer } = match;
  drawHealthBar(ctx, 40, 28, 520, p1, true);
  drawHealthBar(ctx, 720, 28, 520, p2, false);
  drawTimer(ctx, 592, 22, timer);
  drawRoundPips(ctx, p1, 300, 76);
  drawRoundPips(ctx, p2, 980, 76);
  drawFighterName(ctx, p1.def, 44, 84, true);
  drawFighterName(ctx, p2.def, 1236, 84, false);
  drawSpecialMeter(ctx, p1, 40, 134);
  drawSpecialMeter(ctx, p2, 1240, 134);
}

function drawHealthBar(ctx, x, y, w, fighter, leftAligned) {
  const h = 26;
  ctx.save();
  // Frame.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.strokeStyle = '#d8d2c0';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  // Trailing (recently lost) health in pale yellow, then live health.
  const frac = Math.max(0, fighter.displayHealth / 100);
  const live = Math.max(0, fighter.health / 100);
  const fillFromLeft = leftAligned;
  const trailX = fillFromLeft ? x : x + w * (1 - frac);
  const liveX = fillFromLeft ? x : x + w * (1 - live);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(trailX, y, w * frac, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (leftAligned) {
    grad.addColorStop(0, fighter.def.secondary);
    grad.addColorStop(1, fighter.def.primary);
  } else {
    grad.addColorStop(0, fighter.def.primary);
    grad.addColorStop(1, fighter.def.secondary);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(liveX, y, w * live, h);
  // Segment ticks every 25 health.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  for (let i = 1; i < 4; i++) {
    ctx.fillRect(x + (w * i) / 4 - 1, y, 2, h);
  }
  ctx.restore();
}

function drawTimer(ctx, x, y, timer) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(x, y, 96, 56);
  ctx.strokeStyle = '#d8d2c0';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 96, 56);
  ctx.fillStyle = timer <= 10 ? '#ff5a4a' : '#ffffff';
  ctx.font = 'bold 38px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(timer)), x + 48, y + 30);
  ctx.restore();
}

function drawRoundPips(ctx, fighter, cx, y) {
  ctx.save();
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + (i - 0.5) * 30, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.roundsWon ? fighter.def.accent : 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = '#d8d2c0';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawFighterName(ctx, def, x, y, leftAligned) {
  ctx.save();
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = leftAligned ? 'left' : 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = def.primary;
  ctx.fillText(def.name, x, y);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cfc9dd';
  ctx.fillText(def.title, x, y + 26);
  ctx.restore();
}

function drawSpecialMeter(ctx, fighter, x, y) {
  ctx.save();
  const w = 150;
  const h = 8;
  const ready = fighter.specialCooldown <= 0;
  const frac = ready ? 1 : 1 - fighter.specialCooldown / MOVES.special.cooldown;
  const barX = x >= 640 ? x - w : x;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(barX, y, w, h);
  ctx.fillStyle = ready ? fighter.def.specialColor : '#5a5470';
  ctx.fillRect(barX, y, w * frac, h);
  ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = x >= 640 ? 'right' : 'left';
  ctx.fillStyle = ready ? '#ffffff' : '#9d97b8';
  ctx.fillText(ready ? `${fighter.def.specialName.toUpperCase()} READY` : 'SPECIAL…', x >= 640 ? x : x, y + h + 13);
  ctx.restore();
}

// ---- Banners ----

export function drawBanner(ctx, text, subtext, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 34;
  ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.strokeText(text, 640, 300);
  ctx.fillStyle = color;
  ctx.fillText(text, 640, 300);
  if (subtext) {
    ctx.shadowBlur = 0;
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(subtext, 640, 372);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subtext, 640, 372);
  }
  ctx.restore();
}
