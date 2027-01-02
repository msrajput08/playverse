import { origin } from "./frontend";

if (
  "serviceWorker" in navigator &&
  window === top &&
  origin === location.origin &&
  !location.pathname.startsWith("/embed")
) {
  // The browser keeps the current controller until its last tab closes.
  // Never force a reload or an activation in the middle of a match.
  async function register() {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        updateViaCache: "none",
      });
      let checked = Date.now();
      function check() {
        if (
          document.hidden ||
          !navigator.onLine ||
          registration.installing ||
          Date.now() - checked < 60 * 60 * 1000
        )
          return;
        checked = Date.now();
        registration.update().catch(() => {});
      }
      document.addEventListener("visibilitychange", check);
      window.addEventListener("online", check);
    } catch {
      // Storage may be unavailable. The current game still works online.
    }
  }
  if (document.readyState === "complete") register();
  else addEventListener("load", register, { once: true });
}
