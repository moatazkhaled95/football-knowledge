// Football Knowledge — UI + peer-to-peer networking.
// The room creator's browser is the "host": it holds the full game state and runs the rules (core.js).
// Everyone else connects to it over WebRTC (PeerJS) and only ever receives their own view.
import * as G from './core.js?v=27';
import * as sound from './sound.js?v=27';
import * as mascots from './mascots.js?v=27';

const SEASON_KEY = 'fk_season';
const PREFIX = 'fk-knowledge-v1-';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const CAT_ORDER = ['in', 'pos', 'nat'];

/* ---------------- state ---------------- */
let role = null;          // 'host' | 'guest'
let code = null;
let peer = null;
let st = null;            // host only: full game state
const conns = new Map();  // host only: connectionId -> {conn, pid}
let hostConn = null;      // guest only
let myPid = null, myToken = null, pendingName = null;
let view = null, viewAt = 0, lastSeq = 0, lastPhase = null;
let selected = null;
let ridN = 0; const pending = new Map();
let redialTimer = null, closedForGood = false;

/* ---------------- card rendering ---------------- */
const FLAGS = {
  // country / nationality → [direction, colours]
  EN: ['h', ['#fff', '#cf142b', '#fff']], ENG: ['h', ['#fff', '#cf142b', '#fff']],
  ES: ['h', ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b']], ESP: ['h', ['#aa151b', '#f1bf00', '#f1bf00', '#aa151b']],
  IT: ['v', ['#009246', '#fff', '#ce2b37']], ITA: ['v', ['#009246', '#fff', '#ce2b37']],
  DE: ['h', ['#111', '#dd0000', '#ffce00']], GER: ['h', ['#111', '#dd0000', '#ffce00']],
  FR: ['v', ['#0055a4', '#fff', '#ef4135']], FRA: ['v', ['#0055a4', '#fff', '#ef4135']],
  PT: ['v', ['#006600', '#006600', '#ff0000', '#ff0000', '#ff0000']], POR: ['v', ['#006600', '#006600', '#ff0000', '#ff0000', '#ff0000']],
  NL: ['h', ['#ae1c28', '#fff', '#21468b']], NED: ['h', ['#ae1c28', '#fff', '#21468b']],
  TR: ['h', ['#e30a17']], SA: ['h', ['#006c35']], US: ['h', ['#b22234', '#fff', '#b22234', '#fff', '#3c3b6e']],
  BRA: ['h', ['#009c3b', '#ffdf00', '#002776', '#ffdf00', '#009c3b']], ARG: ['h', ['#74acdf', '#fff', '#74acdf']],
  BEL: ['v', ['#111', '#fdda24', '#ef3340']], URU: ['h', ['#fff', '#0038a8', '#fff', '#0038a8', '#fff']],
  CRO: ['h', ['#ff0000', '#fff', '#171796']], EGY: ['h', ['#ce1126', '#fff', '#111']], MAR: ['h', ['#c1272d']],
  // a third entry is drawn over the stripes (cross, star or crescent)
  SWE: ['h', ['#006aa7'], '<svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#fecc02" d="M9 0h4v8h17v4H13v8H9v-8H0V8h9z"/></svg>'],
  SRB: ['h', ['#c6363c', '#0c4076', '#fff']], POL: ['h', ['#fff', '#dc143c']], COL: ['h', ['#fcd116', '#fcd116', '#003893', '#ce1126']],
  CIV: ['v', ['#f77f00', '#fff', '#009e60']], NGA: ['v', ['#008751', '#fff', '#008751']],
  SEN: ['v', ['#00853f', '#fdef42', '#e31b23'], '<svg viewBox="0 0 30 20" aria-hidden="true"><polygon fill="#00853f" points="15.0,6.0 15.9,8.7 18.8,8.8 16.5,10.5 17.4,13.2 15.0,11.6 12.6,13.2 13.5,10.5 11.2,8.8 14.1,8.7"/></svg>'], CMR: ['v', ['#007a5e', '#ce1126', '#fcd116'], '<svg viewBox="0 0 30 20" aria-hidden="true"><polygon fill="#fcd116" points="15.0,6.0 15.9,8.7 18.8,8.8 16.5,10.5 17.4,13.2 15.0,11.6 12.6,13.2 13.5,10.5 11.2,8.8 14.1,8.7"/></svg>'],
  TUR: ['h', ['#e30a17'], '<svg viewBox="0 0 30 20" aria-hidden="true"><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.4" cy="10" r="4" fill="#e30a17"/><polygon fill="#fff" points="18.0,7.2 18.7,9.1 20.7,9.1 19.1,10.3 19.6,12.3 18.0,11.1 16.4,12.3 16.9,10.3 15.3,9.1 17.3,9.1"/></svg>'],
  ALG: ['v', ['#006233', '#fff'], '<svg viewBox="0 0 30 20" aria-hidden="true"><circle cx="15" cy="10" r="5" fill="#d21034"/><circle cx="16.4" cy="10" r="4" fill="#fff"/><path fill="#fff" d="M15 6h5v8h-5z" opacity="0"/><polygon fill="#d21034" points="16.8,7.4 17.4,9.2 19.3,9.2 17.8,10.3 18.3,12.1 16.8,11.0 15.3,12.1 15.8,10.3 14.3,9.2 16.2,9.2"/></svg>'],
};
const PITCH = { GK: [6, 20], CB: [15, 20], RB: [17, 33], LB: [17, 7], DM: [25, 20], CM: [32, 20], AM: [40, 20], RW: [47, 33], LW: [47, 7], ST: [53, 20] };
function art(id) {
  const c = G.cardCat(id), k = G.cardKey(id);
  if (c === 'pow') {
    if (k === 'S') return '<svg class="intercept" viewBox="0 0 60 40" aria-hidden="true"><path d="M13 17 A17 15 0 0 1 43 11" fill="none" stroke="#13261c" stroke-width="3.4" stroke-linecap="round"/><path d="M48 4 L47 17 L35 12 Z" fill="#13261c"/><path d="M47 23 A17 15 0 0 1 17 29" fill="none" stroke="#13261c" stroke-width="3.4" stroke-linecap="round"/><path d="M12 36 L13 23 L25 28 Z" fill="#13261c"/></svg>';
    if (k === 'X') return '<svg class="intercept" viewBox="0 0 60 40" aria-hidden="true"><rect x="19" y="1" width="9" height="4" rx="1" fill="#13261c"/><circle cx="23.5" cy="23" r="14" fill="#fff" stroke="#13261c" stroke-width="3"/><path d="M23.5 23 L23.5 14" stroke="#13261c" stroke-width="3" stroke-linecap="round"/><path d="M23.5 23 L30 27" stroke="#13261c" stroke-width="3" stroke-linecap="round"/><text x="50" y="14" text-anchor="middle" font-size="13" font-weight="800" fill="#13261c">+15</text></svg>';
    if (k === 'Y' || k === 'R') return `<div class="refcard ${k === 'Y' ? 'y' : 'r'}" aria-hidden="true"></div>`;
    return '<svg class="intercept" viewBox="0 0 60 40" aria-hidden="true"><path d="M6 30 C18 30 20 10 34 10 L44 10" fill="none" stroke="#13261c" stroke-width="3.2" stroke-dasharray="5 3"/><path d="M42 3 L54 10 L42 17 Z" fill="#13261c"/><circle cx="30" cy="25" r="5" fill="#f4c430" stroke="#13261c" stroke-width="2"/></svg>';
  }
  if (c === 'in' && G.CITIES[k]) return `<div class="city">${esc(k)}</div>`;
  if (c === 'pos') {
    if (k === 'K') return '<div class="armband">C</div>';
    if (G.isSpecial(k)) {
      const txt = { W: 'WC', E: 'EURO', A: 'COPA', L: 'TITLE', C: 'CUP', U: 'UEL', M: 'CWC', RET: 'RET', O30: '30+' }[k];
      return `<div class="glyph" style="font-size:calc(var(--w)*${txt.length <= 3 ? .34 : .21})">${txt}</div>`;
    }
    const [x, y] = PITCH[k];
    return `<svg viewBox="0 0 60 40" role="img" aria-label="${esc(G.POSITIONS[k])} on a pitch"><rect x="1" y="1" width="58" height="38" rx="2" fill="#2f7a55"/><g fill="none" stroke="#e8f3ec" stroke-width=".9" opacity=".85"><rect x="1" y="1" width="58" height="38" rx="2"/><line x1="30" y1="1" x2="30" y2="39"/><circle cx="30" cy="20" r="6"/><rect x="1" y="11" width="8" height="18"/><rect x="51" y="11" width="8" height="18"/></g><circle cx="${x}" cy="${y}" r="4.2" fill="#f4c430" stroke="#13261c" stroke-width="1.2"/></svg>`;
  }
  const f = FLAGS[k];
  if (!f) return `<div class="glyph" style="color:var(--ink)">${esc(k)}</div>`;
  return `<div class="flag ${f[0]}">${f[1].map(col => `<i style="background:${col}"></i>`).join('')}${f[2] || ''}</div>`;
}
function cardHTML(id, size = 'sm') {
  const c = G.cardCat(id), k = G.cardKey(id);
  const special = c === 'pos' && G.isSpecial(k);
  const gold = c === 'pos' && ['W', 'E', 'A', 'L', 'C', 'U', 'M'].includes(k); // trophy cards
  return `<div class="card ${size} c-${c}${special ? ' special' : ''}${gold ? ' gold' : ''}" title="${esc(G.CATS[c].label + ': ' + G.cardName(id))}">
    <div class="card-top">${esc(G.CATS[c].label)}</div>
    <div class="card-art">${art(id)}</div>
    <div class="card-name">${esc(G.cardName(id))}</div></div>`;
}

/* ---------------- screens & feedback ---------------- */
function show(id) { for (const s of ['home', 'lobby', 'game', 'message']) $('#' + s).hidden = s !== id; }
function message(title, text) { $('#msgTitle').textContent = title; $('#msgText').textContent = text; show('message'); }
let toastT = null;
function toast(text, kind = '') {
  const t = $('#toast'); t.textContent = text; t.className = 'toast ' + kind; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 4200);
}
function feedback(text, kind = '') { const f = $('#feedback'); f.textContent = text || ''; f.className = 'feedback ' + kind; }
function connBanner(text) { const c = $('#conn'); c.textContent = text || ''; c.hidden = !text; }

