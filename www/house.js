/* Bob's house. It stands there from the first question, and every point takes its owner a little higher up the wall. */
import { G, O, at, c, e, f, flat, hi, ln, p, r, sh, spots, st, tube } from './kit.js';
import { ART, itemOf, person } from './characters.js';
import { t } from './i18n.js';

const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const curtain = (x, y, w, h, col) => f(`M${x} ${y}h${w * .36}q-1 ${h * .5}-${w * .3} ${h}h-${w * .06}zM${x + w} ${y}h-${w * .36}q1 ${h * .5} ${w * .3} ${h}h${w * .06}z`, col) + ln(`M${x + w * .14} ${y}v${h * .7}M${x + w * .86} ${y}v${h * .7}`, '#00000033', .4);
const cat = (x, y, k = 1) => at(x, y, p('M-3 0q-1.500-6 1-7l-.3-3 2 1.500h1.600l2-1.500-.3 3q2.500 1 1 7z', '#ff9f4a', .7) + p('M3 0q4 0 3-4', 'none', 1.5) + ln('M3 0q4 0 3-4', '#ff9f4a', .8) + spots([[-.8, -6], [1.4, -6]], O, .5) + ln('M-2-3h1.500M-2-1.700h2', '#c9682a', .4), 0, k);
const pot = (x, y, col) => ln(`M${x - 1} ${y - 2}q-1-2-2-2.500M${x} ${y - 2}v-3.500M${x + 1} ${y - 2}q1-2 2-2.500`, '#4f9a4a', .7) + spots([[x - 2, y - 4.700], [x, y - 5.800], [x + 2, y - 4.700]], col, 1.1) + spots([[x - 2, y - 4.700], [x, y - 5.800], [x + 2, y - 4.700]], '#ffe27a', .45) + p(`M${x - 2} ${y - 2.500}h4l-.6 3h-2.800z`, '#d98a4a', .6);

/* one window: frame, light, curtains, shutters, sill with something on it */
export const win = (x, y, w, h, o = {}) => (o.shutter ? [x - w * .34, x + w].map(sx => r(sx, y - .4, w * .34, h + .8, .4, o.shutter, .7) + ln(Array.from({ length: 5 }, (_, i) => `M${sx + .8} ${y + 1.2 + i * (h - 1.500) / 4.500}h${w * .34 - 1.600}`).join(''), '#00000040', .5)).join('') : '')
  + r(x, y, w, h, .6, o.lit === false ? '#4a3f7c' : '#ffe08a', .9) + (o.lit === false ? hi(`M${x + 1.500} ${y + h * .55}l${w * .4}-${h * .4}`, .7, .35) : f(`M${x} ${y + h * .55}h${w}v${h * .45}h-${w}z`, '#ffb95a', .5)) + (o.inside ?? '') + (o.curtain ? curtain(x + .4, y + .4, w - .8, h - .8, o.curtain) : '') + (o.open ? '' : p(`M${x + w / 2} ${y}v${h}M${x} ${y + h * .45}h${w}`, 'none', .7)) + r(x, y, w, h, .6, 'none', 1)
  + r(x - 1, y + h, w + 2, 1.700, .4, '#c98f55', .7) + (o.pots ? o.pots.map(([dx, col]) => pot(x + dx, y + h, col)).join('') : '') + (o.cat ? cat(x + w * .55, y + h, .8) : '');

