import { Game, CHARACTERS, LIMIT } from './engine.js';
import { Client } from './client.js';
import { QUESTIONS } from './questions.js';

const $ = id => document.getElementById(id), main = $('main');
const el = (tag, cls = '', text = '', kids = []) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; e.append(...kids); return e; };
const btn = (text, cls, f) => { const b = el('button', cls, text); b.addEventListener('click', f); return b; };
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or private */ } }
};
const random = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');

/* ---- the phone's network: the app's plugin, or nothing in a guest's browser ---- */
const Cap = window.Capacitor, native = !!Cap?.isNativePlatform?.(), platform = native ? Cap.getPlatform() : 'web';
const Lan = window.__lan ?? (native ? Cap.registerPlugin('Lan') : null);
const lines = new Map();                   /* connection id -> socket-like, for calls this phone makes through the plugin */
let game = null, me = null, view = null, games = new Map(), hostInfo = null, cutUntil = 0, dropsSeen = 0;

const logLines = [];
function log(kind, text = '') {
  logLines.push(`${new Date().toLocaleTimeString('el-GR')} ${kind} ${text}`);
  if (logLines.length > 200) logLines.shift();
  $('log').textContent = [...logLines].reverse().join('\n');
}

const profile = store.get('profile') ?? { name: '', char: CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)], secret: random(16) };
store.set('profile', profile);

Lan?.addListener('lan', e => {
  if (lines.has(e.conn)) {
    const s = lines.get(e.conn);
    if (e.kind === 'open') s.onopen?.();
    if (e.kind === 'message') s.onmessage?.(e.text);
    if (e.kind === 'close') { lines.delete(e.conn); s.onclose?.(); }
    return;
  }
  if (!game) return;
  if (e.kind === 'message') { let m; try { m = JSON.parse(e.text); } catch { return; } game.message(e.conn, m); }
  if (e.kind === 'close') game.disconnect(e.conn);
});
Lan?.addListener('game', g => {
  if (g.lost) { for (const [k, v] of games) if (v.service === g.lost) games.delete(k); }
  else if (g.gid && g.addresses) { games.set(g.gid, { ...g, urls: urlsOf(g.addresses.split(','), g.port) }); waitingFor?.(g.gid); }
  if (view === 'home') drawGames();
});
let waitingFor = null;
const urlsOf = (addresses, port) => addresses.filter(Boolean).map(a => `ws://${a}:${port}`);

/* a line to the host. On Android it goes through the plugin (browsers there restrict local sockets), elsewhere it is a plain WebSocket */
function open(url) {
  if (performance.now() < cutUntil) throw new Error('cut for the test');
  if (url === 'local') return openLocal();
  if (Lan && (platform === 'android' || window.__lan)) {
    let id = null, dead = false;
    const s = { send: t => { if (id == null || dead) throw new Error('closed'); Lan.send({ conn: id, text: t }); }, close: () => { dead = true; if (id != null) { lines.delete(id); Lan.close({ conn: id }); } } };
    Lan.connect({ url }).then(r => { id = r.conn; if (dead) Lan.close({ conn: id }); else lines.set(id, s); }, () => s.onclose?.());
    return s;
  }
  const w = new WebSocket(url), s = { send: t => { if (w.readyState !== 1) throw new Error('closed'); w.send(t); }, close: () => w.close() };
  w.onopen = () => s.onopen?.(); w.onmessage = e => s.onmessage?.(e.data); w.onclose = () => s.onclose?.();
  return s;
}

/* the host plays too, over a line that never leaves the phone; its connection id is 0 */
let localLine = null;
function openLocal() {
  const s = { send: t => queueMicrotask(() => { if (localLine === s) game?.message(0, JSON.parse(t)); }), close: () => { if (localLine === s) { localLine = null; game?.disconnect(0); } } };
  localLine = s; setTimeout(() => s.onopen?.(), 0);
  return s;
}

