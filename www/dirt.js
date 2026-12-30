/* Flour and mud: a lumpy layer with a height of its own, lit from the upper left, and the odd thing left in it. */
import { O } from './kit.js';

const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const LOOK = {
  mud: { ramp: ['#1d0f08', '#372012', '#55341f', '#70482c', '#8b5e3b', '#ad7d50'], gloss: 1, bump: 3.1, grain: .05, edge: .1 },
  flour: { ramp: ['#9d8fc4', '#c3b8df', '#dfd8f0', '#f1edfa', '#fdfbff', '#ffffff'], gloss: 0, bump: 3, grain: .13, edge: .075 }
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

function noise() {
  const N = 64, g = Float32Array.from({ length: N * N }, Math.random), at = (x, y) => g[(y & 63) * N + (x & 63)];
  return (x, y) => { const a = Math.floor(x), b = Math.floor(y); let s = x - a, t = y - b; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t); return (at(a, b) * (1 - s) + at(a + 1, b) * s) * (1 - t) + (at(a, b + 1) * (1 - s) + at(a + 1, b + 1) * s) * t; };
}
/* a few hand-drawn things: [path, fill, line width, line colour] */
const THINGS = {
  mud: [
    [['M-12 3q-3-11 8-13 14-1 15 9 0 10-12 9-9 1-11-5z', '#8d97a8', 2.4], ['M-6-4q5-5 11-2', 0, 2.2, '#e8eef6'], ['M8 4q2-3 1-6', 0, 1.6, '#5b6577']],
    [['M-9 2q-1-8 8-8 9 1 9 8-2 6-9 6t-8-6z', '#b8a48c', 2.2], ['M-4-2q3-3 7-1', 0, 1.8, '#f4e8d8']],
    [['M-2 14Q-10-6-20-14-4-10 2 12z', '#6fae3c', 2], ['M0 14Q0-10 4-24 12-6 5 14z', '#8bc94f', 2], ['M4 14Q12-4 24-8 16 4 9 15z', '#6fae3c', 2], ['M3 8q0-14 2-22', 0, 1.2, '#d5f59a']],
    [['M-26 4q5-13 13-3t13-1 14-1 11 3', 0, 11], ['M-26 4q5-13 13-3t13-1 14-1 11 3', 0, 6.6, '#ff9aa6'], ['M-24 1q5-9 11-2t13-1 13-1 10 2', 0, 1.8, '#ffd5da'], ['M23-1v4M28 0v3', 0, 1.8]],
    [['M0 18Q-22 8-16-12 8-20 18-4 18 12 0 18z', '#e08a2e', 2.4], ['M1 17Q0 0-12-9M0 6q7-2 12-7M-3-1q0-6-3-9', 0, 1.6, '#8f4a10'], ['M-11-10Q0-14 10-8', 0, 1.8, '#ffc98a']]
  ],
  flour: [
    [['M-30 6q-6-12 8-16 6-12 20-6 16-4 20 8 12 8 2 16-8 10-22 5-22 5-28-7z', '#fffdf4', 2.6], ['M-4 13a13 11 0 1 0-.1 0z', '#ffc21f', 2.4], ['M-11-2q4-6 10-5', 0, 3, '#fff3b8'], ['M-22 6q8 8 26 5', 0, 2, '#ddd2ee']],
    [['M-17 2q0-19 17-20 17 1 17 20l-6-5-5 6-6-6-6 6-5-6z', '#f7dcc0', 2.6], ['M-10-4q1-8 8-10', 0, 3, '#fff'], ['M9-2q1-6-2-10', 0, 2, '#d8ae88']],
    [['M0-20l6 12 14 2-10 9 3 14-13-7-13 7 3-14-10-9 14-2z', '#f0c07c', 2.8], ['M0-13l4 8 8 1-6 6 2 8-8-4', 0, 1.8, '#c98a3d'], ['M-7-5l4-1 3-6', 0, 2.2, '#ffe9c2']],
    [['M0 18Q-22 2-18-9-10-20 0-8 10-20 18-9 22 2 0 18z', '#f5cd92', 2.8], ['M-12-7q3-5 7-3', 0, 2.4, '#fff1d6'], ['M-6 3h.1M4 6h.1M6-4h.1', 0, 3.6, '#a8662c']],
    [['M-52-9H36q6 0 6 9t-6 9H-52q-6 0-6-9t6-9z', '#d99a5b', 3], ['M42-4h15q5 0 5 4t-5 4H42zM-58-4h-15q-5 0-5 4t5 4h15z', '#8f5629', 2.6], ['M-50-4h80M-46 3h60', 0, 1.8, '#f3c792'], ['M-30-1h22M0 0h24', 0, 1.3, '#a8662c']]
  ]
};