/* ---------------- networking: host ---------------- */
const PEER_OPTS = { debug: 0 };
function hostKey(c) { return 'fk_host_' + c; }
function guestKey(c) { return 'fk_guest_' + c; }

function becomeHost(roomCode, state, pid) {
  role = 'host'; code = roomCode; st = state; myPid = pid;
  history.replaceState(null, '', '?room=' + code);
  saveHost();
  openHostPeer(0);
  setInterval(() => { if (st && G.tick(st, Date.now())) changed(); }, 400);
  pushViews();
}
function saveHost() { store.set(hostKey(code), { st, pid: myPid, savedAt: Date.now() }); }
function openHostPeer(attempt) {
  connBanner(attempt ? 'Reopening your room…' : 'Opening your room…');
  peer = new Peer(PREFIX + code, PEER_OPTS);
  peer.on('open', () => connBanner(''));
  peer.on('connection', onGuestConn);
  peer.on('disconnected', () => { connBanner('Connection to the matchmaking server dropped. Reconnecting…'); setTimeout(() => { try { peer.reconnect(); } catch {} }, 1500); });
  peer.on('error', e => {
    if (e.type === 'unavailable-id' && attempt < 20) { peer.destroy(); setTimeout(() => openHostPeer(attempt + 1), 2500); return; }
    if (e.type === 'unavailable-id') { connBanner(''); message('This room is open somewhere else', 'This room is already being hosted in another tab or device. Close the other one and reload this page.'); return; }
    if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { connBanner('Network problem. Retrying…'); setTimeout(() => { if (peer.disconnected && !peer.destroyed) try { peer.reconnect(); } catch {} }, 3000); return; }
    console.warn('peer error', e.type, e);
  });
}
function onGuestConn(conn) {
  conn.on('data', msg => hostHandle(conn, msg));
  conn.on('close', () => {
    const e = conns.get(conn.connectionId); conns.delete(conn.connectionId);
    if (e && e.pid && st) {
      const p = st.players.find(x => x.id === e.pid);
      if (p && ![...conns.values()].some(v => v.pid === e.pid)) { p.online = false; changed(); }
    }
  });
  conn.on('error', () => {});
}
function hostHandle(conn, msg) {
  if (!msg || typeof msg !== 'object' || !st) return;
  let entry = conns.get(conn.connectionId);
  if (!entry) { entry = { conn, pid: null }; conns.set(conn.connectionId, entry); }
  try {
    if (msg.t === 'hello') {
      let p = typeof msg.token === 'string' && G.byToken(st, msg.token);
      if (!p) {
        // a token we no longer know means this player was removed while away
        if (msg.token) { safeSend(conn, { t: 'kicked' }); conns.delete(conn.connectionId); return; }
        if (!msg.name) throw new G.GameError('Enter your name to join.');
        p = G.join(st, msg.name);
      }
      // drop older connections of the same player (e.g. refreshed tab)
      for (const [id, v] of conns) if (v.pid === p.id && v.conn !== conn) { try { v.conn.close(); } catch {} conns.delete(id); }
      entry.pid = p.id; p.online = true;
      safeSend(conn, { t: 'welcome', pid: p.id, token: p.token, code: st.code });
      changed();
      return;
    }
    if (msg.t === 'act') {
      const p = st.players.find(x => x.id === entry.pid);
      if (!p) throw new G.GameError('You are not in this room.');
      const res = applyAct(p, msg);
      safeSend(conn, { t: 'result', rid: msg.rid, ...res });
    }
  } catch (e) {
    safeSend(conn, { t: 'result', rid: msg.rid, error: e instanceof G.GameError ? e.message : 'Something went wrong on the host.' });
    if (!(e instanceof G.GameError)) console.error(e);
  }
}
function safeSend(conn, m) { try { if (conn.open) conn.send(m); } catch {} }
function applyAct(p, msg) {
  const now = Date.now();
  let res = {};
  switch (msg.a) {
    case 'ready': G.setReady(st, p, !!msg.v); break;
    case 'sit': G.sit(st, p, msg.seat); break;
    case 'kit': G.setKit(st, p, msg.c, msg.n); break;
    case 'react': {
      // just passed on to everyone; the game state doesn't change
      const e = String(msg.e);
      if (!REACTIONS.includes(e) || now - (reactedAt.get(p.id) || 0) < 800) return res;
      reactedAt.set(p.id, now);
      for (const { conn, pid } of conns.values()) if (pid) safeSend(conn, { t: 'react', pid: p.id, e });
      floatReaction(p.id, e);
      return res;
    }
    case 'vote': {
      // a vote only counts for the player it was cast on, not whoever has the turn by the time it arrives
      if (st.players[st.cur]?.id !== msg.pid) throw new G.GameError('That turn is already over.');
      G.vote(st, p, String(msg.v), now); break;
    }
    case 'pause': G.setPaused(st, p, !!msg.v, now); break;
    case 'undo': G.askUndo(st, p, now); break;
    case 'undoVote': G.voteUndo(st, p, !!msg.v, now); break;
    case 'settings': G.setSettings(st, p, msg.v || {}); break;
    case 'start': G.start(st, p, now); break;
    case 'play': G.play(st, p, String(msg.card), now); break;
    case 'answer': {
      const r = G.answer(st, p, String(msg.name || '').slice(0, 60), now);
      res = { msg: r.msg, kind: r.kind };
      if (!r.changed) return res;
      break;
    }
    case 'giveup': G.giveUp(st, p, now); break;
    case 'leave': {
      G.leave(st, p, now);
      for (const [id, v] of conns) if (v.pid === p.id) conns.delete(id); // the reply still goes out on this connection
      break;
    }
    case 'kick': {
      if (p.id !== st.hostId) throw new G.GameError('Only the host can remove players.');
      const target = st.players.find(x => x.id === msg.pid);
      if (!target || target.id === p.id) throw new G.GameError('Player not found.');
      G.leave(st, target, now);
      for (const [id, v] of conns) if (v.pid === target.id) { safeSend(v.conn, { t: 'kicked' }); conns.delete(id); }
      break;
    }
    case 'rematch': G.rematch(st, p); break;
    case 'nextGame': G.nextGame(st, p, now); break;
    case 'endSession': G.endSession(st, p); break;
    case 'newSession': G.newSession(st, p); break;
    default: throw new G.GameError('Unknown action.');
  }
  changed();
  return res;
}
function changed() {
  if (st.seasonPending) { store.set(SEASON_KEY, G.addToSeason(store.get(SEASON_KEY), st.result)); st.seasonPending = false; }
  saveHost(); pushViews();
}
function pushViews() {
  const now = Date.now(), season = G.seasonTable(store.get(SEASON_KEY));
  for (const { conn, pid } of conns.values()) if (pid) safeSend(conn, { t: 'state', view: { ...G.viewFor(st, pid, now), season } });
  applyView({ ...G.viewFor(st, myPid, now), season });
}

