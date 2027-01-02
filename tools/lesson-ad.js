
// Playverse Chess - Adsterra integration.
// Advertising consent is independent of analytics.

(() => {
  "use strict";

  const slot = document.querySelector("[data-lesson-ad]");

  if (
    !slot ||
    window !== window.top ||
    location.origin !== slot.dataset.origin ||
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === "1"
  ) return;

  const native = slot.dataset.lessonAd === "native";

  const banners = [
    {
      width: 468,
      height: 60,
      key: "4b546cc02b8b94d86bc734abe9950ce3"
    },
    {
      width: 320,
      height: 50,
      key: "d7998021e7df1d8620aab3edf2ceee08"
    },
    {
      width: 300,
      height: 250,
      key: "84f9290d7a6426c3dbe8b6bde297c024"
    }
  ];

  const nativeKey =
    "fa1d5b431aced3fdaaa1f94242a2fd62";

  const allow = slot.querySelector("[data-allow]");
  const dismiss = slot.querySelector("[data-dismiss]");
  const area = slot.querySelector("[data-creative]");
  const settings = slot.querySelector("[data-settings]");
  const description = slot.querySelector("p");
  const label = slot.querySelector("small");

  if (
    !allow ||
    !dismiss ||
    !area ||
    !settings ||
    !description ||
    !label
  ) return;

  const storageKey = "playverse.adsterra.v1";
  const duration = 90 * 86400000;

  let visible = false;
  let editing = false;
  let served = false;
  let active = null;
  let scriptStarted = false;

  Object.assign(area.style, {
    width: "100%",
    maxWidth: "100%",
    overflow: "hidden",
    margin: "0 auto",
    padding: "0",
    textAlign: "center",
    background: "transparent"
  });

  function available() {
    return slot.parentElement
      .getBoundingClientRect().width;
  }

  function selectUnit() {
    if (native) {
      return {
        width: "100%",
        height: 300,
        key: nativeKey
      };
    }

    return banners.find(
      unit => unit.width <= available()
    );
  }

  function readChoice() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(storageKey)
      );

      if (
        saved?.expires > Date.now() &&
        ["allow", "decline"].includes(saved.value)
      ) {
        return saved.value;
      }
    } catch {}

    return null;
  }

  let choice = readChoice();

  function removeAd() {
    area.replaceChildren();
    active = null;
  }

  function setChoice(value) {
    choice = value;
    editing = false;

    let persisted = false;

    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          value,
          expires: Date.now() + duration
        })
      );

      persisted = true;
    } catch {
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    }

    if (value === "decline") {
      removeAd();

      // Reload to stop already executed third-party
      // scripts after advertising consent is withdrawn.
      if (scriptStarted && persisted) {
        location.reload();
        return;
      }
    }

    update();
  }

  function createScript(url) {
    const script = document.createElement("script");

    const signal = kind => window.dispatchEvent(new CustomEvent("pv-ad-event",{detail:[kind,native?"native":"banner"]}));
    signal("ad_request");
    script.addEventListener("load",()=>signal("ad_load"),{once:true});
    script.addEventListener("error",()=>signal("ad_error"),{once:true});
    script.src = url;
    script.setAttribute("data-cfasync", "false");

    script.addEventListener("load", () => {
      console.info(
        "[Playverse Ads] Adsterra script loaded"
      );
    });

    script.addEventListener("error", () => {
      console.warn(
        "[Playverse Ads] Adsterra script failed to load"
      );

      removeAd();
      label.hidden = true;
    });

    return script;
  }

  function loadNativeAd() {
    const container = document.createElement("div");

    container.id = "container-" + nativeKey;

    Object.assign(container.style, {
      width: "100%",
      maxWidth: "100%",
      margin: "0 auto"
    });

    const script = createScript(
      "https://bauval.org/21/" + nativeKey
    );

    script.async = true;
    script.setAttribute("fetchpriority", "high");

    area.append(container);
    area.append(script);
  }

  function loadBannerAd(unit) {
    // Official Adsterra banner configuration.
    window.atOptions = {
      key: unit.key,
      format: "iframe",
      height: unit.height,
      width: unit.width,
      params: {}
    };

    const script = createScript(
      "https://bauval.org/22/" + unit.key
    );

    script.async = false;

    area.append(script);
  }

  function loadAd(unit) {
    if (
      served ||
      !unit ||
      choice !== "allow"
    ) return;

    served = true;
    scriptStarted = true;
    active = unit;

    area.replaceChildren();

    label.hidden = false;

    console.info(
      "[Playverse Ads] Loading",
      native ? "Native Banner" :
        unit.width + "x" + unit.height
    );

    if (native) {
      loadNativeAd();
    } else {
      loadBannerAd(unit);
    }
  }

  function update() {
    const unit = selectUnit();

    if (
      active &&
      (
        choice !== "allow" ||
        (!native && available() < active.width)
      )
    ) {
      removeAd();
    }

    const ask = !choice || editing;

    slot.hidden = !unit && !choice;

    description.hidden = !ask;
    label.hidden = !ask && !active;

    allow.hidden = !ask;
    dismiss.hidden = !ask;
    settings.hidden = ask;

    if (
      !visible ||
      !unit ||
      served ||
      editing ||
      choice !== "allow"
    ) return;

    loadAd(unit);
  }

  allow.addEventListener("click", () => {
    setChoice("allow");
  });

  dismiss.addEventListener("click", () => {
    setChoice("decline");
  });

  settings.addEventListener("click", () => {
    editing = true;
    update();
    allow.focus();
  });

  function sync() {
    choice = readChoice();
    editing = false;

    if (choice !== "allow" && scriptStarted) {
      removeAd();
      location.reload();
      return;
    }

    update();
  }

  window.addEventListener("storage", event => {
    if (
      event.key === storageKey ||
      event.key === null
    ) {
      sync();
    }
  });

  window.addEventListener("pageshow", event => {
    if (event.persisted) sync();
  });

  // Keep provider-generated frames within the ad slot.
  const observer = new MutationObserver(() => {
    area.querySelectorAll("iframe").forEach(frame => {
      frame.setAttribute("scrolling", "no");

      Object.assign(frame.style, {
        display: "block",
        border: "0",
        maxWidth: "100%",
        margin: "0 auto",
        overflow: "hidden"
      });
    });
  });

  observer.observe(area, {
    childList: true,
    subtree: true
  });

  new ResizeObserver(update).observe(
    slot.parentElement
  );

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(slot);

  update();
})();