/* ---- host ---- */
async function host(saved = null) {
  leave(false); byHand = false;
  const opts = {
    questions: QUESTIONS, log,
    send: (c, m) => { const t = JSON.stringify(m); if (c === 0) { const s = localLine; queueMicrotask(() => s?.onmessage?.(t)); } else Lan.send({ conn: c, text: t }); },
    save: s => store.set('host', s.phase === 'final' ? null : { at: Date.now(), port: hostInfo?.port ?? 47800, game: s })
  };
  const g = saved ? Game.restore(saved.game, opts) : new Game({ gid: random(4), ...opts });
  try { hostInfo = await Lan.host({ port: saved?.port ?? 47800, gid: g.gid, name: profile.name }); }
  catch (e) { log('host failed', e.message); return veil('Δεν άνοιξε το παιχνίδι', 'Έλεγξε ότι το Wi-Fi είναι ανοιχτό και δοκίμασε ξανά.', () => { veil(); home(); }); }
  game = g; log('host', `${hostInfo.addresses.join(' ')} :${hostInfo.port}`);
  g.timer = setInterval(() => g.tick(), 200);
  g.watch = setInterval(checkAddress, 4000);
  join(['local'], g.gid, true);
  if (saved && g.paused) comeBack();
}

async function checkAddress() {
  if (!game || document.hidden) return;
  const { addresses } = await Lan.addresses();
  if (!hostInfo || addresses.join() === hostInfo.addresses.join()) return;
  log('address', addresses.join(' ') || 'none');
  if (addresses.length) hostInfo = await Lan.host({ port: hostInfo.port, gid: game.gid, name: profile.name });
  else hostInfo.addresses = [];
  if (me?.state) draw(me.state);
}

const joinLink = () => hostInfo?.addresses.length ? `http://${hostInfo.addresses[0]}:${hostInfo.port + 1}/?g=${game.gid}&p=${hostInfo.port}&a=${hostInfo.addresses.join(',')}` : null;

/* the host is back on the screen: go on as soon as everybody has returned, or after a few seconds */
let byHand = false, hostWasOn = [];
function comeBack() {
  const g = game, from = Date.now();
  const check = () => {
    if (game !== g || document.hidden) return;
    const all = hostWasOn.every(id => g.players.find(p => p.id === id)?.on ?? true);
    if (Date.now() - from > (all && hostWasOn.length ? 1500 : 8000)) g.resume(); else setTimeout(check, 250);
  };
  check();
}

document.addEventListener('visibilitychange', async () => {
  log(document.hidden ? 'screen off' : 'screen on');
  if (document.hidden) {
    if (game && !game.paused) { hostWasOn = game.players.filter(p => p.on).map(p => p.id); game.pause(); }
    return;
  }
  if (game) {
    /* iOS closes a sleeping app's sockets, so the door has to be opened again; Android keeps them */
    if (platform === 'ios') try { hostInfo = await Lan.host({ port: hostInfo.port, gid: game.gid, name: profile.name }); } catch (e) { log('host failed', e.message); }
    else await checkAddress();
    if (!byHand) comeBack();
  }
  me?.nudge();
});
addEventListener('online', () => me?.nudge());

/* ---- guest (and the host's own seat) ---- */
function join(urls, gid, own = false) {
  if (!own) { leave(false); store.set('last', { at: Date.now(), gid, urls }); }
  Lan?.stopBrowse?.();
  dropsSeen = 0;
  me = new Client({
    open, urls, profile, onState: s => { if (me && s.gid !== gid && gid) log('other game', s.gid); draw(s); },
    onStatus: (s, why) => {
      log(s, why ?? '');
      if (s === 'lost') dropsSeen++;
      if (s === 'refused') { store.set('last', null); leave(); return veil({ full: 'Η παρέα είναι πλήρης', version: 'Χρειάζεται η ίδια έκδοση σε όλα τα κινητά' }[why] ?? 'Δεν έγινε σύνδεση', '', () => { veil(); home(); }); }
      if (s === 'replaced') { leave(); return veil('Μπήκες από άλλη οθόνη', '', () => { veil(); home(); }); }
      drawLine();
    },
    rediscover: Lan && !own ? found => {
      waitingFor = id => { if (id === gid) { waitingFor = null; log('found again'); found(games.get(id).urls); } };
      games.delete(gid); Lan.browse().catch(() => {});
    } : null
  });
  view = 'game'; drawLine();
}

