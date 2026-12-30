// What OBS shows. Invisible until a raid comes in or the streamer or a mod types "!so name" in the public chat, which is
// read without an account. The settings page shows it with #demo: a drawn clip first, then a real one with &p=name, silent.
import { CLIPS, pick, read, wish } from './core.js';
import { shoutoutView } from './view.js';

const view = shoutoutView(document.getElementById('so'));
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

// Remembers that "Start Watching" was clicked once in this browser.
const clicked = {
  get() { try { return localStorage.getItem('adultClips') === '1'; } catch (_) { return false; } },
  set() { try { localStorage.setItem('adultClips', '1'); } catch (_) {} },
};

async function find(name) {
  try {
    const r = await fetch(CLIPS + name, { signal: AbortSignal.timeout(20000) });
    return r.ok ? await r.json() : { status: r.status };
  } catch (_) { return { status: 0 }; }
}

let skip = () => {}; // ends the shoutout that is on screen

async function play(who, settings, { quiet, raid } = {}) {
  const picked = pick(who.clips, { adult: settings.adult, clicked: clicked.get(), raid });
  const stop = new Promise((done) => { skip = done; });
  let seconds = 8; // for a picture, and for somebody without clips

  if (!picked) view.show(who, null);
  else if (picked.how === 'still') {
    const i = document.createElement('img');
    i.alt = ''; i.className = 'so-still'; i.onerror = () => i.remove(); i.src = picked.clip.still;
    view.show(who, i);
  } else {
    seconds = Math.min(settings.longest, picked.clip.seconds);
    const f = document.createElement('iframe');
    f.allow = 'autoplay';
    f.src = `https://clips.twitch.tv/embed?clip=${encodeURIComponent(picked.clip.id)}&parent=${location.hostname}&autoplay=true&muted=${Boolean(quiet)}`;
    const loaded = new Promise((done) => { f.onload = done; });
    view.show(who, f);
    await Promise.race([loaded, wait(15), stop]);
    if (picked.how === 'ask') { // up to two minutes to click "Start Watching" in OBS (Interact)
      let over = false;
      stop.then(() => { over = true; });
      for (let i = 0; i < 400 && !over && document.activeElement !== f; i++) await wait(0.3);
      if (document.activeElement === f) clicked.set();
    }
  }
  view.run(seconds + 1.2); // the player needs about a second to start
  await Promise.race([wait(seconds + 1.2), stop]);
}

function live(settings) {
  const queue = [], seen = new Map();

  function readChat() {
    const ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    let last = Date.now();
    const alive = setInterval(() => { if (Date.now() - last > 11 * 60000) ws.close(); }, 30000); // Twitch pings every few minutes
    ws.onopen = () => {
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000))); // Twitch's name for reading without an account
      ws.send('JOIN #' + settings.channel);
    };
    ws.onmessage = (e) => {
      last = Date.now();
      for (const line of e.data.split('\r\n')) {
        if (line.startsWith('PING')) { ws.send('PONG :tmi.twitch.tv'); continue; }
        const w = wish(line, settings.raid);
        if (!w) continue;
        if (w.stop) { queue.length = 0; skip(); continue; }
        // A raid and the mod's !so right after it are one shoutout.
        if (queue.length > 4 || queue.some((x) => x.name === w.name) || last - (seen.get(w.name) || 0) < 60000) continue;
        seen.set(w.name, last);
        queue.push(w);
      }
    };
    ws.onclose = () => { clearInterval(alive); setTimeout(readChat, 5000); };
  }

  async function showQueue() {
    for (;;) {
      if (!queue.length) { await wait(0.3); continue; }
      const w = queue.shift(), who = await find(w.name);
      if (!who.clips) continue;
      await play(who, settings, { raid: w.raid });
      await view.hide();
    }
  }

  view.set(settings);
  if (settings.channel) { readChat(); showQueue(); }
}

function demo() {
  let asked = '';
  const sample = () => {
    const i = document.createElement('img');
    i.alt = ''; i.src = 'demo/clip.webp';
    view.show({ name: 'MochiPlaysLive', channel: 'mochiplayslive', game: 'Block Jumper', picture: 'demo/face.webp' }, i);
  };
  async function update() {
    const address = location.hash.slice(6), settings = read(address), name = new URLSearchParams(address).get('p') || '';
    view.set(settings);
    if (name === asked) return;
    asked = name;
    const who = await find(name.split('.')[0]);
    if (asked !== name) return;
    parent.postMessage({ shoutout: who.clips ? 'ok' : who.status }, location.origin);
    if (!who.clips) return;
    await play(who, settings, { quiet: true });
    if (asked === name) await view.hide();
    if (asked === name) sample();
  }
  addEventListener('hashchange', update);
  sample();
  update();
}

if (location.hash.startsWith('#demo')) demo();
else live(read(location.search));
