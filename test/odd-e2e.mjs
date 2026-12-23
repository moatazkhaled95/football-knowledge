// End-to-end for Odd One Out: 1 host + 2 guests in separate browser profiles, over the real PeerJS cloud.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';

const BASE = (process.argv[2] || 'http://127.0.0.1:8766/') + 'odd/';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let server = null;
if (!process.argv[2]) { server = spawn(process.execPath, ['node_modules/http-server/bin/http-server', '../docs', '-p', '8766', '-c-1', '-s'], { stdio: 'ignore' }); await sleep(1200); }
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--no-sandbox', '--disable-features=WebRtcHideLocalIpsWithMdns'] });
const errors = [];
async function newPage(label, mobile) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage();
  if (mobile) await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); else await page.setViewport({ width: 1280, height: 860 });
  page.on('pageerror', e => errors.push(`${label}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`${label} console: ${m.text()}`); });
  return page;
}
const step = m => console.log('•', m);
const until = (page, fn, arg, timeout = 30000) => page.waitForFunction(fn, { timeout }, arg);
const phaseIs = (page, id) => until(page, i => !document.getElementById(i).hidden, id);
const scores = page => page.$$eval('#scores li', els => Object.fromEntries(els.map(e => [e.querySelector('.grow').textContent.replace(/ \(.*\)/, ''), +e.querySelector('b').textContent])));
async function answer(page, text) { await until(page, () => !document.getElementById('answerBox').hidden); await page.$eval('#answerInput', el => { el.value = ''; }); await page.type('#answerInput', text); await page.click('#answerForm button[type=submit]'); }
const clickChip = (page, attr, text) => page.evaluate((a, t) => { const chip = [...document.querySelectorAll('.chip')].find(c => c.querySelector('.txt').textContent === t); chip.querySelector(`[${a}]`).click(); }, attr, text);
// vote ✓ on every answer that isn't yours (re-reading the page each time, since it redraws after every vote)
const yesAll = async pages => { for (const p of pages) for (let i = 0; i < 20; i++) { const done = await p.evaluate(() => { const b = document.querySelector('[data-vote="yes"][aria-pressed="false"]'); if (!b) return true; b.click(); return false; }); if (done) break; await sleep(250); } };
const voteOn = (page, text, v) => page.evaluate((t, vv) => { const chip = [...document.querySelectorAll('.chip')].find(c => c.querySelector('.txt').textContent === t); chip.querySelector('[data-vote="' + vv + '"]').click(); }, text, v);

try {
  const host = await newPage('host'), anna = await newPage('anna', true), ben = await newPage('ben');
  step('host creates the room');
  await host.goto(BASE, { waitUntil: 'networkidle0' });
  await host.type('#createName', 'Hosty'); await host.click('#createForm button[type=submit]');
  await until(host, () => { const t = document.getElementById('lobbyCode').textContent; return t.length === 5 && t !== '-----'; });
  const code = await host.$eval('#lobbyCode', e => e.textContent);
  for (const [pg, n] of [[anna, 'Anna'], [ben, 'Ben']]) {
    await pg.goto(BASE + '?room=' + code, { waitUntil: 'networkidle0' });
    await pg.type('#joinName', n); await pg.click('#joinForm button[type=submit]');
  }
  await until(host, () => document.querySelectorAll('#lobbyList li').length === 3);
  await until(host, () => !document.getElementById('startBtn').disabled);
  step('Anna and Ben joined');
  await anna.click('#kitColors button[data-kit="5"]');
  await anna.$eval('#kitNumber', e => { e.value = '23'; e.dispatchEvent(new Event('change', { bubbles: true })); });
  await until(host, () => document.querySelectorAll('#lobbyList .jersey text')[1]?.textContent === '23');
  const kitFill = await host.$$eval('#lobbyList .jersey path', l => l.map(e => e.getAttribute('fill')));
  if (kitFill[1] !== '#7b3fb5') throw new Error('Anna’s shirt colour did not reach the host: ' + kitFill);
  step('Anna picked a purple 23 and the host sees it');
  await host.click('#startBtn');
  const all = [host, anna, ben];
  for (const p of all) await phaseIs(p, 'game');
  if (await anna.$('#startBtn')) throw new Error('guests must not see Start');

  // round 1: the same answer in different spelling cancels, a different one scores
  const q1 = await host.$eval('#qText', e => e.textContent); step('round 1: ' + q1);
  await answer(host, 'Messi'); await answer(anna, 'lionel messi');
  if (/messi/i.test(await ben.$eval('#game', e => e.textContent))) throw new Error('answers leaked before the reveal');
  await answer(ben, 'Ronaldo');
  for (const p of all) await until(p, () => !document.getElementById('sortBox').hidden);
  const groups = await host.$$eval('.og', g => g.length); if (groups !== 2) throw new Error('round 1 groups ' + groups);
  if (await host.$('#confirmBtn')) throw new Error('there is no Looks right button any more');
  // Messi and lionel messi cancel by themselves: only Ronaldo is voted on, by everyone but Ben
  for (const [p, want] of [[host, 1], [anna, 1], [ben, 0]]) { const n = await p.$$eval('.chip .acts .yes', b => b.length); if (n !== want) throw new Error('✓ buttons: ' + n + ' instead of ' + want); }
  if (await host.$$eval('.og', gs => gs.find(g => g.querySelectorAll('.chip').length === 2).querySelectorAll('.acts').length)) throw new Error('matching answers must have no buttons');
  await yesAll(all);
  for (const p of all) await until(p, () => document.querySelector('.badge.gold'));
  let s = await scores(host); if (s.Ben !== 1 || s.Hosty !== 0 || s.Anna !== 0) throw new Error('round 1 scores ' + JSON.stringify(s));
  if (await anna.$('#nextBtn')) throw new Error('guests must not see Next');
  step('Messi and lionel messi cancelled, Ronaldo scored'); await host.click('#nextBtn');

  // round 2: different spellings of one club are grouped for you
  await answer(host, 'Barca'); await answer(anna, 'Barcelona'); await answer(ben, 'Xavi');
  for (const p of all) await until(p, () => !document.getElementById('sortBox').hidden);
  if (await host.$('[data-move], #moveDlg')) throw new Error('there is no ⇄ button any more');
  await until(host, () => document.querySelectorAll('.og').length === 2);
  await yesAll([host]); await sleep(300);
  if ((await host.$$('.badge.gold')).length) throw new Error('scored before everyone had voted');
  await yesAll([anna]); await until(host, () => document.querySelector('.badge.gold')); // Ben wrote Xavi himself: nothing for him to vote on
  s = await scores(host); if (s.Ben !== 2 || s.Hosty !== 0) throw new Error('round 2 scores ' + JSON.stringify(s));
  step('Barca and Barcelona grouped: they cancelled, Xavi scored'); await host.click('#nextBtn');

  // round 3: two players flag an answer that doesn't fit
  await answer(host, 'Messi'); await answer(anna, 'Neymar'); await answer(ben, 'Pizza');
  for (const p of all) await until(p, () => !document.getElementById('sortBox').hidden);
  await voteOn(host, 'Pizza', 'no'); await sleep(300); await voteOn(anna, 'Pizza', 'no');
  await until(ben, () => document.querySelector('.chip.rej'));
  await voteOn(host, 'Neymar', 'yes'); await sleep(300); await voteOn(anna, 'Messi', 'yes'); await sleep(300);
  await yesAll([ben]); await until(host, () => document.querySelector('.badge.gold'));
  s = await scores(host); if (s.Hosty !== 1 || s.Anna !== 1 || s.Ben !== 2) throw new Error('round 3 scores ' + JSON.stringify(s));
  step('Pizza voted ✗ by both others and thrown out'); await host.click('#nextBtn');

  // rounds 4-9: the room creator can confirm for everyone; round 10 ends by itself when the votes are in
  for (let r = 4; r <= 10; r++) {
    if (r === 4) { // anyone can pause; the clock stands still; anyone can resume
      await until(anna, () => !document.getElementById('answerBox').hidden);
      await anna.$eval('#pauseBtn', b => b.click());
      for (const p of all) await until(p, () => !document.getElementById('pausedBox').hidden);
      const t1 = await host.$eval('#timerNum', e => e.textContent); await sleep(1700);
      const t2 = await host.$eval('#timerNum', e => e.textContent); if (t1 !== t2) throw new Error('the clock ran while paused: ' + t1 + ' -> ' + t2);
      if (!(await ben.$eval('#answerInput', e => e.disabled))) throw new Error('answering must be blocked while paused');
      await host.screenshot({ path: 'shot-odd-paused.png' });
      await ben.$eval('#resumeBtn', b => b.click());
      for (const p of all) await until(p, () => document.getElementById('pausedBox').hidden);
      step('Anna paused, everyone saw it, the clock stood still, Ben resumed');
    }
    await answer(host, 'A'); await answer(anna, 'A'); await answer(ben, 'B');
    for (const p of all) await until(p, () => !document.getElementById('sortBox').hidden);
    if (r === 4) { await host.screenshot({ path: 'shot-odd-sort.png' }); await anna.screenshot({ path: 'shot-odd-mobile.png', fullPage: true }); }
    if (r === 10) await yesAll(all); else await host.click('#forceBtn');
    await until(host, () => document.querySelector('.badge.gold'));
    await host.click('#nextBtn');
  }
  for (const p of all) await phaseIs(p, 'over');
  const final = await anna.$$eval('#finalList li', l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  if (final.length !== 3 || !final[0].includes('Ben') || !final[0].includes('9 pts')) throw new Error('final ' + final.join(' | '));
  step('full time: ' + final.join(' | '));
  const board = await anna.$$eval('#boardList li', l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  if (board.length !== 3 || !board[0].includes('Ben') || !board[0].includes('9 pts') || !board[0].includes('1W')) throw new Error('leaderboard ' + board.join(' | '));
  const win = await anna.$eval('#winnerLine', e => e.textContent);
  if (win !== 'Ben wins!') throw new Error('winner line: ' + win);
  if (!(await host.$('.confetti'))) throw new Error('no confetti for the winner');
  await anna.click('.over-actions [data-open-season]');
  const seasonRows = await anna.$$eval('#seasonList li', l => l.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  if (seasonRows.length !== 3 || !seasonRows[0].includes('Ben') || !seasonRows[0].includes('9 pts')) throw new Error('season ' + seasonRows.join(' | '));
  if (!(await anna.$eval('#seasonReset', e => e.hidden))) throw new Error('only the room creator can clear the season table');
  await anna.screenshot({ path: 'shot-odd-over.png' });
  await anna.click('#season button[value=close]');
  step('leaderboard, winner line, confetti and season table: ' + board.join(' | '));
  await host.click('#againBtn'); for (const p of all) await phaseIs(p, 'lobby');
  step('play again goes back to the room');
  if (errors.length) throw new Error('page errors:\n' + errors.join('\n'));
  console.log('ALL GOOD');
} catch (e) {
  console.log('FAILED:', e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
  if (server) server.kill();
}
