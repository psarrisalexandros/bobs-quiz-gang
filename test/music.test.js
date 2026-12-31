/* The notes themselves: every bar is full, every note has an instrument, and the question's music ends with the clock. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SONG_NAMES, score } from '../www/music.js';
import { LIMIT } from '../www/engine.js';

const code = readFileSync(new URL('../www/music.js', import.meta.url), 'utf8');
test('every bar has eight eighths', () => {
  let bars = 0;
  for (const [, x] of code.matchAll(/'([^'\n]*\|[^'\n]*:[^'\n]*)'/g)) for (const b of x.split(' | ')) { bars++; assert.equal(b.trim().split(/\s+/).reduce((n, w) => n + +(w.split(':')[1] ?? 1), 0), 8, b); }
  assert.ok(bars > 60, String(bars));
});
test('every note can be played, inside its piece', () => {
  for (const name of SONG_NAMES) for (let v = 0; v < 10; v++) {
    const s = score(name, v); assert.ok(s.notes.length > 1);
    for (const [at, who, m, long, loud] of s.notes) { assert.ok(at >= 0 && at < s.long, `${name} ${who} at ${at}`); assert.match(code, new RegExp(`\\n  ${who}\\(x, out`)); assert.ok(m <= 100 && long > 0 && loud > 0 && loud <= 1.05, `${name} ${who} ${m} ${loud}`); }
    if (s.from != null) assert.ok(s.from < s.long && s.notes.some(n => n[0] >= s.from));
  }
});
test('the question’s music lasts exactly as long as the question', () => { for (let v = 0; v < 10; v++) assert.ok(Math.abs(score('tiptoe', v).long * 1000 - LIMIT) < 1); });
