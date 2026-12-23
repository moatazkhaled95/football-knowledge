// Odd One Out: UI and peer-to-peer networking. The room creator's browser holds the game (oddcore.js); the others connect over WebRTC.
import * as O from './oddcore.js?v=34';
import { KITS } from '../core.js?v=27';
import * as sound from '../sound.js?v=27';

const PREFIX = 'fk-odd-v1-';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
const SEASON_KEY = 'odd_season';
const hostKey = c => 'odd_host_' + c, guestKey = c => 'odd_guest_' + c;
const PEER_OPTS = { debug: 0 };

let role = null, code = null, peer = null, st = null;
const conns = new Map();
let hostConn = null, myPid = null, myToken = null, pendingName = null;
let view = null, viewAt = 0, lastKey = '';
let ridN = 0; const pending = new Map();
let redialTimer = null, closedForGood = false;

/* ---------------- screens ---------------- */
function show(id) { for (const s of ['home', 'lobby', 'game', 'over', 'message']) $('#' + s).hidden = s !== id; }
function message(title, text) { $('#msgTitle').textContent = title; $('#msgText').textContent = text; show('message'); }
let toastT = null;
function toast(text, kind = '') { const t = $('#toast'); t.textContent = text; t.className = 'toast ' + kind; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3500); }
function connBanner(text) { const c = $('#conn'); c.textContent = text || ''; c.hidden = !text; }

/* ---------------- networking: host ---------------- */
function becomeHost(roomCode, state, pid) {
  role = 'host'; code = roomCode; st = state; myPid = pid;
  history.replaceState(null, '', '?room=' + code);
  saveHost(); openHostPeer(0);
  setInterval(() => { if (st && O.tick(st, Date.now())) changed(); }, 400);
  pushViews();
}
const saveHost = () => store.set(hostKey(code), { st, pid: myPid, savedAt: Date.now() });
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
      if (p && ![...conns.values()].some(v => v.pid === e.pid)) { p.online = false; offlineCheck(); changed(); }
    }
  });
  conn.on('error', () => {});
}
// a player dropping out must not hold up the question or the sorting
function offlineCheck() { O.refresh(st, Date.now()); }
function hostHandle(conn, msg) {
  if (!msg || typeof msg !== 'object' || !st) return;
  let entry = conns.get(conn.connectionId);
  if (!entry) { entry = { conn, pid: null }; conns.set(conn.connectionId, entry); }
  try {
    if (msg.t === 'hello') {
      let p = typeof msg.token === 'string' && O.byToken(st, msg.token);
      if (!p) {
        if (msg.token) { safeSend(conn, { t: 'kicked' }); conns.delete(conn.connectionId); return; }
        if (!msg.name) throw new O.GameError('Enter your name to join.');
        p = O.join(st, msg.name);
      }
      for (const [id, v] of conns) if (v.pid === p.id && v.conn !== conn) { try { v.conn.close(); } catch {} conns.delete(id); }
      entry.pid = p.id; p.online = true;
      safeSend(conn, { t: 'welcome', pid: p.id, token: p.token, code: st.code });
      changed(); return;
    }
    if (msg.t === 'act') {
      const p = st.players.find(x => x.id === entry.pid);
      if (!p) throw new O.GameError('You are not in this room.');
      safeSend(conn, { t: 'result', rid: msg.rid, ...applyAct(p, msg) });
    }
  } catch (e) {
    safeSend(conn, { t: 'result', rid: msg.rid, error: e instanceof O.GameError ? e.message : 'Something went wrong on the host.' });
    if (!(e instanceof O.GameError)) console.error(e);
  }
}
function safeSend(conn, m) { try { if (conn.open) conn.send(m); } catch {} }
function applyAct(p, msg) {
  const now = Date.now();
  switch (msg.a) {
    case 'start': O.start(st, p, now); break;
    case 'pause': O.setPaused(st, p, !!msg.v, now); break;
    case 'submit': O.submit(st, p, String(msg.text || '').slice(0, 60), now); break;
    case 'vote': O.vote(st, p, String(msg.pid), String(msg.v), now); break;
    case 'force': O.force(st, p, now); break;
    case 'next': O.next(st, p, now); break;
    case 'again': O.again(st, p); break;
    case 'kit': O.setKit(st, p, msg.c, msg.n); break;
    case 'leave':
      O.leave(st, p, now);
      for (const [id, v] of conns) if (v.pid === p.id) conns.delete(id);
      break;
    case 'kick': {
      if (p.id !== st.hostId) throw new O.GameError('Only the room creator can remove players.');
      const t = st.players.find(x => x.id === msg.pid);
      if (!t || t.id === p.id) throw new O.GameError('Player not found.');
      O.leave(st, t, now);
      for (const [id, v] of conns) if (v.pid === t.id) { safeSend(v.conn, { t: 'kicked' }); conns.delete(id); }
      break;
    }
    default: throw new O.GameError('Unknown action.');
  }
  changed();
  return {};
}
function changed() { saveHost(); pushViews(); }
function pushViews() {
  if (st.seasonPending) { store.set(SEASON_KEY, O.addToSeason(store.get(SEASON_KEY), st.final)); st.seasonPending = false; saveHost(); }
  const now = Date.now(), season = O.seasonTable(store.get(SEASON_KEY));
  for (const { conn, pid } of conns.values()) if (pid) safeSend(conn, { t: 'state', view: { ...O.viewFor(st, pid, now), season } });
  applyView({ ...O.viewFor(st, myPid, now), season });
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
      connBanner('The host is offline. Waiting for them to come back…'); scheduleRedial(4000); return;
    }
    if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { connBanner('Network problem. Retrying…'); scheduleRedial(3000); return; }
    console.warn('peer error', e.type, e);
  });
}
function dropGuestPeer() { clearTimeout(redialTimer); const old = peer; peer = null; hostConn = null; if (old) try { old.destroy(); } catch {} }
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
  if (m.t === 'result') {
    const p = pending.get(m.rid);
    if (p) { pending.delete(m.rid); p(m); }
    else if (m.error) {
      if (!view) { closedForGood = true; store.del(guestKey(code)); connBanner(''); show('home'); $('#joinError').textContent = m.error; $('#joinCode').value = code; }
      else toast(m.error, 'bad');
    }
    return;
  }
  if (m.t === 'kicked' || m.t === 'closed') {
    closedForGood = true; store.del(guestKey(code)); try { peer.destroy(); } catch {}
    connBanner('');
    message(m.t === 'kicked' ? 'You were removed from the room' : 'The host closed the room', 'Ask the host for a new link if you want to play again.');
  }
}

