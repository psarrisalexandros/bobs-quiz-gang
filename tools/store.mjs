/* node demo/build.mjs demo/out && node tools/store.mjs <out folder>: the pictures for the store page, from the real screens, in every language */
import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { portrait } from '../www/characters.js';
const root = new URL('../', import.meta.url).pathname, OUT = process.argv[2] ?? 'docs/store';
const WORDS = {
  el: { me: 'Αλέξης', title: 'Η Παρέα του Μπομπ', sub: 'Κουίζ παρέας, με όλα τα κινητά μαζί', shots: { home: 'Διάλεξε ποιος θα είσαι', choose: 'Όλοι διαλέγουν κατηγορίες', climb: 'Κάθε σωστή απάντηση σε ανεβάζει', hit: 'Σου ρίχνουν πράγματα. Ρίξε κι εσύ!', win: 'Και στο τέλος, πάρτι στη στέγη' } },
  en: { me: 'Alex', title: 'Bob’s Quiz Gang', sub: 'A party quiz for all your phones', shots: { home: 'Pick who you want to be', choose: 'Everybody picks the topics', climb: 'Every right answer takes you higher', hit: 'They throw things at you. Throw back!', win: 'And then, a party on the roof' } }
};
const TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8' };
const site = http.createServer(async (q, r) => { let p = decodeURI(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; try { const b = await readFile(root + p); r.setHeader('Content-Type', TYPE[p.split('.').pop()] ?? 'application/octet-stream'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(4801);
const at = 'http://localhost:4801/', W = 400, H = 726;
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium' });

async function lang(l) {
  const w = WORDS[l], dir = `${OUT}/${l}`, pic = {}; await mkdir(dir, { recursive: true });
  const context = await browser.newContext({ locale: l === 'el' ? 'el-GR' : 'en-US', viewport: { width: W, height: H }, deviceScaleFactor: 2.2, hasTouch: true }), errors = [];
  const open = async (url, stub) => { const p = await context.newPage(); p.on('pageerror', e => errors.push(e.message)); if (stub) await p.addInitScript(stub); await p.goto(url); return p; };
  const take = async (p, n) => { await p.evaluate(() => { for (const i of ['test', 'net', 'cut']) document.getElementById(i)?.style.setProperty('display', 'none', 'important'); }); pic[n] = (await p.screenshot()).toString('base64'); };
  const state = (p, f, a) => p.waitForFunction(f, a, { timeout: 60000 });

  let p = await open(at + 'www/', () => { window.__lan = { addListener() {}, browse: async () => {}, stopBrowse: async () => {}, addresses: async () => ({ addresses: ['192.168.1.5'] }) }; });
  await p.fill('input', w.me); await p.waitForTimeout(500); await take(p, 'home'); await p.close();

  p = await open(at + 'demo/out/'); p.setDefaultTimeout(8000); await p.fill('input', w.me); await p.click('button.main');
  await state(p, () => window.__quiz.game?.players.length === 4); await p.click('button.main');
  await state(p, () => window.__quiz.me.state.choose);
  for (const i of [0, 3]) await p.locator('.topics button').nth(i).click();
  await p.waitForTimeout(4200); await take(p, 'choose');
  /* the score of an evening half way through, so that the climb is not empty: a scene, not a played game */
  const jump = (qn, score) => p.evaluate(([qn, score]) => { const g = window.__quiz.game; g.qn = qn - 1; g.players.forEach((x, i) => { x.score = score[i]; x.given = qn; x.time = 30000; }); g.nextQuestion(); }, [qn, score]);
  await p.locator('#go').click(); await state(p, () => window.__quiz.me.state.phase === 'question');
  await jump(5, [3900, 3100, 3500, 2300]); await state(p, () => window.__quiz.me.state.phase === 'question' && window.__quiz.me.state.qn === 5);
  await p.evaluate(async key => { const m = await import('./fx.js'); m.clearFx(); m.hitFx({ key, hits: [{ char: 'eleni', name: window.__quiz.game.players[1].name }] }); }, 'store');
  await p.waitForTimeout(1500); await take(p, 'hit');
  await jump(6, [4400, 3700, 4100, 2300]); await state(p, () => window.__quiz.me.state.phase === 'question' && window.__quiz.me.state.qn === 6);
  await p.waitForTimeout(900); await p.locator('.opts button').nth(await p.evaluate(() => window.__quiz.game.questions[6].correct)).evaluate(b => b.click());
  await state(p, () => window.__quiz.me.state.phase === 'reveal'); await p.waitForTimeout(2300); await take(p, 'climb');
  await jump(9, [7300, 6100, 6500, 4300]); await state(p, () => window.__quiz.me.state.phase === 'question' && window.__quiz.me.state.qn === 9);
  await p.locator('.opts button').nth(await p.evaluate(() => window.__quiz.game.questions[9].correct)).evaluate(b => b.click());
  await state(p, () => window.__quiz.me.state.phase === 'reveal'); await p.locator('#go').click();
  await state(p, () => window.__quiz.me.state.phase === 'final'); await p.waitForTimeout(4500); await take(p, 'win'); await p.close();

  const paper = await browser.newContext({ deviceScaleFactor: 2 }), q = await paper.newPage();
  const page = async (file, width, height, body, type = 'jpeg') => {
    await q.setViewportSize({ width: width / 2, height: height / 2 }); await q.goto(at + 'www/fonts.css');
    await q.setContent(`<link rel="stylesheet" href="${at}www/fonts.css"><style>*{box-sizing:border-box;margin:0}body{width:${width / 2}px;height:${height / 2}px;overflow:hidden;background:radial-gradient(circle at 50% 30%,#7a5be0,#46319c 60%,#241a5c);font-family:FONT,system-ui,sans-serif;color:#fff;text-align:center}</style>${body}`.replaceAll('FONT', FONT));
    await q.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode())); }); await q.waitForTimeout(200);
    await q.screenshot({ path: file, type, ...(type === 'jpeg' ? { quality: 92 } : {}) });
  };
  let n = 0;
  for (const [k, text] of Object.entries(w.shots)) await page(`${dir}/phone-${++n}-${k}.jpg`, 1080 * S, 1920 * S, `<div style="height:${150 * S}px;display:grid;place-items:center;padding:${14 * S}px ${30 * S}px 0;font-size:${36 * S}px;font-weight:800;line-height:1.1;text-wrap:balance">${text}</div><img src="data:image/png;base64,${pic[k]}" style="width:${436 * S}px;height:${791 * S}px;border-radius:${30 * S}px;border:${6 * S}px solid #16122e;margin-top:${8 * S}px">`);
  const row = ['sofia', 'maria', 'bob', 'max', 'eleni'].map((c, i) => `<div style="width:${[104, 122, 150, 122, 104][i]}px;margin:0 -9px;z-index:${[0, 1, 2, 1, 0][i]}">${portrait(c, 'happy')}</div>`).join('');
  await page(`${dir}/feature-1024x500.png`, 1024 * S, 500 * S, `<div style="zoom:${S}"><h1 style="font-size:46px;font-weight:900;color:#ffcf4a;padding-top:16px;line-height:1">${w.title}</h1><p style="font-size:18px;font-weight:700;margin:7px 0 0">${w.sub}</p><div style="position:absolute;left:0;right:0;bottom:-26px;display:flex;justify-content:center;align-items:flex-end">${row}</div></div>`, 'png');
  await context.close(); await paper.close(); return errors;
}
const FONT = (await readFile(root + 'www/style.css', 'utf8')).match(/font(?:-family)?:[^;}]*?(['"]?)([A-Z][\w ]+)\1/)[2], S = 1;
console.log('font', FONT);
for (const l of Object.keys(WORDS)) console.log(l, 'page errors:', await lang(l));
await browser.close(); site.close();
