/* Every text on the screen has a translation, with the same places to fill in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PEOPLE } from '../www/characters.js';
import { QUESTIONS } from '../www/questions.js';
import { el } from '../www/lang/el.js';

const LANGS = { el };
test('nothing is left untranslated', () => {
  const texts = new Set(Object.values(PEOPLE).flatMap(({ item, ...p }) => Object.values(p).flat()));
  for (const f of ['app', 'climb', 'scenes', 'fx']) {
    const s = readFileSync(new URL(`../www/${f}.js`, import.meta.url), 'utf8');
    for (const [, x] of s.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) texts.add(x);
    for (const [, x] of s.matchAll(/title: '([^']+)'/g)) texts.add(x);
    for (const [, x] of s.matchAll(/says: \[([^\]]+)\]/g)) for (const [, y] of x.matchAll(/'([^']+)'/g)) texts.add(y);
    if (f === 'fx') for (const [, x] of s.match(/const HINT = \{(.*?)\};/s)[1].matchAll(/: '([^']+)'/g)) texts.add(x);
    assert.doesNotMatch(s, /[Α-Ωα-ω]/, f + '.js holds only English');
  }
  assert.ok(texts.size > 190, String(texts.size));
  const slots = x => (x.match(/\{\w+\}/g) ?? []).sort().join();
  for (const [k, l] of Object.entries(LANGS)) {
    assert.deepEqual([...texts].filter(x => !l[x]), [], k + ' lacks'); assert.deepEqual(Object.keys(l).filter(x => !texts.has(x)), [], k + ' has texts that nobody uses');
    for (const x of texts) assert.equal(slots(l[x]), slots(x), x);
    for (const q of QUESTIONS) { assert.ok(q.text[k] && q.text.en && q.category[k] && q.category.en); assert.equal(q.options[k].length, 4); assert.equal(q.options.en.length, 4); }
  }
});
