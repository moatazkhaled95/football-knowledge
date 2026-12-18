// End-to-end: 1 host + 2 guests in separate browser profiles, over the real PeerJS cloud.
// usage: node e2e.mjs [baseUrl]
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import * as G from '../docs/core.js';

const BASE = process.argv[2] || 'http://127.0.0.1:8765/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let server = null;
if (!process.argv[2]) {
  server = spawn(process.execPath, ['node_modules/http-server/bin/http-server', '../docs', '-p', '8765', '-c-1', '-s'], { stdio: 'ignore' });
  await sleep(1200);
}
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errors = [];
async function newPage(label, mobile) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  if (mobile) await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  else await page.setViewport({ width: 1280, height: 860 });
  page.on('pageerror', e => errors.push(`${label}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`${label} console: ${m.text()}`); });
  page.label = label;
  return page;
}
const step = m => console.log('•', m);
const waitText = (page, sel, fn, timeout = 30000) => page.waitForFunction((s, f) => { const el = document.querySelector(s); return el && new Function('t', 'return ' + f)(el.textContent); }, { timeout }, sel, fn);

try {
  const host = await newPage('host');
  const a = await newPage('anna', true);
  const b = await newPage('ben');

  step('host creates room');
  await host.goto(BASE, { waitUntil: 'networkidle0' });
  await host.type('#createName', 'Hosty');
  await host.click('#createSeats [data-n="3"]');
  await host.click('#createForm button[type=submit]');
  await waitText(host, '#lobbyCode', "t.length===5 && t!=='-----'");
  const code = await host.$eval('#lobbyCode', e => e.textContent);
  const link = await host.$eval('#inviteLink', e => e.value);
  step(`room ${code}, link ${link}`);
  await host.waitForFunction(() => document.querySelector('#conn').hidden, { timeout: 30000 });

  for (const [p, n] of [[a, 'Anna'], [b, 'Ben']]) {
    step(`${n} opens the invite link and joins`);
    await p.goto(process.argv[2] ? link : link.replace(/^https?:\/\/[^/]+\//, BASE), { waitUntil: 'networkidle0' });
    await p.type('#joinName', n);
    await p.click('#joinForm button[type=submit]');
    await waitText(p, '#lobbyCode', `t==='${code}'`, 40000);
  }
  await waitText(host, '#lobbyCount', "t.includes('3/3')");
  step('3 players in lobby');

  // everyone picks a seat; ready is locked until you sit
  if (!(await a.$eval('#readyBtn', e => e.disabled))) throw new Error('ready allowed without a seat');
  for (const [p, seat] of [[host, 0], [a, 1], [b, 2]]) {
    await p.waitForSelector(`[data-sit="${seat}"]`, { timeout: 15000 });
    await p.click(`[data-sit="${seat}"]`);
    await p.waitForFunction(s => !document.querySelector(`[data-sit="${s}"]`), { timeout: 15000 }, seat);
  }
  await waitText(b, '#lobbyRing', "t.includes('Hosty') && t.includes('Anna') && t.includes('Ben')");
  step('everyone sat down; Ben sees all three names round the table');
  await a.$eval('[data-kit="4"]', el => el.click());
  await host.waitForFunction(() => document.querySelector('#lobbyRing').innerHTML.includes('#1f9d55'), { timeout: 15000 });
  step('Anna picked a green shirt; the host sees it');
  await host.screenshot({ path: 'shot-host-lobby.png' });
  await a.waitForFunction(() => !document.querySelector('#readyBtn').disabled, { timeout: 15000 });
  await a.click('#readyBtn'); await b.click('#readyBtn');
  await host.waitForFunction(() => !document.querySelector('#startBtn').disabled, { timeout: 15000 });
  await host.click('[data-secs="90"]');
  await host.click('#startBtn');
  for (const p of [host, a, b]) await p.waitForSelector('#game:not([hidden])', { timeout: 15000 });
  step('game started on all 3 screens');

  const hostState = async () => (await host.evaluate(c => JSON.parse(localStorage.getItem('fk_host_' + c)), code)).st;
  const pages = { Hosty: host, Anna: a, Ben: b };
  // all three see the same table
  const tables = await Promise.all([host, a, b].map(p => p.$eval('#slots', e => e.textContent.replace(/\s+/g, ' ').trim())));
  if (new Set(tables).size !== 1) throw new Error('tables differ: ' + tables.join(' | '));
  step('same table everywhere: ' + tables[0]);
  // hands private: guest storage holds only a token
  const guestStore = await a.evaluate(() => JSON.stringify(localStorage));
  if (guestStore.includes('"hand"')) throw new Error('guest has hands in storage');
  const handA = await a.$$eval('#hand [data-card]', els => els.map(e => e.dataset.card));
  let st = await hostState();
  const annaSt = st.players.find(p => p.name === 'Anna');
  if (JSON.stringify([...handA].sort()) !== JSON.stringify([...annaSt.hand].sort())) throw new Error('Anna hand mismatch');
  if (handA.length !== 7) throw new Error('hand size ' + handA.length);
  step('Anna sees exactly her own 7 cards');

  // the other players vote ✓ / ✗ under the answering player's name until it is decided
  async function verdict(pid, v) {
    const s0 = await hostState();
    for (const voter of s0.players.filter(x => x.id !== pid)) {
      const s = await hostState();
      if (s.phase === 'over' || s.phase === 'play') break;
      const sel = `.jb[data-vote="${v}"][data-pid="${pid}"]:not([disabled])`;
      await pages[voter.name].waitForSelector(sel, { timeout: 15000 });
      await pages[voter.name].$eval(sel, el => el.click());
      await sleep(300);
    }
  }
  // power info popup
  await a.click('.pslot .ibtn');
  await a.waitForSelector('#info[open]', { timeout: 5000 });
  const infoText = await a.$eval('#infoBody', e => e.textContent);
  if (!infoText.includes('الاعتراض')) throw new Error('power info missing');
  await a.click('#info button[value=close]');
  step('power-card ⓘ opens the explanation');
  await host.screenshot({ path: 'shot-host-kickoff.png' });
  await b.click('[data-react="🔥"]');
  for (const pg of [host, a, b]) await pg.waitForSelector('.reaction', { timeout: 5000 });
  step('Ben’s 🔥 floated up on all three screens');
  // clicking the cat or goose makes a noise for the clicker only
  await b.click('.mascot.cat'); await b.click('.mascot.goose');
  await b.waitForFunction(() => document.querySelector('.mascot.cat .bubble').textContent === 'meow!' && document.querySelector('.mascot.goose .bubble').textContent === 'HONK!', { timeout: 5000 });
  if (await a.$eval('.mascot.cat .bubble', e => e.textContent)) throw new Error('other players see the click');
  step('cat and goose talk back for the one who clicked, nobody else');
  for (const [w, h] of [[1920, 1080], [1366, 768], [1024, 700], [820, 1180]]) {
    await host.setViewport({ width: w, height: h }); await sleep(400);
    const ring = await host.$eval('.game-ring', e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    // no seat may cover a card on the table
    const hits = await host.evaluate(() => {
      const cards = [...document.querySelectorAll('.game-ring .slot .card')].map(c => c.getBoundingClientRect());
      return [...document.querySelectorAll('.game-ring .seat:not(.chair), .game-ring .judge')].filter(s => { const a = s.getBoundingClientRect(); return cards.some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top); }).length;
    });
    console.log(`  table at ${w}x${h}: ${ring.join('x')}, seats covering cards: ${hits}`);
    if (hits) throw new Error('seat covers a card at ' + w + 'x' + h);
    // the cat and goose must not sit on the table, the hand, the clock or the buttons
    const clash = await host.evaluate(() => { const m = document.querySelector('#mascots').getBoundingClientRect(); return [...document.querySelectorAll('.game-ring, #hand, #clock, .pause-btn, .undo-btn, .banner')].filter(e => { const r = e.getBoundingClientRect(); return r.width && m.left < r.right && m.right > r.left && m.top < r.bottom && m.bottom > r.top; }).map(e => e.id || e.className); });
    if (clash.length) throw new Error('cat and goose overlap ' + clash + ' at ' + w + 'x' + h);
    await host.screenshot({ path: `shot-table-${w}.png` });
  }
  await host.setViewport({ width: 1280, height: 860 }); await sleep(300);
  await a.screenshot({ path: 'shot-mobile-kickoff.png' });
  const phoneHits = await a.evaluate(() => {
    const cards = [...document.querySelectorAll('.game-ring .slot .card')].map(c => c.getBoundingClientRect());
    return [...document.querySelectorAll('.game-ring .seat:not(.chair)')].filter(s => { const r = s.getBoundingClientRect(); return cards.some(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top); }).length;
  });
  console.log('  table on phone: seats covering cards:', phoneHits);
  if (phoneHits) throw new Error('seat covers a card on the phone');

  // a random player starts: everyone sees whose turn it is
  const starter = st.players[st.cur].name;
  if (st.phase !== 'play') throw new Error('game did not start in play phase: ' + st.phase);
  await waitText(b, '#banner', starter === 'Ben' ? "t.startsWith('Your turn')" : `t.includes('${starter}')`);
  step(`${starter} was picked at random to start; Ben's screen agrees`);

  let turns = 0, didLate = false, didWrong = false, didRefresh = false, didHostReload = false, didIntercept = false, didRef = false, didPause = false, didUndo = false, didExtra = false, didSwitch = false;
  while (turns < 160) {
    st = await hostState();
    if (st.phase === 'over') break;
    if (st.phase !== 'play') { await sleep(300); continue; }
    const cur = st.players[st.cur];
    const page = pages[cur.name];
    const pow = (pl, k) => pl.hand.find(c => G.cardCat(c) === 'pow' && G.cardKey(c) === k);
    const tapPower = async (pg, card) => {
      await pg.waitForSelector(`#hand .cardbtn.on[data-card="${card}"]`, { timeout: 15000 });
      await pg.$eval(`#hand [data-card="${card}"]`, el => el.scrollIntoView({ block: 'center', inline: 'center' }));
      await sleep(150);
      await pg.click(`#hand [data-card="${card}"]`);
      if (G.cardKey(card) === 'I') { // only Intercept has a button
        await pg.waitForSelector('#powerBtn:not([hidden])', { timeout: 5000 });
        const label = await pg.$eval('#powerBtn', b => b.textContent);
        await pg.click('#powerBtn');
        return label;
      }
      // everything else lights up the Power slot: tap it
      await pg.waitForSelector('.pslot.target', { timeout: 5000 });
      if (await pg.$('#powerBtn:not([hidden])')) throw new Error('power button shown for ' + G.cardName(card));
      await pg.$eval('.pslot.target', el => el.scrollIntoView({ block: 'center', inline: 'center' }));
      await pg.screenshot({ path: `shot-power-${G.cardKey(card)}.png` });
      await sleep(150);
      await pg.click('.pslot.target');
      return G.cardName(card);
    };
    // intercept: another player steals this turn
    const thief = didLate && !didIntercept && st.players.find(x => x.id !== cur.id && x.hand.length > 1 && pow(x, 'I') && x.hand.some(c => G.cardCat(c) !== 'pow'));
    if (thief) {
      const label = await tapPower(pages[thief.name], pow(thief, 'I'));
      await waitText(pages[thief.name], '#banner', "t.startsWith('Your turn')");
      step(`${thief.name} pressed “${label}” and took the turn`);
      didIntercept = true; await sleep(400); continue;
    }
    // Extra Time: +15 seconds, and play carries on with the same player
    const extra = !didExtra && st.icp !== cur.id && cur.hand.length > 2 && pow(cur, 'X');
    if (extra) {
      const d0 = st.deadline;
      await tapPower(page, extra); await sleep(600);
      const s2 = await hostState();
      if (s2.deadline - d0 < 14000 || s2.phase !== 'play' || s2.players[s2.cur].id !== cur.id) throw new Error('extra time did not add 15 seconds');
      step(`${cur.name} played Extra Time on the Power slot: +15 seconds, still their turn`);
      didExtra = true; await sleep(300); continue;
    }
    // Switch Play: the direction flips
    const swp = !didSwitch && st.icp !== cur.id && cur.hand.length > 2 && pow(cur, 'S');
    if (swp) {
      const dir0 = st.dir || 1;
      await tapPower(page, swp); await sleep(700);
      const s2 = await hostState();
      if (s2.dir !== -dir0) throw new Error('direction did not flip');
      await waitText(host, '#pileN', dir0 === 1 ? "t.includes('anticlockwise')" : "t.includes('↻')");
      step(`${cur.name} played Switch Play: now going ${s2.dir === 1 ? 'clockwise' : 'anticlockwise'}`);
      didSwitch = true; turns++; await sleep(300); continue;
    }
    // yellow / red card
    const ref = !didRef && st.icp !== cur.id && cur.hand.length > 2 && (pow(cur, 'Y') || pow(cur, 'R'));
    if (ref) {
      const target = st.players[(st.cur + (st.dir || 1) + st.players.length) % st.players.length], before = target.hand.length, n = G.cardKey(ref) === 'Y' ? 2 : 3;
      const label = await tapPower(page, ref);
      await a.waitForSelector('.moment .slam', { timeout: 5000 });
      await sleep(700);
      await host.screenshot({ path: 'shot-host-slam.png' });
      const after = (await hostState()).players.find(p => p.id === target.id).hand.length;
      if (after !== before + n) throw new Error(`power card: ${target.name} ${before} -> ${after}`);
      step(`${cur.name} pressed “${label}”: ${target.name} drew ${n}`);
      didRef = true; turns++; continue;
    }
    // no ✓ ✗ anywhere until a card is played
    if (turns >= 1 && !didPause) {
      didPause = true;
      const other = Object.entries(pages).find(([n]) => n !== cur.name)[1];
      await sleep(500);
      if (await other.$('.jb') || await page.$('.jb')) throw new Error('vote buttons shown before a card is played');
      // anyone can pause, anyone can resume
      await other.click('#pauseBtn');
      await waitText(page, '#banner', "t.startsWith('Paused')");
      const t0 = await page.$eval('#secs', e => e.textContent); await sleep(1500);
      if (t0 !== await page.$eval('#secs', e => e.textContent)) throw new Error('clock moved while paused');
      await a.screenshot({ path: 'shot-mobile-paused.png' });
      await page.click('#pauseBtn');
      await waitText(other, '#banner', "!t.startsWith('Paused')");
      step('no vote buttons before the card; pause and resume work');
    }
    // choose a card that keeps the table solvable
    let pick = null, f = null;
    for (const c of cur.hand) {
      if (G.cardCat(c) === 'pow') continue;
      const t = { ...st.table, [G.cardCat(c)]: c };
      const s = G.solutions(t).filter(x => !st.used.includes(x.id));
      if (s.length) { pick = c; f = s[0]; break; }
    }
    const spare = !f && st.icp !== cur.id && cur.hand.length > 1 && (pow(cur, 'Y') || pow(cur, 'R'));
    if (spare) { await tapPower(page, spare); console.log(`  ${cur.name} is stuck, plays ${G.cardName(spare)}`); turns++; await sleep(500); continue; }
    pick = pick || cur.hand.find(c => G.cardCat(c) !== 'pow');
    if (!pick) { await page.click('#giveUp'); console.log(`  ${cur.name} only has power cards, passes`); turns++; await sleep(400); continue; }
    await page.waitForSelector('#hand.can', { timeout: 15000 });
    await page.waitForSelector(`#hand [data-card="${pick}"]`, { timeout: 15000 });
    await page.$eval(`#hand [data-card="${pick}"]`, el => el.scrollIntoView({ block: 'center', inline: 'center' }));
    await sleep(150);
    await page.click(`#hand [data-card="${pick}"]`);
    if (turns === 0) {
      // tapping the card again, or ✕ Unchoose, puts it back without playing it
      for (const undo of [`#hand [data-card="${pick}"]`, '#unpick']) {
        await page.waitForSelector('#hand .card.sel', { timeout: 5000 });
        await page.$eval(undo, el => el.click());
        await page.waitForFunction(() => !document.querySelector('#hand .card.sel') && document.querySelector('#unpick').hidden, { timeout: 5000 });
        if ((await hostState()).phase !== 'play') throw new Error('unchoose played the card');
        await page.$eval(`#hand [data-card="${pick}"]`, el => el.click());
      }
      step('card unchosen by tapping again and with ✕ Unchoose');
    }
    await page.waitForSelector(`.slot.target[data-slot="${G.cardCat(pick)}"]`, { timeout: 5000 });
    await page.click(`.slot.target[data-slot="${G.cardCat(pick)}"]`);
    for (let i = 0; i < 50 && (await hostState()).phase !== 'answer'; i++) await sleep(200);
    // intercept after the card is down: the card goes back to its owner, the table is restored
    const late = !didLate && st.players.find(x => x.id !== cur.id && x.hand.length > 1 && pow(x, 'I') && x.hand.some(c => G.cardCat(c) !== 'pow'));
    if (late) {
      const label = await tapPower(pages[late.name], pow(late, 'I'));
      await host.waitForSelector('.moment .stolen', { timeout: 5000 });
      await sleep(700);
      await host.screenshot({ path: 'shot-host-stolen.png' });
      await waitText(pages[late.name], '#banner', "t.startsWith('Your turn')");
      await page.waitForSelector(`#hand [data-card="${pick}"]`, { timeout: 15000 });
      const s2 = await hostState();
      if (JSON.stringify(s2.table) !== JSON.stringify(st.table)) throw new Error('table not restored after late intercept');
      step(`${late.name} pressed “${label}” after ${cur.name} played ${G.cardName(pick)}: card back in ${cur.name}'s hand, table restored`);
      didLate = true; await sleep(400); continue;
    }
    if (turns === 2) { await sleep(500); await host.screenshot({ path: 'shot-host-judge.png' }); await a.screenshot({ path: 'shot-mobile-game.png', fullPage: true }); }
    // only the answering player's box has ✓ ✗, and that player doesn't see them
    for (const [n, pg] of Object.entries(pages)) {
      if (n !== cur.name) await pg.waitForSelector(`.jb[data-pid="${cur.id}"]`, { timeout: 15000 });
      const shown = await pg.$$eval('.jb', bs => bs.map(b => b.dataset.pid));
      if (n === cur.name ? shown.length : shown.length !== 2 || shown.some(id => id !== cur.id)) throw new Error(`wrong vote buttons for ${n}: ${shown}`);
    }
    if (turns >= 2 && !didUndo) {
      didUndo = true;
      const [asker, helper] = Object.entries(pages).filter(([n]) => n !== cur.name).map(e => e[1]);
      const was = await hostState();
      await asker.$eval('#undoBtn', el => el.click());
      await helper.waitForSelector('#undoBox:not([hidden]) #undoYes:not([hidden])', { timeout: 15000 });
      await a.screenshot({ path: 'shot-mobile-undo.png' });
      await helper.$eval('#undoYes', el => el.click());
      for (const pg of [host, a, b]) await pg.waitForSelector('#undoBox[hidden]', { timeout: 15000 });
      const now = await hostState();
      if (now.phase !== 'play' || now.players[now.cur].id !== cur.id || !now.players[now.cur].hand.includes(pick) || was.phase !== 'answer') throw new Error('undo did not take the card back');
      step(`undo agreed by 2 of 3: ${cur.name} has ${G.cardName(pick)} back`);
      await sleep(400); continue;
    }
    const before = cur.hand.length - 1;
    if (!didWrong && cur.name === 'Ben') {
      await verdict(cur.id, 'wrong');
      console.log('  Ben ✗ wrong');
      await sleep(500);
      const after = (await hostState()).players.find(p => p.name === 'Ben').hand.length;
      if (after !== before + (st.icp === cur.id ? 3 : 2)) throw new Error(`penalty not applied: ${before} -> ${after}`); // an Intercept turn costs 3
      step('wrong answer → Ben drew 2');
      await host.waitForFunction(() => ['fight', 'sad'].includes(document.querySelector('#mascots').dataset.mood), { timeout: 5000 });
      step('the cat and goose reacted to the wrong answer: ' + await host.$eval('#mascots', e => e.dataset.mood));
      didWrong = true;
    } else if (f) {
      await verdict(cur.id, 'right');
      console.log(`  ${cur.name} played ${G.cardName(pick)}, said ${f.name} → ✓`);
    } else {
      await page.waitForSelector('#giveUp[hidden]', { timeout: 5000 }).catch(() => { throw new Error('Pass shown after playing a card'); });
      await verdict(cur.id, 'wrong');
      console.log(`  ${cur.name} had no answer → ✗`);
    }
    turns++;
    if (turns === 4 && !didRefresh) {
      step('Ben refreshes his page mid-game');
      const n0 = (await hostState()).players.find(p => p.name === 'Ben').hand.length;
      await b.reload({ waitUntil: 'networkidle0' });
      await b.waitForSelector('#game:not([hidden])', { timeout: 40000 });
      await b.waitForFunction(n => document.querySelectorAll('#hand [data-card]').length === n, { timeout: 20000 }, n0);
      step('Ben is back with the same ' + n0 + ' cards');
      didRefresh = true;
    }
    if (turns === 7 && !didHostReload) {
      step('host refreshes their page mid-game (guests should reconnect)');
      await host.reload({ waitUntil: 'networkidle0' });
      await host.waitForSelector('#game:not([hidden])', { timeout: 30000 });
      await a.waitForFunction(() => document.querySelector('#conn').hidden, { timeout: 60000 });
      await b.waitForFunction(() => document.querySelector('#conn').hidden, { timeout: 60000 });
      await host.waitForFunction(() => document.querySelectorAll('.seat.offline').length === 0, { timeout: 60000 });
      step('host back, both guests reconnected');
      didHostReload = true;
    }
    await sleep(250);
  }
  st = await hostState();
  if (st.phase !== 'over') throw new Error('game did not finish in time, phase ' + st.phase);
  const winner = st.players.find(p => p.id === st.winnerId).name;
  for (const p of [host, a, b]) await p.waitForSelector('#overlay:not([hidden])', { timeout: 15000 });
  step(`${winner} won after ${turns} turns; game-over screen on all 3 pages`);
  const rows = await b.$$eval('#overList li', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  if (rows.length !== 3 || !rows[0].includes('+10')) throw new Error('results list: ' + rows.join(' | '));
  console.log('  results:', rows.join(' | '));
  await host.screenshot({ path: 'shot-host-over.png' });
  // the finished game is in the season table, for guests too
  await b.$eval('#game [data-open-season]', el => el.click());
  await b.waitForSelector('#season[open]', { timeout: 5000 });
  const season = await b.$$eval('#seasonList li', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  if (season.length !== 3 || !season[0].includes('10 pts')) throw new Error('season table: ' + season.join(' | '));
  await b.screenshot({ path: 'shot-season.png' });
  await b.$eval('#season button[value=close]', el => el.click());
  step('season table: ' + season.join(' | '));
  // the host can move a player's points to their new name
  await host.$eval('#game [data-open-season], #over [data-open-season], [data-open-season]', el => el.click());
  await host.waitForSelector('#season[open]', { timeout: 5000 });
  await host.select('#renameFrom', 'Ben');
  await host.type('#renameTo', 'za3fran');
  await host.$eval('#seasonMove', el => el.click());
  await host.waitForSelector('#ask[open]', { timeout: 5000 });
  await host.$eval('#askYes', el => el.click());
  await host.waitForSelector('#season[open]', { timeout: 5000 });
  const renamed = await host.$$eval('#seasonList li', els => els.map(e => e.textContent).join(' | '));
  if (!renamed.includes('za3fran') || renamed.includes('Ben')) throw new Error('season rename: ' + renamed);
  await host.screenshot({ path: 'shot-season.png' });
  await host.$eval('#season button[value=close]', el => el.click());
  step('host moved Ben’s season points to za3fran');
  // every sound plays without errors, and mute is remembered
  await a.evaluate(async () => { const s = await import('./sound.js?v=16'); s.unlock(); for (const n of ['whistle', 'cheer', 'boo', 'tick', 'fulltime']) s.play(n); });
  await a.$eval('#game [data-mute]', el => el.click());
  if (await a.evaluate(() => localStorage.getItem('fk_muted')) !== '1') throw new Error('mute not saved');
  step('sounds play, mute works');
  // host ends the session: final leaderboard + trophy everywhere
  await host.click('#endSessionBtn');
  for (const p of [host, a, b]) await p.waitForSelector('.over-card.final-mode #trophy:not([hidden])', { timeout: 15000 });
  const champ = await b.$eval('#overTitle', e => e.textContent);
  step(`session ended → final leaderboard with trophy on all 3 pages (champion: ${champ})`);
  await sleep(1200);
  await a.screenshot({ path: 'shot-mobile-final.png' });
  await host.screenshot({ path: 'shot-host-final.png' });
  await host.click('#newSessionBtn');
  for (const p of [host, a, b]) await p.waitForSelector('#lobby:not([hidden])', { timeout: 15000 });
  step('new session → everyone back in lobby');
  await a.screenshot({ path: 'shot-mobile-lobby.png' });
  if (errors.length) { console.log('PAGE ERRORS:\n' + errors.join('\n')); process.exitCode = 1; }
  else console.log('ALL GOOD');
} catch (e) {
  console.error('FAILED:', e.message);
  for (const p of (await browser.pages())) {
    try {
      await p.screenshot({ path: `fail-${p.label || 'x'}-${Date.now() % 1000}.png` });
      console.log(p.label, await p.evaluate(() => ({ banner: document.querySelector('#banner')?.textContent, handHint: document.querySelector('#handHint')?.textContent, can: document.querySelector('#hand')?.className, sel: document.querySelectorAll('.card.sel').length, conn: document.querySelector('#conn').textContent })));
    } catch {}
  }
  if (errors.length) console.log('PAGE ERRORS:\n' + errors.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
  if (server) server.kill();
}
