import * as O from '../docs/odd/oddcore.js';
const expectFail = fn => { try { fn(); } catch (e) { if (e instanceof O.GameError) return; throw e; } throw new Error('illegal move was allowed'); };
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(m + ': ' + JSON.stringify(a) + ' != ' + JSON.stringify(b)); };
const room = (n = 3, opts = {}) => {
  const { st, player } = O.newRoom('TESTX', 'Host', { rounds: 3, secs: 30, ...opts });
  const ps = [player]; for (let i = 1; i < n; i++) ps.push(O.join(st, 'P' + i));
  return { st, ps };
};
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
  for (const p of ps) O.confirm(st, p, 32000);
  if (st.phase !== 'scored') throw new Error('everyone agreed -> scored');
  eq(ps.map(p => p.score), [0, 0, 1, 0], 'scores');
  O.tick(st, 32000 + O.SCORED_MS); if (st.phase !== 'question' || st.qi !== 1) throw new Error('auto next');
}
{ // moving answers, flagging answers that don't fit, and reset of confirmations
  const { st, ps } = room(4); O.start(st, ps[0], 0);
  O.submit(st, ps[0], 'Barca', 0); O.submit(st, ps[1], 'Bayern', 0); O.submit(st, ps[2], 'Barcelona', 0); O.submit(st, ps[3], 'Pizza', 0);
  const v = O.viewFor(st, ps[0].id, 1);
  eq(v.groups.length, 3, 'barca/barcelona auto-grouped'); // Barca + Barcelona, Bayern, Pizza
  O.confirm(st, ps[0], 1); O.confirm(st, ps[1], 1);
  O.move(st, ps[2], ps[1].id, ps[0].id); // someone says Bayern is the same as Barca
  if (Object.keys(st.ok).length) throw new Error('moving resets the confirmations');
  O.move(st, ps[2], ps[1].id, null); // ...and puts it back on its own
  expectFail(() => O.flag(st, ps[3], ps[3].id)); // not your own
  O.flag(st, ps[0], ps[3].id); if (O.rejected(st, ps[3].id)) throw new Error('1 of 3 others is not a majority');
  O.flag(st, ps[1], ps[3].id); if (!O.rejected(st, ps[3].id)) throw new Error('2 of 3 others is a majority');
  O.flag(st, ps[1], ps[3].id); if (O.rejected(st, ps[3].id)) throw new Error('flag can be taken back');
  O.flag(st, ps[1], ps[3].id);
  O.force(st, ps[0], 2); expectFail(() => O.force(st, ps[1], 2));
  eq(ps.map(p => p.score), [0, 1, 0, 0], 'Bayern alone scores, Barca pair cancels, Pizza thrown out');
}
{ // leaving mid-game, finishing, scores and ranks, playing again
  const { st, ps } = room(3); O.start(st, ps[0], 0);
  O.submit(st, ps[0], 'A', 0); O.submit(st, ps[1], 'B', 0);
  O.leave(st, ps[2], 0); if (st.phase !== 'sort') throw new Error('the rest had answered: moves on');
  O.confirm(st, ps[0], 1); O.confirm(st, ps[1], 1);
  eq(ps.slice(0, 2).map(p => p.score), [1, 1], 'two different answers');
  for (let r = 1; r < 3; r++) { O.next(st, ps[0], 2); O.submit(st, ps[0], 'X', 3); O.submit(st, ps[1], 'X', 3); O.confirm(st, ps[0], 3); O.confirm(st, ps[1], 3); }
  O.next(st, ps[0], 4);
  if (st.phase !== 'over' || st.final[0].place !== 1 || st.final.length !== 2 || st.final[1].place !== 1) throw new Error('tie at the end');
  O.again(st, ps[0]); if (st.phase !== 'lobby') throw new Error('again');
  O.start(st, ps[0], 5); if (ps[0].score !== 0 || st.used.length !== 6) throw new Error('new game: fresh scores, new questions');
  O.leave(st, ps[1], 6); if (st.phase !== 'over') throw new Error('one player left');
}
{ // nobody answers; host leaves; the offline player is not waited for
  const { st, ps } = room(3); O.start(st, ps[0], 0); ps[2].online = false;
  O.submit(st, ps[0], 'a', 0); O.submit(st, ps[1], 'a', 0); if (st.phase !== 'sort') throw new Error('offline players are not waited for');
  const off = room(3); O.start(off.st, off.ps[0], 0); O.submit(off.st, off.ps[0], 'a', 0); O.submit(off.st, off.ps[1], 'b', 0);
  off.ps[2].online = false; O.refresh(off.st, 1); if (off.st.phase !== 'sort') throw new Error('refresh after someone drops');
  O.confirm(off.st, off.ps[0], 2); off.ps[1].online = false; O.refresh(off.st, 2); if (off.st.phase !== 'scored') throw new Error('refresh in sorting');
  const n = room(2); O.start(n.st, n.ps[0], 0); O.tick(n.st, 31000); if (n.st.phase !== 'scored') throw new Error('nobody answered');
  const h = room(3); O.leave(h.st, h.ps[0]); if (h.st.hostId !== h.ps[1].id) throw new Error('host passes on');
}
{ // random games finish and keep the rules
  for (let g = 0; g < 200; g++) {
    const { st, ps } = room(2 + (g % 5), { rounds: 4 }); O.start(st, ps[0], 0); let now = 0, guard = 0;
    while (st.phase !== 'over' && guard++ < 500) {
      now += 1000;
      if (st.phase === 'question') { for (const p of ps) if (st.phase === 'question' && st.players.includes(p) && Math.random() < 0.8) O.submit(st, p, ['Messi', 'Ronaldo', 'Pele', 'Xavi', 'Neymar'][Math.floor(Math.random() * 5)], now); if (st.phase === 'question' && Math.random() < 0.5) O.tick(st, st.deadline + 1); }
      else if (st.phase === 'sort') { const p = st.players[Math.floor(Math.random() * st.players.length)]; const o = Object.keys(st.answers); if (o.length > 1 && Math.random() < 0.4) { const f = o[0]; if (f !== p.id) O.flag(st, p, f); } for (const q of st.players) O.confirm(st, q, now); if (st.phase === 'sort') O.force(st, ps.find(x => x.id === st.hostId), now); }
      else if (st.phase === 'scored') O.tick(st, st.deadline + 1);
      const v = O.viewFor(st, st.players[0].id, now); if (JSON.stringify(v).includes(st.players[0].token)) throw new Error('token leaked');
    }
    if (st.phase !== 'over') throw new Error('game did not finish');
    const total = st.players.reduce((s, p) => s + p.score, 0); if (total > st.rounds * st.players.length) throw new Error('too many points');
  }
}
console.log('odd one out OK');
