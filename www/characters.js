/* Bob's neighbours, the same people as in Bob's House Defense, drawn in the same way: flat colours, one thick dark line.
   Everything is drawn here as SVG text; nothing is loaded from anywhere. */
const O = '#16122e', SKIN = '#ffcf9e', TAN = '#e0a878';
const c = (x, y, r, f, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${w}"/>`;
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
  maria: m => `${c(50, 9, 13, '#c9c4dc')}<g transform="rotate(-24 50 9)">${r(22, 5, 56, 8, 4, '#b9824a')}${r(14, 7, 9, 4, 2, '#8b5a3c', 2.4)}${r(77, 7, 9, 4, 2, '#8b5a3c', 2.4)}</g>${head(SKIN)}${p('M21 52C16 18 84 18 79 52 74 36 60 33 50 27 40 33 26 36 21 52z', '#c9c4dc')}${cheeks()}${eye(38, 50, 11.5, 5, m === 'happy' ? 'idle' : m)}${eye(62, 50, 11.5, 5, m === 'happy' ? 'idle' : m)}${p('M49 50h2M26 49l-5-3M74 49l5-3')}${mouth(m, 68)}`,
  niko: m => `${c(22, 54, 7, SKIN)}${c(78, 54, 7, SKIN)}${head(SKIN)}${plain(m, { R: 8.5, k: 4.6, gap: true })}${flat('<g fill="#d08a5a"><circle cx="30" cy="59" r="1.5"/><circle cx="34" cy="62" r="1.5"/><circle cx="29" cy="64" r="1.5"/><circle cx="70" cy="59" r="1.5"/><circle cx="66" cy="62" r="1.5"/><circle cx="71" cy="64" r="1.5"/></g>')}${p('M20 42C18 8 82 8 80 42z', '#d9534f', 3.5)}${p('M22 40C6 38-2 45 1 50c14 2 34-4 48-9z', '#b63d3a', 3.5)}${c(50, 15, 3.5, '#ffcf4a', 2.4)}<g transform="rotate(20 74 18)">${r(69, 4, 10, 24, 2, '#3d7edb', 2.6)}${p('M69 11h10M69 19h10', 'none', 2.4)}${p('M74 4q0-6 5-8', 'none', 2.4)}</g>${g('spark', p('M83-9l2 5 5 1-4 3 1 5-4-3-5 2 2-5-3-4h5z', '#ffe27a', 1.8))}`,
  john: m => `${r(22, 20, 56, 60, 20, TAN, 3.5)}${p('M22 52q0 34 28 34t28-34q-6 4-10 4-6-5-18-5t-18 5q-6 0-10-4z', '#3d2a1e')}${flat(`<path d="M39 61h22v${m === 'happy' ? 12 : 6}q-11 5-22 0z" fill="#8c2438"/>${m === 'happy' ? '<rect x="41" y="61" width="18" height="4" fill="#fff"/>' : ''}`)}${p(m === 'sad' ? 'M39 67q11-8 22 0' : 'M39 61h22', 'none', 3)}${eye(40, 43, 5.5, 2.8, m)}${eye(60, 43, 5.5, 2.8, m)}${brows(m, '#3d2a1e', 5).replace(/M33 (\S+?)q/, 'M33 33q').replace(/M55 (\S+?)q/, 'M55 33q')}<g class="wobble">${r(28, 8, 44, 12, 4, '#e06aa0')}${r(28, -4, 44, 13, 5, '#f29bc0')}${r(23, 2, 9, 18, 4, '#e06aa0')}${r(68, 2, 9, 18, 4, '#e06aa0')}</g>`,
  sofia: m => `${c(21, 24, 13, '#6b3d2e')}${c(79, 24, 13, '#6b3d2e')}${p('M12 14l-6-7M22 10l0-9M88 14l6-7M78 10l0-9')}${g('puff', c(24, -4, 5, '#d8d3ea', 2.2) + c(80, -6, 4, '#d8d3ea', 2.2))}${head(SKIN)}${p('M22 48C18 14 82 14 78 48 70 34 58 38 46 29 40 38 28 38 22 48z', '#6b3d2e')}${plain(m, { R: 9, k: 3.4, R2: 9, k2: 5 })}<g transform="rotate(-4 50 29)">${r(26, 21, 22, 14, 6, '#9fd8ff')}${r(52, 21, 22, 14, 6, '#9fd8ff')}${p('M48 28h4M30 32l6-8M56 32l6-8', 'none', 2.4)}</g>${flat('<path d="M64 60q8-3 10 1t-6 5-4-6z" fill="#5b5570"/>')}`,
  eleni: m => `${head(SKIN)}${cheeks()}${plain(m)}${flat('<path d="M10 28h80l-6 52q-34 12-68 0z" fill="#fff1d0" opacity=".28"/>')}<g opacity=".55">${p('M22 30l3 50M36 32l1 52M50 32v53M64 32l-1 52M78 30l-3 50M16 46q34 8 68 0M18 62q32 8 64 0', 'none', 1.4)}</g>${e(50, 28, 46, 10, '#f2c14e', 3.5)}${p('M27 26C27-2 73-2 73 26q-23 7-46 0z', '#f2c14e', 3.5)}${p('M28 21q22 7 44 0', 'none', 5)}${bee(10, 10)}${bee(91, 52)}${bee(50, 57)}`,
  tania: m => `${p('M50-4l7 14 12-11 1 16 16-5-6 15 16 1-12 11 14 8-15 5 7 14-15-4H25l-15 4 7-14-15-5 14-8L4 26l16-1-6-15 16 5 1-16 12 11z', '#7a4a9e')}${head(SKIN)}${p('M24 40q10-14 26-11 16-3 26 11-13-6-26-5-13-1-26 5z', '#7a4a9e', 2.6)}${plain(m, { R: 9.5, k: 2.6 })}<g class="float">${p('M32 4C32-14 68-14 68 4z', '#3d7edb')}${p('M66 4h18q-2-7-17-7z', '#2f63b0')}</g>${g('zap', bolt(8, 60) + bolt(93, 62) + bolt(86, 8, .8))}`,
  max: m => `${p('M26 36L28-4q22-7 44 0l2 40z', '#2b2440')}${head(TAN)}${p('M20 48C18 2 82 2 80 48', 'none', 11)}<g stroke="#ff5d73">${p('M20 48C18 2 82 2 80 48', 'none', 5)}</g>${r(8, 38, 17, 30, 7, '#ff5d73', 3.5)}${r(75, 38, 17, 30, 7, '#ff5d73', 3.5)}${flat('<path d="M26 42h48v5h-4v5h-5v5H55v-5h-4v-5h-2v5h-4v5H35v-5h-5v-5h-4z" fill="#16122e"/><path d="M34 45h4v4h-4zM38 49h4v4h-4zM60 45h4v4h-4zM64 49h4v4h-4z" fill="#fff"/>')}${mouth(m, 65)}${m === 'happy' ? flat('<rect x="53" y="63.4" width="4" height="4" fill="#ffcf4a"/>') : ''}`,
  paul: m => `${head(TAN)}${eye(40, 47, 7, 3.4, m)}${eye(60, 47, 7, 3.4, m)}${brows(m, '#fff1d0', 6)}${m === 'happy' ? flat('<ellipse cx="50" cy="70" rx="9" ry="7" fill="#8c2438"/>') : ''}${c(50, 57, 6, '#d98a6a', 2.6)}${p('M50 61C42 56 34 60 28 67q-6 4-11 0 3 11 15 10 11-1 18-9 7 8 18 9 12 1 15-10-5 4-11 0C66 60 58 56 50 61z', '#f4f0ff')}${p('M22 34h56l-3-24q-25-7-50 0z', '#8fa3b8', 3.5)}${r(17, 30, 66, 7, 3, '#a9bccf')}${r(80, 26, 30, 8, 4, '#3d3852', 3, 'rotate(-14 80 30)')}${flat('<path d="M32 14l2 12" stroke="#d5e2ef" stroke-width="4" stroke-linecap="round"/>')}`,
  yannis: m => `${head(TAN)}${eye(38, 47, 8, 3.8, m)}${mouth(m, 67)}${p('M12 32q38-12 76 0-4 9-14 6-24-7-48 0-10 3-14-6z', '#8b5a3c', 3.5)}${p('M26 31C26 0 74 0 74 31q-24-7-48 0z', '#a56b48', 3.5)}${p('M27 25q23-7 46 0', 'none', 4.5)}${p('M64 6q8-14 18-8-4 10-16 12z', '#c9e265', 2.6)}${c(68, 52, 21, '#b9824a', 3.5)}${c(68, 52, 16.5, '#f2c14e')}${c(68, 52, 13, '#fff')}<g class="look">${c(68, 52, 7.5, '#5fa88f', 2.4)}${flat(`<circle cx="68" cy="52" r="4" fill="${O}"/><circle cx="70" cy="50" r="1.7" fill="#fff"/>`)}</g>`,
  irene: m => `${p('M50-6c18-6 30 4 34 14 14 6 14 20 9 28 9 12 4 24-4 28 2 14-8 22-18 20H29C19 86 9 78 11 64 3 60-2 48 7 36 2 28 2 14 16 8 20-2 32-12 50-6z', '#c1503f', 3.5)}${head(SKIN)}${p('M22 48C20 16 80 16 78 48q-4-10-13-12-6 5-14-1-6 6-14 2-9 2-15 11z', '#c1503f')}${plain(m, { R: 7, k: 3.4, R2: 10.5, k2: 2.6 })}${brows('smug', '#8e3329', 3.4)}${pencil(22, 10, -38)}${pencil(80, 14, 34)}<g class="orbit">${e(50, -4, 15, 5, '#8fa3b8', 2.4)}${p('M42-6q8-13 16 0z', '#9ff0d0', 2.4)}${flat('<circle cx="42" cy="-3" r="1.6" fill="#ffe27a"/><circle cx="50" cy="-1.6" r="1.6" fill="#ffe27a"/><circle cx="58" cy="-3" r="1.6" fill="#ffe27a"/>')}</g>`,
  tom: m => `${head(SKIN)}${plain(m, { mouth: m === 'happy' ? mouth(m, 68) : p(m === 'sad' ? 'M44 72q6-5 12 0' : 'M44 71q6 4 12 0') })}${p('M50 60c-8-4-15 0-18 7 8 3 14 1 18-3 4 4 10 6 18 3-3-7-10-11-18-7z', '#7a4b2e')}${p('M20 40C20 14 80 14 80 40q-30-10-60 0z', '#5f7f3a', 3.5)}${p('M21 38q-7 14-3 26 9 1 11-6-3-12-1-22zM79 38q7 14 3 26-9 1-11-6 3-12 1-22z', '#d9c9a0')}<g class="wobble">${e(50, 14, 17, 10, '#6b5a78', 3)}${c(50, 3, 12, '#c98a4a')}${p('M39-3l-6-11 11 4zM61-3l6-11-11 4z', '#8b5a3c', 2.6)}${flat(`<circle cx="45.500" cy="1" r="2.400" fill="${O}"/><circle cx="54.500" cy="1" r="2.400" fill="${O}"/><ellipse cx="50" cy="6" rx="3" ry="2.200" fill="${O}"/>`)}${p('M47 10q3 9 6 0z', '#f27a8a', 2)}${p('M50-9l-8-5v9zM50-9l8-5v9z', '#ff5d73', 2)}</g>`,
  ross: m => `${head(TAN)}${plain(m)}${flat('<path d="M41 71q9 5 18 0l-2 9q-7 4-14 0z" fill="#8e3329"/>')}<g transform="rotate(24 71 34)">${r(60, 30, 22, 8, 3, '#fff1d0', 2.4)}${p('M68 30v8M74 30v8', 'none', 1.6)}</g><g transform="rotate(-28 18 44)">${p('M14 66V34q-7-4-5-13l6 5 7-5q3 9-3 13v32z', '#a9bccf', 2.8)}</g>${r(42, 14, 16, 11, 2, '#8fa3b8')}${p('M43 18h14M43 22h14', 'none', 1.8)}${g('glow', c(50, 1, 14, '#ffe27a') + p('M45 3l3-5 3 5 3-5', 'none', 2.2))}`,
  bob: m => `${head(SKIN)}${plain(m)}${p('M22 42C20 10 80 10 78 42z', '#d9534f', 3.5)}${p('M50 42h46q-3-9-20-10z', '#b63d3a', 3.5)}`,
  zombie: m => `${p('M24 34L14 14l16 6L36-2l12 16L62-4l4 18 18-6-8 26z', '#ffe27a')}${head('#8cc94f')}${eye(38, 48, 10, 3, 'idle')}${eye(62, 47, 7, 2.6, 'idle')}${p('M36 67l6 3 6-4 6 4 8-3', 'none', 3)}${p('M66 32l8 6M72 30l-4 9', 'none', 2)}`
};

