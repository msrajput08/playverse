// Copied by the Vercel production build only when explicitly enabled.
// No third-party request or stored preference before a per-page opt-in.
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
  let active = null;
  let closed = false;
  function close() {
    closed = true;
    area.replaceChildren();
    slot.hidden = true;
    observer.disconnect();
  }
  const observer = new ResizeObserver(() => {
    if (closed) return;
    // Never reload or swap an impression automatically on resize.
    if (active) {
      if (!native && available() < active.width) close();
      return;
    }
    slot.hidden = !selectUnit();
  });
  // Observe the parent since a hidden slot has no width.
  observer.observe(slot.parentElement);
  slot.hidden = !selectUnit();
  allow.addEventListener("click", () => {
    if (closed || active) return;
    const unit = selectUnit();
    if (!unit) return;
    active = unit;
    const frame = document.createElement("iframe");
    frame.title = "Adsterra advertisement";
    frame.sandbox = "allow-scripts allow-popups";
    frame.referrerPolicy = "no-referrer";
    frame.width = String(unit.width);
    frame.height = String(unit.height);
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><style>body{margin:0}</style></head><body>${creativeFor(unit)}</body></html>`;
    slot.querySelector("p").hidden = true;
    allow.hidden = true;
    dismiss.textContent = "Remove ad";
    area.append(frame);
  });
  dismiss.addEventListener("click", close);
  window.addEventListener("pagehide",close,{once:true});
})();
