/* What lands on the screen stays there until the player removes it, can always be removed, and never breaks the game.
   Runs the browser demo in Chrome; skipped where there is none. */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { CHARACTERS } from '../www/characters.js';

const CHROME = process.env.CHROME ?? '/usr/bin/google-chrome', THINGS = '.cracker,.sofa,.blob,.buzz,.switch,.speaker,.scope,.saucer,.plank,.runner';
test('throws stay until they are removed, and the answers go on working', { skip: !existsSync(CHROME), concurrency: true, timeout: 110000 }, async t => {
  const { chromium } = await import('playwright-core');
  const root = new URL('../', import.meta.url).pathname, out = root + 'demo/out/';
  execFileSync('node', [root + 'demo/build.mjs', out]);
  const type = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8' };
  const site = http.createServer(async (q, r) => { const f = q.url === '/' ? 'index.html' : q.url.slice(1); try { const b = await readFile(out + f); r.setHeader('Content-Type', type[f.split('.').pop()]); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(47720);
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] }), errors = [];
  /* the second question with these things on their way to the player; the clock stands still, so there is time to look */
  const start = async who => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, locale: 'el-GR' }), p = await ctx.newPage(); p.on('pageerror', e => errors.push(`${who}: ${e.message}`));
    await p.goto('http://localhost:47720/'); await p.fill('input', 'Άννα'); await p.click('text=Παίξε');
    await p.waitForFunction(() => window.__quiz.game?.players.length === 4);
    await p.evaluate(who => {
      const g = window.__quiz.game, spare = ['maria', 'niko', 'john', 'sofia', 'eleni', 'tania', 'max'].filter(c => !who.includes(c)); g.players.forEach((x, i) => { x.char = i && who[i - 1] || spare.pop(); });
      g.start(); g.settle(); g.nextQuestion(); g.aims = { [g.players[0].id]: g.players.slice(1, 1 + who.length).map(x => x.id) }; g.nextQuestion(); g.tick = () => {};
    }, who);
    p.left = () => p.evaluate(async () => (await import('./fx.js')).fxLeft());
    p.choice = () => p.evaluate(() => window.__quiz.game.answers[window.__quiz.game.players[0].id]?.choice ?? null);
    await p.waitForTimeout(1600 + who.length * 260); assert.equal((await p.left()).length, who.length, who + ' landed'); return p;
  };
  const answer = async (p, who) => {
    const want = await p.evaluate(() => window.__quiz.game.questions[1].options.el[3]);
    const b = await p.locator('.opts button', { hasText: want }).boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await p.waitForTimeout(150);
    assert.equal(await p.choice(), 3, who + ': the tap gives the answer that was tapped');
    assert.equal(await p.evaluate(() => document.getElementById('fx').children.length), 0, who + ': nothing is left after the answer');
  };
  const clean = async (p, who) => {
    for (let n = 0; n < 70 && (await p.left()).length; n++) {
      if (await p.locator('.splat:not(.fade)').count()) { for (let y = 30; y < 480; y += 45) { await p.mouse.move(5, y); await p.mouse.move(385, y, { steps: 6 }); } }
      const at = await p.evaluate(q => { for (const e of [...document.querySelectorAll(q)].reverse()) { const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; if (getComputedStyle(e).pointerEvents !== 'none' && x > 5 && x < innerWidth - 5 && e.contains(document.elementFromPoint(x, y))) return { x, y }; } }, THINGS);
      if (at) await p.touchscreen.tap(at.x, at.y); await p.waitForTimeout(90);
    }
    assert.deepEqual(await p.left(), [], who + ' can be removed'); assert.equal(await p.choice(), null, who + ': removing it does not press an answer');
  };
  try {
    const stays = async who => { const p = await start([who]); await p.waitForTimeout(6000); assert.equal((await p.left()).length, 1, who + ' does not leave by itself'); await clean(p, who); await p.waitForTimeout(500); await answer(p, who); await p.context().close(); };
    /* an answer can also be given at once, straight through the mess */
    const over = async who => { const p = await start([who]); await answer(p, who); await p.context().close(); };
    /* the others' news arrive while the finger is on the button: the tap still counts */
    const held = async () => {
      const p = await start([]), b = await p.locator('.opts button').nth(2).boundingBox(); await p.mouse.move(b.x + 40, b.y + 20); await p.mouse.down();
      await p.evaluate(() => { const g = window.__quiz.game; g.message(g.players[1].conn, { t: 'answer', gid: g.gid, round: g.round, qn: g.qn, choice: 1, ms: 900 }); });
      await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(150); assert.equal(await p.choice(), 2, 'a tap is not lost to news'); await p.context().close();
    };
    const three = async who => { const p = await start(who); await clean(p, who.join()); await p.waitForTimeout(500); await answer(p, who.join()); await p.context().close(); };
    const jobs = [...CHARACTERS.map(c => () => stays(c)), ...['maria', 'tania', 'max', 'paul'].map(c => () => over(c)), held, () => three(['john', 'maria', 'ross']), () => three(['irene', 'eleni', 'tania']), () => three(['yannis', 'max', 'tom']), () => three(['niko', 'sofia', 'paul'])];
    await Promise.all([1, 2, 3, 4].map(async () => { while (jobs.length) await jobs.shift()(); }));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); site.close(); }
});
