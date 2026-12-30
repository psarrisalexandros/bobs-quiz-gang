/* The street in front of Bob's house: the party for the winner. It is built once. */
import { O, at, ln, p, r } from './kit.js';
import { ART, PEOPLE, person, portrait } from './characters.js';
import { backdrop, building, sky } from './house.js';
import { secs, t } from './i18n.js';

const el = (cls, html = '', kids = []) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.append(...kids); return e; };
const txt = (cls, t) => { const e = document.createElement('div'); e.className = cls; e.textContent = t; return e; };

/* small prizes from what really happened in this game. Pure: every phone reaches the same answer */
export function awards(players) {
  const min = (f, ok = () => true) => players.filter(x => f(x) != null && ok(x)).sort((a, b) => f(a) - f(b) || a.id - b.id)[0], out = [];
  const slow = min(x => x.avg == null ? null : -x.avg, x => x.given > 1);
  if (slow && players.length > 1) out.push({ p: slow, art: 'snail', title: t('The Golden Snail'), text: t('Average time {s}. The snail asked if everything is all right.', { s: secs(slow.avg) }) });
  const oops = min(x => x.oops);
  if (oops) out.push({ p: oops, art: 'buzzer', title: t('The Itchy Finger'), text: t('Answered in {s}. Wrong, but in {s}!', { s: secs(oops.oops) }) });
  const hit = min(x => -x.hits, x => x.hits > 0);
  if (hit) out.push({ p: hit, art: 'helmet', title: t('The Neighbourhood Magnet'), text: hit.hits === 1 ? t('Hit once. The helmet is in the post.') : t('Hit {n} times. Somebody bring a helmet.', { n: hit.hits }) });
  const fast = min(x => x.best);
  if (fast) out.push({ p: fast, art: 'bolt', title: t('The Lightning Bolt'), text: t('Right answer in {s}. We are testing for doping.', { s: secs(fast.best) }) });
  const arm = min(x => -x.thrown, x => x.thrown > 1);
  if (arm) out.push({ p: arm, art: 'star', title: t('The Golden Arm'), text: t('Threw things {n} times. The neighbours locked up their furniture.', { n: arm.thrown }) });
  return out;
}
const card = a => { const e = el('award', portrait(a.p.char, a.art === 'bolt' || a.art === 'star' ? 'smug' : 'sad')), t = el('', '', [txt('gold', a.title), txt('who', a.p.name), txt('dim', a.text)]); e.append(t, el('prize', ART[a.art])); return e; };

/* ---- the winner ---- */
const tower = () => backdrop(100, 14, sky(100, 90, 14) + building({ x: 20, w: 60, top: 42, base: 90, ridge: 27, seed: 9, chimney: .08, door: [31, 11, 17],
  wins: [[27, 48, 19, 17, { open: true, shutter: '#4d8f9a', curtain: '#9fd8ff' }], [55, 66, 18, 17, { open: true, shutter: '#4d8f9a', curtain: '#f29bc0' }], [57, 49, 13, 10, { lit: false, cat: true, pots: [[2.500, '#ff5d73']] }]] })
  + `<g transform="translate(83 90) rotate(-7)">${p('M-3.500 0V-61M3.500 0V-61', 'none', 2.200)}${p(Array.from({ length: 11 }, (_, i) => `M-3.500 ${-4 - i * 5.300}h7`).join(''), 'none', 1.900)}${ln('M-3.500 0V-61M3.500 0V-61' + Array.from({ length: 11 }, (_, i) => `M-3.500 ${-4 - i * 5.300}h7`).join(''), '#c98f55', .9)}</g>`);

export function finalScene(s, ranked, mine) {
  const top = ranked.filter(p => p.score === ranked[0].score), rest = ranked.filter(p => !top.includes(p)), won = top.some(p => p.id === mine);
  const kids = [el('rays')];
  top.slice(0, 3).forEach((p, i, a) => { const w = el('winner', `<span class="hop">${person(p.char, 'happy', 'up')}<span class="crown">${ART.crown}</span></span>`); w.style.setProperty('--x', 50 + (i - (a.length - 1) / 2) * 17); kids.push(w); });
  const seat = (p, cls, place) => { const b = el('seat ' + cls, portrait(p.char, place === 2 ? 'smug' : 'sad')); const t = txt('tag', `${place}. ${p.name}`); b.append(t); return b; };
  if (rest[0]) kids.push(seat(rest[0], 'second', top.length + 1));
  if (rest[1]) kids.push(seat(rest[1], 'third', top.length + 2));
  rest.slice(2, 7).forEach((p, i) => { const f = el('fan', person(p.char, 'happy', 'up')); f.style.setProperty('--x', 8 + i * 15); f.style.setProperty('--i', i); kids.push(f); });
  kids.push(el('zfan', person('zombie', 'idle', 'up') + `<svg class="flag" viewBox="0 0 60 50"><g stroke="${O}" stroke-width="3" stroke-linejoin="round"><path d="M8 48V4"/><path d="M8 5h46l-9 12 9 12H8z" fill="#ffcf4a"/><path d="M24 25l1.500-6-4.500-4 6-.5L29 9l2.500 5.500 6 .5-4.500 4 1.500 6-5.500-3z" fill="#ff5d73" stroke-width="1.600"/></g></svg>`));
  const sheet = el('confetti');
  const hue = ['#ffcf4a', '#ff5d73', '#9fd8ff', '#c9e265', '#f29bc0', '#fff'];
  for (let i = 0; i < 46; i++) { const b = document.createElement('i'); b.style.cssText = `left:${(i * 37) % 100}%;background:${hue[i % 6]};animation-delay:${2600 + (i * 211) % 3200}ms;animation-duration:${2400 + (i * 97) % 1800}ms;${i % 3 ? '' : 'border-radius:50%'}`; sheet.append(b); }
  for (let i = 0; i < 6; i++) { const b = el('burst'); b.style.cssText = `left:${[16, 82, 50, 28, 72, 90][i]}%;top:${[16, 12, 7, 26, 24, 32][i]}%;--w:${2700 + i * 620}ms`; for (let j = 0; j < 12; j++) { const q = document.createElement('i'); q.style.cssText = `--a:${j * 30}deg;background:${hue[(i + j % 2) % 6]}`; b.append(q); } sheet.append(b); }
  const names = top.map(p => p.name).join(t(' and '));
  const box = el('scene final' + (won ? ' won' : ''), '', [
    el('trophy', ART.cup, [el('', '', [txt('gold', won && top.length === 1 ? t('You won!') : top.length > 1 ? t('A tie at the top!') : t('First place goes to the roof')), txt('champ' + (top.length > 1 ? ' many' : ''), names)])]),
    el('street party', tower(), [...kids, sheet]),
    txt('dim center', won ? t('You win the right to show off until the next game.') : t('Prize: a licence to show off until the next game. {name}: “{line}”', { name: top[0].name, line: t(PEOPLE[top[0].char].win[0]) }))
  ]);
  const list = awards(s.players);
  if (list.length) box.append(el('awards', '', list.slice(0, 4).map(card)));
  return box;
}
