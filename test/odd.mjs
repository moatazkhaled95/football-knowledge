import * as O from '../docs/odd/oddcore.js';
import { QUESTIONS } from '../docs/odd/questions.js';
const expectFail = fn => { try { fn(); } catch (e) { if (e instanceof O.GameError) return; throw e; } throw new Error('illegal move was allowed'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + ': ' + JSON.stringify(a) + ' != ' + JSON.stringify(b)); };
const room = (n = 3, opts = {}) => {
  const { st, player } = O.newRoom('TESTX', 'Host', { rounds: 3, secs: 30, ...opts });
  const ps = [player]; for (let i = 1; i < n; i++) ps.push(O.join(st, 'P' + i));
  return { st, ps };
};
// everyone votes on every answer that nobody else gave, except their own (matching answers cancel without a vote)
const voteAll = (st, ps, now, v = 'yes') => { for (const p of ps) for (const pid of Object.keys(st.answers)) if (st.phase === 'sort' && pid !== p.id && O.isSolo(st, pid) && st.players.includes(p) && !(st.votes[pid] || {})[p.id]) O.vote(st, p, pid, v, now); };
{ // lobby rules
  const { st, ps } = room(2);
  expectFail(() => O.start(st, ps[1])); // only the creator starts
  const solo = O.newRoom('SOLO1', 'A'); expectFail(() => O.start(solo.st, solo.player)); // needs 2 players
  if (O.join(st, 'host').name === 'Host') throw new Error('duplicate names');
  O.start(st, ps[0], 0); expectFail(() => O.join(st, 'Late')); // started
}
{ // the matching: same answers cancel, different answers score, spelling and short names group together
  const { st, ps } = room(4); O.start(st, ps[0], 0);
  O.submit(st, ps[0], 'Messi', 1000); O.submit(st, ps[1], 'lionel messi', 1000); O.submit(st, ps[2], 'Cristiano Ronaldo', 1000);
  if (st.phase !== 'question') throw new Error('waits for everyone');
  O.submit(st, ps[3], '', 1000); // empty is not an answer
  O.tick(st, 31000);
  if (st.phase !== 'sort') throw new Error('time up -> sort');
  const v = O.viewFor(st, ps[0].id, 31000);
  eq(v.groups.length, 2, 'two groups'); eq(v.noAnswer, ['P3'], 'no answer');
  const g = v.groups.find(x => x.items.length === 2); if (!g || g.solo) throw new Error('messi group');
  eq([v.votesIn, v.votesNeeded], [0, 3], 'only Ronaldo needs votes (3 others); Messi and lionel messi cancel by themselves');
  expectFail(() => O.vote(st, ps[2], ps[0].id, 'yes', 32000)); // the matching answers need no vote
  const gv = v.groups.find(x => x.items.length === 2); if (gv.items.some(i => i.votable)) throw new Error('matching answers have no buttons');
  if (!v.groups.find(x => x.items.length === 1).items[0].votable) throw new Error('a lone answer has buttons');
  expectFail(() => O.vote(st, ps[0], ps[0].id, 'yes', 32000)); // not on your own answer
  expectFail(() => O.vote(st, ps[0], ps[1].id, 'maybe', 32000));
  voteAll(st, ps.slice(0, 2), 32000); if (st.phase !== 'sort') throw new Error('P3 has not voted yet');
  voteAll(st, ps, 32000);
  if (st.phase !== 'scored') throw new Error('last vote in -> scored');
  eq(ps.map(p => p.score), [0, 0, 1, 0], 'scores');
  O.tick(st, 32000 + O.SCORED_MS); if (st.phase !== 'question' || st.qi !== 1) throw new Error('auto next');
}
{ // rejecting answers that don't fit, taking votes back
  const { st, ps } = room(4); O.start(st, ps[0], 0);
  O.submit(st, ps[0], 'Barca', 0); O.submit(st, ps[1], 'Bayern', 0); O.submit(st, ps[2], 'Barcelona', 0); O.submit(st, ps[3], 'Pizza', 0);
  const v = O.viewFor(st, ps[0].id, 1);
  eq(v.groups.length, 3, 'barca/barcelona auto-grouped'); // Barca + Barcelona, Bayern, Pizza
  O.vote(st, ps[0], ps[1].id, 'yes', 1);
  expectFail(() => O.vote(st, ps[1], ps[0].id, 'yes', 1)); // Barca and Barcelona match: no vote
  O.vote(st, ps[0], ps[3].id, 'no', 1); if (O.rejected(st, ps[3].id)) throw new Error('1 of 3 others is not a majority');
  O.vote(st, ps[1], ps[3].id, 'no', 1); if (!O.rejected(st, ps[3].id)) throw new Error('2 of 3 others is a majority');
  O.vote(st, ps[1], ps[3].id, 'no', 1); if (O.rejected(st, ps[3].id)) throw new Error('same vote again takes it back');
  O.vote(st, ps[1], ps[3].id, 'no', 1); O.vote(st, ps[1], ps[3].id, 'yes', 1); if (O.rejected(st, ps[3].id)) throw new Error('changing ✗ to ✓');
  O.vote(st, ps[1], ps[3].id, 'no', 1);
  const mine = O.viewFor(st, ps[1].id, 1).groups.flatMap(g => g.items).find(i => i.pid === ps[3].id);
  if (mine.mine !== 'no' || mine.no !== 2 || mine.yes !== 0) throw new Error('vote counts in the view');
  voteAll(st, ps, 2);
  if (st.phase !== 'scored') throw new Error('everyone voted');
  eq(ps.map(p => p.score), [0, 1, 0, 0], 'Bayern alone scores, Barca pair cancels, Pizza thrown out');
  const f = room(3); O.start(f.st, f.ps[0], 0); O.submit(f.st, f.ps[0], 'a', 0); O.submit(f.st, f.ps[1], 'b', 0); O.tick(f.st, 31000);
  expectFail(() => O.force(f.st, f.ps[1], 2)); O.force(f.st, f.ps[0], 2);
  if (f.st.phase !== 'scored' || f.ps[0].score !== 1 || f.ps[1].score !== 1) throw new Error('the room creator can confirm for everyone');
}
{ // leaving mid-game, finishing, scores and ranks, playing again
  const { st, ps } = room(3); O.start(st, ps[0], 0);
  O.submit(st, ps[0], 'A', 0); O.submit(st, ps[1], 'B', 0);
  O.leave(st, ps[2], 0); if (st.phase !== 'sort') throw new Error('the rest had answered: moves on');
  voteAll(st, ps.slice(0, 2), 1);
  eq(ps.slice(0, 2).map(p => p.score), [1, 1], 'two different answers');
  for (let r = 1; r < 3; r++) { O.next(st, ps[0], 2); O.submit(st, ps[0], 'X', 3); O.submit(st, ps[1], 'X', 3); voteAll(st, ps.slice(0, 2), 3); }
  O.next(st, ps[0], 4);
  if (st.phase !== 'over' || st.final[0].place !== 1 || st.final.length !== 2 || st.final[1].place !== 1) throw new Error('tie at the end');
  O.again(st, ps[0]); if (st.phase !== 'lobby') throw new Error('again');
  O.start(st, ps[0], 5); if (ps[0].score !== 0 || st.used.length !== 6) throw new Error('new game: fresh scores, new questions');
  O.leave(st, ps[1], 6); if (st.phase !== 'over') throw new Error('one player left');
}
{ // a voter leaving can complete the vote; offline players are not waited for
  const { st, ps } = room(3); O.start(st, ps[0], 0);
  O.submit(st, ps[0], 'a', 0); O.submit(st, ps[1], 'b', 0); O.submit(st, ps[2], 'c', 0);
  voteAll(st, ps.slice(0, 2), 1); if (st.phase !== 'sort') throw new Error('P2 has not voted');
  O.leave(st, ps[2], 2); if (st.phase !== 'scored') throw new Error('the last voter left: the vote is complete');
  const off = room(3); O.start(off.st, off.ps[0], 0); O.submit(off.st, off.ps[0], 'a', 0); O.submit(off.st, off.ps[1], 'b', 0);
  off.ps[2].online = false; O.refresh(off.st, 1); if (off.st.phase !== 'sort') throw new Error('refresh after someone drops');
  voteAll(off.st, off.ps.slice(0, 1), 2); off.ps[1].online = false; O.refresh(off.st, 2); if (off.st.phase !== 'scored') throw new Error('refresh in sorting');
  const solo = room(3); O.start(solo.st, solo.ps[0], 0); solo.ps[1].online = false; solo.ps[2].online = false; O.submit(solo.st, solo.ps[0], 'a', 0);
  if (solo.st.phase !== 'scored') throw new Error('nobody else to vote');
  const n = room(2); O.start(n.st, n.ps[0], 0); O.tick(n.st, 31000); if (n.st.phase !== 'scored') throw new Error('nobody answered');
  const h = room(3); O.leave(h.st, h.ps[0]); if (h.st.hostId !== h.ps[1].id) throw new Error('host passes on');
}
{ // pause: the clock stops, nothing can be played, anyone can resume, and it carries on where it was
  const { st, ps } = room(3); O.start(st, ps[0], 0);
  expectFail(() => O.setPaused(O.newRoom('LOBBY', 'A').st, ps[0], true, 0)); // nothing to pause in the lobby
  O.setPaused(st, ps[1], true, 10000); // 20 s left
  if (st.deadline !== null || !st.paused || O.viewFor(st, ps[0].id, 99999).remainingMs !== 20000 || O.viewFor(st, ps[0].id, 99999).paused.by !== 'P1') throw new Error('pause');
  expectFail(() => O.submit(st, ps[0], 'Messi', 20000));
  if (O.tick(st, 999999)) throw new Error('paused clock must not run');
  O.setPaused(st, ps[2], false, 50000);
  if (st.deadline !== 70000 || st.paused) throw new Error('resume: ' + st.deadline);
  O.submit(st, ps[0], 'a', 50000); O.submit(st, ps[1], 'b', 50000); O.submit(st, ps[2], 'c', 50000);
  O.setPaused(st, ps[0], true, 51000); expectFail(() => O.vote(st, ps[0], ps[1].id, 'yes', 51000)); expectFail(() => O.force(st, ps[0], 51000));
  O.setPaused(st, ps[0], false, 52000); O.setPaused(st, ps[0], false, 52000); // resuming twice is harmless
  O.force(st, ps[0], 53000); O.setPaused(st, ps[1], true, 54000); expectFail(() => O.next(st, ps[0], 54000));
  O.setPaused(st, ps[1], false, 56000); if (st.deadline !== 53000 + O.SCORED_MS + 2000) throw new Error('scored clock after pause: ' + st.deadline);
  O.setPaused(st, ps[1], true, 56000); O.leave(st, ps[2], 56000); O.setPaused(st, ps[0], false, 57000); // someone leaves while paused
  if (st.paused) throw new Error('resume after leaving');
}
{ // random games finish and keep the rules
  for (let g = 0; g < 200; g++) {
    const { st, ps } = room(2 + (g % 5), { rounds: 4 }); O.start(st, ps[0], 0); let now = 0, guard = 0;
    while (st.phase !== 'over' && guard++ < 500) {
      now += 1000;
      if (st.phase === 'question') { for (const p of ps) if (st.phase === 'question' && st.players.includes(p) && Math.random() < 0.8) O.submit(st, p, ['Messi', 'Ronaldo', 'Pele', 'Xavi', 'Neymar'][Math.floor(Math.random() * 5)], now); if (st.phase === 'question' && Math.random() < 0.5) O.tick(st, st.deadline + 1); }
      else if (st.phase === 'sort') {
        for (const p of st.players) for (const pid of Object.keys(st.answers)) if (st.phase === 'sort' && pid !== p.id && O.isSolo(st, pid) && Math.random() < 0.7) O.vote(st, p, pid, Math.random() < 0.3 ? 'no' : 'yes', now);
        if (st.phase === 'sort' && Math.random() < 0.5) O.force(st, st.players.find(x => x.id === st.hostId), now);
      }
      else if (st.phase === 'scored') O.tick(st, st.deadline + 1);
      const v = O.viewFor(st, st.players[0].id, now); if (JSON.stringify(v).includes(st.players[0].token)) throw new Error('token leaked');
    }
    if (st.phase !== 'over') throw new Error('game did not finish');
    const total = st.players.reduce((s, p) => s + p.score, 0); if (total > st.rounds * st.players.length) throw new Error('too many points');
  }
}
{ // each game mixes the levels and goes from easy to hard; questions don't repeat inside a room
  const { st, ps } = room(2, { rounds: 10 }); const seen = new Set();
  for (let g = 0; g < 6; g++) {
    O.start(st, ps[0], 0);
    const levels = st.order.map(i => QUESTIONS[i].d);
    eq(levels, ['easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'medium', 'medium', 'hard', 'hard'], 'levels of a game');
    if (O.viewFor(st, ps[0].id, 0).level !== 'easy') throw new Error('view shows the level');
    if (g < 3) for (const i of st.order) { if (seen.has(i)) throw new Error('repeated question'); seen.add(i); }
    st.phase = 'lobby';
  }
  const lv = d => QUESTIONS.filter(x => x.d === d).length;
  if (lv('easy') < 15 || lv('medium') < 20 || lv('hard') < 12) throw new Error('not enough questions per level');
}
{ // room leaderboard and season table: ranked by total points, wins break ties, kept across Play again
  const { st, ps } = room(3, { rounds: 1 });
  const play = answers => {
    O.start(st, ps[0], 0);
    ps.forEach((p, i) => O.submit(st, p, answers[i], 0)); // all answered -> sort
    voteAll(st, ps, 1); if (st.phase === 'sort') O.force(st, ps[0], 1);
    O.next(st, ps[0], 2);
    if (st.phase !== 'over') throw new Error('one round -> over');
    O.again(st, ps[0]);
  };
  play(['Messi', 'Pele', 'Pele']); // Host 1 point
  let b = O.leaderboard(st);
  eq(b.map(r => [r.name, r.points, r.wins, r.rank]), [['Host', 1, 1, 1], ['P1', 0, 0, 2], ['P2', 0, 0, 2]], 'after game 1');
  if (!st.seasonPending) throw new Error('season is waiting to be added');
  play(['Xavi', 'Xavi', 'Kaka']); // P2 1 point
  b = O.leaderboard(st);
  eq(b.map(r => [r.name, r.points, r.wins, r.rank]), [['Host', 1, 1, 1], ['P2', 1, 1, 1], ['P1', 0, 0, 3]], 'tie on points and wins shares the rank');
  eq(O.viewFor(st, ps[0].id).board.length, 3, 'the board is in the view');
  const fin = [{ name: 'Host', score: 2, place: 1 }, { name: 'Ana', score: 1, place: 2 }];
  let season = O.addToSeason(null, fin);
  season = O.addToSeason(season, [{ name: 'host', score: 0, place: 2 }, { name: 'Ana', score: 5, place: 1 }, { name: 'Zed', score: 0, place: 3 }]);
  let t = O.seasonTable(season);
  eq([t.games, t.rows.map(r => [r.name, r.points, r.wins, r.games, r.rank])], [2, [['Ana', 6, 1, 2, 1], ['host', 2, 1, 2, 2], ['Zed', 0, 0, 1, 3]]], 'season table');
  // a tie on points is broken by wins
  t = O.seasonTable(O.addToSeason(O.addToSeason(null, [{ name: 'A', score: 3, place: 1 }, { name: 'B', score: 1, place: 2 }]), [{ name: 'A', score: 0, place: 2 }, { name: 'B', score: 2, place: 1 }]));
  eq(t.rows.map(r => [r.name, r.points, r.wins, r.rank]), [['A', 3, 1, 1], ['B', 3, 1, 1]], 'equal points and wins tie');
  season = O.renameInSeason(season, 'Zed', 'Ana');
  t = O.seasonTable(season); eq(t.rows.map(r => [r.name, r.points, r.games]), [['Ana', 6, 3], ['host', 2, 2]], 'rename merges into an existing name');
  season = O.renameInSeason(season, 'Host', 'Hosty'); eq(O.seasonTable(season).rows.map(r => r.name), ['Ana', 'Hosty'], 'rename');
}
{ // shirts: default colour and number, changed in the lobby only
  const { st, ps } = room(3);
  eq(ps.map(p => p.kit.c), [0, 1, 2], 'default colours differ');
  O.setKit(st, ps[1], 5, 99); eq(ps[1].kit, { c: 5, n: 99 }, 'picked shirt');
  eq(O.viewFor(st, ps[0].id).players[1].kit, { c: 5, n: 99 }, 'everyone sees it');
  expectFail(() => O.setKit(st, ps[1], 99, 7)); expectFail(() => O.setKit(st, ps[1], 1, 100)); expectFail(() => O.setKit(st, ps[1], 1, 0));
  O.start(st, ps[0], 0); expectFail(() => O.setKit(st, ps[1], 2, 8)); // fixed once the game starts
}
console.log('odd one out OK');
