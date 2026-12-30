import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, pointsFor, LIMIT, PROTOCOL, THROWS, CHARACTERS } from '../www/engine.js';
import { Client } from '../www/client.js';

const Q = n => Array.from({ length: n }, (_, i) => ({ text: 'q' + i, options: ['a', 'b', 'c', 'd'], correct: i % 4, category: 'c', difficulty: 1 + i % 3, source: 's' }));
const S = c => c.repeat(20);
function setup(n = 3) {
  const w = { t: 0, out: {}, saved: null };
  const opts = { questions: Q(n), now: () => w.t, send: (c, m) => (w.out[c] ??= []).push(m), save: s => { w.saved = JSON.stringify(s); } };
  w.opts = opts; w.g = new Game({ gid: 'g1', ...opts });
  w.last = c => w.out[c].filter(m => m.t === 'state').at(-1);
  w.run = (ms, alive = []) => { for (let i = 0; i < ms; i += 250) { w.t += 250; for (const c of alive) w.g.message(c, { t: 'ping', at: 0 }); w.g.tick(); } };
  w.hello = (c, s, name = 'N' + c) => w.g.message(c, { t: 'hello', v: PROTOCOL, secret: S(s), name });
  return w;
}

test('faster right answers earn more, wrong ones nothing', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'b'); w.hello(3, 'c'); w.g.start();
  w.run(8000, [1, 2, 3]);
  w.g.message(1, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 1000 });
  w.g.message(2, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 7000 });
  w.g.message(3, { t: 'answer', round: 1, qn: 0, choice: 1, ms: 500 });
  w.run(250, [1, 2, 3]);
  const [a, b, c] = w.last(1).players;
  assert.equal(w.last(1).phase, 'reveal');
  assert.ok(a.score > b.score && b.score >= 500); assert.equal(c.score, 0);
});

test('the answer never leaves the host before the reveal', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); w.g.message(1, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 10 });
  for (const m of w.out[2]) if (m.t === 'state' && m.phase === 'question') { assert.equal(m.correct, null); assert.equal(m.source, null); assert.ok(!('correct' in (m.q ?? {}))); assert.ok(m.players.every(p => p.gain === null && p.ms === null && p.wrong === null)); }
  assert.ok(!JSON.stringify(w.out).includes(S('a')), 'secrets stay on the host');
});

test('coming back with the same secret keeps score, name and character', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start();
  w.g.message(2, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 0 }); w.g.message(1, { t: 'answer', round: 1, qn: 0, choice: 1, ms: 0 }); w.run(250, [1, 2]);
  const before = w.last(1).players[1];
  w.g.disconnect(2); assert.equal(w.last(1).players[1].on, false);
  w.hello(9, 'b', 'other name');
  const after = w.last(9).players[1];
  assert.equal(after.score, before.score); assert.ok(after.score > 0); assert.equal(after.name, before.name); assert.equal(after.char, before.char);
  assert.equal(w.last(9).players.length, 2); assert.equal(w.last(9).me.id, before.id);
});

test('a second line with the same secret replaces the first, and the late close of the old one does no harm', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'a');
  assert.equal(w.out[1].at(-1).t, 'replaced'); w.g.disconnect(1);
  assert.equal(w.last(2).players[0].on, true);
});

test('an answer given in time counts even if the line was down when the question closed', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); w.run(1000, [1, 2]);
  w.g.disconnect(2); w.g.message(1, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 900 });
  w.run(4000, [1]); assert.equal(w.g.phase, 'question', 'waits a little for the dropped player');
  w.run(3000, [1]); assert.equal(w.g.phase, 'reveal');
  w.hello(5, 'b'); w.g.message(5, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 2000 });
  assert.equal(w.last(5).players[1].score, pointsFor(1, 2000));
  w.g.message(5, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 2000 });
  assert.equal(w.last(5).players[1].score, pointsFor(1, 2000), 'counted once');
});

test('somebody connected cannot answer after seeing the solution', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); w.run(LIMIT + 1500, [1, 2]);
  assert.equal(w.g.phase, 'reveal'); w.g.message(1, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 10 });
  assert.equal(w.last(1).players[0].score, 0);
});

test('pause and a sleeping host phone do not eat the time', () => {
  const w = setup(); w.hello(1, 'a'); w.g.start(); w.run(2000, [1]);
  w.g.pause(); w.t += 60000; w.g.tick(); assert.equal(w.g.elapsed, 2000);
  w.g.resume(); w.run(1000, [1]); assert.equal(w.g.elapsed, 3000);
  w.t += 60000; w.g.tick(); assert.ok(w.g.elapsed <= 4000); assert.equal(w.g.phase, 'question'); assert.equal(w.g.players[0].on, true);
});

