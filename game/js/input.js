// KeyboardControls — one keyboard, two fighters. Each player gets a fixed
// key map; the game polls `held` every frame and consumes `pressed` edges
// once per frame so a tap never fires twice.

export const PLAYER_ONE_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
  dash: 'KeyE',
};

export const PLAYER_TWO_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  heavy: 'Period',
  special: 'Slash',
  dash: 'ShiftRight',
};

export class KeyboardControls {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.anyKeyPressed = false;
    this.onFirstGesture = null;
    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      this.held.add(event.code);
      this.pressed.add(event.code);
      this.anyKeyPressed = true;
      if (this.onFirstGesture) {
        const cb = this.onFirstGesture;
        this.onFirstGesture = null;
        cb();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
  }

  /** Forget every held key, e.g. when the match restarts. */
  clear() {
    this.held.clear();
    this.pressed.clear();
  }

  /** True while the mapped key is physically down. */
  isHeld(playerKeys, action) {
    return this.held.has(playerKeys[action]);
  }

  /** True only on the frame the mapped key went down. */
  wasPressed(playerKeys, action) {
    return this.pressed.has(playerKeys[action]);
  }

  /** True only on the frame the raw key code went down. */
  wasPressedCode(code) {
    return this.pressed.has(code);
  }

  /** Call at the end of each frame so edges do not leak into the next one. */
  endFrame() {
    this.pressed.clear();
    this.anyKeyPressed = false;
  }
}
