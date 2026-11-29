// fighter.js — the two combatants and everything a move is: its reach,
// its damage, how long it takes to come out and how long it leaves you open.
// Ember (fire) and Tide (water) share this one body plan and differ in
// colour, silhouette and special projectile.

export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;

export const MOVES = {
  jab: {
    name: 'Jab',
    startup: 0.07, active: 0.08, recovery: 0.14,
    damage: 5, range: 78, reachY: 52, knockback: 90, hitstop: 0.05,
  },
  heavy: {
    name: 'Heavy',
    startup: 0.16, active: 0.1, recovery: 0.3,
    damage: 11, range: 108, reachY: 60, knockback: 260, hitstop: 0.09,
  },
  special: {
    name: 'Special',
    startup: 0.2, active: 0.06, recovery: 0.34,
    damage: 8, range: 64, reachY: 56, knockback: 140, hitstop: 0.06,
    projectileSpeed: 520, projectileDamage: 9, cooldown: 2.2,
  },
};

export const FIGHTER_DEFS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'Flame of the Forge',
    primary: '#ff5a2a',
    secondary: '#ffb347',
    dark: '#7a1e05',
    glow: 'rgba(255, 110, 40, 0.55)',
    accent: '#ffd23e',
    // Silhouette: spiky flame hair, broad shoulders, ember sash.
    hair: 'flame',
    build: 'broad',
    specialName: 'Fireball',
    specialColor: '#ff7b2a',
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'Voice of the Deep',
    primary: '#2aa8ff',
    secondary: '#7fe7ff',
    dark: '#063a6b',
    glow: 'rgba(60, 170, 255, 0.55)',
    accent: '#b8f3ff',
    // Silhouette: flowing wave crest, slim frame, tide sash.
    hair: 'wave',
    build: 'slim',
    specialName: 'Tidebolt',
    specialColor: '#3ec6ff',
  },
};

let nextFighterId = 1;

export class Fighter {
  constructor(def, x, facing) {
    this.uid = nextFighterId++;
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.health = 100;
    this.displayHealth = 100; // lags behind health so the bar drains visibly
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | dash | block | attack | hit | ko
    this.stateTime = 0;
    this.currentMove = null;
    this.moveTime = 0;
    this.moveHasHit = false;
    this.blocking = false;
    this.onGround = true;
    this.specialCooldown = 0;
    this.walkSpeed = 300;
    this.jumpSpeed = 780;
    this.dashSpeed = 720;
    this.width = 62;
    this.height = 148;
    this.hurtFlash = 0;
    this.attackWhiffed = false;
    this.justLanded = false; // set for one frame when a jump lands, so the match can play a thud
  }

  get centerX() {
    return this.x;
  }

