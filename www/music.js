/* The game's music, composed for it. There are no recordings: the notes are written here and small instruments play them live.
   Only the host's phone plays the music (six phones a little out of step would be a racket); every phone has its own short effects. */

/* ---- the notes: "E5:2 G5 -:3" is a note, its length in eighths, and a rest ---- */
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); if (!m) throw new Error('no such note: ' + n); return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const line = (text, at = 0) => { const out = []; for (const w of text.replaceAll('|', ' ').trim().split(/\s+/)) { const [n, d = '1'] = w.split(':'); if (n !== '-') out.push([at, midi(n), +d]); at += +d; } out.end = at; return out; };
const CHORDS = { C: 'C3 G2 E4 G4 C5', F: 'F2 C3 F4 A4 C5', Fm: 'F2 C3 F4 G#4 C5', Am: 'A2 E3 E4 A4 C5', D7: 'D3 A2 F#4 A4 C5', G7: 'G2 D3 F4 G4 B4', A7: 'A2 E3 E4 G4 C#5', Dm: 'D3 A2 F4 A4 D5', E7: 'E2 B2 E4 G#4 D5' };
const chord = Object.fromEntries(Object.entries(CHORDS).map(([k, v]) => [k, v.split(' ').map(midi)]));

const TUNE = {
  a: 'E5:2 G5 E5 C5:2 A4:2 | G4 A4 C5 E5:3 -:2 | F5:2 A5 F5 D5:2 C5:2 | E5 F5 E5 C5:3 -:2 | A4 C5 E5 C5 A5:2 G5:2 | F#5 E5 D5 A4:3 -:2 | B4 D5 F5 D5 G5:2 F5 D5 | C5:2 G4 B4 C5:2 -:2',
  z: 'E5:2 G5 E5 C5:2 A4:2 | G4 A4 C5 E5:3 -:2 | F5:2 A5 F5 D5:2 C5:2 | E5 F5 E5 C5:3 -:2 | A4 C5 E5 C5 A5:2 G5:2 | F#5 E5 D5 A4:3 -:2 | G5 F5 D5 B4 A4 B4 D5 B4 | C5:2 E5:2 C6 -:3',
  b: 'A5:3 G5 F5:2 C5:2 | G#5:3 G5 F5:2 C5:2 | G5:3 F5 E5:2 C5:2 | C#5 E5 G5 E5 A5:4 | F5 E5 D5 F5 A5:2 F5:2 | D5 E5 F5 D5 B4:4 | E5:2 D#5 E5 C#5:4 | D5 F#5 A5:2 G5:4',
  /* a second voice for the last time round */
  c: 'C5:4 -:4 | -:4 G4 A4 B4 C5 | A4:4 -:4 | -:4 G4 F4 E4 G4 | E4:4 A4:4 | -:4 A4 B4 C5 D5 | D5:4 B4:4 | C5:2 G4:2 E5 -:3'
};
const WAY = { a: 'C C F C Am D7 G7 C', z: 'C C F C Am D7 G7 C', b: 'F Fm C A7 Dm G7 C/A7 D7/G7' };

/* oom-pah: the tuba on one and three, the small guitar after it */
function band(bars, at, add, party) {
  bars.split(' ').forEach((bar, n) => {
    const [x, y = x] = bar.split('/').map(k => chord[k]), o = at + n * 8;
    add('tuba', o, x[0], 1.7, .9); add('tuba', o + 4, y === x ? x[1] : y[0], 1.7, .8);
    if (n % 4 === 3 && x === y) { add('tuba', o + 6, x[1], .9, .55); add('tuba', o + 7, x[1] + 2, .9, .55); }
    [[2, x, 1], [3, x, .45], [6, y, 1], [7, y, .45]].forEach(([d, ch, v]) => ch.slice(2).forEach((m, i) => add('pluck', o + d + i * .06, m, .8, .5 * v)));
    add('kick', o, 0, 1, .8); add('kick', o + 4, 0, 1, .7); add('snap', o + 2, 0, 1, .7); add('snap', o + 6, 0, 1, .8);
    for (let i = 0; i < 8; i++) add('shake', o + i, 0, 1, i % 2 ? .5 : .28);
    if (party) { add('kick', o + 2, 0, 1, .5); add('kick', o + 6, 0, 1, .5); add('clap', o + 2, 0, 1, .8); add('clap', o + 6, 0, 1, .8); }
  });
}
const sing = (add, who, key, at, v = 1, up = 0) => line(TUNE[key], at).forEach(([o, m, d]) => add(who, o, m + up, d * .92, v));