function leave(bye = true) {
  me?.stop(bye); me = null; waitingFor = null; veil();
  if (game) { clearInterval(game.timer); clearInterval(game.watch); game = null; Lan.unhost(); }
  if (bye) { store.set('last', null); }
}
function exit() { if (game) store.set('host', null); leave(); home(); }

/* ---- screens ---- */
function home() {
  view = 'home'; games.clear();
  Lan?.browse().catch(e => log('browse failed', e.message));
  const name = el('input'); name.placeholder = 'Το όνομά σου'; name.maxLength = 14; name.value = profile.name;
  name.addEventListener('input', () => { profile.name = name.value; store.set('profile', profile); });
  const chars = el('div', 'chars', '', CHARACTERS.map(c => {
    const b = btn(c, c === profile.char ? 'on' : '', () => { profile.char = c; store.set('profile', profile); chars.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });
    b.setAttribute('aria-label', 'χαρακτήρας ' + c); return b;
  }));
  const need = f => () => { if (!profile.name.trim()) { name.focus(); name.style.borderColor = 'var(--bad)'; return; } f(); };
  const parts = [el('h1', '', 'Η Παρέα του Μπομπ'), el('p', 'dim center', 'Δοκιμή σύνδεσης'), name, chars];
  const saved = store.get('host'), q = new URLSearchParams(location.search);
  if (window.__demo) parts.push(btn('Παίξε', 'main', need(() => host())), el('p', 'dim center', 'Δοκιμή στον browser: οι άλλοι τρεις παίκτες είναι ψεύτικοι.'));
  else if (Lan) {
    if (saved && Date.now() - saved.at < 6 * 3600e3 && saved.game.phase !== 'lobby') parts.push(btn('Συνέχισε το παιχνίδι που έστησες', 'main', need(() => host(saved))));
    parts.push(btn('Στήσε παιχνίδι', 'main', need(() => host())), btn('Σκάναρε το QR του φίλου σου', '', need(scan)), el('p', 'dim', 'Παιχνίδια στο ίδιο Wi-Fi'), el('div', 'list'));
    parts.at(-1).id = 'games';
  } else if (q.get('p')) {
    parts.push(btn('Μπες στο παιχνίδι', 'main', need(() => join([`ws://${location.hostname}:${+q.get('p')}`], q.get('g')))));
  }
  main.replaceChildren(...parts); drawGames(); drawLine();
}

function drawGames() {
  const box = $('games'); if (!box) return;
  const list = [...games.values()].map(g => btn(`Μπες: το παιχνίδι ${g.name ? 'με ' + g.name : ''}`, '', () => { if (!profile.name.trim()) return main.querySelector('input').focus(); join(g.urls, g.gid); }));
  box.replaceChildren(...(list.length ? list : [el('p', 'dim', 'Ψάχνω…')]));
}

async function scan() {
  const box = $('cam'), video = box.querySelector('video'); let stream, on = true;
  const stop = () => { on = false; box.classList.remove('on'); stream?.getTracks().forEach(t => t.stop()); };
  box.querySelector('button').onclick = stop;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch (e) { log('camera', e.name); return veil('Δεν άνοιξε η κάμερα', 'Δώσε άδεια για την κάμερα από τις ρυθμίσεις του κινητού.', () => veil()); }
  box.classList.add('on'); video.srcObject = stream; await video.play();
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const look = () => {
    if (!on) return;
    if (video.videoWidth) {
      const k = Math.min(1, 640 / video.videoWidth); c.width = video.videoWidth * k; c.height = video.videoHeight * k;
      x.drawImage(video, 0, 0, c.width, c.height);
      const r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), t = r && readLink(r.data);
      if (t) { stop(); return join(t.urls, t.gid); }
    }
    setTimeout(look, 120);
  };
  look();
}

