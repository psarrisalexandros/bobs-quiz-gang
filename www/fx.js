/* What a throw does to the screen it hits. Nothing goes away by itself: the player has to wipe, tap, pull or catch it.
   Several can land at once, each neighbour throws something different, so no two are the same.
   A tap that removes something never presses the answer underneath. */
import { ITEMS, PEOPLE } from './characters.js';
import { BEE_BIG, CRACKER_BIG, EYES, FUSES, LADY, PAW, PUFF, SAUCER, SCOPE, SOFA_BIG, SPEAKER, WAVE, burst, plank, slime } from './big.js';
import { paint } from './dirt.js';
import { t } from './i18n.js';

const FLY = 650, box = () => document.getElementById('fx'), body = document.body;
let timers = [], live = null, moves = [], left = new Set(), look = { rot: 0, tilt: 0, sc: 1, blur: 0 };
const orders = new Map();                   /* question key -> order of the buttons, once the dog has been through */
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

function dirt(item) {
  const cv = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight, x = cv.getContext('2d'), z = rect('.stage');
  cv.width = W * k; cv.height = H * k; cv.className = 'fill splat'; x.scale(k, k);
  paint(x, z, W, H, item);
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
  flour: () => dirt('flour'),
  mud: () => dirt('mud'),
  rocket: n => {
    const r = rect('.opts'), count = n > 3 ? 2 : 4; let alive = count;
    for (let i = 0; i < count; i++) {
      const c = put(el('cracker', CRACKER_BIG), { left: r.left + r.width * (.04 + (i % 2) * .5 + rnd(0, .16)), top: r.top + r.height * i / count - 24, width: 100 }); let on = true, round = 0;
      const boom = () => {
        if (!on) return; const b = put(el('boom', `<i>${PUFF}</i><i>${PUFF}</i><b>${burst(i + round++)}</b>`), { left: parseFloat(c.style.left) + 72, top: parseFloat(c.style.top) + 8, width: 0 });
        later(1650, () => b.remove()); later(1150 + i * 90, boom);
      };
      later(i * 260, boom); onTap(c, () => { on = false; away(c); if (!--alive) done('rocket'); });
    }
  },
  sofa: () => {
    const r = rect('.opts'), s = put(el('sofa', SOFA_BIG + '<b></b>'), r); let n = 0; s.querySelector('b').textContent = t('Push!');
    onTap(s, () => { n++; if (n > 2) { s.style.transform = 'translate(130%,60%) rotate(70deg)'; s.style.pointerEvents = 'none'; later(400, () => s.remove()); done('sofa'); } else s.style.transform = `translate(${n % 2 ? 9 : -7}%,${n * 9}%) rotate(${n % 2 ? 7 : -9}deg)`; });
  },
  flask: n => {
    const r = rect('.stage'), count = n > 3 ? 3 : 5; let alive = count; look.blur = 7; pose();
    for (let i = 0; i < count; i++) { const b = put(el('blob', slime(i)), { left: r.left + (i % 2 ? rnd(.46, .66) : rnd(-.02, .16)) * r.width, top: r.top + (i + rnd(0, .5)) * (r.height - 90) / count, width: rnd(104, 132) }); b.style.animationDelay = -i * .4 + 's'; onTap(b, () => { away(b, 'pop'); alive--; look.blur = alive * 7 / count * .8; pose(); if (!alive) { look.blur = 0; pose(); done('flask'); } }); }
  },
  bees: n => {
    const count = n > 3 ? 5 : 9, r = rect('.stage'); let alive = count;
    for (let i = 0; i < count; i++) {
      const b = put(el('buzz', `<span>${BEE_BIG}</span>`), { left: 0, top: 0, width: 98 }), pts = Array.from({ length: 7 }, () => [rnd(-6, innerWidth - 92), rnd(r.top - 20, r.bottom - 40)]); pts.push(pts[0]);
      const a = b.animate(pts.map(([x, y], j) => ({ transform: `translate(${x}px,${y}px)`, easing: 'ease-in-out' })), { duration: 6500 + i * 300, iterations: Infinity });
      b.animate(pts.map(([x], j) => ({ scale: `${(pts[j + 1] ?? [x])[0] < x ? 1 : -1} 1`, easing: 'step-end' })), { duration: 6500 + i * 300, iterations: Infinity });
      b.animate([{ opacity: 0 }, { opacity: 1 }], 250);
      onTap(b, () => { b.style.transform = getComputedStyle(b).transform; a.cancel(); b.firstChild.className = 'flee'; b.style.pointerEvents = 'none'; later(600, () => b.remove()); if (!--alive) done('bees'); });
    }
  },
  dark: () => {
    const r = rect('.stage'), s = put(el('switch', FUSES), { left: rnd(.08, .68) * innerWidth, top: Math.min(innerHeight - 220, r.bottom + rnd(-40, 90)), width: 82 }), d = el('dark fill');
    const go = (x, y) => { d.style.setProperty('--x', x + 'px'); d.style.setProperty('--y', y + 'px'); };
    go(innerWidth / 2, r.top + 40); follow(go); box().append(d);
    const eyes = el('eyes fill', Array.from({ length: 6 }, (_, i) => `<i style="left:${rnd(4, 82)}%;top:${30 + i * 11 + rnd(-4, 4)}%;width:${rnd(26, 46)}px;animation-delay:-${rnd(0, 5)}s">${EYES}</i>`).join('')); box().append(eyes);
    const led = put(el('led'), { left: parseFloat(s.style.left) + 66, top: parseFloat(s.style.top) + 6, width: 9 });
    onTap(s, () => { away(s); led.remove(); eyes.remove(); away(d, 'fade'); done('dark'); });
  },
  bass: () => { body.classList.add('fx-bass'); let alive = 2; for (const side of ['l', 'r']) { const s = el('speaker ' + side, SPEAKER + `<i>${WAVE}</i>`); box().append(s); onTap(s, () => { away(s, 'drop'); alive--; body.classList.toggle('fx-bass2', alive === 1); if (!alive) { body.classList.remove('fx-bass'); done('bass'); } }); } },
  tiny: () => {
    const steps = [.27, .46, .7, 1]; let n = 0; look.sc = steps[0]; pose();
    const z = rect('.stage'), lens = el('lens fill'), size = () => { lens.style.setProperty('--r', [84, 132, 190, 0][n] + 'px'); }; lens.style.setProperty('--y', stage().offsetTop + stage().offsetHeight / 2 - scrollY + 'px'); size(); box().append(lens);
    const s = put(el('scope', SCOPE), { left: innerWidth / 2 - 95, top: Math.min(innerHeight - 270, z.bottom + 40), width: 190 });
    onTap(s, () => { look.sc = steps[++n]; pose(); size(); s.classList.toggle('turn'); if (n === 3) { away(s); lens.remove(); done('tiny'); } });
  },
  flip: () => { look.rot = 180; pose(); const s = el('saucer', `<span>${SAUCER}</span>`); let n = 0; box().append(s); onTap(s, () => { s.style.left = [18, 72, 50][n] + '%'; s.style.top = [22, 12, 5][n] + '%'; if (++n === 3) { away(s, 'zoom'); look.rot = 0; pose(); done('flip'); } }); },
  planks: () => {
    look.tilt = 12; pose(); const r = rect('.opts'); let alive = 3;
    [[.02, -8], [.35, 7], [.68, -6]].forEach(([y, a], i) => { const w = put(el('plank', plank(i)), { left: r.left - 8, top: r.top + y * r.height, width: r.width + 16 }); w.style.rotate = a + 'deg'; w.style.animationDelay = i * .12 + 's'; onTap(w, () => { away(w, 'drop'); alive--; look.tilt = alive * 4; pose(); if (!alive) done('planks'); }); });
  },
  dog: (n, key) => {
    const r = rect('.opts'), d = put(el('runner', `<span>${LADY}</span><b></b>`), { left: 0, top: r.top + r.height * .3 - 24, width: 196 }); d.querySelector('b').textContent = t('WOOF!');
    const paws = el('paws fill'); box().prepend(paws); let on = true, dir = 1; d.style.transform = 'translateX(-190px)';
    const mix = () => { if (!on) return; const was = orders.get(key) ?? [0, 1, 2, 3]; let o; do o = [0, 1, 2, 3].sort(() => Math.random() - .5); while (o.some((x, i) => x === was[i])); orders.set(key, o); document.querySelectorAll('.stage .opts button').forEach((b, i) => { b.style.order = o[i]; b.classList.remove('landed'); void b.offsetWidth; b.classList.add('landed'); }); };
    let a; const run = () => {
      if (!on) return; const from = dir > 0 ? -190 : innerWidth + 20, to = dir > 0 ? innerWidth + 20 : -190, y = rnd(-.25, .45) * r.height;
      d.classList.toggle('back', dir < 0); a = d.animate([{ transform: `translate(${from}px,${y}px)` }, { transform: `translate(${to}px,${y}px)` }], { duration: 2100, fill: 'both' }); later(1050, mix);
      const to2 = dir; for (let i = 0; i < 6; i++) later(300 + i * 290, () => { if (!on) return; const w = el('paw', PAW), k = (i + .5) / 6; w.style.left = (to2 > 0 ? k : 1 - k) * innerWidth - 17 + 'px'; w.style.top = r.top + r.height * .3 + y + 128 + (i % 2 ? 16 : -10) + 'px'; w.style.rotate = to2 * 90 + (i % 2 ? 12 : -12) + 'deg'; paws.append(w); if (paws.children.length > 14) paws.firstChild.remove(); });
      dir = -dir; later(2500, run);
    };
    run(); onTap(d, () => { if (!on) return; on = false; a.pause(); d.classList.add('caught'); paws.classList.add('fade'); later(450, () => paws.remove()); d.querySelector('b').textContent = '♥'; d.style.pointerEvents = 'none'; later(700, () => { a.cancel(); d.remove(); }); done('dog'); });
  }
};
const FLYING = { rocket: CRACKER_BIG, sofa: SOFA_BIG, bees: BEE_BIG, dark: FUSES, bass: SPEAKER, tiny: SCOPE, flip: SAUCER, dog: LADY };
const HINT = { flour: 'Wipe off the flour', mud: 'Wipe off the mud', rocket: 'Tap to put them out', sofa: 'Push it three times', flask: 'Pop the slimes', bees: 'Tap the bees', dark: 'Find the switch', bass: 'Tap the speakers', tiny: 'Tap the telescope three times', flip: 'Chase the saucer', planks: 'Pull off the planks', dog: 'Catch the dog' };

/* hits: [{ char, name }]. late: the player comes back in the middle of the question, so nothing flies in again */
export function hitFx({ key, hits, late = false }) {
  if (live === key) return;
  clearFx(); live = key; body.classList.add('fx'); left = new Set(hits.map(h => (PEOPLE[h.char] ?? PEOPLE.maria).item));
  const notes = el('notes'); box().append(notes);
  hits.forEach((h, i) => {
    const who = PEOPLE[h.char] ?? PEOPLE.maria, item = who.item, wait = late ? 0 : i * 260, fly = late ? 0 : FLY;
    const n = el('note'); n.dataset.item = item; n.append(`${h.name}: ${t(who.throws)}. `); const b = document.createElement('b'); b.textContent = t(HINT[item]); n.append(b); notes.append(n);
    later(wait, () => {
      if (fly) { const f = el('flying', FLYING[item] ?? ITEMS[item]); box().append(f); later(fly, () => f.remove()); }
      later(fly, () => EFFECTS[item](hits.length, key));
    });
  });
  notes.classList.toggle('many', hits.length > 2);
}
