// Tiny WebAudio synth for Sunpetal Farm: every sound is a few oscillators,
// no audio files, no network. Audio starts only after the first user gesture.
let audioContext = null;

/** Create (or reuse) the audio context; safe to call before any gesture. */
export function ensureAudio() {
  if (audioContext) return audioContext;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  audioContext = new AudioCtor();
  return audioContext;
}

/** Resume the context after a user gesture (browsers start it suspended). */
export function resumeAudio() {
  const context = ensureAudio();
  if (context && context.state === 'suspended') void context.resume();
}

/** One short tone: frequency slides from `from` to `to` over `seconds`. */
function tone(from, to, seconds, type, volume, delay = 0) {
  const context = ensureAudio();
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.05);
}

/** A soft plip when a seed goes into the soil. */
export function playPlant() {
  tone(520, 340, 0.12, 'sine', 0.16);
}

/** A splashy descending sweep when a bed is watered. */
export function playWater() {
  tone(900, 220, 0.28, 'triangle', 0.14);
  tone(1200, 300, 0.2, 'sine', 0.07, 0.05);
}

/** A bright two-note chime when a crop is harvested. */
export function playHarvest() {
  tone(660, 660, 0.1, 'sine', 0.16);
  tone(880, 880, 0.16, 'sine', 0.16, 0.09);
}

/** A coin ding when the basket is sold. */
export function playCoins() {
  tone(990, 990, 0.09, 'square', 0.07);
  tone(1320, 1320, 0.18, 'square', 0.07, 0.08);
}

/** A gentle daybreak arpeggio when a new day begins. */
export function playDay() {
  tone(392, 392, 0.14, 'sine', 0.1);
  tone(523, 523, 0.14, 'sine', 0.1, 0.11);
  tone(659, 659, 0.2, 'sine', 0.1, 0.22);
}

/** A low thud for the game-over screen. */
export function playGameOver() {
  tone(220, 110, 0.5, 'triangle', 0.16);
}
