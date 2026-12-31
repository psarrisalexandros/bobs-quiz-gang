/* node tools/listen.mjs <folder>: every piece of music as a WAV file, played by the game's own instruments, with its loudness */
import { mkdirSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? 'music', www = new URL('../www/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const web = http.createServer(async (q, r) => { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(q.url.endsWith('.js') ? await readFile(www + q.url.slice(1)) : '<p>'); }).listen(0);
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium' }), page = await browser.newPage();
await page.goto(`http://127.0.0.1:${web.address().port}/`);
for (const [name, variant, file] of [['yard', 0], ['porch', 0], ['tiptoe', 0, 'tiptoe-1'], ['tiptoe', 1, 'tiptoe-2'], ['tiptoe', 2, 'tiptoe-3'], ['party', 0], ['right', 0], ['wrong', 0], ['hit', 0]]) {
  const r = await page.evaluate(async ([name, variant]) => {
    const { score, desk, strike } = await import('/music.js'), s = score(name, variant), x = new OfflineAudioContext(2, Math.ceil((s.long + 1) * 44100), 44100), d = desk(x);
    for (const n of s.notes) strike(x, d, n[0] + .01, n);
    const b = await x.startRendering(), L = b.getChannelData(0), R = b.getChannelData(1), pcm = new Int16Array(L.length * 2); let peak = 0, sum = 0;
    for (let i = 0; i < L.length; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); sum += L[i] ** 2; pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    let t = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768));
    return { data: btoa(t), peak, rms: Math.sqrt(sum / L.length), long: s.long, notes: s.notes.length };
  }, [name, variant]);
  const pcm = Buffer.from(r.data, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(`${out}/${file ?? name}.wav`, Buffer.concat([h, pcm]));
  console.log((file ?? name).padEnd(10), `${r.long.toFixed(2)} s, ${r.notes} notes, peak ${r.peak.toFixed(2)}, loudness ${(20 * Math.log10(r.rms)).toFixed(1)} dB`);
}
await browser.close(); web.close();
