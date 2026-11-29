// Synthesised sound effects with WebAudio: no audio files, nothing loaded.
// Created lazily on the first user gesture so browsers allow it.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  hit() { noise(0.12, 0.5, 900); tone(160, 0.1, 'square', 0.25, 60); },
  heavyHit() { noise(0.2, 0.7, 600); tone(110, 0.18, 'square', 0.35, 45); },
  block() { tone(320, 0.08, 'triangle', 0.3, 220); noise(0.06, 0.25, 2400); },
  whiff() { noise(0.08, 0.18, 1800); },
  jump() { tone(240, 0.12, 'sine', 0.2, 480); },
  blast() { noise(0.35, 0.5, 1200); tone(90, 0.3, 'sawtooth', 0.3, 40); },
  ko() { tone(70, 0.7, 'sawtooth', 0.4, 30); noise(0.6, 0.6, 500); },
  round() { tone(523, 0.12, 'square', 0.25); setTimeout(() => tone(784, 0.2, 'square', 0.25), 120); },
  select() { tone(660, 0.07, 'square', 0.2); },
};