function readLink(text) {
  try {
    const u = new URL(text), port = +u.searchParams.get('p'), gid = u.searchParams.get('g'), a = (u.searchParams.get('a') ?? '').split(',').filter(x => /^\d{1,3}(\.\d{1,3}){3}$/.test(x));
    return gid && port > 1023 && port < 65536 && a.length ? { gid, urls: urlsOf(a, port) } : null;
  } catch { return null; }
}

function veil(title, sub = '', f = exit) { $('veil').classList.toggle('on', !!title); if (title) { $('veilT').textContent = title; $('veilS').textContent = sub; $('veilB').textContent = f === exit ? 'Έξοδος' : 'Εντάξει'; $('veilB').onclick = f; } }

function drawLine() {
  if (view !== 'game' || !me) { $('net').textContent = 'Χωρίς σύνδεση'; $('cut').hidden = true; return; }
  $('cut').hidden = !!game && !window.__demo;
  $('net').textContent = window.__demo ? `Διακοπές ${dropsSeen}` : game ? `Host ${hostInfo?.addresses[0] ?? 'χωρίς Wi-Fi'}` : `${me.rtt ?? '–'} ms · διακοπές ${dropsSeen}`;
  const s = me.state;
  /* while the time still runs, the player can go on answering without a line: the answer leaves when the line is back */
  const offline = !me.welcomed && s?.phase === 'question' && !s.paused && me.elapsed() < LIMIT;
  $('net').classList.toggle('off', offline);
  if (offline) { $('net').textContent = 'Χάθηκε η σύνδεση, ξαναμπαίνεις…'; $('cut').hidden = true; return veil(); }
  if (!me.welcomed) return veil(s ? 'Χάθηκε η σύνδεση' : 'Σύνδεση…', s ? 'Ξαναμπαίνεις αυτόματα, οι βαθμοί σου είναι ασφαλείς.' : 'Πρέπει να είστε στο ίδιο Wi-Fi.');
  if (s?.paused && game && byHand) { veil('Παύση', '', () => { byHand = false; game?.resume(); }); $('veilB').textContent = 'Συνέχεια'; return; }
  if (s?.paused) return veil('Παύση', game ? 'Συνεχίζουμε μόλις γυρίσουν όλοι.' : 'Περιμένουμε όποιον έστησε το παιχνίδι.');
  veil();
}

const playerRow = (p, s) => {
  const r = el('div', `row${p.on ? '' : ' off'}${p.id === s.me.id ? ' me' : ''}`);
  r.append(el('span', 'c', p.char), el('span', 'n', p.name + (p.on ? '' : ' (εκτός)')));
  if (s.phase === 'question') r.append(el('span', '', p.answered ? '✓' : '…'));
  else if (s.phase !== 'lobby') { if (p.gain) r.append(el('span', 'gain', '+' + p.gain)); r.append(el('span', 's', String(p.score))); }
  return r;
};

