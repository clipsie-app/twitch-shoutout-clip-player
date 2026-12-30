# Twitch shoutout clip player for OBS

Somebody raids you, and one of their clips plays on your stream with name, picture and last game. Or you or a mod type `!so name`. Free, MIT, one browser source, no login.

![A mod types !so in chat, and a clip of that streamer plays on the stream](demo.gif)

The streams in the picture are our own cartoons.

## Quick start

1. In OBS, click **+** under **Sources** and choose **Browser**.
2. Paste this as **URL**, with your own channel at the end:
   ```
   https://clipsie.app/shoutout-overlay?t=Go+follow!&c=yourchannel
   ```
3. Set the width to 1280 and the height to 880, and tick **Control audio via OBS**.
4. Put the source at the top of the list. It stays invisible until the next shoutout.
5. Test it: type `!so` and a channel in your chat.

You want to click your settings together and see a preview? [Use the settings page](https://clipsie.app/tools/twitch-shoutout-clips).

## Chat commands

| Type | Who | What happens |
| --- | --- | --- |
| `!so name` or `!shoutout name` | You and your mods | A clip of that channel plays. `@name` and a twitch.tv link work too. |
| `!sostop` | You and your mods | The clip stops, and the waiting ones are dropped. |

A raid starts a shoutout by itself.

## Options

Add them to the address with `&`.

| Option | What it does | Values | Without it |
| --- | --- | --- | --- |
| `c` | Your Twitch channel | name | needed |
| `s` | Look | `neon` `clean` `rain` `pixel` `tv` `big` `palms` | `neon` |
| `k` | Colour, without the # | like `ff3d7f` | the colour of the look |
| `r` | Smallest raid that gets a shoutout | `0` (none) `1` `5` `10` `25` `50` | `1` |
| `l` | Longest time a clip plays, in seconds | `10` `20` `30` `60` | `30` |
| `t` | Text on the card | up to 60 characters | no text |
| `a` | Play clips of games for adults | `1` | shows a picture of the clip |

## With Streamer.bot, StreamElements or Nightbot

You don't have to connect anything. The overlay reads your chat itself.

- Your bot already has a `!so` command? Keep it. The bot writes in chat, and the clip plays on stream.
- Your bot should start the clip? Let it write `!so name` in chat. It has to be a mod, or write with your own account.
- Your bot already plays clips? Switch one of the two off, or you get two clips.

## How it works

- The overlay reads the public Twitch chat without an account. Raids are announced there too.
- It asks clipsie.app for the clips of the channel, because Twitch's API needs a key.
- It plays a random one of the 20 most viewed clips of the last 90 days. If there are none, it takes an older one. Somebody without clips gets a card with name, picture and game.
- The clip runs in Twitch's own player.
- A raid and an `!so` for the same channel within a minute count as one shoutout. Up to five wait in line.

## Host it yourself

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install or build.

```
git clone https://github.com/clipsie-app/twitch-shoutout-clip-player
cd twitch-shoutout-clip-player
node server.mjs
```

Open `http://localhost:8080`, choose your settings and copy the address into OBS. Keep the server running while you stream.

- `server.mjs` shows the files and passes the question for clips on to clipsie.app. It sends the name of the channel that gets the shoutout, nothing else.
- On a host for plain files, such as GitHub Pages, the page opens but finds no clips: clipsie.app doesn't answer browsers on other addresses. A double click on the file doesn't work either, because Twitch's player needs a web address.
- You have your own Twitch key? Answer `/api/shoutout` yourself. `js/core.js` says what the answer looks like.
- The small line `clipsie.app/shoutout` on the card is in `js/view.js`. In your own copy you can change it or take it out.

| File | What it is |
| --- | --- |
| `overlay.html`, `overlay.css` | What OBS loads |
| `index.html`, `style.css` | The settings page |
| `js/core.js` | Settings, chat commands and the choice of the clip |
| `js/overlay.js`, `js/view.js` | Chat, waiting line and the card |
| `server.mjs` | The small server |

## Known limits

- **Clips of games for adults:** Twitch asks for a click before clips of games such as GTA or Call of Duty. That's why you see a picture of the clip instead. To play them, add `&a=1`, type `!so` and a channel that plays GTA, right-click the source in OBS, choose **Interact** and click **Start Watching**. Twitch asks once.
- **Nothing may cover the clip:** Twitch's player stops when something lies on top of it inside the page. Keep that in mind when you change the design.
- **Number of lookups:** clipsie.app looks up at most 60 channels an hour for one connection.
- **No sound?** Tick **Control audio via OBS** in the source. The clip then has its own slider in the audio mixer.

## Made by Clipsie

[Clipsie](https://clipsie.app/s/ghp) watches your Twitch stream, finds the best moments and turns them into vertical clips with captions for TikTok and YouTube Shorts. The first clip is free, no card.

Problems or ideas: open an issue. Not affiliated with Twitch or OBS.
