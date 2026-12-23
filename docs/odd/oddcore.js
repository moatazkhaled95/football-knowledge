// Odd One Out: the rules. Everyone answers the same football question; answers that match cancel out, and a different answer scores a point.
// Pure functions on a state object, run by the room creator's browser (see odd.js).
import { lookup, norm, rid, roomCode, KITS } from '../core.js?v=27';
import { QUESTIONS } from './questions.js?v=31';

export class GameError extends Error {}
const fail = m => { throw new GameError(m); };
export { roomCode };
export const ROUNDS = 10, SECS = 30, SCORED_MS = 12000, MAX_PLAYERS = 12;
const cleanName = s => (String(s || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Player');
const cleanAnswer = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 40);

/* ---------- what counts as "the same" before the players step in ---------- */
const ALIAS = {
  'man united': 'manchester united', 'man utd': 'manchester united', 'manchester utd': 'manchester united',
  'man city': 'manchester city', 'spurs': 'tottenham', 'tottenham hotspur': 'tottenham',
  'barca': 'barcelona', 'bayern munich': 'bayern', 'bayern munchen': 'bayern', 'psg': 'paris saint germain', 'paris sg': 'paris saint germain',
  'inter milan': 'inter', 'internazionale': 'inter', 'juve': 'juventus', 'atletico madrid': 'atletico', 'atleti': 'atletico',
  'holland': 'netherlands', 'the netherlands': 'netherlands', 'usa': 'united states', 'united states of america': 'united states',
  'borussia dortmund': 'dortmund', 'bvb': 'dortmund', 'wolves': 'wolverhampton', 'brasil': 'brazil', 'deutschland': 'germany',
};
export function keyOf(text) {
  const r = lookup(text);
  if (r.kind === 'one') return { key: 'p:' + r.p.id, label: r.p.name };
  let k = norm(text).replace(/^(the|fc|ac|as|cf|real) /, m => m === 'real ' ? m : '').replace(/ (fc|cf)$/, '');
  k = ALIAS[k] || k;
  return { key: 't:' + k, label: cleanAnswer(text) };
}

/* ---------- room ---------- */
// every player picks a shirt colour and number in the lobby, like in the card game
const defaultKit = i => ({ c: i % KITS.length, n: [10, 7, 9, 11, 8, 4, 5, 1][i % 8] });
export function setKit(st, p, c, n) {
  if (st.phase !== 'lobby') fail('Shirts are fixed once the game starts.');
  c = +c; n = Math.round(+n);
  if (!KITS[c] || !(n >= 1 && n <= 99)) fail('Pick a colour and a number from 1 to 99.');
  p.kit = { c, n };
}
export function newRoom(code, hostName, opts = {}) {
  const host = { id: rid(8), token: rid(24), name: cleanName(hostName), online: true, score: 0, kit: defaultKit(0) };
  const st = {
    code, hostId: host.id, phase: 'lobby', players: [host],
    rounds: opts.rounds || ROUNDS, secs: opts.secs || SECS,
    used: [], order: [], qi: 0, q: null, level: null, answers: {}, group: {}, labels: {}, votes: {}, deadline: null, paused: null, round: null, final: null, gamesPlayed: 0, scores: {}, seasonPending: false,
  };
  return { st, player: host };
}
export function join(st, name) {
  if (st.phase !== 'lobby') fail('This game has already started.');
  if (st.players.length >= MAX_PLAYERS) fail('The room is full.');
  let nm = cleanName(name), n = 2;
  while (st.players.some(p => p.name.toLowerCase() === nm.toLowerCase())) nm = cleanName(name).slice(0, 13) + ' ' + n++;
  const p = { id: rid(8), token: rid(24), name: nm, online: true, score: 0, kit: defaultKit(st.players.length) };
  st.players.push(p);
  return p;
}
export const byToken = (st, token) => st.players.find(p => p.token === token);

export function start(st, p, now = Date.now()) {
  if (p.id !== st.hostId) fail('Only the room creator can start the game.');
  if (st.phase !== 'lobby') fail('The game has already started.');
  if (st.players.length < 2) fail('You need at least 2 players.');
  for (const x of st.players) x.score = 0;
  // a mix of levels: 3 easy, 5 medium and 2 hard in a game of 10, asked from easy to hard.
  // Questions that haven't been asked yet in this room come first; a level starts over once it runs out.
  const easy = Math.round(st.rounds * 0.3), hard = Math.round(st.rounds * 0.2), want = { easy, medium: st.rounds - easy - hard, hard };
  st.order = [];
  for (const level of ['easy', 'medium', 'hard']) {
    const all = QUESTIONS.map((x, i) => [x, i]).filter(([x]) => x.d === level).map(([, i]) => i);
    let pool = all.filter(i => !st.used.includes(i));
    if (pool.length < want[level]) { st.used = st.used.filter(i => !all.includes(i)); pool = all; }
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    st.order.push(...pool.slice(0, want[level]));
  }
  st.used.push(...st.order); st.qi = 0; st.final = null;
  begin(st, now);
}
function begin(st, now) {
  const q = QUESTIONS[st.order[st.qi]]; st.q = q.q; st.level = q.d;
  st.answers = {}; st.group = {}; st.labels = {}; st.votes = {}; st.round = null;
  st.phase = 'question'; st.deadline = now + st.secs * 1000; st.paused = null;
}
const online = st => st.players.filter(p => p.online);

const notPaused = st => { if (st.paused) fail('The game is paused.'); };
// anyone can pause or resume; the clock stops where it is and carries on from there
export function setPaused(st, p, paused, now = Date.now()) {
  if (!['question', 'sort', 'scored'].includes(st.phase)) fail('There is nothing to pause right now.');
  if (paused) {
    if (st.paused) return;
    st.paused = { ms: st.deadline ? Math.max(0, st.deadline - now) : 0, timed: !!st.deadline, phase: st.phase, qi: st.qi, by: p.name };
    st.deadline = null;
  } else {
    if (!st.paused) return;
    const x = st.paused; st.paused = null;
    if (x.timed && x.phase === st.phase && x.qi === st.qi) st.deadline = now + x.ms;
  }
}
export function submit(st, p, text, now = Date.now()) {
  notPaused(st);
  if (st.phase !== 'question') fail('Time is up for this question.');
  const a = cleanAnswer(text);
  if (!a) delete st.answers[p.id]; else st.answers[p.id] = a;
  if (online(st).every(x => st.answers[x.id])) toSort(st, now);
}
function toSort(st, now) {
  st.phase = 'sort'; st.deadline = null; st.votes = {}; st.paused = null;
  for (const [pid, text] of Object.entries(st.answers)) { const { key, label } = keyOf(text); st.group[pid] = key; st.labels[key] = st.labels[key] || label; }
  if (!Object.keys(st.answers).length || allVoted(st)) score(st, now); // nobody answered, or nobody left to vote
}

/* ---------- sorting the answers out together ---------- */
const stillIn = (st, pid) => st.players.some(p => p.id === pid);
// Answers that match cancel out by themselves, so they need no vote. Only an answer nobody else gave is voted on: ✓ it fits the question, ✗ it doesn't.
// Everyone votes on every such answer except their own; when the last vote is in, the points are given out.
export const isSolo = (st, pid) => !!st.answers[pid] && Object.keys(st.answers).filter(x => stillIn(st, x) && st.group[x] === st.group[pid]).length === 1;
const needed = (st, voter) => Object.keys(st.answers).filter(pid => pid !== voter.id && stillIn(st, pid) && isSolo(st, pid));
const voted = (st, voter) => needed(st, voter).every(pid => (st.votes[pid] || {})[voter.id]);
export const allVoted = st => online(st).every(p => voted(st, p));
// v: 'yes' (fits the question) or 'no' (doesn't). Voting the same again takes the vote back.
export function vote(st, p, pid, v, now = Date.now()) {
  notPaused(st);
  if (st.phase !== 'sort') fail('The answers are already settled.');
  if (!st.answers[pid]) fail('That answer isn’t there.');
  if (pid === p.id) fail('You can’t vote on your own answer.');
  if (!isSolo(st, pid)) fail('Someone gave the same answer, so it cancels without a vote.');
  if (v !== 'yes' && v !== 'no') fail('Vote ✓ or ✗.');
  const m = st.votes[pid] = st.votes[pid] || {};
  if (m[p.id] === v) delete m[p.id]; else m[p.id] = v;
  if (allVoted(st)) score(st, now);
}
const count = (st, pid, v) => Object.entries(st.votes[pid] || {}).filter(([voter, x]) => x === v && stillIn(st, voter)).length;
// an answer is thrown out when more than half of the other players say it doesn't fit the question
export function rejected(st, pid) {
  return count(st, pid, 'no') * 2 > st.players.filter(x => x.id !== pid).length;
}
export function force(st, p, now = Date.now()) {
  notPaused(st);
  if (p.id !== st.hostId) fail('Only the room creator can do that.');
  if (st.phase !== 'sort') fail('The answers are already settled.');
  score(st, now);
}
function score(st, now) {
  const valid = Object.keys(st.answers).filter(pid => stillIn(st, pid) && !rejected(st, pid));
  const size = {};
  for (const pid of valid) size[st.group[pid]] = (size[st.group[pid]] || 0) + 1;
  const items = [];
  for (const pid of Object.keys(st.answers)) {
    if (!stillIn(st, pid)) continue;
    const bad = rejected(st, pid), key = st.group[pid];
    const status = bad ? 'rejected' : size[key] === 1 ? 'point' : 'cancelled';
    if (status === 'point') st.players.find(x => x.id === pid).score++;
    items.push({ pid, text: st.answers[pid], key, label: st.labels[key] || st.answers[pid], status });
  }
  st.round = { items };
  st.phase = 'scored'; st.deadline = now + SCORED_MS; st.paused = null;
}
export function next(st, p, now = Date.now()) {
  notPaused(st);
  if (p.id !== st.hostId) fail('Only the room creator can do that.');
  if (st.phase !== 'scored') fail('Not yet.');
  advance(st, now);
}
// full time: the room's running leaderboard is updated, and the room creator's browser adds the game to the season table
function finish(st, final) {
  st.phase = 'over'; st.deadline = null; st.paused = null; st.gamesPlayed++; st.final = final;
  st.scores = st.scores || {};
  for (const r of final) {
    const sc = st.scores[r.pid] = st.scores[r.pid] || { name: r.name, points: 0, wins: 0, games: 0 };
    sc.name = r.name; sc.points += r.score; sc.games++; if (r.place === 1) sc.wins++;
  }
  st.seasonPending = true;
}
function advance(st, now) {
  st.qi++;
  if (st.qi >= st.order.length) {
    finish(st, st.players.map(p => ({ pid: p.id, name: p.name, score: p.score }))
      .map((r, _, all) => ({ ...r, place: 1 + all.filter(o => o.score > r.score).length }))
      .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name)));
    return;
  }
  begin(st, now);
}
export function tick(st, now = Date.now()) {
  if (!st.deadline || now < st.deadline) return false;
  if (st.phase === 'question') { toSort(st, now); return true; }
  if (st.phase === 'scored') { advance(st, now); return true; }
  return false;
}
export function again(st, p) {
  if (p.id !== st.hostId) fail('Only the room creator can do that.');
  if (st.phase !== 'over') fail('The game isn’t over yet.');
  st.phase = 'lobby'; st.q = null; st.round = null; st.answers = {}; st.group = {}; st.votes = {}; st.deadline = null; st.paused = null;
}
// someone dropped offline: don't keep waiting for them
export function refresh(st, now = Date.now()) {
  if (st.phase === 'question' && online(st).every(x => st.answers[x.id])) toSort(st, now);
  else if (st.phase === 'sort' && allVoted(st)) score(st, now);
}
export function leave(st, p, now = Date.now()) {
  const i = st.players.findIndex(x => x.id === p.id); if (i < 0) return;
  st.players.splice(i, 1);
  delete st.answers[p.id]; delete st.group[p.id]; delete st.votes[p.id];
  for (const m of Object.values(st.votes)) delete m[p.id];
  if (!st.players.length) return;
  if (st.hostId === p.id) st.hostId = st.players[0].id;
  if (st.phase === 'lobby' || st.phase === 'over') return;
  if (st.players.length < 2) { finish(st, st.players.map(x => ({ pid: x.id, name: x.name, score: x.score, place: 1 }))); return; }
  if (st.phase === 'question') { if (online(st).every(x => st.answers[x.id])) toSort(st, now); }
  else if (st.phase === 'sort') { if (allVoted(st)) score(st, now); }
}