/* ---------------- networking: guest ---------------- */
function becomeGuest(roomCode, token, name) {
  dropGuestPeer();
  role = 'guest'; code = roomCode; myToken = token; pendingName = name; closedForGood = false;
  history.replaceState(null, '', '?room=' + code);
  connBanner('Connecting to the room…');
  const mine = peer = new Peer(PEER_OPTS);
  mine.on('open', () => { if (mine === peer) dial(); });
  mine.on('disconnected', () => { if (mine === peer && !closedForGood) setTimeout(() => { if (mine === peer) try { mine.reconnect(); } catch {} }, 1500); });
  mine.on('error', e => {
    if (mine !== peer) return;
    if (e.type === 'peer-unavailable') {
      if (!view) { connBanner(''); if (!myToken) { show('home'); $('#joinError').textContent = `Room ${code} isn't open. Check the code, or ask the host to open their page.`; dropGuestPeer(); return; } }
      connBanner('The host is offline. Waiting for them to come back…');
      scheduleRedial(4000); return;
    }
    if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { connBanner('Network problem. Retrying…'); scheduleRedial(3000); return; }
    console.warn('peer error', e.type, e);
  });
}
function dropGuestPeer() {
  clearTimeout(redialTimer);
  const old = peer; peer = null; hostConn = null;
  if (old) try { old.destroy(); } catch {}
}
function scheduleRedial(ms) { if (closedForGood) return; clearTimeout(redialTimer); redialTimer = setTimeout(dial, ms); }
function dial() {
  if (closedForGood || !peer || peer.destroyed) return;
  if (peer.disconnected) { try { peer.reconnect(); } catch {} scheduleRedial(2000); return; }
  try { hostConn && hostConn.close(); } catch {}
  const c = peer.connect(PREFIX + code, { reliable: true });
  hostConn = c;
  const giveUpT = setTimeout(() => { if (!c.open && hostConn === c) { try { c.close(); } catch {} scheduleRedial(1000); } }, 9000);
  c.on('open', () => { clearTimeout(giveUpT); connBanner(''); c.send({ t: 'hello', token: myToken, name: pendingName }); });
  c.on('data', onHostMsg);
  c.on('close', () => { if (hostConn === c && !closedForGood) { connBanner('Lost connection to the host. Reconnecting…'); scheduleRedial(2500); } });
  c.on('error', () => {});
}
function onHostMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'welcome') { myPid = m.pid; myToken = m.token; store.set(guestKey(code), { token: m.token }); return; }
  if (m.t === 'state') { applyView(m.view); return; }
  if (m.t === 'react') { if (REACTIONS.includes(m.e)) floatReaction(m.pid, m.e); return; }
  if (m.t === 'result') {
    const p = pending.get(m.rid);
    if (p) { pending.delete(m.rid); p(m); }
    else if (m.error) { // hello rejected
      if (!view) { closedForGood = true; store.del(guestKey(code)); connBanner(''); show('home'); $('#joinError').textContent = m.error; $('#joinCode').value = code; }
      else toast(m.error, 'bad');
    }
    return;
  }
  if (m.t === 'kicked' || m.t === 'closed') {
    closedForGood = true; store.del(guestKey(code)); try { peer.destroy(); } catch {}
    connBanner('');
    message(m.t === 'kicked' ? 'You were removed from the room' : 'The host closed the room',
      'Ask the host for a new link if you want to play again.');
  }
}

/* ---------------- actions (both roles) ---------------- */
function act(a, args = {}) {
  if (role === 'host') {
    const p = st.players.find(x => x.id === myPid);
    try { return Promise.resolve(applyAct(p, { a, ...args })); }
    catch (e) { return Promise.resolve({ error: e instanceof G.GameError ? e.message : 'Something went wrong.' }); }
  }
  if (!hostConn || !hostConn.open) return Promise.resolve({ error: 'Not connected to the host right now.' });
  const rid = ++ridN;
  return new Promise(res => {
    pending.set(rid, res);
    hostConn.send({ t: 'act', a, rid, ...args });
    setTimeout(() => { if (pending.has(rid)) { pending.delete(rid); res({ error: 'The host didn’t respond. Check your connection.' }); } }, 8000);
  });
}
async function doAct(a, args) {
  const r = await act(a, args);
  if (r.error) toast(r.error, 'bad');
  return r;
}

/* ---------------- rendering ---------------- */
const nameOf = id => (view.players.find(p => p.id === id) || {}).name || 'Someone';
function applyView(v) {
  view = v; viewAt = performance.now();
  if (v.phase === 'lobby') renderLobby(); else renderGame();
  if ($('#season').open) renderSeason();
  if (v.event && v.event.seq !== lastSeq) {
    const first = lastSeq === 0; lastSeq = v.event.seq;
    if (!first) { bigMoment(v.event); eventSound(v.event); mascots.react(v.event); }
    const mineAlready = v.event.pid === myPid && ['intercept', 'yellow', 'red', 'pass', 'pause', 'undoAsk'].includes(v.event.kind);
    if (!first && v.event.kind !== 'played' && !mineAlready) toast(v.event.text, v.event.bad ? 'bad' : v.event.kind === 'correct' || v.event.kind === 'win' ? 'good' : '');
  }
  if (v.phase !== lastPhase) {
    if (lastPhase === 'lobby' || (lastPhase === null && v.phase !== 'lobby')) feedback('');
    lastPhase = v.phase;
  }
}

// seats sit round an oval table; seat 0 at the top, then clockwise
let ringNarrow = false; // set from the table's measured width before seats are drawn
// from: the viewer's own seat, turned to the bottom centre (the table is seen from your chair)
function seatPos(seat, total, from = null) {
  const a = from == null ? seat * Math.PI * 2 / total : (seat - from) * Math.PI * 2 / total + Math.PI;
  const narrow = ringNarrow;
  const RX = narrow ? 41 : 41, RY = narrow ? 40 : 36; // half-size of the table edge, in % of the area
  const sx = Math.sin(a), sy = -Math.cos(a);
  const t = Math.min(RX / Math.max(Math.abs(sx), 1e-6), RY / Math.max(Math.abs(sy), 1e-6));
  return `left:${(50 + sx * t).toFixed(2)}%;top:${(50 + sy * t).toFixed(2)}%`;
}