/* x, w: the wall; top, base: from the eaves to the ground; ridge: how far up the roof goes */
export function building({ x, w, top, base, ridge, wins, door, seed = 7, chimney = .74, extra = '' }) {
  const q = rnd(seed), R = x + w, out = [];
  out.push(r(x, top, w, base - top, 0, '#fff1d0', 1.1));
  for (let i = 0; i < w * (base - top) / 95; i++) { const bx = x + 3 + q() * (w - 10), by = top + 4 + q() * (base - top - 8); out.push(flat(`<g fill="#e9cf9f"><rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="3.400" height="1.500" rx=".3"/><rect x="${(bx + 1.800).toFixed(1)}" y="${(by + 1.900).toFixed(1)}" width="3.400" height="1.500" rx=".3"/></g>`)); }
  out.push(sh(`M${R - w * .1} ${top}H${R}V${base}h-${w * .13}q${w * .05}-${(base - top) / 2} ${w * .03}-${base - top}z`, .13), sh(`M${x} ${top}h${w}v2.400q-${w / 2} 1.500-${w} 0z`, .25));
  for (let y = top + 1; y < base - 6; y += 6.400) for (const [sx, d] of [[x, 1], [R, -1]]) out.push(r(d > 0 ? sx - .6 : sx - 2.600, y, 3.200, 2.900, .4, '#d9b98a', .5), r(d > 0 ? sx - .6 : sx - 1.600, y + 3.200, 2.200, 2.900, .4, '#c9a676', .5));
  out.push(r(x - 1, base - 4.500, w + 2, 4.500, .5, '#a9a1b8', .9));
  for (let i = 0; i < w / 5; i++) out.push(ln(`M${x + 2 + i * 5} ${base - 4.200}v2M${x + 4.500 + i * 5} ${base - 2.200}v2`, '#7a7090', .5)); out.push(ln(`M${x - .5} ${base - 2.200}h${w + 1}`, '#7a7090', .5));
  out.push(wins.map(a => win(...a)).join(''));
  if (door) { const [dx, dw, dh] = door; out.push(r(dx - 1.200, base - dh - 1.200, dw + 2.400, dh + 1.200, .8, '#d9b98a', .8), r(dx, base - dh, dw, dh, .6, '#a5563c', .9), r(dx + 1, base - dh + 1.200, dw - 2, dh * .3, .4, '#ffe08a', .6), p(`M${dx + dw / 2} ${base - dh + 1.200}v${dh * .3}`, 'none', .5), r(dx + 1, base - dh * .58, dw - 2, dh * .42, .3, '#8b4430', .6), spots([[dx + dw - 1.600, base - dh * .62]], '#ffcf4a', .8), r(dx - 2, base - 1.200, dw + 4, 2, .4, '#c9c4dc', .8), p(`M${dx - 2.500} ${base - dh - 1.500}h${dw + 5}l-1.500-3.500h-${dw + 2}z`, '#ff5d73', .8), ln(Array.from({ length: 4 }, (_, i) => `M${dx - .5 + i * (dw + 1) / 3} ${base - dh - 1.800}l.3-2.900`).join(''), '#fff', 1), r(dx + dw + 2.500, base - dh * .8, 2.200, 3, .5, '#ffe27a', .7), c(dx - 3.200, base - dh * .7, 1.700, '#3d7edb', .7), ln(`M${dx - 3.600} ${base - dh * .7 - .8}h1l-.7 1.700`, '#fff', .5)); }
  /* roof */
  const L0 = x - 4, R0 = R + 4, up = top - ridge, slope = Math.min(w * .22, up * 1.400), X = (k, y) => { const a = (top - y) / up * slope; return L0 + a + k * (R0 - L0 - 2 * a); };
  const cx = x + w * chimney; out.push(r(cx, ridge - 6, 6, 11, .4, '#c9705a', .9), ln(`M${cx + 1} ${ridge - 3}h2M${cx + 3.500} ${ridge - 1}h2M${cx + .800} ${ridge + 1}h2`, '#8c4434', .6), r(cx - .8, ridge - 7.500, 7.600, 2, .4, '#a9a1b8', .8), `<g class="smoke">${c(cx + 3, ridge - 10, 1.700, '#fff', .5)}${c(cx + 4.500, ridge - 13.500, 2.300, '#fff', .5)}</g>`);
  out.push(p(`M${L0} ${top + 1}L${X(0, ridge)} ${ridge}H${X(1, ridge)}L${R0} ${top + 1}z`, '#d9534f', 1.1));
  const rows = Math.max(2, Math.round(up / 3.200)); for (let i = 0; i < rows; i++) { const y = ridge + (i + 1) * up / rows, n = Math.round((R0 - L0) / 5); let d = ''; for (let j = 0; j < n; j++) { const a = X((j + (i % 2) / 2) / n, y), b = X(Math.min(1, (j + 1 + (i % 2) / 2) / n), y); d += `M${a.toFixed(2)} ${(y - .8).toFixed(2)}Q${((a + b) / 2).toFixed(2)} ${(y + .9).toFixed(2)} ${b.toFixed(2)} ${(y - .8).toFixed(2)}`; } out.push(ln(d, '#9c3532', .7)); }
  out.push(sh(`M${X(.8, ridge)} ${ridge}H${X(1, ridge)}L${R0} ${top + 1}H${X(.76, top)}z`, .2), hi(`M${X(.04, ridge + 1.500)} ${ridge + 1.500}H${X(.42, ridge + 1.500)}`, .7, .5), r(L0 - .5, top + .3, R0 - L0 + 1, 1.900, .9, '#c9c4dc', .8), tube(`M${R + 1} ${top + 2}V${base - 1}`, '#c9c4dc', 1, 1.300));
  return out.join('') + extra;
}

