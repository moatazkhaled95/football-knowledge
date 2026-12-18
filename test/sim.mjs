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

// the others vote the same way until the turn is decided
const rule = (st, v, now) => {
  const cur = st.players[st.cur];
  for (const x of st.players.filter(x => x !== cur)) {
    G.vote(st, x, v, now);
    if (st.phase === 'play' || st.phase === 'over') break;
  }
};

const starters = {};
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
  // a random player starts straight away by playing a card
  if (!G.solutions(st.table).length) throw new Error('opening table unsolvable');
  if (st.phase !== 'play' || !st.players[st.cur]) throw new Error('no random starter');
  starters[st.cur] = (starters[st.cur] || 0) + 1;
  const starter = st.players[st.cur];
  expectFail(() => G.vote(st, st.players.find(x => x !== starter), 'right', now)); // no card played yet
  let turns = 0;
  while (st.phase !== 'over' && turns < 3000) {
    turns++; now += 1000;
    const p = st.players.find(x => x.id === st.players[st.cur].id);
    const roll = Math.random();
    const interceptor = st.players.find(x => x.id !== p.id && x.hand.length > 1 && x.hand.some(c => c === c && G.cardCat(c) === 'pow' && G.cardKey(c) === 'I'));
    const card = (pl, k) => pl.hand.find(c => G.cardCat(c) === 'pow' && G.cardKey(c) === k);
    // power cards that must be refused
    if (card(p, 'I') && (p.hand.length > 1 || st.phase !== 'play' || st.icp === p.id)) expectFail(() => G.play(st, p, card(p, 'I'), now)); // own turn
    const other = st.players.find(x => x.id !== p.id);
    if (card(other, 'Y') && other.hand.length > 1) expectFail(() => G.play(st, other, card(other, 'Y'), now)); // not their turn
    if (interceptor && roll < 0.15) {
      G.play(st, interceptor, card(interceptor, 'I'), now);
      const normal = interceptor.hand.some(c => G.cardCat(c) !== 'pow');
      if (st.players[st.cur].id !== interceptor.id || st.phase !== (normal ? 'play' : 'answer')) throw new Error('intercept failed');
      for (const c of interceptor.hand) if (G.cardCat(c) === 'pow') expectFail(() => G.play(st, interceptor, c, now));
      if (!normal) rule(st, 'right', now);
      stats.intercept++;
    } else if (st.icp !== p.id && p.hand.length > 1 && card(p, 'S') && roll < 0.6) { // Switch Play flips the direction and moves on
      const dir0 = st.dir, i0 = st.cur;
      G.play(st, p, card(p, 'S'), now);
      if (st.dir !== -dir0 || (st.phase !== 'over' && st.cur !== (i0 + st.dir + st.players.length) % st.players.length)) throw new Error('switch play');
      stats.switch = (stats.switch || 0) + 1;
    } else if (st.icp !== p.id && p.hand.length > 1 && card(p, 'X') && !st.extraUsed && st.phase === 'play' && roll < 0.7) { // Extra Time: +15 s, the turn goes on
      const d0 = st.deadline;
      G.play(st, p, card(p, 'X'), now);
      if (st.deadline !== d0 + 15000 || st.phase !== 'play' || st.players[st.cur] !== p) throw new Error('extra time');
      if (p.hand.length > 1 || !card(p, 'X')) expectFail(() => G.play(st, p, card(p, 'X') || 'pow.X.99', now)); // once a turn (a last Extra Time wins)
      stats.extra = (stats.extra || 0) + 1;
      continue;
    } else if (st.icp !== p.id && p.hand.length > 1 && (card(p, 'Y') || card(p, 'R')) && roll < 0.5) {
      const c = card(p, 'Y') || card(p, 'R'), n = G.cardKey(c) === 'Y' ? 2 : 3;
      const target = st.players[(st.cur + (st.dir || 1) + st.players.length) % st.players.length], before = target.hand.length;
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
      const handBefore = [...p.hand].sort().join(), tableBefore = JSON.stringify(st.table);
      G.play(st, p, c, now);
      expectFail(() => G.giveUp(st, p, now)); // no passing after playing a card
      // intercept after the card: the card goes back and the table is restored
      const thief2 = st.players.find(x => x.id !== p.id && x.hand.length > 1 && card(x, 'I'));
      if (thief2 && Math.random() < 0.5) {
        G.play(st, thief2, card(thief2, 'I'), now);
        if ([...p.hand].sort().join() !== handBefore) throw new Error('card not returned on intercept');
        if (JSON.stringify(st.table) !== tableBefore) throw new Error('table not restored on intercept');
        const normal = thief2.hand.some(c => G.cardCat(c) !== 'pow');
        if (st.players[st.cur].id !== thief2.id || st.phase !== (normal ? 'play' : 'answer')) throw new Error('late intercept failed');
        if (!normal) rule(st, 'right', now);
        stats.takeBack = (stats.takeBack || 0) + 1;
        check(st, 'take back'); continue;
      }
      // wrong-play attempts must be rejected
      try { G.play(st, p, p.hand[0] || c, now); throw new Error('double play allowed'); } catch (e) { if (!(e instanceof G.GameError)) throw e; }
      expectFail(() => G.vote(st, p, 'right', now)); // no voting on your own answer
      if (Math.random() < 0.2) { // timer runs out after the card: waits for the votes
        now = st.deadline + 1; G.tick(st, now);
        if (st.phase !== 'judge') throw new Error('expected judge phase');
        if (G.tick(st, now + 999999)) throw new Error('judge phase timed out');
      }
      const v = f && Math.random() < 0.8 ? 'right' : 'wrong';
      const icp = st.icp === p.id, before = p.hand.length;
      rule(st, v, now); stats[v === 'right' ? 'correct' : 'wrong']++;
      if (st.phase !== 'over' && v === 'wrong' && p.hand.length !== before + (icp ? 3 : 2)) throw new Error('wrong draw');
    }
    if (g % 10 === 0 && turns === 15 && st.players.length > 2 && st.phase !== 'over') {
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
  // points: places follow cards left, ties share, points match the table, totals add up
  const res = st.result;
  if (!res || res.length !== st.players.length || res[0].pid !== st.winnerId || res[0].points !== 10) throw new Error('bad result');
  for (const r of res) {
    if (r.points !== (G.PLACE_POINTS[r.place - 1] ?? 0)) throw new Error('points do not match place');
    for (const o of res) if (o.pid !== st.winnerId && r.pid !== st.winnerId && (o.cards < r.cards) !== (o.place < r.place)) throw new Error('place order wrong');
  }
  const hostP = st.players.find(p => p.id === st.hostId);
  const before = Object.fromEntries(G.leaderboard(st).map(r => [r.pid, r.points]));
  // next game keeps seats and points, and starts straight away
  G.nextGame(st, hostP, now);
  if (st.phase !== 'play' || st.result !== null) throw new Error('next game did not start');
  for (const r of G.leaderboard(st)) if (r.points !== before[r.pid]) throw new Error('points lost on next game');
  while (st.phase !== 'over') { now += 1000; const p = st.players[st.cur]; if (st.phase === 'play') G.giveUp(st, p, now); }
  if (st.gamesPlayed !== 2) throw new Error('games not counted');
  const total = G.leaderboard(st).reduce((a, r) => a + r.points, 0);
  const expect = Object.values(before).reduce((a, b) => a + b, 0) + st.result.reduce((a, r) => a + r.points, 0);
  if (total !== expect) throw new Error('leaderboard totals wrong');
  expectFail(() => G.endSession(st, st.players.find(p => p.id !== st.hostId)));
  G.endSession(st, hostP);
  if (st.phase !== 'final') throw new Error('session did not end');
  expectFail(() => G.nextGame(st, hostP, now));
  G.newSession(st, hostP);
  if (st.phase !== 'lobby' || st.gamesPlayed !== 0 || G.leaderboard(st).length || st.players.some(p => p.seat == null)) throw new Error('new session failed');
  games++; turnsTotal += turns;
}
console.log(`OK: ${games} games, avg ${Math.round(turnsTotal / games)} turns`, stats);
console.log('players', G.PLAYERS.length, 'deck', total, 'starter seat counts', starters);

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

{ // intercept is still open after the timer, until the vote is decided
  const { st, player: h } = G.newGame('LATE1', 'H', 2);
  const a = G.join(st, 'A');
  [h, a].forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
  G.start(st, h, 0);
  const cur = st.players[st.cur], other = st.players.find(p => p !== cur);
  other.hand[0] = 'pow.I.9';
  const table = JSON.stringify(st.table), card = cur.hand.find(c => G.cardCat(c) !== 'pow');
  G.play(st, cur, card, 0);
  G.tick(st, st.deadline + 1);
  G.play(st, other, 'pow.I.9', 0);
  if (st.phase !== 'play' || st.players[st.cur] !== other || !cur.hand.includes(card) || JSON.stringify(st.table) !== table) throw new Error('intercept after time-up');
  console.log('late intercept OK');
}

{ // winning with a power card as the last card
  const setup = card => {
    const { st, player: h } = G.newGame('LAST1', 'H', 3);
    const a = G.join(st, 'A'), b = G.join(st, 'B');
    [h, a, b].forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
    G.start(st, h, 0);
    st.cur = 0; a.hand = [card];
    return { st, h, a, b };
  };
  for (const [card, n] of [['pow.Y.9', 2], ['pow.R.9', 3]]) {
    const { st, a, b } = setup(card); st.cur = 1;
    G.play(st, a, card, 0);
    if (st.phase !== 'over' || st.winnerId !== a.id || b.hand.length !== 7 + n) throw new Error('last card ' + card);
  }
  for (const [verdict, drawn] of [['right', 0], ['wrong', 3], ['timeout', 3]]) {
    const { st, h, a } = setup('pow.I.9');
    const table = JSON.stringify(st.table), card = h.hand.find(c => G.cardCat(c) !== 'pow');
    G.play(st, h, card, 0);
    G.play(st, a, 'pow.I.9', 0);
    if (st.phase !== 'answer' || st.players[st.cur] !== a || !h.hand.includes(card) || JSON.stringify(st.table) !== table) throw new Error('last intercept');
    if (verdict === 'timeout') G.tick(st, st.deadline + 1);
    rule(st, verdict === 'timeout' ? 'wrong' : verdict, 0);
    if (verdict === 'right' ? st.winnerId !== a.id : st.phase !== 'play' || a.hand.length !== drawn || st.players[st.cur].name !== 'B' || st.lastIcp) throw new Error('last intercept ' + verdict);
  }
  { // intercepted back: the last Intercept returns to its owner
    const { st, h, a } = setup('pow.I.9'); h.hand[0] = 'pow.I.8';
    G.play(st, a, 'pow.I.9', 0); G.play(st, h, 'pow.I.8', 0);
    if (a.hand.join() !== 'pow.I.9' || st.players[st.cur] !== h || st.lastIcp) throw new Error('counter intercept');
  }
  console.log('power-card wins OK');
}

{ // after an Intercept: no power cards, a right answer carries on, any miss draws 3
  for (const how of ['right', 'wrong', 'pass', 'timeout', 'bare-right', 'bare-wrong']) {
    const { st, player: h } = G.newGame('ICPT1', 'H', 3);
    const a = G.join(st, 'A'), b = G.join(st, 'B');
    [h, a, b].forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
    G.start(st, h, 0);
    const bare = how.startsWith('bare');
    st.cur = 0; a.hand = ['pow.I.9', 'pow.Y.9', ...(bare ? [] : a.hand.filter(c => G.cardCat(c) !== 'pow').slice(0, 2))];
    G.play(st, a, 'pow.I.9', 0);
    if (st.phase !== (bare ? 'answer' : 'play')) throw new Error('icp phase ' + how);
    expectFail(() => G.play(st, a, 'pow.Y.9', 0));
    let before;
    if (how === 'pass') { before = a.hand.length; G.giveUp(st, a, 0); }
    else if (how === 'timeout') { before = a.hand.length; G.tick(st, st.deadline + 1); }
    else { if (!bare) G.play(st, a, a.hand.find(c => G.cardCat(c) !== 'pow'), 0); before = a.hand.length; rule(st, how.replace('bare-', ''), 0); }
    const drawn = how.endsWith('right') ? 0 : 3;
    if (st.phase !== 'play' || st.players[st.cur] !== b || st.icp || a.hand.length !== before + drawn) throw new Error('icp ' + how);
  }
  console.log('intercept rules OK');
}

{ // ties share the better place
  const { st, player: h } = G.newGame('TIES1', 'H', 4);
  const ps = [h, G.join(st, 'A'), G.join(st, 'B'), G.join(st, 'C')];
  ps.forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
  G.start(st, h, 0);
  ps[0].hand = []; ps[1].hand = ['x', 'y']; ps[2].hand = ['x', 'y']; ps[3].hand = ['x', 'y', 'z'];
  st.cur = 0; st.phase = 'answer';
  rule(st, 'right', 0);
  const pts = Object.fromEntries(st.result.map(r => [r.name, [r.place, r.points]]));
  if (JSON.stringify(pts) !== JSON.stringify({ H: [1, 10], A: [2, 7], B: [2, 7], C: [4, 3] })) throw new Error('tie scoring ' + JSON.stringify(pts));
  console.log('tie scoring OK', pts);
}

{ // voting: majority decides, a tie clears the votes, one voter leaving can settle it
  const setup = n => {
    const { st, player: h } = G.newGame('VOTE1', 'H', n);
    const ps = [h]; for (let i = 1; i < n; i++) ps.push(G.join(st, 'P' + i));
    ps.forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
    G.start(st, h, 0); st.cur = 0;
    G.play(st, h, h.hand.find(c => G.cardCat(c) !== 'pow') || (h.hand[0] = 'nat.ARG.9'), 0);
    return { st, ps };
  };
  { const { st, ps: [h, a, b, c] } = setup(4); const n = h.hand.length;
    G.vote(st, a, 'wrong', 0); G.vote(st, b, 'right', 0);
    if (st.phase !== 'answer') throw new Error('decided without a majority');
    G.vote(st, c, 'wrong', 0);
    if (st.phase !== 'play' || st.cur !== 1 || h.hand.length !== n + 2 || Object.keys(st.votes).length) throw new Error('2 of 3 wrong'); }
  { const { st, ps: [h, a, b] } = setup(3);
    G.vote(st, a, 'wrong', 0); G.vote(st, b, 'right', 0);
    if (st.phase !== 'answer' || st.cur !== 0 || Object.keys(st.votes).length || st.event.kind !== 'tie') throw new Error('tie should clear votes');
    G.vote(st, a, 'right', 0); G.vote(st, b, 'right', 0);
    if (st.cur !== 1) throw new Error('revote after tie'); }
  { const { st, ps: [h, a, b, c] } = setup(4);
    G.vote(st, a, 'right', 0); G.leave(st, c, 0); G.vote(st, b, 'right', 0);
    if (st.cur !== 1) throw new Error('vote after leave');
    const t = setup(4); G.vote(t.st, t.ps[1], 'right', 0); G.vote(t.st, t.ps[2], 'right', 0);
    if (t.st.cur !== 1) throw new Error('majority of 3'); }
  { const { st, ps: [h, a, b] } = setup(3);
    G.vote(st, a, 'right', 0); G.leave(st, b, 0); // the only voter left has already voted
    if (st.phase !== 'play' || st.cur !== 1) throw new Error('leave should settle the vote'); }
  console.log('voting OK');

  // pause: clock frozen, nothing moves, anyone resumes with the same time left
  const { st: s, ps: [h, a, b] } = setup(3);
  G.setPaused(s, b, true, 5000);
  if (G.tick(s, 1e9) || G.viewFor(s, a.id, 1e9).remainingMs !== 40000) throw new Error('clock not frozen');
  expectFail(() => G.vote(s, a, 'right', 6000));
  G.setPaused(s, a, false, 100000);
  if (s.deadline !== 140000 || s.paused) throw new Error('resume');
  G.setPaused(s, h, true, 100000); G.leave(s, h, 100000); // the current player leaves during a pause
  if (s.deadline !== null || !s.paused || G.tick(s, 1e9)) throw new Error('pause lost on leave');
  expectFail(() => G.giveUp(s, s.players[s.cur], 100000));
  console.log('pause OK');
}

{ // undo: needs more than half of all players, restores cards, table and turn
  const setup = n => {
    const { st, player: h } = G.newGame('UNDO1', 'H', n);
    const ps = [h]; for (let i = 1; i < n; i++) ps.push(G.join(st, 'P' + i));
    ps.forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
    G.start(st, h, 0); st.cur = 0;
    if (G.cardCat(h.hand[0]) === 'pow') h.hand[0] = 'nat.ARG.9';
    return { st, ps };
  };
  const snap = st => JSON.stringify([st.cur, st.phase, st.table, st.deck, st.discard, st.players.map(p => p.hand)]);
  const { st, ps: [h, a, b, c] } = setup(4);
  expectFail(() => G.askUndo(st, a, 0)); // nothing to undo yet
  const s0 = snap(st);
  G.play(st, h, h.hand[0], 0);
  const s1 = snap(st);
  G.vote(st, a, 'wrong', 0); G.vote(st, b, 'wrong', 0); // misclick: h draws 2, turn moves on
  G.askUndo(st, c, 1000);
  expectFail(() => G.setPaused(st, a, false, 1000));
  expectFail(() => G.play(st, a, a.hand[0], 1000));
  G.voteUndo(st, a, true, 1000);
  if (!st.undoAsk) throw new Error('2 of 4 must not be enough');
  G.voteUndo(st, b, true, 1000);
  if (st.undoAsk || st.paused || snap(st) !== s1 || Object.keys(st.votes).length) throw new Error('undo of the vote');
  G.askUndo(st, a, 2000); G.voteUndo(st, b, true, 2000); G.voteUndo(st, c, true, 2000);
  if (snap(st) !== s0) throw new Error('undo of the card');
  // rejected: clock carries on where it was
  G.play(st, h, h.hand[0], 2000);
  const s2 = snap(st), deadline = st.deadline;
  G.askUndo(st, a, 3000); G.voteUndo(st, b, false, 3000);
  if (!st.undoAsk) throw new Error('rejected too early');
  G.voteUndo(st, c, false, 4000);
  if (st.undoAsk || st.paused || snap(st) !== s2 || st.deadline !== deadline + 1000) throw new Error('reject');
  G.askUndo(st, a, 5000); G.voteUndo(st, a, false, 5000); // asker cancels
  if (st.undoAsk) throw new Error('cancel');
  // pass, yellow card and intercept can all be undone
  for (const move of ['pass', 'pow.Y.9', 'pow.I.9']) {
    const t = setup(3), [x, y] = t.ps;
    if (move === 'pow.I.9') y.hand[0] = move; else if (move !== 'pass') x.hand[1] = move;
    const before = snap(t.st);
    if (move === 'pass') G.giveUp(t.st, x, 0); else G.play(t.st, move === 'pow.I.9' ? y : x, move, 0);
    G.askUndo(t.st, x, 0); G.voteUndo(t.st, y, true, 0);
    if (snap(t.st) !== before || t.st.icp) throw new Error('undo ' + move);
  }
  { const t = setup(4); G.play(t.st, t.ps[0], t.ps[0].hand[0], 0); G.askUndo(t.st, t.ps[1], 0); G.leave(t.st, t.ps[3], 0);
    if (t.st.undoAsk || t.st.paused || t.st.undo.length) throw new Error('leave during undo'); }
  console.log('undo OK');
}

{ // streaks, awards and shirts
  const { st, player: h } = G.newGame('FUN01', 'H', 2);
  const a = G.join(st, 'A');
  [h, a].forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
  G.setKit(st, a, 4, 23);
  expectFail(() => G.setKit(st, a, 99, 5)); expectFail(() => G.setKit(st, a, 1, 100));
  G.start(st, h, 0); st.cur = 0;
  expectFail(() => G.setKit(st, a, 1, 5));
  const turn = (v) => {
    const p = st.players[st.cur], o = st.players.find(x => x !== p);
    if (!p.hand.some(c => G.cardCat(c) !== 'pow')) p.hand.push('nat.ARG.9');
    G.play(st, p, p.hand.find(c => G.cardCat(c) !== 'pow'), 0); G.vote(st, o, v, 0);
  };
  for (let i = 0; i < 3; i++) { turn('right'); turn('wrong'); }
  const view = () => G.viewFor(st, h.id, 0).players;
  if (view()[0].streak !== 3 || view()[1].streak !== 0 || view()[1].kit.n !== 23) throw new Error('streak');
  turn('wrong');
  if (view()[0].streak !== 0) throw new Error('streak not reset');
  G.askUndo(st, h, 0); G.voteUndo(st, a, true, 0);
  if (view()[0].streak !== 3) throw new Error('undo should restore the streak');
  st.players[st.cur].hand = []; // the card is already down: it was their last one
  G.vote(st, st.players.find(x => x !== st.players[st.cur]), 'right', 0);
  const names = Object.fromEntries(st.awards.map(x => [x.title, x.names.join()]));
  if (st.phase !== 'over' || names['Top Scorer'] !== 'H' || names['Biggest Bluffer'] !== 'A' || names['Most Intercepts']) throw new Error('awards ' + JSON.stringify(names));
  console.log('streaks, awards, shirts OK');
}

{ // season table: adds up across rooms, matched by name
  let season = G.addToSeason(null, [{ name: 'Wiza', place: 1, points: 10 }, { name: 'li', place: 2, points: 7 }]);
  season = G.addToSeason(JSON.parse(JSON.stringify(season)), [{ name: 'Li', place: 1, points: 10 }, { name: 'wiza', place: 2, points: 7 }, { name: '__proto__', place: 3, points: 5 }]);
  const t = G.seasonTable(season);
  if (t.games !== 2 || t.rows.length !== 3 || t.rows[0].points !== 17 || t.rows[1].points !== 17 || t.rows[0].wins !== 1 || t.rows[0].rank !== 1 || t.rows[1].rank !== 1 || t.rows[2].games !== 1) throw new Error('season ' + JSON.stringify(t));
  if (G.seasonTable(null).rows.length) throw new Error('empty season');
  const before = G.seasonTable(season).rows.map(r => r.name.toLowerCase());
  const moved = G.seasonTable(G.renameInSeason(season, 'LI', 'za3fran')); // new name: the row is renamed
  if (moved.rows.length !== before.length || moved.rows.find(r => r.name === 'za3fran')?.points !== 17 || moved.rows.some(r => r.name.toLowerCase() === 'li') || moved.games !== 2) throw new Error('rename ' + JSON.stringify(moved));
  const merged = G.seasonTable(G.renameInSeason(season, 'li', 'Wiza')); // existing name: the two add up
  const w = merged.rows.find(r => r.name === 'Wiza');
  if (merged.rows.length !== before.length - 1 || w?.points !== 34 || w.wins !== 2 || w.games !== 4) throw new Error('merge ' + JSON.stringify(merged));
  if (G.renameInSeason(season, 'nobody', 'x') !== season || G.renameInSeason(season, 'li', '  ') !== season) throw new Error('rename no-op');
  console.log('season table OK');
}

{ // Switch Play and Extra Time
  const setup = n => {
    const { st, player: h } = G.newGame('NEW01', 'H', n);
    const ps = [h]; for (let i = 1; i < n; i++) ps.push(G.join(st, 'P' + i));
    ps.forEach((p, i) => { G.sit(st, p, i); G.setReady(st, p, true); });
    G.start(st, h, 0);
    return { st, ps };
  };
  const power = G.DECK.filter(([c]) => c === 'pow').reduce((s, [, , n]) => s + n, 0);
  if (power !== 27 || total !== 160) throw new Error('deck counts ' + power + '/' + total);

  { // Switch Play: direction flips, the next turn is on the other side, Yellow follows the new direction
    const { st, ps } = setup(4); st.cur = 2; ps[2].hand = ['pow.S.1', 'pow.S.2', 'nat.ARG.9'];
    if (G.viewFor(st, ps[0].id, 0).dir !== 1) throw new Error('starts clockwise');
    ps[1].hand = ['pow.S.8', 'nat.ARG.8'];
    expectFail(() => G.play(st, ps[1], 'pow.S.8', 0)); // not their turn
    G.play(st, ps[2], 'pow.S.1', 0);
    if (st.dir !== -1 || st.cur !== 1 || st.phase !== 'play' || st.power.card !== 'pow.S.1' || ps[2].hand.length !== 2) throw new Error('switch play');
    ps[1].hand = ['pow.Y.1', 'nat.ARG.9']; const n0 = ps[0].hand.length;
    G.play(st, ps[1], 'pow.Y.1', 0);
    if (ps[0].hand.length !== n0 + 2 || st.cur !== 0) throw new Error('yellow should hit the next player the new way');
    G.giveUp(st, ps[0], 0);
    if (st.cur !== 3) throw new Error('going round the other way wraps to the last seat');
    ps[3].hand = ['pow.S.3', 'nat.ARG.9']; G.play(st, ps[3], 'pow.S.3', 0);
    if (st.dir !== 1 || st.cur !== 0) throw new Error('switching back');
  }
  { // Switch Play can win as the last card, and undo brings the direction back
    const { st, ps } = setup(3); st.cur = 1; ps[1].hand = ['pow.S.1', 'nat.ARG.9'];
    G.play(st, ps[1], 'pow.S.1', 0);
    G.askUndo(st, ps[0], 0); G.voteUndo(st, ps[2], true, 0);
    if (st.dir !== 1 || st.cur !== 1 || !ps[1].hand.includes('pow.S.1')) throw new Error('undo switch');
    ps[1].hand = ['pow.S.1']; G.play(st, ps[1], 'pow.S.1', 0);
    if (st.phase !== 'over' || st.winnerId !== ps[1].id) throw new Error('win with switch play');
  }
  { // someone leaves while play is going anticlockwise: the turn goes to the right neighbour
    for (const [dir, expected] of [[1, 'P3'], [-1, 'P1']]) {
      const { st, ps } = setup(4); st.cur = 2; st.dir = dir;
      G.leave(st, ps[2], 0);
      if (st.players[st.cur].name !== expected) throw new Error('leave going ' + dir + ' -> ' + st.players[st.cur].name);
    }
  }
  { // Extra Time: +15 s before your card, once a turn, never after the card or on an Intercept turn, last card draws 1
    const { st, ps } = setup(3); st.cur = 0; ps[0].hand = ['pow.X.1', 'pow.X.2', 'nat.ARG.9']; ps[1].hand = ['pow.X.3', 'nat.ARG.8'];
    expectFail(() => G.play(st, ps[1], 'pow.X.3', 0)); // not their turn
    const d0 = st.deadline;
    G.play(st, ps[0], 'pow.X.1', 1000);
    const v = G.viewFor(st, ps[0].id, 1000);
    if (st.deadline !== d0 + 15000 || st.phase !== 'play' || st.cur !== 0 || ps[0].hand.length !== 2 || v.totalMs !== st.settings.turnSecs * 1000 + 15000 || !v.extraUsed) throw new Error('extra time');
    expectFail(() => G.play(st, ps[0], 'pow.X.2', 1000)); // once per turn
    G.play(st, ps[0], 'nat.ARG.9', 1000);
    expectFail(() => G.play(st, ps[0], 'pow.X.2', 1000)); // not after the card
    const t = setup(3); t.st.cur = 1; t.ps[1].hand = ['pow.X.3', 'nat.ARG.8'];
    G.play(t.st, t.ps[1], 'nat.ARG.8', 0);
    expectFail(() => G.play(t.st, t.ps[1], 'pow.X.3', 0)); // card already played
    const u = setup(3); u.st.cur = 1; u.st.icp = u.ps[1].id; u.ps[1].hand = ['pow.X.3', 'nat.ARG.8'];
    expectFail(() => G.play(u.st, u.ps[1], 'pow.X.3', 0)); // no power cards after an Intercept
    // last card: it wins, like a Yellow or Red Card
    const w = setup(3); w.st.cur = 1; w.ps[1].hand = ['pow.X.3'];
    G.play(w.st, w.ps[1], 'pow.X.3', 0);
    if (w.st.phase !== 'over' || w.st.winnerId !== w.ps[1].id || w.ps[1].hand.length !== 0) throw new Error('extra time as the last card');
    // undo gives the clock back too
    const z = setup(3); z.st.cur = 0; z.ps[0].hand = ['pow.X.1', 'nat.ARG.9', 'nat.ARG.8'];
    G.play(z.st, z.ps[0], 'pow.X.1', 0); G.play(z.st, z.ps[0], 'nat.ARG.9', 0);
    G.askUndo(z.st, z.ps[1], 0); G.voteUndo(z.st, z.ps[2], true, 0);
    if (!z.st.extraUsed || z.st.phase !== 'play' || z.st.deadline !== 60000) throw new Error('undo keeps the extra time: ' + z.st.deadline);
  }
  { // Intercept as the last card on your own turn: answer the table; right wins, wrong draws 3
    const { st, ps } = setup(3); st.cur = 1; ps[1].hand = ['pow.I.1', 'nat.ARG.8']; ps[2].hand = ['pow.I.2'];
    expectFail(() => G.play(st, ps[1], 'pow.I.1', 0)); // two cards: Intercept is for someone else's turn
    const a = setup(3); a.st.cur = 1; a.ps[1].hand = ['pow.I.1']; a.ps[0].hand = ['nat.ARG.9', 'nat.ARG.7'];
    G.play(a.st, a.ps[1], 'pow.I.1', 0);
    if (a.st.phase !== 'answer' || a.st.cur !== 1 || a.st.icp !== a.ps[1].id || a.ps[1].hand.length !== 0) throw new Error('own-turn intercept');
    expectFail(() => G.play(a.st, a.ps[0], 'nat.ARG.9', 0)); // others can't play a normal card
    const b = setup(3); b.st.cur = 1; b.ps[1].hand = ['pow.I.1'];
    G.play(b.st, b.ps[1], 'pow.I.1', 0); G.tick(b.st, b.st.deadline + 1); G.vote(b.st, b.ps[0], 'wrong', 0); G.vote(b.st, b.ps[2], 'wrong', 0); // no answer: the others vote it wrong
    if (b.ps[1].hand.length !== 3 || b.st.cur !== 2) throw new Error('own-turn intercept miss draws 3: ' + b.ps[1].hand.length + ' cur ' + b.st.cur);
  }
  console.log('switch play + extra time OK');
}
