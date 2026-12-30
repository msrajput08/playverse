import { useEffect, useState, useMemo } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { Seat, Controls, day, textSide } from "./ui";
import { force } from "./generate";
import { puzzles, ladder, transform } from "./trainer";
import deep from "./deep.json";
import { save, read, sound } from "./tools";
import { Share2, Check, Lightbulb, ArrowRight } from "lucide-react";
// Generate the next position off the UI thread. On slower devices the
// fallback remains available immediately. Never swap the board mid-solve.
function usePosition(which, level, today, count) {
  const two = which === "deep";
  const cacheKey = "board-" + which + "-" + level;
  const fen = useMemo(() => {
    if (which === "daily")
      return puzzles(Number(today.replaceAll("-", "")))[Math.min(4, count)];
    const base = two
      ? transform(
          deep[(level - 1) % deep.length],
          Boolean(Math.floor((level - 1) / deep.length) % 2),
          Boolean(Math.floor((level - 1) / (deep.length * 2)) % 2),
        )
      : ladder(level);
    return read(cacheKey, base);
  }, [cacheKey, today, count]);
  useEffect(() => {
    if (which === "daily") return;
    const nextKey = "board-" + which + "-" + (level + 1);
    save(cacheKey, fen);
    if (read(nextKey, null)) return;
    let worker;
    try {
      worker = new Worker(new URL("./generator.worker.js", import.meta.url), {
        type: "module",
      });
      worker.onmessage = ({ data }) => {
        if (data && data !== fen) save(nextKey, data);
        worker.terminate();
      };
      worker.postMessage({ level: level + 1, two });
    } catch {}
    try {
      localStorage.removeItem("pv2-board-" + which + "-" + (level - 2));
    } catch {}
    return () => worker?.terminate();
  }, [cacheKey, fen]);
  return fen;
}
export default function Puzzle({ settings, paint, stats, progress }) {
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
    location.hash === "#deep"
      ? "deep"
      : location.hash === "#ladder"
        ? "ladder"
        : "daily",
  );
  const deepIndex = stats.deep || 0;
  const count = daily.list.length,
    score = daily.list.filter(Boolean).length,
    completed = which === "daily" && count === 5;
  const level = which === "deep" ? deepIndex + 1 : stats.level;
  const fen = usePosition(which, level, today, count);
  function next(clean) {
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
    progress(updated);
  }
  const [copied, C] = useState(false),
    [copyText, CopyText] = useState("");
  function share() {
    const text =
      "Playverse Daily Five · " +
      today +
      "\n" +
      daily.list.map((x) => (x ? "🟩" : "🟨")).join("") +
      "  " +
      score +
      "/5 first tries\nCan you beat my board? " +
      location.origin +
      "/#daily";
    if (navigator.share) navigator.share({ text }).catch(() => CopyText(text));
    else if (navigator.clipboard)
      navigator.clipboard
        .writeText(text)
        .then(() => C(true))
        .catch(() => CopyText(text));
    else CopyText(text);
  }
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
          ["daily", "Daily five"],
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
            {name}
          </button>
        ))}
      </div>
      {which === "daily" ? (
        <>
          <span className="kicker">{today} · UTC</span>
          <h2>{completed ? score + " / 5 first tries" : "Daily five"}</h2>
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
                Five positions solved. Share your result without revealing the
                moves.
              </p>
              <button className="primary" onClick={share}>
                <Share2 />
                {copied ? "Copied!" : "Share my result"}
              </button>
              {copyText && <textarea readOnly value={copyText} />}
              <button
                onClick={() => {
                  W("ladder");
                  history.replaceState(null, "", "#ladder");
                }}
              >
                Keep solving
              </button>
            </>
          ) : (
            <p>
              One move to checkmate. Solve without a miss or hint for a green
              square.
            </p>
          )}
        </>
      ) : (
        <>
          <span className="kicker">
            {which === "deep" ? "Forcing lines" : "Endless ladder"}
          </span>
          <h2>Level {which === "deep" ? deepIndex + 1 : stats.level}</h2>
          <p>
            {which === "deep"
              ? "Force checkmate in two moves. Start with a check, then beat the reply."
              : "Find the move that ends the game. Each solve opens another position."}
          </p>
        </>
      )}
    </Round>
  );
}
function Round({
  fen,
  which,
  settings,
  paint,
  next,
  completed,
  missed,
  children,
}) {
  const [g] = useState(() => new Chess(fen)),
    [flipped, F] = useState(g.turn() === "b"),
    [msg, M] = useState(""),
    [hint, H] = useState(""),
    [clean, C] = useState(true),
    [step, S] = useState(0),
    [win, V] = useState(false);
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
        M("Now deliver checkmate.");
        return;
      }
    } else {
      g.move(move);
      if (g.isCheckmate()) {
        V(true);
        M("Checkmate!");
        sound("capture");
        return;
      }
      g.undo();
    }
    sound("hit");
    M("That move does not force mate. Try again.");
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
      "Look at " +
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
              ? "Daily complete"
              : win
                ? "Checkmate"
                : textSide(turn) + " to move"
          }
          hot={!win && !completed}
          style={settings.style}
        />
        <Board
          game={g}
          flip={flipped}
          {...settings}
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
                  ? "Mate in 2 · Check first"
                  : "Mate in one · " + textSide(turn) + " to play")}
            </div>
            {win ? (
              <button className="primary" onClick={() => next(clean)}>
                Continue <ArrowRight />
              </button>
            ) : (
              <button onClick={help}>
                <Lightbulb />
                Show hint
              </button>
            )}
          </>
        )}
      </aside>
    </>
  );
}
