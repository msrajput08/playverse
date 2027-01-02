// Keep game assets behind the SDK handshake. Report completed bootstrap stages.
const id = import.meta.env.PORTAL;
const limit = (work, ms = 9000) =>
  Promise.race([
    work,
    new Promise((_, reject) =>
      setTimeout(() => reject(Error("SDK timeout")), ms),
    ),
  ]);
const held = new Set();
let pendingBreak = false;
let pausedAt = 0,
  lost = 0,
  playing = false,
  reported = false,
  ready = false;
const root = document.getElementById("root");
const adapter = (window.pvPlatform = {
  paused: false,
  muted: false,
  clock: () => (pausedAt || performance.now()) - lost,
  activity(kind, mode) {
    playing = kind === "start";
    notify();
    if (
      kind === "finish" &&
      ["computer", "local", "challenge", "daily", "deep", "ladder"].includes(
        mode,
      )
    )
      pendingBreak = true;
  },
  betweenRounds() {
    if (!pendingBreak) return;
    pendingBreak = false;
    safe(() => adapter.ad?.());
  },
  ready() {
    if (ready) return;
    ready = true;
    progress(100);
    safe(() => adapter.loaded?.());
    notify();
  },
});
function safe(fn) {
  try {
    Promise.resolve(fn()).catch(() => {});
  } catch {}
}
function notify() {
  const on = ready && playing && !adapter.paused;
  if (reported !== on) {
    reported = on;
    safe(() => adapter.play?.(on));
  }
}
function hold(reason, value) {
  value ? held.add(reason) : held.delete(reason);
  if (adapter.paused === !!held.size) return;
  adapter.paused = root.inert = !!held.size;
  if (held.size) pausedAt = performance.now();
  else {
    lost += performance.now() - pausedAt;
    pausedAt = 0;
  }
  notify();
  dispatchEvent(new Event("pv-pause"));
}
function progress(n) {
  safe(() => adapter.progress?.(n));
}
document.addEventListener("visibilitychange", () =>
  hold("tab", document.hidden),
);
hold("tab", document.hidden);
addEventListener("pagehide", () => {
  hold("page", true);
  adapter.flush?.();
});
addEventListener("pageshow", () => hold("page", false));
document.addEventListener("contextmenu", (e) => e.preventDefault());
function script(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    tag.onload = resolve;
    tag.onerror = reject;
    tag.src = src;
    document.head.append(tag);
  });
}
async function playgama(b) {
  const state = (adapter.state = Object.create(null));
  await limit(b.initialize());
  adapter.language = b.platform.language?.toLowerCase().split(/[-_]/)[0];
  adapter.muted = b.platform.isAudioEnabled === false;
  hold("platform", b.platform.isPaused);
  b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, (value) =>
    hold("platform", value),
  );
  b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, (value) => {
    adapter.muted = !value;
  });
  b.advertisement.on(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, (value) =>
    hold("ad", ["loading", "opened"].includes(value)),
  );
  adapter.loaded = () => b.platform.sendMessage("game_ready");
  adapter.play = (on) =>
    b.platform.sendMessage(on ? "gameplay_started" : "gameplay_stopped");
  adapter.progress = (n) => b.setGameLoadingProgress(n);
  adapter.ad = () => {
    if (b.advertisement.isInterstitialSupported && !adapter.paused)
      b.advertisement.showInterstitial("level_completed");
  };
  progress(0);
  const key = "playverse_v2";
  const values = await limit(b.storage.get([key]), 5000);
  let saved = Array.isArray(values) ? values[0] : (values?.[key] ?? values);
  if (typeof saved === "string") saved = JSON.parse(saved);
  if (saved && typeof saved === "object" && !Array.isArray(saved))
    Object.assign(state, saved);
  let timer,
    dirty = false;
  adapter.flush = () => {
    clearTimeout(timer);
    if (!dirty) return;
    dirty = false;
    safe(async () => {
      try {
        await b.storage.set([key], [JSON.stringify(state)]);
      } catch {
        dirty = true;
      }
    });
  };
  adapter.changed = () => {
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(adapter.flush, 650);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) adapter.flush();
  });
}
async function setup() {
  if (id === "playgama") return playgama(window.bridge);
  if (id === "gamepix") {
    const gp = window.GamePix;
    gp.events.on("pause", () => hold("platform", true));
    gp.events.on("resume", () => hold("platform", false));
    adapter.progress = (n) => gp.lifecycle.loading(n);
    let loaded;
    adapter.loaded = () => (loaded = gp.lifecycle.loaded());
    adapter.play = async (on) => {
      if (on) {
        await loaded;
        gp.lifecycle.gameStart();
      }
    };
    adapter.ad = () => gp.ads.interstitial();
    progress(0);
  }
  if (id === "poki") {
    const sdk = window.PokiSDK;
    await limit(sdk.init());
    adapter.loaded = () => sdk.gameLoadingFinished();
    adapter.play = (on) => (on ? sdk.gameplayStart() : sdk.gameplayStop());
    adapter.ad = async () => {
      hold("ad", true);
      try {
        await sdk.commercialBreak();
      } finally {
        hold("ad", false);
      }
    };
  }
  if (id === "crazygames") {
    const sdk = window.CrazyGames.SDK;
    await limit(sdk.init());
    sdk.game.loadingStart();
    adapter.loaded = () => sdk.game.loadingStop();
    adapter.play = (on) =>
      on ? sdk.game.gameplayStart() : sdk.game.gameplayStop();
    const settings = (s) => (adapter.muted = !!s.muteAudio);
    settings(sdk.game.settings || {});
    sdk.game.addSettingsChangeListener?.(settings);
  }
  if (id === "y8" && import.meta.env.Y8_APP_ID) {
    const init = new Promise((resolve) =>
      addEventListener("y8sdk.ready", () => resolve(), { once: true }),
    );
    await limit(
      Promise.all([
        init,
        script("https://cdn.y8.com/minimal-sdk/2-0/y8.min.js"),
      ]),
    );
    window.y8
      .sdk()
      .init({ appId: import.meta.env.Y8_APP_ID, autoLogin: false });
  }
  if (id === "gamedistribution" && import.meta.env.GD_GAME_ID) {
    window.GD_OPTIONS = {
      gameId: import.meta.env.GD_GAME_ID,
      onEvent: (e) => {
        if (e.name === "SDK_GAME_PAUSE" || e.name === "SDK_GAME_START")
          hold("ad", e.name === "SDK_GAME_PAUSE");
      },
    };
    await limit(script("https://html5.api.gamedistribution.com/main.min.js"));
    adapter.ad = () => window.gdsdk?.showAd(window.gdsdk.AdType.Interstitial);
  }
}
try {
  await setup();
} catch {
  console.warn("Platform service unavailable. Guest play remains available.");
}
// Sandboxed portals may block all storage. Keep both boards in this iframe
// for the current session without contacting another origin or overriding Bridge.
if (!adapter.state) {
  try {
    if (!window.localStorage) adapter.state = Object.create(null);
  } catch {
    adapter.state = Object.create(null);
  }
}
progress(25);
try {
  await import("../src/app.jsx");
  if (!ready) progress(75);
} catch {
  root.textContent = "Game files could not load. ";
  const retry = document.createElement("button");
  retry.textContent = "Retry";
  retry.onclick = () => location.reload();
  root.append(retry);
}
