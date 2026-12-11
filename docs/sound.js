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
const between = (a, b) => a + Math.random() * (b - a);
// A crowd is lots of people, each a little different: every voice has its own pitch, wobble and start,
// shaped by the two resonances that make a vowel sound like a human mouth.
function crowd(at, length, { voices, pitch, glide, vowel, level, hold = 0 }) {
  const out = ctx.createGain(), soften = ctx.createBiquadFilter();
  out.gain.value = level; soften.type = 'lowpass'; soften.frequency.value = 1600;
  out.connect(soften); soften.connect(ctx.destination);
  const mouths = vowel.map(([freq, q, gain]) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain;
    f.connect(g); g.connect(out);
    return f;
  });
  for (let v = 0; v < voices; v++) {
    const start = at + between(0, 0.25), len = length * between(0.65, 1);
    const o = ctx.createOscillator(), g = ctx.createGain(), wobble = ctx.createOscillator(), depth = ctx.createGain();
    const f = between(...pitch);
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, start);
    o.frequency.linearRampToValueAtTime(f * glide * between(0.94, 1.06), start + len);
    wobble.frequency.value = between(4, 7); depth.gain.value = f * between(0.015, 0.04);
    wobble.connect(depth); depth.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, start);
    const loud = between(0.5, 1) / voices;
    g.gain.exponentialRampToValueAtTime(loud, start + between(0.1, 0.35));
    if (hold) g.gain.setValueAtTime(loud, start + len * hold); // keep it going before it dies away
    g.gain.exponentialRampToValueAtTime(0.0001, start + len);
    o.connect(g); for (const m of mouths) g.connect(m);
    o.start(start); o.stop(start + len); wobble.start(start); wobble.stop(start + len);
  }
}
const cheering = (at, length) => {
  crowd(at, length, { voices: 45, pitch: [220, 520], glide: 1.15, vowel: [[750, 4, 1], [1150, 5, 0.6]], level: 3.5, hold: 0.6 });
};
const booing = (at, length) => crowd(at, length, { voices: 35, pitch: [95, 210], glide: 0.85, vowel: [[320, 5, 1], [750, 7, 0.6]], level: 9, hold: 0.7 });

const SOUNDS = {
  whistle: t => tone('square', 2300, 2300, t, 0.45, 0.07, 28),
  fulltime: t => { for (const [d, len] of [[0, 0.25], [0.35, 0.25], [0.7, 0.8]]) tone('square', 2300, 2300, t + d, len, 0.07, 28); cheering(t + 0.9, 2.8); },
  cheer: t => cheering(t, 3.2),
  boo: t => booing(t, 3),
  tick: t => tone('square', 1000, 900, t, 0.07, 0.06),
};
export function play(name) {
  if (ready() && SOUNDS[name]) SOUNDS[name](ctx.currentTime + 0.01);
}
