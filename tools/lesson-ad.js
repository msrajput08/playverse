// Direct publisher tags. One controller and at most one request per key per document.
(() => {
  "use strict";
  const root = document.querySelector("[data-lesson-ad]");
  if (
    !root ||
    root.dataset.ready ||
    window.top !== window ||
    location.origin !== "https://onlinechess-ten.vercel.app" ||
    location.origin !== root.dataset.origin ||
    !window.IntersectionObserver ||
    !window.ResizeObserver
  )
    return;
  root.dataset.ready = "true";
  const game = root.closest("#game-sponsor");
  const options = {
    desktop: [468, 60, "4b546cc02b8b94d86bc734abe9950ce3"],
    mobile: [320, 50, "d7998021e7df1d8620aab3edf2ceee08"],
    rectangle: [300, 250, "84f9290d7a6426c3dbe8b6bde297c024"],
    native: [0, 0, "fa1d5b431aced3fdaaa1f94242a2fd62"],
  };
  const one = (selector) => root.querySelector(selector);
  const allow = one("[data-allow]"),
    decline = one("[data-dismiss]"),
    settings = one("[data-settings]"),
    notice = one("[data-notice]");
  const storageKey = "playverse.adsterra.v1";
  const blocked = () =>
    /^#(?:invite=|dashboard)/.test(location.hash) ||
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === "1";
  function read() {
    try {
      const x = JSON.parse(localStorage.getItem(storageKey));
      if (Number.isFinite(x?.expires) && ["allow", "decline"].includes(x.value))
        return x;
    } catch {}
    return null;
  }
  let stalled = false,
    saved = read(),
    editing = false,
    volatile = false,
    busy = false,
    retired = false,
    expiry,
    paused = false;
  const permitted = () =>
    !blocked() && saved?.value === "allow" && saved.expires > Date.now();
  const units = Array.from(root.querySelectorAll("[data-placement]"), (box) => {
    const name = box.dataset.placement;
    const [width, height, key] = options[name];
    const area = box.querySelector("[data-creative]");
    if (width)
      Object.assign(area.style, { width: width + "px", height: height + "px" });
    else area.style.minHeight = "120px";
    return { name, box, area, key, width, height };
  });
  function report(u, state) {
    if (state !== "visible") u.box.dataset.state = state;
    // Local diagnostics only. These are never billable impression counts.
    root.dispatchEvent(
      new CustomEvent("playverse:ad", {
        bubbles: true,
        detail: {
          state,
          format: u.name,
          placement: game
            ? game.hasAttribute("data-result")
              ? "result"
              : "game"
            : "learn",
          screen: innerWidth >= 900 ? "desktop" : "compact",
        },
      }),
    );
  }
  function request(u) {
    busy = u.started = true;
    const script = document.createElement("script");
    script.dataset.cfasync = "false";
    const signal = kind => window.dispatchEvent(new CustomEvent("pv-ad-event",{detail:[kind,u.width?"banner":"native"]}));
    signal("ad_request");
    script.addEventListener("load",()=>signal("ad_load"),{once:true});
    script.addEventListener("error",()=>signal("ad_error"),{once:true});
    let container,
      loaded = false,
      ended = false;
    if (u.width) {
      window.atOptions = {
        key: u.key,
        format: "iframe",
        height: u.height,
        width: u.width,
        params: {},
      };
      script.src = "https://bauval.org/22/" + u.key;
      script.async = false;
    } else {
      container = document.createElement("div");
      container.id = "container-" + u.key;
      u.area.append(container);
      script.async = true;
      script.setAttribute("fetchpriority", "high");
      script.src = "https://bauval.org/21/" + u.key;
    }
    function finish(state, unsafe = false) {
      if (ended) return;
      ended = true;
      clearTimeout(timeout);
      observer.disconnect();
      script.onload = script.onerror = null;
      stalled = unsafe;
      busy = false;
      if (state !== "creative") {
        u.failed = true;
        u.area.replaceChildren();
      }
      report(u, state);
      update();
    }
    function inspect() {
      if (
        loaded &&
        (container
          ? container.querySelector("iframe,img,a")
          : u.area.querySelector("iframe"))
      )
        finish("creative");
    }
    const observer = new MutationObserver(inspect);
    observer.observe(u.area, { childList: true, subtree: true });
    // A delayed script might still read atOptions. Fail closed on ambiguous timeouts.
    const timeout = setTimeout(
      () => finish(loaded ? "empty" : "timeout", true),
      15000,
    );
    u.cancel = () => finish("withdrawn", true);
    script.onerror = () => finish("error");
    script.onload = () => {
      loaded = true;
      report(u, "loaded");
      inspect();
    };
    report(u, "request");
    u.area.append(script);
  }
  function pump() {
    if (
      busy ||
      stalled ||
      paused ||
      retired ||
      editing ||
      !permitted() ||
      document.hidden ||
      !root.isConnected
    )
      return;
    for (const u of units) {
      if (u.started || !u.visible || u.box.hidden) continue;
      const r = u.area.getBoundingClientRect();
      if (
        r.width >= (u.width || 300) &&
        r.height &&
        r.bottom > 0 &&
        r.top < innerHeight &&
        r.left >= 0 &&
        r.right <= innerWidth
      ) {
        request(u);
        break;
      }
    }
  }
  function update() {
    const ok = permitted();
    if (!ok && !retired && units.some((u) => u.started)) {
      retired = true;
      for (const u of units) {
        u.cancel?.();
        u.area.replaceChildren();
      }
    }
    root.hidden = !!blocked();
    const ask = editing || !saved || saved.expires <= Date.now();
    one("p").hidden = allow.hidden = decline.hidden = !ask;
    settings.hidden = ask;
    notice.textContent = retired
      ? ok
        ? "Ads can resume on your next page load."
        : "Ads removed. Reload after playing to unload previously run scripts."
      : "";
    const width = root.clientWidth;
    const dual =
      game &&
      width >= 868 &&
      innerWidth >= 900 &&
      getComputedStyle(game.closest("main") || root).display === "grid";
    const rectangle =
      dual ||
      (game?.hasAttribute("data-result") && width >= 300 && innerHeight >= 520);
    const horizontal =
      game && innerWidth < 900 ? "mobile" : width >= 468 ? "desktop" : "mobile";
    for (const u of units) {
      const selected =
        u.name === "native"
          ? width >= 300
          : u.name === "rectangle"
            ? rectangle
            : (dual || !rectangle) && u.name === horizontal && width >= u.width;
      u.box.hidden =
        !ok || retired || !selected || u.failed || (stalled && !u.started);
    }
    pump();
  }
  function schedule() {
    clearTimeout(expiry);
    if (saved && saved.expires > Date.now())
      expiry = setTimeout(
        schedule,
        Math.min(2147483647, saved.expires - Date.now() + 1),
      );
    update();
  }
  function choose(value) {
    saved = { value, expires: Date.now() + 90 * 86400000 };
    editing = false;
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved));
      volatile = false;
    } catch {
      volatile = true;
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    }
    schedule();
    settings.focus({ preventScroll: true });
  }
  allow.onclick = () => choose("allow");
  decline.onclick = () => choose("decline");
  settings.onclick = () => {
    editing = true;
    update();
    allow.focus();
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const u = units.find((x) => x.area === entry.target);
        u.visible = entry.isIntersecting && entry.intersectionRatio > 0;
        if (u.visible) report(u, "visible");
      }
      pump();
    },
    { threshold: [0, 0.01] },
  );
  const ro = new ResizeObserver(update);
  const mo = new MutationObserver(update);
  function resume() {
    paused = false;
    ro.observe(root);
    if (game)
      mo.observe(game, {
        attributes: true,
        attributeFilter: ["data-result", "hidden"],
      });
    units.forEach((u) => io.observe(u.area));
    if (!volatile) saved = read();
    schedule();
  }
  window.addEventListener("storage", (e) => {
    if (e.key === storageKey || e.key === null) {
      saved = read();
      volatile = editing = false;
      schedule();
    }
  });
  window.addEventListener("pagehide", () => {
    paused = true;
    clearTimeout(expiry);
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) resume();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) resume();
  });
  window.addEventListener("hashchange", update);
  window.addEventListener("resize", update);
  resume();
})();
