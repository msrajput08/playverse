import { origin } from "./catalog";
if (
  "serviceWorker" in navigator &&
  window === top &&
  origin === location.origin &&
  !location.pathname.startsWith("/embed")
) {
  const register = async () => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        updateViaCache: "none",
      });
      let updating = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (updating) location.reload();
      });
      function offer() {
        if (
          !registration.waiting ||
          !navigator.serviceWorker.controller ||
          document.getElementById("pv-update")
        )
          return;
        const bar = document.createElement("aside");
        bar.id = "pv-update";
        bar.style.cssText =
          "position:fixed;top:10px;left:50%;transform:translateX(-50%);padding:12px;background:#24342b;border:1px solid #a6c39e;border-radius:12px;z-index:5000;color:white;display:flex;gap:10px";
        const apply = document.createElement("button"),
          later = document.createElement("button");
        apply.textContent = "Update & reload";
        later.textContent = "Later";
        apply.onclick = () => {
          updating = true;
          registration.waiting?.postMessage("activate");
        };
        later.onclick = () => bar.remove();
        bar.append(apply, later);
        document.body.append(bar);
      }
      offer();
      registration.addEventListener("updatefound", () =>
        registration.installing?.addEventListener("statechange", offer),
      );
    } catch {
      /* Unsupported storage or offline first load. */
    }
  };
  if (document.readyState === "complete") register();
  else addEventListener("load", register);
}
