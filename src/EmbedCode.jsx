import { origin } from "./frontend";
import { useState } from "react";
import { lang } from "./locale";
import { themes, modes } from "./surface";
export function EmbedCode() {
  const params = new URLSearchParams(location.search);
  const [mode, M] = useState(
    Object.hasOwn(modes, params.get("mode")) ? params.get("mode") : "computer",
  );
  const [theme, T] = useState(
    themes.includes(params.get("theme")) ? params.get("theme") : "walnut",
  );
  const [parent, P] = useState(""),
    [message, S] = useState("");
  let host;
  try {
    const u = new URL(parent);
    if (u.protocol === "https:") host = u.origin;
  } catch {}
  const query = new URLSearchParams({
    mode,
    theme,
    lang,
    ...(host ? { parent: host } : {}),
  });
  const code = `<iframe title="Playverse Chess" src="${origin}/embed/?${query.toString().replaceAll("&", "&amp;")}" width="100%" height="800" style="border:0;border-radius:16px" loading="lazy" referrerpolicy="origin" allowfullscreen></iframe>`;
  return (
    <details className="embedCode" onChange={() => S("")}>
      <summary>Embed Playverse Chess</summary>
      <div>
        <label>
          Starting mode
          <select value={mode} onChange={(e) => M(e.target.value)}>
            {Object.keys(modes).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Board
          <select value={theme} onChange={(e) => T(e.target.value)}>
            {themes.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Your site for resize events (optional)
          <input
            type="url"
            placeholder="https://example.com"
            value={parent}
            onChange={(e) => P(e.target.value)}
          />
        </label>
      </div>
      {parent && !host && <p>Enter an HTTPS address to enable messaging.</p>}
      <textarea
        readOnly
        aria-label="Iframe code"
        onFocus={(e) => e.target.select()}
        value={code}
      />
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            S("Copied");
          } catch {
            S("Select the code and copy it manually.");
          }
        }}
      >
        Copy iframe code
      </button>{" "}
      <span role="status">{message}</span>
    </details>
  );
}
