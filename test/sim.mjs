import * as G from '../docs/core.js';

const total = G.DECK.reduce((s, [, , n]) => s + n, 0);
const check = (st, label) => {
  const n = st.players.reduce((s, p) => s + p.hand.length, 0) + st.deck.length + st.discard.length + (st.table ? 3 : 0);
  const left = st.leftCards || 0;
  if (n + left !== total) throw new Error(`${label}: card count ${n}+${left} != ${total}`);
};
const bestCard = (st, p) => {
  // pick a card that leaves a solvable table, if any
  for (const c of p.hand) {
    if (G.cardCat(c) === 'pow') continue;
    const t = { ...st.table, [G.cardCat(c)]: c };
    const s = G.solutions(t).filter(f => !st.used.includes(f.id));
    if (s.length) return { c, f: s[0] };
  }
  return { c: p.hand.find(c => G.cardCat(c) !== 'pow') || null, f: null };
};
const expectFail = fn => { try { fn(); } catch (e) { if (e instanceof G.GameError) return; throw e; } throw new Error('illegal move was allowed'); };

let games = 0, turnsTotal = 0, stats = { correct: 0, wrong: 0, timeout: 0, pass: 0, yellow: 0, red: 0, intercept: 0 };
for (let g = 0; g < 300; g++) {
  const nPlayers = 2 + (g % 7);
  const { st, player: host } = G.newGame(G.roomCode(), 'Host', 8);
  for (let i = 1; i < nPlayers; i++) { const p = G.join(st, 'P' + i); expectFail(() => G.setReady(st, p, true)); }
  expectFail(() => G.start(st, host, 0)); // nobody seated / ready
  // everyone picks a random free seat; turn order must follow seats
  expectFail(() => G.setSettings(st, host, { seats: nPlayers - 1 })); // fewer seats than players
  G.setSettings(st, host, { seats: nPlayers });
  expectFail(() => G.join(st, 'Extra')); // table full
  expectFail(() => G.sit(st, host, nPlayers)); // seat beyond the table
  const free = [...Array(nPlayers).keys()].sort(() => Math.random() - .5);
  for (const p of st.players) G.sit(st, p, free.pop());
  expectFail(() => G.sit(st, st.players[1], st.players[0].seat)); // taken
  G.sit(st, st.players[0], st.players[0].seat); // same seat is fine
  for (const p of st.players) if (p.id !== host.id) G.setReady(st, p, true);
  G.start(st, host, 0);
  expectFail(() => G.sit(st, host, 0));
  for (let i = 1; i < st.players.length; i++) if (st.players[i].seat <= st.players[i - 1].seat) throw new Error('not in seat order');
  check(st, 'start');
  if (st.players.some(p => p.hand.length !== 7)) throw new Error('bad deal');
  let now = 0;
  // opening: someone answers
  const sol = G.solutions(st.table)[0];
  if (!sol) throw new Error('opening table unsolvable');
  const guest = st.players.find(x => x.id !== host.id);
  expectFail(() => G.judge(st, guest, guest.id, 'right', now)); // only the host judges
  G.judge(st, host, guest.id, 'wrong', now); // kick-off ✗: keep trying, no penalty
  if (st.phase !== 'opening' || guest.hand.length !== 7) throw new Error('kick-off ✗ changed the game');
  G.judge(st, host, guest.id, 'right', now);
  if (st.phase !== 'play' || st.players[st.cur].id !== guest.id) throw new Error('opening failed');
  expectFail(() => G.judge(st, host, guest.id, 'right', now)); // no card played yet
  let turns = 0;
  while (st.phase !== 'over' && turns < 3000) {
    turns++; now += 1000;
    const p = st.players.find(x => x.id === st.players[st.cur].id);
    const roll = Math.random();
    const interceptor = st.players.find(x => x.id !== p.id && x.hand.length > 1 && x.hand.some(c => c === c && G.cardCat(c) === 'pow' && G.cardKey(c) === 'I'));
    const card = (pl, k) => pl.hand.find(c => G.cardCat(c) === 'pow' && G.cardKey(c) === k);
    // power cards that must be refused
    if (card(p, 'I')) expectFail(() => G.play(st, p, card(p, 'I'), now)); // own turn
    if (p.hand.length === 1 && G.cardCat(p.hand[0]) === 'pow') expectFail(() => G.play(st, p, p.hand[0], now)); // last card
    const other = st.players.find(x => x.id !== p.id);
    if (card(other, 'Y') && other.hand.length > 1) expectFail(() => G.play(st, other, card(other, 'Y'), now)); // not their turn
    if (interceptor && roll < 0.15) {
      G.play(st, interceptor, card(interceptor, 'I'), now);
      if (st.players[st.cur].id !== interceptor.id || st.phase !== 'play') throw new Error('intercept failed');
      stats.intercept++;
    } else if (p.hand.length > 1 && (card(p, 'Y') || card(p, 'R')) && roll < 0.5) {
      const c = card(p, 'Y') || card(p, 'R'), n = G.cardKey(c) === 'Y' ? 2 : 3;
      const target = st.players[(st.cur + 1) % st.players.length], before = target.hand.length;
      G.play(st, p, c, now);
      if (st.phase !== 'over') {
        if (target.hand.length !== before + n) throw new Error('power draw wrong');
        if (st.players[st.cur].id !== target.id) throw new Error('turn did not pass to target');
      }
      stats[n === 2 ? 'yellow' : 'red']++;
    }
    else if (roll < 0.05) { now = st.deadline + 1; G.tick(st, now); stats.timeout++; if (st.phase === 'judge') throw new Error('play-phase timeout should not wait for verdict'); }
    else if (roll < 0.08) { G.giveUp(st, p, now); stats.pass++; }
    else {
      const { c, f } = bestCard(st, p);
      if (!c) { G.giveUp(st, p, now); stats.pass++; check(st, 'pass'); continue; }
      G.play(st, p, c, now);
      // wrong-play attempts must be rejected
      try { G.play(st, p, p.hand[0] || c, now); throw new Error('double play allowed'); } catch (e) { if (!(e instanceof G.GameError)) throw e; }
      const other = st.players.find(x => x.id !== p.id);
      const hostP = st.players.find(x => x.id === st.hostId);
      expectFail(() => G.judge(st, hostP, other.id, 'right', now)); // not their turn
      if (other.id !== st.hostId) expectFail(() => G.judge(st, other, p.id, 'right', now)); // not the host
      if (Math.random() < 0.2) {
        // timer runs out after the card: waits for the verdict
        now = st.deadline + 1; G.tick(st, now);
        if (st.phase !== 'judge') throw new Error('expected judge phase');
        if (G.tick(st, now + 999999)) throw new Error('judge phase timed out');
        const before = p.hand.length, v = ['right', 'wrong', 'none'][Math.floor(Math.random() * 3)];
        G.judge(st, hostP, p.id, v, now);
        if (st.phase !== 'over' && v !== 'right' && p.hand.length !== before + (v === 'wrong' ? 2 : 1)) throw new Error('verdict draw wrong');
        stats[v === 'right' ? 'correct' : v === 'wrong' ? 'wrong' : 'timeout']++;
      } else if (f && Math.random() < 0.8) { G.judge(st, hostP, p.id, 'right', now); stats.correct++; }
      else {
        const before = p.hand.length;
        G.judge(st, hostP, p.id, 'wrong', now); stats.wrong++;
        if (st.phase !== 'over' && p.hand.length !== before + 2) throw new Error('wrong draw');
      }
    }
    if (g % 10 === 0 && turns === 15 && st.players.length > 2) {
      const lp = st.players[st.players.length - 1];
      st.leftCards = (st.leftCards || 0); G.leave(st, lp, now); // hand goes to discard
    }
    check(st, 'turn ' + turns);
    const v = G.viewFor(st, st.players[0].id, now);
    if (JSON.stringify(v).includes(st.players[1].token)) throw new Error('token leaked in view');
  }
  if (st.phase !== 'over') throw new Error('game did not finish');
  const w = st.players.find(p => p.id === st.winnerId);
  if (!w || w.hand.length > Math.min(...st.players.map(p => p.hand.length))) throw new Error('bad winner');
  G.rematch(st, st.players.find(p => p.id === st.hostId));
  if (st.phase !== 'lobby' || st.players.some(p => p.seat == null)) throw new Error('rematch failed');
  games++; turnsTotal += turns;
}
console.log(`OK: ${games} games, avg ${Math.round(turnsTotal / games)} turns`, stats);
console.log('players', G.PLAYERS.length, 'deck', total);