function renderLobby() {
  show('lobby');
  $('#overlay').hidden = true;
  const isHost = view.hostId === myPid;
  const link = location.origin + location.pathname + '?room=' + view.code;
  $('#lobbyCode').textContent = view.code;
  if ($('#inviteLink').value !== link) $('#inviteLink').value = link;
  const total = G.seatCount(view);
  $('#lobbyCount').textContent = `(${view.players.length}/${total})`;
  const me = view.players.find(p => p.id === myPid);
  ringNarrow = $('#lobbyRing').clientWidth < 640;
  const bySeat = new Map(view.players.filter(p => p.seat != null).map(p => [p.seat, p]));
  let ring = `<div class="felt"><p class="felt-text">${me && me.seat == null ? 'Tap an empty seat to sit down' : 'Room ' + esc(view.code)}</p></div>`;
  for (let s = 0; s < total; s++) {
    const p = bySeat.get(s);
    if (!p) { ring += `<button type="button" class="seat empty" data-sit="${s}" style="${seatPos(s, total)}">${me && me.seat != null ? 'Move here' : 'Sit here'}</button>`; continue; }
    ring += `<div class="seat${p.id === myPid ? ' me' : ''}${p.online ? '' : ' offline'}" style="${seatPos(s, total)}">
      ${jersey(p.kit)}<span class="nm">${esc(p.name)}</span>
      <span class="sub">${p.id === view.hostId ? '<span class="pill host">Host</span>' : p.ready ? '<span class="pill ok">Ready</span>' : '<span class="pill">Not ready</span>'}${p.online ? '' : ' <span class="pill off">Offline</span>'}</span>
      ${isHost && p.id !== myPid ? `<button class="x" type="button" data-kick="${esc(p.id)}">Remove</button>` : ''}
    </div>`;
  }
  $('#lobbyRing').innerHTML = ring;
  if (me) {
    $('#kitColors').innerHTML = G.KITS.map((c, i) => `<button type="button" data-kit="${i}" style="background:${c}" aria-label="Shirt colour ${i + 1}" aria-pressed="${me.kit?.c === i}"></button>`).join('');
    if (document.activeElement !== $('#kitNumber')) $('#kitNumber').value = me.kit?.n ?? 10;
    $('#kitPreview').innerHTML = jersey(me.kit);
  }
  const standing = view.players.filter(p => p.seat == null);
  $('#standing').innerHTML = standing.length ? 'Not seated yet: ' + standing.map(p => `<b>${esc(p.name)}</b>${p.id === myPid ? ' (you)' : ''}${isHost && p.id !== myPid ? ` <button class="x" type="button" data-kick="${esc(p.id)}">Remove</button>` : ''}`).join(', ') : '';
  const notReady = view.players.filter(p => !p.ready && p.id !== view.hostId);
  let actions = '';
  if (isHost) actions += `<button class="btn" type="button" id="startBtn" ${view.players.length < 2 || notReady.length || standing.length ? 'disabled' : ''}>Start game</button>`;
  else if (me) actions += `<button class="btn" type="button" id="readyBtn" ${me.seat == null ? 'disabled' : ''}>${me.ready ? 'I’m not ready' : 'I’m ready'}</button>`;
  if (isHost && view.gamesPlayed) actions += '<button class="btn ghost" type="button" id="endSessionBtn">End session</button>';
  actions += `<button class="btn ghost" type="button" id="lobbyLeave">${isHost ? 'Close room' : 'Leave'}</button>`;
  $('#lobbyBoardPanel').hidden = !view.gamesPlayed;
  if (view.gamesPlayed) { $('#lobbyGames').textContent = gamesLabel(view.gamesPlayed); $('#lobbyBoard').innerHTML = boardHTML(view.board); }
  $('#lobbyActions').innerHTML = actions;
  $('#lobbyHint').textContent = me && me.seat == null ? 'Tap an empty seat at the table to sit down.'
    : view.players.length < 2 ? 'Send the invite link to your friends. You need at least 2 players.'
    : standing.length ? `Waiting for ${standing.map(p => p.name).join(', ')} to pick a seat.`
    : notReady.length ? `Waiting for ${notReady.map(p => p.name).join(', ')} to be ready.`
    : isHost ? 'Everyone is ready. Start when you like.' : 'Waiting for the host to start.';
  $('#seatSeg').innerHTML = [2, 3, 4, 5, 6, 7, 8].map(n => `<button type="button" data-seats="${n}" aria-pressed="${total === n}" ${isHost && n >= view.players.length ? '' : 'disabled'}>${n}</button>`).join('');
  $('#timerSeg').innerHTML = [20, 30, 45, 60, 90].map(s => `<button type="button" data-secs="${s}" aria-pressed="${view.settings.turnSecs === s}" ${isHost ? '' : 'disabled'}>${s}s</button>`).join('');
}

function seatsHTML(v) {
  const isHost = v.hostId === myPid;
  ringNarrow = $('.game-ring').clientWidth < 640;
  const taken = new Set(v.players.map(p => p.seat));
  const total = Math.max(G.seatCount(v), ...v.players.map(p => p.seat + 1));
  const mine = v.players.find(p => p.id === myPid), from = mine ? mine.seat : null;
  let html = '';
  for (let s = 0; s < total; s++) if (!taken.has(s)) html += `<div class="seat chair" style="${seatPos(s, total, from)}" aria-hidden="true"></div>`;
  for (const p of v.players) {
    const turn = p.id === v.cur && ['play', 'answer', 'judge'].includes(v.phase);
    const n = esc(p.name);
    // ✓ ✗ show only under the player who is answering, once their card is down; that player just sees the count.
    // Every other box keeps an empty row so the boxes stay the same size.
    let judge = '';
    if (v.phase !== 'over' && v.phase !== 'final') {
      let inner = '', cls = ' tally';
      if (turn && v.phase !== 'play') {
        const count = verdict => Object.values(v.votes).filter(x => x === verdict).length;
        if (p.id === myPid) inner = `<b class="ok">✓ ${count('right')}</b><b class="bad">✗ ${count('wrong')}</b>`;
        else {
          const btn = (verdict, c, face, title) => `<button type="button" class="jb ${c}" data-vote="${verdict}" data-pid="${esc(p.id)}" aria-label="${n}: ${title}" title="${title}" aria-pressed="${v.votes[myPid] === verdict}" ${v.paused ? 'disabled' : ''}>${face}${count(verdict) ? ` ${count(verdict)}` : ''}</button>`;
          inner = btn('right', 'ok', '✓', 'Right') + btn('wrong', 'bad', '✗', `Wrong: draws ${v.icp === p.id ? 3 : 2}`);
          cls = '';
        }
      }
      judge = `<span class="judge${cls}">${inner}</span>`;
    }
    const voted = v.votes[p.id];
    const sub = turn ? (v.phase === 'play' ? 'choosing a card' : v.phase === 'answer' ? 'answering…' : 'time’s up')
      : voted ? `voted ${voted === 'right' ? '✓' : '✗'}`
      : [p.id === v.hostId ? 'host' : '', p.online ? '' : 'offline'].filter(Boolean).join(' · ');
    const kick = isHost && p.id !== myPid ? `<button type="button" class="kick" data-kick="${esc(p.id)}" aria-label="Remove ${n}" title="Remove ${n}">×</button>` : '';
    const fire = p.streak >= 3 ? `<span class="streak" title="${p.streak} right answers in a row">🔥</span>` : '';
    html += `<div data-seat-of="${esc(p.id)}" class="seat player judging${turn ? ' turn' : ''}${p.online ? '' : ' offline'}${p.id === myPid ? ' me' : ''}" style="${seatPos(p.seat, total, from).replace(/left:([^;]+);/, 'left:clamp(calc(var(--sw) / 2 - 10px),$1,calc(100% - var(--sw) / 2 + 10px));')}">
      <div class="chip"><span class="mini" title="${p.count} card${p.count === 1 ? '' : 's'}">${p.count}</span><span class="nm">${n}</span>${fire}</div>${jersey(p.kit)}
      <span class="sub">${esc(sub) || '&nbsp;'}</span>${judge}${kick}
    </div>`;
  }
  return html;
}