const cloud = (x, y, k) => at(x, y, f('M-9 2q-3-4 2-5 1-5 7-3 4-3 6 1 5 0 4 5-1 3-6 2-6 2-13 0z', '#ffd0b0', .35), 0, k);
let nth = 0;
export const sky = (h, ground, up) => { const id = 'sky' + ++nth, q = rnd(11 + h); return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2166"/><stop offset=".5" stop-color="#8a4576"/><stop offset="1" stop-color="#f9a765"/></linearGradient></defs><rect y="${-up}" width="100" height="${h + up}" fill="url(#${id})" stroke="none"/>
${flat(`<g fill="#fff8ea">${Array.from({ length: 22 }, () => `<circle cx="${(q() * 100).toFixed(1)}" cy="${(-up + q() * (ground + up) * .42).toFixed(1)}" r="${(.18 + q() * .4).toFixed(2)}"/>`).join('')}</g>`)}${c(88, 6 - up * .6, 4.200, '#fff1d0', .8)}${spots([[86.700, 5 - up * .6, 1.300], [89.400, 7.400 - up * .6, .9]], '#e6cf9a', .7)}${cloud(24, 12 - up * .4, 1)}${cloud(67, 19 - up * .4, .8)}
${f(`M-2 ${ground}Q16 ${ground - 24} 40 ${ground - 9}T102 ${ground - 16}V${ground}z`, '#5b3580')}${f(`M-2 ${ground}Q20 ${ground - 10} 48 ${ground - 5}T102 ${ground - 7}V${ground}z`, '#46286b')}${[6, 13, 90, 96].map((x, i) => p(`M${x} ${ground - 3 - i % 2}l-2.600 4.500h5.200zM${x} ${ground - 6 - i % 2}l-2 4h4z`, '#2f2355', .5)).join('')}
${r(-2, ground, 104, h - ground + 2, 0, '#3f6b3a', 1)}${ln(Array.from({ length: 26 }, () => { const x = q() * 100, y = ground + 1.800 + q() * (h - ground - 2.500); return `M${x.toFixed(1)} ${y.toFixed(1)}l-.6-1.300M${x.toFixed(1)} ${y.toFixed(1)}l.7-1.400`; }).join(''), '#6aa256', .5)}${spots(Array.from({ length: 8 }, () => [q() * 100, ground + 1.800 + q() * (h - ground - 2.500)]), '#ffe27a', .55)}`; };
export const backdrop = (h, up, body) => `<svg class="back" viewBox="0 ${-up} 100 ${h + up}" aria-hidden="true"><g stroke="${O}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

/* ---- the climb ---- */
const GROUND = 66, EAVES = 27, H = 72;
const LANES = [
  x => p(`M${x - 2.300} ${GROUND}V${EAVES - 1}M${x + 2.300} ${GROUND}V${EAVES - 1}`, 'none', 1.700) + p(Array.from({ length: 11 }, (_, i) => `M${x - 2.300} ${GROUND - 3 - i * 3.500}h4.600`).join(''), 'none', 1.500) + ln(`M${x - 2.300} ${GROUND}V${EAVES - 1}M${x + 2.300} ${GROUND}V${EAVES - 1}` + Array.from({ length: 11 }, (_, i) => `M${x - 2.300} ${GROUND - 3 - i * 3.500}h4.600`).join(''), '#c98f55', .7),
  x => tube(`M${x} ${EAVES - 1}q1.200 10 0 20t0 19`, '#f4d9a8', 1, 1.200) + Array.from({ length: 6 }, (_, i) => c(x + Math.sin(i * 1.500) * .5, EAVES + 4 + i * 6.200, 1.400, '#e0b27c', .7)).join('') + at(x, GROUND - 1, p('M-1 0l-.8 2.500M0 0v2.700M1 0l.8 2.500', 'none', .7)),
  x => tube(`M${x} ${GROUND}q-3-7 0-13t0-13 0-13`, '#5f8f3a', 1, 1.100) + Array.from({ length: 11 }, (_, i) => at(x + (i % 2 ? 1.500 : -1.500), GROUND - 3 - i * 3.500, p('M0 0q1.500-2.800 4-1.800-.5 3-4 1.800z', i % 3 ? '#7fb84f' : '#5f8f3a', .5), i % 2 ? 0 : 180)).join('') + spots([[x - 2, GROUND - 14], [x + 2.500, GROUND - 28]], '#f29bc0', 1),
  x => tube(`M${x} ${GROUND}V${EAVES}`, '#8fa3b8', 1.800, 1.400) + hi(`M${x - .5} ${GROUND - 2}V${EAVES + 2}`, .4, .8) + [6, 18, 30].map(d => r(x - 2, GROUND - d - 2, 4, 1.700, .4, '#5b6b80', .7)).join('')
];
/* higher for every point, never down again; a perfect game reaches the roof */
export const height = (score, summit) => { const k = Math.min(1, Math.max(0, score / (summit || 1))); return 1 - (1 - k) ** 1.6; };
const laneX = (i, n) => n === 1 ? 50 : (n > 6 ? 7 : 12) + i * (n > 6 ? 86 : 76) / (n - 1);

export function buildHouse(s) {
  const n = s.players.length, xs = s.players.map((_, i) => laneX(i, n)), box = document.createElement('div');
  box.className = 'street climb' + (n > 6 ? ' many' : '');
  const lots = { shutter: '#4d8f9a' };
  box.innerHTML = backdrop(H, 0, sky(H, GROUND, 0) + building({ x: 5, w: 90, top: EAVES, base: GROUND, ridge: 13, seed: 5, chimney: .8, door: [44, 9, 13],
    wins: [[14, 32, 9, 8, { ...lots, curtain: '#f29bc0', pots: [[2, '#ff5d73'], [6.500, '#ffcf4a']] }], [32, 32, 9, 8, { ...lots, lit: false, cat: true }], [59, 32, 9, 8, { ...lots, curtain: '#9fd8ff' }], [77, 32, 9, 8, { ...lots, lit: false, pots: [[2.500, '#fff'], [6.500, '#f29bc0']] }], [14, 49, 9, 8, { ...lots, lit: false, pots: [[4.500, '#ff8a3d']] }], [28, 49, 9, 8, { ...lots, curtain: '#c9e265' }], [63, 49, 9, 8, { ...lots, curtain: '#ffb06a', pots: [[2, '#ff5d73'], [6.500, '#f29bc0']] }], [79, 49, 8, 8, { ...lots, curtain: '#f29bc0' }]] })
    + xs.map((x, i) => LANES[i % LANES.length](x)).join('')) + `<div class="goal">${ART.crown}</div>`;
  s.players.forEach((q, i) => {
    const d = document.createElement('div'); d.className = 'climber'; d.dataset.id = q.id; d.style.setProperty('--x', xs[i]);
    d.innerHTML = `<div class="body"></div><div class="tag"></div><div class="bads"></div>`; d.querySelector('.tag').textContent = q.name; box.append(d);
  });
  box.dataset.who = s.players.map(q => q.id + q.char).join();
  return box;
}

/* called with every new state; the browser does the climbing */
export function updateHouse(box, s, talk = null) {
  const open = s.phase === 'question', now = [...s.players].sort((a, b) => b.score - a.score || a.id - b.id).map(q => q.id);
  const key = `${s.round}/${s.qn}/${s.phase}`, fresh = box.dataset.at !== key; box.dataset.at = key;
  if (fresh) box.querySelectorAll('.bubble,.pass').forEach(x => x.remove());
  for (const q of s.players) {
    const d = box.querySelector(`[data-id="${q.id}"]`), mood = open ? 'idle' : q.gain ? 'happy' : 'sad', h = height(q.score, s.summit); if (!d) continue;
    if (d.dataset.mood !== mood) { d.dataset.mood = mood; d.querySelector('.body').innerHTML = person(q.char, mood, 'up'); }
    d.style.setProperty('--h', h.toFixed(4)); d.classList.toggle('done', open && q.answered); d.classList.toggle('off', !q.on); d.classList.toggle('mine', q.id === s.me.id); d.classList.toggle('lead', q.score > 0 && q.score === Math.max(...s.players.map(x => x.score)));
    if (fresh && !open) { d.classList.remove('up', 'slip'); void d.offsetWidth; d.classList.add(q.gain ? 'up' : 'slip'); }
    const bads = open ? q.hitBy.map(id => itemOf(s.players.find(x => x.id === id)?.char)).join('') : ''; const b = d.querySelector('.bads'); if (b.innerHTML.length !== bads.length || fresh) b.innerHTML = bads;
    if (fresh && talk?.id === q.id) { const b2 = document.createElement('div'), x = +d.style.getPropertyValue('--x'); b2.className = `bubble ${x > 50 ? 'left' : ''} ${h > .5 ? 'under' : ''}`; b2.textContent = talk.text; d.append(b2); }
  }
  if (fresh && !open) {
    const jump = s.players.filter(q => q.gain && s.players.some(z => z.score < q.score && z.score - (z.gain ?? 0) > q.score - q.gain)).sort((a, b) => now.indexOf(a.id) - now.indexOf(b.id))[0];
    if (jump) { const d = document.createElement('div'); d.className = 'pass'; d.textContent = t('Overtaken! {name} moves up to number {n}', { name: jump.name, n: now.indexOf(jump.id) + 1 }); box.append(d); }
  }
}
