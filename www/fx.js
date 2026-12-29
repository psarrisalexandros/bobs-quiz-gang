/* What a throw does to the screen it hits. Nothing goes away by itself: the player has to wipe, tap, pull or catch it.
   Several can land at once, each neighbour throws something different, so no two are the same.
   A tap that removes something never presses the answer underneath. */
import { ITEMS, PEOPLE } from './characters.js';
import { BEE, BLOB, CRACKER, PLANK } from './items.js';
import { t } from './i18n.js';

const FLY = 650, box = () => document.getElementById('fx'), body = document.body;
let timers = [], live = null, moves = [], left = new Set(), look = { rot: 0, tilt: 0, sc: 1, blur: 0 };
const orders = new Map();                   /* question key -> order of the buttons, once Lady has been through */
export const orderOf = key => orders.get(key) ?? null;
export const fxKey = () => live;
export const fxLeft = () => [...left];

const el = (c, html = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = html; return e; };
const later = (ms, f) => { const id = setTimeout(f, ms); timers.push(id); return id; };
const rnd = (a, b) => a + Math.random() * (b - a);
const stage = () => document.querySelector('.stage'), rect = s => document.querySelector(s)?.getBoundingClientRect() ?? { left: 16, top: innerHeight * .3, width: innerWidth - 32, height: 260, bottom: innerHeight * .3 + 260 };
const pose = () => { for (const [k, v] of [['--rot', look.rot + look.tilt + 'deg'], ['--sc', look.sc], ['--blur', look.blur + 'px']]) body.style.setProperty(k, v); };

/* the click that follows a tap on something removable is thrown away */
let swallow = 0;
addEventListener('pointerdown', () => { swallow = 0; }, true);
addEventListener('click', e => { if (performance.now() < swallow) { e.stopPropagation(); e.preventDefault(); swallow = 0; } }, true);
const onTap = (e, f) => e.addEventListener('pointerdown', ev => { swallow = performance.now() + 700; f(ev); });

export function clearFx() {
  timers.forEach(clearTimeout); timers = []; for (const f of moves) for (const k of ['pointerdown', 'pointermove']) removeEventListener(k, f); moves = [];
  live = null; left = new Set(); look = { rot: 0, tilt: 0, sc: 1, blur: 0 }; pose(); body.classList.remove('fx', 'fx-bass', 'fx-bass2');
  box().replaceChildren();
}
function follow(f) { const h = e => f(e.clientX, e.clientY); moves.push(h); for (const k of ['pointerdown', 'pointermove']) addEventListener(k, h, { passive: true }); }
function done(item) {
  if (!left.delete(item)) return;
  box().querySelector(`.note[data-item="${item}"]`)?.remove();
  if (!left.size) { const n = el('note clean'); n.textContent = t('All clean!'); box().querySelector('.notes').append(n); later(1300, () => n.remove()); }
}
const away = (e, how = 'gone') => { e.style.pointerEvents = 'none'; e.classList.add(how); later(450, () => e.remove()); };