const SONGS = {
  /* waiting at Bob's: the whole tune, four times eight bars */
  yard: { bpm: 126, swing: .63, bars: 32, write(add) {
    'a z b z'.split(' ').forEach((k, i) => band(WAY[k], i * 64, add));
    sing(add, 'whistle', 'a', 0); sing(add, 'whistle', 'z', 64); sing(add, 'bell', 'z', 64, .5, 12);
    sing(add, 'reed', 'b', 128); sing(add, 'whistle', 'z', 192); sing(add, 'reed', 'c', 192, .6);
  } },
  /* between two questions: the same yard, further away, so that people can talk */
  porch: { bpm: 118, swing: .63, bars: 16, write(add) {
    for (const [i, k] of ['b', 'z'].entries()) {
      WAY[k].split(' ').forEach((bar, n) => { const [x, y = x] = bar.split('/').map(q => chord[q]), o = i * 64 + n * 8; add('tuba', o, x[0], 1.6, .7); add('tuba', o + 4, y === x ? x[1] : y[0], 1.6, .6); [[2, x], [6, y]].forEach(([d, ch]) => ch.slice(2).forEach((m, j) => add('pluck', o + d + j * .06, m, .8, .42))); add('shake', o + 2, 0, 1, .4); add('shake', o + 6, 0, 1, .4); });
      sing(add, 'bell', k, i * 64, .7);
    }
  } },
  /* a question: on tiptoe. Eight bars at 128 are exactly the 15 seconds of the clock, and it grows more nervous towards the end */
  tiptoe: { bpm: 128, swing: .56, bars: 8, once: true, rise: 3, write(add, v = 0) {
    const bass = 'A2:2 E3:2 A2:2 G#2 A2 | A2:2 E3:2 A2:2 C3 C#3 | D3:2 A2:2 D3:2 C#3 D3 | A2:2 E3:2 A2:2 G2 F#2 | F2:2 C3:2 F2:2 E2 F2 | F2 F2 C3 F2 F2 F2 C3 F2 | E2 E2 E3 E2 F2 F2 F3 F2 | F#2 F#2 F#3 F#2 G2 G2 G#2 G#2';
    const top = [
      '- E4 A4 - C5 B4 - G#4 | A4 -:2 E4 -:1 D#4 E4 - | - F4 A4 - D5 C5 - A4 | E4 -:2 A4 - G#4 A4 - | - A4 C5 - F5 E5 - C5 | A4 - C5 - F5 - A5 - | G#4 B4 E5 B4 A4 C5 F5 C5 | A#4 C#5 F#5 C#5 B4 D5 G#5 B5',
      'A4 - - A4 C5 - A4 - | E5 - D#5 - E5 -:3 | D5 - - D5 F5 - D5 - | C5 - B4 - A4 -:3 | F4 - A4 - C5 - A4 - | F5 - E5 - C5 - A4 C5 | E5 D5 B4 G#4 F5 E5 C5 A4 | F#5 E5 C#5 A#4 G#5 F5 D5 B5',
      '-:2 C5 B4 C5 - A4 - | -:2 E5 D#5 E5 - C5 - | -:2 F5 E5 F5 - D5 - | -:2 E5 C5 A4 -:3 | -:2 A4 G4 A4 - F4 - | -:2 C5 B4 C5 - F5 - | B4 G#4 E4 B4 C5 A4 F4 C5 | C#5 A#4 F#4 C#5 D5 B4 G#4 B5'][v % 3];
    line(bass).forEach(([o, m, d]) => add('pizz', o, m, Math.min(d, 1.2), 1)); line(top).forEach(([o, m, d]) => add('marimba', o, m, d, .62));
    for (let n = 0; n < 8; n++) {
      for (let b = 0; b < 4; b++) { add('tick', n * 8 + b * 2, b % 2, 1, n < 4 ? .34 : .5); if (n > 3) add('tick', n * 8 + b * 2 + 1, 1, 1, .3); }
      add('snap', n * 8 + 2, 0, 1, .45); add('snap', n * 8 + 6, 0, 1, .5);
      if (n > 5) for (let b = 0; b < 4; b++) add('kick', n * 8 + b * 2, 0, 1, .6 + (n - 6) * .15);
    }
    for (let i = 0; i < 16; i++) add('roll', 56 + i / 2, 0, .5, .12 + i * .028);
  } },
  /* the winner's evening: a fanfare, then the same tune as a polka, a tone higher */
  party: { bpm: 152, swing: .54, bars: 34, from: 16, up: 2, write(add) {
    line('G4 G4 G4 C5:3 G4 C5 | E5:2 C5 E5 G5:4').forEach(([o, m, d]) => { add('brass', o, m, d * .9, 1); add('brass', o, m - (m === 67 ? 3 : m === 72 ? 5 : m === 76 ? 4 : 3), d * .9, .7); });
    add('kick', 0, 0, 1, .9); add('crash', 8, 0, 8, .6); for (let i = 0; i < 8; i++) add('roll', 12 + i / 2, 0, .5, .15 + i * .04);
    add('crash', 16, 0, 8, .7);
    'a z b z'.split(' ').forEach((k, i) => band(WAY[k], 16 + i * 64, add, true));
    sing(add, 'brass', 'a', 16, .75); sing(add, 'whistle', 'z', 80); sing(add, 'bell', 'z', 80, .5, 12); sing(add, 'reed', 'b', 144); sing(add, 'bell', 'b', 144, .4, 12);
    sing(add, 'brass', 'z', 208, .75); sing(add, 'whistle', 'z', 208, .7, 12); sing(add, 'reed', 'c', 208, .5); add('crash', 208, 0, 8, .5);
  } },
  /* short effects, on everybody's own phone */
  right: { bpm: 200, swing: .5, bars: 1, once: true, write(add) { line('G5 C6 E6 G6:3').forEach(([o, m, d]) => add('bell', o, m, d, .95)); add('pluck', 3, 72, 2, .6); add('pluck', 3, 76, 2, .6); } },
  wrong: { bpm: 150, swing: .5, bars: 1, once: true, write(add) { [[0, 63], [2, 62], [4, 61]].forEach(([o, m], i) => add('wah', o, m - 5, i < 2 ? 1.6 : 4, .8)); } },
  hit: { bpm: 150, swing: .5, bars: 1, once: true, write(add) { add('boing', 0, 50, 3, .9); add('kick', 0, 0, 1, .9); } }
};