function renderGame() {
  show('game');
  const v = view, isMyTurn = v.cur === myPid, isHost = v.hostId === myPid;
  const curName = nameOf(v.cur);
  $('#gCode').textContent = 'Room ' + v.code;
  $('#seats').innerHTML = seatsHTML(v);
  // banner
  let banner = '';
  const voting = v.phase === 'answer' || v.phase === 'judge';
  if (v.phase === 'play') banner = isMyTurn ? '<b>Your turn:</b> play a card onto its matching slot.' : `Waiting for <b>${esc(curName)}</b> to play a card…`;
  else if (voting) {
    const late = v.phase === 'judge' ? '<b>Time’s up.</b> ' : '';
    banner = late + (isMyTurn ? '<b>Your turn:</b> the others are voting on your answer.'
      : v.votes[myPid] ? 'Vote sent. Waiting for the others… You can still change it.'
      : `Is <b>${esc(curName)}</b> right? Vote <b>✓</b> or <b>✗</b> under their name.`);
    if (v.icp === v.cur) banner = `<b>Intercept!</b> ${isMyTurn ? 'Your answer must fit' : esc(curName) + ' must name a footballer who fits'} the table. <b>✓</b> ${v.players.find(p => p.id === v.cur).count ? 'carries on' : 'wins'}, <b>✗</b> draws 3.`;
  }
  else if (v.phase === 'over') banner = `<b>${esc(nameOf(v.winnerId))}</b> wins!`;
  if (v.undoAsk) banner = '<b>Undo vote:</b> the game waits until it’s decided.';
  else if (v.paused) banner = `<b>Paused</b> by ${v.paused.by === myPid ? 'you' : esc(nameOf(v.paused.by))}. Press Resume to carry on.`;
  const pause = $('#pauseBtn');
  pause.hidden = !['play', 'answer', 'judge'].includes(v.phase);
  pause.textContent = v.paused ? '▶ Resume' : '❚❚ Pause';
  pause.classList.toggle('paused', !!v.paused);
  pause.disabled = !!v.undoAsk;
  const undoBtn = $('#undoBtn');
  undoBtn.hidden = pause.hidden;
  undoBtn.disabled = !v.canUndo || !!v.undoAsk;
  renderUndoAsk(v);
  $('#banner').innerHTML = banner;
  // table: 3 category slots + the power spot
  if (selected && (!usable(selected) || !v.hand.includes(selected))) selected = null;
  const targetCat = !selected ? null : G.cardCat(selected) !== 'pow' ? G.cardCat(selected) : G.cardKey(selected) !== 'I' ? 'pow' : null; // Intercept has its own button
  const pw = v.power;
  const slotsHTML = CAT_ORDER.map(c => `<button type="button" class="slot${targetCat === c ? ' target' : ''}" data-slot="${c}" ${targetCat === c ? '' : 'tabindex="-1"'} aria-label="${esc(G.CATS[c].label)}: ${esc(v.table ? G.cardName(v.table[c]) : '')}">
      <span class="label">${esc(G.CATS[c].label)}</span>${v.table ? cardHTML(v.table[c], 'lg') : ''}</button>`).join('')
    + `<div class="slot pslot${targetCat === 'pow' ? ' target' : ''}" data-slot="pow"><span class="label">Power <button type="button" class="ibtn" data-info="all" aria-label="What do power cards do?">i</button></span>
      ${pw ? cardHTML(pw.card, 'lg') : '<div class="card lg empty-card"><span>Power cards only</span></div>'}
      <span class="by">${pw ? 'by ' + esc(nameOf(pw.pid)) : ''}</span></div>`;
  const sig = JSON.stringify([v.table, targetCat, pw, v.players.map(p => p.name)]);
  if ($('#slots').dataset.sig !== sig) { $('#slots').innerHTML = slotsHTML; $('#slots').dataset.sig = sig; }
  $('#pileN').textContent = `${v.deckCount} cards to draw · ${v.dir === -1 ? '↺ anticlockwise' : '↻ clockwise'}`;
  // hand
  $('#handCount').textContent = `(${v.hand.length})`;
  const HAND_ORDER = ['in', 'pos', 'nat', 'pow'];
  const hand = [...v.hand].sort((a, b) => HAND_ORDER.indexOf(G.cardCat(a)) - HAND_ORDER.indexOf(G.cardCat(b)) || G.cardName(a).localeCompare(G.cardName(b)));
  const handEl = $('#hand');
  const usableNow = hand.map(usable);
  handEl.classList.toggle('can', usableNow.some(Boolean));
  const hsig = JSON.stringify([hand, selected, usableNow]);
  if (handEl.dataset.sig !== hsig) {
    handEl.innerHTML = hand.length ? hand.map((id, i) => {
      const pow = G.cardCat(id) === 'pow';
      return `<div class="hitem"><button type="button" class="cardbtn${usableNow[i] ? ' on' : ''}" data-card="${esc(id)}" ${usableNow[i] ? '' : 'tabindex="-1"'} aria-label="${esc(G.CATS[G.cardCat(id)].label + ': ' + G.cardName(id))}">${cardHTML(id, 'sm').replace('class="card sm', `class="card sm${id === selected ? ' sel' : ''}`)}</button>${pow ? `<button type="button" class="ibtn on-card" data-info="${esc(G.cardKey(id))}" aria-label="What does ${esc(G.cardName(id))} do?">i</button>` : ''}</div>`;
    }).join('') : '<p class="hint">No cards left.</p>';
    handEl.dataset.sig = hsig;
  }
  // power button: a selected power card, or Intercept ready to fire during someone else's turn
  const pb = $('#powerBtn');
  const interceptCard = v.hand.find(id => G.cardCat(id) === 'pow' && G.cardKey(id) === 'I' && usable(id));
  const pbCard = selected && G.cardCat(selected) === 'pow' && G.cardKey(selected) === 'I' ? selected : interceptCard; // only Intercept has a button
  if (pbCard) {
    const k = G.cardKey(pbCard);
    const last = v.hand.length === 1;
    pb.textContent = isMyTurn ? 'Play Intercept to win!' : `Intercept ${curName}${last ? ' to win' : ''}!`;
    pb.className = 'btn small power-' + k;
    pb.dataset.card = pbCard;
    pb.hidden = false;
  } else { pb.hidden = true; delete pb.dataset.card; }
  $('#handHint').textContent = selected
    ? (G.cardCat(selected) === 'pow' ? G.POWER_TEXT[G.cardKey(selected)] + (G.cardKey(selected) === 'I' ? '' : ' Tap the highlighted Power slot to play it, or tap the card again to unchoose it.') : `Tap the highlighted ${G.CATS[G.cardCat(selected)].label} slot to play it, or tap the card again to unchoose it.`)
    : v.phase === 'play' && isMyTurn ? 'Pick a card to play.'
    : interceptCard ? (isMyTurn ? 'Play your last card, Intercept, and name a footballer for the table to win.' : `You can intercept ${curName} right now.`) : '';
  if (!selected && v.icp === myPid && v.phase === 'play') $('#handHint').textContent = 'Put down a normal card. Power cards are locked, and a miss draws 3.';
  if (v.paused) $('#handHint').textContent = '';
  $('#giveUp').textContent = `Don’t play: pass (draw ${v.icp === myPid ? 3 : 1})`;
  $('#unpick').hidden = !selected;
  $('#giveUp').hidden = !(isMyTurn && v.phase === 'play' && !v.paused); // no passing after playing a card
  // history
  $('#history').innerHTML = v.history.length ? v.history.map(h => {
    const combo = h.table ? CAT_ORDER.map(c => G.cardName(h.table[c])).join(' · ') : '';
    const who = `<span class="who">${esc(h.name)}</span>`;
    const said = h.footballer ? ` (${esc(h.footballer)})` : '';
    let line, cls = '';
    if (h.kind === 'start') { line = `${who} was picked to start`; }
    else if (h.kind === 'opening') { cls = 'ok'; line = `${who} ✓ kicked off${said}`; }
    else if (h.kind === 'correct') { cls = 'ok'; line = `${who} ✓ right answer${said}`; }
    else if (h.kind === 'wrong') { cls = 'bad'; line = `${who} ✗ wrong answer${said}, drew ${h.draw}`; }
    else if (h.kind === 'repeat') { cls = 'bad'; line = `${who} repeated ${esc(h.footballer)}, drew ${h.draw}`; }
    else if (h.kind === 'timeout') { cls = 'bad'; line = `${who} ran out of time, drew ${h.draw}`; }
    else if (h.kind === 'pass') { cls = 'bad'; line = `${who} passed, drew ${h.draw}`; }
    else if (h.kind === 'yellow' || h.kind === 'red') { cls = 'bad'; line = `${who} showed ${esc(h.target)} a ${h.kind} card: drew ${h.draw}`; }
    else if (h.kind === 'switch') { line = `${who} switched play`; }
    else if (h.kind === 'extra') { if (h.draw != null) { cls = 'bad'; line = `${who} can’t win with Extra Time, drew ${h.draw}`; } else if (h.win) line = `${who} won with Extra Time`; else line = `${who} used Extra Time (+15s)`; }
    else if (h.kind === 'undo') { line = `${who} asked to undo, and the last move was undone`; }
    else if (h.kind === 'intercept') { line = h.own ? `${who} played Intercept as their last card` : `${who} intercepted ${esc(h.target)}${h.returned ? `, ${esc(h.target)} took back ${esc(G.cardName(h.returned))}` : ''}`; }
    else line = esc(h.kind);
    return `<li class="${cls}">${line}<span class="combo">${esc(combo)}</span></li>`;
  }).join('') : '<li class="empty">Every turn will appear here.</li>';
  // leaderboard beside the game
  $('#sideBoard').hidden = !v.gamesPlayed;
  if (v.gamesPlayed) { $('#sideGames').textContent = gamesLabel(v.gamesPlayed); $('#board').innerHTML = boardHTML(v.board); }
  // game over / session over
  const ov = $('#overlay');
  if (v.phase === 'over' || v.phase === 'final') {
    ov.hidden = false;
    const fin = v.phase === 'final';
    $('#overCard').classList.toggle('final-mode', fin);
    $('#trophy').hidden = !fin;
    $('#overListH').hidden = $('#overList').hidden = fin;
    const awards = fin ? [] : v.awards || [];
    $('#overAwardsH').hidden = $('#overAwards').hidden = !awards.length;
    $('#overAwards').innerHTML = awards.map(a => `<li><span>${a.icon} ${esc(a.title)}: <b>${esc(a.names.join(' & '))}</b></span><span>${esc(a.detail)}</span></li>`).join('');
    $('#overBoardH').textContent = fin ? `Final leaderboard · ${gamesLabel(v.gamesPlayed)}` : `Leaderboard · ${gamesLabel(v.gamesPlayed)}`;
    $('#overBoard').innerHTML = boardHTML(v.board);
    if (fin) {
      const champs = v.board.filter(r => r.rank === 1);
      $('#overLabel').textContent = champs.length > 1 ? 'Champions' : 'Champion';
      $('#overTitle').textContent = champs.some(r => r.pid === myPid) ? (champs.length > 1 ? 'You share the title!' : 'You are the champion!') : champs.map(r => r.name).join(' & ');
      $('#overText').textContent = champs.length ? `${champs[0].points} points · ${champs[0].wins} win${champs[0].wins === 1 ? '' : 's'}` : '';
      $('#overActions').innerHTML = isHost ? '<button class="btn dark" type="button" id="newSessionBtn">New session</button><button class="btn ghost" type="button" id="closeRoom">Close room</button>'
        : '<p class="hint" style="color:var(--ink-soft)">Thanks for playing!</p><button class="btn ghost" type="button" id="overLeave">Leave</button>';
    } else {
      $('#overLabel').textContent = `Full time · game ${v.gamesPlayed}`;
      $('#overTitle').textContent = v.winnerId === myPid ? 'You win!' : `${nameOf(v.winnerId)} wins`;
      $('#overText').textContent = v.event && v.event.kind === 'win' ? v.event.text : '';
      $('#overList').innerHTML = (v.result || []).map(r => `<li class="${r.place === 1 ? 'win' : ''}"><span>${placeTag(r.place)} ${esc(r.name)}${r.pid === myPid ? ' (you)' : ''}</span><span>${r.place === 1 ? 'won' : `${r.cards} card${r.cards === 1 ? '' : 's'} left`} · <b>+${r.points}</b></span></li>`).join('');
      $('#overActions').innerHTML = isHost ? '<button class="btn dark" type="button" id="nextGameBtn">Next game</button><button class="btn ghost" type="button" id="endSessionBtn">End session</button>'
        : '<p class="hint" style="color:var(--ink-soft)">Waiting for the host: next game or end the session…</p><button class="btn ghost" type="button" id="overLeave">Leave</button>';
    }
  } else ov.hidden = true;
  if (v.phase === 'final' && celebratedSeq !== (v.event && v.event.seq)) { celebratedSeq = v.event && v.event.seq; confetti(); }
  trimRing();
  tickClock();
}
// the table area keeps room for a seat at the bottom; when nobody sits that low, pull the hand up into it
function trimRing() {
  const ring = $('.game-ring');
  ring.style.marginBottom = '0px';
  const lowest = Math.max(...[...ring.querySelectorAll('.felt, .seat')].map(e => e.getBoundingClientRect().bottom));
  const trim = Math.max(0, Math.floor(ring.getBoundingClientRect().bottom - lowest - 4));
  ring.style.marginBottom = `-${trim}px`;
  ring.style.setProperty('--trim', `${trim}px`);
}

