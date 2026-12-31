import { Trophy, X, ArrowRight, Equal } from "lucide-react";
import { t } from "./locale";
import { memo, useMemo, useState, useRef, useEffect, useId } from "react";
const names = {
  k: "King",
  q: "Queen",
  r: "Rook",
  b: "Bishop",
  n: "Knight",
  p: "Pawn",
};
export const Piece = memo(function Piece({ type, color, style = 0 }) {
  const id = useId(),
    black = color === "b",
    ink = black ? "#101316" : "#282625",
    shine = black ? "#888990" : "#fff";
  if (style === 2)
    return (
      <svg viewBox="0 0 64 64" className="piece glyph" aria-hidden="true">
        <text
          x="32"
          y="55"
          textAnchor="middle"
          fontFamily="DejaVu Sans,Arial Unicode MS,serif"
          fontSize="61"
          fontWeight="400"
          fill={black ? "#201c1c" : "#fffdf5"}
          stroke={black ? "#050507" : "#443c30"}
          strokeWidth="1.25"
        >
          {"♚♛♜♝♞♟"["kqrbnp".indexOf(type)]}
        </text>
      </svg>
    );
  return (
    <svg className="piece" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="1" y2=".24">
          {(black
            ? ["#181b22", "#575961", "#383942", "#23242a", "#101118"]
            : ["#c7bfac", "#fffef6", "#fffffc", "#f8f6ee", "#c5beae"]
          ).map((c, i) => (
            <stop key={i} offset={i / 4} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <g
        fill={
          style === 1 ? (black ? "#20314a" : "#fffdfa") : "url(#" + id + ")"
        }
        stroke={ink}
        strokeWidth="2.15"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {type === "p" && (
          <path d="M16 48 Q17 43 23 40 L26 33 Q17 32 22 27 L25 26 A11 11 0 1 1 39 26 L42 27 Q47 32 38 33 L41 40 Q47 43 48 48Z" />
        )}
        {type === "n" && (
          <>
            <path
              d="M12 46C10 29 16 16 32 13L35 5L41 12L47 9L46 19L56 32L51 39L42 36L39 31Q35 34 30 34Q42 39 44 46Z"
              transform="translate(64 0) scale(-1 1)"
            />
            <path
              d="M19 22l4 2-6 1Z M13 33l2 1"
              stroke={black ? "#ddd" : ink}
            />
            <path
              d="M30 18Q46 24 46 42M31 23Q40 26 40 34"
              stroke={black ? shine : ink}
              fill="none"
            />
          </>
        )}
        {type === "r" && (
          <path d="M13 11H21V18H28V11H36V18H43V11H51V25L45 30L46 43L50 48H14L18 43L19 30L13 25Z" />
        )}
        {type === "b" && (
          <>
            <circle cx="32" cy="8" r="4" />
            <path d="M18 47Q30 39 22 33Q11 24 32 10Q53 24 42 33Q34 39 46 47Z" />
            <path
              d="M26 16L34 27"
              stroke={black ? "#ddd" : ink}
              strokeWidth="3"
            />
            <path d="M20 33Q32 30 44 33L43 38H21Z" />
          </>
        )}
        {type === "k" && (
          <>
            <path d="M29 18V12H24V7H29V2H35V7H40V12H35V18Z" />
            <path d="M17 46Q17 38 12 32C3 18 20 13 27 20Q32 10 37 20C44 13 61 18 52 32Q47 38 47 46Z" />
            <path
              d="M31 34Q31 26 25 20M33 34Q33 26 39 20"
              fill="none"
              stroke={black ? shine : ink}
            />
          </>
        )}
        {type === "q" && (
          <>
            <path d="M17 47L15 33L8 17L21 28L19 11L29 26L32 7L36 26L45 11L43 28L56 17L49 33L47 47Z" />
            {[
              [8, 16],
              [19, 10],
              [32, 7],
              [45, 10],
              [56, 16],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="3.5" />
            ))}
          </>
        )}
        {["q", "k"].includes(type) && (
          <path d="M16 35Q32 29 48 35L46 40Q32 35 18 40Z" />
        )}
        {type === "r" && (
          <path d="M15 26H49M19 31H45M18 42H46" stroke={black ? shine : ink} />
        )}
        <path
          d={
            type === "p"
              ? "M13 56Q13 49 20 46H44Q51 49 51 56Z"
              : "M9 56L11 51L16 47Q14 42 20 42H44Q50 42 48 47L53 51L55 56Z"
          }
        />
        <path d="M16 49H48" stroke={black ? shine : ink} strokeWidth="1.65" />
        <path
          d="M13 55H51"
          stroke={black ? "#111" : "#b4ab99"}
          strokeWidth="1.6"
        />
      </g>
    </svg>
  );
});
const files = "abcdefgh";
const square = (i) => files[i % 8] + (8 - Math.floor(i / 8));
export function status(game) {
  if (game.isCheckmate())
    return (game.turn() === "w" ? "Black" : "White") + " wins by checkmate";
  if (game.isStalemate()) return "Draw by stalemate";
  if (game.isInsufficientMaterial()) return "Draw · insufficient material";
  if (game.isThreefoldRepetition()) return "Draw by repetition";
  if (game.isDraw()) return "Draw by 50-move rule";
  return "";
}

function ResultCard({ outcome, bottom }) {
  const [hidden, Hide] = useState(false);
  if (hidden) return null;
  const { winner, side, again, label } = outcome;
  const draw = winner === "draw";
  return (
    <section className={"finish" + (bottom ? " low" : "")}>
      <div role="status" aria-live="assertive" aria-atomic="true">
        <strong>
          {draw ? <Equal /> : <Trophy />}
          {t(draw ? "Draw" : "Checkmate")}
        </strong>
        <div>
          {!draw && <>{t(winner === "w" ? "White wins" : "Black wins")} · </>}
          <bdi dir="ltr">
            {draw ? "½ – ½" : winner === "w" ? "1 – 0" : "0 – 1"}
          </bdi>
          {side && !draw && " · " + t(side === winner ? "You won" : "You lost")}
        </div>
      </div>
      <button
        className="dismiss"
        aria-label={t("View board")}
        title={t("View board")}
        onClick={() => Hide(true)}
      >
        <X />
      </button>
      {again && (
        <button className="again" onClick={again}>
          {label || t("Play again")} <ArrowRight />
        </button>
      )}
    </section>
  );
}
export function Board({
  outcome,
  game,
  flip,
  skin,
  style,
  open,
  three = true,
  tilt = 32,
  hide0,
  hide2,
  play,
  hint = "",
  last,
}) {
  const [selected, S] = useState(""),
    [promo, Promote] = useState(null),
    [drag, Drag] = useState(null),
    dragStart = useRef(null),
    board = useRef();
  const canvas = useRef(),
    table = useRef();
  const [ready, Ready] = useState(false),
    [failed, Failed] = useState(false);
  useEffect(() => {
    if (!three) {
      Failed(false);
      return;
    }
    if (failed) return;
    let live = true;
    const lost = () => {
      if (live) {
        Ready(false);
        Failed(true);
        window.dispatchEvent(new Event("table-unavailable"));
      }
    };
    import("./Table.js")
      .then(({ makeTable }) => {
        if (!live) return;
        table.current = makeTable(canvas.current, lost);
        Ready(true);
      })
      .catch(lost);
    return () => {
      live = false;
      table.current?.dispose();
      table.current = null;
      Ready(false);
    };
  }, [three, failed]);
  const [focus, Focus] = useState(52);
  const fen = game.fen(),
    turn = game.turn(),
    squares = useMemo(() => game.board().flat(), [game, fen]),
    legal = useMemo(
      () => (selected ? game.moves({ square: selected, verbose: true }) : []),
      [game, fen, selected],
    );
  const king = squares.findIndex((p) => p?.type === "k" && p.color === turn);
  const mate = outcome && outcome.winner !== "draw";
  useEffect(() => {
    S("");
    Promote(null);
    Drag(null);
    dragStart.current = null;
  }, [fen, flip, open]);

  const dimensional = three && ready && !failed;
  const cos = Math.cos((tilt * Math.PI) / 180);
  useEffect(() => {
    if (dimensional)
      table.current?.update({
        board: board.current,
        skin,
        style,
        flip,
        selected,
        hint,
        squares,
        drag,
        last,
        turn,
        check: game.inCheck(),
        angle: tilt,
        hide0,
        hide2,
        fen,
      });
  }, [
    dimensional,
    skin,
    style,
    flip,
    selected,
    hint,
    squares,
    drag,
    last,
    turn,
    tilt,
    hide0,
    hide2,
    fen,
    game,
  ]);
  function tap(to, from = selected) {
    if (!open || promo) return;
    const p = game.get(to);
    if (p?.color === turn) {
      S(from === to ? "" : to);
      return;
    }
    if (!from) return;
    const moves = (
      from === selected ? legal : game.moves({ square: from, verbose: true })
    ).filter((m) => m.to === to);
    if (moves.length > 1) Promote(moves);
    else if (moves.length) play(moves[0]);
    else S("");
  }
  function drop(e) {
    const d = dragStart.current;
    dragStart.current = null;
    Drag(null);
    if (!d) return;
    let node = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-sq]");
    if (!node) return;
    const target =
      d.tapped && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5
        ? d.from
        : node.dataset.sq;
    if (target !== d.from && d.piece) tap(target, d.from);
    else if (target === d.from) tap(target);
  }
  return (
    <div className="boardStage">
      <div
        ref={board}
        className={"squares skin" + skin + (dimensional ? " sculpt" : "")}
        style={
          dimensional
            ? {
                aspectRatio: 1 / cos,
                "--up": 10.75 / cos + "%",
                "--extra": 17.75 / cos + "%",
              }
            : undefined
        }
        onPointerUp={drop}
        onPointerCancel={() => {
          dragStart.current = null;
          Drag(null);
        }}
        onPointerMove={(e) => {
          const d = dragStart.current;
          if (d?.piece && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5) {
            S(d.from);
            Drag({
              ...d,
              x: e.clientX,
              y: e.clientY,
              size: board.current.offsetWidth / 8,
            });
          }
        }}
      >
        {three && !failed && (
          <canvas ref={canvas} aria-hidden="true" className="studio" />
        )}
        {squares.map((_, j) => {
          const i = flip ? 63 - j : j,
            sq = square(i),
            p = squares[i],
            target = legal.some((m) => m.to === sq);
          const classes = [
            mate && i === king ? "mated" : "",
            ((i % 8) + Math.floor(i / 8)) % 2 ? "dark" : "light",
            last && (last.from === sq || last.to === sq) ? "recent" : "",
            hint.includes(sq) ? "hint" : "",
            selected === sq ? "selected" : "",
            p?.type === "k" && p.color === turn && game.inCheck()
              ? "check"
              : "",
          ].join(" ");
          return (
            <button
              className={classes}
              key={sq}
              data-sq={sq}
              tabIndex={open && j === focus ? 0 : -1}
              onFocus={() => Focus(j)}
              onKeyDown={(e) => {
                if (!open) return;
                if (e.key === "Escape") {
                  S("");
                  Promote(null);
                  return;
                }
                const d = {
                  ArrowLeft: -1,
                  ArrowRight: 1,
                  ArrowUp: -8,
                  ArrowDown: 8,
                }[e.key];
                if (!d) return;
                e.preventDefault();
                if ((j % 8 === 0 && d === -1) || (j % 8 === 7 && d === 1))
                  return;
                board.current
                  .querySelectorAll("[data-sq]")
                  [j + d]?.focus({ preventScroll: true });
              }}
              aria-label={
                sq +
                (p
                  ? " " +
                    (p.color === "w" ? "white " : "black ") +
                    names[p.type]
                  : "")
              }
              onPointerDown={(e) => {
                if (!open || !e.isPrimary || e.button !== 0) return;
                board.current.setPointerCapture(e.pointerId);
                const picked = dimensional
                  ? table.current?.hit(e.clientX, e.clientY)
                  : null;
                const from =
                  picked &&
                  (!p || game.get(picked)?.color === turn) &&
                  !selected
                    ? picked
                    : sq;
                const held = game.get(from);
                dragStart.current = {
                  tapped: from !== sq,
                  from,
                  piece: held?.color === turn ? held : null,
                  x: e.clientX,
                  y: e.clientY,
                };
              }}
              onClick={(e) => {
                if (!e.detail) tap(sq);
              }}
            >
              {j % 8 === 0 && (
                <small
                  className="rank"
                  aria-hidden="true"
                  data-coordinate={sq[1]}
                />
              )}
              {j >= 56 && (
                <small
                  className="file"
                  aria-hidden="true"
                  data-coordinate={sq[0]}
                />
              )}
              {p && !dimensional && drag?.from !== sq && (
                <span
                  key={last?.to === sq ? last.from : ""}
                  className={last?.to === sq ? "land" : ""}
                  style={{
                    "--dx":
                      last?.to === sq
                        ? (flip ? -1 : 1) *
                            (files.indexOf(last.from[0]) -
                              files.indexOf(sq[0])) *
                            100 +
                          "%"
                        : "0",
                    "--dy":
                      last?.to === sq
                        ? (flip ? -1 : 1) * (+sq[1] - +last.from[1]) * 100 + "%"
                        : "0",
                  }}
                >
                  <Piece {...p} style={style} />
                </span>
              )}
              {target && <i className={p ? "capture" : ""} />}
            </button>
          );
        })}
        {drag && !dimensional && (
          <div
            className="lift"
            style={{ left: drag.x, top: drag.y, width: drag.size }}
          >
            <Piece {...drag.piece} style={style} />
          </div>
        )}
        {promo && (
          <div className="cover">
            <div className="surface">
              <h3>Promote pawn</h3>
              <div className="row">
                {promo.map((m) => (
                  <button
                    key={m.promotion}
                    autoFocus={m.promotion === "q"}
                    aria-label={names[m.promotion]}
                    onClick={() => play(m)}
                  >
                    <Piece type={m.promotion} color={turn} />
                  </button>
                ))}
              </div>
              <button onClick={() => Promote(null)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
      {outcome && (
        <ResultCard
          key={fen}
          outcome={outcome}
          bottom={mate && (flip ? 63 - king : king) < 32}
        />
      )}
    </div>
  );
}
