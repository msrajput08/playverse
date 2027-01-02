// Production only. Advertising preferences are independent of analytics.
(() => {
  const slot = document.querySelector("[data-lesson-ad]");
  if (!slot || window !== window.top || location.origin !== slot.dataset.origin ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;

  const native = slot.dataset.lessonAd === "native";
  const banners = [
    { width: 468, height: 60, key: "4b546cc02b8b94d86bc734abe9950ce3" },
    { width: 320, height: 50, key: "d7998021e7df1d8620aab3edf2ceee08" },
    { width: 300, height: 250, key: "84f9290d7a6426c3dbe8b6bde297c024" },
  ];
  const available = () => slot.parentElement.getBoundingClientRect().width;
  function selectUnit() {
    if (native) return { width: "100%", height: 300 };
    const width = available();
    return banners.find((unit) => unit.width <= width);
  }
  function creativeFor(unit) {
    if (native) return `<script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/fa1d5b431aced3fdaaa1f94242a2fd62"></script>
       <div id="container-fa1d5b431aced3fdaaa1f94242a2fd62"></div>`;
    const options = { ...unit, format: "iframe", params: {} };
    return `<script>window.atOptions = ${JSON.stringify(options)};</script>
       <script data-cfasync="false" src="https://bauval.org/22/${unit.key}"></script>`;
  }

  const allow = slot.querySelector("[data-allow]");
  const dismiss = slot.querySelector("[data-dismiss]");
  const area = slot.querySelector("[data-creative]");
  const settings = slot.querySelector("[data-settings]");
  const key = "playverse.adsterra.v1";
  const duration = 90 * 86400000;
  let active = null, visible = false, editing = false, served = false;
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved?.expires > Date.now() && ["allow","decline"].includes(saved.value)) return saved.value;
    } catch {}
    return null;
  }
  let choice = read();
  function setChoice(value) {
    choice = value;
    editing = false;
    try {
      localStorage.setItem(key, JSON.stringify({value, expires: Date.now() + duration}));
    } catch {
      try { localStorage.removeItem(key); } catch {}
    }
    update();
  }
  function update() {
    const unit = selectUnit();
    if (active && (choice !== "allow" || (!native && available() < active.width))) {
      area.replaceChildren();
      active = null;
    }
    const ask = !choice || editing;
    slot.hidden = !unit && !choice;
    slot.querySelector("p").hidden = !ask;
    slot.querySelector("small").hidden = !ask && !active;
    allow.hidden = dismiss.hidden = !ask;
    settings.hidden = ask;
    if (!visible || !unit || served || editing || choice !== "allow") return;
    served = true;
    active = unit;
    slot.querySelector("small").hidden = false;
    const frame = document.createElement("iframe");
    frame.title = "Adsterra advertisement";
    frame.sandbox = "allow-scripts allow-popups";
    frame.referrerPolicy = "no-referrer";
    frame.width = String(unit.width);
    frame.height = String(unit.height);
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><style>body{margin:0}</style></head><body>${creativeFor(unit)}</body></html>`;
    area.append(frame);
  }
  allow.addEventListener("click", () => setChoice("allow"));
  dismiss.addEventListener("click", () => setChoice("decline"));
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
  window.addEventListener("storage", e => {
    if (e.key === key || e.key === null) sync();
  });
  window.addEventListener("pageshow", e => { if (e.persisted) sync(); });
  new ResizeObserver(update).observe(slot.parentElement);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(slot);
  update();
})();
