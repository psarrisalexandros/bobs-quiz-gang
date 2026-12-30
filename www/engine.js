/* The game itself. It runs on the host's phone only and is the single owner of the score.
   No network and no screen here: messages come in through message(), whole snapshots go out through send().
   Every player always gets a complete snapshot, so somebody who comes back needs nothing but the next one. */

import { CHARACTERS } from './characters.js';

export const PROTOCOL = 6;
export const LIMIT = 15000;          /* time to answer */
const GRACE = 1000;                  /* an answer given at the last moment is still travelling */
const REVEAL = 9000;                 /* solution, times and throws; shorter as soon as everybody says they are ready */
const LEAST = 1200;                  /* nobody taps past a screen by accident */
export const CHOOSE = 25000;         /* before the first question everybody picks categories; the whole game is dealt from those */
export const PICKS = 3;              /* so many for each player, at most */
const CHOSEN = 3000;                 /* what the gang has picked stays on the screen for a moment */
export const THROWS = 2;             /* to begin with; whoever is hit picks the thing up and has one more */
const WAIT_DROPPED = 6000;           /* how long a question waits for somebody whose line just fell */
const SILENT = 6000;                 /* no word for this long = not connected */
const MAX_STEP = 1000;               /* a longer gap between two ticks means the phone was asleep: that time does not count */
export const MAX_PLAYERS = 10;
const BASE = { 1: 500, 2: 750, 3: 1000 };

export { CHARACTERS };

export const pointsFor = (difficulty, ms, limit = LIMIT) => {
  const base = BASE[difficulty] ?? 500;
  return Math.round((base + base / 2 * Math.max(0, 1 - ms / limit)) / 10) * 10;
};

const SHOWS = ['choose', 'reveal'];    /* screens that do not wait once everybody is ready */
const fresh = () => ({ throws: THROWS, thrown: 0, hits: 0, given: 0, time: 0, best: null, oops: null });

/* texts may exist in several languages: { el, en } */
const say = (v, lang) => v?.[lang] ?? v?.en ?? v;

const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);

export class Game {
  /* topics: the categories to pick from at the start; without them the game begins at once.
     questions: a list, or a function that deals a new list for every game from [{ topic, votes }, ...]
     asked(question): it has just appeared on the screens */
  constructor({ gid, questions, send, save = () => {}, log = () => {}, now = () => Date.now(), topics = [], asked = () => {} }) {
    Object.assign(this, { gid, send, save, log, now, topics, asked });
    this.deal = typeof questions === 'function' ? questions : () => questions;
    this.questions = [];
    this.players = [];
    this.phase = 'lobby';
    this.paused = false;
    this.qn = -1;
    this.elapsed = 0;
    this.answers = {};
    this.owed = {};                  /* closed questions that somebody had not answered: { qn: { playerId: returns } } */
    this.aims = {};                  /* chosen during a reveal: { targetId: [throwerId, ...] } */
    this.hits = {};                  /* the same, landing on the question that is open now */
    this.ready = [];
    this.picks = null;               /* { by: { playerId: [index, ...] }, set: [index, ...] once it is settled } */
    this.round = 0;
    this.nextId = 1;
    this.conns = new Map();          /* connection id -> player id */
    this.lastTick = this.now();
  }

  /* ---- connections ---- */
  message(conn, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') return this.hello(conn, m);
    const p = this.byConn(conn);
    if (!p) return;
    p.seen = this.now();
    if (m.t === 'ping') this.send(conn, { t: 'pong', at: m.at });
    if (m.t === 'answer') this.answer(p, m);
    if (m.t === 'throw') this.throwAt(p, m);
    if (m.t === 'ready') this.setReady(p, m);
    if (m.t === 'pick') this.setPick(p, m);
    if (m.t === 'bye') this.drop(p, 'bye');
  }

