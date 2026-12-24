// Lanternwild — synthesised WebAudio: sword, shards, shrines, weather.
// No audio files; every sound is a few oscillators shaped by an envelope.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noiseBurst(dur, gain = 0.08, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 900;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export function playEvent(name) {
  switch (name) {
    case 'swing': noiseBurst(0.12, 0.05); tone(620, 0.1, 'triangle', 0.03, 240); break;
    case 'hit': tone(180, 0.12, 'square', 0.07, 90); noiseBurst(0.08, 0.06); break;
    case 'hurt': tone(140, 0.2, 'sawtooth', 0.08, 80); break;
    case 'kill': tone(392, 0.16, 'triangle', 0.1); tone(587, 0.22, 'triangle', 0.1, null, 0.1); break;
    case 'shard': tone(1318, 0.3, 'sine', 0.1); tone(1975, 0.4, 'sine', 0.07, null, 0.08); break;
    case 'herb': tone(784, 0.18, 'sine', 0.08, 1046); break;
    case 'chest': [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, null, i * 0.09)); break;
    case 'quest': [440, 554, 659, 880].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.11)); break;
    case 'level': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.36, 'sine', 0.11, null, i * 0.12)); break;
    case 'shrine': tone(880, 0.7, 'sine', 0.1, 1320); tone(440, 0.7, 'sine', 0.06); break;
    case 'discover': tone(659, 0.4, 'triangle', 0.09); tone(988, 0.5, 'triangle', 0.07, null, 0.14); break;
    case 'talk': tone(494, 0.12, 'sine', 0.06, 587); break;
    case 'mount': tone(196, 0.2, 'triangle', 0.1, 262); noiseBurst(0.1, 0.04, 0.05); break;
    case 'sail': noiseBurst(0.5, 0.05); tone(330, 0.4, 'sine', 0.05, 392); break;
    case 'win': [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.6, 'triangle', 0.12, null, i * 0.16)); break;
    case 'lose': [392, 330, 262].forEach((f, i) => tone(f, 0.5, 'sine', 0.1, null, i * 0.22)); break;
    case 'denied': tone(220, 0.18, 'square', 0.05, 196); break;
    default: break;
  }
}