test('the host app was killed: the game goes on from the same point', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start();
  w.g.message(1, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 0 }); w.g.message(2, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 0 }); w.run(9250, [1, 2]);
  assert.equal(w.g.qn, 1); const score = w.g.players[1].score;
  w.g = Game.restore(JSON.parse(w.saved), w.opts); assert.equal(w.g.paused, true);
  w.hello(1, 'a'); w.hello(2, 'b'); w.g.resume();
  assert.equal(w.last(2).qn, 1); assert.equal(w.last(2).players[1].score, score); assert.equal(w.last(2).phase, 'question');
});

test('full room, bad input', () => {
  const w = setup(); for (let i = 0; i < 10; i++) w.hello(i, String.fromCharCode(97 + i), 'Άννα');
  assert.equal(new Set(w.g.players.map(p => p.name)).size, 10); assert.equal(new Set(w.g.players.map(p => p.char)).size, 10);
  w.hello(50, 'z'); assert.equal(w.out[50][0].why, 'full');
  w.g.start(); for (const bad of [null, 1, { t: 'answer' }, { t: 'answer', round: 1, qn: 0, choice: 7, ms: 1 }, { t: 'answer', round: 1, qn: 0, choice: 0, ms: 'x' }, { t: 'answer', round: 1, qn: 0, choice: 0, ms: -5 }]) w.g.message(0, bad);
  assert.equal(Object.keys(w.g.answers).length, 0);
});

const all = (w, conns, choice = 0) => { const { round, qn } = w.g; for (const c of conns) w.g.message(c, { t: 'answer', round, qn, choice, ms: c * 1000 }); w.run(250, conns); };

test('the reveal shows how long each player took', () => {
  const w = setup(); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); w.run(3000, [1, 2]); all(w, [1, 2]);
  assert.equal(w.g.phase, 'reveal'); assert.deepEqual(w.last(2).players.map(p => p.ms), [1000, 2000]);
});

test('throws: only in the reveal, one per player, everybody may pick the same target, and they land on the next question', () => {
  const w = setup(5); for (const [i, s] of ['a', 'b', 'c'].entries()) w.hello(i + 1, s);
  const id = i => w.g.players[i - 1].id, thr = (c, to) => w.g.message(c, { t: 'throw', round: w.g.round, qn: w.g.qn, to });
  w.g.start(); thr(1, id(2)); assert.deepEqual(w.g.aims, {}, 'not while the question is open');
  all(w, [1, 2, 3]); assert.equal(w.g.phase, 'reveal');
  thr(1, id(1)); thr(1, 99); assert.deepEqual(w.g.aims, {}, 'not at yourself, not at nobody');
  thr(1, id(2)); thr(1, id(3)); thr(3, id(2));
  assert.deepEqual(w.g.aims, { [id(2)]: [id(1), id(3)] });
  assert.equal(w.last(1).me.aim, id(2)); assert.equal(w.last(1).me.throws, THROWS - 1); assert.equal(w.last(3).me.throws, THROWS - 1);
  assert.ok(w.last(2).players.every(p => !p.hitBy.length), 'the target hears nothing yet');
  w.run(9250, [1, 2, 3]); assert.equal(w.g.phase, 'question');
  assert.deepEqual(w.last(2).players[1].hitBy, [id(1), id(3)]); assert.equal(w.last(2).me.throws, THROWS + 2, 'whoever is hit keeps the thing');
  w.g.disconnect(2); w.hello(8, 'b'); assert.deepEqual(w.last(8).players[1].hitBy, [id(1), id(3)]); assert.equal(w.last(8).me.throws, THROWS + 2, 'coming back does not give another one');
  all(w, [1, 8, 3]); w.run(9250, [1, 8, 3]); assert.deepEqual(w.last(8).players[1].hitBy, [], 'gone with the next question');
});

test('everybody ready: no waiting; one missing: the clock decides', () => {
  const w = setup(3); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); all(w, [1, 2]);
  const ready = c => w.g.message(c, { t: 'ready', round: 1, qn: w.g.qn, phase: w.g.phase });
  ready(1); w.run(2000, [1, 2]); assert.equal(w.g.phase, 'reveal'); ready(2); w.run(250, [1, 2]); assert.equal(w.g.phase, 'question'); assert.equal(w.g.qn, 1);
  assert.deepEqual(w.g.ready, []);
});

test('a break after every third question, never right before the last one, and it survives a restart', () => {
  const w = setup(7); w.hello(1, 'a'); w.g.start(); const seen = [];
  for (let i = 0; i < 400 && w.g.phase !== 'final'; i++) { if (w.g.phase === 'question') all(w, [1]); if (w.g.phase === 'break' && seen.at(-1) !== w.g.qn) { seen.push(w.g.qn); assert.equal(w.last(1).players[0].given, w.g.qn + 1); const r = Game.restore(JSON.parse(w.saved), w.opts); assert.equal(r.paused, true); assert.equal(r.phase, 'break'); } w.run(1000, [1]); }
  assert.deepEqual(seen, [2]); assert.equal(w.g.phase, 'final');
});