  hello(conn, m) {
    if (m.v !== PROTOCOL) return this.send(conn, { t: 'refused', why: 'version' });
    const secret = String(m.secret ?? '');
    if (secret.length < 16 || secret.length > 80) return this.send(conn, { t: 'refused', why: 'bad' });
    let p = this.players.find(x => x.secret === secret);
    if (p) {
      if (p.conn != null && p.conn !== conn) { this.send(p.conn, { t: 'replaced' }); this.conns.delete(p.conn); }
      if (!p.on || p.conn !== conn) { p.returns++; p.backAt = this.now(); this.log('return', p.name); }
    } else {
      if (this.players.length >= MAX_PLAYERS) return this.send(conn, { t: 'refused', why: 'full' });
      p = { id: this.nextId++, secret, name: this.freeName(cleanName(m.name) || (m.lang === 'el' ? 'Παίκτης' : 'Player')), char: this.freeChar(m.char), score: 0, right: 0, returns: 0, ...fresh() };
      this.players.push(p);
      this.log('join', p.name);
    }
    p.lang = m.lang === 'el' ? 'el' : 'en';         /* each phone reads the same question in its own language */
    p.conn = conn; p.on = true; p.seen = this.now(); p.droppedAt = null;
    this.conns.set(conn, p.id);
    this.changed();
  }

  disconnect(conn) {
    const p = this.byConn(conn);
    this.conns.delete(conn);
    if (p && p.conn === conn) this.drop(p, 'closed');
  }

  drop(p, why) {
    if (!p.on) return;
    p.on = false; this.conns.delete(p.conn); p.conn = null; p.droppedAt = this.elapsed;
    this.log('drop', `${p.name} (${why})`);
    if (this.phase === 'lobby' && why === 'bye') this.players = this.players.filter(x => x !== p);
    this.changed();
  }

  /* every answer right at once: the top of the house */
  get summit() { return this.questions.reduce((a, q) => a + pointsFor(q.difficulty, 0), 0); }
  byConn(conn) { const id = this.conns.get(conn); return this.players.find(p => p.id === id); }
  freeName(n) { let r = n, i = 2; while (this.players.some(p => p.name === r)) r = `${n.slice(0, 12)} ${i++}`; return r; }
  freeChar(c) {
    const free = CHARACTERS.filter(x => !this.players.some(p => p.char === x));
    return free.includes(c) ? c : free[Math.floor(Math.random() * free.length)] ?? CHARACTERS[0];
  }

  /* ---- the game ---- */
  start() {
    if (this.phase !== 'lobby' && this.phase !== 'final') return;
    for (const p of this.players) Object.assign(p, { score: 0, right: 0 }, fresh());
    this.qn = -1; this.owed = {}; this.aims = {}; this.answers = {}; this.round++;
    if (!this.topics.length) { this.questions = this.deal([]); return this.nextQuestion(); }
    this.questions = []; this.picks = { by: {}, set: null };
    this.phase = 'choose'; this.elapsed = 0; this.ready = []; this.lastTick = this.now();
    this.changed();
  }

  /* one tap on a category: in or out */
  setPick(p, m) {
    if (this.phase !== 'choose' || this.picks.set || m.round !== this.round || !Number.isInteger(m.topic) || !this.topics[m.topic] || this.ready.includes(p.id)) return;
    const mine = (this.picks.by[p.id] ?? []).filter(i => i !== m.topic);
    if (m.on) { if (mine.length >= PICKS) return; mine.push(m.topic); }
    this.picks.by[p.id] = mine;
    this.changed();
  }

  /* everything that somebody picked is in; if nobody picked anything, everything is */
  settle() {
    const votes = this.topics.map((_, i) => Object.values(this.picks.by).filter(x => x.includes(i)).length), any = votes.some(Boolean);
    this.picks.set = votes.flatMap((n, i) => n || !any ? [i] : []);
    this.questions = this.deal(this.picks.set.map(i => ({ topic: this.topics[i], votes: votes[i] })));
    this.elapsed = 0; this.changed();
  }

