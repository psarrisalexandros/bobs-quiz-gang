/* The race to the prize: a plain wall with ten numbered floors, a finish line and the cup on top.
   Everybody goes up on something different, and only the part already climbed is drawn, so each lane also reads as a bar. */
import { ART, itemOf, person } from './characters.js';
import { O, at, c, e, f, flat, hi, ln, p, r, sh, spots, tube } from './kit.js';
import { t } from './i18n.js';

const FLOORS = 10, ZONE = 43, H = 81, AXIS = 12;
/* the cup waits at 70% of a perfect game, which takes about eight good answers; whoever does better takes it along, so only the first can stand beside it */
export const topScore = s => Math.max(1, s.summit * .7, ...s.players.map(q => q.score));
export const height = (score, top) => Math.min(1, Math.max(0, score / top));
const floorOf = h => Math.floor(h * FLOORS + 1e-6);

const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const art = (box, s, cls = '', keep = 'xMidYMax meet') => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="${keep}" aria-hidden="true"><g stroke="${O}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.400">${s}</g></svg>`;
/* grow: uncovered from the ground up, 20 wide and L tall. stretch: pulled open like the real thing, 20 x 100 */
const grow = (L, s) => art(`0 0 20 ${L}`, s, 'clip');
const stretch = (d, col, w) => `<svg class="pull" viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${O}" stroke-width="${w + 4}" vector-effect="non-scaling-stroke"/><path d="${d}" stroke="${col}" stroke-width="${w}" vector-effect="non-scaling-stroke"/></g></svg>`;
const under = s => art('0 0 30 14', s, 'plate'), foot = s => art('0 0 30 20', s, 'foot');
const deck = (col, light) => under(r(1.500, 1.500, 27, 6, 2, col, 2.2) + hi('M4 3.500h20', 1.2, .6) + flat(each(4, i => `<path d="M${5 + i * 6} 7l2-5h2.500l-2 5z" fill="${light}"/>`)));

