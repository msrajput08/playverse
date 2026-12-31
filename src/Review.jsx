import { Practice } from "./Practice";
import { t } from "./locale";
import { useState, useEffect } from "react";
import { Chess } from "chess.js";
import { ChartNoAxesCombined, ChevronRight, X } from "lucide-react";
import { search } from "./fish";

// Scores from UCI are relative to the side on move. Keep all chart samples
// relative to White so losses across alternating turns are comparable.
export function Review({ history, game, setReview, review, side }) {
  const [training, Train] = useState(null);
  const [run, Run] = useState(0),
    [points, Points] = useState([]),
    [error, ErrorMessage] = useState(false);
  const moves = history || game.history({ verbose: true }),
    n = moves.length,
    fen = game.fen();
  useEffect(() => {
    Train(null);
    Points([]);
    ErrorMessage(false);
    if (!run) return;
    let cancel,
      closed = false;
    function sample(i) {
      if (closed || i > n) return;
      const pos = new Chess(i === n ? fen : moves[i].before);
      const sign = pos.turn() === "w" ? 1 : -1;
      function push(value, best) {
        if (closed) return;
        Points((old) => [...old, { value, best }]);
        sample(i + 1);
      }
      if (pos.isGameOver() || (i === n && game.isDraw())) {
        push(pos.isCheckmate() ? -sign * 10000 : 0, null);
        return;
      }
      cancel = search(pos.fen(), 20, 145, (lan, score) => {
        if (!lan || score == null) {
          ErrorMessage(true);
          return;
        }
        let best;
        try {
          best = pos.move({
            from: lan.slice(0, 2),
            to: lan.slice(2, 4),
            promotion: lan[4],
          }).san;
        } catch {
          ErrorMessage(true);
          return;
        }
        push(score * sign, best);
      });
    }
    sample(0);
    return () => {
      closed = true;
      cancel?.();
    };
  }, [run, fen]);
  if (!n) return null;
  if (!run)
    return (
      <button onClick={() => Run(1)}>
        <ChartNoAxesCombined />
        {t("Analyze game")}
      </button>
    );
  const ready = points.length === n + 1;
  const swings = moves
    .flatMap((m, i) => {
      if (
        !points[i + 1] ||
        (side && m.color !== side) ||
        points[i].best === m.san
      )
        return [];
      const loss =
        (points[i].value - points[i + 1].value) * (m.color === "w" ? 1 : -1);
      return loss > 70 ? [{ loss, i }] : [];
    })
    .sort((a, b) => b.loss - a.loss);
  const byIndex = review !== null && points[review] ? review : swings[0]?.i;
  const move = moves[byIndex];
  const practice = swings.map((s) => s.i);
  if (move && (!side || move.color === side) && review !== null)
    practice.splice(
      0,
      practice.length,
      byIndex,
      ...practice.filter((i) => i !== byIndex),
    );
  const chart = points
    .map((p, i) =>
      [(i / n) * 300, 30 - Math.tanh(p.value / 500) * 28].join(","),
    )
    .join(" ");
  return (
    <div className="review">
      <div className="split">
        <strong>
          {error
            ? "Analysis interrupted"
            : ready
              ? t("Game review")
              : "Analyzing " + Math.min(points.length, n) + " / " + n}
        </strong>
        <button aria-label="Close analysis" onClick={() => Run(0)}>
          <X />
        </button>
      </div>
      {error ? (
        <button onClick={() => Run(run + 1)}>Retry analysis</button>
      ) : (
        <>
          <div className="timeline">
            <svg
              className="graph"
              preserveAspectRatio="none"
              viewBox="0 0 300 60"
              role="img"
              aria-label="Estimated advantage. Above the middle favors White."
            >
              <path d="M0 30H300" stroke="#717485" strokeDasharray="3 3" />
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2"
                points={chart}
              />
              {review !== null && (
                <path
                  d={"M" + (review * 300) / n + " 0v60"}
                  stroke="white"
                  opacity=".7"
                />
              )}
            </svg>
            {ready && (
              <input
                type="range"
                min={0}
                max={n}
                value={review ?? n}
                aria-label={t("Game review")}
                onChange={(e) =>
                  setReview(+e.target.value === n ? null : +e.target.value)
                }
              />
            )}
          </div>
          <small>Stockfish estimate · White above the line</small>
          {ready && practice.length > 0 && (
            <button
              className="primary practiceStart"
              onClick={() => Train(practice)}
            >
              {t("Move practice")} · {practice.length}
            </button>
          )}
          {ready && training && (
            <Practice
              indices={training}
              moves={moves}
              points={points}
              close={() => Train(null)}
            />
          )}
          {ready &&
            (move ? (
              <button className="turning" onClick={() => setReview(byIndex)}>
                <span>
                  {byIndex === swings[0]?.i
                    ? "Turning point"
                    : "Selected position"}{" "}
                  · {move.color === "w" ? "White" : "Black"} played {move.san}
                  <b>
                    {points[byIndex].best === move.san
                      ? "Matches the engine"
                      : "Suggested move · " + points[byIndex].best}
                  </b>
                </span>
                <ChevronRight />
              </button>
            ) : (
              <p>
                No large swings detected. Select a move to explore the position.
              </p>
            ))}
          {ready && review !== null && swings.length > 0 && (
            <button
              className="smallAction"
              onClick={() => setReview(swings[0].i)}
            >
              Jump to turning point
            </button>
          )}
        </>
      )}
    </div>
  );
}
