// Connection diagnostic: can two browsers on this machine reach each other through PeerJS?
// usage: node conn.mjs [default|relay|mdnsoff]
import puppeteer from 'puppeteer-core';
const mode = process.argv[2] || 'default';
const args = ['--no-sandbox'];
if (mode === 'mdnsoff') args.push('--disable-features=WebRtcHideLocalIpsWithMdns');
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args });
const html = 'https://moatazkhaled95.github.io/football-knowledge/';
const OR = [{ urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turn:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
const opts = mode === 'openrelay' ? { debug: 0, config: { iceTransportPolicy: 'relay', iceServers: OR } } : mode === 'relay' ? { debug: 0, config: { iceTransportPolicy: 'relay', iceServers: [{ urls: 'turn:eu-0.turn.peerjs.com:3478', username: 'peerjs', credential: 'peerjsp' }, { urls: 'turn:us-0.turn.peerjs.com:3478', username: 'peerjs', credential: 'peerjsp' }] } } : { debug: 0 };
try {
  const [h, g] = await Promise.all([0, 1].map(async () => (await browser.createBrowserContext()).newPage()));
  for (const p of [h, g]) await p.goto(html, { waitUntil: 'networkidle0' });
  const id = 'fk-diag-' + Math.random().toString(36).slice(2, 8);
  await h.evaluate((id, o) => new Promise((res, rej) => {
    const peer = new Peer(id, o); window.got = null;
    peer.on('open', res); peer.on('error', e => rej(e.type));
    peer.on('connection', c => c.on('data', d => { window.got = d; c.send('pong'); }));
  }), id, opts);
  const r = await g.evaluate((id, o) => new Promise(res => {
    const peer = new Peer(o);
    const t = setTimeout(() => res('TIMEOUT: no connection in 20s'), 20000);
    peer.on('error', e => res('peer error: ' + e.type));
    peer.on('open', () => {
      const c = peer.connect(id, { reliable: true });
      c.on('open', () => c.send('ping'));
      c.on('data', d => { clearTimeout(t); res('OK: ' + d); });
      c.on('error', e => res('conn error: ' + e));
    });
  }), id, opts);
  console.log(mode, '→', r);
} finally { await browser.close(); }
