import { origin } from "./catalog";
import { service as liveSite } from "./hosts";
const key = "playverse.analyticsConsent",
  last = "playverse.lastVisit";
let viewed = false,
  visible = null;
function allowed() {
  try {
    return (
      location.origin === origin &&
      !location.hash.startsWith("#invite=") &&
      !navigator.globalPrivacyControl &&
      navigator.doNotTrack !== "1" &&
      localStorage.getItem(key) === "allow"
    );
  } catch {
    return false;
  }
}
function send(...events) {
  if (!allowed()) return;
  fetch(liveSite + "/api/events", {
    method: "POST",
    credentials: "omit",
    keepalive: true,
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ consent: true, events }),
  }).catch(() => {});
}
function source() {
  try {
    const u = new URL(document.referrer);
    if (u.origin === origin) return "internal";
    const host = u.hostname;
    if (/(^|\.)(google|bing|duckduckgo|yahoo)\./.test(host)) return "search";
    if (
      /(^|\.)(facebook|instagram|whatsapp|reddit|x|youtube|t\.co)\b/.test(host)
    )
      return "social";
    if (
      /(^|\.)(poki|crazygames|playgama|itch|y8|gamepix|gamedistribution)\./.test(
        host,
      )
    )
      return "games";
    return "other";
  } catch {
    return "direct";
  }
}
function begin() {
  if (!allowed() || document.hidden) return;
  visible ??= performance.now();
  if (viewed) return;
  viewed = true;
  const channel = new URLSearchParams(location.search).get("utm_source");
  const platform = /^\/embed\/?$/.test(location.pathname)
    ? "embed"
    : [
          "playgama",
          "itch",
          "poki",
          "crazygames",
          "y8",
          "gamepix",
          "gamedistribution",
        ].includes(channel)
      ? channel
      : "web";
  const events = [
    ["page", source()],
    ["distribution", platform],
  ];
  try {
    const today = Math.floor(Date.now() / 86400000),
      before = Number(localStorage.getItem(last));
    if (before !== today) {
      events.push([
        "visit",
        !before
          ? "new"
          : today - before === 1
            ? "yesterday"
            : today - before <= 7
              ? "week"
              : "later",
      ]);
      localStorage.setItem(last, String(today));
    }
  } catch {}
  send(...events);
}
function end() {
  if (visible !== null)
    send([
      "session",
      "visible",
      Math.min(86400000, Math.round(performance.now() - visible)),
    ]);
  visible = null;
}
export function initMetrics() {
  if (location.origin !== origin) return;
  begin();
  document.addEventListener("visibilitychange", () =>
    document.hidden ? end() : begin(),
  );
  addEventListener("pagehide", end);
  addEventListener("pageshow", begin);
  function consent() {
    if (allowed()) begin();
    else {
      visible = null;
      viewed = false;
      try {
        localStorage.removeItem(last);
      } catch {}
    }
  }
  addEventListener("pv-consent", consent);
  addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) {
      consent();
      if (!allowed() && document.getElementById("playverse-gtm"))
        location.reload();
    }
  });
}
export function activity(event, mode) {
  if (import.meta.env.PORTAL) return;
  if (event === "start" || event === "finish") send([event, mode]);
}