// the "can we undo?" box: everyone sees it until a majority has decided
function renderUndoAsk(v) {
  const ask = v.phase !== 'over' && v.phase !== 'final' ? v.undoAsk : null;
  $('#undoBox').hidden = !ask;
  if (!ask) return;
  const mine = ask.votes[myPid], asker = ask.by === myPid;
  const yes = Object.values(ask.votes).filter(Boolean).length;
  $('#undoText').textContent = asker ? 'You asked to undo the last move.' : `${nameOf(ask.by)} wants to undo the last move. Agree?`;
  $('#undoCount').textContent = `${yes} of ${ask.need} needed said yes${!asker && mine !== undefined ? ` · you said ${mine ? 'yes' : 'no'}` : ''}`;
  $('#undoYes').hidden = asker;
  $('#undoNo').textContent = asker ? 'Cancel' : 'No';
  $('#undoYes').setAttribute('aria-pressed', mine === true);
  $('#undoNo').setAttribute('aria-pressed', !asker && mine === false);
}

/* ---------------- big moments, reactions, shirts ---------------- */
const REACTIONS = ['😂', '🔥', '🤔'];
const reactedAt = new Map(); // host only
// a referee's card slams onto the screen, or a stolen turn swooshes across it
function bigMoment(ev) {
  if (!['yellow', 'red', 'intercept', 'switch'].includes(ev.kind)) return;
  document.querySelector('.moment')?.remove();
  const box = document.createElement('div');
  box.className = 'moment ' + ev.kind; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = (ev.kind === 'intercept' ? '<div class="stolen">STOLEN!</div>' : ev.kind === 'switch' ? '<div class="stolen">SWITCH!</div>' : '<div class="slam"></div>') + `<p>${esc(ev.text)}</p>`;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 2200);
}
function floatReaction(pid, emoji) {
  const seat = document.querySelector(`.game-ring .seat[data-seat-of="${CSS.escape(pid)}"]`);
  if (!seat) return;
  const r = seat.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'reaction'; el.textContent = emoji; el.setAttribute('aria-hidden', 'true');
  el.style.left = `${r.left + r.width / 2 + Math.random() * 40 - 20}px`;
  el.style.top = `${r.top}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}
function jersey(kit) {
  const c = G.KITS[kit?.c] || G.KITS[0], n = Number(kit?.n) || 10;
  const ink = ['#f4c430', '#f5f5f0'].includes(c) ? '#13261c' : '#fff';
  return `<svg class="jersey" viewBox="0 0 40 36" aria-hidden="true"><path d="M13 2 L4 7 L1 16 L8 18 L9 14 L9 34 L31 34 L31 14 L32 18 L39 16 L36 7 L27 2 C25 7 15 7 13 2 Z" fill="${c}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><text x="20" y="26" text-anchor="middle" font-size="15" font-weight="800" fill="${ink}">${n}</text></svg>`;
}

/* ---------------- sounds & season table ---------------- */
const EVENT_SOUND = { start: 'whistle', correct: 'cheer', wrong: 'boo', repeat: 'boo', timeout: 'whistle', judge: 'whistle', pass: 'boo', yellow: 'whistle', red: 'whistle', intercept: 'whistle', switch: 'whistle', extra: 'tick', win: 'fulltime' };
const eventSound = ev => sound.play(EVENT_SOUND[ev.kind]);
function renderMute() {
  for (const b of document.querySelectorAll('[data-mute]')) {
    b.textContent = sound.isMuted() ? '🔇' : '🔊';
    b.setAttribute('aria-label', sound.isMuted() ? 'Turn sound on' : 'Turn sound off');
    b.title = b.getAttribute('aria-label');
  }
}
function renderSeason() {
  const s = view?.season;
  $('#seasonGames').textContent = s?.games ? `${gamesLabel(s.games)} played` : 'No games finished yet.';
  $('#seasonList').innerHTML = (s?.rows || []).map(r => `<li class="${r.rank === 1 ? 'win' : ''}"><span>${placeTag(r.rank)} ${esc(r.name)}</span><span><b>${r.points}</b> pts<span class="wins"> · ${r.wins}W · ${r.games}G</span></span></li>`).join('');
  $('#seasonReset').hidden = !(role === 'host' && s?.games);
  $('#seasonRename').hidden = !(role === 'host' && s?.rows?.length);
  // only rebuilt when the names change, so a live update doesn't reset the host's choice
  const sel = $('#renameFrom'), opts = (s?.rows || []).map(r => r.name).sort((a, b) => a.localeCompare(b)).map(n => `<option>${esc(n)}</option>`).join('');
  if (sel.dataset.sig !== opts) { sel.innerHTML = opts; sel.dataset.sig = opts; }
}
function moveSeasonPoints() {
  const from = $('#renameFrom').value, to = $('#renameTo').value.replace(/\s+/g, ' ').trim();
  if (!from || !to) { $('#renameTo').focus(); return; }
  $('#season').close();
  ask('Move the points?', `${from}’s points, wins and games move to ${to}. If ${to} is already in the table, they are added together.`, 'Move', () => {
    store.set(SEASON_KEY, G.renameInSeason(store.get(SEASON_KEY), from, to));
    $('#renameTo').value = ''; pushViews(); renderSeason(); $('#season').showModal();
  });
}

