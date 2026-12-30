/* The real screens in real browsers, the phone's own Java network code, and lines that are cut on purpose. */
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';

const WWW = new URL('../www/', import.meta.url).pathname, SHOTS = process.env.SHOTS;
const wait = ms => new Promise(r => setTimeout(r, ms));
async function until(f, what, ms = 20000) { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { const v = await f(); if (v) return v; } throw new Error('timed out: ' + what); }

function java(port) {
  const p = spawn('java', ['-cp', process.env.QUIZ_CP, 'DevHost', String(port), WWW], { stdio: ['ignore', 'pipe', 'inherit'] });
  return new Promise(r => p.stdout.on('data', d => String(d).includes('ready') && r(p)));
}
/* stands where the plugin stands in the app */
const plugin = port => `(() => {
  const L = {}, on = (k, d) => (L[k] ?? []).forEach(f => f(d)); let w, waiting = [];
  const ready = new Promise(r => { w = new WebSocket('ws://127.0.0.1:${port}'); w.onopen = r; });
  w.onmessage = e => { const m = e.data, k = m.split(' ', 1)[0], rest = m.slice(k.length + 1);
    if (['open', 'close', 'message'].includes(k)) { const id = parseInt(rest); on('lan', { kind: k, conn: id, text: k === 'message' ? rest.slice(String(id).length + 1) : undefined }); }
    else { const f = waiting.shift(); k === 'failed' ? f.no(new Error(rest)) : f.ok(rest); } };
  const ask = t => ready.then(() => new Promise((ok, no) => { waiting.push({ ok, no }); w.send(t); }));
  window.__lan = { addListener: (k, f) => (L[k] ??= []).push(f), addresses: async () => ({ addresses: ['127.0.0.1'] }),
    host: async o => ({ port: +await ask('host ' + o.port), addresses: ['127.0.0.1'] }), unhost: () => ask('unhost'),
    send: async o => w.send('send ' + o.conn + ' ' + o.text), close: async o => w.send('close ' + o.conn), connect: async o => ({ conn: +await ask('connect ' + o.url) }),
    browse: async () => {}, stopBrowse: async () => {} };
})()`;
/* a Wi-Fi that can swallow everything without telling anybody */
function badWifi(listen, target) {
  const w = { black: false };
  w.server = net.createServer(a => { if (w.black) return; const b = net.connect(target, '127.0.0.1'); a.on('data', d => w.black || b.write(d)); b.on('data', d => w.black || a.write(d)); for (const [x, y] of [[a, b], [b, a]]) { x.on('error', () => {}); x.on('close', () => { if (!w.black) y.destroy(); }); } }).listen(listen);
  return w;
}