  nextQuestion() {
    this.picks = null;
    this.answers = {}; this.elapsed = 0; this.ready = [];
    this.hits = this.aims; this.aims = {};
    for (const id in this.hits) { const p = this.players.find(x => x.id === +id); if (p) { const n = this.hits[id].length; p.hits += n; p.throws += n; } }
    for (const p of this.players) if (p.droppedAt != null) p.droppedAt = -WAIT_DROPPED;
    this.qn++;
    this.phase = this.qn < this.questions.length ? 'question' : 'final';
    this.lastTick = this.now();
    if (this.phase === 'question') this.asked(this.questions[this.qn]);
    this.changed();
  }

  answer(p, m) {
    const q = this.questions[m.qn];
    if (!q || m.round !== this.round || !Number.isInteger(m.choice) || m.choice < 0 || m.choice >= say(q.options).length) return;
    let ms = Number(m.ms);
    if (!Number.isFinite(ms) || ms < 0) return;
    this.send(p.conn, { t: 'got', round: m.round, qn: m.qn });         /* decided, one way or the other: no need to send it again */
    const now = m.qn === this.qn && this.phase === 'question';
    if (now) {
      if (this.answers[p.id]) return;
      /* the phone says how long its player took; it can never be more than the host's own clock allows */
      ms = Math.min(ms, this.elapsed + 250);
    } else {
      /* the line fell around the time the player answered, and has come back since: an answer given in time still counts */
      const owed = this.owed[m.qn]?.[p.id];
      if (owed == null || p.returns <= owed) return;
      delete this.owed[m.qn][p.id];
    }
    if (ms > LIMIT) return;
    const right = m.choice === q.correct, a = { choice: m.choice, ms: Math.round(ms), gain: right ? pointsFor(q.difficulty, ms) : 0, right };
    if (m.qn === this.qn) this.answers[p.id] = a;
    if (!now) { this.credit(p, a); this.log('late', p.name); }
    this.changed();
  }

  credit(p, a = this.answers[p.id]) {
    if (!a) return;
    p.given++; p.time += a.ms;
    if (a.right) { p.score += a.gain; p.right++; p.best = Math.min(p.best ?? Infinity, a.ms); }
    else p.oops = Math.min(p.oops ?? Infinity, a.ms);
  }

  /* one throw per player for each question; everybody may pick the same target */
  throwAt(p, m) {
    if (this.phase !== 'reveal' || m.round !== this.round || m.qn !== this.qn || this.qn + 1 >= this.questions.length) return;
    if (p.throws < 1 || m.to === p.id || !this.players.some(x => x.id === m.to && x.on)) return;
    if (this.aimOf(p) != null) return;
    (this.aims[m.to] ??= []).push(p.id); p.throws--; p.thrown++;
    this.log('throw', `${p.name} (${p.char})`);
    this.changed();
  }

  setReady(p, m) {
    if (m.round !== this.round || m.qn !== this.qn || m.phase !== this.phase || !SHOWS.includes(this.phase) || this.ready.includes(p.id)) return;
    if (this.phase === 'choose' && (this.picks.set || !this.picks.by[p.id]?.length)) return;
    this.ready.push(p.id);
    this.changed();
  }

  get runs() { return this.phase === 'question' || SHOWS.includes(this.phase); }

  tick() {
    const t = this.now(), step = Math.min(Math.max(0, t - this.lastTick), MAX_STEP);
    const slept = t - this.lastTick > 3000;
    this.lastTick = t;
    if (slept) for (const p of this.players) if (p.on) p.seen = t;      /* it was us who went quiet, not them */
    for (const p of [...this.players]) if (p.on && t - p.seen > SILENT) this.drop(p, 'silent');
    if (this.paused || !this.runs) return;
    this.elapsed += step;
    if (this.phase === 'question') {
      const waiting = this.players.some(p => !this.answers[p.id] && (p.on || this.elapsed - p.droppedAt < WAIT_DROPPED));
      if (this.elapsed >= LIMIT + GRACE || (!waiting && this.players.length)) this.reveal();
    } else {
      const on = this.players.filter(p => p.on), all = on.length && on.every(p => this.ready.includes(p.id));
      if (this.phase === 'reveal') { if (this.elapsed >= REVEAL || (all && this.elapsed >= LEAST)) this.nextQuestion(); }
      else if (this.picks.set) { if (this.elapsed >= CHOSEN) this.nextQuestion(); }
      else if (all || this.elapsed >= CHOOSE) this.settle();
    }
  }