/* ---------- leaderboards ---------- */
// ranked by total points; wins break a tie
const rankRows = rows => {
  rows.sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
  return rows.map(r => ({ ...r, rank: 1 + rows.filter(o => o.points > r.points || (o.points === r.points && o.wins > r.wins)).length }));
};
// this room: everything the players have scored in all the games played here
export function leaderboard(st) {
  const here = new Set(st.players.map(p => p.id));
  return rankRows(Object.entries(st.scores || {}).map(([pid, sc]) => ({ pid, ...sc, here: here.has(pid) })));
}
// the season table lives on across rooms, so players are matched by name
export function addToSeason(season, final) {
  const players = { ...(season?.players || {}) };
  for (const r of final) {
    const key = '~' + r.name.toLowerCase();
    const old = players[key] || { points: 0, wins: 0, games: 0 };
    players[key] = { name: r.name, points: old.points + r.score, wins: old.wins + (r.place === 1 ? 1 : 0), games: old.games + 1 };
  }
  return { games: (season?.games || 0) + 1, players };
}
// someone changed their name: move their points to the new one, adding them up if it's already in the table
export function renameInSeason(season, from, to) {
  const players = { ...(season?.players || {}) };
  const oldKey = '~' + String(from).toLowerCase(), old = players[oldKey];
  const name = String(to || '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (!old || !name) return season;
  delete players[oldKey];
  const key = '~' + name.toLowerCase(), had = players[key] || { points: 0, wins: 0, games: 0 };
  players[key] = { name, points: had.points + old.points, wins: had.wins + old.wins, games: had.games + old.games };
  return { games: season.games, players };
}
export function seasonTable(season) {
  return { games: season?.games || 0, rows: rankRows(Object.values(season?.players || {}).map(r => ({ ...r }))) };
}

/* ---------- what each player gets to see ---------- */
export function viewFor(st, pid, now = Date.now()) {
  const sorting = st.phase === 'sort' || st.phase === 'scored';
  let groups = null;
  if (st.phase === 'sort') {
    const by = new Map();
    for (const [id, text] of Object.entries(st.answers)) {
      if (!stillIn(st, id)) continue;
      const key = st.group[id];
      if (!by.has(key)) by.set(key, { key, label: st.labels[key] || text, items: [] });
      by.get(key).items.push({ pid: id, votable: false, name: st.players.find(x => x.id === id).name, text, yes: count(st, id, 'yes'), no: count(st, id, 'no'), mine: (st.votes[id] || {})[pid] || null, rejected: rejected(st, id) });
    }
    groups = [...by.values()].map(g => ({ ...g, items: g.items.map(i => ({ ...i, votable: g.items.length === 1 })), solo: g.items.filter(i => !i.rejected).length === 1 }));
  } else if (st.phase === 'scored') {
    const by = new Map();
    for (const it of st.round.items) {
      if (!by.has(it.key)) by.set(it.key, { key: it.key, label: it.label, items: [] });
      by.get(it.key).items.push({ pid: it.pid, name: (st.players.find(x => x.id === it.pid) || {}).name || '?', text: it.text, status: it.status });
    }
    groups = [...by.values()].map(g => ({ ...g, solo: g.items.some(i => i.status === 'point') }));
  }
  return {
    code: st.code, phase: st.phase, hostId: st.hostId, you: pid, rounds: st.order.length || st.rounds, qi: st.qi, q: st.q, level: st.level, secs: st.secs,
    paused: st.paused ? { by: st.paused.by } : null,
    remainingMs: st.paused ? st.paused.ms : st.deadline ? Math.max(0, st.deadline - now) : 0, totalMs: st.phase === 'scored' ? SCORED_MS : st.secs * 1000,
    players: st.players.map(p => ({ id: p.id, name: p.name, kit: p.kit || defaultKit(0), online: p.online, score: p.score, answered: !!st.answers[p.id], ok: st.phase === 'sort' && voted(st, p) })),
    votesIn: st.phase === 'sort' ? online(st).reduce((n, p) => n + needed(st, p).filter(a => (st.votes[a] || {})[p.id]).length, 0) : 0,
    votesNeeded: st.phase === 'sort' ? online(st).reduce((n, p) => n + needed(st, p).length, 0) : 0,
    myAnswer: st.answers[pid] || '', groups, final: st.final, gamesPlayed: st.gamesPlayed, board: leaderboard(st),
    noAnswer: sorting ? st.players.filter(p => !st.answers[p.id]).map(p => p.name) : [],
  };
}