const BODY = {
  maria: ['#8a5fc0', '#fff1d0'], niko: ['#ffcf4a', '#ff8a3d'], john: ['#d9534f', '#b63d3a'], sofia: ['#f4f0ff', '#c9e265'], eleni: ['#fff1d0', '#f2c14e'], tania: ['#3d7edb', '#ffe27a'],
  max: ['#2b2440', '#ff5d73'], paul: ['#5f6f3a', '#f2c14e'], yannis: ['#5fa88f', '#fff1d0'], irene: ['#f4f0ff', '#b06fd8'], tom: ['#b9824a', '#5f7f3a'], ross: ['#ff8a3d', '#a9bccf'],
  bob: ['#3d7edb', '#3d7edb'], zombie: ['#6a5cab', '#6a5cab']
};

const G = (box, cls, body) => `<svg class="art ${cls}" viewBox="${box}" aria-hidden="true"><g stroke="${O}" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
export const portrait = (who, mood = 'idle') => {
  const [a, b] = BODY[who] ?? BODY.bob;
  return G('-6 -22 112 124', mood, `<path d="M14 106c0-22 14-30 36-30s36 8 36 30z" fill="${a}" stroke-width="3.500"/><path d="M41 78l9 10 9-10v24H41z" fill="${b}" stroke-width="2.600"/>${(FACES[who] ?? FACES.bob)(mood)}`);
};
/* the whole person, for the street, the breaks and the final */
export const person = (who, mood = 'idle', arms = 'down') => {
  const [a, b] = BODY[who] ?? BODY.bob, skin = who === 'zombie' ? '#8cc94f' : ['john', 'max', 'paul', 'yannis', 'ross'].includes(who) ? TAN : SKIN;
  const arm = { down: 'M28 92Q14 102 18 118M72 92q14 10 10 26', up: 'M28 94Q8 84 8 64M72 94q20-10 20-30', front: 'M30 94L-4 90M36 102L0 104' }[arms];
  const hands = { down: [[18, 119], [82, 119]], up: [[8, 62], [92, 62]], front: [[-6, 90], [-2, 104]] }[arms];
  const limb = `<path d="${arm}" fill="none" stroke-width="13"/><path d="${arm}" fill="none" stroke="${a}" stroke-width="7"/>${hands.map(h => c(h[0], h[1], 6, skin)).join('')}`;
  return G('-12 -24 124 178', mood, `<path d="M41 124v24M59 124v24" fill="none" stroke-width="11"/>${arms === 'front' ? '' : limb}<rect x="26" y="74" width="48" height="56" rx="16" fill="${a}" stroke-width="3.500"/><path d="M41 78l9 12 9-12v50H41z" fill="${b}" stroke-width="2.600"/>${(FACES[who] ?? FACES.bob)(mood)}${arms === 'front' ? limb : ''}`);
};

const I = (box, s) => G(box, 'item', s);
export const ITEMS = {
  flour: I('0 0 60 60', `<g transform="rotate(-35 30 30)">${r(10, 23, 40, 14, 7, '#b9824a')}${r(0, 27, 10, 6, 3, '#8b5a3c')}${r(50, 27, 10, 6, 3, '#8b5a3c')}</g>${flat('<g fill="#fff"><circle cx="16" cy="16" r="6"/><circle cx="25" cy="10" r="4"/><circle cx="46" cy="47" r="5"/></g>')}`),
  rocket: I('0 0 60 60', `<g transform="rotate(35 30 30)">${p('M30 40v18', 'none', 4)}${r(22, 16, 16, 26, 2, '#3d7edb')}${p('M20 17L30 2l10 15z', '#ff5d73')}${p('M22 26h16M22 34h16', 'none', 2.4)}</g>${p('M12 48l3 5 6 0-4 4 1 5-6-3-5 3 1-6-4-3 6-1z', '#ffe27a', 2)}`),
  sofa: I('0 0 60 44', r(7, 4, 46, 20, 7, '#f29bc0') + r(7, 20, 46, 14, 4, '#e06aa0') + r(2, 13, 11, 23, 5, '#e06aa0') + r(47, 13, 11, 23, 5, '#e06aa0') + p('M9 36v5M51 36v5', 'none', 4)),
  flask: I('0 0 60 60', p('M24 8h12v14l14 26q2 7-6 7H16q-8 0-6-7l14-26z', '#e8f6ff') + flat('<path d="M20 34h20l8 15q1 4-4 4H16q-5 0-4-4z" fill="#c9e265"/><circle cx="24" cy="44" r="3" fill="#fff1d0"/><circle cx="34" cy="40" r="2.400" fill="#fff1d0"/>') + r(21, 3, 18, 7, 2, '#8b5a3c')),
  bees: I('0 0 60 60', r(12, 26, 36, 28, 8, '#f2c14e') + p('M12 36h36M12 45h36', 'none', 2.6) + c(30, 47, 4, O, 1) + bee(16, 12) + bee(38, 9) + bee(50, 21)),
  dark: I('0 0 60 60', c(30, 25, 19, '#5b5570') + p('M23 27l5-8 5 8 5-8', 'none', 2.4) + r(22, 42, 16, 13, 3, '#8fa3b8') + p('M8 8l44 40', 'none', 5) + '<g stroke="#ff5d73">' + p('M8 8l44 40', 'none', 2.4) + '</g>'),
  bass: I('0 0 60 60', r(11, 4, 38, 52, 5, '#2b2440') + c(30, 17, 6, '#ff5d73') + c(30, 39, 12, '#ff5d73') + c(30, 39, 4.5, '#ffcf4a', 2.4) + p('M4 28v22M56 28v22', 'none', 3)),
  mud: I('0 0 60 60', p('M14 14h32M14 14v7M46 14v7', 'none', 3) + e(14, 11, 11, 3.5, '#a9bccf', 2.4) + e(46, 11, 11, 3.5, '#a9bccf', 2.4) + r(20, 13, 20, 13, 5, '#5f6f3a') + p('M30 26v6', 'none', 2.4) + p('M18 44q0-13 12-13t12 13-12 13-12-13z', '#8b5a3c')),
  tiny: I('0 0 60 60', `<g transform="rotate(-28 30 30)">${r(2, 22, 20, 16, 2, '#f2c14e')}${r(20, 19, 18, 22, 2, '#b9824a')}${r(36, 15, 14, 30, 3, '#f2c14e')}${e(51, 30, 6, 15, '#9fd8ff')}</g>`),
  flip: I('0 0 60 60', flat('<path d="M20 28h20l12 30H8z" fill="#c9ffe6" opacity=".6"/>') + p('M18 20q12-24 24 0z', '#9ff0d0') + e(30, 23, 26, 9, '#8fa3b8') + flat('<circle cx="14" cy="24" r="2.500" fill="#ffe27a"/><circle cx="25" cy="27" r="2.500" fill="#ffe27a"/><circle cx="36" cy="27" r="2.500" fill="#ffe27a"/><circle cx="46" cy="24" r="2.500" fill="#ffe27a"/>')),
  dog: I('0 0 70 60', p('M16 30h32q6 0 6 7v7H14z', '#6b5a78') + p('M18 42v12M27 44v10M42 44v10M50 42v12', 'none', 6) + p('M15 33Q4 28 6 18', 'none', 7) + c(53, 22, 13, '#c98a4a') + p('M43 14l-3-13 11 7zM60 11l8-9 0 14z', '#8b5a3c', 2.6) + flat(`<circle cx="50" cy="20" r="2.200" fill="${O}"/><circle cx="59" cy="20" r="2.200" fill="${O}"/><circle cx="56" cy="25" r="2.600" fill="${O}"/>`) + p('M52 30q4 9 7 0z', '#f27a8a', 2)),
  planks: I('0 0 60 60', r(4, 14, 52, 13, 2, '#b9824a', 3, 'rotate(-14 30 20)') + r(4, 34, 52, 13, 2, '#d9a566', 3, 'rotate(10 30 40)') + flat(`<g fill="${O}"><circle cx="11" cy="26" r="2"/><circle cx="49" cy="15" r="2"/><circle cx="11" cy="37" r="2"/><circle cx="49" cy="44" r="2"/></g>`))
};
export const ART = {
  crown: I('0 0 60 40', p('M6 36L3 10l14 11L30 3l13 18 14-11-3 26z', '#ffcf4a') + c(30, 25, 4, '#ff5d73', 2.4) + c(15, 28, 3, '#9fd8ff', 2.2) + c(45, 28, 3, '#9fd8ff', 2.2)),
  cup: I('0 0 60 64', p('M15 12H5q0 18 14 19M45 12h10q0 18-14 19', 'none', 5) + p('M14 5h32q0 32-16 34Q14 37 14 5z', '#ffcf4a') + p('M30 39v10', 'none', 7) + r(17, 49, 26, 11, 3, '#8b5a3c') + flat('<path d="M20 9q0 14 5 21" stroke="#fff1d0" stroke-width="4" fill="none" stroke-linecap="round"/>')),
  snail: I('0 0 64 50', p('M6 44q-2-8 10-8h30q6 0 6-9l0-9q8-3 9 5 1 21-14 21z', '#c9e265') + p('M53 17l-3-11M59 18l3-11', 'none', 2.6) + c(27, 25, 17, '#ffcf4a') + p('M27 25q4-5 7 0t-6 8-13-5 6-15 17 4', 'none', 3)),
  buzzer: I('0 0 60 50', p('M10 34C10 4 50 4 50 34z', '#ff5d73') + r(4, 33, 52, 13, 5, '#8fa3b8') + flat('<path d="M19 25q2-9 11-10" stroke="#ffd0d6" stroke-width="4" fill="none" stroke-linecap="round"/>') + p('M30 8V2M46 12l5-5M14 12L9 7', 'none', 3)),
  helmet: I('0 0 60 44', p('M6 32C6-6 54-6 54 32z', '#ffcf4a') + r(1, 29, 58, 9, 4, '#f2a73a') + p('M24 5v24M36 5v24', 'none', 2.6)),
  bolt: I('0 0 40 56', p('M24 3L5 31h13l-5 22 23-31H22z', '#ffe27a')),
  piano: I('0 0 120 78', r(6, 6, 108, 42, 7, '#2b2440') + r(10, 34, 100, 13, 2, '#fff1d0') + flat(Array.from({ length: 13 }, (_, i) => i % 7 === 2 || i % 7 === 6 ? '' : `<rect x="${15.4 + i * 7.1}" y="34" width="4.200" height="8" fill="${O}"/>`).join('')) + p(Array.from({ length: 13 }, (_, i) => `M${17.2 + i * 7.1} 34v13`).join(''), 'none', 1.4) + p('M18 48v25M102 48v25', 'none', 7)),
  star: I('0 0 60 60', p('M30 4l8 17 18 2-14 13 4 19-16-10-16 10 4-19L4 23l18-2z', '#ffe27a'))
};

/* item: what this neighbour throws. says: what the player reads on the way in. win/lose: remarks after a question */
export const PEOPLE = {
  maria: { name: 'Η κυρά Μαρία', bio: 'Έχει ανοίξει φύλλο πιο σκληρό από εσένα.', item: 'flour', throws: 'πλάστη με αλεύρι', does: 'Γεμίζει την οθόνη αλεύρι. Σκούπισέ το με το δάχτυλο.',
    win: ['Αυτό το ξέρει και η κατσαρόλα μου.', 'Στα χρόνια μου το μαθαίναμε στην κούνια.'], lose: ['Μπερδεύτηκα. Είχα τον νου μου στον φούρνο.', 'Ποιος καθάρισε τα γυαλιά μου με λάδι;'] },
  niko: { name: 'Ο μικρός Νίκος', bio: 'Εννιά χρονών. Κανείς δεν παραδέχεται ποιος του πήρε τα βαρελότα.', item: 'rocket', throws: 'πυροτεχνήματα', does: 'Σκάνε πάνω στις απαντήσεις.',
    win: ['Το είπε η δασκάλα! Τη μία φορά που άκουγα.', 'Καλύτερες. Διακοπές. Ever.'], lose: ['Αυτό δεν το έχουμε κάνει ακόμα.', 'Ο σκύλος μού έφαγε την απάντηση.'] },
  john: { name: 'Ο Τζον', bio: 'Πετάει έπιπλα. Τα δικά του τελείωσαν, τώρα πετάει των άλλων.', item: 'sofa', throws: 'καναπέ', does: 'Προσγειώνεται στις απαντήσεις. Σπρώξ’ τον με τρία χτυπήματα.',
    win: ['Βαριά ερώτηση. Τη σήκωσα.', 'Μυαλό. Ο πιο δύσκολος μυς.'], lose: ['Θα πετάξω κάτι.', 'Ζητώ συγγνώμη από το τραπεζάκι.'] },
  sofia: { name: 'Η Σοφία', bio: 'Καθηγήτρια χημείας. Τα φρύδια της ξαναβγαίνουν όπου να ’ναι.', item: 'flask', throws: 'φιάλη από το εργαστήριο', does: 'Τα γράμματα λιώνουν για λίγο.',
    win: ['Απλή χημεία. Και λίγος καπνός.', 'Βάζω στον εαυτό μου είκοσι.'], lose: ['Το πείραμα απέτυχε. Ανοίξτε ένα παράθυρο.', 'Αυτό δεν ήταν στην ύλη.'] },
  eleni: { name: 'Η Ελένη', bio: 'Μελισσοκόμος. Ξέρει όλες τις μέλισσες με το μικρό τους.', item: 'bees', throws: 'ένα μελίσσι', does: 'Οι μέλισσες κάνουν βόλτες στην οθόνη.',
    win: ['Μου το ψιθύρισε η Σταματίνα. Είναι μέλισσα.', 'Γλυκιά νίκη. Σαν μέλι.'], lose: ['Η Σταματίνα με παραπλάνησε.', 'Είχα μια μέλισσα στη μύτη. Πάλι.'] },
  tania: { name: 'Η Τάνια', bio: 'Ηλεκτρολόγος. Τα μαλλιά της είναι έτσι από τη Δευτέρα.', item: 'dark', throws: 'γενική διακοπή ρεύματος', does: 'Σβήνουν τα φώτα. Το δάχτυλό σου είναι ο φακός.',
    win: ['Μου ήρθε σαν ρεύμα.', 'Κόκκινο καλώδιο. Πάντα το κόκκινο.'], lose: ['Βραχυκύκλωσα.', 'Δοκίμασες να με κλείσεις και να με ξανανοίξεις;'] },
  max: { name: 'Ο DJ Μαξ', bio: 'Τα ηχεία του έχουν δικό τους ταχυδρομικό κώδικα.', item: 'bass', throws: 'ένα μπάσο', does: 'Η οθόνη χοροπηδάει στον ρυθμό.',
    win: ['Ανέβασέ το!', 'Το άκουσα κάτω από το μπάσο.'], lose: ['ΤΙ ΕΙΠΕΣ;', 'Ποιος έκλεισε τη μουσική;'] },
  paul: { name: 'Ο Πολ', bio: 'Απόστρατος. Φοράει κατσαρόλα, για κάθε ενδεχόμενο.', item: 'mud', throws: 'λάσπη με το ντρόουν', does: 'Λάσπη στην οθόνη. Σκούπισέ την με το δάχτυλο.',
    win: ['Αποστολή εξετελέσθη.', 'Το μουστάκι μου το ήξερε.'], lose: ['Τακτική υποχώρηση.', 'Ποιος πήρε τον χάρτη;'] },
  yannis: { name: 'Ο Γιάννης', bio: 'Βλέπει τα πάντα. Εκτός από τα σκαλοπάτια.', item: 'tiny', throws: 'ένα ανάποδο τηλεσκόπιο', does: 'Όλα γίνονται μικροσκοπικά.',
    win: ['Το είδα να έρχεται από Τρίτη.', 'Τίποτα δεν μου ξεφεύγει.'], lose: ['Κοιτούσα από την ανάποδη.', 'Είδα ένα ωραίο πουλί. Συγγνώμη.'] },
  irene: { name: 'Η Αϊρίν', bio: 'Επιστήμονας στο υπόγειο. Το είπε δύο φορές: είναι απολύτως ασφαλές.', item: 'flip', throws: 'ιπτάμενο δίσκο', does: 'Η βαρύτητα τα χάνει και όλα έρχονται ανάποδα.',
    win: ['Όπως ακριβώς έδειξαν οι υπολογισμοί μου.', 'Οι εξωγήινοι συμφωνούν.'], lose: ['Σε άλλη διάσταση αυτό ήταν σωστό.', 'Μην πατήσετε το κόκκινο κουμπί.'] },
  tom: { name: 'Ο Τομ και η Λαίδη', bio: 'Μικρή σκυλίτσα, τεράστια άποψη. Ο Τομ απλώς την κουβαλάει.', item: 'dog', throws: 'τη Λαίδη', does: 'Η Λαίδη περνάει τρέχοντας και ανακατεύει τις απαντήσεις.',
    win: ['Η Λαίδη το βρήκε. Εγώ πάτησα.', 'Γαβ. Δηλαδή ναι.'], lose: ['Η Λαίδη πάτησε το λάθος.', 'Είδε γάτα. Τι να έκανα;'] },
  ross: { name: 'Ο Ρος', bio: 'Μάστορας. Ό,τι έφτιαξε, το ξαναφτιάχνει.', item: 'planks', throws: 'πρόχειρη επισκευή', does: 'Καρφώνει σανίδες στις απαντήσεις και η οθόνη γέρνει.',
    win: ['Μου άναψε το λαμπάκι!', 'Με λίγη ταινία όλα γίνονται.'], lose: ['Θα το φτιάξω. Δώσε μου μια βδομάδα.', 'Περίσσεψε μια βίδα. Δική μου.'] }
};
export const CHARACTERS = Object.keys(PEOPLE);
export const itemOf = who => ITEMS[PEOPLE[who]?.item] ?? ITEMS.flour;
