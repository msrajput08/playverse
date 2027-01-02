
(() => {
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

  const available = () =>
    slot.parentElement.getBoundingClientRect().width;

  function selectUnit() {
    if (native) {
      return { width: "100%", height: 300 };
    }

    return banners.find(unit => unit.width <= available());
  }

  function creativeFor(unit) {
    if (native) {
      return `
        <script async data-cfasync="false"
          src="https://bauval.org/21/fa1d5b431aced3fdaaa1f94242a2fd62">
        </script>
        <div id="container-fa1d5b431aced3fdaaa1f94242a2fd62"></div>
      `;
    }

    const options = {
      ...unit,
      format: "iframe",
      params: {}
    };

    return `
      <script>
        window.atOptions = ${JSON.stringify(options)};
      </script>
      <script data-cfasync="false"
        src="https://bauval.org/22/${unit.key}">
      </script>
    `;
  }

  const allow = slot.querySelector("[data-allow]");
  const dismiss = slot.querySelector("[data-dismiss]");
  const area = slot.querySelector("[data-creative]");
  const settings = slot.querySelector("[data-settings]");
  const description = slot.querySelector("p");
  const label = slot.querySelector("small");

  if (!allow || !dismiss || !area || !settings ||
      !description || !label) return;

  const key = "playverse.adsterra.v1";
  const duration = 90 * 86400000;

  let active = null;
  let visible = false;
  let editing = false;
  let served = false;
  let defaultAllowed = false;

  area.style.width = "100%";
  area.style.maxWidth = "100%";
  area.style.overflow = "hidden";
  area.style.background = "transparent";

  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));

      if (
        saved?.expires > Date.now() &&
        ["allow", "decline"].includes(saved.value)
      ) {
        return saved.value;
      }
    } catch {}

    return null;
  }

  let choice = read();

  function effectiveChoice() {
    return choice ?? (defaultAllowed ? "allow" : null);
  }

  async function detectRegionPolicy() {
    try {
      const response = await fetch("/api/ad-policy", {
        credentials: "omit",
        cache: "no-store",
        signal: AbortSignal.timeout(4000)
      });

      if (!response.ok) return;

      const policy = await response.json();

      defaultAllowed = policy.defaultAllowed === true;
    } catch {
      defaultAllowed = false;
    } finally {
      update();
    }
  }

  function removeAd() {
    area.replaceChildren();
    active = null;
  }

  function setChoice(value) {
    choice = value;
    editing = false;

    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          value,
          expires: Date.now() + duration
        })
      );
    } catch {}

    update();
  }

  function update() {
    const unit = selectUnit();
    const permission = effectiveChoice();

    if (
      active &&
      (
        permission !== "allow" ||
        (!native && available() < active.width)
      )
    ) {
      removeAd();
    }

    const ask = !permission || editing;

    slot.hidden = !unit && !permission;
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
      permission !== "allow"
    ) return;

    served = true;
    active = unit;
    label.hidden = false;

    const frame = document.createElement("iframe");

    frame.title = "Adsterra advertisement";
    frame.sandbox = "allow-scripts allow-popups";
    frame.referrerPolicy = "no-referrer";

    frame.setAttribute("scrolling", "no");

    frame.width = String(unit.width);
    frame.height = String(unit.height);

    Object.assign(frame.style, {
      display: "block",
      border: "0",
      padding: "0",
      overflow: "hidden",
      background: "transparent",
      maxWidth: "100%",
      margin: "0 auto"
    });

    frame.srcdoc = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport"
            content="width=device-width, initial-scale=1">
          <meta name="referrer" content="no-referrer">

          <style>
            html, body {
              margin: 0;
              padding: 0;
              overflow: hidden;
              background: transparent;
            }

            iframe {
              border: 0;
              display: block;
              margin: 0 auto;
            }
          </style>
        </head>

        <body>
          ${creativeFor(unit)}
        </body>
      </html>
    `;

    area.append(frame);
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
    choice = read();
    editing = false;
    update();
  }

  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) {
      sync();
    }
  });

  window.addEventListener("pageshow", event => {
    if (event.persisted) {
      sync();
      detectRegionPolicy();
    }
  });

  new ResizeObserver(update).observe(slot.parentElement);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(slot);

  update();
  detectRegionPolicy();
})();
