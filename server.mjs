// Shows this folder at http://localhost:8080 and gets the clips. Start it with: node server.mjs
// Needs Node 18 or newer, nothing else. Another port: node server.mjs 9000
//
// Twitch's API needs a key, so the list of clips comes from clipsie.app, which asks Twitch. It gets the name of the channel
// that is shouted out, nothing else. A browser may not ask clipsie.app from another address, that is why this file does it.
// You have your own key? Answer /api/shoutout yourself, js/core.js says what the answer looks like.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const PORT = Number(process.argv[2]) || 8080;
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', webp: 'image/webp', png: 'image/png' };

createServer(async (request, response) => {
  const send = (status, type, body) => { response.writeHead(status, { 'Content-Type': type }); response.end(body); };
  try {
    const url = new URL(request.url, 'http://localhost');

    if (url.pathname === '/api/shoutout') {
      const answer = await fetch('https://clipsie.app/api/shoutout?channel=' + encodeURIComponent(url.searchParams.get('channel') || ''), { signal: AbortSignal.timeout(20000) });
      return send(answer.status, 'application/json', await answer.text());
    }

    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = /^\/(?:[\w-]+\/)*[\w-]+\.(\w+)$/.exec(path); // only plain names, so nothing outside this folder
    if (!file || !TYPES[file[1]]) return send(404, 'text/plain', 'Not found');
    send(200, TYPES[file[1]], await readFile(new URL('.' + path, import.meta.url)));
  } catch (e) {
    send(e.code === 'ENOENT' ? 404 : 502, 'text/plain', e.code === 'ENOENT' ? 'Not found' : 'No answer');
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Open http://localhost:${PORT} in your browser. Stop with Ctrl+C.`));
