/* Bob's neighbours, the same people as in Bob's House Defense, drawn in the same way: flat colours, one thick dark line.
   Everything is drawn here as SVG text; nothing is loaded from anywhere. */
import { ART, ITEMS } from './items.js';
export { ART, ITEMS };
const O = '#16122e', SKIN = '#ffcf9e', TAN = '#e0a878';
const c = (x, y, r, f = 'none', w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${w}"/>`;
const p = (d, f = 'none', w = 3) => `<path d="${d}" fill="${f}" stroke-width="${w}"/>`;
const r = (x, y, w, h, rx, f, s = 3, t = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke-width="${s}"${t && ` transform="${t}"`}/>`;
const e = (x, y, a, b, f, w = 3) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke-width="${w}"/>`;
const flat = s => `<g stroke="none">${s}</g>`;
const g = (cls, s) => `<g class="${cls}">${s}</g>`;

const bee = (x, y) => `<g class="bee"><g transform="translate(${x} ${y})">${e(-1, -4, 3, 4, '#e8f6ff', 1.3)}${e(3, -4, 3, 4, '#e8f6ff', 1.3)}${e(0, 0, 5.5, 4, '#ffcf4a', 1.8)}${p('M-1-3.6v7M2.4-3.2v6.4', 'none', 1.8)}</g></g>`;
const bolt = (x, y, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="M4-10-5 2h5l-3 9 9-13H1z" fill="#ffe27a" stroke-width="${2 / k}"/>`;
const pencil = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${r(-2.5, -13, 5, 20, 1, '#f2c14e', 2)}${r(-2.5, -16, 5, 4, 1, '#f29bc0', 2)}</g>`;

/* eyes and mouth change with the mood: idle, happy, sad, smug */
const eye = (x, y, R, k, mood) => mood === 'happy' && R < 9 ? p(`M${x - 5} ${y + 2}q5-8 10 0`, 'none', 3.4)
  : `<g class="eye" style="transform-origin:${x}px ${y}px">${c(x, y, R, '#fff', 2.4)}${flat(`<circle cx="${x + (mood === 'smug' ? 2.4 : 0)}" cy="${y + (mood === 'sad' ? 2.2 : 0)}" r="${k}" fill="${O}"/><circle cx="${x + 1.4 + (mood === 'smug' ? 2.4 : 0)}" cy="${y - 1.6 + (mood === 'sad' ? 2.2 : 0)}" r="${k * 0.33}" fill="#fff"/>`)}</g>`;
const mouth = (mood, y = 63, gap = false) => ({
  idle: p(`M42 ${y}q8 6 16-1`),
  smug: p(`M42 ${y + 2}q10 3 17-6`),
  sad: p(`M41 ${y + 4}q4-6 9-2t9-1`),
  happy: `<path d="M38 ${y - 3}h24q-1 14-12 14t-12-14z" fill="#8c2438" stroke-width="3"/>${flat(`<rect x="41" y="${y - 1.6}" width="18" height="4" fill="#fff"/><ellipse cx="50" cy="${y + 7}" rx="6" ry="3" fill="#f27a8a"/>${gap ? `<rect x="47.5" y="${y - 1.6}" width="5" height="4.4" fill="#8c2438"/>` : ''}`)}`
})[mood];
const tear = mood => mood === 'sad' ? `<path class="tear" d="M68 54q5 7 0 10-5-3 0-10z" fill="#9fd8ff" stroke-width="2"/>` : '';
const cheeks = (a = '#ff9d8a') => flat(`<ellipse cx="31" cy="60" rx="4.5" ry="3" fill="${a}"/><ellipse cx="69" cy="60" rx="4.5" ry="3" fill="${a}"/>`);
const brows = (mood, col = O, w = 4) => { const a = { sad: [3, -3], smug: [2, -4], happy: [-2, -2], idle: [0, 0] }[mood]; return `<g stroke="${col}">${p(`M33 ${38 + a[0]}q6-3 12 ${mood === 'sad' ? -3 : 0}`, 'none', w)}${p(`M55 ${38 + a[1] + (mood === 'sad' ? 3 : 0)}q6-3 12 ${mood === 'sad' ? 3 : 0}`, 'none', w)}</g>`; };
const plain = (mood, o = {}) => eye(40, 49, o.R ?? 7.5, o.k ?? 3.6, mood) + eye(60, 49, o.R2 ?? o.R ?? 7.5, o.k2 ?? o.k ?? 3.6, mood) + (o.mouth ?? mouth(mood, 64, o.gap));
const head = f => c(50, 50, 27, f, 3.5);

const FACES = {
  maria: m => `${c(50, 6, 14, '#dcd7ec')}${p('M41 3q9-8 17 0M42 10q8-6 15 0', 'none', 2)}${[[22, 34, 11], [17, 49, 10], [20, 63, 8], [78, 34, 11], [83, 49, 10], [80, 63, 8]].map(q => c(...q, '#dcd7ec')).join('')}${e(50, 52, 30, 27, SKIN, 3.5)}${[[33, 27, 10], [67, 27, 10], [50, 22, 12]].map(q => c(...q, '#dcd7ec')).join('')}${p('M44 21q6-5 11 0M28 27q4-4 8-1M64 27q4-4 8-1', 'none', 2)}${flat('<g fill="#ff8d8a" opacity=".85"><ellipse cx="29" cy="62" rx="7" ry="5"/><ellipse cx="71" cy="62" rx="7" ry="5"/></g>')}<g stroke="#a9a1c4">${p(m === 'sad' ? 'M31 39q6-6 11-6M58 33q6 0 11 6' : 'M31 37q6-5 12-2M57 35q6-3 12 2', 'none', 3.6)}</g>${eye(39, 48, 7, 3.6, m)}${eye(61, 48, 7, 3.6, m)}${flat('<g fill="#9fd8ff" opacity=".45"><path d="M27 54h21q-1 11-10.500 11T27 54zM52 54h21q-1 11-10.500 11T52 54z"/></g>')}<g stroke="#8a5fc0">${p('M27 54h21q-1 11-10.500 11T27 54zM52 54h21q-1 11-10.500 11T52 54zM48 55q2-2 4 0M27 54l-6-3M73 54l6-3', 'none', 2.4)}</g>${c(50, 60, 4.5, '#ffb98a', 2.4)}${flat('<circle cx="48.500" cy="58.500" r="2.200" fill="#fff"/>')}<g transform="translate(0 4)">${mouth(m, 67)}</g>${p('M35 69q-1 4 1 7M65 69q1 4-1 7', 'none', 1.8)}${c(19, 73, 3.4, '#fff', 2)}${c(81, 73, 3.4, '#fff', 2)}`,
  niko: m => `${c(22, 54, 7, SKIN)}${c(78, 54, 7, SKIN)}${head(SKIN)}${plain(m, { R: 8.5, k: 4.6, gap: true })}${flat('<g fill="#d08a5a"><circle cx="30" cy="59" r="1.5"/><circle cx="34" cy="62" r="1.5"/><circle cx="29" cy="64" r="1.5"/><circle cx="70" cy="59" r="1.5"/><circle cx="66" cy="62" r="1.5"/><circle cx="71" cy="64" r="1.5"/></g>')}${p('M20 42C18 8 82 8 80 42z', '#d9534f', 3.5)}${p('M22 40C6 38-2 45 1 50c14 2 34-4 48-9z', '#b63d3a', 3.5)}${c(50, 15, 3.5, '#ffcf4a', 2.4)}<g transform="rotate(20 74 18)">${r(69, 4, 10, 24, 2, '#3d7edb', 2.6)}${p('M69 11h10M69 19h10', 'none', 2.4)}${p('M74 4q0-6 5-8', 'none', 2.4)}</g>${g('spark', p('M83-9l2 5 5 1-4 3 1 5-4-3-5 2 2-5-3-4h5z', '#ffe27a', 1.8))}`,
  john: m => `<g transform="translate(13 27) scale(.74)">${r(22, 20, 56, 60, 20, TAN, 4)}${p('M22 38q0-24 28-24t28 24l-5 3q-1-13-10-14-13 5-26 0-9 1-10 14z', '#3d2a1e', 4)}${p('M22 52q0 34 28 34t28-34q-6 4-10 4-6-5-18-5t-18 5q-6 0-10-4z', '#3d2a1e', 4)}${flat(`<path d="M39 61h22v${m === 'happy' ? 12 : 7}q-11 5-22 0z" fill="#8c2438"/><rect x="41" y="61" width="18" height="4.500" fill="#fff"/>`)}${p(m === 'sad' ? 'M39 67q11-8 22 0' : 'M39 61h22', 'none', 3.4)}${eye(40, 43, 7, 3.4, m)}${eye(60, 43, 7, 3.4, m)}<g stroke="#3d2a1e">${p(m === 'sad' ? 'M31 34l13-4M69 34l-13-4' : 'M31 30l13 4M69 30l-13 4', 'none', 6)}</g><path class="tear" d="M80 26q5 7 0 10-5-3 0-10z" fill="#9fd8ff" stroke-width="2.400"/></g>`,
  sofia: m => `<g transform="translate(-9 0)">${c(21, 24, 13, '#6b3d2e')}${c(79, 24, 13, '#6b3d2e')}${p('M12 14l-6-7M22 10l0-9M88 14l6-7M78 10l0-9')}${g('puff', c(24, -4, 5, '#d8d3ea', 2.2) + c(80, -6, 4, '#d8d3ea', 2.2))}${head(SKIN)}${p('M22 48C18 14 82 14 78 48 70 34 58 38 46 29 40 38 28 38 22 48z', '#6b3d2e')}${plain(m, { R: 9, k: 3.4, R2: 9, k2: 5 })}${p('M30 43l-4-3M70 43l4-3', 'none', 2.4)}<g transform="rotate(-4 50 29)">${r(26, 21, 22, 14, 6, '#9fd8ff')}${r(52, 21, 22, 14, 6, '#9fd8ff')}${p('M48 28h4M30 32l6-8M56 32l6-8', 'none', 2.4)}</g>${flat('<path d="M29 60q8-3 10 1t-6 5-4-6z" fill="#5b5570"/>')}</g>`,
  eleni: m => `${head(SKIN)}${cheeks()}${plain(m)}${flat('<path d="M10 28h80l-6 52q-34 12-68 0z" fill="#fff1d0" opacity=".28"/>')}<g opacity=".55">${p('M22 30l3 50M36 32l1 52M50 32v53M64 32l-1 52M78 30l-3 50M16 46q34 8 68 0M18 62q32 8 64 0', 'none', 1.4)}</g>${e(50, 28, 46, 10, '#f2c14e', 3.5)}${p('M27 26C27-2 73-2 73 26q-23 7-46 0z', '#f2c14e', 3.5)}${p('M28 21q22 7 44 0', 'none', 5)}${bee(10, 10)}${bee(91, 52)}${bee(50, 57)}`,
  tania: m => `${p('M70 30q22-14 26 4 12 6 4 17 6 12-6 16-3 11-13 6-8-4-4-12-9-3-6-12-5-8-1-19z', '#3f2a56', 3.5)}${p('M81 36q8 2 9 9M80 50q9 0 12 6', 'none', 2)}${c(76, 38, 5.5, '#ff8a3d', 2.6)}${p('M22 40q-8 14-4 30 3 8 12 8l4-34zM78 40q6 12 3 26-3 8-11 9l-4-31z', '#3f2a56')}${head(SKIN)}${p('M23 46q4-16 27-16t27 16q-9-7-18-8-9 7-24 3-7 1-12 5z', '#3f2a56', 2.8)}${flat('<g fill="#ff9d8a"><ellipse cx="32" cy="62" rx="5" ry="3.400"/><ellipse cx="68" cy="62" rx="5" ry="3.400"/></g>')}${p('M31 45l-5-3M33 42l-4-5M69 45l5-3M67 42l4-5', 'none', 2.6)}${eye(40, 51, 8.5, 4.2, m)}${eye(60, 51, 8.5, 4.2, m)}<g transform="translate(0 1)">${m === 'happy' ? mouth(m, 66) : `<g stroke="#c8324a">${mouth(m, 66)}</g>`}</g>${p('M22 34C20 6 80 6 78 34q-28-11-56 0z', '#3d7edb', 3.5)}${p('M20 35q30-14 60 0 4 4-2 5-28-11-56 0-6-1-2-5z', '#2f63b0', 3.2)}${bolt(35, 22, .8)}${r(47, 10, 17, 13, 4, '#5b5570', 2.8)}${c(55.5, 16.5, 5, '#ffe27a', 2.4)}`,
  max: m => `${p('M26 36L28-4q22-7 44 0l2 40z', '#2b2440')}${head(TAN)}${p('M20 48C18 2 82 2 80 48', 'none', 11)}<g stroke="#ff5d73">${p('M20 48C18 2 82 2 80 48', 'none', 5)}</g>${r(8, 38, 17, 30, 7, '#ff5d73', 3.5)}${r(75, 38, 17, 30, 7, '#ff5d73', 3.5)}${flat('<path d="M26 42h48v5h-4v5h-5v5H55v-5h-4v-5h-2v5h-4v5H35v-5h-5v-5h-4z" fill="#16122e"/><path d="M34 45h4v4h-4zM38 49h4v4h-4zM60 45h4v4h-4zM64 49h4v4h-4z" fill="#fff"/>')}${mouth(m, 65)}${m === 'happy' ? flat('<rect x="53" y="63.4" width="4" height="4" fill="#ffcf4a"/>') : ''}`,
  paul: m => `${head(TAN)}${p('M24 40q-3 18 6 34M76 40q3 18-6 34', 'none', 3.4)}${eye(40, 49, 7, 3.4, m)}${eye(60, 49, 7, 3.4, m)}<g stroke="#f4f0ff">${p(m === 'sad' ? 'M31 41l13-4M69 41l-13-4' : 'M31 37l13 3M69 37l-13 3', 'none', 6)}</g>${m === 'happy' ? flat('<ellipse cx="50" cy="71" rx="9" ry="7" fill="#8c2438"/>') : ''}${c(50, 58, 6, '#d98a6a', 2.6)}${p('M50 62C42 57 34 61 28 68q-6 4-11 0 3 11 15 10 11-1 18-9 7 8 18 9 12 1 15-10-5 4-11 0C66 61 58 57 50 62z', '#f4f0ff')}${p('M66 5q2-16 14-19 3 11-7 20zM73 8q8-10 18-6-3 10-15 11z', '#8cc94f', 2.6)}${c(62, 0, 4.5, '#fff', 2)}${flat('<circle cx="62" cy="0" r="2" fill="#ffcf4a"/>')}${p('M19 34C17-4 83-4 81 34z', '#5f6f3a', 3.5)}${flat('<g fill="#3f4d28"><path d="M28 18q8-9 14-3t-4 9-10-6z"/><path d="M56 12q9-3 11 4t-8 6-3-10z"/><path d="M44 27q6-4 11 0t-5 5-6-5z"/></g><g fill="#a89a5e"><path d="M46 8q6-3 8 2t-6 3-2-5z"/><path d="M66 25q7-3 9 2t-6 3-3-5z"/><path d="M25 27q5-2 7 2t-5 2-2-4z"/></g>')}${p('M14 34q36-9 72 0 2 6-4 6-32-8-64 0-6 0-4-6z', '#4d5b2f', 3.4)}`,
  yannis: m => `${head(TAN)}${eye(38, 47, 8, 3.8, m)}${mouth(m, 67)}${p('M12 32q38-12 76 0-4 9-14 6-24-7-48 0-10 3-14-6z', '#8b5a3c', 3.5)}${p('M26 31C26 0 74 0 74 31q-24-7-48 0z', '#a56b48', 3.5)}${p('M27 25q23-7 46 0', 'none', 4.5)}${p('M64 6q8-14 18-8-4 10-16 12z', '#c9e265', 2.6)}${c(68, 52, 21, '#b9824a', 3.5)}${c(68, 52, 16.5, '#f2c14e')}${c(68, 52, 13, '#fff')}<g class="look">${c(68, 52, 7.5, '#5fa88f', 2.4)}${flat(`<circle cx="68" cy="52" r="4" fill="${O}"/><circle cx="70" cy="50" r="1.7" fill="#fff"/>`)}</g>`,
  irene: m => `${p('M50-6c18-6 30 4 34 14 14 6 14 20 9 28 9 12 4 24-4 28 2 14-8 22-18 20H29C19 86 9 78 11 64 3 60-2 48 7 36 2 28 2 14 16 8 20-2 32-12 50-6z', '#c1503f', 3.5)}${head(SKIN)}${p('M22 48C20 16 80 16 78 48q-4-10-13-12-6 5-14-1-6 6-14 2-9 2-15 11z', '#c1503f')}${plain(m, { R: 7, k: 3.4, R2: 10.5, k2: 2.6 })}${brows('smug', '#8e3329', 3.4)}${pencil(22, 10, -38)}${pencil(80, 14, 34)}<g class="orbit">${e(50, -4, 15, 5, '#8fa3b8', 2.4)}${p('M42-6q8-13 16 0z', '#9ff0d0', 2.4)}${flat('<circle cx="42" cy="-3" r="1.6" fill="#ffe27a"/><circle cx="50" cy="-1.6" r="1.6" fill="#ffe27a"/><circle cx="58" cy="-3" r="1.6" fill="#ffe27a"/>')}</g>`,
  tom: m => `${head(SKIN)}${plain(m, { mouth: m === 'happy' ? mouth(m, 68) : p(m === 'sad' ? 'M44 72q6-5 12 0' : 'M44 71q6 4 12 0') })}${p('M50 60c-8-4-15 0-18 7 8 3 14 1 18-3 4 4 10 6 18 3-3-7-10-11-18-7z', '#7a4b2e')}${p('M20 40C20 14 80 14 80 40q-30-10-60 0z', '#5f7f3a', 3.5)}${p('M21 38q-7 14-3 26 9 1 11-6-3-12-1-22zM79 38q7 14 3 26-9 1-11-6 3-12 1-22z', '#d9c9a0')}<g class="wobble">${e(50, 14, 17, 10, '#6b5a78', 3)}${c(50, 3, 12, '#c98a4a')}${p('M39-3l-6-11 11 4zM61-3l6-11-11 4z', '#8b5a3c', 2.6)}${flat(`<circle cx="45.500" cy="1" r="2.400" fill="${O}"/><circle cx="54.500" cy="1" r="2.400" fill="${O}"/><ellipse cx="50" cy="6" rx="3" ry="2.200" fill="${O}"/>`)}${p('M47 10q3 9 6 0z', '#f27a8a', 2)}${p('M50-9l-8-5v9zM50-9l8-5v9z', '#ff5d73', 2)}</g>`,
  ross: m => `${c(23, 53, 6, TAN)}${c(77, 53, 6, TAN)}${head(TAN)}${flat('<path d="M24 58q3 19 26 19t26-19q-7 5-12 2-7-4-14-3-7-1-14 3-5 3-12-2z" fill="#8e5a3c" opacity=".75"/>')}${eye(40, 47, 7.5, 3.6, m)}${eye(60, 47, 7.5, 3.6, m)}<g stroke="#6b3d2e">${p(m === 'sad' ? 'M32 39l11-4M68 39l-11-4' : 'M32 36q6-4 11 0M57 34q6-5 11-1', 'none', 5)}</g>${c(50, 56, 5, '#d98a6a', 2.6)}<g transform="translate(0 2)">${mouth(m, 66)}</g><g stroke="#5b5570">${m === 'happy' ? '' : p('M58 68l13 4M71 69l-1.500 6', 'none', 3)}</g><g transform="rotate(20 30 62)">${r(22, 58, 16, 7, 3, '#fff1d0', 2.2)}${p('M28 58v7M32 58v7', 'none', 1.4)}</g><g transform="translate(20 42) rotate(-62)">${r(-15, -3, 24, 6, 1, '#f2c14e', 2.4)}${p('M9-3l7 3-7 3z', '#ffcf9e', 2.2)}</g>${p('M22 34C20 2 80 2 78 34z', '#ff8a3d', 3.5)}${p('M43 10q7-3 14 0v23H43z', '#ffb06a', 2.8)}${p('M15 34q35-8 70 0 3 6-4 7-31-9-62 0-7-1-4-7z', '#ff8a3d', 3.4)}${p('M29 17l5 4-4 4 5 3', 'none', 2.2)}`,
  bob: m => `${head(SKIN)}${plain(m)}${p('M22 42C20 10 80 10 78 42z', '#d9534f', 3.5)}${p('M50 42h46q-3-9-20-10z', '#b63d3a', 3.5)}`,
  zombie: m => `${p('M24 34L14 14l16 6L36-2l12 16L62-4l4 18 18-6-8 26z', '#ffe27a')}${head('#8cc94f')}${eye(38, 48, 10, 3, 'idle')}${eye(62, 47, 7, 2.6, 'idle')}${p('M36 67l6 3 6-4 6 4 8-3', 'none', 3)}${p('M66 32l8 6M72 30l-4 9', 'none', 2)}`
};

/* jacket and shirt; for some, a whole costume drawn over it: for the bust, and for the full figure */
const BODY = {
  maria: ['#8a5fc0', '#8a5fc0'], niko: ['#ffcf4a', '#ff8a3d'], john: ['#d9534f', '#d9534f'], sofia: ['#f4f0ff', '#c9e265'], eleni: ['#fff1d0', '#f2c14e'], tania: ['#ffcf4a', '#ffcf4a'],
  max: ['#2b2440', '#ff5d73'], paul: ['#6d7d42', '#6d7d42'], yannis: ['#5fa88f', '#fff1d0'], irene: ['#f4f0ff', '#b06fd8'], tom: ['#b9824a', '#5f7f3a'], ross: ['#c94a44', '#c94a44'],
  bob: ['#3d7edb', '#3d7edb'], zombie: ['#6a5cab', '#6a5cab']
};
const dots = (list, f, R = 2) => flat(list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${R}" fill="${f}"/>`).join(''));
const camo = list => flat(list.map(([x, y, k, f]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-6 0q2-6 8-4t5 6-7 3-6-5z" fill="${f}"/>`).join(''));
const DK = '#3f4d28', KH = '#a89a5e', DENIM = '#3f62a8';
const WEAR = {
  maria: {
    bust: dots([[22, 90], [30, 99], [20, 101], [78, 90], [70, 99], [82, 101], [32, 86], [68, 86]], '#ffcf4a', 2.2) + p('M33 78q17 15 34 0l3 9q-20 14-40 0z', '#fff', 2.6) + p('M36 91h28v16H36z', '#fff1d0', 2.6) + c(50, 89, 3.6, '#ff5d73', 2.2),
    full: dots([[32, 90], [31, 104], [33, 119], [68, 90], [69, 104], [67, 119]], '#ffcf4a', 2) + p('M36 76q14 12 28 0l2 7q-16 11-32 0z', '#fff', 2.4) + p('M36 94h28v28q-14 7-28 0z', '#fff1d0', 2.6) + p('M44 104h12v9H44z', '#fff', 2)
  },
  john: { bust: '', full: r(26, 112, 48, 9, 2, '#3d2a1e', 2.8) + r(43, 110, 14, 13, 3, '#ffcf4a', 2.6) },
  tania: {
    bust: p('M32 76v30h36V76l-7 0v12H39V76z', '#3d7edb', 3) + r(42, 92, 16, 14, 3, '#2f63b0', 2.4) + bolt(50, 100, .62) + c(36, 88, 2.6, '#a9bccf', 1.8) + c(64, 88, 2.6, '#a9bccf', 1.8),
    full: p('M35 75v14h30V75h7v39q0 16-14 16H42q-14 0-14-16V75z', '#3d7edb', 3) + r(42, 94, 16, 15, 3, '#2f63b0', 2.4) + bolt(50, 102, .66) + r(28, 114, 44, 6, 1, '#5b5570', 2.2)
  },
  paul: {
    bust: camo([[24, 90, 1, DK], [33, 101, 1, KH], [75, 89, 1, KH], [67, 101, 1, DK], [84, 101, 1, DK]]) + p('M36 77l14 14-10 6-10-17zM64 77L50 91l10 6 10-17z', '#5f6f3a', 2.8) + p('M50 91v14', 'none', 2.4) + p('M13 86l14-7 4 6-15 7zM87 86l-14-7-4 6 15 7z', '#ffcf4a', 2.6) + p('M64 95h14v4H64z', '#ff5d73', 2) + c(68, 102, 3, '#ffcf4a', 2) + c(75, 102, 3, '#a9bccf', 2),
    full: camo([[34, 97, .9, DK], [66, 118, 1, DK], [35, 122, .8, KH], [66, 104, .7, KH]]) + p('M38 75l12 13-9 6-8-16zM62 75L50 88l9 6 8-16z', '#5f6f3a', 2.6) + p('M50 88v24', 'none', 2.4) + r(26, 111, 48, 8, 2, '#3d3852', 2.6) + r(44, 109, 12, 12, 2, '#ffcf4a', 2.4) + p('M57 98h12v3.500H57z', '#ff5d73', 1.8) + c(61, 104, 2.6, '#ffcf4a', 1.8) + c(67, 104, 2.6, '#a9bccf', 1.8)
  },
  ross: {
    bust: `<g stroke="#7d2a2a">${p('M23 84v22M31 79v27M70 79v27M79 84v22M17 93h16M67 93h17M15 101h16M69 101h17', 'none', 1.8)}</g>` + p('M31 77v29h38V77l-7 0v12H38V77z', DENIM, 3) + c(35, 88, 2.8, '#ffcf4a', 2) + c(65, 88, 2.8, '#ffcf4a', 2) + r(42, 94, 17, 12, 2, '#34528f', 2.2) + r(45, 85, 4, 12, 1, '#ff5d73', 2) + r(52, 87, 4, 10, 1, '#fff1d0', 2),
    full: `<g stroke="#7d2a2a">${p('M31 80v20M69 80v20M27 88h8M65 88h8', 'none', 1.8)}</g>` + p('M35 75v14h30V75h6v39q0 16-14 16H43q-14 0-14-16V75z', DENIM, 3) + r(42, 93, 16, 12, 2, '#34528f', 2.2) + r(25, 110, 50, 9, 2, '#8b5a3c', 2.8) + r(28, 113, 12, 14, 2, '#a56b48', 2.6) + p('M31 113v-7M36 113v-9', 'none', 2.6) + r(60, 113, 12, 14, 2, '#a56b48', 2.6) + c(66, 119, 3.6, '#ffcf4a', 2)
  }
};
const SOFA = p('M12-6q0-14 12-14h52q12 0 12 14v10H12z', '#f29bc0', 3.4) + p('M50-20v20', 'none', 2.4) + r(12, -3, 76, 13, 4, '#e06aa0', 3.4) + r(4, -9, 15, 21, 6, '#e06aa0', 3.4) + r(81, -9, 15, 21, 6, '#e06aa0', 3.4) + p('M14 12v4M86 12v4', 'none', 5) + r(60, -13, 13, 11, 3, '#ffcf4a', 2.6, 'rotate(12 66 -8)');
const LIFT = `${[['M22 94Q2 84 10 58 8 36 21 17', 'M22 94Q2 84 10 58 8 36 21 17'], ['M78 94q20-10 12-36 2-22-11-41', '']].map(([d]) => `<path d="${d}" fill="none" stroke-width="20"/><path d="${d}" fill="none" stroke="${TAN}" stroke-width="13"/>`).join('')}${p('M13 66q5 3 9-1M87 66q-5 3-9-1', 'none', 2.4)}<path d="M10 44q-5-6-1-8 2-1 3 1 2-2 4 0 3 3-3 8z" transform="translate(1 6)" fill="#ff5d73" stroke-width="1.800"/>`;
/* what they hold; the hand is at 0,0 */
const HOLD = {
  maria: `<g transform="rotate(-62)">${r(-15, -5.5, 44, 11, 5, '#c98f55')}${r(-24, -2.6, 9, 5.2, 2.6, '#8b5a3c', 2.4)}${r(29, -2.6, 9, 5.2, 2.6, '#8b5a3c', 2.4)}</g>`,
  ross: `<g transform="rotate(14)">${r(-3.4, -30, 6.8, 42, 3, '#c98f55')}${p('M-14-40h20q9 0 11 8-7-2-11 3h-20z', '#a9bccf')}</g>`,
  sofia: `<g transform="translate(0 6)">${p('M-6-24h12v18l15 25q3 9-7 9h-28q-10 0-7-9L-6-6z', '#e8f6ff')}${flat('<path d="M-10 3h20l9 16q2 6-5 6h-28q-7 0-5-6z" fill="#c9e265"/>')}${g('puff', c(-5, 14, 3.2, '#f4ffc4', 1.8) + c(6, 9, 2.4, '#f4ffc4', 1.8) + c(3, 19, 2, '#f4ffc4', 1.6))}${r(-8.5, -28, 17, 6, 3, '#e8f6ff', 2.6)}${g('puff', c(-3, -35, 4.5, '#c9e265', 2.2) + c(5, -42, 3.4, '#c9e265', 2) + c(-2, -50, 2.4, '#c9e265', 1.8))}</g>`,
  tania: `${p('M0 8q2 16 12 12t4-14', 'none', 5.5)}<g stroke="#ff5d73">${p('M0 8q2 16 12 12t4-14', 'none', 2)}</g>${p('M-5-20v-9M5-20v-9', 'none', 7)}<g stroke="#ffe27a">${p('M-5-20v-9M5-20v-9', 'none', 3)}</g>${p('M-11-20h22v11q0 8-7 8h-8q-7 0-7-8z', '#ff5d73')}${g('zap', p('M0-32l-3-6 5-3-2-6M-11-33l-5-5M11-33l5-5', 'none', 5.5) + '<g stroke="#ffe27a">' + p('M0-32l-3-6 5-3-2-6M-11-33l-5-5M11-33l5-5', 'none', 2.4) + '</g>')}`
};
const hand = (who, x, y, R, skin) => (HOLD[who] ? `<g transform="translate(${x} ${y})">${HOLD[who]}</g>` : '') + c(x, y, R, skin);
const line2 = (d, col, w) => `<path d="${d}" fill="none" stroke-width="${w + 6}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
/* the arm that shows on the bust */
const REACH = {
  maria: () => line2('M80 104Q98 104 94 86', '#8a5fc0', 9) + hand('maria', 93, 82, 7, SKIN),
  ross: () => line2('M80 104Q96 104 91 82', '#c94a44', 9) + `<g transform="translate(90 78) rotate(-14) scale(.88)">${HOLD.ross}</g>` + c(90, 78, 7, TAN),
  sofia: () => line2('M72 104Q74 84 89 60', '#f4f0ff', 9) + `<g transform="translate(90 72)">${HOLD.sofia}</g>` + c(90, 57, 7, SKIN),
  tania: () => line2('M80 104Q98 106 96 94', '#ffcf4a', 9) + hand('tania', 94, 88, 7, '#ff8a3d'),
  paul: () => line2('M84 104q22-10 14-30L84 48', '#6d7d42', 9) + `<g transform="rotate(-32 80 42)">${r(68, 37, 19, 10, 5, TAN, 2.8)}</g>`
};

const G = (box, cls, body) => `<svg class="art ${cls}" viewBox="${box}" aria-hidden="true"><g stroke="${O}" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
export const portrait = (who, mood = 'idle') => {
  const [a, b] = BODY[who] ?? BODY.bob, shirt = WEAR[who] ? '' : `<path d="M41 78l9 10 9-10v24H41z" fill="${b}" stroke-width="2.600"/>`;
  return G('-6 -22 112 124', mood, `${who === 'john' ? LIFT : ''}<path d="M14 106c0-22 14-30 36-30s36 8 36 30z" fill="${a}" stroke-width="3.500"/>${shirt}${WEAR[who]?.bust ?? ''}${(FACES[who] ?? FACES.bob)(mood)}${who === 'john' ? `<g class="heave">${SOFA}</g>${c(21, 15, 7, TAN)}${c(79, 15, 7, TAN)}` : ''}${REACH[who]?.() ?? ''}`);
};
/* the whole person, for the street, the breaks and the final */
export const person = (who, mood = 'idle', arms = 'down') => {
  const [a, b] = BODY[who] ?? BODY.bob, skin = who === 'zombie' ? '#8cc94f' : ['john', 'max', 'paul', 'yannis', 'ross'].includes(who) ? TAN : SKIN, strong = who === 'john';
  const arm = { down: 'M28 92Q14 102 18 118M72 92q14 10 10 26', up: 'M28 94Q8 84 8 64M72 94q20-10 20-30', front: 'M30 94L-4 90M36 102L0 104' }[arms];
  const hands = { down: [[18, 119], [82, 119]], up: [[8, 62], [92, 62]], front: [[-6, 90], [-2, 104]] }[arms], glove = who === 'tania' ? '#ff8a3d' : skin;
  const limb = strong ? LIFT : `<path d="${arm}" fill="none" stroke-width="13"/><path d="${arm}" fill="none" stroke="${a}" stroke-width="7"/>`;
  const fists = strong ? `<g class="heave">${SOFA}</g>${c(21, 15, 7, TAN)}${c(79, 15, 7, TAN)}` : c(...hands[0], 6, glove) + hand(arms === 'front' ? '' : who, ...hands[1], 6, glove);
  const shirt = WEAR[who] ? '' : `<path d="M41 78l9 12 9-12v50H41z" fill="${b}" stroke-width="2.600"/>`;
  return G('-12 -24 124 178', mood, `<path d="M41 124v24M59 124v24" fill="none" stroke-width="11"/>${arms === 'front' ? '' : limb}<rect x="26" y="74" width="48" height="56" rx="16" fill="${a}" stroke-width="3.500"/>${shirt}${WEAR[who]?.full ?? ''}${(FACES[who] ?? FACES.bob)(mood)}${arms === 'front' ? limb : ''}${fists}`);
};

/* item: what this neighbour throws. Texts are in English here; the other languages are in lang/ */
export const PEOPLE = {
  maria: { name: 'Grandma Maria', bio: 'Has rolled dough tougher than you.', item: 'flour', throws: 'a floury rolling pin', does: 'Flour all over the screen. Wipe it off with your finger.',
    win: ['Even my saucepan knows that.', 'In my day we learned that in the cradle.'], lose: ['I got mixed up. My mind was on the oven.', 'Who cleaned my glasses with oil?'] },
  niko: { name: 'Little Niko', bio: 'Nine years old. Nobody admits to buying him the firecrackers.', item: 'rocket', throws: 'firecrackers', does: 'They keep going off over the answers. Tap each one to put it out.',
    win: ['My teacher said it! The one time I listened.', 'Best. Holiday. Ever.'], lose: ['We have not done that one yet.', 'The dog ate my answer.'] },
  john: { name: 'John', bio: 'Throws furniture. He ran out of his own, so now he throws yours.', item: 'sofa', throws: 'a sofa', does: 'It lands on the answers. Three shoves to move it.',
    win: ['Heavy question. I lifted it.', 'The brain. The hardest muscle of all.'], lose: ['I am going to throw something.', 'I apologise to the coffee table.'] },
  sofia: { name: 'Sofia', bio: 'Chemistry teacher. Her eyebrows should grow back any day now.', item: 'flask', throws: 'a flask from the lab', does: 'The letters melt. Pop the slimes to get them back.',
    win: ['Simple chemistry. And a little smoke.', 'I give myself full marks.'], lose: ['The experiment failed. Open a window.', 'That was not in the syllabus.'] },
  eleni: { name: 'Eleni', bio: 'Beekeeper. Knows every bee by its first name.', item: 'bees', throws: 'a swarm of bees', does: 'Bees all over the screen. Tap each one to shoo it away.',
    win: ['Stamatina whispered it to me. She is a bee.', 'A sweet win. Like honey.'], lose: ['Stamatina misled me.', 'I had a bee on my nose. Again.'] },
  tania: { name: 'Tania', bio: 'Electrician. Her hair can charge your phone.', item: 'dark', throws: 'a power cut', does: 'Lights out. Your finger is the torch: find the switch.',
    win: ['It came to me like a current.', 'Red wire. It is always the red one.'], lose: ['I short-circuited.', 'Have you tried turning me off and on again?'] },
  max: { name: 'DJ Max', bio: 'His speakers have their own postcode.', item: 'bass', throws: 'the bass', does: 'The screen jumps to the beat. Tap both speakers to unplug them.',
    win: ['Turn it up!', 'I heard it under the bass.'], lose: ['WHAT DID YOU SAY?', 'Who turned the music off?'] },
  paul: { name: 'Paul', bio: 'Retired soldier. Never took the uniform off, not even at the beach.', item: 'mud', throws: 'mud from his drone', does: 'Mud on the screen. Wipe it off with your finger.',
    win: ['Mission accomplished.', 'My moustache knew it.'], lose: ['Tactical retreat.', 'Who took the map?'] },
  yannis: { name: 'Yannis', bio: 'Sees everything. Except stairs.', item: 'tiny', throws: 'a telescope the wrong way round', does: 'Everything turns tiny. Three taps on the telescope to focus it.',
    win: ['I saw it coming since Tuesday.', 'Nothing gets past me.'], lose: ['I was looking through the wrong end.', 'I saw a lovely bird. Sorry.'] },
  irene: { name: 'Irene', bio: 'Scientist in the basement. It is perfectly safe. She said so twice.', item: 'flip', throws: 'a flying saucer', does: 'Gravity gives up and everything hangs upside down. Chase the saucer away with three taps.',
    win: ['Exactly as my calculations showed.', 'The aliens agree.'], lose: ['In another dimension that was right.', 'Do not press the red button.'] },
  tom: { name: 'Tom and Lady', bio: 'Tiny dog, enormous opinions. Tom just carries her around.', item: 'dog', throws: 'Lady', does: 'Lady runs back and forth and shuffles the answers. Tap her to catch her.',
    win: ['Lady found it. I pressed the button.', 'Woof. Meaning yes.'], lose: ['Lady pressed the wrong one.', 'She saw a cat. What could I do?'] },
  ross: { name: 'Ross', bio: 'Handyman. Whatever he fixes, he gets to fix again.', item: 'planks', throws: 'a quick repair', does: 'Planks nailed over the answers and a crooked screen. Pull the planks off.',
    win: ['A little crooked, but it holds!', 'A bit of tape fixes anything.'], lose: ['I will fix it. Give me a week.', 'There is a screw left over. Mine.'] }
};
export const CHARACTERS = Object.keys(PEOPLE);
export const itemOf = who => ITEMS[PEOPLE[who]?.item] ?? ITEMS.flour;
