// Copied by the Vercel production build only when explicitly enabled.
// No third-party request or stored preference before a per-page opt-in.
(() => {
  const slot = document.querySelector("[data-lesson-ad]");
  if (!slot || window !== window.top || location.origin !== slot.dataset.origin ||
      navigator.globalPrivacyControl || navigator.doNotTrack === "1") return;

  const native = slot.dataset.lessonAd === "native";
  const creative = native
    ? `<script async fetchpriority="high" data-cfasync="false" src="https://bauval.org/21/fa1d5b431aced3fdaaa1f94242a2fd62"></script>
       <div id="container-fa1d5b431aced3fdaaa1f94242a2fd62"></div>`
    : `<script>
         window.atOptions = { key: "4b546cc02b8b94d86bc734abe9950ce3", format: "iframe", height: 60, width: 468, params: {} };
       </script>
       <script data-cfasync="false" src="https://bauval.org/22/4b546cc02b8b94d86bc734abe9950ce3"></script>`;

  const allow = slot.querySelector("[data-allow]");
  const dismiss = slot.querySelector("[data-dismiss]");
  const area = slot.querySelector("[data-creative]");
  const fits = () => native || slot.parentElement.getBoundingClientRect().width >= 468;
  let closed = false;
  function close() {
    closed = true;
    area.replaceChildren();
    slot.hidden = true;
    observer.disconnect();
  }
  const observer = new ResizeObserver(() => {
    if (closed) return;
    if (!fits() && area.firstChild) return close();
    slot.hidden = !fits();
  });
  // Observe the parent since a hidden slot has no width.
  observer.observe(slot.parentElement);
  slot.hidden = !fits();
  allow.addEventListener("click", () => {
    if (closed || area.firstChild || !fits()) return;
    const frame = document.createElement("iframe");
    frame.title = "Adsterra advertisement";
    frame.sandbox = "allow-scripts allow-popups";
    frame.referrerPolicy = "no-referrer";
    frame.width = native ? "100%" : "468";
    frame.height = native ? "300" : "60";
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><style>body{margin:0}</style></head><body>${creative}</body></html>`;
    slot.querySelector("p").hidden = true;
    allow.hidden = true;
    dismiss.textContent = "Remove ad";
    area.append(frame);
  });
  dismiss.addEventListener("click", close);
  window.addEventListener("pagehide",close,{once:true});
})();
