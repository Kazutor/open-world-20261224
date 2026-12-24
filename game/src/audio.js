// Synthesized WebAudio sound: pickup chimes, delivery fanfares, cart putter,
// birdsong. No audio files, no network. Starts on the first user gesture.

let ctx = null;
let master = null;
let engineOsc = null;
let engineGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, start, dur, type = 'sine', vol = 0.22, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function sfxPickup() { tone(660, 0, 0.16, 'triangle'); tone(990, 0.09, 0.22, 'triangle'); }
export function sfxDeliver() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.26));
}
export function sfxFanfare() {
  [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.14, 0.45, 'square', 0.12));
  tone(262, 0, 0.9, 'triangle', 0.18);
}
export function sfxStep() { tone(140 + Math.random() * 40, 0, 0.06, 'sine', 0.05); }
export function sfxDoor() { tone(220, 0, 0.12, 'square', 0.1, 160); tone(440, 0.1, 0.14, 'triangle', 0.16); }
export function sfxBird() {
  const base = 2400 + Math.random() * 900;
  tone(base, 0, 0.09, 'sine', 0.045, base * 1.3);
  tone(base * 1.15, 0.13, 0.08, 'sine', 0.04, base * 0.9);
}

// The little cart's puttering engine, pitch following speed.
export function setEngine(on, speedRatio) {
  if (!ctx) return;
  if (on && !engineOsc) {
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth';
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
  }
  if (engineOsc) {
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(55 + speedRatio * 95, t, 0.08);
    engineGain.gain.setTargetAtTime(on && !muted ? 0.05 + speedRatio * 0.05 : 0, t, 0.1);
  }
}
