// Match sounds, made in the browser (no audio files to download).
let ctx = null, muted = false;
try { muted = localStorage.getItem('fk_muted') === '1'; } catch {}
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('fk_muted', m ? '1' : '0'); } catch {} }
// browsers only allow sound after the player has touched the page
export function unlock() {
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {}
}
const ready = () => !muted && ctx && ctx.state === 'running';

// a volume envelope that fades in and out, so nothing clicks
function envelope(at, length, peak, attack = 0.02) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.setValueAtTime(peak, at + Math.max(attack, length * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  g.connect(ctx.destination);
  return g;
}
function tone(type, from, to, at, length, peak, wobble = 0) {
  const o = ctx.createOscillator(), g = envelope(at, length, peak);
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + length);
  if (wobble) { // the pea rattling in a referee's whistle
    const l = ctx.createOscillator(), depth = ctx.createGain();
    l.frequency.value = wobble; depth.gain.value = from * 0.05;
    l.connect(depth); depth.connect(o.frequency); l.start(at); l.stop(at + length);
  }
  o.connect(g); o.start(at); o.stop(at + length);
}
function crowdNoise(at, length, freq, peak) {
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = envelope(at, length, peak, length * 0.3);
  src.buffer = buf; filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  src.connect(filter); filter.connect(g); src.start(at);
}

const SOUNDS = {
  whistle: t => tone('square', 2300, 2300, t, 0.45, 0.07, 28),
  fulltime: t => { for (const [d, len] of [[0, 0.25], [0.35, 0.25], [0.7, 0.8]]) tone('square', 2300, 2300, t + d, len, 0.07, 28); crowdNoise(t + 0.9, 2.2, 1100, 0.3); },
  cheer: t => { crowdNoise(t, 1.6, 1100, 0.35); crowdNoise(t + 0.1, 1.4, 2400, 0.12); [523, 659, 784].forEach((f, i) => tone('triangle', f, f, t + i * 0.09, 0.3, 0.08)); },
  boo: t => { for (const f of [175, 185, 139]) tone('sawtooth', f, f * 0.7, t, 1.1, 0.06); crowdNoise(t, 1.1, 300, 0.25); },
  tick: t => tone('square', 1000, 900, t, 0.07, 0.06),
};
export function play(name) {
  if (ready() && SOUNDS[name]) SOUNDS[name](ctx.currentTime + 0.01);
}