  reveal() {
    this.phase = 'reveal'; this.elapsed = 0; this.ready = [];
    /* somebody who came back a moment ago may have an answer on its way right now */
    const t = this.now(), just = p => t - (p.backAt ?? -1e9) < 3000 ? 1 : 0;
    this.owed[this.qn] = Object.fromEntries(this.players.filter(p => !this.answers[p.id]).map(p => [p.id, p.returns - just(p)]));
    for (const p of this.players) this.credit(p);
    this.changed();
  }

  pause() { if (!this.paused) { this.paused = true; this.log('pause', ''); this.changed(); } }
  resume() { if (this.paused) { this.paused = false; this.lastTick = this.now(); this.log('resume', ''); this.changed(); } }

  /* ---- what goes out ---- */
  snapshot(p) {
    const q = this.questions[this.qn], open = this.phase === 'question', shown = this.phase === 'reveal';
    return {
      t: 'state', gid: this.gid, phase: this.phase, paused: this.paused, round: this.round, qn: this.qn, total: this.questions.length,
      elapsed: Math.round(this.elapsed), limit: LIMIT, summit: this.summit,
      q: q && (open || shown) ? { text: say(q.text, p.lang), options: say(q.options, p.lang), category: say(q.category, p.lang), difficulty: q.difficulty } : null,
choose: this.phase === 'choose' ? { on: this.topics.map(c => ({ key: say(c), name: say(c, p.lang) })), ...this.picks } : null,
      correct: shown ? q.correct : null,
      source: shown ? q.source : null,
      me: { id: p.id, choice: this.answers[p.id]?.choice ?? null, ms: this.answers[p.id]?.ms ?? null, throws: p.throws, ready: this.ready.includes(p.id), aim: shown ? this.aimOf(p) : null },
      players: this.players.map(x => ({
        id: x.id, name: x.name, char: x.char, score: x.score, right: x.right, on: x.on, returns: x.returns,
        answered: !!this.answers[x.id], gain: shown ? this.answers[x.id]?.gain ?? 0 : null,
        ms: shown ? this.answers[x.id]?.ms ?? null : null, wrong: shown ? this.answers[x.id]?.right === false : null,
        hitBy: open || shown ? this.hits[x.id] ?? [] : [], ready: this.ready.includes(x.id),
        ...(this.phase === 'final' ? { given: x.given, avg: x.given ? Math.round(x.time / x.given) : null, best: x.best, oops: x.oops, hits: x.hits, thrown: x.thrown } : {})
      }))
    };
  }

  aimOf(p) { const t = Object.keys(this.aims).find(k => this.aims[k].includes(p.id)); return t == null ? null : +t; }

  changed() {
    for (const p of this.players) if (p.on) this.send(p.conn, this.snapshot(p));
    this.save(this.serialize());
  }

  serialize() {
    const { gid, phase, qn, elapsed, answers, owed, aims, hits, picks, round, nextId, questions } = this;
    return { v: PROTOCOL, gid, questions, phase, qn, elapsed, answers, owed, aims, hits, picks, round, nextId, players: this.players.map(({ conn, on, seen, ...p }) => p) };
  }

  /* after the host's app was closed completely: everybody is away, the score is as it was, the clock stands still */
  static restore(saved, opts) {
    const g = new Game({ ...opts, gid: saved.gid });
    const { phase, qn, elapsed, answers, owed, aims, hits, picks, round, nextId, questions } = saved;
    Object.assign(g, { questions, phase, qn, elapsed, answers, owed, aims, hits, picks, round, nextId }); g.paused = g.runs;
    g.players = saved.players.map(p => ({ ...p, on: false, conn: null, seen: 0, droppedAt: p.droppedAt ?? elapsed }));
    return g;
  }
}
