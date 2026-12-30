/* The browser demo: stands where the phone's network stands, with three made-up players on the other side. */
import { CHARACTERS } from '../www/characters.js';
import { phoneLang } from '../www/i18n.js';
import { PROTOCOL } from '../www/engine.js';
const listeners = [], emit = (kind, conn, m) => listeners.forEach(f => f({ kind, conn, text: m && JSON.stringify(m) }));
const people = [
  { id: 1, skill: 0.75, pace: 4500 },
  { id: 2, skill: 0.6, pace: 3000 },
  { id: 3, skill: 0.85, pace: 6500 }
];
const deal = () => { const taken = JSON.parse(localStorage.getItem('profile') ?? '{}').char, c = CHARACTERS.filter(x => x !== taken).sort(() => Math.random() - 0.5); people.forEach((p, i) => { p.char = c[i]; }); };
const NAMES = { el: ['Κατερίνα', 'Γιώργος', 'Θανάσης'], en: ['Kate', 'George', 'Danny'] };
let open = false; const beats = [];
const hello = p => { p.on = true; emit('message', p.id, { t: 'hello', v: PROTOCOL, secret: `demo-player-${p.id}-0000`, name: p.name, char: p.char, lang: p.lang }); };
window.__demo = true;
window.__lan = {
  addListener: (k, f) => { if (k === 'lan') listeners.push(f); },
  host: async () => {
    open = true; let l = phoneLang(); try { l = JSON.parse(localStorage.getItem('profile')).lang ?? l; } catch { /* first time */ } people.forEach((p, i) => { p.lang = l; p.name = (NAMES[l] ?? NAMES.en)[i]; }); try { deal(); } catch { people.forEach((p, i) => { p.char = CHARACTERS[i]; }); }
    people.forEach((p, i) => { p.seen = null; setTimeout(() => open && hello(p), 900 + i * 900); });
    beats.push(setInterval(() => people.forEach(p => p.on && emit('message', p.id, { t: 'ping', at: 0 })), 1500));
    return { port: 47800, addresses: ['demo'] };
  },
  unhost: async () => { open = false; people.forEach(p => { p.on = false; }); beats.splice(0).forEach(clearInterval); },
  addresses: async () => ({ addresses: ['demo'] }), browse: async () => {}, stopBrowse: async () => {}, close: async () => {}, connect: async () => { throw new Error('demo'); },
  send: async ({ conn, text }) => {
    const p = people.find(x => x.id === conn), s = JSON.parse(text), key = `${s.round}/${s.qn}`;
    if (!p?.on || s.t !== 'state' || s.paused) return;
    if (s.phase === 'choose') {
      const show = `${s.round}/choose`; if (p.show === show) return; p.show = show;
      const say = m => open && p.on && emit('message', p.id, { round: s.round, ...m }), mine = s.choose.on.map((_, i) => i).sort(() => Math.random() - 0.5).slice(0, p.id === 1 ? 2 : 1);
      mine.forEach((topic, i) => setTimeout(say, 1500 + p.id * 700 + i * 1300, { t: 'pick', topic, on: true }));
      setTimeout(say, 5500 + p.id * 500, { t: 'ready', qn: s.qn, phase: 'choose' });
      return;
    }
    /* between questions they throw, mostly at the real player, and then say they are ready */
    if (s.phase === 'reveal') {
      const show = `${s.round}/${s.qn}/${s.phase}`; if (p.show === show) return; p.show = show;
      const say = m => open && p.on && emit('message', p.id, { round: s.round, qn: s.qn, ...m });
      const human = s.players[0].id, others = s.players.filter(x => x.id !== s.me.id && x.id !== human), first = (s.qn === 0 && p.id === 2) || (s.qn === 1 && p.id !== 2);
      if ((first || Math.random() < 0.4)) setTimeout(say, first ? 400 + p.id * 250 : 1200 + Math.random() * 2500, { t: 'throw', to: first || Math.random() < 0.6 ? human : others[Math.floor(Math.random() * others.length)].id });
      setTimeout(say, 4200 + Math.random() * 1500, { t: 'ready', phase: s.phase });
      return;
    }
    if (s.phase !== 'question' || p.seen === key) return;
    p.seen = key;
    /* one of them loses the line now and then, and comes back by itself */
    if (s.qn % 4 === 2 && p.id === 1 + (s.qn >> 2) % 3) { setTimeout(() => { p.on = false; emit('close', p.id); setTimeout(() => open && hello(p), 4500); }, 700); }
    const ms = Math.round(p.pace * (0.5 + Math.random())), right = window.__quiz.game.questions[s.qn].correct;
    const choice = Math.random() < p.skill ? right : (right + 1 + Math.floor(Math.random() * 3)) % 4;
    const give = () => { if (!open) return; if (p.on) emit('message', p.id, { t: 'answer', round: s.round, qn: s.qn, choice, ms }); else setTimeout(give, 500); };
    setTimeout(give, ms);
  }
};
