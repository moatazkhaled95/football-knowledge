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
  expectFail(() => G.judge(st, host, starter.id, 'right', now)); // no card played yet
  let turns = 0;
  while (st.phase !== 'over' && turns < 3000) {
    turns++; now += 1000;
    const p = st.players.find(x => x.id === st.players[st.cur].id);
    const roll = Math.random();
    const interceptor = st.players.find(x => x.id !== p.id && x.hand.length > 1 && x.hand.some(c => c === c && G.cardCat(c) === 'pow' && G.cardKey(c) === 'I'));
    const card = (pl, k) => pl.hand.find(c => G.cardCat(c) === 'pow' && G.cardKey(c) === k);
    // power cards that must be refused
    if (card(p, 'I')) expectFail(() => G.play(st, p, card(p, 'I'), now)); // own turn
    const other = st.players.find(x => x.id !== p.id);
    if (card(other, 'Y') && other.hand.length > 1) expectFail(() => G.play(st, other, card(other, 'Y'), now)); // not their turn
    if (interceptor && roll < 0.15) {
      G.play(st, interceptor, card(interceptor, 'I'), now);
      const normal = interceptor.hand.some(c => G.cardCat(c) !== 'pow');
      if (st.players[st.cur].id !== interceptor.id || st.phase !== (normal ? 'play' : 'answer')) throw new Error('intercept failed');
      for (const c of interceptor.hand) if (G.cardCat(c) === 'pow') expectFail(() => G.play(st, interceptor, c, now));
      if (!normal) G.judge(st, st.players.find(x => x.id === st.hostId), interceptor.id, 'right', now);
      stats.intercept++;
    } else if (st.icp !== p.id && p.hand.length > 1 && (card(p, 'Y') || card(p, 'R')) && roll < 0.5) {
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
    else if (roll < 0.10 && st.icp !== p.id) { // host taps "No answer" before a card is played: draw 1, next player
      const hostP = st.players.find(x => x.id === st.hostId), n0 = p.hand.length, i0 = st.cur;
      expectFail(() => G.judge(st, hostP, p.id, 'right', now)); expectFail(() => G.judge(st, hostP, p.id, 'wrong', now));
      G.judge(st, hostP, p.id, 'none', now);
      if (st.phase !== 'over' && (p.hand.length !== n0 + 1 || st.cur === i0)) throw new Error('early no-answer failed');
      stats.timeout++;
    }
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
        if (!normal) G.judge(st, st.players.find(x => x.id === st.hostId), thief2.id, 'right', now);
        stats.takeBack = (stats.takeBack || 0) + 1;
        check(st, 'take back'); continue;
      }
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
        const icp = st.icp === p.id, before = p.hand.length, v = ['right', 'wrong', 'none'][Math.floor(Math.random() * 3)];
        G.judge(st, hostP, p.id, v, now);
        if (st.phase !== 'over' && v !== 'right' && p.hand.length !== before + (icp ? 3 : v === 'wrong' ? 2 : 1)) throw new Error('verdict draw wrong');
        stats[v === 'right' ? 'correct' : v === 'wrong' ? 'wrong' : 'timeout']++;
      } else if (f && Math.random() < 0.8) { G.judge(st, hostP, p.id, 'right', now); stats.correct++; }
      else {
        const icp = st.icp === p.id, before = p.hand.length;
        G.judge(st, hostP, p.id, 'wrong', now); stats.wrong++;
        if (st.phase !== 'over' && p.hand.length !== before + (icp ? 3 : 2)) throw new Error('wrong draw');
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

{ // intercept is still open after the timer, until the verdict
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
  for (const [verdict, drawn] of [['right', 0], ['wrong', 3], ['none', 3], ['timeout', 3]]) {
    const { st, h, a } = setup('pow.I.9');
    const table = JSON.stringify(st.table), card = h.hand.find(c => G.cardCat(c) !== 'pow');
    G.play(st, h, card, 0);
    G.play(st, a, 'pow.I.9', 0);
    if (st.phase !== 'answer' || st.players[st.cur] !== a || !h.hand.includes(card) || JSON.stringify(st.table) !== table) throw new Error('last intercept');
    if (verdict === 'timeout') G.tick(st, st.deadline + 1);
    G.judge(st, h, a.id, verdict === 'timeout' ? 'none' : verdict, 0);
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
  for (const how of ['right', 'wrong', 'none', 'pass', 'timeout', 'bare-right', 'bare-wrong']) {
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
    else if (how === 'none') { before = a.hand.length; G.judge(st, h, a.id, 'none', 0); }
    else { if (!bare) G.play(st, a, a.hand.find(c => G.cardCat(c) !== 'pow'), 0); before = a.hand.length; G.judge(st, h, a.id, how.replace('bare-', ''), 0); }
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
  G.judge(st, h, h.id, 'right', 0);
  const pts = Object.fromEntries(st.result.map(r => [r.name, [r.place, r.points]]));
  if (JSON.stringify(pts) !== JSON.stringify({ H: [1, 10], A: [2, 7], B: [2, 7], C: [4, 3] })) throw new Error('tie scoring ' + JSON.stringify(pts));
  console.log('tie scoring OK', pts);
}
