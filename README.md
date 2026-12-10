# Football Knowledge

An online football card game for 2–8 friends. Play a card onto the table (Played In, Position or Nationality), then name a footballer who fits all three cards. The other players vote on each answer. Wrong or no answer: draw 2. No card played in time: draw 1. First to empty their hand wins.

**Play:** https://moatazkhaled95.github.io/football-knowledge/

- No accounts, no server: the room creator's browser runs the game and friends connect to it peer-to-peer (WebRTC via PeerJS).
- `docs/core.js` holds the rules engine, the configurable deck (`DECK`) and the footballer list (`RAW`).
- Tests: `cd test && npm i && node sim.mjs` (engine) and `node e2e.mjs` (3 browsers over the real network; needs Chrome).
