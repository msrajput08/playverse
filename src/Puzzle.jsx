import { dimension } from "./metrics";
import { useAdBreak } from "./useAdBreak.js";
import { portal, link } from "./surface";
import { track } from "./locale";
import { lang, pageIndex, shareBase, local, t, name, detail } from "./locale";
import { useEffect, useState, useMemo } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { Seat, Controls, day, textSide } from "./ui";
import { force } from "./generate";
import { puzzles, ladder, transform, puzzleId, unseen } from "./trainer";
import originals from "./puzzles.json" with { type: "json" };
import deep from "./deep.json";
import { save, read, sound } from "./tools";
import { Share2, Check, Lightbulb, ArrowRight } from "lucide-react";
// Use a fresh solution when the prefetch is late, never a previously solved
// board. Keep a position stable during a solve, including a wrong move.
function usePosition(which, level, today, count, history, scope) {
  const two = which === "deep",
    daily = which === "daily";
  const index = daily
    ? Number(today.replaceAll("-", "")) * 5 + Math.min(4, count)
    : level;
  const slot = (n) =>
    "board-" + which + "-" + n + (scope === "guest" ? "" : "-" + scope);
  const key = slot(index);
  const [job, Job] = useState(null),
    [retry, Retry] = useState(0);
  const current = useMemo(() => {
    const cached = read(key, null);
    if (daily && count === 5) return cached || puzzles(index)[4];
    const base = daily
      ? puzzles(Math.floor(index / 5))[Math.min(4, count)]
      : two
        ? transform(
            deep[(level - 1) % deep.length],
            Boolean(Math.floor((level - 1) / deep.length) % 2),
            Boolean(Math.floor((level - 1) / (deep.length * 2)) % 2),
          )
        : ladder(level);
    return (
      unseen([cached, base], history) || unseen(two ? deep : originals, history)
    );
  }, [key, count === 5]);
  const fen = current || (job?.key === key ? job.fen : null);
  useEffect(() => {
    if (count === 5 && daily) return;
    if (fen) save(key, fen);
    if (fen && daily) return;
    const target = fen ? index + 1 : index,
      targetKey = slot(target);
    const taken = new Set(history);
    if (fen) taken.add(puzzleId(fen));
    if (fen && unseen([read(targetKey, null)], taken)) return;
    let worker,
      seed = target + retry * 74077,
      aborted = false;
    const advance = () => worker.postMessage({ level: seed++, two });
    function fail() {
      worker?.terminate();
      if (!fen && !aborted) Job({ key, error: true });
    }
    try {
      worker = new Worker(new URL("./generator.worker.js", import.meta.url), {
        type: "module",
      });
      worker.onmessage = ({ data }) => {
        if (aborted) return;
        if (!data || taken.has(puzzleId(data))) {
          advance();
          return;
        }
        save(targetKey, data);
        worker.terminate();
        if (!fen) Job({ key, fen: data });
      };
      worker.onerror = fail;
      advance();
    } catch {
      fail();
    }
    return () => {
      aborted = true;
      worker?.terminate();
    };
  }, [key, fen, retry]);
  useEffect(() => {
    try {
      if (window.pvPlatform?.state)
        delete window.pvPlatform.state[slot(index - 2)];
      else localStorage.removeItem("pv2-" + slot(index - 2));
    } catch {}
  }, [key]);
  return {
    fen,
    failed: job?.key === key && job.error,
    retry: () => {
      Job(null);
      Retry(retry + 1);
    },
  };
}
export default function Puzzle({
  settings,
  paint,
  stats,
  progress,
  profile,
  seen,
}) {
  const [today, DateKey] = useState(day);
  useEffect(() => {
    const t = setInterval(() => DateKey(day()), 15000);
    return () => clearInterval(t);
  }, []);
  const daily =
    stats.daily?.day === today
      ? stats.daily
      : { day: today, list: [], missed: false };
  const [which, W] = useState(
    location.hash === "#deep" || (!location.hash && pageIndex === 7)
      ? "deep"
      : location.hash === "#ladder" ||
          (!location.hash && [5, 6].includes(pageIndex))
        ? "ladder"
        : "daily",
  );
  const deepIndex = stats.deep || 0;
  const count = daily.list.length,
    score = daily.list.filter(Boolean).length,
    completed = which === "daily" && count === 5;
  const level = which === "deep" ? deepIndex + 1 : stats.level;
  const { fen, failed, retry } = usePosition(
    which,
    level,
    today,
    count,
    seen,
    profile?.member ? profile.alias : "guest",
  );
  useEffect(() => {
    if (fen && !completed) track("puzzle_started", which);
  }, [which, fen, completed]);
  function next(clean) {
    window.pvPlatform?.betweenRounds?.();
    const updated = {
      ...stats,
      deep: deepIndex + Number(which === "deep"),
      level: stats.level + Number(which === "ladder"),
      solved: stats.solved + 1,
    };
    if (which === "daily")
      updated.daily = {
        ...daily,
        list: [...daily.list, clean && !daily.missed],
        missed: false,
      };
    progress(updated, puzzleId(fen));
  }
  const [copied, C] = useState(false),
    [copyText, CopyText] = useState("");
  function share() {
    const text =
      "Playverse · " +
      t("Daily Five") +
      " · " +
      today +
      "\n" +
      daily.list.map((x) => (x ? "🟩" : "🟨")).join("") +
      "  " +
      score +
      "/5 · " +
      t("First tries") +
      "\n" +
      shareBase +
      local(8);
    if (navigator.share) navigator.share({ text }).catch(() => CopyText(text));
    else if (navigator.clipboard)
      navigator.clipboard
        .writeText(text)
        .then(() => C(true))
        .catch(() => CopyText(text));
    else CopyText(text);
  }
  if (!fen)
    return (
      <aside className="panel">
        <h2>
          {failed
            ? "Puzzle generation interrupted"
            : "Preparing a fresh puzzle…"}
        </h2>
        {failed && <button onClick={retry}>{t("Try again")}</button>}
        <button onClick={() => W(which === "deep" ? "ladder" : "deep")}>
          Switch puzzle type
        </button>
      </aside>
    );
  return (
    <Round
      key={which + fen + count + level}
      {...{ settings, paint, fen, next, which, completed }}
      missed={() => {
        if (which === "daily") {
          let d = { ...daily, missed: true };
          if (!daily.missed) progress({ ...stats, daily: d });
        }
      }}
    >
      <div className="tabs">
        {[
          ["daily", "Daily Five"],
          ["ladder", "Endless"],
          ["deep", "Mate in 2"],
        ].map(([id, name]) => (
          <button
            className={which === id ? "active" : ""}
            key={id}
            onClick={() => {
              W(id);
              history.replaceState(
                null,
                "",
                id === "daily"
                  ? "#daily"
                  : id === "ladder"
                    ? "#ladder"
                    : "#deep",
              );
            }}
          >
            {t(name)}
          </button>
        ))}
      </div>
      {which === "daily" ? (
        <>
          <span className="kicker">{today} · UTC</span>
          <h2>
            {completed ? score + " / 5 · " + t("First tries") : t("Daily Five")}
          </h2>
          <div className="progress">
            {[0, 1, 2, 3, 4].map((i) => (
              <i
                key={i}
                className={
                  i < count
                    ? daily.list[i]
                      ? "success"
                      : "retry"
                    : i === count
                      ? "current"
                      : ""
                }
              >
                {i < count ? daily.list[i] ? <Check /> : <Lightbulb /> : i + 1}
              </i>
            ))}
          </div>
          {completed ? (
            <>
              <p>
                {name(8)} · {score}/5
              </p>
              {!portal && (
                <button className="primary" onClick={share}>
                  <Share2 />
                  {copied ? t("Copied!") : t("Share")}
                </button>
              )}
              {copyText && <textarea readOnly value={copyText} />}
              <button
                onClick={() => {
                  W("ladder");
                  history.replaceState(null, "", "#ladder");
                }}
              >
                {t("Endless")}
              </button>
            </>
          ) : (
            <p>
              {lang === "en"
                ? "One move to checkmate. Solve without a miss or hint for a green square."
                : detail(8)}
            </p>
          )}
        </>
      ) : (
        <>
          <span className="kicker">
            {which === "deep" ? name(7) : t("Endless")}
          </span>
          <h2>
            {t("Level")} {which === "deep" ? deepIndex + 1 : stats.level}
          </h2>
          <p>
            {lang !== "en"
              ? detail(which === "deep" ? 7 : 6)
              : which === "deep"
                ? "Force checkmate in two moves. Start with a check, then beat the reply."
                : "Find the move that ends the game. Each solve opens another position."}
          </p>
        </>
      )}
      <a className="duel" href={link(lang, 11)}>
        {name(11)} <ArrowRight />
      </a>
    </Round>
  );
}
export function Round({
  fen,
  which,
  settings,
  paint,
  next,
  completed,
  missed,
  onMate,
  children,
}) {
  const [g] = useState(() => new Chess(fen)),
    [flipped, F] = useState(g.turn() === "b"),
    [msg, M] = useState(""),
    [hint, H] = useState(""),
    [clean, C] = useState(true),
    [step, S] = useState(0),
    [win, V] = useState(false);
  useAdBreak(!!fen && (win || completed));
  const two = which === "deep" && !step;
  const turn = g.turn();
  function assist() {
    missed();
    C(false);
  }
  function play(move) {
    H("");
    if (two) {
      const response = force(g, move);
      if (response) {
        g.move(move);
        g.move(response);
        sound("move");
        S(1);
        M(t("Mate in one"));
        return;
      }
    } else {
      g.move(move);
      if (g.isCheckmate()) {
        if (onMate) {
          onMate(clean);
          return;
        }
        track("puzzle_complete", which);
        V(true);
        M(t("Checkmate!"));
        sound("mate");
        return;
      }
      g.undo();
    }
    dimension("failed", which);
    sound("hit");
    M(
      lang === "en"
        ? "That move does not force mate. Try again."
        : t("Try again"),
    );
    assist();
    S(step);
  }
  function help() {
    const correct = g
      .moves()
      .find((m) => (two ? m.endsWith("+") && force(g, m) : m.endsWith("#")));
    if (!correct) return;
    const m = g.move(correct);
    g.undo();
    assist();
    H(m.lan);
    M(
      t("Look at") +
        " " +
        m.from +
        " → " +
        m.to +
        (m.promotion
          ? " · Promote to " +
            { q: "queen", r: "rook", b: "bishop", n: "knight" }[m.promotion]
          : ""),
    );
  }
  function reset() {
    g.load(fen);
    V(false);
    S(0);
    H("");
    M("");
    F(g.turn() === "b");
  }
  return (
    <>
      <div className="boardArea">
        <Seat
          side={turn}
          label={
            completed
              ? which === "race"
                ? name(11)
                : t("Daily Five")
              : win
                ? t("Checkmate")
                : textSide(turn) + " " + t("to move")
          }
          hot={!win && !completed}
          style={settings.style}
        />
        <Board
          game={g}
          flip={flipped}
          {...settings}
          outcome={
            win &&
            !completed && {
              winner: g.turn() === "w" ? "b" : "w",
              label: t("Next puzzle"),
              again: () => next(clean),
            }
          }
          open={!win && !completed}
          play={play}
          hint={hint}
          last={g.history({ verbose: true }).at(-1)}
        />
        <Controls
          flip={() => F(!flipped)}
          paint={paint}
          hint={!win && !completed ? help : null}
        />
      </div>
      <aside className="panel">
        {children}
        {which === "deep" && step === 1 && !win && (
          <button onClick={reset}>Retry from the start</button>
        )}
        {!completed && (
          <>
            <div className={"notice " + (win ? "win" : "")} aria-live="polite">
              {msg ||
                (two
                  ? t("Mate in 2") + " · " + t("Check")
                  : t("Mate in one") + " · " + textSide(turn))}
            </div>
            {win ? (
              <button className="primary" onClick={() => next(clean)}>
                {t("Continue")} <ArrowRight />
              </button>
            ) : (
              <button onClick={help}>
                <Lightbulb />
                {t("Show hint")}
              </button>
            )}
          </>
        )}
      </aside>
    </>
  );
}
