# Embed Playverse Chess

Use **Embed Playverse Chess** below the board on the public site to generate your iframe. A guest widget runs computer games, pass-and-play and puzzles without game server credentials. Change the starting mode with the URL. The controls remain available.

```html
<iframe id="chess" title="Playverse Chess"
  src="https://playverse.minty-12-shar.workers.dev/embed/?mode=local&amp;lang=en&amp;theme=walnut&amp;parent=https%3A%2F%2Fexample.org"
  width="100%" height="800" style="border:0;border-radius:16px"
  loading="lazy" referrerpolicy="origin" allowfullscreen></iframe>
```

* mode accepts computer, local, daily, ladder, deep, challenge, studio (3D) or beginner.
* theme accepts grove, fjord, walnut, orchid, onyx or sand.
* lang accepts en, es, hi, pt, de, fr, id or ar.
* parent is optional. Replace the example with your URL-encoded HTTPS origin including any nondefault port and no path. Without an exact origin and matching document referrer the game plays without messaging. Allow the game host in your site's frame-src policy.

```js
const frame = document.getElementById("chess");
const origin = "https://playverse.minty-12-shar.workers.dev";
window.addEventListener("message", event => {
  if (event.origin !== origin || event.source !== frame.contentWindow) return;
  const msg = event.data;
  if (msg?.type === "playverse:resize" && Number.isFinite(msg.height))
    frame.height = Math.min(2200, Math.max(500, msg.height));
  if (msg?.type === "playverse:ready")
    frame.contentWindow.postMessage({ type: "playverse:theme", theme: "fjord" }, origin);
});
```

The widget accepts only theme changes from its verified parent. It never shares identities, moves, results, or storage. Optional analytics count the embed channel in aggregate. The frame may have separate guest progress when the browser partitions storage.
