/* The same things as in items.js, drawn large: this is how they look once they have landed on the question.
   Shaded with gradients, with grain, seams, veins and rivets, because here each one is as big as a hand. */
import { G, O, at, c, e, f, flat, g, hi, ln, p, r, spots, st, tube } from './kit.js';

let seed = 1; const rnd = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + (seed - 1) / 2147483646 * (b - a); };
const q = v => +v.toFixed(1), times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const stops = l => l.map((x, i) => Array.isArray(x) ? `<stop offset="${x[0]}" stop-color="${x[1]}"${x[2] != null ? ` stop-opacity="${x[2]}"` : ''}/>` : `<stop offset="${i / (l.length - 1)}" stop-color="${x}"/>`).join('');
const down = (id, ...l) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(l)}</linearGradient>`;
const across = (id, ...l) => `<linearGradient id="${id}">${stops(l)}</linearGradient>`;
const ball = (id, ...l) => `<radialGradient id="${id}" cx=".36" cy=".3" r=".8">${stops(l)}</radialGradient>`;
const mid = (id, ...l) => `<radialGradient id="${id}">${stops(l)}</radialGradient>`;
const u = id => `url(#${id})`, soft = (d, col, w, o = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" opacity="${o}"/>`;
const I = (box, defs, s) => G(box, 'item', `<defs>${defs}</defs>${s}`);
const shadow = (x, y, a, b, o = .3) => flat(`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#0a0620" opacity="${o}"/>`);
const glint = (x, y, k = 1) => at(x, y, f('M0-7Q1-1 7 0 1 1 0 7-1 1-7 0-1-1 0-7z', '#fff', .95), 0, k);

/* ---- the sofa ---- */
const tuft = (x, y) => flat(`<circle cx="${x}" cy="${y}" r="9" fill="#8f2f5f" opacity=".28"/>`) + c(x, y, 3.4, '#ffb7d6', 1.8) + hi(`M${x - 1.500} ${y - 1}h1.500`, 1.2, .9);
export const SOFA_BIG = I('0 0 340 214', down('sfB', '#ffb4d3', '#f08dbb', '#cf5f95') + down('sfS', '#ffc3dc', '#ee85b5', '#c9558c') + across('sfA', '#ffb9d7', '#e974aa', '#b74580') + down('sfF', '#d9669c', '#a83c74') + ball('sfR', '#ffd6e7', '#ef86b6', '#b44480') + across('sfW', '#c98a50', '#7a4a28') + ball('sfP', '#ffe98f', '#ffc93c', '#d98a1f'),
  shadow(170, 206, 160, 8) + p('M28 96Q14 12 62 12q54-10 108 0 54-10 108 0 48 0 34 84v60H28z', u('sfB'), 4.5)
  + soft('M40 92Q28 22 66 22q52-9 104 0 52-9 104 0 38 0 26 70', '#ffe0ec', 2, .8)
  + ln('M170 14v96', '#a63c72', 3) + soft('M174 18v88', '#ffd0e2', 1.6, .7)
  + times(4, i => { const x = 70 + i * 28 + (i > 1 ? 32 : 0); return soft(`M${x - 24} 40Q${x - 12} 48 ${x} 62M${x + 24} 40Q${x + 12} 48 ${x} 62M${x} 62Q${x - 14} 74 ${x - 24} 88M${x} 62Q${x + 14} 74 ${x + 24} 88`, '#b44a80', 1.7, .65); })
  + [[56, 40], [98, 40], [140, 40], [200, 40], [242, 40], [284, 40], [77, 64], [119, 64], [221, 64], [263, 64]].map(([x, y]) => tuft(x, y)).join('')
  + times(26, i => { const x = rnd(44, 296), y = rnd(24, 86); return soft(`M${q(x)} ${q(y)}q2-2 4 0`, '#fff', 1, .4); })
  + p('M44 96q-2-10 10-11h104q10 1 10 11v32H44zM172 96q0-10 10-11h104q12 1 10 11v32H172z', u('sfS'), 4)
  + soft('M52 94q30-5 108 0M180 94q60-5 108 0', '#fff', 3, .55) + st('M50 119h112M178 119h112', '#8f2f5f', 1.6) + soft('M90 128q4-14 0-22M126 128q-5-10 1-18M214 128q5-12 0-20M256 128q-4-10 1-16', '#b44a80', 1.8, .6)
  + r(38, 127, 264, 42, 8, u('sfF'), 4) + soft('M46 134h248', '#ffb4d3', 1.8, .8) + st('M46 160h248', '#ffd0e2', 1.6) + times(43, i => ln(`M${44 + i * 6} 169v${i % 2 ? 9 : 11}`, i % 3 ? '#ffcf4a' : '#e0a01c', 2.6))
  + p('M8 84q0-26 24-26t24 26v84q0 8-8 8H16q-8 0-8-8zM284 84q0-26 24-26t24 26v84q0 8-8 8h-32q-8 0-8-8z', u('sfA'), 4.5)
  + soft('M15 96v64M291 96v64', '#ffe0ec', 3, .6) + st('M50 100v68M326 100v68', '#8f2f5f', 1.4)
  + c(32, 84, 19, u('sfR'), 3.4) + c(308, 84, 19, u('sfR'), 3.4) + [32, 308].map(x => soft(`M${x} 84q6-7 11 1t-10 12-15-13 16-15`, '#8f2f5f', 2.2) + times(8, i => { const a = i * .785; return ln(`M${q(x + Math.cos(a) * 13)} ${q(84 + Math.sin(a) * 13)}L${q(x + Math.cos(a) * 18)} ${q(84 + Math.sin(a) * 18)}`, '#a63c72', 1.3, .8); })).join('')
  + [18, 304].map(x => p(`M${x} 176h18l-3 12q5 6-1 12h-10q-6-6-1-12z`, u('sfW'), 3) + soft(`M${x + 5} 180v6`, '#ffdcae', 1.6, .8)).join('')
  + at(236, 78, p('M-30-26q30 6 60 0-6 26 0 52-30-6-60 0 6-26 0-52z', u('sfP'), 3.4) + soft('M-22-19q22 4 44 0M-22 19q22-4 44 0', '#fff3b8', 1.8, .9) + ln('M0-20v40M-22 0h44', '#d98a1f', 2) + st('M-16-14L16 14M16-14l-32 28', '#b36a10', 1.4) + c(0, 0, 4.4, '#ff5d73', 2.2) + [[-30, -26], [30, -26], [-30, 26], [30, 26]].map(([x, y]) => at(x, y, ln('M0 0l-4 8M0 0l0 9M0 0l4 8', '#e5484d', 2) + c(0, 0, 3.6, '#ff7d8f', 1.8), x < 0 ? (y < 0 ? 135 : 45) : (y < 0 ? 225 : -45))).join(''), 14)
  + at(92, 116, p('M-22-14l24-3 3 17 14 9q4 6-3 8-14 1-24-7z', '#fff', 3) + f('M-21-9l24-3 1 5-24 3zM-19 0l24-3 1 4-24 3z', '#5bbcf0') + p('M-22-14l24-3 1 5-24 3z', '#ff5d73', 2) + ln('M8 0q4 1 5 6', '#a9bccf', 1.6), -6)
  + at(140, 146, r(-24, -8, 48, 16, 4, '#2b2440', 2.6) + hi('M-20-4h34', 1.4, .5) + spots(Array.from({ length: 8 }, (_, i) => [-10 + i % 4 * 8, i > 3 ? 4 : -2]), '#a9bccf', 2.2) + c(-17, 0, 3, '#ff5d73', 1), -7)
  + [[66, 98], [76, 104], [60, 107], [206, 104], [196, 96]].map(([x, y]) => p(`M${x - 5} ${y}q-3-6 4-6 5-3 7 3 5 5-2 7-7 3-9-4z`, '#fff8dc', 1.6) + ln(`M${x - 1} ${y - 1}q2 2 4 0`, '#e0b85a', 1.4)).join(''));

/* ---- the bee ---- */
export const BEE_BIG = I('-62 -52 124 98', ball('beB', '#fff0a0', '#ffcf3a', '#e08a12') + ball('beT', '#ffd977', '#e59b25', '#a8610d') + `<linearGradient id="beW" x1="0" y1="0" x2="1" y2="1">${stops([[0, '#ffffff', .95], [.6, '#bfe6ff', .8], [1, '#8fc4f0', .75]])}</linearGradient>` + ball('beH', '#6a5876', '#33284a', '#1b1433') + '<clipPath id="beC"><ellipse cx="16" cy="8" rx="37" ry="25"/></clipPath>',
  `<g class="flap">${p('M-4-14Q-22-52-2-50 18-46 8-16z', u('beW'), 2.4) + soft('M2-18Q-8-34-4-44M3-20Q6-34 2-44M-2-24q-6-6-10-12M4-26q4-6 4-14', '#6fa8d8', 1.2, .9)}${p('M8-15Q18-50 40-44q14 10-20 32z', u('beW'), 2.4) + soft('M13-16Q22-34 36-38M16-14q12-6 22-18M20-22q2-8 8-16', '#6fa8d8', 1.2, .9)}</g>`
  + p('M50 4l11 4-11 6z', '#5b4a68', 2.2) + e(16, 8, 37, 25, u('beB'), 3.4)
  + `<g clip-path="url(#beC)" stroke="none"><path d="M6-22q12 30 0 60h11q12-30 0-60zM29-22q12 30 0 60h10q12-30 0-60z" fill="#2a1f3d"/><path d="M8-14q8 6 9 14M31-12q8 6 8 12" stroke="#6a5876" stroke-width="2.500" fill="none"/><path d="M-22 18q38 22 76-2v30h-76z" fill="#8a3b00" opacity=".22"/></g>`
  + times(12, i => ln(`M${q(18 + i * 2.800)} ${q(-14 + i * .4 + rnd(0, 6))}l-3 ${q(rnd(-5, -3))}`, '#fff3b8', 1.2, .8)) + e(16, 8, 37, 25, 'none', 3.4) + soft('M-8-6q12-12 32-9', '#fff', 4, .75)
  + times(20, i => { const a = i / 20 * 6.283; return ln(`M${q(-12 + Math.cos(a) * 14)} ${q(4 + Math.sin(a) * 17)}l${q(Math.cos(a) * 6)} ${q(Math.sin(a) * 6)}`, O, 3.4) + ln(`M${q(-12 + Math.cos(a) * 14)} ${q(4 + Math.sin(a) * 17)}l${q(Math.cos(a) * 5)} ${q(Math.sin(a) * 5)}`, i % 2 ? '#e59b25' : '#ffd977', 1.7); }) + flat(e(-12, 4, 15, 18, u('beT'), 0))
  + p('M-44-18q-6-14-16-14M-34-22q-1-16-10-22', 'none', 2.6) + c(-60, -32, 3.6, '#ffcf3a', 2) + c(-45, -45, 3.6, '#ffcf3a', 2)
  + c(-37, -1, 20, u('beH'), 3.4) + e(-46, -6, 7.5, 9.5, '#fff', 2.2) + e(-29, -6, 8.5, 10.500, '#fff', 2.2) + spots([[-47, -3.5, 1.05], [-31, -3.5, 1.2]], O, 4.2) + spots([[-48.500, -6], [-33, -6.500]], '#fff', 1.7)
  + p('M-56-19l14 5M-20-21l-16 6', 'none', 3.6) + p('M-46 10q8 7 17-1-3 9-9 9t-8-8z', '#ff7d8f', 2) + flat(`<circle cx="-52" cy="6" r="3" fill="#ff8a9b" opacity=".7"/><circle cx="-21" cy="6" r="3" fill="#ff8a9b" opacity=".7"/>`)
  + p('M-8 26q-4 8-11 9M4 31q-2 8-8 11M18 33q1 7-4 11', 'none', 2.8) + spots([[-19, 36], [-5, 42], [13, 44]], '#ffcf3a', 2.6));

/* ---- the slime: three tempers ---- */
export const slime = k => I('0 0 160 170', `<radialGradient id="slB" cx=".38" cy=".28" r=".85">${stops([[0, '#f3ffb0'], [.4, '#bfe84a'], [.8, '#7fb81f'], [1, '#4f8412']])}</radialGradient>` + down('slD', '#a4d636', '#5f9417') + mid('slE', '#ffffff', [.8, '#ffffff'], [1, '#d5dff0']),
  p('M20 92Q2 48 44 30 62 2 96 16q40-2 42 36 24 20 6 46 2 18-9 20-8 0-8-12-4 4-6 14-1 34-10 34t-9-30q-8 6-16 4 1 20-7 20t-8-20q-10-1-16-7-2 14-9 13-8-2-6-20-18-6-20-22z', u('slB'), 4.2)
  + f('M30 104q48 24 104-14-2 20-9 26-1-8-7-10-4 4-6 14-1 34-5 34t-8-30q-10 6-20 4 1 18-4 18t-7-20q-12-1-18-7-3 12-7 12-6-2-4-18-8-2-9-9z', '#3f6f0c', .3)
  + soft('M34 62Q36 44 54 38M30 78v3', '#fff', 8, .8) + soft('M118 32q10 6 10 18', '#f3ffb0', 4, .8) + soft('M115 146v8M80 130v5M44 124v4', '#e9ff9a', 3, .9)
  + [[112, 100, 8], [126, 78, 5], [40, 98, 6], [88, 116, 5], [104, 34, 6], [64, 24, 4]].map(([x, y, R]) => c(x, y, R, '#e4ff8a', 1.6).replace('<circle', '<circle opacity=".85"') + soft(`M${x - R * .5} ${y - R * .1}q0-${q(R * .5)} ${q(R * .5)}-${q(R * .5)}`, '#fff', 1.6, 1)).join('')
  + (k % 3 === 1 ? e(82, 62, 21, 22, u('slE'), 3.4) + c(80, 66, 9, '#ff8a3d', 2.4) + c(80, 66, 4.6, O, 0) + spots([[76, 61]], '#fff', 3) + p('M60 48q20-14 44 0', 'none', 4)
    : e(62, 64, 15, 17, u('slE'), 3.2) + e(100, 60, 18, 20, u('slE'), 3.2) + c(65, 68, 7, '#6a4fd8', 2) + c(103, 64, 8.500, '#6a4fd8', 2) + spots([[65, 68, .8], [103, 64, 1]], O, 4.4) + spots([[62, 64], [99, 59]], '#fff', 2.6) + (k % 3 === 2 ? p('M46 52q14-10 30 2M84 46q18-8 34 4', 'none', 4) + f('M47 58q14-12 30 2l0-8q-16-10-30 0zM82 52q18-12 36 2v-9q-18-10-35 0z', '#8bc42a') : ''))
  + (k % 3 === 2 ? p('M66 98q16-8 30 0', 'none', 4) : p('M58 90q26 14 50-3-4 24-24 25-20 0-26-22z', '#5a1638', 3.2) + f('M66 95l7 9 6-7zM90 97l5 8 6-10z', '#fff') + f('M72 107q12-8 24-1-10 9-24 1z', '#ff7d8f')));

/* ---- fireworks ---- */
export const CRACKER_BIG = I('0 0 130 160', across('crR', '#ff9aa6', '#f2405a', '#c81f3c', '#8f1230') + across('crG', '#fff0b0', '#ffc93c', '#c9851a') + mid('crL', [0, '#fff', 1], [.35, '#ffe27a', .9], [1, '#ff8a3d', 0]) + ball('crT', '#fff4dc', '#d9c49a', '#a88f60'),
  shadow(62, 154, 34, 5) + `<g transform="rotate(-4 62 100)">` + p('M30 50q32 12 64 0v92q-32 14-64 0z', u('crR'), 4.2) + f('M30 60q32 12 64 0v14q-32 12-64 0zM30 118q32 12 64 0v14q-32 12-64 0z', u('crG')) + ln('M30 60q32 12 64 0M30 74q32 12 64 0M30 118q32 12 64 0M30 132q32 12 64 0', '#8f1230', 1.6)
  + times(7, i => ln(`M${34 + i * 9} ${q(63 + Math.sin(i / 6 * 3.14) * 5.500)}l5 10`, '#c9851a', 1.6)) + times(7, i => ln(`M${34 + i * 9} ${q(121 + Math.sin(i / 6 * 3.14) * 5.500)}l5 10`, '#c9851a', 1.6))
  + p('M62 84l5 10 11 1.500-8 7.500 2 11-10-5-10 5 2-11-8-7.500 11-1.500z', '#fff4c8', 2.6) + soft('M39 82v28', '#fff', 5, .55) + e(62, 50, 32, 9, u('crT'), 3.6) + soft('M42 49q18-6 38 0', '#fff', 1.8, .7) + e(62, 50, 5, 2.4, '#5a4a30', 1.4) + '</g>'
  + tube('M62 50Q56 26 74 24t18-14', '#efe0ba', 3.4, 3.6) + soft('M61 44l4-3M61 35l4-1M66 27l3 3M75 23l2 3M84 20l2 3', '#a88f60', 1.5) + g('spark3', flat(`<circle cx="94" cy="10" r="24" fill="url(#crL)"/>`) + times(9, i => { const a = i * .698, R = i % 2 ? 22 : 15; return ln(`M${q(94 + Math.cos(a) * 7)} ${q(10 + Math.sin(a) * 7)}L${q(94 + Math.cos(a) * R)} ${q(10 + Math.sin(a) * R)}`, i % 2 ? '#fff' : '#ffcf4a', 2.4); }) + p('M94-2l3 8 8-1-5 7 4 8-9-2-6 6 0-9-8-4 9-3z', '#fff8d0', 2)));
const HUES = [['#ffcf4a', '#ff8a3d'], ['#ff7d9c', '#e5306a'], ['#8fe3ff', '#3f8fe8'], ['#c9f07a', '#5fb03a'], ['#e0a8ff', '#9a4fe0']];
export const burst = i => { const [a, b] = HUES[i % 5], w = (n, R0, R1, col, th, off = 0) => times(n, j => { const q1 = (j + off) / n * 6.283, x = Math.cos(q1), y = Math.sin(q1), R = R1 * (j % 2 ? .9 : 1.040); return f(`M${q(x * R0)} ${q(y * R0)}L${q(x * R - y * th)} ${q(y * R + x * th)}A${th} ${th} 0 0 0 ${q(x * R + y * th)} ${q(y * R - x * th)}z`, col) + `<circle cx="${q(x * (R + 9))}" cy="${q(y * (R + 9))}" r="${th * .5}" fill="${col}" stroke="none"/>`; });
  return I('-130 -130 260 260', mid(`bu${i % 5}`, [0, '#fff', 1], [.3, a, .8], [1, b, 0]), flat(`<circle r="70" fill="url(#bu${i % 5})"/>`) + w(18, 26, 108, b, 4.6) + w(18, 24, 88, a, 4, .5) + w(12, 16, 58, '#fffbe0', 3.4) + p('M0-26l7 14 16-5-6 15 13 10-16 3-2 17-12-12-14 8 2-16-15-8 16-5-3-16z', '#fffbe0', 3) + [[-50, -62], [62, -44], [48, 66], [-66, 40]].map(([x, y]) => glint(x, y, 1.3)).join('')); };
export const PUFF = I('0 0 120 100', ball('puB', '#ffffff', '#cfc8e4', '#8b82ac'), flat('<g fill="url(#puB)"><circle cx="34" cy="58" r="26"/><circle cx="64" cy="36" r="30"/><circle cx="90" cy="60" r="24"/><circle cx="60" cy="68" r="26"/></g>'));

/* ---- planks: every one is cut from another tree ---- */
export const plank = k => { seed = 91 + k * 977; const H = 74, tone = [['#e3ab6c', '#c4854a', '#8f5629', '#7a4520'], ['#d9a36a', '#b0753f', '#7d4a24', '#66381a'], ['#efc088', '#cf955a', '#a0683a', '#84502a']][k % 3], kx = [250, 120, 300][k % 3];
  const grain = times(13, i => { const y = 7 + i * 5, near = d => Math.abs(y - 37) < 22 ? (y < 37 ? -1 : 1) * (22 - Math.abs(y - 37)) * .7 : 0; return soft(`M8 ${q(y + rnd(-1, 1))}Q${kx * .5} ${q(y + rnd(-4, 4))} ${kx - 40} ${y}Q${kx} ${q(y + near() * 1.600)} ${kx + 40} ${y}T392 ${q(y + rnd(-2, 2))}`, tone[2], q(rnd(.8, 2)), q(rnd(.35, .8))); });
  const nail = (x, y, bent) => flat(`<ellipse cx="${x + 2}" cy="${y + 4}" rx="11" ry="10" fill="#2a1206" opacity=".35"/><path d="M${x - 3} ${y + 7}q1 14 0 22h5q-1-10 1-22z" fill="#a8481c" opacity=".45"/>`) + (bent ? tube(`M${x} ${y}q2-14 14-15`, '#a9bccf', 4.4, 3.4) + at(x + 15, y - 15, e(0, 0, 4, 8, '#dbe6f2', 2.4)) : c(x, y, 9, `url(#pnN)`, 2.800) + ln(`M${x - 4} ${y - 2}l7 5`, '#5b6b80', 1.800) + soft(`M${x - 5} ${y - 4}q3-3 7-2`, '#fff', 1.800, .9));
  return I(`0 0 400 ${H}`, down(`pn${k % 3}`, tone[0], tone[1], [.85, tone[1]], [1, tone[3]]) + ball('pnN', '#ffffff', '#b9c7d8', '#6d7d92'),
    p(`M7 5L393 3l-5 12 7 9-9 11 8 10-6 13 6 12L6 71l5-14-7-9 8-12-8-11 7-9z`, u(`pn${k % 3}`), 4.4) + grain + [[kx, 37, 1]].map(([x, y]) => e(x, y, 17, 11, tone[1], 1.6) + soft(`M${x - 11} ${y}a11 6.500 0 1 0 22 0a11 6.500 0 1 0-22 0M${x - 6} ${y}a6 3.500 0 1 0 12 0a6 3.500 0 1 0-12 0`, tone[2], 1.8) + e(x, y, 3.500, 2.200, tone[3], 0)).join('')
    + soft('M12 9L388 7', '#fff0d0', 3, .7) + p(`M394 34l-38-3-12 6-30-4`, 'none', 2.6) + soft('M392 37l-36-3-12 6', '#fff0d0', 1.200, .7) + (k % 3 === 1 ? at(290, 36, f('M-34-15l66-3-3 7 5 5-4 7 4 8-67 5 4-8-5-6 4-7z', '#f6efc6', .95) + soft('M-22 2q5-12 10 0t10 0 10 0 10-2', '#e5484d', 3) + soft('M-31-13l60-3', '#fff', 1.600, .8), 5) : '')
    + times(5, i => { const x = rnd(60, 350), y = rnd(14, 60); return f(`M${q(x)} ${q(y)}l${q(rnd(7, 15))} 1.500-9 2z`, tone[3], .6); }) + nail(26, 24) + nail(28, 53, k % 3 === 0) + nail(372, 22, k % 3 === 2) + nail(370, 54)); };

/* ---- loudspeaker ---- */
export const SPEAKER = I('0 0 200 262', down('spC', '#5a4a86', '#332858', '#1d1638') + mid('spW', [0, '#4a3f6e'], [.45, '#2a2148'], [.75, '#6a5a9a'], [1, '#211a3a']) + ball('spK', '#ffb0ba', '#f2405a', '#8f1230') + across('spM', '#f4f8ff', '#a9bccf', '#66768c') + ball('spY', '#fff3b0', '#ffc93c', '#c9851a'),
  shadow(100, 256, 88, 6) + r(8, 8, 184, 244, 16, u('spC'), 4.6) + soft('M20 236V26q0-8 9-8h120', '#b3a2e6', 3, .7) + r(20, 20, 160, 220, 10, '#211a3a', 2.6)
  + flat(times(15, i => times(20, j => `<circle cx="${28 + i * 10.300}" cy="${28 + j * 10.800}" r="1.700" fill="#4d4278"/>`)))
  + c(100, 66, 32, u('spM'), 3.4) + c(100, 66, 25, '#1d1638', 2.4) + c(100, 66, 19, u('spK'), 2.4) + soft('M88 58q5-8 14-7', '#fff', 3.6, .85) + times(6, i => { const a = i * 1.047; return c(q(100 + Math.cos(a) * 28.500), q(66 + Math.sin(a) * 28.500), 2.1, '#4a5870', 1); })
  + g('cone', c(100, 164, 62, u('spM'), 4) + c(100, 164, 54, '#17112c', 3) + c(100, 164, 49, u('spW'), 2.4) + soft('M100 121a43 43 0 0 1 43 43M57 164a43 43 0 0 1 14-32', '#c4b6f0', 2.4, .55) + c(100, 164, 37, '#f2405a', 2.6) + c(100, 164, 33, u('spK'), 1.6) + times(16, i => { const a = i * .3927; return ln(`M${q(100 + Math.cos(a) * 21)} ${q(164 + Math.sin(a) * 21)}L${q(100 + Math.cos(a) * 32)} ${q(164 + Math.sin(a) * 32)}`, '#8f1230', 1.7, .75); }) + c(100, 164, 18, u('spY'), 3) + soft('M90 157q5-7 13-6', '#fff', 3.6, .9) + times(8, i => { const a = i * .7854 + .39; return c(q(100 + Math.cos(a) * 58), q(164 + Math.sin(a) * 58), 2.6, '#4a5870', 1.2); }))
  + [0, 1, 2, 3, 4].map(i => `<rect class="eq" style="animation-delay:-${i * .13}s" x="${28 + i * 7}" y="${88 - [16, 26, 20, 32, 12][i]}" width="5" height="${[16, 26, 20, 32, 12][i]}" fill="${['#8df5bd', '#8df5bd', '#ffcf4a', '#ff8a3d', '#ff5d73'][i]}" stroke="none"/>`).join('') + c(157, 46, 9, u('spM'), 2.2) + ln('M157 46l4-6', O, 2.4) + c(157, 74, 9, u('spM'), 2.2) + ln('M157 74l-6-3', O, 2.4)
  + [[16, 16, 0], [184, 16, 90], [184, 244, 180], [16, 244, 270]].map(([x, y, a]) => at(x, y, p('M-10-6q0-4 4-4h20v8H2q-4 0-4 4v12h-8z', u('spM'), 2.4) + c(-3, -3, 1.6, '#4a5870', .8), a)).join(''));
export const WAVE = I('0 0 60 120', '', soft('M10 30q18 30 0 60', '#ffcf4a', 7) + soft('M27 18q28 42 0 84', '#ff8a3d', 6, .8) + soft('M44 6q38 54 0 108', '#ff5d73', 5, .55));

/* ---- telescope ---- */
export const SCOPE = I('0 0 270 190', down('scB', '#fff6c8', '#ffd257', '#c9851a', '#8a5410') + down('scL', '#c98a50', '#8f5629', '#5a3214') + ball('scG', '#ffffff', '#9fdcff', '#3f7fc8') + down('scD', '#ffe79a', '#e0a01c', '#7a4a0c'),
  `<g transform="rotate(-24 135 95)">` + r(6, 74, 62, 42, 7, u('scB'), 4) + r(0, 68, 16, 54, 6, u('scD'), 3.6) + ln('M28 75v40M50 75v40', '#8a5410', 2.4) + r(62, 64, 78, 62, 7, u('scL'), 4) + times(7, i => soft(`M${70 + i * 10} 66l-3 58`, '#4a2810', 1.4, .55)) + st('M68 71h68M68 119h68', '#f0c890', 2) + r(134, 54, 82, 82, 8, u('scB'), 4.4) + r(130, 50, 13, 90, 5, u('scD'), 3.4) + ln('M168 56v78M174 56v78', '#8a5410', 2)
  + p('M191 80l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z', '#fff4c8', 2.2) + r(208, 40, 22, 110, 8, u('scD'), 4.2) + e(230, 95, 17, 54, u('scD'), 4) + e(232, 95, 12.500, 45, u('scG'), 3) + soft('M228 60q-7 14-7 32', '#fff', 5, .9) + soft('M238 120q4-8 4-18', '#fff', 3, .6)
  + soft('M12 82h50M70 73h60M146 65h58', '#fff', 4, .6) + [[22, 80], [22, 110], [150, 62], [150, 128], [208, 62], [208, 128]].map(([x, y]) => c(x, y, 2.6, '#fff0b0', 1.4)).join('') + glint(244, 58, 2) + '</g>');

/* ---- flying saucer ---- */
export const SAUCER = I('0 0 300 230', down('ufM', '#f4fbff', '#b4c8de', '#6d84a4', '#4a5c7c') + down('ufT', '#ffffff', '#c9d8ea', '#8fa3bf') + `<radialGradient id="ufD" cx=".32" cy=".25" r=".9">${stops([[0, '#ffffff', .85], [.4, '#a8ffe0', .5], [1, '#3fbf98', .55]])}</radialGradient>` + `<linearGradient id="ufB" x1="0" y1="0" x2="0" y2="1">${stops([[0, '#d8fff0', .95], [1, '#8df5bd', 0]])}</linearGradient>` + ball('ufA', '#d5f59a', '#8cc94f', '#4f8a2a') + mid('ufY', '#ffffff', '#ffe27a', '#ff9d3d') + mid('ufR', '#ffffff', '#ff8fa0', '#e5306a'),
  g('ray', f('M106 118h88l70 112H36z', u('ufB')) + f('M130 118h40l24 112h-88z', u('ufB'), .8))
  + at(150, 50, p('M-13 40q-13-12-10-34 4-16 23-17 19 1 23 17 3 22-10 34z', u('ufA'), 3) + p('M-10-24q-3-10-10-12M10-24q3-10 10-12', 'none', 3) + c(-21, -37, 4.4, '#ffcf4a', 2.2) + c(21, -37, 4.4, '#ffcf4a', 2.2) + e(-9, -2, 7, 10, O, 0) + e(9, -2, 7, 10, O, 0) + spots([[-11, -6], [7, -6]], '#fff', 2.6) + spots([[-6, 2], [12, 2]], '#8df5bd', 1.3) + p('M-6 13q6 6 12 0', 'none', 2.6) + flat('<circle cx="-16" cy="9" r="3" fill="#ff9ab0" opacity=".7"/><circle cx="16" cy="9" r="3" fill="#ff9ab0" opacity=".7"/>'))
  + p('M92 92Q96 14 150 14t58 78z', u('ufD'), 4) + soft('M108 74q4-36 30-46', '#fff', 6, .9) + soft('M192 78q0-18-7-30', '#fff', 3.4, .7) + e(150, 98, 132, 39, u('ufM'), 4.8) + e(150, 86, 92, 21, u('ufT'), 3.4) + soft('M80 80q60-16 130-3', '#fff', 3, .9)
  + times(9, i => { const x = 40 + i * 27.500, k = Math.sqrt(1 - ((x - 150) / 132) ** 2); return soft(`M${q(150 + (x - 150) * .7)} ${q(86 + 19 * k)}L${q(x)} ${q(98 + 36 * k)}`, '#4a5c7c', 1.7, .7); }) + soft('M28 106q30 27 122 28t122-28', '#2c3a56', 5, .4) + soft('M30 86q8-10 30-17', '#fff', 3.4, .9)
  + [[42, 101], [77, 114], [114, 121], [150, 123], [186, 121], [223, 114], [258, 101]].map(([x, y], i) => c(x, y, 9.500, u(i % 2 ? 'ufR' : 'ufY'), 3) + spots([[x - 2.500, y - 3]], '#fff', 2.4)).join('') + e(150, 137, 40, 8, '#3f4f6e', 3) + e(150, 138, 28, 4.500, '#d8fff0', 1.8));

/* ---- fuse box ---- */
export const FUSES = I('0 0 170 200', down('fuB', '#e4ecf6', '#a9b9ce', '#6d7d96') + across('fuL', '#ff9aa6', '#f2405a', '#8f1230') + down('fuI', '#2c2748', '#17112c'),
  tube('M60 176q0 14-14 22M108 176q2 12 18 20M84 176v22', '#ffcf4a', 4, 4) + r(14, 10, 142, 168, 12, u('fuB'), 4.6) + soft('M24 164V28q0-9 9-9h96', '#fff', 4, .8) + r(30, 26, 110, 134, 7, u('fuI'), 3.2)
  + times(6, i => { const x = 38 + i % 3 * 33, y = i > 2 ? 108 : 34; return r(x, y, 28, 40, 4, '#efe9f8', 2.4) + r(x + 8, y + (i === 4 ? 22 : 6), 12, 13, 3, i === 4 ? '#ff5d73' : '#5b6b80', 2) + ln(`M${x + 5} ${y + 36}h18`, '#a99fc6', 1.8); }) + r(46, 80, 78, 22, 5, '#4a5870', 2.6) + r(74, 60, 22, 52, 7, u('fuL'), 3.4) + soft('M80 66v36', '#fff', 3, .7) + ln('M80 104h10M80 99h10', '#6b0f24', 1.800)
  + at(134, 34, p('M0-14l15 26h-30z', '#ffcf4a', 2.8) + p('M1-6l-5 9h4l-2 7 7-10H1z', O, .6)) + [[23, 19], [147, 19], [23, 169], [147, 169]].map(([x, y]) => c(x, y, 4, '#dbe6f2', 2) + ln(`M${x - 2} ${y - 1}l4 3`, O, 1.4)).join('') + f('M16 150q8 6 6 26h-3q-5-2-5-6zM150 60q-4 16 4 24V60z', '#a8481c', .5) + g('spark3', glint(48, 190, 1.2) + glint(126, 192, 1) + glint(84, 196, 1.3)));
export const EYES = I('0 0 60 34', '', g('eye', e(16, 17, 12, 14, '#ffe27a', 0) + e(44, 17, 12, 14, '#ffe27a', 0) + e(18, 18, 4, 11, '#0a0620', 0) + e(46, 18, 4, 11, '#0a0620', 0) + spots([[14, 11], [42, 11]], '#fff', 2.4)));

/* ---- the little dog, a Yorkshire terrier ---- */
export const LADY = (() => { seed = 4242; const strands = (n, fn, col, w) => times(n, i => { const [x, y, dx, dy, b] = fn(i / (n - 1)); return ln(`M${q(x)} ${q(y)}q${q(b + dx * .4)} ${q(dy * .5)} ${q(dx)} ${q(dy)}`, Array.isArray(col) ? col[i % col.length] : col, w); });
  return I('0 0 250 214', down('laB', '#8f86ae', '#5f5479', '#3b3154') + ball('laH', '#ffd9a0', '#e3a35a', '#a8662c') + down('laT', '#ffcf94', '#c98a4a', '#8b5528') + down('laE', '#a8662c', '#6e3f1a') + ball('laN', '#6a5876', '#1b1433', '#0a0620') + ball('laG', '#fff3b0', '#ffc93c', '#c9851a'),
    shadow(118, 206, 84, 6)
    + g('wag', p('M44 104Q6 84 12 38q8 8 16 6 2 14 12 20 6 18 24 28z', u('laT'), 4) + strands(9, k => [18 + k * 24, 48 + k * 44, 7 + k * 5, 20, -3], ['#ffe3bd', '#8b5528'], 1.8))
    + [[58, 156], [76, 160], [134, 160], [154, 156]].map(([x, y], i) => p(`M${x} ${y - 14}h18v42q8 2 7 10H${x + 1}q-5-2-1-12z`, i % 3 ? u('laT') : '#b0743c', 3.6) + ln(`M${x + 9} ${y + 32}v6M${x + 15} ${y + 32}v5M${x + 4} ${y}l2 10M${x + 11} ${y + 4}l1 10`, '#6e3f1a', 1.700)).join('')
    + p('M44 104q44-22 104 0l22 36q-2 16-10 28l-5-7-5 13-7-9-6 14-8-11-7 14-8-12-8 14-7-13-8 13-7-14-8 13-6-14-8 10-4-12-7 7q-12-42-2-75z', u('laB'), 4.2)
    + strands(24, k => [48 + k * 104, 104 - Math.sin(k * 3.14) * 9 + rnd(0, 8), rnd(-5, 3), rnd(44, 62), rnd(-6, 4)], ['#b8b0d4', '#322a48', '#4a4066', '#9d94bc'], 1.7) + soft('M58 102q40-14 84-2', '#d9d4ec', 4, .5)
    + p('M136 30L128-1q6 0 34 22zM206 24L226-3q6 8 4 36z', u('laE'), 4) + f('M139 24l-5-17q8 3 18 13zM211 23l11-17q2 8 2 20z', '#ffc0b0')
    + p('M136 104q-16-22-7-52 12-34 52-35 42 1 53 34 8 30-6 52l-6-4-5 13-9-8-8 14-10-9-11 12-8-11-11 7-5-12-10 7z', u('laH'), 4.2)
    + strands(14, k => [140 + k * 6, 34 + k * 56, -5, 20, -3], ['#8b5528', '#ffe3bd'], 1.8) + strands(14, k => [224 - k * 5, 34 + k * 54, 6, 20, 3], ['#8b5528', '#ffe3bd'], 1.8) + strands(12, k => [152 + k * 60, 24 + Math.abs(k - .5) * 10, (k - .5) * 18, 15, 0], ['#fff0d6', '#a8662c'], 1.8)
    + p('M152 78q14-20 30-10 16-10 32 10 4 22-12 27-10 4-20 0-10 4-20 0-14-5-10-27z', '#ffe8c4', 3) + strands(9, k => [156 + k * 22, 80 + k * 3, -6 + k * 3, 17, -2], '#d9a868', 1.600) + strands(9, k => [190 + k * 20, 83 - k * 3, 2 + k * 5, 17, 2], '#d9a868', 1.600)
    + e(164, 58, 12, 13, '#fff', 3) + e(203, 58, 12, 13, '#fff', 3) + c(166, 60, 8.500, '#5a3214', 0) + c(201, 60, 8.500, '#5a3214', 0) + spots([[166, 60], [201, 60]], '#0a0620', 5.5) + spots([[163, 56], [198, 56]], '#fff', 3.2) + spots([[169, 64], [204, 64]], '#fff', 1.5) + ln('M150 40q8-7 18-2M200 38q10-5 17 3', '#6e3f1a', 4)
    + e(183, 74, 11, 8, u('laN'), 2) + soft('M177 71q4-3 9-2', '#fff', 2.6, .8) + p('M183 82v7M166 88q8 8 17 1 9 7 17-1', 'none', 3) + p('M173 92q10 5 20 0 0 24-10 24t-10-24z', '#ff7d8f', 3) + ln('M183 95v13', '#c8324a', 2)
    + p('M181 17q-22-17-26-2t26 2q22-17 26-2t-26 2z', '#ff5d73', 3) + soft('M160 11q6-2 12 2M192 13q6-4 11-2', '#ffc2cb', 2.6, .9) + c(181, 16, 6.500, '#ff8fa0', 2.6)
    + tube('M138 112q42 20 84-2', '#f2405a', 6, 4.4) + times(6, i => c(q(146 + i * 14), q(115.500 + Math.sin(i / 5 * 3.14) * 4.500), 2, '#fff0b0', 1)) + c(181, 134, 9.500, u('laG'), 3) + p('M176 132q5-5 10 0-1 5-5 8-4-3-5-8z', '#fff4c8', 1.4)); })();
export const PAW = I('0 0 60 60', '', flat('<g fill="#7a4c31" opacity=".88"><path d="M30 28q14 2 15 15 0 9-9 8-6-2-12 0-9 1-9-8 1-13 15-15z"/><ellipse cx="12" cy="26" rx="6" ry="8" transform="rotate(-24 12 26)"/><ellipse cx="24" cy="14" rx="6" ry="9" transform="rotate(-6 24 14)"/><ellipse cx="38" cy="14" rx="6" ry="9" transform="rotate(8 38 14)"/><ellipse cx="49" cy="27" rx="6" ry="8" transform="rotate(26 49 27)"/></g>') + soft('M24 40q3-6 8-6', '#c08a5c', 2.4, .8));