/* everything a song plays: [seconds, instrument, note, seconds long, strength], in order */
export function score(name, variant = 0) {
  const s = SONGS[name], beat = 60 / s.bpm, notes = [];
  const time = p => { const b = Math.floor(p / 2), f = p / 2 - b; return (b + (f < .5 ? f * 2 * s.swing : s.swing + (f - .5) * 2 * (1 - s.swing))) * beat; };
  s.write((who, at, m, d, v) => notes.push([time(at), who, m + (m > 1 ? (s.up ?? 0) + (s.rise ? Math.floor(variant / s.rise) : 0) : 0), d * beat / 2, v]), variant);
  return { notes: notes.sort((a, b) => a[0] - b[0]), long: time(s.bars * 8), from: s.once ? null : time(s.from ?? 0) };
}
export const SONG_NAMES = Object.keys(SONGS);

/* ---- the instruments ---- */
const hz = m => 440 * 2 ** ((m - 69) / 12);
const noises = new WeakMap();
function noise(x) {
  if (!noises.has(x)) { const b = x.createBuffer(1, x.sampleRate, x.sampleRate), d = b.getChannelData(0); let q = 7; for (let i = 0; i < d.length; i++) { q = (q * 16807) % 2147483647; d[i] = q / 1073741823.5 - 1; } noises.set(x, b); }
  return noises.get(x);
}
function voice(x, out, t, [attack, hold, release, level]) {
  const g = x.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(level, t + attack); g.gain.setValueAtTime(level, t + attack + hold); g.gain.exponentialRampToValueAtTime(.0001, t + attack + hold + release); g.connect(out);
  return { g, end: t + attack + hold + release + .02 };
}
const osc = (x, to, type, f, t, end) => { const o = x.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(end); return o; };
const filter = (x, to, type, f, q = .7) => { const b = x.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
const hiss = (x, to, t, end) => { const s = x.createBufferSource(); s.buffer = noise(x); s.loop = true; s.connect(to); s.start(t, (t * 7.3) % .9); s.stop(end); };
const wobble = (x, o, f, depth, t, end, wait = .12) => { const l = x.createOscillator(), g = x.createGain(); l.frequency.value = 5.6; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + wait); g.gain.linearRampToValueAtTime(f * depth, t + wait + .12); l.connect(g); g.connect(o.frequency); l.start(t); l.stop(end); };

