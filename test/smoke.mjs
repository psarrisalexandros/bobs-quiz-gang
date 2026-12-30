/* Checks the built app on an emulator or simulator, over a real socket.
   node smoke.mjs guests <port>  the app is the host, two players play here and one of them keeps losing the line
   node smoke.mjs host <port>    the host is here, the app must come in and answer
   node smoke.mjs script-host | script-join <url>  prints what the app has to run */
import assert from 'node:assert/strict';
import net from 'node:net';
import { WebSocket, WebSocketServer } from 'ws';
import { Client } from '../www/client.js';
import { Game } from '../www/engine.js';
import { QUESTIONS } from '../www/questions.js';

const [mode, arg] = process.argv.slice(2);
const play = `setInterval(()=>{const m=window.__quiz.me;if(m&&m.state&&m.state.phase==='question')m.answer(0);if(m&&m.state&&m.state.choose&&!m.state.me.ready){m.pick(0,true);m.ready()}},300);`;
if (mode === 'script-host') { process.stdout.write(`window.__quiz.host();const w=setInterval(()=>{const g=window.__quiz.game;if(g&&g.players.length>=3){clearInterval(w);g.start()}},200);${play}true`); process.exit(); }
if (mode === 'script-join') { process.stdout.write(`window.__quiz.join(['${arg}'],null);${play}true`); process.exit(); }

const open = url => { const w = new WebSocket(url), s = { send: t => { if (w.readyState !== 1) throw new Error('closed'); w.send(t); }, close: () => w.close() }; w.on('open', () => s.onopen?.()); w.on('message', d => s.onmessage?.(String(d))); w.on('close', () => s.onclose?.()); w.on('error', () => {}); return s; };
const end = (code, text) => { console.log(text); process.exit(code); };
const LIMIT = (+process.env.SMOKE_SECONDS || 170) * 1000;
setTimeout(() => end(1, 'FAILED: too slow'), LIMIT);
const listening = port => new Promise(ok => { const s = net.connect(port, '127.0.0.1'); s.on('connect', () => { s.destroy(); ok(true); }); s.on('error', () => ok(false)); });

if (mode === 'guests') {
  while (!await listening(+arg)) await new Promise(r => setTimeout(r, 1000));
  console.log('the app is listening');
  let left = 2; const url = `ws://127.0.0.1:${arg}`;
  ['Άννα', 'Βασίλης'].forEach((name, i) => {
    let given = 0, seen = -1, was;
    const c = new Client({ open, urls: [url], profile: { secret: String(i).repeat(20), name }, onState: s => {
      if (!i && s.phase !== was) console.log('phase', was = s.phase, s.qn ?? '');
      if (s.choose && !s.choose.set && !s.me.ready) { if (s.choose.by[s.me.id]?.length) c.ready(); else c.pick(1 + i, true); }
      if (s.phase === 'question' && s.qn !== seen) { seen = s.qn; setTimeout(() => { if (i && s.qn % 3 === 1) c.lost(); const q = QUESTIONS.find(x => x.text.en === s.q.text); if (c.answer(s.q.options.indexOf(q.options.en[q.correct]))) given++; }, 500); }
      if (s.phase === 'final') {
        const me = s.players.find(p => p.id === s.me.id); console.log(name, 'given', given, 'counted', me.right, 'score', me.score, 'returns', me.returns);
        assert.equal(given, s.total); assert.equal(me.right, given); if (i) assert.ok(me.returns >= 3);
        c.stop(); if (!--left) end(0, 'OK: the app hosted a whole game');
      }
    } });
  });
} else {
  const sockets = new Map(); let n = 1;
  const game = new Game({ gid: 'smoke', questions: QUESTIONS.slice(0, 3), send: (c, m) => sockets.get(c)?.send(JSON.stringify(m)), log: (a, b) => console.log(a, b) });
  new WebSocketServer({ port: +arg }).on('connection', w => { const id = n++; sockets.set(id, w); w.on('message', d => game.message(id, JSON.parse(d))); w.on('close', () => { sockets.delete(id); game.disconnect(id); }); });
  setInterval(() => { game.tick(); if (game.phase === 'lobby' && game.players.length) game.start(); if (game.phase !== 'lobby' && Object.keys(game.answers).length) end(0, 'OK: the app joined and answered'); }, 200);
}
