import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { choice, privacySignal, saveChoice } from "./metrics";
import { t } from "./locale";
import { widget } from "./surface";

export function AnalyticsChoice() {
  const [open, setOpen] = useState(() => !widget && !choice());
  useEffect(() => {
    const sync = () => setOpen(false);
    window.addEventListener("pv-consent", sync);
    return () => window.removeEventListener("pv-consent", sync);
  }, []);
  if (privacySignal()) return null;
  if (!open)
    return (
      <button id="analytics-settings" onClick={() => setOpen(true)}>
        <ShieldCheck />
        {t("Analytics settings")}
      </button>
    );
  return (
    <aside id="analytics-consent" aria-labelledby="analytics-title">
      <div>
        <strong id="analytics-title">
          <ShieldCheck />
          {t("Optional analytics")}
        </strong>
        <p>
          {t(
            "Count page views, referral sources, games, time played and return visits?",
          )}
          {!widget && (
            <>
              {" "}
              {t("Includes Google Tag Manager.")}{" "}
              <a lang="en" href="/privacy/" target="_blank" rel="noreferrer">
                Privacy policy
              </a>
            </>
          )}
        </p>
      </div>
      <div className="privacy-actions">
        <button id="analytics-decline" onClick={() => saveChoice("decline")}>
          {t("Decline")}
        </button>
        <button id="analytics-accept" onClick={() => saveChoice("allow")}>
          {t("Allow")}
        </button>
      </div>
    </aside>
  );
}
