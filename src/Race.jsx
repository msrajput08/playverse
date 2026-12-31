import { portal } from "./surface";
const clockNow = () => window.pvPlatform?.clock() ?? performance.now();
import { track } from "./locale";
import { useState, useEffect, useMemo } from "react";
import { Share2, Timer, ArrowRight, Download } from "lucide-react";
import { Round } from "./Puzzle";
import { local, shareBase, name, detail, t } from "./locale";
import {
  raceBoards,
  formatTime,
  decode,
  encode,
  compare,
  nextStreak,
} from "./race";
import { read, save, sound } from "./tools";
import { day } from "./ui";
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1;
function Clock({ start }) {
  const [ms, update] = useState(0);
  useEffect(() => {
    const tick = setInterval(() => update(clockNow() - start), 100);
    return () => clearInterval(tick);
  }, [start]);
  return <span className="clock">{formatTime(ms)}</span>;
}
function story(result, list) {
  const c = document.createElement("canvas");
  c.width = 1080;
  c.height = 1920;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 1000, 1920);
  grad.addColorStop(0, "#27483a");
  grad.addColorStop(1, "#091110");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.textAlign = "center";
  const text = (str, y, size, color = "#faebd4") => {
    ctx.fillStyle = color;
    ctx.font = "bold " + size + "px Georgia,serif";
    ctx.fillText(str, 540, y, 950);
  };
  text("Playverse Chess", 240, 60, "#e7c185");
  text("♞", 650, 330);
  text(name(11), 800, 90);
  text(result.score + " / 5", 1100, 192);
  list.forEach((hit, i) => {
    ctx.fillStyle = hit ? "#99d89c" : "#f5c573";
    ctx.fillRect(275 + i * 110, 1195, 90, 90);
  });
  text(formatTime(result.ms), 1460, 88, "#e7c185");
  text(new URL(shareBase).hostname, 1700, 40);
  const a = document.createElement("a");
  a.href = c.toDataURL();
  a.download = "playverse-story.png";
  a.click();
}
export default function Race({ settings, paint }) {
  const [target, setTarget] = useState(() => decode(location.hash));
  const [key, K] = useState(() => target?.seed || seed()),
    [start, S] = useState(null),
    [list, L] = useState([]),
    [end, End] = useState(null),
    [copy, C] = useState("");
  const boards = useMemo(() => raceBoards(key), [key]);
  const done = list.length === 5;
  const result = { seed: key, score: list.filter(Boolean).length, ms: end };
  const url = done ? shareBase + local(11) + encode(result) : "";
  const text =
    name(11) + " · " + result.score + "/5 · " + formatTime(end) + "\n" + url;
  function next(clean) {
    if (list.length === 4) {
      const elapsed = Math.max(10, Math.round((clockNow() - start) / 10) * 10);
      track("challenge_complete", "challenge");
      End(elapsed);
      save("race-streak", nextStreak(read("race-streak", null), day()));
    }
    sound("mate");
    L((a) => [...a, clean]);
  }
  function reset(fresh) {
    window.pvPlatform?.betweenRounds?.();
    if (fresh) {
      K(seed());
      setTarget(null);
      history.replaceState(null, "", location.pathname + location.search);
    }
    S(null);
    L([]);
    C("");
    End(null);
  }
  async function share(native) {
    try {
      if (native && navigator.share) {
        await navigator.share({ title: name(11), text });
        track("challenge_shared");
        return;
      }
      await navigator.clipboard.writeText(url);
      track("challenge_copied");
      C(t("Copied!"));
    } catch (e) {
      if (e.name !== "AbortError") C(url);
    }
  }
  const invalid = location.hash.startsWith("#v") && !target;
  return (
    <Round
      key={key + "-" + list.length + "-" + start}
      fen={!start ? undefined : boards[Math.min(list.length, 4)]}
      which="race"
      settings={settings}
      paint={paint}
      missed={() => {}}
      completed={!start || done}
      onMate={next}
    >
      <div className="split">
        <span className="kicker">
          <Timer />
          Playverse · 05
        </span>
        {start && !done && <Clock start={start} />}
      </div>
      <h2>
        {done && target
          ? t(["You lost", "Draw", "You won"][compare(result, target) + 1])
          : name(11)}
      </h2>
      {target && (
        <div className="split">
          <span>{t("Target")}</span>
          <b>
            {target.score}/5 · {formatTime(target.ms)}
          </b>
        </div>
      )}
      {!start ? (
        <>
          <p>{detail(11)}</p>
          {invalid ? (
            <button onClick={() => reset(true)}>{t("New challenge")}</button>
          ) : (
            <button
              className="primary"
              onClick={() => {
                track("challenge_started", "challenge");
                S(clockNow());
              }}
            >
              {t("Start challenge")} <ArrowRight />
            </button>
          )}
        </>
      ) : (
        <>
          <div className="progress">
            {boards.map((fen, i) => (
              <i
                key={fen}
                className={
                  i < list.length
                    ? list[i]
                      ? "success"
                      : "retry"
                    : i === list.length
                      ? "current"
                      : ""
                }
              >
                {i < list.length ? (list[i] ? "✓" : "−") : i + 1}
              </i>
            ))}
          </div>
          {done ? (
            <>
              <div className="split">
                <b>
                  {t("You")} · {result.score}/5
                </b>
                <b>{formatTime(end)}</b>
              </div>
              <small>
                {t("Streak")} · {read("race-streak", {}).n || 1}
              </small>
              {!portal && end <= 86400000 && (
                <>
                  <button className="primary" onClick={() => share(true)}>
                    <Share2 />
                    {t("Share")}
                  </button>
                  <div className="tabs">
                    <button onClick={() => share(false)}>
                      {t("Copy link")}
                    </button>
                    <a
                      className="exit"
                      target="_blank"
                      rel="noreferrer"
                      href={"https://wa.me/?text=" + encodeURIComponent(text)}
                    >
                      WhatsApp
                    </a>
                  </div>
                  {copy &&
                    (copy === url ? (
                      <textarea readOnly value={url} />
                    ) : (
                      <small role="status">{copy}</small>
                    ))}
                </>
              )}
              <button onClick={() => story(result, list)}>
                <Download />
                {t("Download story")}
              </button>
              <div className="tabs">
                <button onClick={() => reset(false)}>{t("Rematch")}</button>
                <button onClick={() => reset(true)}>
                  {t("New challenge")}
                </button>
              </div>
            </>
          ) : (
            <p>
              {t("First tries")} · {result.score}/{list.length}
            </p>
          )}
        </>
      )}
    </Round>
  );
}
