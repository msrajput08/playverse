import { origin, onVercel } from "./frontend";
import { service as liveSite } from "./hosts";
const key = "playverse.analyticsConsent",
  last = "playverse.lastVisit";
let viewed = false,
  visible = null;
export function privacySignal() {
  return navigator.globalPrivacyControl || navigator.doNotTrack === "1";
}
export function choice() {
  try {
    const value = localStorage.getItem(key);
    return value === "allow" || value === "decline" ? value : null;
  } catch {
    return null;
  }
}
export function saveChoice(value) {
  if (privacySignal()) return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Fail closed if the browser blocks storage.
    if (value === "allow") return;
    denied = true;
  }
  if (value === "allow") denied = false;
  dispatchEvent(new Event("pv-consent"));
}
let denied = false;
export function allowed() {
  return (
    !denied &&
    location.origin === origin &&
    !privateInvite &&
    !location.hash.startsWith("#invite=") &&
    !privacySignal() &&
    choice() === "allow"
  );
}
const privateInvite =
  typeof location !== "undefined" && location.hash.startsWith("#invite=");
function send(...events) {
  if (!allowed()) return;
  fetch((onVercel ? "" : liveSite) + "/api/events", {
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
    if (/(^|\.)google\./.test(host)) return "google";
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
  const ua = navigator.userAgent;
  const events = [
    [
      "device",
      /iPad|Tablet|Android(?!.*Mobile)/i.test(ua)
        ? "Tablet"
        : /Mobi|iPhone/i.test(ua)
          ? "Mobile"
          : "Desktop",
    ],
    [
      "os",
      /Android/.test(ua)
        ? "Android"
        : /iPhone|iPad/.test(ua)
          ? "iOS"
          : /Mac/.test(ua)
            ? "Mac"
            : /Windows/.test(ua)
              ? "Windows"
              : /Linux/.test(ua)
                ? "Linux"
                : "Other",
    ],
    [
      "browser",
      /Edg/.test(ua)
        ? "Edge"
        : /Firefox/.test(ua)
          ? "Firefox"
          : /Chrome/.test(ua)
            ? "Chrome"
            : /Safari/.test(ua)
              ? "Safari"
              : "Other",
    ],
    ["page", source()],
    ["distribution", platform],
  ];
  try {
    const today = Math.floor(Date.now() / 86400000),
      before = Number(localStorage.getItem(last));
    const campaign = new URLSearchParams(location.search).get("utm_campaign");
    if (
      /^(launch|chess|daily|puzzles|friends|summer|winter|producthunt|poki|itch|playgama)$/.test(
        campaign || "",
      )
    )
      events.push(["campaign", campaign]);
    if (before !== today) {
      const first = Number(localStorage.getItem(key + ".first")) || today;
      localStorage.setItem(key + ".first", String(first));
      const diff = today - first;
      if ([1, 7, 30].includes(diff)) events.push(["cohort", "D" + diff]);
      if (
        before === 0 ||
        Math.floor((today + 3) / 7) !== Math.floor((before + 3) / 7)
      )
        events.push(["active", "week"]);
      if (
        before === 0 ||
        new Date(today * 86400000).toISOString().slice(0, 7) !==
          new Date(before * 86400000).toISOString().slice(0, 7)
      )
        events.push(["monthly", "month"]);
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
  consent();
  document.addEventListener("visibilitychange", () =>
    document.hidden ? end() : begin(),
  );
  addEventListener("pagehide", end);
  addEventListener("pageshow", begin);
  function consent() {
    if (allowed()) {
      window.enablePlayverseAnalytics?.();
      begin();
    } else {
      const tag = document.getElementById("playverse-gtm");
      if (tag) {
        window.gtag?.("consent", "update", {
          analytics_storage: "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
        tag.remove();
      }
      visible = null;
      viewed = false;
      try {
        if (choice() !== "allow" || privacySignal() || denied) {
          localStorage.removeItem(last);
          localStorage.removeItem(key + ".first");
        }
      } catch {}
    }
  }
  addEventListener("pv-consent", consent);
  addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) {
      dispatchEvent(new Event("pv-consent"));
    }
  });
}
const starts = new Map();
export function dimension(kind, value) {
  if (!import.meta.env.PORTAL) send([kind, value]);
}
export function activity(event, mode) {
  if (import.meta.env.PORTAL) return;
  if (event === "start") {
    starts.set(mode, performance.now());
    send([event, mode]);
  }
  if (event === "finish") {
    const elapsed = starts.has(mode)
      ? Math.min(86400000, Math.round(performance.now() - starts.get(mode)))
      : 0;
    starts.delete(mode);
    send([event, mode, elapsed]);
  }
}