  get isBusy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko';
  }

  get isAttacking() {
    return this.state === 'attack' && this.currentMove !== null;
  }

  startMove(moveKey) {
    const move = MOVES[moveKey];
    if (!move || this.isBusy || !this.onGround) return false;
    if (moveKey === 'special' && this.specialCooldown > 0) return false;
    this.currentMove = moveKey;
    this.moveTime = 0;
    this.moveHasHit = false;
    this.attackWhiffed = false;
    this.state = 'attack';
    this.stateTime = 0;
    this.vx = 0;
    if (moveKey === 'special') this.specialCooldown = move.cooldown;
    return true;
  }

  startBlock() {
    if (this.isBusy || !this.onGround) return;
    this.state = 'block';
    this.stateTime = 0;
    this.blocking = true;
    this.vx = 0;
  }

  stopBlock() {
    if (this.state === 'block') {
      this.state = 'idle';
      this.stateTime = 0;
      this.blocking = false;
    }
  }

  startJump() {
    if (this.isBusy || !this.onGround) return false;
    this.vy = -this.jumpSpeed;
    this.onGround = false;
    this.state = 'jump';
    this.stateTime = 0;
    this.blocking = false;
    return true;
  }

  startDash(direction) {
    if (this.isBusy || !this.onGround) return false;
    this.state = 'dash';
    this.stateTime = 0;
    this.vx = direction * this.dashSpeed;
    this.blocking = false;
    return true;
  }

  /** The attack's active hitbox, only while the move is in its active window. */
  activeHitbox() {
    if (!this.isAttacking) return null;
    const move = MOVES[this.currentMove];
    const t = this.moveTime;
    if (t < move.startup || t > move.startup + move.active) return null;
    const front = this.x + this.facing * (this.width / 2);
    return {
      x: this.facing === 1 ? front : front - move.range,
      y: this.y - this.height - 6,
      w: move.range,
      h: move.reachY + 30,
      move: this.currentMove,
      owner: this,
    };
  }

  /** Body box used to test whether an incoming hitbox connects. */
  hurtbox() {
    const crouch = this.state === 'block' ? 14 : 0;
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height + crouch,
      w: this.width,
      h: this.height - crouch,
    };
  }

  takeHit(moveKey, blocked) {
    const move = MOVES[moveKey];
    if (this.state === 'ko') return 0;
    const damage = blocked ? 1 : move.damage;
    this.health = Math.max(0, this.health - damage);
    this.hurtFlash = 0.16;
    if (blocked) {
      this.vx = this.facing * -40;
      return damage;
    }
    this.state = 'hit';
    this.stateTime = 0;
    this.blocking = false;
    this.vx = this.facing * -move.knockback;
    this.vy = 0;
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateTime = 0;
      this.vx = this.facing * -320;
      this.vy = -260;
      this.onGround = false;
    }
    return damage;
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = 100;
    this.displayHealth = 100;
    this.state = 'idle';
    this.stateTime = 0;
    this.currentMove = null;
    this.moveTime = 0;
    this.blocking = false;
    this.onGround = true;
    this.specialCooldown = 0;
    this.hurtFlash = 0;
  }

  update(dt, opponent) {
    this.stateTime += dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.specialCooldown > 0) this.specialCooldown -= dt;

    // Face the opponent whenever free to act.
    if (!this.isBusy && this.state !== 'block') {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    if (this.state === 'attack' && this.currentMove) {
      this.moveTime += dt;
      const move = MOVES[this.currentMove];
      if (this.moveTime >= move.startup + move.active + move.recovery) {
        this.currentMove = null;
        this.state = 'idle';
        this.stateTime = 0;
      }
    } else if (this.state === 'hit') {
      if (this.stateTime >= 0.32 && this.health > 0) {
        this.state = 'idle';
        this.stateTime = 0;
      }
    } else if (this.state === 'dash') {
      if (this.stateTime >= 0.18) {
        this.state = 'idle';
        this.stateTime = 0;
        this.vx = 0;
      }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += 2100 * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.justLanded = true;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateTime = 0;
        }
      }
    }

    // Horizontal motion and arena walls.
    this.x += this.vx * dt;
    if (this.state !== 'dash' && this.state !== 'hit' && this.state !== 'ko') {
      this.vx = 0;
    }
    if (this.x < ARENA_LEFT + this.width / 2) this.x = ARENA_LEFT + this.width / 2;
    if (this.x > ARENA_RIGHT - this.width / 2) this.x = ARENA_RIGHT - this.width / 2;

    // Push apart so bodies never overlap.
    const gap = (this.width + opponent.width) / 2 + 4;
    const overlap = gap - Math.abs(this.x - opponent.x);
    if (overlap > 0 && Math.abs(this.y - opponent.y) < 120) {
      const push = overlap / 2;
      const dir = this.x < opponent.x ? -1 : 1;
      this.x += dir * push;
      opponent.x -= dir * push;
    }

    // The trailing health bar catches up to real health.
    if (this.displayHealth > this.health) {
      this.displayHealth = Math.max(this.health, this.displayHealth - 55 * dt);
    }
  }
}
