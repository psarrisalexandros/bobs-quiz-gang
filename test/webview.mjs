/* Runs a line of JavaScript inside the app on an Android emulator (debug builds only): node webview.mjs <port> <script> */
import { WebSocket } from 'ws';
const [port, script] = process.argv.slice(2);
const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(p => p.type === 'page');
const w = new WebSocket(page.webSocketDebuggerUrl, { perMessageDeflate: false });
w.on('open', () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: script, awaitPromise: true, returnByValue: true } })));
w.on('message', d => { console.log(String(d).slice(0, 500)); process.exit(JSON.parse(d).result?.exceptionDetails ? 1 : 0); });
