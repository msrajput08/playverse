import { useState, useEffect } from "react";
import {
  CheckCheck,
  CircleAlert,
  LoaderCircle,
  Radio,
  WifiOff,
} from "lucide-react";
import { t } from "./locale";
import { clockDisplay } from "./match";

export function ClockValue({ ms, hot, received }) {
  const [, tick] = useState(0);
  const left = ms - (hot ? Math.max(0, Date.now() - received) : 0);
  const { text, urgent } = clockDisplay(left, hot);
  const running = hot && left > 0;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => tick((n) => n + 1), urgent ? 50 : 200);
    return () => clearInterval(timer);
  }, [running, urgent]);
  return (
    <bdi dir="ltr" className={urgent ? "timePressure" : undefined}>
      {text}
    </bdi>
  );
}

export function MatchStatus({
  paired,
  offline,
  recovering,
  sending,
  receipt,
  retry,
}) {
  const problem = offline || recovering || receipt === "rejected";
  const Icon = offline
    ? WifiOff
    : recovering || sending
      ? LoaderCircle
      : receipt === "rejected"
        ? CircleAlert
        : receipt === "confirmed"
          ? CheckCheck
          : Radio;
  const label = offline
    ? "Offline"
    : recovering
      ? sending
        ? "Checking move…"
        : "Reconnecting…"
      : sending
        ? "Sending move…"
        : receipt === "rejected"
          ? "Move not played"
          : receipt === "confirmed"
            ? "Move confirmed"
            : "Live";
  return (
    <div className={"matchStatus" + (problem ? " warning" : "")}>
      <span
        role="status"
        aria-atomic="true"
        title={paired ? "WebSocket" : undefined}
      >
        <Icon aria-hidden="true" />
        {t(label)}
      </span>
      {recovering && !offline && (
        <button onClick={retry}>{t("Try again")}</button>
      )}
    </div>
  );
}
