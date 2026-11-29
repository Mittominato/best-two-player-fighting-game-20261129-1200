// SoundBank — every sound in Ember vs Tide is synthesised live with the
// Web Audio API. No audio files are shipped, so the game stays fully offline.

export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
  }

  /** Call from a user gesture (Enter / first keypress) so the browser lets audio start. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.context.destination);
  }

  tone(freqFrom, freqTo, duration, type, volume, when = 0) {
    if (!this.context || !this.enabled) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  noise(duration, volume, lowpass, when = 0) {
    if (!this.context || !this.enabled) return;
    const t0 = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
  }

  /** Short thump for a jab landing. */
  jabHit() {
    this.noise(0.09, 0.5, 900);
    this.tone(180, 70, 0.1, 'sine', 0.55);
  }

  /** Deeper crunch for a heavy landing. */
  heavyHit() {
    this.noise(0.16, 0.65, 600);
    this.tone(140, 45, 0.18, 'sine', 0.7);
    this.tone(90, 40, 0.2, 'triangle', 0.4, 0.02);
  }

  /** Metallic clink when a blow is blocked. */
  blockHit() {
    this.tone(1150, 900, 0.08, 'square', 0.16);
    this.tone(1700, 1500, 0.06, 'square', 0.1, 0.01);
  }

  /** Airy whoosh for a swung fist that misses. */
  swing() {
    this.noise(0.12, 0.22, 2400);
  }

  /** Rising crackle for a fireball / wave launch. */
  specialLaunch() {
    this.tone(300, 900, 0.22, 'sawtooth', 0.18);
    this.noise(0.25, 0.3, 3200);
  }

  /** Quick air puff for a dash. */
  dash() {
    this.noise(0.14, 0.25, 1800);
  }

  /** Soft spring for a jump. */
  jump() {
    this.tone(280, 520, 0.14, 'sine', 0.18);
  }

  /** Two-note bell that opens a round. */
  roundBell() {
    this.tone(880, 880, 0.5, 'sine', 0.3);
    this.tone(1320, 1320, 0.7, 'sine', 0.18, 0.02);
  }

  /** Low boom for a K.O. */
  koBoom() {
    this.noise(0.7, 0.8, 320);
    this.tone(90, 28, 0.7, 'sine', 0.8);
    this.tone(55, 24, 0.9, 'triangle', 0.5, 0.05);
  }

  /** Soft thud when a fighter lands from a jump. */
  land() {
    this.noise(0.08, 0.25, 500);
    this.tone(120, 60, 0.09, 'sine', 0.3);
  }

  /** Short rising arpeggio when the match is won. */
  winFanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => this.tone(freq, freq, 0.28, 'triangle', 0.22, i * 0.11));
  }
}
