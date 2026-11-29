// main.js — boots Ember vs Tide: wires the canvas, keyboard and sounds to
// the match, then runs the fixed-step frame loop.

import { Match } from './game.js';
import { KeyboardControls } from './input.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const sounds = new SoundBank();
const input = new KeyboardControls();
const match = new Match(sounds);

// Debug handle: lets a test driver (or a curious player in the console)
// read the live match state without touching the game itself.
window.__match = match;

// Audio may only start after a gesture; unlock on the first keypress.
input.onFirstGesture = () => sounds.unlock();

// Demo scenes (?demo=title|fight|ko) jump straight to a state so the
// screenshots show the title, a mid-fight clash and the winner screen.
match.applyDemoMode(window.location.search);

let lastTime = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  match.update(dt, input);
  match.draw(ctx, elapsed);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
