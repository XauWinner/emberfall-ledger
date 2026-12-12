// audio.js — original synthesized sound: WebAudio oscillators only, no files.
// A soft lighthouse-bell motif for menus, thumps for hits, chimes for rewards.
// Sound starts on the first user gesture (browser autoplay rules) and M mutes.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.14, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

export const sfx = {
  click:  () => tone(660, 0.07, 'triangle', 0.05),
  card:   () => { tone(520, 0.1, 'triangle', 0.06, 780); },
  hit:    () => { tone(160, 0.16, 'square', 0.07, 70); tone(90, 0.2, 'sine', 0.1, 50); },
  hurt:   () => { tone(220, 0.22, 'sawtooth', 0.06, 110); },
  block:  () => { tone(340, 0.12, 'triangle', 0.07, 260); },
  burn:   () => { tone(880, 0.18, 'sawtooth', 0.03, 1400); },
  coin:   () => { tone(1180, 0.09, 'square', 0.035); tone(1560, 0.14, 'square', 0.035, null, 0.07); },
  reward: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.06, null, i * 0.09)); },
  death:  () => { tone(392, 0.3, 'triangle', 0.07, 196); tone(262, 0.45, 'triangle', 0.07, 131, 0.18); },
  bell:   () => { tone(196, 0.9, 'sine', 0.09); tone(294, 0.7, 'sine', 0.05, null, 0.02); tone(392, 0.5, 'sine', 0.03, null, 0.04); },
  turn:   () => { tone(440, 0.1, 'triangle', 0.05, 554); },
};
