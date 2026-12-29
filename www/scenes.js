/* The street in front of Bob's house: short slapstick between questions, and the party for the winner.
   A scene is built once; its clock is the host's, so every phone shows the same moment. */
import { ART, ITEMS, PEOPLE, person, portrait } from './characters.js';

const O = '#16122e';
const el = (cls, html = '', kids = []) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.append(...kids); return e; };
const txt = (cls, t) => { const e = document.createElement('div'); e.className = cls; e.textContent = t; return e; };
export const secs = ms => (ms / 1000).toFixed(1).replace('.', ',') + '″';

const win = (x, y, w, h, lit) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.500" fill="${lit ? '#ffe08a' : '#5a4a86'}"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" fill="none" stroke-width=".7"/>`;
const sky = (h, ground, up) => `<defs><linearGradient id="sky${h}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2166"/><stop offset=".55" stop-color="#8a4576"/><stop offset="1" stop-color="#f2915e"/></linearGradient></defs>
<rect y="${-up}" width="100" height="${h + up}" fill="url(#sky${h})" stroke="none"/><g fill="#fff1d0" stroke="none"><circle cx="8" cy="9" r=".6"/><circle cx="23" cy="5" r=".4"/><circle cx="47" cy="8" r=".5"/><circle cx="66" cy="4" r=".6"/><circle cx="91" cy="12" r=".5"/><circle cx="79" cy="19" r=".4"/></g>
<path d="M-2 ${ground}Q18 ${ground - 20} 42 ${ground - 6}T102 ${ground - 12}V${ground}z" fill="#4b2f73" stroke="none"/><rect x="-2" y="${ground}" width="104" height="${h}" fill="#2f4a2f"/>`;
const svg = (h, up, body) => `<svg class="back" viewBox="0 ${-up} 100 ${h + up}" aria-hidden="true"><g stroke="${O}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

/* ---- breaks ---- */
const house = `<rect x="4" y="30" width="30" height="32" fill="#fff1d0"/><path d="M0 31L19 14l19 17z" fill="#d9534f"/>${win(8, 36, 9, 9, true)}<rect x="22" y="44" width="8" height="18" rx="1" fill="#8b5a3c"/><circle cx="28" cy="53" r=".7" fill="#ffcf4a"/>`;
const SCENES = [
  { cls: 'piano', title: 'Εν τω μεταξύ, στην αυλή του Μπομπ', cast: () => [el('z walker', person('zombie', 'idle', 'front')), el('jo', person('john', 'happy', 'up')), el('shade'), el('pi', ART.piano), el('stars3', ART.star + ART.star + ART.star)], says: ['Ζόμπι: Μμμ… μυαλάααα…', 'Τζον: Ήθελε κάποιος μουσική;'] },
  { cls: 'lady', title: 'Εν τω μεταξύ, στον φράχτη', cast: () => [el('z walker', person('zombie', 'idle', 'front')), el('la', ITEMS.dog), txt('bark', 'ΓΑΒ!')], says: ['Ζόμπι: Μμμ… σκυλάκι…', 'Τομ: Τρία κιλά είναι. Όλα νεύρα.'] },
  { cls: 'ufo', title: 'Εν τω μεταξύ, πάνω από τον δρόμο', cast: () => [el('beam'), el('z walker', person('zombie', 'idle', 'front')), el('uf', ITEMS.flip), txt('review', '★☆☆☆☆')], says: ['Ζόμπι: Μμμ… φωτάκια…', 'Αϊρίν: Τον επέστρεψαν. Είχαν και απόδειξη.'] }
];

