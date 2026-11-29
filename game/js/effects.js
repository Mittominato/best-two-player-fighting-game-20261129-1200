// effects.js — hit sparks, dust, projectiles and floating damage text.
// Effects are pure presentation: they never change who won, they only make
// the hit read.

export class Particle {
  constructor(x, y, vx, vy, life, size, color, gravity = 0) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
    this.gravity = gravity;
  }

  update(dt) {
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha + 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class FloatingText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.8;
    this.maxLife = 0.8;
  }

  update(dt) {
    this.y -= 55 * dt;
    this.life -= dt;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.strokeText(this.text, this.x, this.y);
    ctx.fillStyle = this.color;
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

export class Projectile {
  constructor(x, y, direction, owner, color, damage) {
    this.x = x;
    this.y = y;
    this.vx = direction * 520;
    this.owner = owner;
    this.color = color;
    this.damage = damage;
    this.radius = 16;
    this.dead = false;
    this.trail = [];
  }

  get rect() {
    return { x: this.x - this.radius, y: this.y - this.radius, w: this.radius * 2, h: this.radius * 2 };
  }

  update(dt) {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();
    this.x += this.vx * dt;
    if (this.x < 20 || this.x > 1260) this.dead = true;
  }

  draw(ctx, time) {
    ctx.save();
    // Fading trail.
    this.trail.forEach((point, i) => {
      ctx.globalAlpha = (i / this.trail.length) * 0.5;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, this.radius * (i / this.trail.length), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    const pulse = 1 + 0.12 * Math.sin(time * 18);
    const glow = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, this.radius * 2.2);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, this.color);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 2.2 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function spawnHitSparks(particles, x, y, color, count, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (120 + Math.random() * 320) * power;
    particles.push(new Particle(
      x, y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - 60,
      0.25 + Math.random() * 0.25,
      2 + Math.random() * 3.5,
      i % 3 === 0 ? '#ffffff' : color,
      500,
    ));
  }
}

export function spawnBlockSparks(particles, x, y) {
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const speed = 140 + Math.random() * 180;
    particles.push(new Particle(
      x, y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      0.2 + Math.random() * 0.15,
      1.5 + Math.random() * 2,
      '#cfe8ff',
      300,
    ));
  }
}

export function spawnDust(particles, x, y, count = 6) {
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(
      x + (Math.random() - 0.5) * 40, y,
      (Math.random() - 0.5) * 90,
      -20 - Math.random() * 50,
      0.35 + Math.random() * 0.2,
      2 + Math.random() * 3,
      'rgba(180, 160, 200, 0.8)',
      -40,
    ));
  }
}

/** Wide radial burst for a K.O.: sparks fly out in every direction. */
export function spawnKoBurst(particles, x, y, color) {
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2 + Math.random() * 0.15;
    const speed = 180 + Math.random() * 420;
    particles.push(new Particle(
      x, y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed - 120,
      0.5 + Math.random() * 0.4,
      2.5 + Math.random() * 4,
      i % 4 === 0 ? '#ffffff' : color,
      620,
    ));
  }
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