const PLAY = {
  pluck(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.003, 0, .34, v * .3]), f = filter(x, g, 'lowpass', 2800); osc(x, f, 'triangle', hz(m), t, end); osc(x, f, 'sawtooth', hz(m) * 1.003, t, t + .06); },
  pizz(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.004, .02, .3, v * .26]), f = filter(x, g, 'lowpass', 1700); osc(x, f, 'triangle', hz(m), t, end); osc(x, f, 'sawtooth', hz(m), t, t + .16); },
  marimba(x, out, t, m, d, v) { const a = voice(x, out, t, [.003, 0, .32, v * .46]), b = voice(x, out, t, [.002, 0, .06, v * .14]); osc(x, a.g, 'sine', hz(m), t, a.end); osc(x, b.g, 'sine', hz(m) * 3.93, t, b.end); },
  bell(x, out, t, m, d, v) { const a = voice(x, out, t, [.002, 0, .7, v * .3]), b = voice(x, out, t, [.002, 0, .22, v * .1]); osc(x, a.g, 'sine', hz(m), t, a.end); osc(x, b.g, 'sine', hz(m) * 2.76, t, b.end); },
  tuba(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.018, d * .55, .13, v * .17]), f = filter(x, g, 'lowpass', 850, 1.1); osc(x, f, 'sawtooth', hz(m), t, end); osc(x, f, 'square', hz(m), t, end); },
  whistle(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.03, Math.max(.02, d - .09), .1, v * .17]), o = osc(x, g, 'sine', hz(m) * .97, t, end); o.frequency.exponentialRampToValueAtTime(hz(m), t + .045); wobble(x, o, hz(m), .011, t, end); const b = voice(x, out, t, [.03, Math.max(.02, d - .1), .07, v * .02]); hiss(x, filter(x, b.g, 'bandpass', hz(m) * 2, 3), t, b.end); osc(x, b.g, 'sine', hz(m) * 2, t, b.end); },
  reed(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.025, Math.max(.02, d - .1), .09, v * .11]), f = filter(x, g, 'lowpass', Math.min(5200, hz(m) * 4.5), .9), o = osc(x, f, 'square', hz(m), t, end); wobble(x, o, hz(m), .006, t, end, .18); },
  brass(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.022, Math.max(.02, d - .1), .1, v * .13]), f = filter(x, g, 'lowpass', 500, 1); f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(3400, t + .06); f.frequency.linearRampToValueAtTime(1700, t + .3); osc(x, f, 'sawtooth', hz(m), t, end); osc(x, f, 'sawtooth', hz(m) * 1.005, t, end); },
  wah(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.03, Math.max(.05, d - .12), .16, v * .26]), f = filter(x, g, 'lowpass', 350, 5); f.frequency.setValueAtTime(350, t); f.frequency.linearRampToValueAtTime(1500, t + .1); f.frequency.linearRampToValueAtTime(450, t + d); const o = osc(x, f, 'sawtooth', hz(m), t, end); if (d > .6) { o.frequency.setValueAtTime(hz(m), t + d * .35); o.frequency.exponentialRampToValueAtTime(hz(m - 3), end); wobble(x, o, hz(m), .02, t, end); } },
  boing(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.004, .05, .5, v * .7]), o = osc(x, g, 'triangle', hz(m), t, end); o.frequency.exponentialRampToValueAtTime(hz(m + 19), t + .13); o.frequency.exponentialRampToValueAtTime(hz(m + 7), t + .5); const l = x.createOscillator(), k = x.createGain(); l.frequency.setValueAtTime(26, t); l.frequency.linearRampToValueAtTime(9, end); k.gain.value = hz(m) * .3; l.connect(k); k.connect(o.frequency); l.start(t); l.stop(end); },
  kick(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.002, .01, .16, v * .42]); osc(x, g, 'sine', 130, t, end).frequency.exponentialRampToValueAtTime(48, t + .09); },
  snap(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.001, .004, .07, v * .95]); hiss(x, filter(x, g, 'bandpass', 2100, 2.2), t, end); },
  clap(x, out, t, m, d, v) { for (const o of [0, .011, .024]) { const { g, end } = voice(x, out, t + o, [.001, .002, o ? .09 : .012, v * .5]); hiss(x, filter(x, g, 'bandpass', 1350, 1.1), t + o, end); } },
  shake(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.008, .004, .035, v * .26]); hiss(x, filter(x, g, 'highpass', 6500), t, end); },
  roll(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.002, .01, .06, v * .5]); hiss(x, filter(x, g, 'bandpass', 2600, .6), t, end); },
  crash(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.002, .02, 1.1, v * .2]); hiss(x, filter(x, g, 'highpass', 4200), t, end); },
  tick(x, out, t, m, d, v) { const { g, end } = voice(x, out, t, [.001, .004, .045, v * .38]); osc(x, g, 'sine', m ? 1010 : 1420, t, end); }
};

