/* One player's line to the host. It keeps itself alive: when the line falls it dials again by itself,
   says who it is with the same secret, and sends again an answer that the host has not confirmed. */
import { PROTOCOL } from './engine.js';

const BEAT = 1500, DEAD = 5000, HELLO_WAIT = 4000, RETRY = [300, 700, 1500, 2500];

export class Client {
  /* open(url) returns { send(text), close(), onopen, onmessage, onclose } */
  constructor({ open, urls, profile, onState, onStatus = () => {}, now = () => performance.now(), rediscover = null }) {
    Object.assign(this, { open, urls: [...urls], profile, onState, onStatus, now, rediscover });
    this.tries = 0; this.urlAt = 0; this.pending = []; this.welcomed = false; this.clock = null; this.state = null;
    this.reconnects = -1; this.rtt = null; this.stopped = false;
    this.beat = setInterval(() => this.heartbeat(), BEAT);
    this.dial();
  }

  dial() {
    if (this.stopped) return;
    clearTimeout(this.retry); this.retry = null;
    this.onStatus('connecting');
    const url = this.urls[this.urlAt++ % this.urls.length];
    let s;
    try { s = this.open(url); } catch (e) { return this.again(); }
    this.sock = s; this.welcomed = false; this.dialled = this.heard = this.now();
    s.onopen = () => { if (this.sock === s) this.raw({ t: 'hello', v: PROTOCOL, ...this.profile }); };
    s.onmessage = text => { if (this.sock === s) { let m; try { m = JSON.parse(text); } catch { return; } this.receive(m); } };
    s.onclose = () => { if (this.sock === s) this.lost(); };
  }

  lost() {
    const s = this.sock; this.sock = null; this.welcomed = false;
    if (s) try { s.close(); } catch { /* already gone */ }
    if (!this.stopped) { this.onStatus('lost'); this.again(); }
  }

  again() {
    if (this.stopped || this.retry) return;
    const wait = RETRY[Math.min(this.tries++, RETRY.length - 1)];
    if (this.tries === 3 || this.tries % 8 === 0) this.rediscover?.(urls => { for (const u of urls) if (!this.urls.includes(u)) this.urls.unshift(u); });
    this.retry = setTimeout(() => { this.retry = null; this.dial(); }, wait);
  }

  /* the phone woke up or the Wi-Fi came back: do not wait for the next try */
  nudge() {
    if (this.stopped) return;
    this.tries = 0;
    if (!this.sock) this.dial();
    else if (this.now() - this.heard > BEAT * 2) this.lost();
    else this.heartbeat();
  }

  heartbeat() {
    if (!this.sock || this.stopped) return;
    const t = this.now();
    if (!this.welcomed ? t - this.dialled > HELLO_WAIT : t - this.heard > DEAD) return this.lost();
    if (this.welcomed) this.raw({ t: 'ping', at: t });
  }

  raw(m) { try { this.sock?.send(JSON.stringify(m)); } catch { /* onclose follows */ } }

  receive(m) {
    this.heard = this.now();
    if (m.t === 'pong') { this.rtt = Math.round(this.now() - m.at); return; }
    if (m.t === 'refused' || m.t === 'replaced') { this.stop(); return this.onStatus(m.t, m.why); }
    if (m.t === 'got') { this.pending = this.pending.filter(a => a.round !== m.round || a.qn !== m.qn); return; }
    if (m.t !== 'state') return;
    const back = !this.welcomed;
    if (back) { this.welcomed = true; this.tries = 0; this.urlAt--; this.reconnects++; this.onStatus('on'); }
    this.follow(m);
    this.state = m;
    this.pending = this.pending.filter(a => a.gid === m.gid && a.round === m.round);
    if (back) this.pending.forEach(a => this.sendAnswer(a));
    this.onState(m);
  }

  /* the player's own stopwatch: starts when the question appears on this screen and stands still in a pause */
  follow(m) {
    if (m.phase !== 'question') { if (m.phase !== 'reveal') this.clock = null; return; }
    const t = this.now(), key = `${m.gid}/${m.round}/${m.qn}`;
    if (this.clock?.key !== key) this.clock = { key, sum: m.elapsed > 1500 ? m.elapsed : 0, from: m.paused ? null : t };
    else if (m.paused && this.clock.from != null) { this.clock.sum = Math.min(this.clock.sum + t - this.clock.from, m.elapsed); this.clock.from = null; }
    else if (!m.paused && this.clock.from == null) this.clock.from = t;
    /* the host's phone slept for a while without a word: its clock is the one that counts */
    else if (!m.paused && this.elapsed() > m.elapsed + 1500) { this.clock.sum = m.elapsed; this.clock.from = t; }
  }

  elapsed() { const c = this.clock; return c ? c.sum + (c.from != null ? this.now() - c.from : 0) : 0; }

  answer(choice) {
    const s = this.state;
    if (!s || s.phase !== 'question' || s.paused || s.me.choice != null || this.waiting() || this.elapsed() > s.limit) return false;
    const a = { gid: s.gid, round: s.round, qn: s.qn, choice, ms: Math.round(this.elapsed()) };
    this.pending.push(a);
    this.sendAnswer(a);
    return true;
  }

  /* none of these is kept for later: if the line is down at that moment, the game simply goes on */
  throwAt(to) { const s = this.state; if (s && this.welcomed) this.raw({ t: 'throw', round: s.round, qn: s.qn, to }); }
  pick(topic, on) { const s = this.state; if (s && this.welcomed) this.raw({ t: 'pick', round: s.round, topic, on }); }
  ready() { const s = this.state; if (s && this.welcomed) this.raw({ t: 'ready', round: s.round, qn: s.qn, phase: s.phase }); }

  /* the answer to the question on the screen, if the host has not confirmed it yet */
  waiting() { const s = this.state; return this.pending.find(a => a.gid === s?.gid && a.round === s.round && a.qn === s.qn) ?? null; }

  sendAnswer({ round, qn, choice, ms }) { if (this.welcomed) this.raw({ t: 'answer', round, qn, choice, ms }); }

  stop(bye = false) {
    if (bye) this.raw({ t: 'bye' });
    this.stopped = true; clearInterval(this.beat); clearTimeout(this.retry);
    const s = this.sock; this.sock = null; setTimeout(() => { try { s?.close(); } catch { /* gone */ } }, 50);
  }
}