test('each phone gets the question in its own language, and the same answer counts', () => {
  const w = setup(1); w.g.deal = () => [{ ...Q(1)[0], text: { el: 'ερώτηση', en: 'question' }, options: { el: ['α', 'β', 'γ', 'δ'], en: ['a', 'b', 'c', 'd'] }, category: { el: 'κ', en: 'c' } }];
  ['el', 'en', undefined].forEach((lang, i) => w.g.message(i + 1, { t: 'hello', v: PROTOCOL, secret: S('abc'[i]), name: 'x' + i, lang })); w.g.start();
  assert.deepEqual([1, 2, 3].map(i => w.last(i).q.text), ['ερώτηση', 'question', 'question']); assert.equal(w.last(1).q.options[3], 'δ');
  all(w, [1, 2, 3], w.g.questions[0].correct); assert.ok(w.last(1).players.every(p => p.gain > 0));
});

test('every neighbour is a character once, and an unknown one gets a free neighbour', () => {
  assert.equal(CHARACTERS.length, 12);
  const w = setup(); w.g.message(1, { t: 'hello', v: PROTOCOL, secret: S('a'), name: 'x', char: '👵' }); assert.ok(CHARACTERS.includes(w.g.players[0].char));
});

/* whole games over a bad line: every player's own record of points must match the host's */
test('30 games with random disconnections: nobody loses a point', async () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let drops = 0, late = 0;
  for (let game = 0; game < 30; game++) {
    let t = 0; const conns = new Map(); let nc = 1;
    const g = new Game({ gid: 'x', questions: Q(10), now: () => t, log: k => { if (k === 'late') late++; }, send: (c, m) => conns.get(c)?.rx.push([t + 20 + rnd() * 60, JSON.stringify(m)]) });
    const realSet = globalThis.setInterval, realTO = globalThis.setTimeout, realCI = globalThis.clearInterval, realCT = globalThis.clearTimeout;
    const jobs = []; let jid = 1;
    globalThis.setInterval = (f, ms) => { jobs.push({ id: jid, f, at: t + ms, every: ms }); return jid++; };
    globalThis.setTimeout = (f, ms) => { jobs.push({ id: jid, f, at: t + ms }); return jid++; };
    globalThis.clearInterval = globalThis.clearTimeout = id => { const i = jobs.findIndex(j => j.id === id); if (i >= 0) jobs.splice(i, 1); };
    try {
      const people = Array.from({ length: 4 }, (_, i) => {
        const me = { net: true, owed: 0, seen: -1, plan: null };
        const open = () => {
          const s = { send(x) { if (this.dead) throw new Error('closed'); c.tx.push([t + 20 + rnd() * 60, x]); }, close() { this.dead = true; if (conns.delete(id)) g.disconnect(id); } };
          const id = nc++, c = { s, me, rx: [], tx: [], born: t };
          if (me.net) { conns.set(id, c); jobs.push({ id: jid++, at: t + 40, f: () => conns.has(id) && s.onopen() }); }
          return s;
        };
        me.c = new Client({ open, urls: ['x'], profile: { secret: S(String(i)), name: 'P' + i }, now: () => t, onState: m => {
          if (m.phase === 'question' && m.qn !== me.seen) { me.seen = m.qn; me.plan = t + 500 + rnd() * 9000; }
        } });
        return me;
      });
      let after = 0;
      for (let i = 0; i < 400000 && after < 600; i++) {
        if (g.phase === 'final') after++;
        t += 25;
        for (const j of [...jobs]) if (j.at <= t && jobs.includes(j)) { if (j.every) j.at += j.every; else jobs.splice(jobs.indexOf(j), 1); j.f(); }
        for (const [id, c] of [...conns]) {
          if (!c.me.net) continue;                       /* the line is dead but nobody has been told */
          while (c.tx[0]?.[0] <= t) g.message(id, JSON.parse(c.tx.shift()[1]));
          while (c.rx[0]?.[0] <= t && !c.s.dead) c.s.onmessage(c.rx.shift()[1]);
        }
        if (g.phase === 'lobby' && g.players.length === 4) g.start();
        for (const m of people) {
          if (m.plan && t >= m.plan) { m.plan = null; const q = m.seen; if (m.c.state?.qn === q && m.c.answer(q % 4)) m.owed++; }
          if (m.net && !after && rnd() < 0.0008) { m.net = false; drops++; m.back = t + 300 + rnd() * 7000; if (rnd() < 0.5) for (const [id, c] of [...conns]) if (c.me === m) { conns.delete(id); g.disconnect(id); c.s.onclose?.(); } }
          if (!m.net && t >= m.back) m.net = true;
        }
        if (i % 10 === 0) g.tick();
      }
      assert.equal(g.phase, 'final');
      people.forEach((m, i) => { const p = g.players.find(p => p.name === 'P' + i); m.lost = m.owed - p.right; });
      const lost = people.reduce((a, m) => a + m.lost, 0);
      globalThis.lostTotal = (globalThis.lostTotal ?? 0) + lost; globalThis.owedTotal = (globalThis.owedTotal ?? 0) + people.reduce((a, m) => a + m.owed, 0);
      people.forEach(m => m.c.stop());
    } finally { Object.assign(globalThis, { setInterval: realSet, setTimeout: realTO, clearInterval: realCI, clearTimeout: realCT }); }
  }
  console.log(`drops ${drops}, answers ${globalThis.owedTotal}, delivered late ${late}, lost ${globalThis.lostTotal}`);
  assert.ok(drops > 50);
  assert.equal(globalThis.lostTotal, 0);
});