/* small prizes from what really happened in this game. Pure: every phone reaches the same answer */
export function awards(players) {
  const min = (f, ok = () => true) => players.filter(x => f(x) != null && ok(x)).sort((a, b) => f(a) - f(b) || a.id - b.id)[0], out = [];
  const slow = min(x => x.avg == null ? null : -x.avg, x => x.given > 1);
  if (slow && players.length > 1) out.push({ p: slow, art: 'snail', title: 'Το Χρυσό Σαλιγκάρι', text: `Μέσος χρόνος ${secs(slow.avg)}. Το σαλιγκάρι ρώτησε αν όλα είναι καλά.` });
  const oops = min(x => x.oops);
  if (oops) out.push({ p: oops, art: 'buzzer', title: 'Το Γρήγορο Κουμπί', text: `Απάντηση σε ${secs(oops.oops)}. Λάθος, αλλά σε ${secs(oops.oops)}!` });
  const hit = min(x => -x.hits, x => x.hits > 0);
  if (hit) out.push({ p: hit, art: 'helmet', title: 'Ο Μαγνήτης της γειτονιάς', text: hit.hits === 1 ? 'Έφαγε μία ρίψη. Το κράνος έρχεται με το ταχυδρομείο.' : `Έφαγε ${hit.hits} ρίψεις. Κάποιος να φέρει κράνος.` });
  const fast = min(x => x.best);
  if (fast) out.push({ p: fast, art: 'bolt', title: 'Η Αστραπή', text: `Σωστή απάντηση σε ${secs(fast.best)}. Ελέγχουμε για ντόπινγκ.` });
  const arm = min(x => -x.thrown, x => x.thrown > 1);
  if (arm) out.push({ p: arm, art: 'star', title: 'Το Χρυσό Χέρι', text: `Πέταξε πράγματα ${arm.thrown} φορές. Η γειτονιά κλείδωσε τα έπιπλα.` });
  return out;
}
const card = a => { const e = el('award', portrait(a.p.char, a.art === 'bolt' || a.art === 'star' ? 'smug' : 'sad')), t = el('', '', [txt('gold', a.title), txt('who', a.p.name), txt('dim', a.text)]); e.append(t, el('prize', ART[a.art])); return e; };

export function breakScene(s) {
  const n = s.round + Math.floor((s.qn + 1) / 3), k = SCENES[n % SCENES.length], list = awards(s.players), a = list[n % (list.length || 1)];
  const street = el('street ' + k.cls, svg(70, 8, sky(70, 62, 8) + house), [el('bobw', portrait('bob', 'happy')), ...k.cast(), ...k.says.map((t, i) => txt('say s' + i, t))]);
  const box = el('scene', '', [txt('title', k.title), street]);
  if (a) box.append(card(a));
  box.style.setProperty('--d', -s.elapsed + 'ms');
  return box;
}

/* ---- the winner ---- */
const tower = svg(100, 14, sky(100, 90, 14) + `<rect x="22" y="42" width="56" height="48" fill="#fff1d0"/><path d="M14 43L30 27h40l16 16z" fill="#d9534f"/><path d="M36 27v16M50 27v16M64 27v16" stroke-width=".6" fill="none"/>
<rect x="27" y="48" width="19" height="17" rx="1.500" fill="#ffe08a"/><rect x="54" y="66" width="19" height="17" rx="1.500" fill="#ffe08a"/>${win(55, 49, 14, 11, false)}<rect x="30" y="71" width="12" height="19" rx="1" fill="#8b5a3c"/><circle cx="39" cy="81" r=".9" fill="#ffcf4a"/>
<g stroke-width="1.400"><path d="M80 90L73 30M87 90L80 30" fill="none"/><path d="M79 82h7M78 74h7M77 66h7M76 58h7M75 50h7M74 42h7" fill="none"/></g>`);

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
  const names = top.map(p => p.name).join(' και ');
  const box = el('scene final' + (won ? ' won' : ''), '', [
    el('trophy', ART.cup, [el('', '', [txt('gold', won ? (top.length > 1 ? 'Ισοπαλία στην κορυφή!' : 'Νίκησες!') : top.length > 1 ? 'Ισοπαλία στην κορυφή' : 'Η πρωτιά πάει στη στέγη'), txt('champ' + (top.length > 1 ? ' many' : ''), names)])]),
    el('street party', tower, [...kids, sheet]),
    txt('dim center', won ? 'Κερδίζεις το δικαίωμα να κοκορεύεσαι μέχρι το επόμενο παιχνίδι.' : `Βραβείο: κοκόρεμα με άδεια, μέχρι το επόμενο παιχνίδι. ${top[0].name}: «${PEOPLE[top[0].char].win[0]}»`)
  ]);
  const list = awards(s.players);
  if (list.length) box.append(el('awards', '', list.slice(0, 4).map(card)));
  return box;
}
