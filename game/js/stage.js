// stage.js — the torch-lit arena behind the fighters. Everything is drawn
// with canvas gradients and shapes, so the stage needs no image files and
// never fights the fighters for attention.

export function drawStage(ctx, width, height, time) {
  // Night sky, warm at the horizon where the torches burn.
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0d0a24');
  sky.addColorStop(0.55, '#241a3e');
  sky.addColorStop(0.8, '#4a2b3d');
  sky.addColorStop(1, '#1a1024');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  drawStars(ctx, width, height, time);
  drawMoon(ctx, width, height);
  drawDistantTowers(ctx, width, height);
  drawTorchGlow(ctx, width, height, time);
  drawArenaFloor(ctx, width, height, time);
  drawTorches(ctx, width, height, time);
}

function drawStars(ctx, width, height, time) {
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const sx = ((i * 173) % 1240) + 20;
    const sy = ((i * 97) % 210) + 14;
    const twinkle = 0.35 + 0.3 * Math.sin(time * 1.4 + i * 1.7);
    ctx.fillStyle = `rgba(220, 225, 255, ${twinkle.toFixed(2)})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}

function drawMoon(ctx, width, height) {
  ctx.save();
  const mx = width - 190;
  const my = 218;
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.5)');
  glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 110, my - 110, 220, 220);
  ctx.fillStyle = '#ffeec2';
  ctx.beginPath();
  ctx.arc(mx, my, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(210, 190, 140, 0.55)';
  ctx.beginPath();
  ctx.arc(mx - 14, my - 8, 9, 0, Math.PI * 2);
  ctx.arc(mx + 12, my + 12, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDistantTowers(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = '#171130';
  const towers = [
    [60, 300, 90, 260], [180, 340, 70, 220], [980, 330, 80, 230],
    [1090, 300, 96, 260], [420, 360, 60, 200], [800, 355, 66, 205],
  ];
  for (const [x, top, w, h] of towers) {
    ctx.fillRect(x, top, w, height - top);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + w / 2, top - 34);
    ctx.lineTo(x + w, top);
    ctx.closePath();
    ctx.fill();
  }
  // Lit windows in the towers.
  ctx.fillStyle = 'rgba(255, 200, 90, 0.75)';
  for (let i = 0; i < 18; i++) {
    const wx = 70 + ((i * 211) % 1120);
    const wy = 330 + ((i * 53) % 140);
    ctx.fillRect(wx, wy, 6, 9);
  }
  ctx.restore();
}

function drawTorchGlow(ctx, width, height, time) {
  ctx.save();
  const flicker = 0.5 + 0.12 * Math.sin(time * 7) + 0.06 * Math.sin(time * 13);
  for (const tx of [120, 1160]) {
    const glow = ctx.createRadialGradient(tx, 470, 10, tx, 470, 260);
    glow.addColorStop(0, `rgba(255, 150, 50, ${flicker.toFixed(2)})`);
    glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(tx - 260, 210, 520, 520);
  }
  ctx.restore();
}

function drawArenaFloor(ctx, width, height, time) {
  const floorTop = 600;
  ctx.save();
  // Stone slabs.
  const floor = ctx.createLinearGradient(0, floorTop, 0, height);
  floor.addColorStop(0, '#3d3358');
  floor.addColorStop(0.25, '#2c2444');
  floor.addColorStop(1, '#171226');
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorTop, width, height - floorTop);
  // Slab seams and a centre emblem.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < width; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, floorTop);
    ctx.lineTo(x - 30, height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, floorTop + 46);
  ctx.lineTo(width, floorTop + 46);
  ctx.stroke();
  // Twin-element emblem at centre floor: half flame, half wave.
  const cx = width / 2;
  const cy = floorTop + 62;
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ff5a2a';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, Math.PI / 2, Math.PI * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2aa8ff';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Soft contact shadow strip under the fighters' feet.
  const shadow = ctx.createLinearGradient(0, floorTop, 0, floorTop + 26);
  shadow.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
  shadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(0, floorTop, width, 26);
  ctx.restore();
}

function drawTorches(ctx, width, height, time) {
  ctx.save();
  for (const tx of [120, 1160]) {
    // Pole and bracket.
    ctx.fillStyle = '#241a12';
    ctx.fillRect(tx - 6, 470, 12, 132);
    ctx.fillStyle = '#5a4632';
    ctx.fillRect(tx - 16, 462, 32, 12);
    // Flame: three layered teardrops that sway with the wind.
    const sway = Math.sin(time * 3 + tx) * 5;
    const flame = (size, colour, lift) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(tx + sway, 462 - lift - size);
      ctx.quadraticCurveTo(tx + size * 0.7, 462 - lift - size * 0.3, tx + sway * 0.5, 462 - lift);
      ctx.quadraticCurveTo(tx - size * 0.7, 462 - lift - size * 0.3, tx + sway, 462 - lift - size);
      ctx.fill();
    };
    flame(26, '#ff7b1c', 0);
    flame(17, '#ffb347', 4);
    flame(9, '#ffe98a', 8);
  }
  ctx.restore();
}