/* the vote: cat(n) is a category, and whatever wins becomes the question */
const voting = n => { const w = setup(n); w.asked = []; Object.assign(w.opts, { choices: () => ['A', 'B', 'C', 'D'], pick: (l, i, c) => ({ ...l[i], category: c }), asked: q => w.asked.push(q.category) }); w.g = new Game({ gid: 'g1', ...w.opts }); return w; };
const vote = (w, c, pick) => w.g.message(c, { t: 'vote', round: w.g.round, qn: w.g.qn, pick });
test('the gang votes before the first question and after every three, and the winner is asked', () => {
  const w = voting(10); w.hello(1, 'a'); w.hello(2, 'b'); w.hello(3, 'c'); w.g.start(); const at = [];
  for (let i = 0; i < 2000 && w.g.phase !== 'final'; i++) {
    if (w.g.phase === 'vote' && w.g.vote.won == null) { at.push(w.g.qn + 1); assert.equal(w.last(1).q, null); assert.equal(w.last(1).vote.last, w.g.qn === 8); vote(w, 1, 2); vote(w, 1, 0); vote(w, 2, 1); vote(w, 3, 2); assert.deepEqual(w.last(1).vote.by, { 1: 2, 2: 1, 3: 2 }, 'one vote each'); }
    if (w.g.phase === 'question') for (const c of [1, 2, 3]) w.g.message(c, { t: 'answer', round: 1, qn: w.g.qn, choice: 0, ms: 100 });
    w.run(250, [1, 2, 3]);
  }
  assert.deepEqual(at, [0, 3, 6, 9]); assert.deepEqual(w.asked, ['C', 'c', 'c', 'C', 'c', 'c', 'C', 'c', 'c', 'C']);
});
test('a draw is decided by whoever has the fewest points, silence by luck, and nobody waits for the absent', () => {
  let w = voting(4); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); w.g.players[0].score = 500; vote(w, 1, 0); vote(w, 2, 3); w.run(250, [1, 2]);
  assert.equal(w.g.vote.won, 3); assert.equal(w.last(1).vote.tie, 2); w.run(3000, [1, 2]); assert.equal(w.g.phase, 'question'); assert.equal(w.last(1).q.category, 'D'); assert.equal(w.last(1).vote, null);
  w = voting(4); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); w.run(9750, [1, 2]); assert.equal(w.g.vote.won, null); w.run(500, [1, 2]); assert.ok(w.g.vote.won >= 0);
  w = voting(4); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); w.g.disconnect(2); vote(w, 1, 1); w.run(250, [1]); assert.equal(w.g.vote.won, 1); assert.equal(w.last(1).vote.tie, null);
});
test('a vote survives a pause and a closed app, and bad votes do nothing', () => {
  const w = voting(4); w.hello(1, 'a'); w.hello(2, 'b'); w.g.start(); vote(w, 1, 1);
  for (const bad of [4, -1, '1', null, 1.5]) vote(w, 2, bad); w.g.message(2, { t: 'vote', round: 9, qn: -1, pick: 1 }); assert.deepEqual(w.g.vote.by, { 1: 1 });
  w.g = Game.restore(JSON.parse(w.saved), w.opts); assert.equal(w.g.paused, true); w.hello(1, 'a'); w.hello(2, 'b'); assert.deepEqual(w.last(2).vote.by, { 1: 1 });
  w.run(20000, [1, 2]); assert.equal(w.g.phase, 'vote'); w.g.resume(); vote(w, 2, 1); w.run(3000, [1, 2]); assert.equal(w.last(2).q.category, 'B');
});
