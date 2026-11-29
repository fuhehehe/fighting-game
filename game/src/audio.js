// Ember Clash — sound effects, all synthesised with WebAudio.
//
// No audio files are shipped and nothing is fetched: every sound is an
// oscillator or a burst of filtered noise built at runtime. The context
// is created lazily on the first user gesture, which is what browsers
// require before any sound may play.

let audioCtx = null;
let isMuted = false;

export function ensureAudio() {
  if (!audioCtx) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      audioCtx = Ctor ? new Ctor() : null;
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function toggleMute() {
  isMuted = !isMuted;
  return isMuted;
}

function beep(freq, seconds, wave, volume, slideTo) {
  if (isMuted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + seconds);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

function thud(seconds, volume, cutoff) {
  if (isMuted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const length = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ac.destination);
  src.start(t);
}

export const sfx = {
  hit() { thud(0.12, 0.5, 900); beep(160, 0.1, 'square', 0.25, 60); },
  heavyHit() { thud(0.2, 0.7, 600); beep(110, 0.18, 'square', 0.35, 45); },
  block() { beep(320, 0.08, 'triangle', 0.3, 220); thud(0.06, 0.25, 2400); },
  whiff() { thud(0.08, 0.18, 1800); },
  jump() { beep(240, 0.12, 'sine', 0.2, 480); },
  blast() { thud(0.35, 0.5, 1200); beep(90, 0.3, 'sawtooth', 0.3, 40); },
  ko() { beep(70, 0.7, 'sawtooth', 0.4, 30); thud(0.6, 0.6, 500); },
  round() { beep(523, 0.12, 'square', 0.25); setTimeout(() => beep(784, 0.2, 'square', 0.25), 120); },
  select() { beep(660, 0.07, 'square', 0.2); },
};
