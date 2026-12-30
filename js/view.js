// Draws a shoutout: the clip on top, below it the picture, the name, the last game and your text. Styles: overlay.css
const SIGN = 'clipsie.app/shoutout'; // the small line on the card. Your own copy? Change it or leave it empty.

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, part) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * part)).join()})`; };
const isLight = (hex) => { const [r, g, b] = rgb(hex); return (r * 299 + g * 587 + b * 114) / 1000 > 140; };

function make(tag, name, ...inside) {
  const e = document.createElement(tag);
  e.className = name;
  e.append(...inside);
  return e;
}

export function shoutoutView(box) {
  const media = make('div', 'so-media'), time = make('i', 'so-time'), face = make('span', 'so-face');
  const name = make('b', 'so-name'), game = make('span', 'so-game'), text = make('span', 'so-text'), sign = make('small', 'so-sign', SIGN);
  box.classList.add('so');
  box.replaceChildren(
    make('div', 'so-clip', media),
    time,
    make('div', 'so-bar', face, make('div', 'so-who', name, game), make('div', 'so-side', text, sign)),
  );

  return {
    set({ look, color, text: words }) {
      box.dataset.look = look;
      text.textContent = words;
      text.hidden = !words;
      const colors = { a: color, on: isLight(color) ? '#17151f' : '#fff', 'a-line': mix(color, '#ffffff', 0.4), 'a-glow': color + '99', 'a-low': mix(color, '#000000', 0.45) };
      for (const k in colors) box.style.setProperty('--' + k, colors[k]);
    },

    /** who: { name, channel, picture, game }. clip: the element that shows it, or null for somebody without clips. */
    show(who, clip) {
      const portrait = () => {
        const s = make('span', 'so-face');
        s.dataset.first = who.name.slice(0, 1).toUpperCase(); // seen when there is no picture
        if (who.picture) { const i = make('img', ''); i.alt = ''; i.onerror = () => i.remove(); i.src = who.picture; s.append(i); }
        return s;
      };
      name.textContent = who.name;
      game.textContent = who.game || 'twitch.tv/' + who.channel;
      const small = portrait();
      face.dataset.first = small.dataset.first;
      face.replaceChildren(...small.children);
      media.replaceChildren(portrait()); // seen while the clip loads
      this.run(0);
      box.classList.remove('is-off');
      box.classList.add('is-on');
      if (clip) media.append(clip); // only now: Twitch's player starts by itself only in a card that is fully visible
    },

    /** Starts the line that shows how much time is left. */
    run(seconds) {
      time.style.animation = 'none';
      void time.offsetWidth;
      if (seconds) time.style.animation = `so-time ${seconds}s linear both`;
    },

    async hide() {
      box.classList.add('is-off');
      await wait(0.5);
      box.classList.remove('is-on');
      media.replaceChildren();
    },
  };
}
