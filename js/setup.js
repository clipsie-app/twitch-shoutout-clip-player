// The settings page. The preview is the real overlay in a frame; its settings travel in the hash.
import { LONGEST, LOOKS, RAIDS, channelOf, write } from './core.js';

const $ = (id) => document.getElementById(id);
const frame = $('frame');
let ownColor = false, tried = '', n = 0;

for (const r of RAIDS) $('raid').add(new Option(r === 0 ? 'No shoutout' : r === 1 ? 'Always' : `From ${r} viewers`, r, r === 1, r === 1));
for (const l of LONGEST) $('longest').add(new Option(`Up to ${l} seconds`, l, l === 30, l === 30));

const settings = () => ({
  channel: channelOf($('channel').value),
  look: $('look').value,
  color: $('color').value,
  raid: Number($('raid').value),
  longest: Number($('longest').value),
  adult: $('adult').value === '1',
  text: $('text').value.trim(),
});

function update() {
  const o = settings();
  $('url').value = o.channel ? new URL('overlay.html?' + write(o), location.href).href : '';
  $('copy').disabled = !o.channel;
  $('once').hidden = !o.adult;
  frame.contentWindow.location.replace('overlay.html#demo&' + write(o) + (tried ? '&p=' + tried : ''));
}

$('settings').addEventListener('input', (e) => {
  if (e.target.id === 'color') ownColor = true;
  if (e.target.id === 'look' && !ownColor) $('color').value = LOOKS[$('look').value];
  update();
});
$('settings').addEventListener('submit', (e) => e.preventDefault());

$('try').addEventListener('submit', (e) => {
  e.preventDefault();
  const who = channelOf($('who').value) || settings().channel;
  if (!who) { $('message').textContent = 'Type a channel first.'; return; }
  $('message').textContent = 'Looking for a clip';
  tried = who + '.' + ++n;
  update();
});

addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || e.data.shoutout === undefined) return;
  $('message').textContent = {
    ok: 'In OBS: width 1280, height 880',
    404: 'No answer for this channel. Is the name right, and does server.mjs run?',
    429: 'Too many requests. Try again in a minute.',
  }[e.data.shoutout] || 'Twitch isn’t answering. Try again in a minute.';
});

$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('url').value); } catch (_) { $('url').select(); document.execCommand('copy'); }
  $('copy').textContent = 'Copied';
  setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500);
});

$('color').value = LOOKS[$('look').value];
frame.addEventListener('load', update, { once: true });
frame.src = 'overlay.html#demo&' + write(settings());
