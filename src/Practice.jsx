import { useEffect, useRef, useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { Chess } from "chess.js";
import { ChevronRight, RotateCcw, Target, X } from "lucide-react";
import { Board } from "./Board";
import { sound } from "./tools";
import { t, lang } from "./locale";
import { search } from "./fish";

function evaluation(cp) {
  if (cp == null) return "…";
  if (Math.abs(cp) >= 9000) {
    const distance = 10000 - Math.abs(cp);
    return (cp < 0 ? "−" : "+") + "M" + (distance || "");
  }
  return new Intl.NumberFormat(lang, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: "exceptZero",
  }).format(cp / 100);
}

// Evaluate both continuations with the same search time. Each position has
// the opponent on move, so negate UCI scores for the practising player.
function evaluateAfter(position, answer) {
  if (position.isGameOver()) {
    answer(position.isCheckmate() ? 10000 : 0);
    return;
  }
  return search(position.fen(), 20, 220, (lan, score) => {
    answer(lan && score != null ? -score : null);
  });
}

function Attempt({ move, best, next }) {
  const [attempt, setAttempt] = useState(null);
  const [scores, setScores] = useState(null);
  const board = useMemo(
    () => new Chess(attempt?.after || move.before),
    [move, attempt],
  );
  const replay = () => {
    setAttempt(null);
    setScores(null);
  };
  useEffect(() => {
    if (!attempt) return;
    let stopAlternative;
    const stopOriginal = evaluateAfter(new Chess(move.after), (original) => {
      if (attempt.san === move.san) setScores([original, original]);
      else
        stopAlternative = evaluateAfter(board, (alternative) =>
          setScores([original, alternative]),
        );
    });
    return () => {
      stopOriginal?.();
      stopAlternative?.();
    };
  }, [attempt, move, board]);
  const error = scores?.includes(null);
  const feedback = !attempt
    ? t("Find a better move")
    : !scores
      ? t("Thinking…")
      : error
        ? t("Analysis interrupted")
        : attempt.san === move.san
          ? t("Same move")
          : attempt.san === best
            ? t("Engine choice")
            : scores[1] > scores[0] + 20
              ? t("Improved")
              : scores[1] < scores[0] - 20
                ? t("Try again")
                : t("Similar result");
  return (
    <>
      <div className="drillTurn">
        <span>
          {t(move.color === "w" ? "White" : "Black")} ·{" "}
          {move.before.split(" ")[5]}
          {move.color === "w" ? "." : "…"} {move.san}
        </span>
        <strong aria-live="polite">{feedback}</strong>
      </div>
      <Board
        game={board}
        skin={0}
        three={false}
        flip={move.color === "b"}
        open={!attempt}
        last={attempt}
        play={(choice) => {
          const played = new Chess(move.before).move(choice);
          sound(
            played.san.endsWith("#")
              ? "mate"
              : played.captured
                ? "capture"
                : "move",
          );
          setAttempt(played);
        }}
      />
      {attempt && (
        <>
          <div className="compareMoves" aria-live="polite">
            {[move, attempt].map((m, i) => (
              <div key={i}>
                <small>{t(i ? "Your retry" : "Original")}</small>
                <bdi dir="ltr">
                  {m.san} <span>{error ? "—" : evaluation(scores?.[i])}</span>
                </bdi>
              </div>
            ))}
          </div>
          <small>
            {t("Stockfish estimate for your side")} · {t("Engine choice")}{" "}
            <bdi>{best}</bdi>
          </small>
        </>
      )}
      <div className="drillActions">
        {attempt && (
          <button onClick={replay}>
            <RotateCcw />
            {t("Try again")}
          </button>
        )}
        {next && (
          <button className="primary" onClick={next}>
            {t("Next position")}
            <ChevronRight />
          </button>
        )}
      </div>
    </>
  );
}

export function Practice({ indices, moves, points, close }) {
  const [index, select] = useState(0);
  const dialog = useRef(null),
    i = indices[index];
  useEffect(() => {
    const el = dialog.current;
    const prior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = prior;
    };
  }, []);
  return createPortal(
    <dialog
      ref={dialog}
      className="practice"
      aria-labelledby="practice-title"
      onCancel={close}
    >
      <div className="split">
        <h2 id="practice-title">
          <Target />
          {t("Move practice")}
        </h2>
        <small>
          {index + 1} / {indices.length}
        </small>
        <button type="button" aria-label={t("Done")} onClick={close}>
          <X />
        </button>
      </div>
      <Attempt
        key={i}
        move={moves[i]}
        best={points[i].best}
        next={index + 1 < indices.length ? () => select(index + 1) : null}
      />
    </dialog>,
    document.body,
  );
}