const RIDES = [
  { /* ladder */
    pole: L => { const d = `M4 ${L}V0M16 ${L}V0`, rungs = each(Math.floor(L / 7), i => `M4 ${L - 5 - i * 7}h12`); return grow(L, p(d + rungs, 'none', 4.6) + ln(rungs, '#d99a5b', 2.2) + ln(d, '#b9743a', 2.4) + ln(`M3.400 ${L}V0M15.400 ${L}V0`, '#f0c28a', .7)); }, plate: under(p('M4 4h22', 'none', 5) + ln('M4 4h22', '#d99a5b', 2.4)) },
  { /* beanstalk */
    pole: L => { const w = Math.ceil(L / 24), stem = dx => `M${10 + dx} ${L}` + each(w, () => 'q-6-6 0-12t0-12'); return grow(L, tube(stem(0), '#5f9a3a', 3.2, 2.8) + ln(stem(-.8), '#a5d66a', .9) + each(Math.floor(L / 11), i => at(i % 2 ? 11 : 9, L - 8 - i * 11, p('M0 0q3-6 8-4-1 7-8 4z', i % 3 ? '#8bc94f' : '#6fb03f', 1.5) + ln('M1.500-.5q3-1.500 5-2.500', '#4d7f2c', .8), i % 2 ? -8 : 0).replace('translate(9', 'scale(-1 1) translate(-9')) + each(Math.floor(L / 40), i => at(15, L - 24 - i * 40, spots([[0, -2.4], [2.3, -.7], [1.400, 2], [-1.400, 2], [-2.300, -.7]], '#ff9cc4', 1.7) + spots([[0, 0]], '#ffcf4a', 1.4)))); },
    plate: under(p('M15 9Q4 10 1 2q9-2 14 3 5-5 14-3-3 8-14 7z', '#8bc94f', 2) + ln('M4 3.500q7 1 11 4.500 4-3.500 11-4.500', '#4d7f2c', 1)) },
  { /* scissor lift */
    pole: () => stretch('M2 100L18 75 2 50 18 25 2 0M18 100L2 75 18 50 2 25 18 0', '#ff9d3d', 3.2), plate: deck('#ff8a3d', '#16122e'),
    foot: foot(r(2, 7, 26, 7, 2, '#ff8a3d', 2.2) + hi('M5 9h14', 1.2) + c(7, 16, 3.2, '#3a3357', 2) + c(23, 16, 3.2, '#3a3357', 2) + spots([[7, 16], [23, 16]], '#cbd6e6', 1.2)) },
  { /* forklift */
    pole: L => grow(L, p(`M5 ${L}V0M15 ${L}V0`, 'none', 4.8) + ln(`M5 ${L}V0M15 ${L}V0`, '#8b9bb4', 2.6) + ln(`M4.400 ${L}V0M14.400 ${L}V0`, '#e4ebf5', .8) + each(Math.floor(L / 18), i => p(`M5 ${L - 14 - i * 18}h10`, 'none', 3.4) + ln(`M5 ${L - 14 - i * 18}h10`, '#5b6b80', 1.4)) + ln(`M10 ${L}V0`, '#5a4c3a', 1.1)),
    plate: under(r(3, 1, 24, 3.2, 1, '#d99a5b', 1.8) + r(4, 4, 4, 3, .5, '#b9743a', 1.4) + r(13, 4, 4, 3, .5, '#b9743a', 1.4) + r(22, 4, 4, 3, .5, '#b9743a', 1.4) + p('M1 9h28', 'none', 4) + ln('M1 9h28', '#cbd6e6', 1.8)),
    foot: foot(p('M3 15V8h6l2-6h10l2 6h4v7z', '#ffc93c', 2.2) + f('M12.500 4h7l1.300 4h-9.600z', '#bfe6ff') + hi('M5 10h6', 1.2, .8) + f('M4 12h22v2H4z', '#e09a1c') + c(8, 16, 3.4, '#3a3357', 2) + c(22, 16, 3.4, '#3a3357', 2) + spots([[8, 16], [22, 16]], '#fff', 1.2)) },
  { /* lift with a cabin */
    pole: L => grow(L, p(`M3 ${L}V0M17 ${L}V0`, 'none', 4.4) + each(Math.floor(L / 14), i => `<path d="M3 ${L - i * 14}l14-14M17 ${L - i * 14}l-14-14" fill="none" stroke="#8fa8cc" stroke-width="1.200"/>`) + ln(`M3 ${L}V0M17 ${L}V0`, '#5c86d6', 2.2) + ln(`M2.500 ${L}V0M16.500 ${L}V0`, '#b9d2ff', .7)),
    plate: under(r(1, 1.500, 28, 5, 1.500, '#5c86d6', 2.2) + hi('M4 3.200h20', 1.1, .6)), back: art('0 0 30 44', r(2, 2, 26, 42, 4, '#8db2f2', 2.2) + r(5, 6, 20, 36, 2, '#dbe9ff', 1.6) + ln('M15 6v36', '#a9c4ee', 1.2) + r(10, -.5, 10, 4, 1.500, '#ffcf4a', 1.6), 'cabin') },
  { /* spring */
    pole: () => stretch('M3 100L17 93 3 86 17 79 3 72 17 65 3 58 17 51 3 44 17 37 3 30 17 23 3 16 17 9 3 2', '#d96bd0', 3.4), plate: under(e(15, 5, 13, 3.8, '#f59aee', 2.2) + hi('M7 4q7-2 13-.5', 1.2, .7)), foot: foot(e(15, 16, 13, 3.6, '#8b3f9c', 2.2)) },
  { /* mattresses */
    pole: L => grow(L, each(Math.ceil(L / 8), i => { const k = [['#ff7d8f', '#ffc2cb'], ['#6fb7ff', '#cfe7ff'], ['#ffd257', '#fff0b8'], ['#7fd6a0', '#d2f5df'], ['#b493ff', '#e3d6ff']][i % 5], y = L - 8 * (i + 1), x = [1, 2.2, .6, 1.800][i % 4]; return r(x, y + .4, 17, 7.2, 2.600, k[0], 1.500) + f(`M${x + 1} ${y + 3.2}h15v1.600h-15z`, k[1]) + flat(each(3, j => `<circle cx="${x + 4 + j * 4.500}" cy="${y + 6}" r=".6" fill="#16122e" opacity=".5"/>`)); })), plate: under(r(2, 1, 26, 6, 3, '#fff8ea', 2) + ln('M6 4.500h18', '#e3d6ff', 1.2)) },
  { /* burst hydrant */
    pole: L => grow(L, f(`M4 ${L}V0h12v${L}z`, '#5bbcf0') + ln(`M4 ${L}V0M16 ${L}V0`, O, 1.4) + f(`M6.500 ${L}V0h2.500v${L}zM12 ${L}V0h1.500v${L}z`, '#c9f0ff') + each(Math.floor(L / 9), i => ln(`M${i % 2 ? 10.500 : 14.700} ${L - 3 - i * 9}v-4`, '#fff', 1))), plate: under(p('M3 9q-4-6 3-7 3-3 6 0 3-3 6 0 4-3 6 0 6 1 3 7-2 4-6 2-3 3-6 0-3 3-6 0-4 2-6-2z', '#d9f5ff', 2) + ln('M8 6q2-2 4 0M17 6q2-2 4 0', '#5bbcf0', 1.2)),
    foot: foot(r(9, 5, 12, 13, 2, '#e5484d', 2.2) + r(5, 9, 5, 5, 1.500, '#e5484d', 1.8) + r(20, 9, 5, 5, 1.500, '#e5484d', 1.8) + c(15, 11, 2.6, '#ffcf4a', 1.6) + hi('M11.500 7v8', 1.2) + r(7, 17, 16, 3, 1, '#a92b35', 1.8)) },
  { /* rocket */
    pole: L => grow(L, each(Math.ceil(L / 6), i => c(i % 2 ? 7.500 : 12.500, L - i * 6, 5.4, 'none', 2)) + flat(each(Math.ceil(L / 6), i => `<circle cx="${i % 2 ? 7.5 : 12.5}" cy="${L - i * 6}" r="5.200" fill="${i % 3 ? '#f1eefb' : '#fff'}"/><circle cx="${i % 2 ? 9.500 : 14}" cy="${L - i * 6 + 1.500}" r="2.600" fill="#d5cfec"/>`))), plate: under(r(2, 1, 26, 6.500, 3.2, '#ff5d73', 2.1) + f('M9 1.800h4v5h-4zM17 1.800h4v5h-4z', '#fff') + p('M9 8l2 5 2-3 2 4 2-4 2 3 2-5z', '#ffcf4a', 1.700)) },
  { /* spiral stairs */
    pole: L => grow(L, each(Math.floor(L / 6), i => { const k = Math.cos(i * .8), y = L - 4 - i * 6; return k < 0 ? r(10 + k * 9, y, -k * 9, 3, 1, '#4fb8a8', 1.4) : ''; }) + tube(`M10 ${L}V0`, '#2d8577', 2.2, 2.2) + each(Math.floor(L / 6), i => { const k = Math.cos(i * .8), y = L - 4 - i * 6; return k >= 0 ? r(10, y, k * 9 + .8, 3, 1, '#8fe3d4', 1.4) : ''; })), plate: under(r(2, 1.500, 26, 4.500, 1.500, '#4fb8a8', 2) + hi('M5 3h18', 1, .6)) }
];

