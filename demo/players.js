/* The browser demo: stands where the phone's network stands, with three made-up players on the other side. */
import { QUESTIONS } from '../www/questions.js';
const listeners = [], emit = (kind, conn, m) => listeners.forEach(f => f({ kind, conn, text: m && JSON.stringify(m) }));
const people = [
  { id: 1, name: 'Μαρία', char: '👵', skill: 0.75, pace: 4500 },
  { id: 2, name: 'Νίκος', char: '🐶', skill: 0.6, pace: 3000 },
  { id: 3, name: 'Ελένη', char: '👽', skill: 0.85, pace: 6500 }
];
let open = false; const beats = [];
const hello = p => { p.on = true; emit('message', p.id, { t: 'hello', v: 1, secret: `demo-player-${p.id}-0000`, name: p.name, char: p.char }); };
window.__demo = true;
window.__lan = {
  addListener: (k, f) => { if (k === 'lan') listeners.push(f); },
  host: async () => {
    open = true; people.forEach((p, i) => { p.seen = null; setTimeout(() => open && hello(p), 900 + i * 900); });
    beats.push(setInterval(() => people.forEach(p => p.on && emit('message', p.id, { t: 'ping', at: 0 })), 1500));
    return { port: 47800, addresses: ['demo'] };
  },
  unhost: async () => { open = false; people.forEach(p => { p.on = false; }); beats.splice(0).forEach(clearInterval); },
  addresses: async () => ({ addresses: ['demo'] }), browse: async () => {}, stopBrowse: async () => {}, close: async () => {}, connect: async () => { throw new Error('demo'); },
  send: async ({ conn, text }) => {
    const p = people.find(x => x.id === conn), s = JSON.parse(text), key = `${s.round}/${s.qn}`;
    if (!p?.on || s.t !== 'state' || s.phase !== 'question' || s.paused || p.seen === key) return;
    p.seen = key;
    /* one of them loses the line now and then, and comes back by itself */
    if (s.qn % 4 === 2 && p.id === 1 + (s.qn >> 2) % 3) { setTimeout(() => { p.on = false; emit('close', p.id); setTimeout(() => open && hello(p), 4500); }, 700); }
    const ms = Math.round(p.pace * (0.5 + Math.random())), right = QUESTIONS[s.qn].correct;
    const choice = Math.random() < p.skill ? right : (right + 1 + Math.floor(Math.random() * 3)) % 4;
    const give = () => { if (!open) return; if (p.on) emit('message', p.id, { t: 'answer', round: s.round, qn: s.qn, choice, ms }); else setTimeout(give, 500); };
    setTimeout(give, ms);
  }
};