/* ---------------- points & celebration ---------------- */
let celebratedSeq = null;
const gamesLabel = n => `${n} game${n === 1 ? '' : 's'}`;
const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
const placeTag = n => `<span class="place p${n}">${n <= 3 ? ['🥇', '🥈', '🥉'][n - 1] : ordinal(n)}</span>`;
function boardHTML(rows) {
  return rows.map(r => `<li class="${r.rank === 1 ? 'win' : ''}${r.here ? '' : ' gone'}"><span>${placeTag(r.rank)} ${esc(r.name)}${r.pid === myPid ? ' (you)' : ''}</span><span><b>${r.points}</b> pts<span class="wins"> · ${r.wins}W</span></span></li>`).join('');
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const colors = ['#f4c430', '#7fe0a0', '#e2553d', '#2d64a8', '#fbf9f2', '#b8432f'];
  for (let i = 0; i < 160; i++) {
    const c = document.createElement('i');
    c.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${(Math.random() * 1.8).toFixed(2)}s;animation-duration:${(2.6 + Math.random() * 2.2).toFixed(2)}s;--dx:${Math.round(Math.random() * 160 - 80)}px;--r:${Math.round(Math.random() * 720)}deg;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px`;
    box.appendChild(c);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 7500);
}

/* ---------------- info popups ---------------- */
const POWER_INFO = {
  Y: ['البطاقة الصفراء', ['العبها في <b>دورك أنت</b> بدلًا من بطاقة عادية.', 'اللاعب التالي على الطاولة يسحب <b>بطاقتين</b>.', 'ينتهي دورك فورًا، ولا تحتاج أن تقول اسم لاعب.']],
  R: ['البطاقة الحمراء', ['العبها في <b>دورك أنت</b> بدلًا من بطاقة عادية.', 'اللاعب التالي على الطاولة يسحب <b>3 بطاقات</b>.', 'ينتهي دورك فورًا، ولا تحتاج أن تقول اسم لاعب.']],
  S: ['بطاقة تبديل الاتجاه (Switch Play)', ['العبها في <b>دورك أنت</b> بدلًا من بطاقة عادية.', 'يتغير اتجاه اللعب: من اتجاه عقارب الساعة إلى عكسه، أو العكس.', 'ينتهي دورك فورًا، ويذهب الدور إلى اللاعب الذي على الجانب الآخر منك.', 'البطاقة الصفراء والحمراء بعدها تصيب اللاعب التالي في الاتجاه الجديد.', 'ولا تحتاج أن تقول اسم لاعب. يمكنك الفوز بها إذا كانت <b>آخر بطاقة</b> معك.']],
  X: ['بطاقة الوقت الإضافي (Extra Time)', ['العبها في <b>دورك أنت</b> <b>قبل</b> أن تلعب بطاقتك، لتضيف <b>15 ثانية</b> إلى وقتك.', 'مرة واحدة فقط في الدور الواحد.', 'لا يمكنك استخدامها بعد أن تلعب بطاقة، ولا بعد انتهاء الوقت، ولا بعد الاعتراض (Intercept).', 'إذا كانت <b>آخر بطاقة</b> معك فإنك <b>تفوز</b> بها مثل البطاقة الصفراء أو الحمراء.']],
  I: ['بطاقة الاعتراض (Intercept)', ['العبها في <b>دور لاعب آخر</b>، ولا تنتظر دورك.', 'بينما يختار بطاقته أو قبل أن يجيب، اضغط زر <b>Intercept!</b> فيُسحب منه الدور: أنت تلعب بطاقة وتقول اسم لاعب كرة بدلًا منه.', 'إذا كان قد لعب بطاقته بالفعل، تعود البطاقة إلى يده وترجع الطاولة كما كانت، ولا يسحب أي بطاقة.', 'بعد ذلك يكمل اللعب حول الطاولة من مقعدك.', 'بعد الاعتراض <b>لا يمكنك لعب أي بطاقة قوة</b> في نفس الدور.', 'إن أخطأت أو لم تُجب أو مررت أو انتهى الوقت تسحب <b>3 بطاقات</b>. وإن لم تكن معك بطاقة عادية تجيب على البطاقات الموجودة على الطاولة.', 'إذا كانت <b>آخر بطاقة</b> معك يمكنك لعبها في دورك أنت: تجيب على البطاقات الموجودة على الطاولة، فإن كانت إجابتك صحيحة فزت، وإلا سحبت 3 بطاقات.']],
};
const POWER_COMMON = 'يمكنك الفوز ببطاقة قوة إذا كانت آخر بطاقة معك: الصفراء أو الحمراء أو تبديل الاتجاه تفوز بها فورًا (الوقت الإضافي لا تفوز بها). وبطاقة الاعتراض تأخذ بها الدور وتقول اسم لاعب يناسب البطاقات الموجودة على الطاولة: إن كانت إجابتك صحيحة تفوز، وإن أخطأت أو لم تُجب تسحب <b>3 بطاقات</b>. بطاقات القوة التي تُلعب تظهر في الخانة الرابعة على الطاولة ليراها الجميع.';
function openInfo(k) {
  const p = t => t.map(x => `<p>${x}</p>`).join('');
  if (k === 'all') {
    $('#infoTitle').textContent = 'بطاقات القوة';
    $('#infoBody').innerHTML = Object.values(POWER_INFO).map(([title, lines]) => `<h3>${title}</h3>${p(lines)}`).join('') + `<p class="hint">${POWER_COMMON}</p>`;
  } else {
    const [title, lines] = POWER_INFO[k] || POWER_INFO.I;
    $('#infoTitle').textContent = title;
    $('#infoBody').innerHTML = p(lines) + `<p class="hint">${POWER_COMMON}</p>`;
  }
  $('#info').showModal();
}
let resizeT = null;
addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (view) view.phase === 'lobby' ? renderLobby() : renderGame(); }, 150); });

let lastTick = null;
function tickClock() {
  if (!view || view.phase === 'lobby') return;
  const clock = $('#clock'), secs = $('#secs');
  const set = (frac, text, cls = '') => { clock.style.setProperty('--p', frac); clock.className = 'clock' + cls; secs.textContent = text; };
  if (view.phase === 'judge') return set(0, '0', ' danger');
  if (view.paused) return set(Math.min(1, view.remainingMs / view.totalMs), Math.ceil(view.remainingMs / 1000));
  if (view.remainingMs == null || view.phase === 'over') return set(0, '–');
  const left = Math.max(0, view.remainingMs - (performance.now() - viewAt));
  const whole = Math.ceil(left / 1000);
  set(Math.min(1, left / view.totalMs), whole, left <= 5000 ? ' danger' : left <= 10000 ? ' warn' : '');
  if (whole !== lastTick) { lastTick = whole; if (whole >= 1 && whole <= 5) sound.play('tick'); }
}
setInterval(tickClock, 200);

/* ---------------- events ---------------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button, [data-open-rules], .pslot.target');
  if (!t) return;
  if (t.matches('[data-open-rules]')) { $('#rules').showModal(); return; }
  if (t.dataset.info) { openInfo(t.dataset.info); return; }
  if (t.dataset.sit) { doAct('sit', { seat: +t.dataset.sit }); return; }
  if (t.dataset.mascot) { mascots.poke(t.dataset.mascot); return; }
  if (t.hasAttribute('data-mute')) { sound.setMuted(!sound.isMuted()); renderMute(); sound.unlock(); sound.play('whistle'); return; }
  if (t.hasAttribute('data-open-season')) { renderSeason(); $('#season').showModal(); return; }
  if (t.id === 'seasonMove') { moveSeasonPoints(); return; }
  if (t.id === 'seasonReset') {
    $('#season').close();
    ask('Clear the season table?', 'All points from every game night are deleted. This can’t be undone.', 'Clear', () => { store.del(SEASON_KEY); pushViews(); });
    return;
  }
  if (t.dataset.react) { act('react', { e: t.dataset.react }); return; }
  if (t.dataset.kit) { const me = view.players.find(p => p.id === myPid); doAct('kit', { c: +t.dataset.kit, n: me.kit?.n ?? 10 }); return; }
  if (t.dataset.vote) { doAct('vote', { pid: t.dataset.pid, v: t.dataset.vote }); return; }
  if (t.id === 'pauseBtn') { doAct('pause', { v: !view.paused }); return; }
  if (t.id === 'undoBtn') { doAct('undo'); return; }
  if (t.id === 'undoYes' || t.id === 'undoNo') { doAct('undoVote', { v: t.id === 'undoYes' }); return; }
  if (t.id === 'copyLink') {
    const v = $('#inviteLink').value;
    try { await navigator.clipboard.writeText(v); t.textContent = 'Copied'; setTimeout(() => (t.textContent = 'Copy'), 1500); }
    catch { $('#inviteLink').select(); }
    return;
  }
  if (t.dataset.seats) { doAct('settings', { v: { seats: +t.dataset.seats } }); return; }
  if (t.dataset.secs) { doAct('settings', { v: { turnSecs: +t.dataset.secs } }); return; }
  if (t.dataset.kick) {
    const pid = t.dataset.kick;
    if (view.phase === 'lobby') doAct('kick', { pid });
    else ask(`Remove ${nameOf(pid)}?`, 'They leave this game and can’t come back until you’re in the lobby again.', 'Remove', () => doAct('kick', { pid }));
    return;
  }
  if (t.id === 'readyBtn') { const me = view.players.find(p => p.id === myPid); doAct('ready', { v: !me.ready }); return; }
  if (t.id === 'startBtn') { doAct('start'); return; }
  if (t.id === 'rematchBtn') { doAct('rematch'); return; }
  if (t.id === 'nextGameBtn') { doAct('nextGame'); return; }
  if (t.id === 'endSessionBtn') { doAct('endSession'); return; }
  if (t.id === 'newSessionBtn') { doAct('newSession'); return; }
  if (t.id === 'lobbyLeave' || t.id === 'leaveBtn' || t.id === 'overLeave' || t.id === 'closeRoom') { confirmLeave(); return; }
  if (t.id === 'giveUp') { const n = view.icp === myPid ? 3 : 1; const r = await doAct('giveup'); if (!r.error) feedback(`You passed and drew ${n} card${n > 1 ? 's' : ''}.`, 'bad'); return; }
  if (t.id === 'powerBtn' && t.dataset.card) { selected = t.dataset.card; playSelected(); return; }
  if (t.dataset.card) {
    if (!usable(t.dataset.card)) return;
    selected = selected === t.dataset.card ? null : t.dataset.card; renderGame(); return; // tap again to unchoose
  }
  if (t.id === 'unpick') { selected = null; renderGame(); return; }
  if (t.dataset.slot && selected && (G.cardCat(selected) === 'pow' ? t.dataset.slot === 'pow' && G.cardKey(selected) !== 'I' : G.cardCat(selected) === t.dataset.slot)) { playSelected(); return; }
});
// can this card be played by me right now?
function usable(id) {
  if (!view || !id || view.paused) return false;
  const v = view, mine = v.cur === myPid;
  if (G.cardCat(id) !== 'pow') return v.phase === 'play' && mine;
  if (v.icp === myPid) return false; // no power cards on a turn taken with Intercept
  if (G.cardKey(id) === 'I') return mine ? (v.phase === 'play' && v.hand.length === 1) : ['play', 'answer', 'judge'].includes(v.phase); // on your own turn only as your last card
  if (G.cardKey(id) === 'X') return v.phase === 'play' && mine && !v.extraUsed; // before your card, once a turn
  return v.phase === 'play' && mine;
}
async function playSelected() {
  const card = selected, last = view.hand.length === 1, bare = !view.hand.some(c => c !== card && G.cardCat(c) !== 'pow'); selected = null;
  const r = await doAct('play', { card });
  if (r.error) { renderGame(); return; }
  const k = G.cardKey(card);
  if (k === 'I' && bare) feedback(`You intercepted! Name a footballer who fits the table${last ? ' to win' : ''}. Miss and you draw 3.`, 'good');
  else if (last && G.cardCat(card) === 'pow') feedback('You won with your last card!', 'good');
  else if (G.cardCat(card) !== 'pow') feedback(`You played ${G.cardName(card)}.`, 'info');
  else if (k === 'I') feedback('You intercepted! Put down a normal card. Miss and you draw 3.', 'good');
  else if (k === 'X') feedback('Extra Time: +15 seconds. Now play a card.', 'good');
  else if (k === 'S') feedback('You switched play. Your turn is over.', 'info');
  else feedback(`You played a ${G.cardName(card).toLowerCase()}. Your turn is over.`, 'info');
}
let onYes = null;
function ask(title, text, yes, fn) {
  $('#askTitle').textContent = title; $('#askText').textContent = text; $('#askYes').textContent = yes;
  onYes = fn; $('#ask').returnValue = ''; $('#ask').showModal();
}
function confirmLeave() {
  if (role === 'host') ask('Close the room?', 'This ends the game for everyone and clears the points.', 'Close room', leaveRoom);
  else if (view && view.phase === 'final') leaveRoom();
  else ask('Leave the game?', view && view.phase !== 'lobby' ? 'You can’t rejoin until the host is back in the lobby.' : 'You’ll give up your seat.', 'Leave', leaveRoom);
}
function leaveRoom() {
  if (role === 'host') {
    for (const { conn } of conns.values()) safeSend(conn, { t: 'closed' });
    store.del(hostKey(code));
    setTimeout(() => { try { peer.destroy(); } catch {} location.href = location.pathname; }, 300);
  } else {
    act('leave').finally(() => { store.del(guestKey(code)); closedForGood = true; try { peer.destroy(); } catch {} location.href = location.pathname; });
  }
}

/* ---------------- boot ---------------- */
$('#createForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#createName').value.trim(); if (!name) return;
  store.set('fk_name', name);
  const seats = +($('#createSeats [aria-pressed="true"]') || {}).dataset?.n || 4;
  store.set('fk_seats', seats);
  const { st: s, player } = G.newGame(G.roomCode(), name, seats);
  becomeHost(s.code, s, player.id);
});
$('#joinForm').addEventListener('submit', e => {
  e.preventDefault();
  const c = $('#joinCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const name = $('#joinName').value.trim();
  if (c.length !== 5) { $('#joinError').textContent = 'Room codes have 5 letters.'; return; }
  if (!name) return;
  store.set('fk_name', name);
  $('#joinError').textContent = '';
  becomeGuest(c, null, name);
});
$('#kitNumber').addEventListener('change', e => {
  const me = view.players.find(p => p.id === myPid);
  const n = Math.min(99, Math.max(1, Math.round(+e.target.value) || me.kit?.n || 10));
  e.target.value = n;
  doAct('kit', { c: me.kit?.c ?? 0, n });
});
$('#joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase(); });

$('#ask').addEventListener('close', () => { const fn = onYes; onYes = null; if ($('#ask').returnValue === 'yes' && fn) fn(); });

function boot() {
  renderMute();
  mascots.setup($('#mascots'));
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, sound.unlock, { capture: true });
  $('#heroCards').innerHTML = ['in.EN.1', 'pos.CB.1', 'nat.ARG.1'].map(id => cardHTML(id, 'sm')).join('');
  const lastSeats = store.get('fk_seats') || 4;
  $('#createSeats').innerHTML = [2, 3, 4, 5, 6, 7, 8].map(n => `<button type="button" data-n="${n}" aria-pressed="${n === lastSeats}">${n}</button>`).join('');
  $('#createSeats').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; for (const x of $('#createSeats').children) x.setAttribute('aria-pressed', x === b); });
  const saved = store.get('fk_name'); if (saved) { $('#createName').value = saved; $('#joinName').value = saved; }
  const rc = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (rc) {
    const h = store.get(hostKey(rc));
    if (h && h.st) {
      // resume as host; give the current player a fresh clock since the game paused while we were away
      const s = h.st; const now = Date.now();
      s.players.forEach(p => { p.online = p.id === h.pid; });
      if (s.deadline) s.deadline = now + (s.phase === 'opening' ? 90000 : s.settings.turnSecs * 1000);
      becomeHost(rc, s, h.pid); return;
    }
    const g = store.get(guestKey(rc));
    if (g && g.token) { becomeGuest(rc, g.token, null); return; }
    $('#joinCode').value = rc;
    show('home');
    setTimeout(() => $('#joinName').focus(), 50);
    return;
  }
  show('home');
}
if (typeof Peer === 'undefined') message('Couldn’t load the game', 'A script failed to load. Check your connection and reload the page.');
else boot();