/* ---------------- actions ---------------- */
function act(a, args = {}) {
  if (role === 'host') {
    const p = st.players.find(x => x.id === myPid);
    try { return Promise.resolve(applyAct(p, { a, ...args })); }
    catch (e) { return Promise.resolve({ error: e instanceof O.GameError ? e.message : 'Something went wrong.' }); }
  }
  if (!hostConn || !hostConn.open) return Promise.resolve({ error: 'Not connected to the host right now.' });
  const rid = ++ridN;
  return new Promise(res => {
    pending.set(rid, res);
    hostConn.send({ t: 'act', a, rid, ...args });
    setTimeout(() => { if (pending.has(rid)) { pending.delete(rid); res({ error: 'The host didn’t respond. Check your connection.' }); } }, 8000);
  });
}
async function doAct(a, args) { const r = await act(a, args); if (r.error) toast(r.error, 'bad'); return r; }

/* ---------------- rendering ---------------- */
// a player is shown as the shirt they picked in the lobby: their colour and number
function jersey(kit) {
  const c = KITS[kit?.c] || KITS[0], n = Number(kit?.n) || 10;
  const ink = ['#f4c430', '#f5f5f0'].includes(c) ? '#13261c' : '#fff';
  return `<svg class="jersey" viewBox="0 0 40 36" aria-hidden="true"><path d="M13 2 L4 7 L1 16 L8 18 L9 14 L9 34 L31 34 L31 14 L32 18 L39 16 L36 7 L27 2 C25 7 15 7 13 2 Z" fill="${c}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><text x="20" y="26" text-anchor="middle" font-size="15" font-weight="800" fill="${ink}">${n}</text></svg>`;
}
const av = (pid, name, cls = '') => `<span class="av ${cls}" aria-hidden="true">${jersey((view.players.find(p => p.id === pid) || {}).kit)}</span>`;
function applyView(v) {
  view = v; viewAt = performance.now();
  if (v.phase === 'lobby') renderLobby();
  else if (v.phase === 'over') renderOver();
  else renderGame();
  if ($('#season').open) renderSeason();
}
function renderLobby() {
  show('lobby');
  const isHost = view.hostId === myPid, link = location.origin + location.pathname + '?room=' + view.code;
  $('#lobbyCode').textContent = view.code;
  if ($('#inviteLink').value !== link) $('#inviteLink').value = link;
  $('#lobbyCount').textContent = `(${view.players.length})`;
  $('#lobbyList').innerHTML = view.players.map(p => `<li class="${p.online ? '' : 'off'}">${av(p.id, p.name)}<span class="grow">${esc(p.name)}${p.id === myPid ? ' (you)' : ''}</span>${p.id === view.hostId ? '<span class="tag">Room creator</span>' : ''}${isHost && p.id !== myPid ? `<button class="kick" type="button" data-kick="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">✕</button>` : ''}</li>`).join('');
  $('#lobbyActions').innerHTML = isHost
    ? `<button class="btn" type="button" id="startBtn" ${view.players.length < 2 ? 'disabled' : ''}>Start game</button>`
    : '';
  const me = view.players.find(p => p.id === myPid);
  $('#kitColors').innerHTML = KITS.map((c, i) => `<button type="button" data-kit="${i}" style="background:${c}" aria-label="Shirt colour ${i + 1}" aria-pressed="${me.kit.c === i}"></button>`).join('');
  if (document.activeElement !== $('#kitNumber')) $('#kitNumber').value = me.kit.n;
  $('#kitPreview').innerHTML = jersey(me.kit);
  $('#lobbyBoard').hidden = !view.board.length;
  $('#lobbyBoardList').innerHTML = boardHTML(view.board);
  $('#lobbyHint').textContent = isHost ? (view.players.length < 2 ? 'Waiting for at least one more player. Send them the invite link.' : '10 questions, 30 seconds each. Start when everyone is in.') : 'Waiting for the room creator to start the game.';
}
function renderOver() {
  show('over');
  const isHost = view.hostId === myPid;
  const top = (view.final || []).slice(0, 3);
  const winners = (view.final || []).filter(r => r.place === 1);
  $('#winnerLine').textContent = winners.length ? (winners.length === 1 ? `${winners[0].name} wins!` : `${winners.map(w => w.name).join(' & ')} share the win!`) : '';
  $('#boardList').innerHTML = boardHTML(view.board);
  $('#boardGames').textContent = view.gamesPlayed > 1 ? `Total of ${gamesLabel(view.gamesPlayed)} in this room` : 'Total in this room';
  if (celebrated !== view.gamesPlayed) { celebrated = view.gamesPlayed; confetti(); sound.play('fulltime'); }
  $('#podium').innerHTML = [1, 0, 2].filter(i => top[i]).map(i => `<div class="pod p${i + 1}">${av(top[i].pid, top[i].name)}<span>${esc(top[i].name)}</span><span class="pts">${top[i].score} pt${top[i].score === 1 ? '' : 's'}</span><div class="step">${i + 1}</div></div>`).join('');
  $('#finalList').innerHTML = (view.final || []).map(r => `<li class="${r.place === 1 ? 'win' : ''}"><span>${r.place === 1 ? '🥇' : r.place === 2 ? '🥈' : r.place === 3 ? '🥉' : r.place + '.'} ${esc(r.name)}${r.pid === myPid ? ' (you)' : ''}</span><b>${r.score} pt${r.score === 1 ? '' : 's'}</b></li>`).join('');
  $('#overActions').innerHTML = (isHost ? '<button class="btn" type="button" id="againBtn">Play again</button>' : '<p class="hint">Waiting for the room creator to start another game.</p>') + '<button class="btn ghost" type="button" data-open-season>🏆 Season table</button><button class="btn ghost" type="button" id="leaveBtn2">Leave</button>';
}
/* ---------------- leaderboards, season table and celebration ---------------- */
let celebrated = null;
const gamesLabel = n => `${n} game${n === 1 ? '' : 's'}`;
const ordinal = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
const placeTag = n => `<span class="place p${n}">${n <= 3 ? ['🥇', '🥈', '🥉'][n - 1] : ordinal(n)}</span>`;
function boardHTML(rows) {
  return rows.map(r => `<li class="${r.rank === 1 ? 'win' : ''}${r.here ? '' : ' gone'}"><span>${placeTag(r.rank)} ${esc(r.name)}${r.pid === myPid ? ' (you)' : ''}</span><span><b>${r.points}</b> pts<span class="wins"> · ${r.wins}W</span></span></li>`).join('');
}
function renderSeason() {
  const s = view ? view.season : O.seasonTable(store.get(SEASON_KEY));
  $('#seasonGames').textContent = s?.games ? `${gamesLabel(s.games)} played` : 'No games finished yet.';
  $('#seasonList').innerHTML = (s?.rows || []).map(r => `<li class="${r.rank === 1 ? 'win' : ''}"><span>${placeTag(r.rank)} ${esc(r.name)}</span><span><b>${r.points}</b> pts<span class="wins"> · ${r.wins}W · ${r.games}G</span></span></li>`).join('');
  const host = role === 'host' || (!view && !!store.get(SEASON_KEY));
  $('#seasonReset').hidden = !(host && s?.games);
  $('#seasonRename').hidden = !(host && s?.rows?.length);
  // only rebuilt when the names change, so a live update doesn't reset the host's choice
  const sel = $('#renameFrom'), opts = (s?.rows || []).map(r => r.name).sort((a, b) => a.localeCompare(b)).map(n => `<option>${esc(n)}</option>`).join('');
  if (sel.dataset.sig !== opts) { sel.innerHTML = opts; sel.dataset.sig = opts; }
}
function afterSeasonChange() { if (st) pushViews(); renderSeason(); $('#season').showModal(); }
function moveSeasonPoints() {
  const from = $('#renameFrom').value, to = $('#renameTo').value.replace(/\s+/g, ' ').trim();
  if (!from || !to) { $('#renameTo').focus(); return; }
  if (!confirm(`${from}’s points, wins and games move to ${to}. If ${to} is already in the table, they are added together. Move them?`)) return;
  store.set(SEASON_KEY, O.renameInSeason(store.get(SEASON_KEY), from, to));
  $('#renameTo').value = ''; $('#season').close(); afterSeasonChange();
}
function renderMute() {
  for (const b of document.querySelectorAll('[data-mute]')) {
    b.textContent = sound.isMuted() ? '🔇' : '🔊';
    b.setAttribute('aria-label', sound.isMuted() ? 'Turn sound on' : 'Turn sound off');
    b.title = b.getAttribute('aria-label');
  }
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const colors = ['#ff3d9a', '#00e5ff', '#ffd23f', '#7dff6b', '#b58cff', '#ffffff'];
  for (let i = 0; i < 160; i++) {
    const c = document.createElement('i');
    c.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${(Math.random() * 1.8).toFixed(2)}s;animation-duration:${(2.6 + Math.random() * 2.2).toFixed(2)}s;--dx:${Math.round(Math.random() * 160 - 80)}px;--r:${Math.round(Math.random() * 720)}deg;width:${6 + Math.random() * 6}px;height:${8 + Math.random() * 8}px`;
    box.appendChild(c);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 7500);
}

function renderGame() {
  show('game');
  const v = view, key = v.phase + v.qi;
  $('#qCount').textContent = `Question ${v.qi + 1} of ${v.rounds}`;
  $('#qLevel').textContent = v.level || ''; $('#qLevel').className = 'lv lv-' + (v.level || '');
  document.title = `${v.q ? 'Q' + (v.qi + 1) + '/' + v.rounds + ' · ' : ''}Odd One Out`;
  $('#qText').textContent = v.q || '';
  // the answer box keeps what you've typed: it is only reset when a new question starts
  $('#answerBox').hidden = v.phase !== 'question';
  if (key !== lastKey && v.phase === 'question') { $('#answerInput').value = ''; $('#answerBtn').textContent = 'Send'; setTimeout(() => $('#answerInput').focus(), 50); }
  lastKey = key;
  if (v.phase === 'question') {
    const done = v.players.filter(p => p.answered).map(p => p.name), wait = v.players.filter(p => !p.answered && p.online).map(p => p.name);
    $('#answerHint').textContent = (v.myAnswer ? `Sent: “${v.myAnswer}”. You can change it until time is up. ` : '') + (wait.length ? `Waiting for ${wait.join(', ')}.` : '');
    if (v.myAnswer) $('#answerBtn').textContent = 'Change';
  }
  $('#sortBox').hidden = !(v.phase === 'sort' || v.phase === 'scored');
  if (!$('#sortBox').hidden) renderSort();
  // the strip keeps everyone in the same place; a green glow shows who has answered, and later who has finished voting
  $('#scores').innerHTML = v.players.map(p => `<li class="${p.id === myPid ? 'you' : ''}${(v.phase === 'question' && p.answered) || (v.phase === 'sort' && p.ok) ? ' done' : ''}${p.online ? '' : ' off'}">${av(p.id, p.name)}<span class="grow">${esc(p.name)}${p.online ? '' : ' (offline)'}</span><b>${p.score}</b></li>`).join('');
  $('#pausedBox').hidden = !v.paused;
  if (v.paused) $('#pausedBy').textContent = `Paused by ${v.paused.by}`;
  $('#answerInput').disabled = !!v.paused; $('#answerBtn').disabled = !!v.paused;
  tickTimer();
}
function renderSort() {
  const v = view, scored = v.phase === 'scored', isHost = v.hostId === myPid;
  $('#sortHelp').innerHTML = scored
    ? 'Points are in. The next question starts in a moment.'
    : 'Same answers cancel out by themselves. Vote <b>✓</b> if an answer nobody else gave fits the question, and <b>✗</b> if it doesn’t. The points come as soon as everyone has voted.';
  $('#groups').innerHTML = v.groups.map(g => {
    const live = g.items.filter(i => scored ? i.status !== 'rejected' : !i.rejected).length;
    const cls = scored ? (g.solo ? 'solo' : live > 1 ? 'pair' : '') : (g.solo ? 'solo' : live > 1 ? 'pair' : '');
    const badge = scored
      ? (g.solo ? '<span class="badge gold">+1 point</span>' : live > 1 ? '<span class="badge bad">cancelled</span>' : '<span class="badge bad">no point</span>')
      : (g.solo ? '<span class="badge">scores</span>' : live > 1 ? '<span class="badge bad">cancel</span>' : '');
    const items = g.items.map(i => scored
      ? `<div class="chip ${i.status === 'point' ? 'won' : ''} ${i.status === 'rejected' ? 'rej' : ''}"><div class="row">${av(i.pid, i.name)}<span class="txt">${esc(i.text)}</span><span class="who">${esc(i.name)}</span>${i.status === 'rejected' ? '<span class="badge bad">didn’t fit</span>' : ''}</div></div>`
      : `<div class="chip ${i.rejected ? 'rej' : ''}"><div class="row">${av(i.pid, i.name)}<span class="txt">${esc(i.text)}</span><span class="who">${esc(i.name)}</span></div>
          ${!i.votable ? '' : `<div class="acts">${i.pid !== myPid
            ? `<button type="button" class="yes" data-vote="yes" data-pid="${esc(i.pid)}" aria-pressed="${i.mine === 'yes'}" aria-label="Right: fits the question" title="Right: fits the question">✓${i.yes ? ' ' + i.yes : ''}</button><button type="button" class="no" data-vote="no" data-pid="${esc(i.pid)}" aria-pressed="${i.mine === 'no'}" aria-label="Wrong: doesn’t fit the question" title="Wrong: doesn’t fit the question">✗${i.no ? ' ' + i.no : ''}</button>`
            : `<span class="tally">✓ ${i.yes} · ✗ ${i.no}</span>`}</div>`}</div>`).join('');
    return `<div class="og ${cls}"><div class="og-head"><b>${esc(g.label)}</b>${badge}</div>${items}</div>`;
  }).join('');
  $('#noAnswer').textContent = v.noAnswer.length ? `No answer: ${v.noAnswer.join(', ')}` : '';
  const waiting = v.players.filter(p => p.online && !p.ok).map(p => p.name);
  $('#sortActions').innerHTML = scored
    ? (isHost ? '<button class="btn" type="button" id="nextBtn">Next question</button>' : '')
    : `<span class="progress">Votes in: ${v.votesIn}/${v.votesNeeded}${waiting.length ? ' · waiting for ' + esc(waiting.join(', ')) : ''}</span>${isHost ? '<button class="btn ghost small" type="button" id="forceBtn">Confirm for everyone</button>' : ''}`;
}
function tickTimer() {
  const v = view; if (!v || $('#game').hidden) return;
  const left = v.remainingMs ? Math.max(0, v.remainingMs - (v.paused ? 0 : performance.now() - viewAt)) : 0;
  const t = $('#timer'), timed = v.phase === 'question' || v.phase === 'scored';
  $('#pauseBtn').textContent = v.paused ? '▶ Resume' : '❚❚ Pause';
  $('#timerBar').style.strokeDashoffset = timed && v.totalMs ? 276.46 * (1 - left / v.totalMs) : 0;
  $('#timerNum').textContent = timed ? Math.ceil(left / 1000) : 'Sort!';
  t.classList.toggle('word', !timed);
  t.classList.toggle('low', v.phase === 'question' && left < 8000);
}
setInterval(tickTimer, 250);

/* ---------------- events ---------------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button, [data-open-rules]'); if (!t) return;
  if (t.hasAttribute('data-open-rules')) { $('#rules').showModal(); return; }
  if (t.hasAttribute('data-open-season')) { renderSeason(); $('#season').showModal(); return; }
  if (t.hasAttribute('data-mute')) { sound.setMuted(!sound.isMuted()); renderMute(); sound.unlock(); sound.play('whistle'); return; }
  if (t.id === 'seasonMove') { moveSeasonPoints(); return; }
  if (t.id === 'seasonReset') {
    if (confirm('Clear the season table? All points from every game night are deleted. This can’t be undone.')) { store.del(SEASON_KEY); $('#season').close(); afterSeasonChange(); }
    return;
  }
  if (t.id === 'copyLink') { navigator.clipboard?.writeText($('#inviteLink').value).then(() => toast('Link copied', 'good')).catch(() => { $('#inviteLink').select(); }); return; }
  if (t.id === 'startBtn') { doAct('start'); return; }
  if (t.dataset.kick) { doAct('kick', { pid: t.dataset.kick }); return; }
  if (t.dataset.kit) { const me = view.players.find(p => p.id === myPid); me.kit = { c: +t.dataset.kit, n: me.kit.n }; doAct('kit', me.kit); return; }
  if (t.dataset.vote) { doAct('vote', { pid: t.dataset.pid, v: t.dataset.vote }); return; }
  if (t.id === 'forceBtn') { doAct('force'); return; }
  if (t.id === 'pauseBtn') { doAct('pause', { v: !view.paused }); return; }
  if (t.id === 'resumeBtn') { doAct('pause', { v: false }); return; }
  if (t.id === 'nextBtn') { doAct('next'); return; }
  if (t.id === 'againBtn') { doAct('again'); return; }
  if (t.id === 'leaveBtn' || t.id === 'leaveBtn2') { if (confirm('Leave the game?')) leave(); return; }
});
$('#answerForm').addEventListener('submit', async e => {
  e.preventDefault();
  const text = $('#answerInput').value.trim(); if (!text) return;
  const r = await doAct('submit', { text }); if (!r.error) toast('Answer sent', 'good');
});
function leave() {
  if (role === 'host') {
    for (const { conn } of conns.values()) safeSend(conn, { t: 'closed' });
    store.del(hostKey(code));
    setTimeout(() => { try { peer.destroy(); } catch {} location.href = location.pathname; }, 300);
  } else act('leave').finally(() => { store.del(guestKey(code)); closedForGood = true; try { peer.destroy(); } catch {} location.href = location.pathname; });
}

/* ---------------- boot ---------------- */
$('#createForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#createName').value.trim(); if (!name) return;
  store.set('fk_name', name);
  const { st: s, player } = O.newRoom(O.roomCode(), name);
  becomeHost(s.code, s, player.id);
});
$('#joinForm').addEventListener('submit', e => {
  e.preventDefault();
  const c = $('#joinCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), name = $('#joinName').value.trim();
  if (c.length !== 5) { $('#joinError').textContent = 'Room codes have 5 letters.'; return; }
  if (!name) return;
  store.set('fk_name', name); $('#joinError').textContent = '';
  becomeGuest(c, null, name);
});
$('#kitNumber').addEventListener('change', e => {
  const me = view.players.find(p => p.id === myPid); if (!me) return;
  const n = Math.min(99, Math.max(1, Math.round(+e.target.value) || me.kit.n));
  e.target.value = n;
  me.kit = { c: me.kit.c, n }; // remembered at once, so a quick colour change after a number change keeps both
  doAct('kit', me.kit);
});
$('#joinCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase(); });
for (const type of ['pointerdown', 'keydown']) addEventListener(type, sound.unlock, { capture: true });
renderMute();
function boot() {
  const saved = store.get('fk_name'); if (saved) { $('#createName').value = saved; $('#joinName').value = saved; }
  const rc = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
  if (rc) {
    const h = store.get(hostKey(rc));
    if (h && h.st) { const s = h.st; s.players.forEach(p => { p.online = p.id === h.pid; }); if (s.deadline) s.deadline = Date.now() + (s.phase === 'scored' ? O.SCORED_MS : s.secs * 1000); becomeHost(rc, s, h.pid); return; }
    const g = store.get(guestKey(rc));
    if (g && g.token) { becomeGuest(rc, g.token, null); return; }
    $('#joinCode').value = rc; show('home'); setTimeout(() => $('#joinName').focus(), 50); return;
  }
  show('home');
}
if (typeof Peer === 'undefined') message('Couldn’t load the game', 'A script failed to load. Check your connection and reload the page.');
else boot();
