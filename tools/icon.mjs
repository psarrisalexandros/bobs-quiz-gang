/* node tools/icon.mjs [preview.png]: the app icon and the opening screen, from the game's own drawings, in every size the phones want */
import { writeFileSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { portrait } from '../www/characters.js';

const O = '#16122e', root = new URL('../', import.meta.url).pathname;
const put = (svg, x, y, w) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${w * 124 / 112}" `);
const rays = Array.from({ length: 9 }, (_, i) => { const a = i * 40 - 98, q = d => [512 + 1100 * Math.cos(d * Math.PI / 180), 430 + 1100 * Math.sin(d * Math.PI / 180)].map(Math.round); return `<path d="M512 430L${q(a)}L${q(a + 20)}z"/>`; }).join('');
const back = `<defs><radialGradient id="b" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#7a5be0"/><stop offset=".6" stop-color="#46319c"/><stop offset="1" stop-color="#241a5c"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#b)"/><g fill="#fff" opacity=".09">${rays}</g>`;
const mark = `<g transform="translate(62 32) scale(.88)" stroke-linecap="round" stroke-linejoin="round"><path d="M404 196a112 104 0 1 1 164 92q-52 28-52 84" fill="none" stroke="${O}" stroke-width="150"/><circle cx="516" cy="478" r="72" fill="${O}"/><path d="M404 196a112 104 0 1 1 164 92q-52 28-52 84" fill="none" stroke="#ffcf4a" stroke-width="88"/><path d="M412 176a106 98 0 0 1 190-20" fill="none" stroke="#fff3b8" stroke-width="22"/><circle cx="516" cy="478" r="42" fill="#ffcf4a"/></g>`;
const gang = put(portrait('maria', 'happy'), -52, 452, 520) + put(portrait('max', 'happy'), 556, 452, 520) + put(portrait('bob', 'happy'), 202, 420, 620);
const page = (w, h, body, bg = 'transparent') => `<body style="margin:0;background:${bg}"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block">${body}</svg>`;
const scaled = (size, k, dx, dy, body) => `<g transform="translate(${dx} ${dy}) scale(${k})">${body}</g>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium' });
const tab = await browser.newPage();
async function shot(file, w, h, body, bg) {
  await tab.setViewportSize({ width: w, height: h });
  await tab.setContent(page(w, h, body, bg));
  await tab.screenshot({ path: file, omitBackground: !bg });
}
const whole = back + mark + gang;
if (process.argv[2]) await shot(process.argv[2], 1024, 1024, whole, '#241a5c');
else {
  const ios = root + 'ios/App/App/Assets.xcassets/', res = root + 'android/app/src/main/res/';
  await shot(ios + 'AppIcon.appiconset/AppIcon-512@2x.png', 1024, 1024, whole, '#241a5c');
  /* the opening screen: only the middle of the square is seen on a tall phone */
  const splash = (w, h, size) => scaled(size, size / 1024, (w - size) / 2, (h - size) / 2, `<clipPath id="r"><rect width="1024" height="1024" rx="230"/></clipPath><g clip-path="url(#r)">${whole}</g>`);
  for (const s of ['', '-1', '-2']) await shot(`${ios}Splash.imageset/splash-2732x2732${s}.png`, 2732, 2732, splash(2732, 2732, 560), '#1b1440');
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    const n = 48 * k, a = 108 * k;
    await shot(`${res}mipmap-${d}/ic_launcher.png`, n, n, `<clipPath id="r"><rect width="${n}" height="${n}" rx="${n * .22}"/></clipPath><g clip-path="url(#r)">${scaled(n, n / 1024, 0, 0, whole)}</g>`);
    await shot(`${res}mipmap-${d}/ic_launcher_round.png`, n, n, `<clipPath id="r"><circle cx="${n / 2}" cy="${n / 2}" r="${n / 2}"/></clipPath><g clip-path="url(#r)">${scaled(n, n / 1024, 0, 0, whole)}</g>`);
    /* Android cuts its own shape out of the middle: a circle of 66 of these 108 is always seen */
    await shot(`${res}mipmap-${d}/ic_launcher_foreground.png`, a, a, scaled(a, a * .69 / 1024, a * .155, a * .16, mark + gang));
  }
  const sizes = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] };
  for (const [d, [w, h]] of Object.entries(sizes)) {
    await shot(`${res}drawable-port-${d}/splash.png`, w, h, splash(w, h, w * .45), '#1b1440');
    await shot(`${res}drawable-land-${d}/splash.png`, h, w, splash(h, w, w * .45), '#1b1440');
  }
  await shot(`${res}drawable/splash.png`, 480, 320, splash(480, 320, 144), '#1b1440');
}
await browser.close();