const wall = (base, xs) => {
  const y = i => H - base - ZONE * i / FLOORS, sq = 2;
  return `<svg class="back" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="${H}" fill="#cfe5fb"/>`
    + each(FLOORS, i => `<rect x="0" y="${y(i + 1)}" width="100" height="${ZONE / FLOORS}" fill="${i % 2 ? '#dcedfd' : '#eef6ff'}"/>`)
    + `<rect width="${AXIS}" y="${y(FLOORS)}" height="${ZONE}" fill="#2c4a86" opacity=".12"/>`
    + `<path d="${each(FLOORS, i => `M0 ${y(i)}H100`)}" stroke="#6f8fbd" stroke-width=".35" fill="none"/><path d="M0 ${y(5)}H100" stroke="#3f6099" stroke-width=".6"/>`
    + xs.map(x => `<path d="M${x} ${y(0)}V${y(FLOORS)}" stroke="#6f8fbd" stroke-width=".5" stroke-dasharray="1.200 1.200"/>`).join('')
    + `<rect y="${y(FLOORS) - sq * 2}" width="100" height="${sq * 2}" fill="#fff"/><path d="${each(50, i => `M${i * 2} ${y(FLOORS) - (i % 2 ? sq * 2 : sq)}h2v2h-2z`)}" fill="${O}"/><path d="M0 ${y(FLOORS) - sq * 2}H100M0 ${y(FLOORS)}H100" stroke="${O}" stroke-width=".7"/>`
    + `<rect y="${y(0)}" width="100" height="${base}" fill="#312767"/><path d="M0 ${y(0)}H100" stroke="${O}" stroke-width=".9"/></svg>`;
};