// solvability of every pair of cards (how many card pairs have at least 1 footballer)
for (const nat of ['BRA','ARG','FRA','ENG','ESP','GER','POR','NED','ITA','BEL','URU','CRO','EGY','MAR']) {
  const n = G.PLAYERS.filter(p => p.nat === nat).length; process.stdout.write(`${nat}:${n} `);
}
console.log();
for (const t of ['A Martinez','lisandro martinez','heinze','Ronaldo','ronaldinho','Kvara','vandijk','Ödegaard','gundogan','eto o']) {
  const r = G.lookup(t); console.log(t, '->', r.kind, r.p ? r.p.name : '');
}
// example from the spec
const ex = { in: 'in.EN.1', pos: 'pos.CB.1', nat: 'nat.ARG.1' };
console.log('England/CB/ARG:', G.solutions(ex).map(p => p.name).join(', '));
console.log('Spain/CB/ARG:', G.solutions({ ...ex, in: 'in.ES.1' }).map(p => p.name).join(', '));

{ // shrinking the table stands up whoever lost their seat
  const { st, player: h } = G.newGame('TEST1', 'H', 6);
  const p = G.join(st, 'P'); G.sit(st, h, 0); G.sit(st, p, 5); G.setReady(st, p, true);
  G.setSettings(st, h, { seats: 3 });
  if (p.seat !== null || p.ready || h.seat !== 0) throw new Error('shrink did not unseat');
  if (G.newGame('X', 'a', 99).st.settings.seats !== 8 || G.newGame('X', 'a', 1).st.settings.seats !== 2) throw new Error('seat clamp');
  console.log('seat-count checks OK');
}
