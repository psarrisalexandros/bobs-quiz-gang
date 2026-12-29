/* What a throw does to the screen it hits. The mess lasts a few seconds, never hides the question for good,
   and most of it can be fought back with a finger. The answer buttons keep working underneath. */
import { ITEMS, PEOPLE } from './characters.js';
import { HIT } from './engine.js';

const FLY = 650, box = () => document.getElementById('fx'), cls = document.body.classList;
let timers = [], loop = 0, live = null, onMove = null;
const orders = new Map();                   /* question key -> order of the buttons, once Lady has been through */
export const orderOf = key => orders.get(key) ?? null;

const el = (c, html = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = html; return e; };
const at = (ms, f) => timers.push(setTimeout(f, ms));
const rnd = (a, b) => a + Math.random() * (b - a);

export function clearFx() {
  timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(loop);
  if (onMove) for (const t of ['pointerdown', 'pointermove']) removeEventListener(t, onMove);
  onMove = null; live = null;
  for (const c of [...cls]) if (c.startsWith('fx')) cls.remove(c);
  box().replaceChildren();
}
export const fxKey = () => live;

/* finger position, wherever it goes down, without taking the tap away from the buttons */
function follow(f) { onMove = e => f(e.clientX, e.clientY); for (const t of ['pointerdown', 'pointermove']) addEventListener(t, onMove, { passive: true }); }

function dirt(colors, blobs) {
  const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, x = c.getContext('2d');
  c.width = W * k; c.height = H * k; c.className = 'fill splat'; x.scale(k, k);
  const top = document.querySelector('.stage')?.getBoundingClientRect() ?? { top: 0, bottom: H };
  for (let i = 0; i < blobs; i++) {
    const cx = rnd(0, W), cy = rnd(top.top - 10, top.bottom + 20), R = rnd(28, 78);
    x.fillStyle = colors[i % colors.length]; x.beginPath();
    for (let a = 0; a <= 12; a++) { const q = a / 12 * 6.283, d = R * (a % 2 ? rnd(.72, .95) : rnd(.95, 1.15)); x.lineTo(cx + Math.cos(q) * d, cy + Math.sin(q) * d); }
    x.lineWidth = R / 3; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle; x.fill(); x.stroke();
  }
  x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = 74;
  let last = null;
  follow((px, py) => { x.beginPath(); const far = !last || performance.now() - last.t > 120; x.moveTo(far ? px : last.x, far ? py : last.y); x.lineTo(px + .1, py); x.stroke(); last = { x: px, y: py, t: performance.now() }; });
  box().append(c);
  return c;
}

const optsRect = () => document.querySelector('.stage .opts')?.getBoundingClientRect() ?? { left: 16, top: innerHeight / 2, width: innerWidth - 32, height: 260 };
const place = (e, r) => { Object.assign(e.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); return e; };

