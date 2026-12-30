import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, QUESTIONS, choices, deal, keyOf, pick, shuffled } from '../www/questions.js';

test('every question is complete and has a source', () => {
  assert.equal(new Set(QUESTIONS.map(keyOf)).size, QUESTIONS.length, 'no question twice');
  for (const q of QUESTIONS) {
    assert.match(q.source, /^https:\/\//); assert.ok([1, 2, 3].includes(q.difficulty) && q.correct >= 0 && q.correct < 4, q.text.en);
    for (const l of ['el', 'en']) { assert.equal(new Set(q.options[l]).size, 4, q.text.en); assert.ok(q.text[l].length < 95, q.text[l]); assert.ok(q.options[l].every(o => o.length < 56), q.text.en); }
  }
});
test('another order of the answers never changes which one is right', () => {
  for (const q of QUESTIONS) for (let i = 0; i < 20; i++) { const s = shuffled(q); for (const l of ['el', 'en']) assert.equal(s.options[l][s.correct], q.options[l][q.correct]); }
});
test('a game goes from easy to hard, mixes the categories, and nothing comes back before all have been played', () => {
  for (let run = 0; run < 50; run++) {
    let seen = [];
    for (let g = 0; g < 20; g++) {
      const d = deal(seen), keys = d.map(keyOf); assert.deepEqual(d.map(q => q.difficulty), LEVELS); assert.equal(new Set(keys).size, 10);
      if (g < 16) assert.ok(keys.every(k => !seen.includes(k)), 'game ' + g); else assert.ok(!keys.some(k => seen.slice(-30).includes(k)));
      seen = [...seen.filter(k => !keys.includes(k)), ...keys];
    }
  }
});
test('the vote offers four categories, and brings a question that is as hard, new to the game and played the longest ago', () => {
  for (let run = 0; run < 300; run++) for (const n of [0, 3, 6, 9]) {
    const list = JSON.parse(JSON.stringify(deal())), on = choices(list, n), names = on.map(c => c.en);     /* a game that was put away and opened again has copies */
    assert.equal(new Set(names).size, 4); for (const near of [list[n - 1], list[n + 1]]) assert.ok(!near || !names.includes(near.category.en));
    const c = on[run % 4], same = QUESTIONS.filter(q => q.category === c && q.difficulty === list[n].difficulty), old = same[run % same.length], seen = same.filter(q => q !== old).map(keyOf);
    const q = pick(list, n, c, seen); assert.equal(q.category.en, c.en); assert.equal(q.difficulty, list[n].difficulty);
    if (list[n].category.en === c.en) assert.equal(q, list[n]);
    else { assert.ok(!list.some(x => keyOf(x) === keyOf(q))); if (!list.some(x => keyOf(x) === keyOf(old))) assert.equal(keyOf(q), keyOf(old)); }
  }
});