test('a whole evening: cut lines, dead Wi-Fi, closed apps, host away, and the score stays right', { timeout: 240000 }, async t => {
  const procs = await Promise.all([java(47700), java(47701)]);
  const site = http.createServer(async (q, r) => { const p = q.url.split('?')[0]; try { const b = await readFile(WWW + (p === '/' ? 'index.html' : p.slice(1))); r.setHeader('Content-Type', p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(47710);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  t.after(async () => { await browser.close(); procs.forEach(p => p.kill()); site.close(); wifi.server.close(); });
  const wifi = badWifi(47790, 47800), errors = [];
  const phone = async (name, url, port, locale = 'el-GR') => {
    const c = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, locale });
    if (port) await c.addInitScript(plugin(port));
    const p = await c.newPage(); p.ctx = c; p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    await p.goto(url); await p.fill('input', name); return p;
  };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${n}.png` }); };
  const state = p => p.evaluate(() => window.__quiz.me?.state && { ...window.__quiz.me.state, live: window.__quiz.me.welcomed });
  const G = (f, a) => host.evaluate(f, a);

  let host = await phone('Αλέξανδρος', 'http://localhost:47710/', 47700);
  await shot(host, '1-home'); await host.click('text=Στήσε παιχνίδι'); await until(() => host.$('.qr'), 'QR');
  const link = await host.evaluate(() => window.__quiz.link()), gid = new URL(link).searchParams.get('g');
  /* the QR on the screen reads back as the same link */
  const read = await host.evaluate(async () => { const s = document.querySelector('.qr svg'); const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 500; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 500, 500); x.drawImage(i, 40, 40, 420, 420); return jsQR(x.getImageData(0, 0, 500, 500).data, 500, 500)?.data; });
  assert.equal(read, link);

  let maria = await phone('Μαρία', link); await maria.click('text=Μπες στο παιχνίδι');                  /* a guest's browser, page served by the host's phone */
  let nikos = await phone('Νίκος', link.replace('p=47800', 'p=47790')); await nikos.click('text=Μπες στο παιχνίδι'); /* behind the bad Wi-Fi */
  const eleni = await phone('Ελένη', 'http://localhost:47710/', 47701, 'en-US');                                  /* the app on another phone */
  await eleni.evaluate(l => { const a = window.__quiz.readLink(l); if (!a) throw new Error('link'); window.__test = a; }, link);
  await eleni.evaluate(g => { localStorage.setItem('last', JSON.stringify({ at: Date.now(), gid: g, urls: ['ws://127.0.0.1:47800'] })); }, gid); await eleni.reload();
  await until(async () => (await state(host))?.players.length === 4, 'four players'); await shot(host, '2-lobby');

  let QUESTIONS; const owed = {}; const give = async (p, name, right = true) => {
    const s = await state(p), c = QUESTIONS[s.qn].correct, i = right ? c : (c + 1) % 4;
    await p.locator('.opts button').nth(i).evaluate(b => b.click()); /* real taps are in throws.test.js */ if (right) owed[name] = (owed[name] ?? 0) + 1;
  };
  const all = () => [[host, 'Αλέξανδρος'], [maria, 'Μαρία'], [nikos, 'Νίκος'], [eleni, 'Ελένη']];
  const question = async n => { await until(async () => { for (const [p] of all()) { const s = await state(p); if (!(s?.live && s.phase === 'question' && s.qn === n && !s.paused)) return false; } return true; }, 'question ' + n, 60000); QUESTIONS = await G(() => window.__quiz.game.questions); };
  /* the categories: the host and Maria take Science, the others Cars, and all say they are ready */
  const picks = async () => { for (const [p, name] of all()) { const n = ['Αλέξανδρος', 'Μαρία'].includes(name) ? 2 : 3; await p.locator('.topics button').nth(n).evaluate(b => b.click()); await until(async () => (await state(p)).choose?.by[(await state(p)).me.id]?.includes(n), name + ' picks'); if (p !== all().at(-1)[0]) await p.locator('#go').click(); } await shot(maria, '2-choose'); await eleni.locator('#go').click(); };
  await host.click('text=Ξεκινάμε');

  await until(async () => (await Promise.all(all().map(([p]) => p.$('.topics')))).every(Boolean), 'the categories'); await picks(); await question(0); assert.deepEqual([...new Set(QUESTIONS.map(q => q.category.en))].sort(), ['Cars', 'Science']); assert.equal((await state(maria)).q.text, QUESTIONS[0].text.el); assert.equal((await state(eleni)).q.text, QUESTIONS[0].text.en, 'the same question in the language of each phone'); await shot(maria, '3-question');
  for (const [p, n] of all()) await give(p, n, p !== eleni);
  await until(async () => (await state(maria)).phase === 'reveal', 'reveal'); await shot(maria, '4-reveal');
  /* a throw from a guest's browser at the app on another phone */
  const id = name => G(n => window.__quiz.game.players.find(p => p.name === n).id, name), target = await id('Ελένη');
  await maria.locator('.row button[aria-label$="Ελένη"]').click(); await until(async () => (await state(maria)).me.aim === target, 'the throw is accepted');

  /* 1: the Wi-Fi goes dead without a word, the answer is given meanwhile */
  await question(1); { const s = await state(eleni); assert.deepEqual(s.players.find(p => p.id === target).hitBy, [await id('Μαρία')]); assert.ok(await eleni.evaluate(() => document.querySelector('#fx .note')?.textContent.includes('Μαρία')), 'it lands on the right screen'); assert.equal(await nikos.evaluate(() => document.getElementById('fx').children.length), 0); }
  wifi.black = true; await give(maria, 'Μαρία'); await give(host, 'Αλέξανδρος'); await give(eleni, 'Ελένη');
  await until(() => nikos.evaluate(() => !window.__quiz.me.welcomed), 'the phone notices'); await give(nikos, 'Νίκος'); await shot(nikos, '5-lost'); await wait(2000); wifi.black = false;
  await until(async () => (await state(nikos))?.live, 'back');

  /* 2: a guest closes the page completely and opens it again */
  await question(2); await give(maria, 'Μαρία'); const url = maria.url(); await maria.close(); maria = await maria.ctx.newPage(); await maria.goto(url);
  await until(async () => (await state(maria))?.live, 'walks straight back in'); assert.notEqual((await state(maria)).me.choice, null, 'the answer is still there');
  await give(host, 'Αλέξανδρος'); await give(nikos, 'Νίκος'); await give(eleni, 'Ελένη');

  /* 3: the test button, 8 seconds without a line */
  await question(3); await give(eleni, 'Ελένη'); await eleni.click('#cut'); for (const [p, n] of all()) if (p !== eleni) await give(p, n);

  /* 4: the host looks at another app for a while */
  await question(4); await host.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await until(async () => (await state(maria)).paused, 'pause reaches the guests'); await shot(maria, '6-pause'); const at = (await state(maria)).elapsed; await wait(4000);
  await host.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await until(async () => !(await state(maria)).paused, 'goes on'); assert.ok(await G(() => window.__quiz.game.elapsed) < at + 1500, 'the pause did not eat the time');
  for (const [p, n] of all()) await give(p, n);

  /* 5: the host's app is killed and opened again */
  await question(5); await give(maria, 'Μαρία'); await wait(300); const before = await G(() => window.__quiz.game.players.map(p => [p.name, p.score]));
  await host.close(); host = await host.ctx.newPage(); procs[0].kill(); await wait(1500); procs[0] = await java(47700);
  await host.goto('http://localhost:47710/'); await host.click('text=Συνέχισε το παιχνίδι'); await question(5);
  assert.deepEqual(await G(() => window.__quiz.game.questions), QUESTIONS, 'the same questions as before');
  assert.deepEqual(await G(() => window.__quiz.game.players.map(p => [p.name, p.score])), before); assert.equal(await G(() => window.__quiz.game.players.length), 4);
  for (const [p, n] of all()) if (p !== maria) await give(p, n);

  for (let n = 6; n < 10; n++) { await question(n); for (const [p, name] of all()) await give(p, name); await until(async () => (await state(maria)).phase === 'reveal', 'reveal ' + n); for (const [p] of all()) await p.locator('#go').click(); }
  await until(async () => (await state(maria)).phase === 'final', 'the end'); await shot(host, '7-final');
  const right = Object.fromEntries((await state(maria)).players.map(p => [p.name, p.right]));
  console.log('right answers counted', JSON.stringify(right), 'given', JSON.stringify(owed));
  assert.deepEqual(right, owed); assert.deepEqual(errors, []);
});