const EFFECTS = {
  flour: () => dirt(['#ffffff', '#f4f0ff', '#fff1d0'], 34),
  mud: () => dirt(['#8b5a3c', '#6f4630', '#a56b48'], 28),
  rocket: left => {
    const r = optsRect();
    const boom = () => {
      const b = el('boom'); b.style.left = r.left + rnd(.2, .8) * r.width + 'px'; b.style.top = r.top + rnd(.1, .9) * r.height + 'px';
      const hue = ['#ffcf4a', '#ff5d73', '#9fd8ff', '#c9e265', '#f29bc0'];
      for (let i = 0; i < 20; i++) { const s = el('bit'); s.style.setProperty('--a', `${i * 18}deg`); s.style.setProperty('--r', `${i % 2 ? 140 : 78}px`); s.style.background = hue[(i + Math.floor(rnd(0, 5))) % 5]; b.append(s); }
      box().append(b); at(1300, () => b.remove());
    };
    for (let t = 0; t < left - 900; t += 400) at(t, boom);
  },
  sofa: () => {
    const s = place(el('sofa', ITEMS.sofa + '<b>Σπρώξε!</b>'), optsRect()); let n = 0;
    /* click, not pointerdown: if the sofa left before the finger is lifted, the same tap would press an answer underneath */
    s.addEventListener('click', () => { n++; s.style.transform = n < 3 ? `translate(${n % 2 ? 9 : -7}%,${n * 9}%) rotate(${n % 2 ? 7 : -9}deg)` : 'translate(130%,60%) rotate(70deg)'; if (n > 2) { s.style.pointerEvents = 'none'; at(400, () => s.remove()); } });
    box().append(s);
  },
  flask: () => { cls.add('fx-melt'); box().append(el('drip fill', '<i></i><i></i><i></i><i></i><i></i><i></i><i></i>')); },
  bees: left => {
    for (let i = 0; i < 20; i++) {
      const b = el('buzz', `<svg viewBox="-9 -11 18 18"><g stroke="#16122e" stroke-linecap="round"><ellipse cx="-1" cy="-4" rx="3" ry="4" fill="#e8f6ff" stroke-width="1.200"/><ellipse cx="3" cy="-4" rx="3" ry="4" fill="#e8f6ff" stroke-width="1.200"/><ellipse rx="6" ry="4.500" fill="#ffcf4a" stroke-width="1.600"/><path d="M-1-4v8M2.500-3.500v7" stroke-width="1.800"/></g></svg>`);
      const pts = Array.from({ length: 7 }, () => [rnd(0, innerWidth - 60), rnd(innerHeight * .1, innerHeight * .8)]);
      pts[0][0] = i % 2 ? -80 : innerWidth + 20; pts[6][0] = i % 2 ? innerWidth + 40 : -90;
      b.animate(pts.map(([x, y], j) => ({ transform: `translate(${x}px,${y}px) scaleX(${j < 6 && pts[j + 1][0] < x ? -1 : 1})` })), { duration: left, easing: 'ease-in-out', fill: 'forwards' });
      box().append(b);
    }
  },
  dark: () => {
    const d = el('dark fill'); const r = document.querySelector('.stage')?.getBoundingClientRect();
    const go = (x, y) => { d.style.setProperty('--x', x + 'px'); d.style.setProperty('--y', y + 'px'); };
    go(innerWidth / 2, (r?.top ?? 100) + 40); follow(go); box().append(d);
  },
  bass: () => { cls.add('fx-bass'); box().append(el('speaker l', ITEMS.bass), el('speaker r', ITEMS.bass)); },
  tiny: () => cls.add('fx-tiny'),
  flip: () => { cls.add('fx-flip'); box().append(el('saucer', ITEMS.flip)); },
  planks: () => { cls.add('fx-tilt'); const w = place(el('planks', '<i></i><i></i><i></i>'), optsRect()); box().append(w); },
  dog: (left, key) => {
    box().append(el('runner', `<span>${ITEMS.dog}</span><b>ΓΑΒ!</b>`));
    at(Math.max(0, 850 - (HIT - FLY - left)), () => {
      let o; do o = [0, 1, 2, 3].sort(() => Math.random() - .5); while (o.some((x, i) => x === i));
      orders.set(key, o); document.querySelectorAll('.stage .opts button').forEach((b, i) => { b.style.order = o[i]; b.classList.add('landed'); });
    });
  }
};

/* elapsed: how far this player's own stopwatch is, so that coming back in the middle shows only what is left */
export function hitFx({ key, char, name, elapsed }) {
  if (live === key || elapsed > HIT - 600) return;
  clearFx(); live = key; cls.add('fx');
  const who = PEOPLE[char] ?? PEOPLE.maria, item = who.item, fly = elapsed < FLY ? FLY - elapsed : 0;
  if (fly) { const f = el('flying', ITEMS[item]); f.style.animationDuration = fly + 'ms'; box().append(f); at(fly, () => f.remove()); }
  const note = el('note'); note.textContent = `Από: ${name}. Σου πέταξε ${who.throws}!`; box().append(note);
  at(fly, () => { cls.add('fx-land'); EFFECTS[item](HIT - elapsed - fly, key); });
  at(HIT - elapsed - 350, () => cls.add('fx-out'));
  at(HIT - elapsed, () => { clearFx(); live = key; });
}