const div = (cls, text) => { const d = document.createElement('div'); d.className = cls; if (text != null) d.textContent = text; return d; };
export function buildClimb(s) {
  const n = s.players.length, many = n > 6, two = n > 3, base = two ? 11 : 8, step = (98 - AXIS) / n, xs = s.players.map((_, i) => AXIS + step * (i + .5)), W = Math.min(11, step * .8);
  const box = div('street climb' + (many ? ' many' : '') + (two ? ' two' : '')); box.innerHTML = wall(base, xs); box.dataset.who = s.players.map(q => q.id + q.char).join();
  for (const [k, v] of Object.entries({ '--base': base, '--zone': ZONE, '--pole': W, '--man': many ? Math.min(13, step * 1.32) : Math.min(13.6, step * .92) })) box.style.setProperty(k, v);
  for (let i = 1; i < FLOORS; i++) { const m = div('mark' + (i === 5 ? ' half' : ''), i); m.style.setProperty('--at', i / FLOORS); box.append(m); }
  const cup = div('goal'); cup.innerHTML = ART.cup; box.append(cup, div('sum'), div('earth'));
  s.players.forEach((q, i) => {
    const ride = RIDES[i % RIDES.length], lane = div('lane'), d = div('climber'), L = 20 * ZONE / W, name = div('who', q.name);
    for (const x of [lane, d, name]) { x.style.setProperty('--x', xs[i]); x.dataset.id = q.id; }
    lane.innerHTML = `<div class="pole">${ride.pole(L)}</div>${ride.foot ?? ''}`;
    d.innerHTML = `${ride.plate}${ride.back ?? ''}<div class="body"></div><div class="place"></div><div class="bads"></div>`;
    name.style.maxWidth = `calc(var(--u)*${two ? step * 2 - 1 : step - 1})`; if (two && i % 2) name.classList.add('low');
    box.append(lane, d, name);
  });
  return box;
}

/* called with every new state; the browser does the climbing */
export function updateClimb(box, s, talk = null) {
  const open = s.phase === 'question', top = topScore(s), place = q => 1 + s.players.filter(x => x.score > q.score).length, now = [...s.players].sort((a, b) => b.score - a.score || a.id - b.id), begun = now[0].score > 0;
  const key = `${s.round}/${s.qn}/${s.phase}`, fresh = box.dataset.at !== key; box.dataset.at = key;
  if (fresh) box.querySelectorAll('.bubble').forEach(x => x.remove());
  for (const q of s.players) {
    const [lane, d, name] = box.querySelectorAll(`[data-id="${q.id}"]`), mood = open ? 'idle' : q.gain ? 'happy' : 'sad', h = height(q.score, top), n = place(q); if (!d) continue;
    if (d.dataset.mood !== mood) { d.dataset.mood = mood; d.querySelector('.body').innerHTML = person(q.char, mood, 'up'); }
    for (const x of [lane, d]) x.style.setProperty('--h', h.toFixed(4));
    for (const x of [d, name]) { x.classList.toggle('off', !q.on); x.classList.toggle('mine', q.id === s.me.id); x.classList.toggle('lead', begun && n === 1); }
    const b = d.querySelector('.place'); b.textContent = begun ? n : ''; b.className = `place p${begun ? Math.min(n, 4) : 0}`;
    d.classList.toggle('done', open && q.answered);
    if (fresh && !open) { d.classList.remove('up', 'slip'); void d.offsetWidth; d.classList.add(q.gain ? 'up' : 'slip'); }
    const bads = open ? q.hitBy.map(id => itemOf(s.players.find(x => x.id === id)?.char)).join('') : '', m = d.querySelector('.bads'); if (m.dataset.n !== String(q.hitBy.length) + open) { m.dataset.n = q.hitBy.length + String(open); m.innerHTML = bads; }
    if (fresh && talk?.id === q.id) { const x = +d.style.getPropertyValue('--x'); d.append(div(`bubble ${x > 50 ? 'left' : ''} ${h > .5 ? 'under' : ''}`, talk.text)); }
  }
  const sum = box.querySelector('.sum'), first = now.filter(q => q.score === now[0].score), far = FLOORS - floorOf(height(now[0].score, top));
  const jump = open ? null : now.find(q => q.gain && s.players.some(z => z.score < q.score && z.score - (z.gain ?? 0) > q.score - q.gain));
  sum.classList.toggle('jump', !!jump);
  sum.textContent = jump ? t('Overtaken! {name} moves up to number {n}', { name: jump.name, n: place(jump) })
    : !begun ? t('First to the cup!') : first.length > 1 ? t('A tie for first place: {names}', { names: first.map(q => q.name).join(', ') })
    : far === 0 ? t('{name} has reached the cup!', { name: first[0].name }) : far === 1 ? t('{name} is first, one floor from the cup', { name: first[0].name }) : t('{name} is first, {n} floors from the cup', { name: first[0].name, n: far });
}
