import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, QUESTIONS, TOPICS, deal, keyOf, shuffled } from '../www/questions.js';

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
test('a game asks only what was chosen, all of it, mixed, and evenly', () => {
  for (let run = 0; run < 400; run++) for (let n = 1; n <= 8; n++) {
    const chosen = [...TOPICS].sort(() => Math.random() - .5).slice(0, n).map((topic, i) => ({ topic, votes: i ? 1 : 2 })), d = deal([], chosen), names = d.map(q => q.category.en), times = chosen.map(c => names.filter(x => x === c.topic.en).length);
    assert.equal(names.length, 10); assert.equal(times.reduce((a, b) => a + b), 10); assert.ok(Math.max(...times) - Math.min(...times) <= 1); assert.equal(times[0], Math.max(...times), 'what is left over goes to the favourite');
    assert.deepEqual(d.map(q => q.difficulty), LEVELS); assert.equal(new Set(d.map(keyOf)).size, 10); if (n > 1) assert.ok(names.every((x, i) => x !== names[i - 1]), names.join());
  }
});
test('one category alone, game after game: nothing comes back before all of it has been played', () => {
  for (const topic of TOPICS) { let seen = []; const games = QUESTIONS.filter(q => q.category === topic).length / 10; for (let g = 0; g < games; g++) { const keys = deal(seen, [{ topic, votes: 1 }]).map(keyOf); assert.ok(!keys.some(k => seen.includes(k))); seen.push(...keys); } }
});