/* a small room and a limiter in front of the loudspeaker */
export function desk(x) {
  const inn = x.createGain(), limit = x.createDynamicsCompressor(), room = x.createConvolver(), wet = x.createGain(), n = Math.round(x.sampleRate * .7), b = x.createBuffer(2, n, x.sampleRate);
  for (let c = 0, q = 11; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { q = (q * 16807) % 2147483647; d[i] = (q / 1073741823.5 - 1) * (1 - i / n) ** 4; } }
  room.buffer = b; wet.gain.value = .16; limit.threshold.value = -9; limit.ratio.value = 8; limit.attack.value = .004; limit.release.value = .16;
  /* whatever still gets past the limiter is rounded off instead of cut */
  const soft = x.createWaveShaper(); soft.curve = Float32Array.from({ length: 1025 }, (_, i) => { const v = (i - 512) / 512 * 2, a = Math.abs(v); return Math.sign(v) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); });
  const half = x.createGain(); half.gain.value = .5; limit.connect(half); half.connect(soft); soft.connect(x.destination);
  inn.connect(limit); inn.connect(room); room.connect(wet); wet.connect(limit);
  return inn;
}
export const strike = (x, out, at, [, who, m, d, v]) => PLAY[who](x, out, at, m, d, v);

/* ---- playing it live ---- */
let ctx = null, mix = null, on = true, want = null, now = null;
const LEVEL = { yard: .85, porch: .6, tiptoe: .75, party: .9 };
function wake() {
  if (!on || document.hidden) return false;
  if (!ctx) { const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return false; ctx = new A(); mix = desk(ctx); }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return true;
}
function quiet(fade = .35) {
  if (!now) return;
  const { bus, timer } = now, t = ctx.currentTime; clearInterval(timer); now = null;
  bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + fade);
  setTimeout(() => bus.disconnect(), fade * 1000 + 400);
}
function begin() {
  if (!want || now || !wake() || ctx.state !== 'running') return;
  const { name, variant, start } = want, s = score(name, variant), bus = ctx.createGain(), here = now = { name, bus };
  const late = start == null ? 0 : (performance.now() - start) / 1000;
  if (s.from == null && late > s.long) { now = null; return; }
  bus.gain.value = LEVEL[name]; bus.connect(mix);
  let zero = ctx.currentTime + .06 - (s.from == null ? late : 0), i = 0;
  const feed = () => {
    if (now !== here) return;
    for (;;) {
      if (i === s.notes.length) { if (s.from == null) return; zero += s.long - s.from; i = s.notes.findIndex(n => n[0] >= s.from - 1e-6); }
      const n = s.notes[i], at = zero + n[0];
      if (at > ctx.currentTime + .3) return;
      if (at >= ctx.currentTime) strike(ctx, bus, at, n);
      i++;
    }
  };
  feed(); here.timer = setInterval(feed, 60);
}
/* what should be heard now; asking again for the same thing changes nothing. start: when it began, for the music that follows a clock */
export function music(name, { key = name, variant = 0, start = null } = {}) {
  if ((want?.key ?? null) === (name ? key : null)) { begin(); return; }
  quiet(); want = name ? { name, key, variant, start } : null; begin();
}
export function effect(name) { if (wake() && ctx.state === 'running') { const t = ctx.currentTime + .02; for (const n of score(name).notes) strike(ctx, mix, t + n[0], n); } }
export function sound(yes) { on = yes; if (!yes) { quiet(.1); ctx?.suspend().catch(() => {}); } else { wake(); setTimeout(begin, 60); } }
if (typeof document !== 'undefined') {
  /* phones only let a page sound after a touch */
  for (const e of ['pointerup', 'touchend', 'click']) addEventListener(e, () => { if (wake() && want && !now) setTimeout(begin, 60); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { quiet(.05); ctx?.suspend().catch(() => {}); } else if (wake()) setTimeout(begin, 120); });
}
