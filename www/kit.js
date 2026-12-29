/* The pens and brushes for every drawing: one dark outline, flat colour, then shade, light, stitches and strands on top. */
export const O = '#16122e';
export const c = (x, y, r, f = 'none', w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${w}"/>`;
export const p = (d, f = 'none', w = 3) => `<path d="${d}" fill="${f}" stroke-width="${w}"/>`;
export const r = (x, y, w, h, rx, f, s = 3, t = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke-width="${s}"${t && ` transform="${t}"`}/>`;
export const e = (x, y, a, b, f, w = 3) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke-width="${w}"/>`;
export const flat = s => `<g stroke="none">${s}</g>`;
export const g = (cls, s) => `<g class="${cls}">${s}</g>`;
export const at = (x, y, s, a = 0, k = 1) => `<g transform="translate(${x} ${y})${a ? ` rotate(${a})` : ''}${k !== 1 ? ` scale(${k})` : ''}">${s}</g>`;
/* no outline: a plain patch, a shadow, a light, a coloured line, a seam */
export const f = (d, col, o = 1) => `<path d="${d}" fill="${col}" stroke="none"${o < 1 ? ` opacity="${o}"` : ''}/>`;
export const sh = (d, o = .2) => f(d, '#3b1052', o);
export const hi = (d, w = 2.4, o = .5) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${o}"/>`;
export const ln = (d, col, w = 1.6, o = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ''}/>`;
export const st = (d, col = '#fff', w = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="2.200 2" opacity=".75"/>`;
export const tube = (d, col, w, o = 6) => `<path d="${d}" fill="none" stroke-width="${w + o}"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
export const spots = (list, col, R = 2) => flat(list.map(([x, y, k = 1]) => `<circle cx="${x}" cy="${y}" r="${R * k}" fill="${col}"/>`).join(''));
export const G = (box, cls, body) => `<svg class="art ${cls}" viewBox="${box}" aria-hidden="true"><g stroke="${O}" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

export const bee = (x, y, k = 1) => `<g class="bee">${at(x, y, e(-1.5, -4.5, 3, 4.4, '#dff3ff', 1.2) + e(3, -4.5, 3, 4.4, '#dff3ff', 1.2) + ln('M-1.500-7v4M3-7v4', '#8fb8d8', .7) + e(0, 0, 6, 4.4, '#ffcf4a', 1.7) + p('M-1.500-4q-1 4 0 8M2-4q1 4 0 8', 'none', 1.8) + p('M6 0l3 .5', 'none', 1.5) + p('M-5-3l-2-3M-3.500-4l-1-3', 'none', 1) + flat(`<circle cx="-3.800" cy="-.8" r="1.100" fill="${O}"/><circle cx="-4.200" cy="-1.200" r=".4" fill="#fff"/>`) + hi('M-2-2.600q2-1 4 0', .9, .7), 0, k)}</g>`;
export const bolt = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M4-10-5 2h5l-3 9 9-13H1z" fill="#ffe27a" stroke-width="${2 / k}"/>${hi('M2.500-7-1.500-1', 1.3, .8)}</g>`;
