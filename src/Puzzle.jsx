import { useEffect, useState, useMemo } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { Seat, Controls, day, textSide } from "./ui";
import { puzzles, ladder } from "./trainer";
import deep from "./deep.json";
import { save, read, sound } from "./tools";
import {
  Flame,
  Share2,
  Infinity as Loop,
  Trophy,
  Check,
  X,
  Lightbulb,
  ArrowRight,
} from "lucide-react";
const today = day();
export function force(game, m) {
  const first = game.move(m);
  if (!first.san.endsWith("+")) {
    game.undo();
    return null;
  }
  let reply = null;
  for (const candidate of game.moves()) {
    game.move(candidate);
    const win = game.moves().some((m) => m.endsWith("#"));
    game.undo();
    if (!win) {
      game.undo();
      return null;
    }
    reply = candidate;
  }
  game.undo();
  return reply;
}
function getDaily() {
  const old = read("daily", null);
  return old?.day === today ? old : { day: today, list: [], missed: false };
}
export default function Puzzle({ settings, paint, stats, progress, go }) {
  const [daily, D] = useState(getDaily),
    [which, W] = useState(
      location.hash === "#deep"
        ? "deep"
        : location.hash === "#ladder"
          ? "ladder"
          : "daily",
    ),
    [deepIndex, B] = useState(() => read("deep", 0)),
    [attempt, T] = useState(0);
  const count = daily.list.length,
    score = daily.list.filter(Boolean).length,
    completed = which === "daily" && count === 5;
  const fen =
    which === "daily"
      ? puzzles(Number(today.replaceAll("-", "")))[Math.min(4, count)]
      : which === "ladder"
        ? ladder(stats.level)
        : deep[deepIndex % deep.length];
  function next(clean) {
    if (which === "daily") {
      const d = {
        ...daily,
        list: [...daily.list, clean && !daily.missed],
        missed: false,
      };
      save("daily", d);
      D(d);
    }
    if (which === "deep") {
      save("deep", deepIndex + 1);
      B(deepIndex + 1);
    }
    progress({
      ...stats,
      level: stats.level + Number(which === "ladder"),
      solved: stats.solved + 1,
    });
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
      key={which + fen + count + attempt}
      {...{ settings, paint, fen, next, which, completed }}
      missed={() => {
        if (which === "daily") {
          let d = { ...daily, missed: true };
          save("daily", d);
          D(d);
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
              <button onClick={() => W("ladder")}>Keep solving</button>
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
    M("Look at " + m.from + " → " + m.to);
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
