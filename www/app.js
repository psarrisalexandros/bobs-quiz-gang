import { Game, CHARACTERS, CHOOSE, LIMIT, PICKS, PROTOCOL } from './engine.js';
import { ART, ITEMS, PEOPLE, itemOf, portrait } from './characters.js';
import { finalScene } from './scenes.js';
import { buildClimb, updateClimb } from './climb.js';
import { NAMES, lang, secs, setLang, t } from './i18n.js';
import { clearFx, fxKey, hitFx, orderOf } from './fx.js';
import { Client } from './client.js';
import { TOPICS, deal, keyOf } from './questions.js';
import { iconOf } from './icons.js';
import { effect, music, sound } from './music.js';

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
if (!PEOPLE[profile.char]) profile.char = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
profile.lang = lang; store.set('profile', profile);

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
/* the phone remembers what it has asked, so that the same question comes back as late as possible */
const played = () => store.get('seen') ?? [];
const asked = q => { const k = keyOf(q); store.set('seen', [...played().filter(x => x !== k), k].slice(-2000)); };
async function host(saved = null) {
  leave(false); byHand = false;
  const opts = {
    topics: TOPICS, questions: chosen => deal(played(), chosen), asked, log,
    send: (c, m) => { const x = JSON.stringify(m); if (c === 0) { const s = localLine; queueMicrotask(() => s?.onmessage?.(x)); } else Lan.send({ conn: c, text: x }); },
    save: s => store.set('host', s.phase === 'final' ? null : { at: Date.now(), port: hostInfo?.port ?? 47800, game: s })
  };
  const g = saved ? Game.restore(saved.game, opts) : new Game({ gid: random(4), ...opts });
  try { hostInfo = await Lan.host({ port: saved?.port ?? 47800, gid: g.gid, name: profile.name }); }
  catch (e) { log('host failed', e.message); return veil(t('The game did not open'), t('Check that Wi-Fi is on and try again.'), () => { veil(); home(); }); }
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
    open, urls, profile, onState: s => { if (me && s.gid !== gid && gid) log('other game', s.gid); calmly(s); },
    onStatus: (s, why) => {
      log(s, why ?? '');
      if (s === 'lost') dropsSeen++;
      if (s === 'refused') { store.set('last', null); leave(); return veil({ full: t('The gang is full'), version: t('All phones need the same version') }[why] ?? t('Could not connect'), '', () => { veil(); home(); }); }
      if (s === 'replaced') { leave(); return veil(t('You joined from another screen'), '', () => { veil(); home(); }); }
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
  music(null); clearFx(); scene(null); house(null); $('rows').replaceChildren();
  if (bye) { store.set('last', null); }
}
/* the music comes from the host's phone alone; the others in the room hear it from there */
function tune(s) {
  if (!game || s.paused) return music(null);
  if (s.phase === 'question') return music('tiptoe', { key: `${s.gid}/${s.round}/${s.qn}`, variant: s.qn, start: performance.now() - me.elapsed() });
  music({ reveal: 'porch', final: 'party' }[s.phase] ?? 'yard');
}
const soundOn = () => store.get('sound') ?? true;
sound(soundOn());
const soundBtn = () => { const b = btn('', 'small', () => { store.set('sound', !soundOn()); sound(soundOn()); show(); }), show = () => { b.textContent = soundOn() ? t('Sound: on') : t('Sound: off'); b.setAttribute('aria-pressed', soundOn()); }; b.id = 'sound'; show(); return b; };
function exit() { if (game) store.set('host', null); leave(); home(); }

/* ---- screens ---- */
function words() {
  document.documentElement.lang = lang; document.title = t('Bob’s Quiz Gang');
  $('cut').textContent = t('Test: no Wi-Fi for 8 s'); document.querySelector('#test summary').textContent = t('Test log'); $('cam').querySelector('button').textContent = t('Cancel');
}
words();
function home() {
  view = 'home'; games.clear();
  Lan?.browse().catch(e => log('browse failed', e.message));
  const name = el('input'); name.placeholder = t('Your name'); name.maxLength = 14; name.value = profile.name;
  name.addEventListener('input', () => { profile.name = name.value; store.set('profile', profile); });
  const pick = el('div', 'pick');
  const show = () => {
    const w = PEOPLE[profile.char], does = el('p'); pick.innerHTML = portrait(profile.char, 'happy'); does.innerHTML = ITEMS[w.item]; does.append(`${t('Throws {what}.', { what: t(w.throws) })} ${t(w.does)}`);
    pick.append(el('div', '', '', [el('div', 'gold', t(w.name)), el('p', 'dim', t(w.bio)), does]));
  };
  const chars = el('div', 'chars', '', CHARACTERS.map(c => {
    const b = btn('', c === profile.char ? 'on' : '', () => { profile.char = c; store.set('profile', profile); chars.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); show(); });
    b.innerHTML = portrait(c); b.setAttribute('aria-label', t(PEOPLE[c].name)); return b;
  }));
  show();
  const need = f => () => { if (!profile.name.trim()) { name.focus(); name.style.borderColor = 'var(--bad)'; return; } f(); };
  const other = Object.keys(NAMES).filter(l => l !== lang), tongues = other.map(l => { const b = btn(NAMES[l], 'small lang', () => { setLang(l); profile.lang = l; store.set('profile', profile); words(); home(); }); b.lang = l; return b; });
  const parts = [el('div', 'pair', '', [...tongues, Object.assign(soundBtn(), { className: 'small lang' })]), el('h1', '', t('Bob’s Quiz Gang')), name, pick, chars];
  const saved = store.get('host'), q = new URLSearchParams(location.search);
  if (window.__demo) parts.push(btn(t('Play'), 'main', need(() => host())), el('p', 'dim center', t('Browser trial: the other three players are made up, but the things they throw are real.')));
  else if (Lan) {
    if (saved && saved.game.v === PROTOCOL && Date.now() - saved.at < 6 * 3600e3 && saved.game.phase !== 'lobby') parts.push(btn(t('Continue the game you started'), 'main', need(() => host(saved))));
    parts.push(btn(t('Start a game'), 'main', need(() => host())), btn(t('Scan your friend’s QR code'), '', need(scan)), el('p', 'dim', t('Games on the same Wi-Fi')), el('div', 'list'));
    parts.at(-1).id = 'games';
  } else if (q.get('p')) {
    parts.push(btn(t('Join the game'), 'main', need(() => join([`ws://${location.hostname}:${+q.get('p')}`], q.get('g')))));
  }
  /* both stores want the privacy policy inside the app too; it opens in the phone's own browser */
  const link = el('a', 'dim', t('Privacy policy')); link.href = `https://psarrisalexandros.github.io/bobs-quiz-gang/privacy.html#${lang}`; link.target = '_blank'; link.rel = 'noopener'; link.style.padding = '10px 14px';
  parts.push(el('p', 'center', '', [link]));
  main.replaceChildren(...parts); drawGames(); drawLine();
}

