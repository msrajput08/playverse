// Public documents only. Never transmit a URL, referrer, cookie or identifier
// to the aggregate counter. No tags on embeds, previews or private links.
(() => {
  if (
    window.top !== window ||
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === "1" ||
    location.hash.startsWith("#invite=") ||
    /^\/(admin|api|embed|account)(\/|$)/.test(location.pathname) ||
    ![
      "https://onlinechess-ten.vercel.app",
      "https://playverse.minty-12-shar.workers.dev",
    ].includes(location.origin) ||
    window.pvPublicStats
  )
    return;
  window.pvPublicStats = true;
  const vercel = location.hostname === "onlinechess-ten.vercel.app";
  function view() {
    if (document.hidden || document.prerendering) return;
    document.removeEventListener("visibilitychange", view);
    if (location.hash.startsWith("#invite=")) return;
    fetch("/api/view", {
      method: "POST",
      body: "{}",
      keepalive: true,
      referrerPolicy: "no-referrer",
      credentials: "omit",
      headers: { "content-type": "application/json" },
    }).catch(() => {});
    if (!vercel || document.getElementById("playverse-vercel-analytics"))
      return;
    window.va =
      window.va ||
      function () {
        (window.vaq = window.vaq || []).push(arguments);
      };
    window.va("beforeSend", (event) => {
      if (
        location.hash.startsWith("#invite=") ||
        navigator.globalPrivacyControl ||
        navigator.doNotTrack === "1"
      )
        return null;
      if (event.url) {
        const u = new URL(event.url, location.origin);
        if (
          u.hash.startsWith("#invite=") ||
          /^\/(admin|api|embed|account)(\/|$)/.test(u.pathname)
        )
          return null;
        event.url = u.origin + u.pathname;
      }
      return event;
    });
    const tag = document.createElement("script");
    tag.id = "playverse-vercel-analytics";
    tag.defer = true;
    tag.referrerPolicy = "no-referrer";
    tag.src = "/_vercel/insights/script.js";
    document.head.append(tag);
  }
  document.addEventListener("visibilitychange", view);
  view();
  if (vercel)
    window.addEventListener("pv-ad-event", (e) => {
      try {
        if (
          localStorage.getItem("playverse.analyticsConsent") !== "allow" ||
          location.hash.startsWith("#invite=")
        )
          return;
        fetch("/api/events", {
          method: "POST",
          credentials: "omit",
          keepalive: true,
          referrerPolicy: "no-referrer",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ consent: true, events: [e.detail] }),
        }).catch(() => {});
      } catch {}
    });
})();
