/* The mess on the screen must never break the game: with every throw, a tap on an answer still gives that answer.
   Runs the browser demo in Chrome; skipped where there is none. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { CHARACTERS, PEOPLE } from '../www/characters.js';

const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome';
test('every throw leaves the answers working', { skip: !existsSync(CHROME) }, async () => {
  const { chromium } = await import('playwright-core');
  const root = new URL('../', import.meta.url).pathname, out = root + 'demo/out/';
  execFileSync('node', [root + 'demo/build.mjs', out]);
  const type = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8' };
  const site = http.createServer(async (q, r) => { const f = q.url === '/' ? 'index.html' : q.url.slice(1); try { const b = await readFile(out + f); r.setHeader('Content-Type', type[f.split('.').pop()]); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(47720);
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] }), errors = [];
  try {
    const one = async who => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), p = await ctx.newPage(); p.on('pageerror', e => errors.push(`${who}: ${e.message}`));
      await p.goto('http://localhost:47720/'); await p.fill('input', 'Άννα'); await p.click('text=Παίξε');
      await p.waitForFunction(() => window.__quiz.game?.players.length === 4);
      /* one thrower with the thing we want, and the hit is already on its way */
      await p.evaluate(who => { const g = window.__quiz.game; for (const x of g.players) if (x.char === who) x.char = 'spare'; g.players[1].char = who; for (const x of g.players) if (x.char === 'spare') x.char = 'bob'; g.players.forEach(x => { if (x.char === 'bob') x.char = who === 'maria' ? 'niko' : 'maria'; }); g.start(); g.aims = { [g.players[0].id]: g.players[1].id }; g.nextQuestion(); }, who);
      await p.waitForTimeout(1500);
      assert.ok(await p.evaluate(() => document.body.classList.contains('fx-land')), who + ' lands');
      if (PEOPLE[who].item === 'sofa') { for (let i = 0; i < 3; i++) { const b = await p.locator('.sofa').boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(60); } await p.waitForTimeout(500); assert.equal(await p.locator('.sofa').count(), 0); }
      /* a real tap, on the middle of the button wherever it is now */
      const want = await p.evaluate(() => window.__quiz.game.questions[1].options[3]);
      const b = await p.locator('.opts button', { hasText: want }).boundingBox();
      await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(150);
      assert.equal(await p.evaluate(() => window.__quiz.game.answers[window.__quiz.game.players[0].id]?.choice), 3, who + ': the tap gives the answer that was tapped');
      assert.equal(await p.evaluate(() => document.getElementById('fx').children.length), 0, who + ': the mess goes away after the answer');
      await ctx.close();
    };
    for (let i = 0; i < CHARACTERS.length; i += 4) await Promise.all(CHARACTERS.slice(i, i + 4).map(one));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); site.close(); }
});