function dirt(item, colors, dark, blobs) {
  const cv = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, x = cv.getContext('2d'), z = rect('.stage');
  cv.width = W * k; cv.height = H * k; cv.className = 'fill splat'; x.scale(k, k);
  for (let i = 0; i < blobs; i++) {
    const cx = (i % 5 + rnd(.1, .9)) * W / 5, cy = z.top + (Math.floor(i / 5) + rnd(.1, .9)) * (z.height + 10) / Math.ceil(blobs / 5), R = rnd(44, 74), pts = Array.from({ length: 13 }, (_, a) => [a % 13 / 13 * 6.283, R * (a % 2 ? rnd(.7, .9) : rnd(.95, 1.15))]);
    const blob = (dx, dy, m) => { x.beginPath(); pts.forEach(([q, d], a) => { const [q2, d2] = pts[(a + 1) % 13], X = cx + dx + Math.cos(q) * d * m, Y = cy + dy + Math.sin(q) * d * m, X2 = cx + dx + Math.cos(q2) * d2 * m, Y2 = cy + dy + Math.sin(q2) * d2 * m; if (!a) x.moveTo((X + X2) / 2, (Y + Y2) / 2); const [q3, d3] = pts[(a + 2) % 13], X3 = cx + dx + Math.cos(q3) * d3 * m, Y3 = cy + dy + Math.sin(q3) * d3 * m; x.quadraticCurveTo(X2, Y2, (X2 + X3) / 2, (Y2 + Y3) / 2); }); x.fill(); };
    x.fillStyle = dark; blob(3, 5, 1.03); x.fillStyle = colors[i % colors.length]; blob(0, 0, 1);
    x.fillStyle = '#ffffff55'; x.beginPath(); x.ellipse(cx - R * .35, cy - R * .4, R * .22, R * .1, -.6, 0, 7); x.fill();
    x.fillStyle = dark; for (let j = 0; j < 4; j++) { const q = rnd(0, 6.283), d = R * rnd(1.150, 1.500); x.beginPath(); x.arc(cx + Math.cos(q) * d, cy + Math.sin(q) * d, rnd(2, 6), 0, 7); x.fill(); }
  }
  x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineWidth = 78;
  /* how much of the question and the answers has been wiped */
  const cells = new Set(), cols = 6, rows = 7; let last = null;
  follow((px, py) => {
    const now = performance.now(), far = !last || now - last.t > 140, a = far ? { x: px, y: py } : last;
    x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(px + .1, py); x.stroke();
    for (let q = 0; q <= 1; q += .2) { const X = a.x + (px - a.x) * q, Y = a.y + (py - a.y) * q; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) if (Math.hypot(z.left + (i + .5) * z.width / cols - X, z.top + (j + .5) * z.height / rows - Y) < 44) cells.add(i * 10 + j); }
    last = { x: px, y: py, t: now };
    if (cells.size > cols * rows * .62 && left.has(item)) { away(cv, 'fade'); done(item); }
  });
  box().append(cv);
}
const put = (e, r) => { Object.assign(e.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', ...(r.height ? { height: r.height + 'px' } : {}) }); box().append(e); return e; };

/* n: how many landed together; the more there are, the lighter each one is */
const EFFECTS = {
  flour: () => dirt('flour', ['#ffffff', '#f7f1ff', '#fff6e2'], '#d8cfea', 25),
  mud: () => dirt('mud', ['#8b5a3c', '#7a4c31', '#96633f'], '#5b3622', 25),
  rocket: n => {
    const r = rect('.opts'), count = n > 3 ? 2 : 4, hue = ['#ffcf4a', '#ff5d73', '#9fd8ff', '#c9e265', '#f29bc0']; let alive = count;
    for (let i = 0; i < count; i++) {
      const c = put(el('cracker', CRACKER), { left: r.left + r.width * (.06 + (i % 2) * .52 + rnd(0, .2)), top: r.top + r.height * (i + .1) / count - 10, width: 74 }); let on = true;
      const boom = () => {
        if (!on) return; const b = put(el('boom'), { left: parseFloat(c.style.left) + 48, top: parseFloat(c.style.top) + 8, width: 0 });
        for (let j = 0; j < 14; j++) { const s = el('bit'); s.style.setProperty('--a', j * 25.700 + 'deg'); s.style.setProperty('--r', (j % 2 ? 120 : 66) + 'px'); s.style.background = hue[(i + j) % 5]; b.append(s); }
        later(1250, () => b.remove()); later(1150 + i * 90, boom);
      };
      later(i * 260, boom); onTap(c, () => { on = false; away(c); if (!--alive) done('rocket'); });
    }
  },
  sofa: () => {
    const r = rect('.opts'), s = put(el('sofa', ITEMS.sofa + '<b></b>'), r); let n = 0; s.querySelector('b').textContent = t('Push!');
    onTap(s, () => { n++; if (n > 2) { s.style.transform = 'translate(130%,60%) rotate(70deg)'; s.style.pointerEvents = 'none'; later(400, () => s.remove()); done('sofa'); } else s.style.transform = `translate(${n % 2 ? 9 : -7}%,${n * 9}%) rotate(${n % 2 ? 7 : -9}deg)`; });
  },
  flask: n => {
    const r = rect('.stage'), count = n > 3 ? 3 : 5; let alive = count; look.blur = 7; pose();
    for (let i = 0; i < count; i++) { const b = put(el('blob', BLOB), { left: r.left + rnd(.02, .72) * r.width, top: r.top + (i + rnd(0, .5)) * (r.height - 70) / count, width: rnd(76, 100) }); b.style.animationDelay = -i * .4 + 's'; onTap(b, () => { away(b, 'pop'); alive--; look.blur = alive * 7 / count * .8; pose(); if (!alive) { look.blur = 0; pose(); done('flask'); } }); }
  },
  bees: n => {
    const count = n > 3 ? 5 : 9, r = rect('.stage'); let alive = count;
    for (let i = 0; i < count; i++) {
      const b = put(el('buzz', `<span>${BEE}</span>`), { left: 0, top: 0, width: 74 }), pts = Array.from({ length: 7 }, () => [rnd(0, innerWidth - 74), rnd(r.top - 20, r.bottom - 40)]); pts.push(pts[0]);
      const a = b.animate(pts.map(([x, y], j) => ({ transform: `translate(${x}px,${y}px)`, easing: 'ease-in-out' })), { duration: 6500 + i * 300, iterations: Infinity });
      b.animate(pts.map(([x], j) => ({ scale: `${(pts[j + 1] ?? [x])[0] < x ? 1 : -1} 1`, easing: 'step-end' })), { duration: 6500 + i * 300, iterations: Infinity });
      b.animate([{ opacity: 0 }, { opacity: 1 }], 250);
      onTap(b, () => { b.style.transform = getComputedStyle(b).transform; a.cancel(); b.firstChild.className = 'flee'; b.style.pointerEvents = 'none'; later(600, () => b.remove()); if (!--alive) done('bees'); });
    }
  },
  dark: () => {
    const r = rect('.stage'), s = put(el('switch', ITEMS.dark), { left: rnd(.08, .68) * innerWidth, top: Math.min(innerHeight - 220, r.bottom + rnd(-40, 90)), width: 82 }), d = el('dark fill');
    const go = (x, y) => { d.style.setProperty('--x', x + 'px'); d.style.setProperty('--y', y + 'px'); };
    go(innerWidth / 2, r.top + 40); follow(go); box().append(d);
    const led = put(el('led'), { left: parseFloat(s.style.left) + 66, top: parseFloat(s.style.top) + 6, width: 9 });
    onTap(s, () => { away(s); led.remove(); away(d, 'fade'); done('dark'); });
  },
  bass: () => { body.classList.add('fx-bass'); let alive = 2; for (const side of ['l', 'r']) { const s = el('speaker ' + side, ITEMS.bass); box().append(s); onTap(s, () => { away(s, 'drop'); alive--; body.classList.toggle('fx-bass2', alive === 1); if (!alive) { body.classList.remove('fx-bass'); done('bass'); } }); } },
  tiny: () => {
    const steps = [.27, .46, .7, 1]; let n = 0; look.sc = steps[0]; pose();
    const s = put(el('scope', ITEMS.tiny), { left: innerWidth / 2 - 65, top: Math.min(innerHeight - 250, rect('.stage').bottom - 40), width: 130 });
    onTap(s, () => { look.sc = steps[++n]; pose(); s.classList.toggle('turn'); if (n === 3) { away(s); done('tiny'); } });
  },
  flip: () => { look.rot = 180; pose(); const s = el('saucer', `<span>${ITEMS.flip}</span>`); let n = 0; box().append(s); onTap(s, () => { s.style.left = [18, 72, 50][n] + '%'; s.style.top = [22, 12, 5][n] + '%'; if (++n === 3) { away(s, 'zoom'); look.rot = 0; pose(); done('flip'); } }); },
  planks: () => {
    look.tilt = 12; pose(); const r = rect('.opts'); let alive = 3;
    [[.02, -8], [.35, 7], [.68, -6]].forEach(([y, a], i) => { const w = put(el('plank', PLANK), { left: r.left - 8, top: r.top + y * r.height, width: r.width + 16 }); w.style.rotate = a + 'deg'; w.style.animationDelay = i * .12 + 's'; onTap(w, () => { away(w, 'drop'); alive--; look.tilt = alive * 4; pose(); if (!alive) done('planks'); }); });
  },
  dog: (n, key) => {
    const r = rect('.opts'), d = put(el('runner', `<span>${ITEMS.dog}</span><b></b>`), { left: 0, top: r.top + r.height * .3, width: 170 }); d.querySelector('b').textContent = t('WOOF!');
    let on = true, dir = 1; d.style.transform = 'translateX(-190px)';
    const mix = () => { if (!on) return; const was = orders.get(key) ?? [0, 1, 2, 3]; let o; do o = [0, 1, 2, 3].sort(() => Math.random() - .5); while (o.some((x, i) => x === was[i])); orders.set(key, o); document.querySelectorAll('.stage .opts button').forEach((b, i) => { b.style.order = o[i]; b.classList.remove('landed'); void b.offsetWidth; b.classList.add('landed'); }); };
    let a; const run = () => {
      if (!on) return; const from = dir > 0 ? -190 : innerWidth + 20, to = dir > 0 ? innerWidth + 20 : -190, y = rnd(-.25, .45) * r.height;
      d.classList.toggle('back', dir < 0); a = d.animate([{ transform: `translate(${from}px,${y}px)` }, { transform: `translate(${to}px,${y}px)` }], { duration: 2100, fill: 'both' }); later(1050, mix); dir = -dir; later(2500, run);
    };
    run(); onTap(d, () => { if (!on) return; on = false; a.pause(); d.classList.add('caught'); d.querySelector('b').textContent = '♥'; d.style.pointerEvents = 'none'; later(700, () => { a.cancel(); d.remove(); }); done('dog'); });
  }
};
const HINT = { flour: 'Wipe off the flour', mud: 'Wipe off the mud', rocket: 'Tap to put them out', sofa: 'Push it three times', flask: 'Pop the slimes', bees: 'Tap the bees', dark: 'Find the switch', bass: 'Tap the speakers', tiny: 'Tap the telescope three times', flip: 'Chase the saucer', planks: 'Pull off the planks', dog: 'Catch Lady' };

/* hits: [{ char, name }]. late: the player comes back in the middle of the question, so nothing flies in again */
export function hitFx({ key, hits, late = false }) {
  if (live === key) return;
  clearFx(); live = key; body.classList.add('fx'); left = new Set(hits.map(h => (PEOPLE[h.char] ?? PEOPLE.maria).item));
  const notes = el('notes'); box().append(notes);
  hits.forEach((h, i) => {
    const who = PEOPLE[h.char] ?? PEOPLE.maria, item = who.item, wait = late ? 0 : i * 260, fly = late ? 0 : FLY;
    const n = el('note'); n.dataset.item = item; n.append(`${h.name}: ${t(who.throws)}. `); const b = document.createElement('b'); b.textContent = t(HINT[item]); n.append(b); notes.append(n);
    later(wait, () => {
      if (fly) { const f = el('flying', ITEMS[item]); box().append(f); later(fly, () => f.remove()); }
      later(fly, () => EFFECTS[item](hits.length, key));
    });
  });
  notes.classList.toggle('many', hits.length > 2);
}