export function paint(x, z, W, H, kind) {
  const look = LOOK[kind], ramp = look.ramp.map(rgb), top = Math.max(0, Math.floor(z.top - 90)), h = Math.min(H, Math.ceil(z.top + z.height + 92)) - top, w = Math.ceil(W), lay = document.createElement('canvas'); lay.width = w; lay.height = h;
  const lx = lay.getContext('2d'), img = lx.createImageData(w, h), px = img.data, a = noise(), b = noise(), y0 = z.top - top, y1 = y0 + z.height, domes = [], rows = Math.ceil(z.height / 58);
  for (let j = 0; j <= rows; j++) for (let i = 0; i < 6; i++) domes.push([(i + rnd(.1, .9)) * W / 6, y0 + (j + rnd(-.2, .6)) * z.height / rows, rnd(40, 66), 1, rnd(.75, 1.1)]);
  for (let i = 0; i < 9; i++) domes.push([rnd(10, W - 10), y1 + rnd(14, 34), rnd(9, 15), kind === 'mud' ? rnd(.22, .38) : .8, .8]);          /* what runs down */
  for (let i = 0; i < 26; i++) domes.push([rnd(4, W - 4), Math.random() < .5 ? y0 + rnd(-40, -4) : y1 + rnd(8, 74), rnd(3, 8), 1, .7]);
  const f = new Float32Array(w * h).fill(-1);
  for (const [cx, cy, R, sy, k] of domes) {
    const X = R * 1.25, Y = X / sy;
    for (let j = Math.max(0, Math.floor(cy - Y)); j < Math.min(h, cy + Y); j++) for (let i = Math.max(0, Math.floor(cx - X)); i < Math.min(w, cx + X); i++) {
      const dx = (i - cx) / R, dy = (j - cy) * sy / R, v = (1 - dx * dx - dy * dy) * k, o = j * w + i, was = f[o], m = Math.max(0, .22 - Math.abs(was - v)) / .22; f[o] = Math.max(was, v) + m * m * .055;
    }
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) f[j * w + i] += (a(i / 21, j / 21) - .5) * .34 + (b(i / 8, j / 8) - .5) * .13;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i, v = f[o]; if (v <= 0) continue;
    const L = i ? f[o - 1] : v, T = j ? f[o - w] : v, gx = (v - (L > 0 ? L : 0)) * look.bump * 6, gy = (v - (T > 0 ? T : 0)) * look.bump * 6, len = Math.hypot(gx, gy, 1);
    const lit = (gx * .5 + gy * .72 + .62) / len, tone = clamp(.12 + lit * .74 + Math.min(v, .8) * .16 + (Math.random() - .5) * look.grain) * (ramp.length - 1), n = Math.min(ramp.length - 2, Math.floor(tone)), t = tone - n, q = o * 4;
    let [r, g, bl] = ramp[n].map((c, m) => c + (ramp[n + 1][m] - c) * t);
    if (look.gloss) { const s = clamp((gx * .46 + gy * .66 + .6) / len) ** 20 * .95 * clamp(b(i / 26, j / 26) * 2.6 - .7); r += (255 - r) * s; g += (244 - g) * s; bl += (228 - bl) * s; }
    const e = clamp((v - look.edge * .6) / (look.edge * .5)); r = 22 + (r - 22) * e; g = 18 + (g - 18) * e; bl = 46 + (bl - 46) * e;
    px[q] = r; px[q + 1] = g; px[q + 2] = bl; px[q + 3] = 255 * clamp(v / .02);
  }
  lx.putImageData(img, 0, 0);
  if (kind === 'flour') for (let i = 0; i < 20; i++) { const R = rnd(26, 60), cx = rnd(0, W), cy = i % 2 ? z.top + rnd(-36, 6) : z.top + z.height + rnd(0, 56), s = x.createRadialGradient(cx, cy, 0, cx, cy, R); s.addColorStop(0, '#ffffff88'); s.addColorStop(1, '#ffffff00'); x.fillStyle = s; x.fillRect(cx - R, cy - R, R * 2, R * 2); }
  x.drawImage(lay, 0, top, w, h);
  if (kind === 'flour') { x.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { x.beginPath(); x.arc(rnd(0, W), z.top + rnd(-60, z.height + 90), rnd(.5, 1.900), 0, 7); x.fill(); } }
  const list = THINGS[kind], spot = list.map((_, i) => [(i % 2 ? .74 : .26) + rnd(-.1, .1), (i + .5) / list.length]);
  list.forEach((parts, i) => {
    x.save(); x.translate(spot[i][0] * W, z.top + spot[i][1] * z.height); x.rotate(rnd(-.5, .5)); const k = rnd(1.050, 1.300); x.scale(k, k); x.lineCap = x.lineJoin = 'round';
    x.fillStyle = kind === 'mud' ? '#1a0b0555' : '#6a5a9a44'; x.save(); x.translate(3, 5); if (parts[0][1]) x.fill(new Path2D(parts[0][0])); x.restore();
    for (const [d, fill, lw, col] of parts) { const path = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(path); } x.strokeStyle = col ?? O; x.lineWidth = lw; x.stroke(path); }
    x.restore();
  });
}