function drawGames() {
  const box = $('games'); if (!box) return;
  const list = [...games.values()].map(g => btn(g.name ? t('Join {name}’s game', { name: g.name }) : t('Join the game'), '', () => { if (!profile.name.trim()) return main.querySelector('input').focus(); join(g.urls, g.gid); }));
  box.replaceChildren(...(list.length ? list : [el('p', 'dim', t('Looking…'))]));
}

async function scan() {
  const box = $('cam'), video = box.querySelector('video'); let stream, on = true;
  const stop = () => { on = false; box.classList.remove('on'); stream?.getTracks().forEach(x => x.stop()); };
  box.querySelector('button').onclick = stop;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch (e) { log('camera', e.name); return veil(t('The camera did not open'), t('Allow the camera in the phone’s settings.'), () => veil()); }
  box.classList.add('on'); video.srcObject = stream; await video.play();
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const look = () => {
    if (!on) return;
    if (video.videoWidth) {
      const k = Math.min(1, 640 / video.videoWidth); c.width = video.videoWidth * k; c.height = video.videoHeight * k;
      x.drawImage(video, 0, 0, c.width, c.height);
      const r = window.jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height), l = r && readLink(r.data);
      if (l) { stop(); return join(l.urls, l.gid); }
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

function veil(title, sub = '', f = exit) { $('veil').classList.toggle('on', !!title); if (title) { $('veilT').textContent = title; $('veilS').textContent = sub; $('veilB').textContent = f === exit ? t('Leave') : t('OK'); $('veilB').onclick = f; } }

function drawLine() {
  if (view !== 'game' || !me) { $('net').textContent = t('Not connected'); $('cut').hidden = true; return; }
  $('cut').hidden = !!game && !window.__demo;
  $('net').textContent = window.__demo ? '' : game ? `Host ${hostInfo?.addresses[0] ?? '–'}` : `${me.rtt ?? '–'} ms · ↯ ${dropsSeen}`;
  const s = me.state;
  /* while the time still runs, the player can go on answering without a line: the answer leaves when the line is back */
  const offline = !me.welcomed && s?.phase === 'question' && !s.paused && me.elapsed() < LIMIT;
  $('net').classList.toggle('off', offline);
  if (offline) { $('net').textContent = t('Connection lost, getting you back in…'); $('cut').hidden = true; return veil(); }
  if (!me.welcomed) return veil(s ? t('Connection lost') : t('Connecting…'), s ? t('You will be back in automatically. Your points are safe.') : t('You must all be on the same Wi-Fi.'));
  if (s?.paused && game && byHand) { veil(t('Paused'), '', () => { byHand = false; game?.resume(); }); $('veilB').textContent = t('Continue'); return; }
  if (s?.paused) return veil(t('Paused'), game ? t('We go on as soon as everybody is back.') : t('Waiting for the phone that started the game.'));
  veil();
}

const playerRow = (p, s) => {
  const r = el('div', `row${p.on ? '' : ' off'}${p.id === s.me.id ? ' me' : ''}`);
  const took = p.ms == null ? null : el('small', p.gain ? 'ok' : 'no', `${p.gain ? '✓' : '✗'} ${secs(p.ms)}`), n = el('span', 'n', '', [el('b', '', p.name)]);
  if (took && p.gain && s.players.every(x => !x.gain || x.ms >= p.ms)) took.insertAdjacentHTML('beforeend', ART.bolt);
  if (!p.on) n.append(el('small', '', t('away, coming back'))); else if (took) n.append(took); else if (s.phase === 'reveal') n.append(el('small', '', t('ran out of time'))); else if (s.phase === 'lobby') n.append(el('small', '', t(PEOPLE[p.char].name)));
  r.innerHTML = portrait(p.char, s.phase !== 'reveal' ? 'idle' : p.gain ? 'happy' : 'sad'); r.append(n);
  if (s.phase === 'lobby') return r;
  const sc = el('span', 's', String(p.score)); if (p.gain) sc.prepend(el('small', '', '+' + p.gain)); r.append(sc);
  if (s.phase === 'reveal' && s.qn + 1 < s.total && s.players.length > 1) r.append(throwBtn(p, s));
  return r;
};

/* the player's own thing to throw, next to everybody else's name */
function throwBtn(p, s) {
  if (p.id === s.me.id) { const own = el('span', 'item'); own.style.width = '50px'; return own; }
  const b = btn('', s.me.aim === p.id ? 'aimed' : '', () => me?.throwAt(p.id)), mine = s.players.find(x => x.id === s.me.id);
  b.innerHTML = itemOf(mine.char); b.setAttribute('aria-label', t('Throw at {name}', { name: p.name }));
  b.disabled = s.me.aim != null || !s.me.throws || !p.on;
  return b;
}
const throwLine = s => {
  const mine = s.players.find(x => x.id === s.me.id), what = PEOPLE[mine.char].throws, to = s.players.find(x => x.id === s.me.aim);
  if (to) return t('On its way! It lands in the next question: {name}.', { name: to.name });
  return s.me.throws ? t('Tap the orange button to throw {what}. Throws left: {n}.', { what: t(what), n: s.me.throws }) : t('Nothing left to throw. Whatever hits you, you keep.');
};

/* one remark per question, from somebody who has a reason to talk; the same on every phone */
function talk(s) {
  const by = f => s.players.filter(f).sort((a, b) => a.ms - b.ms || a.id - b.id), good = by(p => p.gain > 0), bad = by(p => p.wrong), n = s.qn + s.round;
  const w = good.length && (n % 2 || !bad.length) ? good[0] : bad[n % (bad.length || 1)];
  if (!w) return null;
  const lines = PEOPLE[w.char][w.gain > 0 ? 'win' : 'lose'];
  return { id: w.id, text: t(lines[(n >> 1) % lines.length]) };
}

/* the climb stays there from the first question to the last, and only its climbers move */
function house(s) {
  const box = $('house'), on = s && ['question', 'reveal'].includes(s.phase);
  if (!on) return box.replaceChildren();
  let h = box.firstChild; if (h?.dataset.who !== s.players.map(p => p.id + p.char).join()) { h = buildClimb(s); box.replaceChildren(h); }
  updateClimb(h, s, s.phase === 'reveal' ? talk(s) : null);
}

/* the final plays by itself: it is built once and left alone while the rest is redrawn */
let sceneKey = null;
function scene(key, make) {
  if (key === sceneKey) return;
  const first = key && sceneKey == null; sceneKey = key; $('scene').replaceChildren(...(key ? [make()] : []));
  if (first) scrollTo(0, 0);
}

let shownKey = null;

/* somebody else's news must not replace the button under a finger, or the tap is lost: it waits for the finger to leave */
let finger = 0, news = null;
const FINGER = 600, tell = () => { const s = news; news = null; if (s && me?.state === s) draw(s); };
addEventListener('pointerdown', () => { finger = performance.now(); }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { finger = 0; tell(); }, 40), true);
function calmly(s) {
  if (!finger || performance.now() - finger > FINGER) { news = null; return draw(s); }
  if (!news) setTimeout(tell, FINGER); news = s;
}

function draw(s) {
  if (!me || view !== 'game') return;
  drawLine();
  if (s.phase !== 'question') { clearFx(); }
  const place = `${s.round}/${s.phase}/${s.qn}`; if (place !== shownKey) { shownKey = place; scrollTo(0, 0); if (s.phase === 'reveal') effect(s.players.find(p => p.id === s.me.id)?.gain ? 'right' : 'wrong'); }
  tune(s);
  const ranked = [...s.players].sort((a, b) => b.score - a.score || a.id - b.id), above = []; let parts = above;
  scene(s.phase === 'final' ? place : null, () => finalScene(s, ranked, s.me.id));
  if (s.phase === 'lobby') {
    parts.push(el('h1', '', t('Gathering at Bob’s')));
    if (game) {
      const link = window.__demo ? null : joinLink();
      if (window.__demo) parts.push(el('p', 'dim center', t('On real phones your friends’ QR code will be here.')));
      else if (link) { const q = window.qrcode(0, 'M'); q.addData(link); q.make(); const box = el('div', 'qr'); box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); box.dataset.link = link; parts.push(box, el('p', 'dim center', t('Your friends join from the list in the app or by scanning this.'))); }
      else parts.push(el('p', 'center', t('Connect the phone to Wi-Fi or turn on its hotspot.')));
      parts.push(btn(t('Let’s go ({n})', { n: s.players.filter(p => p.on).length }), 'main', () => game?.start()));
    } else parts.push(el('p', 'dim center', t('You are in. Waiting for the game to start.')));
    parts.push(el('div', 'list', '', s.players.map(p => playerRow(p, s))));
  } else if (s.q) {
    const mine = s.me.choice ?? me.waiting()?.choice ?? null, open = s.phase === 'question';
    const bar = el('div', 'bar', '', [el('i')]); if (open) { bar.id = 'bar'; paintBar(bar); } else bar.style.visibility = 'hidden';
    const key = `${s.gid}/${s.round}/${s.qn}`, order = orderOf(key);
    const opts = el('div', 'opts', '', s.q.options.map((o, i) => {
      const b = btn(o, `${i === mine ? 'mine ' : ''}${!open && i === s.correct ? 'right' : !open && i === mine ? 'wrong' : ''}`, () => { if (me.answer(i)) draw(me.state); });
      b.disabled = !open || (mine != null && i !== mine); if (order) b.style.order = order[i]; return b;
    }).filter((b, i) => open || i === s.correct || i === mine));
    parts.push(el('div', 'head dim', '', [el('span', '', `${s.qn + 1}/${s.total} · ${s.q.category}`), el('span', '', ['', t('Easy'), t('Medium'), t('Hard')][s.q.difficulty])]), bar, el('div', 'stage', '', [el('h2', '', s.q.text), opts]));
    const below = []; parts = below;
    if (open) {
      const ms = s.me.ms ?? me.waiting()?.ms;
      parts.push(el('p', 'dim center', ms != null ? t('You answered in {s}. Waiting for the others.', { s: secs(ms) }) : ' '));
    } else {
      if (!s.players.some(p => p.ms != null)) parts.push(el('p', 'dim center', t('Mmm… nobody? And I came for your brains.')));
      parts.push(el('div', 'list', '', ranked.map(p => playerRow(p, s))));
      if (s.qn + 1 < s.total && s.players.length > 1) parts.push(el('p', 'dim center', throwLine(s)));
    }
  } else if (s.choose) {
    const { on, by, set } = s.choose, mine = by[s.me.id] ?? [], bar = el('div', 'bar', '', [el('i')]);
    /* the clock runs by itself, from where the host's clock is */
    if (set) bar.style.visibility = 'hidden'; else bar.firstChild.style.animation = `run ${CHOOSE}ms linear ${-s.elapsed}ms both`;
    parts.push(bar, el('h1', '', set ? t('We play with these!') : t('Pick up to {n} categories', { n: PICKS })));
    parts.push(el('div', 'topics', '', on.map((c, i) => {
      const has = mine.includes(i), b = btn('', set ? set.includes(i) ? 'won' : 'lost' : has ? 'mine' : '', () => me?.pick(i, !has)), who = el('span', 'voters');
      b.innerHTML = iconOf(c.key); b.append(el('b', '', c.name), who);
      const fans = s.players.filter(p => by[p.id]?.includes(i)); who.innerHTML = fans.map(p => portrait(p.char, 'happy')).join(''); if (fans.length > 2) who.classList.add('many');
      b.setAttribute('aria-pressed', has); b.disabled = !!set || s.me.ready || (!has && mine.length >= PICKS); return b;
    })), el('p', 'dim center', t('The questions of the whole game come mixed from whatever you all pick.')));
  } else if (s.phase === 'final') {
    parts.push(el('div', 'list', '', ranked.map(p => playerRow(p, s))));
    parts.push(el('p', 'dim', t('Right answers and returns:') + ' ' + ranked.map(p => `${p.name} ${p.right}/${s.total}, ${p.returns}`).join(' · ')));
    if (game) parts.push(btn(t('Once more from the start'), 'main', () => game?.start()));
  }
  if (s.phase === 'reveal' || (s.choose && !s.choose.set)) {
    const on = s.players.filter(p => p.on), b = btn(s.me.ready ? t('Waiting for: {names}', { names: on.filter(p => !p.ready).map(p => p.name).join(', ') || '…' }) : s.choose ? t('Ready') : t('Next'), 'main', () => me?.ready());
    b.id = 'go'; b.disabled = s.me.ready || (s.choose && !s.choose.by[s.me.id]?.length); parts.push(b);
  }
  const pair = [soundBtn()];
  if (game && ['choose', 'question', 'reveal'].includes(s.phase)) pair.unshift(btn(t('Pause'), 'small', () => { byHand = true; game.pause(); }));
  if (s.phase === 'lobby' || s.phase === 'final') pair.unshift(btn(t('Leave'), 'small', exit));
  parts.push(el('div', 'pair', '', pair));
  main.replaceChildren(...above); house(s); $('rows').replaceChildren(...(parts === above ? [] : parts));
  const hits = s.phase === 'question' ? (s.players.find(p => p.id === s.me.id)?.hitBy ?? []).map(id => s.players.find(p => p.id === id)).filter(Boolean) : [];
  if (hits.length && !s.paused) {
    const key = `${s.gid}/${s.round}/${s.qn}`, done = (s.me.choice ?? me.waiting()?.choice) != null;
    if (done) { if (fxKey() === key) clearFx(); } else { if (fxKey() !== key) effect('hit'); hitFx({ key, hits: hits.map(p => ({ char: p.char, name: p.name })), late: me.elapsed() > 3000 }); }
  }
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
