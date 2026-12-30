// The thinking part, without a page: the settings in the address, and what a chat line asks for.

// Where the clips come from. server.mjs answers this address on your computer. The answer looks like this:
// { channel, name, picture, game, clips: [{ id, seconds, adult, still }] }   (adult = clip of a game for adults, still = its picture)
export const CLIPS = 'api/shoutout?channel=';

export const LOOKS = { neon: '#ff3d7f', clean: '#ffffff', rain: '#ff9d5c', pixel: '#ff7d9b', tv: '#ffd23f', big: '#ff5a36', palms: '#ff5f7e' };
export const RAIDS = [0, 1, 5, 10, 25, 50]; // smallest raid that gets a shoutout, 0 = none
export const LONGEST = [10, 20, 30, 60]; // seconds

/** "name", "@name" or "twitch.tv/name" -> "name", or '' */
export function channelOf(text) {
  const m = /^(?:(?:https?:\/\/)?(?:www\.|m\.)?twitch\.tv\/|@)?([a-z0-9_]{1,25})(?:[/?#].*)?$/i.exec(String(text).trim());
  return m ? m[1].toLowerCase() : '';
}

/** Settings -> the part of the address after "?". What is left at its usual value is left out. */
export function write(o) {
  const q = new URLSearchParams({ c: o.channel, s: o.look });
  if (o.color !== LOOKS[o.look]) q.set('k', o.color.slice(1));
  if (o.raid !== 1) q.set('r', o.raid);
  if (o.longest !== 30) q.set('l', o.longest);
  if (o.adult) q.set('a', 1);
  if (o.text) q.set('t', o.text);
  return q.toString();
}

export function read(address) {
  const q = new URLSearchParams(address);
  const look = Object.hasOwn(LOOKS, q.get('s') || '') ? q.get('s') : 'neon';
  const oneOf = (key, list, usual) => (q.has(key) && list.includes(Number(q.get(key))) ? Number(q.get(key)) : usual);
  return {
    channel: channelOf(q.get('c') || ''),
    look,
    color: /^[0-9a-f]{6}$/i.test(q.get('k') || '') ? '#' + q.get('k').toLowerCase() : LOOKS[look],
    raid: oneOf('r', RAIDS, 1),
    longest: oneOf('l', LONGEST, 30),
    adult: q.get('a') === '1',
    text: (q.get('t') || '').slice(0, 60),
  };
}

const tagsOf = (text) => Object.fromEntries((text || '').split(';').map((t) => {
  const i = t.indexOf('=');
  return [t.slice(0, i), t.slice(i + 1)];
}));

/**
 * One raw line of Twitch chat -> { name } to show, { stop: true }, or null.
 * Only the streamer and mods can ask. A raid asks by itself.
 */
export function wish(line, smallestRaid) {
  const notice = /^@(\S+) :tmi\.twitch\.tv USERNOTICE #/.exec(line);
  if (notice) {
    const tags = tagsOf(notice[1]);
    const big = smallestRaid && Number(tags['msg-param-viewerCount']) >= smallestRaid;
    const name = tags['msg-id'] === 'raid' && big ? channelOf(tags['msg-param-login'] || '') : '';
    return name ? { name, raid: true } : null;
  }
  const message = /^(?:@(\S+) )?:[^!\s]+!\S+ PRIVMSG #\S+ :(.*)$/.exec(line);
  if (!message) return null;
  const tags = tagsOf(message[1]), text = message[2].trim();
  const badges = (tags.badges || '').split(',').map((b) => b.split('/')[0]);
  const allowed = tags.mod === '1' || ['broadcaster', 'moderator', 'lead_moderator'].some((b) => badges.includes(b));
  if (!allowed) return null;
  if (/^!sostop(\s|$)/i.test(text)) return { stop: true };
  const so = /^!(?:so|shoutout)\s+(\S+)/i.exec(text);
  const name = so ? channelOf(so[1]) : '';
  return name ? { name } : null;
}

/**
 * Which clip plays, and how: 'play', 'still' (only its picture) or 'ask' (Twitch's question stays open until it is clicked).
 * Twitch asks once per browser before clips of games for adults (GTA, Call of Duty). One click in OBS answers it for good.
 * That question never comes up on a raid.
 */
export function pick(clips, { adult, clicked, raid }, random = Math.random) {
  const some = (list) => list[Math.floor(random() * list.length)];
  const calm = clips.filter((c) => !c.adult), hard = clips.filter((c) => c.adult);
  if (!clips.length) return null;
  if (adult && clicked) return { clip: some(clips), how: 'play' };
  if (adult && !raid && hard.length) return { clip: some(hard), how: 'ask' };
  return calm.length ? { clip: some(calm), how: 'play' } : { clip: some(hard), how: 'still' };
}
