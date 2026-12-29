/* The game itself. It runs on the host's phone only and is the single owner of the score.
   No network and no screen here: messages come in through message(), whole snapshots go out through send().
   Every player always gets a complete snapshot, so somebody who comes back needs nothing but the next one. */

export const PROTOCOL = 1;
export const LIMIT = 15000;          /* time to answer */
const GRACE = 1000;                  /* an answer given at the last moment is still travelling */
const REVEAL = 6000;
const WAIT_DROPPED = 6000;           /* how long a question waits for somebody whose line just fell */
const SILENT = 6000;                 /* no word for this long = not connected */
const MAX_STEP = 1000;               /* a longer gap between two ticks means the phone was asleep: that time does not count */
export const MAX_PLAYERS = 10;
const BASE = { 1: 500, 2: 750, 3: 1000 };

export const CHARACTERS = ['👵', '🐶', '👮', '🧟', '🐊', '🦛', '👽', '🤖', '🧙', '🐔'];

export const pointsFor = (difficulty, ms, limit = LIMIT) => {
  const base = BASE[difficulty] ?? 500;
  return Math.round((base + base / 2 * Math.max(0, 1 - ms / limit)) / 10) * 10;
};

const cleanName = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);

export class Game {
  constructor({ gid, questions, send, save = () => {}, log = () => {}, now = () => Date.now() }) {
    Object.assign(this, { gid, questions, send, save, log, now });
    this.players = [];
    this.phase = 'lobby';
    this.paused = false;
    this.qn = -1;
    this.elapsed = 0;
    this.answers = {};
    this.owed = {};                  /* closed questions that somebody had not answered: { qn: { playerId: returns } } */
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
      p = { id: this.nextId++, secret, name: this.freeName(cleanName(m.name) || 'Παίκτης'), char: this.freeChar(m.char), score: 0, right: 0, returns: 0 };
      this.players.push(p);
      this.log('join', p.name);
    }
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

  byConn(conn) { const id = this.conns.get(conn); return this.players.find(p => p.id === id); }
  freeName(n) { let r = n, i = 2; while (this.players.some(p => p.name === r)) r = `${n.slice(0, 12)} ${i++}`; return r; }
  freeChar(c) {
    const free = CHARACTERS.filter(x => !this.players.some(p => p.char === x));
    return free.includes(c) ? c : free[0] ?? '🙂';
  }

  /* ---- the game ---- */
  start() {
    if (this.phase !== 'lobby' && this.phase !== 'final') return;
    for (const p of this.players) { p.score = 0; p.right = 0; }
    this.qn = -1; this.owed = {}; this.round++;
    this.nextQuestion();
  }

  nextQuestion() {
    this.answers = {}; this.elapsed = 0;
    for (const p of this.players) if (p.droppedAt != null) p.droppedAt = -WAIT_DROPPED;
    this.qn++;
    this.phase = this.qn < this.questions.length ? 'question' : 'final';
    this.lastTick = this.now();
    this.changed();
  }

  answer(p, m) {
    const q = this.questions[m.qn];
    if (!q || m.round !== this.round || !Number.isInteger(m.choice) || m.choice < 0 || m.choice >= q.options.length) return;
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

  credit(p, a = this.answers[p.id]) { if (a?.right) { p.score += a.gain; p.right++; } }

  tick() {
    const t = this.now(), step = Math.min(Math.max(0, t - this.lastTick), MAX_STEP);
    const slept = t - this.lastTick > 3000;
    this.lastTick = t;
    if (slept) for (const p of this.players) if (p.on) p.seen = t;      /* it was us who went quiet, not them */
    for (const p of [...this.players]) if (p.on && t - p.seen > SILENT) this.drop(p, 'silent');
    if (this.paused || (this.phase !== 'question' && this.phase !== 'reveal')) return;
    this.elapsed += step;
    if (this.phase === 'question') {
      const waiting = this.players.some(p => !this.answers[p.id] && (p.on || this.elapsed - p.droppedAt < WAIT_DROPPED));
      if (this.elapsed >= LIMIT + GRACE || (!waiting && this.players.length)) this.reveal();
    } else if (this.elapsed >= REVEAL) this.nextQuestion();
  }

  reveal() {
    this.phase = 'reveal'; this.elapsed = 0;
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
      elapsed: Math.round(this.elapsed), limit: LIMIT,
      q: q && (open || shown) ? { text: q.text, options: q.options, category: q.category, difficulty: q.difficulty } : null,
      correct: shown ? q.correct : null,
      source: shown ? q.source : null,
      me: { id: p.id, choice: this.answers[p.id]?.choice ?? null },
      players: this.players.map(x => ({
        id: x.id, name: x.name, char: x.char, score: x.score, right: x.right, on: x.on, returns: x.returns,
        answered: !!this.answers[x.id], gain: shown ? this.answers[x.id]?.gain ?? 0 : null
      }))
    };
  }

  changed() {
    for (const p of this.players) if (p.on) this.send(p.conn, this.snapshot(p));
    this.save(this.serialize());
  }

  serialize() {
    const { gid, phase, qn, elapsed, answers, owed, round, nextId } = this;
    return { v: PROTOCOL, gid, phase, qn, elapsed, answers, owed, round, nextId, players: this.players.map(({ conn, on, seen, ...p }) => p) };
  }

  /* after the host's app was closed completely: everybody is away, the score is as it was, the clock stands still */
  static restore(saved, opts) {
    const g = new Game({ ...opts, gid: saved.gid });
    const { phase, qn, elapsed, answers, owed, round, nextId } = saved;
    Object.assign(g, { phase, qn, elapsed, answers, owed, round, nextId, paused: phase === 'question' || phase === 'reveal' });
    g.players = saved.players.map(p => ({ ...p, on: false, conn: null, seen: 0, droppedAt: p.droppedAt ?? elapsed }));
    return g;
  }
}