function draw(s) {
  if (!me || view !== 'game') return;
  drawLine();
  const ranked = [...s.players].sort((a, b) => b.score - a.score || a.id - b.id), parts = [];
  if (s.phase === 'lobby') {
    parts.push(el('h1', '', 'Μαζευόμαστε'));
    if (game) {
      const link = window.__demo ? null : joinLink();
      if (window.__demo) parts.push(el('p', 'dim center', 'Στα κινητά εδώ θα είναι το QR για τους φίλους σου.'));
      else if (link) { const q = window.qrcode(0, 'M'); q.addData(link); q.make(); const box = el('div', 'qr'); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); box.dataset.link = link; parts.push(box, el('p', 'dim center', 'Οι φίλοι σου μπαίνουν από τη λίστα της εφαρμογής ή σκανάροντας αυτό.')); }
      else parts.push(el('p', 'center', 'Σύνδεσε το κινητό σε Wi-Fi ή άνοιξε το hotspot του.'));
      parts.push(btn(`Ξεκινάμε (${s.players.filter(p => p.on).length})`, 'main', () => game?.start()));
    } else parts.push(el('p', 'dim center', 'Είσαι μέσα. Περιμένουμε να ξεκινήσει το παιχνίδι.'));
    parts.push(el('div', 'list', '', s.players.map(p => playerRow(p, s))));
  } else if (s.q) {
    const mine = s.me.choice ?? me.waiting()?.choice ?? null, open = s.phase === 'question';
    const bar = el('div', 'bar', '', [el('i')]); if (open) { bar.id = 'bar'; paintBar(bar); } else bar.style.visibility = 'hidden';
    const opts = el('div', 'opts', '', s.q.options.map((o, i) => {
      const b = btn(o, `${i === mine ? 'mine ' : ''}${!open && i === s.correct ? 'right' : !open && i === mine ? 'wrong' : ''}`, () => { if (me.answer(i)) draw(me.state); });
      b.disabled = open && mine != null && i !== mine; return b;
    }));
    parts.push(el('div', 'head dim', '', [el('span', '', `${s.qn + 1}/${s.total} · ${s.q.category}`), el('span', '', ['', 'Εύκολη', 'Μέτρια', 'Δύσκολη'][s.q.difficulty])]), bar, el('h2', '', s.q.text), opts, el('div', 'list', '', (open ? s.players : ranked).map(p => playerRow(p, s))));
  } else if (s.phase === 'final') {
    const top = ranked.filter(p => p.score === ranked[0].score);
    parts.push(el('h1', '', `${top.map(p => p.char).join('')} ${top.length > 1 ? 'Ισοπαλία' : 'Νικητής: ' + top[0].name}`), el('div', 'list', '', ranked.map(p => playerRow(p, s))));
    parts.push(el('p', 'dim', 'Σωστές και επιστροφές: ' + ranked.map(p => `${p.name} ${p.right}/${s.total}, ${p.returns}`).join(' · ')));
    if (game) parts.push(btn('Πάλι από την αρχή', 'main', () => game?.start()));
  }
  if (game && (s.phase === 'question' || s.phase === 'reveal')) parts.push(btn('Παύση', 'small', () => { byHand = true; game.pause(); }));
  if (s.phase === 'lobby' || s.phase === 'final') parts.push(btn('Έξοδος', 'small', exit));
  main.replaceChildren(...parts);
}

/* painted on every frame, and at once when the screen is redrawn, so that it only ever shrinks */
function paintBar(b) { b.firstChild.style.transform = `scaleX(${Math.max(0, 1 - me.elapsed() / LIMIT)})`; }
(function frame() { const b = $('bar'); if (b && me) paintBar(b); requestAnimationFrame(frame); })();
setInterval(drawLineIfNeeded, 1500);
function drawLineIfNeeded() { if (view === 'game' && me && !me.state?.paused) drawLine(); }

$('cut').addEventListener('click', () => { if (!me || (game && !window.__demo)) return; log('cut for 8 s'); cutUntil = performance.now() + 8000; me.lost(); });

/* the app was closed in the middle of somebody else's game: go straight back in */
const last = store.get('last'), fromLink = new URLSearchParams(location.search).get('g');
if (last && Date.now() - last.at < 3 * 3600e3 && profile.name && (!fromLink || fromLink === last.gid) && !store.get('host')) join(last.urls, last.gid);
else home();
window.__quiz = { join, get game() { return game; }, get me() { return me; }, log: logLines, link: () => joinLink(), readLink, host };
